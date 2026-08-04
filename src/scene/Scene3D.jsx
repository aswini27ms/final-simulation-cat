import { Suspense, useMemo, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Sky } from '@react-three/drei';
import * as THREE from 'three';

import Truck from './Truck';
import DumpParticles, { DustTrail } from './DumpParticles';
import {
  Ground, YardBoundary, ExistingPile, DumpedPile,
  EntryGate, RouteLine, PointMarkers,
} from './Yard';
import { truckStateAt } from '../data/pathing';
import { specFor } from '../data/truckSpecs';

const YARD_COORD_OFFSETS = {
  yard_092_orig: [25, 25],
  yard_093_orig: [25, 25],
  yard_095_aug_7: [0, -25],
  yard_097_orig: [-25, -25],
  yard_097_aug_2: [25, 25],
  yard_097_aug_3: [25, 25],
  yard_100_aug_1: [25, 25],
};

function correctedYard(plan) {
  const [dx, dy] = YARD_COORD_OFFSETS[plan.scenario_id] || [0, 0];
  if (dx === 0 && dy === 0) return plan.yard;

  return {
    ...plan.yard,
    polygon: plan.yard.polygon.map(([x, y]) => [x + dx, y + dy]),
    existing_piles: plan.yard.existing_piles.map(pile => ({
      ...pile,
      x: pile.x + dx,
      y: pile.y + dy,
    })),
  };
}

function addPoint(bounds, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  bounds.minX = Math.min(bounds.minX, x);
  bounds.minY = Math.min(bounds.minY, y);
  bounds.maxX = Math.max(bounds.maxX, x);
  bounds.maxY = Math.max(bounds.maxY, y);
}

/* Bounds of every yard-layer and route-layer coordinate used by Three.js. */
function planBounds(plan, yard) {
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

  if (Array.isArray(yard?.polygon)) {
    for (const [x, y] of yard.polygon) addPoint(bounds, x, y);
  }
  if (yard?.entry) addPoint(bounds, yard.entry.x, yard.entry.y);
  for (const pile of yard?.existing_piles || []) {
    addPoint(bounds, pile.x - pile.r, pile.y - pile.r);
    addPoint(bounds, pile.x + pile.r, pile.y + pile.r);
  }

  for (const truck of plan.trucks || []) {
    if (truck.stop) addPoint(bounds, truck.stop.x, truck.stop.y);
    if (truck.dump) {
      const r = truck.pile_radius_m || 0;
      addPoint(bounds, truck.dump.x - r, truck.dump.y - r);
      addPoint(bounds, truck.dump.x + r, truck.dump.y + r);
    }
    for (const wp of truck.waypoints || []) addPoint(bounds, wp.x, wp.y);
  }

  if (!Number.isFinite(bounds.minX)) {
    return { center: [0, 0], width: 1, depth: 1, span: 1 };
  }

  const width = Math.max(1, bounds.maxX - bounds.minX);
  const depth = Math.max(1, bounds.maxY - bounds.minY);
  return {
    ...bounds,
    center: [(bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2],
    width,
    depth,
    span: Math.max(width, depth),
  };
}

/* Set background color on the scene — Sky will paint over this, but it's a fallback. */
function SceneBackground() {
  const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color('#9EB8C8');
    scene.fog = null;
  }, [scene]);
  return null;
}

