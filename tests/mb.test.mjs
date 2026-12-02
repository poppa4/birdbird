// Node tests for mbcore.js (run: node tests/mb.test.mjs). Mass build-up, the three limits, CG, % MAC, index, repositioning, floor loads.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const ctx={}; ctx.globalThis=ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(here,'..','mbcore.js'),'utf8'),ctx); const M=ctx.MBC, A=M.A;
let pass=0, fail=0; const fails=[];
function eq(name,got,exp,tol){ const ok=Math.abs(got-exp)<=(tol??1e-6); if(ok) pass++; else { fail++; fails.push(`${name}: got ${got}, expected ${exp}`); } }
function ok(name,c){ if(c) pass++; else { fail++; fails.push(name); } }
const S=o=>Object.assign({},M.DEF,o);

/* mass terms */
eq('DOM = BEM + variable load',A.DOM,42500);
{ const s=S({A:50,B:50,C:50,fwd:1000,aft:1300,bulk:300,tof:12000,trip:8000,taxi:200}), m=M.masses(s);
  eq('traffic load = 150 × 84 + 2 600',m.tl,15200); eq('ZFM = DOM + traffic load',m.zfm,57700); eq('TOM = ZFM + take-off fuel',m.tom,69700);
  eq('taxi mass = TOM + taxi fuel',m.ramp,69900); eq('LM = TOM − trip fuel',m.lm,61700);
  eq('allowed TOM = lowest of MTOM, MZFM + TOF, MLM + trip',m.allowedTom,72500); ok('landing limit governs',m.gov.k==='lm');
  eq('allowed traffic load',m.allowedTl,18000); eq('underload',m.under,2800); ok('nothing exceeded',!m.any); }
{ const m=M.masses(S({tof:6000,trip:4000})); ok('little fuel, long cabin: MZFM governs',m.gov.k==='zfm'); eq('MZFM − DOM',m.allowedTl,18500); }
{ const m=M.masses(S({tof:18000,trip:15000})); ok('long sector: MTOM governs',m.gov.k==='tom'); eq('MTOM − DOM − TOF',m.allowedTl,17500); }
{ const m=M.masses(S({tof:12000,trip:8500,pl:70000})); ok('performance-limited TOM replaces the structural one',m.perf&&m.rtom===70000&&m.gov.k==='tom'); eq('allowed TL with PLTOM 70 t',m.allowedTl,15500); }
{ const m=M.masses(S({A:60,B:60,C:60,fwd:3400,aft:4500,bulk:1500})); ok('full cabin and holds exceed MZFM',m.over.zfm&&m.under<0); }

/* % MAC, arms and index */
eq('25 % MAC is the index reference arm',M.armOf(25),A.IREF,1e-3); eq('pmac(armOf(x)) = x',M.pmac(M.armOf(31.4)),31.4,1e-9);
eq('DOI = 50 with the DOM CG at the reference arm',M.DOI,50,1e-9);
eq('BEM and variable load give the DOM moment',A.BEM*A.BEMARM+A.VAR*A.VARARM,A.DOM*A.DOMARM,1e-3);
{ const s=S({}), c=M.cg(s); let idx=M.DOI; M.ITEMS.forEach(([k])=>{ idx+=M.dIndex(M.itemMass(s,k),A.ARM[k]); });
  eq('index: DOI + the items = ZFM index',idx,c.zf.idx,1e-9); eq('index and arm agree',M.index(c.to.m,c.to.arm),c.to.idx,1e-9);
  eq('ZFM CG = Σ moments ÷ Σ mass',c.zf.arm,c.rows.reduce((a,r)=>a+r.mom,0)/c.rows.reduce((a,r)=>a+r.m,0),1e-9);
  ok('default load is inside the operational envelope',M.inEnv(c.zf,true)&&M.inEnv(c.to,true)&&M.inEnv(c.ld,true)); }
{ const f=M.cg(S({A:60,B:20,C:0,fwd:3400,aft:0,bulk:0})), a=M.cg(S({A:0,B:20,C:60,fwd:0,aft:4500,bulk:1500}));
  ok('nose-heavy load is ahead of the forward limit',f.zf.pct<M.limits(f.zf.m).f); ok('tail-heavy load is behind the aft limit',a.zf.pct>M.limits(a.zf.m).a); }
