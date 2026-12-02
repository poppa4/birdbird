/* NORDAP – ifdcore.js: the simulation core of the Integrated Flight Dynamics Lab (flightdynamics.html).
   One shared state for the aircraft and its environment; every subsystem reads and writes that state, so a change in one
   place (temperature, ice, a blocked probe, a failed engine, the centre of gravity) reaches the others through the physics.

   No DOM. Loaded in the page as window.IFD and in Node (tests/ifd.test.mjs) through vm, after the NORDAP cores it builds on:
     airdatacore.js (ADC)   ICAO standard atmosphere, CAS / Mach / TAS, the pitot-static fault logic, the VSI lag
     enginecore.js  (ENGC)  the two-spool high-bypass turbofan: thrust lapse, flat rating, N1, EGT, fuel flow
     stab.js        (STAB)  the A320-size aeroplane: geometry, lift slopes, tail volume, downwash, buffet boundary, eigenvalue tools
     mbcore.js      (MBC)   masses, tank arms and capacities, the mean aerodynamic chord and its position
   The same aeroplane data therefore sits behind this lab and the labs for stability, mass and balance, air data and engines.

   Units inside: SI (m, s, kg, N, Pa, K, rad). Body axes: x forward, y right, z down. World: north, east, down (flat, non-rotating Earth).
   Sign conventions: elevator de + = trailing edge down; stabiliser it + = leading edge up; aileron da + = roll right;
   rudder dr + = nose right. Angles in the state are stored in degrees where a pilot reads them (surfaces) and radians otherwise.

   An educational model of an A320-class aeroplane with a simplified architecture. Not a certified simulator, not manufacturer data.
   IFD.MODELS says, model by model, what is validated, what is approximate and what is illustrative, and where each is valid. */
