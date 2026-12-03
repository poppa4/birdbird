/* NORDAP – fp.js: the Climb, cruise and fuel planning lab (flightplanning.html).
   One dark figure, three modes: Climb (drag and thrust available against airspeed: Vx at the biggest gap, Vy at the
   biggest gap × speed), Cruise (fuel flow against true airspeed: best range at the tangent from the origin, or from
   the wind point; best endurance at the lowest fuel flow) and Fuel (the EASA fuel scheme as a stack against the tank,
   with the flight drawn above it). Light single, turboprop and jet. All maths in fpcore.js (FPC). */
(function(){
'use strict';
const {L,el,nf}=LAB, F=FPC, t2=(en,no)=>({en,no});
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const MONO='"IBM Plex Mono", ui-monospace, monospace', SANS='"Public Sans", system-ui, sans-serif';
const C={drag:'#7FCBE8',thr:'#F0B440',ok:'#71CC93',red:'#EC5A47',txt:'#EEF2F5',mut:'#8E99A4',dim:'#5E6D7C',grid:'rgba(200,215,225,.10)',vx:'#C9B6F2',vy:'#71CC93'};
const FC={taxi:'#8E99A4',trip:'#7FCBE8',cont:'#5FA8C8',altn:'#C9B6F2',frf:'#EC5A47',add:'#F08A5A',extra:'#F0B440',disc:'#71CC93'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const depth=()=>document.body.classList.contains('depth-short')?'short':document.body.classList.contains('depth-instructor')?'instructor':'deep';
const deepOn=()=>depth()!=='short';
const sg=v=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),0);

/* ---------------- state ---------------- */
const TN={sep:t2('Light single · piston','Lett enmotors · stempel'),tp:t2('Turboprop twin','Turboprop tomotors'),jet:t2('Jet twin','Jet tomotors')};
const DEF={sep:{hc:2000,h:4000,hMax:16000,dist:150,altDist:40,dMax:600},tp:{hc:8000,h:17000,hMax:25000,dist:300,altDist:100,dMax:1200},jet:{hc:10000,h:35000,hMax:41000,dist:800,altDist:150,dMax:3000}};
const S={mode:'climb',type:'jet',m:F.AC.jet.m,h:35000,wind:0,ci:0,rules:'cat',ncoFlt:'day',dist:800,fwind:0,alt:'one',altDist:150,cont:'5',extra:0,disc:0};
const AC=()=>F.AC[S.type];
const isSep=()=>S.type==='sep';
/* fuel display: litres for the piston (AVGAS 0.72 kg/l), kg for turbines */
const fu=kg=>isSep()?nf(Math.round(kg/AC().dens),0)+' L':nf(Math.round(kg/10)*10,0)+' kg';
const massF=v=>S.type==='sep'?nf(v,0)+' kg':nf(v/1000,1)+' t';
const hm=h=>{ const m=Math.round(h*60); return Math.floor(m/60)+':'+String(m%60).padStart(2,'0'); };
const plan=()=>F.fuelPlan({type:S.type,rules:isSep()?S.rules:'cat',ncoFlt:S.ncoFlt,dist:S.dist,wind:S.fwind,alt:S.alt,altDist:S.altDist,cont:S.cont,extra:S.extra,disc:S.disc});

/* ---------------- canvas helpers ---------------- */
const cv=el('fpv'); const ST=LAB.fit(cv,()=>draw(),2);
let FS=1;
function font(sz,wt,f){ return `${wt||500} ${Math.round(sz*FS*10)/10}px ${f||MONO}`; }
function txt(g,s,x,y,col,al,sz,wt,f){ g.font=font(sz||11,wt,f); g.fillStyle=col||C.txt; g.textAlign=al||'left'; g.textBaseline='alphabetic'; g.fillText(s,x,y); g.textAlign='left'; }
function line(g,x1,y1,x2,y2,col,w,dash){ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.setLineDash([]); }
function poly(g,pts,col,w,dash){ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); g.stroke(); g.setLineDash([]); }
function dot(g,x,y,r,fill,stroke,w){ g.beginPath(); g.arc(x,y,r,0,Math.PI*2); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=w||1.5; g.stroke(); } }
function tw(g,s,sz,wt,f){ g.font=font(sz,wt,f); return g.measureText(s).width; }
function tag(g,s,x,y,col,al,sz){ const w=tw(g,s,sz||10.5,600,SANS)+10, h=(sz||10.5)*FS+7; let bx=al==='right'?x-w:al==='center'?x-w/2:x; bx=clamp(bx,2,ST.w-w-2);
  g.fillStyle='rgba(10,14,18,.82)'; g.beginPath(); g.roundRect?g.roundRect(bx,y-h/2,w,h,3):g.rect(bx,y-h/2,w,h); g.fill(); txt(g,s,bx+5,y+(sz||10.5)*FS*0.36,col,'left',sz||10.5,600,SANS); }
function axes(g,b,xr,yr,xl,yl,xs,ys){ const [x0,y0,w,h]=b, X=v=>x0+(v-xr[0])/(xr[1]-xr[0])*w, Y=v=>y0+h-(v-yr[0])/(yr[1]-yr[0])*h;
  for(let v=Math.ceil(yr[0]/ys)*ys;v<=yr[1]+1e-9;v+=ys){ line(g,x0,Y(v),x0+w,Y(v),C.grid,1); txt(g,nf(v,0),x0-6,Y(v)+4,C.dim,'right',9.5); }
  for(let v=Math.ceil(xr[0]/xs)*xs;v<=xr[1]+1e-9;v+=xs) txt(g,nf(v+0,0).replace(/^[−-]0$/,'0'),X(v),y0+h+15,C.dim,'center',9.5);
  line(g,x0,y0+h,x0+w,y0+h,'rgba(214,226,236,.35)',1); line(g,x0,y0,x0,y0+h,'rgba(214,226,236,.35)',1);
  txt(g,xl,x0+w,y0+h+(ST.w<640?28:30),C.dim,'right',9.5,500,SANS); txt(g,yl,x0+4,y0-8,C.dim,'left',9.5,500,SANS); return {X,Y}; }

/* ---------------- the figure ---------------- */
function draw(){ if(!ST.w) return; const g=ST.ctx, W=ST.w, H=ST.h; g.setTransform(ST.dpr,0,0,ST.dpr,0,0); g.clearRect(0,0,W,H);
  FS=depth()==='instructor'?1.12:W<520?0.88:1;
  const chip=el('chip'); let top=12; if(chip&&getComputedStyle(chip).position==='absolute'&&chip.offsetHeight) top=chip.offsetTop+chip.offsetHeight+14;
  const end=S.mode==='climb'?drawClimb(g,W,top):S.mode==='cruise'?drawCruise(g,W,top):drawFuel(g,W,top);
  const want=Math.round(end+10); if(Math.abs(want-H)>3) cv.style.height=want+'px'; }

/* climb: drag and thrust against IAS; the gap is the excess thrust */
/* the departure above the chart (Dec 2026 review: Vx and Vy shown as two aircraft, not only as a graph): both lift off together;
   the obstacle stands where only the steeper Vx path clears it, and after the same time the Vy aircraft is higher */
const CLB={t0:0};
function climbScene(g,W,top,c){ const ph=W<640, sh=clamp(W*0.26,170,250), y0=top+4, gy=y0+sh-26, x0=W*0.1, T=60;
  const rm=matchMedia('(prefers-reduced-motion:reduce)').matches; if(!CLB.t0) CLB.t0=performance.now();
  const cyc=(T/6+3)*1000, tt=rm?T:Math.min(T,((performance.now()-CLB.t0)%cyc)/1000*6);
  const pos=(p,t)=>[p.tas*0.5144*t, p.roc/60*t*0.3048];
  const D=Math.max(pos(c.vy,T)[0],pos(c.vx,T)[0]), Hm=Math.max(pos(c.vy,T)[1],pos(c.vx,T)[1],10), xs=(W*0.82)/D;
  const k=Math.max(1,Math.min(Math.round((sh-70)/Hm/xs),Math.floor(Math.tan(32*Math.PI/180)/Math.max(c.vx.grad,c.vy.grad,0.01))));
  const X=d=>x0+d*xs, Y=h=>gy-h*xs*k;
  const sky=g.createLinearGradient(0,y0,0,gy); sky.addColorStop(0,'#0E1C2B'); sky.addColorStop(1,'#1D3346'); g.fillStyle=sky; g.fillRect(0,y0,W,gy-y0);
  g.fillStyle='#17241B'; g.fillRect(0,gy,W,y0+sh-gy); g.fillStyle='#3A444D'; g.fillRect(W*0.02,gy-2,x0-W*0.02,5);
  txt(g,L(t2('runway','rullebane')),(W*0.02+x0)/2,gy+15,C.dim,'center',9.5,500,SANS);
  const dO=D*0.34, hx=dO*Math.tan(Math.asin(c.vx.grad)), hy=dO*Math.tan(Math.asin(Math.max(0,c.vy.grad))), hO=Math.max(5,hy+(hx-hy)*0.5);
  g.fillStyle='#2B3A30'; g.beginPath(); g.moveTo(X(dO)-60,gy); g.quadraticCurveTo(X(dO)-16,Y(hO*0.55),X(dO),Y(hO*0.62)); g.quadraticCurveTo(X(dO)+20,Y(hO*0.5),X(dO)+70,gy); g.closePath(); g.fill();
  line(g,X(dO),Y(hO*0.62),X(dO),Y(hO),'#AEB9C3',2); g.fillStyle=C.red; g.beginPath(); g.arc(X(dO),Y(hO),3.5,0,7); g.fill();
  txt(g,L(t2('obstacle','hindring')),X(dO)-8,Y(hO)-2,C.txt,'right',10,600,SANS);
  const fly=(p,col,lab,below)=>{ const e=pos(p,T), q=pos(p,tt); line(g,X(0),Y(0),X(e[0]),Y(e[1]),col+'55',1.4,[5,5]); line(g,X(0),Y(0),X(q[0]),Y(q[1]),col,2.6);
    const a=Math.atan2(Y(0)-Y(e[1]),X(e[0])-X(0)), cx=X(q[0]), cy=Y(q[1]), s=ph?26:34; g.save(); g.translate(cx,cy); g.rotate(-a);
    g.fillStyle='#C7D0D8'; g.beginPath(); g.moveTo(s*0.5,0); g.lineTo(s*0.3,-s*0.07); g.lineTo(-s*0.38,-s*0.07); g.lineTo(-s*0.5,-s*0.26); g.lineTo(-s*0.54,-s*0.26); g.lineTo(-s*0.5,0); g.lineTo(-s*0.4,s*0.05); g.lineTo(s*0.32,s*0.06); g.closePath(); g.fill(); g.restore();
    tag(g,lab,cx,cy+(below?22:-24),col,'center',10.5); };
  fly(c.vx,C.vx,'Vx '+Math.round(c.vx.eas)+' kt',true); fly(c.vy,C.vy,'Vy '+Math.round(c.vy.eas)+' kt',false);
  tag(g,L(t2('after ','etter '))+Math.round(tt)+' s',W-10,y0+16,C.txt,'right',10.5);
  txt(g,L(t2('heights drawn ×','høyder tegnet ×'))+k,W-12,gy+15,C.dim,'right',9.5,500,SANS);
  if(pos(c.vx,tt)[0]>=dO) tag(g,L(t2('over the obstacle: Vx is higher','over hindringen: Vx er høyere')),X(dO)+12,Math.min(gy-10,Math.max(Y(hx),Y(hO))+26),C.vx,'left',10.5);
  if(tt>=T-0.01) tag(g,L(t2('after the same time: Vy is higher','etter samme tid: Vy er høyere')),W-10,y0+40,C.vy,'right',10.5);
  if(!rm&&S.mode==='climb'&&!ST._raf) ST._raf=requestAnimationFrame(()=>{ ST._raf=0; if(S.mode==='climb') draw(); });
  return y0+sh; }