/* fuel: centre tank ahead of the CG is used first, then the wing fuel behind it */
{ const s=S({tof:17000,trip:14000}), c=M.cg(s); const sp=M.fuelSplit(17000); eq('wing tanks fill first',sp.wing,12400); eq('the rest in the centre tank',sp.ctr,4600);
  const mid=c.path.find(p=>p.fuel<=12400); ok('burning centre-tank fuel moves the CG aft',mid.pct>c.to.pct); ok('burning wing fuel then moves it forward',c.ld.pct<mid.pct); }
/* envelope */
{ const l=M.limits(53000), h=M.limits(78000); eq('forward limit 15 % up to 53 t',l.f,15); eq('forward limit 22 % at MTOM',h.f,22); eq('aft limit 34 % at MTOM',h.a,34);
  eq('aft limit 40 % at 55 t',M.limits(55000).a,40); eq('aft limit 38 % at MLM',M.limits(A.MLM).a,38); ok('operational limits lie inside the certified ones',l.of>l.f&&l.oa<l.a); }
/* trim and forces */
eq('THS UP 2.5 at 17 % MAC',M.ths(17),2.5); eq('THS DN 2.5 at 40 % MAC',M.ths(40),-2.5);
{ const f=M.forces(70000,17), a=M.forces(70000,38); ok('forward CG: bigger tail down-force',f.tail>a.tail&&f.tail>0); ok('forward CG: higher stall speed',f.vs>a.vs); ok('aft CG: smaller stability margin',a.margin<f.margin); eq('lift = weight + tail down-force',f.lift,70000+f.tail,1e-9); }
/* repositioning */
eq('500 kg moved 14.5 m aft in 60 t: +0.1208 m',M.shiftCg(60000,500,14.5),0.12083,1e-4);
eq('mass to move 14.5 m for 0.10 m',M.massToShift(60000,0.10,14.5),413.79,0.01); eq('distance to move 500 kg for 0.10 m',M.distToShift(60000,0.10,500),12,1e-9);
{ const b=M.ballast(60000,18.50,18.60,28.5); eq('ballast in the bulk hold',b,606.06,0.01); eq('and the CG it gives',M.addCg(60000,18.50,b,28.5),18.60,1e-9); }
ok('removing mass behind the CG moves it forward',M.addCg(60000,18.9,-500,28.5)<18.9);
/* weighing */
{ const w=M.weigh([{m:3900,arm:7.61},{m:18800,arm:20.25},{m:18800,arm:20.25}]); eq('mass = sum of the reactions',w.m,41500); eq('CG from the reactions',w.arm,(3900*7.61+37600*20.25)/41500,1e-9); }
/* cargo */
{ const f=M.floor(600,1.0,0.8); eq('floor load 750 kg/m²',f.fl,750); ok('above the 730 kg/m² limit',!f.okF); eq('running load 600 kg/m',f.run,600); ok('running load fine',f.okR); eq('contact area needed',f.needArea,600/730,1e-9); }
{ const f=M.floor(1500,1.2,1.5); eq('running load 1 250 kg/m',f.run,1250); ok('too much per metre',!f.okR); ok('turned lengthwise it is fine',M.floor(1500,1.5,1.2).okR); eq('largest mass on 1.2 × 1.0 m',M.floor(1,1.2,1.0).maxMass,876,1e-9); }

console.log(`mbcore: ${pass} passed, ${fail} failed`); if(fail){ fails.forEach(f=>console.log('  ✗ '+f)); process.exit(1); }
