// Path interpolation utilities — given a truck plan and a global sim time,
// produce position, heading, steering angle, dump-bed tilt, and phase label.
//
// Truck timeline (from the trained model):
//   waypoints 0..N-3 — entry → stop (travel_time_s)
//   N-3 → N-2        — stop → dump  (alignment_time_s, ~30s)
//   at N-2           — dump for dump_time_s (~45s)
//   N-2 → N-1        — dump → exit  (exit_time_s, ~25s)

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function lerpV(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
export function dist(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; return Math.hypot(dx, dy); }

// (Catmull-Rom smoothing previously used here — removed because it overshoots
//  past the planner's safe waypoints, occasionally driving the curve through
//  obstacle piles. Linear interpolation between waypoints trusts the planner.)

// Compute the live state of a truck at time t (seconds since sim start)
export function truckStateAt(truck, t) {
  const slotStart = truck.time_slot_start_s;
  const slotEnd   = truck.time_slot_end_s;
  const wps = truck.waypoints;

  // before its slot — queued at entry, hidden
  if (t < slotStart) {
    return { visible: false, phase: 'queued', progress: 0, pos: [wps[0].x, wps[0].y], heading: -Math.PI/2, steer: 0, tilt: 0, dumping: false, reversing: false, speed: 0, braking: false };
  }
  // after its slot — has returned to entry, hidden
  if (t > slotEnd) {
    return { visible: false, phase: 'done', progress: 1, pos: [wps[wps.length-1].x, wps[wps.length-1].y], heading: -Math.PI/2, steer: 0, tilt: 0, dumping: false, reversing: false, speed: 0, braking: false };
  }

  const localT = t - slotStart;

  // Find the bracketing waypoints by expected_time_s
  let i = 0;
  for (; i < wps.length - 1; i++) {
    if (localT >= wps[i].t && localT <= wps[i+1].t) break;
  }
  i = clamp(i, 0, wps.length - 2);

  const a = wps[i], b = wps[i+1];
  const seg = Math.max(0.001, b.t - a.t);
  const u = clamp((localT - a.t) / seg, 0, 1);

  // LINEAR interpolation only — the planner's waypoints already encode a safe,
  // pile-avoiding path. Smoothing (e.g. Catmull-Rom) can push the curve into
  // obstacles, so we trust the model's planning and just move between points.
  const pos = lerpV([a.x, a.y], [b.x, b.y], u);
  let posOut = pos;

  // Heading: derive from the segment's direction unless we're stationary at dump
  let heading;
  const segLen = dist([a.x, a.y], [b.x, b.y]);
  if (segLen > 0.05) {
    heading = Math.atan2(b.y - a.y, b.x - a.x);
  } else {
    // tiny segment — look ahead to next nontrivial one
    const next = wps[Math.min(wps.length - 1, i + 2)];
    heading = Math.atan2(next.y - a.y, next.x - a.x);
  }
  // During align, the truck reverses INTO the dump position — its cab points
  // back the way it came (toward the stop point), not toward the dump.
  // The flip is applied below, after we've determined the phase.

  // Phase + tilt logic
  // Detect dump waypoint index
  const dumpIdx = wps.findIndex(w => w.type === 'dump');
  const exitIdx = wps.findIndex(w => w.type === 'exit');

  let phase = 'travel';
  let tilt = 0;
  let dumping = false;

  // The "dump" portion is when we're sitting at the dump waypoint (between dump and exit waypoints' times)
  if (dumpIdx >= 0 && exitIdx >= 0) {
    const dumpStartLocal = wps[dumpIdx].t;       // when we arrive at dump position
    // ⚠ Important: wp[exitIdx].t is when the truck reaches the *entry* again
    // (the END of the exit drive), not when dumping ends. The actual dump
    // duration comes from the model's dump_time_s (~45s); exit begins after
    // that, and takes truck.exit_time_s to retrace back to the entry.
    const dumpDuration = truck.dump_time_s;
    const exitStartLocal = dumpStartLocal + dumpDuration;

    if (i === dumpIdx - 1) {
      // we're traveling from stop → dump (alignment phase, reversing in)
      phase = 'align';
    } else if (localT >= dumpStartLocal && localT < exitStartLocal) {
      // sitting at dump point — animate the bed
      phase = 'dumping';
      dumping = true;
      // dump cycle: 0..25% raise, 25..70% pour, 70..100% lower
      const dt = (localT - dumpStartLocal) / Math.max(0.001, dumpDuration);
      if (dt < 0.25) {
        tilt = (dt / 0.25) * 1.0;           // raise
      } else if (dt < 0.70) {
        tilt = 1.0 + Math.sin((dt - 0.25) * 6) * 0.04;  // hold w/ tiny shake
      } else {
        tilt = (1 - (dt - 0.70) / 0.30);   // lower
      }
      tilt = clamp(tilt, 0, 1);
      // Pin position to the dump waypoint exactly
      posOut = [wps[dumpIdx].x, wps[dumpIdx].y];
    } else if (localT >= exitStartLocal) {
      phase = 'exit';
    } else if (i < dumpIdx - 1) {
      phase = 'travel';
    }
  }

  // ── Realistic return path for the exit phase ─────────────────
  // The model's wp[exit] is just the entry coordinates — interpolating
  // straight from dump → entry over 25s would cut diagonally through the
  // yard (and possibly through piles). Real haul trucks back out of the
  // dump, then retrace the inbound route. We rebuild the return path here
  // by walking the inbound waypoints in reverse: dump → stop → wp[14] →
  // wp[13] → … → wp[0] (entry), then re-time it across the planner's exit
  // duration proportional to segment length so the truck slows around the
  // tighter curves like it did on the way in.
  if (phase === 'exit' && dumpIdx >= 0 && exitIdx >= 0) {
    const exitStartLocal = wps[dumpIdx].t + truck.dump_time_s;
    const exitDuration = truck.exit_time_s;
    const tExit = localT - exitStartLocal;
    // Return path: dump → stop → (travel waypoints reversed) → entry.
    // wps[0..dumpIdx-1] are entry+travel waypoints; wps[dumpIdx] is the dump.
    const returnPath = [wps[dumpIdx], ...wps.slice(0, dumpIdx).reverse()];
    // Cumulative distance along the return path
    let total = 0;
    const cumD = [0];
    for (let k = 0; k < returnPath.length - 1; k++) {
      total += dist([returnPath[k].x, returnPath[k].y],
                    [returnPath[k + 1].x, returnPath[k + 1].y]);
      cumD.push(total);
    }
    const target = clamp(tExit / Math.max(0.001, exitDuration), 0, 1) * total;
    // Find which return-path segment we're on
    let k = 0;
    while (k < cumD.length - 2 && cumD[k + 1] < target) k++;
    const ra = returnPath[k], rb = returnPath[k + 1];
    const segLenR = Math.max(0.001, cumD[k + 1] - cumD[k]);
    const ur = clamp((target - cumD[k]) / segLenR, 0, 1);
    posOut = lerpV([ra.x, ra.y], [rb.x, rb.y], ur);
    heading = Math.atan2(rb.y - ra.y, rb.x - ra.x);
  }

  // Steering: difference in heading between current and a near-future step
  let steer = 0;
  if (phase === 'travel' || phase === 'align' || phase === 'exit') {
    const dtFut = 0.5; // seconds ahead
    const futState = simpleLookAhead(wps, localT + dtFut, dumpIdx, exitIdx);
    if (futState) {
      let dh = futState.heading - heading;
      while (dh > Math.PI) dh -= 2 * Math.PI;
      while (dh < -Math.PI) dh += 2 * Math.PI;
      steer = clamp(dh * 2.5, -0.7, 0.7);
    }
  }

  // Reverse during alignment: the cab keeps facing the direction the truck
  // arrived from (toward the stop point), and the truck physically reverses
  // backward so its rear (dump bed) ends up over the dump waypoint.
  const reversing = (phase === 'align');
  if (reversing) heading += Math.PI;

  // Estimate forward speed (m/s) for wheel spin + brake-light logic.
  // We base this on segment length / segment duration so it stays consistent
  // with the planner's velocity profile.
  const segDuration = Math.max(0.001, b.t - a.t);
  let speed = segLen / segDuration;
  if (phase === 'dumping') speed = 0;
  // Braking proxy: did speed just drop sharply in the next half-second?
  // (we use a coarse approximation — slowing if next segment is much shorter)
  let braking = false;
  if (phase === 'travel' || phase === 'exit') {
    const nextWp = wps[Math.min(wps.length - 1, i + 2)];
    if (nextWp) {
      const nextSeg = dist([b.x, b.y], [nextWp.x, nextWp.y]);
      const nextDur = Math.max(0.001, nextWp.t - b.t);
      const nextSpeed = nextSeg / nextDur;
      if (nextSpeed < speed * 0.6) braking = true;
    }
  }

  const progress = clamp((localT) / (slotEnd - slotStart), 0, 1);
  return {
    visible: true, phase, progress, pos: posOut, heading, steer, tilt, dumping,
    reversing, speed, braking, waypointIndex: i,
  };
}

function simpleLookAhead(wps, t, dumpIdx, exitIdx) {
  if (dumpIdx >= 0 && t >= wps[dumpIdx].t && t < wps[exitIdx].t) return null; // stationary
  let i = 0;
  for (; i < wps.length - 1; i++) if (t >= wps[i].t && t <= wps[i+1].t) break;
  i = clamp(i, 0, wps.length - 2);
  const a = wps[i], b = wps[i+1];
  const u = clamp((t - a.t) / Math.max(0.001, b.t - a.t), 0, 1);
  const p = lerpV([a.x, a.y], [b.x, b.y], u);
  const pa = lerpV([a.x, a.y], [b.x, b.y], clamp(u + 0.1, 0, 1));
  return { pos: p, heading: Math.atan2(pa[1] - p[1], pa[0] - p[0]) };
}

// For the fleet stats
export function fleetCounts(trucks, t) {
  let queued = 0, active = 0, done = 0;
  for (const tr of trucks) {
    if (t < tr.time_slot_start_s) queued++;
    else if (t > tr.time_slot_end_s) done++;
    else active++;
  }
  return { queued, active, done };
}

export function totalDuration(trucks) {
  return Math.max(...trucks.map(t => t.time_slot_end_s)) + 5;
}

/**
 * In "staggered" mode (default), trucks run with the time slots the planner
 * actually scheduled — sequentially staggered for collision-/deadlock-free
 * operation. In "concurrent" mode each truck starts at t=0 so all five
 * move at once for an at-a-glance view. The original slots are preserved
 * elsewhere so the user can see what the planner actually scheduled.
 */
export function applyMode(trucks, mode) {
  if (mode === 'concurrent') {
    return trucks.map(t => ({
      ...t,
      time_slot_start_s: 0,
      time_slot_end_s: t.total_time_s,
    }));
  }
  return trucks;
}

export function phaseLabel(phase) {
  switch (phase) {
    case 'queued':  return 'Queued at entry';
    case 'travel':  return 'En route to stop';
    case 'align':   return 'Backing to dump';
    case 'dumping': return 'Dumping payload';
    case 'exit':    return 'Exiting yard';
    case 'done':    return 'Cycle complete';
    default: return phase;
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