(function(root){
'use strict';
const ADC=root.ADC, ENGC=root.ENGC, STAB=root.STAB, MBC=root.MBC;
if(!ADC||!ENGC||!STAB||!MBC) throw new Error('ifdcore.js needs airdatacore.js, enginecore.js, stab.js and mbcore.js');

/* ================= constants and small helpers ================= */
const G0=9.80665, RAIR=287.05287, GAM=1.4, KT=0.514444, FT=0.3048, FPM=0.00508, NM=1852, D2R=Math.PI/180, R2D=180/Math.PI, P0=101325, RHO0=1.225;
const clamp=(x,a,b)=>x<a?a:x>b?b:x, sat1=x=>clamp(x,-1,1);
const smooth=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const lagTo=(v,t,tau,dt)=>v+(t-v)*(1-Math.exp(-dt/Math.max(1e-4,tau)));
const toward=(v,t,r)=>v<t?Math.min(t,v+r):Math.max(t,v-r);
const w180=a=>{ a=(a+180)%360; if(a<0) a+=360; return a-180; }, w360=a=>{ a%=360; return a<0?a+360:a; };
const lerpT=(T,x)=>{ const i=clamp(Math.floor(x),0,T.length-2), f=clamp(x-i,0,1); return T[i]+(T[i+1]-T[i])*f; };
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm3=a=>Math.hypot(a[0],a[1],a[2]);

/* ================= the reference aeroplane ================= */
/* Geometry and aerodynamic data come from STAB.AC (the stability lab's A320-size aeroplane). The entries below the line
   are what a six-degree-of-freedom model needs in addition; each is a typical value for the class, chosen as documented. */
const A0=STAB.AC, C0=STAB.CONF.clean;
const AC={
  S:A0.S, c:A0.c, b:A0.b, AR:A0.AR, hac:A0.hac, aw:A0.aw, at:A0.at, eta:A0.eta, deda:A0.deda, tau:A0.tau,
  St:A0.St, lt:A0.lt, ARt:A0.ARt, Sv:A0.Sv, lv:A0.lv, av:A0.av, VH:A0.VH, kx:A0.kx, ky:A0.ky, kz:A0.kz, sweep:A0.sweep, dih:A0.dih,
  CD0:A0.CD0, e:A0.e, k:1/(Math.PI*A0.AR*A0.e), VMO:A0.VMO, MMO:A0.MMO, thsUp:A0.thsUp, thsDn:A0.thsDn, elUp:A0.elUp, elDn:A0.elDn, rig:A0.rig,
  CL0:C0.CL0, CLmax:C0.CLmax, Cm0:C0.Cm0,
  /* ---- added for this lab ---- */
  CLtmax:1.15,            // tailplane maximum lift coefficient (either sign), clean
  tauR:0.53, zv:3.5,      // rudder effectiveness and height of the fin's centre of pressure above the CG (m); tauR puts the static VMCA (5° bank, 64 t, sea level) near 110 kt
  rudMax:25, ailMax:25, splMax:35,
  Clda:0.07, ClSp:0.020,  // roll: ailerons (per rad) and roll spoilers at full deflection: about 25 deg/s at approach speed
  gearCD:0.016, spCD:0.040, spLoss:0.30,    // gear and speedbrake increments, as in NORDAP's A320 cockpit trainer (a320fm.js)
  tc:0.11, korn:0.92,     // wing thickness ratio and Korn technology factor for the drag rise
  yEng:5.75, zEng:1.9, cdaWm:0.75,          // engine arm (m), thrust line below the CG (m), drag area of a windmilling engine (m²)
  yTank:5.2,              // lateral arm of the wing fuel (m)
  kFF:1.11,               // fuel-flow factor on ENGC's turbofan: about 2,450 kg/h in cruise at 64 t, FL350, M 0.78 (typical for the class)
  mIce:22                 // kg of ice on the airframe per mm on the wing leading edge
};
/* Thrust ratings as a lever position on ENGC's 0–1 scale (1 = take-off). ENGC gives the maximum (take-off) thrust; the maximum climb
   rating is a fraction of it that grows with altitude: 0.54 at sea level to 0.81 at FL350, a straight-line fit to OpenAP's climb thrust.
   Maximum continuous is 6 points above climb at altitude and not less than 90 % at sea level, falling 0.6 points per 1,000 ft (an assumption:
   there is no public reference curve for it; it only matters with an engine out low down). */
function xRate(pa,k){ if(k==='toga') return 1; const clb=0.54+7.8e-6*pa, f=k==='mct'?clamp(Math.max(clb+0.06,0.90-6e-6*pa),0.45,0.94):clamp(clb,0.45,0.88); return Math.pow((f-0.05)/0.95,1/1.8); }
/* high-lift: the continuous slat / flap model of NORDAP's A320 trainer (a320fm.js, cl()), anchored to STAB's clean CLmax and CL0 */
const CONF=[['0',0,0,null],['1',18,0,230],['1+F',18,10,215],['2',22,15,200],['3',22,20,185],['FULL',27,35,177]];   // [name, slats°, flaps°, VFE kt]
function hiLift(slat,flap){ const sF=clamp(slat/27,0,1), fF=clamp(flap/35,0,1);
  return {dCL0:0.18*sF+0.62*Math.pow(fF,0.9), CLmax:AC.CLmax+0.40*sF+0.88*fF, dCD:0.004*sF+0.061*fF*fF+0.004*fF, Cm0:AC.Cm0-0.41*Math.pow(fF,0.75), sF, fF}; }

/* ================= atmosphere ================= */
/* True altitude h (m) in an atmosphere with sea-level pressure qnh (hPa) and the ISA temperature profile shifted by dT (K): ADC's model. */
function atmos(h,qnh,dT){ const hft=h/FT, pH=ADC.pAtTrue(hft,qnh,dT), pa=ADC.pressAlt(pH), z=pa-ADC.pressAlt(qnh);
  const T=ADC.isaTempK(z)+dT, p=pH*100, rho=p/(RAIR*T), a=Math.sqrt(GAM*RAIR*T);
  const lapse=z*FT<11000?0.0065:0, Nbv=Math.sqrt(G0/T*(G0/1004.7-lapse));   // Brunt–Väisälä frequency from the lapse rate (dry adiabat g/cp)
  return {p,T,rho,a,pa,dTp:T-ADC.isaTempK(pa),sigma:rho/RHO0,delta:p/P0,mu:1.458e-6*Math.pow(T,1.5)/(T+110.4),Nbv,da:ADC.densityAlt(pH,T-273.15)}; }
/* speeds: compressible, subsonic (the same relations the air data lab uses) */
const qcOf=(M,p)=>p*(Math.pow(1+0.2*M*M,3.5)-1);
const casOfMach=(M,p)=>ADC.casFromQc(qcOf(M,p)/100);                      // kt
const machOfCas=(cas,p)=>ADC.machFromQc(ADC.qcFromCas(cas),p/100);

/* seeded random numbers (mulberry32) so that a scenario replays exactly */
function rnd(E){ E.rng=(E.rng+0x6D2B79F5)|0; let t=Math.imul(E.rng^E.rng>>>15,1|E.rng); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
function gauss(E){ let u=0; while(u<1e-12) u=rnd(E); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd(E)); }

/* Dryden turbulence (MIL-F-8785C forms, scale length 1,750 ft above 2,000 ft), gust velocities in body axes, m/s.
   u: first order; v, w: (1 + √3 τs)/(1 + τs)². Driven by white noise so that the RMS of each component is sigma. */
const TURB=[0,1.5,3.0,6.0], LTURB=533.4;
function turbStep(E,V,dt){ const sg=TURB[E.turb]||0; if(!sg){ E.g[0]=E.g[1]=E.g[2]=0; E.gs=[0,0,0,0,0]; return; }
  const tau=LTURB/Math.max(V,30), s=E.gs;
  s[0]+=-s[0]/tau*dt+Math.sqrt(2*sg*sg*dt/tau)*gauss(E);
  for(const k of [1,3]){ const n=Math.sqrt(sg*sg*tau/dt)*gauss(E), x1=s[k], x2=s[k+1]; s[k]=x1+x2*dt; s[k+1]=x2+(-x1/(tau*tau)-2*x2/tau+n/(tau*tau))*dt; }
  E.g[0]=s[0]; E.g[1]=s[1]+Math.sqrt(3)*tau*s[2]; E.g[2]=s[3]+Math.sqrt(3)*tau*s[4]; }
/* steady wind and a stationary lee wave. Wind FROM windDir (deg true) at windKt. The wave: streamlines displaced ±waveA metres,
   wavelength 2πU/N, so the vertical speed of the air is waveA·N·cos(2πs/λ) with s the distance downwind. */
function windAt(E,pos,at){ const U=E.windKt*KT, d=E.windDir*D2R, wn=[-U*Math.cos(d),-U*Math.sin(d),0]; let lam=0, W=0;
  if(E.waveA>0&&U>5){ lam=2*Math.PI*U/at.Nbv; W=E.waveA*at.Nbv; const s=-(pos[0]*Math.cos(d)+pos[1]*Math.sin(d)); wn[2]=-W*Math.cos(2*Math.PI*s/lam); }
  return {wn,lam,W}; }

/* ================= icing ================= */
/* Collection efficiency of a leading edge treated as a cylinder of diameter D (m) for drops of diameter d (m):
   Finstad, Lozowski and Gates (1988), the fit also used in ISO 12494. */
function collect(d,D,V,at){ const K=1000*d*d*V/(9*at.mu*D), Re=at.rho*d*V/at.mu, phi=Re*Re/K; if(K<=0.17) return 0;
  const A=1.066*Math.pow(K,-0.00616)*Math.exp(-1.103*Math.pow(K,-0.688)), B=3.641*Math.pow(K,-0.498)*Math.exp(-1.497*Math.pow(K,-0.694)), Cc=0.00637*Math.pow(Math.max(phi-100,0),0.381);
  return clamp(A-0.028-Cc*(B-0.0454),0,1); }
const ICE_D={wing:0.12,tail:0.06,eng:0.10,probe:0.012}, RHO_ICE=880;
/* what the air does at the surface: recovery temperature (K), freezing fraction, growth in m/s on each surface (unprotected) */
function iceRates(E,at,V){ const M=V/at.a, Trec=at.T*(1+0.9*0.2*M*M), o={Trec,fz:0,wing:0,tail:0,eng:0,probe:0,type:'',on:false};
  if(!E.cloud||E.lwc<=0||Trec>=273.15||at.T<233.15) return o;
  const fz=clamp((273.15-Trec)/(4+12*E.lwc),0,1), d=E.mvd*1e-6, lw=E.lwc*1e-3; o.fz=fz; o.on=fz>0;
  for(const k of ['wing','tail','eng','probe']) o[k]=collect(d,ICE_D[k],V,at)*lw*V*fz/RHO_ICE;
  o.type=E.mvd>50?'sld':fz<0.9?'glaze':'rime'; return o; }
/* Aerodynamic penalty against an ice index 0–3. The four columns are the contamination levels of NORDAP's aerofoil model
   (section.js: panel method with an integral boundary layer; clean, light roughness, frost, leading-edge ice) for the supercritical
   section at Re 2·10⁷: ratios to clean. Precomputed; tests/ifd.test.mjs recomputes them from section.js. */
const ICE_TAB={clmax:[1,0.842,0.757,0.642], acrit:[1,0.750,0.722,0.556], cd4:[1,1.312,1.603,2.028], cd8:[1,1.271,1.843,2.372], slope:[1,0.997,0.978,0.959]};
/* ice thickness on the leading edge (mm) → index: a thin rough layer already costs most of the lift; shape matters after that */
function iceIndex(mm,type){ if(mm<=0) return 0; const k=type==='glaze'||type==='sld'?1.15:1; return clamp(k*(2*(1-Math.exp(-mm/0.6))+smooth(2,15,mm)),0,3); }
function icePenalty(idx,alpha){ const f=smooth(4,8,Math.abs(alpha)*R2D); return {clmax:lerpT(ICE_TAB.clmax,idx),acrit:lerpT(ICE_TAB.acrit,idx),slope:lerpT(ICE_TAB.slope,idx),cd:lerpT(ICE_TAB.cd4,idx)*(1-f)+lerpT(ICE_TAB.cd8,idx)*f}; }

/* ================= aerodynamics ================= */
/* lift-curve slope against Mach, as a ratio to low speed: Helmbold–Diederich with the Prandtl–Glauert factor (DATCOM form) */
function slopeRatio(M){ const A=AC.AR, kk=0.95, tl=Math.tan(22*D2R), f=m=>{ const b2=1-m*m; return 2*Math.PI*A/(2+Math.sqrt(4+A*A*b2/(kk*kk)*(1+tl*tl/b2))); }; return f(Math.min(M,0.88))/f(0); }
/* the highest lift coefficient the clean wing reaches at a Mach number: STAB's buffet-onset boundary with a margin above it */
const CLBUFK=1.12, clBuf=M=>Math.max(0.27,STAB.CLbuf(clamp(M,0.2,0.88))), clCeil=M=>Math.min(AC.CLmax,CLBUFK*clBuf(M));
/* drag rise: Korn equation for the drag-divergence Mach number, Lock's fourth-power law above the critical Mach number */
function waveDrag(M,CL){ const cs=Math.cos(AC.sweep*D2R), Mdd=AC.korn/cs-AC.tc/(cs*cs)-Math.max(CL,0)/(10*cs*cs*cs), Mcr=Mdd-Math.pow(0.1/80,1/3); return {Mdd,Mcr,dCD:M>Mcr?20*Math.pow(M-Mcr,4):0}; }
/* The lift curve of the wing and body: straight to 85 % of CLmax, a parabola to the top, then a drop of 28 % and the flat plate beyond.
   Returns CL, the fraction of separated flow (0–1) and the angles that describe the curve. */
function liftCurve(a,CL0,slope,CLmax){ const CLs=0.85*CLmax, aL=(CLs-CL0)/slope, dA=2*(CLmax-CLs)/slope, aM=aL+dA;
  const CLn=-0.55*CLmax, aN=(0.85*CLn-CL0)/slope, aNm=aN-2*(0.15*-CLn)/slope;
  let CL, sep=0;
  if(a>aL){ if(a<aM){ const x=(a-aL)/dA; CL=CLs+(CLmax-CLs)*(2*x-x*x); sep=0.35*x*x; }
    else { const d=a-aM; CL=CLmax*(1-0.28*(1-Math.exp(-d/(4*D2R)))); sep=0.35+0.65*smooth(0,6*D2R,d); const fp=smooth(25*D2R,40*D2R,a); CL=CL*(1-fp)+1.1*Math.sin(2*a)*fp; } }
  else if(a<aN){ if(a>aNm){ const x=(aN-a)/(aN-aNm); CL=0.85*CLn+0.15*CLn*(2*x-x*x); sep=0.35*x*x; } else { const d=aNm-a; CL=CLn*(1-0.28*(1-Math.exp(-d/(4*D2R)))); sep=0.35+0.65*smooth(0,6*D2R,d); } }
  else CL=CL0+slope*a;
  return {CL,sep,aL,aM,dA,CLs}; }
/* the angle of attack at which the rising branch reaches a fraction f of CLmax */
function alphaAtFrac(f,CL0,slope,CLmax){ const CLs=0.85*CLmax, aL=(CLs-CL0)/slope, dA=2*(CLmax-CLs)/slope; if(f<=0.85) return (f*CLmax-CL0)/slope; return aL+dA*(1-Math.sqrt(Math.max(0,1-(f*CLmax-CLs)/(CLmax-CLs)))); }

/* Forces and moments on the airframe, body axes, about the centre of gravity.
   q = {va[3] air-relative velocity in body axes, om[3] body rates, rho, a, slat, flap (deg), gear, sb (speedbrake 0–1), rsp (roll spoiler −1…1),
        de, it, da, dr (rad), h (CG, fraction of MAC), iw, itl (ice index wing, tail), adot (rad/s), T[2] thrust per engine in N (negative = drag),
        latM (N·m, rolling moment of a fuel imbalance)} */
function aero(q){
  const va=q.va, V=Math.max(1,norm3(va)), alpha=Math.atan2(va[2],va[0]), beta=Math.asin(clamp(va[1]/V,-1,1)), M=V/q.a, qb=0.5*q.rho*V*V;
  const hl=hiLift(q.slat,q.flap), kM=slopeRatio(M), ip=icePenalty(q.iw||0,alpha), ipt=icePenalty(q.itl||0,0);
  const slope=AC.aw*kM*ip.slope, CL0=AC.CL0+hl.dCL0, clean=hl.sF<0.02&&hl.fF<0.02;
  const CLmaxClean=clean?clCeil(M):hl.CLmax, CLmax=CLmaxClean*ip.clmax;
  const lc=liftCurve(alpha,CL0,slope,CLmax), sb=q.sb||0, rsp=q.rsp||0, spAll=clamp(sb+0.5*Math.abs(rsp),0,1);
  let CLwb=lc.CL-AC.spLoss*sb*smooth(-2*D2R,4*D2R,alpha);
  /* tail: downwash follows the wing's lift (so it collapses in the stall), pitch rate and the lag of the downwash add damping */
  const eps=AC.deda*CLwb/slope, ltc=AC.lt-(q.h-AC.hac)*AC.c, om=q.om;
  const at_=alpha-eps+q.it+AC.tau*q.de+om[1]*ltc/V+AC.deda*(q.adot||0)*AC.lt/V, CLtm=AC.CLtmax*ipt.clmax;
  const CLt=CLtm*Math.tanh(AC.at*kM*at_/CLtm), Lt=AC.eta*qb*AC.St*CLt, Lwb=qb*AC.S*CLwb, L=Lwb+Lt;
  /* drag build-up */
  const wd=waveDrag(M,CLwb), post=1.6*Math.pow(Math.sin(alpha),2)*smooth(lc.aL,lc.aM+5*D2R,Math.abs(alpha));
  const P={p0:AC.CD0, conf:hl.dCD, gear:AC.gearCD*(q.gear||0), sp:AC.spCD*spAll, ice:AC.CD0*0.55*(ip.cd-1), wave:wd.dCD, ind:AC.k*CLwb*CLwb,
    tail:AC.eta*AC.St/AC.S*CLt*CLt/(Math.PI*AC.ARt*0.85), sep:post};
  const CD=P.p0+P.conf+P.gear+P.sp+P.ice+P.wave+P.ind+P.tail+P.sep, D=qb*AC.S*CD;
  /* lateral-directional derivatives (STAB.latDerivs): the fin's arm is measured from the actual CG */
  const lvc=AC.lv-(q.h-0.25)*AC.c, Vv=AC.Sv*lvc/(AC.S*AC.b), CLs=clamp(CLwb,0,2), tl=Math.tan(AC.sweep*D2R);
  const Cyb=-0.25-AC.av*AC.Sv/AC.S, Clb=-AC.aw*AC.dih*D2R/6-0.30*CLs*tl-0.05+0.08, Cnb=AC.av*Vv-0.12, Clp=-0.45*(1-0.5*lc.sep), Cnp=-CLs/8, Clr=CLs/4+0.03, Cnr=-2*AC.av*Vv*(lvc/AC.b)-0.02;
  const CYdr=AC.av*AC.tauR*AC.Sv/AC.S, ph=om[0]*AC.b/(2*V), rh=om[2]*AC.b/(2*V);
  const CY=Cyb*beta-CYdr*q.dr, Y=qb*AC.S*CY;
  const Cl=Clb*beta+Clp*ph+Clr*rh+AC.Clda*q.da*(1-0.4*lc.sep)+AC.ClSp*rsp-CYdr*(AC.zv/AC.b)*q.dr;
  const Cn=Cnb*beta+Cnp*ph+Cnr*rh+CYdr*(lvc/AC.b)*q.dr-0.1*CLs*AC.Clda*q.da+0.25*AC.ClSp*rsp;
  /* resolve: drag along the relative wind, lift normal to it in the plane of symmetry, side force along y */
  const vh=[va[0]/V,va[1]/V,va[2]/V], ln=Math.hypot(vh[2],vh[0])||1, lh=[vh[2]/ln,0,-vh[0]/ln];
  const F=[-D*vh[0]+L*lh[0],-D*vh[1]+Y,-D*vh[2]+L*lh[2]];
  P.slip=-CY*vh[1]; const Dt=D-Y*vh[1];   // in a sideslip the side force has a component along the flight path: it is drag to the pilot
  const xwb=(q.h-AC.hac-0.08*smooth(0.80,0.92,M))*AC.c, xt=xwb-AC.lt, ca=Math.cos(alpha);   // the wing-body aerodynamic centre moves aft at high Mach (tuck)
  const Mb=[qb*AC.S*AC.b*Cl+(q.latM||0), qb*AC.S*AC.c*(hl.Cm0-1.5*om[1]*AC.c/(2*V))+xwb*Lwb*ca+xt*Lt*ca, qb*AC.S*AC.b*Cn];
  /* engines: thrust along x at (±yEng, zEng below the CG); a dead engine drags */
  let Tt=0; const T=q.T||[0,0];
  for(let i=0;i<2;i++){ const y=(i?1:-1)*AC.yEng, t=T[i]; Tt+=t; F[0]+=t; Mb[1]+=AC.zEng*t; Mb[2]+=-y*t; }
  return {F,M:Mb,V,alpha,beta,Mach:M,qb,CL:L/(qb*AC.S),CLwb,CLt,CD:CD+P.slip,P,L,Lwb,Lt,D:Dt,Y,T:Tt,sep:lc.sep,CLmax,CLmaxClean,aStall:lc.aM,aLin:lc.aL,slope,CL0,eps,at:at_,wd,
    der:{Cyb,Clb,Cnb,Clp,Cnp,Clr,Cnr,CYdr,Cndr:CYdr*(lvc/AC.b)},hl,kM,ip,buf:clean?clamp((CLwb-clBuf(M)*ip.clmax)/(0.12*clBuf(M)),0,1):lc.sep>0.3?1:0}; }

/* ================= rigid body ================= */
/* x = [N, E, D, u, v, w, q0, q1, q2, q3, p, q, r]; q rotates body → world */
function rotOf(q){ const a=q[0],b=q[1],c=q[2],d=q[3]; return [[1-2*(c*c+d*d),2*(b*c-a*d),2*(b*d+a*c)],[2*(b*c+a*d),1-2*(b*b+d*d),2*(c*d-a*b)],[2*(b*d-a*c),2*(c*d+a*b),1-2*(b*b+c*c)]]; }
const b2n=(R,v)=>[R[0][0]*v[0]+R[0][1]*v[1]+R[0][2]*v[2],R[1][0]*v[0]+R[1][1]*v[1]+R[1][2]*v[2],R[2][0]*v[0]+R[2][1]*v[1]+R[2][2]*v[2]];
const n2b=(R,v)=>[R[0][0]*v[0]+R[1][0]*v[1]+R[2][0]*v[2],R[0][1]*v[0]+R[1][1]*v[1]+R[2][1]*v[2],R[0][2]*v[0]+R[1][2]*v[1]+R[2][2]*v[2]];
function eulerOf(q){ const a=q[0],b=q[1],c=q[2],d=q[3]; return {phi:Math.atan2(2*(a*b+c*d),1-2*(b*b+c*c)),theta:Math.asin(clamp(2*(a*c-d*b),-1,1)),psi:Math.atan2(2*(a*d+b*c),1-2*(c*c+d*d))}; }
function quatOf(psi,theta,phi){ const cy=Math.cos(psi/2),sy=Math.sin(psi/2),cp=Math.cos(theta/2),sp=Math.sin(theta/2),cr=Math.cos(phi/2),sr=Math.sin(phi/2);
  return [cr*cp*cy+sr*sp*sy,sr*cp*cy-cr*sp*sy,cr*sp*cy+sr*cp*sy,cr*cp*sy-sr*sp*cy]; }
/* time derivative of x for forces F and moments Mm (body axes), mass m, principal inertias I[3], gravity g */
function rigidDot(x,F,Mm,m,I,g){ const u=x[3],v=x[4],w=x[5],q=[x[6],x[7],x[8],x[9]],p=x[10],qq=x[11],r=x[12], R=rotOf(q), vn=b2n(R,[u,v,w]);
  return [vn[0],vn[1],vn[2],
    F[0]/m+g*R[2][0]-(qq*w-r*v), F[1]/m+g*R[2][1]-(r*u-p*w), F[2]/m+g*R[2][2]-(p*v-qq*u),
    -0.5*(q[1]*p+q[2]*qq+q[3]*r), 0.5*(q[0]*p+q[2]*r-q[3]*qq), 0.5*(q[0]*qq+q[3]*p-q[1]*r), 0.5*(q[0]*r+q[1]*qq-q[2]*p),
    (Mm[0]-(I[2]-I[1])*qq*r)/I[0], (Mm[1]-(I[0]-I[2])*p*r)/I[1], (Mm[2]-(I[1]-I[0])*p*qq)/I[2]]; }
/* one classical Runge–Kutta step; fm(x) returns {F, M}. The quaternion is renormalised after the step. */
function rk4(x,dt,fm,m,I,g){ const f=y=>{ const o=fm(y); return rigidDot(y,o.F,o.M,m,I,g); }, ax=(y,k,s)=>y.map((v,i)=>v+s*k[i]);
  const k1=f(x), k2=f(ax(x,k1,dt/2)), k3=f(ax(x,k2,dt/2)), k4=f(ax(x,k3,dt)), y=x.map((v,i)=>v+dt/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]));
  const n=Math.hypot(y[6],y[7],y[8],y[9]); for(let i=6;i<10;i++) y[i]/=n; return y; }