function drawClimb(g,W,top){ const ph=W<640, ac=AC(), c=F.climbSpeeds(ac,S.m,S.h), pts=c.pts.filter(p=>p.eas>=ac.vmin*0.9);
  if(c.vx.grad>0) top=climbScene(g,W,top,c)+(ph?22:26);
  const ch=clamp(W*0.36,230,380), b=[ph?44:58,top+(ph?28:30),W-(ph?58:72),ch];
  const kN=v=>v/1000, ymax=Math.max(...pts.map(p=>Math.max(p.T,p.D)))/1000*1.12;
  const ys=ymax>200?50:ymax>40?10:ymax>8?2:0.5, xs=ac.vmax>300?50:ac.vmax>200?25:10;
  const {X,Y}=axes(g,b,[pts[0].eas,pts[pts.length-1].eas],[0,ymax],L(t2('indicated airspeed (kt)','indikert fart (kt)')),L(t2('force (kN)','kraft (kN)')),xs,ys);
  /* excess thrust, shaded */
  g.fillStyle='rgba(113,204,147,.16)'; g.beginPath(); let st=false; const ex=pts.filter(p=>p.T>p.D);
  ex.forEach((p,i)=>{ const x=X(p.eas), y=Y(kN(p.T)); i?g.lineTo(x,y):g.moveTo(x,y); st=true; }); for(let i=ex.length-1;i>=0;i--) g.lineTo(X(ex[i].eas),Y(kN(ex[i].D))); if(st){ g.closePath(); g.fill(); }
  poly(g,pts.map(p=>[X(p.eas),Y(kN(p.D))]),C.drag,2.6); poly(g,pts.map(p=>[X(p.eas),Y(kN(p.T))]),C.thr,2.6);
  const lp=pts[Math.floor(pts.length*0.72)]; tag(g,L(t2('drag (thrust needed)','motstand (skyvekraft som trengs)')),X(lp.eas),Y(kN(lp.D))+18,C.drag,'center');
  const tp=pts[Math.floor(pts.length*0.86)]; tag(g,L(t2('thrust available','tilgjengelig skyvekraft')),X(tp.eas),Y(kN(tp.T))-16,C.thr,'center');
  if(c.vx.grad>0){ /* Vx: biggest gap */ const x=X(c.vx.eas); line(g,x,Y(kN(c.vx.T)),x,Y(kN(c.vx.D)),C.vx,3); line(g,x,Y(kN(c.vx.D)),x,b[1]+b[3],C.vx,1,[3,3]);
    const x2=X(c.vy.eas); line(g,x2,Y(kN(c.vy.T)),x2,Y(kN(c.vy.D)),C.vy,3); line(g,x2,Y(kN(c.vy.D)),x2,b[1]+b[3],C.vy,1,[3,3]);
    const close=Math.abs(x2-x)<70, yl=b[1]+b[3]-12;
    tag(g,'Vx '+Math.round(c.vx.eas),x-(close?4:0),yl,C.vx,close?'right':'center'); tag(g,'Vy '+Math.round(c.vy.eas),x2+(close?4:0),yl,C.vy,close?'left':'center');
    if(!ph){ const lt=L(t2('biggest gap: steepest climb','størst gap: brattest stigning')), lw=tw(g,lt,10,600,SANS)+18, rgt=x-lw<b[0]+4; tag(g,lt,rgt?x+8:x-8,Y((kN(c.vx.T)+kN(c.vx.D))/2)+(rgt&&close?18:0),C.vx,rgt?'left':'right',10); }
    if(!ph) tag(g,L(t2('gap × speed: fastest climb','gap × fart: raskest stigning')),x2+8,Y((kN(c.vy.T)+kN(c.vy.D))/2)-(close?18:0),C.vy,'left',10); }
  else tag(g,L(t2('No gap: this is the ceiling','Ingen gap: dette er taket')),b[0]+b[2]/2,b[1]+b[3]/2,C.red,'center',12);
  return b[1]+b[3]+(ph?34:38); }

/* cruise: fuel flow against TAS; best range at the tangent from the wind point, best endurance at the bottom */
function drawCruise(g,W,top){ const ph=W<640, ac=AC(), c=F.cruise(ac,S.m,S.h,S.wind), pts=c.pts.filter(p=>p.eas>=ac.vmin*0.9);
  const ch=clamp(W*0.42,260,440), b=[ph?50:64,top+(ph?28:30),W-(ph?62:80),ch];
  const ffMax=Math.max(...pts.map(p=>p.ff)), tasMax=pts[pts.length-1].tas, x0v=Math.min(0,-S.wind)-(S.wind<0?0:0);
  const xmin=Math.min(0,-S.wind*1.0)-(S.wind>0?S.wind*0.1:0), xs=tasMax>300?100:tasMax>150?50:20, ys=ffMax>2000?1000:ffMax>500?200:ffMax>60?20:5;
  const {X,Y}=axes(g,b,[Math.min(xmin,0),tasMax],[0,ffMax*1.1],L(t2('true airspeed (kt)','sann fart (kt)')),L(t2(isSep()?'fuel flow (kg/h)':'fuel flow (kg/h)','drivstofforbruk (kg/t)')),xs,ys);
  void x0v;
  /* the tangent from the wind point: speed over the ground per fuel is the slope */
  const wx=-S.wind, r=c.range, e=c.endur, k=r.ff/(r.tas-wx);
  poly(g,[[X(wx),Y(0)],[X(Math.min(tasMax,r.tas+(tasMax-r.tas)*0.6)),Y(k*(Math.min(tasMax,r.tas+(tasMax-r.tas)*0.6)-wx))]],'rgba(240,180,64,.8)',1.6,[6,4]);
  poly(g,pts.map(p=>[X(p.tas),Y(p.ff)]),C.drag,2.6);
  dot(g,X(wx),Y(0),4.5,'#0c1217',C.thr,2);
  if(S.wind) tag(g,L(S.wind<0?t2(`headwind ${-S.wind} kt`,`motvind ${-S.wind} kt`):t2(`tailwind ${S.wind} kt`,`medvind ${S.wind} kt`)),X(wx),Y(0)-14,C.thr,S.wind<0?'left':'right',10);
  else tag(g,L(t2('origin','origo')),X(0)+4,Y(0)-14,C.mut,'left',10);
  dot(g,X(r.tas),Y(r.ff),6,C.thr); dot(g,X(e.tas),Y(e.ff),6,C.ok);
  const vmdT=F.tasOf(F.vmd(ac,S.m),S.h); if(vmdT<tasMax){ line(g,X(vmdT),b[1]+b[3],X(vmdT),b[1]+b[3]-8,'#AEB8C1',2); txt(g,'Vmd',X(vmdT),b[1]+b[3]-12,'#AEB8C1','center',9.5,700); }
  tag(g,L(t2(`best range ${Math.round(r.eas)} kt IAS`,`beste rekkevidde ${Math.round(r.eas)} kt IAS`)),X(r.tas)-10,Y(r.ff)-18,C.thr,'right');
  tag(g,L(t2(`best endurance ${Math.round(e.eas)} kt IAS`,`beste flytid ${Math.round(e.eas)} kt IAS`)),X(e.tas),Y(e.ff)+20,C.ok,'center');
  if(deepOn()&&c.lrc&&c.lrc.tas>r.tas+2){ dot(g,X(c.lrc.tas),Y(c.lrc.ff),4,null,'#F4F7F9',1.5); if(!ph) txt(g,'LRC',X(c.lrc.tas)+7,Y(c.lrc.ff)+4,'#F4F7F9','left',9.5,700); }
  const ci=deepOn()&&!isSep()&&S.ci>0?F.econ(ac,S.m,S.h,S.wind,S.ci):null; if(ci){ dot(g,X(ci.tas),Y(ci.ff),4,null,C.vx,1.8); if(!ph) txt(g,'ECON CI '+S.ci,X(ci.tas)+7,Y(ci.ff)-6,C.vx,'left',9.5,700); }
  return b[1]+b[3]+(ph?34:38); }

/* fuel: the flight drawn as a line, and the stack */
const PARTS=[['taxi',t2('Taxi','Taksing')],['trip',t2('Trip','Tur')],['cont',t2('Contingency','Uforutsett')],['altn',t2('Alternate','Alternativ')],['frf',t2('Final reserve','Endelig reserve')],['add',t2('Additional','Tillegg')],['extra',t2('Extra','Ekstra')],['disc',t2('Discretionary','Skjønn')]];
function drawFuel(g,W,top){ const ph=W<640, P=plan(), ac=AC();
  /* the flight, from the side */
  const L0=ph?16:24, R0=ph?16:24, fy=top+(ph?70:84), x1=W-R0, wd=x1-L0;
  const tripW=wd*(S.alt==='one'?0.66:0.82), xD=L0+wd*0.08, xA=xD+tripW, xAl=Math.min(x1-30,xA+wd*(S.alt==='one'?0.24:0));
  const crz=fy-(ph?44:52);
  line(g,L0,fy,x1,fy,'#5F8A69',1.2);
  /* taxi */ line(g,L0,fy,xD,fy,FC.taxi,4);
  /* trip: climb, cruise, descent */ poly(g,[[xD,fy],[xD+tripW*0.14,crz],[xA-tripW*0.16,crz],[xA,fy]],FC.trip,3);
  /* contingency: a dashed extra along the cruise */ poly(g,[[xA-tripW*0.16,crz+5],[xA-tripW*0.16+tripW*0.1,crz+5]],FC.cont,3,[4,3]);
  if(S.alt==='one'){ /* missed approach and diversion */ poly(g,[[xA,fy],[xA+(xAl-xA)*0.25,fy-(ph?26:30)],[xAl-(xAl-xA)*0.25,fy-(ph?26:30)],[xAl,fy]],FC.altn,3); }
  /* final reserve: a holding pattern above the last aerodrome, 1 500 ft */
  const hx=(S.alt==='one'?xAl:xA)+(ph?22:30), hy=fy-(ph?26:30); g.strokeStyle=FC.frf; g.lineWidth=2.4; g.beginPath(); g.ellipse(hx-(ph?20:26),hy,(ph?14:18),(ph?6:7),0,0,Math.PI*2); g.stroke();
  if(P.add>0){ g.strokeStyle=FC.add; g.beginPath(); g.ellipse(xA-(ph?20:26),hy-(ph?16:18),(ph?14:18),(ph?6:7),0,0,Math.PI*2); g.stroke(); }
  const ad=(x,s)=>{ g.fillStyle='#E6ECF0'; g.fillRect(x-7,fy-1,14,3); txt(g,s,x,fy+15,C.mut,'center',10,700); };
  ad(L0+6,'DEP'); ad(xA,'DEST'); if(S.alt==='one') ad(xAl,'ALTN');
  txt(g,L(t2(`${nf(S.dist,0)} NM · ${hm(P.time)}`,`${nf(S.dist,0)} NM · ${hm(P.time)}`)),(xD+xA)/2,crz-8,FC.trip,'center',10,600);
  txt(g,ph?frfMin(P)+' min':L(t2(`final reserve: hold ${frfMin(P)} min`,`endelig reserve: vent ${frfMin(P)} min`)),Math.min(W-R0,hx+30),hy-(ph?12:14)-(P.add>0&&S.alt!=='one'?18:0),FC.frf,'right',9.5,600);
  /* the stack: horizontal, against the tank */
  let y=fy+(ph?40:48); const bh=ph?30:38, tank=P.tank, Xs=v=>L0+v/Math.max(tank,P.block)*wd*0.98;
  txt(g,L(t2('BLOCK FUEL','BLOKKDRIVSTOFF'))+' '+fu(P.block)+(P.fits?'':L(t2(' · does not fit in the tanks',' · får ikke plass i tankene'))),L0,y-8,P.fits?'#AEB8C1':C.red,'left',10.5,700);
  g.strokeStyle='rgba(238,242,245,.35)'; g.lineWidth=1; g.setLineDash([4,3]); g.strokeRect(L0+0.5,y-3.5,Xs(tank)-L0,bh+7); g.setLineDash([]);
  txt(g,L(t2('tanks ','tanker '))+fu(tank),Xs(tank)-4,y+bh+18,C.dim,'right',9.5);
  let acc=0; const segs=[]; for(const [k] of PARTS){ const v=P[k]; if(!(v>0)) continue; const xa=Xs(acc), xb=Xs(acc+v); g.fillStyle=FC[k]; g.fillRect(xa,y,Math.max(1,xb-xa-1),bh); segs.push([k,xa,xb,v]); acc+=v; }
  /* labels under the stack, staggered so they never overlap */
  let ly=y+bh+(ph?14:16); const rows=[[],[],[]];
  segs.forEach(([k,xa,xb,v])=>{ const nm=L(PARTS.find(p=>p[0]===k)[1]), s1=nm, s2=fu(v), w=Math.max(tw(g,s1,10,600,SANS),tw(g,s2,10,500))+10, cx=(xa+xb)/2;
    let r=0; while(r<2&&rows[r].some(([a,b2])=>!(cx+w/2<a||cx-w/2>b2))) r++; rows[r].push([cx-w/2,cx+w/2]);
    const yy=ly+r*(ph?28:30); line(g,cx,y+bh,cx,yy-10,FC[k],1); const al=cx-w/2<L0?'left':cx+w/2>W-4?'right':'center', xx=al==='left'?L0:al==='right'?W-4:cx;
    txt(g,s1,xx,yy,FC[k],al,10,600,SANS); txt(g,s2,xx,yy+12,C.mut,al,9.5); });
  const used=rows.filter(r=>r.length).length; y=ly+used*(ph?28:30)+6;
  /* planned at landing */
  txt(g,L(t2(`Planned at landing at the destination: ${fu(P.landing)} (everything but taxi and trip)`,`Planlagt ved landing på destinasjonen: ${fu(P.landing)} (alt unntatt taxe og tur)`)),L0,y,C.mut,'left',ph?9.5:10.5,500,SANS);
  return y+6; }
const frfMin=P=>Math.round(P.frf/AC().hold*60);

