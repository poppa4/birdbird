/* NORDAP – Airbus A320 cockpit procedure trainer: page logic (a320.html).
   Performance design: the panel is one picture moved by one CSS transform (written only when the view changes); the screens are
   canvases redrawn at their own rate and only when on screen (PFD / ND 30 Hz, E/WD and SD 12 Hz, ISIS 15 Hz, MCDU and FCU on
   change); lit legends are text whose class changes only when a light changes; the outside view (otw.js, shared with the other
   sims) is drawn only in the panel view, at most every frame and less when the frame budget is tight. The systems run at 20 Hz,
   the flight model at 60 Hz in fixed steps. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LB=window.LAB||{}, T=s=>LB.T?LB.T(s):s;
if(LB.add) LB.add({},{'NORDAP · Simulators':'NORDAP · Simulatorer','Airbus A320 cockpit procedure trainer':'Airbus A320 prosedyretrener for cockpit','Overhead':'Takpanel','Panel':'Panel','Pedestal':'Pedestal',
  'Cockpit':'Cockpit','Whole cockpit':'Hele cockpiten','Left seat':'Venstre sete','Right seat':'Høyre sete','Seat':'Sete','Flight controls':'Flykontroller','How it works':'Slik virker det','Sidestick':'Sidestikke','Thrust levers':'Gasshendler','Hold for brakes':'Hold for bremser',
  'Fast ADIRS alignment':'Rask ADIRS-oppretting','On ground':'På bakken','Flying':'Flyr','Paused':'Pause','Crashed':'Havarert','Cold and dark':'Kald og mørk','Ready for take-off':'Klar for avgang'});
const D3=document.body.hasAttribute('data-d3');
const F=A320FM, Y=A320SYS, DSP=A320DISP, MC=A320MCDU, SH=window.SIMSHELL;
/* CF: another aircraft built on this engine (b737.js sets window.SIMAC before this file runs): its panel picture, control
   rectangles, controls, screens, CDU and start positions. Without it this is the A320. */
const CF=window.SIMAC||null;
const KT=F.KT, FT=F.FT, FPM=F.FPM, NM=F.NM, D2R=F.D2R, R2D=F.R2D, clamp=F.clamp, w360=F.w360, w180=F.w180;
const RECT={}; ((CF&&CF.T)||window.A320T||[]).forEach(t=>RECT[t[0]]=t);
if(!CF) RECT['FCU|ALT KNOB']=['FCU|ALT KNOB',520.5,838.5,12.5,12.5];
const SHEET={W:1000,H:CF?CF.H:1678};
const CDU_ID=CF&&CF.cduIds||['MCDU 1','MCDU 2'];
const SKEY=CF?CF.key:'bb-a320-start2';
const FIX=(window.AIRPROC&&AIRPROC.FIX)||{RW36:{N:0,E:0},FAPSO:{N:-5*NM,E:0},RONAX:{N:-10*NM,E:0},ALPOR:{N:-10*NM,E:-5*NM},BIKAN:{N:-10*NM,E:5*NM},HOLAN:{N:9*NM,E:0},TUSKA:{N:-22*NM,E:-8*NM},OSVIK:{N:18*NM,E:-14*NM},ASN:{N:900,E:-2600},AN:{N:-7600,E:0}};
Object.keys(FIX).forEach(k=>FIX[k].id=k);

/* ================= state ================= */
let A,M,K; const UI={paused:false,sound:true,start:'cold',t:0,crashed:false,fastAlign:false,ls:[false,false],fd:[true,true],efis:{mode:3,range:2,filt:'wpt',qnh:1013,std:false,adf1:0,adf2:0},efis2:{mode:3,range:2,filt:'wpt',qnh:1013,std:false},
  annTest:false,inp:{keys:new Set(),sx:0,sy:0,pad:null,rud:0,brk:0,tiller:0,stick:null},tla:[0,0],mcduChg:0,fcuKey:''};
UI.start='air'; try{ UI.start=localStorage.getItem(SKEY)||'air'; }catch(e){}
const qp=new URLSearchParams(location.search); if(qp.get('start')) UI.start=qp.get('start');
const RANGES=[10,20,40,80,160,320], MODES=['ROSE ILS','ROSE VOR','ROSE NAV','ARC','PLAN'];

function reset(kind){
  UI.start=kind; UI.apOffT=0; UI.athrOffT=0; if(typeof ACK!=='undefined'&&ACK) ACK.reset(kind); if(typeof AFY!=='undefined'&&AFY) AFY.reset(); try{ localStorage.setItem(SKEY,kind); }catch(e){}
  if(kind==='cold'){
    A=Y.create({cold:true,gpu:true}); M=F.create({N:820,E:215}); M.psi=M.chi=270*D2R;
  } else if(kind==='ready'){
    A=Y.create({cold:false}); M=F.create({N:25,E:0}); M.psi=M.chi=0;
    Object.assign(A.sw,{park:1,flapLv:1,spArm:1,abrk:3,strobe:2,beacon:1,navLogo:1,landL:2,landR:2,nose:2,rto:1,seatB:2,noSmk:2,engMode:1,pk1:1,pk2:1,xpdrMd:2,tcas:1});
    A.ecam.cabinReady=true;
  } else if(kind==='air'){
    A=Y.create({cold:false}); M=F.create({air:true,h:5000*FT,ias:250,hdg:360}); M.N=-22*NM; M.E=0;
    Object.assign(A.sw,{park:0,flapLv:0,spArm:0,abrk:0,strobe:2,beacon:1,navLogo:1,landL:1,landR:1,nose:0,seatB:2,noSmk:1,gearLv:0,xpdrMd:1,tcas:2});
    A.phase=6; A.ecam.cabinReady=true;
  } else if(kind==='stand'){
    A=Y.create({cold:false}); M=F.create({N:820,E:215}); M.psi=M.chi=270*D2R;
    Object.assign(A.sw,{park:1,flapLv:0,spArm:0,abrk:0,strobe:1,beacon:1,navLogo:1,landL:0,landR:0,nose:0,seatB:2,noSmk:2,engMode:1,pk1:1,pk2:1,xpdrMd:1,tcas:0,apuM:0,apuBl:0});
    A.ecam.cabinReady=true; A.doors.fwdL=false;
  } else if(kind==='climb'){
    A=Y.create({cold:false}); M=F.create({air:true,h:1600*FT,ias:175,hdg:360}); M.N=4800; M.E=0;
    Object.assign(A.sw,{park:0,flapLv:1,spArm:0,abrk:0,strobe:2,beacon:1,navLogo:1,landL:2,landR:2,nose:2,seatB:2,noSmk:2,gearLv:0,xpdrMd:1,tcas:2});
    A.phase=5; A.ecam.cabinReady=true;
  } else if(kind==='down'){
    A=Y.create({cold:false}); M=F.create({air:true,h:3000*FT,ias:220,hdg:180}); M.N=2*NM; M.E=6*NM; M.psi=M.chi=180*D2R;
    Object.assign(A.sw,{park:0,flapLv:0,spArm:0,abrk:0,strobe:2,beacon:1,navLogo:1,landL:1,landR:1,nose:0,seatB:2,noSmk:1,gearLv:0,xpdrMd:1,tcas:2});
    A.phase=6; A.ecam.cabinReady=true;
  } else {
    A=Y.create({cold:false}); M=F.create({air:true,h:3000*FT,ias:180,hdg:360}); M.N=-12*NM; M.E=0;
    Object.assign(A.sw,{park:0,flapLv:1,spArm:0,abrk:0,strobe:2,beacon:1,navLogo:1,landL:2,landR:2,nose:1,seatB:2,noSmk:2,gearLv:0});
    A.phase=6; A.ecam.cabinReady=true;
  }
  A.alignT=420; A.alignK=UI.fastAlign?20:1; A.env={t:15,elev:0}; A.noAfs=!!CF; // A320 auto flight availability (FMGC, AP, A/THR); the B737 and ATR keep their own
  const airb=kind==='appr'||kind==='air'||kind==='climb'||kind==='down';
  A.fuel=Object.assign(A.fuel,{lo:690,li:2950,ri:2950,ro:690,c:airb?0:1500}); A.zfw=airb?55000:56500;
  K=MC.create(FIX);
  if(kind!=='cold'){ Object.assign(K.d,{from:'ENRD',to:'ENRD',altn:'ENRA',fltNbr:'NRD320',ci:30,crzFl:100,zfw:A.zfw,zfwcg:28,block:A.fuel.lo+A.fuel.li+A.fuel.ri+A.fuel.ro+A.fuel.c,flaps:1,ths:'UP0.4',v1:131,vr:134,v2:139,flex:null,qnh:1013,temp:15,wind:'360/05',dh:200,ldgConf:'FULL'}); K.fpln=MC.build(K); K.act=kind==='appr'?K.fpln.findIndex(p=>p.id==='FAPSO'):1; }
  if(kind==='air'){ K.act=K.fpln.findIndex(p=>p.id==='RONAX'); }
  const fmOK=()=>!A.afs||A.afs.fmgc[0]||A.afs.fmgc[1]; M.lnavFn=m=>fmOK()?MC.lnav(K,m):null; M.vnavFn=(m,climb,fcu)=>fmOK()?MC.vnav(K,m,climb,fcu):null; // managed guidance needs an FMGC
  const ap=M.ap; ap.fd1=ap.fd2=kind!=='cold'; UI.fd=[ap.fd1,ap.fd2];
  ap.alt.v=kind==='appr'?3000:5000; ap.hdg.v=kind==='cold'?270:360;
  if(kind!=='cold'){ ap.v1=K.d.v1; ap.vr=K.d.vr; ap.v2=K.d.v2; ap.thrRed=K.d.thrRed; ap.acc=K.d.acc; UI.ls=[kind==='appr',kind==='appr']; }
  if(kind==='climb'){ ap.athr=true; ap.alt.v=5000; UI.tla=[25,25]; ap.clbPh=true; }
  if(kind==='down'){ ap.athr=true; ap.alt.v=3000; ap.hdg.v=180; UI.tla=[25,25]; }
  if(kind==='air'){ ap.ap1=true; ap.athr=true; ap.vert='ALT'; ap.altHold=5000; ap.lat='HDG'; ap.hdg.v=360; ap.vapp=137; UI.tla=[25,25]; ap.clbPh=false; }
  if(kind==='appr'){ ap.ap1=true; ap.athr=true; ap.vert='ALT'; ap.altHold=3000; ap.lat='HDG'; ap.hdg.v=360; ap.vapp=137; UI.tla=[25,25]; UI.efis.mode=0; UI.efis.range=1; }
  else if(kind!=='climb'&&kind!=='down'&&kind!=='air') UI.tla=[0,0];
  UI.efis.qnh=1013; UI.efis.std=false; UI.crashed=false; UI.paused=false; UI.t=0; UI.fmaPrev={}; UI.fmaT={};
  M.nav=F.navCalc(M); M.spds=F.speeds(M); M.ap.tgtSpd=M.ias;
  syncCtl(); for(let i=0;i<20;i++) sysStep(0.05);
  if(kind==='ready'||kind==='stand'){ A.eng.forEach(e=>{ e.availT=99; }); A.ecam.t2=kind==='ready'?200:0; }
  if(CF&&CF.reset){ CF.reset(kind,X); dirty.all=true; return; }
  dirty.all=true; say(kind==='stand'?'On the stand, both engines running. Parking brake set.':kind==='climb'?'Climbing through 1,600 ft after take-off, CONF 1, A/THR on.':kind==='down'?'Downwind for runway 36 at 3,000 ft, 220 kt, A/THR on.':kind==='cold'?'Cold and dark on the apron. Ground power is plugged in.':kind==='ready'?'Lined up on runway 36. Parking brake set.':kind==='air'?'5,000 ft, 250 kt, AP 1 and A/THR on, heading 360 towards NORDAP.':'Established 12 NM from runway 36, 3,000 ft. Press APPR on the FCU.');
}
const dirty={all:true};
/* what an aircraft config (CF) sees of this page */
const X={get A(){ return A; },get M(){ return M; },get K(){ return K; },UI,F,Y,DSP,MC,get CT(){ return CT; },RECT,FIX,say:(m,c,t)=>say(m,c,t),snd:k=>snd(k),tip:(c,t)=>tip(c,t),view:r=>view(r),dirty,get Z(){ return Z; },
  pb:(...a)=>pb(...a),mom:(...a)=>mom(...a),ann:(...a)=>ann(...a),sel:(...a)=>sel(...a),tog:(...a)=>tog(...a),bar:(...a)=>bar(...a),act:(...a)=>act(...a)};

/* ================= simulation ================= */
function airOf(){ return {gnd:M.gnd,ias:M.ias,gs:M.gs/KT,alt:M.h/FT,ra:M.ra/FT,vs:M.vs/FPM,sig:F.isa(M.h).sig,mach:M.mach}; }
const fmView={n1Cmd:[19.6,19.6],tla:[0,0],slat:0,flapLv:0,ths:0,gearDown:true,gearUp:false,toPower:false,sideAny:0};
/* V1, VR, V2 from the MCDU PERF TAKE OFF page for the FWC: none entered, or not in the order V1 ≤ VR ≤ V2 */
function toSpdState(){ const d=K&&K.d; if(!d||CF) return ''; if(!d.v1||!d.vr||!d.v2) return 'none'; return d.v1<=d.vr&&d.vr<=d.v2?'':'disagree'; }
function sysStep(dt){
  Object.assign(fmView,{n1Cmd:M.n1Cmd,tla:M.tla,slat:M.slat,flapLv:A.sw.flapLv,ths:M.ths||0,gearDown:M.gearDown,gearUp:M.gearUp,toPower:M.toPower,sideAny:M.sideAny||0,apOffWarn:UI.apOffT>0,athrOffCaut:UI.athrOffT>0,overspeed:M.overspeed,tcasStby:!A.sw.tcas,
    conf:M.conf,vmo:M.spds&&M.spds.vmo,athr:M.ap.athr,tlaRaw:M.ctl.tla,flex:K&&K.d&&K.d.flex,toSpd:toSpdState(),baroDiff:!!UI.efis.std!==!!UI.efis2.std,xpdrStby:!A.sw.xpdrMd,
    gearNotUplocked:!!M.gearNotUplocked,gearNotDownlocked:!!M.gearNotDownlocked,gearGrav:!!M.gearGrav});
  Y.step(A,dt,airOf(),fmView); if(CF&&CF.postSys) CF.postSys(dt,X);
  if(UI.apOffT>0) UI.apOffT-=dt; if(UI.athrOffT>0) UI.athrOffT-=dt;
}
function apprType(){ if(!CF&&K&&K.d){ M.npa=!!K.d.appr&&!/^ILS/.test(K.d.appr); M.mda=+K.d.mda||0;
  /* MCDU: CLB / DES SPD LIM, speed constraint at the TO waypoint, VAPP from PERF APPR (VLS of the landing configuration + wind) */
  M.spdLim=K.d.spdLim; M.spdCst=MC.spdCst(K,M); if(MC.vappOf) M.ap.vapp=MC.vappOf(K,M,A); } }
function syncCtl(){
  const S=A.sw, C=M.ctl, I=UI.inp;
  C.park=S.park; C.flapLv=S.flapLv; C.gearLv=S.gearLv; C.gearGrav=!!(A.misc&&A.misc.grav>=3); C.spd=S.spdBrk; C.spArm=S.spArm; C.abrk=S.abrk;
  C.tla=CF&&CF.tla?CF.tla():[UI.tla[0],UI.tla[1]];
  let sx=I.sx, sy=I.sy; if(I.stick){ sx=I.stick.x; sy=I.stick.y; } if(I.gp){ if(Math.abs(I.gp.x)>Math.abs(sx)) sx=I.gp.x; if(Math.abs(I.gp.y)>Math.abs(sy)) sy=I.gp.y; }
  C.sx=sx; C.sy=sy; C.rud=I.rud; C.tiller=I.rud*0.6+I.tiller; C.brkL=C.brkR=I.brk;
  /* no nose wheel steering: the brakes go with the rudder pedal pushed (toe brakes), so the aircraft can be steered with
     differential braking */
  if(!CF&&I.brk>0&&Y.wheels&&!Y.wheels(A).nws){ const r=clamp(I.rud,-1,1); C.brkL=I.brk*(r<0?1:1-r); C.brkR=I.brk*(r>0?1:1+r); }
  /* the approach in the flight plan (MCDU ARRIVAL): RNAV or VOR = managed non-precision approach with FINAL APP; MDA from PERF APPR */
  apprType();
  M.gw=A.gw;
}
let acc=0, sysAcc=0;
function simTick(dt){
  if(UI.paused||UI.crashed) return;
  keysStep(dt); gamepad(); if(AFY) AFY.tick(dt); if(GPW) GPW.tick(dt);
  acc+=dt; const h=1/60; let n=0;
  while(acc>=h&&n<6){ syncCtl(); F.step(M,h,A); sysAcc+=h; if(sysAcc>=0.05){ sysStep(sysAcc); sysAcc=0; } acc-=h; n++; }
  if(acc>h*6) acc=0;
  UI.t+=dt;
  if(UI.v1cut&&M.gnd&&M.toPower&&K.d.v1&&M.ias>=K.d.v1){ UI.v1cut=false; A.fail.v1cut=false; A.fail.eng1=true; }
  /* failures armed by the instructor for a moment in the flight (Failures tab: When) */
  if(UI.armed&&UI.armed.length){ const ra=M.ra/FT, vs=M.vs/FPM;
    const hit=w=>w==='v1'?(M.gnd&&M.toPower&&K.d.v1&&M.ias>=K.d.v1):w==='to400'?(!M.gnd&&ra>400&&ra<1500&&vs>300):w==='app1000'?(!M.gnd&&M.gearDown&&ra<1000&&vs<-200):w==='fin600'?(!M.gnd&&M.gearDown&&ra<600&&vs<-200):w==='t60'?(UI.t>=(UI.armT||0)):false;
    UI.armed=UI.armed.filter(x=>{ if(!hit(x.w)) return true; applyFail(x.k); return false; }); if(UI.flPaint) UI.flPaint(); }
  events();
  if(M.crash&&!UI.crashed){ UI.crashed=true; say(T('Crashed')+': '+M.crash,'bad',8000); setStat(); }
}
function events(){
  for(const e of M.events){
    if(e==='apdisc-forced'||e==='apdisc'){ UI.apOffT=e==='apdisc'?3:9; snd('cav'); }
    if(e==='apinst'){ UI.apOffT=1.5; snd('cav'); }
    if(e==='revert'){ snd('tri'); say('Mode reversion: ILS signal lost, FD in HDG / V/S','bad',4000); }
    if(e==='athrdisc'){ UI.athrOffT=9; snd('chime'); }
    if(e==='athrinst'){ UI.athrOffT=2; snd('chime'); }
    if(e==='tailstrike') say('Tail strike','bad',4000);
    if(e==='touchdown'&&M.touch) say('Touchdown '+Math.round(M.touch.vs)+' ft/min','ok',4000);
    if(e==='afloor') say('A.FLOOR: alpha floor, TOGA thrust','bad',3000);
  }
  M.events.length=0;
  for(const e of A.events){ if(e.k==='warn') UI.crcOn=true; if(e.k==='caut') snd('chime'); }
  A.events.length=0;
  if(UI.crcOn&&!A.ecam.crc) UI.crcOn=false;
}

/* ================= input ================= */
const KEYS=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','KeyB','Equal','Minus','NumpadAdd','NumpadSubtract','KeyR']);
function typing(e){ const t=e.target; return t&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA'||t.isContentEditable); }
window.addEventListener('keydown',e=>{
  if(!AC) ctx();
  if(typing(e)||e.ctrlKey||e.metaKey||e.altKey) return;
  if(!cockpitVis) return;
  const c=e.code, I=UI.inp;
  if(KEYS.has(c)){ I.keys.add(c); e.preventDefault(); if(c==='KeyR'&&M.gnd) UI.tla=UI.tla.map(()=>-20); return; }
  const lv=v=>{ UI.tla=[v,v]; e.preventDefault(); };
  if(CF&&CF.keydown&&CF.keydown(c,e,X)){ dirty.all=true; return; }
  switch(c){
    case 'KeyT': lv(45); break; case 'KeyY': lv(35); break; case 'KeyU': lv(25); break; case 'KeyI': lv(0); break;
    case 'KeyF': A.sw.flapLv=Math.min(4,A.sw.flapLv+1); flapSay(); break; case 'KeyV': A.sw.flapLv=Math.max(0,A.sw.flapLv-1); flapSay(); break;
    case 'KeyG': A.sw.gearLv=A.sw.gearLv?0:1; say('Gear '+(A.sw.gearLv?'down':'up')); break;
    case 'KeyK': A.sw.spdBrk=Math.min(1,+(A.sw.spdBrk+0.25).toFixed(2)); A.sw.spArm=0; break; case 'KeyJ': A.sw.spdBrk=Math.max(0,+(A.sw.spdBrk-0.25).toFixed(2)); break;
    case 'KeyL': A.sw.spArm=A.sw.spArm?0:1; if(A.sw.spArm) A.sw.spdBrk=0; say('Ground spoilers '+(A.sw.spArm?'armed':'disarmed')); break;
    case 'Space': F.fcu(M,'instDisc'); e.preventDefault(); break;
    case 'KeyZ': F.fcu(M,'athrInst'); break;
    case 'KeyP': pause(); break;
    case 'Digit1': view('ovhd'); break; case 'Digit2': view('main'); break; case 'Digit3': view('ped'); break; case 'Digit4': view('fcu'); break; case 'Digit5': view('ecam'); break; case 'Digit6': view('mcdu'); break;
    case 'Escape': view('main'); break;
    default: return;
  }
  dirty.all=true;
});
window.addEventListener('keyup',e=>{ UI.inp.keys.delete(e.code); if(e.code==='KeyR'&&M&&UI.tla[0]<0) UI.tla=[0,0]; });
window.addEventListener('blur',()=>UI.inp.keys.clear());
function flapSay(){ say('Flaps lever '+['0','1','2','3','FULL'][A.sw.flapLv]); }
function keysStep(dt){
  const I=UI.inp, k=I.keys, sh=k.has('ShiftLeft')||k.has('ShiftRight');
  const ax=(neg,pos,v,rate)=>{ const want=(k.has(pos[0])||k.has(pos[1])?1:0)-(k.has(neg[0])||k.has(neg[1])?1:0); if(want) return clamp(v+want*rate*dt,-1,1); return Math.abs(v)<0.04?0:v-Math.sign(v)*Math.min(Math.abs(v),4*dt); };
  I.sx=ax(['KeyA','ArrowLeft'],['KeyD','ArrowRight'],I.sx,sh?4:1.6);
  I.sy=ax(['KeyW','ArrowUp'],['KeyS','ArrowDown'],I.sy,sh?4:1.2);
  I.rud=ax(['KeyQ','KeyQ'],['KeyE','KeyE'],I.rud,1.5);
  I.brk=k.has('KeyB')||I.brkHeld?1:0;
  const up=k.has('Equal')||k.has('NumpadAdd'), dn=k.has('Minus')||k.has('NumpadSubtract');
  if(up||dn){ const r=(up?1:-1)*14*dt; UI.tla=UI.tla.map(v=>{ let n=clamp(v+r,M.gnd?-20:0,45); for(const d of (CF&&CF.detents||[0,25,35,45])){ if((v<d&&n>=d)||(v>d&&n<=d)){ if(!UI.detentHold||UI.detentHold<0.25){ n=d; } } } return n; }); }
}
function gamepad(){ const gps=navigator.getGamepads?navigator.getGamepads():[]; const g=gps&&[...gps].find(x=>x&&x.connected); if(!g){ UI.inp.gp=null; return; }
  const dz=v=>Math.abs(v)<0.08?0:v; UI.inp.gp={x:dz(g.axes[0]||0),y:dz(g.axes[1]||0)}; }

/* ================= sound ================= */
let AC=null;
function ctx(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } return AC; }
const spkV=()=>{ const m=!CF&&A&&A.misc; return m?Math.max(m.spk[0],m.spk[1]):1; };
function tone(f,t0,d,v,type){ const a=ctx(); if(!a) return; v*=spkV(); if(v<=0) return; const o=a.createOscillator(), g=a.createGain(); o.type=type||'sine'; o.frequency.value=f; g.gain.setValueAtTime(0,a.currentTime+t0); g.gain.linearRampToValueAtTime(v,a.currentTime+t0+0.01); g.gain.exponentialRampToValueAtTime(0.0008,a.currentTime+t0+d); o.connect(g); g.connect(a.destination); o.start(a.currentTime+t0); o.stop(a.currentTime+t0+d+0.05); }
function snd(k){ if(!UI.sound||!AC) return;
  if(k==='chime'){ tone(1100,0,0.9,0.09); tone(1650,0,0.9,0.04); }
  if(k==='crc'){ tone(950,0,0.18,0.08,'triangle'); tone(1300,0,0.18,0.05,'triangle'); }
  if(k==='cav'){ [784,659,523,659,523,392].forEach((f,i)=>tone(f,i*0.11,0.16,0.06,'square')); }
  if(k==='click'){ tone(2400,0,0.025,0.03,'square'); }
  if(k==='tri'){ [0,0.13,0.26].forEach(t=>tone(2400,t,0.03,0.04,'square')); } }
let crcT=0;
/* engine, airflow and callouts. One looping noise source through filters whose cut-off and level follow N1, N2 and the
   airspeed (updated ten times a second, nothing per frame); the radio altimeter callouts use the browser's speech voice. */
let EN=null;
function engSound(){ const a=ctx(); if(!a||EN) return; const n=a.createBuffer(1,a.sampleRate*2,a.sampleRate), d=n.getChannelData(0); let b=0; for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; b=0.97*b+0.03*w; d[i]=w*0.5+b*3; }
  const src=a.createBufferSource(); src.buffer=n; src.loop=true;
  const mk=(type,f,q)=>{ const x=a.createBiquadFilter(); x.type=type; x.frequency.value=f; x.Q.value=q||0.7; return x; };
  const rum=mk('lowpass',120), whi=mk('bandpass',1800,9), air=mk('highpass',600), gR=a.createGain(), gW=a.createGain(), gA=a.createGain(), out=a.createGain(); out.gain.value=0.9;
  src.connect(rum); rum.connect(gR); src.connect(whi); whi.connect(gW); src.connect(air); air.connect(gA); [gR,gW,gA].forEach(g=>{ g.gain.value=0; g.connect(out); }); out.connect(a.destination); src.start();
  EN={rum,whi,gR,gW,gA,out}; }
let calls={last:1e9,done:{}}, sndT=0;
function say2(t){ try{ if(!UI.sound||!window.speechSynthesis) return; const u=new SpeechSynthesisUtterance(t); u.rate=1.15; u.pitch=0.75; u.volume=spkV(); u.lang='en-GB'; speechSynthesis.cancel(); speechSynthesis.speak(u); }catch(e){} }
function soundSlow(dt){ sndT+=dt; if(sndT<0.1) return; sndT=0;
  if(AC&&!EN&&UI.sound) engSound();
  if(EN){ const t=AC.currentTime, on=UI.sound&&!UI.paused&&!document.hidden, n1=(A.eng[0].n1+A.eng[1].n1)/2, n2=(A.eng[0].n2+A.eng[1].n2)/2, sp=Math.max(0,M.ias);
    EN.gR.gain.setTargetAtTime(on?Math.min(0.35,0.04+n1/100*0.32)*(n2>5?1:0):0,t,0.25); EN.rum.frequency.setTargetAtTime(70+n1*2.6,t,0.3);
    EN.gW.gain.setTargetAtTime(on&&n2>8?0.012+n2/100*0.05:0,t,0.3); EN.whi.frequency.setTargetAtTime(500+n2*42,t,0.4);
    EN.gA.gain.setTargetAtTime(on?Math.min(0.12,sp/350*0.12):0,t,0.4); }
  // radio altimeter callouts on the approach (gear down, descending): 2500, 1000, 500, 400 … 100, 50, 40, 30, 20, 10, RETARD
  const ra=M.ra/FT, vs=M.vs/FPM;
  if(M.gnd||vs>-100||!M.gearDown){ if(ra>2700||M.gnd) calls.done={}; calls.last=ra; return; }
  const list=[[2500,'two thousand five hundred'],[1000,'one thousand'],[500,'five hundred'],[400,'four hundred'],[300,'three hundred'],[200,'two hundred'],[100,'hundred'],[50,'fifty'],[40,'forty'],[30,'thirty'],[20,'twenty'],[10,'ten']];
  for(const [h,w] of list){ if(calls.last>h&&ra<=h&&!calls.done[h]){ calls.done[h]=1; const ret=h===20&&(UI.tla[0]>0.5||UI.tla[1]>0.5); say2(ret?'retard':w); if(h===10&&(UI.tla[0]>0.5||UI.tla[1]>0.5)) setTimeout(()=>say2('retard'),600); } }
  const dh=K.d.dh; if(dh&&dh!=='NO'&&calls.last>dh&&ra<=dh&&!calls.done.min){ calls.done.min=1; say2('minimum'); }
  calls.last=ra; }