/* ================= mass and balance ================= */
function massProps(S){ const m=S.m, fuel=m.fL+m.fR+m.fC, ice=AC.mIce*(S.ice.wing+0.3*S.ice.tail), M=m.zfm+fuel+ice, A=MBC.A;
  const mom=m.zfm*MBC.armOf(m.zfmCg)+(m.fL+m.fR)*A.ARM.wing+m.fC*A.ARM.ctr+ice*A.ARM.wing, arm=mom/M, h=MBC.pmac(arm)/100;
  return {m:M,fuel,ice,arm,h,I:[M*AC.kx*AC.kx,M*AC.ky*AC.ky,M*AC.kz*AC.kz],latM:(m.fR-m.fL)*G0*AC.yTank,W:M*G0}; }

/* ================= systems: electrics, hydraulics, bleed ================= */
/* A simplified architecture of the A320 kind: two engine generators and an emergency generator on a ram air turbine;
   three hydraulic systems (green: engine 1, yellow: engine 2 and an electric pump, blue: an electric pump or the ram air turbine;
   a power transfer unit between green and yellow); each control surface on the systems listed in HYDMAP. */
const HYDMAP={ailL:['B','G'],ailR:['G','B'],elevL:['B','G'],elevR:['Y','B'],rud:['G','B','Y'],ths:['G','Y'],spl:['G','Y','B','Y','G'],slat:['G','B'],flap:['G','Y'],gear:['G']};
function systems(S,cas){ const F=S.fail, C=S.ctl, e=S.eng, run=[e[0].run,e[1].run], Y=S.sys;
  const gen=[run[0]&&!F.gen[0],run[1]&&!F.gen[1]], anyGen=gen[0]||gen[1]||!!C.apuGen;
  const ac1=gen[0]||anyGen, ac2=gen[1]||anyGen, emer=!ac1&&!ac2;
  const rat=emer||Y.rat||(!run[0]&&!run[1]);                       // the turbine drops out when both AC buses are lost (and stays out)
  const ratOk=rat&&cas>100;
  const hyd={G:false,B:false,Y:false};
  const g0=run[0]&&!F.hyd.G, y0=(run[1]||(C.yPump&&ac2))&&!F.hyd.Y;
  hyd.G=g0||(C.ptu&&y0&&!F.hyd.G); hyd.Y=y0||(C.ptu&&g0&&!F.hyd.Y); hyd.B=(ac1||ratOk)&&!F.hyd.B;
  const emerGen=emer&&ratOk&&hyd.B, ess=ac1||ac2||emerGen;
  const bleed=[run[0],run[1]], anyBleed=bleed[0]||bleed[1], wai=!!C.wai&&anyBleed, eai=[!!C.eai[0]&&run[0],!!C.eai[1]&&run[1]];
  const n=k=>HYDMAP[k].filter(s=>hyd[s]).length;
  const av={ailL:n('ailL')>0,ailR:n('ailR')>0,elevL:n('elevL')>0,elevR:n('elevR')>0,rud:n('rud')>0,ths:n('ths')>0,spl:HYDMAP.spl.map(s=>hyd[s]),slat:n('slat')/2,flap:n('flap')/2,gear:n('gear')>0};
  /* what the buses feed: [ADR 1, 2, 3], probe heat [captain, first officer, standby], flight control computers, autoflight */
  const pw={adr:[ess,ac2,ac1],heat:[ess&&C.probeHeat,ac2&&C.probeHeat,ac1&&C.probeHeat],fcc:ess?(ac1&&ac2?2:1):0,afs:ac1||ac2,pfdFo:ac2};
  Object.assign(Y,{gen,ac1,ac2,emer,rat,ratOk,emerGen,ess,hyd,bleed,wai,eai,av,pw,bat:!ess});
  return Y; }

/* ================= sensors and air data ================= */
/* Three probe sets (captain, first officer, standby). Each has a pitot ('ok' | 'blocked' = ram hole blocked, drain open |
   'sealed' = ram hole and drain blocked) and a static port ('ok' | 'blocked'). ADC.sensed gives the pressures the instrument sees. */
function sensors(S,at,M,alphaTrue,vsTrue,dt){ const E=S.env, ps=at.p, pt=ps+qcOf(M,ps), set=E.baro==='std'?1013.25:E.qnh, TAT=at.T*(1+0.2*M*M);
  for(let i=0;i<3;i++){ const pr=S.sens[i], iced=S.ice.probe[i]>=1;
    const pf=pr.pit!=='ok'?pr.pit:iced?'blocked':'ok', sf=pr.sta;
    if(pf==='ok') pr.trapPt=pt; if(sf==='ok') pr.trapPs=ps;
    const fault=pf==='blocked'?(sf==='blocked'?'both':'pitot'):pf==='sealed'?(sf==='blocked'?'both':'pitotDrain'):sf==='blocked'?'static':'none';
    const sn=ADC.sensed({ps:ps/100,pt:pt/100,fault,trap:{ps:pr.trapPs/100,pt:pr.trapPt/100}});
    let ptS=sn.pt*100; const psS=sn.ps*100;
    if(pf==='blocked'){ ptS=psS; pr.pt=dt>0?lagTo(pr.pt==null?pt:pr.pt,ptS,4,dt):(pr.pt==null?pt:pr.pt); } else pr.pt=ptS;   // the trapped air bleeds away through the drain in a few seconds
    pr.ps=psS; pr.fault=fault; pr.iced=iced;
    const qc=Math.max(0,pr.pt-pr.ps)/100, cas=ADC.casFromQc(qc), mach=ADC.machFromQc(qc,pr.ps/100), alt=ADC.indicated(pr.ps/100,set), pa=ADC.pressAlt(pr.ps/100);
    if(pr.lag==null||dt<=0) pr.lag=alt; else pr.lag=ADC.vsiStep(pr.lag,alt,dt,1.5);
    const sat=TAT/(1+0.2*mach*mach), tas=mach*Math.sqrt(GAM*RAIR*sat)/KT;
    S.adr[i]={on:i===2?true:S.sys.pw.adr[i],cas,mach,alt,pa,vs:dt>0?ADC.vsiRead(pr.lag,alt,1.5):vsTrue/FPM,sat,tas,aoa:alphaTrue*R2D}; }
  S.adr[2].on=S.sys.pw.adr[2];
  /* the standby instruments are fed straight from the third probe set and need no computer */
  S.stby={cas:S.adr[2].cas,alt:S.adr[2].alt};
  vote(S,dt); }
/* Monitoring: with three sources an outlier is rejected; two sources that disagree, or one that is left alone, cannot be trusted.
   A drop of the voted airspeed faster than 22 kt per second, averaged over about a second so that gusts do not trip it, is treated as unreliable air data. */
function vote(S,dt){ const V=S.vote, on=[0,1,2].filter(i=>S.adr[i].on&&!V.rej[i]), thr=16;
  const med=a=>{ const s=a.slice().sort((x,y)=>x-y); return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2; };
  let dis=false, src=on.slice();
  if(on.length===3){ const m=med(on.map(i=>S.adr[i].cas)), out=on.filter(i=>Math.abs(S.adr[i].cas-m)>thr);
    if(out.length===1){ V.t[out[0]]+=dt; if(V.t[out[0]]>1||dt<=0){ V.rej[out[0]]=true; src=on.filter(i=>i!==out[0]); } } else if(out.length>=2) dis=true; }
  else if(on.length===2){ dis=Math.abs(S.adr[on[0]].cas-S.adr[on[1]].cas)>thr; }
  const cas=src.length?med(src.map(i=>S.adr[i].cas)):0, f=k=>src.length?med(src.map(i=>S.adr[i][k])):0;
  if(dt>0&&V.cas!=null&&src.length){ V.rate=lagTo(V.rate||0,(cas-V.cas)/dt,1.0,dt); if(V.rate<-22) V.unrel=true; }
  if(dis){ V.tDis+=dt; if(V.tDis>1||dt<=0) V.dis=true; } else V.tDis=0;
  Object.assign(V,{n:src.length,src,cas,mach:f('mach'),alt:f('alt'),vs:f('vs'),tas:f('tas'),sat:f('sat'),aoa:f('aoa')});
  V.ok=V.n>=2&&!V.dis&&!V.unrel; return V; }

/* ================= engines ================= */
function engines(S,at,tasKt,dt){ const C=S.ctl, Y=S.sys; let ffT=0;
  for(let i=0;i<2;i++){ const e=S.eng[i], dead=!!S.fail.eng[i]||(S.m.fL+S.m.fR+S.m.fC)<=0;
    const cmd=clamp(S.fcs.athr.act?S.fcs.athr.x:C.thr[i],0,1);
    if(dead){ e.run=false; e.x=dt>0?lagTo(e.x,0,3,dt):0; const wm=0.5*at.rho*Math.pow(tasKt*KT,2)*AC.cdaWm;
      e.n1=dt>0?lagTo(e.n1,clamp(tasKt*0.075,0,35),4,dt):clamp(tasKt*0.075,0,35); e.n2=dt>0?lagTo(e.n2,clamp(tasKt*0.06,0,25),5,dt):clamp(tasKt*0.06,0,25);
      e.egt=dt>0?lagTo(e.egt,at.T-273.15+30,20,dt):at.T-273.15+30; e.ff=0; e.thr=-wm*(1-0.5*smooth(0,1,e.x)); e.tmax=0; continue; }
    e.run=true; if(dt>0){ const tau=1.2+4*Math.pow(1-e.x,2); e.x=lagTo(e.x,cmd,tau,dt); } else e.x=cmd;
    const o=ENGC.fan({alt:at.pa,dT:at.dTp,tas:tasKt,tl:e.x});
    /* bleed air for anti-icing and ice on the intake lip cost thrust (illustrative percentages) */
    const nb=Y.bleed.filter(Boolean).length||1, pen=(Y.wai?0.04*(2/nb):0)+(Y.eai[i]?0.015:0)+0.08*clamp(S.ice.eng[i]/10,0,1);
    e.pen=pen; e.thr=o.thrust*(1-pen); e.tmax=o.tmax*(1-pen); e.n1=o.n1; e.n2=o.n2; e.egt=o.egt+(pen>0?pen*250:0); e.ff=o.ffkg*AC.kFF*(1+0.5*pen); ffT+=e.ff;
    /* fuel: the centre tank feeds both engines first, then each engine its own wing tank (or the fuller one with crossfeed open) */
    if(dt>0){ let b=e.ff/3600*dt; const m=S.m; if(m.fC>0){ const t=Math.min(m.fC,b); m.fC-=t; b-=t; }
      if(b>0){ const k=C.xfeed?(m.fL>m.fR?'fL':'fR'):(i?'fR':'fL'), k2=k==='fL'?'fR':'fL'; const t=Math.min(m[k],b); m[k]-=t; b-=t; if(b>0&&C.xfeed){ m[k2]=Math.max(0,m[k2]-b); } } } }
  return ffT; }

