// Cascading material particles that fall out of the truck bed during dump phase.
// Also handles a growing dirt mound at the dump point.

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function DumpParticles({ truck, state, spec }) {
  const points = useRef();
  const COUNT = 60;

  const { positions, velocities, lifetimes, ages } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const velocities = new Float32Array(COUNT * 3);
    const lifetimes = new Float32Array(COUNT);
    const ages = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      ages[i] = Math.random() * 2;
      lifetimes[i] = 0.8 + Math.random() * 0.8;
    }
    return { positions, velocities, lifetimes, ages };
  }, []);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);

  const mat = useMemo(() => new THREE.PointsMaterial({
    color: '#8C6F4A',
    size: 0.45,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
    depthWrite: false,
  }), []);

  useFrame((_, dt) => {
    if (!state.dumping || state.tilt < 0.3) {
      // Hide particles when not dumping
      for (let i = 0; i < COUNT; i++) {
        positions[i*3]     = 999;
        positions[i*3 + 1] = -999;
        positions[i*3 + 2] = 999;
      }
      if (points.current) points.current.geometry.attributes.position.needsUpdate = true;
      return;
    }

    const dumpX = truck.dump.x;
    const dumpZ = truck.dump.y;

    // Spawn point: rear-top of the dump bed, in world coords
    // Truck position is at dump exactly. Bed pivots at rear of chassis.
    // Spawn point in world frame: behind the truck's rear, slightly above ground.
    const heading = state.heading;
    const back = spec.length * 0.55;
    const spawnX = dumpX + Math.cos(heading + Math.PI) * back;
    const spawnZ = dumpZ + Math.sin(heading + Math.PI) * back;
    const spawnY = spec.height * 0.85;

    for (let i = 0; i < COUNT; i++) {
      ages[i] += dt;
      if (ages[i] > lifetimes[i]) {
        // respawn
        ages[i] = 0;
        positions[i*3]     = spawnX + (Math.random() - 0.5) * spec.bedWidth * 0.8;
        positions[i*3 + 1] = spawnY + (Math.random() - 0.3) * 0.6;
        positions[i*3 + 2] = spawnZ + (Math.random() - 0.5) * spec.bedWidth * 0.8;
        // initial velocity: small backward + downward
        const backDirX = Math.cos(heading + Math.PI);
        const backDirZ = Math.sin(heading + Math.PI);
        velocities[i*3]     = backDirX * (1 + Math.random()) + (Math.random() - 0.5) * 0.5;
        velocities[i*3 + 1] = -0.5 - Math.random();
        velocities[i*3 + 2] = backDirZ * (1 + Math.random()) + (Math.random() - 0.5) * 0.5;
      } else {
        // physics
        velocities[i*3 + 1] -= 9.8 * dt;
        positions[i*3]     += velocities[i*3]     * dt;
        positions[i*3 + 1] += velocities[i*3 + 1] * dt;
        positions[i*3 + 2] += velocities[i*3 + 2] * dt;
        // ground clamp
        if (positions[i*3 + 1] < 0.1) {
          positions[i*3 + 1] = 0.1;
          velocities[i*3]     *= 0.4;
          velocities[i*3 + 1]  = 0;
          velocities[i*3 + 2] *= 0.4;
        }
      }
    }

    if (points.current) points.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={points} geometry={geo} material={mat} frustumCulled={false} />
  );
}

/* ── Dust kicked up by wheels while a truck is moving ──────────────
   Simple billowing particles that drift up behind the truck. Reads the
   truck's current position+heading every frame and respawns particles
   off the rear axles. */
export function DustTrail({ truck, state, spec }) {
  const points = useRef();
  const COUNT = 24;

  const { positions, velocities, ages, lifetimes } = useMemo(() => {
    return {
      positions: new Float32Array(COUNT * 3),
      velocities: new Float32Array(COUNT * 3),
      ages: new Float32Array(COUNT).map(() => Math.random() * 1.5),
      lifetimes: new Float32Array(COUNT).map(() => 1.2 + Math.random() * 0.8),
    };
  }, []);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);

  const mat = useMemo(() => new THREE.PointsMaterial({
    color: '#A89066',
    size: 1.6,
    transparent: true,
    opacity: 0.35,
    sizeAttenuation: true,
    depthWrite: false,
  }), []);

  useFrame((_, dt) => {
    if (!state.visible) return;
    const moving = state.phase === 'travel' || state.phase === 'exit' || state.phase === 'align';
    const [px, pz] = state.pos;
    const heading = state.heading;
    const back = spec.length * 0.4;
    const spawnX = px - Math.cos(heading) * back;
    const spawnZ = pz - Math.sin(heading) * back;

    for (let i = 0; i < COUNT; i++) {
      ages[i] += dt;
      if (ages[i] > lifetimes[i]) {
        if (!moving) {
          positions[i*3] = 99999; positions[i*3 + 1] = -99999; positions[i*3 + 2] = 99999;
          ages[i] = 0;
          continue;
        }
        ages[i] = 0;
        // spawn near rear wheels with small lateral spread
        const lateralX = -Math.sin(heading);
        const lateralZ = Math.cos(heading);
        const side = (Math.random() - 0.5) * spec.width * 0.9;
        positions[i*3]     = spawnX + lateralX * side;
        positions[i*3 + 1] = 0.5 + Math.random() * 0.4;
        positions[i*3 + 2] = spawnZ + lateralZ * side;
        // velocity drifts up and slightly backward
        velocities[i*3]     = -Math.cos(heading) * 0.6 + (Math.random() - 0.5) * 0.4;
        velocities[i*3 + 1] = 0.8 + Math.random() * 0.4;
        velocities[i*3 + 2] = -Math.sin(heading) * 0.6 + (Math.random() - 0.5) * 0.4;
      } else {
        // age out (fade is via lifetimes; size billows with age)
        velocities[i*3 + 1] *= 0.96; // slow rise
        positions[i*3]     += velocities[i*3]     * dt;
        positions[i*3 + 1] += velocities[i*3 + 1] * dt;
        positions[i*3 + 2] += velocities[i*3 + 2] * dt;
      }
    }

    if (points.current) points.current.geometry.attributes.position.needsUpdate = true;
  });

  return <points ref={points} geometry={geo} material={mat} frustumCulled={false} />;
}
