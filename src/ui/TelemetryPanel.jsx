import { truckStateAt, phaseLabel, fleetCounts, formatTime } from '../data/pathing';
import { specFor } from '../data/truckSpecs';
import { truckDisplayName } from '../data/truckNames';

export default function TelemetryPanel({ plan, simTime, selectedId }) {
  const truckIndex = plan.trucks.findIndex(t => t.truck_id === selectedId);
  const truck = plan.trucks[truckIndex] || plan.trucks[0];
  const displayName = truckDisplayName(truckIndex >= 0 ? truckIndex : 0);
  const spec = specFor(truck.truck_code);
  const state = truckStateAt(truck, simTime);
  const counts = fleetCounts(plan.trucks, simTime);

  const localT = Math.max(0, simTime - truck.time_slot_start_s);
  const remaining = Math.max(0, truck.time_slot_end_s - simTime);

  return (
    <aside className="side">
      <div className="side-head">
        <p className="eyebrow">Telemetry</p>
        <h2 className="rail-title">{displayName}</h2>
      </div>
      <div className="side-body">

        {/* Fleet KPIs */}
        <div className="kpi-row">
          <div className="kpi-tile"><div className="v">{counts.queued}</div><div className="l">Queued</div></div>
          <div className="kpi-tile"><div className="v">{counts.active}</div><div className="l">Active</div></div>
          <div className="kpi-tile"><div className="v">{counts.done}</div><div className="l">Done</div></div>
        </div>

        {/* Live truck telemetry */}
        <section className="tel-section">
          <h3 className="tel-section-title">Live status</h3>
          <div className="tel-grid">
            <Stat label="Phase" value={phaseLabel(state.phase)} accent />
            <Stat label="Model" value={spec.name} />
            <Stat label="Payload" value={spec.payload_t} unit="t" />
            <Stat label="Class" value={spec.class} />
            <Stat label="Elapsed" value={formatTime(localT)} unit="" />
            <Stat label="Remaining" value={formatTime(remaining)} unit="" />
            <Stat label="Progress" value={(state.progress * 100).toFixed(0)} unit="%" accent />
            <Stat label="Score" value={truck.candidate_score.toFixed(0)} unit="" ok={truck.candidate_score > 100} />
          </div>
        </section>

        {/* Plan parameters */}
        <section className="tel-section">
          <h3 className="tel-section-title">Plan parameters</h3>
          <div className="tel-grid">
            <Stat label="Route distance" value={truck.route_distance_m.toFixed(0)} unit="m" />
            <Stat label="Cycle time" value={(truck.total_time_s / 60).toFixed(1)} unit="min" />
            <Stat label="Required spacing" value={truck.required_spacing_m.toFixed(2)} unit="m" />
            <Stat label="Achieved" value={truck.achieved_spacing_m.toFixed(2)} unit="m" accent />
            <Stat label="Pile radius" value={truck.pile_radius_m.toFixed(2)} unit="m" />
            <Stat label="Turn radius" value={truck.turning_radius_m.toFixed(1)} unit="m" />
          </div>
        </section>

        {/* Safety checks */}
        <section className="tel-section">
          <h3 className="tel-section-title">Safety checks</h3>
          <Check label="Polygon isolation" pass={passy(truck.polygon_isolation_check)} />
          <Check label="Turning feasibility" pass={passy(truck.turning_feasibility_check)} />
          <Check label="Collision audit" pass={passy(truck.collision_status, ['SAFE', 'CONFLICT_FREE', 'CLEAR'])} />
          <Check label="Deadlock audit" pass={passy(truck.deadlock_status, ['CLEAR', 'DEADLOCK_FREE', 'SAFE'])} />
        </section>

        {/* Plan summary */}
        <section className="tel-section">
          <h3 className="tel-section-title">Plan summary</h3>
          <div className="tel-grid">
            <Stat label="Trucks placed" value={plan.metrics.total_planned_trucks} />
            <Stat label="Success" value={plan.metrics.success_rate_pct.toFixed(0)} unit="%" ok />
            <Stat label="Avg spacing" value={plan.metrics.average_achieved_spacing_m.toFixed(2)} unit="m" />
            <Stat label="vs autonomous" value={`+${plan.metrics.improvement_vs_autonomous_pct.toFixed(1)}`} unit="%" accent />
          </div>
        </section>

      </div>
    </aside>
  );
}

function Stat({ label, value, unit, accent, warn, ok }) {
  const cls = ['tel-stat-value', accent && 'accent', warn && 'warn', ok && 'ok'].filter(Boolean).join(' ');
  return (
    <div className="tel-stat">
      <span className="tel-stat-label">{label}</span>
      <span className={cls}>
        {value}{unit ? <span className="tel-stat-unit">{unit}</span> : null}
      </span>
    </div>
  );
}

function passy(v, goodList) {
  if (v === true) return true;
  if (v === false) return false;
  if (typeof v === 'string') {
    const good = goodList || ['PASS', 'SAFE', 'CLEAR', 'OK'];
    return good.includes(v.toUpperCase());
  }
  return true; // missing data treated as pass
}

function Check({ label, pass }) {
  return (
    <div className="check-row">
      <span className="label">{label}</span>
      <span className={`status ${pass ? 'pass' : 'fail'}`}>{pass ? 'Pass' : 'Fail'}</span>
    </div>
  );
}
