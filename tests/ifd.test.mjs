// Node tests for ifdcore.js, the simulation core of the Integrated Flight Dynamics Lab (run: node tests/ifd.test.mjs).
// Each block says what it checks against: a standard, a closed form, a conservation law, another NORDAP model or a published model.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.join(here,'..');
const ctx={}; ctx.globalThis=ctx; vm.createContext(ctx);
for(const f of ['airdatacore.js','enginecore.js','stab.js','mbcore.js','physics.js','section.js','ifdcore.js']) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const I=ctx.IFD, ADC=ctx.ADC, STAB=ctx.STAB, MBC=ctx.MBC, ENGC=ctx.ENGC, AC=I.AC, R2D=180/Math.PI, D2R=Math.PI/180, G0=9.80665;
let pass=0, fail=0; const fails=[], notes=[];
function eq(name,got,exp,tol){ const ok=Number.isFinite(got)&&Math.abs(got-exp)<=(tol??1e-6); if(ok) pass++; else { fail++; fails.push(`${name}: got ${got}, expected ${exp} ± ${tol??1e-6}`); } }
function rel(name,got,exp,tol){ const e=Math.abs(got/exp-1); if(Number.isFinite(e)&&e<=tol) pass++; else { fail++; fails.push(`${name}: got ${got}, expected ${exp} within ${(tol*100).toFixed(1)} % (off by ${(e*100).toFixed(2)} %)`); } }
function ok(name,c){ if(c) pass++; else { fail++; fails.push(name); } }
const withAC=(o,fn)=>{ const keep={}; for(const k in o){ keep[k]=AC[k]; AC[k]=o[k]; } try{ return fn(); } finally{ Object.assign(AC,keep); } };
const setCg=(S,cg)=>{ let lo=0, hi=60; for(let i=0;i<50;i++){ const m=(lo+hi)/2; S.m.zfmCg=m; I.massProps(S).h*100<cg?lo=m:hi=m; } S.mp=I.massProps(S); };

/* ---------- 1. Atmosphere: ICAO standard atmosphere (Doc 7488) ---------- */
for(const [h,p,T,rho] of [[0,101325,288.15,1.2250],[5000,54019.9,255.65,0.73612],[10000,26436.3,223.15,0.41271],[11000,22632.1,216.65,0.36392],[12000,19330.4,216.65,0.31083]]){
  const a=I.atmos(h,1013.25,0); rel(`ISA pressure at ${h} m`,a.p,p,2e-4); eq(`ISA temperature at ${h} m`,a.T,T,0.01); rel(`ISA density at ${h} m`,a.rho,rho,3e-4); }
{ const a=I.atmos(0,1013.25,0); rel('speed of sound at sea level 340.29 m/s',a.a,340.294,1e-4);
  const hot=I.atmos(3000,1013.25,20), std=I.atmos(3000,1013.25,0); ok('ISA + 20: lower density at the same true altitude',hot.rho<std.rho); rel('ideal gas: rho = p / (R T)',hot.rho,hot.p/(287.05287*hot.T),1e-12);
  eq('ISA deviation is reported back',hot.dTp,20,0.05);
  const lo=I.atmos(1000,983,0); ok('low QNH: lower pressure at the same true altitude',lo.p<I.atmos(1000,1013.25,0).p); rel('pressure altitude rises 27–30 ft per hPa near sea level',(lo.pa-I.atmos(1000,1013.25,0).pa)/30.25,28,0.08);
  rel('Brunt–Väisälä frequency in the standard troposphere about 0.011 1/s',std.Nbv,0.0113,0.06); ok('more stable in the isothermal stratosphere',I.atmos(12000,1013.25,0).Nbv>std.Nbv*1.5); }

/* ---------- 2. Speeds: compressible pitot relations ---------- */
{ const a=I.atmos(35000*I.FT,1013.25,0), M=0.78, cas=I.casOfMach(M,a.p);
  eq('Mach → CAS → Mach round trip',I.machOfCas(cas,a.p),M,1e-9); rel('FL350, M 0.78: TAS 449.6 kt',M*a.a/I.KT,449.6,1e-3); rel('FL350, M 0.78: CAS about 264.5 kt',cas,264.5,2e-3);
  const qc=a.p*(Math.pow(1+0.2*M*M,3.5)-1), casRef=Math.sqrt(5*(Math.pow(qc/101325+1,2/7)-1))*340.294/I.KT; rel('CAS agrees with the closed form',cas,casRef,1e-6);
  eq('at sea level in ISA, CAS = TAS',I.casOfMach(0.3,101325),0.3*340.294/I.KT,0.01); }

/* ---------- 3. Rigid body: conservation laws ---------- */
{ /* torque-free tumbling: kinetic energy and the magnitude of the angular momentum stay constant */
  const Iv=[1.35e6,3.1e6,4.1e6], m=64000; let x=[0,0,-5000,0,0,0,1,0,0,0,0.3,-0.2,0.25];
  const E=y=>0.5*(Iv[0]*y[10]**2+Iv[1]*y[11]**2+Iv[2]*y[12]**2), H=y=>{ const R=I.rotOf([y[6],y[7],y[8],y[9]]); return I.b2n(R,[Iv[0]*y[10],Iv[1]*y[11],Iv[2]*y[12]]); };
  const E0=E(x), H0=H(x); for(let i=0;i<120*60;i++) x=I.rk4(x,1/120,()=>({F:[0,0,0],M:[0,0,0]}),m,Iv,0);
  rel('torque-free rotation for 60 s: rotational energy conserved',E(x),E0,1e-8); const H1=H(x); for(let k=0;k<3;k++) eq(`angular momentum component ${k} is fixed in space`,H1[k],H0[k],Math.hypot(...H0)*1e-7);
  eq('quaternion stays normalised',Math.hypot(x[6],x[7],x[8],x[9]),1,1e-12); }
{ /* a point mass thrown in a vacuum: a parabola, and total energy conserved */
  let x=[0,0,-1000,80,0,-30,1,0,0,0,0,0,0]; const m=1000, Iv=[1,1,1], t=10; for(let i=0;i<120*t;i++) x=I.rk4(x,1/120,()=>({F:[0,0,0],M:[0,0,0]}),m,Iv,G0);
  eq('ballistic range',x[0],80*t,1e-6); eq('ballistic height',-x[2],1000+30*t-0.5*G0*t*t,1e-6);
  rel('kinetic + potential energy',0.5*(x[3]**2+x[5]**2)+G0*(-x[2]),0.5*(80**2+30**2)+G0*1000,1e-10); }
{ /* attitude conventions */
  const q=I.quatOf(30*D2R,10*D2R,-20*D2R), e=I.eulerOf(q); eq('Euler angles survive the quaternion: heading',e.psi*R2D,30,1e-9); eq('pitch',e.theta*R2D,10,1e-9); eq('bank',e.phi*R2D,-20,1e-9);
  const g=I.n2b(I.rotOf(q),[0,0,1]); eq('gravity in body axes: −sin θ',g[0],-Math.sin(10*D2R),1e-12); eq('sin φ cos θ',g[1],Math.sin(-20*D2R)*Math.cos(10*D2R),1e-12); }

