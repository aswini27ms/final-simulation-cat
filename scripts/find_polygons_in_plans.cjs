const fs = require('fs');
const path = require('path');

const plansDir = path.join(__dirname, '..', 'notebook3_v2_main_outputs', 'plans');
if (!fs.existsSync(plansDir)){
  console.error('Plans folder not found:', plansDir);
  process.exit(1);
}

function isPointArray(a){
  return Array.isArray(a) && a.length>0 && a.every(pt => Array.isArray(pt) && pt.length===2 && typeof pt[0]==='number' && typeof pt[1]==='number');
}

function findPaths(obj, basePath=''){
  const hits = [];
  if (Array.isArray(obj)){
    if (isPointArray(obj)) hits.push(basePath || 'root');
    // recurse into array elements that are objects
    for (let i=0;i<obj.length;i++){
      const el = obj[i];
      if (el && typeof el === 'object'){
        const sub = findPaths(el, basePath + `[${i}]`);
        hits.push(...sub);
      }
    }
  } else if (obj && typeof obj === 'object'){
    for (const k of Object.keys(obj)){
      const val = obj[k];
      if (isPointArray(val)) hits.push(basePath ? basePath + '.' + k : k);
      if (val && typeof val === 'object'){
        const sub = findPaths(val, basePath ? basePath + '.' + k : k);
        hits.push(...sub);
      }
    }
  }
  return hits;
}

const files = fs.readdirSync(plansDir).filter(f=>f.endsWith('.json'));
let totalHits = 0;
for (const f of files){
  const p = path.join(plansDir, f);
  const raw = fs.readFileSync(p, 'utf8');
  let j;
  try { j = JSON.parse(raw); } catch(e){ console.error('JSON parse error', f); continue; }
  const hits = findPaths(j);
  if (hits.length){
    console.log(f, '->', hits.join(', '));
    totalHits += hits.length;
  }
}
console.log('Done. total hits:', totalHits);