/* ================= flight control laws, autopilot, autothrust ================= */
/* The protection angles are computed from the clean-wing model: the computer does not know about ice. */
function protAngles(S,M){ const hl=hiLift(S.surf.slat,S.surf.flap), clean=hl.sF<0.02&&hl.fF<0.02, slope=AC.aw*slopeRatio(M), CL0=AC.CL0+hl.dCL0, CLm=clean?clCeil(M):hl.CLmax;
  const f=x=>alphaAtFrac(x,CL0,slope,CLm); return {prot:f(0.89),floor:f(0.943),max:f(0.99),sw:f(0.95),CLm}; }
function lawOf(S){ const Y=S.sys, V=S.vote, F=S.fail, C=S.ctl; const why=[];
  if(!Y.ess||Y.pw.fcc===0) why.push('elec');
  if(Y.emer) why.push('emerElec');
  if(!V.ok) why.push(V.dis?'adrDisagree':V.unrel?'adrUnreliable':'adrLost');
  if(!Y.hyd.G&&!Y.hyd.Y) why.push('hydGY'); if(!Y.hyd.G&&!Y.hyd.B) why.push('hydGB');
  if(!S.eng[0].run&&!S.eng[1].run) why.push('dualEng');
  let law=why.length?'alternate':'normal';
  if(law==='alternate'&&S.surf.gear>0.5) law='direct';
  if(!Y.av.elevL&&!Y.av.elevR) law='direct';
  if(C.forceLaw) law=C.forceLaw;
  return {law,why}; }

function fcs(S,o,at,dt){ const K=S.fcs, C=S.ctl, V=S.vote, e=eulerOf(S.x.q), th=e.theta, ph=e.phi, om=S.x.w, mp=S.mp;
  const lw=lawOf(S); if(lw.law!==K.law){ K.lawT=S.t; K.law=lw.law; } K.why=lw.why;
  const pa=protAngles(S,V.ok?V.mach:o.mach); K.pa=pa;
  /* gain scheduling uses the voted airspeed; without it the gains freeze at their value for 220 kt */
  const casG=V.ok?clamp(V.cas,110,360):220, qe=0.5*RHO0*Math.pow(casG*KT,2), gq=8000/qe;
  const Vi=Math.max(60,norm3(S.x.vb)), alpha=V.aoa*D2R, nz=o.n[2], clean=S.surf.flap<1&&S.surf.slat<1, nmax=clean?2.5:2.0, nmin=clean?-1:0;
  const A=K.ap, T=K.athr;
  /* ----- autopilot and autothrust availability ----- */
  const apOk=K.law==='normal'&&S.sys.pw.afs&&V.ok&&Math.abs(ph)<50*D2R&&!K.aprot;
  if(A.on&&(!apOk||Math.abs(C.stick[0])>0.25||Math.abs(C.stick[1])>0.25)){ A.on=false; K.apOff=S.t; }
  const atOk=S.sys.pw.afs&&V.ok&&(S.eng[0].run||S.eng[1].run);
  if(T.on&&!atOk){ T.on=false; T.floor=false; K.atOff=S.t; C.thr[0]=C.thr[1]=T.x; }   // thrust lock: the engines stay where the autothrust left them
  /* ----- pitch ----- */
  let stick=clamp(C.stick[0],-1,1), nzT=Math.cos(th)/Math.max(0.55,Math.cos(clamp(ph,-33*D2R,33*D2R)));
  let vsBI=K.vsBI==null?V.vs:K.vsBI; if(dt>0){ const vsI=-b2n(rotOf(S.x.q),S.x.vb)[2]/FPM; vsBI=lagTo(vsBI+(vsI-(K.vsI==null?vsI:K.vsI)),V.vs,5,dt); K.vsI=vsI; } K.vsBI=vsBI;
  let apN=null;
  if(A.on){ /* vertical modes produce a load-factor demand, exactly as a pilot's stick would */
    let vsC=A.vsT;
    if(A.vert==='alt'){ const dh=A.altT-V.alt; vsC=Math.sign(dh)*Math.min(Math.abs(6*dh),Math.sqrt(2*0.07*G0*Math.abs(dh)*FT)/FPM,6000);   // a parabolic capture at about 0.07 g
      /* coming out of a climb or descent the capture never asks for more than the aeroplane was doing; a new target in this mode is flown at 1,500 ft/min at most */
      const lim=K.capV!=null?Math.max(300,K.capV):1500; vsC=clamp(vsC,-lim,lim); if(K.capV!=null&&Math.abs(dh)<30) K.capV=null; }
    /* a vertical speed the thrust cannot support costs airspeed: near the protection angle the mode gives way to holding the speed (open climb) */
    if(A.vert==='vs'&&vsC>0&&alpha>pa.prot-1.5*D2R){ A.vert='op'; K.vsRev=S.t; }
    if(A.vert==='op'){ const tgt=A.spdMode==='mach'?A.machT:A.spdT, cur=A.spdMode==='mach'?V.mach:V.cas, k=A.spdMode==='mach'?600:1.2;
      const acc=K.casRate||0; apN=clamp(0.008*k*(cur-tgt)+0.08*acc,-0.12,0.15);
      if(Math.abs(A.altT-V.alt)<Math.max(150,Math.pow(vsBI*FPM,2)/(2*0.07*G0)/FT)){ A.vert='alt'; K.capV=Math.abs(vsBI); } }
    else apN=clamp(0.00035*(vsC-vsBI),-0.15,0.2);
    nzT+=apN; stick=0; }
  else nzT+=stick>0?stick*(nmax-1):stick*(1-nmin);
  nzT=clamp(nzT,nmin,nmax);
  K.aprot=false; K.hsp=false; K.stall=false;
  if(K.law==='normal'){
    /* high angle of attack protection: above alpha prot the stick commands an angle of attack, never more than alpha max */
    const dnda=o.qb*AC.S*AC.aw/mp.W;
    if(alpha>pa.prot-0.5*D2R||K.aLatch){ const ac=pa.prot+Math.max(0,stick)*(pa.max-pa.prot), lim=nz+1.6*dnda*(ac-alpha)-0.5*om[1]*Vi/G0*0.3;
      if(lim<nzT){ nzT=lim; K.aprot=true; } K.aLatch=alpha>pa.prot-1*D2R&&stick>-0.3; }
    if(alpha>pa.floor&&atOk&&!S.ctl.noFloor&&V.mach<0.53){ T.on=true; T.floor=true; }   // alpha floor: full thrust, latched until the autothrust is switched off; not available above Mach 0.53
    /* high speed protection above VMO + 6 kt or MMO + 0.01: the nose-down authority of the stick fades out and a nose-up demand comes in */
    const ov=Math.max((V.cas-(AC.VMO+6))/20,(V.mach-(AC.MMO+0.01))/0.04); if(ov>0){ const k=clamp(ov,0,1); if(stick<0&&!A.on) nzT+=-stick*(1-nmin)*clamp(1.5*ov,0,1); nzT+=0.75*k; K.hsp=true; }
    /* pitch attitude protection: +30° and −15° */
    const base=Math.cos(th)/Math.max(0.55,Math.cos(clamp(ph,-33*D2R,33*D2R))), td=th*R2D;
    if(td>22) nzT=Math.min(nzT,base+0.12*(30-td)); if(td<-9) nzT=Math.max(nzT,base+0.12*(-15-td));
    nzT=clamp(nzT,nmin,nmax+0.25); }
  else K.stall=alpha>pa.sw;
  let deCmd;   // degrees, + = trailing edge down
  if(K.law==='direct'){ deCmd=stick>0?-stick*AC.elUp:-stick*AC.elDn; K.iN=0; }
  else { const qC=G0/Vi*(nzT-Math.cos(th)*Math.cos(ph)), eN=nzT-nz;
    if(dt>0) K.iN=clamp(K.iN+eN*dt,-6,6);
    deCmd=-(110*(qC-om[1])+9*K.iN+3*eN)*gq; }
  deCmd=clamp(deCmd,-AC.elUp,AC.elDn); K.nzT=nzT; K.deCmd=deCmd;
  /* automatic pitch trim: the stabiliser slowly takes over what the elevator is holding */
  if(dt>0&&K.law!=='direct'&&C.thsMan==null&&!K.aprot&&!K.hsp&&Math.abs(nz-1)<0.3&&S.sys.av.ths) K.itCmd=clamp(K.itCmd+clamp(0.12*S.surf.elev,-0.3,0.3)*dt,-(AC.thsUp+AC.rig),AC.thsDn-AC.rig);
  if(C.thsMan!=null) K.itCmd=AC.rig-C.thsMan;
  /* ----- roll ----- */
  let daCmd, rs=clamp(C.stick[1],-1,1);
  if(A.on){ const dpsi=w180(A.hdgT-e.psi*R2D), bT=clamp(1.3*dpsi,-25,25)*D2R; if(dt>0) K.phiRef=toward(K.phiRef,bT,5*D2R*dt); rs=0; }
  if(K.law==='normal'){ const lim=(K.aprot?45:67)*D2R;
    if(!A.on&&dt>0){ if(Math.abs(rs)>0.02) K.phiRef=clamp(K.phiRef+rs*15*D2R*dt,-lim,lim); else if(Math.abs(K.phiRef)>33*D2R) K.phiRef=toward(K.phiRef,Math.sign(K.phiRef)*33*D2R,4*D2R*dt); }
    const pC=clamp(2.2*(K.phiRef-ph),-15*D2R,15*D2R); if(dt>0&&(Math.abs(K.daCmd)<AC.ailMax-0.01||(K.phiRef-ph)*K.daCmd<0)) K.iP=clamp(K.iP+(K.phiRef-ph)*dt,-0.5,0.5);   // the integrator waits while the ailerons are on their stops
    daCmd=(55*(pC-om[0])+40*K.iP)*gq*R2D/60; }
  else { daCmd=rs*AC.ailMax*clamp(gq,0.3,1); K.phiRef=ph; K.iP=0; }
  daCmd=clamp(daCmd,-AC.ailMax,AC.ailMax); K.daCmd=daCmd;
  /* ----- yaw: damper and turn coordination with limited authority; the pilot's pedals and trim add to it ----- */
  const rudLim=STAB.rudderLimit(casG), rT=G0*Math.sin(ph)*Math.cos(th)/Vi;
  /* yaw-rate damping has its own ±5°, and the sideslip term another ±5°: a steady sideslip (one engine out) must not use up the damping */
  let yd=0; if(K.law!=='direct'){ yd=clamp(-140*(om[2]-rT)*gq,-5,5)+(K.law==='normal'?clamp(1.5*o.beta*R2D*gq,-5,5):0); }
  /* "the pilot centres the slip": a slow integrator on the sideslip, as a foot following the sideslip index would do */
  if(C.autoRud){ if(dt>0) K.iR=clamp(K.iR+0.35*o.beta*R2D*dt,-rudLim,rudLim); }   // slow enough to stay below the Dutch roll frequency else if(dt>0) K.iR=toward(K.iR,0,6*dt);
  K.drCmd=clamp(yd+C.ped*rudLim+C.rudTrim+K.iR,-rudLim,rudLim); K.rudLim=rudLim;
  /* ----- autothrust ----- */
  if(dt>0){ const r=(V.cas-(K.casPrev==null?V.cas:K.casPrev))/dt; K.casRate=lagTo(K.casRate||0,r,2.5,dt); K.casPrev=V.cas; }   // smoothed over a few seconds: the thrust and the pitch should follow the trend, not every gust
  if(T.on){ const lim=T.floor?1:xRate(at.pa,S.eng[0].run&&S.eng[1].run?'clb':'mct'); let x=T.x;
    if(T.floor) x=1;
    else if(A.on&&A.vert==='op') x=A.altT>V.alt?lim:0;
    else if(dt>0){ const tgt=A.spdMode==='mach'?A.machT:A.spdT, cur=A.spdMode==='mach'?V.mach:V.cas, sc=A.spdMode==='mach'?560:1; const err=sc*(tgt-cur); x+=(0.003*err-0.07*(K.casRate||0))*dt; }
    T.x=clamp(x,0,lim); T.act=true; }
  else { T.act=false; T.x=Math.max(S.eng[0].x,S.eng[1].x); }
  return K; }