function soundTick(dt){ if(!UI.sound||UI.paused) return; if(A.ecam.crc){ crcT-=dt; if(crcT<=0){ snd('crc'); crcT=0.45; } } }

/* ================= panel controls ================= */
/* light colours: a amber, w white, b blue, g green, r red */
const S_=k=>A.sw[k], lp=(v)=>v<1450;
const CT=[];
function pb(id,k,up,dn,o){ CT.push(Object.assign({id,t:'pb',k,up,dn},o||{})); }
function mom(id,k,up,dn,o){ CT.push(Object.assign({id,t:'mom',k,up,dn},o||{})); }
function ann(id,up,dn,o){ CT.push(Object.assign({id,t:'ann',up,dn},o||{})); }
function sel(id,k,pos,ang,o){ CT.push(Object.assign({id,t:'sel',k,pos,ang},o||{})); }
function tog(id,k,vals,o){ CT.push(Object.assign({id,t:'tog',k,vals},o||{})); }
function bar(id,lit,on,o){ CT.push(Object.assign({id,t:'bar',lit,on},o||{})); }
function act(id,on,o){ CT.push(Object.assign({id,t:'act',on},o||{})); }
function defs(){
  if(CF){ CF.defs(X); return; }
  const e=A=>A; // (readability)
  // ---- ADIRS ----
  for(const n of [1,2,3]){
    pb('ADIRS|IR '+n,'ir'+n,['FAULT','a',()=>A.irs[n-1].st===4||(A.irs[n-1].st===1&&(UI.t%2<1)&&false)],['OFF','w',()=>!S_('ir'+n)]);
    pb('ADIRS|ADR '+n,'adr'+n,['FAULT','a',()=>!!A.fail['adr'+n]],['OFF','w',()=>!S_('adr'+n)]);
    sel('ADIRS|IR MODE '+n,'irM'+n,['OFF','NAV','ATT'],[-55,0,55]); }
  ann('ADIRS|ON BAT',null,['ON BAT','a',()=>A.irs.some(r=>r.st===1&&r.onBat)||(!A.ac&&A.irs.some(r=>r.st>0))]);
  // ---- FIRE ----
  for(const n of [1,2]){
    pb('FIRE|ENG '+n+' FIRE','fireP'+n,null,['FIRE','r',()=>A.fire.e[n-1]],{cls:'fire big',guard:true});
    mom('FIRE|ENG '+n+' AGENT 1','ag'+n+'1',['SQUIB','w',()=>S_('fireP'+n)&&!S_('ag'+n+'1')],['DISCH','a',()=>!!S_('ag'+n+'1')],{latch:true});
    mom('FIRE|ENG '+n+' AGENT 2','ag'+n+'2',['SQUIB','w',()=>S_('fireP'+n)&&!S_('ag'+n+'2')],['DISCH','a',()=>!!S_('ag'+n+'2')],{latch:true});
    mom('FIRE|ENG '+n+' FIRE TEST','fireT'+n,null,null); }
  pb('FIRE|APU FIRE','fireA',null,['FIRE','r',()=>A.fire.a],{cls:'fire big',guard:true});
  mom('FIRE|APU AGENT','agA',['SQUIB','w',()=>S_('fireA')&&!S_('agA')],['DISCH','a',()=>!!S_('agA')],{latch:true});
  mom('FIRE|APU FIRE TEST','fireTA',null,null);
  // ---- HYD ----
  pb('HYD|ENG 1 PUMP','hyE1',['FAULT','a',()=>(S_('hyE1')&&A.eng[0].run&&!A.hyd.edp[0])||!!A.hyd.gOvht],['OFF','w',()=>!S_('hyE1')]);
  pb('HYD|ENG 2 PUMP','hyE2',['FAULT','a',()=>(S_('hyE2')&&A.eng[1].run&&!A.hyd.edp[1])||!!A.hyd.yOvht],['OFF','w',()=>!S_('hyE2')]);
  pb('HYD|BLUE ELEC PUMP','hyB',['FAULT','a',()=>(S_('hyB')&&(A.eng[0].run||A.eng[1].run)&&!A.hyd.bluePump)||!!A.hyd.bOvht],['OFF','w',()=>!S_('hyB')]);
  pb('HYD|PTU','ptu',['FAULT','a',()=>!!A.hyd.yOvht||!!A.hyd.gOvht],['OFF','w',()=>!S_('ptu')]);
  pb('HYD|YELLOW ELEC PUMP','hyY',['FAULT','a',()=>(S_('hyY')&&!A.hyd.yPump)||!!A.hyd.yOvht],['ON','b',()=>!!S_('hyY')]);
  mom('HYD|RAT MAN ON','ratMan',null,null,{down:()=>{ if(!A.hyd.rat){ A.hyd.rat=true; A.emer.rat=true; A.emer.t=0; say('RAT deployed'); } },guard:true});
  // ---- FUEL ----
  for(const [id,k,ac] of [['L TK PUMP 1','fL1','ac1'],['L TK PUMP 2','fL2','ac2'],['R TK PUMP 1','fR1','ac1'],['R TK PUMP 2','fR2','ac2']])
    pb('FUEL|'+id,k,['FAULT','a',()=>S_(k)&&A.dc&&!A.bus[ac]&&(A.eng[0].run||A.eng[1].run)],['OFF','w',()=>!S_(k)]);
  for(const [id,k] of [['CTR TK PUMP 1','fC1'],['CTR TK PUMP 2','fC2']]) pb('FUEL|'+id,k,['FAULT','a',()=>S_(k)&&S_('fMode')===0&&A.fuel.c<=0&&false],['OFF','w',()=>!S_(k)]);
  pb('FUEL|MODE SEL','fMode',['FAULT','a',()=>A.ecam.ids&&A.ecam.ids.autofeed],['MAN','w',()=>!S_('fMode')]);
  pb('FUEL|X FEED','fX',['OPEN','g',()=>S_('fX')&&A.bus.dcEss],['ON','w',()=>!!S_('fX')]);
  // ---- FLT CTL ----
  for(const [id,k,i,arr] of [['FLT CTL 1|ELAC 1','elac1',0,'elac'],['FLT CTL 2|ELAC 2','elac2',1,'elac'],['FLT CTL 1|SEC 1','sec1',0,'sec'],['FLT CTL 2|SEC 2','sec2',1,'sec'],['FLT CTL 2|SEC 3','sec3',2,'sec'],['FLT CTL 1|FAC 1','fac1',0,'fac'],['FLT CTL 2|FAC 2','fac2',1,'fac']])
    pb(id,k,['FAULT','a',()=>S_(k)&&A.dc&&!A[arr][i]],['OFF','w',()=>!S_(k)]);
  // ---- ELEC ----
  pb('ELEC|BAT 1','bat1',['FAULT','a',()=>false],['OFF','w',()=>!S_('bat1')]);
  pb('ELEC|BAT 2','bat2',['FAULT','a',()=>false],['OFF','w',()=>!S_('bat2')]);
  CT.push({id:'ELEC|BAT 1 VOLT',t:'seg',txt:()=>A.batV[0]>5&&(A.sw.bat1||true)?A.batV[0].toFixed(1):''});
  CT.push({id:'ELEC|BAT 2 VOLT',t:'seg',txt:()=>A.batV[1]>5?A.batV[1].toFixed(1):''});
  pb('ELEC|GEN 1','gen1',['FAULT','a',()=>S_('gen1')&&A.eng[0].run&&!A.genAv[0]],['OFF','w',()=>!S_('gen1')]);
  pb('ELEC|GEN 2','gen2',['FAULT','a',()=>S_('gen2')&&A.eng[1].run&&!A.genAv[1]],['OFF','w',()=>!S_('gen2')]);
  pb('ELEC|APU GEN','apuGen',['FAULT','a',()=>S_('apuGen')&&A.apu.avail&&!A.apuAv],['OFF','w',()=>!S_('apuGen')]);
  pb('ELEC|EXT PWR','ext',['AVAIL','g',()=>A.gpu&&!A.extOn],['ON','b',()=>A.extOn]);
  pb('ELEC|BUS TIE','busTie',null,['OFF','w',()=>!S_('busTie')]);
  pb('ELEC|AC ESS FEED','acEss',['FAULT','a',()=>A.ac&&!A.bus.acEss],['ALTN','w',()=>!!S_('acEss')]);
  pb('ELEC|GALY & CAB','galy',['FAULT','a',()=>false],['OFF','w',()=>!S_('galy')]);
  pb('ELEC|COMMERCIAL','comm',null,['OFF','w',()=>!S_('comm')]);
  pb('ELEC|IDG 1','idg1',['FAULT','a',()=>A.idgOK[0]&&A.fail.idg1&&A.eng[0].run],null,{guard:true,once:true});
  pb('ELEC|IDG 2','idg2',['FAULT','a',()=>false],null,{guard:true,once:true});
  ann('EMER ELEC PWR|RAT & EMER GEN',['FAULT','r',()=>!A.bus.ac1&&!A.bus.ac2&&!A.emer.emerGen&&A.dc&&!M.gnd],null);
  mom('EMER ELEC PWR|EMER GEN MAN ON','emerMan',null,null,{guard:true,latch:true});
  pb('EMER ELEC PWR|GEN 1 LINE','genLine',['SMOKE','a',()=>false],['OFF','w',()=>S_('genLine')===0]);
  // ---- GPWS ----
  for(const [id,k] of [['GPWS|TERR','gpwsT'],['GPWS|GPWS SYS','gpwsS'],['GPWS|G/S MODE','gpwsGs'],['GPWS|FLAP MODE','gpwsF']]) pb(id,k,['FAULT','a',()=>false],['OFF','w',()=>!S_(k)]);
  pb('GPWS|LDG FLAP 3','ldgF3',null,['ON','b',()=>!!S_('ldgF3')]);
  // glareshield PULL UP / GPWS lights; pushing cancels the glideslope alert
  for(const s of ['CPT','F/O']) ann('GPWS G/S '+s+'|GPWS G/S '+s,['PULL UP','r',()=>!!GPW&&GPW.light()==='pull'],['G/S','a',()=>!!GPW&&GPW.light()==='gpws'],{click:()=>{ if(GPW) GPW.gsCancel(); }});
  // ---- AIR COND ----
  sel('AIR COND|PACK FLOW','pkFlow',['LO','NORM','HI'],[-55,0,55]);
  for(const [id,k] of [['AIR COND|TEMP CKPT','tCk'],['AIR COND|TEMP FWD CAB','tFwd'],['AIR COND|TEMP AFT CAB','tAft']]) CT.push({id,t:'cont',k,lo:0,hi:1,step:0.1,ang:v=>-135+v*270});
  pb('AIR COND|HOT AIR','hotAir',['FAULT','a',()=>false],['OFF','w',()=>!S_('hotAir')]);
  pb('AIR COND|PACK 1','pk1',['FAULT','a',()=>(S_('pk1')&&A.fail.pack1)||(S_('pk1')&&A.air.pk1<0.1&&A.eng[0].run&&!A.eng.some(x=>x.st>0&&x.st<4))],['OFF','w',()=>!S_('pk1')]);
  pb('AIR COND|PACK 2','pk2',['FAULT','a',()=>(S_('pk2')&&A.fail.pack2)||(S_('pk2')&&A.air.pk2<0.1&&A.eng[1].run&&!A.eng.some(x=>x.st>0&&x.st<4))],['OFF','w',()=>!S_('pk2')]);
  pb('AIR COND|ENG 1 BLEED','eb1',['FAULT','a',()=>S_('eb1')&&A.fail.bleed1&&A.eng[0].run],['OFF','w',()=>!S_('eb1')]);
  pb('AIR COND|ENG 2 BLEED','eb2',['FAULT','a',()=>S_('eb2')&&A.fail.bleed2&&A.eng[1].run],['OFF','w',()=>!S_('eb2')]);
  pb('AIR COND|APU BLEED','apuBl',['FAULT','a',()=>false],['ON','b',()=>!!S_('apuBl')]);
  pb('AIR COND|RAM AIR','ram',null,['ON','b',()=>!!S_('ram')],{guard:true});
  sel('AIR COND|X BLEED','xb',['SHUT','AUTO','OPEN'],[-50,0,50]);
  // ---- OXYGEN / VENT / CARGO ----
  pb('OXYGEN|CREW SUPPLY','crewOxy',null,['OFF','w',()=>!S_('crewOxy')]);
  mom('OXYGEN|MASK MAN ON','paxOxy',null,null,{guard:true,latch:true});
  ann('OXYGEN|PASSENGER',['SYS ON','w',()=>!!S_('paxOxy')],null);
  pb('VENTILATION|BLOWER','blower',['FAULT','a',()=>false],['OVRD','w',()=>!S_('blower')]);
  pb('VENTILATION|EXTRACT','extract',['FAULT','a',()=>false],['OVRD','w',()=>!S_('extract')]);
  pb('VENTILATION|CAB FANS','cabFans',null,['OFF','w',()=>!S_('cabFans')]);
  mom('CARGO SMOKE|SMOKE TEST','cgoTest',null,null);
  ann('CARGO SMOKE|FWD SMOKE',['SMOKE','r',()=>!!S_('cgoTest')||!!A.fail.smokeFwd],['DISCH','a',()=>!!S_('cgoTest')||!!S_('cgoDF')]); ann('CARGO SMOKE|AFT SMOKE',['SMOKE','r',()=>!!S_('cgoTest')||!!A.fail.smokeAft],['DISCH','a',()=>!!S_('cgoTest')||!!S_('cgoDA')]);
  // ---- CABIN PRESS / ENG MAN START / ANTI ICE ----
  pb('CABIN PRESS|PRESS MODE SEL','pressMode',['FAULT','a',()=>false],['MAN','w',()=>!S_('pressMode')],{inv:true});
  pb('CABIN PRESS|DITCHING','ditch',null,['ON','b',()=>!!S_('ditch')],{guard:true});
  sel('CABIN PRESS|LDG ELEV','ldgElev',['AUTO','-2','0','2','4','6','8','10','12','14'],[-140,-100,-70,-40,-10,20,50,80,110,140]);
  pb('ENG MAN START|ENG 1 MAN START','manSt1',null,['ON','b',()=>!!S_('manSt1')]);
  pb('ENG MAN START|ENG 2 MAN START','manSt2',null,['ON','b',()=>!!S_('manSt2')]);
  pb('ANTI ICE|WING A-ICE','wai',['FAULT','a',()=>false],['ON','b',()=>!!S_('wai')]);
  pb('ANTI ICE|ENG 1 A-ICE','eai1',['FAULT','a',()=>false],['ON','b',()=>!!S_('eai1')]);
  pb('ANTI ICE|ENG 2 A-ICE','eai2',['FAULT','a',()=>false],['ON','b',()=>!!S_('eai2')]);
  pb('PROBE/WINDOW HEAT|PROBE/WINDOW HEAT','probe',null,['ON','b',()=>!!S_('probe')]);
  // ---- APU ----
  pb('APU|APU MASTER SW','apuM',['FAULT','a',()=>A.apu.fault],['ON','b',()=>!!S_('apuM')]);
  mom('APU|APU START','apuS',['AVAIL','g',()=>A.apu.avail],['ON','b',()=>A.apu.st===1||A.apu.st===2||(A.apu.pending&&!!S_('apuM'))]);
  // ---- EXT LT / INT LT / SIGNS / WIPERS ----
  tog('EXT LT|STROBE','strobe',[2,1,0],{lab:['ON','AUTO','OFF']}); tog('EXT LT|BEACON','beacon',[1,0],{lab:['ON','OFF']}); tog('EXT LT|WING LT','wing',[1,0],{lab:['ON','OFF']});
  tog('EXT LT|NAV & LOGO','navLogo',[2,1,0],{lab:['2','1','OFF'],horiz:true}); tog('EXT LT|RWY TURN OFF','rto',[1,0],{lab:['ON','OFF']});
  tog('EXT LT|LAND L','landL',[2,1,0],{lab:['ON','OFF','RETRACT']}); tog('EXT LT|LAND R','landR',[2,1,0],{lab:['ON','OFF','RETRACT']}); tog('EXT LT|NOSE LT','nose',[2,1,0],{lab:['T.O','TAXI','OFF']});
  tog('SIGNS|SEAT BELTS','seatB',[2,0],{lab:['ON','OFF']}); tog('SIGNS|NO SMOKING','noSmk',[2,1,0],{lab:['ON','AUTO','OFF']}); tog('SIGNS|EMER EXIT LT','emerExit',[2,1,0],{lab:['ON','ARM','OFF']});
  ann('SIGNS|EXIT LT OFF',null,['OFF','a',()=>S_('emerExit')===0&&A.dc]);
  tog('INT LT|ANN LT','annLt',[2,1,0],{lab:['TEST','BRT','DIM']}); tog('INT LT|DOME','domeLt',[2,1,0],{lab:['BRT','DIM','OFF']}); tog('INT LT|ICE IND & STBY COMPASS','iceInd',[1,0],{lab:['ON','OFF']});
  sel('WIPER CPT|WIPER CPT','wiperC',['OFF','SLOW','FAST'],[-50,0,50]); sel('WIPER F/O|WIPER F/O','wiperF',['OFF','SLOW','FAST'],[-50,0,50]);
  // ---- glareshield: master warning / caution, autoland ----
  for(const s of ['CPT','F/O']){
    ann('MASTER '+s+'|MASTER WARN '+s,['MASTER','r',()=>A.ecam.mw&&UI.t%0.8<0.5],['WARN','r',()=>A.ecam.mw&&UI.t%0.8<0.5],{cls:'mw',click:()=>{ Y.master(A,3); UI.apOffT=Math.min(UI.apOffT||0,0); }});
    ann('MASTER '+s+'|MASTER CAUT '+s,['MASTER','a',()=>A.ecam.mc],['CAUT','a',()=>A.ecam.mc],{click:()=>{ Y.master(A,2); UI.athrOffT=0; }});
    ann('AUTO LAND '+s+'|AUTO LAND '+s,['AUTO','r',()=>autolandWarn()],['LAND','r',()=>autolandWarn()]);
  }
  // ---- EFIS control panels ----
  for(const side of [0,1]){ const s=side?' F/O':' CPT', P=side?'EFIS F/O|':'EFIS CPT|', E=side?UI.efis2:UI.efis;
    bar(P+'FD'+s,()=>side?M.ap.fd2:M.ap.fd1,()=>{ F.fcu(M,side?'fd2':'fd1'); });
    bar(P+'LS'+s,()=>UI.ls[side],()=>{ UI.ls[side]=!UI.ls[side]; });
    for(const f of ['CSTR','WPT','VOR.D','NDB','ARPT']) bar(P+f+(side?' F/O':''),()=>E.filt===f.toLowerCase().replace('.',''),()=>{ const k=f.toLowerCase().replace('.',''); E.filt=E.filt===k?'':k; });
    CT.push({id:P+'QNH'+s,t:'knob',turn:d=>{ if(!E.std){ E.qnh=clamp(E.qnh+d,940,1060); } },pull:()=>{ E.std=false; },push:()=>{ E.std=!E.std; },ang:()=>E.std?-30:0,tip:()=>E.std?'STD (pull for QNH)':'QNH '+E.qnh+' (push for STD)'});
    CT.push({id:P+'ND MODE'+s,t:'selF',get:()=>E.mode,set:v=>{ E.mode=v; },pos:['LS','VOR','NAV','ARC','PLAN'],ang:[-60,-30,0,30,60]});
    CT.push({id:P+'ND RANGE'+s,t:'selF',get:()=>E.range,set:v=>{ E.range=v; },pos:RANGES.map(String),ang:[-60,-36,-12,12,36,60]});
    tog(P+'ADF/VOR 1'+s,null,[2,1,0],{get:()=>E.adf1==null?1:E.adf1,set:v=>{ E.adf1=v; },lab:['VOR','OFF','ADF'],horiz:true});
    tog(P+'ADF/VOR 2'+s,null,[2,1,0],{get:()=>E.adf2==null?1:E.adf2,set:v=>{ E.adf2=v; },lab:['VOR','OFF','ADF'],horiz:true});
    CT.push({id:(side?'EFIS F/O|':'EFIS CPT|')+'BARO WIN'+s,t:'seg',rect:side?[645,826.5,18,7.5]:[336.5,826.5,18,7.5],txt:()=>A.bus.acEss||A.bus.ac2?(E.std?'Std':String(E.qnh)):''});
  }
  // ---- FCU ----
  const ap=()=>M.ap;
  CT.push({id:'FCU|SPD',t:'knob',turn:d=>F.fcu(M,'spdTurn',d),pull:()=>F.fcu(M,'spdPull'),push:()=>F.fcu(M,'spdPush'),tip:()=>'SPD: pull = selected, push = managed'});
  CT.push({id:'FCU|HDG',t:'knob',turn:d=>F.fcu(M,'hdgTurn',d),pull:()=>F.fcu(M,'hdgPull'),push:()=>F.fcu(M,'hdgPush'),tip:()=>'HDG: pull = selected, push = NAV'});
  CT.push({id:'FCU|ALT KNOB',t:'knob',turn:d=>F.fcu(M,'altTurn',d),pull:()=>F.fcu(M,'altPull'),push:()=>F.fcu(M,'altPush'),tip:()=>'ALT: pull = OP CLB / OP DES, push = managed'});
  CT.push({id:'FCU|V/S',t:'knob',turn:d=>F.fcu(M,'vsTurn',d),pull:()=>F.fcu(M,'vsPull'),push:()=>F.fcu(M,'vsPush'),tip:()=>'V/S: pull = V/S, push = level off'});
  bar('FCU|AP 1',()=>ap().ap1,()=>{ const r=F.fcu(M,'ap1'); if(r) say(r); if(!ap().ap1&&!ap().ap2) UI.apOffT=Math.max(UI.apOffT||0,1.5); });
  bar('FCU|AP 2',()=>ap().ap2,()=>{ const r=F.fcu(M,'ap2'); if(r) say(r); if(!ap().ap1&&!ap().ap2) UI.apOffT=Math.max(UI.apOffT||0,1.5); });
  bar('FCU|A/THR',()=>ap().athr||ap().athrArm,()=>F.fcu(M,'athr'));
  bar('FCU|LOC',()=>ap().loc,()=>F.fcu(M,'loc')); bar('FCU|APPR',()=>ap().appr,()=>{ apprType(); F.fcu(M,'appr'); }); bar('FCU|EXPED',()=>ap().vert.startsWith('EXPED'),()=>F.fcu(M,'exped'));
  act('FCU|SPD/MACH',()=>F.fcu(M,'spdMach')); act('FCU|HDG V/S - TRK FPA',()=>F.fcu(M,'trkFpa')); act('FCU|METRIC ALT',()=>{ M.ap.alt.step=M.ap.alt.step===100?1000:100; say('ALT increment '+M.ap.alt.step+' ft'); });
  CT.push({id:'FCU|WINDOW',t:'fcu',rect:[433,818.5,137,10]});
  // ---- glareshield chrono and sidestick priority (pictures) ----
  // ---- landing gear, autobrake ----
  CT.push({id:'GEAR LEVER|GEAR LEVER',t:'lever',kind:'gear'});
  CT.push({id:'LDG GEAR / BRAKES|LDG GEAR IND',t:'gearInd'});
  for(const [id,v,txt] of [['LO',1,'LO'],['MED',2,'MED'],['MAX',3,'MAX']]) CT.push({id:'LDG GEAR / BRAKES|AUTO BRK '+id,t:'pb',k:null,up:['DECEL','g',()=>A.sw.abrk===v&&M.abActive&&M.accel<-1],dn:['ON','b',()=>A.sw.abrk===v],on:()=>{ A.sw.abrk=A.sw.abrk===v?0:v; }});
  pb('LDG GEAR / BRAKES|BRK FAN','brkFan',['HOT','a',()=>Math.max(...A.brk.temp)>300],['ON','b',()=>!!S_('brkFan')]);
  tog('LDG GEAR / BRAKES|A/SKID & N/W STRG','askid',[1,0],{lab:['ON','OFF']});
  // ---- ECAM control panel ----
  for(const [id,k] of [['ENG','eng'],['BLEED','bleed'],['PRESS','press'],['ELEC','elec'],['HYD','hyd'],['FUEL','fuel'],['APU','apu'],['COND','cond'],['DOOR','door'],['WHEEL','wheel'],['F/CTL','fctl'],['ALL','all'],['STS','sts']])
    CT.push({id:'ECAM CONTROL|'+id,t:'key',lit:()=>A.ecam.man===k||(k==='sts'&&A.ecam.man==='sts'),on:()=>Y.ecamBtn(A,k)});
  CT.push({id:'ECAM CONTROL|CLR',t:'key',lit:()=>A.ecam.list.some(a=>!A.ecam.clr[a.id])||!!A.ecam.man,on:()=>Y.ecamBtn(A,'clr')});
  CT.push({id:'ECAM CONTROL|CLR L',t:'key',lit:()=>A.ecam.list.some(a=>!A.ecam.clr[a.id]),on:()=>Y.ecamBtn(A,'clr')});
  CT.push({id:'ECAM CONTROL|RCL',t:'key',lit:()=>false,on:()=>Y.ecamBtn(A,'rcl')});
  CT.push({id:'ECAM CONTROL|EMER CANC',t:'key',lit:()=>false,on:()=>{ Y.ecamBtn(A,'emer'); UI.crcOn=false; }});
  CT.push({id:'ECAM CONTROL|T.O CONFIG',t:'key',lit:()=>false,on:()=>{ Y.ecamBtn(A,'cfg'); }});
  // ---- engines ----
  tog('ENGINE|ENG MASTER 1','mst1',[1,0],{lab:['ON','OFF'],lever:true});
  tog('ENGINE|ENG MASTER 2','mst2',[1,0],{lab:['ON','OFF'],lever:true});
  sel('ENGINE|ENG MODE SEL','engMode',['CRANK','NORM','IGN/START'],[-50,0,50]);
  ann('ENGINE|ENG 1 FIRE/FAULT',['FIRE','r',()=>A.fire.e[0]],['FAULT','a',()=>!!A.eng[0].startFault||(A.eng[0].fail&&S_('mst1'))]);
  ann('ENGINE|ENG 2 FIRE/FAULT',['FIRE','r',()=>A.fire.e[1]],['FAULT','a',()=>!!A.eng[1].startFault||(A.eng[1].fail&&S_('mst2'))]);
  CT.push({id:'THRUST LEVERS|THR LVR 1',t:'thr',i:0}); CT.push({id:'THRUST LEVERS|THR LVR 2',t:'thr',i:1});
  act('THRUST LEVERS|A/THR DISC 1',()=>F.fcu(M,'athrInst')); act('THRUST LEVERS|A/THR DISC 2',()=>F.fcu(M,'athrInst'));
  CT.push({id:'SPEED BRAKE|SPEED BRAKE LEVER',t:'lever',kind:'spd'});
  CT.push({id:'FLAPS|FLAPS LEVER',t:'lever',kind:'flaps'});
  CT.push({id:'PARKING BRK|PARKING BRAKE',t:'lever',kind:'park'});
  CT.push({id:'RUD TRIM|RUD TRIM',t:'knob',turn:d=>{ A.sw.rudTrim=clamp(+(A.sw.rudTrim+d*0.1).toFixed(1),-20,20); },push:()=>{},pull:()=>{},tip:()=>'Rudder trim'});
  act('RUD TRIM|RUD TRIM RESET',()=>{ A.sw.rudTrim=0; });
  CT.push({id:'RUD TRIM|RUD TRIM IND',t:'seg',txt:()=>A.dc?(A.sw.rudTrim===0?' 0.0':(A.sw.rudTrim<0?'L':'R')+Math.abs(A.sw.rudTrim).toFixed(1)):''});
  radioDefs();
  miscDefs();
  // ---- MCDU keys (both) ----
  mcduKeys(0); mcduKeys(1);
  // ---- side consoles: sidestick (drag) ----
  CT.push({id:'CPT SIDE CONSOLE|SIDESTICK CPT',t:'stick'}); CT.push({id:'F/O SIDE CONSOLE|SIDESTICK F/O',t:'stick'});
  CT.push({id:'CPT SIDE CONSOLE|TILLER CPT',t:'tiller'}); CT.push({id:'F/O SIDE CONSOLE|TILLER F/O',t:'tiller'});
}

/* ---- everything else on the flight deck: maintenance panel, ELT, lights, calls, EVAC, recorders, clock, switching,
   display brightness and transfer, trim wheels, cockpit door, gravity gear extension. State is kept with the aircraft (A.misc). ---- */