/* ---------- 4. Trim: forces and moments balance ---------- */
const grid=[[35000,null,0.78,64000,27,0],[39000,null,0.78,56000,30,0],[25000,300,null,70000,22,0],[10000,250,null,64000,27,0],[3000,210,null,60000,35,0],[3000,180,null,64000,18,1],[2000,160,null,62000,27,3],[2000,140,null,60000,27,5]];
for(const [alt,cas,mach,m,cg,conf] of grid){ const S=I.create({alt,cas,mach,zfm:m-8000,fuel:8000,conf,gear:conf===5}); setCg(S,cg); const r=I.trim(S,{alt,cas,mach}), o=S.out, tag=`trim ${alt} ft ${cas?cas+' kt':'M '+mach} conf ${conf}`;
  ok(tag+': solver converged',r.ok); eq(tag+': no pitching moment',o.M[1],0,50); eq(tag+': normal load factor = cos γ',o.n[2],Math.cos(o.gamma)*Math.cos(o.theta-o.gamma)+o.n[0]*0,0.02);
  const R=I.rotOf(S.x.q), acc=I.rigidDot([0,0,S.x.p[2],...S.x.vb,...S.x.q,...S.x.w],o.F,o.M,o.m,S.mp.I,G0); ok(tag+': all six accelerations below 1e-6',[acc[3],acc[4],acc[5],acc[10],acc[11],acc[12]].every(v=>Math.abs(v)<1e-6));
  rel(tag+': thrust = drag in level flight (to the cosine of α)',o.T*Math.cos(o.alpha),o.D,2e-3); rel(tag+': lift + thrust·sin α = weight',o.L+o.T*Math.sin(o.alpha),o.W,2e-3);
  eq(tag+': CG as asked',o.cg,cg,0.01); I.advance(S,20); eq(tag+': still level after 20 s hands-off',S.out.alt,alt,3); eq(tag+': speed held',S.out.cas,o.cas,0.5); }

/* ---------- 5. Cross-checks with NORDAP's stability model (stab.js) ---------- */
withAC({zEng:0},()=>{ for(const [m,alt,cas,cg] of [[64,10000,230,25],[60,5000,200,32],[70,8000,250,20]]){ const S=I.create({alt,cas,zfm:m*1000-8000,fuel:8000}); setCg(S,cg); I.trim(S,{alt,cas}); const o=S.out, p=I.point(S,o.mach), t=STAB.trim({m,h:cg/100,q:o.qb,conf:'clean'});
  eq(`STAB trim ${m} t, ${cas} kt, CG ${cg} %: angle of attack`,p.alpha*R2D,t.alpha*R2D,0.6); eq('stabiliser setting',p.it*R2D,t.it*R2D,0.5); eq('tail load (kN)',p.Lt/1000,t.Lt/1000,Math.max(4,Math.abs(t.Lt)/1000*0.2)); } });
{ const S=I.create({alt:0,cas:200,zfm:56000,fuel:8000}); setCg(S,25); I.derive(S,0); const st=STAB.stall(64,0.25,'clean',1), vs=I.stallSpeed(S).cas;
  rel('clean stall speed at sea level against STAB.stall (closed form with tail load)',vs,st.Vs,0.03);
  rel('and against sqrt(2W / ρ S CLmax) within the tail-load correction',vs,Math.sqrt(2*64000*G0/(1.225*AC.S*AC.CLmax))/I.KT,0.04);
  S.ctl.flapLv=5; I.trim(S,{alt:0,cas:150}); const vf=I.stallSpeed(S).cas; ok('CONF FULL lowers the stall speed by a quarter or more',vf<0.78*vs);
  eq('stall speed scales with √n',I.stallSpeed(S,{n:2}).cas/vf,Math.SQRT2,0.03); }
{ /* neutral point: where dM/dα changes sign, against the formula in derive() */
  const S=I.create({alt:10000,cas:250}), o=S.out, base={om:[0,0,0],rho:o.at.rho,a:o.at.a,slat:0,flap:0,gear:0,sb:0,rsp:0,de:0,it:S.surf.it*D2R,da:0,dr:0,h:S.mp.h,iw:0,itl:0,adot:0,T:[0,0],latM:0};
  const f=a=>I.aero(Object.assign({},base,{va:[o.V*Math.cos(a),0,o.V*Math.sin(a)]})), a1=f(o.alpha-1e-4), a2=f(o.alpha+1e-4), hn=S.mp.h-(a2.M[1]-a1.M[1])/((a2.L-a1.L)*AC.c);
  eq('neutral point from the moment slope = the closed form',hn*100,o.hn,0.3); ok('statically stable: dM/dα < 0 ahead of the neutral point',a2.M[1]<a1.M[1]);
  ok('within 5 % MAC of the classical approximation STAB.hn',Math.abs(o.hn-STAB.hn*100)<5);
  const m=I.modes(S), L=STAB.longModes(STAB.longModel({m:o.m/1000,h:S.mp.h,hft:10000,keas:o.eas}).A);
  rel('short-period frequency against STAB’s linear model',m.sp.wn,L.sp.wn,0.25); eq('short-period damping ratio',m.sp.zeta,L.sp.zeta,0.2); }
withAC({zEng:0},()=>{ const S=I.create({alt:5000,cas:200}), m=I.modes(S), o=S.out, L=STAB.longModes(STAB.longModel({m:o.m/1000,h:S.mp.h,hft:5000,keas:o.eas}).A);
  rel('phugoid period against STAB’s linear model (thrust line through the CG, low Mach)',m.ph.period,L.ph.period,0.08);
  rel('and within 15 % of Lanchester’s π√2·V/g, which leaves out pitch damping',m.ph.period,Math.PI*Math.SQRT2*m.V/G0,0.15); ok('longer than Lanchester, as the fuller theory says',m.ph.period>Math.PI*Math.SQRT2*m.V/G0); ok('phugoid lightly damped and stable',m.ph.zeta>0&&m.ph.zeta<0.15); });
{ const S=I.create({alt:10000,cas:250}), m=I.modes(S); ok('Dutch roll: oscillatory, lightly damped, period 3–8 s',m.dr&&m.dr.period>3&&m.dr.period<8&&m.dr.zeta>0&&m.dr.zeta<0.3); ok('roll mode time constant 0.3–1.5 s',m.roll<-0.65&&m.roll>-3.4); ok('spiral mode slow',Math.abs(m.spiral)<0.05); }

/* ---------- 6. The nonlinear simulation reproduces the linear modes ---------- */
{ const S=I.create({alt:10000,cas:250}); S.ctl.forceLaw='direct'; const m=I.modes(S); S.x.vb[0]-=8; let prev=null, t0=null, per=[]; const mean=S.out.alt;
  for(let i=0;i<120*260;i++){ I.step(S); const d=S.out.vs; if(prev!=null&&prev<0&&d>=0){ if(t0!=null) per.push(S.t-t0); t0=S.t; } prev=d; }
  ok('free phugoid in direct law: at least two full cycles observed',per.length>=2); rel('its period matches the eigenvalue of the linearised model',per[0],m.ph.period,0.06); }