/* ---------------- readout chip, legend, "what you're seeing" ---------------- */
const ch=(i,b,cls)=>`<span><i>${i}</i><b${cls?` class="${cls}"`:''}>${b}</b></span>`;
function readout(){ const ac=AC(); let h='';
  if(S.mode==='climb'){ const c=F.climbSpeeds(ac,S.m,S.h); h=ch('Vx',Math.round(c.vx.eas)+' kt · '+nf(c.vx.grad*100,1)+' %')+ch('Vy',Math.round(c.vy.eas)+' kt · '+nf(Math.max(0,Math.round(c.vy.roc/10)*10),0)+' ft/min')+ch(L(t2('Altitude','Høyde')),nf(S.h,0)+' ft')+(deepOn()?ch(L(t2('Ceiling (100 ft/min)','Tak (100 ft/min)')),nf(F.ceilings(ac,S.m).svc,0)+' ft'):''); }
  else if(S.mode==='cruise'){ const c=F.cruise(ac,S.m,S.h,S.wind); h=ch(L(t2('Best range','Beste rekkevidde')),Math.round(c.range.eas)+' kt IAS · '+Math.round(c.range.tas)+' TAS','a')+ch(L(t2('Fuel per 100 NM (ground)','Drivstoff per 100 NM (bakke)')),fu(100/c.range.sr))+ch(L(t2('Best endurance','Beste flytid')),Math.round(c.endur.eas)+' kt · '+fu(c.endur.ff)+'/h','g')+ch(L(t2('Wind','Vind')),S.wind?sg(S.wind)+' kt':'0'); }
  else { const P=plan(); h=ch(L(t2('Trip','Tur')),fu(P.trip)+' · '+hm(P.time))+ch(L(t2('Final reserve','Endelig reserve')),fu(P.frf)+' · '+frfMin(P)+' min','r')+ch(L(t2('Minimum block','Minste blokk')),fu(P.min))+ch(L(t2('Block / tanks','Blokk / tanker')),fu(P.block)+' / '+fu(P.tank),P.fits?'g':'r'); }
  el('chip').innerHTML=h; const v=VIEWS.find(v=>v[0]===S.mode); el('xsv').textContent=v?L(v[1]):''; }
function legend(){ const lg=(c,t,k)=>`<span><i class="${k||''}" style="--c:${c}"></i>${L(t)}</span>`; let s='';
  if(S.mode==='climb') s=lg(C.drag,t2('drag','motstand'),'ln')+lg(C.thr,t2('thrust available','tilgjengelig skyvekraft'),'ln')+lg('rgba(113,204,147,.5)',t2('excess thrust','overskuddsskyvekraft'));
  else if(S.mode==='cruise') s=lg(C.drag,t2('fuel flow, level flight','drivstofforbruk, planflyging'),'ln')+lg(C.thr,t2('tangent: most miles per kg','tangent: flest mil per kg'),'ln')+lg(C.ok,t2('lowest fuel flow','lavest forbruk'));
  else s=PARTS.filter(([k])=>plan()[k]>0).map(([k,t])=>lg(FC[k],t)).join('');
  el('vleg').innerHTML=s; }
function see(){ const ac=AC(); let t;
  if(S.mode==='climb'){ const c=F.climbSpeeds(ac,S.m,S.h);
    t= c.vx.grad<=0?t2('<b>No excess thrust left:</b> the aircraft cannot climb any higher at this mass. That is the absolute ceiling; the service ceiling is where only 100 ft/min is left.','<b>Ingen overskuddsskyvekraft igjen:</b> flyet kan ikke stige høyere med denne massen. Det er det absolutte taket; tjenestetaket er der bare 100 ft/min er igjen.')
     : ac.prop?t2('<b>Propeller:</b> thrust falls as speed rises, so the biggest gap (Vx) comes at a low speed, and Vy is not much faster. Climb higher and watch the gap close and Vx and Vy meet.','<b>Propell:</b> skyvekraften faller når farten øker, så det største gapet (Vx) kommer ved lav fart, og Vy er ikke mye raskere. Stig høyere og se gapet lukke seg og Vx og Vy møtes.')
     : t2('<b>Jet:</b> thrust hardly changes with speed, so the biggest gap is near the minimum-drag speed (Vx), while Vy, where gap × speed is largest, is much faster. That is why jets climb fast in speed.','<b>Jet:</b> skyvekraften endres lite med farten, så det største gapet er nær farten for minst motstand (Vx), mens Vy, der gap × fart er størst, er mye raskere. Derfor stiger jetfly med høy fart.'); }
  else if(S.mode==='cruise'){ const c=F.cruise(ac,S.m,S.h,S.wind);
    t= S.wind<0?t2(`<b>Headwind:</b> the tangent now starts ${-S.wind} kt to the right, and best range moves to a higher speed (${Math.round(c.range.eas)} kt IAS). Into wind, fly a little faster.`,`<b>Motvind:</b> tangenten starter nå ${-S.wind} kt til høyre, og beste rekkevidde flytter seg til høyere fart (${Math.round(c.range.eas)} kt IAS). Mot vinden flyr du litt fortere.`)
     : S.wind>0?t2('<b>Tailwind:</b> the tangent starts to the left, so best range moves to a slightly lower speed: let the wind do the work.','<b>Medvind:</b> tangenten starter til venstre, så beste rekkevidde flytter seg til litt lavere fart: la vinden gjøre jobben.')
     : ac.prop?t2('<b>Propeller:</b> fuel flow follows power. Best range is the tangent from the origin, at about the minimum-drag speed Vmd; best endurance (lowest fuel flow) is slower still, about 0.76 Vmd.','<b>Propell:</b> forbruket følger effekten. Beste rekkevidde er tangenten fra origo, omtrent ved farten for minst motstand Vmd; beste flytid (lavest forbruk) er enda saktere, rundt 0,76 Vmd.')
     : t2('<b>Jet:</b> fuel flow follows thrust, which equals drag. Best endurance is at the bottom, at Vmd; best range, the tangent from the origin, is faster, about 1.32 Vmd (lower at high Mach). Climb higher and the fuel per mile falls: jets belong high.','<b>Jet:</b> forbruket følger skyvekraften, som er lik motstanden. Beste flytid er i bunnen, ved Vmd; beste rekkevidde, tangenten fra origo, er raskere, rundt 1,32 Vmd (lavere ved høyt mach). Stig høyere og drivstoffet per mil faller: jetfly hører hjemme høyt oppe.'); }
  else { const P=plan(); t= !P.fits?t2('<b>Does not fit.</b> The required fuel is more than the tanks hold: plan a nearer alternate, a fuel stop, or less extra.','<b>Får ikke plass.</b> Påkrevd drivstoff er mer enn tankene rommer: planlegg et nærmere alternativ, en mellomlanding, eller mindre ekstra.')
     : t2(`<b>Every part has a job.</b> Taxi is burnt before take-off, trip gets you to the destination, contingency covers the unexpected, alternate takes you on after a missed approach, and the final reserve (${frfMin(P)} min) is meant to be still in the tanks when you land.`,`<b>Hver del har en jobb.</b> Taksedrivstoffet brennes før avgang, tur tar deg til destinasjonen, uforutsett dekker det uventede, alternativ tar deg videre etter en avbrutt innflyging, og endelig reserve (${frfMin(P)} min) skal fortsatt være i tankene når du lander.`); }
  el('xsee').innerHTML=L(t); }
function advRo(){ const P=plan(), ro=(k,v)=>`<div class="rrow"><span>${L(k)}</span><b>${v}</b></div>`;
  el('advRo').innerHTML=[[t2('5 % of trip','5 % av tur'),fu(0.05*P.trip)],[t2('5 min holding','5 min venting'),fu(AC().hold*5/60)],[t2('Contingency used','Uforutsett brukt'),fu(P.cont)]].map(([k,v])=>ro(k,v)).join('');
  const ac=AC(); if(S.mode==='climb'||S.mode==='cruise'){ const c=F.ceilings(ac,S.m), o=!ac.prop?F.optAlt(ac,S.m):null;
    el('advRo2').innerHTML=ro(t2('Service ceiling (100 ft/min)','Tjenestetak (100 ft/min)'),nf(c.svc,0)+' ft')+ro(t2('Absolute ceiling','Absolutt tak'),nf(c.abs,0)+' ft')+(o?ro(t2('Optimum altitude (this mass)','Optimal høyde (denne massen)'),'FL'+Math.round(o.h/100))+ro(t2('Max altitude (300 ft/min)','Maks høyde (300 ft/min)'),'FL'+Math.round(c.r300/100)):'')+ro(t2('Fuel per 100 NM here','Drivstoff per 100 NM her'),fu(F.per100(ac,S.m,S.h))); } }