function misc(){ return A.misc||(A.misc={brt:{pfd:[1,1],nd:[1,1],ewd:1,sd:1},xfr:[0,0],ecamNd:1,attHdg:1,airData:1,eisDmc:1,audio:1,spk:[1,1],lt:{},
  chrono:[0,1].map(()=>({on:0,run:0,t0:0,acc:0})),clock:{chr:{on:0,run:0,t0:0,acc:0},et:{on:0,run:0,t0:0,acc:0},etSw:1,date:0,src:0},
  grav:0,evac:0,horn:1,evacSw:0,emerCall:0,elt:0,aftIsol:1,doorVid:1,doorT:0,dl:{on:0,i:0,sel:-1}}); }
function miscDefs(){
  const m=misc, R=(c,t)=>{ c.say=t; };
  const btn=(id,txt,fn,o)=>{ const c=Object.assign({id,t:'act',on:()=>{ const r=fn&&fn(); R(c,r||txt); },info:()=>txt},o||{}); CT.push(c); return c; };
  const lamp=(id,up,dn,txt)=>CT.push({id,t:'ann',up,dn,info:()=>txt});
  /* a rotary light or volume control: scroll / drag to set, click = full or off */
  const dial=(id,name,get,set,o)=>{ const c={id,t:'knob',ang:()=>-135+270*get(),turn:d=>set(clamp(+(get()+Math.sign(d)*(Math.abs(d)>=10?0.5:0.1)).toFixed(2),0,1)),pull:()=>set(get()>=1?0:1),push:()=>set(get()>0?0:1),
    tip:()=>name+': '+(get()<=0?'OFF':get()>=1?(o&&o.max||'BRT'):Math.round(get()*100)+' %')}; CT.push(c); };
  const lt=(id,k,name,def,o)=>dial(id,name,()=>{ const v=m().lt[k]; return v==null?def:v; },v=>{ m().lt[k]=v; },o);
  const pbL=(id,k,up,dn,txt,o)=>CT.push(Object.assign({id,t:'pb',k,up,dn,info:()=>txt()},o||{}));
  // ---- maintenance panel (aft overhead) ----
  btn('MAINTENANCE|CVR HEADSET','CVR headset jack: listen to the cockpit voice recorder during its test');
  pbL('MAINTENANCE|OXY TMR RESET',null,['FAULT','a',()=>false],['ON','w',()=>false],()=>'Oxygen timer reset: re-arms the passenger mask door latches after a deployment (maintenance)',{on:()=>{ if(A.sw.paxOxy){ A.sw.paxOxy=0; say('Passenger oxygen system reset'); } }});
  pbL('MAINTENANCE|SVCE INT OVRD','svceInt',null,['ON','w',()=>!!S_('svceInt')],()=>'Service interphone override '+(S_('svceInt')?'ON: the ground jacks are live with the gear up':'OFF'));
  pbL('MAINTENANCE|AVNCS COMPT LT','avLt',null,['ON','w',()=>!!S_('avLt')],()=>'Avionics compartment light '+(S_('avLt')?'ON':'AUTO (on with the compartment door open)'));
  pbL('MAINTENANCE|BLUE PUMP OVRD','blueOvrd',null,['ON','w',()=>!!S_('blueOvrd')],()=>'Blue pump override '+(S_('blueOvrd')?'ON: the blue electric pump runs on the ground with the engines stopped':'OFF'),{guard:true});
  for(const x of ['G','B','Y']) pbL('MAINTENANCE|LEAK MEAS '+x,'leak'+x,null,['OFF','w',()=>!!S_('leak'+x)],()=>'Leak measurement valve '+({G:'green',B:'blue',Y:'yellow'})[x]+': '+(S_('leak'+x)?'OFF (closed, for a ground leak check)':'open'),{guard:true});
  for(const n of [1,2]) pbL('MAINTENANCE|FADEC GND PWR '+n,'fadecG'+n,null,['ON','w',()=>!!S_('fadecG'+n)],()=>'FADEC '+n+' ground power '+(S_('fadecG'+n)?'ON: FADEC powered with the engine stopped (maintenance)':'OFF'),{guard:true});
  pbL('MAINTENANCE|APU AUTO EXTING TEST','apuExT',null,['ON','w',()=>!!S_('apuExT')],()=>'APU auto extinguishing test '+(S_('apuExT')?'ON: the ground circuit is being tested, press RESET after':'OFF'));
  btn('MAINTENANCE|APU AUTO EXTING RESET','APU auto extinguishing: test circuit reset',()=>{ A.sw.apuExT=0; });
  // ---- ELT ----
  CT.push({id:'ELT|ELT',t:'tog',k:null,vals:[0,1],lab:['ARMED','ON: transmitting on 121.5 and 406 MHz'],get:()=>m().elt,set:v=>{ m().elt=v; if(v) say('ELT ON: emergency locator transmitting','warn'); }});
  btn('ELT|ELT TEST/RESET','ELT test / reset',()=>{ if(m().elt){ m().elt=0; return 'ELT reset: back to ARMED'; } return 'ELT self-test: OK'; });
  // ---- lights and loudspeakers ----
  lt('READING LT L|READING LT L','readL','Reading light, captain',0); lt('READING LT R|READING LT R','readR','Reading light, first officer',0);
  lt('INT LT|OVHD INTEG LT','ovhdInteg','Overhead panel integral lighting',0.6);
  lt('GLARESHIELD LT|GLARESHIELD INTEG LT','glInteg','Glareshield integral lighting',0.6); lt('GLARESHIELD LT|FCU DISPLAY BRT','fcuBrt','FCU display brightness',1);
  lt('TABLE LT CPT|TABLE LT CPT','tblC','Table light, captain',0); lt('TABLE LT F/O|TABLE LT F/O','tblF','Table light, first officer',0);
  lt('FLOOD / INTEG LT|FLOOD LT MAIN PNL','fldMain','Flood light, main panel',0); lt('FLOOD / INTEG LT|INTEG LT MAIN PNL & PED','intMain','Integral lighting, main panel and pedestal',0.6);
  lt('FLOOD LT PED / AIDS / DFDR|FLOOD LT PED','fldPed','Flood light, pedestal',0);
  ['CPT','F/O'].forEach((sd,i)=>{ const who=i?'first officer':'captain';
    dial((i?'F/O':'CPT')+' LIGHTING|PFD BRT '+sd,'PFD brightness, '+who,()=>m().brt.pfd[i],v=>{ m().brt.pfd[i]=v; });
    dial((i?'F/O':'CPT')+' LIGHTING|ND BRT '+sd,'ND brightness, '+who,()=>m().brt.nd[i],v=>{ m().brt.nd[i]=v; });
    dial((i?'F/O':'CPT')+' LIGHTING|LOUDSPEAKER '+sd,'Loudspeaker, '+who,()=>m().spk[i],v=>{ m().spk[i]=v; },{max:'MAX'});
    btn((i?'F/O':'CPT')+' LIGHTING|PFD/ND XFR '+sd,'PFD / ND transfer',()=>{ m().xfr[i]=m().xfr[i]?0:1; for(const d of DISP) d.t=99; return 'PFD / ND transfer, '+who+': '+(m().xfr[i]?'the two displays have changed places':'normal'); });
    CT.push({id:(i?'F/O':'CPT')+' LIGHTING|CONSOLE/FLOOR LT '+sd,t:'tog',k:null,vals:[2,1,0],lab:['BRT','DIM','OFF'],get:()=>{ const v=m().lt['con'+i]; return v==null?0:v; },set:v=>{ m().lt['con'+i]=v; }});
    /* glareshield: chrono (runs on the ND), sidestick priority lights, ATC MSG */
    btn((i?'F/O':'CPT')+' GLARESHIELD|CHRONO '+sd,'Chrono: start, stop, clear (shown on the ND)',()=>{ const w=m().chrono[i]; if(!w.on){ w.on=1; w.run=1; w.t0=UI.t; w.acc=0; return 'Chrono started (lower left of the ND)'; } if(w.run){ w.acc=swT(w); w.run=0; return 'Chrono stopped at '+mmss(w.acc); } w.on=0; return 'Chrono cleared'; });
    lamp((i?'F/O':'CPT')+' GLARESHIELD|SIDE STICK PRIORITY '+sd,[i?'▶':'◀','r',()=>false],[i?'F/O':'CAPT','g',()=>false],'Sidestick priority lights: red arrow = the other stick has taken priority, green = this side has priority. One pilot here, so they stay dark.');
    lamp('ATC MSG '+sd+'|ATC MSG '+sd,['ATC','a',()=>false],['MSG','a',()=>false],'ATC MSG: flashes when a datalink message from ATC arrives. No datalink ATC in the trainer yet.');
    pbL('TERR ON ND '+sd+'|TERR ON ND '+sd,'terr'+i,null,['ON','g',()=>!!S_('terr'+i)],()=>'Terrain on ND, '+who+': '+(S_('terr'+i)?'ON':'OFF')+' (no terrain picture in the trainer yet)');
    btn('WIPER '+sd+'|RAIN RPLNT '+sd,'Rain repellent',()=>M.gnd&&!A.eng[0].run&&!A.eng[1].run?'Rain repellent: inhibited on the ground with the engines stopped':'Rain repellent: one measured application on the '+who+"'s windshield");
  });
  CT.push({id:'ECAM CONTROL|UPPER DISPLAY',t:'knob',ang:()=>-135+270*m().brt.ewd,turn:d=>{ m().brt.ewd=clamp(+(m().brt.ewd+Math.sign(d)*0.1).toFixed(2),0,1); },pull:()=>{ m().brt.ewd=m().brt.ewd>=1?0:1; },push:()=>{ m().brt.ewd=m().brt.ewd>0?0:1; },tip:()=>'Upper ECAM display: '+(m().brt.ewd<=0?'OFF, the E/WD moves to the lower display':Math.round(m().brt.ewd*100)+' %')});
  dial('ECAM CONTROL|LOWER DISPLAY','Lower ECAM display',()=>m().brt.sd,v=>{ m().brt.sd=v; });
  // ---- switching panel ----
  const sw3=(id,k,what)=>CT.push({id:'SWITCHING|'+id,t:'selF',pos:['CAPT 3','NORM','F/O 3'],ang:[-38,0,38],get:()=>m()[k],set:v=>{ m()[k]=v; for(const d of DISP) d.t=99; },info:()=>id+': '+['CAPT 3','NORM','F/O 3'][m()[k]]+'  ·  '+what});
  sw3('ATT HDG','attHdg','IR 3 replaces IR 1 (captain) or IR 2 (first officer)'); sw3('AIR DATA','airData','ADR 3 replaces ADR 1 (captain) or ADR 2 (first officer)'); sw3('EIS DMC','eisDmc','DMC 3 drives the displays of that side');
  CT.push({id:'SWITCHING|ECAM/ND XFR',t:'selF',pos:['CAPT','NORM','F/O'],ang:[-38,0,38],get:()=>m().ecamNd,set:v=>{ m().ecamNd=v; for(const d of DISP) d.t=99; },info:()=>'ECAM/ND XFR: '+['CAPT: the system display is on the captain\'s ND','NORM','F/O: the system display is on the first officer\'s ND'][m().ecamNd]});
  CT.push({id:'PEDESTAL LT / AUDIO SWITCHING|AUDIO SWITCHING',t:'selF',pos:['CAPT 3','NORM','F/O 3'],ang:[-38,0,38],get:()=>m().audio,set:v=>{ m().audio=v; },info:()=>'Audio switching: '+['CAPT 3: the captain uses the third audio panel','NORM','F/O 3: the first officer uses the third audio panel'][m().audio]});
  lamp('PEDESTAL LT / AUDIO SWITCHING|TOILET',['OCCPD','g',()=>false],null,'Toilet occupied light (forward lavatory)');
  lamp('PA / DOOR VIDEO|PA',['IN USE','g',()=>com().acp.some(q=>q.tx==='PA')],null,'PA in use: lit while a passenger address is keyed on an audio panel');
  pbL('PA / DOOR VIDEO|COCKPIT DOOR VIDEO',null,null,['OFF','w',()=>!m().doorVid],()=>'Cockpit door video: '+(m().doorVid?'ON':'OFF'),{on:()=>{ m().doorVid=m().doorVid?0:1; }});
  // ---- data loading selector ----
  const DL=['FMGC 1','FMGC 2','ATSU','EGPWS','SDAC 1','DMC 1'], dl=()=>m().dl;
  CT.push({id:'DATA LOADING SELECTOR|DATA LOADER DISPLAY',t:'seg',txt:()=>A.dc&&dl().on?(dl().sel===dl().i?'*':'')+DL[dl().i]:''});
  CT.push({id:'DATA LOADING SELECTOR|DATA LOADER ON/OFF',t:'tog',k:null,vals:[1,0],lab:['ON','OFF'],get:()=>dl().on,set:v=>{ dl().on=v; dl().sel=-1; }});
  for(const [k,d] of [['NEXT',1],['PREV',-1]]) btn('DATA LOADING SELECTOR|DATA LOADER '+k,'Data loader: '+k.toLowerCase()+' system',()=>{ if(!dl().on) return 'Data loader is OFF'; dl().i=(dl().i+d+DL.length)%DL.length; return 'Data loader: '+DL[dl().i]; });
  btn('DATA LOADING SELECTOR|DATA LOADER SEL','Data loader: select the system shown',()=>{ if(!dl().on) return 'Data loader is OFF'; dl().sel=dl().sel===dl().i?-1:dl().i; return dl().sel<0?'Data loader: selection cancelled':DL[dl().i]+' connected to the data loader (ground use only)'; });
  // ---- EVAC, emergency generator test, cargo, recorders, calls ----
  pbL('EVAC|EVAC COMMAND',null,['EVAC','r',()=>!!m().evac&&UI.t%1<0.5],['ON','w',()=>!!m().evac],()=>'EVAC command: '+(m().evac?'ON, evacuation signal in the cabin'+(m().horn?' and cockpit horn':''):'OFF'),{guard:true,on:()=>{ m().evac=m().evac?0:1; m().horn=1; if(m().evac){ say('EVAC command ON','warn'); snd('cav'); } }});
  btn('EVAC|HORN SHUT OFF','EVAC horn shut off',()=>{ m().horn=0; return m().evac?'Cockpit EVAC horn silenced':'EVAC horn shut off (no evacuation signal active)'; });
  CT.push({id:'EVAC|CAPT & PURS',t:'tog',k:null,vals:[0,1],lab:['CAPT & PURS: the cabin can also start the signal','CAPT: only the cockpit can start the signal'],get:()=>m().evacSw,set:v=>{ m().evacSw=v; }});
  mom('EMER ELEC PWR|EMER GEN TEST',null,null,null,{guard:true,down:()=>say('EMER GEN TEST: held on the ground, the emergency generator is checked on blue hydraulic pressure'),info:()=>'Emergency generator test (guarded, ground check)'});
  pbL('CARGO VENT|AFT ISOL VALVE',null,['FAULT','a',()=>false],['OFF','w',()=>!m().aftIsol],()=>'Aft cargo isolation valves: '+(m().aftIsol?'open (ventilation on)':'OFF: valves closed, extraction fan stopped'),{on:()=>{ m().aftIsol=m().aftIsol?0:1; }});
  pbL('RCDR|RCDR GND CTL','rcdrGnd',null,['ON','b',()=>!!S_('rcdrGnd')],()=>'Recorder ground control: '+(S_('rcdrGnd')?'ON, CVR and DFDR run on the ground':'AUTO (they run from the first engine start)'));
  btn('RCDR|CVR ERASE','CVR erase',()=>M.gnd&&A.sw.park?'CVR erased':'CVR ERASE works only on the ground with the parking brake on');
  btn('RCDR|CVR TEST','CVR test',()=>{ if(!(S_('rcdrGnd')||A.eng[0].run||A.eng[1].run)) return 'CVR TEST: set RCDR GND CTL to ON first'; if(!A.sw.park) return 'CVR TEST: parking brake must be on'; snd('chime'); return 'CVR test: tone heard, recorder OK'; });
  mom('CARGO SMOKE|FWD DISCH','cgoDF',null,null,{guard:true,latch:true,down:()=>say('Forward cargo: extinguishing agent discharged'),info:()=>'Forward cargo agent discharge (guarded)'+(S_('cgoDF')?': discharged':'')});
  mom('CARGO SMOKE|AFT DISCH','cgoDA',null,null,{guard:true,latch:true,down:()=>say('Aft cargo: extinguishing agent discharged'),info:()=>'Aft cargo agent discharge (guarded)'+(S_('cgoDA')?': discharged':'')});
  for(const [k,t] of [['MECH','the ground mechanic (horn at the nose gear)'],['ALL','all cabin stations'],['FWD','the forward cabin station'],['AFT','the aft cabin station']]) btn('CALLS|'+k,'Call '+t,()=>{ snd('chime'); return 'Calling '+t; });
  pbL('CALLS|EMER',null,['CALL','a',()=>!!m().emerCall&&UI.t%1<0.5],['ON','w',()=>!!m().emerCall],()=>'Emergency call to the cabin: '+(m().emerCall?'ON':'OFF'),{guard:true,on:()=>{ m().emerCall=m().emerCall?0:1; if(m().emerCall){ snd('chime'); say('EMER CALL: all cabin stations'); } }});
  CT.push({id:'CABIN PRESS|MAN V/S CTL',t:'tog',k:'manVs',vals:[1,0,-1],lab:['UP: outflow valve opens, cabin climbs','neutral','DN: outflow valve closes, cabin descends'],get:()=>A.sw.manVs||0,set:v=>{ A.sw.manVs=v; if(v&&A.sw.pressMode) say('MAN V/S CTL works with MODE SEL in MAN'); }});
  // ---- clock ----
  const ck=()=>m().clock, p2=n=>String(n).padStart(2,'0');
  CT.push({id:'CLOCK|CHR DISPLAY',t:'seg',rect:[587.6,956,20,7.6],txt:()=>A.dc&&ck().chr.on?mmss(swT(ck().chr)):''});
  CT.push({id:'CLOCK|UTC DISPLAY',t:'seg',rect:[583.2,968,29.2,7.6],txt:()=>{ if(!A.dc) return ''; const d=new Date(); return ck().date?p2(d.getUTCDate())+' '+p2(d.getUTCMonth()+1)+' '+p2(d.getUTCFullYear()%100):p2(d.getUTCHours())+':'+p2(d.getUTCMinutes())+':'+p2(d.getUTCSeconds()); }});
  CT.push({id:'CLOCK|ET DISPLAY',t:'seg',rect:[587.6,980,20,8],txt:()=>{ if(!A.dc||!ck().et.on) return ''; const t=Math.floor(swT(ck().et)/60); return p2(Math.floor(t/60)%100)+':'+p2(t%60); }});
  btn('CLOCK|CLOCK CHR','Chronometer: start / stop',()=>{ const w=ck().chr; if(!w.on){ w.on=1; w.run=1; w.t0=UI.t; w.acc=0; return 'Chronometer started'; } if(w.run){ w.acc=swT(w); w.run=0; return 'Chronometer stopped at '+mmss(w.acc); } w.run=1; w.t0=UI.t; return 'Chronometer running again'; });
  btn('CLOCK|CLOCK RST','Chronometer reset',()=>{ const w=ck().chr; w.on=0; w.run=0; w.acc=0; return 'Chronometer reset'; });
  btn('CLOCK|CLOCK DATE/SET','Date / time',()=>{ ck().date=ck().date?0:1; return ck().date?'Date shown (day, month, year)':'UTC time shown'; });
  CT.push({id:'CLOCK|CLOCK UTC SEL',t:'tog',k:null,vals:[0,1,2],lab:['GPS: time from the GPS','INT: internal clock','SET: time is set with the DATE knob'],get:()=>ck().src,set:v=>{ ck().src=v; }});
  CT.push({id:'CLOCK|CLOCK ET SEL',t:'tog',k:null,vals:[0,1,2],lab:['RUN: elapsed time counting','STP: elapsed time stopped','RST: elapsed time reset'],get:()=>ck().etSw,set:v=>{ const w=ck().et;
    if(v===0){ if(!w.run){ w.on=1; w.run=1; w.t0=UI.t; } ck().etSw=0; } else { if(w.run){ w.acc=swT(w); w.run=0; } if(v===2){ w.on=0; w.acc=0; } ck().etSw=1; } }});
  // ---- pedestal: AIDS, DFDR, printer, cockpit door, brake gauge, trim wheels, gravity extension ----
  btn('FLOOD LT PED / AIDS / DFDR|AIDS PRINT','AIDS print',()=>'AIDS: report of the present parameters sent to the printer');
  btn('FLOOD LT PED / AIDS / DFDR|DFDR EVENT','DFDR event',()=>'Event mark set on the flight data recorder');
  btn('PRINTER|PRINTER','Printer (AIDS reports and datalink messages)',()=>'Printer: nothing waiting to be printed');
  const door=()=>UI.t<m().doorT;
  lamp('COCKPIT DOOR|DOOR OPEN/FAULT',['OPEN','w',()=>door()],['FAULT','a',()=>false],'Cockpit door: OPEN is lit while the door is unlocked');
  CT.push({id:'COCKPIT DOOR|DOOR LOCK',t:'tog',k:null,vals:[2,1,0],lab:['UNLOCK','NORM','LOCK'],get:()=>1,set:function(v){ if(v===2){ m().doorT=UI.t+20; this.say='Cockpit door UNLOCK: door released for 20 s'; } else if(v===0){ m().doorT=0; this.say='Cockpit door LOCK: door locked, the cabin keypad is inhibited'; } }});
  btn('COCKPIT DOOR|DOOR VIDEO','Cockpit door video',()=>m().doorVid?'Door camera picture shown on the lower ECAM display in the aircraft (no camera in the trainer)':'Cockpit door video is OFF (overhead panel)');
  CT.push({id:'BRAKE PRESS|BRAKE PRESS',t:'ann',up:null,dn:null,info:()=>{ const pk=A.sw.park&&A.brk.acc>500?Math.min(2100,Math.round(A.brk.acc/100)*100):0, al=!A.sw.park&&M.brkAltn&&M.brkPsi, pl=al?M.brkPsi[0]:pk, pr=al?M.brkPsi[1]:pk; return 'Accumulator '+Math.round(A.brk.acc/100)*100+' psi  ·  brakes L '+pl+' / R '+pr+' psi (yellow system: parking and alternate braking'+(M.brkAltn?'; alternate braking without anti-skid now, about 1,000 psi at most':'')+')'; }});
  for(const sd of ['L','R']){ const mv=d=>{ if(!M.gnd) return; M.ctl.ths=clamp(+((M.ctl.ths||0)+d).toFixed(2),-4,13.5); };
    CT.push({id:'THRUST LEVERS|PITCH TRIM WHEEL '+sd,t:'knob',turn:d=>mv(d*0.1),pull:()=>mv(-0.5),push:()=>mv(0.5),
      tip:()=>{ const t=M.gnd?(M.ctl.ths||0):(M.ths||0); return 'Pitch trim '+(t>=0?'UP ':'DN ')+Math.abs(t).toFixed(1)+'°'+(M.gnd?'  ·  scroll or drag, click top = nose down, bottom = nose up':'  ·  automatic in flight (normal law), the wheel follows'); }}); }
  btn('GRAVITY GEAR EXTN|GRAVITY GEAR EXTN','Gravity gear extension: three turns clockwise',()=>{ const x=m(); if(x.grav>=3){ x.grav=0; return 'Gravity extension handle stowed: the gear follows the lever again'; } x.grav++; if(x.grav<3) return 'Gravity gear extension: turn '+x.grav+' of 3';
    say('Gravity extension: gear doors and uplocks released, gear falls and locks down'); return 'Gravity gear extension: 3 of 3, the gear free-falls (no nose wheel steering, doors stay open)'; });
}
/* ---- radios, audio, transponder / TCAS and weather radar (pedestal, and the third audio panel on the overhead).
   There is no ATC to talk to yet: the panels work as in the aircraft (tuning, transfer, transmit and reception selection,
   squawk entry), and the state is kept with the aircraft (A.com), so a restart gives the defaults back. ---- */
const COMK=['VHF 1','VHF 2','VHF 3','HF 1','HF 2'], NAVK=['VOR','ILS','MLS','ADF'];
function com(){ return A.com||(A.com={
  f:{'VHF 1':[118.7,121.5],'VHF 2':[121.5,124.35],'VHF 3':['DATA',136.975],'HF 1':[8.891,5.616],'HF 2':[5.616,8.891]}, am:{'HF 1':0,'HF 2':0},
  rmp:[0,1].map(i=>({on:1,view:i?'VHF 2':'VHF 1',nav:0,bfo:0,n:{VOR:{a:113.3,s:113.3,c:0,cm:0},ILS:{a:110.3,s:110.3,c:0,cm:0},MLS:{a:500,s:500,c:0,cm:0},ADF:{a:320,s:320,c:0,cm:0}}})),
  acp:[0,1,2].map(i=>({tx:i===1?'VHF 2':'VHF 1',ir:1,voice:0,rx:Object.fromEntries(['VHF 1','VHF 2','VHF 3','HF 1','HF 2','INT','CAB','PA','VOR 1','VOR 2','MKR','ILS','MLS','ADF 1','ADF 2'].map(k=>[k,[(k==='VHF 1'||k==='VHF 2'||k==='INT')?1:0,0.6]]))})),
  wx:{gain:0,tilt:0,multi:1,gcs:1,sys:0,pws:1,mode:0}, atc:{sys:1,thrt:0,abv:1,ident:0,ed:0}}); }
const fq=(k,v)=>typeof v==='string'?v:k.startsWith('HF')?v.toFixed(3).padStart(6,' '):k==='ADF'?v.toFixed(1):k==='MLS'?String(Math.round(v)):k==='VOR'||k==='ILS'?v.toFixed(2):v.toFixed(3);
/* VHF: 8.33 kHz channel names (.000 .005 .010 .015 in each 25 kHz block), 118.000 to 136.990 */
function stepF(k,v,d,big){ if(typeof v==='string') v=k==='VHF 3'?118:0; const sg=Math.sign(d); let n=Math.abs(d);
  if(k.startsWith('VHF')){ let q=Math.round(v*1000); if(big) q+=sg*1000*n; else while(n-->0){ q+=sg*5; if(((q%25)+25)%25===20) q+=sg*5; }
    const lo=118000, hi=136990, span=hi-lo+10; q=lo+((((q-lo)%span)+span)%span); if(((q%25)+25)%25===20) q-=5; return q/1000; }
  if(k.startsWith('HF')){ let q=Math.round(v*1000)+sg*n*(big?100:1); q=Math.max(2800,Math.min(23999,q)); return q/1000; }
  if(k==='VOR'||k==='ILS'){ let q=Math.round(v*100)+sg*n*(big?100:5); const lo=10800, hi=k==='ILS'?11195:11795, span=hi-lo+5; q=lo+((((q-lo)%span)+span)%span); return q/100; }
  if(k==='ADF'){ let q=Math.round(v*2)+sg*n*(big?200:1); q=Math.max(380,Math.min(3500,q)); return q/2; }
  return Math.max(500,Math.min(699,Math.round(v)+sg*n*(big?10:1))); }
function parseF(k,str){ const v=parseFloat(String(str).replace(',','.')); if(!isFinite(v)) return null;
  if(k.startsWith('VHF')){ if(v<118||v>136.99) return null; let q=Math.round(v*1000/5)*5; if(((q%25)+25)%25===20) q+=5; return Math.min(136990,q)/1000; }
  if(k.startsWith('HF')) return v>=2.8&&v<=23.999?Math.round(v*1000)/1000:null;
  if(k==='VOR') return v>=108&&v<=117.95?Math.round(v*20)/20:null; if(k==='ILS') return v>=108&&v<=111.95?Math.round(v*20)/20:null;
  if(k==='ADF') return v>=190&&v<=1750?Math.round(v*2)/2:null; return v>=500&&v<=699?Math.round(v):null; }