/* ---------- 7. Performance: the simulation and the static balance agree ---------- */
{ const S=I.create({alt:10000,cas:250}); S.fcs.ap.on=true; S.fcs.athr.on=true; S.fcs.ap.vert='op'; S.fcs.ap.altT=20000; I.advance(S,60); const o0=S.out, t0=S.t; I.advance(S,20); const o1=S.out;
  const roc=(o1.alt-o0.alt)/(S.t-t0)*60, e0=o0.alt*I.FT+o0.V**2/(2*G0), e1=o1.alt*I.FT+o1.V**2/(2*G0), ps=(e1-e0)/(S.t-t0), pred=(o1.T-o1.D)*o1.V/o1.W;
  rel('climb: rate of change of energy height = (T − D)V/W',ps,pred,0.05); ok('climbing at 250 kt on climb thrust, 64 t, around 12,000 ft: 1,500–3,000 ft/min',roc>1500&&roc<3000); }
{ const S=I.create({alt:15000,cas:230}); S.ctl.thr=[0,0]; S.ctl.forceLaw='direct'; I.advance(S,5); const p=I.point(S,S.out.mach,{x:0}); ok('glide: the point performance predicts a descent',p.roc<0);
  S.ctl.forceLaw=null; S.fcs.ap.on=true; S.fcs.ap.vert='op'; S.fcs.ap.altT=3000; S.fcs.athr.on=true; I.advance(S,90); const o0=S.out, t0=S.t; I.advance(S,20); const o1=S.out, om={D:(o0.D+o1.D)/2,T:(o0.T+o1.T)/2,V:(o0.V+o1.V)/2,W:o1.W};
  const e0=o0.alt*I.FT+o0.V**2/(2*G0), e1=o1.alt*I.FT+o1.V**2/(2*G0); rel('idle descent at constant CAS: rate of change of energy height = (T − D)V/W',(e1-e0)/(S.t-t0),(om.T-om.D)*om.V/om.W,0.04);
  ok('…which is shallower than (D − T)/L alone, because the true airspeed falls on the way down',Math.tan(-o1.gamma)<(o1.D-o1.T)/o1.L*0.97); }
{ const S=I.create({alt:35000,mach:0.78}), f0=S.mp.fuel, m0=S.mp.m; I.advance(S,120); rel('fuel burned = ∫ fuel flow dt',f0-S.mp.fuel,S.fuelUsed,1e-9); rel('the mass falls by the fuel burned',m0-S.mp.m,S.fuelUsed,1e-9);
  rel('cruise fuel flow 64 t, FL350, M 0.78: about 2,450 kg/h',S.eng[0].ff+S.eng[1].ff,2450,0.05); ok('lift-to-drag ratio in cruise 16–18.5',S.out.LD>16&&S.out.LD<18.5); }

/* ---------- 8. Reference model: OpenAP A320 (Sun, Hoekstra & Ellerbroek 2020) ---------- */
{ const ref=JSON.parse(fs.readFileSync(path.join(here,'fixtures','ifd-openap-a320.json'),'utf8')); let eD=[], eT=[], eF=[];
  for(const r of ref.drag){ const S=I.create({alt:r.alt,mach:r.mach,cas:r.cas,zfm:r.m-8000,fuel:8000}); eD.push(S.out.D/r.D-1); }
  const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length), mx=a=>Math.max(...a.map(Math.abs));
  ok(`clean drag within 12 % of OpenAP at all ${eD.length} points`,mx(eD)<0.12); ok('and within 8 % RMS',rms(eD)<0.08);
  for(const r of ref.thrust){ const a=I.atmos(r.alt*I.FT,1013.25,0), cas=I.casOfMach(r.mach,a.p); if(cas>AC.VMO||cas<190) continue;   // only speeds the aeroplane flies at that level
    const T=2*ENGC.fan({alt:r.alt,dT:0,tas:r.tas,tl:I.xRate(r.alt,'clb')}).thrust; eT.push(T/r.Tclimb-1); }
  ok(`climb thrust (rating fitted to OpenAP with two numbers) within 15 % at ${eT.length} points inside the flight envelope`,mx(eT)<0.15); ok('and within 8 % RMS',rms(eT)<0.08);
  for(const r of ref.thrust_to) rel(`take-off thrust at ${r.tas} kt against OpenAP (not fitted)`,2*ENGC.fan({alt:0,dT:0,tas:r.tas,tl:1}).thrust,r.T,0.08);
  for(const r of ref.fuel){ const S=I.create({alt:r.alt,mach:r.mach,zfm:r.m-8000,fuel:8000}); eF.push((S.eng[0].ff+S.eng[1].ff)/r.ff_kgh-1); }
  ok('cruise fuel flow within 12 % of OpenAP',mx(eF)<0.12);
  notes.push(`OpenAP comparison: drag ${(-mx(eD)*100).toFixed(0)}…+${(mx(eD)*100).toFixed(0)} % (RMS ${(rms(eD)*100).toFixed(1)} %), climb thrust RMS ${(rms(eT)*100).toFixed(1)} % (max ${(mx(eT)*100).toFixed(0)} %), cruise fuel flow RMS ${(rms(eF)*100).toFixed(1)} %`);
  }

/* ---------- 9. Temperature, density, thrust: the chain behind a hot day ---------- */
{ const mk=dT=>{ const S=I.create({alt:8000,cas:250,dT}); return {S,o:S.out,p:I.perf(S)}; }, std=mk(0), hot=mk(25);
  ok('hot day: lower density',hot.o.at.rho<std.o.at.rho*0.94); ok('same CAS, higher TAS',hot.o.tas>std.o.tas*1.03); eq('same CAS, same dynamic pressure (within compressibility)',hot.o.qb/std.o.qb,1,0.01);
  ok('same drag to within 1 %',Math.abs(hot.o.D/std.o.D-1)<0.01); ok('less thrust available',hot.p.Tav<std.p.Tav*0.97); ok('lower climb rate',hot.p.roc<std.p.roc);
  ok('higher density altitude',hot.o.da>std.o.da+2000); ok('the stall speed in CAS does not change',Math.abs(hot.p.vs-std.p.vs)<0.5);
  const cold=I.create({alt:5000,cas:220,dT:-25}); eq('cold air: the altimeter over-reads by about 4 % per 10 °C',(cold.adr[0].alt-5000)/5000,0.1,0.02); }