export default function Scene3D({ plan, simTime, selectedTruckId, onSelectTruck, simSpeed = 1 }) {
  const yard = useMemo(() => correctedYard(plan), [plan]);
  const bounds = useMemo(() => planBounds(plan, yard), [plan, yard]);
  const [cx, cz] = bounds.center;
  const groundSize = Math.max(260, Math.ceil((bounds.span + 90) / 25) * 25);
  const cameraDistance = Math.max(95, bounds.span * 0.72);
  const cameraHeight = Math.max(70, bounds.span * 0.52);
  const shadowExtent = Math.max(160, bounds.span * 0.75);

  // Per-frame compute all truck states. Doing this in the parent each
  // render means children can be pure; the truck component re-syncs via
  // useFrame on the position itself.
  const truckStates = useMemo(() => {
    return plan.trucks.map(t => ({ truck: t, spec: specFor(t.truck_code), state: truckStateAt(t, simTime) }));
  }, [plan, simTime]);

  // We compute truckStates above, but for smooth animation we let each Truck
  // re-derive its own state on every frame too (so motion is buttery between
  // React renders).
  return (
    <Canvas
      shadows
      camera={{ position: [cameraDistance, cameraHeight, cameraDistance * 1.18], fov: 40, near: 0.1, far: 1500 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      dpr={[1, 2]}
    >
      <SceneBackground />

      {/* Lighting — strong key + cool fill for a clear, contrasty mining-site look */}
      <ambientLight intensity={0.55} color="#E8E0CE" />
      <directionalLight
        position={[120, 200, 80]}
        intensity={1.6}
        color="#FFFAEE"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={500}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
      />
      <directionalLight position={[-80, 60, -40]} intensity={0.45} color="#B5C7DC" />
      <hemisphereLight args={['#9EB8C8', '#5A4A30', 0.4]} />

      <Sky
        distance={4500}
        sunPosition={[60, 30, 40]}
        turbidity={3.5}
        rayleigh={1.0}
        mieCoefficient={0.005}
        mieDirectionalG={0.7}
      />

      <Suspense fallback={null}>
        <group position={[-cx, 0, -cz]}>
        <Ground size={groundSize} center={[cx, cz]} />

        <YardBoundary polygon={yard.polygon} />

        {yard.existing_piles.map(p => (
          <ExistingPile key={p.id} pile={p} />
        ))}

        <EntryGate position={[yard.entry.x, yard.entry.y]} />

        {/* Truck-specific markers and path lines */}
        {plan.trucks.map(t => {
          const tspec = specFor(t.truck_code);
          return (
            <group key={`mk-${t.truck_id}`}>
              <PointMarkers truck={t} selected={selectedTruckId === t.truck_id} />
              <RouteLine truck={t} selected={selectedTruckId === t.truck_id} accent={tspec.accent} />
            </group>
          );
        })}

        {/* Dumped piles grow as trucks dump */}
        {truckStates.map(({ truck, state, spec }) => (
          <DumpedPile key={`dp-${truck.truck_id}`} truck={truck} state={state} spec={spec} />
        ))}

        {/* Trucks */}
        {truckStates.map(({ truck, state, spec }) => (
          <group
            key={truck.truck_id}
            onClick={(e) => { e.stopPropagation(); onSelectTruck(truck.truck_id); }}
          >
            <Truck spec={spec} state={state} selected={selectedTruckId === truck.truck_id} simSpeed={simSpeed} />
          </group>
        ))}

        {/* Particles for any actively dumping truck */}
        {truckStates.filter(s => s.state.dumping).map(({ truck, state, spec }) => (
          <DumpParticles key={`pt-${truck.truck_id}`} truck={truck} state={state} spec={spec} />
        ))}

        {/* Dust trail for every visible truck (moving or stationary) */}
        {truckStates.filter(s => s.state.visible).map(({ truck, state, spec }) => (
          <DustTrail key={`dust-${truck.truck_id}`} truck={truck} state={state} spec={spec} />
        ))}
        </group>
      </Suspense>

      <OrbitControls
        target={[0, 0, 0]}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={Math.max(25, bounds.span * 0.16)}
        maxDistance={Math.max(300, bounds.span * 1.8)}
        enablePan
        enableDamping
        dampingFactor={0.08}
      />
    </Canvas>
  );
}

/* Wrapper that re-evaluates each truck's state every frame for smooth motion.
   Currently the Truck component reads its own `state` prop, so React renders
   from the simulation loop drive the motion. */