function radioDefs(){
  const T2=(c,t)=>{ c.say=t; }; /* shown by tipText() right after the press */
  const C=com, lit=i=>A.dc&&C().rmp[i].on;
  for(const i of [0,1]){ const P='RMP '+(i+1)+'|', sf=i?' F/O':'', R=()=>C().rmp[i], isNav=()=>NAVK.includes(R().view), slot=()=>isNav()?R().n[R().view]:null;
    const act_=()=>{ const r=R(), n=slot(); return n?fq(r.view,n.a):fq(r.view,C().f[r.view][0]); };
    const sby=()=>{ const r=R(), n=slot(); return n?(n.cm&&r.view!=='ADF'&&r.view!=='MLS'?'C-'+String(Math.round(n.c)).padStart(3,'0'):fq(r.view,n.s)):fq(r.view,C().f[r.view][1]); };
    CT.push({id:P+'RMP '+(i+1)+' ACTIVE',t:'seg',txt:()=>lit(i)?act_():''});
    CT.push({id:P+'RMP '+(i+1)+' STBY/CRS',t:'seg',txt:()=>lit(i)?sby():''});
    const turnK=(d)=>{ if(!lit(i)) return; const r=R(), n=slot(), big=Math.abs(d)>=10, dd=big?Math.round(d/10):d;
      if(n){ if(n.cm&&r.view!=='ADF'&&r.view!=='MLS') n.c=(((Math.round(n.c)+dd*(big?10:1))%360)+360)%360; else n.s=stepF(r.view,n.s,dd,big); }
      else { const f=C().f[r.view]; f[1]=stepF(r.view,f[1],dd,big); } };
    CT.push({id:P+'RMP '+(i+1)+' FREQ',t:'knob',ang:()=>0,turn:turnK,pull:()=>turnK(10),push:()=>turnK(-10),
      tip:()=>lit(i)?R().view+' standby '+sby()+'  ·  scroll or drag = small steps, Shift or click top / bottom = big steps, click the window to type':'RMP '+(i+1)+' is off'});
    const xfer={id:P+'XFER'+sf,t:'act',on:()=>{ if(!lit(i)) return; const r=R(), n=slot();
      if(n){ if(n.cm){ n.cm=0; } else { n.a=n.s; n.cm=(r.view==='VOR'||r.view==='ILS')?1:0; } T2(xfer,r.view+' active '+fq(r.view,n.a)+(n.cm?'  ·  now set the course':'')); }
      else { const f=C().f[r.view]; f.reverse(); T2(xfer,r.view+' active '+fq(r.view,f[0])); } }}; CT.push(xfer);
    /* the standby window: click to type a frequency (the aircraft has no keypad here; this is a trainer shortcut) */
    const wr=RECT[P+'RMP '+(i+1)+' STBY/CRS']; if(wr) CT.push({id:P+'TYPE STBY'+sf,t:'act',rect:[wr[1],wr[2],wr[3],wr[4]],on:()=>{ if(!lit(i)) return; const r=R(), n=slot();
      const s0=window.prompt(r.view+' standby frequency'+(r.view.startsWith('HF')?' (MHz, 2.800 to 23.999)':r.view.startsWith('VHF')?' (MHz, 118.000 to 136.990)':r.view==='ADF'?' (kHz, 190 to 1750)':' (MHz)'),''); if(s0==null||s0==='') return;
      const v=parseF(r.view,s0); if(v==null){ say('Not a valid '+r.view+' frequency: '+s0,'warn'); return; } if(n){ n.s=v; n.cm=0; } else C().f[r.view][1]=v; say(r.view+' standby '+fq(r.view,v)); }});
    for(const k of COMK){ const c={id:P+k+sf,t:'bar',lit:()=>lit(i)&&R().view===k,on:()=>{ if(!lit(i)) return; R().view=k; T2(c,k+': active '+fq(k,C().f[k][0])+', standby '+fq(k,C().f[k][1])); }}; CT.push(c); }
    const am={id:P+'AM'+sf,t:'bar',lit:()=>lit(i)&&R().view.startsWith('HF')&&!!C().am[R().view],on:()=>{ if(!lit(i)) return; const k=R().view; if(!k.startsWith('HF')){ T2(am,'AM: select HF 1 or HF 2 first'); return; } C().am[k]=C().am[k]?0:1; T2(am,k+' AM '+(C().am[k]?'ON':'OFF')); }}; CT.push(am);
    const nav={id:P+'NAV'+sf,t:'bar',lit:()=>lit(i)&&!!R().nav,on:()=>{ if(!lit(i)) return; const r=R(); r.nav=r.nav?0:1; if(!r.nav&&NAVK.includes(r.view)) r.view=i?'VHF 2':'VHF 1'; T2(nav,'Standby NAV '+(r.nav?'ON: tune VOR, ILS or ADF here (backup when both FMGCs are lost)':'OFF')); }}; CT.push(nav);
    for(const k of NAVK){ const c={id:P+k+sf,t:'bar',lit:()=>lit(i)&&R().view===k,on:()=>{ if(!lit(i)) return; const r=R(); if(!r.nav){ T2(c,k+': switch NAV on first'); return; } r.view=k; r.n[k].cm=0; T2(c,k+': active '+fq(k,r.n[k].a)+', standby '+fq(k,r.n[k].s)); }}; CT.push(c); }
    const bfo={id:P+'BFO'+sf,t:'bar',lit:()=>lit(i)&&!!R().bfo,on:()=>{ if(!lit(i)) return; const r=R(); if(r.view!=='ADF'){ T2(bfo,'BFO: select ADF first'); return; } r.bfo=r.bfo?0:1; T2(bfo,'BFO '+(r.bfo?'ON':'OFF')); }}; CT.push(bfo);
    CT.push({id:P+'RMP '+(i+1)+' ON/OFF',t:'tog',k:null,vals:[1,0],lab:['ON','OFF'],get:()=>R().on,set:v=>{ R().on=v; }});
  }
  /* audio control panels: captain, first officer, third (overhead) */
  ['',' F/O',' OVHD'].forEach((sf,i)=>{ const P='ACP '+(i+1)+'|', Q=()=>C().acp[i];
    for(const k of ['VHF 1','VHF 2','VHF 3','HF 1','HF 2','INT','CAB']){ const c={id:P+k+' TX'+sf,t:'bar',lit:()=>Q().tx===k,on:()=>{ const q=Q(); q.tx=q.tx===k?null:k; if(q.tx) q.rx[k][0]=1; T2(c,q.tx?'Transmit on '+k+(COMK.includes(k)?' ('+fq(k,C().f[k][0])+')':''):'No transmit channel selected'); }}; CT.push(c); }
    for(const k of ['VHF 1','VHF 2','VHF 3','HF 1','HF 2','INT','CAB','PA','VOR 1','VOR 2','MKR','ILS','MLS','ADF 1','ADF 2']){
      const tg=()=>{ const x=Q().rx[k]; x[0]=x[0]?0:1; };
      CT.push({id:P+k+' VOL'+sf,t:'knob',ang:()=>{ const x=Q().rx[k]; return x[0]?-135+270*x[1]:-150; },turn:d=>{ const x=Q().rx[k]; x[1]=clamp(+(x[1]+d*0.05).toFixed(2),0,1); if(d>0) x[0]=1; },pull:tg,push:tg,
        tip:()=>{ const x=Q().rx[k]; return k+' reception '+(x[0]?'ON, volume '+Math.round(x[1]*100)+' %':'OFF')+'  ·  click = on / off, scroll or drag = volume'; }}); }
    CT.push({id:P+'INT/RAD'+sf,t:'tog',k:null,vals:[2,1,0],lab:['INT','neutral','RAD'],get:()=>Q().ir,set:v=>{ Q().ir=v; }});
    const vo={id:P+'VOICE'+sf,t:'bar',lit:()=>!!Q().voice,on:()=>{ Q().voice=Q().voice?0:1; T2(vo,'VOICE '+(Q().voice?'ON: the idents of VOR and ADF are filtered out':'OFF')); }}; CT.push(vo);
    const rs={id:P+'RESET'+sf,t:'act',on:()=>{ T2(rs,'RESET: call lights cancelled'); }}; CT.push(rs);
    const pa={id:P+'PA TX'+sf,t:'bar',lit:()=>Q().tx==='PA',on:()=>{ const q=Q(); q.tx=q.tx==='PA'?null:'PA'; T2(pa,q.tx?'Passenger address: keyed while held in the aircraft':'PA released'); }}; CT.push(pa);
  });
  /* transponder and TCAS (the combined panel in this flight deck) */
  CT.push({id:'ATC / TCAS|XPDR CODE',t:'seg',txt:()=>A.dc?String(A.sw.xpdr||''):''});
  const md=['STBY','ALT RPTG OFF','XPNDR','TA ONLY','TA/RA'];
  CT.push({id:'ATC / TCAS|TCAS MODE',t:'selF',pos:md,ang:[-60,-30,0,30,60],get:()=>A.sw.atcMd!=null?A.sw.atcMd:(A.sw.tcas?A.sw.tcas+2:2),set:v=>{ A.sw.atcMd=v; A.sw.tcas=v>=3?v-2:0; A.sw.xpdrMd=v===0?0:2; }});
  CT.push({id:'ATC / TCAS|XPDR MODE',t:'tog',k:null,vals:[0,1],lab:['THRT','ALL'],get:()=>C().atc.thrt,set:v=>{ C().atc.thrt=v; }});
  CT.push({id:'ATC / TCAS|ATC 1/2',t:'tog',k:null,vals:[1,2],lab:['SYS 1','SYS 2'],get:()=>C().atc.sys,set:v=>{ C().atc.sys=v; }});
  CT.push({id:'ATC / TCAS|ALT RPTG',t:'tog',k:null,vals:[2,1,0],lab:['ABV','N','BLW'],get:()=>C().atc.abv,set:v=>{ C().atc.abv=v; }});
  CT.push({id:'ATC / TCAS|TCAS TRAFFIC',t:'ann',up:null,dn:['FAIL','a',()=>false]});
  const idn={id:'ATC / TCAS|IDENT',t:'act',on:()=>{ if(!A.dc) return; C().atc.ident=UI.t+18; T2(idn,(A.sw.atcMd===0?'IDENT: the transponder is in STBY':'IDENT: squawk '+A.sw.xpdr+' ident for 18 s')); }}; CT.push(idn);
  const kp=RECT['ATC / TCAS|XPDR KEYPAD']; if(kp){ const [,x0,y0,w,h]=kp, keys=['1','2','3','4','5','6','7','0','CLR'];
    keys.forEach((k,j)=>{ const c={id:'ATC / TCAS|KEY '+k,t:'act',rect:[x0+(j%3)*w/3+0.6,y0+Math.floor(j/3)*h/3+0.6,w/3-1.2,h/3-1.2],on:()=>{ if(!A.dc) return; const a=C().atc; let s=String(A.sw.xpdr||'');
      if(k==='CLR'){ s=s.slice(0,-1); a.ed=1; } else { if(!a.ed||s.length>=4) s=''; s+=k; a.ed=s.length<4?1:0; }
      A.sw.xpdr=s; T2(c,s.length===4?'Squawk '+s:'Squawk '+s.padEnd(4,'-')); }}; CT.push(c); }); }
  /* weather radar */
  const W=()=>C().wx;
  CT.push({id:'WX RADAR|GAIN',t:'knob',ang:()=>W().gain*11,turn:d=>{ W().gain=clamp(W().gain+Math.sign(d),-12,12); },pull:()=>{ W().gain=0; },push:()=>{ W().gain=0; },tip:()=>'Gain '+(W().gain===0?'CAL':(W().gain>0?'+':'')+W().gain)+'  ·  click = CAL'});
  CT.push({id:'WX RADAR|TILT',t:'knob',ang:()=>-W().tilt*8,turn:d=>{ W().tilt=clamp(+(W().tilt+Math.sign(d)*0.5).toFixed(1),-15,15); },pull:()=>{ W().tilt=0; },push:()=>{ W().tilt=0; },tip:()=>'Tilt '+(W().tilt===0?'0°':Math.abs(W().tilt)+'° '+(W().tilt>0?'UP':'DN'))+'  ·  click = 0°'});
  CT.push({id:'WX RADAR|WX MODE',t:'selF',pos:['WX','WX+T','TURB','MAP'],ang:[-75,-35,0,45],get:()=>W().mode,set:v=>{ W().mode=v; }});
  CT.push({id:'WX RADAR|MULTISCAN',t:'tog',k:null,vals:[0,1],lab:['MAN','AUTO'],horiz:true,get:()=>W().multi,set:v=>{ W().multi=v; }});
  CT.push({id:'WX RADAR|GCS',t:'tog',k:null,vals:[0,1],lab:['OFF','AUTO'],horiz:true,get:()=>W().gcs,set:v=>{ W().gcs=v; }});
  CT.push({id:'WX RADAR|WX SYS',t:'tog',k:null,vals:[2,0,1],lab:['2','OFF','1'],horiz:true,get:()=>W().sys,set:v=>{ W().sys=v; }});
  CT.push({id:'WX RADAR|PWS',t:'tog',k:null,vals:[0,1],lab:['OFF','AUTO'],horiz:true,get:()=>W().pws,set:v=>{ W().pws=v; }});
}
function autolandWarn(){ const a=M.ap, ra=M.ra/FT, n=M.nav; return !M.gnd&&ra<200&&(a.vert==='LAND'||a.vert==='FLARE')&&(!(a.ap1||a.ap2)||!!(n&&((!n.loc.valid&&ra>15)||(!n.gs.valid&&ra>100)))); }
function mcduKeys(side){
  const r=RECT[CDU_ID[side]]; if(!r) return; const x0=r[1], y0=r[2];
  const add=(k,x,y,w,h)=>CT.push({id:'MCDU '+(side+1)+'|'+k,t:'mkey',k,side,rect:[x0+x-(w||7)/2,y0+y-(h||5)/2,w||7,h||5]});
  [16.7,24,31.7,39.3,46.7,54.3].forEach((y,i)=>{ add('L'+(i+1),6,y,8,5); add('R'+(i+1),81,y,8,5); });
  ['DIR','PROG','PERF','INIT','DATA','',  'BRT'].forEach((k,i)=>{ if(k) add(k,[12.7,25,36,46.7,57.3,68.3,77.3][i],69.3,9,5.5); });
  ['F-PLN','RAD NAV','FUEL PRED','SEC F-PLN','ATC COMM','MCDU MENU','DIM'].forEach((k,i)=>add(k,[12.7,25,36,46.7,57.3,68.3,77.3][i],77.3,9,5.5));
  add('AIRPORT',12.7,85,9,5.5); add('←',12.7,92.5,8,5); add('↑',25,90,8,5); add('→',12.7,98.5,8,5); add('↓',25,97.7,8,5);
  'ABCDEFGHIJKLMNOPQRSTUVWXY'.split('').forEach((c,i)=>add(c,[39,48.3,56.7,65.7,74.7][i%5],[85,93.3,101.7,110,118.3][Math.floor(i/5)],7.5,6.5));
  ['Z','/','SP','OVFY','CLR'].forEach((c,i)=>add(c,[39,48.3,56.7,65.7,74.7][i],126.7,7.5,6.5));
  ['1','2','3','4','5','6','7','8','9','.','0','+/-'].forEach((c,i)=>add(c,[12.7,21,30][i%3],[106,114,121.7,129.3][Math.floor(i/3)],7.5,6.5));
}

