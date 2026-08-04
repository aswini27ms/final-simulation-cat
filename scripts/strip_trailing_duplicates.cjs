const fs = require('fs');
const path = require('path');
const plansDir = path.join(__dirname, '..', 'notebook3_v2_main_outputs', 'plans');
if(!fs.existsSync(plansDir)){ console.error('plans dir not found', plansDir); process.exit(1);} 
const files = fs.readdirSync(plansDir).filter(f=>f.endsWith('.json'));
let changed = 0; const report = [];
for(const f of files){ const p = path.join(plansDir,f); const raw = fs.readFileSync(p,'utf8'); let j; try{ j = JSON.parse(raw);}catch(e){ continue; }
  if(!j.yard || !Array.isArray(j.yard.polygon)) continue;
  const poly = j.yard.polygon.slice(); if(poly.length>1){ const first = poly[0]; const last = poly[poly.length-1]; if(first[0]===last[0] && first[1]===last[1]){ const newPoly = poly.slice(0,-1); j.yard.polygon = newPoly; fs.writeFileSync(p + '.strip.bak', raw, 'utf8'); fs.writeFileSync(p, JSON.stringify(j,null,2),'utf8'); changed++; report.push({file:f, old:poly.length, new:newPoly.length}); }} }
console.log('Stripped duplicates in', changed, 'files'); console.log(JSON.stringify(report,null,2));
