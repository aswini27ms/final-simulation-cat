// The dump yard environment:
//  - Tan dirt ground (textured procedurally)
//  - Polygon yard boundary outlined by safety cones + a low fence
//  - Existing piles (gray rock/dirt mounds — obstacles)
//  - Dumped piles that grow at each truck's dump point as it dumps
//  - Entry gate at the yard's entry waypoint

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Line } from '@react-three/drei';

/* ── Ground plane (large tan surface with subtle noise) ──────── */
export function Ground({ size = 400, center = [0, 0] }) {
  // Procedurally-shaded ground material: solid base, very subtle pixel noise,
  // a few faint stains. No gradient (avoids visible tile seams when repeated).
  const tex = useMemo(() => {
    const SZ = 2048;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SZ;
    const ctx = canvas.getContext('2d');

    // Flat base
    ctx.fillStyle = '#B59563';
    ctx.fillRect(0, 0, SZ, SZ);

    // Fine grain — very low opacity individual pixels
    const img = ctx.getImageData(0, 0, SZ, SZ);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 24;
      data[i]     = Math.max(0, Math.min(255, data[i]     + n));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n * 0.8));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n * 0.6));
    }
    ctx.putImageData(img, 0, 0);

    // Soft random stains
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * SZ;
      const y = Math.random() * SZ;
      const r = 30 + Math.random() * 120;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      const dark = Math.random() < 0.5;
      rg.addColorStop(0, dark ? 'rgba(70,48,24,0.18)' : 'rgba(190,170,130,0.12)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // A few faint tracks
    ctx.strokeStyle = 'rgba(50,32,16,0.10)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      const x0 = Math.random() * SZ, y0 = Math.random() * SZ;
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(
        x0 + (Math.random() - 0.5) * 400, y0 + (Math.random() - 0.5) * 400,
        x0 + (Math.random() - 0.5) * 800, y0 + (Math.random() - 0.5) * 800,
        x0 + (Math.random() - 0.5) * 1200, y0 + (Math.random() - 0.5) * 1200,
      );
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    t.anisotropy = 16;
    return t;
  }, []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[center[0], 0, center[1]]}>
      <planeGeometry args={[size, size, 1, 1]} />
      <meshStandardMaterial map={tex} roughness={1} metalness={0} color="#B59563" />
    </mesh>
  );
}

/* ── Polygon yard boundary: cones + low wire fence ──────────── */
export function YardBoundary({ polygon }) {
  // polygon: array of [x, y] in plan coordinates (we map y -> z)
  // Accept either closed (last === first) or open polygons. Normalize to
  // an open polygon for cone/edge iteration, but provide a closed points
  // array to the Line component.
  const { openPoly, closedPoints3D } = useMemo(() => {
    let poly = Array.isArray(polygon) ? polygon.slice() : [];
    if (poly.length > 1) {
      const first = poly[0];
      const last = poly[poly.length - 1];
      if (first[0] === last[0] && first[1] === last[1]) poly = poly.slice(0, -1);
    }
    const pts3 = poly.map(([x, y]) => new THREE.Vector3(x, 0.05, y));
    const closed = pts3.length ? pts3.concat([pts3[0].clone()]) : pts3;
    return { openPoly: poly, closedPoints3D: closed };
  }, [polygon]);

  // Generate cones evenly spaced along each edge
  const cones = useMemo(() => {
    const out = [];
    const poly = openPoly;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const segLen = Math.hypot(x2 - x1, y2 - y1);
      const n = Math.max(2, Math.round(segLen / 9));
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const x = x1 + (x2 - x1) * t;
        const z = y1 + (y2 - y1) * t;
        out.push([x, z, `${i}-${k}`]);
      }
    }
    return out;
  }, [openPoly]);

  return (
    <group>
      {/* Boundary line */}
      <Line points={closedPoints3D} color="#FFCD11" lineWidth={2} dashed={false} />

      {/* Safety cones */}
      {cones.map(([x, z, key]) => (
        <SafetyCone key={key} position={[x, 0, z]} />
      ))}
    </group>
  );
}