/* ================= overlay (lit legends, knobs, switches) ================= */
const OV=[]; let ovl;
function buildOverlay(){
  ovl=$('ovl'); ovl.textContent='';
  for(const c of CT){
    const r=c.rect?['',...c.rect]:RECT[c.id]; if(!r){ continue; } c.r=[r[1],r[2],r[3],r[4]];
    let el=null;
    if(c.t==='pb'||c.t==='mom'||c.t==='ann'){ if(!c.up&&!c.dn) continue; el=document.createElement('div'); el.className='pb'+(c.cls?' '+c.cls:''); el.innerHTML='<i></i><i></i>';
      const [u,d]=el.children; if(c.up) u.textContent=c.up[0]; if(c.dn) d.textContent=c.dn[0]; if(c.up) u.classList.add(c.up[1]); if(c.dn) d.classList.add(c.dn[1]);
      if(c.cls&&c.cls.includes('big')){ el.style.gridTemplateRows='1fr'; u.remove(); } }
    else if(c.t==='key'){ el=document.createElement('div'); el.className='pb'; el.style.gridTemplateRows='1fr'; el.innerHTML='<i class="w"></i>'; el.firstChild.textContent=c.id.split('|')[1].replace(' L',''); el.firstChild.style.fontSize='2.1px'; }
    else if(c.t==='bar'){ el=document.createElement('div'); el.className='bar'; const [x,y,w,h]=c.r; Object.assign(el.style,{left:(x+w*0.28)+'px',top:(y+h*0.12)+'px',width:(w*0.44)+'px'}); ovl.appendChild(el); c.el=el; OV.push(c); continue; }
    else if(c.t==='sel'||c.t==='selF'||c.t==='knob'||c.t==='cont'){ if(c.t==='knob'&&!c.ang){ c.el=null; OV.push(c); continue; } el=document.createElement('div'); el.className='knb'; el.dataset.a='1';
      const [x,y,w,h]=c.r, s=Math.min(w,h)*0.78; Object.assign(el.style,{left:(x+w/2-s/2)+'px',top:(y+h/2-s/2)+'px',width:s+'px',height:s+'px'}); ovl.appendChild(el); c.el=el; OV.push(c); continue; }
    else if(c.t==='tog'){ el=document.createElement('div'); el.className='tog'; el.innerHTML='<b></b>'; }
    else if(c.t==='seg'){ el=document.createElement('div'); el.className='seg7'; const [x,y,w,h]=c.r; el.style.fontSize=(h*0.62)+'px'; }
    else if(c.t==='fcu'){ el=document.createElement('canvas'); el.className='fcuw'; c.cv=el; }
    else if(c.t==='gearInd'){ el=document.createElement('div'); el.className='seg7'; el.style.background='#08090a'; el.style.color='#2bff4a'; el.style.fontSize='3.6px'; el.style.textShadow='none'; }
    else if(c.t==='thr'||c.t==='lever'){ el=document.createElement('div'); el.className='seg7'; el.style.background='rgba(8,9,10,.82)'; el.style.color='#7fe8ff'; el.style.textShadow='none'; el.style.fontSize='3px'; el.style.borderRadius='1px'; }
    if(!el){ OV.push(c); continue; }
    const [x,y,w,h]=c.r;
    if(c.t==='thr'){ Object.assign(el.style,{left:(x+(c.i?w:-12))+'px',top:(y+h+1)+'px',width:'12px',height:'4.5px'}); }
    else if(c.t==='lever'&&c.lp){ Object.assign(el.style,{left:(x+c.lp[0])+'px',top:(y+c.lp[1])+'px',width:c.lp[2]+'px',height:'5px'}); }
    else if(c.t==='lever'&&c.kind==='gear'){ Object.assign(el.style,{left:(x-14)+'px',top:(y+h/2-2.5)+'px',width:'13px',height:'5px'}); }
    else if(c.t==='lever'&&c.kind==='flaps'){ Object.assign(el.style,{left:(x+w+1)+'px',top:(y+2)+'px',width:'16px',height:'5px'}); }
    else if(c.t==='lever'&&c.kind==='spd'){ Object.assign(el.style,{left:(x-17)+'px',top:(y+2)+'px',width:'16px',height:'5px'}); }
    else if(c.t==='lever'&&c.kind==='park'){ Object.assign(el.style,{left:(x+w*0.35)+'px',top:(y+h-6)+'px',width:(w*0.3)+'px',height:'5px'}); }
    else Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    ovl.appendChild(el); c.el=el; OV.push(c);
  }
  // display canvases
  DISP.forEach(d=>{ const r=d.rect||RECT[d.id]; if(!r) return; const [x,y,w,h]=d.rect?d.rect:[r[1],r[2],r[3],r[4]]; d.r=[x,y,w,h];
    const cv=document.createElement('canvas');
    if(D3){ const mob=(navigator.deviceMemory||8)<3; const px=d.k==='isis'?192:d.k==='mcdu'?(mob?256:384):(mob?320:448); cv.width=cv.height=px; d.px=px; }
    else { Object.assign(cv.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'}); $('world').insertBefore(cv,ovl); d.px=0; }
    d.cv=cv; d.g=cv.getContext('2d',{alpha:false}); d.t=0;
    if(!D3){ const gl=document.createElement('div'); gl.className='glass'; Object.assign(gl.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'}); $('world').insertBefore(gl,ovl); } });
  const gsy=CF?CF.gshade:887; if(!D3&&gsy){ const sh=document.createElement('div'); sh.className='gshade'; Object.assign(sh.style,{top:gsy+'px',height:'26px'}); $('world').insertBefore(sh,ovl); }
}
const lastSig=new Map();
/* ---- 3D: paint lit legends, switches and the FCU window into the panel textures (sheet units), only when something changed ---- */
const COL={a:'#ffae2a',w:'#f4f7ff',b:'#3fd8ff',g:'#3dff63',r:'#ff3a2a'};
let sig3='';
function stateSig(){ const test=A.sw.annLt===2&&A.dc; let s=test?'T':'';
  for(const c of OV){ switch(c.t){
    case 'pb': case 'mom': case 'ann': s+=(c.up&&A.dc&&(test||c.up[2]())?1:0)+''+(c.dn&&A.dc&&(test||c.dn[2]())?1:0); break;
    case 'key': s+=A.dc&&A.bus.dcEss&&(test||c.lit())?1:0; break; case 'bar': s+=A.dc&&(test||c.lit())?1:0; break;
    case 'sel': case 'cont': s+=A.sw[c.k]; break; case 'selF': s+=c.get(); break; case 'knob': s+=c.ang?c.ang():''; break;
    case 'tog': s+=c.get?c.get():A.sw[c.k]; break; case 'seg': s+='|'+c.txt(); break; case 'gearInd': s+=M.gear>0.99?'D':M.gear<0.01?'U':'T'; break;
    case 'thr': s+=thrTxt(c.i); break; case 'lever': s+=levTxt(c.kind,c); break; case 'fcu': s+=fcuVals().join('|')+M.ap.lat+M.ap.latArm+M.ap.spd.man+M.ap.alt.v; break; }
    s+=','; }
  return s; }
function paint3d(force){ if(!CK) return; if(CTL){ if(force) CK.repaint(paintPanel); CTL.tick(force); return; } const s=stateSig(); if(!force&&s===sig3) return; sig3=s; CK.repaint(paintPanel); }
function paintPanel(g,R){
  const inR=c=>c.r&&c.r[0]+c.r[2]>R[0]&&c.r[0]<R[0]+R[2]&&c.r[1]+c.r[3]>R[1]&&c.r[1]<R[1]+R[3];
  if(CTL) return; // the 3D controls draw everything themselves
  for(const c of OV){ if(inR(c)) paintOne(g,c); } }
function paintOne(g,c){
  const test=A.sw.annLt===2&&A.dc;
  const lit=(x,y,w,h,txt,col,fill)=>{ g.fillStyle=fill||'#0b0c0d'; g.fillRect(x+w*0.08,y+h*0.06,w*0.84,h*0.88); g.shadowColor=COL[col]; g.shadowBlur=1.6; g.fillStyle=COL[col]; const L=String(txt).split('\n'), n=L.length, mw=Math.max(...L.map(t=>t.length)); g.font='700 '+Math.min(h*0.62/n,w*1.7/Math.max(4,mw),w*0.30).toFixed(2)+'px Archivo,Arial'; g.textAlign='center'; g.textBaseline='middle'; const fh=Math.min(h*0.62/n,w*1.7/Math.max(4,mw),w*0.30)*1.08; L.forEach((t,i)=>g.fillText(t,x+w/2,y+h/2+0.1+(i-(n-1)/2)*fh)); g.shadowBlur=0; };
  { const [x,y,w,h]=c.r;
    switch(c.t){
      case 'pb': case 'mom': case 'ann': { if(!A.dc) break; const big=c.cls&&c.cls.includes('big'); const u=c.up&&(test||c.up[2]()), d=c.dn&&(test||c.dn[2]());
        if(big){ if(d) lit(x,y,w,h,c.dn[0],c.dn[1],'#c0140e'); break; } if(u) lit(x,y,w,h/2,c.up[0],c.up[1]); if(d) lit(x,y+h/2,w,h/2,c.dn[0],c.dn[1]); break; }
      case 'key': if(A.dc&&A.bus.dcEss&&(test||c.lit())) lit(x,y,w,h,c.id.split('|')[1].replace(' L',''),'w'); break;
      case 'bar': if(A.dc&&(test||c.lit())){ g.fillStyle=COL.g; g.shadowColor=COL.g; g.shadowBlur=1.5; g.fillRect(x+w*0.28,y+h*0.12,w*0.44,1.1); g.shadowBlur=0; } break;
      case 'sel': case 'selF': case 'cont': case 'knob': { let a=null; if(c.t==='sel') a=c.ang[A.sw[c.k]]; else if(c.t==='selF') a=c.ang[c.get()]; else if(c.t==='cont') a=c.ang(A.sw[c.k]); else if(c.ang) a=c.ang(); if(a==null) break;
        const r=Math.min(w,h)*0.39, cx=x+w/2, cy=y+h/2, gr=g.createRadialGradient(cx-r*0.2,cy-r*0.36,r*0.1,cx,cy,r); gr.addColorStop(0,'#8a929b'); gr.addColorStop(0.62,'#3b4148'); gr.addColorStop(1,'#25292e');
        g.fillStyle=gr; g.beginPath(); g.arc(cx,cy,r,0,7); g.fill(); g.save(); g.translate(cx,cy); g.rotate(a*Math.PI/180); g.fillStyle='#f1f3f5'; g.fillRect(-r*0.09,-r*0.88,r*0.18,r*0.88); g.restore(); break; }
      case 'tog': { const v=c.get?c.get():A.sw[c.k], i=c.vals.indexOf(v), n=c.vals.length; g.fillStyle='#1d2024'; g.beginPath(); g.ellipse(x+w/2,y+h/2,w*0.38,h*0.2,0,0,7); g.fill();
        const by=n===2?(i===0?y+h*0.02:y+h*0.52):(i===0?y+h*0.02:i===1?y+h*0.27:y+h*0.52); const gr=g.createLinearGradient(x+w*0.28,0,x+w*0.72,0); gr.addColorStop(0,'#9aa3ac'); gr.addColorStop(0.45,'#e7ebef'); gr.addColorStop(1,'#8b939b'); g.fillStyle=gr; g.fillRect(x+w*0.28,by,w*0.44,h*0.46); break; }
      case 'seg': { const t=c.txt(); if(!t) break; g.fillStyle='#090a0b'; g.fillRect(x,y,w,h); g.fillStyle='#ffb347'; g.font='600 '+(h*0.62).toFixed(2)+'px "IBM Plex Mono",monospace'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,x+w/2,y+h/2); break; }
      case 'gearInd': { if(!A.dc) break; const t=M.gear>0.99?'▼ ▼ ▼':M.gear<0.01?'':'UNLK'; if(!t) break; g.fillStyle='#08090a'; g.fillRect(x,y,w,h); g.fillStyle=M.gear>0.99?COL.g:COL.r; g.font='600 3.6px Archivo,Arial'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,x+w/2,y+h/2); break; }
      case 'thr': { const t=thrTxt(c.i); const lx=x+(c.i?w:-12); g.fillStyle='rgba(8,9,10,.85)'; g.fillRect(lx,y+h+1,12,4.5); g.fillStyle='#7fe8ff'; g.font='600 3px "IBM Plex Mono",monospace'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,lx+6,y+h+3.3); break; }
      case 'lever': { const t=levTxt(c.kind,c); let lx=x, ly=y, lw=14; if(c.lp){ lx=x+c.lp[0]; ly=y+c.lp[1]; lw=c.lp[2]; } else if(c.kind==='gear'){ lx=x-14; ly=y+h/2-2.5; } if(c.kind==='flaps'){ lx=x+w+1; ly=y+2; } if(c.kind==='spd'){ lx=x-17; ly=y+2; lw=16; } if(c.kind==='park'){ lx=x+w*0.35; ly=y+h-6; lw=w*0.3; }
        g.fillStyle='rgba(8,9,10,.85)'; g.fillRect(lx,ly,lw,5); g.fillStyle='#7fe8ff'; g.font='600 3px "IBM Plex Mono",monospace'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,lx+lw/2,ly+2.6); break; }
      case 'fcu': { const [pw,spd,hdg,vs]=fcuVals(); g.save(); g.translate(x,y); g.scale(w/137,h/10); fcuPaint(g,pw,spd,hdg,vs); g.restore(); break; }
    } }
}
function overlayTick(){
  if(D3){ paint3d(false); return; }
  const test=A.sw.annLt===2&&A.dc;
  for(const c of OV){
    if(!c.el) continue; let sig;
    switch(c.t){
      case 'pb': case 'mom': case 'ann': {
        const u=c.up&&A.dc&&(test||c.up[2]()), d=c.dn&&A.dc&&(test||c.dn[2]());
        sig=(u?1:0)+(d?2:0)+(c.gOpen?4:0); if(lastSig.get(c)===sig) break; lastSig.set(c,sig);
        const ch=c.el.children; if(c.cls&&c.cls.includes('big')) ch[0].classList.toggle('on',!!d); else { ch[0].classList.toggle('on',!!u); ch[1].classList.toggle('on',!!d); } break; }
      case 'key': { const on=A.dc&&A.bus.dcEss&&(test||c.lit()); if(lastSig.get(c)===on) break; lastSig.set(c,on); c.el.firstChild.classList.toggle('on',on); break; }
      case 'bar': { const on=A.dc&&(test||!!c.lit()); if(lastSig.get(c)===on) break; lastSig.set(c,on); c.el.classList.toggle('on',on); break; }
      case 'sel': { const v=A.sw[c.k]; if(lastSig.get(c)===v) break; lastSig.set(c,v); c.el.style.setProperty('--a',(c.ang[v]||0)+'deg'); break; }
      case 'selF': { const v=c.get(); if(lastSig.get(c)===v) break; lastSig.set(c,v); c.el.style.setProperty('--a',(c.ang[v]||0)+'deg'); break; }
      case 'cont': { const v=A.sw[c.k]; if(lastSig.get(c)===v) break; lastSig.set(c,v); c.el.style.setProperty('--a',c.ang(v)+'deg'); break; }
      case 'knob': { if(!c.ang) break; const v=c.ang(); if(lastSig.get(c)===v) break; lastSig.set(c,v); c.el.style.setProperty('--a',v+'deg'); break; }
      case 'tog': { const v=c.get?c.get():A.sw[c.k]; if(lastSig.get(c)===v) break; lastSig.set(c,v); const i=c.vals.indexOf(v), b=c.el.firstChild; b.className=c.vals.length===2?(i===0?'u':'d'):(i===0?'u':i===1?'m':'d'); break; }
      case 'seg': { const s=c.txt(); if(lastSig.get(c)===s) break; lastSig.set(c,s); c.el.textContent=s; c.el.style.visibility=s?'visible':'hidden'; break; }
      case 'gearInd': { const g=M.gear, on=A.dc; const s=on?(g>0.99?'▼ ▼ ▼':g<0.01?'':'UNLK'):''; if(lastSig.get(c)===s) break; lastSig.set(c,s); c.el.textContent=s; c.el.style.color=g>0.99?'#2bff4a':'#ff3a2a'; c.el.style.visibility=s?'visible':'hidden'; break; }
      case 'thr': { const s=thrTxt(c.i); if(lastSig.get(c)===s) break; lastSig.set(c,s); c.el.textContent=s; break; }
      case 'lever': { const s=levTxt(c.kind,c);
        if(lastSig.get(c)===s) break; lastSig.set(c,s); c.el.textContent=s; break; }
      case 'fcu': fcuDraw(c); break;
    }
  }
}
function thrTxt(i){ if(CF&&CF.thrTxt) return CF.thrTxt(i); const v=UI.tla[i]; return v>=44.5?'TOGA':v>=34.5?'FLX/MCT':v>=24.5&&v<=25.5?'CL':v<=0.5&&v>=-0.5?'IDLE':v<0?'REV':Math.round(v)+'°'; }
function levTxt(kind){ if(CF&&CF.levTxt){ const t=CF.levTxt(kind); if(t!=null) return t; }
  return kind==='gear'?(A.sw.gearLv?'DOWN':'UP'):kind==='flaps'?['0','1','2','3','FULL'][A.sw.flapLv]:kind==='spd'?(A.sw.spArm?'ARM':A.sw.spdBrk>0?Math.round(A.sw.spdBrk*100)+'%':'RET'):kind==='park'?(A.sw.park?'ON':'OFF'):''; }
function fcuVals(){ const a=M.ap;
  const spd=a.spd.man?(a.spd.mach?'.'+String(Math.round(a.spd.v*100)).padStart(2,'0'):String(Math.round(a.spd.v))):'---';
  const hdg=(a.lat==='HDG'||a.lat==='TRK'||a.hdg.preset)&&!(/NAV|FINAL APP/.test(a.lat)&&!a.hdg.preset)?String(Math.round(a.hdg.v)).padStart(3,'0'):'---';
  const vs=a.vert==='V/S'?(a.vs.v>=0?'+':'-')+String(Math.abs(Math.round(a.vs.v/100))).padStart(2,'0')+'oo':a.vert==='FPA'?(a.vs.fpaV>=0?'+':'')+a.vs.fpaV.toFixed(1):'-----';
  return [!!(A.bus.acEss||A.bus.ac1||A.bus.ac2),spd,hdg,vs]; }
function fcuDraw(c){
  const a=M.ap, pw=A.bus.acEss||A.bus.ac1||A.bus.ac2, h=M.h/FT;
  const spd=a.spd.man?(a.spd.mach?'.'+String(Math.round(a.spd.v*100)).padStart(2,'0'):String(Math.round(a.spd.v))):'---';
  const hdg=(a.lat==='HDG'||a.lat==='TRK'||a.hdg.preset)&&!(/NAV|FINAL APP/.test(a.lat)&&!a.hdg.preset)?String(Math.round(a.hdg.v)).padStart(3,'0'):'---';
  const vs=a.vert==='V/S'?(a.vs.v>=0?'+':'-')+String(Math.abs(Math.round(a.vs.v/100))).padStart(2,'0')+'oo':a.vert==='FPA'?(a.vs.fpaV>=0?'+':'')+a.vs.fpaV.toFixed(1):'-----';
  const sig=[pw,spd,hdg,String(a.alt.v).padStart(5,'0'),vs,!a.spd.man,/NAV|FINAL APP/.test(a.lat)||/NAV/.test(a.latArm),a.hdg.trk,a.spd.mach,c.px].join('|');
  if(c.sig===sig) return; c.sig=sig;
  const cv=c.cv, [x,y,w,hh]=c.r, sc=Math.max(1,Math.min(6,(Z.s||1)*(devicePixelRatio||1)));
  const W=Math.round(w*sc), H=Math.round(hh*sc); if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; }
  const g=cv.getContext('2d'); g.setTransform(W/137,0,0,H/10,0,0); fcuPaint(g,pw,spd,hdg,vs); }
function fcuPaint(g,pw,spd,hdg,vs){ const a=M.ap; g.fillStyle='#0d0d0c'; g.fillRect(0,0,137,10); if(!pw) return;
  g.fillStyle='#ffb347'; g.font='600 4px "IBM Plex Mono",monospace'; g.textBaseline='alphabetic';
  g.font='600 2.3px Archivo,Arial'; g.fillText(a.spd.mach?'MACH':'SPD',4,3); g.fillText(a.hdg.trk?'TRK':'HDG',30,3); g.fillText('LAT',43,3); g.fillText(a.hdg.trk?'TRK':'HDG',62,3.4); g.fillText(a.hdg.trk?'FPA':'V/S',72,3.4); g.fillText('ALT',90,3); g.fillText(a.vs.fpa?'FPA':'V/S',118,3);
  g.font='600 5.6px "IBM Plex Mono",monospace'; g.fillText(spd,4,9.2); g.fillText(hdg,29,9.2); g.fillText(String(a.alt.v).padStart(5,'0'),88,9.2); g.fillText(vs,113,9.2);
  const dot=(cx)=>{ g.beginPath(); g.arc(cx,7.2,1.1,0,7); g.fill(); };
  if(!a.spd.man) dot(20); if(/NAV|FINAL APP/.test(a.lat)||/NAV/.test(a.latArm)) dot(46);
}

/* ================= displays ================= */
const DISP=CF?CF.DISP:[
  {id:'PFD CPT',k:'pfd',side:0,hz:30},{id:'ND CPT',k:'nd',side:0,hz:30},{id:'E/WD (upper ECAM)',k:'ewd',hz:12},{id:'SD (lower ECAM)',k:'sd',hz:12},
  {id:'ND F/O',k:'nd',side:1,hz:15},{id:'PFD F/O',k:'pfd',side:1,hz:15},{id:'STANDBY (ISIS)',k:'isis',hz:15},
  {id:'MCDU 1',k:'mcdu',side:0,hz:0,rect:null},{id:'MCDU 2',k:'mcdu',side:1,hz:0,rect:null}];
(function(){ if(CF) return; for(const d of DISP){ if(d.k==='mcdu'){ const r=(window.A320T||[]).find(t=>t[0]===d.id); if(r) d.rect=[r[1]+14.6,r[2]+5.2,58.5,58.5]; } } })();
/* what a display unit shows and how bright: PFD/ND XFR, ECAM/ND XFR, the automatic move of the E/WD to the lower unit when the
   upper one is switched off, the brightness knobs and the glareshield chrono (shown on the ND) */
function effD(d){ const m=!CF&&A.misc; if(!m) return d; let k=d.k; const s=d.side||0;
  if((k==='pfd'||k==='nd')&&m.xfr[s]) k=k==='pfd'?'nd':'pfd';
  if(d.k==='nd'&&m.ecamNd===(s?2:0)) k='sd';
  if(d.k==='sd'&&m.brt.ewd<=0) k='ewd';
  if(k===d.k) return d; const e=Object.create(d); e.k=k; return e; }
function brtD(d){ const m=!CF&&A.misc; if(!m) return 1; const s=d.side||0; return d.k==='pfd'?m.brt.pfd[s]:d.k==='nd'?m.brt.nd[s]:d.k==='ewd'?m.brt.ewd:d.k==='sd'?m.brt.sd:1; }
const mmss=t=>{ t=Math.max(0,Math.floor(t)); return String(Math.floor(t/60)%100).padStart(2,'0')+':'+String(t%60).padStart(2,'0'); };
const swT=w=>w.acc+(w.run?UI.t-w.t0:0);
const drawD=(d,D)=>{ const e=effD(d); ((CF&&CF.draw&&CF.draw[e.k])||DSP[e.k])(d.g,d.cv,D); const m=!CF&&A.misc; if(!m) return; const g=d.g, cv=d.cv, b=brtD(d);
  if(e.k==='nd'&&m.chrono[d.side||0].on&&b>0){ const w=m.chrono[d.side||0], W=cv.width, H=cv.height, f=W*0.05, t=mmss(swT(w)); g.save(); g.setTransform(1,0,0,1,0,0); g.font='600 '+f.toFixed(1)+'px "IBM Plex Mono",monospace'; g.textAlign='left'; g.textBaseline='middle';
    g.fillStyle='#000'; g.fillRect(W*0.025,H*0.845-f*0.7,f*3.5,f*1.4); g.fillStyle='#fff'; g.fillText(t,W*0.04,H*0.845); g.restore(); }
  if(b<1){ g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=b<=0?1:(1-b)*0.8; g.fillStyle='#000'; g.fillRect(0,0,cv.width,cv.height); g.restore(); } };
function dispData(d){ d=effD(d);
  if(CF&&CF.dispData){ const r=CF.dispData(d,X); if(r) return r; }
  const ap=M.ap, sp=M.spds||{}, side=d.side||0, E=side?UI.efis2:UI.efis;
  const sw3=k=>!CF&&A.misc&&A.misc[k]===(side?2:0); const irI=sw3('attHdg')?2:side?1:0, irOK=Y.irValid?Y.irValid(A,irI,false):A.irs[irI].st===2, attOK=Y.irValid?Y.irValid(A,irI,true):A.irs[irI].st>=2;
  const adrI=sw3('airData')?2:side?1:0, adrOK=(Y.adrValid?Y.adrValid(A,adrI):A.sw['adr'+(adrI+1)])&&(A.bus.acEss||A.bus.ac1||A.bus.ac2||A.bus.dcBat);
  const qnhAdj=E.std?0:(E.qnh-1013.25)*27.3, alt=M.h/FT+qnhAdj-(E.std?0:0);
  const hdg=w360(M.psi*R2D), trk=w360((M.gnd?M.psi:M.trk||M.chi)*R2D);
  const pwr=side?(A.bus.ac2||A.bus.acEss):(A.bus.acEss);
  if(d.k==='pfd'){
    const fmaA=fma(); const fdOn=side?ap.fd2:ap.fd1;
    const fdP=ap.gamC!=null?clamp((ap.gamC-M.gam)*R2D*2.2,-10,10):0, fdR=ap.phiC!=null?clamp((ap.phiC-M.phi)*R2D,-25,25):0;
    const ls=UI.ls[side], dh=K.d.dh, mda=K.d.mda;
    let msg='', msgC=DSP.C.a;
    if(M.fbw.law!=='NORMAL'&&!M.gnd) { msg=M.fbw.law==='DIRECT'?'USE MAN PITCH TRIM':''; }
    if(M.stall&&!M.gnd){ msg='STALL'; msgC=DSP.C.r; }
    { const gm=GPW&&GPW.pfdMsg(); if(gm){ msg=gm[0]; msgC=DSP.C.r; } }
    return {pwr,attOK,adrOK:!!adrOK,irOK,phi:M.phi*R2D,th:M.th*R2D,beta:(M.beta||0)*R2D,ias:M.ias,alt,vs:M.vs/FPM,hdg,trk,ra:M.ra/FT,gnd:M.gnd,conf:M.conf,
      vls:sp.vls,vaprot:sp.vaprot,vamax:sp.vamax,vmax:sp.vmax,F:sp.F,S:sp.S,gd:sp.gd,vdev:!CF&&M.ap.vert==='DES'&&M.ap.vn&&M.ap.vn.pathH!=null?M.h/FT-M.ap.vn.pathH:null,v1:K.d.v1,vr:K.d.vr,vfeN:sp.vfeN,spdTgt:M.gnd&&!ap.vert?K.d.v2:ap.tgtSpd,spdMan:ap.spd.man,trend:(M.accel||0)*10,mach:M.mach,
      selAlt:ap.alt.v,std:E.std,qnh:E.std?1013:E.qnh,selHdg:(ap.lat==='HDG'||ap.lat==='TRK'||ap.hdg.preset)?ap.hdg.v:null,fd:fdOn&&!!(ap.lat||ap.vert),fdOn:true,fdPitch:fdP,fdRoll:fdR,
      fpv:ap.hdg.trk,drift:w180(trk-hdg),gam:M.gam*R2D,ls,loc:M.nav.loc,gs:M.nav.gs,dme:M.nav.dme,lsCrs:K.d.ilsCrs,lsId:K.d.ilsId,lsFreq:K.d.ilsFreq,fma:fmaA,dh:dh&&dh!=='NO'?dh:0,
      dhTxt:dh!=null?(dh==='NO'?'NO DH':'DH '+dh):mda?'MDA '+mda:'',raAdv:GPW?GPW.ra():null,pfdMsg:msg,pfdMsgC:msgC,stick:M.gnd&&(A.eng[0].run||A.eng[1].run)?{x:M.ctl.sx,y:M.ctl.sy}:null};
  }
  if(d.k==='nd'){
    const fx=[]; for(const k in FIX){ const f=FIX[k]; if(k==='RW36') continue; fx.push({id:k,N:f.N,E:f.E,vor:k==='ASN'}); }
    const noFM=!CF&&A.afs&&!A.afs.fmgc[0]&&!A.afs.fmgc[1]; // both FMGCs lost: the ND has no map (heading and ILS only)
    const nav=M.nav&&M.nav.fp; const fp=K.fpln.length&&!noFM?K.fpln.flatMap(p=>p.hold?MC.holdShape(p,p.hold):[{N:p.N,E:p.E}]):null; K.fpln.forEach(p=>{ const f=fx.find(x=>x.id===p.id); if(f) f.fp=true; else if(!p.rwy) fx.push({id:p.id,N:p.N,E:p.E,fp:true}); });
    // temporary flight plan (MCDU TMPY: DIR TO, HOLD, ARRIVAL ... before INSERT): yellow dashed on the ND
    const tf=!noFM&&K.tmpy&&K.tmpy.fp, tmp=tf?tf.slice(Math.max(0,K.tmpy.act-1)).flatMap(p=>p.hold?MC.holdShape(p,p.hold):[{N:p.N,E:p.E}]):null;
    if(tf) tf.slice(Math.max(0,K.tmpy.act-1)).forEach(p=>{ const f=fx.find(x=>x.id===p.id); if(f) f.tmpy=true; else if(!p.rwy) fx.push({id:p.id,N:p.N,E:p.E,tmpy:true}); });
    const mode=MODES[E.mode]; const W=M.wind;
    return {tfc:GPW?GPW.traffic():null,pwr,irOK,mode,range:RANGES[E.range],N:M.N,E:M.E,hdg,trk,selHdg:(ap.lat==='HDG'||ap.lat==='TRK'||ap.hdg.preset)?ap.hdg.v:null,gs:M.gs/KT,tas:M.tas/KT,windDir:W.dir,windSpd:W.spd,
      mapNA:noFM&&mode!=='ROSE ILS'&&mode!=='ROSE VOR',fixes:noFM?[]:fx,pseudo:noFM||CF||mode==='ROSE ILS'||mode==='ROSE VOR'?null:MC.pseudoPos(K,M,A).map(q=>Object.assign(q,{man:!!ap.spd.man})),fpln:mode==='ROSE ILS'||mode==='ROSE VOR'?null:fp&&fp.slice(K.fpln.slice(0,Math.max(0,K.act-1)).reduce((s,q)=>s+(q.hold?27:1),0)),tmpy:mode==='ROSE ILS'||mode==='ROSE VOR'?null:tmp,toWpt:nav?nav.toWpt:null,toDist:nav?nav.toDist:null,toBrg:nav?nav.toBrg:null,lsOn:UI.ls[side]||ap.appr||ap.loc,loc:M.nav.loc,lsCrs:K.d.ilsCrs,lsFreq:K.d.ilsFreq,lsId:K.d.ilsId,
      filt:{wpt:E.filt==='wpt',vord:E.filt==='vord'||E.filt==='ndb'},rwyLen:F.RWY.len,vor1:E.adf1===2?'ASN':null,vor2:E.adf2===2?'ASN':null,ndMsg:M.gnd&&!K.fpln.length&&mode!=='ROSE ILS'?'':''};
  }
  if(d.k==='ewd'){
    const fl=M.flapLv, conf=['','1','1+F','2','3','FULL'][M.conf]||'';
    const thrLim=M.gnd&&!M.toPower?(K.d.flex?'FLX':'TOGA'):M.toPower?(M.tla.some(x=>x>=44.5)?'TOGA':(M.flxLatched?'FLX':'MCT')):'CLB';
    const n1lim=F.n1Rating(M,thrLim==='TOGA'?'toga':thrLim==='FLX'?'flx':thrLim==='MCT'?'mct':'clb');
    const al=A.ecam.list.map(a=>Object.assign({},a,{clr:!!A.ecam.clr[a.id]}));
    const moving=Math.abs(M.slat-[0,18,18,22,22,27][Math.min(5,fl===0?0:fl===1?(M.onePlusF?2:1):fl+1)])>0.3||Math.abs(M.flap-[0,0,10,15,20,35][Math.min(5,fl===0?0:fl===1?(M.onePlusF?2:1):fl+1)])>0.3;
    return {pwr:A.bus.acEss||A.bus.ac1,fadec:[0,1].map(i=>A.sw.engMode===2||A.sw['mst'+(i+1)]===1||A.t<300),eng:A.eng,n1Cmd:ap.athr?M.n1Cmd:null,thrLim:thrLim+(thrLim==='FLX'&&K.d.flex?' +'+K.d.flex+'°C':''),thrLimN1:n1lim,fob:A.fuel.fob,slat:M.slat,flap:M.flap,confTxt:M.slat>0.5||M.flap>0.5||moving?conf||'':'',flapMoving:moving,
      alerts:al,memo:A.ecam.memo,memoR:A.ecam.memoR,land:A.ecam.land,secList:A.ecam.secList};
  }
  if(d.k==='sd'){
    const at=F.isa(M.h,M.oatDev), sat=at.T-273.15, tat=sat+(M.tas*M.tas)/(2*1005);
    const dt=new Date(); const utc=String(dt.getUTCHours()).padStart(2,'0')+':'+String(dt.getUTCMinutes()).padStart(2,'0');
    return {pwr:A.bus.ac2||A.bus.acEss,page:A.ecam.page,eng:A.eng,fused:A.fuel.used,duct:A.air.duct,showStart:A.sw.engMode!==1||A.eng.some(e=>e.st>0&&e.st<4),air:A.air,sw:A.sw,apu:A.apu,bus:A.bus,src:A.src,batV:A.batV,batA:A.batA,batCtc:A.batCtc,gen:A.gen,apuAv:A.apuAv,apuGenLoad:A.apuGenLoad||0,
      gpu:A.gpu,extOn:A.extOn,idgOK:A.idgOK,idgT:[A.eng[0].run?70:A.env.t,A.eng[1].run?70:A.env.t],hyd:A.hyd,fuel:A.fuel,doors:A.doors,gear:M.gear,gearLv:A.sw.gearLv,autoBrk:A.sw.abrk,brkT:A.brk.temp,brkAltn:!!(Y.wheels&&!Y.wheels(A).antiSkid),nwsLost:!!(A.fail.bscu||A.fail.nws||A.sw.askid===0),sp:M.sp,ths:M.ths||0,
      ail:M.ctl.sx,elev:-M.ctl.sy,rud:M.ctl.rud,elac:A.elac,sec:A.sec,law:A.law,alerts:A.ecam.list,stsLim:A.ecam.stsLim,stsProc:A.ecam.stsProc,stsInop:A.ecam.stsInop,tat,sat,utc,gw:A.gw,gwOK:!!(K.d.zfw),elev:0,gnd:M.gnd};
  }
  if(d.k==='isis') return {pwrIsis:A.bus.dcEss||A.bus.hot1,phi:A.irs[2].st>=0?M.phi*R2D:0,th:M.th*R2D,ias:M.ias,alt:M.h/FT+(UI.efis.std?0:(UI.efis.qnh-1013.25)*27.3),qnh:UI.efis.qnh,mach:M.mach};
  if(d.k==='mcdu'){ return {pwr:side?A.bus.ac2:(A.bus.acEss||A.bus.ac1),mcdu:MC.render(K,M,A,side)}; }
  return {};
}
function fma(){
  const a=M.ap, F_={thr:a.thr,flx:K.d.flex,vert:a.vert,vertArm:a.vertArm,lat:a.lat,latArm:a.latArm};
  if(M.gnd&&!a.vert&&(a.fd1||a.fd2)&&K.d.v2){ F_.vert='SRS'; F_.lat='RWY'; F_.vertArm='CLB'; F_.latArm=K.fpln.length?'NAV':''; }
  if(a.vert==='ROLL OUT'){ F_.common='ROLL OUT'; F_.vert=F_.lat=''; }
  if(a.vert==='LAND'||a.vert==='FLARE'||a.vert==='FINAL APP'){ F_.common=a.vert; F_.vert=F_.lat=''; }
  /* approach capability (column 4): CAT 3 DUAL with both APs and A/THR, CAT 3 SINGLE with one AP and A/THR, CAT 2 with one AP, else CAT 1 */
  if(a.appr&&!a.npa){ const ap=(a.ap1?1:0)+(a.ap2?1:0), th=a.athr; let r=ap===2&&th?3:ap&&th?2:ap?1:0; if(!CF&&A.afs) r=Math.min(r,A.afs.catR); // limited by what the systems allow (STATUS)
    F_.cat=r>=2?'CAT 3':r===1?'CAT 2':'CAT 1'; F_.cat2=r===3?'DUAL':r===2?'SINGLE':''; }
  const dh=K.d.dh, mda=K.d.mda; if(a.appr) F_.mins=a.npa?(mda?'MDA '+mda:''):dh!=null?(dh==='NO'?'NO DH':'DH '+dh):mda?'MDA '+mda:'';
  F_.ap=a.ap1&&a.ap2?'AP1+2':a.ap1?'AP1':a.ap2?'AP2':'';
  const src=!CF&&A.afs?A.afs.fdSrc:[1,2]; // FD 1 / FD 2 and the FMGC that drives each (2FD2 with FMGC 1 lost)
  F_.fd=(a.fd1||a.fd2)&&(a.lat||a.vert||F_.vert)?((a.fd1&&src[0]?src[0]:'-')+'FD'+(a.fd2&&src[1]?src[1]:'-')):'';
  F_.athr=a.athr?'A/THR':a.athrArm?'A/THR':''; F_.athrArm=!a.athr&&a.athrArm;
  if(a.lvrMsg&&(a.lvrMsg==='LVR ASYM'||UI.t%1<0.6)) F_.lvr=a.lvrMsg; // LVR CLB / LVR MCT / THR LK flash
  if(a.retard&&M.ra/FT<40) F_.thr='THR IDLE';
  if(a.alphaFloor) F_.thr='A.FLOOR';
  // box around a mode for 10 s after it changes
  const t=UI.t; const chg=(k,v)=>{ if(UI.fmaPrev[k]!==v){ UI.fmaPrev[k]=v; UI.fmaT[k]=t; } return v&&t-UI.fmaT[k]<10; };
  F_.boxThr=chg('thr',F_.thr); F_.boxVert=chg('vert',F_.vert); F_.boxLat=chg('lat',F_.lat);
  // special messages (columns 2 and 3, third line): direct law and mechanical backup
  if(!M.gnd&&A.law==='DIRECT'){ F_.msg='USE MAN PITCH TRIM'; F_.msgC=COL.a; } else if(!M.gnd&&A.law==='MECH'){ F_.msg='MAN PITCH TRIM ONLY'; F_.msgC=COL.r; }
  else if(a.vert==='DES'&&a.moreDrag){ F_.msg='MORE DRAG'; F_.msgC=COL.w; } // above the descent path at idle: speed brakes
  // ALT CRZ: altitude hold at the cruise flight level from INIT A
  if(a.vert==='ALT'&&K.d.crzFl&&Math.abs((a.altHold||0)-K.d.crzFl*100)<50) F_.vert='ALT CRZ';
  return F_;
}
let dispFrame=0;
function displayTick(dt){
  if(!cockpitVis) return;
  dispFrame++;
  const vw=VPW, vh=VPH;
  if(D3&&CK){ const vh=ST.clientHeight*Math.min(devicePixelRatio||1,2);
    for(const d of DISP){ if(!d.cv||!d.tex) continue; if(!CK.visible(d)){ d.hidden=true; continue; } d.t+=dt;
      // canvas size follows how big the screen is on the display (zoomed in: up to 1024 px, sharp; far away: small, cheap)
      const want=Math.max(192,Math.min(CK.mobile?768:1024,Math.round(CK.pxSize(d,vh)*1.1/64)*64)); if(Math.abs(want-d.px)>Math.max(64,d.px*0.25)){ d.cv.width=want; d.cv.height=Math.round(want*(d.asp||1)); d.px=want; d.sig=''; d.t=99; d.tex.needsUpdate=true; }
      if(d.k==='mcdu'){ const sig=K.changed+'|'+side_pw(d)+'|'+Math.round(UI.t)+'|'+d.hidden; if(sig===d.sig) continue; d.sig=sig; }
      else { const capt=(d.k==='pfd'||d.k==='nd')&&!d.side, hz=Math.min(d.hz||30,[capt?20:8,capt?12:5,capt?8:3][GOV.lvl]); if(d.t<1/hz&&!d.hidden) continue; } /* each upload of a screen texture costs GPU time: only the captain's PFD and ND fast */
      d.hidden=false; d.t=0; drawD(d,dispData(d)); d.tex.needsUpdate=true; }
    return; }
  for(const d of DISP){
    if(!d.cv) continue;
    // on screen?
    const [x,y,w,h]=d.r, sx=x*Z.s+Z.tx, sy=y*Z.s+Z.ty, sw=w*Z.s, sh=h*Z.s;
    const vis=sx+sw>0&&sy+sh>0&&sx<vw&&sy<vh&&sw>6; if(!vis){ d.hidden=true; continue; }
    const px=Math.round(clamp(sw*Math.min(devicePixelRatio||1,2),96,1100));
    if(px!==d.px){ d.px=px; d.cv.width=px; d.cv.height=Math.round(px*(d.asp||1)); d.t=99; d.sig=''; }
    d.t+=dt;
    if(d.k==='mcdu'){ const sig=K.changed+'|'+(side_pw(d))+'|'+Math.round(UI.t)+'|'+(K.exec?1:0)+'|'+d.px+'|'+d.hidden; if(sig===d.sig) continue; d.sig=sig; }
    else { const capt=d.k==='pfd'||d.k==='nd'?!d.side:false, hz=Math.min(d.hz,[capt?30:12,capt?20:8,capt?12:5][GOV.lvl]); if(d.t<1/hz&&!d.hidden) continue; } // the frame governor steps the screens down with the outside view
    d.hidden=false; d.t=0;
    const D=dispData(d);
    drawD(d,D);
  }
}
function side_pw(d){ return (d.side?A.bus.ac2:(A.bus.acEss||A.bus.ac1))?1:0; }

/* ================= view, zoom and pan ================= */
const ST=$('stage'), VP=$('vp'), WORLD=$('world');
const REG=CF?CF.REG:{ovhd:[300,438,400,356],aft:[300,0,400,436],pfd:[100,893,400,125],main:[0,793,1000,345],ped:[330,1130,340,548],fcu:[296,810,408,68],ecam:[390,880,240,370],mcdu:[338,1132,325,150],side:[0,1300,1000,120]};
const REGN=CF?CF.REGN:{ovhd:'Overhead',aft:'Aft overhead',main:'Panel',ped:'Pedestal',fcu:'FCU and EFIS',ecam:'ECAM',mcdu:'MCDU'};
if(D3&&!CF){ REG.all=[0,0,1000,1678]; REGN.all='Whole cockpit'; }
const Z={s:1,tx:0,ty:0,reg:'main',free:false}; let VPW=1,VPH=1, OTWH=0, cockpitVis=true;
function layout(instant){
  const W=ST.clientWidth, H=ST.clientHeight; if(!W||!H) return;
  if(D3){ OTWH=H; ST.style.setProperty('--vpt','0px'); ST.style.setProperty('--otwh','100%'); ST.classList.remove('noout'); ST.classList.toggle('zoomed',Z.reg!=='main'&&Z.reg!=='all'); VPW=W; VPH=H; Z.s=3;
    document.querySelectorAll('.vseg:not(.sseg) .cb').forEach(b=>b.classList.toggle('on',b.dataset.v===Z.reg)); const zs=$('zoomSel'); if(zs&&zs.value!==Z.reg) zs.value=Z.reg; return; }
  const r=REG[Z.reg]||REG.main;
  let otwH=0;
  if(Z.reg==='main'&&UI.otw!==false){ const s=Math.min(W/r[2],(H*0.68)/r[3]); otwH=Math.max(0,Math.round(H-r[3]*s)); Z.s=s; Z.tx=(W-r[2]*s)/2-r[0]*s; Z.ty=-r[1]*s; }
  else { const s=Math.min(W/r[2],H/r[3]); Z.s=s; Z.tx=(W-r[2]*s)/2-r[0]*s; Z.ty=(H-r[3]*s)/2-r[1]*s; }
  OTWH=otwH; ST.style.setProperty('--vpt',otwH+'px'); ST.style.setProperty('--otwh',(otwH+2)+'px');
  ST.classList.toggle('noout',otwH<8); Z.free=false; ST.classList.toggle('zoomed',Z.reg!=='main');
  VPW=W; VPH=H-otwH; apply(instant);
  if(window.OTW&&OTW.frame&&otwH>8) OTW.frame({lip:otwH,nose:6,cx:W*((236-0)*Z.s+Z.tx)/W});
  document.querySelectorAll('.vseg:not(.sseg) .cb').forEach(b=>b.classList.toggle('on',b.dataset.v===Z.reg));
  const zs=$('zoomSel'); if(zs&&zs.value!==Z.reg) zs.value=Z.reg;
}
function apply(instant){ WORLD.classList.toggle('anim',!instant); WORLD.style.transform=`translate(${Z.tx.toFixed(1)}px,${Z.ty.toFixed(1)}px) scale(${Z.s.toFixed(4)})`; hiRes(); fitSoon(); }
let fitT=0; function fitSoon(){ clearTimeout(fitT); fitT=setTimeout(()=>{ DISP.forEach(d=>{ d.t=99; }); OV.forEach(c=>{ if(c.t==='fcu') c.sig=''; }); },360); }
const IMG=CF?CF.img:['img/cockpits/a320-deck-1500.webp?v=5','img/cockpits/a320-deck-3000.webp?v=6'];
function hiRes(){ const need=Z.s*(devicePixelRatio||1)>1.55; const img=$('deck'); const src=need?IMG[1]:IMG[0]; if(need&&!img.src.endsWith('3000.webp')){ const im=new Image(); im.decoding='async'; im.src=src; im.decode().then(()=>{ img.src=src; }).catch(()=>{}); } }
function view(r){ if(!REG[r]) return; Z.reg=r; if(D3&&CK&&CK.LOOK[r]) CK.LOOK[r](); layout(false); }
new ResizeObserver(()=>layout(true)).observe(ST);
/* a phone turned on its side: aim the 3D view again for the new shape, so the instruments stay readable */
{ let lastAsp=0; new ResizeObserver(()=>{ const a=ST.clientWidth/Math.max(1,ST.clientHeight); if(D3&&CK&&CK.LOOK[Z.reg]&&Math.abs(a-lastAsp)>0.3&&(lastAsp===0||(a>1)!==(lastAsp>1)||Math.abs(a-lastAsp)>0.6)){ CK.LOOK[Z.reg](); } lastAsp=a; }).observe(ST); }
document.querySelectorAll('.vseg:not(.sseg) .cb').forEach(b=>b.onclick=()=>view(b.dataset.v));
$('zBack').onclick=()=>view('main');
{ const zs=$('zoomSel'); Object.keys(REGN).forEach(k=>{ const o=document.createElement('option'); o.value=k; o.textContent=T(REGN[k]); zs.appendChild(o); }); zs.onchange=()=>view(zs.value); }
// free zoom: wheel (not on a control) and pinch; drag to pan when zoomed
function toWorld(cx,cy){ const b=VP.getBoundingClientRect(); return [(cx-b.left-Z.tx)/Z.s,(cy-b.top-Z.ty)/Z.s]; }
function zoomAt(cx,cy,f){ const b=VP.getBoundingClientRect(), px=cx-b.left, py=cy-b.top; const ns=clamp(Z.s*f,fitScale()*0.9,fitScale()*6); const k=ns/Z.s; Z.tx=px-(px-Z.tx)*k; Z.ty=py-(py-Z.ty)*k; Z.s=ns; Z.free=true; ST.classList.add('zoomed'); clampPan(); apply(true); }
function fitScale(){ const r=REG[Z.reg]; return Math.min(VPW/r[2],VPH/r[3]); }
function clampPan(){ const w=SHEET.W*Z.s, h=SHEET.H*Z.s; Z.tx=clamp(Z.tx,Math.min(0,VPW-w)-VPW*0.3,VPW*0.3); Z.ty=clamp(Z.ty,Math.min(0,VPH-h)-VPH*0.3,VPH*0.3); }

/* ================= pointer: controls ================= */
function hit(wx,wy){
  for(const side of [0,1]){ const r=RECT[CDU_ID[side]]; if(r&&wx>=r[1]&&wx<=r[1]+r[3]&&wy>=r[2]&&wy<=r[2]+r[4]) return MCDU_HIT[side]; }
  let best=null, ba=1e9;
  for(const c of CT){ const r=c.r; if(!r) continue; const pad=c.t==='mkey'?0.4:1.2; if(wx<r[0]-pad||wx>r[0]+r[2]+pad||wy<r[1]-pad||wy>r[1]+r[3]+pad) continue; if(c.t==='ann'&&!c.click&&!c.info) continue; if(c.t==='seg'||c.t==='fcu'||c.t==='gearInd') continue; const a=r[2]*r[3]; if(a<ba){ ba=a; best=c; } }
  return best; }
const ptrs=new Map(); let drag=null, pinch=null;
function pickW(e){ if(!D3) return toWorld(e.clientX,e.clientY); if(!CK) return [-1,-1]; const b=ST.getBoundingClientRect(); return CK.pick(((e.clientX-b.left)/b.width)*2-1,-(((e.clientY-b.top)/b.height)*2-1))||[-1,-1]; }
/* 3D: the control under the pointer is outlined, and a press flashes it, so every click visibly lands on something */
const HL=D3?(()=>{ const sv=document.createElementNS('http://www.w3.org/2000/svg','svg'); sv.setAttribute('class','hl3d'); sv.setAttribute('aria-hidden','true');
  Object.assign(sv.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:8,overflow:'visible'});
  sv.innerHTML='<polygon class="hv" fill="rgba(120,200,255,.10)" stroke="rgba(150,215,255,.95)" stroke-width="1.6" stroke-linejoin="round" style="display:none"/><polygon class="fl" fill="rgba(255,255,255,.55)" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" style="display:none"/><g class="mk"></g>'; ST.appendChild(sv);
  const hv=sv.querySelector('.hv'), fl=sv.querySelector('.fl'), mkG=sv.querySelector('.mk'); let hc=null, ft=0, fc=null, mk=null, mkT=0;
  const poly=(c,pad)=>{ if(!CK||!c||!c.r) return null; const r=c.r, b=ST.getBoundingClientRect(), pts=[];
    for(const [x,y] of [[r[0]-pad,r[1]-pad],[r[0]+r[2]+pad,r[1]-pad],[r[0]+r[2]+pad,r[1]+r[3]+pad],[r[0]-pad,r[1]+r[3]+pad]]){ const q=CK.proj(x,y); if(!q) return null; pts.push(((q[0]+1)/2*b.width).toFixed(1)+','+((1-q[1])/2*b.height).toFixed(1)); } return pts.join(' '); };
  return { hover(c){ hc=c; }, flash(c){ fc=c; ft=performance.now(); }, mark(cs,ms){ mk=cs&&cs.length?cs:null; mkT=performance.now()+(ms||5000); if(!mk) mkG.innerHTML=''; },
    tick(){ if(mk){ const now=performance.now(), left=mkT-now; if(left<=0){ mk=null; mkG.innerHTML=''; } else { const a=Math.min(1,left/600), pu=0.6+0.4*Math.sin(now/170);
        mkG.innerHTML=mk.map(c=>{ const q=poly(c,2.4); return q?`<polygon points="${q}" fill="rgba(255,206,64,${(0.13*a).toFixed(3)})" stroke="rgba(255,206,64,${(a*pu).toFixed(3)})" stroke-width="3.2" stroke-linejoin="round"/>`:''; }).join(''); } }
      const p=hc&&poly(hc,0.8); if(p){ hv.setAttribute('points',p); hv.style.display=''; } else hv.style.display='none';
      const a=fc?1-(performance.now()-ft)/260:0; if(a>0){ const q=poly(fc,0.4); if(q){ fl.setAttribute('points',q); fl.style.display=''; fl.style.opacity=a.toFixed(2); } } else { fl.style.display='none'; fc=null; } } }; })():null;
