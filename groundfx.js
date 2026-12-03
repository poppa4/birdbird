/* NORDAP – groundfx.js (section #ground of cfd.html): Wingtip vortices, seen from behind.
   Ported from the original wind-tunnel wake panel and extended. A discrete vortex method in the Trefftz plane: the free
   vortex sheet behind an elliptically loaded wing is split into N smoothed point vortices (Krasny blobs) that move each
   other. The sheet rolls up from the tips into two cores with spacing b0 = (π/4)b, which sink at w0 = Γ0 / (2π b0).
   The ground is a wall, modelled with mirror vortices, so near the runway the cores stop sinking and move apart; a
   crosswind carries them sideways. The smoke is passive particles. Γ0 = W / (ρ V b0): heavy and slow gives the strongest
   wake; with flaps and gear out the wake breaks up sooner (FAA AIM 7-4-3). The generating aircraft is chosen by RECAT-EU
   category with typical mass, span and speed (no type named). MODEL, typical values. */
(function(){
'use strict';
if(!window.LAB||!window.VLab) return;
const {L,nf}=LAB, el=id=>document.getElementById(id), P=window.VLab, DEG=Math.PI/180;
const KT=0.514444, G0=9.81;
/* RECAT-EU wake turbulence categories (EUROCONTROL, approved by EASA: AMC7 to ATS.TR.220, Regulation (EU) 2020/469).
   The masses, spans and speeds are typical for the category, for teaching; no aircraft type is implied. */
const AC={
  A:{n:{en:'CAT-A Super Heavy',no:'CAT-A Super Heavy'},icao:'J',m:560000,b:80,v0:140},
  B:{n:{en:'CAT-B Upper Heavy',no:'CAT-B Upper Heavy'},icao:'H',m:340000,b:65,v0:150},
  C:{n:{en:'CAT-C Lower Heavy',no:'CAT-C Lower Heavy'},icao:'H',m:200000,b:50,v0:145},
  D:{n:{en:'CAT-D Upper Medium',no:'CAT-D Upper Medium'},icao:'M',m:75000,b:35,v0:140},
  E:{n:{en:'CAT-E Lower Medium',no:'CAT-E Lower Medium'},icao:'M',m:40000,b:27,v0:125},
  F:{n:{en:'CAT-F Light',no:'CAT-F Light'},icao:'L',m:6000,b:16,v0:110}
};
Object.keys(AC).forEach(k=>{ const a=AC[k]; a.mr=[Math.round(a.m*0.55/500)*500,a.m]; a.v=[Math.round(a.v0*0.85),Math.round(a.v0*1.7)]; a.kt=a.v0; });
const S={ac:'D',cfg:'dirty',h:1000,xw:0};
const ac=()=>AC[S.ac];
const short=k=>'CAT-'+k;
function rearview(g,cx,cy,k,key,gear,col){
  const A=P.AIRCRAFT[key], m=A.model, s=A.b/2, td=Math.tan(A.dih*DEG); col=col||'#d5dbe0';
  let hw=0,hh=0; for(const r of m.st){ hw=Math.max(hw,r[1]); hh=Math.max(hh,0.5*(r[2]-r[3])); }
  const fz=cy+m.zw*k, rootT=0.14*A.cr, tipT=0.11*A.ct;
  g.save(); g.fillStyle=col;
  g.beginPath(); g.moveTo(cx-hw*k,cy-rootT*k*0.5); g.lineTo(cx-s*k,cy-s*k*td-tipT*k*0.5); g.lineTo(cx-s*k,cy-s*k*td+tipT*k*0.5); g.lineTo(cx-hw*k,cy+rootT*k*0.5);
  g.lineTo(cx+hw*k,cy+rootT*k*0.5); g.lineTo(cx+s*k,cy-s*k*td+tipT*k*0.5); g.lineTo(cx+s*k,cy-s*k*td-tipT*k*0.5); g.lineTo(cx+hw*k,cy-rootT*k*0.5); g.closePath(); g.fill();
  if(m.winglet) for(const sg of [-1,1]){ const tx=cx+sg*s*k, ty=cy-s*k*td, h=m.winglet.h*k, c=m.winglet.cant*DEG; g.strokeStyle=col; g.lineWidth=Math.max(1,0.18*k); g.beginPath(); g.moveTo(tx,ty); g.quadraticCurveTo(tx+sg*0.25*h,ty-0.15*h,tx+sg*h*Math.cos(c),ty-h*Math.sin(c)); g.stroke(); }
  if(m.vt){ const v=m.vt, z0=fz-v.z*k; g.fillRect(cx-0.06*v.c0*k,z0-v.h*k,0.12*v.c0*k,v.h*k); }
  if(m.ht){ const h=m.ht, zt=fz-h.z*k, hs=h.span/2*k, dd=Math.tan((h.dih||0)*DEG); g.beginPath(); g.moveTo(cx,zt-0.06*h.c0*k); g.lineTo(cx-hs,zt-hs*dd-0.03*h.c0*k); g.lineTo(cx-hs,zt-hs*dd+0.03*h.c0*k); g.lineTo(cx,zt+0.06*h.c0*k); g.lineTo(cx+hs,zt-hs*dd+0.03*h.c0*k); g.lineTo(cx+hs,zt-hs*dd-0.03*h.c0*k); g.closePath(); g.fill(); }
  g.beginPath(); g.ellipse(cx,fz,hw*k,hh*k,0,0,7); g.fill();
  for(const n of (m.nac||[])) for(const sg of [-1,1]){ const ex=cx+sg*n.y*k, ey=cy-(n.y*td+n.dz)*k;
    if(gear&&key!=='a320'){ const gb=cy+1.2*k; g.strokeStyle='#8e979f'; g.lineWidth=Math.max(1.5,0.08*n.r*k+1); g.beginPath(); g.moveTo(ex,ey); g.lineTo(ex,gb); g.stroke(); g.fillStyle='#1d2227'; g.fillRect(ex-0.18*k,gb-0.3*k,0.36*k,0.6*k); g.fillStyle=col; }
    if(n.tp){ g.save(); g.globalAlpha*=0.22; g.beginPath(); g.arc(ex,ey,A.prop.d/2*k,0,7); g.fill(); g.restore(); g.beginPath(); g.arc(ex,ey,n.r*k,0,7); g.fill(); }
    else { g.beginPath(); g.arc(ex,ey,n.r*k,0,7); g.fill(); g.fillStyle='#363d44'; g.beginPath(); g.arc(ex,ey,0.52*n.r*k,0,7); g.fill(); g.fillStyle=col; } }
  if(gear&&key==='a320') for(const sg of [-1,1]){ const gx=cx+sg*3.8*k, gb=cy+2.3*k; g.strokeStyle='#8e979f'; g.lineWidth=Math.max(1.5,0.22*k); g.beginPath(); g.moveTo(gx,cy+0.2*k); g.lineTo(gx,gb); g.stroke();
    g.fillStyle='#1d2227'; g.fillRect(gx-0.75*k,gb-0.55*k,0.6*k,1.1*k); g.fillRect(gx+0.15*k,gb-0.55*k,0.6*k,1.1*k); }
  g.restore();
}

const css=`
.wk{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:14px;margin-top:14px;align-items:start}
@media (max-width:1000px){.wk{grid-template-columns:minmax(0,1fr)}}
.wk-vp{position:relative;background:#0a1017;border-radius:6px;overflow:hidden;border:1px solid #1c2731}
.wk-vp canvas{display:block;width:100%;aspect-ratio:16/9}
@media (max-width:640px){.wk-vp canvas{aspect-ratio:4/4.2}.wk-bt{top:auto;bottom:10px;left:10px;right:auto}}
.wk-bt{position:absolute;right:10px;top:10px;display:flex;gap:6px}
.wk-bt button{font:600 12px/1 var(--f-body,inherit);background:rgba(18,24,31,.85);color:#e6ebef;border:1px solid rgba(255,255,255,.18);border-radius:4px;padding:7px 10px;cursor:pointer}
.wk-bt button:hover{border-color:rgba(255,255,255,.45)}
.wk-tag{position:absolute;right:10px;bottom:10px;font:600 10px/1 var(--f-mono,monospace);letter-spacing:.08em;color:#c9a227;border:1px solid rgba(201,162,39,.45);border-radius:2px;padding:3px 5px}
.wk-side{background:var(--sheet,#fff);border:1px solid var(--rule-2,#DCE3E6);border-radius:6px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.wk-side .seg{display:flex;flex-wrap:wrap}
#wkGen .seg button{flex:1;min-width:0}
.wk-cat{margin-top:6px;font:600 13px/1.3 var(--f-body,inherit);color:var(--ink,#13202A)}
.wk-k{font:600 11px/1 var(--f-mono,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3,#6A7884)}
.wk-rd{display:grid;grid-template-columns:1fr auto;gap:6px 12px;font-size:13.5px;border-top:1px solid var(--rule-2,#DCE3E6);padding-top:10px}
.wk-rd .h{grid-column:1/-1;font:600 11px/1 var(--f-mono,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3,#6A7884)}
.wk-rd span{color:var(--ink-2,#4C5B66)}.wk-rd b{font:600 14px/1.3 var(--f-mono,monospace);text-align:right;color:var(--ink,#13202A)}
.wk-rd b.hl{color:#b3261e}
.wk-meter{margin-top:12px}.wk-meter canvas{display:block;width:100%;height:84px}
.wk-see{font-size:15px;line-height:1.55;margin:10px 0 0;max-width:90ch}
.wk-notes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px;margin-top:16px;border-top:1px solid var(--ink,#13202A)}
@media (max-width:900px){.wk-notes{grid-template-columns:minmax(0,1fr)}}
.wk-notes div{padding:12px 0;border-bottom:1px solid var(--rule-2,#DCE3E6);font-size:14px;line-height:1.55;color:var(--ink-2,#4C5B66)}
.wk-notes b{display:block;color:var(--ink,#13202A);font-size:15px;margin-bottom:3px}
`;
const stl=document.createElement('style'); stl.textContent=css; document.head.appendChild(stl);
let sec=el('ground'); if(!sec){ sec=document.createElement('section'); sec.className='card'; sec.id='ground'; sec.dataset.step='explore'; }
sec.innerHTML=`<div class="eyebrow"></div><h2 id="wkH"></h2><p class="lead" id="wkL"></p>
<div class="wk">
  <div><div class="wk-vp"><canvas id="wakeCv" role="img"></canvas><div class="wk-bt"><button type="button" id="wkPlay"></button><button type="button" id="wkReset"></button></div><span class="wk-tag">MODEL</span></div>
    <div class="wk-meter"><canvas id="wkMt" aria-label="Vortex strength compared"></canvas></div>
    <p class="wk-see" id="wkSee"></p></div>
  <aside class="wk-side" aria-label="Wake controls"><div class="wk-k" id="wkK"></div><div id="wkGen"></div><div id="wkCfg"></div><div id="wakeCtl"></div><div class="wk-rd" id="wakeRead"></div></aside>
</div>
<div class="wk-notes" id="wkNotes"></div>`;
if(!sec.parentNode){ const quiz=el('quiz'); if(quiz) quiz.before(sec); else (document.querySelector('.atl-main')||document.body).appendChild(sec); }

/* ---------------- the wake, seen from behind (discrete vortex method) ---------------- */
const WAKE=(function(){
  const cv=el('wakeCv'), ctx=cv.getContext('2d');
  const ps={play:true,t:0,rate:4};
  let W=0,H=0,dpr=1,vis=false,prm=null,seeded=false;
  const LOWW=(window.innerWidth<=640)||((navigator.hardwareConcurrency||4)<=4);
  const NV=LOWW?36:48, vy=new Float64Array(NV), vz=new Float64Array(NV), vg=new Float64Array(NV), ky=new Float64Array(NV), kz=new Float64Array(NV);
  let nv=NV, delta=1, lumped=false;
  const NS=LOWW?1000:1600, NA=LOWW?160:260, NPw=NS+NA;
  const px=new Float32Array(NPw), pz=new Float32Array(NPw), ox=new Float32Array(NPw), oz=new Float32Array(NPw), pa=new Float32Array(NPw);
  const view={cy:0,cz:0,half:30};
  const V=[{y:0,z:0},{y:0,z:0}];
  function params(){
    const a=ac(), atm=P.atmosphere(0,0), tas=a.kt*KT/Math.sqrt(atm.sigma);
    const b=a.b, b0=Math.PI/4*b, G=a.m*G0/(atm.rho*tas*b0), w0=G/(2*Math.PI*b0), rc=0.045*b;
    return {b,b0,G,w0,rc,t0:b0/w0,vmax:G/(4*Math.PI*rc),tas,hm:S.h*0.3048,xw:S.xw*KT,troll:0.18*b*b/G};
  }
  /* decay: steady for 2.5 t0 (clean) or 1.6 t0 (flaps and gear), then exponential */
  function circ(t){ const p=prm, tt=t/p.t0, k=S.cfg==='clean'?2.5:1.6, d=S.cfg==='clean'?1.8:1.1; return tt<k?1:Math.exp(-(tt-k)/d); }
  function reset(){
    prm=params(); ps.t=0; lumped=false; nv=NV;
    const s=prm.b/2; delta=0.035*s;
    for(let k=0;k<NV;k++){ const y0=-s*Math.cos(Math.PI*k/NV), y1=-s*Math.cos(Math.PI*(k+1)/NV), Gm=y=>prm.G*Math.sqrt(Math.max(0,1-(y/s)*(y/s)));
      vy[k]=0.5*(y0+y1); vz[k]=0; vg[k]=Gm(y0)-Gm(y1); ky[k]=vy[k]; kz[k]=0; }
    /* the same view width for every aircraft, so a small wake looks small and a big one big */
    view.half=0.82*AC.B.b; view.cy=0; view.cz=-view.half*0.12;
    seeded=false; if(W>0) seedAll(); readouts(true); meter();
  }
  function seedAll(){ const s=prm.b/2, NC2=Math.floor(NS*0.35);
    for(let i=0;i<NS;i++){
      if(i<NC2){ const sg=i%2?1:-1, r=Math.sqrt(Math.random())*0.06*s, a=Math.random()*6.283; px[i]=sg*0.985*s+r*Math.cos(a); pz[i]=r*Math.sin(a); }
      else { const u=Math.random()*2-1, y=s*Math.sign(u)*Math.pow(Math.abs(u),0.35); px[i]=y; pz[i]=(Math.random()+Math.random()-1)*0.02*s*(0.4+Math.abs(u)); }
      ox[i]=px[i]; oz[i]=pz[i]; pa[i]=Math.random(); }
    for(let i=NS;i<NPw;i++) seedAmb(i); seeded=true; }
  function seedAmb(i){ const hw=view.half, hh=hw*H/Math.max(W,1); px[i]=view.cy+(Math.random()*2-1)*hw; pz[i]=view.cz+(Math.random()*2-1)*hh; ox[i]=px[i]; oz[i]=pz[i]; pa[i]=0; }
  function vel(y,z,sc,skip,o){
    const zg=-prm.hm, d2=delta*delta; let u=0,w=0;
    for(let k=0;k<nv;k++){
      if(k!==skip){ const dy=y-ky[k], dz=z-kz[k], r2=dy*dy+dz*dz+d2, f=vg[k]*sc/(2*Math.PI*r2); u-=f*dz; w+=f*dy; }
      const dy=y-ky[k], dz=z-(2*zg-kz[k]), r2=dy*dy+dz*dz+d2, f=-vg[k]*sc/(2*Math.PI*r2); u-=f*dz; w+=f*dy; }
    o[0]=u+prm.xw; o[1]=w;
  }
  const tmp=[0,0], t2=[0,0], ua=new Float64Array(NV), wa2=new Float64Array(NV);
  function stepV(h,sc){
    for(let k=0;k<nv;k++){ ky[k]=vy[k]; kz[k]=vz[k]; }
    for(let k=0;k<nv;k++){ vel(vy[k],vz[k],sc,k,tmp); ua[k]=tmp[0]; wa2[k]=tmp[1]; }
    for(let k=0;k<nv;k++){ ky[k]=vy[k]+ua[k]*h/2; kz[k]=vz[k]+wa2[k]*h/2; }
    const mu=new Float64Array(nv), mw=new Float64Array(nv);
    for(let k=0;k<nv;k++){ vel(ky[k],kz[k],sc,k,tmp); mu[k]=tmp[0]; mw[k]=tmp[1]; }
    for(let k=0;k<nv;k++){ vy[k]+=mu[k]*h; vz[k]=Math.max(vz[k]+mw[k]*h,-prm.hm+delta); }
    for(let k=0;k<nv;k++){ ky[k]=vy[k]; kz[k]=vz[k]; }
  }
  function lump(){
    const nt=Math.max(4,Math.round(nv/8)), Lf={y:0,z:0,a:0,g:0}, R={y:0,z:0,a:0,g:0};
    for(let k=0;k<nv;k++){ const Q=vg[k]<0?Lf:R; Q.g+=vg[k]; }
    for(let k=0;k<nt;k++){ for(const [Q,j] of [[Lf,k],[R,nv-1-k]]){ const a=Math.abs(vg[j]); Q.y+=vy[j]*a; Q.z+=vz[j]*a; Q.a+=a; } }
    vy[0]=Lf.y/Lf.a; vz[0]=Lf.z/Lf.a; vg[0]=Lf.g; vy[1]=R.y/R.a; vz[1]=R.z/R.a; vg[1]=R.g; nv=2; delta=prm.rc; lumped=true;
    for(let k=0;k<nv;k++){ ky[k]=vy[k]; kz[k]=vz[k]; }
  }
  function centroids(){ const Lf={y:0,z:0,a:0}, R={y:0,z:0,a:0};
    for(let k=0;k<nv;k++){ const Q=vg[k]<0?Lf:R, a=Math.abs(vg[k]); Q.y+=vy[k]*a; Q.z+=vz[k]*a; Q.a+=a; }
    V[0].y=Lf.y/(Lf.a||1); V[0].z=Lf.z/(Lf.a||1); V[1].y=R.y/(R.a||1); V[1].z=R.z/(R.a||1); }
  function rateNow(){ const tr=prm.troll, r0=0.5; return ps.t<1.2*tr? r0 : ps.t<3.2*tr? r0+(ps.rate-r0)*(ps.t-1.2*tr)/(2*tr) : ps.rate; }
  function step(dt){
    const sc=circ(ps.t), umax=prm.G/(2*Math.PI*delta), hmax=Math.max(1e-4,0.25*delta/umax);
    const n=Math.min(lumped?40:120,Math.max(1,Math.ceil(dt/hmax))), h=dt/n;
    const om=prm.G*sc/(2*Math.PI*delta*delta), hpMax=Math.max(h,0.3/om), m=Math.max(1,Math.floor(hpMax/h),Math.ceil(n/2));
    let acc=0;
    for(let s=0;s<n;s++){ stepV(h,sc); acc+=h; if((s+1)%m===0||s===n-1){ moveP(sc,acc); acc=0; } }
    ps.t+=dt;
    if(!lumped && ps.t>6*prm.troll) lump();
    centroids();
    if(ps.t>Math.max(90,7*prm.t0)) reset();
  }
  function moveP(sc,hp){
    const cap=view.half*0.03, dfk=Math.sqrt(hp)*0.05*Math.sqrt(prm.G/40);
    for(let i=0;i<NPw;i++){
      if(i>=NS){ ox[i]=px[i]; oz[i]=pz[i]; }
      vel(px[i],pz[i],sc,-1,tmp); vel(px[i]+tmp[0]*hp/2,pz[i]+tmp[1]*hp/2,sc,-1,t2);
      let dy=t2[0]*hp, dz=t2[1]*hp; const Ln=Math.hypot(dy,dz); if(Ln>cap){ dy*=cap/Ln; dz*=cap/Ln; }
      const df=i<NS?dfk:0; px[i]+=dy+(Math.random()-0.5)*df; pz[i]+=dz+(Math.random()-0.5)*df; pa[i]+=hp;
      if(pz[i]<-prm.hm) pz[i]=-prm.hm+0.05;
      if(i>=NS && (Math.abs(px[i]-view.cy)>view.half*1.02||Math.abs(pz[i]-view.cz)>view.half*H/W*1.02||Math.random()<0.002)) seedAmb(i);
    }
  }
  function resize(){ dpr=Math.min(window.devicePixelRatio||1,2); W=cv.clientWidth; H=cv.clientHeight; cv.width=W*dpr; cv.height=H*dpr; seeded=false; }
  new ResizeObserver(resize).observe(cv);
  new IntersectionObserver(es=>{ vis=es[0].isIntersecting; }).observe(cv);
  const dot=(function(){ const c=document.createElement('canvas'); c.width=c.height=32; const g=c.getContext('2d'), r=g.createRadialGradient(16,16,0,16,16,16);
    r.addColorStop(0,'rgba(240,244,248,1)'); r.addColorStop(0.5,'rgba(240,244,248,.35)'); r.addColorStop(1,'rgba(240,244,248,0)'); g.fillStyle=r; g.fillRect(0,0,32,32); return c; })();
  function frame(dt){
    if(!vis||!W) return;
    if(!prm) reset();
    if(!seeded) seedAll();
    if(ps.play) step(dt*rateNow());
    const hw=view.half, hh=hw*H/W, my=(V[0].y+V[1].y)/2, mz=(V[0].z+V[1].z)/2;
    view.cy+=(my-view.cy)*0.04; view.cz+=(Math.max(mz,-prm.hm+hh*0.75)-view.cz)*0.04;
    draw(); readouts(false);
  }
  function niceStep(v){ const p=Math.pow(10,Math.floor(Math.log10(v))), n=v/p; return (n<1.5?1:n<3?2:n<7?5:10)*p; }
  function draw(){
    const g=ctx, hw=view.half, hh=hw*H/W, X=y=>(y-view.cy+hw)/(2*hw)*W, Y=z=>(view.cz+hh-z)/(2*hh)*H, Sx=W/(2*hw), narrow=W<560;
    g.setTransform(dpr,0,0,dpr,0,0);
    const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#0a1017'); sky.addColorStop(1,'#141c25'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const stepM=niceStep(hh*2/6*3.28084)/3.28084;
    g.font='10px "IBM Plex Mono", monospace'; g.lineWidth=1;
    for(let z=Math.ceil((view.cz-hh)/stepM)*stepM; z<=view.cz+hh; z+=stepM){ g.strokeStyle='rgba(120,140,160,.08)'; g.beginPath(); g.moveTo(0,Y(z)+0.5); g.lineTo(W,Y(z)+0.5); g.stroke();
      g.fillStyle='#5e6d7c'; g.textAlign='left'; g.textBaseline='bottom'; g.fillText((z<=0?'−':'+')+nf(Math.abs(z)*3.28084,0)+' ft',4,Y(z)-2); }
    const zg=-prm.hm;
    if(Y(zg)<H){ const gy=Y(zg), gg=g.createLinearGradient(0,gy,0,H); gg.addColorStop(0,'#1d2620'); gg.addColorStop(1,'#0e130f'); g.fillStyle=gg; g.fillRect(0,gy,W,H-gy);
      g.fillStyle='#2b3134'; g.fillRect(X(-22.5),gy,X(22.5)-X(-22.5),5); g.fillStyle='#d9dde0'; for(const y of [-21.5,21.5]) g.fillRect(X(y)-1,gy,2,3);
      g.fillStyle='#ffd88a'; for(let y=-22.5;y<=22.5;y+=7.5){ g.globalAlpha=0.8; g.beginPath(); g.arc(X(y),gy-1,1.6,0,7); g.fill(); } g.globalAlpha=1;
      g.fillStyle='#9fb3a6'; g.textAlign='center'; g.textBaseline='top'; g.fillText(L({en:'Runway',no:'Rullebane'}),X(0),gy+8); }
    g.strokeStyle='rgba(127,203,232,.3)'; g.setLineDash([5,5]); g.beginPath(); g.moveTo(0,Y(0)); g.lineTo(W,Y(0)); g.stroke(); g.setLineDash([]);
    if(Y(0)>0&&Y(0)<H){ g.fillStyle='#7fcbe8'; g.textAlign='right'; g.textBaseline='bottom'; g.fillText(L({en:'Flight path',no:'Flybane'}),W-6,Y(0)-3); g.save(); g.globalAlpha=0.55; rearview(g,X(0),Y(0),Sx*ac().b/P.AIRCRAFT.a320.b,'a320',S.cfg==='dirty','#c9d1d8'); g.restore(); }
    g.lineWidth=1;
    { const B=[[],[],[],[]];
      for(let i=NS;i<NPw;i++){ const d=Math.hypot(px[i]-ox[i],pz[i]-oz[i])*Sx; if(d<0.2) continue; const a=Math.min(0.35,0.08+d*0.08)*Math.min(1,pa[i]*2); B[Math.min(3,Math.floor(a/0.09))].push(i); }
      for(let b=0;b<4;b++){ if(!B[b].length) continue; g.strokeStyle=`rgba(127,203,232,${0.05+b*0.09})`; g.beginPath(); for(const i of B[b]){ g.moveTo(X(ox[i]),Y(oz[i])); g.lineTo(X(px[i]),Y(pz[i])); } g.stroke(); } }
    const sz=Math.max(2.8,Math.min(8,0.26*Sx));
    g.globalAlpha=0.17; for(let i=0;i<NS;i++) g.drawImage(dot,X(px[i])-sz,Y(pz[i])-sz,2*sz,2*sz);
    g.globalAlpha=1;
    const tag=(t,x,y,col)=>{ g.font='600 11px "Public Sans", system-ui, sans-serif'; const w=g.measureText(t).width; x=Math.max(w/2+8,Math.min(W-w/2-8,x)); y=Math.max(30,Math.min(H-12,y)); g.fillStyle='rgba(13,19,25,.8)'; g.fillRect(x-w/2-5,y-9,w+10,18); g.fillStyle=col; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,x,y); };
    const m=(V[0].z+V[1].z)/2, sep=V[1].y-V[0].y;
    tag(L({en:'Downwash',no:'Nedvind'}),X((V[0].y+V[1].y)/2),Y(m),'#ffcab8');
    tag(L({en:'Upwash',no:'Oppvind'}),X(V[1].y+Math.max(8,sep*0.55)),Y(m),'#b9ceff'); tag(L({en:'Upwash',no:'Oppvind'}),X(V[0].y-Math.max(8,sep*0.55)),Y(m),'#b9ceff');
    tag(L({en:'Vortex core',no:'Virvelkjerne'}),X(V[1].y),Y(V[1].z)-Math.max(26,prm.rc*Sx*4+14),'#ec5a47');
    if(!lumped && ps.t<3*prm.troll) tag(L({en:'Rolling up',no:'Rullen begynner'}),X(V[0].y),Y(V[0].z)-30,'#e2e8ee');
    g.font=(narrow?'10px':'11px')+' "IBM Plex Mono", monospace'; g.textAlign='left'; g.textBaseline='top'; g.fillStyle='#e2e8ee';
    g.fillText(`t = ${nf(ps.t,1)} s · ${L({en:'vortices',no:'virvlene er'})} ${nf(-m*3.28084,0)} ft ${L({en:'below the flight path',no:'under flybanen'})}${narrow?'':' · '+L({en:'shown at ',no:'vist i '})+nf(rateNow(),rateNow()<1?2:0)+'× '+L({en:'speed',no:'fart'})}`,8,6);
  }
  let lastRO=0;
  function readouts(force){
    const now=performance.now(); if(!force&&now-lastRO<250) return; lastRO=now; if(!prm) return;
    const p=prm, a=ac(), m=(V[0].z+V[1].z)/2, R=(k,v,c)=>`<span>${L(k)}</span><b class="${c||''}">${v}</b>`;
    el('wakeRead').innerHTML=`<div class="h">${L({en:'Vortex strength',no:'Virvelstyrke'})}</div>`+
      R({en:'Circulation Γ₀',no:'Sirkulasjon Γ₀'},nf(p.G,0)+' m²/s','hl')+R({en:'Peak swirl speed',no:'Maks virvelfart'},nf(p.vmax/KT,0)+' kt','hl')+
      R({en:'Sink rate',no:'Synkerate'},nf(p.w0*196.85,0)+' ft/min')+R({en:'Vortex spacing',no:'Virvelavstand'},nf(p.b0,1)+' m')+
      R({en:'Below the flight path',no:'Under flybanen'},nf(-m*3.28084,0)+' ft')+R({en:'Moved sideways',no:'Sideforskyvning'},nf((V[0].y+V[1].y)/2,0)+' m')+
      R({en:'Strength left',no:'Styrke igjen'},nf(circ(ps.t)*100,0)+' %')+
      R({en:'Wake category',no:'Vakekategori'},'RECAT-EU '+S.ac+' · ICAO '+a.icao);
  }
  el('wkPlay').addEventListener('click',()=>{ ps.play=!ps.play; btns(); });
  el('wkReset').addEventListener('click',()=>reset());
  function btns(){ el('wkPlay').textContent=ps.play?L({en:'Pause',no:'Pause'}):L({en:'Play',no:'Spill av'}); el('wkReset').textContent=L({en:'Restart',no:'Start på nytt'}); }
  let last=performance.now(); (function loop(t){ requestAnimationFrame(loop); const dt=Math.min(0.05,(t-last)/1000); last=t; frame(dt); })(performance.now());
  return {reset,btns,params:()=>prm};
})();

/* ---------- controls ---------- */
function mkCtl(){
  el('wkGen').innerHTML=''; el('wkCfg').innerHTML=''; const box=el('wakeCtl'); box.innerHTML=''; const a=ac();
  const g1=document.createElement('div'); el('wkGen').appendChild(g1);
  LAB.seg(g1,Object.keys(AC).map(k=>[k,k]),S.ac,v=>{ S.ac=v; mkCtl(); WAKE.reset(); });
  const nm=document.createElement('div'); nm.className='wk-cat'; nm.textContent=L(a.n)+' · '+L({en:'ICAO ',no:'ICAO '})+a.icao; el('wkGen').appendChild(nm);
  const g2=document.createElement('div'); el('wkCfg').appendChild(g2);
  LAB.seg(g2,[['clean',L({en:'Clean',no:'Ren'})],['dirty',L({en:'Flaps and gear',no:'Klaffer og understell'})]],S.cfg,v=>{ S.cfg=v; WAKE.reset(); });
  LAB.slider(box,{label:L({en:'Airspeed (IAS)',no:'Indikert fart (IAS)'}),min:a.v[0],max:a.v[1],step:1,v:a.kt,f:v=>nf(v,0)+' kt',on:v=>{ a.kt=v; WAKE.reset(); }});
  LAB.slider(box,{label:L({en:'Mass',no:'Masse'}),min:a.mr[0],max:a.mr[1],step:500,v:a.m,f:v=>nf(v/1000,v<20000?1:0)+' t',on:v=>{ a.m=v; WAKE.reset(); }});
  LAB.slider(box,{label:L({en:'Height above the ground',no:'Høyde over bakken'}),min:50,max:3000,step:25,v:S.h,f:v=>nf(v,0)+' ft',on:v=>{ S.h=v; WAKE.reset(); }});
  LAB.slider(box,{label:L({en:'Crosswind',no:'Sidevind'}),min:-15,max:15,step:1,v:S.xw,f:v=>(v>0?'+':'')+nf(v,0)+' kt',on:v=>{ S.xw=v; WAKE.reset(); }});
}
/* strength compared on a log scale: the three aircraft at maximum mass and minimum speed, and the case on screen */
const MT=LAB.fit(el('wkMt'),()=>meter(),2);
function meter(){
  if(!MT) return; const g=MT.ctx, W=MT.w, H=MT.h; if(!W) return; g.clearRect(0,0,W,H);
  const lo=Math.log10(20), hi=Math.log10(2500), X=v=>14+(Math.log10(Math.max(20,Math.min(2500,v)))-lo)/(hi-lo)*(W-28), y=36;
  const gr=g.createLinearGradient(14,0,W-14,0); [[0,'#14324f'],[0.4,'#2a9696'],[0.7,'#d6a038'],[1,'#e25434']].forEach(([o,c])=>gr.addColorStop(o,c));
  g.fillStyle=gr; g.fillRect(14,y-4,W-28,8);
  g.font='10px IBM Plex Mono, monospace'; g.fillStyle='#6A7884'; g.textAlign='center';
  [30,100,300,1000].forEach(v=>{ g.fillRect(X(v)-0.5,y+5,1,5); g.fillText(v+' m²/s',X(v),y+21); });
  const rho=P.atmosphere(0,0).rho, ref=k=>{ const a=AC[k]; return a.m*G0/(rho*a.v0*KT*Math.PI/4*a.b); };
  Object.keys(AC).forEach((k,i)=>{ const v=ref(k), nm=k, dy=0; g.fillStyle='#13202A'; g.beginPath(); g.moveTo(X(v),y-6); g.lineTo(X(v)-4,y-12); g.lineTo(X(v)+4,y-12); g.closePath(); g.fill(); g.fillText(nm,X(v),y-15-dy); });
  const p=WAKE.params(); if(p){ g.fillStyle='#B3261E'; g.beginPath(); g.arc(X(p.G),y,6,0,7); g.fill(); g.strokeStyle='#fff'; g.lineWidth=2; g.stroke(); }
  g.textAlign='start'; g.fillStyle='#4C5B66'; g.font='600 11px Public Sans, sans-serif';
  g.fillText(L({en:'Vortex strength Γ₀ · triangles: typical for each RECAT-EU category at approach · red: now',no:'Virvelstyrke Γ₀ · trekanter: typisk for hver RECAT-EU-kategori på innflyging · rød: nå'}),14,H-4);
}
function text(){
  el('wkH').textContent=L({en:'Wingtip vortices and wake turbulence',no:'Vingetippvirvler og vaketurbulens'}); el('wkK').textContent=L({en:'Generating aircraft · RECAT-EU category',no:'Flyet som lager vaken · RECAT-EU-kategori'});
  el('wkL').textContent=L({en:'The vortex pair behind the aircraft, seen from behind: watch the sheet roll up from the tips, sink below the flight path, spread out over the runway and drift with the wind. Same view width for every category.',
    no:'Virvelparet bak flyet, sett bakfra: se virvelflaten rulle seg opp fra tuppene, synke under flybanen, spre seg ut over rullebanen og drive med vinden. Samme bildebredde for alle kategoriene.'});
  el('wakeCv').setAttribute('aria-label',L({en:'Animation of the wingtip vortices seen from behind',no:'Animasjon av vingetippvirvler sett bakfra'}));
  el('wkSee').innerHTML=L({en:'<b>What to see:</b> make the aircraft heavy and slow and the cores get stronger and sink faster. Put it low over the runway: the ground stops the sinking and pushes the two vortices apart, 2–3 kt over the ground. Add a light crosswind and one vortex can stay over the runway.',
    no:'<b>Se etter:</b> gjør flyet tungt og sakte, så blir kjernene sterkere og synker raskere. Legg det lavt over banen: bakken stopper synkingen og presser de to virvlene fra hverandre, 2–3 kt over bakken. Legg på svak sidevind, så kan én virvel bli liggende over banen.'});
  el('wkNotes').innerHTML=[
    [{en:'Heavy, clean and slow',no:'Tung, ren og sakte'},{en:'Vortex strength rises in proportion to weight and falls with speed. Flaps and gear make a messier wake that decays sooner, so the strongest wake comes from a heavy aircraft that is clean and slow (FAA AIM 7-4-3).',no:'Virvelstyrken øker med vekten og faller med farten. Klaffer og understell gir en urolig vake som dør ut tidligere, så den sterkeste vaken kommer fra et tungt fly som er rent og sakte (FAA AIM 7-4-3).'}],
    [{en:'Where it goes',no:'Hvor den går'},{en:'The pair sinks several hundred ft/min and slows as it decays. Near the ground (within 100–200 ft) it moves sideways at 2–3 kt, so a light crosswind can hold one vortex over the runway.',no:'Paret synker flere hundre ft/min og bremser opp mens det dør ut. Nær bakken (innenfor 100–200 ft) beveger det seg sidelengs med 2–3 kt, så svak sidevind kan holde én virvel over banen.'}],
    [{en:'Separation in Europe',no:'Separasjon i Europa'},{en:"RECAT-EU (EUROCONTROL) splits the ICAO Heavy and Medium categories into Upper and Lower and adds Super Heavy: six categories, A to F, from MTOW and wingspan. EASA has approved its distance- and time-based minima as AMC7 to ATS.TR.220 of Regulation (EU) 2020/469. Pilots: stay at or above the leader's path, land beyond its touchdown point and lift off before its rotation point.",no:'RECAT-EU (EUROCONTROL) deler ICAO-kategoriene Heavy og Medium i Upper og Lower og legger til Super Heavy: seks kategorier, A til F, ut fra MTOW og spennvidde. EASA har godkjent minimaene basert på avstand og tid som AMC7 til ATS.TR.220 i forordning (EU) 2020/469. Piloter: hold deg på eller over flybanen til flyet foran, land etter touchdown-punktet og løft av før rotasjonspunktet.'}]
  ].map(([t,d])=>`<div><b>${L(t)}</b>${L(d)}</div>`).join('');
  WAKE.btns();
}
mkCtl(); text(); WAKE.reset();
if(LAB.onLang) LAB.onLang(()=>{ mkCtl(); text(); WAKE.reset(); });
})();