function SafetyCone({ position }) {
  return (
    <group position={position}>
      {/* base */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[0.6, 0.08, 0.6]} />
        <meshStandardMaterial color="#1A1A1D" roughness={0.7} />
      </mesh>
      {/* cone */}
      <mesh position={[0, 0.45, 0]}>
        <coneGeometry args={[0.18, 0.8, 12]} />
        <meshStandardMaterial color="#E87722" roughness={0.5} emissive="#3a1c00" emissiveIntensity={0.2} />
      </mesh>
      {/* reflective stripe */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.12, 0.14, 0.08, 12]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

/* ── Existing piles (dirt mounds — obstacles from previous loads) ─── */
export function ExistingPile({ pile }) {
  // Build a believable mound from a low-poly cone (steep dirt) with two or three
  // smaller mounds clustered around it for irregularity, plus a darker base ring.
  const baseR = pile.r;
  const height = baseR * 0.55;

  // Procedural dirt material — slightly different shade per pile so they're not
  // all identical. Deterministic from pile.id so it stays stable across renders.
  const seed = (pile.id || 'p').split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  const shade = 90 + (seed % 18);
  const colorMain = `rgb(${shade + 10}, ${shade}, ${shade - 18})`;
  const colorDark = `rgb(${shade - 12}, ${shade - 18}, ${shade - 28})`;

  // Sub-mound layout (deterministic offsets)
  const sub = [0, 1, 2].map(k => {
    const a = ((seed + k * 47) % 360) * Math.PI / 180;
    const r = baseR * (0.5 + ((seed + k * 13) % 30) / 100);
    return {
      x: Math.cos(a) * baseR * 0.55,
      z: Math.sin(a) * baseR * 0.55,
      r,
      h: r * (0.4 + ((seed + k * 7) % 25) / 100),
    };
  });

  return (
    <group position={[pile.x, 0, pile.y]}>
      {/* Dark base ring — where the dirt skirt meets the ground */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[baseR * 0.95, baseR * 1.18, 32]} />
        <meshStandardMaterial color={colorDark} roughness={1} transparent opacity={0.55} />
      </mesh>

      {/* Main mound — cone with rough segmentation gives a dirt-pile silhouette */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <coneGeometry args={[baseR, height, 16, 1]} />
        <meshStandardMaterial color={colorMain} roughness={1} metalness={0} flatShading />
      </mesh>

      {/* Smaller sub-mounds at the base */}
      {sub.map((s, i) => (
        <mesh key={i} position={[s.x, s.h / 2, s.z]} castShadow>
          <coneGeometry args={[s.r * 0.4, s.h, 10, 1]} />
          <meshStandardMaterial color={i === 0 ? colorDark : colorMain} roughness={1} metalness={0} flatShading />
        </mesh>
      ))}

      {/* Subtle scattered debris at base */}
      {[0, 1, 2, 3, 4, 5].map(k => {
        const ang = (k * 60 + (seed % 30)) * Math.PI / 180;
        const dist = baseR * 1.05;
        return (
          <mesh
            key={`d${k}`}
            position={[Math.cos(ang) * dist, 0.15, Math.sin(ang) * dist]}
            castShadow
          >
            <boxGeometry args={[0.5, 0.3, 0.5]} />
            <meshStandardMaterial color={colorDark} roughness={1} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

/* ── Dumped pile that grows during dump phase ───────────────── */
export function DumpedPile({ truck, state, spec }) {
  // Fresh dumped material — lighter tan than existing piles since it's "new dirt"
  const mainRef = useRef();
  const subRef1 = useRef();
  const subRef2 = useRef();

  useFrame(() => {
    if (!mainRef.current) return;
    let growth;
    if (state.phase === 'dumping') growth = state.tilt;
    else if (state.phase === 'exit' || state.phase === 'done') growth = 1;
    else growth = 0;

    const finalR = (truck.pile_radius_m || 5);
    const r = Math.max(0.001, finalR * Math.min(1, growth));
    const h = r * 0.65;

    mainRef.current.scale.set(r, h, r);
    mainRef.current.visible = growth > 0.02;

    if (subRef1.current) {
      const sr = r * 0.5;
      subRef1.current.scale.set(sr, sr * 0.7, sr);
      subRef1.current.visible = growth > 0.4;
    }
    if (subRef2.current) {
      const sr = r * 0.35;
      subRef2.current.scale.set(sr, sr * 0.6, sr);
      subRef2.current.visible = growth > 0.6;
    }
  });

  return (
    <group position={[truck.dump.x, 0, truck.dump.y]}>
      {/* main cone-mound */}
      <mesh ref={mainRef} position={[0, 0.5, 0]} castShadow>
        <coneGeometry args={[1, 1, 14, 1]} />
        <meshStandardMaterial color="#B8946A" roughness={1} metalness={0} flatShading />
      </mesh>
      {/* slumping sub-mound */}
      <mesh ref={subRef1} position={[truck.pile_radius_m * 0.4, 0.3, truck.pile_radius_m * 0.2]} castShadow>
        <coneGeometry args={[1, 1, 10, 1]} />
        <meshStandardMaterial color="#A88456" roughness={1} flatShading />
      </mesh>
      {/* small spill */}
      <mesh ref={subRef2} position={[-truck.pile_radius_m * 0.3, 0.2, truck.pile_radius_m * 0.45]} castShadow>
        <coneGeometry args={[1, 1, 8, 1]} />
        <meshStandardMaterial color="#C2A074" roughness={1} flatShading />
      </mesh>
    </group>
  );
}

/* ── Entry gate ───────────────────────────────────────────────── */
export function EntryGate({ position }) {
  const [x, z] = position;
  return (
    <group position={[x, 0, z]}>
      {/* Posts */}
      {[-4, 4].map(dx => (
        <mesh key={dx} position={[dx, 2, 0]}>
          <boxGeometry args={[0.4, 4, 0.4]} />
          <meshStandardMaterial color="#FFCD11" roughness={0.5} />
        </mesh>
      ))}
      {/* Crossbeam */}
      <mesh position={[0, 4.1, 0]}>
        <boxGeometry args={[8.6, 0.5, 0.5]} />
        <meshStandardMaterial color="#1A1A1D" roughness={0.6} />
      </mesh>
      {/* Sign panel */}
      <mesh position={[0, 4.1, 0]}>
        <boxGeometry args={[7, 1.2, 0.1]} />
        <meshStandardMaterial color="#FFCD11" />
      </mesh>
      {/* Entry text (use a black bar to suggest text) */}
      <mesh position={[0, 4.1, 0.06]}>
        <boxGeometry args={[5.5, 0.55, 0.02]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* Ground markings (entry arrow) */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[3, 3.3, 32]} />
        <meshBasicMaterial color="#FFCD11" transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

/* ── Route line (visible for every truck; brighter when selected) ── */
export function RouteLine({ truck, selected, accent }) {
  const pts = useMemo(() => (
    truck.waypoints.map(wp => new THREE.Vector3(wp.x, 0.08, wp.y))
  ), [truck]);

  return (
    <Line
      points={pts}
      color={selected ? '#FFCD11' : (accent || '#FFCD11')}
      lineWidth={selected ? 2.4 : 1.4}
      dashed
      dashSize={selected ? 1.5 : 1.2}
      gapSize={selected ? 0.8 : 1.6}
      transparent
      opacity={selected ? 0.85 : 0.35}
    />
  );
}

/* ── Stop & dump markers ─────────────────────────────────────── */
export function PointMarkers({ truck, selected }) {
  if (!selected) return null;
  return (
    <group>
      {/* Stop point — orange ring */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[truck.stop.x, 0.05, truck.stop.y]}>
        <ringGeometry args={[1.2, 1.8, 32]} />
        <meshBasicMaterial color="#E87722" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      {/* Dump point — yellow ring with radius */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[truck.dump.x, 0.05, truck.dump.y]}>
        <ringGeometry args={[truck.pile_radius_m * 0.95, truck.pile_radius_m, 48]} />
        <meshBasicMaterial color="#FFCD11" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* Dump point center cross */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[truck.dump.x, 0.06, truck.dump.y]}>
        <ringGeometry args={[0, 0.4, 16]} />
        <meshBasicMaterial color="#FFCD11" />
      </mesh>
    </group>
  );
}
