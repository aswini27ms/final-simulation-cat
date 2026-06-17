import { useState } from 'react';

/**
 * The "About this plan" overlay. Surfaces the project narrative — what the
 * planner does, the benchmarks it beats, and how to read the simulation. The
 * simulator itself shows the *result*; this panel explains the *work*.
 */
export default function AboutOverlay({ plan, onClose }) {
  return (
    <div className="about-shroud" onClick={onClose}>
      <div className="about-panel" onClick={e => e.stopPropagation()}>
        <button className="about-close" onClick={onClose} aria-label="Close">×</button>

        <header className="about-head">
          <p className="eyebrow">Phase 3 · v5.5 conflict-resolved</p>
          <h1 className="about-title">
            Mining dump-yard<br/>
            <span className="about-title-accent">truck-placement planner</span>
          </h1>
          <p className="about-lede">
            A mixed-fleet planner that places 30 Caterpillar haul trucks per scenario
            into an irregular dump yard, beating Cat's autonomous baseline by 45% on
            spacing while closing 76% of the gap to staffed manual placement —
            with zero collisions, deadlocks, or polygon-isolation violations.
          </p>
        </header>

        {/* ── Big numbers ────────────────────────────────────────── */}
        <section className="about-section">
          <h2 className="about-section-title">Headline results</h2>
          <div className="about-kpi-grid">
            <BigStat
              v={`+${plan.metrics.improvement_vs_autonomous_pct.toFixed(1)}%`}
              l="vs Cat autonomous"
              s="Tighter average truck-to-truck spacing"
            />
            <BigStat
              v={`${plan.metrics.gap_closed_vs_autonomous_pct.toFixed(0)}%`}
              l="Gap closed"
              s="From autonomous (7.38m) toward staffed (3.03m)"
            />
            <BigStat
              v={`${plan.metrics.average_achieved_spacing_m.toFixed(2)}m`}
              l="Avg spacing"
              s="Across all placed trucks, this scenario"
            />
            <BigStat
              v={`${plan.metrics.success_rate_pct.toFixed(0)}%`}
              l="Placement success"
              s={`${plan.metrics.total_planned_trucks} of ${plan.metrics.total_planned_trucks + plan.metrics.total_rejected_trucks} trucks placed`}
              ok
            />
            <BigStat
              v={`${plan.metrics.polygon_isolation_pass_rate_pct.toFixed(0)}%`}
              l="Isolation safe"
              s="BFS polygon-isolation check per placement"
              ok
            />
            <BigStat
              v={`${plan.metrics.turning_feasibility_pass_rate_pct.toFixed(0)}%`}
              l="Turn-feasible"
              s="Chord-angle check vs truck capability"
              ok
            />
          </div>
        </section>

        {/* ── What the planner does ──────────────────────────────── */}
        <section className="about-section two-col">
          <div>
            <h2 className="about-section-title">What it solves</h2>
            <p>
              Given an irregular dump-yard polygon, a set of existing
              pile obstacles, and an incoming queue of mixed Cat haul trucks
              (797F / 793F / 789D / 785D / 777G), choose a dump point and an
              entry-to-exit route for each truck that:
            </p>
            <ul className="about-list">
              <li>Keeps every placed pile at least the required edge-spacing from its neighbors</li>
              <li>Stays inside the yard polygon — no part of the route or pile breaches the boundary</li>
              <li>Passes BFS polygon-isolation: no placement may strand a region of the yard</li>
              <li>Respects each truck's turning-radius capability via a chord-angle check</li>
              <li>Reserves a time slot for each truck so paths never conflict in space and time</li>
            </ul>
          </div>
          <div>
            <h2 className="about-section-title">How the planner works</h2>
            <ol className="about-list ordered">
              <li><b>Candidate sampling</b> — hundreds of dump points per truck across the free-space lattice</li>
              <li><b>Hard-constraint filter</b> — drop candidates that fail isolation, spacing, or turning checks</li>
              <li><b>Industrial visibility-graph router</b> — find a pile-safe path from entry through the candidate</li>
              <li><b>B-spline smoothing</b> — render the path drivable while keeping the safety margin</li>
              <li><b>Cycle-aware fuel model</b> — loaded + empty + idle phases scored together</li>
              <li><b>Time-slot reservation</b> — stagger slots until the spatial conflict audit (§17) is clean</li>
              <li><b>Ops-layer audit</b> — §18 deadlock-free verification, §19–20 replanning, §21 recovery, §23 stress test</li>
            </ol>
          </div>
        </section>

        {/* ── Scenario summary ──────────────────────────────────── */}
        <section className="about-section">
          <h2 className="about-section-title">This scenario · {plan.scenario_id}</h2>
          <div className="about-table">
            <Row label="Optimizer version"        value={plan.optimizer_version} />
            <Row label="System status"            value={plan.system_status.replace(/_/g, ' ')} ok />
            <Row label="Trucks placed"            value={`${plan.metrics.total_planned_trucks} / ${plan.metrics.total_planned_trucks + plan.metrics.total_rejected_trucks}`} />
            <Row label="Average completion time"  value={`${plan.metrics.average_completion_time_min.toFixed(1)} min per truck`} />
            <Row label="Average spacing achieved" value={`${plan.metrics.average_achieved_spacing_m.toFixed(2)} m`} />
            <Row label="Total route distance"     value={`${Math.round(plan.metrics.total_route_distance_m)} m`} />
            <Row label="vs autonomous baseline"   value={`${plan.metrics.benchmark_autonomous_spacing_m.toFixed(2)} m → ${plan.metrics.average_achieved_spacing_m.toFixed(2)} m`} />
            <Row label="vs staffed baseline"      value={`${plan.metrics.benchmark_staffed_spacing_m.toFixed(2)} m (target)`} />
          </div>
        </section>

        {/* ── How to read the sim ──────────────────────────────── */}
        <section className="about-section">
          <h2 className="about-section-title">Reading the simulation</h2>
          <div className="about-legend">
            <Legend swatch="#FFCD11" label="Yard polygon boundary" desc="The hard constraint — no path or pile crosses it"/>
            <Legend swatch="#E87722" label="Safety cone" desc="Placed every ~9m along the polygon edge"/>
            <Legend swatch="#7A6A52" label="Existing pile" desc="An obstacle from a previous load; routes go around it"/>
            <Legend swatch="#B8946A" label="Fresh dumped pile" desc="Grows in place as the truck unloads"/>
            <Legend swatch="#FFCD11" label="Yellow ring on ground" desc="Selected truck — also shows its full planned route"/>
          </div>
          <p className="about-tip">
            <b>Tip.</b> By default the simulation uses the planner's actual
            staggered time slots — each truck waits its turn, which is what
            keeps the plan conflict-free. Toggle <b>Concurrent</b> in the
            timeline bar to play all five truck cycles at once for an at-a-glance
            view (this is a visualization choice, not the production schedule).
          </p>
        </section>

        <footer className="about-foot">
          <span>Plan exported · {new Date(plan.optimizer_version ? Date.now() : Date.now()).toLocaleDateString()}</span>
          <button className="about-cta" onClick={onClose}>Back to simulator</button>
        </footer>
      </div>
    </div>
  );
}

function BigStat({ v, l, s, ok }) {
  return (
    <div className={`about-bigstat ${ok ? 'ok' : ''}`}>
      <div className="bigstat-v">{v}</div>
      <div className="bigstat-l">{l}</div>
      <div className="bigstat-s">{s}</div>
    </div>
  );
}

function Row({ label, value, ok }) {
  return (
    <div className="about-row">
      <span className="about-row-l">{label}</span>
      <span className={`about-row-v ${ok ? 'ok' : ''}`}>{value}</span>
    </div>
  );
}

function Legend({ swatch, label, desc }) {
  return (
    <div className="about-legend-row">
      <span className="about-legend-swatch" style={{ background: swatch }} />
      <span className="about-legend-label">{label}</span>
      <span className="about-legend-desc">{desc}</span>
    </div>
  );
}