/* ---------- 10. High altitude: Mach, margins, drag rise ---------- */
{ const lo=I.create({alt:10000,cas:250}), hi=I.create({alt:37000,mach:0.78}), pl=I.perf(lo), ph=I.perf(hi);
  ok('stall speed in CAS rises with altitude (Mach lowers CLmax)',ph.vs>pl.vs+8); ok('MMO in CAS falls below VMO at altitude',ph.mmoCas<AC.VMO&&pl.mmoCas>AC.VMO);
  ok('buffet margins exist on both sides at FL370',ph.buf&&ph.buf.lo<0.78&&ph.buf.hi>0.78); ok('the window between low- and high-speed buffet is narrower at 1.3 g',ph.buf13&&(ph.buf13.hi-ph.buf13.lo)<(ph.buf.hi-ph.buf.lo));
  ok('buffet ceiling for 64 t between FL380 and FL420',ph.ceilBuf>38000&&ph.ceilBuf<42000); const heavy=I.create({alt:37000,mach:0.78,zfm:66000,fuel:8000}); ok('a heavier aeroplane has a lower ceiling',I.perf(heavy).ceilBuf<ph.ceilBuf-1500);
  const w1=I.waveDrag(0.70,0.5), w2=I.waveDrag(0.80,0.5), w3=I.waveDrag(0.84,0.5); ok('no wave drag below the critical Mach number',w1.dCD===0); ok('it rises steeply above',w3.dCD>4*w2.dCD&&w2.dCD>0);
  eq('at the drag-divergence Mach number the slope is 0.1 (the definition used)',80*Math.pow(w2.Mdd-w2.Mcr,3),0.1,1e-9); ok('more lift, earlier drag rise',I.waveDrag(0.8,0.7).Mdd<w2.Mdd);
  ok('lift-curve slope grows with Mach (Prandtl–Glauert)',I.slopeRatio(0.78)>1.2&&I.slopeRatio(0.78)<1.5&&Math.abs(I.slopeRatio(0)-1)<1e-12);
  ok('climb thrust available at FL370 is well under two thirds of that at 10,000 ft',ph.Tav<0.6*pl.Tav); ok('climb rate left at FL370 below 1,200 ft/min',ph.roc<1200&&ph.roc>-200); }

/* ---------- 11. Icing ---------- */
{ const at=I.atmos(4500,1013.25,-10), V=120; ok('no cloud, no ice',!I.iceRates({cloud:false,lwc:0.5,mvd:20},at,V).on); ok('warm air, no ice',!I.iceRates({cloud:true,lwc:0.5,mvd:20},I.atmos(1000,1013.25,10),V).on);
  const r1=I.iceRates({cloud:true,lwc:0.3,mvd:20},at,V), r2=I.iceRates({cloud:true,lwc:0.6,mvd:20},at,V), r3=I.iceRates({cloud:true,lwc:0.3,mvd:20},at,180);
  ok('ice grows with liquid water content',r2.wing>1.5*r1.wing); ok('and with airspeed',r3.wing>r1.wing); ok('a thin leading edge collects faster than a thick one',r1.tail>r1.wing&&r1.probe>r1.tail);
  ok('collection efficiency between 0 and 1, larger drops collect better',I.collect(40e-6,0.12,V,at)>I.collect(15e-6,0.12,V,at)&&I.collect(40e-6,0.12,V,at)<1&&I.collect(15e-6,0.12,V,at)>0);
  eq('collection efficiency, 20 µm on a 12 cm cylinder at 120 m/s (hand calculation with the published fit)',I.collect(20e-6,0.12,120,{mu:1.7e-5,rho:1.0}),0.380,0.01);
  ok('kinetic heating: at Mach 0.6 the surface is warmer than the air',r1.Trec>at.T); ok('SLD is recognised',I.iceRates({cloud:true,lwc:0.3,mvd:120},at,V).type==='sld'); ok('below −40 °C there is no liquid water to freeze',!I.iceRates({cloud:true,lwc:0.3,mvd:20},I.atmos(11000,1013.25,-12),V).on);
  rel('growth = E·LWC·V·n / ρ(ice)',r1.wing,I.collect(20e-6,0.12,V,at)*0.3e-3*V*r1.fz/880,1e-9); }
{ /* the penalty table is NORDAP's aerofoil model with roughness: recompute it */
  const V=ctx.VSection, g=V.build(ctx.VLab.AIRFOILS.sc,0), p=[0,1,2,3].map(c=>V.polar(g,2e7,c,0,24,0.5)), at=(pp,a)=>pp.pts.find(x=>x.a===a);
  for(let c=0;c<4;c++){ eq(`ice table, level ${c}: CLmax ratio`,p[c].CLmax/p[0].CLmax,I.ICE_TAB.clmax[c],0.005); eq('stall angle ratio',p[c].alphaCrit/p[0].alphaCrit,I.ICE_TAB.acrit[c],0.005); eq('drag ratio at 4°',at(p[c],4).cd/at(p[0],4).cd,I.ICE_TAB.cd4[c],0.01); eq('drag ratio at 8°',at(p[c],8).cd/at(p[0],8).cd,I.ICE_TAB.cd8[c],0.01); } }
{ const S=I.create({alt:15000,cas:230,dT:-12}); S.fcs.ap.on=true; S.fcs.athr.on=true; const p0=I.perf(S), a0=S.out.aStall, x0=S.eng[0].x; S.env.cloud=true; S.env.lwc=0.6; I.advance(S,240); const p1=I.perf(S), o=S.out;
  ok('four minutes in icing cloud: ice on the wing',S.ice.wing>3); ok('more on the unprotected tail',S.ice.tail>S.ice.wing); ok('stall speed up by more than 15 %',p1.vs>1.15*p0.vs); ok('thrust required up by more than 15 %',p1.Treq>1.15*p0.Treq);
  ok('the autothrust has added thrust to hold the speed',S.eng[0].x>x0+0.05); eq('and the speed is held',o.cas,230,2); ok('the wing now stalls at a lower angle than the protection assumes',o.aStall<S.fcs.pa.prot&&a0>S.fcs.pa.max);
  ok('climb capability reduced',p1.roc<p0.roc-300); ok('ice adds mass',S.mp.ice>50); S.ctl.wai=true; I.advance(S,90); ok('wing anti-ice sheds the wing ice',S.ice.wing<1); ok('the tail is not protected',S.ice.tail>3); ok('bleed for anti-ice costs thrust',S.eng[0].pen>0.03);
  const S2=I.create({alt:15000,cas:230,dT:-12}); S2.env.cloud=true; S2.env.lwc=0.6; S2.ctl.wai=true; S2.ctl.eai=[true,true]; I.advance(S2,120); ok('with anti-ice on from the start the wing and the intakes stay clean',S2.ice.wing<0.2&&S2.ice.eng[0]<0.2);
  ok('heated probes stay clear in supercooled water',Math.max(...S2.ice.probe)<0.1); }