if(D3){ const PT=ST;
  PT.addEventListener('pointerdown',e=>{ if(e.target.closest('button,select,a,input,.more,.pill,.tpad,.tring')) return; ctx(); if(AC&&AC.state==='suspended') AC.resume();
    ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(ptrs.size===2){ const p=[...ptrs.values()]; pinch={d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}; drag=null; return; }
    const [wx,wy]=pickW(e); const c=hit(wx,wy); try{ PT.setPointerCapture(e.pointerId); }catch(_){}
    if(c){ e.preventDefault(); drag={c,x0:e.clientX,y0:e.clientY,wx,wy,moved:false,acc:0}; press(c,wx,wy,e); HL.flash(c); if(e.pointerType==='touch'&&navigator.vibrate) try{ navigator.vibrate(12); }catch(_){} } else drag={look:true,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY}; });
  PT.addEventListener('pointermove',e=>{ if(ptrs.has(e.pointerId)) ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&ptrs.size===2){ const p=[...ptrs.values()], d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y); if(d>10&&CK){ CK.zoom(pinch.d/d); pinch.d=d; } return; }
    if(!drag){ if(e.pointerType==='mouse'){ const [wx,wy]=pickW(e); const c=hit(wx,wy); PT.style.cursor=c?(c.t==='thr'?'ns-resize':c.t==='knob'||c.t==='sel'||c.t==='selF'?'ew-resize':'pointer'):'grab'; HL.hover(c); if(c!==hovC){ hovC=c; if(c&&c.t!=='mkey') tip(c); } } return; }
    if(drag.look){ if(CK) CK.drag(e.clientX-drag.x,e.clientY-drag.y); drag.x=e.clientX; drag.y=e.clientY; return; }
    dragCtl(drag,e,e.clientX-drag.x0,e.clientY-drag.y0); });
  const end=e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=null; if(drag){ if(drag.c) release(drag.c,drag); drag=null; } };
  PT.addEventListener('pointerup',end); PT.addEventListener('pointercancel',end); PT.addEventListener('pointerleave',()=>HL.hover(null));
  /* double click / double tap on the panel (not on a control): lean in to look closer there, and again to lean back */
  { let lt=0, lx=0, ly=0; PT.addEventListener('pointerup',e=>{ if(e.target.closest('button,select,a,input,.more,.pill,.tpad,.tring,.mcduov')) return; const t=performance.now(), [wx,wy]=pickW(e);
      if(t-lt<330&&Math.hypot(e.clientX-lx,e.clientY-ly)<24&&!hit(wx,wy)&&CK&&wx>=0){ CK.focus(wx,wy); lt=0; return; } lt=t; lx=e.clientX; ly=e.clientY; }); }
  PT.addEventListener('wheel',e=>{ if(e.target.closest('.more,.drawer')) return; e.preventDefault(); const [wx,wy]=pickW(e); const c=hit(wx,wy);
    if(c&&(c.t==='knob'||c.t==='sel'||c.t==='selF'||c.t==='cont'||c.t==='thr')){ turn(c,e.deltaY<0?1:-1,e.shiftKey); dirty.all=true; return; } if(CK) CK.zoom(e.deltaY<0?0.9:1.11); },{passive:false}); }
VP.addEventListener('pointerdown',e=>{
  ctx(); if(AC&&AC.state==='suspended') AC.resume();
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2){ const p=[...ptrs.values()]; pinch={d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),cx:(p[0].x+p[1].x)/2,cy:(p[0].y+p[1].y)/2}; if(drag&&drag.c) drag.c.up&&0; drag=null; return; }
  const [wx,wy]=toWorld(e.clientX,e.clientY); const c=hit(wx,wy);
  try{ VP.setPointerCapture(e.pointerId); }catch(_){}
  if(c){ e.preventDefault(); drag={c,x0:e.clientX,y0:e.clientY,wx,wy,moved:false,t0:performance.now(),acc:0}; press(c,wx,wy,e); }
  else drag={pan:true,x0:e.clientX,y0:e.clientY,tx:Z.tx,ty:Z.ty,moved:false};
});
VP.addEventListener('pointermove',e=>{
  if(ptrs.has(e.pointerId)) ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptrs.size===2){ const p=[...ptrs.values()], d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y); if(d>10){ zoomAt(pinch.cx,pinch.cy,d/pinch.d); pinch.d=d; } return; }
  if(!drag){ hover(e); return; }
  const dx=e.clientX-drag.x0, dy=e.clientY-drag.y0; if(Math.hypot(dx,dy)>4) drag.moved=true;
  if(drag.pan){ if(drag.moved){ Z.tx=drag.tx+dx; Z.ty=drag.ty+dy; Z.free=true; ST.classList.add('zoomed'); clampPan(); apply(true); } return; }
  dragCtl(drag,e,dx,dy);
});
const endP=e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=null; if(drag){ if(drag.c) release(drag.c,drag); drag=null; } };
VP.addEventListener('pointerup',endP); VP.addEventListener('pointercancel',endP);
VP.addEventListener('dblclick',e=>{ const [wx,wy]=toWorld(e.clientX,e.clientY); if(hit(wx,wy)) return; if(Z.free) layout(false); else zoomAt(e.clientX,e.clientY,2); });
VP.addEventListener('wheel',e=>{ const [wx,wy]=toWorld(e.clientX,e.clientY); const c=hit(wx,wy); e.preventDefault();
  if(c&&(c.t==='knob'||c.t==='sel'||c.t==='selF'||c.t==='cont'||c.t==='thr')){ const d=e.deltaY<0?1:-1; turn(c,d,e.shiftKey); dirty.all=true; return; }
  zoomAt(e.clientX,e.clientY,e.deltaY<0?1.15:1/1.15); },{passive:false});
function guardOK(c){ if(!c.guard) return true; const t=performance.now(); if(c.gOpenT&&t-c.gOpenT<4000){ c.gOpenT=0; return true; } c.gOpenT=t; tip(c,'Guard lifted: click again'); return false; }
function press(c,wx,wy,e){
  const r=c.r, fx=(wx-r[0])/r[2], fy=(wy-r[1])/r[3];
  snd('click'); if(CTL&&CTL.press) CTL.press(c);
  switch(c.t){
    case 'pb': if(!guardOK(c)) break; if(c.on) c.on(); else if(c.once){ A.sw[c.k]=1; } else A.sw[c.k]=A.sw[c.k]?0:1; tip(c); break;
    case 'mom': if(!guardOK(c)) break; if(c.down) c.down(); if(c.k){ if(c.latch) A.sw[c.k]=1; else A.sw[c.k]=1; } break;
    case 'ann': if(c.click) c.click(); else if(c.info) tip(c); break;
    case 'act': c.on(); tip(c); break;
    case 'bar': c.on(); tip(c); break;
    case 'key': c.on(); break;
    case 'mkey': openMcdu(c.side); break;
    case 'sel': { const n=c.pos.length; A.sw[c.k]=clamp(A.sw[c.k]+(fx<0.5?-1:1),0,n-1); tip(c); break; }
    case 'selF': { const n=c.pos.length; c.set(clamp(c.get()+(fx<0.5?-1:1),0,n-1)); tip(c); break; }
    case 'cont': { A.sw[c.k]=clamp(+(A.sw[c.k]+(fx<0.5?-c.step:c.step)).toFixed(2),c.lo,c.hi); break; }
    case 'knob': if(fy<0.5) c.pull&&c.pull(); else c.push&&c.push(); tip(c); break;
    case 'tog': { const n=c.vals.length, cur=c.get?c.get():A.sw[c.k], i=c.vals.indexOf(cur); let ni;
      const f=c.horiz?fx:fy;
      if(n===2) ni=i===0?1:0; else ni=f<0.36?0:f>0.64?2:1;
      if(c.horiz&&n===3) ni=f<0.36?2:f>0.64?0:1;
      const v=c.vals[ni]; if(c.set) c.set(v); else A.sw[c.k]=v; tip(c); break; }
    case 'lever': lever(c,fy); break;
    case 'thr': drag.thr=true; drag.tla0=UI.tla[c.i]; drag.both=!e.shiftKey; break;
    case 'stick': drag.stick=true; break;
    case 'tiller': drag.tiller=true; break;
  }
  dirty.all=true;
}
function release(c,dr){
  if(c.t==='mom'){ if(c.k&&!c.latch) A.sw[c.k]=0; if(c.k==='apuS') A.sw.apuS=0; }
  if(c.t==='stick'){ UI.inp.stick=null; }
  if(c.t==='tiller'){ UI.inp.tiller=0; }
  dirty.all=true;
}
function dragCtl(dr,e,dx,dy){
  const c=dr.c;
  if(c.t==='thr'){ const h=c.r[3]*Z.s; let v=clamp(dr.tla0-dy/h*80,M.gnd?-20:0,45); for(const d of (CF&&CF.detents||[0,25,35,45])) if(Math.abs(v-d)<2.2) v=d; if(CF&&CF.thrDrag){ CF.thrDrag(c.i,v,dr.both); return; } if(dr.both) UI.tla=[v,v]; else UI.tla[c.i]=v; return; }
  if(c.t==='stick'){ const R=40; UI.inp.stick={x:clamp(dx/R,-1,1),y:clamp(dy/R,-1,1)}; return; }
  if(c.t==='tiller'){ UI.inp.tiller=clamp(dx/60,-1,1); return; }
  if(c.t==='knob'||c.t==='sel'||c.t==='selF'||c.t==='cont'){ dr.acc+=e.movementX||0; const step=14; while(Math.abs(dr.acc)>=step){ const d=Math.sign(dr.acc); dr.acc-=d*step; turn(c,d,false); } }
}
function turn(c,d,big){
  if(CTL&&CTL.turn) CTL.turn(c,d);
  if(c.t==='knob'){ c.turn&&c.turn(d*(big?10:1)); tip(c); }
  else if(c.t==='sel'){ A.sw[c.k]=clamp(A.sw[c.k]+d,0,c.pos.length-1); tip(c); }
  else if(c.t==='selF'){ c.set(clamp(c.get()+d,0,c.pos.length-1)); tip(c); }
  else if(c.t==='cont'){ A.sw[c.k]=clamp(+(A.sw[c.k]+d*c.step).toFixed(2),c.lo,c.hi); }
  else if(c.t==='thr'){ UI.tla=UI.tla.map(v=>clamp(v+d*2.5,M.gnd?-20:0,45)); }
}
function lever(c,fy){
  if(CF&&CF.lever&&CF.lever(c,fy,X)) return;
  if(c.kind==='gear'){ A.sw.gearLv=A.sw.gearLv?0:1; say('Gear lever '+(A.sw.gearLv?'DOWN':'UP')); }
  if(c.kind==='flaps'){ A.sw.flapLv=clamp(A.sw.flapLv+(fy<0.5?-1:1),0,4); flapSay(); }
  if(c.kind==='spd'){ if(fy<0.25){ A.sw.spArm=A.sw.spArm?0:1; if(A.sw.spArm) A.sw.spdBrk=0; } else { A.sw.spArm=0; A.sw.spdBrk=clamp(+(A.sw.spdBrk+(fy<0.6?-0.5:0.5)).toFixed(1),0,1); } }
  if(c.kind==='park'){ A.sw.park=A.sw.park?0:1; say('Parking brake '+(A.sw.park?'ON':'OFF')); }
}
/* tooltips: what a control is and what it is set to */
const TIP=$('tip'); let tipT=0, shT=0;
function tipText(c){ const n=c.id.split('|')[1];
  if(c.say){ const t=c.say; c.say=null; return t; }
  if(c.info) return c.info();
  if(c.t==='sel') return n+': '+c.pos[A.sw[c.k]];
  if(c.t==='selF') return n+': '+c.pos[c.get()];
  if(c.t==='tog'){ const v=c.get?c.get():A.sw[c.k]; return n+': '+(c.lab?c.lab[c.vals.indexOf(v)]:v); }
  if(c.t==='knob'&&c.tip) return c.tip();
  if(c.t==='cont') return n+': '+Math.round(18+12*A.sw[c.k])+' °C';
  if(c.t==='pb'&&c.k) return n+': '+(A.sw[c.k]?(c.dn&&c.dn[0]==='ON'?'ON':'ON / AUTO'):'OFF');
  return n; }
function tip(c,txt){ if(!c.r) return; if(TIP.classList.contains('shw')){ TIP.classList.remove('shw'); clearTimeout(shT); } if(D3){ TIP.textContent=txt||tipText(c); TIP.hidden=false; TIP.style.left='50%'; TIP.style.top='12px'; TIP.style.transform='translateX(-50%)'; clearTimeout(tipT); tipT=setTimeout(()=>TIP.hidden=true,1800); return; } TIP.textContent=txt||tipText(c); TIP.hidden=false; const b=VP.getBoundingClientRect(), sb=ST.getBoundingClientRect();
  const x=c.r[0]*Z.s+Z.tx+b.left-sb.left, y=c.r[1]*Z.s+Z.ty+b.top-sb.top; TIP.style.left=Math.round(clamp(x,4,sb.width-200))+'px'; TIP.style.top=Math.round(Math.max(4,y-26))+'px'; clearTimeout(tipT); tipT=setTimeout(()=>TIP.hidden=true,1800); }
let hovC=null; function hover(e){ if(e.pointerType!=='mouse') return; const [wx,wy]=toWorld(e.clientX,e.clientY); const c=hit(wx,wy); VP.style.cursor=c?(c.t==='thr'?'ns-resize':c.t==='knob'||c.t==='sel'||c.t==='selF'?'ew-resize':'pointer'):(Z.free?'grab':'default'); if(c!==hovC){ hovC=c; if(c&&c.t!=='mkey') tip(c); } }
const mcApi={say:m=>say(m),perf:d=>{ const a=M.ap; if(d.v1) a.v1=d.v1; if(d.vr) a.vr=d.vr; if(d.v2) a.v2=d.v2; a.thrRed=d.thrRed; a.acc=d.acc; M.flx=d.flex||0; if(d.ldgConf) A.sw.ldgF3=d.ldgConf==='3'?1:0; },weights:d=>{ if(d.zfw) A.zfw=d.zfw; },dirTo:()=>{ if(!M.gnd){ M.ap.lat='NAV'; M.ap.latArm=''; M.ap.hdg.preset=false; } }};

/* Safari (iPad / iPhone) zooms the whole web page on a pinch and on a double tap unless told not to; that only magnifies the
   picture (blurred text). Inside the cockpit the pinch must zoom the cockpit itself: block the page zoom here and use the
   gesture's own scale. */
{ let g0=1;
  ST.addEventListener('gesturestart',e=>{ e.preventDefault(); g0=1; },{passive:false});
  ST.addEventListener('gesturechange',e=>{ e.preventDefault(); const f=e.scale/g0; g0=e.scale; if(D3){ if(CK) CK.zoom(1/f); } else zoomAt(e.clientX||ST.clientWidth/2,e.clientY||ST.clientHeight/2,f); },{passive:false});
  ST.addEventListener('gestureend',e=>e.preventDefault(),{passive:false});
  ST.addEventListener('touchmove',e=>{ if(e.touches.length>1) e.preventDefault(); },{passive:false});
  let lastT=0; ST.addEventListener('touchend',e=>{ const t=Date.now(); if(t-lastT<320&&e.changedTouches.length===1) e.preventDefault(); lastT=t; },{passive:false}); }

