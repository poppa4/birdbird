/* NORDAP – mbcore.js: the numbers behind the Mass and balance lab (massbalance.html). Pure functions, no DOM.
   An illustrative aeroplane of A320 size: masses, limits, arms, the CG envelope and the trim setting are typical,
   rounded teaching values, not data for any variant or registration. The method is the one in EASA subject 031:
   mass build-up and limits, moment = mass × arm, CG = Σ moments ÷ Σ mass, % MAC, the index, repositioning, floor loads.
   Standard masses: AMC1 CAT.POL.MAB.100(e) (84 kg all-adult, 13 kg checked baggage within the European region). */
(function(root){
'use strict';
const A={
  BEM:41000, VAR:1500,                       // basic empty mass; variable load (crew, crew baggage, catering, water)
  MZFM:61000, MTM:78400, MTOM:78000, MLM:64500, // structural limits (max zero fuel, taxi/ramp, take-off, landing)
  FUELMAX:18700, WINGMAX:12400,              // usable fuel; the wing tanks hold the first 12 400 kg
  PAX:84, BAG:13, SEATS:60,                  // kg per adult incl. hand baggage; kg per checked bag; seats per cabin zone
  NOSE:2.54,                                 // the datum is 2.54 m ahead of the nose, so every arm is positive
  LEMAC:17.8015, MAC:4.1935,                 // leading edge and length of the mean aerodynamic chord (m from the datum)
  IREF:18.85, IK:1000, IC:50,                // index = mass × (arm − 18.85) ÷ 1000 + 50 (18.85 m is 25 % MAC)
  DOMARM:18.85, VARARM:17.0,
  ARM:{A:10.65,B:18.70,C:26.80,fwd:10.00,aft:24.50,bulk:28.50,wing:19.60,ctr:17.00},
  HOLD:{fwd:3400,aft:4500,bulk:1500},        // maximum mass per compartment (kg)
  FLOOR:730, RUN:1100,                       // maximum floor load (kg/m²) and running load (kg per metre of fuselage)
  NP:48, CP:40, TAILARM:38.5,                // neutral point and centre of lift (% MAC), tailplane arm (m): for the force picture only
  GEAR:[{k:'nose',arm:7.61},{k:'main',arm:20.25}]
};
A.DOM=A.BEM+A.VAR;
A.BEMARM=(A.DOM*A.DOMARM-A.VAR*A.VARARM)/A.BEM;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pmac=arm=>(arm-A.LEMAC)/A.MAC*100;
const armOf=pct=>A.LEMAC+A.MAC*pct/100;
/* index of the whole aircraft at mass m with its CG at arm; and the index change one item gives */
const index=(m,arm)=>m*(arm-A.IREF)/A.IK+A.IC;
const dIndex=(m,arm)=>m*(arm-A.IREF)/A.IK;
const DOI=index(A.DOM,A.DOMARM);

/* the load: passengers per cabin zone, kilograms per hold, fuel */
const DEF={A:50,B:55,C:50,fwd:1200,aft:1600,bulk:300,tof:12000,trip:9000,taxi:200,pl:A.MTOM};
const ITEMS=[['A','pax'],['B','pax'],['C','pax'],['fwd','kg'],['aft','kg'],['bulk','kg']];
const itemMass=(S,k)=>k==='A'||k==='B'||k==='C'?S[k]*A.PAX:S[k];
const traffic=S=>ITEMS.reduce((a,[k])=>a+itemMass(S,k),0);

/* masses and the three limits that each allow a different traffic load */
function masses(S){ const tl=traffic(S), zfm=A.DOM+tl, tom=zfm+S.tof, ramp=tom+(S.taxi||0), lm=tom-S.trip;
  const rtom=Math.min(A.MTOM,S.pl||A.MTOM), perf=rtom<A.MTOM;
  const allowedTom=Math.min(rtom,A.MZFM+S.tof,A.MLM+S.trip);
  const lim=[{k:'zfm',v:A.MZFM-A.DOM},{k:'tom',v:rtom-A.DOM-S.tof},{k:'lm',v:A.MLM-A.DOM-S.tof+S.trip}];
  const gov=lim.reduce((a,b)=>b.v<a.v?b:a);
  const over={zfm:zfm>A.MZFM,tom:tom>rtom,lm:lm>A.MLM,ramp:ramp>A.MTM,fuel:S.tof+(S.taxi||0)>A.FUELMAX,
    fwd:S.fwd>A.HOLD.fwd,aft:S.aft>A.HOLD.aft,bulk:S.bulk>A.HOLD.bulk};
  return {tl,zfm,tom,ramp,lm,rtom,perf,allowedTom,lim,gov,allowedTl:gov.v,under:gov.v-tl,over,any:Object.values(over).some(Boolean)}; }

/* fuel: the wing tanks fill first; the centre tank is used first */
const fuelSplit=f=>{ const wing=Math.min(Math.max(0,f),A.WINGMAX); return {wing,ctr:Math.max(0,f-wing)}; };
const fuelMoment=f=>{ const s=fuelSplit(f); return s.wing*A.ARM.wing+s.ctr*A.ARM.ctr; };

/* CG at zero fuel, take-off and landing, and the path between as the fuel burns */
function cg(S){ let m=A.DOM, mom=A.DOM*A.DOMARM; const rows=[{k:'dom',m:A.DOM,arm:A.DOMARM,mom}];
  ITEMS.forEach(([k])=>{ const im=itemMass(S,k); m+=im; mom+=im*A.ARM[k]; rows.push({k,m:im,arm:A.ARM[k],mom:im*A.ARM[k]}); });
  const pt=f=>{ const mm=m+f, mo=mom+fuelMoment(f); return {m:mm,arm:mo/mm,mom:mo,pct:pmac(mo/mm),idx:index(mm,mo/mm),fuel:f}; };
  const zf=pt(0), to=pt(S.tof), ld=pt(Math.max(0,S.tof-S.trip));
  const path=[]; const n=40; for(let i=0;i<=n;i++) path.push(pt(Math.max(0,S.tof-S.trip*i/n)));
  const load=[]; for(let i=0;i<=n;i++) load.push(pt(S.tof*i/n));          // filling the tanks, from zero fuel to take-off
  return {rows,zf,to,ld,path,load}; }

/* the CG envelope: forward and aft limit in % MAC at a mass. Certified limits, and operational limits inside them
   (the operator's margins for seating, loading and fuel errors and for movement in flight) */
const MMIN=40000, MARG={f:1.5,a:2};
function limits(m){ const f=m<=53000?15:15+(m-53000)/(A.MTOM-53000)*7;
  const a=m<=55000?38+(clamp(m,MMIN,55000)-MMIN)/15000*2:m<=A.MLM?40-(m-55000)/(A.MLM-55000)*2:38-(m-A.MLM)/(A.MTOM-A.MLM)*4;
  return {f,a,of:f+MARG.f,oa:a-MARG.a}; }
const inEnv=(p,op)=>{ const e=limits(p.m), c=p.pct!=null?p.pct:pmac(p.arm); return p.m>=MMIN&&p.m<=A.MTOM+1e-6&&c>=(op?e.of:e.f)-1e-9&&c<=(op?e.oa:e.a)+1e-9; };

/* take-off trim of the horizontal stabiliser, in degrees: + nose-up (UP), − nose-down (DN) */
const ths=pct=>2.5-(pct-17)*5/23;

/* the force picture: the tail balances the pair lift–weight. tail > 0 is a down-force */
function forces(m,pct){ const xcg=armOf(pct), xcp=armOf(A.CP), tail=m*(xcp-xcg)/(A.TAILARM-xcp);
  return {tail,lift:m+tail,vs:Math.sqrt(Math.max(0.5,(m+tail)/m))-1,margin:(A.NP-pct)/100}; }

/* repositioning the CG */
const shiftCg=(M,m,d)=>m*d/M;                             // CG change when mass m moves a distance d (same sign as d)
const massToShift=(M,dcg,d)=>dcg*M/d;                     // mass to move a distance d for a CG change dcg
const distToShift=(M,dcg,m)=>dcg*M/m;                     // distance to move mass m
const ballast=(M,oldArm,newArm,arm)=>M*(newArm-oldArm)/(arm-newArm);   // mass to add at arm (negative = remove)
const addCg=(M,oldArm,m,arm)=>(M*oldArm+m*arm)/(M+m);

/* weighing: mass and CG from the reactions at the wheels or jacking points [{m, arm}] */
function weigh(r){ const m=r.reduce((a,x)=>a+x.m,0), mom=r.reduce((a,x)=>a+x.m*x.arm,0); return {m,mom,arm:mom/m}; }

/* cargo: floor load (per area) and running load (per metre of fuselage length) */
function floor(mass,len,wid){ const area=len*wid, fl=mass/area, run=mass/len;
  return {area,fl,run,okF:fl<=A.FLOOR+1e-9,okR:run<=A.RUN+1e-9,needArea:mass/A.FLOOR,needLen:mass/A.RUN,maxMass:Math.min(A.FLOOR*area,A.RUN*len)}; }

root.MBC={A,DEF,ITEMS,DOI,MMIN,MARG,clamp,pmac,armOf,index,dIndex,itemMass,traffic,masses,fuelSplit,fuelMoment,cg,limits,inEnv,ths,forces,
  shiftCg,massToShift,distToShift,ballast,addCg,weigh,floor};
})(typeof window!=='undefined'?window:globalThis);
