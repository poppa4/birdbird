/* NORDAP – mb.js: the Mass and balance lab (massbalance.html), EASA subject 031.
   One dark figure, four views of the same loaded aircraft:
   Masses (the build-up BEM → DOM → ZFM → TOM → LM against the structural limits, and the traffic load each limit allows),
   Balance (the aircraft in side view with its loads, arms from the datum, the CG in % MAC and the force on the tail),
   Trim sheet (the index ladder dropping into the CG envelope: zero fuel, take-off and landing, with the fuel path),
   Cargo hold (one item on the floor: floor load per area and running load per metre).
   All maths in mbcore.js (MBC). Illustrative A320-sized aeroplane, not AFM or weight-and-balance-manual data. */
(function(){
'use strict';
const {L,el,nf}=LAB, M=MBC, A=M.A, t2=(en,no)=>({en,no});
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const MONO='"IBM Plex Mono", ui-monospace, monospace', SANS='"Public Sans", system-ui, sans-serif';
const C={txt:'#EEF2F5',mut:'#8E99A4',dim:'#5E6D7C',grid:'rgba(200,215,225,.10)',axis:'rgba(214,226,236,.35)',red:'#EC5A47',ok:'#71CC93',amb:'#F0B440',blue:'#7FCBE8',vio:'#C9B6F2',
  bem:'#4A5866',varc:'#7C8A97',tl:'#7FCBE8',fuel:'#F0B440',taxi:'#B98A2E'};
const clamp=M.clamp;
const depth=()=>document.body.classList.contains('depth-short')?'short':document.body.classList.contains('depth-instructor')?'instructor':'deep';
const deepOn=()=>depth()!=='short';
const kg=v=>nf(Math.round(v),0)+' kg', tt=v=>nf(v/1000,1)+' t', pc=v=>nf(v,1)+' %', sg=(v,d)=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),d==null?1:d);
const thsT=p=>{ const v=M.ths(p); return (v>=0?'UP ':'DN ')+nf(Math.abs(v),1); };

/* ---------------- state ---------------- */
const S=Object.assign({mode:'link',cm:600,cl:1.0,cw:0.8},M.DEF);
const pax=()=>S.A+S.B+S.C, hold=()=>S.fwd+S.aft+S.bulk;

/* ---------------- canvas helpers ---------------- */
const cv=el('mbv'); const ST=LAB.fit(cv,()=>draw(),2);
let FS=1;
function font(sz,wt,f){ return `${wt||500} ${Math.round(sz*FS*10)/10}px ${f||MONO}`; }
function txt(g,s,x,y,col,al,sz,wt,f){ g.font=font(sz||11,wt,f); g.fillStyle=col||C.txt; g.textAlign=al||'left'; g.textBaseline='alphabetic'; g.fillText(s,x,y); g.textAlign='left'; }
function line(g,x1,y1,x2,y2,col,w,dash){ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.setLineDash([]); }
function poly(g,pts,col,w,dash){ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke(); g.setLineDash([]); }
function dot(g,x,y,r,fill,stroke,w){ g.beginPath(); g.arc(x,y,r,0,Math.PI*2); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=w||1.5; g.stroke(); } }
function tw(g,s,sz,wt,f){ g.font=font(sz,wt,f); return g.measureText(s).width; }
function tag(g,s,x,y,col,al,sz){ const w=tw(g,s,sz||10.5,600,SANS)+10, h=(sz||10.5)*FS+7; let bx=al==='right'?x-w:al==='center'?x-w/2:x; bx=clamp(bx,2,ST.w-w-2);
  g.fillStyle='rgba(10,14,18,.86)'; g.beginPath(); g.roundRect?g.roundRect(bx,y-h/2,w,h,3):g.rect(bx,y-h/2,w,h); g.fill(); txt(g,s,bx+5,y+(sz||10.5)*FS*0.36,col,'left',sz||10.5,600,SANS); return {x:bx,w}; }
function arrow(g,x0,y0,x1,y1,col,w){ const a=Math.atan2(y1-y0,x1-x0), hs=Math.max(6,(w||2)*3.2); g.strokeStyle=col; g.fillStyle=col; g.lineWidth=w||2; g.lineCap='round';
  g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1-Math.cos(a)*hs*.6,y1-Math.sin(a)*hs*.6); g.stroke(); g.lineCap='butt';
  g.beginPath(); g.moveTo(x1,y1); g.lineTo(x1-hs*Math.cos(a-.42),y1-hs*Math.sin(a-.42)); g.lineTo(x1-hs*Math.cos(a+.42),y1-hs*Math.sin(a+.42)); g.closePath(); g.fill(); }
function box(g,x,y,w,h,fill,stroke,lw){ if(fill){ g.fillStyle=fill; g.fillRect(x,y,w,h); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=lw||1; g.strokeRect(x+.5,y+.5,w-1,h-1); } }
/* the centre-of-gravity symbol: a quartered disc */
function cgSym(g,x,y,r,col){ g.fillStyle='#0d1318'; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.fillStyle=col||'#fff';
  g.beginPath(); g.moveTo(x,y); g.arc(x,y,r,-Math.PI/2,0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x,y); g.arc(x,y,r,Math.PI/2,Math.PI); g.closePath(); g.fill();
  g.strokeStyle=col||'#fff'; g.lineWidth=1.4; g.beginPath(); g.arc(x,y,r,0,7); g.stroke(); }
function hatch(g,x,y,w,h,col){ g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.strokeStyle=col; g.lineWidth=1.2; for(let i=-h;i<w+h;i+=6){ g.beginPath(); g.moveTo(x+i,y+h); g.lineTo(x+i+h,y); g.stroke(); } g.restore(); }

/* ---------------- the figure ---------------- */
function draw(){ if(!ST.w) return; const g=ST.ctx, W=ST.w, H=ST.h; g.setTransform(ST.dpr,0,0,ST.dpr,0,0); g.clearRect(0,0,W,H);
  FS=depth()==='instructor'?1.12:W<520?0.88:1;
  const chip=el('chip'); let top=12; if(chip&&getComputedStyle(chip).position==='absolute'&&chip.offsetHeight) top=chip.offsetTop+chip.offsetHeight+14;
  const end=S.mode==='link'?drawLink(g,W,top):S.mode==='mass'?drawMass(g,W,top):S.mode==='bal'?drawBal(g,W,top):S.mode==='env'?drawEnv(g,W,top):drawCargo(g,W,top);
  const want=Math.round(end+10); if(Math.abs(want-H)>3) cv.style.height=want+'px'; }

/* ---- How it connects: one load → mass × arm = moment → CG = Σ moment ÷ Σ mass → one point on the envelope ----
   The three steps of the method on one figure, all driven by the same load. The row that changed last is lit in every step,
   and the envelope keeps a ghost of the previous point so the move is visible. */
const LK={last:null,hi:null,prev:null,dm:0,dmom:0};
const LROWS=[['dom',t2('Aircraft (DOM)','Flyet (DOM)'),'#9AA8B5'],['A',t2('Cabin zone A','Kabinsone A'),C.blue],['B',t2('Cabin zone B','Kabinsone B'),C.blue],['C',t2('Cabin zone C','Kabinsone C'),C.blue],
  ['fwd',t2('Forward hold','Fremre lasterom'),C.vio],['aft',t2('Aft hold','Bakre lasterom'),C.vio],['bulk',t2('Bulk hold','Bulkrom'),C.vio],['fuel',t2('Take-off fuel','Avgangsdrivstoff'),C.fuel]];
function linkRows(){ const R=M.cg(S), rows=R.rows.map(r=>({k:r.k,m:r.m,arm:r.arm,mom:r.mom})); const fm=M.fuelMoment(S.tof);
  rows.push({k:'fuel',m:S.tof,arm:S.tof?fm/S.tof:A.ARM.wing,mom:fm}); return {R,rows}; }
function linkTrack(R){ const snap={A:S.A,B:S.B,C:S.C,fwd:S.fwd,aft:S.aft,bulk:S.bulk,tof:S.tof,trip:S.trip};
  if(!LK.last){ LK.last=snap; LK.lastTo=R.to; return; }
  const k=Object.keys(snap).find(x=>snap[x]!==LK.last[x]); if(!k) return;
  const key=k==='tof'?'fuel':k, armK=key==='fuel'?null:A.ARM[key];
  const dm=key==='trip'?0:(k==='tof'?snap.tof-LK.last.tof:(['A','B','C'].includes(k)?(snap[k]-LK.last[k])*A.PAX:snap[k]-LK.last[k]));
  const dmom=key==='fuel'?M.fuelMoment(snap.tof)-M.fuelMoment(LK.last.tof):key==='trip'?0:dm*armK, now=performance.now();
  if(key===LK.hi&&now-(LK.t||0)<2500){ LK.dm+=dm; LK.dmom+=dmom; } else { LK.hi=key; LK.prev=LK.lastTo; LK.dm=dm; LK.dmom=dmom; } LK.t=now;
  LK.last=snap; LK.lastTo=R.to; }
function stepH(g,n,title,x,y){ dot(g,x+9,y-4,9.5,'rgba(127,203,232,.16)',C.blue,1.3); txt(g,String(n),x+9,y,C.blue,'center',11,750,SANS); txt(g,title,x+26,y,C.txt,'left',12.5,700,SANS); }
function drawLink(g,W,top){ const ph=W<560, {R,rows}=linkRows(); linkTrack(R);
  const padX=ph?10:24, x0=padX, x1=W-padX; let y=top+18;
  /* ① each load at its arm, on one beam; the beam balances at the CG */
  stepH(g,1,L(ph?t2('Every load has a mass and an arm','Hver last har masse og arm'):t2('Every load has a mass and an arm: its distance from the datum','Hver last har en masse og en arm: avstanden fra datum')),x0,y);
  const a0=-1, a1=34, X=a=>x0+(a-a0)/(a1-a0)*(x1-x0), by=y+(ph?96:122), hmax=ph?60:84, hb=m=>m>0?Math.max(3,hmax*Math.sqrt(m/A.DOM)):0, bw=ph?14:22;
  if(window.CORE){ const s=(x1-x0)/(a1-a0); g.save(); g.globalAlpha=0.13; g.translate(X(A.NOSE+17.2),by+3.6*s); g.scale(-1,1); CORE.U.jet(g,{x:0,y:0,s,gear:0,eng:[1,1],tm:0}); g.restore(); }
  line(g,X(0),by,X(33),by,'rgba(214,226,236,.55)',2.2);
  line(g,X(0),y+12,X(0),by+30,C.amb,1.2,[4,3]); txt(g,'datum',X(0)+4,y+22,C.amb,'left',10,600,SANS);
  for(let a=0;a<=30;a+=5){ line(g,X(a),by+22,X(a),by+27,C.axis,1); txt(g,a+(a===30?' m':''),X(a),by+39,C.dim,'center',9.5); }
  line(g,X(0),by+22,X(33),by+22,C.axis,1);
  const NM={dom:'DOM',A:'A',B:'B',C:'C',fwd:'FWD',aft:'AFT',bulk:'BLK'}, placed=[];
  rows.forEach(r=>{ const row=LROWS.find(x=>x[0]===r.k), col=row[2], h=hb(r.m), cx=X(r.arm), on=LK.hi===r.k; if(!h) return; const w=r.k==='dom'?bw*2.2:bw;
    if(on){ g.fillStyle='rgba(255,206,64,.22)'; g.fillRect(cx-w/2-4,by-h-5,w+8,h+5); }
    g.fillStyle=col; g.globalAlpha=r.k==='dom'?0.55:0.95; g.fillRect(cx-w/2,by-h,w,h); g.globalAlpha=1;
    if(on){ g.strokeStyle='#ffce40'; g.lineWidth=2; g.strokeRect(cx-w/2-2,by-h-2,w+4,h+2); }
    if(r.k!=='dom') placed.push({l:cx-w/2-2,r:cx+w/2+2,t:by-h-2,b:by}); });
  /* labels: name and mass above each block, lifted where they would collide */
  rows.filter(r=>r.m>0).sort((p,q)=>(LK.hi===p.k)-(LK.hi===q.k)).forEach(r=>{ const on=LK.hi===r.k, h=hb(r.m), cx=X(r.arm);
    const s1=(r.k==='fuel'?L(t2('FUEL','DRIVST.')):NM[r.k])+(ph?'':' '+nf(r.m/1000,1)+' t'), w=tw(g,s1,9.5,650,SANS)+6; let ly=by-h-6;
    const hit=yy=>placed.some(q=>cx-w/2<q.r&&cx+w/2>q.l&&yy-10<q.b&&yy+2>q.t);
    for(let n=0;n<10&&hit(ly);n++) ly-=12;
    placed.push({l:cx-w/2,r:cx+w/2,t:ly-10,b:ly+2}); txt(g,s1,cx,ly,on?'#ffce40':r.k==='dom'?C.txt:C.mut,'center',9.5,650,SANS); });
  /* the fulcrum: where the beam balances */
  const xg=X(R.to.arm), okT=M.inEnv(R.to);
  g.fillStyle=okT?C.ok:C.red; g.beginPath(); g.moveTo(xg,by+2); g.lineTo(xg-9,by+17); g.lineTo(xg+9,by+17); g.closePath(); g.fill();
  tag(g,L(t2('balances here: CG','balanserer her: CG'))+' '+nf(R.to.arm,2)+' m',xg+14,by+11,okT?C.ok:C.red,'left',10.5);
  y=by+62;
  /* ② the load sheet: mass × arm = moment, then the sums */
  stepH(g,2,L(t2('Mass × arm = moment. Add the masses and the moments','Masse × arm = moment. Summer massene og momentene')),x0,y); y+=14;
  const cN=x0+(ph?0:8), cM=x0+(ph?W*0.52:W*0.42), cA=x0+(ph?W*0.70:W*0.56), cMo=x1-(ph?2:W*0.22), rh=ph?19:21, sz=ph?10:11.5;
  txt(g,L(t2('Load','Last')),cN+14,y+12,C.dim,'left',9.5,600,SANS); txt(g,L(t2('mass, kg','masse, kg')),cM,y+12,C.dim,'right',9.5,600,SANS); txt(g,L(t2('arm, m','arm, m')),cA,y+12,C.dim,'right',9.5,600,SANS); txt(g,L(t2('moment, kg·m','moment, kg·m')),cMo,y+12,C.dim,'right',9.5,600,SANS);
  y+=18; const maxMom=Math.max(...rows.map(r=>r.mom));
  rows.forEach(r=>{ const row=LROWS.find(x=>x[0]===r.k), on=LK.hi===r.k;
    if(on){ g.fillStyle='rgba(255,206,64,.13)'; g.fillRect(x0,y,x1-x0,rh); line(g,x0,y,x0,y+rh,'#ffce40',3); }
    g.fillStyle=row[2]; g.fillRect(cN+2,y+rh/2-4,8,8);
    txt(g,L(row[1]),cN+14,y+rh*0.68,on?'#fff':C.txt,'left',sz,on?700:500,SANS);
    txt(g,nf(Math.round(r.m),0),cM,y+rh*0.68,C.txt,'right',sz); if(!ph) txt(g,'×',(cM+cA)/2-6,y+rh*0.68,C.dim,'center',sz);
    txt(g,nf(r.arm,2),cA,y+rh*0.68,C.txt,'right',sz); if(!ph) txt(g,'=',(cA+cMo)/2-30,y+rh*0.68,C.dim,'center',sz);
    txt(g,nf(Math.round(r.mom),0),cMo,y+rh*0.68,on?'#ffce40':C.txt,'right',sz,on?700:500);
    if(!ph){ const bx=cMo+14, bwid=(x1-bx)*r.mom/maxMom; g.fillStyle=row[2]; g.globalAlpha=.55; g.fillRect(bx,y+rh/2-3,bwid,6); g.globalAlpha=1; }
    y+=rh; });
  line(g,x0,y+2,x1,y+2,'rgba(214,226,236,.45)',1.2); y+=4;
  const Mt=R.to.m, Mo=R.to.mom;
  txt(g,L(t2('Total','Sum'))+' Σ',cN+14,y+rh*0.72,C.txt,'left',sz+0.5,750,SANS); txt(g,nf(Math.round(Mt),0),cM,y+rh*0.72,C.txt,'right',sz+0.5,750); txt(g,nf(Math.round(Mo),0),cMo,y+rh*0.72,C.txt,'right',sz+0.5,750);
  y+=rh+14;
  /* the division that gives the CG, and the CG in % MAC */
  const f1=`CG = ${nf(Math.round(Mo),0)} ÷ ${nf(Math.round(Mt),0)} = ${nf(R.to.arm,2)} m`, f2=`${nf(R.to.pct,1)} % MAC`;
  g.fillStyle='rgba(127,203,232,.08)'; g.fillRect(x0,y-4,x1-x0,ph?52:40);
  txt(g,ph?'Σ moment ÷ Σ mass':L(t2('CG = Σ moment ÷ Σ mass','CG = Σ moment ÷ Σ masse')),x0+10,y+12,C.mut,'left',10,600,SANS);
  txt(g,f1,x0+10,y+(ph?30:30),C.txt,'left',ph?12:14,700);
  const fx=ph?x0+10:x0+10+tw(g,f1,14,700)+18; txt(g,(ph?'':'→  ')+f2,ph?x1-10:fx,y+(ph?46:30),okT?C.ok:C.red,ph?'right':'left',ph?12:14,750);
  if(!ph) txt(g,`(${nf(R.to.arm,2)} − ${nf(A.LEMAC,2)}) ÷ ${nf(A.MAC,2)} × 100`,x1-10,y+30,C.dim,'right',10);
  const resX=ph?x1-60:fx+tw(g,'→  '+f2,14,750)/2, resY=y+(ph?50:36); y+=(ph?52:40)+26;
  /* ③ the envelope: this mass and this CG is one point */
  stepH(g,3,L(ph?t2('One CG at one mass = one point','Én CG ved én masse = ett punkt'):t2('That CG, at that mass, is one point on the envelope','Den CG-en, ved den massen, er ett punkt i konvolutten')),x0,y); y+=12;
  const ex0=x0+(ph?34:52), ex1=x1-(ph?44:70), ey0=y+8, ey1=ey0+(ph?210:250), p0=8, p1=46, m0=40000, m1=80000;
  const PX=p=>ex0+(clamp(p,p0,p1)-p0)/(p1-p0)*(ex1-ex0), MY=m=>ey1-(clamp(m,m0,m1)-m0)/(m1-m0)*(ey1-ey0);
  for(let p=10;p<=45;p+=5){ line(g,PX(p),ey0,PX(p),ey1,C.grid,1); txt(g,p+(p===45?' % MAC':''),PX(p),ey1+14,C.dim,'center',9.5); }
  for(let m=40000;m<=80000;m+=10000){ line(g,ex0,MY(m),ex1,MY(m),C.grid,1); txt(g,m/1000+' t',ex0-6,MY(m)+3,C.dim,'right',9.5); }
  const env=[]; for(let m=M.MMIN;m<=A.MTOM;m+=500) env.push([PX(M.limits(m).f),MY(m)]); for(let m=A.MTOM;m>=M.MMIN;m-=500) env.push([PX(M.limits(m).a),MY(m)]);
  g.fillStyle='rgba(113,204,147,.10)'; g.beginPath(); env.forEach(([x,yy],i)=>i?g.lineTo(x,yy):g.moveTo(x,yy)); g.closePath(); g.fill(); g.strokeStyle=C.ok; g.lineWidth=1.6; g.stroke();
  [['MTOM',A.MTOM],['MLM',A.MLM],['MZFM',A.MZFM]].forEach(([n,m])=>{ line(g,ex0,MY(m),ex1,MY(m),'rgba(236,90,71,.55)',1,[5,4]); txt(g,n,ex1+4,MY(m)+3,C.red,'left',9.5,650); });
  if(!ph){ txt(g,L(t2('forward limit','fremre grense')),PX(M.limits(50000).f)-6,MY(50000),C.ok,'right',9.5,600,SANS); txt(g,L(t2('aft limit','bakre grense')),PX(M.limits(50000).a)+6,MY(50000),C.ok,'left',9.5,600,SANS); }
  /* fuel path, previous point, and the three points */
  poly(g,R.load.map(p=>[PX(p.pct),MY(p.m)]),'rgba(240,180,64,.6)',1.4,[3,3]); poly(g,R.path.map(p=>[PX(p.pct),MY(p.m)]),'rgba(201,182,242,.7)',1.6);
  if(LK.prev&&(Math.abs(LK.prev.pct-R.to.pct)>0.05||Math.abs(LK.prev.m-R.to.m)>20)){ dot(g,PX(LK.prev.pct),MY(LK.prev.m),6,null,'rgba(255,255,255,.35)',1.4); arrow(g,PX(LK.prev.pct),MY(LK.prev.m),PX(R.to.pct),MY(R.to.m),'#ffce40',1.8); }
  const okZ=M.inEnv(R.zf), okL=M.inEnv(R.ld);
  dot(g,PX(R.zf.pct),MY(R.zf.m),4.5,okZ?C.tl:C.red); dot(g,PX(R.ld.pct),MY(R.ld.m),4,okL?C.vio:C.red);
  if(!ph){ txt(g,'ZFM',PX(R.zf.pct)+8,MY(R.zf.m)+12,okZ?C.tl:C.red,'left',9.5,650); txt(g,'LM',PX(R.ld.pct)+8,MY(R.ld.m)+4,okL?C.vio:C.red,'left',9.5,650); }
  line(g,resX,resY,PX(R.to.pct),MY(R.to.m)-10,'rgba(255,255,255,.25)',1,[2,3]);
  cgSym(g,PX(R.to.pct),MY(R.to.m),7.5,okT?'#fff':C.red);
  tag(g,'TOM '+nf(R.to.m/1000,1)+' t · '+nf(R.to.pct,1)+' %',PX(R.to.pct)+12,MY(R.to.m)-14,okT?C.txt:C.red,'left',10.5);
  return ey1+26; }