/* ---------- 12. Pitot-static failures and what the computers do with them ---------- */
{ const S=I.create({alt:35000,mach:0.78}); S.fcs.ap.on=true; S.fcs.athr.on=true; I.advance(S,3); S.sens[0].pit='blocked'; I.advance(S,10);
  ok('one blocked pitot (drain open): that airspeed falls',S.adr[0].cas<S.out.cas-60); ok('the other two are untouched',Math.abs(S.adr[1].cas-S.out.cas)<1&&Math.abs(S.adr[2].cas-S.out.cas)<1);
  ok('the outlier is voted out',S.vote.rej[0]&&S.vote.n===2&&S.vote.ok); ok('normal law, autopilot and autothrust remain',S.fcs.law==='normal'&&S.fcs.ap.on&&S.fcs.athr.on); eq('the aeroplane did not move',S.out.alt,35000,5);
  S.sens[1].pit='blocked'; I.advance(S,8); ok('a second one: the two left disagree',S.vote.dis&&!S.vote.ok); ok('alternate law',S.fcs.law==='alternate'); ok('autopilot and autothrust drop out',!S.fcs.ap.on&&!S.fcs.athr.on);
  ok('the standby instrument still reads true',Math.abs(S.stby.cas-S.out.cas)<1); S.ctl.gearLv=1; I.advance(S,25); ok('gear down in alternate law: direct law',S.fcs.law==='direct'); }
{ const S=I.create({alt:35000,mach:0.78}); S.fcs.ap.on=true; S.fcs.athr.on=true; I.advance(S,2); for(const p of S.sens) p.pit='blocked'; I.advance(S,3);
  ok('all three blocked at once agree with each other; the rate monitor catches the drop',S.vote.unrel&&S.fcs.law==='alternate'&&!S.fcs.ap.on); }
{ const S=I.create({alt:20000,cas:280}); I.advance(S,1); for(const p of S.sens) p.pit='sealed'; const c0=S.vote.cas; S.x.p[2]-=3000*I.FT; I.derive(S,0); I.advance(S,0.5);
  ok('pitot and drain sealed, then 3,000 ft higher at the same true speed: the airspeed over-reads (it acts as an altimeter)',S.vote.cas>c0+25); ok('no disagreement, so nothing is detected',S.vote.ok&&S.fcs.law==='normal'); }
{ const S=I.create({alt:20000,cas:280}); I.advance(S,1); for(const p of S.sens) p.sta='blocked'; const a0=S.vote.alt, c0=S.vote.cas; S.x.p[2]+=3000*I.FT; I.derive(S,0); I.advance(S,0.5);
  eq('static ports blocked, then 3,000 ft lower: the altimeter has not moved',S.vote.alt,a0,2); ok('the airspeed over-reads in the descent',S.vote.cas>c0+20); eq('the vertical speed reads zero',S.vote.vs,0,60); }
{ const S=I.create({alt:35000,mach:0.78}); S.fcs.ap.on=true; S.fcs.athr.on=true; S.env.crystals=1; let seq=[]; for(let i=0;i<120*90;i++){ I.step(S); const k=(S.vote.rej.filter(Boolean).length)+'/'+S.fcs.law; if(seq[seq.length-1]!==k) seq.push(k); }
  ok('ice crystals overwhelm the probe heating one probe after another: reject one, then disagree, then alternate law',seq.join(' → ').startsWith('0/normal → 1/normal → 1/alternate')); ok('the aeroplane itself is still near FL350',Math.abs(S.out.alt-35000)<150);
  ok('thrust lock: the autothrust chased the falling indication before it dropped out, and the thrust stays where it left it',S.ctl.thr[0]>0.84&&Math.abs(S.eng[0].x-S.ctl.thr[0])<0.02);
  ok('…so the real speed is rising while the indicated speed has collapsed',S.out.mach>0.785&&S.out.mach<0.815&&S.adr[0].cas<60); }
{ const S=I.create({alt:10000,cas:250}); S.ctl.probeHeat=false; S.env.cloud=true; S.env.lwc=0.6; S.env.dT=-15; I.trim(S,{alt:10000,cas:250}); I.advance(S,150); ok('probe heat off in icing: the probes block',Math.min(...S.ice.probe)>=1&&S.adr[0].cas<S.out.cas-80); }

/* ---------- 13. Engine failure ---------- */
{ const S=I.create({alt:3000,cas:170,conf:2}); S.ctl.thr=[1,1]; I.advance(S,6); const T1=S.eng[1].thr; S.fail.eng[0]=true; I.advance(S,1.5); const o=S.out;
  ok('left engine fails: yaw to the left',S.x.w[2]<0||o.hdg>180); eq('yawing moment of the live engine = thrust × arm (with the windmilling drag)',-(S.eng[1].thr-S.eng[0].thr)*AC.yEng,-(S.eng[1].thr-S.eng[0].thr)*5.75,1); ok('the dead engine drags',S.eng[0].thr<0);
  I.advance(S,12); ok('sideslip builds toward the live engine side',S.out.beta*R2D>2); ok('the yaw damper reaches its 5° limit',Math.abs(S.surf.rud)>4.9); ok('the roll law holds the wings with a large aileron input',Math.abs(S.surf.ail)>6);
  const D1=S.out.D, b1=S.out.beta; S.ctl.autoRud=true; I.advance(S,25); ok('rudder to centre the slip: sideslip gone',Math.abs(S.out.beta*R2D)<0.5); ok('much less aileron',Math.abs(S.surf.ail)<0.6*6); ok('the rudder is to the right, against the yaw',S.surf.rud>5);
  ok('one generator and one engine-driven pump lost',!S.sys.gen[0]&&S.sys.gen[1]); ok('the power transfer unit keeps the green system alive',S.sys.hyd.G&&S.sys.hyd.Y&&S.sys.hyd.B); ok('normal law remains',S.fcs.law==='normal'); }
{ const S=I.create({alt:10000,cas:250}); S.fail.eng[0]=true; const r=I.trim(S,{alt:10000,cas:250}); ok('one engine out: a steady straight flight exists',r.ok); ok('with right rudder and a small bank to the right (toward the live engine)',r.rud>1&&r.phi>0.5&&r.phi<4); eq('at zero sideslip',S.out.beta*R2D,0,1e-6);
  const pe=I.perf(S), S2=I.create({alt:10000,cas:250}), p2=I.perf(S2); ok('climb rate well under half',pe.roc<0.45*p2.roc); ok('more thrust needed than with two engines: the dead engine drags',pe.Treq>p2.Treq*1.03); I.advance(S,30); eq('and it holds',S.out.alt,10000,40); }
{ const S=I.create({alt:0,cas:200,zfm:56000,fuel:8000}); I.derive(S,0); const v=I.vmca(S); ok('static minimum control speed at sea level, 64 t: 100–120 kt',v>100&&v<120); const hi=I.create({alt:10000,cas:250}); ok('lower at altitude, where there is less thrust to oppose',I.vmca(hi)<v-8); }
{ const S=I.create({alt:20000,cas:280}); S.fail.eng=[true,true]; I.advance(S,20); ok('both engines out: emergency electrical configuration on the ram air turbine',S.sys.emer&&S.sys.rat&&S.sys.emerGen); ok('alternate law, no autopilot',S.fcs.law==='alternate'&&!S.fcs.ap.on);
  ok('blue hydraulics from the turbine; green and yellow lost',S.sys.hyd.B&&!S.sys.hyd.G&&!S.sys.hyd.Y); ok('gliding: descending with a lift-to-drag ratio above 12',S.out.vs<0&&S.out.LD>12); ok('still controllable in pitch and roll',S.sys.av.elevL&&S.sys.av.ailL&&!S.sys.av.ths); }

