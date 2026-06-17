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

/* Centerpoint of the plan for camera framing */
function planCentroid(plan) {
  let cx = 0, cz = 0, n = 0;
  for (const t of plan.trucks) {
    cx += t.stop.x; cz += t.stop.y; n++;
    cx += t.dump.x; cz += t.dump.y; n++;
  }
  return [cx / n, cz / n];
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
  const [cx, cz] = useMemo(() => planCentroid(plan), [plan]);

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
      camera={{ position: [cx + 90, 75, cz + 110], fov: 40, near: 0.1, far: 1500 }}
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
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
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
        <Ground size={600} />

        <YardBoundary polygon={plan.yard.polygon} />

        {plan.yard.existing_piles.map(p => (
          <ExistingPile key={p.id} pile={p} />
        ))}

        <EntryGate position={[plan.yard.entry.x, plan.yard.entry.y]} />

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
      </Suspense>

      <OrbitControls
        target={[cx, 0, cz]}
        maxPolarAngle={Math.PI * 0.49}
        minDistance={30}
        maxDistance={300}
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