/* ---- Masses: the build-up against the limits, and the traffic load each limit allows ---- */
const LIMN={zfm:'MZFM',tom:'MTOM',lm:'MLM'};
function drawMass(g,W,top){ const ph=W<760, R=M.masses(S);
  const ch=clamp(W*(ph?0.66:0.33),240,400), x0=ph?44:58, y0=top+30, cw=ph?W-x0-12:W*0.55-x0;
  const m0=36000, m1=82000, Y=m=>y0+ch-(clamp(m,m0,m1)-m0)/(m1-m0)*ch;
  for(let m=40000;m<=80000;m+=10000){ line(g,x0,Y(m),x0+cw,Y(m),C.grid,1); txt(g,nf(m/1000,0)+' t',x0-6,Y(m)+4,C.dim,'right',9.5); }
  line(g,x0,y0+ch,x0+cw,y0+ch,C.axis,1); line(g,x0,y0,x0,y0+ch,C.axis,1);
  const left=Math.max(0,S.tof-S.trip), base=[[A.BEM,C.bem],[A.VAR,C.varc],[R.tl,C.tl]];
  const cols=[
    {t:'ZFM',n:t2('zero fuel','uten drivstoff'),v:R.zfm,parts:base,lim:[[A.MZFM,'MZFM',C.red]]},
    {t:L(t2('Taxi','Takse')),n:t2('at the ramp','ved oppstilling'),v:R.ramp,parts:base.concat([[S.tof,C.fuel],[S.taxi,C.taxi]]),lim:[[A.MTM,'MTM',C.red]]},
    {t:'TOM',n:t2('take-off','avgang'),v:R.tom,parts:base.concat([[S.tof,C.fuel]]),lim:[[A.MTOM,'MTOM',C.red]].concat(R.perf?[[R.rtom,'PLTOM',C.amb]]:[])},
    {t:'LM',n:t2('landing','landing'),v:R.lm,parts:base.concat([[left,C.fuel]]),lim:[[A.MLM,'MLM',C.red]]}];
  const cwc=cw/cols.length, bw=Math.min(66,cwc*0.52), tops=[];
  cols.forEach((c,i)=>{ const cx=x0+cwc*i+cwc/2; let acc=0;
    c.parts.forEach(([v,col])=>{ if(v<=0) return; const ya=Y(acc), yb=Y(acc+v); if(ya-yb>0.5){ g.fillStyle=col; g.fillRect(cx-bw/2,yb,bw,ya-yb); g.fillStyle='rgba(8,12,16,.55)'; g.fillRect(cx-bw/2,yb,bw,1); } acc+=v; });
    tops.push([cx,Y(c.v)]);
    const eff=Math.min(...c.lim.map(l=>l[0])), over=c.v>eff+0.5;
    if(over) hatch(g,cx-bw/2,Y(c.v),bw,Y(eff)-Y(c.v),'rgba(236,90,71,.95)');
    c.lim.forEach(([m,n,col],j)=>{ line(g,cx-bw/2-9,Y(m),cx+bw/2+9,Y(m),col,2,[5,3]); txt(g,n+' '+nf(m/1000,1),cx,Y(m)-6-(j?0:0),col,'center',ph?9:10.5,600); });
    txt(g,c.t,cx,y0+ch+16,C.txt,'center',12,600); txt(g,tt(c.v),cx,y0+ch+31,over?C.red:C.txt,'center',11);
    txt(g,L(c.n),cx,y0+ch+45,C.dim,'center',9.5,500,SANS); });
  /* DOM bracket on the first bar, and what the segments are */
  { const cx=x0+cwc/2, xb=cx-bw/2-5, ya=Y(m0), yb=Y(A.DOM); line(g,xb,ya,xb,yb,C.mut,1); line(g,xb,yb,xb+4,yb,C.mut,1);
    if(!ph||cwc>84){ g.save(); g.translate(xb-5,(ya+yb)/2); g.rotate(-Math.PI/2); txt(g,'DOM '+nf(A.DOM/1000,1)+' t',0,0,C.mut,'center',9.5); g.restore(); }
    const ym=(Y(A.DOM)+Y(R.zfm))/2; if(Y(A.DOM)-Y(R.zfm)>16&&bw>=50) txt(g,L(t2('traffic load','trafikklast')),cx,ym+4,'#0d1318','center',9.5,700,SANS); }
  /* fuel burnt between take-off and landing */
  { const a=tops[2], b=tops[3]; line(g,a[0]+bw/2+3,a[1],b[0]-bw/2-3,b[1],C.fuel,1.4,[3,3]); tag(g,'− '+L(t2('trip fuel','turdrivstoff')),(a[0]+b[0])/2,Math.min(a[1],b[1])-26,C.fuel,'center',10); }
  txt(g,L(t2('axis starts at 36 t','aksen starter på 36 t')),x0,y0+ch+62,C.dim,'left',9,500,SANS);
  /* the traffic load each limit allows */
  const px=ph?x0-22:x0+cw+44, pw=(ph?W-28:W-px-22), py=ph?y0+ch+86:y0+2;
  txt(g,L(t2('Traffic load each limit allows','Trafikklast hver grense tillater')),px,py+8,C.txt,'left',12.5,650,SANS);
  const rows=[['zfm','MZFM − DOM'],['tom',(R.perf?'PLTOM':'MTOM')+' − DOM − '+L(t2('take-off fuel','avgangsdrivstoff'))],['lm','MLM − DOM − '+L(t2('take-off fuel + trip fuel','avgangsdrivstoff + turdrivstoff'))]];
  const vmax=Math.max(22000,R.tl*1.05,...R.lim.map(l=>l.v)), bx=px, bwid=pw-4, XV=v=>bx+clamp(v,0,vmax)/vmax*bwid; let y=py+26;
  rows.forEach(([k,lab])=>{ const lm=R.lim.find(l=>l.k===k), on=R.gov.k===k; txt(g,lab,bx,y+2,on?C.txt:C.mut,'left',10.5,on?650:500,SANS);
    g.fillStyle='rgba(255,255,255,.06)'; g.fillRect(bx,y+8,bwid,13); g.fillStyle=on?C.ok:'rgba(127,203,232,.45)'; g.fillRect(bx,y+8,Math.max(0,XV(lm.v)-bx),13);
    { const xv=XV(lm.v), xq=XV(R.tl), edge=xv>bx+bwid-74, hitOut=xq>xv&&xq<xv+84, hitIn=xq<=xv&&xq>xv-84, ins=edge||(hitOut&&!hitIn);
      txt(g,kg(lm.v),ins?xv-5:xv+6,y+18.5,ins?'#0d1318':(on?C.ok:C.mut),ins?'right':'left',10,600); }
    if(on) tag(g,L(t2('decides','bestemmer')),bx+bwid,y-2,C.ok,'right',9.5); y+=44; });
  const xa=XV(R.tl); line(g,xa,py+18,xa,y-14,R.under<0?C.red:C.txt,2); tag(g,L(t2('actual','faktisk'))+' '+kg(R.tl),xa,y-2,R.under<0?C.red:C.txt,xa>bx+bwid*0.6?'right':'left',10);
  y+=18; txt(g,R.under<0?L(t2('Overload','Overlast'))+' '+kg(-R.under):L(t2('Underload','Underlast'))+' '+kg(R.under),bx,y+4,R.under<0?C.red:C.ok,'left',14,700,SANS);
  txt(g,L(t2('allowed take-off mass','tillatt avgangsmasse'))+' '+tt(R.allowedTom),bx,y+22,C.mut,'left',10.5,500,SANS);
  return ph?y+30:Math.max(y0+ch+68,y+30); }

/* ---- Balance: the aircraft, its loads, the CG and the force on the tail ---- */
function drawBal(g,W,top){ const ph=W<760, R=M.cg(S), a0=-1.4, a1=42.6, padX=ph?8:24, s=(W-2*padX)/(a1-a0), X=a=>padX+(a-a0)*s;
  const ua=clamp(s/22,0.55,1), F=M.forces(R.to.m,R.to.pct);
  const gy=top+Math.max(12.3*s,6.6*s+104*ua)+6, Z=z=>gy-z*s;
  /* ground, datum and the ruler of arms */
  line(g,X(a0),gy+0.5,X(a1),gy+0.5,'rgba(214,226,236,.22)',1);
  line(g,X(0),Z(8.2),X(0),gy+22,C.amb,1.2,[4,3]); txt(g,L(t2('datum','datum')),X(0)+4,Z(8.2)+10,C.amb,'left',10,600,SANS);
  for(let a=0;a<=40;a+=5){ line(g,X(a),gy+18,X(a),gy+23,C.axis,1); txt(g,String(a),X(a),gy+35,C.dim,'center',9.5); }
  line(g,X(0),gy+18,X(42),gy+18,C.axis,1); txt(g,ph?L(t2('arm, m','arm, m')):L(t2('arm, metres from the datum','arm, meter fra datum')),X(42),gy+48,C.dim,'right',9.5,500,SANS);
  /* the aeroplane (nose to the left: arms grow aft) */
  if(window.CORE){ g.save(); g.translate(X(A.NOSE+17.2),gy); g.scale(-1,1); CORE.U.jet(g,{x:0,y:0,s,gear:1,eng:[1,1],tm:0}); g.restore(); }
  /* loads: cabin zones, holds, tanks */
  const zone=(k,x1,x2,z1,z2,frac,col,lab)=>{ const x=X(x1), w=X(x2)-X(x1), y=Z(z2), h=Z(z1)-Z(z2); g.fillStyle='rgba(13,19,24,.55)'; g.fillRect(x,y,w,h);
    g.globalAlpha=0.22+0.7*clamp(frac,0,1); g.fillStyle=col; g.fillRect(x,y+h*(1-clamp(frac,0,1)),w,h*clamp(frac,0,1)); g.globalAlpha=1; g.strokeStyle=frac>1?C.red:col; g.lineWidth=frac>1?2:1; g.strokeRect(x+.5,y+.5,w-1,h-1);
    if(w>26) txt(g,lab,x+(ph?3:6),y+h/2+3.5*FS,'#fff','left',ph?8.5:10,600); };
  zone('A',6.9,14.4,3.75,5.7,S.A/A.SEATS,C.blue,(ph?'A ':'A · ')+S.A); zone('B',14.6,22.8,3.75,5.7,S.B/A.SEATS,C.blue,(ph?'B ':'B · ')+S.B); zone('C',22.9,30.7,3.75,5.7,S.C/A.SEATS,C.blue,(ph?'C ':'C · ')+S.C);
  zone('fwd',7.6,12.4,2.25,3.5,S.fwd/A.HOLD.fwd,C.vio,nf(S.fwd,0)); zone('aft',22.0,27.0,2.25,3.5,S.aft/A.HOLD.aft,C.vio,nf(S.aft,0)); zone('bulk',27.3,29.7,2.4,3.5,S.bulk/A.HOLD.bulk,C.vio,ph?'':nf(S.bulk,0));
  { const sp=M.fuelSplit(S.tof); zone('ctr',15.6,18.4,2.2,3.0,sp.ctr/(A.FUELMAX-A.WINGMAX),C.fuel,ph?'':'CTR'); zone('wing',18.6,21.0,2.2,3.0,sp.wing/A.WINGMAX,C.fuel,ph?'':L(t2('WING','VINGE'))); }
  /* forces: weight at the CG, lift on the wing, the balancing force on the tail */
  const xg=X(R.to.arm), xl=X(M.armOf(A.CP)), xt=X(A.TAILARM), wl=(28+62*R.to.m/80000)*ua, ll=(28+62*F.lift/80000)*ua, tl=(0.5+3.0*clamp(Math.abs(F.tail)/5000,0,1))*s;
  arrow(g,xl,Z(6.3),xl,Z(6.3)-ll,C.ok,3); txt(g,L(t2('lift','løft')),xl+7,Z(6.3)-ll+10,C.ok,'left',10.5,650,SANS);
  arrow(g,xg,Z(4.3),xg,Z(4.3)+wl,C.txt,3); txt(g,L(t2('weight','vekt')),xg-7,Z(4.3)+wl-2,C.txt,'right',10.5,650,SANS);
  if(Math.abs(F.tail)>40){ const dn=F.tail>0; if(dn) arrow(g,xt,Z(3.9),xt,Z(3.9)+tl,C.vio,3); else arrow(g,xt,Z(3.9)+tl,xt,Z(3.9),C.vio,3);
    if(ph) tag(g,tt(Math.abs(F.tail)),xt-8,Z(3.9)+tl/2,C.vio,'right',9.5);
    else tag(g,L(dn?t2('tail down-force','nedoverkraft på halen'):t2('tail up-force','oppoverkraft på halen'))+' '+tt(Math.abs(F.tail)),xt-10,gy-14,C.vio,'right',10.5); }
  /* the CG at zero fuel and at take-off */
  dot(g,X(R.zf.arm),Z(4.3),4.5,null,C.tl,1.6); cgSym(g,xg,Z(4.3),ph?6:7.5);
  /* MAC on the wing, and the same chord enlarged below */
  const xm0=X(A.LEMAC), xm1=X(A.LEMAC+A.MAC), ym=Z(1.55); line(g,xm0,ym,xm1,ym,C.ok,2.2); line(g,xm0,ym-4,xm0,ym+4,C.ok,1.6); line(g,xm1,ym-4,xm1,ym+4,C.ok,1.6); txt(g,'MAC',xm1+5,ym+4,C.ok,'left',10,650,SANS);
  const bx0=ph?W*0.07:W*0.2, bx1=ph?W*0.93:W*0.8, yb=gy+72, bh=16, P=p=>bx0+(bx1-bx0)*clamp(p,-2,102)/100;
  line(g,xm0,ym+4,bx0,yb,'rgba(113,204,147,.35)',1); line(g,xm1,ym+4,bx1,yb,'rgba(113,204,147,.35)',1);
  g.fillStyle='rgba(255,255,255,.06)'; g.fillRect(bx0,yb,bx1-bx0,bh); const E=M.limits(clamp(R.to.m,M.MMIN,A.MTOM));
  g.fillStyle='rgba(113,204,147,.30)'; g.fillRect(P(E.f),yb,P(E.a)-P(E.f),bh); line(g,P(E.f),yb-3,P(E.f),yb+bh+3,C.ok,2); line(g,P(E.a),yb-3,P(E.a),yb+bh+3,C.ok,2);
  if(deepOn()){ g.strokeStyle='rgba(113,204,147,.9)'; g.lineWidth=1; g.setLineDash([3,3]); g.strokeRect(P(E.of),yb+3,P(E.oa)-P(E.of),bh-6); g.setLineDash([]); }
  for(let p=0;p<=100;p+=10){ line(g,P(p),yb+bh,P(p),yb+bh+(p%50?3:6),C.axis,1); if(p%(ph?50:25)===0||p%20===0&&!ph) txt(g,p+(p===100?' % MAC':''),P(p),yb+bh+17,C.dim,p===100?'right':'center',9.5); }
  if(ph) txt(g,L(t2('limits','grenser'))+' '+nf(E.f,1)+' – '+nf(E.a,1)+' % MAC',clamp((P(E.f)+P(E.a))/2,bx0+70,bx1-70),yb+bh+32,C.ok,'center',9.5,600,SANS);
  else { txt(g,L(t2('forward limit','fremre grense'))+' '+nf(E.f,1),P(E.f)+4,yb+bh+32,C.ok,'right',9.5,600,SANS); txt(g,L(t2('aft limit','bakre grense'))+' '+nf(E.a,1),P(E.a)-4,yb+bh+32,C.ok,'left',9.5,600,SANS); }
  if(deepOn()){ line(g,P(A.NP),yb-25,P(A.NP),yb+bh+6,C.amb,1.5,[3,2]); txt(g,L(t2('neutral point','nøytralpunkt')),P(A.NP)+5,yb-27,C.amb,'left',9.5,600,SANS); }
  const okT=M.inEnv(R.to), okZ=M.inEnv(R.zf);
  dot(g,P(R.zf.pct),yb+bh/2,4.5,null,okZ?C.tl:C.red,1.8); dot(g,P(R.ld.pct),yb+bh/2,3.2,C.vio);
  line(g,xg,Z(4.3)+wl+2,P(R.to.pct),yb-2,'rgba(255,255,255,.28)',1,[2,3]); cgSym(g,P(R.to.pct),yb+bh/2,7.5,okT?'#fff':C.red);
  tag(g,L(t2('take-off CG','CG ved avgang'))+' '+pc(R.to.pct),P(R.to.pct),yb-15,okT?C.txt:C.red,'center',10.5);
  return yb+bh+42; }

/* ---- Trim sheet: the index ladder, then the envelope ---- */
function drawEnv(g,W,top){ const ph=W<760, R=M.cg(S), x0=ph?50:142, x1=W-(ph?40:60), i0=10, i1=100, X=i=>x0+(clamp(i,i0-4,i1+4)-i0)/(i1-i0)*(x1-x0);
  const rh=ph?17:20; let y=top+30;
  txt(g,L(t2('index','indeks')),x0-8,y-10,C.dim,'right',9.5,500,SANS); for(let i=i0;i<=i1;i+=10){ line(g,X(i),y-4,X(i),y,C.axis,1); txt(g,String(i),X(i),y-9,C.dim,'center',9.5); } line(g,x0,y,x1,y,C.axis,1);
  const lab={dom:ph?'DOI':L(t2('DOM · index DOI','DOM · indeks DOI')),A:ph?'A':L(t2('Zone A','Sone A'))+' · '+S.A,B:ph?'B':L(t2('Zone B','Sone B'))+' · '+S.B,C:ph?'C':L(t2('Zone C','Sone C'))+' · '+S.C,
    fwd:ph?'FWD':L(t2('Forward hold','Fremre rom'))+' · '+nf(S.fwd,0),aft:ph?'AFT':L(t2('Aft hold','Bakre rom'))+' · '+nf(S.aft,0),bulk:ph?'BLK':L(t2('Bulk hold','Bulkrom'))+' · '+nf(S.bulk,0)};
  let idx=M.DOI; y+=rh*0.8; txt(g,lab.dom,x0-8,y+4,C.txt,'right',10,600,SANS); dot(g,X(idx),y,4,C.txt); txt(g,nf(idx,1),X(idx)+8,y+4,C.txt,'left',10);
  R.rows.slice(1).forEach(r=>{ const d=M.dIndex(r.m,r.arm), n=idx+d, yy=y+rh; line(g,X(idx),y,X(idx),yy,'rgba(255,255,255,.22)',1,[2,2]);
    line(g,x0,yy,x1,yy,'rgba(255,255,255,.05)',1); txt(g,lab[r.k],x0-8,yy+4,C.mut,'right',10,500,SANS);
    const col=d<0?C.blue:C.amb; if(Math.abs(X(n)-X(idx))>5) arrow(g,X(idx),yy,X(n),yy,col,2.2); else dot(g,X(idx),yy,2.5,col);
    { const xa=Math.min(X(n),X(idx)), xb=Math.max(X(n),X(idx)), rt=xb+48<W; txt(g,sg(d),rt?xb+8:xa-8,yy+4,col,rt?'left':'right',9.5,600); } idx=n; y=yy; });
  const zi=R.zf.idx; tag(g,L(t2('zero fuel index','indeks uten drivstoff'))+' '+nf(zi,1),X(zi),y+rh*0.95,C.tl,'center',10);
  /* the envelope: mass against index, with the lines of equal % MAC */
  const yc=y+rh*0.95+26, chh=clamp(W*(ph?0.62:0.3),220,360), m0=40000, m1=80000, Y=m=>yc+chh-(clamp(m,m0,m1)-m0)/(m1-m0)*chh, ix=(m,p)=>M.index(m,M.armOf(p));
  for(let m=m0;m<=m1;m+=10000){ line(g,x0,Y(m),x1,Y(m),C.grid,1); txt(g,nf(m/1000,0)+' t',x0-6,Y(m)+4,C.dim,'right',9.5); }
  line(g,x0,yc,x0,yc+chh,C.axis,1); line(g,x0,yc+chh,x1,yc+chh,C.axis,1); for(let i=i0;i<=i1;i+=10) txt(g,String(i),X(i),yc+chh+14,C.dim,'center',9.5);
  txt(g,L(t2('index','indeks')),x1,yc+chh+28,C.dim,'right',9.5,500,SANS);
  g.save(); g.beginPath(); g.rect(x0,yc-12,x1-x0,chh+12); g.clip();
  for(let p=10;p<=45;p+=5){ line(g,X(ix(m0,p)),Y(m0),X(ix(m1,p)),Y(m1),'rgba(200,215,225,.16)',1); }
  g.restore();
  for(let p=15;p<=40;p+=5){ const xx=X(ix(m1,p)); if(xx>x0+12&&xx<x1-8) txt(g,p+' %',xx,yc-3,C.dim,'center',9); }
  txt(g,'% MAC',x1+4,yc-3,C.dim,'left',9,500,SANS);
  const side=(key,rev)=>{ const pts=[]; for(let m=M.MMIN;m<=A.MTOM+1;m+=500){ const e=M.limits(m); pts.push([X(ix(m,e[key])),Y(m)]); } return rev?pts.reverse():pts; };
  const env=side('f').concat(side('a',true)); g.beginPath(); env.forEach(([x,yy],i)=>i?g.lineTo(x,yy):g.moveTo(x,yy)); g.closePath(); g.fillStyle='rgba(113,204,147,.10)'; g.fill(); g.strokeStyle=C.ok; g.lineWidth=2; g.stroke();
  if(deepOn()){ const op=side('of').concat(side('oa',true)); g.beginPath(); op.forEach(([x,yy],i)=>i?g.lineTo(x,yy):g.moveTo(x,yy)); g.closePath(); g.strokeStyle='rgba(113,204,147,.85)'; g.lineWidth=1; g.setLineDash([4,3]); g.stroke(); g.setLineDash([]);
    txt(g,L(t2('operational limits','operative grenser')),X(ix(47000,(M.limits(47000).of+M.limits(47000).oa)/2)),Y(47000)+4,'rgba(113,204,147,.9)','center',9.5,600,SANS); }
  txt(g,L(t2('forward limit','fremre grense')),X(ix(46000,15))-6,Y(46000)+4,C.ok,'right',9.5,600,SANS); txt(g,L(t2('aft limit','bakre grense')),X(ix(46000,M.limits(46000).a))+6,Y(46000)+4,C.ok,'left',9.5,600,SANS);
  [[A.MZFM,'MZFM'],[A.MLM,'MLM'],[A.MTOM,'MTOM']].forEach(([m,t])=>{ line(g,x0,Y(m),x1,Y(m),'rgba(236,90,71,.75)',1,[4,4]); txt(g,t,x1+4,Y(m)+3.5,C.red,'left',9.5,600); });
  /* the drop from the ladder, the fuel going in, the fuel burning off */
  line(g,X(zi),y+rh*0.95+9,X(zi),Y(R.zf.m),'rgba(127,203,232,.5)',1,[3,3]);
  poly(g,R.load.map(p=>[X(p.idx),Y(p.m)]),C.fuel,1.6,[2,3]); poly(g,R.path.map(p=>[X(p.idx),Y(p.m)]),C.vio,2);
  const pt=(p,t,col,lim,al)=>{ const okc=M.inEnv(p)&&p.m<=lim+0.5, oko=M.inEnv(p,true); const c=okc?col:C.red; dot(g,X(p.idx),Y(p.m),6,c,'#0d1318',1.5);
    tag(g,t+' '+pc(p.pct)+(okc&&!oko&&deepOn()?' ·':'' ),X(p.idx)+(al==='right'?-10:10),Y(p.m),okc?(oko?C.txt:C.amb):C.red,al||'left',10); };
  pt(R.zf,'ZFM',C.tl,A.MZFM,'right'); pt(R.ld,'LM',C.vio,A.MLM,'right'); pt(R.to,'TOM','#fff',Math.min(A.MTOM,S.pl||A.MTOM),'left');
  tag(g,L(t2('trim','trim'))+' '+thsT(R.to.pct),X(R.to.idx)+10,Y(R.to.m)-19,C.amb,'left',9.5);
  return yc+chh+36; }

