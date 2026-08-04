const fs = require('fs');
const path = require('path');

const scenariosFile = path.join(__dirname, '..', 'src', 'data', 'scenarios.json');
const plansDir = path.join(__dirname, '..', 'notebook3_v2_main_outputs', 'plans');

if (!fs.existsSync(scenariosFile)) { console.error('scenarios.json not found:', scenariosFile); process.exit(1); }
if (!fs.existsSync(plansDir)) { console.error('plans dir not found:', plansDir); process.exit(1); }

const scenarios = JSON.parse(fs.readFileSync(scenariosFile,'utf8'));
const scenarioMap = new Map(scenarios.map(s=>[s.scenario_id, s]));

function nearlyEqual(a,b,eps=1e-6){ return Math.abs(a-b) < eps }
function cleanupPolygon(poly){
  if (!Array.isArray(poly)) return poly;
  const out = [];
  for (let i=0;i<poly.length;i++){
    const p = poly[i];
    if (i===0) { out.push(p); continue; }
    const prev = out[out.length-1];
    if (nearlyEqual(prev[0], p[0]) && nearlyEqual(prev[1], p[1])) continue;
    out.push(p);
  }
  if (out.length > 1){
    const f = out[0]; const l = out[out.length-1];
    if (nearlyEqual(f[0], l[0]) && nearlyEqual(f[1], l[1])) out.pop();
  }
  if (out.length < 3) return out;
  // compute signed area
  let a = 0; for (let i=0;i<out.length;i++){ const [x1,y1]=out[i]; const [x2,y2]=out[(i+1)%out.length]; a += x1*y2 - x2*y1; };
  if (a < 0) out.reverse();
  out.push([out[0][0], out[0][1]]);
  return out;
}

const files = fs.readdirSync(plansDir).filter(f=>f.endsWith('.json'));
let updated = 0;
for (const f of files){
  const p = path.join(plansDir, f);
  const raw = fs.readFileSync(p,'utf8');
  let j;
  try { j = JSON.parse(raw); } catch(e){ console.error('parse error', f); continue; }
  const ref = j.yard_scene_reference || j.scenario_id || j.yard?.id;
  if (!ref) { console.log(f, 'no yard_scene_reference'); continue; }
  const s = scenarioMap.get(ref);
  if (!s) { console.log(f, 'no matching scenario for', ref); continue; }
  const poly = s.yard && s.yard.polygon ? cleanupPolygon(s.yard.polygon) : null;
  if (!poly) { console.log(f, 'no polygon in scenario', ref); continue; }
  // attach under top-level "yard" key, preserving any existing yard object minimally
  j.yard = j.yard || {};
  j.yard.polygon = poly;
  const backup = p + '.bak';
  fs.writeFileSync(backup, raw, 'utf8');
  fs.writeFileSync(p, JSON.stringify(j, null, 2), 'utf8');
  console.log('Injected polygon into', f, 'from', ref, 'points:', poly.length);
  updated++;
}
console.log('Done. updated', updated, 'plan files.');