/* control surfaces follow their commands at the rate their actuators allow, if any hydraulic system still feeds them */
function actuators(S,dt){ const K=S.fcs, U=S.surf, av=S.sys.av, C=S.ctl, r=(v,t,rate,ok)=>ok?toward(v,t,rate*dt):v;
  const eOk=av.elevL||av.elevR, half=(av.elevL&&av.elevR)?1:0.5;
  U.elev=eOk?toward(U.elev,K.deCmd,30*dt):toward(U.elev,0,5*dt); U.elevEff=eOk?half:0;
  const da=K.daCmd, aOk=av.ailL||av.ailR; U.ail=aOk?toward(U.ail,da,45*dt):toward(U.ail,0,10*dt); U.ailEff=(av.ailL?0.5:0)+(av.ailR?0.5:0);
  U.rud=r(U.rud,K.drCmd,30,av.rud); if(!av.rud) U.rud=toward(U.rud,0,5*dt);
  U.it=r(U.it,K.itCmd,0.3,av.ths);
  /* roll spoilers help beyond half aileron; the speedbrake uses the three middle pairs */
  const nSp=av.spl.filter(Boolean).length/5, rsT=clamp((Math.abs(da)-0.5*AC.ailMax)/(0.5*AC.ailMax),0,1)*Math.sign(da)*nSp;
  U.rsp=toward(U.rsp,rsT,2*dt); U.sb=toward(U.sb,clamp(C.spdBrk,0,1)*(av.spl[1]||av.spl[2]||av.spl[3]?1:0)*(K.aprot?0:1),0.5*dt);
  const tgt=CONF[clamp(Math.round(C.flapLv),0,5)];
  U.slat=toward(U.slat,tgt[1],1.8*av.slat*dt); U.flap=toward(U.flap,tgt[2],1.6*av.flap*dt);
  U.gear=C.gearLv?toward(U.gear,1,dt/(av.gear?10:18)):(av.gear?toward(U.gear,0,dt/10):U.gear); }

/* ================= the state ================= */
function create(o){ o=o||{}; const fuel=o.fuel==null?9000:o.fuel, sp=MBC.fuelSplit(fuel);
  const S={v:1,t:0,dt:1/120,frame:0,stop:null,
    env:{qnh:o.qnh||1013.25,dT:o.dT||0,windDir:o.windDir==null?270:o.windDir,windKt:o.windKt||0,turb:o.turb||0,waveA:o.waveA||0,cloud:!!o.cloud,lwc:o.lwc==null?0.5:o.lwc,mvd:o.mvd||20,crystals:o.crystals||0,
      baro:o.baro||'qnh',rng:(o.seed==null?20261202:o.seed)|0,g:[0,0,0],gs:[0,0,0,0,0]},
    x:{p:[0,0,-(o.alt==null?10000:o.alt)*FT],vb:[120,0,0],q:[1,0,0,0],w:[0,0,0]},
    m:{zfm:o.zfm||55000,zfmCg:o.cg==null?27:o.cg,fL:sp.wing/2,fR:sp.wing/2,fC:sp.ctr},
    ctl:{stick:[0,0],ped:0,rudTrim:0,thr:[0.5,0.5],flapLv:o.conf||0,gearLv:o.gear?1:0,spdBrk:0,thsMan:null,autoRud:false,wai:false,eai:[false,false],probeHeat:true,apuGen:false,yPump:false,ptu:true,xfeed:false,forceLaw:null,noFloor:false},
    surf:{elev:0,ail:0,rud:0,it:0,rsp:0,sb:0,slat:CONF[o.conf||0][1],flap:CONF[o.conf||0][2],gear:o.gear?1:0,elevEff:1,ailEff:1},
    eng:[0,1].map(()=>({x:0.5,run:true,n1:60,n2:80,egt:500,ff:1000,thr:20000,tmax:0,pen:0})),
    sys:{rat:false},
    ice:{wing:0,tail:0,eng:[0,0],probe:[0,0,0],type:'',rate:0},
    sens:[0,1,2].map(()=>({pit:'ok',sta:'ok',pt:null,ps:null,trapPt:0,trapPs:0,lag:null})),
    adr:[{},{},{}], stby:{},
    vote:{rej:[false,false,false],t:[0,0,0],tDis:0,dis:false,unrel:false,cas:null,n:3,ok:true},
    fcs:{law:'normal',why:[],lawT:0,iN:0,iP:0,iR:0,itCmd:0,phiRef:0,deCmd:0,daCmd:0,drCmd:0,aprot:false,aLatch:false,hsp:false,stall:false,
      ap:{on:false,vert:'alt',altT:o.alt==null?10000:o.alt,vsT:0,hdgT:o.hdg||0,spdT:o.cas||250,machT:o.mach||0.78,spdMode:o.mach?'mach':'cas'},athr:{on:false,act:false,floor:false,x:0.5}},
    fail:{eng:[false,false],gen:[false,false],hyd:{G:false,B:false,Y:false}},
    adot:0,alphaPrev:null,fuelUsed:0,dist:0,out:null,mp:null};
  S.mp=massProps(S);
  trim(S,{alt:o.alt==null?10000:o.alt,cas:o.cas,mach:o.mach,hdg:o.hdg||0,gamma:o.gamma||0});
  return S; }

/* everything the aerodynamic model needs, read from the state */
function aeroIn(S,at,wb,vb,om,T){ const U=S.surf, mp=S.mp;
  return {va:[vb[0]-wb[0]-S.env.g[0],vb[1]-wb[1]-S.env.g[1],vb[2]-wb[2]-S.env.g[2]],om,rho:at.rho,a:at.a,slat:U.slat,flap:U.flap,gear:U.gear,sb:U.sb,rsp:U.rsp,
    de:U.elev*D2R*U.elevEff,it:U.it*D2R,da:U.ail*D2R*U.ailEff,dr:U.rud*D2R,h:mp.h,iw:iceIndex(S.ice.wing,S.ice.type),itl:iceIndex(S.ice.tail,S.ice.type),adot:S.adot,T,latM:mp.latM}; }

/* derived quantities and every output the page shows; dt = 0 leaves the time-dependent parts alone (hold mode) */
function derive(S,dt){ dt=dt||0; const X=S.x, R=rotOf(X.q), h=-X.p[2], at=atmos(h,S.env.qnh,S.env.dT), wd=windAt(S.env,X.p,at), wb=n2b(R,wd.wn);
  S.mp=massProps(S);
  const T=[S.eng[0].thr,S.eng[1].thr], a=aero(aeroIn(S,at,wb,X.vb,X.w,T)), e=eulerOf(X.q), vn=b2n(R,X.vb), mp=S.mp;
  const gs=Math.hypot(vn[0],vn[1]), trk=w360(Math.atan2(vn[1],vn[0])*R2D), hdg=w360(e.psi*R2D), casT=casOfMach(a.Mach,at.p);
  const n=[a.F[0]/mp.W,a.F[1]/mp.W,-a.F[2]/mp.W];
  S.out={at,wind:wd,h,alt:h/FT,V:a.V,tas:a.V/KT,cas:casT,eas:a.V*Math.sqrt(at.sigma)/KT,mach:a.Mach,qb:a.qb,alpha:a.alpha,beta:a.beta,theta:e.theta,phi:e.phi,psi:e.psi,hdg,
    gamma:Math.atan2(-vn[2],Math.max(1,gs)),vs:-vn[2],gs:gs/KT,trk,drift:w180(trk-hdg),vn,
    sat:at.T-273.15,tat:at.T*(1+0.2*a.Mach*a.Mach)-273.15,isa:at.dTp,pa:at.pa,da:at.da,
    CL:a.CL,CLwb:a.CLwb,CLt:a.CLt,CD:a.CD,P:a.P,L:a.L,Lwb:a.Lwb,Lt:a.Lt,D:a.D,Y:a.Y,T:a.T,Te:T,F:a.F,M:a.M,n,LD:a.L/Math.max(1,a.D),sep:a.sep,buf:a.buf,
    CLmax:a.CLmax,aStall:a.aStall,aLin:a.aLin,slope:a.slope,eps:a.eps,alphaT:a.at,wd:a.wd,der:a.der,hl:a.hl,kM:a.kM,ip:a.ip,
    m:mp.m,W:mp.W,cg:mp.h*100,fuel:mp.fuel,iceM:mp.ice,Re:at.rho*a.V*AC.c/at.mu,
    hn:0,sm:0};
  /* stick-fixed neutral point of this two-surface model, exact: the tail's share of the lift slope times its arm (the lift slopes scale together with Mach).
     STAB.hn is the classical approximation of the same thing and comes out about 4 % MAC further aft. */
  const rt=AC.eta*AC.St/AC.S*AC.at/(AC.aw*a.ip.slope)*(1-AC.deda), hn=AC.hac+0.08*smooth(0.80,0.92,a.Mach)+AC.lt/AC.c*rt/(1+rt); S.out.hn=hn*100; S.out.sm=(hn-mp.h)*100;
  return S.out; }

/* ================= one time step ================= */
function step(S){ if(S.stop) return S; const dt=S.dt, X=S.x, o0=S.out||derive(S,0);
  const at=o0.at, V=o0.V;
  turbStep(S.env,V,dt);
  /* icing: growth on unprotected surfaces, shedding where heat arrives */
  const ir=iceRates(S.env,at,V), Y=S.sys, I=S.ice; I.rate=ir.wing*60000; I.on=ir.on; I.Trec=ir.Trec-273.15; I.fz=ir.fz;
  if(ir.on) I.type=ir.type;
  const sld=ir.type==='sld'?0.25:0;
  I.wing=Y.wai?Math.max(0,I.wing+(ir.wing*sld*1000-I.wing/20)*dt):I.wing+ir.wing*1000*dt;
  I.tail+=ir.tail*1000*dt;
  if(!ir.on&&o0.sat>2){ const m=0.02*(o0.sat-2)*dt; I.wing=Math.max(0,I.wing-m); I.tail=Math.max(0,I.tail-m); }   // melting in warm air
  for(let i=0;i<2;i++) I.eng[i]=Y.eai&&Y.eai[i]?Math.max(0,I.eng[i]-I.eng[i]/10*dt):I.eng[i]+ir.eng*1000*dt;
  for(let i=0;i<3;i++){ const heat=Y.pw?Y.pw.heat[i]:true, cr=S.env.crystals||0;
    /* a heated probe stays clear in supercooled water; a dense field of ice crystals can still overwhelm the heating for a while */
    const grow=(!heat&&ir.on?ir.probe*1000/3:0)+(cr>0?(heat?cr*0.03:cr*0.08)*[1,0.8,0.62][i]:0);   // the three probes sit in different places: they do not block at the same moment
    I.probe[i]=clamp(I.probe[i]+(grow>0?grow:-(heat?0.05:0.005))*dt,0,1.2); }
  systems(S,o0.cas);
  sensors(S,at,o0.mach,o0.alpha,o0.vs,dt);
  fcs(S,o0,at,dt);
  actuators(S,dt);
  const ff=engines(S,at,o0.tas,dt); S.fuelUsed+=ff/3600*dt;
  S.mp=massProps(S);
  /* rigid body: the atmosphere, surfaces and thrust are held over the step; the aerodynamics are evaluated at each stage */
  const T=[S.eng[0].thr,S.eng[1].thr], x0=[X.p[0],X.p[1],X.p[2],X.vb[0],X.vb[1],X.vb[2],X.q[0],X.q[1],X.q[2],X.q[3],X.w[0],X.w[1],X.w[2]];
  const fm=y=>{ const R=rotOf([y[6],y[7],y[8],y[9]]), wd=windAt(S.env,y,at); return aero(aeroIn(S,at,n2b(R,wd.wn),[y[3],y[4],y[5]],[y[10],y[11],y[12]],T)); };
  const x1=rk4(x0,dt,fm,S.mp.m,S.mp.I,G0);
  X.p=[x1[0],x1[1],x1[2]]; X.vb=[x1[3],x1[4],x1[5]]; X.q=[x1[6],x1[7],x1[8],x1[9]]; X.w=[x1[10],x1[11],x1[12]];
  S.t+=dt; S.frame++;
  const o=derive(S,dt);
  S.adot=lagTo(S.adot,S.alphaPrev==null?0:(o.alpha-S.alphaPrev)/dt,0.05,dt); S.alphaPrev=o.alpha; S.dist+=o.gs*KT*dt;
  if(o.h<=0) S.stop='ground'; else if(!x1.every(Number.isFinite)) S.stop='numeric';
  return S; }
function advance(S,sec){ const n=Math.round(sec/S.dt); for(let i=0;i<n&&!S.stop;i++) step(S); return S; }

/* ================= trim ================= */
/* Puts the aeroplane in steady flight: altitude (ft), speed (CAS kt or Mach), flight path angle (deg) or fixed thrust.
   Solves the six accelerations to zero for angle of attack, stabiliser, thrust (or path), and with an engine out bank, aileron and rudder.
   opts.keep leaves position, heading and the automatic modes alone. Returns {ok, ...}. */
