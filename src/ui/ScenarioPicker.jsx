import { useState, useRef, useEffect } from 'react';

/**
 * Scenario picker — opens a panel grouped by base yard, with each yard's
 * variants (orig + augmentations) listed. The user picks a scenario and the
 * whole simulation reloads with its plan and yard geometry.
 */
export default function ScenarioPicker({ scenarios, currentId, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Group scenarios by yard_num for the picker
  const groups = {};
  for (const s of scenarios) {
    (groups[s.yard_num] ||= []).push(s);
  }

  const current = scenarios.find(s => s.scenario_id === currentId);

  return (
    <div className="picker" ref={ref}>
      <button className="picker-trigger" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="picker-label">Scenario</span>
        <span className="picker-value">{current?.scenario_id ?? '—'}</span>
        <svg className="picker-chev" viewBox="0 0 12 12" width="10" height="10">
          <path d="M2 4 L6 8 L10 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {open && (
        <div className="picker-pop">
          <div className="picker-pop-head">
            <p className="eyebrow">All scenarios · {scenarios.length} total</p>
            <p className="picker-help">
              Each base yard has an original layout plus augmented variants where
              the planner stress-tested its solution under randomized pile shifts.
            </p>
          </div>
          <div className="picker-grid">
            {Object.entries(groups).map(([yardNum, list]) => (
              <div key={yardNum} className="picker-group">
                <div className="picker-group-head">Yard {yardNum}</div>
                <div className="picker-group-list">
                  {list.map(s => (
                    <button
                      key={s.scenario_id}
                      className={`picker-item ${s.scenario_id === currentId ? 'active' : ''}`}
                      onClick={() => { onPick(s.scenario_id); setOpen(false); }}
                    >
                      <span className="picker-item-variant">{s.variant.replace('_', ' ')}</span>
                      <span className="picker-item-stats">
                        {s.metrics.average_achieved_spacing_m.toFixed(2)}m · {s.metrics.gap_closed_vs_autonomous_pct.toFixed(0)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