/* ================= the big MCDU: a tap on either MCDU opens it full size ================= */
const MCDU_HIT=[0,1].map(side=>({t:'mkey',side,id:CDU_ID[side]+'|'+(CF?'CDU':'MCDU'),r:RECT[CDU_ID[side]]?RECT[CDU_ID[side]].slice(1,5):null}));
let MOV=null;
function openMcdu(side){
  if(!MOV){
    MOV=document.createElement('div'); MOV.className='mcduov'+(CF?' '+CF.cduCls:''); MOV.setAttribute('role','dialog'); MOV.setAttribute('aria-label',CF?'CDU':'MCDU');
    const fk=[['DIR','PROG','PERF','INIT','DATA',''],['F-PLN','RAD NAV','FUEL PRED','SEC F-PLN','ATC COMM','MCDU MENU']];
    const L6=n=>Array.from({length:6},(_,i)=>`<button type="button" data-k="${n}${i+1}" class="lsk" aria-label="${n==='L'?'Left':'Right'} line key ${i+1}"></button>`).join('');
    MOV.innerHTML=`<div class="mtop"><div class="mtabs" role="tablist"><button type="button" class="on" data-t="live" role="tab">MCDU · this flight</button><button type="button" data-t="tr" role="tab">MCDU trainer (guided tasks)</button></div><button type="button" class="mx" aria-label="Close">×</button></div>
      <div class="mpane" data-p="live"><div class="mu"><div class="mscr"><div class="lcol">${L6('L')}</div><canvas width="640" height="640"></canvas><div class="lcol">${L6('R')}</div></div>
      <div class="mfk">${fk.flat().map(k=>k?`<button type="button" data-k="${k}">${k.replace(' ','<br>')}</button>`:'<span></span>').join('')}</div>
      <div class="mkb"><div class="mnav"><button type="button" data-k="AIRPORT">AIR<br>PORT</button><span></span><button type="button" data-k="←">←</button><button type="button" data-k="↑">↑</button><button type="button" data-k="→">→</button><button type="button" data-k="↓">↓</button>
        ${['1','2','3','4','5','6','7','8','9','.','0','+/-'].map(k=>`<button type="button" class="num" data-k="${k}">${k}</button>`).join('')}</div>
        <div class="mabc">${'ABCDEFGHIJKLMNOPQRSTUVWXY'.split('').map(k=>`<button type="button" data-k="${k}">${k}</button>`).join('')}${['Z','/','SP','OVFY','CLR'].map(k=>`<button type="button" data-k="${k}">${k==='OVFY'?'OVFY':k}</button>`).join('')}</div></div>
      <p class="mhint">Type with the keys (or your keyboard), then press a line key beside the field. CLR clears the scratchpad. This MCDU flies the aircraft: F-PLN, DIR TO, PERF and RAD NAV are used by the autopilot.</p></div></div>
      <div class="mpane" data-p="tr" hidden><iframe title="MCDU trainer" loading="lazy"></iframe></div>`;
    if(CF) MOV.innerHTML=CF.cduHTML();
    ST.appendChild(MOV);
    const cv=MOV.querySelector('canvas'), g=cv.getContext('2d',{alpha:false});
    MOV._draw=()=>{ if(CF){ CF.draw.mcdu(g,cv,{pwr:true,mcdu:CF.cdu.render(K,M,A),exec:!!K.exec}); MOV.classList.toggle('xon',!!K.exec); } else DSP.mcdu(g,cv,{pwr:true,mcdu:MC.render(K,M,A,+MOV.dataset.side||0)}); };
    MOV.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
      if(b.classList.contains('mx')){ closeMcdu(); return; }
      if(b.dataset.t){ MOV.querySelectorAll('.mtabs button').forEach(x=>x.classList.toggle('on',x===b)); MOV.querySelectorAll('.mpane').forEach(p=>p.hidden=p.dataset.p!==b.dataset.t);
        if(b.dataset.t==='tr'){ const f=MOV.querySelector('iframe'); if(!f.src){ f.src=CF&&CF.trainer||'mcdu.html'; f.onload=()=>{ try{ const d=f.contentDocument, st=d.createElement('style'); st.textContent='header.site,.sitefoot,.skip,.trnav,.lhead,.snav,.nsearch,#how,.note{display:none!important} body{background:#0e1216} .page{padding-top:8px!important}'; d.head.appendChild(st); }catch(_){} }; } } return; }
      const k=b.dataset.k; if(!k) return; snd('click'); (CF?CF.cdu:MC).key(K,k,M,A,mcApi); MOV._draw(); dirty.all=true; });
    ['pointerdown','pointermove','pointerup','wheel','dblclick'].forEach(t=>MOV.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
    MOV.addEventListener('keydown',e=>e.stopPropagation());
    window.addEventListener('keydown',e=>{ if(!MOV||MOV.hidden||typing(e)) return; let k=null;
      if(e.key==='Escape'){ closeMcdu(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if(/^[a-zA-Z0-9]$/.test(e.key)) k=e.key.toUpperCase(); else if(e.key==='/'||e.key==='.') k=e.key; else if(e.key===' ') k='SP'; else if(e.key==='Backspace'||e.key==='Delete') k='CLR'; else if(e.key==='-'||e.key==='+') k=e.key;
      if(k){ e.preventDefault(); e.stopImmediatePropagation(); (CF?CF.cdu:MC).key(K,k,M,A,mcApi); MOV._draw(); } },true);
  }
  MOV.hidden=false; MOV.dataset.side=side; MOV._draw(); MOV._t=setInterval(()=>{ if(!MOV.hidden) MOV._draw(); },1000);
}
function closeMcdu(){ if(!MOV) return; MOV.hidden=true; clearInterval(MOV._t); dirty.all=true; }

/* ================= flight-control pads below the cockpit ================= */
(function(){ const st=$('stick'); if(!st) return; const dot=st.querySelector('.dot'); let id=null;
  const mv=e=>{ const b=st.getBoundingClientRect(), R=b.width/2; let x=(e.clientX-b.left-R)/R, y=(e.clientY-b.top-R)/R; const m=Math.hypot(x,y); if(m>1){ x/=m; y/=m; } UI.inp.stick={x,y}; dot.style.transform=`translate(${x*R*0.75}px,${y*R*0.75}px)`; };
  st.addEventListener('pointerdown',e=>{ id=e.pointerId; st.setPointerCapture(id); mv(e); }); st.addEventListener('pointermove',e=>{ if(e.pointerId===id) mv(e); });
  const up=e=>{ if(e.pointerId!==id) return; id=null; UI.inp.stick=null; dot.style.transform=''; }; st.addEventListener('pointerup',up); st.addEventListener('pointercancel',up); })();
(function(){ const box=$('thrBox'); if(!box) return; const marks=[[45,'TOGA'],[35,'FLX/MCT'],[25,'CL'],[0,'IDLE'],[-20,'REV']];
  const yOf=v=>(1-(v+20)/65)*100;
  for(const i of [0,1]){ const lv=document.createElement('div'); lv.className='lv'; lv.innerHTML='<b></b>'+(i?marks.map(([v,t])=>`<span style="top:${yOf(v)}%">${t}</span>`).join(''):''); box.appendChild(lv);
    const b=lv.querySelector('b'); let id=null;
    const mv=e=>{ const r=lv.getBoundingClientRect(); let v=45-(e.clientY-r.top)/r.height*65; v=clamp(v,M.gnd?-20:0,45); for(const d of [0,25,35,45]) if(Math.abs(v-d)<2.5) v=d; UI.tla=[v,v]; };
    lv.addEventListener('pointerdown',e=>{ id=e.pointerId; lv.setPointerCapture(id); mv(e); }); lv.addEventListener('pointermove',e=>{ if(e.pointerId===id) mv(e); }); lv.addEventListener('pointerup',()=>id=null);
    lv._b=b; }
  setInterval(()=>{ box.querySelectorAll('.lv').forEach((lv,i)=>{ lv._b.style.top=`calc(${yOf(UI.tla[i])}% - 11px)`; }); },100); })();
{ const b=$('brk'); if(b){ const on=()=>{ UI.inp.brkHeld=true; }, off=()=>{ UI.inp.brkHeld=false; }; b.addEventListener('pointerdown',on); b.addEventListener('pointerup',off); b.addEventListener('pointerleave',off); } }

/* ================= shell: toolbar, drawer panes, messages ================= */
function say(m,cls,ms){ if(SH&&SH.say) SH.say(T(m),cls||'',ms||3200); }
function setStat(){ const s=$('stat'); if(!s) return; const t=UI.crashed?T('Crashed'):UI.paused?T('Paused'):M.gnd?T('On ground'):T('Flying'); if(s.textContent!==t) s.textContent=t; s.className='status '+(UI.crashed?'bad':'ok'); }
function pause(){ UI.paused=!UI.paused; setStat(); if(CH) CH.sync(); }
let CH=null;
if(SH){ SH.init(); CH=SH.chrome({paused:()=>UI.paused,pause,restart:()=>reset(UI.start),sound:()=>UI.sound,setSound:v=>{ UI.sound=v; },refit:()=>layout(true)});
  SH.pane('fl',el=>{ const L_=[['v1cut','Engine 1 failure at V1 (next take-off)'],['hydGY','Green + yellow hydraulics (G+Y SYS LO PR)'],['eng1','Engine 1 failure'],['fire1','Engine 1 fire'],['fire2','Engine 2 fire'],['fire1x','Engine 1 fire that does not go out'],['fire2x','Engine 2 fire that does not go out'],['fireApu','APU fire'],['smokeFwd','Forward cargo smoke'],['smokeAft','Aft cargo smoke'],['gen1','Generator 1'],['idg1','IDG 1 oil pressure'],['acBus1','AC BUS 1'],['bothGen','Both generators'],['hydG','Green hydraulics'],['hydY','Yellow hydraulics'],['gOvht','Green reservoir overheat'],['yOvht','Yellow reservoir overheat'],['bOvht','Blue reservoir overheat'],['gearUpl','Landing gear does not uplock'],['gearDnl','Landing gear does not downlock'],['edp1','Engine 1 pump (green)'],['bscu','Brakes: both BSCU channels (anti-skid and steering)'],['nws','Nose wheel steering'],['fmgc1','FMGC 1'],['fmgc2','FMGC 2'],['ap1f','AP 1'],['ap2f','AP 2'],['locTx','ILS localizer transmitter (ground)'],['gsTx','ILS glideslope transmitter (ground)'],['fuelL1','Left tank pump 1'],['bleed1','Engine 1 bleed'],['pack1','Pack 1'],['elac1','ELAC 1'],['sec1','SEC 1'],['ir1','IR 1'],['ir2','IR 2'],['adr1','ADR 1'],['adr2','ADR 2'],['adr3','ADR 3'],['decomp','Decompression'],['cabLeak','Slow cabin leak'],['oilT2','Engine 2 oil high temperature (reduce thrust, keep it running)'],['vib2','Engine 2 high vibration (reduce thrust, keep it running)'],['ws','Windshear (next approach or take-off, below 1,000 ft)'],['tcas','TCAS intruder (head-on, about your level)'],['terr','Terrain ahead (EGPWS escape, ridge 6 NM ahead)'],['upNH','Upset: nose high, low speed'],['upNL','Upset: nose low, steep bank']];
    const WH=[['now','Now'],['v1','At V1'],['to400','400 ft after take-off'],['app1000','1,000 ft on the approach'],['fin600','600 ft on final'],['t60','In 60 seconds']];
    UI.armed=UI.armed||[]; UI.when=UI.when||'now';
    el.innerHTML='<div class="sgrp">'+T('Failures')+'</div><label class="fwhen">'+T('When')+' <select id="flWhen">'+WH.map(([k,t])=>`<option value="${k}"${UI.when===k?' selected':''}>${T(t)}</option>`).join('')+'</select></label><p class="farm" id="flArm"></p><div class="fbtns">'+L_.map(([k,t])=>`<button type="button" data-f="${k}" class="${A.fail[k]?'on':''}">${t}</button>`).join('')+'<button type="button" class="rs" data-f="__clr">Clear all failures</button></div>';
    const lab=k=>(L_.find(x=>x[0]===k)||[k,k])[1], whenT=w=>(WH.find(x=>x[0]===w)||['',''])[1];
    UI.flPaint=()=>{ const a=el.querySelector('#flArm'); if(!a) return; a.innerHTML=UI.armed.length?T('Armed')+': '+UI.armed.map((x,i)=>`<button type="button" class="farmx" data-i="${i}" title="${T('Cancel')}">${T(lab(x.k))} · ${T(whenT(x.w))} ✕</button>`).join(' '):'';
      a.querySelectorAll('.farmx').forEach(b=>b.onclick=()=>{ UI.armed.splice(+b.dataset.i,1); UI.flPaint(); }); el.querySelectorAll('button[data-f]').forEach(x=>x.classList.toggle('on',!!A.fail[x.dataset.f])); };
    el.querySelector('#flWhen').onchange=e=>{ UI.when=e.target.value; };
    UI.flPaint();
    el.querySelectorAll('button[data-f]').forEach(b=>b.onclick=()=>{ const k=b.dataset.f;
      if(k!=='__clr'&&k!=='v1cut'&&UI.when!=='now'&&!A.fail[k]){ UI.armed.push({k,w:UI.when}); if(UI.when==='t60') UI.armT=UI.t+60; say(T(lab(k))+' · '+T(whenT(UI.when))); UI.flPaint(); return; }
      if(k==='v1cut'){ UI.v1cut=!UI.v1cut; A.fail.v1cut=UI.v1cut; say(UI.v1cut?'Engine 1 will fail at V1 on the next take-off':'V1 cut cancelled'); el.querySelectorAll('button[data-f]').forEach(x=>x.classList.toggle('on',!!A.fail[x.dataset.f])); return; }
      if(k==='hydGY'){ const on=!A.fail.hydGY; A.fail.hydGY=on; A.fail.hydG=on; A.fail.hydY=on; el.querySelectorAll('button[data-f]').forEach(x=>x.classList.toggle('on',!!A.fail[x.dataset.f])); return; }
      if(k==='__clr'){ UI.v1cut=false; UI.armed=[]; if(UI.flPaint) setTimeout(UI.flPaint); A.fail={}; if(GPW) GPW.reset(); A.idgOK=[true,true]; A.eng.forEach(e=>{ e.fail=false; e.fire=false; }); A.apu.fire=false; A.irs.forEach(r=>{ if(r.st===4) r.st=0; }); } else if(k==='upNH'||k==='upNL'){ applyFail(k); } else { A.fail[k]=!A.fail[k]; if(k==='decomp'&&A.fail[k]) say('Decompression'); }
      el.querySelectorAll('button[data-f]').forEach(x=>x.classList.toggle('on',!!A.fail[x.dataset.f])); }); });
  SH.pane('sp',el=>{ if(CF&&CF.speedsPane){ CF.speedsPane(el,X); return; } const s=M.spds||{}; const r=(t,v)=>`<div class="row"><span>${t}</span><b>${v==null?'—':Math.round(v)+' kt'}</b></div>`;
    el.innerHTML='<div class="sgrp">Speeds at '+(A.gw/1000).toFixed(1)+' t</div>'+r('V1',K.d.v1)+r('VR',K.d.vr)+r('V2',K.d.v2)+r('VS1G (this config)',s.vs1g)+r('VLS',s.vls)+r('F',s.F)+r('S',s.S)+r('Green dot',s.gd)+r('VFE (this config)',s.vfe)+r('VMO','350')+'<p class="pdisc">MMO 0.82. VLE 280 kt, VLO 250 kt (retraction 220 kt). VFE: 1 230, 1+F 215, 2 200, 3 185, FULL 177 kt.</p>'; });
}
/* the Checklist tab (a320ck.js): the standard A320 normal checklist or the student's own, ticked from the systems' state */
var ACK=null;
if(!CF&&window.A320CK&&$('tabCk')){ try{ ACK=A320CK.mount({box:$('tabCk'),L:x=>LB.L?LB.L(x):(x&&x.en)||x,X,start:()=>UI.start,show:(id,t)=>showCtl(id,t)});
    if(SH) SH.pane('ck',()=>{ if(ACK) ACK.render(); }); if(LB.onLang) LB.onLang(()=>{ if(ACK) ACK.render(); });
    { const DK='nordap.a320drawer'; let pr=null; try{ pr=localStorage.getItem(DK); }catch(e){}
      if(CH&&CH.setDrawer&&(pr==='1'||(pr==null&&innerWidth>=1100&&innerHeight>=560))) CH.setDrawer(true);
      const bD=$('bDrawer'); if(bD) bD.addEventListener('click',()=>setTimeout(()=>{ try{ localStorage.setItem(DK,$('drawer').classList.contains('open')?'1':'0'); }catch(e){} },0)); } }catch(e){ console.warn('A320 checklist',e); ACK=null; } }
function applyFail(k){
  /* upsets for recovery practice: the autopilot is lost and the aircraft is put in the attitude; laws and protections act as they would */
  if(k==='upNH'||k==='upNL'){ if(M.gnd) return; const ap=M.ap; ap.ap1=ap.ap2=false; UI.apOffT=3;
    if(k==='upNH'){ M.gam=20*D2R; M.phi=20*D2R; M.ias=Math.max(150,Math.min(M.ias,210)); } else { M.gam=-10*D2R; M.phi=70*D2R; }
    M.th=M.gam+M.alpha*Math.cos(M.phi); M.fbw.thHold=M.th; M.fbw.phiHold=M.phi; say(k==='upNH'?'Upset: nose high':'Upset: nose low'); return; }
  if(k==='hydGY'){ A.fail.hydGY=A.fail.hydG=A.fail.hydY=true; return; } A.fail[k]=true; if(k==='decomp') say('Decompression'); }
/* GPWS, reactive windshear and TCAS (a320gpws.js) */
var GPW=null; if(!CF&&window.A320GPWS){ GPW=A320GPWS.create(X,{say:t=>{ if(UI.sound) say2(t); }}); }
/* auto-fly (a320auto.js): a second pilot flies by hand while the student works the checklists; the AP stays the student's */
var AFY=null;
if(!CF&&window.A320AUTO){ AFY=A320AUTO.create(X,{L:x=>LB.L?LB.L(x):(x&&x.en)||x,say:m=>say(m,'',3600),changed:()=>afBan(true),phase:ph=>{ const k={hold:'lineup',down:'appr',final:'ldg',exit:'aldg'}[ph]; if(k&&ACK&&ACK.open) ACK.open(k); }});
  const b=$('bAuto'); if(b){ b.hidden=false; b.onclick=()=>{ AFY.toggle(); b.setAttribute('aria-pressed',AFY.on); afBan(true); }; }
  const st=document.createElement('style'); st.textContent=`.ckp .a3af{position:absolute;left:8px;top:8px;z-index:7;max-width:min(460px,62%);background:rgba(8,12,16,.88);border:1px solid rgba(47,209,123,.65);border-radius:9px;padding:6px 9px;color:#d9fbe8;font:600 12px/1.35 var(--f-body);display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.ckp .a3af[hidden]{display:none}.ckp .a3af b{color:#2fd17b;letter-spacing:.06em;font-size:10.5px;text-transform:uppercase}.ckp .a3af .q{flex-basis:100%;color:#ffe29a;font-weight:700}.ckp .a3af .q:empty,.ckp .a3af .n:empty{display:none}.ckp .a3af .n{flex-basis:100%;color:#9fb0bd;font-weight:500;font-size:11px}
.ckp .a3af button{font:700 12px var(--f-body);padding:5px 12px;border-radius:7px;border:1px solid #2fd17b;background:#2fd17b;color:#05170c;cursor:pointer}
.ckp .stage.zoomed .a3af{left:112px}@media (max-height:500px){.ckp .a3af{font-size:11px;padding:4px 7px}}`; document.head.appendChild(st);
  const bn=document.createElement('div'); bn.className='a3af'; bn.id='a3af'; bn.hidden=true; bn.setAttribute('aria-live','polite'); ST.appendChild(bn);
  bn.addEventListener('click',e=>{ const x=e.target.closest('button[data-af]'); if(x){ AFY.action(x.dataset.af); afBan(true); } });
  ['pointerdown','pointerup','dblclick','wheel'].forEach(t=>bn.addEventListener(t,e=>e.stopPropagation()));
}
let afT=0, afH='';
function afBan(now){ const bn=$('a3af'); if(!bn||!AFY) return; if(!now&&(afT+=0.1)<0.5) return; afT=0;
  const s=AFY.status(), b=$('bAuto'); if(b&&b.getAttribute('aria-pressed')!==String(!!s)) b.setAttribute('aria-pressed',!!s);
  if(!s){ if(!bn.hidden) bn.hidden=true; afH=''; return; }
  const h=`<b>${T('Auto-fly')}</b><span>${s.t}</span>${s.btn?`<button type="button" data-af="${s.btn[0]}">${s.btn[1]}</button>`:''}<span class="q">${s.req||''}</span><span class="n">${s.ap||''}</span>`;
  if(h!==afH){ afH=h; bn.innerHTML=h; } bn.hidden=false; }
/* Show me: turn the view to the item's controls (one id or several), frame the first and those beside it, and mark every one
   of them until you have found it (about 5 s); the item is named at the top of the cockpit meanwhile */
function showCtl(ids,txt){ ids=[].concat(ids||[]); let cs=ids.map(id=>CT.find(q=>q.id===id&&q.r)||(RECT[id]?{id,r:RECT[id].slice(1,5)}:null)).filter(c=>c&&c.r); if(!cs.length) return;
  if(D3&&CK&&CK.seat<0) cs=cs.slice().sort((a,b)=>(/F\/O/.test(b.id)?1:0)-(/F\/O/.test(a.id)?1:0)); // right seat: the first officer's own knob first
  const ctr=c=>[c.r[0]+c.r[2]/2,c.r[1]+c.r[3]/2], c0=ctr(cs[0]), near=cs.filter(c=>{ const p=ctr(c); return Math.abs(p[0]-c0[0])<270&&Math.abs(p[1]-c0[1])<230; });
  const x0=Math.min(...near.map(c=>c.r[0])), y0=Math.min(...near.map(c=>c.r[1])), x1=Math.max(...near.map(c=>c.r[0]+c.r[2])), y1=Math.max(...near.map(c=>c.r[1]+c.r[3]));
  TIP.textContent=txt||tipText(cs[0]); TIP.classList.add('shw'); TIP.hidden=false; Object.assign(TIP.style,{left:'50%',top:'12px',transform:'translateX(-50%)'}); clearTimeout(tipT); clearTimeout(shT);
  shT=setTimeout(()=>{ TIP.hidden=true; TIP.classList.remove('shw'); },5200);
  if(D3){ const ok=CK&&CK.show&&(CK.show((x0+x1)/2,(y0+y1)/2,x1-x0,y1-y0)||CK.show(c0[0],c0[1],cs[0].r[2],cs[0].r[3])); if(!ok&&CK&&CK.focus) CK.focus(c0[0],c0[1]); if(HL&&HL.mark) HL.mark(cs,5200); return; }
  const fits=(r,a,b,c,d)=>a>=r[0]&&c<=r[0]+r[2]&&b>=r[1]&&d<=r[1]+r[3];
  let best=null, ba=1e12; for(const k in REG){ const r=REG[k]; if(fits(r,x0,y0,x1,y1)&&r[2]*r[3]<ba){ ba=r[2]*r[3]; best=k; } }
  if(!best) for(const k in REG){ const r=REG[k]; if(fits(r,c0[0],c0[1],c0[0],c0[1])&&r[2]*r[3]<ba){ ba=r[2]*r[3]; best=k; } }
  if(best) view(best);
  setTimeout(()=>{ const b=VP.getBoundingClientRect(), sb=ST.getBoundingClientRect(), p=4;
    cs.forEach(c=>{ const el=document.createElement('div'); el.className='a3ring';
      Object.assign(el.style,{left:(c.r[0]*Z.s+Z.tx+b.left-sb.left-p)+'px',top:(c.r[1]*Z.s+Z.ty+b.top-sb.top-p)+'px',width:(c.r[2]*Z.s+2*p)+'px',height:(c.r[3]*Z.s+2*p)+'px'});
      ST.appendChild(el); setTimeout(()=>el.remove(),5000); }); },420); }
$('apSel').value=UI.start; $('apSel').onchange=()=>reset($('apSel').value);
/* live outside view: on by default, off on phones (the King Air rule: a small strip of sky is not worth half the GPU there; they
   get the static sky until the … menu turns it on). Off keeps the window, painted. */
const OTWK=(CF?CF.key:'bb-a320')+'-otw', PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=500;
{ let pr=null; try{ pr=localStorage.getItem(OTWK); }catch(e){} UI.otwLive=pr?pr==='1':!PHONE; }
function otwLiveSync(){ ST.classList.toggle('otwlive',otwReady&&(UI.otwLive||D3)); $('bOtw').setAttribute('aria-pressed',!!UI.otwLive); }
$('bOtw').onclick=()=>{ UI.otwLive=!UI.otwLive; try{ localStorage.setItem(OTWK,UI.otwLive?'1':'0'); }catch(e){} otwLiveSync(); };
$('bAlign').onclick=()=>{ UI.fastAlign=!UI.fastAlign; A.alignK=UI.fastAlign?20:1; $('bAlign').setAttribute('aria-pressed',UI.fastAlign); say(UI.fastAlign?'ADIRS align in about 20 s':'ADIRS align in 7 min, as in the aircraft'); };
$('bPerf').onclick=()=>{ const p=$('perfm'); p.hidden=!p.hidden; $('bPerf').setAttribute('aria-pressed',!p.hidden); };
$('bHelp').onclick=()=>{ if(SH&&SH.help) SH.help(); };
if(SH&&SH.touch) SH.touch({stage:ST,stick:v=>{ UI.inp.stick=v; },rud:v=>{ UI.inp.rud=v; }});

/* ================= outside view ================= */
/* ================= 3D controls (3D page) =================
   Knobs and toggle switches are real 3D parts that turn and flip; lit legends are sharp quads from one text atlas; the
   small read-outs (BAT volts, FCU window, gear lights, lever labels) are their own little textures, redrawn only when they
   change. All knobs are one draw call, all toggles one, all legends one, so the cost is a handful of draw calls. */
let CTL=null; window.__ctl=()=>CTL;
function buildCtl3D(){
  const T=window.THREE; if(!CK||!CK.place||!T) return;
  const scene=CK.scene, PX=12; // atlas / chip pixels per sheet unit
  const hemi=new T.HemisphereLight(0xe8eef5,0x22262c,1.05), sun=new T.DirectionalLight(0xffffff,0.75); sun.position.set(0.6,2.2,1.4); scene.add(hemi,sun,sun.target);
  const vis=k=>{ const p=CK.P&&CK.P[k]; return !p||p.mesh.visible; };
  const inst=(geo,mat,n)=>{ const m=new T.InstancedMesh(geo,mat,Math.max(1,n)); m.count=n; m.frustumCulled=false; m.renderOrder=2; scene.add(m); return m; };
  const tmpM=new T.Matrix4(), tmpR=new T.Matrix4(), tmpS=new T.Matrix4(), tmpQ=new T.Quaternion(), ZA=new T.Vector3(0,0,1), XA=new T.Vector3(1,0,0);
  function frame(pl,rot,axis,sx,sy,sz,lift){ tmpM.copy(pl.b); tmpR.makeRotationAxis(axis,rot); tmpS.makeScale(sx,sy,sz); tmpM.multiply(tmpR).multiply(tmpS);
    const p=pl.p.clone(); if(lift){ const n=new T.Vector3().setFromMatrixColumn(pl.b,2); p.addScaledVector(n,lift); } tmpM.setPosition(p); return tmpM; }
  function colorGeo(g,hex){ const c=new T.Color(hex), n=g.attributes.position.count, a=new Float32Array(n*3); for(let i=0;i<n;i++){ a[i*3]=c.r; a[i*3+1]=c.g; a[i*3+2]=c.b; } g.setAttribute('color',new T.BufferAttribute(a,3)); return g; }
  function merge(list){ let nv=0, ni=0; const gs=list.map(g=>g.index?g:g.toNonIndexed&&g); gs.forEach(g=>{ nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; });
    const P=new Float32Array(nv*3), N=new Float32Array(nv*3), C=new Float32Array(nv*3), I=new Uint32Array(ni); let ov=0, oi=0;
    for(const g of gs){ g.computeVertexNormals&&!g.attributes.normal&&g.computeVertexNormals(); const n=g.attributes.position.count;
      P.set(g.attributes.position.array,ov*3); N.set(g.attributes.normal.array,ov*3); C.set(g.attributes.color.array,ov*3);
      if(g.index){ for(let i=0;i<g.index.count;i++) I[oi++]=g.index.array[i]+ov; } else for(let i=0;i<n;i++) I[oi++]=i+ov; ov+=n; }
    const m=new T.BufferGeometry(); m.setAttribute('position',new T.BufferAttribute(P,3)); m.setAttribute('normal',new T.BufferAttribute(N,3)); m.setAttribute('color',new T.BufferAttribute(C,3)); m.setIndex(new T.BufferAttribute(I,1)); return m; }
  const V2=(x,y)=>new T.Vector2(x,y);
  // knob: radius 1, axis +z (out of the panel): dark skirt, fluted-looking body, rounded top, white pointer line
  const kb=new T.LatheGeometry([V2(0,0),V2(1,0),V2(1,0.14),V2(0.8,0.17),V2(0.78,0.72),V2(0.7,0.8),V2(0,0.82)],28); kb.rotateX(Math.PI/2);
  const sk=new T.LatheGeometry([V2(1.0,0.0),V2(1.0,0.14),V2(0.8,0.17)],28); sk.rotateX(Math.PI/2);
  const knobBody=colorGeo(kb,0x3a4047); // whole knob grey; skirt darker drawn on top
  const ptr=colorGeo(new T.BoxGeometry(0.15,0.74,0.04),0xf2f4f6); ptr.translate(0,0.37,0.83);
  const knobGeo=merge([knobBody,colorGeo(sk,0x1c1f24),ptr]);
  // toggle: hex nut on the panel and a rounded bat lever along +z (length 1 after scaling)
  const nut=colorGeo(new T.CylinderGeometry(0.34,0.38,0.09,6),0x8d959e); nut.rotateX(Math.PI/2); nut.translate(0,0,0.045);
  const bat=colorGeo(new T.CylinderGeometry(0.11,0.15,0.92,12),0xd8dde2); bat.rotateX(Math.PI/2); bat.translate(0,0,0.5);
  const tip=colorGeo(new T.SphereGeometry(0.17,12,8),0xeef1f4); tip.translate(0,0,0.96);
  const togGeo=merge([nut,bat,tip]);
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:46,specular:0x555a60});
  const knobs=[], togs=[], caps=[], chips=[], fknobs=[];
  for(const c of OV){ if(!c.r) continue; const [x,y,w,h]=c.r;
    if(c.t==='knob'&&!c.ang&&w/h>0.6&&w/h<1.7){ const pl=CK.place(x+w/2,y+h/2); if(pl) fknobs.push({c,pl,r:Math.min(w,h)*0.44*pl.s,rot:0,push:0,dirty:true}); }
    else if(c.t==='sel'||c.t==='selF'||c.t==='cont'||(c.t==='knob'&&c.ang)){ const pl=CK.place(x+w/2,y+h/2); if(pl) knobs.push({c,pl,r:Math.min(w,h)*0.39*pl.s,last:null}); }
    else if(c.t==='tog'){ const pl=CK.place(x+w/2,y+h/2); if(pl){ const tw=Math.min(w,h*0.7); togs.push({c,pl,w:tw*pl.s,L:Math.min(h*0.55,tw*1.5)*pl.s,last:null}); } }
    else if(c.t==='pb'||c.t==='mom'||c.t==='ann'||c.t==='key'){ const big=!!(c.cls&&c.cls.includes('big')), cap={c,x,y,w,h,big,ann:c.t==='ann',press:0};
      if(c.t==='key'){ cap.up={src:'key',txt:c.id.split('|')[1].replace(' L',''),col:'w',w,h}; }
      else if(big){ if(c.dn) cap.up={src:'dn',txt:c.dn[0],col:c.dn[1],w,h}; }
      else { if(c.up) cap.up={src:'up',txt:c.up[0],col:c.up[1],w,h:h/2}; if(c.dn) cap.dn={src:'dn',txt:c.dn[0],col:c.dn[1],w,h:h/2}; }
      if(cap.up||cap.dn||c.t!=='ann') caps.push(cap); }
    else if(c.t==='seg'||c.t==='gearInd'||c.t==='fcu'||c.t==='bar'||c.t==='thr'||c.t==='lever') chips.push({c,box:chipBox(c),last:null}); }
  // ---- knobs and toggles
  const KM=inst(knobGeo,mat,knobs.length), TM=inst(togGeo,mat,togs.length);
  // FCU-type knobs: round, knurled rim so a turn is visible, pushed and pulled with the click
  const fk=new T.LatheGeometry([V2(0,0),V2(0.94,0),V2(1,0.06),V2(1,0.62),V2(0.92,0.7),V2(0,0.72)],32); fk.rotateX(Math.PI/2);
  const knurl=[]; for(let i=0;i<20;i++){ const b=colorGeo(new T.BoxGeometry(0.08,0.12,0.5),0x5c636b); b.translate(0,1.0,0.36); b.rotateZ(i/20*Math.PI*2); knurl.push(b); }
  const fkGeo=merge([colorGeo(fk,0x30353b),...knurl]);
  const FK=inst(fkGeo,mat,fknobs.length);
  function setFk(i){ const o=fknobs[i]; if(!o.dirty) return false; o.push*=0.8; if(o.push<0.02){ o.push=0; o.dirty=false; }
    FK.setMatrixAt(i,frame(o.pl,o.rot,ZA,o.r,o.r,o.r*0.75*(1-0.35*o.push),0.0002)); return true; }
  // real levers from the model, turning about their own axes (A320 here; other aircraft give CF.levers3d)
  const LD=CF?CF.levers3d:{url:'models/a320-levers.bin?v=1',g:{thr0:{p:[-0.1607,-0.12886,0],a:[0,0,-1]},thr1:{p:[-0.1607,-0.12886,0],a:[0,0,-1]},
      flaps:{p:[0.08696,-0.18768,-0.08],a:[0,0,1]},spd:{p:[0.08696,-0.20617,0.0811],a:[0,0,1],s:[1,0,-1]}},
    ang:{thr0:()=>UI.tla[0],thr1:()=>UI.tla[1],flaps:()=>14*A.sw.flapLv,spd:()=>45*A.sw.spdBrk},mv:{spd:()=>A.sw.spArm?-0.006:0}};
  const LV3=LD&&CK.addLevers?CK.addLevers(LD):null;
  function setLev3(){ if(!LV3) return; for(const k in LD.ang) LV3.set(k,Math.round(LD.ang[k]()*10)/10,LD.mv&&LD.mv[k]?LD.mv[k]():0); }
  function knobAng(c){ return c.t==='sel'?c.ang[A.sw[c.k]]:c.t==='selF'?c.ang[c.get()]:c.t==='cont'?c.ang(A.sw[c.k]):c.ang(); }
  function setKnob(i){ const o=knobs[i], a=knobAng(o.c); if(a==null||a===o.last) return false; o.last=a; KM.setMatrixAt(i,frame(o.pl,-a*Math.PI/180,ZA,o.r,o.r,o.r*0.9,0.0004)); return true; }
  function setTog(i){ const o=togs[i], c=o.c, v=c.get?c.get():A.sw[c.k]; if(v===o.last) return false; o.last=v; const n=c.vals.length, j=c.vals.indexOf(v);
    const ang=n===2?(j===0?-0.6:0.6):(j===0?-0.6:j===1?0:0.6); TM.setMatrixAt(i,frame(o.pl,ang,XA,o.w*0.62,o.w*0.62,o.L,0)); return true; }
  // ---- legend atlas: one cell per (text, colour-independent) shape, white text on transparent, coloured in the shader
  const AT=document.createElement('canvas'); AT.width=2048; AT.height=2048; const ag=AT.getContext('2d'); let sx=0, sy=0, rowH=0; const cells=new Map();
  function cell(txt,w,h){ const key=txt+'|'+Math.round(w*4)+'|'+Math.round(h*4); if(cells.has(key)) return cells.get(key);
    const cw=Math.ceil(w*0.88*PX), ch=Math.ceil(h*0.94*PX); if(sx+cw+8>AT.width){ sx=0; sy+=rowH+10; rowH=0; } if(sy+ch>AT.height) return null;
    const L=String(txt).split('\n'), n=L.length, mw=Math.max(...L.map(t=>t.length)), fs=Math.min(h*0.5/n,w*1.25/Math.max(4,mw),w*0.23)*PX, fh=fs*1.08;
    ag.save(); ag.translate(sx,sy); ag.beginPath(); ag.rect(1,1,cw-2,ch-2); ag.clip(); ag.font='700 '+fs.toFixed(1)+'px Archivo,Arial'; ag.textAlign='center'; ag.textBaseline='middle'; ag.fillStyle='#fff'; ag.shadowColor='rgba(255,255,255,.9)'; ag.shadowBlur=fs*0.22;
    L.forEach((t,i)=>ag.fillText(t,cw/2,ch/2+0.1*PX+(i-(n-1)/2)*fh)); ag.restore();
    const r=[(sx+0.5)/AT.width,1-(sy+ch-0.5)/AT.height,(cw-1)/AT.width,(ch-1)/AT.height]; sx+=cw+10; rowH=Math.max(rowH,ch); cells.set(key,r); return r; }
  // ---- pushbuttons: one 3D cap per button; the top shows the panel picture (printed legend) or, lit, a sharp legend from the atlas
  const PAL=['a','w','b','g','r'].map(k=>new T.Color(COL[k]));
  for(const cp of caps){ for(const h of ['up','dn']) if(cp[h]) cp[h].uv=cell(cp[h].txt,cp[h].w,cp[h].h); }
  const atex=new T.CanvasTexture(AT); atex.minFilter=T.LinearFilter; atex.generateMipmaps=false;
  const byP={}; for(const cp of caps){ const pl=CK.place(cp.x+cp.w/2,cp.y+cp.h/2); if(!pl) continue; cp.pl=pl; (byP[pl.k]=byP[pl.k]||[]).push(cp); }
  const box=new T.BoxGeometry(1,1,1); box.translate(0,0,0.5);
  const VS='attribute vec4 iM0; attribute vec4 iM1; attribute vec4 iM2; attribute vec4 iTex; attribute vec4 iUp; attribute vec4 iDn; attribute vec4 iSt;'+
    'varying vec3 vN; varying vec3 vL; varying vec4 vTex; varying vec4 vUp; varying vec4 vDn; varying vec4 vSt;'+
    'void main(){ vec3 p=position; p.z*=1.0-0.6*iSt.w; vec4 q=vec4(p,1.0); vec3 w=vec3(dot(iM0,q),dot(iM1,q),dot(iM2,q));'+
    'vec3 n=normalize(vec3(dot(iM0.xyz,normal),dot(iM1.xyz,normal),dot(iM2.xyz,normal))); vN=n; vL=vec3(position.x+0.5,0.5-position.y,normal.z);'+
    'vTex=iTex; vUp=iUp; vDn=iDn; vSt=iSt; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }';
  const FS='uniform sampler2D map; uniform sampler2D atl; uniform vec3 pal[5]; uniform vec3 amb; uniform float integ; varying vec3 vN; varying vec3 vL; varying vec4 vTex; varying vec4 vUp; varying vec4 vDn; varying vec4 vSt;'+
    'vec3 colOf(float f){ int i=int(f-10.0+0.5); vec3 c=pal[0]; if(i==1) c=pal[1]; if(i==2) c=pal[2]; if(i==3) c=pal[3]; if(i==4) c=pal[4]; return c; }'+
    'vec3 leg(vec4 r,float st,float y0,float y1,vec3 base,vec3 bg){ if(st<5.0) return base; float b=(vL.y-y0)/(y1-y0); if(b<0.0||b>1.0) return base; float a=(vL.x-0.06)/0.88, bb=(b-0.03)/0.94; if(a<0.0||a>1.0||bb<0.0||bb>1.0) return base;'+
    ' float t=texture2D(atl,vec2(r.x+a*r.z,r.y+(1.0-bb)*r.w)).a; return mix(bg,colOf(st)*1.15,t); }'+
    'void main(){ if(vL.z<0.5){ float l=0.35+0.65*max(0.0,dot(vN,normalize(vec3(0.2,0.8,0.5)))); gl_FragColor=vec4((vec3(0.05,0.053,0.06)*l+0.012)*amb,1.0); return; }'+
    ' float e=min(min(vL.x,1.0-vL.x),min(vL.y,1.0-vL.y));'+
    ' vec3 base=texture2D(map,vec2(vTex.x+vL.x*vTex.z,vTex.y-vL.y*vTex.w)).rgb; float lu=dot(base,vec3(0.30,0.55,0.15)), sa=max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b));'+
    ' base=base*amb+vec3(1.0,0.86,0.62)*smoothstep(0.60,0.82,lu)*(1.0-smoothstep(0.10,0.22,sa))*integ*0.85; base*=(1.0-0.25*vSt.w)*mix(0.35,1.0,smoothstep(0.0,0.045,e));'+
    ' if(vSt.z>0.5){ gl_FragColor=vec4(leg(vUp,vSt.x,0.0,1.0,base,vec3(0.75,0.08,0.06)),1.0); return; }'+
    ' vec3 c=leg(vUp,vSt.x,0.0,0.5,base,vec3(0.043,0.047,0.05)); c=leg(vDn,vSt.y,0.5,1.0,c,vec3(0.043,0.047,0.05)); gl_FragColor=vec4(c,1.0); }';
  const capSets=[];
  // how far a cap may grow past its opening to cover the white printed bezel without touching a neighbour
  function capGrow(cp,L){ let g=1.6; for(const o of L){ if(o===cp) continue;
      const dx=Math.max(o.x-(cp.x+cp.w),cp.x-(o.x+o.w)), dy=Math.max(o.y-(cp.y+cp.h),cp.y-(o.y+o.h));
      if(dx<3.4&&dy<3.4) g=Math.min(g,Math.max(0,Math.max(dx,dy)/2-0.1)); } return g; }
  for(const k in byP){ const L=byP[k], n=L.length, v=CK.P[k].v, r=v.r, g=new T.InstancedBufferGeometry(); g.index=box.index; g.attributes.position=box.attributes.position; g.attributes.normal=box.attributes.normal;
    const M0=new Float32Array(n*4), M1=new Float32Array(n*4), M2=new Float32Array(n*4), TX=new Float32Array(n*4), UP=new Float32Array(n*4), DN=new Float32Array(n*4), ST=new Float32Array(n*4);
    L.forEach((cp,i)=>{ const pl=cp.pl, ht=cp.ann?0.0005:(cp.big?0.0016:0.0011), ex=cp.ann?0:capGrow(cp,L), m=frame(pl,0,ZA,(cp.w+2*ex)*pl.s,(cp.h+0.5*ex)*pl.s,ht,0).elements;
      M0.set([m[0],m[4],m[8],m[12]],i*4); M1.set([m[1],m[5],m[9],m[13]],i*4); M2.set([m[2],m[6],m[10],m[14]],i*4);
      TX.set([(cp.x-r[0])/r[2],1-(cp.y-r[1])/r[3],cp.w/r[2],cp.h/r[3]],i*4);
      if(cp.up&&cp.up.uv) UP.set(cp.up.uv,i*4); if(cp.dn&&cp.dn.uv) DN.set(cp.dn.uv,i*4); cp.i=i; cp.set=null; });
    const at=(a,s)=>{ const b=new T.InstancedBufferAttribute(a,s); return b; };
    g.setAttribute('iM0',at(M0,4)); g.setAttribute('iM1',at(M1,4)); g.setAttribute('iM2',at(M2,4)); g.setAttribute('iTex',at(TX,4)); g.setAttribute('iUp',at(UP,4)); g.setAttribute('iDn',at(DN,4));
    const stA=at(ST,4); stA.setUsage&&stA.setUsage(T.DynamicDrawUsage); g.setAttribute('iSt',stA); g.instanceCount=n;
    const mat=new T.ShaderMaterial({uniforms:{map:{value:CK.P[k].mesh.material.map},atl:{value:atex},pal:{value:PAL},amb:{value:new T.Color(1,1,1)},integ:{value:0}},vertexShader:VS,fragmentShader:FS});
    const mesh=new T.Mesh(g,mat); mesh.frustumCulled=false; mesh.renderOrder=2; scene.add(mesh); capSets.push({k,L,ST,stA,mat,mesh}); }
  const colIdx=c=>Math.max(0,['a','w','b','g','r'].indexOf(c));
  function lit(cp,h){ const l=cp[h]; if(!l||!A.dc) return false; const test=A.sw.annLt===2&&A.dc, c=cp.c; if(l.src==='key') return !!(A.bus.dcEss&&(test||c.lit())); const s=c[l.src]; return !!(s&&(test||s[2]())); }
  function pressCap(c){ for(const cs of capSets) for(const cp of cs.L) if(cp.c===c){ cp.press=1; } }
  // ---- chips: small canvases at 12 px per unit, painted with the same code as the 2D page
  function chipBox(c){ const [x,y,w,h]=c.r;
    if(c.t==='thr') return [x+(c.i?w:-12),y+h+1,12,4.6];
    if(c.t==='lever'){ let lx=x, ly=y, lw=14; if(c.lp){ lx=x+c.lp[0]; ly=y+c.lp[1]; lw=c.lp[2]; } else if(c.kind==='gear'){ lx=x-14; ly=y+h/2-2.5; } if(c.kind==='flaps'){ lx=x+w+1; ly=y+2; } if(c.kind==='spd'){ lx=x-17; ly=y+2; lw=16; } if(c.kind==='park'){ lx=x+w*0.35; ly=y+h-6; lw=w*0.3; } return [lx,ly,lw,5.2]; }
    if(c.t==='bar') return [x+w*0.2,y,w*0.6,h*0.3];
    return [x,y,w,h]; }
  const CH=chips.filter(o=>{ const b=o.box, pl=CK.place(b[0]+b[2]/2,b[1]+b[3]/2); if(!pl) return false; o.pl=pl;
    const cv=document.createElement('canvas'); cv.width=Math.max(4,Math.ceil(b[2]*PX)); cv.height=Math.max(4,Math.ceil(b[3]*PX)); o.cv=cv; o.g=cv.getContext('2d');
    o.tex=new T.CanvasTexture(cv); o.tex.minFilter=T.LinearFilter; o.tex.generateMipmaps=false;
    o.m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:o.tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
    o.m.matrixAutoUpdate=false; o.m.matrix.copy(frame(pl,0,ZA,b[2]*pl.s,b[3]*pl.s,1,0.0006)); o.m.renderOrder=3; scene.add(o.m); return true; });
  function chipSig(c){ const test=A.sw.annLt===2&&A.dc; switch(c.t){ case 'seg': return c.txt(); case 'gearInd': return A.dc+(M.gear>0.99?'D':M.gear<0.01?'U':'T'); case 'thr': return thrTxt(c.i); case 'lever': return levTxt(c.kind,c);
    case 'fcu': return fcuVals().join('|')+M.ap.lat+M.ap.latArm+M.ap.spd.man+M.ap.alt.v+M.ap.vert+M.ap.mode; case 'bar': return A.dc&&(test||c.lit()); } return ''; }
  function setChip(o){ const s=String(chipSig(o.c)); if(s===o.last) return false; o.last=s; const b=o.box, g=o.g; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,o.cv.width,o.cv.height);
    g.setTransform(o.cv.width/b[2],0,0,o.cv.height/b[3],-b[0]*o.cv.width/b[2],-b[1]*o.cv.height/b[3]); paintOne(g,o.c); o.tex.needsUpdate=true; return true; }
  let frameN=0;
  function tick(force){ frameN++; let k=false, t=false;
    for(let i=0;i<knobs.length;i++) k=setKnob(i)||k; for(let i=0;i<togs.length;i++) t=setTog(i)||t;
    if(k) KM.instanceMatrix.needsUpdate=true; if(t) TM.instanceMatrix.needsUpdate=true;
    let f=false; for(let i=0;i<fknobs.length;i++) f=setFk(i)||f; if(f) FK.instanceMatrix.needsUpdate=true; setLev3();
    const LS=CK.lightState||{amb:1,integ:0,tint:[1,1,1]};
    for(const cs of capSets){ const U=cs.mat.uniforms; U.map.value=CK.P[cs.k].mesh.material.map; U.amb.value.setRGB(LS.amb*LS.tint[0],LS.amb*LS.tint[1],LS.amb*LS.tint[2]); U.integ.value=LS.integ; let ch=false;
      for(const cp of cs.L){ const j=cp.i*4, u=(lit(cp,'up')?10:0)+colIdx(cp.up&&cp.up.col), d=(lit(cp,'dn')?10:0)+colIdx(cp.dn&&cp.dn.col), p=cp.press>0.02?cp.press:0;
        if(cs.ST[j]!==u||cs.ST[j+1]!==d||cs.ST[j+3]!==p||cs.ST[j+2]!==(cp.big?1:0)){ cs.ST[j]=u; cs.ST[j+1]=d; cs.ST[j+2]=cp.big?1:0; cs.ST[j+3]=p; ch=true; } if(cp.press>0) cp.press=cp.press>0.02?cp.press*0.78:0; }
      if(ch) cs.stA.needsUpdate=true; }
    if(force||frameN%2===0) for(const o of CH) setChip(o); }
  // hide parts on hidden panels (side consoles when the shell is up)
  CTL={tick,knobs,togs,caps,CH,fknobs,
    press(c){ pressCap(c); const o=fknobs.find(z=>z.c===c); if(o){ o.push=1; o.dirty=true; } },
    turn(c,d){ const o=fknobs.find(z=>z.c===c); if(o){ o.rot-=d*0.26; o.dirty=true; } }};
  tick(true);
}
let otwReady=false;
function hasWebGL(){ try{ const c=document.createElement('canvas'); return !!(c.getContext('webgl2')||c.getContext('webgl')); }catch(e){ return false; } }
let CK=null, ck3dReady=false; window.__a3d=()=>CK;   // for the page tests (camera presets, screenshots)
(window.requestIdleCallback||setTimeout)(()=>{ try{ otwReady=!!(window.OTW&&window.THREE&&hasWebGL()&&OTW.init($('otw'))); }catch(e){ otwReady=false; } otwLiveSync();
  if(D3){ if(otwReady&&window.A3D){ try{ CK=A3D.init({R:OTW.renderer(),displays:DISP.filter(d=>d.cv),aspect:()=>ST.clientWidth/Math.max(1,ST.clientHeight)});
      const im=new Image(); im.decoding='async'; im.src=CK.mobile?IMG[0]:IMG[1]; im.decode().then(()=>{ CK.setImage(im); paint3d(true); }).catch(()=>{}); (CK.relief||Promise.resolve()).then(()=>{ ck3dReady=true; try{ buildCtl3D(); }catch(err){ console.warn('3D controls',err); CTL=null; } });
      /* the page opens in the seat last used (left the first time); the Cockpit view shows the whole flight deck from between the seats */
      if(CK.setSeat){ let st=1; try{ st=localStorage.getItem('bb-a320-seat')==='R'?-1:1; }catch(e){} CK.setSeat(st);
        document.querySelectorAll('.sseg .cb').forEach(b=>{ b.classList.toggle('on',(b.dataset.seat==='R'?-1:1)===st); b.onclick=()=>{ const v=b.dataset.seat==='R'?-1:1; CK.setSeat(v); try{ localStorage.setItem('bb-a320-seat',v<0?'R':'L'); }catch(e){} document.querySelectorAll('.sseg .cb').forEach(x=>x.classList.toggle('on',x===b)); view(Z.reg==='all'?'main':Z.reg); }; }); }
      if(CK.LOOK[Z.reg]) CK.LOOK[Z.reg]();
      if(CK.light&&!CF) setTimeout(scene3d,1200); }catch(err){ console.warn('A320 3D',err); CK=null; } }
    if(!CK){ $('otwMsg')&&($('otwMsg').hidden=false); } }
  layout(true); },{timeout:500});