function trim(S,o){ o=o||{}; const X=S.x, E=S.env, alt=o.alt==null?-X.p[2]/FT:o.alt, h=alt*FT, at=atmos(h,E.qnh,E.dT); if(!o.keep) X.p=[o.keep?X.p[0]:0,o.keep?X.p[1]:0,-h]; else X.p[2]=-h;
  S.mp=massProps(S); const mp=S.mp, U=S.surf, C=S.ctl;
  let M=o.mach!=null?o.mach:machOfCas(o.cas==null?(S.out?S.out.cas:250):o.cas,at.p); const V=M*at.a, psi=(o.hdg==null?(S.out?S.out.hdg:0):o.hdg)*D2R;
  if(!o.noConf){ const t=CONF[clamp(Math.round(C.flapLv),0,5)]; U.slat=t[1]; U.flap=t[2]; U.gear=C.gearLv?1:0; U.sb=clamp(C.spdBrk,0,1); }
  U.elev=0; U.ail=0; U.rud=0; U.rsp=0; S.adot=0; S.alphaPrev=null; E.g=[0,0,0];
  S.sys=systems(S,casOfMach(M,at.p));
  const dead=[!!S.fail.eng[0],!!S.fail.eng[1]], nLive=2-dead.filter(Boolean).length, asym=nLive===1;
  const wm=-0.5*at.rho*V*V*AC.cdaWm, tasKt=V/KT, thrustAt=x=>dead.map(d=>d?wm:ENGC.fan({alt:at.pa,dT:at.dTp,tas:tasKt,tl:x}).thrust*(1-(S.eng[0].pen||0)));
  const wd=windAt(E,X.p,at);
  /* unknowns u = [alpha, it, x or gamma, phi, da, dr]; the wings stay level in symmetric flight */
  const fixT=o.thr!=null, g0=(o.gamma||0)*D2R;
  const res=u=>{ const al=u[0], gam=fixT?u[2]:g0, x=fixT?o.thr:u[2], phi=asym?u[3]:0, th=al+gam;
    const q=quatOf(psi,th,phi), R=rotOf(q), va=[V*Math.cos(al),0,V*Math.sin(al)], wb=n2b(R,wd.wn), vb=[va[0]+wb[0],va[1]+wb[1],va[2]+wb[2]];
    const a=aero({va,om:[0,0,0],rho:at.rho,a:at.a,slat:U.slat,flap:U.flap,gear:U.gear,sb:U.sb,rsp:0,de:0,it:u[1],da:asym?u[4]:0,dr:asym?u[5]:0,h:mp.h,
      iw:iceIndex(S.ice.wing,S.ice.type),itl:iceIndex(S.ice.tail,S.ice.type),adot:0,T:thrustAt(clamp(x,-0.5,1.5)),latM:asym?mp.latM:0});
    const d=rigidDot([0,0,-h,vb[0],vb[1],vb[2],q[0],q[1],q[2],q[3],0,0,0],a.F,a.M,mp.m,mp.I,G0);
    return {r:asym?[d[3],d[5],d[11],d[4],d[10],d[12]]:[d[3],d[5],d[11]],a,q,vb,x,gam,phi,th}; };
  let u=asym?[0.05,-0.02,fixT?0:0.6,0,0,0]:[0.05,-0.02,fixT?0:0.5], ok=false, it=0, last=null;
  for(;it<60;it++){ const f0=res(u); last=f0; const n=u.length, err=Math.max(...f0.r.map(Math.abs)); if(err<1e-9){ ok=true; break; }
    const J=[]; for(let j=0;j<n;j++){ const up=u.slice(), hstep=j===2&&!fixT?1e-4:1e-5; up[j]+=hstep; const f1=res(up).r; J.push(f1.map((v,i)=>(v-f0.r[i])/hstep)); }
    /* solve J^T du = −r (J is stored by columns) with Gaussian elimination */
    const Aa=f0.r.map((_,i)=>J.map(c=>c[i]).concat(-f0.r[i]));
    for(let c=0;c<n;c++){ let p=c; for(let r=c+1;r<n;r++) if(Math.abs(Aa[r][c])>Math.abs(Aa[p][c])) p=r; [Aa[c],Aa[p]]=[Aa[p],Aa[c]]; const d=Aa[c][c]||1e-12; for(let r=0;r<n;r++) if(r!==c){ const f=Aa[r][c]/d; for(let k=c;k<=n;k++) Aa[r][k]-=f*Aa[c][k]; } }
    const du=Aa.map((r,i)=>r[n]/(r[i]||1e-12)), sc=Math.min(1,0.12/Math.max(1e-9,Math.abs(du[0])));
    u=u.map((v,i)=>v+sc*du[i]); u[0]=clamp(u[0],-0.2,0.5); }
  const f=last||res(u), xT=clamp(f.x,0,1), short=!fixT&&f.x>1.0005;
  if(short&&!o.noRetry){ return Object.assign(trim(S,Object.assign({},o,{thr:1,gamma:null,noRetry:true})),{short:true}); }
  X.q=f.q; X.vb=f.vb; X.w=[0,0,0];
  U.it=u[1]*R2D; if(asym){ U.ail=clamp(u[4]*R2D,-AC.ailMax,AC.ailMax); U.rud=clamp(u[5]*R2D,-AC.rudMax,AC.rudMax); }
  for(let i=0;i<2;i++){ const e=S.eng[i]; e.x=dead[i]?0:xT; C.thr[i]=xT; }
  const K=S.fcs; K.itCmd=U.it; K.iN=0; K.iP=asym?U.ail*60/(40*R2D)/((8000)/(0.5*RHO0*Math.pow(clamp(casOfMach(M,at.p),110,360)*KT,2))):0; K.iR=asym&&C.autoRud?U.rud:0; if(asym&&!C.autoRud) C.rudTrim=U.rud;
  K.phiRef=f.phi; K.aprot=false; K.aLatch=false; K.casPrev=null; K.casRate=0; K.vsBI=null; K.vsI=null; K.athr.x=xT; K.athr.floor=false; K.deCmd=0; K.daCmd=U.ail; K.drCmd=U.rud;
  for(const p of S.sens){ p.lag=null; p.pt=null; }
  S.vote.cas=null; S.vote.rate=0; S.stop=null;
  engines(S,at,tasKt,0); S.mp=massProps(S);
  const out=derive(S,0); sensors(S,at,out.mach,out.alpha,out.vs,0); fcs(S,out,at,0);
  if(!o.keepAp){ const A=K.ap; A.altT=Math.round(S.vote.alt); A.hdgT=Math.round(out.hdg); A.spdT=Math.round(S.vote.cas); A.machT=Math.round(S.vote.mach*100)/100; A.vsT=0; if(o.mach!=null) A.spdMode='mach'; else if(o.cas!=null) A.spdMode='cas'; }
  return {ok:ok&&!short,short:false,it,alpha:u[0]*R2D,ths:AC.rig-U.it,x:xT,gamma:f.gam*R2D,phi:f.phi*R2D,rud:U.rud,ail:U.ail}; }

/* ================= probes: the same model asked "what if" (used for the charts and the margins) ================= */
/* steady, wings-level flight at a Mach number and altitude with the present mass, CG, configuration and ice:
   angle of attack, stabiliser, lift, drag, the thrust that is needed and the thrust that is available */
function point(S,M,opt){ opt=opt||{}; const o=S.out, at=opt.at||o.at, V=M*at.a, mp=S.mp, U=S.surf, n=opt.n||1;
  const iw=opt.clean?0:iceIndex(S.ice.wing,S.ice.type), itl=opt.clean?0:iceIndex(S.ice.tail,S.ice.type);
  const base={om:[0,0,0],rho:at.rho,a:at.a,slat:U.slat,flap:U.flap,gear:U.gear,sb:U.sb,rsp:0,de:0,da:0,dr:0,h:opt.h==null?mp.h:opt.h,iw,itl,adot:0,T:[0,0],latM:0};
  let al=0.05, it=-0.02, a=null;
  for(let k=0;k<40;k++){ const f=(al_,it_)=>{ const r=aero(Object.assign({},base,{va:[V*Math.cos(al_),0,V*Math.sin(al_)],it:it_})); return r; };
    a=f(al,it); const D=a.D, Tn=D; const m0=a.M[1]+AC.zEng*Tn, l0=a.L+Tn*Math.sin(al)-n*mp.W;
    const a1=f(al+1e-4,it), a2=f(al,it+1e-4), dla=(a1.L-a.L)/1e-4+Tn*Math.cos(al), dli=(a2.L-a.L)/1e-4, dma=(a1.M[1]-a.M[1])/1e-4, dmi=(a2.M[1]-a.M[1])/1e-4, det=dla*dmi-dli*dma;
    if(Math.abs(det)<1e-9) break; const da=(-l0*dmi+m0*dli)/det, di=(-m0*dla+l0*dma)/det, sc=Math.min(1,0.08/Math.max(1e-9,Math.abs(da))); al+=sc*da; it+=sc*di;
    if(Math.abs(l0)<1e-3*mp.W&&Math.abs(m0)<50) break; }
  const stalled=a.CLwb>=a.CLmax*0.999||al>a.aStall, tas=V/KT, nLive=(S.eng[0].run?1:0)+(S.eng[1].run?1:0), e1=ENGC.fan({alt:at.pa,dT:at.dTp,tas,tl:opt.x==null?xRate(at.pa,nLive<2?'mct':'clb'):opt.x});
  const pen=Math.max(S.eng[0].pen||0,S.eng[1].pen||0), Dx=a.D+(2-nLive)*0.5*at.rho*V*V*AC.cdaWm, Ta=e1.thrust*(1-pen)*nLive;
  return {M,V,tas,cas:casOfMach(M,at.p),alpha:al,it,ths:AC.rig-it*R2D,CL:a.CL,CLwb:a.CLwb,CLt:a.CLt,CD:a.CD,D:Dx,L:a.L,Lt:a.Lt,LD:a.L/Dx,Ta,stalled,P:a.P,
    roc:(Ta-Dx)*V/mp.W/FPM,grad:(Ta-Dx)/mp.W,CLmax:a.CLmax,aStall:a.aStall,buf:a.buf}; }
/* the most lift the aeroplane can make at a Mach number: the wing at the top of its lift curve, the tail trimmed for no pitching moment */
function maxLift(S,M,opt){ opt=opt||{}; const at=opt.at||S.out.at, V=M*at.a, mp=S.mp, U=S.surf;
  const iw=opt.clean?0:iceIndex(S.ice.wing,S.ice.type), itl=opt.clean?0:iceIndex(S.ice.tail,S.ice.type);
  const q={om:[0,0,0],rho:at.rho,a:at.a,slat:U.slat,flap:U.flap,gear:U.gear,sb:U.sb,rsp:0,de:0,it:0,da:0,dr:0,h:mp.h,iw,itl,adot:0,T:[0,0],latM:0,va:[V,0,0]};
  const al=aero(q).aStall-1e-4; q.va=[V*Math.cos(al),0,V*Math.sin(al)]; let it=0, a=aero(q);
  for(let k=0;k<25;k++){ q.it=it; a=aero(q); const m0=a.M[1]; if(Math.abs(m0)<20) break; q.it=it+1e-4; const dm=(aero(q).M[1]-m0)/1e-4; if(!dm) break; it-=m0/dm; }
  return {L:a.L,CL:a.CL,alpha:al,CLmax:a.CLmax}; }
/* 1 g stall speed (CAS kt) with the tail load at the stall, at this altitude; n for a load factor */
function stallSpeed(S,opt){ opt=opt||{}; const o=S.out, at=opt.at||o.at, n=opt.n||1, W=S.mp.W; let lo=0.06, hi=0.92;
  for(let i=0;i<40;i++){ const M=(lo+hi)/2; maxLift(S,M,{at,clean:opt.clean}).L<n*W?lo=M:hi=M; }
  return {M:hi,cas:casOfMach(hi,at.p),tas:hi*at.a/KT}; }
/* static minimum control speed in the air: the lowest speed at which full rudder with 5° of bank holds the heading against full thrust on one engine */
function vmca(S){ const o=S.out, at=o.at, mp=S.mp; let lo=0.1, hi=0.5;
  const ok=M=>{ const V=M*at.a, qb=0.5*at.rho*V*V, T=ENGC.fan({alt:at.pa,dT:at.dTp,tas:V/KT,tl:1}).thrust, Nw=qb*AC.cdaWm*AC.yEng+T*AC.yEng, d=o.der;
    const rl=STAB.rudderLimit(casOfMach(M,at.p))*D2R, CYb=d.Cyb, beta=(mp.W*Math.sin(5*D2R)/(qb*AC.S)-d.CYdr*rl)/(-CYb);   // side force balance with 5° bank toward the live engine
    return qb*AC.S*AC.b*(d.Cndr*rl+d.Cnb*Math.max(0,beta))>=Nw; };
  for(let i=0;i<40;i++){ const M=(lo+hi)/2; ok(M)?hi=M:lo=M; } return casOfMach(hi,at.p); }
