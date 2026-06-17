// Procedural Caterpillar mining haul truck — detailed pass.
//
// Modeled on real Cat 797F / 793F proportions and signature details:
//   • Tapered dump bed (wider at top than at floor)
//   • Spill-guard arching forward and up over the cab
//   • Twin vertical exhaust stacks with rain caps behind the cab
//   • Operator cab forward-left with multi-window glazing + mirror arms
//   • Front grille with vertical bars + heavy push-plate bumper
//   • Fender flares over front & rear wheels
//   • Service ladder with handrails on the left side
//   • Dual rear tires on a single rear axle; single front tires (steerable)
//   • Hydraulic ram visible from underbody up to bed when dumping
//   • Tail-light cluster, side reflective stripes, mud flaps, fuel tank

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function useTruckMaterials() {
  return useMemo(() => ({
    bodyYellow:     new THREE.MeshStandardMaterial({ color: '#FFCD11', roughness: 0.45, metalness: 0.25 }),
    bodyYellowDark: new THREE.MeshStandardMaterial({ color: '#E5B800', roughness: 0.55, metalness: 0.30 }),
    bodyYellowEdge: new THREE.MeshStandardMaterial({ color: '#B88A00', roughness: 0.60, metalness: 0.25 }),
    chassis:        new THREE.MeshStandardMaterial({ color: '#1A1A1D', roughness: 0.65, metalness: 0.5  }),
    chassisLight:   new THREE.MeshStandardMaterial({ color: '#2A2A2E', roughness: 0.60, metalness: 0.55 }),
    steel:          new THREE.MeshStandardMaterial({ color: '#3A3B3F', roughness: 0.45, metalness: 0.75 }),
    steelDark:      new THREE.MeshStandardMaterial({ color: '#222326', roughness: 0.55, metalness: 0.65 }),
    chrome:         new THREE.MeshStandardMaterial({ color: '#C8C8CC', roughness: 0.20, metalness: 0.95 }),
    tire:           new THREE.MeshStandardMaterial({ color: '#161618', roughness: 0.95, metalness: 0.0  }),
    tireWall:       new THREE.MeshStandardMaterial({ color: '#1F1F22', roughness: 0.90, metalness: 0.02 }),
    hub:            new THREE.MeshStandardMaterial({ color: '#A8A6A1', roughness: 0.45, metalness: 0.80 }),
    hubBolt:        new THREE.MeshStandardMaterial({ color: '#6B6864', roughness: 0.55, metalness: 0.70 }),
    glass:          new THREE.MeshStandardMaterial({ color: '#1A2832', roughness: 0.10, metalness: 0.70, transparent: true, opacity: 0.78 }),
    glassDark:      new THREE.MeshStandardMaterial({ color: '#0E1820', roughness: 0.15, metalness: 0.60, transparent: true, opacity: 0.85 }),
    headlight:      new THREE.MeshStandardMaterial({ color: '#FFF5C2', emissive: '#FFE680', emissiveIntensity: 0.9,  roughness: 0.20 }),
    tail:           new THREE.MeshStandardMaterial({ color: '#5A0B0B', emissive: '#C92020', emissiveIntensity: 0.65, roughness: 0.30 }),
    amber:          new THREE.MeshStandardMaterial({ color: '#3A2400', emissive: '#FFA424', emissiveIntensity: 0.45, roughness: 0.30 }),
    exhaust:        new THREE.MeshStandardMaterial({ color: '#2E2B27', roughness: 0.65, metalness: 0.70 }),
    exhaustHot:     new THREE.MeshStandardMaterial({ color: '#3F3A33', roughness: 0.50, metalness: 0.85 }),
    load:           new THREE.MeshStandardMaterial({ color: '#8C6F4A', roughness: 0.95, metalness: 0.0  }),
    reflectiveStripe: new THREE.MeshStandardMaterial({
      color: '#F5F1E8', emissive: '#A6A095', emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.5,
    }),
  }), []);
}