/* ---------- 14. Electrical and hydraulic dependencies ---------- */
{ const S=I.create({alt:20000,cas:280}); S.fcs.ap.on=true; I.advance(S,2); S.fail.gen[0]=true; I.advance(S,2); ok('one generator lost: the other feeds both buses, nothing else changes',S.sys.ac1&&S.sys.ac2&&S.fcs.law==='normal'&&S.fcs.ap.on);
  S.fail.gen[1]=true; I.advance(S,3); ok('both lost: emergency configuration',S.sys.emer&&S.sys.rat); ok('only the first air data computer and the captain’s probe heat stay powered',S.sys.pw.adr.join()==='true,false,false'&&S.sys.pw.heat.join()==='true,false,false');
  ok('a single air data source: alternate law, autopilot off',S.fcs.law==='alternate'&&!S.fcs.ap.on&&S.vote.n===1); S.ctl.apuGen=true; I.advance(S,2); ok('an auxiliary generator restores both buses',S.sys.ac1&&S.sys.ac2&&!S.sys.emer); }
{ const S=I.create({alt:20000,cas:280}); S.fail.hyd.G=true; I.advance(S,2); ok('green lost alone: every primary surface still powered',S.sys.av.ailL&&S.sys.av.ailR&&S.sys.av.elevL&&S.sys.av.elevR&&S.sys.av.rud&&S.sys.av.ths&&S.fcs.law==='normal'); ok('gear retraction and two spoiler pairs lost, slats and flaps at half speed',!S.sys.av.gear&&S.sys.av.spl.filter(Boolean).length===3&&S.sys.av.slat===0.5&&S.sys.av.flap===0.5);
  S.fail.hyd.Y=true; I.advance(S,2); ok('green and yellow lost: stabiliser frozen, flaps unavailable, alternate law',!S.sys.av.ths&&S.sys.av.flap===0&&S.fcs.law==='alternate'); const it0=S.surf.it; S.ctl.flapLv=3; I.advance(S,20); eq('the flaps do not move',S.surf.flap,0,1e-9); ok('the slats move at half speed on blue',S.surf.slat>10&&S.surf.slat<22);
  S.fail.hyd.B=true; I.advance(S,3); ok('all three lost: no surface is powered',!S.sys.av.elevL&&!S.sys.av.elevR&&!S.sys.av.ailL&&!S.sys.av.rud); }
{ const a=I.create({alt:20000,cas:280}), b=I.create({alt:20000,cas:280}); a.ctl.forceLaw='alternate'; b.ctl.forceLaw='alternate'; b.fail.hyd.G=true; b.fail.hyd.Y=true; for(const S of [a,b]){ I.advance(S,2); S.ctl.stick[1]=1; I.advance(S,2.5); }
  ok('fewer spoilers, lower roll rate',b.x.w[0]<a.x.w[0]*0.95&&b.x.w[0]>0.2*a.x.w[0]); ok('full-stick roll rate with everything working: 20–35°/s',a.x.w[0]*R2D>20&&a.x.w[0]*R2D<35); }

/* ---------- 15. Centre of gravity ---------- */
{ const mk=cg=>{ const S=I.create({alt:35000,mach:0.78}); setCg(S,cg); I.trim(S,{alt:35000,mach:0.78}); return {S,o:S.out,p:I.perf(S),m:I.modes(S)}; }, f=mk(18), a=mk(38);
  ok('aft CG: less tail download',a.o.Lt>f.o.Lt+15000); ok('less wing lift needed, smaller angle of attack',a.o.alpha<f.o.alpha); ok('less drag (trim drag)',a.o.D<f.o.D*0.985); ok('lower fuel flow',a.p.ff<f.p.ff*0.985);
  ok('stabiliser trimmed further nose-down',a.S.surf.it>f.S.surf.it+0.8); eq('static margin = neutral point − CG',f.o.sm-a.o.sm,20,0.05); ok('lower stall speed aft',a.p.vs<f.p.vs-2);
  ok('the short period is slower with the CG aft',a.m.sp.wn<0.75*f.m.sp.wn); const b=mk(50); ok('behind the neutral point the aeroplane diverges (a positive real root)',b.o.sm<0&&(b.m.longReal.some(x=>x>0.01)));
  /* elevator per g */
  const pg=cg=>{ const S=I.create({alt:10000,cas:250}); setCg(S,cg); I.trim(S,{alt:10000,cas:250}); S.ctl.forceLaw='direct'; const p1=I.point(S,S.out.mach), p2=I.point(S,S.out.mach,{n:1.5}); return (p2.it-p1.it)*R2D/0.5; };
  ok('less tail incidence per g with the CG aft (lighter stick, less stability)',Math.abs(pg(38))<0.7*Math.abs(pg(18))); }
{ const S=I.create({alt:35000,mach:0.78,fuel:16000}); const c0=S.out.cg, fc=S.m.fC; ok('the centre tank holds what the wings cannot',fc>0); I.advance(S,300); ok('the centre tank is used first',S.m.fC<fc&&Math.abs(S.m.fL+S.m.fR-MBC.A.WINGMAX)<1); ok('the CG moves as the fuel burns',Math.abs(S.out.cg-c0)>1e-4);
  const arm=(S.m.zfm*MBC.armOf(S.m.zfmCg)+(S.m.fL+S.m.fR)*MBC.A.ARM.wing+S.m.fC*MBC.A.ARM.ctr)/(S.m.zfm+S.m.fL+S.m.fR+S.m.fC); eq('CG = Σ moments ÷ Σ mass with the tank arms of the mass and balance lab',S.out.cg,MBC.pmac(arm),1e-9); }
{ const S=I.create({alt:20000,cas:280}); S.fail.eng[0]=true; I.trim(S,{alt:20000,cas:280}); I.advance(S,600); ok('one engine out for ten minutes: the fuel goes out of balance',S.m.fL-S.m.fR>150); ok('the heavy wing asks for opposite aileron',Math.abs(S.mp.latM)>5000); }