/* ---- Cargo hold: one item on the floor ---- */
function drawCargo(g,W,top){ const ph=W<760, F=M.floor(S.cm,S.cl,S.cw), HL=4.4, fx0=ph?18:40, fx1=ph?W-18:W*0.56, sc=(fx1-fx0)/HL, fy=top+34+1.35*sc;
  const colF=F.okF?C.ok:C.red, colR=F.okR?C.ok:C.red;
  /* side view: floor, frames, ceiling */
  txt(g,L(t2('Side view of the hold','Lasterommet sett fra siden')),fx0,top+16,C.mut,'left',10.5,600,SANS);
  line(g,fx0,fy-1.25*sc,fx1,fy-1.25*sc,'rgba(214,226,236,.25)',1.2); g.fillStyle='rgba(255,255,255,.05)'; g.fillRect(fx0,fy,fx1-fx0,7); line(g,fx0,fy,fx1,fy,C.txt,2);
  for(let x=0;x<=HL+1e-6;x+=0.53) line(g,fx0+x*sc,fy+7,fx0+x*sc,fy+13,C.axis,1);
  const bw=S.cl*sc, bh=clamp(0.42+S.cm/3000*0.55,0.42,0.95)*sc, bxm=(fx0+fx1)/2, bx=bxm-bw/2, by=fy-bh;
  g.fillStyle='#B58B55'; g.fillRect(bx,by,bw,bh); g.strokeStyle='#5E4526'; g.lineWidth=1.5; g.strokeRect(bx+.5,by+.5,bw-1,bh-1); line(g,bx,by+bh*0.33,bx+bw,by+bh*0.33,'rgba(60,40,20,.5)',1);
  txt(g,kg(S.cm),bxm,by+bh/2+5,'#1b130a','center',bw>70?12:10,700);
  /* straps to the tie-down points */
  [[-1],[1]].forEach(([d])=>{ const xa=bxm+d*(bw/2+0.28*sc), xb=bxm+d*bw*0.22; line(g,xa,fy,xb,by,C.amb,2); dot(g,xa,fy,3.2,C.amb); }); line(g,bxm-bw*0.22,by,bxm+bw*0.22,by,C.amb,2);
  txt(g,L(t2('straps to tie-down points','stropper til festepunkter')),bxm,by-9,C.amb,'center',9.5,600,SANS);
  /* the pressure on the floor */
  const n=Math.max(2,Math.round(bw/16)); for(let i=0;i<n;i++){ const x=bx+bw*(i+0.5)/n, len=clamp(10+F.fl/A.FLOOR*18,10,44); arrow(g,x,fy+16,x,fy+16+len,colF,1.8); }
  const yd=fy+70; line(g,bx,yd,bx+bw,yd,C.mut,1); line(g,bx,yd-4,bx,yd+4,C.mut,1); line(g,bx+bw,yd-4,bx+bw,yd+4,C.mut,1);
  txt(g,nf(S.cl,2)+' m '+L(t2('along the fuselage','langs flykroppen')),bxm,yd+15,C.mut,'center',10,500,SANS);
  /* footprint from above */
  const HW=2.6, py0=yd+34, psc=Math.min(sc,(ph?110:130)/HW); txt(g,L(t2('From above: the contact area','Ovenfra: kontaktflaten')),fx0,py0+4,C.mut,'left',10.5,600,SANS);
  const ty=py0+14, tx0=bxm-HL*psc/2; g.strokeStyle='rgba(214,226,236,.3)'; g.lineWidth=1.2; g.strokeRect(tx0,ty,HL*psc,HW*psc);
  const fw=S.cl*psc, fh=Math.min(HW,S.cw)*psc; g.fillStyle='rgba(181,139,85,.55)'; g.fillRect(bxm-fw/2,ty+HW*psc/2-fh/2,fw,fh); g.strokeStyle='#B58B55'; g.strokeRect(bxm-fw/2,ty+HW*psc/2-fh/2,fw,fh);
  txt(g,nf(S.cl,2)+' × '+nf(S.cw,2)+' m = '+nf(F.area,2)+' m²',bxm,ty+HW*psc+16,C.txt,'center',10.5);
  const leftEnd=ty+HW*psc+30;
  /* the two limits */
  const mx=ph?fx0:W*0.62, mw=(ph?W-fx0*2:W-mx-30); let y=ph?leftEnd+12:top+40;
  const meter=(title,val,lim,unit,col,why)=>{ txt(g,title,mx,y,C.txt,'left',12.5,650,SANS); const vmax=lim*1.6, XV=v=>mx+clamp(v,0,vmax)/vmax*mw;
    g.fillStyle='rgba(255,255,255,.06)'; g.fillRect(mx,y+10,mw,16); g.fillStyle=col; g.globalAlpha=.85; g.fillRect(mx,y+10,XV(val)-mx,16); g.globalAlpha=1;
    line(g,XV(lim),y+5,XV(lim),y+31,C.red,2,[4,3]); txt(g,L(t2('max','maks'))+' '+nf(lim,0),XV(lim),y+44,C.red,'center',9.5,600);
    txt(g,nf(val,0)+' '+unit,mx,y+62,col,'left',17,700); txt(g,why,mx,y+79,C.mut,'left',10.5,500,SANS); y+=112; };
  meter(L(t2('Floor load','Gulvbelastning')),F.fl,A.FLOOR,'kg/m²',colF,nf(S.cm,0)+' kg ÷ '+nf(F.area,2)+' m²');
  meter(L(t2('Running load','Løpende last')),F.run,A.RUN,'kg/m',colR,nf(S.cm,0)+' kg ÷ '+nf(S.cl,2)+' m');
  txt(g,L(t2('Largest mass on this footprint','Største masse på denne flaten'))+': '+kg(F.maxMass),mx,y-8,C.mut,'left',10.5,500,SANS);
  return Math.max(leftEnd,y)+6; }

/* ---------------- readout chip, legend, "what you're seeing" ---------------- */
const VIEWS=[['link',t2('How it connects','Slik henger det sammen')],['mass',t2('Masses','Masser')],['bal',t2('Balance','Balanse')],['env',t2('Trim sheet','Trimark')],['cargo',t2('Cargo hold','Lasterom')]];
const ch=(i,b,cls)=>`<span><i>${i}</i><b${cls?` class="${cls}"`:''}>${b}</b></span>`;
const limName=R=>R.gov.k==='tom'&&R.perf?'PLTOM':LIMN[R.gov.k];
function status(){ const R=M.cg(S), Rm=M.masses(S), out=[]; if(!M.inEnv(R.zf)) out.push('ZFM'); if(!M.inEnv(R.to)) out.push('TOM'); if(!M.inEnv(R.ld)) out.push('LM');
  const op=[]; if(deepOn()){ if(M.inEnv(R.zf)&&!M.inEnv(R.zf,true)) op.push('ZFM'); if(M.inEnv(R.to)&&!M.inEnv(R.to,true)) op.push('TOM'); if(M.inEnv(R.ld)&&!M.inEnv(R.ld,true)) op.push('LM'); }
  return {R,Rm,out,op,mass:Rm.over.zfm||Rm.over.tom||Rm.over.lm,fwd:out.length&&R.to.pct<M.limits(M.clamp(R.to.m,M.MMIN,A.MTOM)).f||(!M.inEnv(R.zf)&&R.zf.pct<M.limits(R.zf.m).f)}; }
function readout(){ let h='';
  if(S.mode==='link'){ const R=M.cg(S), q=status(); h=ch(L(t2('Σ mass','Σ masse')),kg(R.to.m))+ch(L(t2('Σ moment','Σ moment')),nf(Math.round(R.to.mom),0)+' kg·m')
    +ch('CG',nf(R.to.arm,2)+' m · '+pc(R.to.pct)+' MAC',M.inEnv(R.to)?'g':'r')+ch(L(t2('State','Status')),q.out.length?L(t2('outside','utenfor'))+': '+q.out.join(', '):q.mass?L(t2('mass limit exceeded','massegrense overskredet')):L(t2('inside the envelope','innenfor konvolutten')),q.out.length||q.mass?'r':'g'); }
  else if(S.mode==='mass'){ const R=M.masses(S); h=ch(L(t2('Traffic load','Trafikklast')),kg(R.tl))+ch('ZFM',tt(R.zfm),R.over.zfm?'r':'')+ch('TOM',tt(R.tom),R.over.tom?'r':'')+ch('LM',tt(R.lm),R.over.lm?'r':'')
    +ch(L(t2('Allowed traffic load','Tillatt trafikklast')),kg(R.allowedTl)+' · '+limName(R),'a')+ch(L(R.under<0?t2('Overload','Overlast'):t2('Underload','Underlast')),kg(Math.abs(R.under)),R.under<0?'r':'g'); }
  else if(S.mode==='bal'){ const R=M.cg(S), F=M.forces(R.to.m,R.to.pct);
    h=ch(L(t2('Take-off CG','CG ved avgang')),pc(R.to.pct)+' MAC · '+nf(R.to.arm,2)+' m',M.inEnv(R.to)?'g':'r')+ch(L(t2('Zero fuel CG','CG uten drivstoff')),pc(R.zf.pct),M.inEnv(R.zf)?'':'r')+ch(L(t2('Landing CG','CG ved landing')),pc(R.ld.pct),M.inEnv(R.ld)?'':'r')
    +ch(L(F.tail>=0?t2('Tail down-force','Nedoverkraft på halen'):t2('Tail up-force','Oppoverkraft på halen')),tt(Math.abs(F.tail)),'a')+ch(L(t2('Stall speed','Steilefart')),sg(F.vs*100)+' %'); }
  else if(S.mode==='env'){ const q=status(), R=q.R; const st=q.out.length?L(t2('outside the envelope','utenfor konvolutten'))+': '+q.out.join(', '):q.mass?L(t2('a mass limit is exceeded','en massegrense er overskredet')):q.op.length?L(t2('outside the operational limits','utenfor de operative grensene'))+': '+q.op.join(', '):L(t2('within limits','innenfor grensene'));
    h=ch(L(t2('Zero fuel index','Indeks uten drivstoff')),nf(R.zf.idx,1))+ch(L(t2('Take-off index','Indeks ved avgang')),nf(R.to.idx,1))+ch(L(t2('Take-off CG','CG ved avgang')),pc(R.to.pct)+' MAC')+ch(L(t2('Take-off trim','Avgangstrim')),thsT(R.to.pct),'a')+ch(L(t2('State','Tilstand')),st,q.out.length||q.mass?'r':q.op.length?'a':'g'); }
  else { const F=M.floor(S.cm,S.cl,S.cw); h=ch(L(t2('Floor load','Gulvbelastning')),nf(F.fl,0)+' kg/m²',F.okF?'g':'r')+ch(L(t2('Running load','Løpende last')),nf(F.run,0)+' kg/m',F.okR?'g':'r')+ch(L(t2('Contact area','Kontaktflate')),nf(F.area,2)+' m²')+ch(L(t2('Largest mass here','Største masse her')),kg(F.maxMass)); }
  el('chip').innerHTML=h; const v=VIEWS.find(v=>v[0]===S.mode); el('xsv').textContent=v?L(v[1]):''; }
function legend(){ const lg=(c,t,k)=>`<span><i class="${k||''}" style="--c:${c}"></i>${L(t)}</span>`; let s='';
  if(S.mode==='link') s=lg(C.bem,t2('the aircraft itself (DOM)','selve flyet (DOM)'))+lg(C.blue,t2('passengers','passasjerer'))+lg(C.vio,t2('holds','lasterom'))+lg(C.fuel,t2('fuel','drivstoff'))+lg('#ffce40',t2('what you changed last','det du endret sist'))+lg(C.ok,t2('certified envelope','sertifisert konvolutt'));
  else if(S.mode==='mass') s=lg(C.bem,t2('basic empty mass','grunnleggende tommasse'))+lg(C.varc,t2('crew, catering (variable load)','besetning, catering (variabel last)'))+lg(C.tl,t2('traffic load','trafikklast'))+lg(C.fuel,t2('fuel','drivstoff'))+lg(C.red,t2('structural limit','strukturgrense'),'ln');
  else if(S.mode==='bal') s=lg(C.blue,t2('passengers','passasjerer'))+lg(C.vio,t2('hold load, and the tail force','last i rom, og kraften på halen'))+lg(C.fuel,t2('fuel','drivstoff'))+lg(C.ok,t2('allowed CG range at this mass','tillatt CG-område ved denne massen'));
  else if(S.mode==='env') s=lg(C.blue,t2('load ahead of the reference: index down','last foran referansen: indeks ned'),'ln')+lg(C.amb,t2('load behind it: index up; fuel going in','last bak den: indeks opp; drivstoff inn'),'ln')+lg(C.vio,t2('fuel burning off','drivstoff brennes'),'ln')+lg(C.ok,t2('certified envelope','sertifisert konvolutt'),'ln');
  else s=lg(C.ok,t2('within the limit','innenfor grensen'))+lg(C.red,t2('limit exceeded','grensen overskredet'))+lg(C.amb,t2('restraint','sikring'),'ln');
  el('vleg').innerHTML=s; }
function see(){ let t;
  if(S.mode==='link'){ const R=M.cg(S), row=LK.hi&&LROWS.find(x=>x[0]===LK.hi), pv=LK.prev;
    if(LK.hi==='trip') t=t2('<b>Trip fuel only moves the landing point.</b> The take-off load is the same, so the sums and the take-off CG do not change. Follow the violet line down to the landing point as the fuel burns.','<b>Turdrivstoff flytter bare landingspunktet.</b> Lasten ved avgang er den samme, så summene og CG ved avgang endrer seg ikke. Følg den fiolette linja ned til landingspunktet mens drivstoffet brennes.');
    else if(row&&pv&&LK.dm){ const add=LK.dm>0, aft=R.to.pct>pv.pct, arm=LK.hi==='fuel'?(LK.dmom/LK.dm):A.ARM[LK.hi], ahead=arm<pv.arm;
      const en=`<b>${add?'You added':'You removed'} ${kg(Math.abs(LK.dm))} at ${nf(arm,2)} m.</b> That is ${add?'+':'−'}${nf(Math.round(Math.abs(LK.dmom)),0)} kg·m of moment. The load sits ${ahead?'ahead of':'behind'} the old CG (${nf(pv.arm,2)} m), so ${add===!ahead?'the CG moves aft':'the CG moves forward'}: ${pc(pv.pct)} → ${pc(R.to.pct)} MAC. The point on the envelope moves ${LK.dm>0?'up':'down'} (mass) and ${aft?'right':'left'} (CG).`;
      const no=`<b>Du ${add?'la til':'fjernet'} ${kg(Math.abs(LK.dm))} ved ${nf(arm,2)} m.</b> Det er ${add?'+':'−'}${nf(Math.round(Math.abs(LK.dmom)),0)} kg·m moment. Lasten ligger ${ahead?'foran':'bak'} den gamle CG-en (${nf(pv.arm,2)} m), så ${add===!ahead?'CG flytter seg bakover':'CG flytter seg fremover'}: ${pc(pv.pct)} → ${pc(R.to.pct)} MAC. Punktet i konvolutten flytter seg ${LK.dm>0?'opp':'ned'} (masse) og ${aft?'til høyre':'til venstre'} (CG).`;
      t=t2(en,no); }
    else t=t2('<b>Three steps, one load.</b> ① Every load has a mass and an arm. ② Mass × arm is its moment; add all the masses and all the moments. ③ Σ moment ÷ Σ mass is the CG, and that CG at that mass is one point on the envelope. Move any slider: the same item lights up in all three steps, and the point shows where it moved from.','<b>Tre steg, én last.</b> ① Hver last har en masse og en arm. ② Masse × arm er momentet; summer alle massene og alle momentene. ③ Σ moment ÷ Σ masse er CG, og den CG-en ved den massen er ett punkt i konvolutten. Flytt en glidebryter: den samme lasten lyser opp i alle tre stegene, og punktet viser hvor det flyttet seg fra.');
    if(!M.inEnv(R.to)) t={en:t.en+(R.to.pct<M.limits(clamp(R.to.m,M.MMIN,A.MTOM)).f?' <b>Now ahead of the forward limit:</b> move load aft.':' <b>Now behind the aft limit:</b> move load forward.'),no:t.no+(R.to.pct<M.limits(clamp(R.to.m,M.MMIN,A.MTOM)).f?' <b>Nå foran fremre grense:</b> flytt last bakover.':' <b>Nå bak bakre grense:</b> flytt last fremover.')}; }
  else if(S.mode==='mass'){ const R=M.masses(S);
    t= R.over.fuel?t2('<b>More fuel than the tanks hold.</b> Take-off fuel plus taxi fuel cannot exceed the usable capacity of 18 700 kg.','<b>Mer drivstoff enn tankene rommer.</b> Avgangsdrivstoff pluss taksedrivstoff kan ikke overstige den brukbare kapasiteten på 18 700 kg.')
     : R.under<0?t2(`<b>Overloaded by ${kg(-R.under)}.</b> The ${limName(R)} limit is the one that is broken first. Take off traffic load, or, unless it is the MZFM, change the fuel.`,`<b>Overlastet med ${kg(-R.under)}.</b> ${limName(R)}-grensen er den som brytes først. Ta av trafikklast, eller endre drivstoffet, med mindre det er MZFM som begrenser.`)
     : R.gov.k==='zfm'?t2('<b>MZFM decides.</b> The zero fuel mass limit protects the wing root: fuel in the wings relieves the bending from the fuselage load, so above the MZFM any extra mass may only be fuel. More fuel does not cost traffic load here, until the MTOM or the MLM takes over.','<b>MZFM bestemmer.</b> Grensen for masse uten drivstoff beskytter vingeroten: drivstoff i vingene avlaster bøyningen fra lasten i flykroppen, så over MZFM kan ekstra masse bare være drivstoff. Mer drivstoff koster ikke trafikklast her, før MTOM eller MLM tar over.')
     : R.gov.k==='tom'?(R.perf?t2('<b>The performance-limited take-off mass decides.</b> Runway, climb or obstacles allow less than the structure does today, so the regulated take-off mass is the lower, amber line. Every extra kilogram of fuel now costs a kilogram of traffic load.','<b>Ytelsesbegrenset avgangsmasse bestemmer.</b> Bane, stigning eller hindringer tillater mindre enn strukturen i dag, så regulert avgangsmasse er den lavere, gule linjen. Hvert ekstra kilo drivstoff koster nå et kilo trafikklast.')
        :t2('<b>MTOM decides.</b> Every extra kilogram of fuel now costs a kilogram of traffic load. This is the usual limit on a long sector.','<b>MTOM bestemmer.</b> Hvert ekstra kilo drivstoff koster nå et kilo trafikklast. Dette er den vanlige grensen på en lang etappe.'))
     : t2('<b>MLM decides.</b> Little fuel is burnt on the way, so the aircraft arrives heavy. Fuel carried for the next sector (tankering) quickly hits the landing limit: allowed traffic load = MLM − DOM − take-off fuel + trip fuel.','<b>MLM bestemmer.</b> Lite drivstoff brennes underveis, så flyet kommer tungt frem. Drivstoff som tas med til neste etappe (tankering) treffer fort landingsgrensen: tillatt trafikklast = MLM − DOM − avgangsdrivstoff + turdrivstoff.'); }
  else if(S.mode==='bal'){ const R=M.cg(S), e=M.limits(M.clamp(R.to.m,M.MMIN,A.MTOM)), F=M.forces(R.to.m,R.to.pct);
    t= R.to.pct<e.f?t2('<b>Ahead of the forward limit.</b> The tail has to push down very hard to hold the nose up. There may not be enough elevator to rotate at take-off or to flare at landing, the stall speed is up and the nose gear carries more. Move load aft.','<b>Foran fremre grense.</b> Halen må presse veldig hardt ned for å holde nesen oppe. Det er kanskje ikke nok høyderor til å rotere ved avgang eller flate ut ved landing, steilefarten er høyere og nesehjulet bærer mer. Flytt last bakover.')
     : R.to.pct>e.a?(F.tail<0?t2('<b>Behind the aft limit, and behind the centre of lift.</b> The tail now has to lift instead of push down. The aircraft is close to, or past, the point where it stops being stable in pitch: it will not return by itself after a disturbance. Move load forward.','<b>Bak bakre grense, og bak løftsenteret.</b> Halen må nå løfte i stedet for å presse ned. Flyet er nær, eller forbi, punktet der det slutter å være stabilt i pitch: det går ikke tilbake av seg selv etter en forstyrrelse. Flytt last fremover.')
        :t2('<b>Behind the aft limit.</b> Little tail force is needed, but the stability margin is too small: light, sensitive controls, easy to over-rotate, and hard to recover from a stall. Move load forward.','<b>Bak bakre grense.</b> Det trengs lite halekraft, men stabilitetsmarginen er for liten: lette, følsomme ror, lett å overrotere og vanskelig å komme ut av en steiling. Flytt last fremover.'))
     : t2(`<b>Moments add, the CG follows.</b> Each load pulls the CG towards its own arm. Here the wing lifts behind the CG, so the tail pushes down with ${tt(Math.abs(F.tail))} to balance. The further forward the CG, the bigger that force, and the wing has to lift it as well.`,`<b>Momentene legges sammen, CG følger etter.</b> Hver last trekker CG mot sin egen arm. Her løfter vingen bak CG, så halen presser ned med ${tt(Math.abs(F.tail))} for å balansere. Jo lenger frem CG ligger, desto større blir kraften, og vingen må løfte den også.`); }
  else if(S.mode==='env'){ const q=status();
    t= q.out.length?t2(`<b>Outside the envelope at ${q.out.join(', ')}.</b> All three points must be inside: zero fuel, take-off and landing. Move passengers or hold load until they are, and watch which rows of the ladder move the index most.`,`<b>Utenfor konvolutten ved ${q.out.join(', ')}.</b> Alle tre punktene må være innenfor: uten drivstoff, avgang og landing. Flytt passasjerer eller last til de er det, og se hvilke rader i stigen som flytter indeksen mest.`)
     : q.mass?t2('<b>The CG is fine, but a mass limit is exceeded.</b> The envelope has a top as well as sides: the zero fuel point must be below the MZFM line, the landing point below the MLM and the take-off point below the MTOM, or below today’s performance limit if that is lower.','<b>CG er i orden, men en massegrense er overskredet.</b> Konvolutten har et tak i tillegg til sider: punktet uten drivstoff må ligge under MZFM-linjen, landingspunktet under MLM og avgangspunktet under MTOM, eller under dagens ytelsesgrense hvis den er lavere.')
     : q.op.length?t2(`<b>Inside the certified envelope, outside the operational one (${q.op.join(', ')}).</b> The operator keeps a margin inside the certified limits for seating, loading and fuel errors and for movement in flight. A load sheet is planned inside the dashed line.`,`<b>Innenfor den sertifiserte konvolutten, utenfor den operative (${q.op.join(', ')}).</b> Operatøren holder en margin innenfor de sertifiserte grensene for feil i seteplassering, lasting og drivstoff og for bevegelse underveis. Et lasteark planlegges innenfor den stiplede linjen.`)
     : t2('<b>Read it like a trim sheet.</b> Start at the dry operating index. Each row moves the index: left for a load ahead of the reference arm, right for one behind it. Drop the result to the zero fuel mass, follow the dotted line as the fuel goes in to the take-off point, then the solid line as it burns to the landing point.','<b>Les det som et trimark.</b> Start på tørr operativ indeks. Hver rad flytter indeksen: til venstre for last foran referansearmen, til høyre for last bak den. Slipp resultatet ned til masse uten drivstoff, følg den prikkede linjen mens drivstoffet fylles til avgangspunktet, og så den heltrukne mens det brennes til landingspunktet.'); }
  else { const F=M.floor(S.cm,S.cl,S.cw);
    t= !F.okF&&!F.okR?t2('<b>Both limits exceeded.</b> The floor panel is overloaded and so is the fuselage structure under it. A larger base helps the floor load; only more length along the fuselage helps the running load.','<b>Begge grensene er overskredet.</b> Gulvplaten er overbelastet, og det er også skrogstrukturen under. En større flate hjelper gulvbelastningen; bare mer lengde langs flykroppen hjelper den løpende lasten.')
     : !F.okF?t2(`<b>Too much on too small an area.</b> The floor panel would be overloaded. Put the item on a load spreader: it needs at least ${nf(F.needArea,2)} m² of contact area.`,`<b>For mye på for liten flate.</b> Gulvplaten ville blitt overbelastet. Sett kollien på en lastfordeler: den trenger minst ${nf(F.needArea,2)} m² kontaktflate.`)
     : !F.okR?t2(`<b>Too much per metre of fuselage.</b> The frames and beams under the floor carry the load along the fuselage. Turn the item lengthwise or spread it: it needs at least ${nf(F.needLen,2)} m of length.`,`<b>For mye per meter flykropp.</b> Spantene og bjelkene under gulvet bærer lasten langs flykroppen. Snu kollien på langs eller fordel den: den trenger minst ${nf(F.needLen,2)} m lengde.`)
     : t2('<b>Within both limits.</b> Floor load is the mass on each square metre of contact area; running load is the mass on each metre of fuselage length. The item is strapped to tie-down points so it cannot move and shift the CG.','<b>Innenfor begge grensene.</b> Gulvbelastning er massen på hver kvadratmeter kontaktflate; løpende last er massen på hver meter flykropp. Kollien er stroppet til festepunkter så den ikke kan flytte seg og forskyve CG.'); }
  el('xsee').innerHTML=L(t); }
