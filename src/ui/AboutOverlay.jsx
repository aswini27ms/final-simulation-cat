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
            This planner does more than squeeze trucks into a tighter footprint. It builds a
            realistic operating rhythm for a constrained mining yard, balancing spacing,
            turning geometry, obstacle avoidance, and temporal sequencing so the layout
            remains safe, efficient, and surprisingly resilient under pressure.
          </p>
          <p className="about-lede about-lede-2">
            In each scenario, the system evaluates a dense field of possible dump points and
            routes, then filters them through a hard safety layer before it commits to a
            final arrangement. The result is a plan that feels less like a static map and more
            like a working dispatch strategy for a high-throughput haul cycle.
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
              <li><b>Candidate sampling</b> — explores hundreds of dump-point possibilities per truck across the free-space lattice.</li>
              <li><b>Hard-constraint filter</b> — removes placements that violate isolation, spacing, boundary, or turning limits before anything is visualized.</li>
              <li><b>Industrial visibility-graph router</b> — builds a pile-safe corridor from entry to dump point while respecting the yard's geometry.</li>
              <li><b>B-spline smoothing</b> — turns the raw route into something that feels drivable, not just mathematically valid.</li>
              <li><b>Cycle-aware fuel model</b> — balances loaded travel, empty travel, and wait time so the plan reflects real haul-cycle cost.</li>
              <li><b>Time-slot reservation</b> — staggers dispatch windows until the spatial conflict audit is clean and the flow remains orderly.</li>
              <li><b>Ops-layer audit</b> — checks deadlock risk, replans when needed, and stress-tests the layout for recovery and congestion resilience.</li>
            </ol>
          </div>
        </section>

        <section className="about-section">
          <h2 className="about-section-title">Why this plan matters</h2>
          <p className="about-brief">
            The value of this planner is not only tighter packing. It is the way it preserves
            operational calm inside a messy, irregular yard where every extra meter of spacing
            can quickly become a bottleneck.
          </p>
          <div className="about-effect-grid">
            <article className="about-effect-card">
              <span className="about-effect-badge">01</span>
              <h3>Density without chaos</h3>
              <p>It compresses the footprint intelligently, but never at the cost of safety or unplanned congestion.</p>
            </article>
            <article className="about-effect-card">
              <span className="about-effect-badge">02</span>
              <h3>Flow stabilization</h3>
              <p>Time-slot reservation and routing discipline keep vehicles from bunching up near chokepoints.</p>
            </article>
            <article className="about-effect-card">
              <span className="about-effect-badge">03</span>
              <h3>Recovery resilience</h3>
              <p>Even when one truck is delayed or a route becomes less viable, the plan still keeps the wider yard usable.</p>
            </article>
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
            keeps the plan conflict-free and visually readable. Toggle <b>Concurrent</b> in the
            timeline bar to play all five truck cycles at once for a faster, more dramatic
            sense of flow; that mode is meant for inspection, not for the operational schedule itself.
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
