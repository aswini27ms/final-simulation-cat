import { useMemo, useState, Suspense } from 'react';

import scenariosData from './data/scenarios.json';
import { totalDuration, formatTime, applyMode } from './data/pathing';
import { useSimulation } from './hooks/useSimulation';

import Scene3D from './scene/Scene3D';
import TopBar from './ui/TopBar';
import TruckRail from './ui/TruckRail';
import TelemetryPanel from './ui/TelemetryPanel';
import Timeline from './ui/Timeline';
import AboutOverlay from './ui/AboutOverlay';

// Default to the first scenario (yard_091_orig), but expose all 30 for switching.
const DEFAULT_SCENARIO = 'yard_091_orig';

export default function App() {
  const [scenarioId, setScenarioId] = useState(DEFAULT_SCENARIO);
  const [mode, setMode] = useState('staggered');
  const [aboutOpen, setAboutOpen] = useState(false);

  // Find the chosen scenario; fall back to the first if the id is invalid.
  const baseScenario = useMemo(() => (
    scenariosData.find(s => s.scenario_id === scenarioId) || scenariosData[0]
  ), [scenarioId]);

  const [selectedId, setSelectedId] = useState(baseScenario.trucks[0].truck_id);

  // Reset selected truck whenever the scenario changes — old truck_ids may not
  // exist in the new scenario, or refer to different stop/dump points.
  const plan = useMemo(() => ({
    ...baseScenario,
    trucks: applyMode(baseScenario.trucks, mode),
  }), [baseScenario, mode]);

  const duration = useMemo(() => totalDuration(plan.trucks), [plan]);
  const sim = useSimulation(duration);

  // When the user picks a different scenario, reset the sim clock + selection.
  const handlePickScenario = (id) => {
    setScenarioId(id);
    const next = scenariosData.find(s => s.scenario_id === id);
    if (next) setSelectedId(next.trucks[0].truck_id);
    sim.reset();
  };

  return (
    <div className="app">
      <TopBar
        plan={plan}
        simTime={sim.t}
        onOpenAbout={() => setAboutOpen(true)}
        scenarios={scenariosData}
        onPickScenario={handlePickScenario}
      />

      <TruckRail
        plan={plan}
        simTime={sim.t}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <main className="stage">
        <Suspense fallback={<div className="loading">Loading site</div>}>
          <div className="stage-canvas">
            <Scene3D
              key={scenarioId + '|' + mode}    /* force fresh mount on scenario change */
              plan={plan}
              simTime={sim.t}
              selectedTruckId={selectedId}
              onSelectTruck={setSelectedId}
              simSpeed={sim.speed}
            />
          </div>
        </Suspense>

        <div className="stage-overlay">
          <div className="stage-corner tl crosshair">
            <span className="label">Sim clock</span>
            <span className="value accent">{formatTime(sim.t)}</span>
          </div>
          <div className="stage-corner tr crosshair">
            <span className="label">{mode === 'concurrent' ? 'Mode' : 'Optimizer'}</span>
            <span className="value">{mode === 'concurrent' ? 'CONCURRENT VIEW' : plan.optimizer_version}</span>
          </div>
          <div className="stage-corner bl crosshair">
            <span className="label">Yard area</span>
            <span className="value">~{Math.round(estPolygonArea(plan.yard.polygon)).toLocaleString()} m²</span>
          </div>
          <div className="stage-corner br crosshair">
            <span className="label">Drag to rotate · Scroll to zoom</span>
          </div>
        </div>
      </main>

      <TelemetryPanel plan={plan} simTime={sim.t} selectedId={selectedId} />

      <Timeline
        t={sim.t}
        duration={duration}
        playing={sim.playing}
        speed={sim.speed}
        setSpeed={sim.setSpeed}
        onToggle={sim.toggle}
        onReset={sim.reset}
        onSeek={sim.seek}
        onStep={sim.step}
        plan={plan}
        mode={mode}
        setMode={(m) => { setMode(m); sim.reset(); }}
      />

      {aboutOpen && (
        <AboutOverlay plan={plan} onClose={() => setAboutOpen(false)} />
      )}
    </div>
  );
}

function estPolygonArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}