/* margins and performance at the present state */
function perf(S){ const o=S.out, at=o.at, mp=S.mp, vs=stallSpeed(S), vsc=stallSpeed(S,{clean:true}), M=Math.max(0.12,o.mach), p=point(S,M), mt=mp.m/1000;
  const buf=STAB.buffetMach(mt,at.pa,1), buf13=STAB.buffetMach(mt,at.pa,1.3);
  /* buffet-limited ceiling: the highest pressure altitude with a 1.3 g margin at any Mach number */
  let hb=at.pa; { let a=20000, b=45000; if(STAB.buffetMach(mt,a,1.3)){ for(let i=0;i<30;i++){ const c=(a+b)/2; STAB.buffetMach(mt,c,1.3)?a=c:b=c; } hb=a; } else hb=20000; }
  const ffT=S.eng[0].ff+S.eng[1].ff;
  return {vs:vs.cas,vsClean:vsc.cas,vls:vs.cas*1.23,stallMargin:o.cas/vs.cas,buf,buf13,ceilBuf:hb,roc:p.roc,grad:p.grad,Treq:p.D,Tav:p.Ta,LD:p.LD,alphaTrim:p.alpha*R2D,ths:p.ths,
    sr:ffT>50?o.gs/ffT*1000:0,ff:ffT,endur:ffT>50?mp.fuel/ffT:0,sm:o.sm,vmca:vmca(S),mmoCas:casOfMach(AC.MMO,at.p),vmax:Math.min(AC.VMO,casOfMach(AC.MMO,at.p))}; }
/* curves for the charts */
function curves(S,opt){ opt=opt||{}; const o=S.out, at=o.at, U=S.surf, out={lift:[],liftClean:[],drag:[],dragClean:[]};
  const hl=hiLift(U.slat,U.flap), clean=hl.sF<0.02&&hl.fF<0.02, kM=slopeRatio(o.mach), ip=icePenalty(iceIndex(S.ice.wing,S.ice.type),o.alpha);
  for(let a=-4;a<=26;a+=0.5){ const CLm=clean?clCeil(o.mach):hl.CLmax; out.liftClean.push([a,liftCurve(a*D2R,AC.CL0+hl.dCL0,AC.aw*kM,CLm).CL]); out.lift.push([a,liftCurve(a*D2R,AC.CL0+hl.dCL0,AC.aw*kM*ip.slope,CLm*ip.clmax).CL]); }
  const m0=machOfCas(Math.max(90,opt.casMin||100),at.p), m1=Math.min(0.88,machOfCas(opt.casMax||360,at.p));
  for(let i=0;i<=44;i++){ const M=m0+(m1-m0)*i/44, p=point(S,M), pc=opt.ref?point(S,M,{clean:true}):null; out.drag.push({cas:p.cas,M,D:p.D,Ta:p.Ta,stalled:p.stalled,LD:p.LD}); if(pc) out.dragClean.push({cas:pc.cas,D:pc.D,stalled:pc.stalled}); }
  return out; }
/* bare-airframe modes at the present flight condition: the nonlinear model is linearised numerically about the trim point */
function modes(S){ const X=S.x, o=S.out, at=o.at, R0=rotOf(X.q), wd=windAt(S.env,X.p,at), T=[S.eng[0].thr,S.eng[1].thr], mp=S.mp, e=eulerOf(X.q);
  const f=(vb,om,th,ph)=>{ const q=quatOf(e.psi,th,ph), R=rotOf(q), a=aero(aeroIn(S,at,n2b(R,wd.wn),vb,om,T)); return rigidDot([0,0,X.p[2],vb[0],vb[1],vb[2],q[0],q[1],q[2],q[3],om[0],om[1],om[2]],a.F,a.M,mp.m,mp.I,G0); };
  const base=f(X.vb,X.w,e.theta,e.phi), V=o.V;
  const col=(dv,dom,dth,dph,hh)=>{ const d=f([X.vb[0]+dv[0]*hh,X.vb[1]+dv[1]*hh,X.vb[2]+dv[2]*hh],[X.w[0]+dom[0]*hh,X.w[1]+dom[1]*hh,X.w[2]+dom[2]*hh],e.theta+dth*hh,e.phi+dph*hh); return d.map((v,i)=>(v-base[i])/hh); };
  const cu=col([1,0,0],[0,0,0],0,0,0.01), cw=col([0,0,1],[0,0,0],0,0,0.01), cq=col([0,0,0],[0,1,0],0,0,1e-4), ct=col([0,0,0],[0,0,0],1,0,1e-5);
  const Al=[[cu[3],cw[3],cq[3],ct[3]],[cu[5],cw[5],cq[5],ct[5]],[cu[11],cw[11],cq[11],ct[11]],[0,0,1,0]];
  const cv=col([0,1,0],[0,0,0],0,0,0.01), cp=col([0,0,0],[1,0,0],0,0,1e-4), cr=col([0,0,0],[0,0,1],0,0,1e-4), cf=col([0,0,0],[0,0,0],0,1,1e-5);
  const Ad=[[cv[4],cp[4],cr[4],cf[4]],[cv[10],cp[10],cr[10],cf[10]],[cv[12],cp[12],cr[12],cf[12]],[0,1,Math.tan(e.theta),0]];
  const eig=A=>STAB.roots(STAB.charPoly(A)), lo=eig(Al), la=eig(Ad), cxs=r=>r.filter(z=>z[1]>0).map(STAB.mode).sort((a,b)=>b.wn-a.wn);
  const lc=cxs(lo), dc=cxs(la), re=la.filter(z=>z[1]===0).map(z=>z[0]).sort((a,b)=>a-b);
  return {sp:lc[0]||null,ph:lc.length>1?lc[1]:null,longReal:lo.filter(z=>z[1]===0).map(z=>z[0]),dr:dc[0]||null,roll:re.length?re[0]:null,spiral:re.length>1?re[re.length-1]:null,V}; }

/* ================= snapshots, hash, recorder ================= */
const snapshot=S=>JSON.parse(JSON.stringify(S));
function restore(S,snap){ for(const k of Object.keys(S)) delete S[k]; Object.assign(S,JSON.parse(JSON.stringify(snap))); return S; }
/* a short fingerprint of the dynamic state: two runs of the same scenario must give the same value */
function hash(S){ const X=S.x, a=[S.t,...X.p,...X.vb,...X.q,...X.w,S.m.fL,S.m.fR,S.m.fC,S.surf.elev,S.surf.it,S.eng[0].x,S.eng[1].x,S.ice.wing,S.env.rng]; let h=2166136261>>>0;
  const dv=new DataView(new ArrayBuffer(8)); for(const v of a){ dv.setFloat64(0,v); for(let i=0;i<8;i++){ h^=dv.getUint8(i); h=Math.imul(h,16777619)>>>0; } } return h.toString(16); }
/* The recorder keeps what the page draws, 20 times a second, in one flat array, and a full snapshot every 5 s to fly on from. */
const CH=['t','alt','cas','mach','tas','gs','vs','alpha','beta','theta','phi','hdg','trk','gamma','nz','ny','CL','CD','LD','L','D','T','T1','T2','n1a','n1b','egt1','egt2','ff','m','cg','elev','ths','ail','rud','slat','flap','gear','sb',
  'ice','iceT','sat','rho','wN','wE','wD','gu','gv','gw','casI','altI','vsI','machI','cas1','cas2','cas3','alt1','alt2','alt3','law','ap','athr','pN','pE','q0','q1','q2','q3','sep','buf','aprot','lt','x1','x2','fuel','rsp','CLmax','aStall','aProt','Lt','sm'];
const CI={}; CH.forEach((k,i)=>{ CI[k]=i; });
const LAWN={normal:0,alternate:1,direct:2};
function frameOf(S){ const o=S.out, U=S.surf, V=S.vote, K=S.fcs, e=S.eng, wn=o.wind.wn, g=S.env.g;
  return [S.t,o.alt,o.cas,o.mach,o.tas,o.gs,o.vs/FPM,o.alpha*R2D,o.beta*R2D,o.theta*R2D,o.phi*R2D,o.hdg,o.trk,o.gamma*R2D,o.n[2],o.n[1],o.CL,o.CD,o.LD,o.L,o.D,o.T,e[0].thr,e[1].thr,e[0].n1,e[1].n1,e[0].egt,e[1].egt,e[0].ff+e[1].ff,o.m,o.cg,
    -U.elev,AC.rig-U.it,U.ail,U.rud,U.slat,U.flap,U.gear,U.sb,S.ice.wing,S.ice.tail,o.sat,o.at.rho,wn[0],wn[1],wn[2],g[0],g[1],g[2],V.cas,V.alt,V.vs,V.mach,S.adr[0].cas,S.adr[1].cas,S.adr[2].cas,S.adr[0].alt,S.adr[1].alt,S.adr[2].alt,
    LAWN[K.law],K.ap.on?1:0,K.athr.on?(K.athr.floor?2:1):0,S.x.p[0],S.x.p[1],S.x.q[0],S.x.q[1],S.x.q[2],S.x.q[3],o.sep,o.buf,K.aprot?1:0,o.Lt,e[0].x,e[1].x,o.fuel,U.rsp,o.CLmax,o.aStall*R2D,K.pa?K.pa.prot*R2D:0,o.Lt,o.sm]; }
function Recorder(maxSec){ const HZ=20, N=CH.length, cap=Math.round((maxSec||900)*HZ); const R={HZ,N,cap,n:0,buf:new Float32Array(cap*N),snaps:[],last:-1,lastS:-1};
  R.clear=()=>{ R.n=0; R.snaps=[]; R.last=-1; R.lastS=-1; };
  R.push=S=>{ const k=Math.floor(S.t*HZ+1e-6); if(k<=R.last) return false; R.last=k; if(R.n>=cap){ R.buf.copyWithin(0,N*HZ*60); R.n-=HZ*60; } R.buf.set(frameOf(S),R.n*N); R.n++;
    const ks=Math.floor(S.t/5+1e-6); if(ks>R.lastS){ R.lastS=ks; R.snaps.push({t:S.t,s:snapshot(S)}); if(R.snaps.length>240) R.snaps.shift(); } return true; };
  R.get=(i,k)=>R.buf[clamp(i,0,R.n-1)*N+CI[k]];
  R.row=i=>R.buf.subarray(clamp(i,0,Math.max(0,R.n-1))*N,(clamp(i,0,Math.max(0,R.n-1))+1)*N);
  R.indexAt=t=>{ let a=0, b=R.n-1; while(a<b){ const c=(a+b+1)>>1; R.buf[c*N]<=t?a=c:b=c-1; } return a; };
  R.t0=()=>R.n?R.buf[0]:0; R.t1=()=>R.n?R.buf[(R.n-1)*N]:0;
  R.snapAt=t=>{ let s=null; for(const x of R.snaps) if(x.t<=t+1e-6) s=x; return s; };
  /* cut the record back to time t (flying on from an earlier point) */
  R.truncate=t=>{ R.n=R.indexAt(t)+1; R.last=Math.floor(t*HZ+1e-6); R.snaps=R.snaps.filter(x=>x.t<=t+1e-6); R.lastS=Math.floor(t/5+1e-6); };
  return R; }

/* ================= the dependency graph ================= */
/* Nodes are the subsystems; an edge says "A feeds B" and carries the quantities that travel along it. The page lights an edge
   when its signal has moved away from the reference state, so the chain of cause and effect is read off the model itself. */
