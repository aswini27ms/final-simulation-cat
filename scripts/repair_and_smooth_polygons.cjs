const fs = require('fs');
const path = require('path');

const plansDir = path.join(__dirname, '..', 'notebook3_v2_main_outputs', 'plans');
if (!fs.existsSync(plansDir)) { console.error('plans dir not found:', plansDir); process.exit(1); }

function area(poly){ let a=0; for(let i=0;i<poly.length;i++){ const [x1,y1]=poly[i]; const [x2,y2]=poly[(i+1)%poly.length]; a+=x1*y2-x2*y1;} return a/2; }
function orient(poly){ if (area(poly) < 0) poly.reverse(); }

// Ramer-Douglas-Peucker
function perpendicularDistance(pt, a, b){ const [x, y]=pt; const [x1,y1]=a; const [x2,y2]=b; const dx=x2-x1; const dy=y2-y1; if(dx===0 && dy===0) return Math.hypot(x-x1,y-y1); const t=((x-x1)*dx + (y-y1)*dy)/(dx*dx+dy*dy); const px = x1 + t*dx; const py = y1 + t*dy; return Math.hypot(x-px,y-py); }
function rdp(points, eps){ if(points.length <= 2) return points.slice(); let dmax=0; let index=0; for(let i=1;i<points.length-1;i++){ const d=perpendicularDistance(points[i], points[0], points[points.length-1]); if(d>dmax){ index=i; dmax=d; }} if(dmax > eps){ const rec1 = rdp(points.slice(0,index+1), eps); const rec2 = rdp(points.slice(index), eps); return rec1.slice(0,-1).concat(rec2); } else { return [points[0], points[points.length-1]]; } }

// Chaikin smoothing (corner cutting)
function chaikin(points, iterations=2){ let pts = points.slice(); for(let it=0; it<iterations; it++){ const out = []; for(let i=0;i<pts.length-1;i++){ const p0=pts[i]; const p1=pts[i+1]; const q = [0.75*p0[0]+0.25*p1[0], 0.75*p0[1]+0.25*p1[1]]; const r = [0.25*p0[0]+0.75*p1[0], 0.25*p0[1]+0.75*p1[1]]; out.push(q); out.push(r); } // close
      pts = out; pts.push(pts[0]);
    }
    return pts;
}

// Segment intersection test
function segIntersects(a,b,c,d){ const [x1,y1]=a; const [x2,y2]=b; const [x3,y3]=c; const [x4,y4]=d;
  function ccw(p1,p2,p3){ return (p3[1]-p1[1])*(p2[0]-p1[0]) > (p2[1]-p1[1])*(p3[0]-p1[0]); }
  return (ccw(a,c,d) !== ccw(b,c,d)) && (ccw(a,b,c) !== ccw(a,b,d)); }

function hasSelfIntersections(poly){ // poly should be closed (first==last) or not; treat as closed
  const pts = poly.slice(); if(!(pts[0][0]===pts[pts.length-1][0] && pts[0][1]===pts[pts.length-1][1])) pts.push(pts[0]);
  const n = pts.length -1;
  for(let i=0;i<n;i++){
    const a = pts[i]; const b = pts[i+1];
    for(let j=i+2;j<n;j++){
      if(j===i) continue; if(j===i+1) continue; if(i===0 && j===n-1) continue; // adjacent or same
      const c = pts[j]; const d = pts[(j+1)%pts.length];
      if(segIntersects(a,b,c,d)) return true;
    }
  }
  return false;
}

// Monotone chain convex hull
function convexHull(points){ const pts = points.map(p=>[p[0],p[1]]).sort((a,b)=> a[0]===b[0]? a[1]-b[1]: a[0]-b[0]); const cross=(o,a,b)=> (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]); const lower=[]; for(const p of pts){ while(lower.length>=2 && cross(lower[lower.length-2], lower[lower.length-1], p) <= 0) lower.pop(); lower.push(p);} const upper=[]; for(let i=pts.length-1;i>=0;i--){ const p=pts[i]; while(upper.length>=2 && cross(upper[upper.length-2], upper[upper.length-1], p) <= 0) upper.pop(); upper.push(p);} upper.pop(); lower.pop(); const hull = lower.concat(upper); hull.push(hull[0]); return hull; }

const files = fs.readdirSync(plansDir).filter(f=>f.endsWith('.json'));
let changed=0; const report=[];
for(const f of files){ const pth=path.join(plansDir,f); const raw=fs.readFileSync(pth,'utf8'); let j; try{ j=JSON.parse(raw);}catch(e){ continue; }
  if(!j.yard || !Array.isArray(j.yard.polygon)) continue;
  let poly = j.yard.polygon.slice(); // may be closed
  // ensure not closed for processing
  if(poly.length>1 && poly[0][0]===poly[poly.length-1][0] && poly[0][1]===poly[poly.length-1][1]) poly = poly.slice(0,-1);
  // simplify
  const simplified = rdp(poly, 2.0);
  // smooth
  const smoothed = chaikin(simplified, 2); // returns closed
  // ensure orientation
  let final = smoothed.slice(); if(final[0][0]===final[final.length-1][0] && final[0][1]===final[final.length-1][1]) final = final.slice(0,-1);
  orient(final);
  final.push([final[0][0], final[0][1]]);
  let intersect = hasSelfIntersections(final);
  let usedFallback=false;
  if(intersect){ // fallback to convex hull
    const hull = convexHull(poly);
    final = hull; usedFallback=true; }
  // compare with original
  const origStr = JSON.stringify(j.yard.polygon);
  const newStr = JSON.stringify(final);
  if(origStr !== newStr){ fs.writeFileSync(pth + '.repair.bak', raw, 'utf8'); j.yard.polygon = final; fs.writeFileSync(pth, JSON.stringify(j,null,2),'utf8'); changed++; report.push({file:f, origCount: JSON.parse(origStr).length, newCount: final.length, intersect, usedFallback}); }
}
console.log('Repaired polygons in', changed, 'files'); console.log(JSON.stringify(report,null,2));