function advRo(){ const ro=(k,v)=>`<div class="rrow"><span>${L(k)}</span><b>${v}</b></div>`, R=M.masses(S), c=M.cg(S), F=M.forces(c.to.m,c.to.pct);
  el('advRo').innerHTML=ro(t2('Taxi (ramp) mass / MTM','Taksemasse / MTM'),tt(R.ramp)+' / '+tt(A.MTM))+ro(t2('Operating mass (DOM + take-off fuel)','Operativ masse (DOM + avgangsdrivstoff)'),tt(A.DOM+S.tof))+ro(t2('Block fuel','Blokkdrivstoff'),kg(S.tof+S.taxi))+ro(t2('Take-off fuel at 0.79 kg/L','Avgangsdrivstoff ved 0,79 kg/L'),nf(Math.round(S.tof/0.79/10)*10,0)+' L');
  el('advRo2').innerHTML=ro(t2('Dry operating index (DOI)','Tørr operativ indeks (DOI)'),nf(M.DOI,1))+ro(t2('Index, zero fuel / take-off','Indeks, uten drivstoff / avgang'),nf(c.zf.idx,1)+' / '+nf(c.to.idx,1))+ro(t2('Take-off CG arm','CG-arm ved avgang'),nf(c.to.arm,3)+' m')+ro(t2('Distance to the neutral point','Avstand til nøytralpunktet'),nf(F.margin*100,1)+' % MAC'); }

/* ---------------- views and controls ---------------- */
function drawTabs(){ el('vtabs').innerHTML=VIEWS.map(([k,t])=>`<button type="button" role="tab" data-v="${k}" class="${k===S.mode?'on':''}" aria-selected="${k===S.mode}">${L(t)}</button>`).join(''); }
el('vtabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setMode(b.dataset.v); });
function setMode(m){ if(!VIEWS.some(v=>v[0]===m)) m='link'; S.mode=m; el('xpanel').querySelectorAll('[data-pv]').forEach(d=>{ d.hidden=!d.dataset.pv.split(' ').includes(m); }); drawTabs(); drawPre(); upd(); }
LAB.add({},{'Passengers':'Passasjerer','Baggage and cargo':'Bagasje og frakt','Zone A, rows 1–10':'Sone A, rad 1–10','Zone B, rows 11–20':'Sone B, rad 11–20','Zone C, rows 21–30':'Sone C, rad 21–30',
 'Forward hold':'Fremre lasterom','Aft hold':'Bakre lasterom','Bulk hold':'Bulkrom','Take-off fuel':'Avgangsdrivstoff','Trip fuel':'Turdrivstoff','Taxi fuel':'Taksedrivstoff',
 'Performance-limited take-off mass':'Ytelsesbegrenset avgangsmasse','Mass of the item':'Kolliens masse','Length along the fuselage':'Lengde langs flykroppen','Width across the hold':'Bredde på tvers av rommet'});
const sl={};
function buildCtl(){ ['ldCtl','cabCtl','holdCtl','fuCtl','advCtl','cgoCtl'].forEach(i=>el(i).innerHTML='');
  const add=(bx,k,o)=>{ sl[k]=LAB.slider(el(bx),o); };
  add('ldCtl','pax',{label:'Passengers',min:0,max:180,step:1,v:pax(),f:v=>v+' × 84 kg',on:v=>{ const b=Math.floor(v/3), r=v-3*b; S.A=b+(r>0?1:0); S.B=b+(r>1?1:0); S.C=b; syncLoad(); upd(); }});
  add('ldCtl','cgo',{label:'Baggage and cargo',min:0,max:9400,step:50,v:hold(),f:kg,on:v=>{ S.fwd=Math.min(A.HOLD.fwd,Math.round(v*0.36/50)*50); S.bulk=Math.min(A.HOLD.bulk,Math.round(v*0.16/50)*50); S.aft=Math.min(A.HOLD.aft,v-S.fwd-S.bulk); if(S.fwd+S.aft+S.bulk<v) S.fwd=Math.min(A.HOLD.fwd,v-S.aft-S.bulk); syncLoad(); upd(); }});
  [['A','Zone A, rows 1–10'],['B','Zone B, rows 11–20'],['C','Zone C, rows 21–30']].forEach(([k,lab])=>add('cabCtl',k,{label:lab,min:0,max:A.SEATS,step:1,v:S[k],f:v=>v+' / '+A.SEATS,on:v=>{ S[k]=v; syncLoad(); upd(); }}));
  [['fwd','Forward hold'],['aft','Aft hold'],['bulk','Bulk hold']].forEach(([k,lab])=>add('holdCtl',k,{label:lab,min:0,max:A.HOLD[k],step:50,v:S[k],f:kg,on:v=>{ S[k]=v; syncLoad(); upd(); }}));
  add('fuCtl','tof',{label:'Take-off fuel',min:3000,max:18500,step:100,v:S.tof,f:kg,on:v=>{ S.tof=v; if(S.trip>v-1500){ S.trip=Math.max(1000,v-1500); sl.trip.set(S.trip); } upd(); }});
  add('fuCtl','trip',{label:'Trip fuel',min:1000,max:17000,step:100,v:S.trip,f:kg,on:v=>{ S.trip=Math.min(v,S.tof-1500); if(S.trip!==v) sl.trip.set(S.trip); upd(); }});
  add('advCtl','taxi',{label:'Taxi fuel',min:0,max:600,step:50,v:S.taxi,f:kg,on:v=>{ S.taxi=v; upd(); }});
  add('advCtl','pl',{label:'Performance-limited take-off mass',min:60000,max:78000,step:500,v:S.pl,f:v=>v>=A.MTOM?L(t2('not limiting','begrenser ikke')):tt(v),on:v=>{ S.pl=v; upd(); }});
  add('cgoCtl','cm',{label:'Mass of the item',min:100,max:3000,step:50,v:S.cm,f:kg,on:v=>{ S.cm=v; upd(); }});
  add('cgoCtl','cl',{label:'Length along the fuselage',min:0.4,max:3,step:0.05,v:S.cl,f:v=>nf(v,2)+' m',on:v=>{ S.cl=v; upd(); }});
  add('cgoCtl','cw',{label:'Width across the hold',min:0.4,max:2.4,step:0.05,v:S.cw,f:v=>nf(v,2)+' m',on:v=>{ S.cw=v; upd(); }}); }
/* the total sliders and the per-zone sliders show the same load */
function syncLoad(){ if(sl.pax) sl.pax.set(pax()); if(sl.cgo) sl.cgo.set(hold()); ['A','B','C','fwd','aft','bulk'].forEach(k=>{ if(sl[k]) sl[k].set(S[k]); }); }

const D=M.DEF;
const SCN={mass:[[t2('Typical flight','Vanlig flyging'),D],[t2('Full cabin, short hop','Full kabin, kort tur'),{A:60,B:60,C:60,fwd:1300,aft:1700,bulk:300,tof:6000,trip:3500,pl:A.MTOM}],
   [t2('Short hop, fuel for the return','Kort tur, drivstoff til returen'),{A:50,B:50,C:50,fwd:1000,aft:1300,bulk:300,tof:9500,trip:3500,pl:A.MTOM}],[t2('Long sector','Lang etappe'),{A:50,B:55,C:50,fwd:1200,aft:1600,bulk:300,tof:18500,trip:15500,pl:A.MTOM}],
   [t2('Hot day, short runway','Varm dag, kort bane'),{A:50,B:55,C:50,fwd:1200,aft:1600,bulk:300,tof:12000,trip:9000,pl:70000}]],
 bal:[[t2('Balanced','Jevnt lastet'),D],[t2('Nose-heavy','Nesetung'),{A:60,B:50,C:30,fwd:2500,aft:600,bulk:0,tof:12000,trip:9000}],[t2('Tail-heavy','Haletung'),{A:30,B:50,C:60,fwd:400,aft:3200,bulk:900,tof:12000,trip:9000}],
   [t2('At the forward limit','Ved fremre grense'),{A:58,B:55,C:42,fwd:1500,aft:1000,bulk:100,tof:12000,trip:9000}],[t2('At the aft limit','Ved bakre grense'),{A:40,B:54,C:60,fwd:700,aft:2200,bulk:500,tof:12000,trip:9000}]],
 cargo:[[t2('Heavy item, small base','Tung kolli, liten flate'),{cm:600,cl:1.0,cw:0.8}],[t2('The same on a pallet','Den samme på pall'),{cm:600,cl:1.2,cw:1.0}],[t2('Long item across the hold','Lang kolli på tvers'),{cm:1500,cl:1.2,cw:2.2}],[t2('Turned lengthwise','Snudd på langs'),{cm:1500,cl:2.2,cw:1.2}]]};
SCN.bal.forEach(x=>{ if(x[1]!==D) x[1].pl=A.MTOM; });
SCN.link=[[t2('Balanced','Jevnt lastet'),D],[t2('Nose-heavy','Nesetung'),SCN.bal[1][1]],[t2('Tail-heavy','Haletung'),SCN.bal[2][1]],[t2('Ferry flight, empty cabin','Ferjeflyging, tom kabin'),{A:0,B:0,C:0,fwd:0,aft:0,bulk:0,tof:9000,trip:6000,pl:A.MTOM}]];
SCN.env=[SCN.bal[0],SCN.bal[1],SCN.bal[2],[t2('Long sector, full tanks','Lang etappe, fulle tanker'),{A:45,B:50,C:45,fwd:1000,aft:1400,bulk:200,tof:18500,trip:15500,pl:A.MTOM}],[t2('Ferry flight, empty cabin','Ferjeflyging, tom kabin'),{A:0,B:0,C:0,fwd:0,aft:0,bulk:0,tof:9000,trip:6000,pl:A.MTOM}]];
function drawPre(){ el('pre').innerHTML=(SCN[S.mode]||[]).map(([t],i)=>`<button type="button" class="btn" data-s="${i}">${L(t)}</button>`).join(''); }
el('pre').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setS(SCN[S.mode][+b.dataset.s][1]); });
function setS(o){ if(!o) return; o=Object.assign({},o); const m=o.mode; delete o.mode; Object.assign(S,o); if(S.trip>S.tof-1500) S.trip=Math.max(1000,S.tof-1500); buildCtl(); if(m&&m!==S.mode) setMode(m); else upd(); }

let raf=0;
function upd(){ readout(); legend(); advRo(); try{ window.dispatchEvent(new CustomEvent('mb:upd',{detail:S})); }catch(e){} if(!raf) raf=requestAnimationFrame(()=>{ raf=0; draw(); see(); readout(); }); }

/* ---------------- Try it ---------------- */
let ti=0; const ansv={}, done={};
const goModel=()=>{ const t=el('mbVp'); if(t) t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); };
const NUM=(lab,v,tol)=>({lab,v,tol});
const T1={A:50,B:50,C:50,fwd:1000,aft:1300,bulk:300,tof:12000,trip:8000,taxi:200,pl:A.MTOM};
const TASKS=[
 {k:'tl',q:t2('DOM 42 500 kg. 150 passengers at 84 kg and 2 600 kg in the holds. What are the traffic load and the zero fuel mass?','DOM 42 500 kg. 150 passasjerer à 84 kg og 2 600 kg i lasterommene. Hva er trafikklasten og massen uten drivstoff?'),ins:[NUM(t2('Traffic load (kg)','Trafikklast (kg)'),15200,1),NUM(t2('ZFM (kg)','ZFM (kg)'),57700,1)],pre:Object.assign({mode:'mass'},T1),
  e:t2('Traffic load = 150 × 84 + 2 600 = 15 200 kg. ZFM = DOM + traffic load = 57 700 kg.','Trafikklast = 150 × 84 + 2 600 = 15 200 kg. ZFM = DOM + trafikklast = 57 700 kg.')},
 {k:'atom',q:t2('MTOM 78 000, MZFM 61 000, MLM 64 500 kg. Take-off fuel 12 000 kg, trip fuel 8 000 kg. What is the allowed take-off mass?','MTOM 78 000, MZFM 61 000, MLM 64 500 kg. Avgangsdrivstoff 12 000 kg, turdrivstoff 8 000 kg. Hva er tillatt avgangsmasse?'),ins:[NUM(t2('Allowed TOM (kg)','Tillatt TOM (kg)'),72500,1)],pre:Object.assign({mode:'mass'},T1),
  e:t2('The lowest of MTOM (78 000), MZFM + take-off fuel (73 000) and MLM + trip fuel (72 500): 72 500 kg. The landing limit decides.','Den laveste av MTOM (78 000), MZFM + avgangsdrivstoff (73 000) og MLM + turdrivstoff (72 500): 72 500 kg. Landingsgrensen bestemmer.')},
 {k:'under',q:t2('Same flight: allowed take-off mass 72 500 kg, DOM 42 500 kg, take-off fuel 12 000 kg, actual traffic load 15 200 kg. What is the underload?','Samme flyging: tillatt avgangsmasse 72 500 kg, DOM 42 500 kg, avgangsdrivstoff 12 000 kg, faktisk trafikklast 15 200 kg. Hva er underlasten?'),ins:[NUM(t2('Underload (kg)','Underlast (kg)'),2800,1)],pre:Object.assign({mode:'mass'},T1),
  e:t2('Allowed traffic load = 72 500 − (42 500 + 12 000) = 18 000 kg. Underload = 18 000 − 15 200 = 2 800 kg.','Tillatt trafikklast = 72 500 − (42 500 + 12 000) = 18 000 kg. Underlast = 18 000 − 15 200 = 2 800 kg.')},
 {k:'zfmwhy',q:t2('Which limit can be exceeded by loading passengers and cargo, but never by adding fuel?','Hvilken grense kan overskrides ved å laste passasjerer og frakt, men aldri ved å fylle drivstoff?'),pre:Object.assign({mode:'mass'},SCN.mass[1][1]),
  opts:[t2('Maximum take-off mass','Maksimal avgangsmasse'),t2('Maximum landing mass','Maksimal landingsmasse'),t2('Maximum zero fuel mass','Maksimal masse uten drivstoff'),t2('Maximum taxi mass','Maksimal taksemasse')],c:2,
  e:t2('The zero fuel mass contains no usable fuel by definition. The limit protects the wing root from the bending the fuselage load causes.','Massen uten drivstoff inneholder per definisjon ikke brukbart drivstoff. Grensen beskytter vingeroten mot bøyningen lasten i flykroppen gir.')},
 {k:'dens',q:t2('The fuel truck delivers 10 000 litres of Jet A-1 at a density of 0.79 kg/L. How many kilograms is that?','Tankbilen leverer 10 000 liter Jet A-1 med tetthet 0,79 kg/L. Hvor mange kilo er det?'),ins:[NUM(t2('Fuel (kg)','Drivstoff (kg)'),7900,1)],pre:{mode:'mass'},
  e:t2('Mass = volume × density = 10 000 × 0.79 = 7 900 kg. The load sheet works in mass; the fuel truck measures volume.','Masse = volum × tetthet = 10 000 × 0,79 = 7 900 kg. Lastearket regner i masse; tankbilen måler volum.')},
 {k:'mac',q:t2('The CG is 18.85 m from the datum. LEMAC is 17.80 m and the MAC is 4.19 m long. Where is the CG in % MAC?','CG er 18,85 m fra datum. LEMAC er 17,80 m og MAC er 4,19 m lang. Hvor ligger CG i % MAC?'),ins:[NUM(t2('CG (% MAC)','CG (% MAC)'),25.1,0.3)],pre:Object.assign({mode:'bal'},D),
  e:t2('% MAC = (18.85 − 17.80) ÷ 4.19 × 100 = 25 %. The CG is a quarter of the way back along the mean chord.','% MAC = (18,85 − 17,80) ÷ 4,19 × 100 = 25 %. CG ligger en fjerdedel bak langs middelkorden.')},
 {k:'fwdcg',q:t2('The CG moves forward. What happens to the stall speed and the fuel burn?','CG flytter seg fremover. Hva skjer med steilefarten og drivstofforbruket?'),pre:Object.assign({mode:'bal'},SCN.bal[3][1]),
  opts:[t2('Both go down','Begge faller'),t2('Both go up','Begge øker'),t2('Stall speed up, fuel burn down','Steilefarten øker, forbruket faller'),t2('No change','Ingen endring')],c:1,
  e:t2('A forward CG needs more tail down-force. The wing must lift the weight plus that force, so the stall speed and the drag both rise.','Fremre CG krever mer nedoverkraft på halen. Vingen må løfte vekten pluss den kraften, så både steilefarten og motstanden øker.')},
 {k:'shift',q:t2('Aircraft mass 60 000 kg. The holds are 14.5 m apart. How much must be moved from the forward to the aft hold to move the CG 0.10 m aft?','Flymasse 60 000 kg. Lasterommene ligger 14,5 m fra hverandre. Hvor mye må flyttes fra fremre til bakre rom for å flytte CG 0,10 m bakover?'),ins:[NUM(t2('Mass to move (kg)','Masse å flytte (kg)'),414,3)],pre:Object.assign({mode:'bal'},D),
  e:t2('Mass moved × distance = total mass × CG change. m = 60 000 × 0.10 ÷ 14.5 = 414 kg.','Flyttet masse × avstand = totalmasse × CG-endring. m = 60 000 × 0,10 ÷ 14,5 = 414 kg.')},
 {k:'ballast',dp:1,q:t2('Aircraft mass 60 000 kg, CG at 18.50 m. How much ballast in the bulk hold (arm 28.5 m) brings the CG to 18.60 m?','Flymasse 60 000 kg, CG ved 18,50 m. Hvor mye ballast i bulkrommet (arm 28,5 m) bringer CG til 18,60 m?'),ins:[NUM(t2('Ballast (kg)','Ballast (kg)'),606,4)],pre:Object.assign({mode:'bal'},D),
  e:t2('Mass to add = total mass × CG change ÷ (arm of the ballast − new CG) = 60 000 × 0.10 ÷ (28.5 − 18.6) = 606 kg.','Masse å legge til = totalmasse × CG-endring ÷ (ballastens arm − ny CG) = 60 000 × 0,10 ÷ (28,5 − 18,6) = 606 kg.')},
 {k:'idx',dp:1,q:t2('Index = mass × (arm − 18.85) ÷ 1 000 + 50. What is the dry operating index for a DOM of 42 500 kg with its CG at 18.75 m?','Indeks = masse × (arm − 18,85) ÷ 1 000 + 50. Hva er tørr operativ indeks for en DOM på 42 500 kg med CG ved 18,75 m?'),ins:[NUM('DOI',45.75,0.1)],pre:Object.assign({mode:'env'},D),
  e:t2('42 500 × (18.75 − 18.85) ÷ 1 000 + 50 = −4.25 + 50 = 45.75. A CG ahead of the reference arm gives an index below 50.','42 500 × (18,75 − 18,85) ÷ 1 000 + 50 = −4,25 + 50 = 45,75. CG foran referansearmen gir indeks under 50.')},
 {k:'env3',q:t2('Which points must be inside the CG envelope before departure?','Hvilke punkter må ligge innenfor CG-konvolutten før avgang?'),pre:Object.assign({mode:'env'},SCN.env[3][1]),
  opts:[t2('Take-off only','Bare avgang'),t2('Take-off and landing only','Bare avgang og landing'),t2('Zero fuel only','Bare uten drivstoff'),t2('Zero fuel, take-off and landing','Uten drivstoff, avgang og landing')],c:3,
  e:t2('The CG moves as fuel burns, so it is checked at the zero fuel mass, the take-off mass and the landing mass. It must stay inside for the whole flight.','CG flytter seg når drivstoffet brennes, så den sjekkes ved masse uten drivstoff, avgangsmasse og landingsmasse. Den må holde seg innenfor hele flygingen.')},
 {k:'floor',q:t2('A 600 kg crate stands on a base of 1.0 m × 0.8 m. The floor limit is 730 kg/m². What is the floor load, and is it allowed?','En kasse på 600 kg står på en flate på 1,0 m × 0,8 m. Gulvgrensen er 730 kg/m². Hva er gulvbelastningen, og er den tillatt?'),ins:[NUM(t2('Floor load (kg/m²)','Gulvbelastning (kg/m²)'),750,1)],pre:{mode:'cargo',cm:600,cl:1.0,cw:0.8},
  e:t2('600 ÷ (1.0 × 0.8) = 750 kg/m²: not allowed. It needs 600 ÷ 730 = 0.82 m² of contact area, for example a pallet.','600 ÷ (1,0 × 0,8) = 750 kg/m²: ikke tillatt. Den trenger 600 ÷ 730 = 0,82 m² kontaktflate, for eksempel en pall.')},
 {k:'run',q:t2('A 1 500 kg item is 1.2 m long along the fuselage. The running load limit is 1 100 kg/m. What is the running load?','En kolli på 1 500 kg er 1,2 m lang langs flykroppen. Grensen for løpende last er 1 100 kg/m. Hva er den løpende lasten?'),ins:[NUM(t2('Running load (kg/m)','Løpende last (kg/m)'),1250,1)],pre:{mode:'cargo',cm:1500,cl:1.2,cw:2.2},
  e:t2('1 500 ÷ 1.2 = 1 250 kg/m: too much. Turned so that 2.2 m lies along the fuselage it is 682 kg/m.','1 500 ÷ 1,2 = 1 250 kg/m: for mye. Snudd slik at 2,2 m ligger langs flykroppen blir det 682 kg/m.')},
 {k:'weigh',dp:1,q:t2('Weighing: the nose wheel scale reads 4 320 kg at 7.61 m, the two main gear scales 18 340 kg each at 20.25 m. Where is the CG?','Veiing: vekten under nesehjulet viser 4 320 kg ved 7,61 m, de to vektene under hovedhjulene 18 340 kg hver ved 20,25 m. Hvor er CG?'),ins:[NUM(t2('Mass (kg)','Masse (kg)'),41000,1),NUM(t2('CG arm (m)','CG-arm (m)'),18.92,0.02)],pre:Object.assign({mode:'bal'},D),
  e:t2('Mass = 4 320 + 2 × 18 340 = 41 000 kg. CG = (4 320 × 7.61 + 36 680 × 20.25) ÷ 41 000 = 18.92 m.','Masse = 4 320 + 2 × 18 340 = 41 000 kg. CG = (4 320 × 7,61 + 36 680 × 20,25) ÷ 41 000 = 18,92 m.')}];