/* ---------------- modes and controls ---------------- */
const VIEWS=[['climb',t2('Climb','Stigning')],['cruise',t2('Cruise','Marsj')],['fuel',t2('Fuel','Drivstoff')]];
function drawTabs(){ el('vtabs').innerHTML=VIEWS.map(([k,t])=>`<button type="button" role="tab" data-v="${k}" class="${k===S.mode?'on':''}" aria-selected="${k===S.mode}">${L(t)}</button>`).join(''); }
el('vtabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setMode(b.dataset.v); });
function setMode(m){ if(!VIEWS.some(v=>v[0]===m)) m='climb'; if(m!==S.mode&&(m==='climb'||m==='cruise')){ S.h=m==='climb'?DEF[S.type].hc:DEF[S.type].h; if(sl.h) sl.h.set(S.h); } S.mode=m; el('xpanel').querySelectorAll('[data-pv]').forEach(d=>{ d.hidden=!d.dataset.pv.split(' ').includes(m); }); drawTabs(); drawPre(); upd(); }
LAB.add({},{'Mass':'Masse','Pressure altitude':'Trykkhøyde','Wind component (+ tail, − head)':'Vindkomponent (+ med, − mot)','Cost index (kg/min)':'Kostindeks (kg/min)','Trip distance':'Turdistanse','Wind on the trip (+ tail, − head)':'Vind på turen (+ med, − mot)','Alternate distance':'Avstand til alternativ',
 'Extra (expected delays)':'Ekstra (forventet forsinkelse)','Discretionary (commander)':'Skjønn (fartøysjef)','One alternate':'Ett alternativ','No alternate':'Uten alternativ','Isolated':'Isolert','5 % of trip':'5 % av tur','3 % with fuel ERA':'3 % med drivstoff-ERA','20 min':'20 min',
 'Commercial (Part-CAT)':'Kommersiell (Part-CAT)','Private VFR day (NCO)':'Privat VFR dag (NCO)','Private night / IFR (NCO)':'Privat natt / IFR (NCO)'});
const sl={}; let typeSeg, altSeg, contSeg, rulesSeg;
function buildCtl(){ const ac=AC(), D=DEF[S.type]; ['flCtl','trCtl','altCtl','moreCtl','ciCtl'].forEach(i=>el(i).innerHTML='');
  const add=(box,k,o)=>{ sl[k]=LAB.slider(el(box),o); };
  add('flCtl','m',{label:'Mass',min:ac.mMin,max:ac.mMax,step:S.type==='sep'?10:500,v:S.m,f:massF,on:v=>{ S.m=v; upd(); }});
  add('flCtl','h',{label:'Pressure altitude',min:0,max:D.hMax,step:500,v:S.h,f:v=>nf(v,0)+' ft',on:v=>{ S.h=v; upd(); }});
  add('flCtl','wind',{label:'Wind component (+ tail, − head)',min:S.type==='sep'?-40:-100,max:S.type==='sep'?40:100,step:5,v:S.wind,f:v=>sg(v)+' kt',on:v=>{ S.wind=v; upd(); },id:'windSl'});
  if(S.type!=='sep') add('ciCtl','ci',{label:'Cost index (kg/min)',min:0,max:S.type==='jet'?100:40,step:5,v:S.ci,f:v=>String(v),on:v=>{ S.ci=v; upd(); }});
  add('trCtl','dist',{label:'Trip distance',min:S.type==='sep'?30:100,max:D.dMax,step:S.type==='sep'?10:50,v:S.dist,f:v=>nf(v,0)+' NM',on:v=>{ S.dist=v; upd(); }});
  add('trCtl','fwind',{label:'Wind on the trip (+ tail, − head)',min:S.type==='sep'?-30:-80,max:S.type==='sep'?30:80,step:5,v:S.fwind,f:v=>sg(v)+' kt',on:v=>{ S.fwind=v; upd(); }});
  add('altCtl','ad',{label:'Alternate distance',min:10,max:S.type==='sep'?120:400,step:10,v:S.altDist,f:v=>nf(v,0)+' NM',on:v=>{ S.altDist=v; upd(); }});
  add('moreCtl','ex',{label:'Extra (expected delays)',min:0,max:60,step:5,v:S.extra,f:v=>v+' min',on:v=>{ S.extra=v; upd(); }});
  add('moreCtl','dc',{label:'Discretionary (commander)',min:0,max:S.type==='sep'?36:S.type==='tp'?800:3000,step:S.type==='sep'?3.6:50,v:S.disc,f:v=>fu(v),on:v=>{ S.disc=v; upd(); }});
  altSeg=LAB.seg(el('altSeg'),[['one','One alternate'],['none','No alternate'],['iso','Isolated']],S.alt,v=>{ S.alt=v; syncFuel(); upd(); });
  contSeg=LAB.seg(el('contSeg'),[['5','5 % of trip'],['3','3 % with fuel ERA'],['20','20 min']],S.cont,v=>{ S.cont=v; upd(); });
  rulesSeg=LAB.seg(el('rulesSeg'),[['cat','Commercial (Part-CAT)'],['nday','Private VFR day (NCO)'],['nnight','Private night / IFR (NCO)']],S.rules==='cat'?'cat':S.ncoFlt==='day'?'nday':'nnight',v=>{ S.rules=v==='cat'?'cat':'nco'; S.ncoFlt=v==='nnight'?'night':'day'; syncFuel(); upd(); });
  syncFuel(); }
function syncFuel(){ const nco=isSep()&&S.rules==='nco'; el('altSeg').style.display=nco?'none':''; el('altL').style.display=nco?'none':''; if(sl.ad) sl.ad.el.style.display=(S.alt==='one'&&!(nco&&S.ncoFlt==='day'))?'':'none'; }
function setTypeX(){}
function setType(t){ CLB.t0=0; if(!F.AC[t]) return; const D=DEF[t]; S.type=t; Object.assign(S,{m:F.AC[t].m,h:S.mode==='climb'?D.hc:D.h,dist:D.dist,altDist:D.altDist,wind:0,fwind:0,disc:0,extra:0,ci:0,rules:'cat',ncoFlt:'day'});
  ['sep','tp','jet'].forEach(x=>document.body.classList.toggle('t-'+x,x===t)); typeSeg.set(t); buildCtl(); drawPre(); upd(); }
typeSeg=LAB.seg(el('typeSeg'),Object.keys(TN).map(k=>[k,TN[k].en]),S.type,v=>setType(v));
LAB.add({},{[TN.sep.en]:TN.sep.no,[TN.tp.en]:TN.tp.no,[TN.jet.en]:TN.jet.no});

const SCN={climb:[[t2('Sea level','Havnivå'),{h:0}],[t2('Light and low','Lett og lavt'),{h:0,m:'min'}],[t2('Heavy and high','Tung og høyt'),{h:'hi',m:'max'}]],
 cruise:[[t2('Still air','Stille luft'),{wind:0}],[t2('Strong headwind','Sterk motvind'),{wind:'head'}],[t2('Strong tailwind','Sterk medvind'),{wind:'tail'}],[t2('Low level','Lav høyde'),{h:'lo'}]],
 fuel:[[t2('Standard plan','Standardplan'),{alt:'one',fwind:0,extra:0,disc:0}],[t2('Headwind day','Motvindsdag'),{fwind:'head'}],[t2('No alternate','Uten alternativ'),{alt:'none'}],[t2('Isolated island','Isolert øy'),{alt:'iso'}],[t2('Delays expected','Forventet forsinkelse'),{extra:20}]]};
function drawPre(){ el('pre').innerHTML=(SCN[S.mode]||[]).map(([t],i)=>`<button type="button" class="btn" data-s="${i}">${L(t)}</button>`).join(''); }
el('pre').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setS(SCN[S.mode][+b.dataset.s][1]); });
function setS(o){ if(!o) return; o=Object.assign({},o); const ac=AC(), D=DEF[S.type];
  if(o.type&&o.type!==S.type) setType(o.type); delete o.type; if(o.mode&&o.mode!==S.mode) setMode(o.mode); delete o.mode;
  const a2=AC(), D2=DEF[S.type]; void ac; void D;
  if(o.m==='min') o.m=a2.mMin; if(o.m==='max') o.m=a2.mMax; if(o.h==='hi') o.h=D2.hMax-(S.type==='jet'?2000:1000); if(o.h==='lo') o.h=S.type==='jet'?10000:S.type==='tp'?5000:2000;
  if(o.wind==='head') o.wind=S.type==='sep'?-30:-80; if(o.wind==='tail') o.wind=S.type==='sep'?30:80; if(o.fwind==='head') o.fwind=S.type==='sep'?-25:-60;
  Object.assign(S,o); buildCtl(); upd(); }

let raf=0;
function upd(){ readout(); legend(); advRo(); if(!raf) raf=requestAnimationFrame(()=>{ raf=0; draw(); see(); readout(); }); }

/* ---------------- Try it ---------------- */
let ti=0; const ansv={}, done={};
const goModel=()=>{ const t=el('fpVp'); if(t) t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); };
const NUM=(lab,v,tol)=>({lab,v,tol});
const TASKS=[
 {k:'vxvy',q:t2('Which speed gives the most height for the distance flown, for example to clear trees after take-off?','Hvilken fart gir mest høyde for distansen flydd, for eksempel for å klare trær etter avgang?'),pre:{type:'sep',mode:'climb',h:0},
  opts:[t2('Vx, best angle','Vx, beste vinkel'),t2('Vy, best rate','Vy, beste stigehastighet'),t2('Best range speed','Fart for beste rekkevidde'),t2('Cruise climb','Marsjstigning')],c:0,e:t2('Vx is where the gap between thrust and drag (excess thrust) is biggest: the steepest climb. Vy, where excess power is biggest, gives the most height per minute.','Vx er der gapet mellom skyvekraft og motstand (overskuddsskyvekraft) er størst: brattest stigning. Vy, der overskuddseffekten er størst, gir mest høyde per minutt.')},
 {k:'ceil',q:t2('Light single, climb mode. Raise the altitude until Vx and Vy meet and the gap closes. About what altitude is that?','Lett enmotors, stigning. Øk høyden til Vx og Vy møtes og gapet lukker seg. Omtrent hvilken høyde er det?'),ins:[NUM(t2('Altitude (ft)','Høyde (ft)'),F.ceilings(F.AC.sep,F.AC.sep.m).abs,1500)],pre:{type:'sep',mode:'climb',h:8000},
  e:t2('That is the absolute ceiling, where no excess thrust is left (about 17 000 ft for this aircraft at this mass). The service ceiling, 100 ft/min left, is a couple of thousand feet lower.','Det er det absolutte taket, der ingen overskuddsskyvekraft er igjen (rundt 17 000 ft for dette flyet med denne massen). Tjenestetaket, 100 ft/min igjen, er et par tusen fot lavere.')},
 {k:'prop',q:t2('For a propeller aircraft, best range is flown at about…','For et propellfly flys beste rekkevidde omtrent ved…'),pre:{type:'tp',mode:'cruise',wind:0},
  opts:[t2('the minimum-drag speed, Vmd','farten for minst motstand, Vmd'),t2('1.32 × Vmd','1,32 × Vmd'),t2('0.76 × Vmd','0,76 × Vmd'),t2('the maximum cruise speed','største marsjfart')],c:0,
  e:t2('Prop fuel flow follows power, so the tangent from the origin touches the curve at Vmd. Endurance (minimum power) is at about 0.76 Vmd. For a jet, range is about 1.32 Vmd and endurance at Vmd.','Forbruket til propellfly følger effekten, så tangenten fra origo treffer kurven ved Vmd. Flytid (minste effekt) er ved rundt 0,76 Vmd. For jet er rekkevidde rundt 1,32 Vmd og flytid ved Vmd.')},
 {k:'head',q:t2('A strong headwind. Compared with still air, the best range speed is…','Sterk motvind. Sammenlignet med stille luft er farten for beste rekkevidde…'),pre:{mode:'cruise',wind:'head'},
  opts:[t2('higher','høyere'),t2('lower','lavere'),t2('the same','den samme'),t2('the best endurance speed','farten for beste flytid')],c:0,
  e:t2('Into wind, every minute in the air costs ground distance, so a little more speed pays. The tangent starts from the headwind point to the right of the origin and touches the curve at a higher speed.','Mot vinden koster hvert minutt i luften distanse over bakken, så litt mer fart lønner seg. Tangenten starter fra motvindspunktet til høyre for origo og treffer kurven ved høyere fart.')},
 {k:'jethigh',q:t2('Jet, cruise mode. Lower the altitude from FL350 to 10 000 ft. What happens to the fuel per 100 NM?','Jet, marsj. Senk høyden fra FL350 til 10 000 ft. Hva skjer med drivstoffet per 100 NM?'),pre:{type:'jet',mode:'cruise',h:35000,wind:0},
  opts:[t2('It rises sharply: jets are most efficient high up','Det øker kraftig: jetfly er mest effektive høyt oppe'),t2('It falls: denser air helps','Det faller: tettere luft hjelper'),t2('No change','Ingen endring'),t2('It depends only on the mass','Det avhenger bare av massen')],c:0,
  e:t2('At the same drag (and so the same fuel flow) the jet goes much faster through thin air, so it covers more miles per kilogram. For a piston the fuel per mile hardly changes with altitude.','Med samme motstand (og dermed samme forbruk) går jetflyet mye fortere gjennom tynn luft, så det dekker flere mil per kilo. For et stempelfly endres drivstoffet per mil knapt med høyden.')},
 {k:'cont',q:t2('Trip fuel 3 000 kg. Five minutes of holding at 1 500 ft above the destination takes 190 kg. Contingency fuel (basic scheme, 5 %)?','Turdrivstoff 3 000 kg. Fem minutter venting i 1 500 ft over destinasjonen tar 190 kg. Uforutsett-drivstoff (grunnordningen, 5 %)?'),ins:[NUM(t2('Contingency (kg)','Uforutsett (kg)'),190,1)],pre:{type:'jet',mode:'fuel'},
  e:t2('The higher of 5 % of trip (150 kg) and 5 minutes of holding at 1 500 ft (190 kg): 190 kg.','Den høyeste av 5 % av tur (150 kg) og 5 minutter venting i 1 500 ft (190 kg): 190 kg.')},
 {k:'frf',q:t2('A jet burns 2 400 kg/h holding at 1 500 ft. What is its final reserve fuel?','Et jetfly bruker 2 400 kg/t i venting i 1 500 ft. Hva er endelig reserve?'),ins:[NUM(t2('Final reserve (kg)','Endelig reserve (kg)'),1200,1)],pre:{type:'jet',mode:'fuel'},
  e:t2('30 minutes at holding speed at 1 500 ft above the aerodrome, in standard conditions, at the expected landing mass: 1 200 kg. A piston aeroplane (Part-CAT) needs 45 minutes.','30 minutter med ventefart i 1 500 ft over flyplassen, i standardforhold, med forventet landingsmasse: 1 200 kg. Et stempelfly (Part-CAT) trenger 45 minutter.')},
 {k:'iso',q:t2('Your turbine aircraft flies to an isolated island with no alternate in reach. What must you carry above the destination?','Turbinflyet ditt flyr til en isolert øy uten alternativ innen rekkevidde. Hva må du ha med over destinasjonen?'),pre:{type:'jet',mode:'fuel',alt:'iso'},
  opts:[t2('2 hours at normal cruise consumption, including the final reserve','2 timer med normalt marsjforbruk, inkludert endelig reserve'),t2('30 minutes only','Bare 30 minutter'),t2('15 minutes holding','15 minutter venting'),t2('Nothing extra','Ingenting ekstra')],c:0,
  e:t2('Isolated destination, turbine: fuel to fly 2 h at normal cruise consumption above the destination, final reserve included. (Without an alternate at a non-isolated destination: 15 min holding at 1 500 ft as additional fuel.)','Isolert destinasjon, turbin: drivstoff til å fly 2 t med normalt marsjforbruk over destinasjonen, endelig reserve inkludert. (Uten alternativ til en ikke-isolert destinasjon: 15 min venting i 1 500 ft som tilleggsdrivstoff.)')},
 {k:'pnr',dp:1,q:t2('Safe endurance 4 h. Groundspeed out 400 kt, home 500 kt. How far out is the point of no return?','Sikker flytid 4 t. Groundspeed ut 400 kt, hjem 500 kt. Hvor langt ute er point of no return?'),ins:[NUM(t2('PNR (NM)','PNR (NM)'),889,6)],pre:{mode:'fuel'},
  e:t2('Time out = E × GS home ÷ (GS out + GS home) = 4 × 500 ÷ 900 = 2.22 h; × 400 kt = 889 NM.','Tid ut = E × GS hjem ÷ (GS ut + GS hjem) = 4 × 500 ÷ 900 = 2,22 t; × 400 kt = 889 NM.')}];