/* ---- scenario (3D page): time of day and weather outside, and the light in the flight deck to match. The first visit opens
   at sunset with a few clouds and the panel lighting up. ---- */
const SCN={tod:'sunset',wx:'broken'}; try{ SCN.tod=localStorage.getItem('bb-a320-tod')||SCN.tod; SCN.wx=localStorage.getItem('bb-a320-wx')||SCN.wx; }catch(e){}
if(qp.get('tod')) SCN.tod=qp.get('tod'); if(qp.get('wx')) SCN.wx=qp.get('wx');
const CKL={day:[1,0,[1,1,1]],dawn:[0.62,0.55,[1,0.92,0.90]],sunset:[0.40,0.9,[1,0.82,0.70]],night:[0.28,1,[0.82,0.88,1]]};
function scene3d(){ if(!window.OTW||!OTW.tod) return; const t=CKL[SCN.tod]?SCN.tod:'sunset';
  try{ const c=OTW.camera&&OTW.camera(); if(c&&window.THREE){ const f=new THREE.Vector3(); c.getWorldDirection(f); const h=Math.hypot(f.x,f.z)||1, fx=f.x/h, fz=f.z/h, a=t==='dawn'?-0.6:0.30;
      OTW.sunH=[fx*Math.cos(a)+fz*Math.sin(a), fz*Math.cos(a)-fx*Math.sin(a)]; } }catch(e){}   /* the low sun ahead, a little to the left (dawn: to the right) */
  OTW.tod(t); if(OTW.wx) OTW.wx(SCN.wx); if(CK&&CK.light){ const l=CKL[t], ov=SCN.wx==='overcast'; CK.light(l[0]*(ov&&t!=='night'?0.85:1),l[1],l[2]); } }
{ const ts=$('todSel'), ws=$('wxSel');
  if(ts){ ts.value=SCN.tod; ts.onchange=()=>{ SCN.tod=ts.value; try{ localStorage.setItem('bb-a320-tod',SCN.tod); }catch(e){} scene3d(); }; }
  if(ws){ ws.value=SCN.wx; ws.onchange=()=>{ SCN.wx=ws.value; try{ localStorage.setItem('bb-a320-wx',SCN.wx); }catch(e){} scene3d(); }; } }
const otwS={N:0,E:0,h:0,th:0,phi:0,psi:0};
let otwSkip=0;
let d3Last=0;
function otwTick(){
  if(D3){ if(!CK||document.hidden) return; const now=performance.now(), dt=d3Last?Math.min(0.1,(now-d3Last)/1000):0.016; d3Last=now; CK.updCam(dt);
    const c=Math.cos(M.psi), s=Math.sin(M.psi), hx=CK.cam.position, fw=5-hx.z; otwS.N=M.N+fw*c-hx.x*s; otwS.E=M.E+fw*s+hx.x*c; otwS.h=M.h+3.7-1.55+(hx.y-0.63); otwS.th=M.th; otwS.phi=M.phi; otwS.psi=M.psi;
    const d0=Math.min(devicePixelRatio||1,3), dpr=Math.max(Math.min(1,d0),d0*[1,0.8,0.62][GOV.lvl]); /* the wide view at about King Air resolution or less; full Retina when zoomed in to read (that is where the text is) */ OTW.render3d(otwS,CK.qHead(),CK.fov(),dpr,null,R=>CK.draw(R)); HL&&HL.tick(); if(GOV.lvl!==(OTW.lvl||0)) OTW.quality(GOV.lvl===2?2:GOV.lvl>0); return; }
  if(!otwReady||OTWH<8||UI.otw===false||!UI.otwLive||document.hidden) return; const n=GOV.lvl+2; if(++otwSkip%n) return; /* the outside view at 30 Hz (20, 15 when the frame budget is tight), the panel at the full rate: as the King Air */
  const c=Math.cos(M.psi), s=Math.sin(M.psi); otwS.N=M.N+5*c+0.5*s; otwS.E=M.E+5*s-0.5*c; otwS.h=M.h+2.3; otwS.th=M.th; otwS.phi=M.phi; otwS.psi=M.psi; OTW.render(otwS,''); if(GOV.lvl!==(OTW.lvl||0)) OTW.quality(GOV.lvl===2?2:GOV.lvl>0); }

/* ================= frame governor and loop ================= */
const GOV={lvl:0,ft:16,t:0,tick(dt){ this.ft+=((dt*1000||16)-this.ft)*0.05; this.t+=dt; if(this.t<2) return; if(this.lvl<2&&this.ft>(this.lvl?40:22)){ this.lvl++; this.t=0; } else if(this.lvl>0&&this.t>10&&this.ft<(this.lvl>1?24:14)){ this.lvl--; this.t=0; } }};
window.SIMGOV=GOV;
new IntersectionObserver(es=>{ cockpitVis=es[0].isIntersecting; }).observe($('cockpit'));
let last=0, ovT=0, statT=0, fpsN=0, fpsT=0, fpsMs=0;
function frame(t){
  const dt=last?Math.min(0.1,(t-last)/1000):0.016; last=t;
  const t0=performance.now();
  if(!document.hidden){
    simTick(dt); soundTick(dt); soundSlow(dt);
    if(cockpitVis){ otwTick(); displayTick(dt); ovT+=dt; if(ovT>0.1||dirty.all){ ovT=0; dirty.all=false; overlayTick(); afBan(false); } }
    statT+=dt; if(statT>0.5){ statT=0; setStat(); }
    GOV.tick(dt); if(ACK) ACK.tick(dt);
    fpsN++; fpsT+=dt; fpsMs+=performance.now()-t0; if(fpsT>1){ const p=$('perfm'); if(!p.hidden) p.textContent=`${Math.round(fpsN/fpsT)} fps · ${(fpsMs/fpsN).toFixed(1)} ms/frame\nquality level ${GOV.lvl}`; fpsN=0; fpsT=0; fpsMs=0; }
  }
  requestAnimationFrame(frame);
}

/* ================= start ================= */
if(CF&&CF.init) CF.init(X);
reset(UI.start);
defs(); buildOverlay(); layout(true);
requestAnimationFrame(frame);
/* the way in (simintro.js, as in the DA42 and King Air): a start screen while the flight deck and Torp load, then four ways to
   start; the view settles from the side window onto the panel. A link with ?start= goes straight in. */
if(D3&&!CF&&window.SIMINTRO&&!qp.get('start')){ const t0=performance.now(), LL=x=>(window.LAB&&LAB.lang==='no')?x.no:x.en, SW=()=>window.SIMWORLD;
  if(SW()) SW().quiet=true;
  const intro=SIMINTRO.mount({stage:ST,L:LL,store:'bb-sim-a320-start',def:'stand',
    title:{en:'Airbus A320',no:'Airbus A320'},sub:{en:'The A320 flight deck with ECAM, FMS and fly-by-wire, at the real Torp airport.',no:'A320-cockpiten med ECAM, FMS og fly-by-wire, på den ekte Torp-flyplassen.'},
    place:[{k:{en:'Aerodrome',no:'Flyplass'},v:{en:'Sandefjord Torp',no:'Sandefjord Torp'}},{k:{en:'Runway',no:'Rullebane'},v:{en:'36',no:'36'}},{k:{en:'Seat',no:'Sete'},v:(()=>{ let r=false; try{ r=localStorage.getItem('bb-a320-seat')==='R'; }catch(e){} return r?{en:'Right',no:'Høyre'}:{en:'Left',no:'Venstre'}; })()}],
    starts:[{k:'cold',icon:'cold',t:{en:'Cold and dark',no:'Kald og mørk'},d:{en:'On the stand with ground power. Bring the aircraft to life.',no:'På standplass med bakkestrøm. Våkn opp flyet.'}},
            {k:'stand',icon:'taxi',t:{en:'Engines running',no:'Motorene går'},d:{en:'On the stand, ready to taxi, parking brake set.',no:'På standplass, klar for taxi, parkeringsbrems på.'}},
            {k:'ready',icon:'runway',t:{en:'On the runway',no:'På rullebanen'},d:{en:'Lined up on runway 36, set for take-off.',no:'Klar på rullebane 36, satt opp for avgang.'}},
            {k:'appr',icon:'air',t:{en:'In the air',no:'I lufta'},d:{en:'3,000 ft, 12 NM out on the ILS 36.',no:'3000 ft, 12 NM ute på ILS 36.'}}],
    progress:()=>{ const el=performance.now()-t0; if(el>40000) return 1; const w=SW();
      const gp=CK?(ck3dReady?1:0.5):(el>5000&&!otwReady?1:0), wp=!w||(!otwReady&&el>5000)?1:w.full?1:(w.loadP||0)*0.95;
      return gp>=1&&wp>=1?1:0.04+0.48*gp+0.48*wp; },
    sound:on=>{ const b=$('bSound'); if(b&&on===b.classList.contains('muted')) b.click(); },
    onPick:k=>{ reset(k); const sel=$('apSel'); if(sel) sel.value=k; },
    view:()=>CK&&CK.head?{set:(y,p)=>{ const h=CK.head; h.yaw=h.tYaw=y; h.pitch=h.tPitch=p; },from:[1.05,-0.12,1],to:[CK.head.tYaw,CK.head.tPitch,1],end:()=>{ if(CK.LOOK[Z.reg]) CK.LOOK[Z.reg](); }}:null});
  if(window.LAB&&LAB.onLang) LAB.onLang(()=>intro.relabel()); }
window.__a320={get CK(){ return CK; },get GPW(){ return typeof GPW!=="undefined"?GPW:null; },applyFail:k=>applyFail(k),get A(){ return A; },get M(){ return M; },get K(){ return K; },reset,view,UI,GOV,X,DISP,effD,dispData,fast(sec){ for(let i=0;i<sec*20;i++) simTick(0.05); }};
})();
