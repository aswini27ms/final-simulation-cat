import ScenarioPicker from './ScenarioPicker';

export default function TopBar({ plan, simTime, onOpenAbout, scenarios, onPickScenario }) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">CAT</div>
        <div>
          <div className="brand-title">Yard Plan Simulator</div>
          <div className="brand-sub">Phase 3 · v5.5 conflict-resolved</div>
        </div>
      </div>

      <div className="topbar-meta">
        <ScenarioPicker
          scenarios={scenarios}
          currentId={plan.scenario_id}
          onPick={onPickScenario}
        />

        <div className="meta-item">
          <span className="meta-label">Trucks placed</span>
          <span className="meta-value">{plan.metrics.total_planned_trucks} / {plan.metrics.total_planned_trucks + plan.metrics.total_rejected_trucks}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Avg spacing</span>
          <span className="meta-value">{plan.metrics.average_achieved_spacing_m.toFixed(2)} m</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Gap closed</span>
          <span className="meta-value">{plan.metrics.gap_closed_vs_autonomous_pct.toFixed(0)}%</span>
        </div>

        <div className="status-pill">
          <span className="dot" />
          {plan.system_status.replace(/_/g, ' ')}
        </div>

        <button className="topbar-about-btn" onClick={onOpenAbout}>
          About this plan
        </button>
      </div>
    </header>
  );
}