const tasks=()=>TASKS.filter(t=>!t.dp||deepOn());
function drawTask(){ const TS=tasks(); ti=clamp(ti,0,TS.length-1); const t=TS[ti], n=TS.length, a=ansv[t.k];
  let h=`<div class="th"><span class="n">${L(t2('Task','Oppgave'))} ${ti+1} ${L(t2('of','av'))} ${n}</span><span class="dots">${TS.map((x,i)=>`<button type="button" data-i="${i}" class="${i===ti?'on':''}" aria-label="${L(t2('Task','Oppgave'))} ${i+1}"></button>`).join('')}</span></div><p class="q">${L(t.q)}</p>`;
  if(t.ins){ h+=`<div class="ins">${t.ins.map((x,j)=>{ const v=a&&a[j]; const okk=v!=null&&v!==''&&Math.abs(parseFloat(String(v).replace(',','.').replace(/\s/g,''))-x.v)<=x.tol; return `<label>${L(x.lab)}<input type="text" inputmode="decimal" data-j="${j}" value="${v??''}" class="${done[t.k]?(okk?'right':'wrong'):''}" autocomplete="off"></label>`; }).join('')}<button type="button" class="btn pri sm" data-chk="1">${L(t2('Check','Sjekk'))}</button></div>`;
    h+=`<span class="fb${done[t.k]===1?' ok':''}">${done[t.k]?'<b>'+L(done[t.k]===1?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
  else { h+=`<div class="opts">${t.opts.map((o,j)=>`<button type="button" data-o="${j}" class="${a!=null&&j===t.c?'right':''}${a===j&&j!==t.c?' wrong':''}">${L(o)}</button>`).join('')}</div><span class="fb${a===t.c?' ok':''}">${a!=null?'<b>'+L(a===t.c?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
  h+=`<div class="nav"><button type="button" class="btn sm" data-go="1">${L(t2('Check it in the model','Sjekk i modellen'))} ↑</button><span class="sp"></span><button type="button" class="btn sm" data-p="1" ${ti===0?'disabled':''}>← ${L(t2('Previous','Forrige'))}</button><button type="button" class="btn sm" data-n="1" ${ti===n-1?'disabled':''}>${L(t2('Next','Neste'))} →</button></div>`;
  el('tstep').innerHTML=h; }
el('tstep').addEventListener('input',e=>{ const i=e.target.closest('input'); if(!i) return; const t=tasks()[ti]; (ansv[t.k]=ansv[t.k]||[])[+i.dataset.j]=i.value; });
el('tstep').addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.closest('input')){ const b=el('tstep').querySelector('[data-chk]'); if(b) b.click(); } });
el('tstep').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const TS=tasks(), t=TS[ti];
  if(b.dataset.i!=null){ ti=+b.dataset.i; drawTask(); return; } if(b.dataset.p){ ti--; drawTask(); return; } if(b.dataset.n){ ti++; drawTask(); return; }
  if(b.dataset.go){ setS(t.pre); goModel(); return; }
  if(b.dataset.o!=null){ ansv[t.k]=+b.dataset.o; drawTask(); return; }
  if(b.dataset.chk){ const a=ansv[t.k]||[]; done[t.k]=t.ins.every((x,j)=>a[j]!=null&&a[j]!==''&&Math.abs(parseFloat(String(a[j]).replace(',','.').replace(/\s/g,''))-x.v)<=x.tol)?1:2; drawTask(); } });

/* ---------------- Understand: key concepts ---------------- */
const {sv,tx}=KCS;
const go=o=>({click:()=>setS(o),to:'#fpVp'});
const KC=[
 Object.assign({k:'vxvy',t:t2('Vx and Vy','Vx og Vy'),d:t2('<b>Vx</b> climbs <b>steepest</b> (most height per mile), where thrust beats drag by the most; <b>Vy</b> climbs <b>fastest</b> (most height per minute), a little faster.','<b>Vx</b> stiger <b>brattest</b> (mest høyde per mil), der skyvekraften slår motstanden mest; <b>Vy</b> stiger <b>raskest</b> (mest høyde per minutt), litt fortere.'),
  dd:t2('In a jet Vy is far above Vx, because jet thrust hardly falls with speed. Higher up the two meet at the absolute ceiling.','I jetfly er Vy langt over Vx, fordi jetskyvekraft knapt faller med farten. Høyere opp møtes de to ved det absolutte taket.'),
  ill:()=>sv(`<path d="M10,14 Q100,60 190,10" stroke="#7fcbe8" stroke-width="2" fill="none"/><path d="M10,22 L190,34" stroke="#f0b440" stroke-width="2"/><line x1="64" y1="25" x2="64" y2="42" stroke="#c9b6f2" stroke-width="2.4"/><line x1="96" y1="28" x2="96" y2="44" stroke="#71cc93" stroke-width="2.4"/>${tx(64,58,'Vx','#c9b6f2','middle',8)}${tx(96,58,'Vy','#71cc93','middle',8)}`)},go({mode:'climb',h:0})),
 Object.assign({k:'range',t:t2('Range or endurance','Rekkevidde eller flytid'),d:t2('<b>Endurance</b> (longest time, as in a hold) needs the lowest fuel flow; <b>range</b> (furthest distance) needs the most miles per kilo, a bit faster.','<b>Flytid</b> (lengst tid, som i en holding) krever lavest forbruk; <b>rekkevidde</b> (lengst distanse) krever flest mil per kilo, litt fortere.'),
  dd:t2('Props: range at Vmd, endurance at about 0.76 Vmd. Jets: range at about 1.32 Vmd, endurance at Vmd.','Propell: rekkevidde ved Vmd, flytid ved rundt 0,76 Vmd. Jet: rekkevidde ved rundt 1,32 Vmd, flytid ved Vmd.'),
  ill:()=>sv(`<path d="M20,20 Q80,70 190,8" stroke="#7fcbe8" stroke-width="2" fill="none"/><line x1="10" y1="58" x2="150" y2="20" stroke="#f0b440" stroke-dasharray="4 3"/><circle cx="82" cy="40" r="3.5" fill="#71cc93"/><circle cx="120" cy="34" r="3.5" fill="#f0b440"/>`)},go({mode:'cruise',wind:0})),
 Object.assign({k:'wind',t:t2('Wind moves the best speed','Vinden flytter beste fart'),d:t2('Into a <b>headwind</b>, fly a little <b>faster</b> than the still-air best range speed; with a tailwind, a little slower.','I <b>motvind</b> flyr du litt <b>fortere</b> enn beste rekkevidde i stille luft; i medvind litt saktere.'),
    dd:t2('On the drag or fuel-flow curve, the best range speed is where a line drawn from the wind speed touches the curve: a headwind moves the starting point right, a tailwind left. The endurance speed does not change with wind.','På motstands- eller forbrukskurven er farten for best rekkevidde der en linje trukket fra vindstyrken tangerer kurven: motvind flytter startpunktet mot høyre, medvind mot venstre. Farten for lengst flytid endres ikke med vind.'),
  ill:()=>sv(`<path d="M20,20 Q80,70 190,8" stroke="#7fcbe8" stroke-width="2" fill="none"/><line x1="40" y1="58" x2="170" y2="14" stroke="#f0b440" stroke-dasharray="4 3"/><circle cx="40" cy="58" r="3.5" fill="#f0b440"/>${tx(46,60,'headwind','#f0b440','start',7.5)}`)},go({mode:'cruise',wind:'head'})),
 Object.assign({k:'high',t:t2('Why jets fly high','Hvorfor jetfly flyr høyt'),d:t2('A jet burns fuel for <b>thrust</b>; in thin air the same thrust moves it <b>faster</b>, so the fuel per mile falls as it climbs, up to the optimum altitude.','Et jetfly brenner drivstoff for <b>skyvekraft</b>; i tynn luft gir samme skyvekraft <b>høyere fart</b>, så drivstoffet per mil faller når det stiger, opp til optimal høyde.'),
  dd:t2('The optimum altitude rises as fuel burns off: long flights step-climb. For a piston the fuel per mile hardly changes with altitude.','Optimal høyde stiger når drivstoffet brennes: lange flyginger stiger trinnvis. For et stempelfly endres drivstoffet per mil knapt med høyden.'),
  ill:()=>sv(`<path d="M10,56 L40,56 L40,40 L90,40 L90,28 L150,28 L150,18 L190,18" stroke="#7fcbe8" stroke-width="2" fill="none"/>${tx(100,58,'step climbs','#8b99a7','middle',8)}`)},go({type:'jet',mode:'cruise',h:35000})),
 Object.assign({k:'stack',t:t2('The fuel stack','Drivstoffstabelen'),d:t2('<b>Taxi + trip + contingency + alternate + final reserve</b>, then additional, extra and discretionary if needed. Each part has one job.','<b>Taksing + tur + uforutsett + alternativ + endelig reserve</b>, deretter tillegg, ekstra og skjønn ved behov. Hver del har én jobb.'),
  dd:t2('Contingency: the higher of 5 % of trip and 5 min holding at 1 500 ft above the destination (basic scheme).','Uforutsett: den høyeste av 5 % av tur og 5 min venting i 1 500 ft over destinasjonen (grunnordningen).'),
  ill:()=>sv(['#8e99a4','#7fcbe8','#5fa8c8','#c9b6f2','#ec5a47'].map((c,i)=>`<rect x="${[10,22,100,114,150][i]}" y="24" width="${[12,78,14,36,30][i]}" height="16" fill="${c}"/>`).join(''))},go({mode:'fuel',alt:'one',extra:0,disc:0})),
 Object.assign({k:'frf',t:t2('The final reserve','Endelig reserve'),d:t2('The fuel you should still have when you land: <b>30 min</b> holding at 1 500 ft for turbines, <b>45 min</b> for pistons (commercial, or private at night/IFR).','Drivstoffet du skal ha igjen når du lander: <b>30 min</b> venting i 1 500 ft for turbinfly, <b>45 min</b> for stempelfly (kommersielt, eller privat natt/IFR).'),
  dd:t2('If the predicted landing fuel falls below it, declare MAYDAY FUEL. Private VFR by day: 30 min.','Faller beregnet drivstoff ved landing under den, meld MAYDAY FUEL. Privat VFR dag: 30 min.'),
  ill:()=>sv(`<ellipse cx="100" cy="30" rx="44" ry="14" stroke="#ec5a47" stroke-width="2.4" fill="none"/>${tx(100,34,'30 / 45 min','#ec5a47','middle',9)}${tx(100,60,'1 500 ft','#8b99a7','middle',7.5)}`)},go({mode:'fuel'})),
 Object.assign({k:'altn',t:t2('Destination alternate','Alternativ flyplass'),d:t2('Normally you carry fuel to fly on to an <b>alternate</b> if you cannot land. With good weather and two usable runways you may plan with <b>none</b>; to an <b>isolated</b> aerodrome you carry extra holding fuel instead.','Normalt har du drivstoff til å fly videre til en <b>alternativ</b> flyplass hvis du ikke kan lande. Med godt vær og to brukbare baner kan du planlegge <b>uten</b>; til en <b>isolert</b> flyplass har du i stedet ekstra ventedrivstoff.'),
  dd:t2('For an isolated aerodrome a turbine aeroplane carries 2 hours at normal cruise above the destination, including the final reserve. Planning minima for alternates are higher than the approach minima.','Til en isolert flyplass har et turbinfly 2 timer med normal marsj over destinasjonen, medregnet den endelige reserven. Planleggingsminima for alternativer er høyere enn innflygingsminima.'),
  ill:()=>sv(`<circle cx="40" cy="44" r="5" fill="#c9d2da"/><circle cx="120" cy="44" r="5" fill="#7fcbe8"/><circle cx="176" cy="24" r="5" fill="#f0b440"/><path d="M40,44 Q80,14 120,44" fill="none" stroke="#7fcbe8" stroke-width="1.6"/><path d="M120,44 Q150,20 176,24" fill="none" stroke="#f0b440" stroke-width="1.6" stroke-dasharray="4 3"/>${tx(176,14,'ALTN','#f0b440','middle',7.5)}${tx(120,58,'DEST','#7fcbe8','middle',7.5)}`)},go({mode:'fuel',alt:'iso'})),
 Object.assign({k:'nco',t:t2('Private flights: the NCO rules','Private flyginger: NCO-reglene'),d:t2('Non-commercial flights in light aircraft use simpler fuel rules: enough to reach the destination plus <b>30 minutes</b> by day VFR, or <b>45 minutes</b> at night or under IFR.','Ikke-kommersielle flyginger med småfly bruker enklere drivstoffregler: nok til destinasjonen pluss <b>30 minutter</b> på dag VFR, eller <b>45 minutter</b> om natten eller under IFR.'),
  dd:t2('Under IFR, add fuel to the alternate when one is required. The final reserve is the fuel you plan never to use.','Under IFR legger du til drivstoff til alternativ flyplass når det kreves. Den endelige reserven er drivstoffet du planlegger aldri å bruke.'),
  ill:()=>sv(`<rect x="30" y="20" width="120" height="14" fill="#7fcbe8"/><rect x="150" y="20" width="24" height="14" fill="#f0b440"/><rect x="30" y="40" width="120" height="14" fill="#7fcbe8"/><rect x="150" y="40" width="36" height="14" fill="#ec5a47"/>${tx(162,16,'30 min','#f0b440','middle',7.5)}${tx(170,62,'45 min','#ec5a47','middle',7.5)}`)},{click:()=>{ setS({type:'sep',mode:'fuel'}); S.rules='nco'; S.ncoFlt='day'; if(typeof rulesSeg!=='undefined'&&rulesSeg) rulesSeg.set('nday'); syncFuel(); upd(); },to:'#fpVp'}),
 Object.assign({k:'ci',dp:1,t:t2('Cost index','Kostindeks'),d:t2('Time costs money too. The <b>cost index</b> tells the FMS how much: CI 0 flies for the least fuel, a high CI flies faster and burns more to save minutes.','Tid koster også penger. <b>Kostindeksen</b> forteller FMS hvor mye: CI 0 flyr for minst drivstoff, høy CI flyr fortere og brenner mer for å spare minutter.'),
  ill:()=>sv(`<path d="M20,20 Q80,70 190,8" stroke="#7fcbe8" stroke-width="2" fill="none"/><circle cx="110" cy="35" r="3.5" fill="#f0b440"/><circle cx="150" cy="26" r="3.5" fill="#c9b6f2"/>${tx(110,54,'CI 0','#f0b440','middle',7.5)}${tx(156,46,'CI 60','#c9b6f2','middle',7.5)}`)},go({type:'jet',mode:'cruise',ci:60})),
 Object.assign({k:'pnr',dp:1,t:t2('PNR and critical point','PNR og kritisk punkt'),d:t2('The <b>point of no return</b> is the furthest you can go and still get back; the <b>critical point</b> (equal time point) is where going on and turning back take the same time.','<b>Point of no return</b> er det lengste du kan fly og fortsatt komme tilbake; <b>kritisk punkt</b> (equal time point) er der det tar like lang tid å fortsette som å snu.'),
  ill:()=>sv(`<line x1="10" y1="32" x2="190" y2="32" stroke="#5e6d7c"/><circle cx="10" cy="32" r="3" fill="#e6ecf0"/><circle cx="190" cy="32" r="3" fill="#e6ecf0"/><line x1="96" y1="22" x2="96" y2="42" stroke="#71cc93" stroke-width="2"/><line x1="150" y1="22" x2="150" y2="42" stroke="#ec5a47" stroke-width="2"/>${tx(96,16,'CP','#71cc93','middle',8)}${tx(150,16,'PNR','#ec5a47','middle',8)}`)},{href:'gennav.html#kc-pet',hl:t2('See it in the General navigation lab','Se det i labben for generell navigasjon')})];