const tasks=()=>TASKS.filter(t=>!t.dp||deepOn());
function drawTask(){ const TS=tasks(); ti=clamp(ti,0,TS.length-1); const t=TS[ti], n=TS.length, a=ansv[t.k];
  let h=`<div class="th"><span class="n">${L(t2('Task','Oppgave'))} ${ti+1} ${L(t2('of','av'))} ${n}</span><span class="dots">${TS.map((x,i)=>`<button type="button" data-i="${i}" class="${i===ti?'on':''}" aria-label="${L(t2('Task','Oppgave'))} ${i+1}"></button>`).join('')}</span></div><p class="q">${L(t.q)}</p>`;
  const num=v=>parseFloat(String(v).replace(',','.').replace(/\s/g,''));
  if(t.ins){ h+=`<div class="ins">${t.ins.map((x,j)=>{ const v=a&&a[j]; const okk=v!=null&&v!==''&&Math.abs(num(v)-x.v)<=x.tol; return `<label>${typeof x.lab==='string'?x.lab:L(x.lab)}<input type="text" inputmode="decimal" data-j="${j}" value="${v??''}" class="${done[t.k]?(okk?'right':'wrong'):''}" autocomplete="off"></label>`; }).join('')}<button type="button" class="btn pri sm" data-chk="1">${L(t2('Check','Sjekk'))}</button></div>`;
    h+=`<span class="fb${done[t.k]===1?' ok':''}">${done[t.k]?'<b>'+L(done[t.k]===1?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
  else { h+=`<div class="opts">${t.opts.map((o,j)=>`<button type="button" data-o="${j}" class="${a!=null&&j===t.c?'right':''}${a===j&&j!==t.c?' wrong':''}">${L(o)}</button>`).join('')}</div><span class="fb${a===t.c?' ok':''}">${a!=null?'<b>'+L(a===t.c?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
  h+=`<div class="nav"><button type="button" class="btn sm" data-go="1">${L(t2('Check it in the model','Sjekk i modellen'))} ↑</button><span class="sp"></span><button type="button" class="btn sm" data-p="1" ${ti===0?'disabled':''}>← ${L(t2('Previous','Forrige'))}</button><button type="button" class="btn sm" data-n="1" ${ti===n-1?'disabled':''}>${L(t2('Next','Neste'))} →</button></div>`;
  el('tstep').innerHTML=h; }
el('tstep').addEventListener('input',e=>{ const i=e.target.closest('input'); if(!i) return; const t=tasks()[ti]; (ansv[t.k]=ansv[t.k]||[])[+i.dataset.j]=i.value; });
el('tstep').addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.closest('input')){ const b=el('tstep').querySelector('[data-chk]'); if(b) b.click(); } });
el('tstep').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const TS=tasks(), t=TS[ti]; const num=v=>parseFloat(String(v).replace(',','.').replace(/\s/g,''));
  if(b.dataset.i!=null){ ti=+b.dataset.i; drawTask(); return; } if(b.dataset.p){ ti--; drawTask(); return; } if(b.dataset.n){ ti++; drawTask(); return; }
  if(b.dataset.go){ setS(t.pre); goModel(); return; }
  if(b.dataset.o!=null){ ansv[t.k]=+b.dataset.o; drawTask(); return; }
  if(b.dataset.chk){ const a=ansv[t.k]||[]; done[t.k]=t.ins.every((x,j)=>a[j]!=null&&a[j]!==''&&Math.abs(num(a[j])-x.v)<=x.tol)?1:2; drawTask(); } });

/* ---------------- Understand: key concepts ---------------- */
const {sv,tx,ar}=KCS;
const go=o=>({click:()=>setS(o),to:'#mbVp'});
const KC=[
 {grp:t2('Mass','Masse'),sub:t2('How heavy, and against which limit','Hvor tungt, og mot hvilken grense')},
 Object.assign({k:'why',t:t2('Two questions before every flight','To spørsmål før hver flyging'),d:t2('<b>How heavy</b> is it, and <b>where is the mass</b>? Too heavy breaks structure or performance; mass in the wrong place breaks stability and control.','<b>Hvor tungt</b> er det, og <b>hvor ligger massen</b>? For tungt bryter med struktur eller ytelse; masse på feil sted bryter med stabilitet og kontroll.'),
  dd:t2('More mass also means higher speeds, longer runways, a lower ceiling, more fuel burnt and less range. Both answers are documented on the load sheet before departure.','Mer masse betyr også høyere farter, lengre baner, lavere tak, mer drivstoff brent og kortere rekkevidde. Begge svarene dokumenteres på lastearket før avgang.'),
  see:t2('The four bars are the same aircraft at four moments. The red lines are the limits.','De fire stolpene er samme fly på fire tidspunkter. De røde linjene er grensene.'),
  ill:()=>sv(`<rect x="20" y="26" width="48" height="26" rx="3" fill="rgba(127,203,232,.22)" stroke="#7fcbe8"/><line x1="12" y1="19" x2="76" y2="19" stroke="#ec5a47" stroke-width="1.6" stroke-dasharray="4 3"/>${tx(44,43,'kg','#7fcbe8','middle',10)}<line x1="112" y1="36" x2="190" y2="36" stroke="#eef2f5" stroke-width="2"/><path d="M151,38 l-7,14 h14 z" fill="#8e99a4"/><circle cx="140" cy="36" r="4.5" fill="#f0b440"/>`)},go(Object.assign({mode:'mass'},D))),
 Object.assign({k:'ladder',t:t2('The mass ladder','Massestigen'),d:t2('Dry operating mass + traffic load = <b>ZFM</b>; + take-off fuel = <b>TOM</b>; − trip fuel = <b>LM</b>. The dry operating mass (<b>DOM</b>) is the empty aircraft with its crew and catering.','Tørr operativ masse + trafikklast = <b>ZFM</b>; + avgangsdrivstoff = <b>TOM</b>; − turdrivstoff = <b>LM</b>. Tørr operativ masse (<b>DOM</b>) er det tomme flyet med besetning og catering.'),
  dd:t2('Traffic load is passengers, baggage and cargo, including any non-revenue load. Taxi (ramp) mass = TOM + taxi fuel. Operating mass = DOM + take-off fuel.','Trafikklast er passasjerer, bagasje og frakt, også last som ikke gir inntekt. Taksemasse = TOM + taksedrivstoff. Operativ masse = DOM + avgangsdrivstoff.'),
  see:t2('Read the bars left to right: each one adds or removes one part.','Les stolpene fra venstre mot høyre: hver av dem legger til eller fjerner én del.'),
  ill:()=>sv(`<rect x="10" y="22" width="82" height="16" fill="#4a5866"/><rect x="92" y="22" width="9" height="16" fill="#7c8a97"/><rect x="101" y="22" width="40" height="16" fill="#7fcbe8"/><rect x="141" y="22" width="46" height="16" fill="#f0b440"/><path d="M101,40 v7 M141,40 v7 M187,40 v7" stroke="#8e99a4"/>${tx(101,57,'DOM','#8e99a4','middle',7.5)}${tx(141,57,'ZFM','#8e99a4','middle',7.5)}${tx(184,57,'TOM','#8e99a4','middle',7.5)}`)},go(Object.assign({mode:'mass'},D))),
 Object.assign({k:'limits',t:t2('Three structural limits','Tre strukturgrenser'),d:t2('<b>MZFM</b> protects the wing root, <b>MTOM</b> the structure at the start of the take-off run, <b>MLM</b> the gear and structure at touchdown.','<b>MZFM</b> beskytter vingeroten, <b>MTOM</b> strukturen ved start av avgangsrullingen, <b>MLM</b> understellet og strukturen ved landing.'),
  dd:t2('Fuel in the wings relieves the bending the fuselage load puts on the wing root, so above the MZFM extra mass may only be fuel. A fourth limit, the maximum taxi (ramp) mass, is a little above the MTOM.','Drivstoff i vingene avlaster bøyningen lasten i flykroppen gir vingeroten, så over MZFM kan ekstra masse bare være drivstoff. En fjerde grense, maksimal taksemasse, ligger litt over MTOM.'),
  see:t2('A full cabin and full holds on a short flight: the zero fuel mass reaches its limit first.','Full kabin og fulle lasterom på en kort tur: massen uten drivstoff når grensen sin først.'),
  ill:()=>sv(`<rect x="34" y="26" width="28" height="30" fill="#7fcbe8" opacity=".55"/><rect x="86" y="14" width="28" height="42" fill="#f0b440" opacity=".55"/><rect x="138" y="24" width="28" height="32" fill="#7fcbe8" opacity=".55"/><path d="M28,22 h40 M80,10 h40 M132,20 h40" stroke="#ec5a47" stroke-width="1.8"/>${tx(48,64,'MZFM','#8e99a4','middle',7)}${tx(100,64,'MTOM','#8e99a4','middle',7)}${tx(152,64,'MLM','#8e99a4','middle',7)}`)},go(Object.assign({mode:'mass'},SCN.mass[1][1]))),
 Object.assign({k:'reg',t:t2('Performance can limit too','Ytelsen kan også begrense'),d:t2('A short or hot runway, obstacles or the climb may allow less than the structure: the lower of the two is the <b>regulated take-off mass</b>.','En kort eller varm bane, hindringer eller stigningen kan tillate mindre enn strukturen: den laveste av de to er <b>regulert avgangsmasse</b>.'),
  dd:t2('The same goes for landing: the regulated landing mass is the lower of the MLM and the performance-limited landing mass (landing distance, missed-approach climb).','Det samme gjelder landing: regulert landingsmasse er den laveste av MLM og ytelsesbegrenset landingsmasse (landingsdistanse, stigning ved avbrutt innflyging).'),
  see:t2('The amber line under the MTOM is today’s performance limit. It now decides the load.','Den gule linjen under MTOM er dagens ytelsesgrense. Den bestemmer nå lasten.'),
  ill:()=>sv(`<line x1="20" y1="14" x2="180" y2="14" stroke="#ec5a47" stroke-width="1.8"/><line x1="20" y1="27" x2="180" y2="27" stroke="#f0b440" stroke-width="1.8" stroke-dasharray="5 3"/><rect x="80" y="31" width="40" height="27" fill="#7fcbe8" opacity=".5"/>${tx(22,10,'MTOM','#ec5a47','start',7)}${tx(178,24,'PLTOM','#f0b440','end',7)}`)},go(Object.assign({mode:'mass'},SCN.mass[4][1]))),
 Object.assign({k:'allowed',t:t2('The lowest limit decides','Den laveste grensen bestemmer'),d:t2('<b>Allowed take-off mass</b> is the lowest of: regulated TOM, MZFM + take-off fuel, and regulated LM + trip fuel. What is left after DOM and fuel is the allowed traffic load.','<b>Tillatt avgangsmasse</b> er den laveste av: regulert TOM, MZFM + avgangsdrivstoff, og regulert LM + turdrivstoff. Det som er igjen etter DOM og drivstoff, er tillatt trafikklast.'),
  dd:t2('Underload = allowed traffic load − actual traffic load: the mass that could still be added. A negative underload is an overload.','Underlast = tillatt trafikklast − faktisk trafikklast: massen som fortsatt kan legges til. Negativ underlast er overlast.'),
  see:t2('Right-hand panel: three bars, one per limit. The shortest is tagged "decides".','Panelet til høyre: tre stolper, én per grense. Den korteste er merket «bestemmer».'),
  ill:()=>sv(`<rect x="46" y="14" width="24" height="42" fill="#8e99a4" opacity=".4"/><rect x="88" y="22" width="24" height="34" fill="#8e99a4" opacity=".4"/><rect x="130" y="32" width="24" height="24" fill="#71cc93" opacity=".85"/><path d="M136,43 l4,5 l8,-10" stroke="#0e1418" stroke-width="2.2" fill="none"/><line x1="36" y1="57" x2="164" y2="57" stroke="#8e99a4"/>`)},go({mode:'mass',A:50,B:50,C:50,fwd:1000,aft:1300,bulk:300,tof:12000,trip:8000,pl:A.MTOM})),
 Object.assign({k:'std',t:t2('Standard masses','Standardmasser'),d:t2('Passengers are not weighed: the load sheet uses <b>standard masses</b>, 84 kg per adult with hand baggage on a large aircraft and a fixed mass per checked bag.','Passasjerer veies ikke: lastearket bruker <b>standardmasser</b>, 84 kg per voksen med håndbagasje på et stort fly og en fast masse per innsjekket kolli.'),
  dd:t2('Fuel is ordered in kilograms and delivered in litres: mass = volume × density (Jet A-1 about 0.79 kg/L if the actual density is not known).','Drivstoff bestilles i kilo og leveres i liter: masse = volum × tetthet (Jet A-1 rundt 0,79 kg/L hvis faktisk tetthet ikke er kjent).'),
  see:t2('The passenger slider counts people; the model multiplies by 84 kg.','Passasjerglideren teller personer; modellen ganger med 84 kg.'),
  ill:()=>sv(`<circle cx="52" cy="18" r="7" fill="#7fcbe8"/><path d="M40,54 v-16 a12,12 0 0 1 24,0 v16 z" fill="#7fcbe8" opacity=".7"/>${tx(74,40,'84 kg','#eef2f5','start',10)}<rect x="130" y="30" width="26" height="22" rx="3" fill="#c9b6f2" opacity=".7"/><path d="M138,30 v-5 h10 v5" stroke="#c9b6f2" fill="none" stroke-width="1.6"/>${tx(162,46,'13 kg','#eef2f5','start',9)}`)},go(Object.assign({mode:'mass'},D))),

 {grp:t2('Balance','Balanse'),sub:t2('Where the mass sits','Hvor massen ligger')},
 Object.assign({k:'moment',t:t2('Mass × arm = moment','Masse × arm = moment'),d:t2('Every item has an <b>arm</b>, its distance from a fixed reference line called the <b>datum</b>; mass × arm is its <b>moment</b>, its turning effect.','Hver del har en <b>arm</b>, avstanden fra en fast referanselinje kalt <b>datum</b>; masse × arm er <b>momentet</b>, dreievirkningen.'),
  dd:t2('The manufacturer chooses the datum, often ahead of the nose so that every arm is positive. The same mass further aft has a bigger moment.','Produsenten velger datum, ofte foran nesen slik at alle armer er positive. Samme masse lenger bak gir større moment.'),
  see:t2('The dashed line ahead of the nose is the datum. The ruler under the aircraft shows the arms in metres.','Den stiplede linjen foran nesen er datum. Linjalen under flyet viser armene i meter.'),
  ill:()=>sv(`<line x1="24" y1="8" x2="24" y2="58" stroke="#8e99a4" stroke-dasharray="4 3"/>${ar(26,44,138,44,'#f0b440',1.6)}<rect x="140" y="26" width="26" height="24" rx="2" fill="#7fcbe8" opacity=".75"/>${tx(82,38,'arm','#f0b440','middle',8)}${tx(153,20,'m','#7fcbe8','middle',9)}${tx(24,66,'datum','#8e99a4','middle',7)}`)},go(Object.assign({mode:'bal'},D))),
 Object.assign({k:'cg',t:t2('The centre of gravity','Tyngdepunktet'),d:t2('The <b>CG</b> is the point where all the mass seems to act: <b>CG arm = total moment ÷ total mass</b>. Every load pulls the CG towards itself.','<b>CG</b> er punktet der all massen ser ut til å virke: <b>CG-arm = totalt moment ÷ total masse</b>. Hver last trekker CG mot seg selv.'),
  dd:t2('That is the arithmetic method: list each mass with its arm, multiply, add the masses and the moments, divide.','Det er den aritmetiske metoden: før opp hver masse med armen sin, gang sammen, legg sammen massene og momentene, og del.'),
  see:t2('Move passengers between the zones and watch the quartered CG symbol follow.','Flytt passasjerer mellom sonene og se det firedelte CG-symbolet følge etter.'),
  ill:()=>sv(`<line x1="24" y1="36" x2="176" y2="36" stroke="#eef2f5" stroke-width="2"/><rect x="30" y="20" width="22" height="16" fill="#7fcbe8" opacity=".75"/><rect x="140" y="12" width="28" height="24" fill="#c9b6f2" opacity=".75"/><path d="M112,38 l-7,14 h14 z" fill="#8e99a4"/><circle cx="112" cy="36" r="4.5" fill="#f0b440"/>`)},go(Object.assign({mode:'bal'},D))),
 Object.assign({k:'mac',t:t2('CG in % MAC','CG i % MAC'),d:t2('The CG is given as a <b>percentage of the mean aerodynamic chord</b>: 0 % at its leading edge, 100 % at its trailing edge.','CG oppgis som <b>prosent av midlere aerodynamisk korde</b>: 0 % ved forkanten, 100 % ved bakkanten.'),
  dd:t2('% MAC = (CG arm − arm of the MAC leading edge) ÷ MAC length × 100. It ties the CG to the wing, which is what stability depends on.','% MAC = (CG-arm − armen til MAC-forkanten) ÷ MAC-lengde × 100. Det knytter CG til vingen, som er det stabiliteten avhenger av.'),
  see:t2('The bar under the aircraft is the mean chord, enlarged. The green part is the allowed range.','Stolpen under flyet er middelkorden, forstørret. Den grønne delen er det tillatte området.'),
  ill:()=>sv(`<rect x="36" y="26" width="128" height="12" rx="2" fill="rgba(200,215,225,.18)" stroke="#8e99a4"/><rect x="58" y="26" width="44" height="12" fill="#71cc93" opacity=".5"/><circle cx="74" cy="32" r="4.5" fill="#f0b440"/>${tx(36,52,'0 %','#8e99a4','middle',7.5)}${tx(164,52,'100 %','#8e99a4','middle',7.5)}${tx(74,18,'25 %','#f0b440','middle',8)}`)},go(Object.assign({mode:'bal'},D))),
 Object.assign({k:'fwd',t:t2('Forward CG: stable but heavy','Fremre CG: stabilt, men tungt'),d:t2('The tail must push down harder and the wing has to lift that force too: <b>higher stall speed, more drag, more fuel</b>, and heavier to rotate and flare.','Halen må presse hardere ned, og vingen må løfte den kraften også: <b>høyere steilefart, mer motstand, mer drivstoff</b>, og tyngre å rotere og flate ut.'),
  dd:t2('The forward limit is where the elevator can only just raise the nose at low speed: at rotation and in the landing flare. The nose gear load is also highest here.','Fremre grense er der høyderoret så vidt klarer å løfte nesen i lav fart: ved rotasjon og i utflatingen. Belastningen på nesehjulet er også størst her.'),
  see:t2('CG at the forward limit: the violet arrow on the tail is long, and it points down.','CG ved fremre grense: den fiolette pilen på halen er lang og peker ned.'),
  ill:()=>sv(`<line x1="20" y1="36" x2="180" y2="36" stroke="#eef2f5" stroke-width="2"/>${ar(96,36,96,8,'#71cc93',2.2)}${ar(62,36,62,60,'#eef2f5',2.2)}${ar(170,36,170,60,'#c9b6f2',2.6)}<circle cx="62" cy="36" r="4.5" fill="#f0b440"/>`)},go(Object.assign({mode:'bal'},SCN.bal[3][1]))),
 Object.assign({k:'aft',t:t2('Aft CG: efficient but touchy','Bakre CG: effektivt, men følsomt'),d:t2('Less tail force gives a <b>lower stall speed, less drag and better range</b>, but the aircraft is <b>less stable</b>, the controls are light and it is easy to over-rotate.','Mindre halekraft gir <b>lavere steilefart, mindre motstand og bedre rekkevidde</b>, men flyet er <b>mindre stabilt</b>, rorene er lette og det er lett å overrotere.'),
  dd:t2('The aft limit keeps the CG a safe distance ahead of the neutral point, where the aircraft would no longer return by itself after a disturbance. Recovery from a stall gets harder the further aft the CG is.','Bakre grense holder CG i trygg avstand foran nøytralpunktet, der flyet ikke lenger ville gått tilbake av seg selv etter en forstyrrelse. Det blir vanskeligere å komme ut av en steiling jo lenger bak CG ligger.'),
  see:t2('CG at the aft limit: the tail arrow is much shorter. Compare the stall speed in the readout.','CG ved bakre grense: pilen på halen er mye kortere. Sammenlign steilefarten i avlesningen.'),
  ill:()=>sv(`<line x1="20" y1="36" x2="180" y2="36" stroke="#eef2f5" stroke-width="2"/>${ar(96,36,96,8,'#71cc93',2.2)}${ar(88,36,88,60,'#eef2f5',2.2)}${ar(170,36,170,44,'#c9b6f2',2)}<circle cx="88" cy="36" r="4.5" fill="#f0b440"/>`)},go(Object.assign({mode:'bal'},SCN.bal[4][1]))),
 Object.assign({k:'fuelcg',t:t2('The CG moves in flight','CG flytter seg underveis'),d:t2('Fuel is burnt from tanks with different arms, so the <b>CG travels during the flight</b>: it must be inside the limits at take-off, at landing and with no fuel at all.','Drivstoff brennes fra tanker med ulike armer, så <b>CG vandrer under flygingen</b>: den må være innenfor grensene ved avgang, ved landing og helt uten drivstoff.'),
  dd:t2('Here the centre tank is ahead of the wing tanks and is used first. On a swept wing the fuel in the outer wing sits further aft than the fuel at the root. Passengers, crew and trolleys moving, and the gear and flaps, shift it a little too.','Her ligger sentertanken foran vingetankene og brukes først. På en pilvinge ligger drivstoffet ytterst i vingen lenger bak enn drivstoffet ved roten. Passasjerer, besetning og traller som flytter seg, og understell og klaffer, flytter den også litt.'),
  see:t2('Follow the dotted line up as the tanks fill, then the solid line down as the fuel burns.','Følg den prikkede linjen opp mens tankene fylles, og den heltrukne ned mens drivstoffet brennes.'),
  ill:()=>sv(`<path d="M60,58 L52,14 L150,10 L132,58 z" fill="rgba(113,204,147,.10)" stroke="#71cc93"/><path d="M96,54 Q112,40 100,22" stroke="#f0b440" stroke-width="1.8" stroke-dasharray="2 3" fill="none"/><path d="M100,22 Q94,34 102,42" stroke="#c9b6f2" stroke-width="2" fill="none"/><circle cx="96" cy="54" r="3.5" fill="#7fcbe8"/><circle cx="100" cy="22" r="3.5" fill="#f0b440"/><circle cx="102" cy="42" r="3.5" fill="#c9b6f2"/>`)},go(Object.assign({mode:'env'},SCN.env[3][1]))),

 {grp:t2('Load and trim sheet','Laste- og trimark'),sub:t2('The same sums, on one page','De samme regnestykkene, på ett ark')},
 Object.assign({k:'index',t:t2('The index','Indeksen'),d:t2('An <b>index</b> is a moment scaled down to a small number and counted from a reference arm, so each row of passengers or kilo of cargo becomes a small, fixed step.','En <b>indeks</b> er et moment skalert ned til et lite tall og regnet fra en referansearm, så hver seterad eller hvert kilo last blir et lite, fast steg.'),
  dd:t2('Start at the dry operating index (DOI). Loads ahead of the reference arm move the index down, loads behind it move it up. Index = mass × (arm − reference arm) ÷ constant + constant.','Start på tørr operativ indeks (DOI). Last foran referansearmen flytter indeksen ned, last bak flytter den opp. Indeks = masse × (arm − referansearm) ÷ konstant + konstant.'),
  see:t2('The ladder at the top: each row is one zone or hold, and its arrow is its index step.','Stigen øverst: hver rad er én sone eller ett lasterom, og pilen er indekssteget.'),
  ill:()=>sv(`<line x1="16" y1="14" x2="184" y2="14" stroke="#8e99a4"/><path d="M100,10 v8 M58,11 v6 M142,11 v6" stroke="#8e99a4"/>${tx(100,8,'50','#8e99a4','middle',7)}${ar(100,28,62,28,'#7fcbe8',2)}${ar(62,40,84,40,'#f0b440',2)}${ar(84,52,128,52,'#f0b440',2)}<circle cx="128" cy="52" r="3" fill="#eef2f5"/>`)},go(Object.assign({mode:'env'},D))),
 Object.assign({k:'env',t:t2('The envelope','Konvolutten'),d:t2('Mass up the side, CG across, and <b>three points that must be inside</b>: zero fuel, take-off and landing. The sides are the CG limits, the top lines are the mass limits.','Masse oppover, CG bortover, og <b>tre punkter som må være innenfor</b>: uten drivstoff, avgang og landing. Sidene er CG-grensene, linjene øverst er massegrensene.'),
  dd:t2('The operator plans inside a slightly smaller, <b>operational</b> envelope. The margin covers what the load sheet cannot know exactly: where people actually sit, how the bags lie, fuel distribution, movement in flight.','Operatøren planlegger innenfor en litt mindre, <b>operativ</b> konvolutt. Marginen dekker det lastearket ikke kan vite nøyaktig: hvor folk faktisk sitter, hvordan bagasjen ligger, drivstoffordeling, bevegelse underveis.'),
  see:t2('Tail-heavy loading: all three points have left the envelope on the aft side.','Haletung lasting: alle tre punktene har forlatt konvolutten på baksiden.'),
  ill:()=>sv(`<path d="M58,58 L50,14 L152,10 L134,58 z" fill="rgba(113,204,147,.12)" stroke="#71cc93" stroke-width="1.6"/><circle cx="92" cy="46" r="3.5" fill="#7fcbe8"/><circle cx="100" cy="22" r="3.5" fill="#f0b440"/><circle cx="96" cy="36" r="3.5" fill="#c9b6f2"/>${tx(160,38,'CG →','#8e99a4','start',7.5)}`)},go(Object.assign({mode:'env'},SCN.bal[2][1]))),
 Object.assign({k:'trim',t:t2('Trim for take-off','Trim for avgang'),d:t2('The stabiliser is set from the <b>take-off CG</b>: a forward CG needs more nose-up trim, an aft CG less. Then the aircraft rotates with a normal pull.','Stabilisatoren stilles etter <b>CG ved avgang</b>: fremre CG krever mer nese-opp-trim, bakre CG mindre. Da roterer flyet med et normalt drag.'),
  dd:t2('A wrong setting, or a CG that is not where the load sheet says, gives a rotation that is heavy and late, or light and early, with a risk of tail strike.','Feil innstilling, eller en CG som ikke ligger der lastearket sier, gir en rotasjon som er tung og sen, eller lett og tidlig, med fare for halestøt.'),
  see:t2('The tag by the take-off point gives the trim setting. Move load forward and it goes further nose-up.','Merket ved avgangspunktet gir triminnstillingen. Flytt last fremover, så går den lenger nese-opp.'),
  ill:()=>sv(`<line x1="40" y1="46" x2="160" y2="46" stroke="#8e99a4" stroke-width="2"/><path d="M40,42 v8 M70,43 v6 M100,42 v8 M130,43 v6 M160,42 v8" stroke="#8e99a4"/><path d="M78,40 l-6,-12 h12 z" fill="#f0b440"/>${tx(40,62,'UP','#8e99a4','middle',7.5)}${tx(160,62,'DN','#8e99a4','middle',7.5)}${tx(100,18,'CG → trim','#eef2f5','middle',8)}`)},go(Object.assign({mode:'env'},SCN.bal[3][1]))),
 Object.assign({k:'lmc',t:t2('Last-minute change','Endring i siste liten'),d:t2('A few late passengers or bags are written on the load sheet as an <b>LMC</b> instead of making a new one, as long as the change stays within the operator’s limit.','Noen få sene passasjerer eller kolli føres på lastearket som en <b>LMC</b> i stedet for å lage et nytt, så lenge endringen holder seg innenfor operatørens grense.'),
  dd:t2('The LMC states what changed, its mass and where it went, and the commander is told. Check it against the underload first. Above the limit, a new load sheet is made.','LMC-en sier hva som ble endret, massen og hvor den ble plassert, og fartøysjefen får beskjed. Sjekk den mot underlasten først. Over grensen lages nytt lasteark.'),
  see:t2('Add two passengers in zone C and see how little the index moves, then add twenty.','Legg til to passasjerer i sone C og se hvor lite indeksen flytter seg, og legg så til tjue.'),
  ill:()=>sv(`<rect x="52" y="8" width="62" height="50" rx="3" fill="rgba(200,215,225,.10)" stroke="#8e99a4"/><path d="M60,20 h46 M60,28 h46 M60,36 h30" stroke="#8e99a4"/><rect x="92" y="40" width="64" height="16" rx="3" fill="#f0b440"/>${tx(124,52,'LMC +168 kg','#0e1418','middle',7.5)}`)},go(Object.assign({mode:'env'},D))),
 Object.assign({k:'shift',t:t2('Moving load moves the CG','Å flytte last flytter CG'),d:t2('<b>Mass moved × distance moved = total mass × CG change.</b> A small mass moved a long way does the same as a big mass moved a short way.','<b>Flyttet masse × flyttet avstand = total masse × CG-endring.</b> En liten masse flyttet langt gjør det samme som en stor masse flyttet kort.'),
  dd:t2('Adding or removing load (or ballast) changes the total mass as well: new CG = new total moment ÷ new total mass.','Å legge til eller fjerne last (eller ballast) endrer også totalmassen: ny CG = nytt totalt moment ÷ ny total masse.'),
  see:t2('Move load from the forward hold to the aft hold: the mass stays the same, the CG moves aft.','Flytt last fra fremre til bakre lasterom: massen er den samme, CG flytter seg bakover.'),
  ill:()=>sv(`<line x1="20" y1="44" x2="180" y2="44" stroke="#eef2f5" stroke-width="2"/><rect x="34" y="28" width="22" height="16" fill="none" stroke="#c9b6f2" stroke-dasharray="3 2"/><rect x="142" y="28" width="22" height="16" fill="#c9b6f2" opacity=".8"/>${ar(60,22,138,22,'#c9b6f2',1.6)}<circle cx="96" cy="44" r="4" fill="none" stroke="#f0b440"/><circle cx="108" cy="44" r="4.5" fill="#f0b440"/>`)},go(Object.assign({mode:'bal'},D))),

 {grp:t2('Cargo','Last'),sub:t2('What the floor can carry','Hva gulvet tåler')},
 Object.assign({k:'floor',t:t2('Floor load','Gulvbelastning'),d:t2('<b>Mass ÷ contact area</b>, in kg/m²: a heavy item on a small base can overload the floor panel even when the hold is nearly empty.','<b>Masse ÷ kontaktflate</b>, i kg/m²: en tung kolli på en liten flate kan overbelaste gulvplaten selv når lasterommet er nesten tomt.'),
  dd:t2('A load spreader (a pallet or boards) increases the area. Minimum area = mass ÷ floor limit.','En lastfordeler (pall eller planker) øker flaten. Minste flate = masse ÷ gulvgrense.'),
  see:t2('600 kg on 0.8 m²: the floor load meter is in the red.','600 kg på 0,8 m²: måleren for gulvbelastning er i rødt.'),
  ill:()=>sv(`<rect x="76" y="12" width="48" height="30" rx="2" fill="#7fcbe8" opacity=".7"/><line x1="24" y1="44" x2="176" y2="44" stroke="#8e99a4" stroke-width="2"/>${ar(84,46,84,60,'#ec5a47',1.8)}${ar(100,46,100,60,'#ec5a47',1.8)}${ar(116,46,116,60,'#ec5a47',1.8)}${tx(150,30,'kg/m²','#eef2f5','middle',9)}`)},go({mode:'cargo',cm:600,cl:1.0,cw:0.8})),
 Object.assign({k:'run',t:t2('Running load','Løpende last'),d:t2('<b>Mass ÷ length along the fuselage</b>, in kg/m: it protects the frames and beams under the floor, and turning a long item lengthwise lowers it.','<b>Masse ÷ lengde langs flykroppen</b>, i kg/m: den beskytter spantene og bjelkene under gulvet, og å snu en lang kolli på langs senker den.'),
  dd:t2('Each compartment also has a maximum total mass. All three limits apply at the same time.','Hvert rom har også en maksimal totalmasse. Alle tre grensene gjelder samtidig.'),
  see:t2('The same item, crosswise: fine for the floor panel, too much per metre of fuselage.','Samme kolli, på tvers: greit for gulvplaten, for mye per meter flykropp.'),
  ill:()=>sv(`<rect x="20" y="20" width="160" height="30" rx="14" fill="none" stroke="#8e99a4"/><rect x="88" y="24" width="24" height="22" fill="#7fcbe8" opacity=".75"/><path d="M88,56 h24 M88,53 v6 M112,53 v6" stroke="#f0b440" stroke-width="1.6"/>${tx(100,14,'kg/m','#eef2f5','middle',9)}`)},go({mode:'cargo',cm:1500,cl:1.2,cw:2.2})),
 Object.assign({k:'secure',t:t2('Secure the load','Sikre lasten'),d:t2('Load that moves <b>shifts the CG</b> and can damage the aircraft. Containers lock into latches, pallets carry nets, loose items are strapped or held by nets.','Last som flytter seg, <b>forskyver CG</b> og kan skade flyet. Containere låses i låser, paller har nett, og løst gods stroppes eller holdes av nett.'),
  dd:t2('Check the loading against the load sheet. The classic error is <b>reverse loading</b>: forward and aft loads swapped. The total mass is right, the CG is not.','Sjekk lastingen mot lastearket. Den klassiske feilen er <b>ombyttet lasting</b>: last foran og bak byttet om. Totalmassen stemmer, CG gjør det ikke.'),
  see:t2('The amber straps hold the item to tie-down points in the floor.','De gule stroppene holder kollien til festepunkter i gulvet.'),
  ill:()=>sv(`<line x1="24" y1="50" x2="176" y2="50" stroke="#8e99a4" stroke-width="2"/><rect x="74" y="18" width="52" height="32" rx="2" fill="#7fcbe8" opacity=".6"/><path d="M56,50 L80,18 M144,50 L120,18 M80,18 h40" stroke="#f0b440" stroke-width="2" fill="none"/><circle cx="56" cy="50" r="3" fill="#f0b440"/><circle cx="144" cy="50" r="3" fill="#f0b440"/>`)},go({mode:'cargo',cm:600,cl:1.2,cw:1.0})),
 Object.assign({k:'weigh',dp:1,t:t2('Where the empty mass comes from','Hvor tommassen kommer fra'),d:t2('The aircraft is <b>weighed</b> on scales under each gear leg before it enters service, and again every 4 years (9 years when fleet masses are used).','Flyet <b>veies</b> på vekter under hvert understellsben før det tas i bruk, og igjen hvert 4. år (9 år når flåtemasser brukes).'),
  dd:t2('Mass = the sum of the scale readings. CG = the sum of reading × arm, divided by the mass. Between weighings every modification is added to the record by calculation.','Masse = summen av vektene. CG = summen av avlesning × arm, delt på massen. Mellom veiingene føres hver modifikasjon inn ved beregning.'),
  see:t2('The gear legs are the weighing points: nose at 7.6 m, main gear at 20.3 m.','Understellsbena er veiepunktene: nesehjul ved 7,6 m, hovedhjul ved 20,3 m.'),
  ill:()=>sv(`<path d="M30,26 h130 l14,-12 v12 h6" stroke="#eef2f5" stroke-width="2" fill="none"/><path d="M56,26 v14 M132,26 v14" stroke="#eef2f5" stroke-width="2"/><rect x="44" y="42" width="24" height="10" rx="2" fill="#f0b440"/><rect x="120" y="42" width="24" height="10" rx="2" fill="#f0b440"/>${tx(56,63,'4.3 t','#8e99a4','middle',7.5)}${tx(132,63,'36.7 t','#8e99a4','middle',7.5)}`)},go(Object.assign({mode:'bal'},D)))];
