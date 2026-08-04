const fs = require('fs');
const path = require('path');
const planPath = path.join(__dirname,'..','notebook3_v2_main_outputs','plans','yard_093_orig_plan.json');
const scenariosPath = path.join(__dirname,'..','src','data','scenarios.json');
const plan = JSON.parse(fs.readFileSync(planPath,'utf8'));
const scenarios = JSON.parse(fs.readFileSync(scenariosPath,'utf8'));
const sid = 'yard_093_orig';
const scen = scenarios.find(s=>s.scenario_id===sid);
function bbox(pts){ let minx=Infinity,miny=Infinity,maxx=-Infinity,maxy=-Infinity; pts.forEach(([x,y])=>{ if(x<minx)minx=x; if(y<miny)miny=y; if(x>maxx)maxx=x; if(y>maxy)maxy=y; }); return {minx,miny,maxx,maxy,width:maxx-minx,height:maxy-miny}; }
function centroid(pts){ let sx=0,sy=0; pts.forEach(([x,y])=>{sx+=x;sy+=y}); return [sx/pts.length, sy/pts.length]; }
const planPoly = plan.yard.polygon.slice(); const scenPoly = scen.yard.polygon.slice();
const planB = bbox(planPoly); const scenB = bbox(scenPoly);
const planC = centroid(planPoly); const scenC = centroid(scenPoly);
// collect truck waypoints bbox
let wp=[]; plan.planned_trucks.forEach(t=>{ if(t.route_waypoints) t.route_waypoints.forEach(w=>wp.push([w.x_m,w.y_m])); if(t.dump_point) wp.push([t.dump_point.x_m,t.dump_point.y_m]); if(t.stop_point) wp.push([t.stop_point.x_m,t.stop_point.y_m]); });
const wpB = bbox(wp); const wpC = centroid(wp);
console.log('scenario bbox:', scenB); console.log('plan bbox:', planB); console.log('waypoints bbox:', wpB);
console.log('scenario centroid:', scenC); console.log('plan centroid:', planC); console.log('waypoints centroid:', wpC);
console.log('centroid diffs: plan - scenario =', [planC[0]-scenC[0], planC[1]-scenC[1]]);
console.log('centroid diffs: waypoints - scenario =', [wpC[0]-scenC[0], wpC[1]-scenC[1]]);
