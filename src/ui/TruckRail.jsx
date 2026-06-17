import { truckStateAt, phaseLabel, fleetCounts } from '../data/pathing';
import { specFor } from '../data/truckSpecs';
import { TruckSilhouette, PhaseGlyph } from './Icons';

const SHORT_PHASE = {
  queued:  'Queued',
  travel:  'En route',
  align:   'Backing',
  dumping: 'Dumping',
  exit:    'Exiting',
  done:    'Complete',
};

export default function TruckRail({ plan, simTime, selectedId, onSelect }) {
  const counts = fleetCounts(plan.trucks, simTime);
  return (
    <aside className="rail">
      <div className="rail-head">
        <div className="rail-head-row">
          <div>
            <p className="eyebrow">Fleet · {plan.scenario_id}</p>
            <h2 className="rail-title">Haul trucks</h2>
          </div>
          <div className="rail-head-count" title="Active / Total">
            <span className="rail-head-count-num">{counts.active}</span>
            <span className="rail-head-count-sep">/</span>
            <span className="rail-head-count-tot">{plan.trucks.length}</span>
          </div>
        </div>
      </div>
      <div className="rail-list" role="list">
        {plan.trucks.map(t => {
          const spec = specFor(t.truck_code);
          const state = truckStateAt(t, simTime);
          const active = selectedId === t.truck_id;
          // E.g. "CAT_797F_1" -> code "797F", number "1"
          const idPart = t.truck_id.replace('CAT_', '');
          const [code, num] = idPart.split('_');
          return (
            <button
              key={t.truck_id}
              className={`truck-card ${active ? 'active' : ''} phase-${state.phase}`}
              onClick={() => onSelect(t.truck_id)}
              role="listitem"
              aria-pressed={active}
              style={{ '--accent': spec.accent }}
              title={phaseLabel(state.phase)}
            >
              <div className="truck-card-silhouette" aria-hidden>
                <TruckSilhouette size={36} />
              </div>
              <div className="truck-card-main">
                <div className="truck-card-id">
                  <span className="truck-prefix">CAT</span>{' '}
                  <span className="truck-model">{code}</span>
                  <span className="truck-num">#{num}</span>
                </div>
                <div className="truck-card-meta">
                  <span>{spec.payload_t}t</span>
                  <span className="truck-card-meta-dot">·</span>
                  <span>{(t.achieved_spacing_m).toFixed(2)}m gap</span>
                </div>
              </div>
              <div className={`phase-chip phase-${state.phase}`}>
                <PhaseGlyph phase={state.phase} />
                <span>{SHORT_PHASE[state.phase] || state.phase}</span>
              </div>
              <div className="truck-progress">
                <div className="truck-progress-fill" style={{ width: `${state.progress * 100}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