const NODES=['atm','ice','aero','prop','mass','dyn','elec','hyd','bleed','sens','inst','fcs','perf','nav'];
const iw_=S=>iceIndex(S.ice.wing,S.ice.type);
const EDGES=[
 {a:'atm',b:'aero',k:'rho',v:S=>[S.out.at.rho,S.out.at.a],r:[0.02,0.01]},
 {a:'atm',b:'prop',k:'thrustLapse',v:S=>[S.out.at.sigma,S.out.at.dTp],r:[0.02,2],abs:[0,1]},
 {a:'atm',b:'sens',k:'pressures',v:S=>[S.out.at.p,S.out.tat],r:[0.01,2],abs:[0,1]},
 {a:'atm',b:'ice',k:'icing',v:S=>[S.ice.rate||0],r:[0.02],abs:[1]},
 {a:'atm',b:'dyn',k:'wind',v:S=>[Math.hypot(...S.env.g),S.out.wind.wn[2]],r:[0.5,0.5],abs:[1,1]},
 {a:'atm',b:'nav',k:'drift',v:S=>[S.out.drift,S.out.gs-S.out.tas],r:[1,3],abs:[1,1]},
 {a:'ice',b:'aero',k:'iceAero',v:S=>[iw_(S),iceIndex(S.ice.tail,S.ice.type)],r:[0.1,0.1],abs:[1,1]},
 {a:'ice',b:'sens',k:'probeIce',v:S=>[Math.max(...S.ice.probe)],r:[0.1],abs:[1]},
 {a:'ice',b:'mass',k:'iceMass',v:S=>[S.out.iceM],r:[20],abs:[1]},
 {a:'ice',b:'prop',k:'inletIce',v:S=>[S.ice.eng[0]+S.ice.eng[1]],r:[0.5],abs:[1]},
 {a:'aero',b:'dyn',k:'forces',v:S=>[S.out.L,S.out.D,S.out.M[1]],r:[0.03,0.05,2e4],abs:[0,0,1]},
 {a:'prop',b:'dyn',k:'thrust',v:S=>[S.out.T,(S.eng[1].thr-S.eng[0].thr)*AC.yEng],r:[0.05,2e4],abs:[0,1]},
 {a:'mass',b:'dyn',k:'massCg',v:S=>[S.out.m,S.out.cg],r:[0.01,0.5],abs:[0,1]},
 {a:'mass',b:'aero',k:'trim',v:S=>[S.out.cg,S.out.Lt],r:[0.5,3000],abs:[1,1]},
 {a:'prop',b:'mass',k:'fuelFlow',v:S=>[S.eng[0].ff+S.eng[1].ff],r:[0.06]},
 {a:'prop',b:'elec',k:'generators',v:S=>[S.sys.gen[0]?1:0,S.sys.gen[1]?1:0],r:[0.5,0.5],abs:[1,1]},
 {a:'prop',b:'hyd',k:'pumps',v:S=>[S.eng[0].run?1:0,S.eng[1].run?1:0],r:[0.5,0.5],abs:[1,1]},
 {a:'prop',b:'bleed',k:'bleedAir',v:S=>[S.sys.bleed[0]?1:0,S.sys.bleed[1]?1:0],r:[0.5,0.5],abs:[1,1]},
 {a:'elec',b:'sens',k:'probeHeat',v:S=>[S.sys.pw.heat.filter(Boolean).length,S.sys.pw.adr.filter(Boolean).length],r:[0.5,0.5],abs:[1,1]},
 {a:'elec',b:'fcs',k:'computers',v:S=>[S.sys.pw.fcc,S.sys.pw.afs?1:0],r:[0.5,0.5],abs:[1,1]},
 {a:'elec',b:'hyd',k:'elecPumps',v:S=>[S.sys.ac1?1:0,S.sys.ratOk?1:0],r:[0.5,0.5],abs:[1,1]},
 {a:'hyd',b:'fcs',k:'actuators',v:S=>[(S.sys.hyd.G?1:0)+(S.sys.hyd.B?1:0)+(S.sys.hyd.Y?1:0)],r:[0.5],abs:[1]},
 {a:'bleed',b:'ice',k:'antiIce',v:S=>[S.sys.wai?1:0,(S.sys.eai[0]?1:0)+(S.sys.eai[1]?1:0)],r:[0.5,0.5],abs:[1,1]},
 {a:'bleed',b:'prop',k:'bleedPenalty',v:S=>[Math.max(S.eng[0].pen||0,S.eng[1].pen||0)],r:[0.005],abs:[1]},
 {a:'dyn',b:'sens',k:'truth',v:S=>[S.out.cas,S.out.alt,S.out.alpha*R2D],r:[3,100,0.5],abs:[1,1,1]},
 {a:'sens',b:'inst',k:'indications',v:S=>[S.adr[0].cas-S.out.cas,S.adr[1].cas-S.out.cas,S.adr[2].cas-S.out.cas,S.adr[0].alt-S.adr[2].alt],r:[5,5,5,150],abs:[1,1,1,1]},
 {a:'sens',b:'fcs',k:'airData',v:S=>[S.vote.ok?1:0,S.vote.n,S.vote.cas-S.out.cas],r:[0.5,0.5,5],abs:[1,1,1]},
 {a:'fcs',b:'aero',k:'surfaces',v:S=>[S.surf.elev,S.surf.it,S.surf.ail,S.surf.rud,S.surf.flap+S.surf.slat,S.surf.sb],r:[1,0.3,2,1,1,0.1],abs:[1,1,1,1,1,1]},
 {a:'fcs',b:'prop',k:'thrustCmd',v:S=>[S.eng[0].x,S.eng[1].x],r:[0.04,0.04],abs:[1,1]},
 {a:'dyn',b:'perf',k:'state',v:S=>[S.out.cas,S.out.alt],r:[5,300],abs:[1,1]},
 {a:'aero',b:'perf',k:'polar',v:S=>[S.out.CLmax,S.out.LD],r:[0.03,0.4],abs:[1,1]},
 {a:'prop',b:'perf',k:'excess',v:S=>[S.eng[0].tmax+S.eng[1].tmax],r:[0.04]},
 {a:'dyn',b:'nav',k:'track',v:S=>[S.out.trk,S.out.gs],r:[2,4],abs:[1,1]},
 {a:'fcs',b:'inst',k:'modes',v:S=>[LAWN[S.fcs.law],S.fcs.ap.on?1:0,S.fcs.athr.on?1:0],r:[0.5,0.5,0.5],abs:[1,1,1]}
];
/* signal of every edge now; compare with a reference to see which have moved (returns 0…1 per edge, 1 = clearly changed) */
const signals=S=>EDGES.map(e=>e.v(S));
function moved(ref,now){ return EDGES.map((e,i)=>{ let m=0; for(let j=0;j<e.r.length;j++){ const a=ref[i][j], b=now[i][j], d=(e.abs&&e.abs[j])?Math.abs(b-a)/e.r[j]:Math.abs(b-a)/Math.max(1e-9,Math.abs(a))/e.r[j]; if(d>m) m=d; } return clamp(m,0,3)/3; }); }

/* ================= messages (what a crew alerting system would say, in generic words) ================= */
function messages(S){ const m=[], Y=S.sys, K=S.fcs, V=S.vote, o=S.out, add=(k,lvl)=>m.push({k,lvl});
  if(S.stop==='ground') add('ground',3);
  if(K.law!=='normal'&&K.stall) add('stall',3);
  if(o.cas>AC.VMO+4||o.mach>AC.MMO+0.006) add('overspeed',3);
  for(let i=0;i<2;i++) if(!S.eng[i].run) add('eng'+(i+1)+'Fail',2);
  if(Y.emer) add('emerElec',2);
  if(K.law==='alternate') add('altLaw',2); if(K.law==='direct') add('directLaw',2);
  if(V.dis) add('adrDisagree',2); else if(V.unrel) add('adrUnreliable',2);
  for(let i=0;i<3;i++) if(V.rej[i]) add('adr'+(i+1)+'Rej',1);
  for(let i=0;i<3;i++) if(!Y.pw.heat[i]) add('heat'+(i+1),1);
  for(const k of ['G','B','Y']) if(!Y.hyd[k]) add('hyd'+k,2);
  for(let i=0;i<2;i++) if(S.eng[i].run&&!Y.gen[i]) add('gen'+(i+1),1);
  if(Y.rat) add('rat',1);
  if(K.apOff!=null&&S.t-K.apOff<8) add('apOff',2); if(K.atOff!=null&&S.t-K.atOff<8) add('athrOff',1);
  if(K.athr.floor) add('aFloor',1); if(K.aprot) add('aProt',1); if(K.hsp) add('hsProt',1);
  if(S.ice.on&&S.ice.wing>0.3) add('iceDet',1); if(o.buf>0.2) add('buffet',2);
  return m; }

/* ================= the model register ================= */
/* status: 'validated' = checked against an independent reference in tests/ifd.test.mjs; 'approximate' = a published method or a
   typical value, plausible in trend and size but not checked against data for this aeroplane; 'illustrative' = shows the
   mechanism, the numbers are chosen to be reasonable. */
const MODELS=[
 {id:'atm',st:'validated',ref:'ICAO Doc 7488 standard atmosphere (through airdatacore.js)',range:'0–20 km, ISA −40 to +40 °C'},
 {id:'airdata',st:'validated',ref:'Compressible pitot relations, closed form',range:'Mach 0–1'},
 {id:'eom',st:'validated',ref:'Rigid-body equations (Stevens & Lewis), RK4, 120 Hz: energy and angular momentum conserved, step-size convergence',range:'flat, non-rotating Earth; principal inertias'},
 {id:'trim',st:'validated',ref:'Force and moment balance; cross-checked with stab.js closed-form trim and with the Lanchester phugoid',range:'attached flow'},
 {id:'drag',st:'approximate',ref:'Parabolic polar (STAB) + Korn / Lock drag rise; compared with OpenAP A320 (Sun et al. 2020)',range:'Mach 0.2–0.82, clean'},
 {id:'thrust',st:'approximate',ref:'ENGC flat-rated turbofan with lapse (take-off thrust compared with OpenAP); the climb rating is a two-number fit to OpenAP climb thrust; the maximum continuous rating is assumed',range:'0–39,000 ft, Mach 0–0.8'},
 {id:'fuel',st:'approximate',ref:'ENGC fuel flow with one factor for the class; compared with OpenAP in cruise',range:'cruise'},
 {id:'lift',st:'approximate',ref:'Lift slope: Helmbold–Diederich with Prandtl–Glauert; stall shape: parabola and 28 % drop; CLmax per configuration from the A320 trainer',range:'α −5° to 25°'},
 {id:'stab',st:'approximate',ref:'Wing-body plus tail with downwash (STAB); lateral derivatives from STAB.latDerivs',range:'β ±15°'},
 {id:'turb',st:'approximate',ref:'Dryden forms of MIL-F-8785C; the RMS of the generated gusts is tested',range:'above 2,000 ft'},
 {id:'iceAcc',st:'approximate',ref:'Collection efficiency: Finstad, Lozowski & Gates (1988); growth = E·LWC·V·n / ρ(ice)',range:'drops 10–200 µm'},
 {id:'iceAero',st:'approximate',ref:'Ratios from NORDAP’s aerofoil model (section.js) with roughness; applied to the whole wing',range:'index 0–3'},
 {id:'engOut',st:'approximate',ref:'Thrust moment from geometry; windmilling drag area 0.75 m²; rudder power sets VMCA near 110 kt',range:'in flight'},
 {id:'buffet',st:'illustrative',ref:'STAB.CLbuf buffet boundary; CLmax = 1.12 × onset',range:'Mach 0.3–0.86'},
 {id:'freeze',st:'illustrative',ref:'Freezing fraction from recovery temperature and water content; ice-crystal blockage of heated probes',range:'—'},
 {id:'laws',st:'illustrative',ref:'Load-factor demand, protections, reversion rules: simplified from the public description of the A320 laws',range:'in flight, gear and flaps any'},
 {id:'systems',st:'illustrative',ref:'Electrical and hydraulic architecture simplified to what the flight controls and sensors need',range:'—'},
 {id:'wave',st:'illustrative',ref:'Single stationary lee wave, λ = 2πU/N from the lapse rate',range:'—'},
 {id:'penal',st:'illustrative',ref:'Thrust penalties for bleed and intake ice (percentages chosen)',range:'—'}
];
/* where the model is meant to be used; outside it the page says so */
const VALID={alt:[0,41000],mach:[0.12,0.86],alpha:[-6,26],beta:[-16,16],mass:[40000,79000],cg:[8,46]};
function inRange(S){ const o=S.out, bad=[]; const ck=(k,v)=>{ if(v<VALID[k][0]||v>VALID[k][1]) bad.push(k); };
  ck('alt',o.alt); ck('mach',o.mach); ck('alpha',o.alpha*R2D); ck('beta',o.beta*R2D); ck('mass',o.m); ck('cg',o.cg); return bad; }

root.IFD={G0,KT,FT,FPM,NM,D2R,R2D,RAIR,GAM,P0,RHO0,AC,CONF,HYDMAP,TURB,LTURB,ICE_TAB,ICE_D,CH,CI,NODES,EDGES,MODELS,VALID,
  clamp,smooth,w180,w360,xRate,atmos,qcOf,casOfMach,machOfCas,windAt,turbStep,collect,iceRates,iceIndex,icePenalty,slopeRatio,clCeil,waveDrag,liftCurve,alphaAtFrac,hiLift,aero,
  rotOf,b2n,n2b,eulerOf,quatOf,rigidDot,rk4,massProps,systems,sensors,vote,engines,protAngles,lawOf,fcs,actuators,create,derive,step,advance,trim,
  point,maxLift,stallSpeed,vmca,perf,curves,modes,snapshot,restore,hash,Recorder,frameOf,signals,moved,messages,inRange};
})(typeof window!=='undefined'?window:globalThis);
