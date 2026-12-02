// Node tests for fpmcore.js (run: node tests/fpm.test.mjs). Expected values are hand-computed.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const ctx={}; ctx.globalThis=ctx; vm.createContext(ctx);
for(const f of ['navcore.js','gennavcore.js','fpmcore.js']) vm.runInContext(fs.readFileSync(path.join(here,'..',f),'utf8'),ctx);
const F=ctx.FPM;
let pass=0, fail=0; const fails=[];
const near=(a,b,t)=>Math.abs(a-b)<=(t??1e-6);
function eq(name,got,exp,tol){ const ok=typeof exp==='number'?near(got,exp,tol):got===exp; if(ok) pass++; else { fail++; fails.push(`${name}: got ${got}, expected ${exp}`); } }
/* leg: no wind */
let l=F.leg({tt:90,dist:120,tas:240,wdir:0,wspd:0,vari:-5,ff:1200});
eq('no wind: heading = track',l.th,90,1e-6); eq('magnetic with 5°W: 095',l.mh,95,1e-6); eq('GS = TAS',l.gs,240,1e-6); eq('30 min',l.min,30,1e-6); eq('600 kg',l.fuel,600,1e-6);
/* head wind */
l=F.leg({tt:360,dist:100,tas:200,wdir:360,wspd:40,vari:0,ff:600}); eq('headwind GS 160',l.gs,160,1e-6); eq('37.5 min',l.min,37.5,1e-6);
/* crosswind from the left: nose left */
l=F.leg({tt:90,dist:100,tas:300,wdir:360,wspd:30,vari:0,ff:600}); eq('WCA ≈ −5.7°',l.wca,-5.739,0.01); eq('heading ≈ 084',l.th,84.26,0.02);
/* log cumulative */
const log=F.navlog([{tt:90,dist:120,wdir:0,wspd:0},{tt:180,dist:60,wdir:0,wspd:0}],240,1200,3000);
eq('cum time 45',log[1].cumMin,45,1e-6); eq('rem fuel 2100',log[1].rem,2100,1e-6); eq('cum dist 180',log[1].cumDist,180,1e-6);
/* units */
eq('1000 L at SG 0.8 = 800 kg',F.kgFromL(1000,.8),800,1e-9); eq('1 USG = 3.785 L',F.lFromUsg(1),3.7854,1e-4); eq('1 IG = 4.546 L',F.lFromIg(1),4.5461,1e-4); eq('1000 kg = 2205 lb',F.lbFromKg(1000),2204.6,0.1);
/* stack */
let s=F.stack({taxi:200,trip:6000,altn:1500,hold:2400}); eq('contingency 300',s.cont,300,1e-9); eq('final reserve 1200',s.fr,1200,1e-9); eq('min 9200',s.min,9200,1e-9);
s=F.stack({taxi:200,trip:2000,altn:900,hold:3600}); eq('contingency at least 5 min = 300',s.cont,300,1e-9);
/* decision point */
const d=F.decisionPoint({taxi:200,trip1:20000,tripDP:16000,altn1:2000,trip2:18000,altn2:1800,fr:1300});
eq('A = 200+20000+200+2000+1300',d.a,23700,1e-9); eq('B = 200+18000+900 (5 % of the whole trip to destination 2)+1800+1300',d.b,22200,1e-9); eq('required = A',d.req,23700,1e-9); eq('standard 24500',d.std,24500,1e-9); eq('saved 800',d.saved,800,1e-9);
eq('isolated: 2 h × 2500',F.isolated(2500),5000,1e-9);
{ const u=F.uplift(11000,3000,0.8); eq('uplift 8000 kg',u.kg,8000,1e-9); eq('= 10000 L',u.l,10000,1e-9); eq('in US gallons',u.usg,10000/3.785411784,1e-9); }
eq('TOD rule 33 000 ft → 99 NM',F.todRule(33000),99,1e-9); eq('3° path 9550 ft ≈ 30 NM',F.todDist(9550),30,0.05); eq('ROD at 150 kt ≈ 796',F.rod(150),796,1);
const c=F.fuelCheck({planned:5000,actual:4700,elapsed:60,plannedDest:2600,toGo:60,fr:1300,altn:1100});
eq('diff −300',c.diff,-300,1e-9); eq('projected at destination 2000',c.atDest,2000,1e-9); eq('not below FR',c.belowFR,false); eq('below FR + altn',c.belowMin,true);
eq('window',F.window1h(600)[0],540,1e-9);
console.log(`fpm: ${pass} passed, ${fail} failed`); if(fail){ console.log(fails.join('\n')); process.exit(1); }