KCS.render(el('kcGrid'),KC);

/* ---------------- Deep dive ---------------- */
const Pp=s=>`<p>${s}</p>`, TB=(h,rows)=>`<div class="wrapx"><table class="ftab"><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const n0=v=>nf(Math.round(v),0);
const RN={dom:t2('Dry operating mass','Tørr operativ masse'),A:t2('Cabin zone A','Kabinsone A'),B:t2('Cabin zone B','Kabinsone B'),C:t2('Cabin zone C','Kabinsone C'),fwd:t2('Forward hold','Fremre lasterom'),aft:t2('Aft hold','Bakre lasterom'),bulk:t2('Bulk hold','Bulkrom')};
const DD=()=>{ const R=M.masses(S), c=M.cg(S), F=M.floor(S.cm,S.cl,S.cw), ln=limName(R), fs=M.fuelSplit(S.tof);
 const arEN=c.rows.map(r=>[RN[r.k].en,n0(r.m),nf(r.arm,2),n0(r.mom)]), arNO=c.rows.map(r=>[RN[r.k].no,n0(r.m),nf(r.arm,2),n0(r.mom)]);
 const fuelArm=S.tof?M.fuelMoment(S.tof)/S.tof:0, di=(m,k)=>sg(M.dIndex(m,A.ARM[k]),2);
 return [
 ['terms',t2('Mass terms and how they add up','Massebegrepene og hvordan de henger sammen'),t2('From empty aircraft to landing','Fra tomt fly til landing'),t2(
   Pp('The <b>basic empty mass</b> (BEM) is the aircraft as weighed: structure, engines, fixed equipment, unusable fuel and full operating fluids such as oil and hydraulic fluid. Add the <b>variable load</b> for the operation (crew and crew baggage, catering and removable passenger service equipment, potable water and lavatory chemicals) and you have the <b>dry operating mass</b> (DOM).')
   +TB(['Term','Is','With the load in the model'],[['Dry operating mass (DOM)','BEM + variable load',kg(A.DOM)],['Traffic load','passengers + baggage + cargo, including non-revenue load',kg(R.tl)],['Zero fuel mass (ZFM)','DOM + traffic load',kg(R.zfm)],['Take-off fuel','block fuel − taxi fuel',kg(S.tof)],['Take-off mass (TOM)','ZFM + take-off fuel',kg(R.tom)],['Taxi (ramp) mass','TOM + taxi fuel',kg(R.ramp)],['Landing mass (LM)','TOM − trip fuel',kg(R.lm)],['Operating mass','DOM + take-off fuel',kg(A.DOM+S.tof)],['Useful load','traffic load + usable fuel',kg(R.tl+S.tof)]])
   +Pp('<b>Fuel.</b> Block fuel = taxi + trip + contingency + alternate + final reserve (+ additional and extra fuel). The take-off fuel is all of it except the taxi fuel. After a normal flight, everything except the trip fuel is still on board at landing. The <b>in-flight gross mass</b> is the mass at a given moment: the take-off mass minus the fuel burnt so far.'),
   Pp('<b>Grunnleggende tommasse</b> (BEM) er flyet slik det veies: struktur, motorer, fast utstyr, ubrukelig drivstoff og fulle driftsvæsker som olje og hydraulikkvæske. Legg til den <b>variable lasten</b> for operasjonen (besetning og besetningens bagasje, catering og flyttbart serveringsutstyr, drikkevann og toalettkjemikalier), så har du <b>tørr operativ masse</b> (DOM).')
   +TB(['Begrep','Er','Med lasten i modellen'],[['Tørr operativ masse (DOM)','BEM + variabel last',kg(A.DOM)],['Trafikklast','passasjerer + bagasje + frakt, også last som ikke gir inntekt',kg(R.tl)],['Masse uten drivstoff (ZFM)','DOM + trafikklast',kg(R.zfm)],['Avgangsdrivstoff','blokkdrivstoff − taksedrivstoff',kg(S.tof)],['Avgangsmasse (TOM)','ZFM + avgangsdrivstoff',kg(R.tom)],['Taksemasse','TOM + taksedrivstoff',kg(R.ramp)],['Landingsmasse (LM)','TOM − turdrivstoff',kg(R.lm)],['Operativ masse','DOM + avgangsdrivstoff',kg(A.DOM+S.tof)],['Nyttelast','trafikklast + brukbart drivstoff',kg(R.tl+S.tof)]])
   +Pp('<b>Drivstoff.</b> Blokkdrivstoff = takse + tur + uforutsett + alternativ + endelig reserve (+ tilleggs- og ekstradrivstoff). Avgangsdrivstoffet er alt unntatt taksedrivstoffet. Etter en normal flyging er alt unntatt turdrivstoffet fortsatt om bord ved landing. <b>Masse underveis</b> er massen i et gitt øyeblikk: avgangsmassen minus drivstoffet som er brent så langt.'))],
 ['limits',t2('What each limit protects','Hva hver grense beskytter'),t2('Structure and performance','Struktur og ytelse'),t2(
   TB(['Limit','Protects'],[['Maximum zero fuel mass (MZFM)','The wing root. With empty wings nothing relieves the bending the fuselage load causes, so above the MZFM added mass may only be fuel.'],['Maximum taxi (ramp) mass','Gear and structure while manoeuvring on the ground. A little above the MTOM, because the taxi fuel is burnt before the take-off run.'],['Maximum take-off mass (MTOM)','The structure at the start of the take-off run. At this mass the gear is only certified for a touchdown of 6 ft/s (CS-25).'],['Maximum landing mass (MLM)','Gear and structure at touchdown in normal circumstances, certified for 10 ft/s (CS-25).']])
   +Pp('<b>Performance limits.</b> Runway length, slope and surface, pressure altitude, temperature, wind, obstacles, the required climb gradients, tyre speed and brake energy give a <b>performance-limited take-off mass</b>. Landing distance and the missed-approach climb give a <b>performance-limited landing mass</b>. The <b>regulated</b> take-off or landing mass is the lower of the structural and the performance-limited value.')
   +Pp('<b>Above the MLM after take-off.</b> An immediate return means landing overweight or first burning or jettisoning fuel. An overweight landing is followed by a structural inspection.')
   +Pp('More mass always costs performance: higher stall and take-off speeds, longer take-off and landing distances, a poorer climb, a lower ceiling, more fuel per mile, and shorter range and endurance.'),
   TB(['Grense','Beskytter'],[['Maksimal masse uten drivstoff (MZFM)','Vingeroten. Med tomme vinger er det ingenting som avlaster bøyningen lasten i flykroppen gir, så over MZFM kan ekstra masse bare være drivstoff.'],['Maksimal taksemasse','Understell og struktur under manøvrering på bakken. Litt over MTOM, fordi taksedrivstoffet brennes før avgangsrullingen.'],['Maksimal avgangsmasse (MTOM)','Strukturen ved start av avgangsrullingen. Ved denne massen er understellet bare sertifisert for et nedslag på 6 ft/s (CS-25).'],['Maksimal landingsmasse (MLM)','Understell og struktur ved landing under normale forhold, sertifisert for 10 ft/s (CS-25).']])
   +Pp('<b>Ytelsesgrenser.</b> Banens lengde, helning og overflate, trykkhøyde, temperatur, vind, hindringer, kravene til stigegradient, dekkfart og bremseenergi gir en <b>ytelsesbegrenset avgangsmasse</b>. Landingsdistanse og stigning ved avbrutt innflyging gir en <b>ytelsesbegrenset landingsmasse</b>. <b>Regulert</b> avgangs- eller landingsmasse er den laveste av strukturgrensen og ytelsesgrensen.')
   +Pp('<b>Over MLM etter avgang.</b> En umiddelbar retur betyr å lande overvektig eller først brenne eller dumpe drivstoff. En overvektig landing følges av en strukturinspeksjon.')
   +Pp('Mer masse koster alltid ytelse: høyere steile- og avgangsfarter, lengre avgangs- og landingsdistanser, dårligere stigning, lavere tak, mer drivstoff per mil og kortere rekkevidde og flytid.'))],
 ['calc',t2('Allowed take-off mass, traffic load and underload','Tillatt avgangsmasse, trafikklast og underlast'),t2('Worked with the load in the model','Regnet med lasten i modellen'),t2(
   Pp('Three sums, and the lowest wins:')
   +TB(['Limit','Sum','Take-off mass it allows'],[[R.perf?'Regulated take-off mass (performance-limited today)':'Regulated take-off mass (MTOM today)','',kg(R.rtom)],['MZFM + take-off fuel',n0(A.MZFM)+' + '+n0(S.tof),kg(A.MZFM+S.tof)],['Regulated landing mass + trip fuel',n0(A.MLM)+' + '+n0(S.trip),kg(A.MLM+S.trip)]])
   +Pp(`<b>Allowed take-off mass</b> = ${kg(R.allowedTom)}; the ${ln} decides. <b>Allowed traffic load</b> = allowed take-off mass − operating mass = ${n0(R.allowedTom)} − ${n0(A.DOM+S.tof)} = ${kg(R.allowedTl)}. <b>${R.under<0?'Overload':'Underload'}</b> = allowed − actual traffic load = ${n0(R.allowedTl)} − ${n0(R.tl)} = ${kg(R.under)}.`)
   +Pp('A last-minute change is checked against the underload. Maximum fuel is found the same way round: for a given zero fuel mass, the most take-off fuel is the lowest of what the tanks hold, regulated take-off mass − ZFM, and (with the planned trip fuel) regulated landing mass + trip fuel − ZFM.'),
   Pp('Tre regnestykker, og det laveste vinner:')
   +TB(['Grense','Regnestykke','Avgangsmasse den tillater'],[[R.perf?'Regulert avgangsmasse (ytelsesbegrenset i dag)':'Regulert avgangsmasse (MTOM i dag)','',kg(R.rtom)],['MZFM + avgangsdrivstoff',n0(A.MZFM)+' + '+n0(S.tof),kg(A.MZFM+S.tof)],['Regulert landingsmasse + turdrivstoff',n0(A.MLM)+' + '+n0(S.trip),kg(A.MLM+S.trip)]])
   +Pp(`<b>Tillatt avgangsmasse</b> = ${kg(R.allowedTom)}; ${ln} bestemmer. <b>Tillatt trafikklast</b> = tillatt avgangsmasse − operativ masse = ${n0(R.allowedTom)} − ${n0(A.DOM+S.tof)} = ${kg(R.allowedTl)}. <b>${R.under<0?'Overlast':'Underlast'}</b> = tillatt − faktisk trafikklast = ${n0(R.allowedTl)} − ${n0(R.tl)} = ${kg(R.under)}.`)
   +Pp('En endring i siste liten sjekkes mot underlasten. Maksimalt drivstoff finnes på samme måte, motsatt vei: for en gitt masse uten drivstoff er mest mulig avgangsdrivstoff det laveste av det tankene rommer, regulert avgangsmasse − ZFM, og (med planlagt turdrivstoff) regulert landingsmasse + turdrivstoff − ZFM.'))],
 ['std',t2('Standard masses and fuel density','Standardmasser og drivstofftetthet'),t2('EASA Air Operations, CAT.POL.MAB.100','EASA Air Operations, CAT.POL.MAB.100'),t2(
   Pp('The masses of crew, passengers and baggage are found by weighing or taken as <b>standard masses</b>. The passenger values include hand baggage and an infant under 2 years carried by an adult on one seat.')
   +TB(['Passenger seats','Male','Female','All adult','Child (2–11 years)'],[['20 or more','88 kg','70 kg','84 kg (30 seats or more)','35 kg'],['20 or more, holiday charter','83 kg','69 kg','76 kg (30 seats or more)','35 kg'],['10–19','92 kg','74 kg','','35 kg'],['6–9','96 kg','78 kg','','35 kg'],['1–5','104 kg','86 kg','','35 kg']])
   +TB(['Checked baggage, 20 seats or more','Per piece'],[['Domestic','11 kg'],['Within the European region','13 kg'],['Intercontinental','15 kg'],['All other','13 kg']])
   +Pp('Crew: 85 kg for flight crew and 75 kg for cabin crew, including hand baggage. On aircraft with 19 seats or fewer the checked baggage is weighed. When a flight clearly carries heavier passengers or bags than the standard values, the operator weighs them or adds an increment.')
   +Pp('<b>Fuel.</b> Mass = volume × density. The actual density is used when it is known; otherwise typical values are Jet A-1 0.79 kg/L, JP-4 0.76, aviation gasoline 0.71 and oil 0.88. Useful conversions: 1 US gallon = 3.785 L, 1 imperial gallon = 4.546 L, 1 kg = 2.205 lb.'),
   Pp('Massene til besetning, passasjerer og bagasje finnes ved veiing eller tas som <b>standardmasser</b>. Passasjerverdiene inkluderer håndbagasje og et spedbarn under 2 år som sitter på fanget til en voksen.')
   +TB(['Passasjerseter','Mann','Kvinne','Alle voksne','Barn (2–11 år)'],[['20 eller flere','88 kg','70 kg','84 kg (30 seter eller flere)','35 kg'],['20 eller flere, feriecharter','83 kg','69 kg','76 kg (30 seter eller flere)','35 kg'],['10–19','92 kg','74 kg','','35 kg'],['6–9','96 kg','78 kg','','35 kg'],['1–5','104 kg','86 kg','','35 kg']])
   +TB(['Innsjekket bagasje, 20 seter eller flere','Per kolli'],[['Innenlands','11 kg'],['Innenfor den europeiske regionen','13 kg'],['Interkontinentalt','15 kg'],['Alle andre','13 kg']])
   +Pp('Besetning: 85 kg for flygende besetning og 75 kg for kabinbesetning, inkludert håndbagasje. På fly med 19 seter eller færre veies den innsjekkede bagasjen. Når en flyging tydelig har tyngre passasjerer eller bagasje enn standardverdiene, veier operatøren dem eller legger til et tillegg.')
   +Pp('<b>Drivstoff.</b> Masse = volum × tetthet. Faktisk tetthet brukes når den er kjent; ellers er typiske verdier Jet A-1 0,79 kg/L, JP-4 0,76, flybensin 0,71 og olje 0,88. Nyttige omregninger: 1 US gallon = 3,785 L, 1 imperial gallon = 4,546 L, 1 kg = 2,205 lb.'))],
 ['weigh',t2('Weighing and the mass and balance report','Veiing og masse- og balanserapporten'),t2('Where BEM and its CG come from','Hvor BEM og CG-en kommer fra'),t2(
   Pp('The operator establishes the mass and CG of every aircraft by <b>weighing before it enters service</b>, and again every <b>4 years</b> when individual aircraft masses are used, or every <b>9 years</b> when fleet masses are used. The weighing is done by the manufacturer or an approved maintenance organisation, in a closed building, with the aircraft clean and its equipment checked against the list.')
   +Pp('Between weighings, the effect of every modification and repair is added to the record by calculation. The mass and CG are <b>re-established</b> when the accumulated change in dry operating mass exceeds <b>±0.5 % of the maximum landing mass</b>, or the CG has moved more than <b>0.5 % of the MAC</b>. If the effect of a modification is not accurately known, the aircraft is reweighed.')
   +Pp('<b>CG from the scales.</b> Each reading is a mass at a known arm. Nose gear 4 320 kg at 7.61 m and main gear 36 680 kg at 20.25 m: mass = 41 000 kg, CG = (4 320 × 7.61 + 36 680 × 20.25) ÷ 41 000 = 18.92 m. Jacking points work the same way.')
   +Pp('The result is the <b>mass and balance report</b>: the basic empty mass and its CG. Adding the variable load gives the DOM and the dry operating index that every load sheet starts from.')
   +Pp('<b>Fleet masses.</b> Aircraft of the same model and configuration may share one fleet value if each stays within ±0.5 % of the maximum landing mass and ±0.5 % MAC of it. Of n aircraft, at least n (2–3 aircraft), (n + 3) ÷ 2 (4–9) or (n + 51) ÷ 10 (10 or more) are weighed for each fleet evaluation, with no more than 48 months between evaluations.'),
   Pp('Operatøren fastsetter massen og CG for hvert fly ved <b>veiing før det tas i bruk</b>, og igjen hvert <b>4. år</b> når individuelle flymasser brukes, eller hvert <b>9. år</b> når flåtemasser brukes. Veiingen gjøres av produsenten eller en godkjent vedlikeholdsorganisasjon, i en lukket bygning, med flyet rent og utstyret kontrollert mot listen.')
   +Pp('Mellom veiingene føres virkningen av hver modifikasjon og reparasjon inn ved beregning. Masse og CG <b>fastsettes på nytt</b> når den samlede endringen i tørr operativ masse overstiger <b>±0,5 % av maksimal landingsmasse</b>, eller CG har flyttet seg mer enn <b>0,5 % av MAC</b>. Hvis virkningen av en modifikasjon ikke er nøyaktig kjent, veies flyet på nytt.')
   +Pp('<b>CG fra vektene.</b> Hver avlesning er en masse på en kjent arm. Nesehjul 4 320 kg ved 7,61 m og hovedhjul 36 680 kg ved 20,25 m: masse = 41 000 kg, CG = (4 320 × 7,61 + 36 680 × 20,25) ÷ 41 000 = 18,92 m. Jekkepunkter fungerer på samme måte.')
   +Pp('Resultatet er <b>masse- og balanserapporten</b>: grunnleggende tommasse og CG-en dens. Med den variable lasten lagt til får du DOM og den tørre operative indeksen som hvert lasteark starter fra.')
   +Pp('<b>Flåtemasser.</b> Fly av samme modell og konfigurasjon kan dele én flåteverdi hvis hvert av dem holder seg innenfor ±0,5 % av maksimal landingsmasse og ±0,5 % MAC fra den. Av n fly veies minst n (2–3 fly), (n + 3) ÷ 2 (4–9) eller (n + 51) ÷ 10 (10 eller flere) for hver flåteevaluering, med høyst 48 måneder mellom evalueringene.'))],
 ['methods',t2('Three ways to find the CG','Tre måter å finne CG på'),t2('Arithmetic, graphical, index','Aritmetisk, grafisk, indeks'),t2(
   Pp('<b>Arithmetic.</b> One row per item: mass, arm, moment. Add the masses, add the moments, divide. Exact, but the numbers are large and easy to get wrong. With the load in the model:')
   +TB(['Item','Mass (kg)','Arm (m)','Moment (kg·m)'],arEN.concat([['<b>Zero fuel</b>','<b>'+n0(c.zf.m)+'</b>','<b>'+nf(c.zf.arm,2)+'</b>','<b>'+n0(c.zf.mom)+'</b>'],['Take-off fuel',n0(S.tof),nf(fuelArm,2),n0(M.fuelMoment(S.tof))],['<b>Take-off</b>','<b>'+n0(c.to.m)+'</b>','<b>'+nf(c.to.arm,2)+'</b>','<b>'+n0(c.to.mom)+'</b>']]))
   +Pp(`Take-off CG = ${n0(c.to.mom)} ÷ ${n0(c.to.m)} = ${nf(c.to.arm,2)} m, which is (${nf(c.to.arm,2)} − ${nf(A.LEMAC,2)}) ÷ ${nf(A.MAC,2)} × 100 = ${pc(c.to.pct)} MAC.`)
   +Pp('<b>Graphical.</b> Light aeroplanes: each item has a line on a loading graph that turns its mass into a moment. The total mass and moment are then plotted on a moment or CG envelope.')
   +Pp(`<b>Index.</b> Large aeroplanes: every moment is scaled down to a small number counted from a reference arm. The load sheet starts at the dry operating index and adds a fixed step per cabin zone and hold; fuel has its own index table. Here index = mass × (arm − ${nf(A.IREF,2)} m) ÷ ${n0(A.IK)} + ${A.IC}: one passenger in zone A is ${di(A.PAX,'A')}, in zone C ${di(A.PAX,'C')}; 100 kg in the forward hold is ${di(100,'fwd')}, in the bulk hold ${di(100,'bulk')}. Quick, easy to cross-check, and it draws as a trim sheet.`),
   Pp('<b>Aritmetisk.</b> Én rad per del: masse, arm, moment. Legg sammen massene, legg sammen momentene, og del. Nøyaktig, men tallene er store og lette å regne feil på. Med lasten i modellen:')
   +TB(['Del','Masse (kg)','Arm (m)','Moment (kg·m)'],arNO.concat([['<b>Uten drivstoff</b>','<b>'+n0(c.zf.m)+'</b>','<b>'+nf(c.zf.arm,2)+'</b>','<b>'+n0(c.zf.mom)+'</b>'],['Avgangsdrivstoff',n0(S.tof),nf(fuelArm,2),n0(M.fuelMoment(S.tof))],['<b>Avgang</b>','<b>'+n0(c.to.m)+'</b>','<b>'+nf(c.to.arm,2)+'</b>','<b>'+n0(c.to.mom)+'</b>']]))
   +Pp(`CG ved avgang = ${n0(c.to.mom)} ÷ ${n0(c.to.m)} = ${nf(c.to.arm,2)} m, som er (${nf(c.to.arm,2)} − ${nf(A.LEMAC,2)}) ÷ ${nf(A.MAC,2)} × 100 = ${pc(c.to.pct)} MAC.`)
   +Pp('<b>Grafisk.</b> Småfly: hver del har en linje i et lastediagram som gjør massen om til et moment. Total masse og totalt moment plottes så i en moment- eller CG-konvolutt.')
   +Pp(`<b>Indeks.</b> Store fly: hvert moment skaleres ned til et lite tall regnet fra en referansearm. Lastearket starter på tørr operativ indeks og legger til et fast steg per kabinsone og lasterom; drivstoff har sin egen indekstabell. Her er indeks = masse × (arm − ${nf(A.IREF,2)} m) ÷ ${n0(A.IK)} + ${A.IC}: én passasjer i sone A er ${di(A.PAX,'A')}, i sone C ${di(A.PAX,'C')}; 100 kg i fremre lasterom er ${di(100,'fwd')}, i bulkrommet ${di(100,'bulk')}. Raskt, lett å kryssjekke, og det kan tegnes som et trimark.`))],
 ['sheet',t2('Load sheet, last-minute changes and EFB','Lasteark, endringer i siste liten og EFB'),t2('The document and who signs it','Dokumentet og hvem som signerer'),t2(
   Pp('The <b>mass and balance documentation</b> is made before every flight. It shows the aircraft and the flight, the commander and the person who prepared it, the DOM and its CG or index, the take-off fuel and the trip fuel, the load and how it is distributed, the take-off, landing and zero fuel masses, the CG positions, and the <b>limiting values</b>. On a manual load sheet the three maximum masses stand in boxes at the top; the lowest gives the allowed take-off mass, and the bottom line is the underload before LMC.')
   +Pp('The person supervising the loading confirms by signature that the load and its distribution are as the document says. The commander accepts it by signature.')
   +Pp('<b>Last-minute change (LMC).</b> A late change is entered on the document and brought to the commander’s attention: what changed, its mass, where it is, and the new total mass and index. The operations manual states the largest change that may be handled this way; above it, new documentation is prepared. An LMC must fit inside the underload and must leave the CG inside the limits.')
   +Pp('<b>Data link and EFB.</b> Most load sheets are now computed by a departure control system and sent to the flight deck by ACARS, or computed on the electronic flight bag. The check is the same: right aircraft and flight, masses below the limits, the fuel figures equal to the fuel on board, CG and trim setting inside the limits, and an acceptance. The operator has to verify the integrity of computer-generated data.'),
   Pp('<b>Masse- og balansedokumentasjonen</b> lages før hver flyging. Den viser flyet og flygingen, fartøysjefen og den som har laget den, DOM og CG eller indeks, avgangsdrivstoff og turdrivstoff, lasten og hvordan den er fordelt, avgangs-, landings- og masse uten drivstoff, CG-posisjonene og <b>grenseverdiene</b>. På et manuelt lasteark står de tre maksimalmassene i bokser øverst; den laveste gir tillatt avgangsmasse, og nederste linje er underlasten før LMC.')
   +Pp('Den som har tilsyn med lastingen, bekrefter med signatur at lasten og fordelingen er slik dokumentet sier. Fartøysjefen godtar det med signatur.')
   +Pp('<b>Endring i siste liten (LMC).</b> En sen endring føres på dokumentet og meldes til fartøysjefen: hva som ble endret, massen, hvor den ligger, og ny totalmasse og indeks. Driftshåndboken sier hvor stor endring som kan håndteres slik; over det lages ny dokumentasjon. En LMC må få plass innenfor underlasten og må la CG bli innenfor grensene.')
   +Pp('<b>Datalink og EFB.</b> De fleste lasteark beregnes nå av et avgangskontrollsystem og sendes til cockpit via ACARS, eller beregnes på den elektroniske flygebagen. Kontrollen er den samme: riktig fly og flyging, masser under grensene, drivstofftall lik drivstoffet om bord, CG og triminnstilling innenfor grensene, og en godkjenning. Operatøren må verifisere integriteten til data som er laget av datasystemer.'))],
 ['envl',t2('Certified and operational envelope, and the trim setting','Sertifisert og operativ konvolutt, og triminnstillingen'),t2('Why the planning limits are tighter','Hvorfor planleggingsgrensene er strammere'),t2(
   Pp('The <b>certified</b> CG envelope is in the flight manual. The forward limit is set by control: enough elevator to rotate, flare and trim at low speed, and the load on the nose gear. The aft limit is set by stability: a safe distance ahead of the neutral point, and enough weight on the nose wheel to steer.')
   +Pp('The operator plans inside a narrower <b>operational envelope</b>. The margins cover what the load sheet cannot see: the empty aircraft’s CG differing from the published value, fuel not distributed exactly as scheduled, bags and cargo not lying in the middle of each compartment, passengers not seated as assumed (free seating), real passengers differing from the standard masses, and movement in flight of gear, flaps, fuel, crew, passengers and trolleys.')
   +Pp('The <b>take-off trim</b> is read from the take-off CG: forward CG, more nose-up stabiliser; aft CG, less. Set correctly, the same pull rotates the aircraft at any CG. The force needed to pitch the aircraft falls as the CG moves aft; at the neutral point it would be zero.'),
   Pp('Den <b>sertifiserte</b> CG-konvolutten står i flygehåndboken. Fremre grense settes av kontroll: nok høyderor til å rotere, flate ut og trimme i lav fart, og belastningen på nesehjulet. Bakre grense settes av stabilitet: trygg avstand foran nøytralpunktet, og nok vekt på nesehjulet til å styre.')
   +Pp('Operatøren planlegger innenfor en smalere <b>operativ konvolutt</b>. Marginene dekker det lastearket ikke kan se: at tomflyets CG avviker fra den publiserte verdien, at drivstoffet ikke er fordelt nøyaktig etter planen, at bagasje og frakt ikke ligger midt i hvert rom, at passasjerene ikke sitter som forutsatt (fri seteplassering), at virkelige passasjerer avviker fra standardmassene, og bevegelse underveis av understell, klaffer, drivstoff, besetning, passasjerer og traller.')
   +Pp('<b>Avgangstrimmen</b> leses av fra CG ved avgang: fremre CG, mer nese-opp på stabilisatoren; bakre CG, mindre. Riktig stilt roterer flyet med samme drag uansett CG. Kraften som trengs for å endre pitch, faller når CG flytter seg bakover; ved nøytralpunktet ville den vært null.'))],
 ['shift',t2('Moving, adding and removing load','Flytte, legge til og fjerne last'),t2('The repositioning formulas','Formlene for omplassering'),t2(
   Pp('<b>Moving load.</b> Mass moved × distance = total mass × CG change. A 60 000 kg aircraft with 500 kg moved 14.5 m aft: CG change = 500 × 14.5 ÷ 60 000 = 0.12 m aft, which is 2.9 % MAC here. The total mass does not change.')
   +Pp('<b>Adding load or ballast.</b> The total mass changes too: new CG = (old moment + mass × arm) ÷ (old mass + mass). Turned round: mass to add = old mass × CG change ÷ (arm of the load − new CG). To move the CG of a 60 000 kg aircraft from 18.50 m to 18.60 m with ballast at 28.5 m: 60 000 × 0.10 ÷ (28.5 − 18.6) = 606 kg.')
   +Pp('<b>Removing load</b> works with the opposite sign: taking mass away ahead of the CG moves the CG aft, and the other way round.')
   +Pp('<b>Ballast</b> is used when the load itself cannot bring the CG inside the limits, typically on an empty ferry flight. It is secured like any other load, and it is on the load sheet.')
   +Pp('<b>Check the loading against the document.</b> Wrong location, wrong order or <b>reverse loading</b> (the forward and aft loads swapped) leaves the total mass correct and the CG wrong, so nothing looks unusual until the aircraft rotates.'),
   Pp('<b>Flytte last.</b> Flyttet masse × avstand = total masse × CG-endring. Et fly på 60 000 kg der 500 kg flyttes 14,5 m bakover: CG-endring = 500 × 14,5 ÷ 60 000 = 0,12 m bakover, som er 2,9 % MAC her. Totalmassen endres ikke.')
   +Pp('<b>Legge til last eller ballast.</b> Totalmassen endres også: ny CG = (gammelt moment + masse × arm) ÷ (gammel masse + masse). Snudd: masse som må legges til = gammel masse × CG-endring ÷ (lastens arm − ny CG). For å flytte CG på et fly på 60 000 kg fra 18,50 m til 18,60 m med ballast ved 28,5 m: 60 000 × 0,10 ÷ (28,5 − 18,6) = 606 kg.')
   +Pp('<b>Fjerne last</b> virker med motsatt fortegn: å ta bort masse foran CG flytter CG bakover, og omvendt.')
   +Pp('<b>Ballast</b> brukes når lasten selv ikke kan bringe CG innenfor grensene, typisk på en tom ferjeflyging. Den sikres som all annen last, og den står på lastearket.')
   +Pp('<b>Sjekk lastingen mot dokumentet.</b> Feil plassering, feil rekkefølge eller <b>ombyttet lasting</b> (lasten foran og bak byttet om) gir riktig totalmasse og feil CG, så ingenting ser uvanlig ut før flyet roterer.'))],
 ['fuel',t2('Fuel, the CG in flight and trim tanks','Drivstoff, CG underveis og trimtanker'),t2('Why the fuel line bends','Hvorfor drivstofflinjen bøyer seg'),t2(
   Pp(`The fuel is not at the CG, so filling and burning it moves the CG. In this model the wing tanks (arm ${nf(A.ARM.wing,2)} m) fill first, up to ${kg(A.WINGMAX)}, then the centre tank (arm ${nf(A.ARM.ctr,2)} m), and the centre tank is used first. With ${kg(S.tof)} at take-off, ${kg(fs.wing)} is in the wings and ${kg(fs.ctr)} in the centre tank. That is why the fuel line on the trim sheet bends.`)
   +Pp('On a real swept wing the fuel CG also moves as each tank empties, because the outer wing lies further aft than the root. The load sheet therefore uses a <b>fuel index table</b>: one index correction for each fuel quantity, valid for the standard tank sequence.')
   +Pp('Wing fuel relieves wing bending. That is why the centre tank is burnt first and the wing fuel kept for last, and why the zero fuel mass has a limit of its own.')
   +Pp('<b>Trim tanks.</b> Some long-range aircraft carry fuel in the horizontal stabiliser or the fin and pump it aft in cruise to hold the CG near the aft limit. Advantage: less tail down-force, less trim drag, lower fuel burn. Risks: if the transfer fails, the CG can be left too far aft and may not come forward again for landing; the CG has to be monitored by a computer; and a fuelling error far from the CG has a large effect.')
   +Pp('<b>Lateral balance.</b> Fuel is kept even between the left and the right wing, and the flight manual gives a maximum imbalance. Lateral CG limits matter most for helicopters and for aeroplanes with asymmetric loads.'),
   Pp(`Drivstoffet ligger ikke i CG, så fylling og forbruk flytter CG. I denne modellen fylles vingetankene (arm ${nf(A.ARM.wing,2)} m) først, opp til ${kg(A.WINGMAX)}, deretter sentertanken (arm ${nf(A.ARM.ctr,2)} m), og sentertanken brukes først. Med ${kg(S.tof)} ved avgang er ${kg(fs.wing)} i vingene og ${kg(fs.ctr)} i sentertanken. Derfor bøyer drivstofflinjen på trimarket seg.`)
   +Pp('På en virkelig pilvinge flytter drivstoffets CG seg også mens hver tank tømmes, fordi den ytre delen av vingen ligger lenger bak enn roten. Lastearket bruker derfor en <b>indekstabell for drivstoff</b>: én indekskorreksjon for hver drivstoffmengde, gyldig for standard tankrekkefølge.')
   +Pp('Drivstoff i vingene avlaster vingebøyningen. Derfor brennes sentertanken først og vingedrivstoffet spares til sist, og derfor har massen uten drivstoff sin egen grense.')
   +Pp('<b>Trimtanker.</b> Noen langdistansefly har drivstoff i den horisontale stabilisatoren eller i finnen og pumper det bakover i marsj for å holde CG nær bakre grense. Fordel: mindre nedoverkraft på halen, mindre trimmotstand, lavere forbruk. Risiko: hvis overføringen svikter, kan CG bli liggende for langt bak og ikke komme frem igjen til landing; CG må overvåkes av en datamaskin; og en tankingsfeil langt fra CG har stor virkning.')
   +Pp('<b>Sidebalanse.</b> Drivstoffet holdes jevnt mellom venstre og høyre vinge, og flygehåndboken gir en største tillatte ubalanse. Grenser for CG sideveis betyr mest for helikoptre og for fly med asymmetrisk last.'))],
 ['cargo',t2('Cargo: types, limits and securing','Last: typer, grenser og sikring'),t2('Holds and compartments','Lasterom og seksjoner'),t2(
   Pp('<b>Containerised</b> cargo travels in unit load devices (ULDs) shaped to the hold. <b>Palletised</b> cargo is built up on a flat pallet under a net. Both roll in on tracks and are held by <b>latches</b> in the floor. <b>Bulk</b> cargo is loaded loose by hand, in a hold divided by nets so that it cannot slide.')
   +TB(['Limit','Is','Unit'],[['Maximum floor load','mass ÷ contact area','kg/m²'],['Maximum running load','mass ÷ length along the fuselage','kg/m'],['Maximum compartment load','total mass in one hold or section','kg']])
   +Pp(`<b>The item in the model.</b> ${kg(S.cm)} on ${nf(S.cl,2)} m × ${nf(S.cw,2)} m: floor load ${n0(F.fl)} kg/m² (limit ${A.FLOOR}), running load ${n0(F.run)} kg/m (limit ${n0(A.RUN)}). Smallest contact area = mass ÷ floor limit = ${nf(F.needArea,2)} m²; shortest length = mass ÷ running-load limit = ${nf(F.needLen,2)} m.`)
   +Pp('<b>Securing.</b> Load is restrained against moving forwards, backwards, sideways and upwards: ULDs by latches and track locks, single items by straps to tie-down points, bulk by nets. Unsecured load can shift the CG out of limits in a moment (at rotation it slides aft), damage structure and systems, and block access.'),
   Pp('<b>Containerlast</b> fraktes i lasteenheter (ULD-er) formet etter lasterommet. <b>Pallelast</b> bygges opp på en flat pall under et nett. Begge rulles inn på skinner og holdes av <b>låser</b> i gulvet. <b>Bulklast</b> lastes løst for hånd, i et rom som er delt med nett slik at lasten ikke kan skli.')
   +TB(['Grense','Er','Enhet'],[['Maksimal gulvbelastning','masse ÷ kontaktflate','kg/m²'],['Maksimal løpende last','masse ÷ lengde langs flykroppen','kg/m'],['Maksimal last per rom','total masse i ett lasterom eller én seksjon','kg']])
   +Pp(`<b>Kollien i modellen.</b> ${kg(S.cm)} på ${nf(S.cl,2)} m × ${nf(S.cw,2)} m: gulvbelastning ${n0(F.fl)} kg/m² (grense ${A.FLOOR}), løpende last ${n0(F.run)} kg/m (grense ${n0(A.RUN)}). Minste kontaktflate = masse ÷ gulvgrense = ${nf(F.needArea,2)} m²; korteste lengde = masse ÷ grense for løpende last = ${nf(F.needLen,2)} m.`)
   +Pp('<b>Sikring.</b> Lasten holdes igjen mot bevegelse forover, bakover, sideveis og oppover: ULD-er med låser og skinnelåser, enkeltkolli med stropper til festepunkter, bulk med nett. Usikret last kan flytte CG ut av grensene på et øyeblikk (ved rotasjon sklir den bakover), skade struktur og systemer og sperre adkomst.'))],
 ['light',t2('Light aeroplanes: the loading manifest','Småfly: lasteskjemaet'),t2('The same idea, by hand','Samme idé, for hånd'),t2(
   Pp('A light aeroplane uses a <b>loading manifest</b> (balance schedule): one row for the basic empty mass, then pilot and front passenger, rear passengers, baggage and fuel, each with the arm from the flight manual. Add the masses and the moments, divide, and check the point against the CG envelope at take-off and at landing, because the fuel burn moves the CG.')
   +Pp('What catches people out: the maximum mass and the maximum baggage-compartment mass are separate limits; full tanks and full seats are rarely allowed together; units (pounds and inches, US gallons, litres) must not be mixed; and the envelope is smaller in the utility category.'),
   Pp('Et småfly bruker et <b>lasteskjema</b>: én rad for grunnleggende tommasse, deretter flyger og passasjer foran, passasjerer bak, bagasje og drivstoff, hver med armen fra flygehåndboken. Legg sammen massene og momentene, del, og sjekk punktet mot CG-konvolutten ved avgang og ved landing, fordi drivstofforbruket flytter CG.')
   +Pp('Det folk går i fella på: maksimal masse og maksimal masse i bagasjerommet er separate grenser; fulle tanker og fulle seter er sjelden tillatt samtidig; enheter (pund og tommer, US gallons, liter) må ikke blandes; og konvolutten er mindre i utility-kategorien.'))]]; };
function drawDD(){ const open=[...document.querySelectorAll('#ddList details[open]')].map(d=>d.id);
  el('ddList').innerHTML=DD().map(([id,t,s,b])=>`<details class="dfold" id="dd-${id}"><summary>${L(t)} <small>${L(s)}</small></summary><div>${L(b)}</div></details>`).join('');
  open.forEach(i=>{ const d=el(i); if(d) d.open=true; }); }
let ddT=0; const ddLater=()=>{ clearTimeout(ddT); ddT=setTimeout(()=>{ if(deepOn()) drawDD(); },300); };

/* ---------------- Test yourself ---------------- */
function drawTake(){ const TK=[
  t2('<b>DOM + traffic load = ZFM.</b> ZFM + take-off fuel = TOM. TOM − trip fuel = LM.','<b>DOM + trafikklast = ZFM.</b> ZFM + avgangsdrivstoff = TOM. TOM − turdrivstoff = LM.'),
  t2('<b>Allowed take-off mass</b> = the lowest of regulated TOM, MZFM + take-off fuel, and regulated LM + trip fuel. Underload = allowed − actual traffic load.','<b>Tillatt avgangsmasse</b> = den laveste av regulert TOM, MZFM + avgangsdrivstoff, og regulert LM + turdrivstoff. Underlast = tillatt − faktisk trafikklast.'),
  t2('<b>MZFM</b> protects the wing root. Above it, only fuel may be added.','<b>MZFM</b> beskytter vingeroten. Over den kan bare drivstoff legges til.'),
  t2('<b>Moment = mass × arm. CG = total moment ÷ total mass.</b> % MAC = (CG arm − LEMAC) ÷ MAC × 100.','<b>Moment = masse × arm. CG = totalt moment ÷ total masse.</b> % MAC = (CG-arm − LEMAC) ÷ MAC × 100.'),
  t2('<b>Forward CG:</b> more stable, more tail down-force, higher stall speed, more drag and fuel, heavy to rotate and flare.','<b>Fremre CG:</b> mer stabilt, mer nedoverkraft på halen, høyere steilefart, mer motstand og drivstoff, tungt å rotere og flate ut.'),
  t2('<b>Aft CG:</b> less stable, light controls, lower stall speed and drag, better range; easy to over-rotate, hard to recover from a stall.','<b>Bakre CG:</b> mindre stabilt, lette ror, lavere steilefart og motstand, bedre rekkevidde; lett å overrotere, vanskelig å komme ut av en steiling.'),
  t2('The CG must be inside the envelope at <b>zero fuel, take-off and landing</b>. The take-off trim is set from the take-off CG.','CG må være innenfor konvolutten <b>uten drivstoff, ved avgang og ved landing</b>. Avgangstrimmen stilles etter CG ved avgang.'),
  t2('<b>Mass moved × distance = total mass × CG change.</b>','<b>Flyttet masse × avstand = total masse × CG-endring.</b>'),
  t2('<b>Floor load</b> = mass ÷ contact area (kg/m²). <b>Running load</b> = mass ÷ length along the fuselage (kg/m). Load is always secured.','<b>Gulvbelastning</b> = masse ÷ kontaktflate (kg/m²). <b>Løpende last</b> = masse ÷ lengde langs flykroppen (kg/m). Last sikres alltid.')];
  el('take').innerHTML=TK.map(x=>`<li>${L(x)}</li>`).join('');
  const m=el('maid'); m.querySelector('.k').textContent=L(t2('Memory aid','Huskeregel'));
  m.querySelector('b').textContent=L(t2('Forward: stable and heavy. Aft: light and lively.','Foran: stabilt og tungt. Bak: lett og livlig.'));
  m.querySelector('p').textContent=L(t2('A forward CG gives a steady aircraft that is heavy on the controls and costs lift and fuel. An aft CG gives an efficient aircraft that is quick to react. The limits are where each stops being safe.','Fremre CG gir et stødig fly som er tungt på rorene og koster løft og drivstoff. Bakre CG gir et effektivt fly som reagerer raskt. Grensene går der hver av dem slutter å være trygg.')); }

LAB.quiz(el('qbox'),'massbalance',()=>LAB.shuffle([
 {q:t2('What is the dry operating mass?','Hva er tørr operativ masse?'),a:[t2('The basic empty mass plus crew, crew baggage, catering and other variable load; no usable fuel, no traffic load','Grunnleggende tommasse pluss besetning, besetningens bagasje, catering og annen variabel last; uten brukbart drivstoff og uten trafikklast'),t2('The aircraft as weighed, with nothing added','Flyet slik det veies, uten noe lagt til'),t2('The zero fuel mass minus the take-off fuel','Masse uten drivstoff minus avgangsdrivstoff'),t2('The take-off mass minus the traffic load','Avgangsmasse minus trafikklast')],c:0,e:t2('DOM = BEM + variable load. It is the aircraft ready for a specific type of operation, before fuel and traffic load.','DOM = BEM + variabel last. Det er flyet klart for en bestemt type operasjon, før drivstoff og trafikklast.')},
 {q:t2('Zero fuel mass is…','Masse uten drivstoff er…'),a:[t2('DOM + traffic load','DOM + trafikklast'),t2('DOM + take-off fuel','DOM + avgangsdrivstoff'),t2('TOM − trip fuel','TOM − turdrivstoff'),t2('BEM + traffic load + taxi fuel','BEM + trafikklast + taksedrivstoff')],c:0,e:t2('Everything on board except the usable fuel.','Alt om bord unntatt det brukbare drivstoffet.')},
 {q:t2('Why is there a maximum zero fuel mass?','Hvorfor finnes det en maksimal masse uten drivstoff?'),a:[t2('Fuel in the wings relieves wing-root bending; without it the fuselage load must be limited','Drivstoff i vingene avlaster bøyningen i vingeroten; uten det må lasten i flykroppen begrenses'),t2('The landing gear cannot carry more','Understellet tåler ikke mer'),t2('The engines cannot lift more without fuel','Motorene kan ikke løfte mer uten drivstoff'),t2('The tyres have a speed limit','Dekkene har en fartsgrense')],c:0,e:t2('The limit protects the wing root. Above the MZFM, extra mass may only be fuel in the wings.','Grensen beskytter vingeroten. Over MZFM kan ekstra masse bare være drivstoff i vingene.')},
 {q:t2('MTOM 78 000, MZFM 61 000, MLM 64 500 kg. Take-off fuel 10 000 kg, trip fuel 5 000 kg. What is the allowed take-off mass?','MTOM 78 000, MZFM 61 000, MLM 64 500 kg. Avgangsdrivstoff 10 000 kg, turdrivstoff 5 000 kg. Hva er tillatt avgangsmasse?'),a:[t2('69 500 kg','69 500 kg'),t2('71 000 kg','71 000 kg'),t2('78 000 kg','78 000 kg'),t2('64 500 kg','64 500 kg')],c:0,e:t2('The lowest of 78 000, 61 000 + 10 000 = 71 000 and 64 500 + 5 000 = 69 500. The landing limit decides.','Den laveste av 78 000, 61 000 + 10 000 = 71 000 og 64 500 + 5 000 = 69 500. Landingsgrensen bestemmer.')},
 {q:t2('Allowed traffic load 18 000 kg, actual traffic load 16 400 kg. The underload is…','Tillatt trafikklast 18 000 kg, faktisk trafikklast 16 400 kg. Underlasten er…'),a:[t2('1 600 kg','1 600 kg'),t2('34 400 kg','34 400 kg'),t2('−1 600 kg','−1 600 kg'),t2('16 400 kg','16 400 kg')],c:0,e:t2('Underload = allowed − actual traffic load: the mass that can still be added, for example as a last-minute change.','Underlast = tillatt − faktisk trafikklast: massen som fortsatt kan legges til, for eksempel som en endring i siste liten.')},
 {q:t2('The CG arm is found by…','CG-armen finnes ved å…'),a:[t2('dividing the total moment by the total mass','dele totalt moment på total masse'),t2('dividing the total mass by the total moment','dele total masse på totalt moment'),t2('adding all the arms','legge sammen alle armene'),t2('multiplying the total mass by the MAC','gange total masse med MAC')],c:0,e:t2('Moment = mass × arm for each item. CG = sum of moments ÷ sum of masses.','Moment = masse × arm for hver del. CG = sum av momenter ÷ sum av masser.')},
 {q:t2('CG at 18.64 m from the datum, LEMAC at 17.80 m, MAC 4.19 m. The CG is at…','CG 18,64 m fra datum, LEMAC ved 17,80 m, MAC 4,19 m. CG ligger ved…'),a:[t2('20 % MAC','20 % MAC'),t2('25 % MAC','25 % MAC'),t2('84 % MAC','84 % MAC'),t2('4.5 % MAC','4,5 % MAC')],c:0,e:t2('(18.64 − 17.80) ÷ 4.19 × 100 = 20 %.','(18,64 − 17,80) ÷ 4,19 × 100 = 20 %.')},
 {q:t2('The CG moves forward, inside the limits. What happens?','CG flytter seg fremover, innenfor grensene. Hva skjer?'),a:[t2('Stability increases, and so do the stall speed and the fuel burn','Stabiliteten øker, og det gjør også steilefarten og drivstofforbruket'),t2('Stability decreases and the stall speed falls','Stabiliteten avtar og steilefarten faller'),t2('Stability increases and the stall speed falls','Stabiliteten øker og steilefarten faller'),t2('Nothing changes inside the limits','Ingenting endres innenfor grensene')],c:0,e:t2('More tail down-force is needed. The wing lifts the weight plus that force, at a higher angle of attack: more drag, higher stall speed.','Det trengs mer nedoverkraft på halen. Vingen løfter vekten pluss den kraften, med høyere angrepsvinkel: mer motstand, høyere steilefart.')},
 {q:t2('What is the main danger of a CG behind the aft limit?','Hva er hovedfaren med CG bak bakre grense?'),a:[t2('Too little pitch stability: light controls, easy to over-rotate, hard to recover from a stall','For liten stabilitet i pitch: lette ror, lett å overrotere, vanskelig å komme ut av en steiling'),t2('Not enough elevator to raise the nose at rotation','Ikke nok høyderor til å løfte nesen ved rotasjon'),t2('Too high a stall speed','For høy steilefart'),t2('Too much load on the nose gear','For stor belastning på nesehjulet')],c:0,e:t2('The aft limit is a stability limit. The other three belong to a CG that is too far forward.','Bakre grense er en stabilitetsgrense. De tre andre hører til en CG som ligger for langt frem.')},
 {q:t2('Aircraft mass 60 000 kg. 400 kg is moved 15 m forward. The CG moves…','Flymasse 60 000 kg. 400 kg flyttes 15 m fremover. CG flytter seg…'),a:[t2('0.10 m forward','0,10 m fremover'),t2('0.10 m aft','0,10 m bakover'),t2('1.0 m forward','1,0 m fremover'),t2('0.04 m forward','0,04 m fremover')],c:0,e:t2('400 × 15 ÷ 60 000 = 0.10 m, in the direction the mass moved.','400 × 15 ÷ 60 000 = 0,10 m, i den retningen massen ble flyttet.')},
 {q:t2('Which points must be inside the CG envelope?','Hvilke punkter må ligge innenfor CG-konvolutten?'),a:[t2('Zero fuel, take-off and landing','Uten drivstoff, avgang og landing'),t2('Take-off only','Bare avgang'),t2('Take-off and landing','Avgang og landing'),t2('Zero fuel and taxi','Uten drivstoff og takse')],c:0,e:t2('The CG moves as the fuel burns, so it has to be inside the limits for the whole flight.','CG flytter seg når drivstoffet brennes, så den må være innenfor grensene hele flygingen.')},
 {q:t2('Why is the operational CG envelope narrower than the certified one?','Hvorfor er den operative CG-konvolutten smalere enn den sertifiserte?'),a:[t2('It keeps a margin for errors in seating, loading and fuel distribution and for movement in flight','Den holder en margin for feil i seteplassering, lasting og drivstoffordeling og for bevegelse underveis'),t2('It applies only when the aircraft is heavy','Den gjelder bare når flyet er tungt'),t2('It saves fuel','Den sparer drivstoff'),t2('The certified envelope is only valid on the ground','Den sertifiserte konvolutten gjelder bare på bakken')],c:0,e:t2('The load sheet uses assumptions (standard masses, seating, bags in the middle of the hold). The margin keeps the real CG inside the certified limits.','Lastearket bygger på antakelser (standardmasser, seteplassering, bagasje midt i rommet). Marginen holder den virkelige CG innenfor de sertifiserte grensene.')},
 {q:t2('A last-minute change (LMC) is…','En endring i siste liten (LMC) er…'),a:[t2('a small late change entered on the load sheet, within the operator’s limit, and told to the commander','en liten sen endring som føres på lastearket, innenfor operatørens grense, og meldes til fartøysjefen'),t2('a new load sheet made after the doors have closed','et nytt lasteark laget etter at dørene er lukket'),t2('a change that never needs to be documented','en endring som aldri trenger å dokumenteres'),t2('a correction of the fuel density','en korreksjon av drivstofftettheten')],c:0,e:t2('Above the limit stated in the operations manual, new documentation has to be made.','Over grensen i driftshåndboken må ny dokumentasjon lages.')},
 {q:t2('A 500 kg crate stands on a base of 0.5 m × 1.0 m. The floor load is…','En kasse på 500 kg står på en flate på 0,5 m × 1,0 m. Gulvbelastningen er…'),a:[t2('1 000 kg/m²','1 000 kg/m²'),t2('500 kg/m²','500 kg/m²'),t2('250 kg/m²','250 kg/m²'),t2('1 000 kg/m','1 000 kg/m')],c:0,e:t2('Mass ÷ contact area = 500 ÷ 0.5 = 1 000 kg/m². Running load would be mass ÷ length along the fuselage, in kg/m.','Masse ÷ kontaktflate = 500 ÷ 0,5 = 1 000 kg/m². Løpende last ville vært masse ÷ lengde langs flykroppen, i kg/m.')},
 {q:t2('How often is an aircraft weighed when individual aircraft masses are used?','Hvor ofte veies et fly når individuelle flymasser brukes?'),a:[t2('Before entering service and then every 4 years','Før det tas i bruk og deretter hvert 4. år'),t2('Every year','Hvert år'),t2('Only once, at the factory','Bare én gang, på fabrikken'),t2('Every 9 years','Hvert 9. år')],c:0,e:t2('Every 4 years for individual masses and every 9 years when fleet masses are used. Changes in between are recorded by calculation.','Hvert 4. år for individuelle masser og hvert 9. år når flåtemasser brukes. Endringer imellom føres inn ved beregning.')},
 {q:t2('Which standard mass is used for an adult passenger on a scheduled flight with 150 seats, when all adults are counted alike?','Hvilken standardmasse brukes for en voksen passasjer på en rutegående flyging med 150 seter, når alle voksne regnes likt?'),a:[t2('84 kg','84 kg'),t2('76 kg','76 kg'),t2('88 kg','88 kg'),t2('104 kg','104 kg')],c:0,e:t2('84 kg per adult with 30 seats or more, hand baggage included. 76 kg is the holiday charter value; 88 kg is the male value.','84 kg per voksen med 30 seter eller flere, håndbagasje inkludert. 76 kg er verdien for feriecharter; 88 kg er verdien for menn.')}
]),10);

/* ---------------- text, language, start ---------------- */
LAB.add({},{'Mass and balance':'Masse og balanse','NORDAP Virtual Labs · Mass and balance':'NORDAP Virtual Labs · Masse og balanse',
 '1 · Understand':'1 · Forstå','2 · Explore · A320-sized model':'2 · Utforsk · modell på størrelse med A320','3 · Test yourself':'3 · Test deg selv','Key concepts':'Nøkkelbegreper','Deep dive':'Dypdykk','The mass and balance lab':'Masse- og balanselabben','Try it':'Prøv selv','Key points':'Det viktigste','Test yourself':'Test deg selv',
 'Controls':'Kontroller','Load':'Last','Cabin':'Kabin','Holds':'Lasterom','Fuel':'Drivstoff','Cargo item':'Kolli','Scenarios':'Scenarier','Advanced':'Avansert','View':'Visning','Sections':'Seksjoner',
 'The masses of the aircraft as stacked bars against the structural limits; the aircraft in side view with its loads, the centre of gravity and the tail force; the trim sheet with the index and the centre-of-gravity envelope; and a cargo item on the hold floor with its floor load and running load.':'Flyets masser som stablede stolper mot strukturgrensene; flyet sett fra siden med lasten, tyngdepunktet og kraften på halen; trimarket med indeksen og tyngdepunktskonvolutten; og en kolli på lasteromsgulvet med gulvbelastning og løpende last.'});
LAB.tx({lead:'Hvor mye kan flyet bære i dag, og hvor kan lasten ligge? Bygg massene opp fra tomt fly til landingsmasse, finn grensen som bestemmer lasten, og flytt så passasjerer, frakt og drivstoff og se tyngdepunktet vandre. Avslutt på trimarket og i lasterommet.'});
function texts(){
  el('kin').textContent=L(t2('The ideas behind mass and balance, from the mass ladder to the hold floor.','Ideene bak masse og balanse, fra massestigen til lasteromsgulvet.'));
  el('xLead').textContent=L(t2('Start in How it connects: it shows the whole method on one picture. Change one load and follow it through all three steps: its arm, its moment in the sums, and where the point lands on the envelope. The other views go deeper: Masses for the limits, Balance for the forces, Trim sheet for the index, Cargo hold for the floor.','Start i Slik henger det sammen: den viser hele metoden i ett bilde. Endre én last og følg den gjennom alle tre stegene: armen, momentet i summene, og hvor punktet havner i konvolutten. De andre visningene går dypere: Masser for grensene, Balanse for kreftene, Trimark for indeksen, Lasterom for gulvet.'));
  el('tryLead').textContent=L(t2('Work it out first, then check. "Check it in the model" shows you why.','Regn det ut først, og sjekk. «Sjekk i modellen» viser deg hvorfor.'));
  el('foot').innerHTML=L(t2('<b>Model and limitations.</b> Teaching model, not for flight or for load planning. One generic aircraft the size of an A320 with rounded, illustrative values (DOM 42 500 kg, MZFM 61 000 kg, MTOM 78 000 kg, MLM 64 500 kg, 180 seats in three zones, three holds, wing and centre tanks). None of it is flight manual, weight and balance manual or load sheet data for a real aircraft. The CG envelope, the index formula, the trim scale, the fuel arms and the floor limits (730 kg/m², 1 100 kg/m) are simplified. The tail force is a balance of two forces about a fixed centre of lift with a fixed neutral point; it shows the direction and rough size of the effect only. Standard masses, weighing intervals and documentation follow EASA Air Operations (Regulation (EU) No 965/2012, CAT.POL.MAB.100 and CAT.POL.MAB.105 with AMC and GM). The topics follow the EASA syllabus for subject 031, Mass and balance.',
   '<b>Modell og begrensninger.</b> Undervisningsmodell, ikke for flyging eller lasteplanlegging. Ett generisk fly på størrelse med A320 med avrundede, illustrative verdier (DOM 42 500 kg, MZFM 61 000 kg, MTOM 78 000 kg, MLM 64 500 kg, 180 seter i tre soner, tre lasterom, vinge- og sentertanker). Ingenting er data fra flygehåndbok, vekt- og balansehåndbok eller lasteark for et virkelig fly. CG-konvolutten, indeksformelen, trimskalaen, drivstoffarmene og gulvgrensene (730 kg/m², 1 100 kg/m) er forenklet. Kraften på halen er en balanse mellom to krefter om et fast løftsenter med et fast nøytralpunkt; den viser bare retningen og omtrentlig størrelse på effekten. Standardmasser, veieintervaller og dokumentasjon følger EASA Air Operations (forordning (EU) nr. 965/2012, CAT.POL.MAB.100 og CAT.POL.MAB.105 med AMC og GM). Temaene følger EASAs pensum for fag 031, masse og balanse.'));
  el('ddH').textContent=L(t2('Deep dive','Dypdykk')); }
function all(){ texts(); drawTabs(); drawPre(); buildCtl(); drawTask(); drawDD(); drawTake(); upd(); }
LAB.onLang(all);
document.addEventListener('labdepth',all);
LAB.start('mb');
setMode('link'); all();
/* for the subject map (mbmap.js): the current load, and a way to open a view */
window.MBLAB={get S(){ return S; },view(m){ setMode(m); const t=el('mbVp'); if(t) t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); }};
/* Reset (the shell's button in the viewport bar): starting values, same view */
const keepS=LAB.keep(S);
LAB.reset(()=>{ const m=S.mode; keepS(); S.mode=m; setMode(m); all(); });
/* the folds with live numbers follow the model */
const _upd=upd; upd=function(){ _upd(); ddLater(); };
/* old anchors from the previous page */
const HM={'#masses':'mass','#cg':'bal','#loadsheet':'env'};
if(HM[location.hash]){ setMode(HM[location.hash]); requestAnimationFrame(()=>el('mbVp').scrollIntoView({block:'start'})); }
/* a search result that points at a deep-dive fold */
if(/^#dd-[a-z]+$/.test(location.hash)){ if(depth()==='short') LAB.setDepth('deep'); requestAnimationFrame(()=>{ const d=el(location.hash.slice(1)); if(d){ d.open=true; d.scrollIntoView({block:'center'}); } }); }
})();