export default function Truck({ spec, state, selected, simSpeed = 1 }) {
  const root = useRef();
  const bodyBob = useRef();          // vertical bob + pitch + roll
  const frontWheelL = useRef();      // left front (steers independently)
  const frontWheelR = useRef();      // right front
  const frontWheels = useRef([]);    // for spin
  const rearWheels = useRef([]);
  const dumpBed = useRef();
  const beacon = useRef();
  const beaconL = useRef();          // amber strobe (reverse warning)
  const beaconR = useRef();
  const hydraulicL = useRef();       // left dump ram
  const hydraulicR = useRef();       // right dump ram
  const brakeLights = useRef([]);    // red, brake/stationary
  const reverseLights = useRef([]);  // white, reverse only
  const headlights = useRef([]);     // white, ON when moving
  const tailDimRefs = useRef([]);    // red tail-marker DIM glow always-on
  const M = useTruckMaterials();

  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#FFCD11', transparent: true, opacity: 0.7, side: THREE.DoubleSide,
  }), []);

  // Per-truck instance materials for animated lights — kept stable across
  // renders so the useFrame loop can mutate emissiveIntensity without
  // re-allocating each frame.
  const lightMats = useMemo(() => ({
    brake:      new THREE.MeshStandardMaterial({ color: '#5A0B0B', emissive: '#C92020', emissiveIntensity: 0.55, roughness: 0.30 }),
    headlightL: new THREE.MeshStandardMaterial({ color: '#FFF5C2', emissive: '#FFE680', emissiveIntensity: 0.9, roughness: 0.20 }),
    headlightR: new THREE.MeshStandardMaterial({ color: '#FFF5C2', emissive: '#FFE680', emissiveIntensity: 0.9, roughness: 0.20 }),
    reverse:    new THREE.MeshStandardMaterial({ color: '#F5F5F0', emissive: '#FFFFFF', emissiveIntensity: 0.0, roughness: 0.20 }),
    beaconA:    new THREE.MeshStandardMaterial({ color: '#FFAA22', emissive: '#FF8800', emissiveIntensity: 0.3, roughness: 0.30 }),
    beaconB:    new THREE.MeshStandardMaterial({ color: '#FFAA22', emissive: '#FF8800', emissiveIntensity: 0.3, roughness: 0.30 }),
  }), []);

  const prevPos = useRef([state.pos[0], state.pos[1]]);
  const prevSpeed = useRef(0);
  const wheelRot = useRef(0);
  const smoothedSteer = useRef(0);
  const smoothedPitch = useRef(0);
  // Smoothed kinematic state — the truck "tracks" the planner's target with a
  // small lag, giving the visual a turning radius instead of snapping at
  // waypoint corners. Initialized lazily to the first state we see.
  const smoothedPos = useRef(null);
  const smoothedHeading = useRef(null);
  const prevPhase = useRef(state.phase);

  useFrame((_, dt) => {
    if (!root.current || !state.visible) return;

    /* ── Physically constrained tracking (kinematic bicycle model) ─
       Instead of letting the truck snap its orientation, the visible
       heading is rate-limited by what a real haul truck could achieve
       given its wheelbase and max steering angle:
                  dψ/dt = (v / L) · tan(δ)
       At yard speed (~5 m/s) with max steer (36°), this caps the turn
       rate at ~0.6 rad/s — about 5 seconds for a 180° K-turn, which
       matches how a real Cat 793F handles a stop-and-reverse cycle.

       Position then tracks the planner's target through an alignment
       gate: the truck only "drives" toward the target when its body is
       actually pointed the right way. While it's still rotating to face
       the target direction, it stays roughly in place — which is what
       a real K-turn looks like from the outside. */

    if (smoothedPos.current === null) {
      smoothedPos.current = [state.pos[0], state.pos[1]];
      smoothedHeading.current = state.heading;
    }

    const targetPosDx = state.pos[0] - smoothedPos.current[0];
    const targetPosDz = state.pos[1] - smoothedPos.current[1];
    const dPos = Math.hypot(targetPosDx, targetPosDz);

    // Snap rather than lerp on large jumps (scenario switch, timeline scrub)
    if (dPos > 30 || prevPhase.current === 'queued' || prevPhase.current === 'done') {
      smoothedPos.current = [state.pos[0], state.pos[1]];
      smoothedHeading.current = state.heading;
    } else {
      // At higher playback rates the planner's target moves through sim-time
      // proportionally faster. We scale the kinematics by simSpeed so the
      // truck visually keeps up with 4×/8× playback instead of lagging
      // perpetually behind its planned position.
      const effDt = dt * Math.max(1, simSpeed);

      // ── Heading: rate-limited by speed × tan(max steer) / wheelbase ──
      let dh = state.heading - smoothedHeading.current;
      while (dh > Math.PI)  dh -= 2 * Math.PI;
      while (dh < -Math.PI) dh += 2 * Math.PI;

      const WHEELBASE = 6.0;                // m (typical haul truck)
      const MAX_STEER = Math.PI / 5;        // 36° max steering angle
      // Use the higher of actual planner speed and a baseline maneuvering
      // speed (3 m/s). The minimum lets the truck still rotate during
      // near-stationary K-turns at the stop point.
      const v = Math.max(3, Math.abs(state.speed || 0));
      const maxRate = v * Math.tan(MAX_STEER) / WHEELBASE;   // rad/s
      const maxChange = maxRate * effDt;
      // Constant angular velocity until close to target (no exponential ease)
      const dHeading = Math.sign(dh) * Math.min(Math.abs(dh), maxChange);
      smoothedHeading.current += dHeading;

      // ── Position: alignment-gated lerp ─────────────────────────
      // The truck can only move along its body axis (forward or reverse).
      // We measure how well its current heading matches the direction it
      // needs to go, and only update position by that factor. During a
      // K-turn (heading still rotating), the truck stays nearly stationary.
      if (dPos > 0.01) {
        const motionDir = Math.atan2(targetPosDz, targetPosDx);
        // When reversing, the body's "drivable axis" is opposite its cab
        const drivableDir = state.reversing
          ? smoothedHeading.current + Math.PI
          : smoothedHeading.current;
        let alignErr = motionDir - drivableDir;
        while (alignErr > Math.PI)  alignErr -= 2 * Math.PI;
        while (alignErr < -Math.PI) alignErr += 2 * Math.PI;
        // 1 = facing exactly right way; 0 = perpendicular; ≤0 = wrong way.
        // Clamped so the truck doesn't drift sideways during turns.
        const alignFactor = Math.max(0, Math.cos(alignErr));

        const kPos = 8 * alignFactor;        // higher = quicker catch-up
        const tPos = 1 - Math.exp(-effDt * kPos);
        smoothedPos.current[0] += targetPosDx * tPos;
        smoothedPos.current[1] += targetPosDz * tPos;
      }
    }
    prevPhase.current = state.phase;

    const sx = smoothedPos.current[0], sz = smoothedPos.current[1];
    root.current.position.x = sx;
    root.current.position.z = sz;
    root.current.rotation.y = -smoothedHeading.current;

    /* ── Motion derivatives (for wheel spin + pitch) ──────────── */
    const dx = sx - prevPos.current[0];
    const dz = sz - prevPos.current[1];
    const moved = Math.hypot(dx, dz);
    prevPos.current = [sx, sz];

    // The truck spins its wheels based on distance traveled this frame.
    // We always rotate the same way internally; the SIGN is reversed below for
    // the visual when the truck is reversing (so wheels appear to spin
    // backward relative to forward).
    if (spec.wheelRadius > 0) wheelRot.current += moved / spec.wheelRadius;
    const reverseSign = state.reversing ? -1 : 1;
    const wheelAngle = wheelRot.current * reverseSign;
    frontWheels.current.forEach(w => { if (w) w.rotation.x = wheelAngle; });
    rearWheels.current.forEach(w => { if (w) w.rotation.x = wheelAngle; });

    /* ── Independent steering knuckles ───────────────────────── */
    // Real haul trucks steer by pivoting each front wheel around a vertical
    // king-pin (the steering knuckle), not by swinging the entire axle. We
    // ease toward the target angle so steering looks natural at all speeds.
    const targetSteer = state.steer;
    smoothedSteer.current = THREE.MathUtils.lerp(smoothedSteer.current, targetSteer, 0.18);
    if (frontWheelL.current) frontWheelL.current.rotation.y = smoothedSteer.current;
    if (frontWheelR.current) frontWheelR.current.rotation.y = smoothedSteer.current;

    /* ── Body kinematics (bob + pitch + roll) ─────────────────── */
    if (bodyBob.current) {
      const moving = state.phase === 'travel' || state.phase === 'align' || state.phase === 'exit';

      // Vertical bob over the suspension as the truck rolls
      const bobTarget = moving ? Math.sin(performance.now() * 0.008) * 0.06 + 0.04 : 0;
      bodyBob.current.position.y = THREE.MathUtils.lerp(bodyBob.current.position.y, bobTarget, 0.12);

      // Roll into turns. Sign matches the steer direction.
      const rollTarget = -smoothedSteer.current * 0.06 * (moving ? 1 : 0);
      bodyBob.current.rotation.z = THREE.MathUtils.lerp(bodyBob.current.rotation.z, rollTarget, 0.10);

      // Pitch from acceleration/braking: when slowing, the body pitches
      // forward (nose-down). When reversing under power, slight nose-up.
      let pitchTarget = 0;
      if (state.braking) pitchTarget = 0.035;             // nose down
      else if (state.reversing && moving) pitchTarget = -0.025;  // nose up
      else if (state.phase === 'dumping' && state.tilt > 0.4) pitchTarget = -0.020;  // weight aft as bed rises
      smoothedPitch.current = THREE.MathUtils.lerp(smoothedPitch.current, pitchTarget, 0.08);
      bodyBob.current.rotation.x = smoothedPitch.current;
    }

    /* ── Dump bed + hydraulic rams ───────────────────────────── */
    if (dumpBed.current) {
      const maxTilt = Math.PI * 0.28;
      dumpBed.current.rotation.z = state.tilt * maxTilt;
    }
    // Two hydraulic rams under the bed extend as it rises.
    [hydraulicL.current, hydraulicR.current].forEach(h => {
      if (!h) return;
      h.visible = state.tilt > 0.005;
      h.scale.y = 0.35 + state.tilt * 1.65;
    });

    /* ── Lights ──────────────────────────────────────────────── */
    const now = performance.now();

    // Amber strobe beacons — pulse during reverse and during dump
    const wantStrobe = state.reversing || state.dumping;
    const strobePhase = Math.floor(now / 240) % 2;
    [beacon.current, beaconL.current, beaconR.current].forEach(b => {
      if (!b || !b.material) return;
      b.material.emissiveIntensity = wantStrobe && strobePhase ? 2.6 : 0.30;
    });

    // White reverse lights on the back — illuminate only while reversing
    reverseLights.current.forEach(rl => {
      if (rl && rl.material) rl.material.emissiveIntensity = state.reversing ? 1.6 : 0.0;
    });

    // Red brake lights — bright when braking or fully stopped during dump
    const brakeOn = state.braking || state.phase === 'dumping';
    brakeLights.current.forEach(bl => {
      if (bl && bl.material) bl.material.emissiveIntensity = brakeOn ? 1.8 : 0.55;
    });

    // Headlights — bright when moving forward (travel/exit), dim otherwise
    const movingFwd = (state.phase === 'travel' || state.phase === 'exit');
    headlights.current.forEach(hl => {
      if (hl && hl.material) hl.material.emissiveIntensity = movingFwd ? 1.4 : 0.55;
    });

    prevSpeed.current = state.speed || 0;
  });

  if (!state.visible) return null;

  const L = spec.length, W = spec.width, H = spec.height;
  const wr = spec.wheelRadius, ww = spec.wheelWidth;
  const frontAxleX = L * 0.34;
  const rearAxleX = -L * 0.30;
  const trackHalf = W * 0.45;
  const chassisFloor = wr * 0.55;
  const chassisTop = wr * 1.30;
  const bedFloorY = chassisTop + 0.20;
  const cabFloorY = chassisTop + 0.15;
  const cabH = spec.cabHeight, cabW = spec.cabWidth, cabL = spec.cabLength;
  const cabPosX = L * 0.16, cabPosZ = -W * 0.22;

  return (
    <group ref={root}>
      {/* Ground shadow */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[L * 0.55, 32]} />
        <meshBasicMaterial color="#000" opacity={0.42} transparent depthWrite={false} />
      </mesh>

      {selected && (
        <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[L * 0.58, L * 0.66, 64]} />
          <primitive object={ringMat} attach="material" />
        </mesh>
      )}

      <group ref={bodyBob}>

        {/* Lower chassis frame */}
        <mesh position={[0, chassisFloor, 0]} material={M.chassis} castShadow>
          <boxGeometry args={[L * 0.92, wr * 0.55, W * 0.78]} />
        </mesh>
        {[-1, 1].map(side => (
          <mesh
            key={`rail${side}`}
            position={[0, chassisFloor + wr * 0.32, side * (W * 0.35)]}
            material={M.chassisLight}
            castShadow
          >
            <boxGeometry args={[L * 0.88, wr * 0.30, 0.18]} />
          </mesh>
        ))}

        {/* Fuel tank (right side, under chassis) */}
        <mesh position={[L * 0.05, chassisFloor - 0.18, W * 0.30]} material={M.steel}>
          <cylinderGeometry args={[wr * 0.45, wr * 0.45, L * 0.32, 16]} />
        </mesh>
        {[-1, 1].map(side => (
          <mesh
            key={`tankcap${side}`}
            position={[L * 0.05 + side * L * 0.16, chassisFloor - 0.18, W * 0.30]}
            rotation={[0, 0, Math.PI / 2]}
            material={M.steelDark}
          >
            <cylinderGeometry args={[wr * 0.45, wr * 0.45, 0.06, 16]} />
          </mesh>
        ))}

        {/* Push-plate bumper */}
        <mesh position={[L * 0.48, chassisFloor + wr * 0.30, 0]} material={M.bodyYellowDark} castShadow>
          <boxGeometry args={[L * 0.04, wr * 1.10, W * 0.90]} />
        </mesh>
        {[-0.35, -0.12, 0.12, 0.35].map((zRel, i) => (
          <mesh
            key={`bolt${i}`}
            position={[L * 0.50, chassisFloor + wr * 0.55, zRel * W]}
            rotation={[0, 0, Math.PI / 2]}
            material={M.steelDark}
          >
            <cylinderGeometry args={[0.10, 0.10, 0.05, 8]} />
          </mesh>
        ))}

        {/* Front hood / engine compartment (forward-right, opposite cab) */}
        <mesh position={[L * 0.28, chassisTop + wr * 0.20, W * 0.10]} material={M.bodyYellow} castShadow>
          <boxGeometry args={[L * 0.30, wr * 0.55, W * 0.55]} />
        </mesh>
        <mesh position={[L * 0.28, chassisTop + wr * 0.50, W * 0.10]} material={M.bodyYellowDark}>
          <boxGeometry args={[L * 0.26, 0.04, W * 0.50]} />
        </mesh>

        {/* Front grille */}
        <mesh position={[L * 0.435, chassisTop + wr * 0.20, W * 0.10]} material={M.steelDark}>
          <boxGeometry args={[0.05, wr * 0.45, W * 0.50]} />
        </mesh>
        {Array.from({ length: 9 }).map((_, i) => {
          const zOff = (i - 4) * 0.055 * W;
          return (
            <mesh
              key={`grille${i}`}
              position={[L * 0.445, chassisTop + wr * 0.20, W * 0.10 + zOff]}
              material={M.chrome}
            >
              <boxGeometry args={[0.02, wr * 0.40, 0.04]} />
            </mesh>
          );
        })}

        {/* Headlights — bright in travel/exit, dim otherwise */}
        {[-1, 1].map((side, i) => (
          <group key={`hl${side}`} position={[L * 0.448, chassisTop + wr * 0.65, W * 0.10 + side * W * 0.25]}>
            <mesh
              ref={el => { headlights.current[i] = el; }}
              material={i === 0 ? lightMats.headlightL : lightMats.headlightR}
            >
              <boxGeometry args={[0.04, 0.22, 0.36]} />
            </mesh>
            <mesh position={[-0.025, 0, 0]} material={M.steelDark}>
              <boxGeometry args={[0.04, 0.28, 0.42]} />
            </mesh>
          </group>
        ))}

        {/* Operator cab */}
        <group position={[cabPosX, cabFloorY + cabH * 0.5, cabPosZ]}>
          <mesh material={M.bodyYellow} castShadow>
            <boxGeometry args={[cabL, cabH, cabW]} />
          </mesh>
          <mesh position={[0, cabH * 0.5 + 0.04, 0]} material={M.bodyYellowDark}>
            <boxGeometry args={[cabL * 1.06, 0.10, cabW * 1.08]} />
          </mesh>
          {/* sloped front windshield */}
          <mesh
            position={[cabL * 0.45, cabH * 0.18, 0]}
            rotation={[0, 0, -0.18]}
            material={M.glass}
          >
            <boxGeometry args={[0.08, cabH * 0.62, cabW * 0.86]} />
          </mesh>
          {/* side windows */}
          {[-1, 1].map(s => (
            <mesh
              key={`win${s}`}
              position={[-cabL * 0.05, cabH * 0.18, s * (cabW * 0.50 + 0.005)]}
              material={M.glass}
            >
              <boxGeometry args={[cabL * 0.75, cabH * 0.52, 0.04]} />
            </mesh>
          ))}
          {/* rear window */}
          <mesh position={[-cabL * 0.49, cabH * 0.18, 0]} material={M.glassDark}>
            <boxGeometry args={[0.06, cabH * 0.40, cabW * 0.65]} />
          </mesh>
          {/* door split */}
          {[-1, 1].map(s => (
            <mesh
              key={`door${s}`}
              position={[0, -cabH * 0.10, s * (cabW * 0.50 + 0.008)]}
              material={M.steelDark}
            >
              <boxGeometry args={[0.04, cabH * 0.7, 0.02]} />
            </mesh>
          ))}
          {/* door handles */}
          {[-1, 1].map(s => (
            <mesh
              key={`handle${s}`}
              position={[cabL * 0.1, -cabH * 0.05, s * (cabW * 0.51)]}
              material={M.chrome}
            >
              <boxGeometry args={[0.15, 0.04, 0.04]} />
            </mesh>
          ))}
          {/* side mirror arms */}
          {[-1, 1].map(s => (
            <group key={`mirror${s}`} position={[cabL * 0.42, cabH * 0.18, s * (cabW * 0.6)]}>
              <mesh material={M.steel}>
                <boxGeometry args={[0.04, 0.04, cabW * 0.18]} />
              </mesh>
              <mesh position={[0, 0, s * cabW * 0.12]} material={M.bodyYellowDark}>
                <boxGeometry args={[0.06, 0.24, 0.12]} />
              </mesh>
              <mesh position={[0.04, 0, s * cabW * 0.12]} material={M.glassDark}>
                <boxGeometry args={[0.01, 0.20, 0.10]} />
              </mesh>
            </group>
          ))}
          {/* antenna */}
          <mesh position={[-cabL * 0.40, cabH * 0.60, cabW * 0.35]} material={M.steel}>
            <cylinderGeometry args={[0.015, 0.015, 0.50, 6]} />
          </mesh>
        </group>

        {/* Service ladder */}
        <group position={[L * 0.20, 0, -W * 0.46]}>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={`rung${i}`} position={[0, 0.25 + i * (cabFloorY - 0.15) / 6, 0]} material={M.steelDark}>
              <boxGeometry args={[0.50, 0.04, 0.06]} />
            </mesh>
          ))}
          {[-0.24, 0.24].map((dx, i) => (
            <mesh key={`lrail${i}`} position={[dx, cabFloorY * 0.5, 0]} material={M.steel}>
              <boxGeometry args={[0.04, cabFloorY, 0.06]} />
            </mesh>
          ))}
          <mesh position={[0.12, cabFloorY + 0.5, 0]} material={M.bodyYellow}>
            <boxGeometry args={[0.40, 0.05, 0.05]} />
          </mesh>
        </group>

        {/* Fender flares (front) */}
        {[-1, 1].map(side => (
          <mesh
            key={`ff${side}`}
            position={[frontAxleX, chassisTop + wr * 0.2, side * trackHalf]}
            material={M.bodyYellowDark}
          >
            <boxGeometry args={[wr * 2.4, wr * 0.20, ww * 1.6]} />
          </mesh>
        ))}
        {/* Fender flares (rear) */}
        {[-1, 1].map(side => (
          <mesh
            key={`rf${side}`}
            position={[rearAxleX, chassisTop + wr * 0.2, side * trackHalf]}
            material={M.bodyYellowDark}
          >
            <boxGeometry args={[wr * 2.5, wr * 0.20, ww * 2.6]} />
          </mesh>
        ))}

        {/* Mud flaps behind rear wheels */}
        {[-1, 1].map(side => (
          <mesh
            key={`mud${side}`}
            position={[rearAxleX - wr * 1.4, wr * 0.5, side * trackHalf]}
            material={M.steelDark}
          >
            <boxGeometry args={[0.05, wr * 1.0, ww * 1.8]} />
          </mesh>
        ))}

        {/* Twin exhaust stacks with rain caps */}
        {[0.10, -0.10].map((zRel, i) => (
          <group key={`exgrp${i}`} position={[L * 0.06, chassisTop + cabH + 0.7, cabPosZ + zRel * W * 0.6]}>
            <mesh material={M.exhaust} castShadow>
              <cylinderGeometry args={[0.16, 0.20, 1.7, 14]} />
            </mesh>
            <mesh position={[0, 0.50, 0]} material={M.exhaustHot}>
              <cylinderGeometry args={[0.18, 0.18, 0.40, 14]} />
            </mesh>
            <mesh position={[0, 0.90, 0]} rotation={[0.10, 0, 0]} material={M.exhaustHot}>
              <cylinderGeometry args={[0.20, 0.20, 0.04, 14]} />
            </mesh>
            <mesh position={[0, -0.80, 0]} material={M.steelDark}>
              <boxGeometry args={[0.30, 0.10, 0.30]} />
            </mesh>
          </group>
        ))}

        {/* ── Amber strobe beacons (twin) ─ flash when reversing or dumping
            Standard CAT haul-truck safety feature: amber rotating lamps on the
            roof, lit when the truck is in any reverse motion or actively
            dumping. We model two of them flanking the cab roof so they read
            from any angle. */}
        <mesh
          ref={beacon}
          position={[cabPosX - cabL * 0.2, cabFloorY + cabH + 0.20, cabPosZ + cabW * 0.30]}
          material={lightMats.beaconA}
        >
          <cylinderGeometry args={[0.10, 0.10, 0.20, 14]} />
        </mesh>
        <mesh
          position={[cabPosX - cabL * 0.2, cabFloorY + cabH + 0.05, cabPosZ + cabW * 0.30]}
          material={M.steelDark}
        >
          <cylinderGeometry args={[0.08, 0.10, 0.06, 14]} />
        </mesh>
        <mesh
          ref={beaconL}
          position={[cabPosX - cabL * 0.2, cabFloorY + cabH + 0.20, cabPosZ - cabW * 0.30]}
          material={lightMats.beaconB}
        >
          <cylinderGeometry args={[0.10, 0.10, 0.20, 14]} />
        </mesh>
        <mesh
          position={[cabPosX - cabL * 0.2, cabFloorY + cabH + 0.05, cabPosZ - cabW * 0.30]}
          material={M.steelDark}
        >
          <cylinderGeometry args={[0.08, 0.10, 0.06, 14]} />
        </mesh>

        {/* Roof light bar */}
        <group position={[cabPosX, cabFloorY + cabH + 0.20, cabPosZ]}>
          <mesh material={M.steelDark}>
            <boxGeometry args={[cabL * 0.9, 0.08, 0.10]} />
          </mesh>
          {[-1, 0, 1].map(i => (
            <mesh key={`rl${i}`} position={[i * cabL * 0.28, 0, -0.04]} material={M.headlight}>
              <boxGeometry args={[0.15, 0.10, 0.04]} />
            </mesh>
          ))}
        </group>

        {/* Reflective side stripes */}
        {[-1, 1].map(side => (
          <mesh
            key={`refl${side}`}
            position={[L * 0.04, wr * 0.85, side * (W * 0.40 + 0.02)]}
            material={M.reflectiveStripe}
          >
            <boxGeometry args={[L * 0.5, 0.08, 0.05]} />
          </mesh>
        ))}

        {/* ── Rear-light cluster (red brake + white reverse + amber marker) ──
            Real haul trucks group all rear lighting into a single waterproof
            housing on the back of the chassis. Top row: brake/marker (red),
            middle: reverse (white, illuminates only while reversing),
            bottom: amber turn/marker. */}
        <mesh position={[-L * 0.49, chassisTop * 0.85, 0]} material={M.steelDark}>
          <boxGeometry args={[0.08, wr * 0.90, W * 0.78]} />
        </mesh>
        {/* Brake lights (red, top row) — bright when slowing, dim otherwise */}
        {[-1, 1].map((side, i) => (
          <mesh
            key={`brake${i}`}
            ref={el => { brakeLights.current[i] = el; }}
            position={[-L * 0.495, chassisTop * 0.85 + wr * 0.20, side * W * 0.30]}
            material={lightMats.brake}
          >
            <boxGeometry args={[0.05, 0.14, 0.26]} />
          </mesh>
        ))}
        {/* Reverse lights (white, middle row) — on only while reversing */}
        {[-1, 1].map((side, i) => (
          <mesh
            key={`rev${i}`}
            ref={el => { reverseLights.current[i] = el; }}
            position={[-L * 0.495, chassisTop * 0.85, side * W * 0.30]}
            material={lightMats.reverse}
          >
            <boxGeometry args={[0.05, 0.12, 0.20]} />
          </mesh>
        ))}
        {/* Center amber marker (always lit dimly) */}
        <mesh position={[-L * 0.495, chassisTop * 0.85 - wr * 0.20, 0]} material={M.amber}>
          <boxGeometry args={[0.05, 0.10, 0.20]} />
        </mesh>

        {/* ── Hydraulic dump rams (twin, mounted under the bed) ─────
            Each ram is a steel sleeve with a chrome rod that telescopes
            out as the bed rises. Mounted on either side of the centerline
            for symmetric lift, like real Cat OEM hoists. */}
        {[-1, 1].map((side, i) => (
          <group
            key={`ram${i}`}
            ref={i === 0 ? hydraulicL : hydraulicR}
            position={[-L * 0.18, chassisTop + 0.05, side * (W * 0.18)]}
          >
            {/* Outer sleeve (steel) */}
            <mesh material={M.steel}>
              <cylinderGeometry args={[0.16, 0.16, 1.0, 14]} />
            </mesh>
            {/* Chrome piston rod (extends as scale.y grows) */}
            <mesh position={[0, 0.55, 0]} material={M.chrome}>
              <cylinderGeometry args={[0.10, 0.10, 1.0, 14]} />
            </mesh>
            {/* Mounting clevis at bottom */}
            <mesh position={[0, -0.5, 0]} material={M.steelDark}>
              <torusGeometry args={[0.09, 0.04, 8, 16]} />
            </mesh>
            {/* Hydraulic hose stub (visible behind the sleeve) */}
            <mesh position={[-0.12, -0.4, 0]} rotation={[0, 0, Math.PI / 6]} material={M.steelDark}>
              <cylinderGeometry args={[0.04, 0.04, 0.30, 8]} />
            </mesh>
          </group>
        ))}

        {/* DUMP BED — tapered, with spill guard */}
        <group position={[-L * 0.42, bedFloorY, 0]} ref={dumpBed}>
          {/* Floor */}
          <mesh position={[spec.bedLength * 0.5, 0.10, 0]} material={M.bodyYellow} castShadow>
            <boxGeometry args={[spec.bedLength, 0.18, spec.bedWidth * 0.92]} />
          </mesh>

          {/* Tapered side walls — outward lean ~11° */}
          {[-1, 1].map(side => {
            const tilt = side * 0.20;
            return (
              <group
                key={`sw${side}`}
                position={[spec.bedLength * 0.5, spec.bedHeight * 0.5, side * (spec.bedWidth * 0.48)]}
                rotation={[tilt, 0, 0]}
              >
                <mesh material={M.bodyYellowDark} castShadow>
                  <boxGeometry args={[spec.bedLength, spec.bedHeight, 0.12]} />
                </mesh>
                <mesh
                  position={[0, spec.bedHeight * 0.5 + 0.05, side * 0.10]}
                  material={M.bodyYellowEdge}
                >
                  <boxGeometry args={[spec.bedLength * 1.01, 0.10, 0.30]} />
                </mesh>
                {[-0.35, -0.1, 0.15, 0.40].map((xRel, i) => (
                  <mesh
                    key={`rib${i}`}
                    position={[xRel * spec.bedLength, 0, side * 0.06]}
                    material={M.bodyYellowEdge}
                  >
                    <boxGeometry args={[0.10, spec.bedHeight, 0.06]} />
                  </mesh>
                ))}
              </group>
            );
          })}

          {/* Spill guard — vertical front wall */}
          <mesh
            position={[spec.bedLength * 0.96, spec.bedHeight * 0.5, 0]}
            material={M.bodyYellowDark}
            castShadow
          >
            <boxGeometry args={[0.14, spec.bedHeight, spec.bedWidth * 0.92]} />
          </mesh>
          {/* Spill guard — sloped overhang above cab */}
          <group position={[spec.bedLength * 1.00, spec.bedHeight, 0]} rotation={[0, 0, -0.55]}>
            <mesh material={M.bodyYellow} castShadow>
              <boxGeometry args={[spec.bedHeight * 1.6, 0.14, spec.bedWidth * 0.96]} />
            </mesh>
            <mesh position={[0, -0.10, 0]} material={M.bodyYellowEdge}>
              <boxGeometry args={[spec.bedHeight * 1.55, 0.04, spec.bedWidth * 0.94]} />
            </mesh>
          </group>

          {/* Material load */}
          {state.tilt < 0.85 && (
            <group position={[spec.bedLength * 0.50, spec.bedHeight * 0.35, 0]}>
              <mesh material={M.load}>
                <boxGeometry args={[spec.bedLength * 0.86, spec.bedHeight * 0.50, spec.bedWidth * 0.84]} />
              </mesh>
              <mesh position={[0, spec.bedHeight * 0.30, 0]} material={M.load}>
                <boxGeometry args={[spec.bedLength * 0.62, spec.bedHeight * 0.20, spec.bedWidth * 0.62]} />
              </mesh>
            </group>
          )}

          {/* Bed pivot pins */}
          {[-1, 1].map(side => (
            <mesh
              key={`pivot${side}`}
              position={[0, 0, side * (spec.bedWidth * 0.48)]}
              rotation={[Math.PI / 2, 0, 0]}
              material={M.chrome}
            >
              <cylinderGeometry args={[0.12, 0.12, 0.18, 12]} />
            </mesh>
          ))}
        </group>

        {/* Rear license/data panel */}
        <mesh position={[-L * 0.495, chassisFloor + wr * 0.10, -W * 0.18]} material={M.bodyYellowEdge}>
          <boxGeometry args={[0.03, 0.30, 0.50]} />
        </mesh>
      </group>

      {/* ── FRONT AXLE — independent steering knuckles ───────────
          Real haul trucks pivot each front wheel around its own king-pin
          (a vertical hinge near the wheel hub). We wrap each wheel hub in
          its own steerable group so only the wheels turn — the axle bar
          beneath them stays fixed. */}
      <group position={[frontAxleX, wr, 0]}>
        {/* Static axle housing — runs between the two king-pins */}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={M.chassis} castShadow>
          <cylinderGeometry args={[wr * 0.20, wr * 0.20, trackHalf * 2 - wr * 0.4, 16]} />
        </mesh>
        {/* King-pin posts (vertical pivots) — visual indication of where
            the steering knuckle hinges */}
        {[-1, 1].map((side, i) => (
          <mesh
            key={`kingpin${i}`}
            position={[0, wr * 0.05, side * (trackHalf - wr * 0.05)]}
            material={M.steel}
          >
            <cylinderGeometry args={[wr * 0.10, wr * 0.10, wr * 0.45, 10]} />
          </mesh>
        ))}
        {[-1, 1].map((side, i) => (
          <group
            key={`fw${i}`}
            ref={i === 0 ? frontWheelL : frontWheelR}
            position={[0, 0, side * trackHalf]}
          >
            {/* Tie-rod stub (a short bar visible behind the wheel — shows
                that steering is mechanically linked) */}
            <mesh position={[-wr * 0.55, 0, 0]} material={M.steel}>
              <boxGeometry args={[wr * 0.4, wr * 0.10, wr * 0.10]} />
            </mesh>
            <mesh
              ref={el => { frontWheels.current[i] = el; }}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[wr, wr, ww, 28]} />
              <primitive object={M.tire} attach="material" />
            </mesh>
            <mesh position={[0, 0, side * ww * 0.45]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[wr * 0.95, wr * 0.95, 0.04, 28]} />
              <primitive object={M.tireWall} attach="material" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[wr * 0.42, wr * 0.42, ww * 1.04, 18]} />
              <primitive object={M.hub} attach="material" />
            </mesh>
            {Array.from({ length: 8 }).map((_, k) => {
              const a = (k / 8) * Math.PI * 2;
              const rad = wr * 0.30;
              return (
                <mesh
                  key={`lug${k}`}
                  position={[Math.cos(a) * rad, Math.sin(a) * rad, side * ww * 0.45]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={M.hubBolt}
                >
                  <cylinderGeometry args={[0.10, 0.10, ww * 0.18, 6]} />
                </mesh>
              );
            })}
            <mesh position={[0, 0, side * ww * 0.48]} rotation={[0, 0, Math.PI / 2]} material={M.steelDark}>
              <cylinderGeometry args={[wr * 0.18, wr * 0.18, 0.05, 14]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* REAR AXLE (dual tires per side) */}
      <group position={[rearAxleX, wr, 0]}>
        {[-1, 1].map(side => (
          <group key={`rw${side}`}>
            {[-1, 1].map((inner, idx) => {
              const zPos = side * (trackHalf - inner * ww * 0.55);
              return (
                <group key={`rwpair${side}-${idx}`} position={[0, 0, zPos]}>
                  <mesh
                    ref={el => { rearWheels.current.push(el); }}
                    rotation={[0, 0, Math.PI / 2]}
                    castShadow
                  >
                    <cylinderGeometry args={[wr, wr, ww * 0.95, 28]} />
                    <primitive object={M.tire} attach="material" />
                  </mesh>
                  <mesh rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[wr * 0.42, wr * 0.42, ww * 0.97, 18]} />
                    <primitive object={M.hub} attach="material" />
                  </mesh>
                </group>
              );
            })}
            <mesh
              position={[0, 0, side * (trackHalf + ww * 0.5)]}
              rotation={[0, 0, Math.PI / 2]}
              material={M.steelDark}
            >
              <cylinderGeometry args={[wr * 0.20, wr * 0.20, 0.05, 14]} />
            </mesh>
            {Array.from({ length: 8 }).map((_, k) => {
              const a = (k / 8) * Math.PI * 2;
              const rad = wr * 0.30;
              return (
                <mesh
                  key={`rlug${side}-${k}`}
                  position={[Math.cos(a) * rad, Math.sin(a) * rad, side * (trackHalf + ww * 0.5)]}
                  rotation={[0, 0, Math.PI / 2]}
                  material={M.hubBolt}
                >
                  <cylinderGeometry args={[0.10, 0.10, ww * 0.16, 6]} />
                </mesh>
              );
            })}
          </group>
        ))}
        <mesh material={M.chassisLight} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.30, 0.30, W * 0.82, 14]} />
        </mesh>
      </group>
    </group>
  );
}
