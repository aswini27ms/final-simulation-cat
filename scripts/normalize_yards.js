const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'data', 'scenarios.json');
const backup = file + '.bak';

function area(polygon) {
  // polygon: array of [x,y], not necessarily closed
  let a = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [x1, y1] = polygon[i];
    const [x2, y2] = polygon[(i+1) % polygon.length];
    a += x1*y2 - x2*y1;
  }
  return a / 2;
}

function nearlyEqual(a,b,eps=1e-6){ return Math.abs(a-b) < eps }

function cleanupPolygon(poly) {
  if (!Array.isArray(poly)) return poly;
  // remove consecutive duplicates
  const out = [];
  for (let i=0;i<poly.length;i++){
    const p = poly[i];
    if (i===0) { out.push(p); continue; }
    const prev = out[out.length-1];
    if (nearlyEqual(prev[0], p[0]) && nearlyEqual(prev[1], p[1])) continue;
    out.push(p);
  }
  // remove duplicate last if equals first
  if (out.length > 1){
    const f = out[0];
    const l = out[out.length-1];
    if (nearlyEqual(f[0], l[0]) && nearlyEqual(f[1], l[1])) out.pop();
  }
  // require at least 3 points
  if (out.length < 3) return out;
  // ensure CCW winding (positive area)
  const a = area(out);
  if (a < 0) out.reverse();
  // ensure closed by repeating first at end
  out.push([out[0][0], out[0][1]]);
  return out;
}

function main(){
  if (!fs.existsSync(file)){
    console.error('scenarios.json not found at', file);
    process.exit(1);
  }
  const raw = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(backup, raw, 'utf8');
  let scenarios = JSON.parse(raw);
  let changed = 0;
  for (let s of scenarios){
    if (s && s.yard && Array.isArray(s.yard.polygon)){
      const old = s.yard.polygon;
      const cleaned = cleanupPolygon(old);
      // compare lengths or first/last equality
      const oldStr = JSON.stringify(old);
      const newStr = JSON.stringify(cleaned);
      if (oldStr !== newStr){
        s.yard.polygon = cleaned;
        changed++;
        console.log(`Fixed polygon for scenario ${s.scenario_id || s.yard?.id || '<unknown>'}: ${old.length} -> ${cleaned.length}`);
      }
    }
  }
  if (changed>0){
    fs.writeFileSync(file, JSON.stringify(scenarios, null, 2), 'utf8');
    console.log(`Updated ${changed} scenario polygon(s). Backup saved to ${backup}`);
  } else {
    console.log('No changes needed.');
  }
}

main();