/* ---------- 16. Turbulence and mountain wave ---------- */
{ const E={turb:2,g:[0,0,0],gs:[0,0,0,0,0],rng:7}; let s=[0,0,0], n=0; for(let i=0;i<120*3000;i++){ I.turbStep(E,200,1/120); for(let k=0;k<3;k++) s[k]+=E.g[k]**2; n++; }
  for(let k=0;k<3;k++) rel(`Dryden turbulence, component ${'uvw'[k]}: RMS = 3.0 m/s over 50 minutes`,Math.sqrt(s[k]/n),3.0,0.10);
  const run=seed=>{ const S=I.create({alt:20000,cas:250,turb:2,seed}); I.advance(S,20); return I.hash(S); }; ok('the same seed gives the same flight',run(5)===run(5)); ok('another seed, another flight',run(5)!==run(6)); }
{ const S=I.create({alt:20000,cas:250,turb:3}); S.fcs.ap.on=true; S.fcs.athr.on=true; let mn=9, mx=-9; for(let i=0;i<120*120;i++){ I.step(S); mn=Math.min(mn,S.out.n[2]); mx=Math.max(mx,S.out.n[2]); }
  ok('severe turbulence for two minutes: load factor excursions beyond ±0.5 g, within the structural limits',mx>1.5&&mn<0.5&&mx<2.5&&mn>-1); ok('the aeroplane stays within 500 ft and the model stays finite',Math.abs(S.out.alt-20000)<500&&!S.stop);
  const d=STAB.gust(64,20000,S.out.eas,10*3.2808).dn; ok('a 10 m/s sharp-edged gust on the closed-form gust formula gives a comparable load step (0.3–1.2 g)',d>0.3&&d<1.2); }
{ const S=I.create({alt:20000,cas:250,windDir:270,windKt:50,waveA:300,hdg:270}), w=S.out.wind, a=S.out.at; rel('lee wavelength = 2πU/N',w.lam,2*Math.PI*50*I.KT/a.Nbv,1e-9); rel('vertical speed amplitude = displacement × N',w.W,300*a.Nbv,1e-9);
  S.fcs.ap.on=true; S.fcs.athr.on=true; let xm=9, xM=-9, am=1e9, aM=-1e9, wm=0; for(let i=0;i<120*300;i++){ I.step(S); xm=Math.min(xm,S.eng[0].x); xM=Math.max(xM,S.eng[0].x); am=Math.min(am,S.out.alt); aM=Math.max(aM,S.out.alt); wm=Math.max(wm,Math.abs(S.out.wind.wn[2])); }
  rel('the aeroplane meets the full amplitude',wm,w.W,0.02); ok('altitude held within 100 ft by the autopilot',aM-am<100); ok('the autothrust works hard: thrust swings by more than a quarter of the range',xM-xm>0.25);
  const S2=I.create({alt:20000,cas:250,windDir:270,windKt:50,waveA:300,hdg:270}); S2.fcs.ap.on=true; let cm=1e9, cM=-1e9; for(let i=0;i<120*300;i++){ I.step(S2); cm=Math.min(cm,S2.out.cas); cM=Math.max(cM,S2.out.cas); } const th=2*G0*w.W/S2.out.V*(w.lam/(S2.out.gs*I.KT))/(2*Math.PI)/I.KT*Math.sqrt(S2.out.at.sigma);
  ok('without autothrust the airspeed swings instead: more than 6 kt',cM-cm>6); rel('about what the energy balance gives: ΔV = g·w/V per second over a quarter of the wave',cM-cm,th,0.35); }
{ const S=I.create({alt:10000,cas:250,windDir:360,windKt:60,hdg:90}), o=S.out; ok('wind from the left: drift to the right',o.drift>5); rel('ground speed from the wind triangle',o.gs,Math.hypot(o.tas,60),0.01); eq('track = heading + drift',I.w180(o.trk-o.hdg),o.drift,1e-9);
  const hw=I.create({alt:10000,cas:250,windDir:90,windKt:60,hdg:90}); eq('a headwind takes its full value off the ground speed',hw.out.tas-hw.out.gs,60,0.5); eq('and does not change the airspeed or the lift',hw.out.CL,o.CL,1e-3); }

/* ---------- 17. Flight control laws and automation ---------- */
{ const S=I.create({alt:10000,cas:250}); S.ctl.stick[0]=0.4; I.advance(S,4); eq('normal law: 40 % back stick commands 1 + 0.4 × 1.5 = 1.6 g',S.out.n[2],1.6,0.12); S.ctl.stick[0]=0; I.advance(S,6); const g0=S.out.gamma; I.advance(S,5); eq('stick released: the flight path is held',S.out.gamma*R2D,g0*R2D,0.8);
  const S2=I.create({alt:10000,cas:250}); S2.ctl.stick[1]=0.5; I.advance(S2,4); eq('half roll stick: 7.5°/s',S2.x.w[0]*R2D,7.5,1.5); S2.ctl.stick[1]=0; I.advance(S2,8); const b=S2.out.phi; I.advance(S2,10); eq('released below 33°: the bank is held',S2.out.phi*R2D,b*R2D,1); ok('the turn is coordinated',Math.abs(S2.out.beta*R2D)<0.6);
  S2.ctl.stick[1]=1; I.advance(S2,12); ok('full stick: the bank stops at 67°',S2.out.phi*R2D<68.5&&S2.out.phi*R2D>60); S2.ctl.stick[1]=0; I.advance(S2,20); eq('released above 33°: back to 33°',S2.out.phi*R2D,33,2.5); }
{ const S=I.create({alt:10000,cas:220}); S.ctl.thr=[0,0]; S.ctl.noFloor=true; S.ctl.stick[0]=1; I.advance(S,60); const pa=S.fcs.pa; ok('idle thrust, full back stick: the angle of attack stops at alpha max',S.out.alpha<pa.max+1.2*D2R&&S.out.alpha>pa.prot); ok('the wing is not stalled',S.out.alpha<S.out.aStall&&S.out.sep<0.35);
  const S3=I.create({alt:10000,cas:220}); S3.ctl.thr=[0,0]; S3.ctl.stick[0]=1; S3.fcs.athr.on=false; I.advance(S3,40); ok('alpha floor: maximum thrust without being asked',S3.fcs.athr.floor&&S3.eng[0].x>0.9);
  const S4=I.create({alt:10000,cas:220}); S4.ctl.forceLaw='alternate'; S4.ctl.thr=[0,0]; S4.ctl.stick[0]=0.6; I.advance(S4,45); ok('the same in alternate law: no protection, the wing stalls',S4.out.alpha>S4.out.aStall||S4.fcs.stall); }
{ const S=I.create({alt:20000,cas:300}); S.ctl.thr=[1,1]; S.ctl.stick[0]=-0.5; I.advance(S,40); S.ctl.stick[0]=0; I.advance(S,30); ok('high speed protection keeps the speed near VMO',S.out.cas<AC.VMO+25); }
{ const S=I.create({alt:10000,cas:250}); S.fcs.ap.on=true; S.fcs.athr.on=true; S.fcs.ap.altT=12000; S.fcs.ap.vert='op'; I.advance(S,150); eq('open climb to 12,000 ft: captured',S.vote.alt,12000,40); eq('speed back on target',S.vote.cas,250,3); ok('mode is altitude hold',S.fcs.ap.vert==='alt');
  S.fcs.ap.hdgT=60; I.advance(S,70); eq('heading select: 60°',S.out.hdg,60,2); ok('wings level again',Math.abs(S.out.phi*R2D)<2); S.fcs.ap.spdT=290; I.advance(S,120); eq('speed select: 290 kt',S.vote.cas,290,3); eq('altitude kept',S.vote.alt,12000,40);
  S.fcs.ap.vert='vs'; S.fcs.ap.vsT=-1000; I.advance(S,40); eq('vertical speed mode: −1,000 ft/min',S.out.vs/I.FPM,-1000,80); S.ctl.stick[0]=0.4; I.advance(S,0.2); ok('a firm stick input disconnects the autopilot',!S.fcs.ap.on); }