KCS.render(el('kcGrid'),KC);

/* ---------------- Deep dive ---------------- */
const Pp=s=>`<p>${s}</p>`, TB=(h,rows)=>`<div class="wrapx"><table class="ftab"><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
function pnrEx(){ const P=plan(), ac=AC(), E=Math.max(0,(P.block-P.taxi-P.frf-P.cont)/ac.ff), gsO=Math.max(40,ac.tas+S.fwind), gsH=Math.max(40,ac.tas-S.fwind);
  return {E,gsO,gsH,pnr:F.pnr(E,gsO,gsH),cp:F.etp(S.dist,gsO,gsH)}; }
const DD=()=>{ const x=pnrEx(); return [
 ['curves',t2('Drag, thrust and power curves','Kurver for motstand, skyvekraft og effekt'),t2('Why props and jets differ','Hvorfor propell og jet er forskjellige'),t2(
   Pp('Drag has two parts: <b>parasite</b> drag grows with speed², <b>induced</b> drag falls with speed². Their sum is lowest at <b>Vmd</b>, where lift/drag is at its maximum. Power required (drag × speed) is lowest at a slower speed, <b>Vmp ≈ 0.76 Vmd</b>.')+Pp('A <b>jet</b> gives roughly the same thrust at any speed and burns fuel in proportion to thrust; a <b>propeller</b> engine gives roughly constant power, so its thrust falls with speed, and it burns fuel in proportion to power.')+TB(['','Propeller (piston, turboprop)','Jet'],[['Vx (max excess thrust)','low, below Vmd','about Vmd'],['Vy (max excess power)','a little above Vx, about Vmd','well above Vmd'],['Best endurance (min fuel flow)','Vmp ≈ 0.76 Vmd','Vmd'],['Best range (max miles per kg)','Vmd','≈ 1.32 Vmd (lower at high Mach)']])+Pp('<b>Mass</b>: heavier means all these speeds rise with √mass and the gradient and rate fall. <b>Altitude</b>: the IAS values stay about the same, TAS rises; excess thrust shrinks until Vx and Vy meet at the absolute ceiling. Climb gradient ≈ (T − D) / W; rate of climb ≈ (T − D) × V / W.'),
   Pp('Motstanden har to deler: <b>parasittmotstand</b> øker med fart², <b>indusert</b> motstand faller med fart². Summen er lavest ved <b>Vmd</b>, der løft/motstand er størst. Nødvendig effekt (motstand × fart) er lavest ved en lavere fart, <b>Vmp ≈ 0,76 Vmd</b>.')+Pp('En <b>jetmotor</b> gir omtrent samme skyvekraft ved alle farter og brenner drivstoff i forhold til skyvekraften; en <b>propellmotor</b> gir omtrent konstant effekt, så skyvekraften faller med farten, og den brenner drivstoff i forhold til effekten.')+TB(['','Propell (stempel, turboprop)','Jet'],[['Vx (størst overskuddsskyvekraft)','lav, under Vmd','omtrent Vmd'],['Vy (størst overskuddseffekt)','litt over Vx, omtrent Vmd','godt over Vmd'],['Beste flytid (minst forbruk)','Vmp ≈ 0,76 Vmd','Vmd'],['Beste rekkevidde (flest mil per kg)','Vmd','≈ 1,32 Vmd (lavere ved høyt mach)']])+Pp('<b>Masse</b>: tyngre betyr at alle disse fartene øker med √masse, og gradient og stigehastighet faller. <b>Høyde</b>: IAS-verdiene er omtrent de samme, TAS øker; overskuddsskyvekraften krymper til Vx og Vy møtes ved det absolutte taket. Stigegradient ≈ (T − D) / W; stigehastighet ≈ (T − D) × V / W.'))],
 ['alt',t2('Altitude, ceilings and step climbs','Høyde, tak og trinnvis stigning'),t2('Optimum and maximum altitude','Optimal og maksimal høyde'),t2(
   Pp('<b>Absolute ceiling</b>: no climb left. <b>Service ceiling</b>: 100 ft/min left (light aircraft). A jet’s <b>maximum altitude</b> is the lowest of the certified ceiling, the thrust limit (usually 300 ft/min residual climb) and the buffet limit (a 0.3 g margin, i.e. 1.3 g before buffet).')+Pp('The <b>optimum altitude</b> gives the most miles per kilogram for the present mass. It rises by roughly 2 000 ft for every 5–6 % of mass burnt, so long flights <b>step climb</b> (usually 2 000 or 4 000 ft at a time) to stay near it. Wind can make a lower level better: what counts is fuel per <i>ground</i> mile. On short sectors the climb costs more than a high level saves.'),
   Pp('<b>Absolutt tak</b>: ingen stigning igjen. <b>Tjenestetak</b>: 100 ft/min igjen (småfly). Et jetflys <b>maksimale høyde</b> er den laveste av sertifisert tak, skyvekraftgrensen (vanligvis 300 ft/min gjenværende stigning) og buffetgrensen (0,3 g margin, altså 1,3 g før buffet).')+Pp('<b>Optimal høyde</b> gir flest mil per kilo for nåværende masse. Den stiger rundt 2 000 ft for hver 5–6 % av massen som brennes, så lange flyginger <b>stiger trinnvis</b> (vanligvis 2 000 eller 4 000 ft om gangen) for å holde seg nær den. Vinden kan gjøre et lavere nivå bedre: det som teller er drivstoff per mil <i>over bakken</i>. På korte etapper koster stigningen mer enn et høyt nivå sparer.'))],
 ['ci',t2('Cost index and long-range cruise','Kostindeks og long-range cruise'),t2('Time against fuel','Tid mot drivstoff'),t2(
   Pp('The <b>cost index</b> is the cost of time divided by the cost of fuel (on many types in kg of fuel per minute). The FMS flies the <b>ECON</b> speed that minimises fuel + CI × time. <b>CI 0</b> gives the maximum range speed; a high CI flies faster. <b>Long-range cruise</b> (LRC) gives up 1 % of the maximum range for a few per cent more speed. Into a headwind the ECON speed rises, with a tailwind it falls.'),
   Pp('<b>Kostindeksen</b> er kostnaden for tid delt på kostnaden for drivstoff (på mange typer i kg drivstoff per minutt). FMS flyr <b>ECON</b>-farten som minimerer drivstoff + CI × tid. <b>CI 0</b> gir fart for maksimal rekkevidde; høy CI flyr fortere. <b>Long-range cruise</b> (LRC) gir fra seg 1 % av maksimal rekkevidde for noen prosent mer fart. I motvind øker ECON-farten, i medvind faller den.'))],
 ['enroute',t2('Engine failure en route: drift-down','Motorstans underveis: drift-down'),t2('Net path and terrain','Nettobane og terreng'),t2(
   Pp('With one engine out at cruise level, the remaining engine at maximum continuous thrust cannot hold the altitude, and the aircraft drifts down until thrust equals drag again. Flown at the best lift/drag speed (green dot on Airbus types) the descent is shallowest and the level-off highest.')+Pp('The rules use the <b>net</b> path: gross gradient minus <b>1.1 %</b> for a twin (1.4 % three engines, 1.6 % four). Either the net path is still positive at least <b>1 000 ft</b> above all terrain within 5 NM of track, or the net path from cruise to a suitable aerodrome clears the terrain by <b>2 000 ft</b>. Over high ground, operators publish escape routes with decision points.'),
   Pp('Med én motor ute i marsjhøyde klarer ikke den gjenværende motoren på maks kontinuerlig skyvekraft å holde høyden, og flyet synker sakte til skyvekraften igjen er lik motstanden. Flydd ved fart for beste løft/motstand (green dot på Airbus-typer) blir nedstigningen slakest og utflatingen høyest.')+Pp('Reglene bruker <b>nettobanen</b>: bruttogradient minus <b>1,1 %</b> for tomotors (1,4 % tre motorer, 1,6 % fire). Enten er nettobanen fortsatt positiv minst <b>1 000 ft</b> over alt terreng innenfor 5 NM fra kursen, eller nettobanen fra marsjhøyde til en egnet flyplass klarer terrenget med <b>2 000 ft</b>. Over høyt terreng publiserer operatørene rømningsruter med beslutningspunkter.'))],
 ['scheme',t2('The EASA fuel scheme in detail','EASAs drivstoffordning i detalj'),t2('Part-CAT basic scheme and Part-NCO','Part-CAT grunnordning og Part-NCO'),t2(
   TB(['Part','What it covers','Basic scheme (Part-CAT, AMC1 CAT.OP.MPA.181)'],[['Taxi','start, taxi, APU, expected delays before take-off','planned for the local conditions'],['Trip','take-off to landing at the destination','climb, cruise (with step climbs), descent, approach'],['Contingency','the unforeseen on the way','the higher of 5 % of trip and 5 min holding at 1 500 ft above the destination. Approved variations: 3 % with a fuel en-route alternate, 20 min at trip consumption, or a statistical method'],['Alternate','missed approach and the flight to the destination alternate','to the further one if two are needed'],['Final reserve','protected; meant to be on board at landing','turbine: 30 min, piston: 45 min, at holding speed at 1 500 ft above the aerodrome, ISA, at the expected landing mass'],['Additional','engine failure or depressurisation at the critical point; no alternate; isolated destination','no alternate: 15 min holding at 1 500 ft above the destination. Isolated: turbine 2 h at normal cruise consumption above the destination, final reserve included (piston: the lesser of 45 min + 15 % of cruise time and 2 h)'],['Extra','expected delays, ATC, weather, curfews','operator or commander'],['Discretionary','anything else the commander wants','commander']])+Pp('<b>No destination alternate</b> is allowed when the destination is isolated, or when the flight is planned for at most 6 h, two separate runways are usable, and from 1 h before to 1 h after the ETA the ceiling is at least 2 000 ft (or circling height + 500 ft) and the visibility at least 5 km.')+Pp('<b>Private flights (Part-NCO, aeroplanes)</b>: final reserve 30 min by day VFR (10 min for a local flight in sight of the aerodrome), 45 min at night and IFR. No fixed contingency percentage, but a margin is good airmanship.'),
   TB(['Del','Hva den dekker','Grunnordningen (Part-CAT, AMC1 CAT.OP.MPA.181)'],[['Taksing','start, taksing, APU, forventet ventetid før avgang','planlagt etter lokale forhold'],['Tur','avgang til landing på destinasjonen','stigning, marsj (med trinnvis stigning), nedstigning, innflyging'],['Uforutsett','det uforutsette underveis','den høyeste av 5 % av tur og 5 min venting i 1 500 ft over destinasjonen. Godkjente varianter: 3 % med underveisalternativ for drivstoff, 20 min med turforbruk, eller en statistisk metode'],['Alternativ','avbrutt innflyging og flyging til destinasjonsalternativet','til det fjerneste hvis to kreves'],['Endelig reserve','beskyttet; skal være om bord ved landing','turbin: 30 min, stempel: 45 min, med ventefart i 1 500 ft over flyplassen, ISA, med forventet landingsmasse'],['Tillegg','motorstans eller trykkfall i kritisk punkt; uten alternativ; isolert destinasjon','uten alternativ: 15 min venting i 1 500 ft over destinasjonen. Isolert: turbin 2 t med normalt marsjforbruk over destinasjonen, endelig reserve inkludert (stempel: den minste av 45 min + 15 % av marsjtiden og 2 t)'],['Ekstra','forventet forsinkelse, ATC, vær, nattestenging','operatør eller fartøysjef'],['Skjønn','alt annet fartøysjefen ønsker','fartøysjef']])+Pp('<b>Uten destinasjonsalternativ</b> er tillatt når destinasjonen er isolert, eller når flygingen er planlagt for høyst 6 t, to separate rullebaner kan brukes, og fra 1 t før til 1 t etter ETA er skydekket minst 2 000 ft (eller sirklingshøyde + 500 ft) og sikten minst 5 km.')+Pp('<b>Private flyginger (Part-NCO, fly)</b>: endelig reserve 30 min dag VFR (10 min for en lokal flyging innen synsvidde av flyplassen), 45 min natt og IFR. Ingen fast prosent for uforutsett, men en margin er godt flygeskikk.'))],
 ['alternates',t2('Alternates and planning minima','Alternativer og planleggingsminima'),t2('How many alternates','Hvor mange alternativer'),t2(
   Pp('The destination forecast for a window from <b>1 h before to 1 h after the ETA</b> decides how many destination alternates are needed. If it is below the destination’s <b>planning minima</b>, or there is no forecast, the plan needs <b>two</b> destination alternates, with fuel to the further one. Planning minima are higher than the minima you fly to, because a forecast is only a forecast: the alternate is planned one step above its best approach, so one equipment failure or slightly worse weather still leaves a usable approach. Your <a href="prep.html#minima">briefing pack</a> has the worksheet.'),
   Pp('Prognosen for destinasjonen i et vindu fra <b>1 t før til 1 t etter ETA</b> avgjør hvor mange destinasjonsalternativer som trengs. Er den under destinasjonens <b>planleggingsminima</b>, eller finnes det ingen prognose, trenger planen <b>to</b> destinasjonsalternativer, med drivstoff til det fjerneste. Planleggingsminima er høyere enn minimaene du flyr til, fordi en prognose bare er en prognose: alternativet planlegges ett trinn over sin beste innflyging, så én utstyrsfeil eller litt verre vær fortsatt gir en brukbar innflyging. <a href="prep.html#minima">Briefingpakken</a> har skjemaet.'))],
 ['inflight',t2('In-flight fuel checks','Drivstoffsjekk i luften'),t2('Re-plan, MINIMUM FUEL, MAYDAY FUEL','Ny plan, MINIMUM FUEL, MAYDAY FUEL'),t2(
   Pp('At each fuel check, compare the fuel on board with the plan and predict the fuel at landing; also check that fuel on board + fuel used = fuel at engine start (a growing gap means a leak). If the prediction falls below <b>alternate + final reserve</b>, re-plan while there is still a choice: divert, or commit to the destination where the rules allow.')+Pp('<b>MINIMUM FUEL</b>: you are committed to one aerodrome and any change to the clearance may mean landing with less than the final reserve. It is not an emergency, but ATC knows there is no room for delay. <b>MAYDAY MAYDAY MAYDAY FUEL</b>: the predicted fuel at landing at the nearest suitable aerodrome is below the final reserve.'),
   Pp('Ved hver drivstoffsjekk sammenligner du drivstoffet om bord med planen og beregner drivstoff ved landing; sjekk også at drivstoff om bord + brukt drivstoff = drivstoff ved motorstart (et voksende avvik betyr lekkasje). Faller prognosen under <b>alternativ + endelig reserve</b>, planlegg på nytt mens du ennå har et valg: divert, eller forplikt deg til destinasjonen der reglene tillater det.')+Pp('<b>MINIMUM FUEL</b>: du er forpliktet til én flyplass, og enhver endring i klareringen kan bety landing med mindre enn endelig reserve. Det er ikke en nødsituasjon, men ATC vet at det ikke er rom for forsinkelse. <b>MAYDAY MAYDAY MAYDAY FUEL</b>: beregnet drivstoff ved landing på nærmeste egnede flyplass er under endelig reserve.'))],
 ['pnr',t2('Critical point and point of no return','Kritisk punkt og point of no return'),t2('With the numbers from your plan','Med tallene fra planen din'),t2(
   `<div class="fx">CP from departure = D × GS<sub>home</sub> ÷ (GS<sub>on</sub> + GS<sub>home</sub>) · PNR = E × GS<sub>out</sub> × GS<sub>home</sub> ÷ (GS<sub>out</sub> + GS<sub>home</sub>)</div>`+Pp(`With this plan (wind ${sg(S.fwind)} kt): the critical point is <b>${nf(Math.round(x.cp),0)} NM</b> from departure (of ${nf(S.dist,0)} NM); with the fuel above final reserve and contingency, a safe endurance of ${hm(x.E)}, the PNR is <b>${nf(Math.round(x.pnr),0)} NM</b> out. The critical point moves into the wind; any wind shortens the PNR. Practise both in <a href="gennav.html#pet">General navigation</a>.`),
   `<div class="fx">CP fra avgang = D × GS<sub>hjem</sub> ÷ (GS<sub>videre</sub> + GS<sub>hjem</sub>) · PNR = E × GS<sub>ut</sub> × GS<sub>hjem</sub> ÷ (GS<sub>ut</sub> + GS<sub>hjem</sub>)</div>`+Pp(`Med denne planen (vind ${sg(S.fwind)} kt): kritisk punkt er <b>${nf(Math.round(x.cp),0)} NM</b> fra avgang (av ${nf(S.dist,0)} NM); med drivstoffet over endelig reserve og uforutsett, en sikker flytid på ${hm(x.E)}, er PNR <b>${nf(Math.round(x.pnr),0)} NM</b> ute. Kritisk punkt flytter seg mot vinden; all vind forkorter PNR. Øv på begge i <a href="gennav.html#pet">Generell navigasjon</a>.`))],
 ['tanker',t2('Tankering','Tankering'),t2('Carrying cheap fuel','Å frakte billig drivstoff'),t2(
   Pp('When fuel is cheaper at departure, an airline may carry fuel for the next sector. The extra mass costs extra burn, typically 2.5–4 % of the extra fuel per hour of flight, so it pays only if the price difference is bigger than that loss. It is limited by the landing mass, the take-off mass and the tanks, and it adds CO₂.'),
   Pp('Når drivstoff er billigere på avgangsplassen, kan et flyselskap frakte drivstoff til neste etappe. Den ekstra massen gir ekstra forbruk, typisk 2,5–4 % av det ekstra drivstoffet per time flyging, så det lønner seg bare hvis prisforskjellen er større enn tapet. Det begrenses av landingsmassen, startmassen og tankene, og det gir mer CO₂.'))],
 ['atc',t2('The ATC flight plan in brief','ATC-færdselsplanen kort'),t2('ICAO FPL items','ICAO FPL-punkter'),t2(
   Pp('The ATC flight plan (ICAO FPL) tells air traffic services who you are, what the aircraft can do and where it will fly; it is a different document from the operational flight plan with the fuel. Item 7 call sign; 8 flight rules and type; 9 type and wake category; 10 equipment (e.g. <code>S D G R W Y</code>) and surveillance; 13 departure and EOBT; 15 speed, level and route (e.g. <code>N0450F350</code>); 16 destination, total EET and alternates; 18 other information (<code>PBN/</code>, <code>DOF/</code>, <code>REG/</code>); 19 endurance and persons on board. Try it in the <a href="planning.html#fpl">flight plan tool</a>.'),
   Pp('ATC-færdselsplanen (ICAO FPL) forteller lufttrafikktjenesten hvem du er, hva flyet kan og hvor det skal fly; den er et annet dokument enn den operative flygeplanen med drivstoffet. Punkt 7 kallesignal; 8 flygeregler og type; 9 type og vake­kategori; 10 utstyr (f.eks. <code>S D G R W Y</code>) og overvåking; 13 avgang og EOBT; 15 fart, nivå og rute (f.eks. <code>N0450F350</code>); 16 destinasjon, total EET og alternativer; 18 annen informasjon (<code>PBN/</code>, <code>DOF/</code>, <code>REG/</code>); 19 flytid og antall om bord. Prøv i <a href="planning.html#fpl">færdselsplanverktøyet</a>.'))],
 ['ops',t2('In the aircraft','I flyet'),t2('OFP, refuelling, FMS predictions','OFP, tanking, FMS-beregninger'),t2(
   Pp('The <b>operational flight plan</b> lists each fuel part, the planned fuel at each waypoint and the alternates; the commander signs for the block fuel and may add discretionary fuel. Fuel is ordered in kilograms and delivered in litres, so the uplift is checked with the density. In flight the FMS predicts the fuel at each waypoint and at the destination; a crew-entered minimum (alternate + final reserve) gives a warning when the prediction falls below it. A long taxi or de-icing queue eats into contingency before take-off, which needs a decision on the ground.'),
   Pp('<b>Den operative flygeplanen</b> viser hver drivstoffdel, planlagt drivstoff ved hvert veipunkt og alternativene; fartøysjefen signerer for blokkdrivstoffet og kan legge til skjønnsdrivstoff. Drivstoff bestilles i kilo og leveres i liter, så påfyllingen sjekkes med tettheten. I luften beregner FMS drivstoffet ved hvert veipunkt og på destinasjonen; et minimum lagt inn av besetningen (alternativ + endelig reserve) gir varsel når prognosen faller under det. Lang taksing eller kø til avising spiser av uforutsett før avgang, og det krever en beslutning på bakken.'))]]; };
function drawDD(){ const open=[...document.querySelectorAll('#ddList details[open]')].map(d=>d.id);
  el('ddList').innerHTML=DD().map(([id,t,s,b])=>`<details class="dfold" id="dd-${id}"><summary>${L(t)} <small>${L(s)}</small></summary><div>${L(b)}</div></details>`).join('');
  open.forEach(i=>{ const d=el(i); if(d) d.open=true; }); }
let ddT=0; const ddLater=()=>{ clearTimeout(ddT); ddT=setTimeout(()=>{ if(deepOn()) drawDD(); },250); };

/* ---------------- Test yourself ---------------- */
function drawTake(){ const TK=[
  t2('<b>Vx</b> = steepest climb (biggest excess thrust); <b>Vy</b> = fastest climb (biggest excess power). Vx < Vy; they meet at the absolute ceiling.','<b>Vx</b> = brattest stigning (størst overskuddsskyvekraft); <b>Vy</b> = raskest stigning (størst overskuddseffekt). Vx < Vy; de møtes ved det absolutte taket.'),
  t2('<b>Props:</b> best range at Vmd, best endurance at about 0.76 Vmd. <b>Jets:</b> best range at about 1.32 Vmd, best endurance at Vmd.','<b>Propell:</b> beste rekkevidde ved Vmd, beste flytid ved rundt 0,76 Vmd. <b>Jet:</b> beste rekkevidde ved rundt 1,32 Vmd, beste flytid ved Vmd.'),
  t2('<b>Headwind:</b> fly a little faster than the still-air best range speed; <b>tailwind:</b> a little slower.','<b>Motvind:</b> fly litt fortere enn beste rekkevidde i stille luft; <b>medvind:</b> litt saktere.'),
  t2('<b>Jets belong high:</b> fuel per mile falls with altitude up to the optimum altitude, which rises as fuel burns off (step climbs).','<b>Jetfly hører hjemme høyt:</b> drivstoff per mil faller med høyden opp til optimal høyde, som stiger når drivstoffet brennes (trinnvis stigning).'),
  t2('<b>Block fuel</b> = taxi + trip + contingency + alternate + final reserve (+ additional, extra, discretionary).','<b>Blokkdrivstoff</b> = taxe + tur + uforutsett + alternativ + endelig reserve (+ tillegg, ekstra, skjønn).'),
  t2('<b>Contingency:</b> the higher of 5 % of trip and 5 min holding at 1 500 ft above the destination.','<b>Uforutsett:</b> den høyeste av 5 % av tur og 5 min venting i 1 500 ft over destinasjonen.'),
  t2('<b>Final reserve:</b> 30 min (turbine) or 45 min (piston) holding at 1 500 ft. Below it at landing: MAYDAY FUEL.','<b>Endelig reserve:</b> 30 min (turbin) eller 45 min (stempel) venting i 1 500 ft. Under den ved landing: MAYDAY FUEL.')];
  el('take').innerHTML=TK.map(x=>`<li>${L(x)}</li>`).join('');
  const m=el('maid'); m.querySelector('.k').textContent=L(t2('Memory aid','Huskeregel'));
  m.querySelector('b').textContent=L(t2('X before Y: angle before rate','X før Y: vinkel før hastighet'));
  m.querySelector('p').textContent=L(t2('Vx comes first in the alphabet and on the airspeed indicator: it is the slower speed, for the steepest angle over obstacles. Vy follows, for the best rate once you are clear.','Vx kommer først i alfabetet og på fartsmåleren: det er den laveste farten, for brattest vinkel over hindre. Vy følger, for best stigehastighet når du er klar.')); }

LAB.quiz(el('qbox'),'flightplanning',()=>LAB.shuffle([
 {q:t2('Vx is the speed for…','Vx er farten for…'),a:[t2('the best climb angle','beste stigevinkel'),t2('the best climb rate','beste stigehastighet'),t2('the best range','beste rekkevidde'),t2('the best endurance','beste flytid')],c:0,e:t2('Most height per distance, at the biggest excess thrust.','Mest høyde per distanse, ved størst overskuddsskyvekraft.')},
 {q:t2('Why is Vy much faster than Vx in a jet?','Hvorfor er Vy mye raskere enn Vx i et jetfly?'),a:[t2('Jet thrust hardly falls with speed, so excess power keeps growing with speed','Jetskyvekraft faller knapt med farten, så overskuddseffekten fortsetter å øke med farten'),t2('Jets have more drag','Jetfly har mer motstand'),t2('Because of compressibility','På grunn av kompressibilitet'),t2('Because jets are heavier','Fordi jetfly er tyngre')],c:0,e:t2('Rate = excess thrust × speed. With nearly flat thrust, a faster speed with a slightly smaller gap gives more rate.','Stigehastighet = overskuddsskyvekraft × fart. Med nesten flat skyvekraft gir høyere fart med litt mindre gap mer stigehastighet.')},
 {q:t2('Best range speed for a jet (low Mach) is about…','Fart for beste rekkevidde for jet (lavt mach) er omtrent…'),a:[t2('1.32 Vmd','1,32 Vmd'),t2('Vmd','Vmd'),t2('0.76 Vmd','0,76 Vmd'),t2('VMO','VMO')],c:0,e:t2('The tangent from the origin to the drag curve (fuel flow ∝ thrust = drag).','Tangenten fra origo til motstandskurven (forbruk ∝ skyvekraft = motstand).')},
 {q:t2('Best endurance speed for a propeller aircraft is about…','Fart for beste flytid for propellfly er omtrent…'),a:[t2('0.76 Vmd (minimum power)','0,76 Vmd (minste effekt)'),t2('Vmd','Vmd'),t2('1.32 Vmd','1,32 Vmd'),t2('Vy','Vy')],c:0,e:t2('Fuel flow follows power, which is lowest at Vmp ≈ 0.76 Vmd.','Forbruket følger effekten, som er lavest ved Vmp ≈ 0,76 Vmd.')},
 {q:t2('Flying into a strong headwind, the best range speed…','I sterk motvind blir farten for beste rekkevidde…'),a:[t2('increases','høyere'),t2('decreases','lavere'),t2('does not change','uendret'),t2('becomes Vmd','Vmd')],c:0,e:t2('Fewer minutes in the headwind save ground distance per kilogram.','Færre minutter i motvinden sparer distanse over bakken per kilo.')},
 {q:t2('As a jet burns fuel on a long flight, its optimum altitude…','Når et jetfly brenner drivstoff på en lang tur, blir optimal høyde…'),a:[t2('rises','høyere'),t2('falls','lavere'),t2('stays the same','den samme'),t2('depends only on temperature','bare avhengig av temperaturen')],c:0,e:t2('A lighter aircraft reaches the best lift coefficient higher up; hence step climbs.','Et lettere fly når beste løftekoeffisient høyere oppe; derav trinnvis stigning.')},
 {q:t2('Trip fuel 4 000 kg, 5 min holding = 180 kg. Basic scheme contingency?','Turdrivstoff 4 000 kg, 5 min venting = 180 kg. Uforutsett i grunnordningen?'),a:[t2('200 kg','200 kg'),t2('180 kg','180 kg'),t2('120 kg','120 kg'),t2('400 kg','400 kg')],c:0,e:t2('The higher of 5 % of trip (200 kg) and 5 min holding (180 kg).','Den høyeste av 5 % av tur (200 kg) og 5 min venting (180 kg).')},
 {q:t2('Final reserve fuel for a turbine aeroplane (Part-CAT)?','Endelig reserve for turbinfly (Part-CAT)?'),a:[t2('30 min at holding speed at 1 500 ft above the aerodrome','30 min med ventefart i 1 500 ft over flyplassen'),t2('45 min at cruise','45 min i marsj'),t2('5 % of trip','5 % av tur'),t2('2 h at cruise','2 t i marsj')],c:0,e:t2('30 min for turbines; 45 min for pistons. Calculated at the expected landing mass, ISA.','30 min for turbin; 45 min for stempel. Beregnet med forventet landingsmasse, ISA.')},
 {q:t2('Which fuel covers a missed approach and the diversion?','Hvilket drivstoff dekker en avbrutt innflyging og diverteringen?'),a:[t2('Alternate fuel','Alternativdrivstoff'),t2('Contingency fuel','Uforutsett-drivstoff'),t2('Final reserve','Endelig reserve'),t2('Taxi fuel','Taksedrivstoff')],c:0,e:t2('Contingency covers en-route surprises; the final reserve is the last protected amount.','Uforutsett dekker overraskelser underveis; endelig reserve er den siste beskyttede mengden.')},
 {q:t2('When must you declare MAYDAY FUEL?','Når må du melde MAYDAY FUEL?'),a:[t2('When the predicted fuel at landing at the nearest suitable aerodrome is below the final reserve','Når beregnet drivstoff ved landing på nærmeste egnede flyplass er under endelig reserve'),t2('When the fuel on board is below the final reserve','Når drivstoffet om bord er under endelig reserve'),t2('When you lose the alternate','Når du mister alternativet'),t2('When the tanks are empty','Når tankene er tomme')],c:0,e:t2('It is about the prediction at landing. MINIMUM FUEL comes earlier: committed to one aerodrome, with no room for delay.','Det gjelder prognosen ved landing. MINIMUM FUEL kommer tidligere: forpliktet til én flyplass, uten rom for forsinkelse.')},
 {q:t2('A private VFR flight by day in a light aeroplane (Part-NCO). Final reserve?','En privat VFR-flyging om dagen i småfly (Part-NCO). Endelig reserve?'),a:[t2('30 minutes','30 minutter'),t2('45 minutes','45 minutter'),t2('10 minutes always','Alltid 10 minutter'),t2('None','Ingen')],c:0,e:t2('30 min by day VFR (10 min only for a local flight that stays in sight of the aerodrome); 45 min at night and IFR.','30 min dag VFR (10 min bare for en lokal flyging innen synsvidde av flyplassen); 45 min natt og IFR.')}
]),10);

/* ---------------- static strings, text, start ---------------- */
LAB.add({},{'Climb, cruise and fuel planning':'Stigning, marsj og drivstoffplanlegging','NORDAP Virtual Labs · Performance':'NORDAP Virtual Labs · Ytelse',
 '1 · Understand':'1 · Forstå','2 · Explore':'2 · Utforsk','3 · Test yourself':'3 · Test deg selv','Key concepts':'Nøkkelbegreper','Deep dive':'Dypdykk','The climb, cruise and fuel lab':'Stigning-, marsj- og drivstofflabben','Try it':'Prøv selv','Key points':'Det viktigste','Test yourself':'Test deg selv',
 'Controls':'Kontroller','Aircraft':'Fly','Flight':'Flyging','The flight':'Flygingen','More fuel':'Mer drivstoff','Scenarios':'Scenarier','Advanced':'Avansert','Rules':'Regler','Destination alternate':'Destinasjonsalternativ','Contingency':'Uforutsett','Mode':'Modus','Sections':'Seksjoner',
 'Drag and thrust against airspeed with the best climb speeds; fuel flow against airspeed with the best range and endurance speeds; and the fuel for a flight as a stack against the tank.':'Motstand og skyvekraft mot fart med de beste stigefartene; drivstofforbruk mot fart med fartene for beste rekkevidde og flytid; og drivstoffet for en flytur som en stabel mot tanken.'});
LAB.tx({lead:'Hvilken fart stiger brattest, hvilken stiger raskest, og hvilken kommer lengst på en tank drivstoff? Svarene er forskjellige for propell og jet, og vinden flytter dem. Bygg så drivstoffet for en flytur slik reglene krever, del for del, fra taxe til endelig reserve.'});
function texts(){
  el('kin').textContent=L(t2('The ideas behind climb, cruise and fuel.','Ideene bak stigning, marsj og drivstoff.'));
  el('xLead').textContent=L(t2('Pick the aircraft and a mode. In Climb and Cruise the curve is the idea: where the lines are furthest apart, or where a straight line from the origin just touches the curve. In Fuel, build the plan part by part.','Velg fly og modus. I Stigning og Marsj er kurven selve ideen: der linjene er lengst fra hverandre, eller der en rett linje fra origo så vidt berører kurven. I Drivstoff bygger du planen del for del.'));
  el('tryLead').textContent=L(t2('Work it out first, then check. "Check it in the model" shows you why.','Regn det ut først, og sjekk. «Sjekk i modellen» viser deg hvorfor.'));
  el('foot').innerHTML=L(t2('<b>Model and limitations.</b> Teaching model, not for flight or flight planning. Three generic aircraft with typical, rounded values (light single ≈ 1 100 kg, turboprop twin ≈ 21 t, jet twin ≈ 66 t); none are AFM, FCOM or flight-planning-system data. Parabolic drag polar with a simple wave-drag rise for the jet, ISA, thrust from power for propellers and nearly speed-independent thrust for the jet, constant BSFC/TSFC. Trip fuel is cruise fuel flow × time plus a fixed climb allowance; holding fuel flows are fixed per type. The fuel rules follow the EASA basic fuel scheme (Reg. (EU) 2021/1296, CAT.OP.MPA.181 and AMC1) and Part-NCO (NCO.OP.125) in simplified form; the operator’s approved fuel scheme and the current regulations always apply.','<b>Modell og begrensninger.</b> Undervisningsmodell, ikke for flyging eller flyplanlegging. Tre generiske fly med typiske, avrundede verdier (lett enmotors ≈ 1 100 kg, turboprop tomotors ≈ 21 t, jet tomotors ≈ 66 t); ingen er AFM-, FCOM- eller flyplanleggingsdata. Parabolsk motstandspolar med en enkel bølgemotstand for jet, ISA, skyvekraft fra effekt for propell og nesten fartsuavhengig skyvekraft for jet, konstant BSFC/TSFC. Turdrivstoff er marsjforbruk × tid pluss et fast stigetillegg; forbruket i venting er fast per type. Drivstoffreglene følger EASAs grunnordning (forordning (EU) 2021/1296, CAT.OP.MPA.181 og AMC1) og Part-NCO (NCO.OP.125) i forenklet form; operatørens godkjente drivstoffordning og gjeldende regelverk gjelder alltid.'));
  el('ddH').textContent=L(t2('Deep dive','Dypdykk')); }
function all(){ texts(); drawTabs(); drawPre(); drawTask(); drawDD(); drawTake(); upd(); }
LAB.onLang(all);
document.addEventListener('labdepth',all);
LAB.start('fpl');
setType('jet'); setMode('climb'); all();
/* Reset (the shell's button in the viewport bar): starting values, same mode */
const keepS=LAB.keep(S);
LAB.reset(()=>{ const m=S.mode; keepS(); setType(S.type); setMode(m); all(); });
/* the PNR fold follows the plan */
const _upd=upd; upd=function(){ _upd(); if(S.mode==='fuel') ddLater(); };
/* old anchors (flight planning page and the old performance page) */
const HM={'#fuel':'fuel','#cruise':'cruise','#climb':'climb'}, HD={'#alternates':'dd-alternates','#inflight':'dd-inflight','#tanker':'dd-tanker','#atc':'dd-atc','#ops':'dd-ops','#dd-enroute':'dd-enroute','#dd-pnr':'dd-pnr','#dd-scheme':'dd-scheme','#dd-ci':'dd-ci','#dd-curves':'dd-curves','#dd-alt':'dd-alt'};
if(HM[location.hash]){ setMode(HM[location.hash]); requestAnimationFrame(()=>el('fpVp').scrollIntoView({block:'start'})); }
if(HD[location.hash]){ if(depth()==='short') LAB.setDepth('deep'); requestAnimationFrame(()=>{ const d=el(HD[location.hash]); if(d){ d.open=true; d.scrollIntoView({block:'center'}); } }); }
})();
