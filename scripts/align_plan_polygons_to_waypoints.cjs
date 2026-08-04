const fs = require('fs');
const path = require('path');
const plansDir = path.join(__dirname,'..','notebook3_v2_main_outputs','plans');
if(!fs.existsSync(plansDir)){ console.error('plans dir not found', plansDir); process.exit(1);} 
const files = fs.readdirSync(plansDir).filter(f=>f.endsWith('.json'));
function centroid(pts){ let sx=0, sy=0; pts.forEach(([x,y])=>{sx+=x; sy+=y}); return [sx/pts.length, sy/pts.length]; }
function bbox(pts){ let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity; pts.forEach(([x,y])=>{ if(x<minx)minx=x; if(y<miny)miny=y; if(x>maxx)maxx=x; if(y>maxy)maxy=y; }); return {minx,miny,maxx,maxy,width:maxx-minx,height:maxy-miny}; }
let changed=0; const report=[];
for(const f of files){ const pth=path.join(plansDir,f); let raw = fs.readFileSync(pth,'utf8'); let j; try{ j=JSON.parse(raw);}catch(e){ continue; }
  if(!j.yard || !Array.isArray(j.yard.polygon)) continue;
  // normalize polygon (drop trailing duplicate)
  let poly = j.yard.polygon.slice(); if(poly.length>1){ const first=poly[0]; const last=poly[poly.length-1]; if(first[0]===last[0] && first[1]===last[1]) poly = poly.slice(0,-1); }
  // collect waypoint points
  let wp = [];
  if(Array.isArray(j.planned_trucks)){
    for(const t of j.planned_trucks){
      if(Array.isArray(t.route_waypoints)) t.route_waypoints.forEach(w=>{ if(w.x_m!=null && w.y_m!=null) wp.push([w.x_m,w.y_m]); });
      if(t.dump_point && t.dump_point.x_m!=null) wp.push([t.dump_point.x_m, t.dump_point.y_m]);
      if(t.stop_point && t.stop_point.x_m!=null) wp.push([t.stop_point.x_m, t.stop_point.y_m]);
    }
  }
  if(wp.length < 1) continue; // nothing to align to
  const polyC = centroid(poly);
  const wpC = centroid(wp);
  const dx = wpC[0] - polyC[0];
  const dy = wpC[1] - polyC[1];
  // if delta is tiny, skip
  if(Math.hypot(dx,dy) < 0.01) continue;
  // translate polygon
  const newPoly = poly.map(([x,y])=>[x + dx, y + dy]);
  // store as open polygon (no repeated last point)
  j.yard.polygon = newPoly.slice();
  fs.writeFileSync(pth + '.align.bak', raw, 'utf8');
  fs.writeFileSync(pth, JSON.stringify(j,null,2),'utf8');
  changed++; report.push({file:f, dx, dy, movedBy: Math.hypot(dx,dy)});
}
console.log('Aligned polygons in', changed, 'files');
console.log(JSON.stringify(report,null,2));