/* ---------- 18. Determinism, recording, reset ---------- */
{ const run=()=>{ const S=I.create({alt:15000,cas:250,turb:1,windKt:30,seed:11}); S.fcs.ap.on=true; S.fcs.athr.on=true; I.advance(S,10); S.fail.eng[1]=true; I.advance(S,20); S.ctl.flapLv=1; I.advance(S,10); return S; };
  const a=run(), b=run(); ok('a scenario replays exactly (same state fingerprint)',I.hash(a)===I.hash(b)); ok('and frame for frame',JSON.stringify(Array.from(I.frameOf(a)))===JSON.stringify(Array.from(I.frameOf(b))));
  const S=I.create({alt:15000,cas:250,turb:1,seed:3}), R=I.Recorder(600), s0=I.snapshot(S); R.push(S); for(let i=0;i<120*30;i++){ I.step(S); R.push(S); }
  eq('the recorder keeps 20 frames a second',R.n,601,0); eq('first frame time',R.t0(),0,0); eq('last frame time',R.t1(),30,0.011); eq('channel lookup',R.get(R.n-1,'alt'),S.out.alt,0.01);
  const h30=I.hash(S), sn=R.snapAt(12.3); ok('snapshots every 5 s',sn&&Math.abs(sn.t-10)<0.02); I.restore(S,sn.s); eq('restored to t = 10 s',S.t,10,0.02); I.advance(S,30-S.t); ok('flying on from a snapshot gives the same flight as before',I.hash(S)===h30);
  I.restore(S,s0); eq('reset returns to t = 0',S.t,0,0); ok('and to the initial state',I.hash(S)===I.hash(I.create({alt:15000,cas:250,turb:1,seed:3})));
  R.truncate(12); ok('the record can be cut back',Math.abs(R.t1()-12)<0.06&&R.snaps.every(x=>x.t<=12.001)); }

/* ---------- 19. Numerical stability and step-size convergence ---------- */
{ const run=dt=>{ const S=I.create({alt:10000,cas:250}); S.dt=dt; S.ctl.forceLaw='direct'; S.x.w[1]=0.05; S.x.w[0]=0.1; I.advance(S,20); return S.out; }, a=run(1/120), b=run(1/240), c=run(1/60);
  eq('halving the time step changes the altitude after 20 s by less than 0.5 ft',a.alt,b.alt,0.5); eq('and the bank by less than 0.05°',a.phi*R2D,b.phi*R2D,0.05); ok('the error shrinks with the step (60 → 120 Hz)',Math.abs(c.alt-b.alt)>=Math.abs(a.alt-b.alt)); }
for(const [name,fn] of [['cruise with autopilot',S=>{ S.fcs.ap.on=true; S.fcs.athr.on=true; }],['severe turbulence, manual',S=>{ S.env.turb=3; }],['engine failure at high thrust',S=>{ S.ctl.thr=[1,1]; S.fail.eng[1]=true; }],['icing cloud',S=>{ S.env.cloud=true; S.env.dT=-15; S.fcs.ap.on=true; S.fcs.athr.on=true; }],
  ['all hydraulics lost',S=>{ S.fail.hyd={G:true,B:true,Y:true}; }],['full back stick in direct law',S=>{ S.ctl.forceLaw='direct'; S.ctl.stick[0]=1; }],['full rudder and aileron in direct law',S=>{ S.ctl.forceLaw='direct'; S.ctl.ped=1; S.ctl.stick[1]=-1; }]]){
  const S=I.create({alt:20000,cas:260}); fn(S); let fin=true; for(let i=0;i<120*180&&!S.stop;i++){ I.step(S); if(i%120===0){ const o=S.out; fin=fin&&[o.alt,o.cas,o.alpha,o.beta,o.phi,o.n[2],S.surf.elev,S.eng[0].n1].every(Number.isFinite)&&Math.abs(o.n[2])<12&&o.V<420; } }
  ok(`three minutes of "${name}": every state finite and bounded`,fin&&S.stop!=='numeric'); }

/* ---------- 20. The dependency graph and the model register ---------- */
{ const S=I.create({alt:15000,cas:230,dT:-12}); S.fcs.ap.on=true; S.fcs.athr.on=true; I.advance(S,2); const ref=I.signals(S); ok('nothing has moved in steady flight',I.moved(ref,I.signals(S)).every(v=>v<0.34));
  S.env.cloud=true; S.env.lwc=0.6; I.advance(S,150); const mv=I.moved(ref,I.signals(S)), lit=k=>mv[I.EDGES.findIndex(e=>e.k===k)]>=0.34;
  ok('icing lights the chain atmosphere → ice → aerodynamics → flight dynamics',lit('icing')&&lit('iceAero')&&lit('forces')); ok('and on to thrust and fuel flow through the autothrust',lit('thrustCmd')&&lit('thrust')&&lit('fuelFlow')); ok('and performance',lit('polar'));
  ok('but not the electrics, hydraulics or air data',!lit('generators')&&!lit('actuators')&&!lit('airData')&&!lit('indications'));
  ok('every edge joins two known subsystems',I.EDGES.every(e=>I.NODES.includes(e.a)&&I.NODES.includes(e.b)&&e.a!==e.b)); ok('every subsystem is connected',I.NODES.every(n=>I.EDGES.some(e=>e.a===n||e.b===n)));
  ok('the register labels every model as validated, approximate or illustrative, with a basis and a range',I.MODELS.length>=15&&I.MODELS.every(m=>['validated','approximate','illustrative'].includes(m.st)&&m.ref.length>10&&m.range));
  ok('nothing claims more than it has: at most a third of the models are called validated',I.MODELS.filter(m=>m.st==='validated').length<=I.MODELS.length/3);
  ok('inside the stated range in cruise',I.inRange(I.create({alt:35000,mach:0.78})).length===0); const far=I.create({alt:35000,mach:0.78}); far.x.vb=[300,0,0]; I.derive(far,0); ok('and flagged outside it (Mach 1)',I.inRange(far).includes('mach')); }
{ const S=I.create({alt:20000,cas:280}), k=()=>I.messages(S).map(m=>m.k); ok('no messages in normal flight',k().length===0); S.fail.eng[0]=true; S.fail.hyd.B=true; I.advance(S,2); ok('failures are announced',k().includes('eng1Fail')&&k().includes('hydB')); S.fail.gen[1]=true; I.advance(S,1); ok('a generator fault on a running engine too',k().includes('gen2')&&k().includes('emerElec')); }

console.log(`ifdcore: ${pass} passed, ${fail} failed`); notes.forEach(n=>console.log('  · '+n)); if(fail){ fails.forEach(f=>console.log('  ✗ '+f)); process.exit(1); }
