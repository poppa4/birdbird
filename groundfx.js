/* NORDAP – groundfx.js (section #ground of cfd.html): the wake vortex lab.
   Two tip vortices behind the aircraft, seen from behind, drawn to the SAME scale for every aircraft so the differences
   are real: an A320 slow and heavy at the threshold against a DA42. The colour is the swirl speed in knots (fixed scale),
   the rings mark where the swirl exceeds 10 and 30 kt, and a following aircraft shows the roll the wake forces on it
   compared with what its ailerons can hold. Time behind the aircraft lets the pair sink and decay.
   MODEL, deliberately strong on screen (the swirl is drawn with a ×2 colour gain). Physics:
   elliptic loading, vortex spacing b' = (π/4)b, circulation Γ0 = W / (ρ V b'); Lamb–Oseen vortex
   v(r) = Γ/(2πr)·(1 − e^(−r²/rc²)), core radius rc = 0.02b growing with time; the pair sinks at w = Γ/(2π b');
   decay Γ(t) = Γ0·e^(−t/T), T = 120 s clean, 70 s with flaps and gear (a dirty configuration hastens decay, FAA AIM 7-4-3).
   Follower roll: strip theory on the follower's wing in the vortex flow, C_l = ∫ c·a0·(w/V)·y dy / (S·b), compared with a
   typical full-aileron C_l of 0.06. Typical values, not AFM data. Sources: FAA AIM 7-4 (heavy, clean and slow; sink rate
   of several hundred ft/min; lateral drift of 2–3 kt near the ground), ICAO Doc 4444 wake categories. */
(function(){
'use strict';
if(!window.LAB||!window.VLab) return;
const {L,nf}=LAB, el=id=>document.getElementById(id), P=window.VLab, DEG=Math.PI/180;
const FT=3.2808, KT=0.514444, G0=9.81, RHO=1.225;
const AC={
  a320:{n:'Airbus A320',S:122.6,h0:2.3,cat:'M',v:{clean:[140,250,210],dirty:[115,170,135]}},
  b200:{n:'King Air B200',S:28.2,h0:1.25,cat:'L',v:{clean:[110,250,160],dirty:[80,140,100]}},
  da42:{n:'Diamond DA42',S:16.29,h0:0.75,cat:'L',v:{clean:[80,180,110],dirty:[60,105,78]}}
};
Object.keys(AC).forEach(k=>{ const A=P.AIRCRAFT[k]; Object.assign(AC[k],{b:A.b,mr:A.massRange,m:A.massRange[1]}); AC[k].kt=AC[k].v.dirty[2]; });
const S={gen:'a320',cfg:'dirty',t:30,fol:'da42',fx:-14,gain:2};
const G=()=>AC[S.gen];
function wake(){
  const a=G(), V=a.kt*KT, W=a.m*G0, bp=Math.PI/4*a.b, G0v=W/(RHO*V*bp), T=S.cfg==='clean'?120:70, Gam=G0v*Math.exp(-S.t/T);
  const rc=0.02*a.b*Math.sqrt(1+S.t/20), w0=G0v/(2*Math.PI*bp);
  /* sink: the pair descends and slows as it decays (integral of w0·e^(−t/T)) */
  const depth=w0*T*(1-Math.exp(-S.t/T));
  const vmax=0.638*Gam/(2*Math.PI*rc), r10=Gam/(2*Math.PI*10*KT), r30=Gam/(2*Math.PI*30*KT);
  const q=0.5*RHO*V*V, CL=W/(q*a.S);
  return {V,W,bp,G0v,Gam,rc,w0,depth,vmax,r10,r30,CL,decay:Gam/G0v};
}
/* swirl speed (m/s) at (x,y) relative to the pair centre */
function swirl(x,y,wk){ let u=0,v=0; for(const [xv,sg] of [[-wk.bp/2,-1],[wk.bp/2,1]]){ const dx=x-xv, dy=y, r2=dx*dx+dy*dy+1e-6, f=(1-Math.exp(-r2/(wk.rc*wk.rc)))/(2*Math.PI*r2);
  u+=-sg*wk.Gam*dy*f; v+=sg*wk.Gam*dx*f; } return [u,v]; }
/* follower roll: strip theory over the follower's span, centred at (fx, 0) in the pair frame */
function rollRatio(wk){ const f=AC[S.fol], bf=f.b, c=f.S/bf, Vf=f.v.dirty[2]*KT, a0=5.7; let M=0; const n=60;
  for(let i=0;i<n;i++){ const y=-bf/2+(i+0.5)/n*bf, w=swirl(S.fx+y,0,wk)[1]; M+=c*a0*(w/Vf)*y*(bf/n); }
  const Cl=M/(f.S*bf); return {Cl,ratio:Math.abs(Cl)/0.06,dir:Cl>0?1:-1}; }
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
    if(gear&&key!=='a320'){ const gb=cy+AC[key].h0*k; g.strokeStyle='#8e979f'; g.lineWidth=Math.max(1.5,0.08*n.r*k+1); g.beginPath(); g.moveTo(ex,ey); g.lineTo(ex,gb); g.stroke(); g.fillStyle='#1d2227'; g.fillRect(ex-0.18*k,gb-0.3*k,0.36*k,0.6*k); g.fillStyle=col; }
    if(n.tp){ g.save(); g.globalAlpha*=0.22; g.beginPath(); g.arc(ex,ey,A.prop.d/2*k,0,7); g.fill(); g.restore(); g.beginPath(); g.arc(ex,ey,n.r*k,0,7); g.fill(); }
    else { g.beginPath(); g.arc(ex,ey,n.r*k,0,7); g.fill(); g.fillStyle='#363d44'; g.beginPath(); g.arc(ex,ey,0.52*n.r*k,0,7); g.fill(); g.fillStyle=col; } }
  if(gear&&key==='a320') for(const sg of [-1,1]){ const gx=cx+sg*3.8*k, gb=cy+AC.a320.h0*k; g.strokeStyle='#8e979f'; g.lineWidth=Math.max(1.5,0.22*k); g.beginPath(); g.moveTo(gx,cy+0.2*k); g.lineTo(gx,gb); g.stroke();
    g.fillStyle='#1d2227'; g.fillRect(gx-0.75*k,gb-0.55*k,0.6*k,1.1*k); g.fillRect(gx+0.15*k,gb-0.55*k,0.6*k,1.1*k); }
  g.restore();
}

/* ---------- markup ---------- */
const css=`
.wk{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;margin-top:14px;align-items:start}
@media (max-width:1000px){.wk{grid-template-columns:minmax(0,1fr)}}
.wk-vp{position:relative;background:#070b10;border-radius:6px;overflow:hidden;border:1px solid #1c2731}
.wk-vp canvas{display:block;width:100%;aspect-ratio:16/9}
@media (max-width:640px){.wk-vp canvas{aspect-ratio:4/4.4}}
.wk-tag{position:absolute;right:10px;bottom:10px;font:600 10px/1 var(--f-mono,monospace);letter-spacing:.08em;color:#c9a227;border:1px solid rgba(201,162,39,.45);border-radius:2px;padding:3px 5px}
.wk-side{background:var(--sheet,#fff);border:1px solid var(--rule-2,#DCE3E6);border-radius:6px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.wk-side .seg{display:flex;flex-wrap:wrap}
.wk-k{font:600 11px/1 var(--f-mono,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3,#6A7884);margin-top:4px}
.wk-rd{display:grid;grid-template-columns:1fr auto;gap:6px 12px;font-size:13.5px;border-top:1px solid var(--rule-2,#DCE3E6);padding-top:10px}
.wk-rd span{color:var(--ink-2,#4C5B66)}.wk-rd b{font:600 14px/1.3 var(--f-mono,monospace);text-align:right;color:var(--ink,#13202A)}
.wk-rd b.hl{color:#b3261e}
.wk-roll{border-radius:6px;padding:10px 12px;font-size:14px;line-height:1.45;background:#f3f5f6;border-left:4px solid #6A7884}
.wk-roll b{display:block;font-size:15px}
.wk-roll.bad{background:#fdecea;border-left-color:#b3261e}.wk-roll.warn{background:#fff6e5;border-left-color:#c77700}.wk-roll.ok{background:#eaf5ee;border-left-color:#2e7d32}
.wk-meter{margin-top:14px}
.wk-meter canvas{display:block;width:100%;height:84px}
.wk-see{font-size:15px;line-height:1.55;margin:10px 0 0;max-width:90ch}
.wk-notes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px;margin-top:16px;border-top:1px solid var(--ink,#13202A)}
@media (max-width:900px){.wk-notes{grid-template-columns:minmax(0,1fr)}}
.wk-notes div{padding:12px 0;border-bottom:1px solid var(--rule-2,#DCE3E6);font-size:14px;line-height:1.55;color:var(--ink-2,#4C5B66)}
.wk-notes b{display:block;color:var(--ink,#13202A);font-size:15px;margin-bottom:3px}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
let sec=el('ground'); if(!sec){ sec=document.createElement('section'); sec.className='card'; sec.id='ground'; sec.dataset.step='explore'; }
sec.innerHTML=`<div class="eyebrow"></div><h2 id="wkH"></h2><p class="lead" id="wkL"></p>
<div class="wk">
  <div><div class="wk-vp"><canvas id="wkCv" role="img"></canvas><span class="wk-tag">MODEL</span></div>
    <div class="wk-meter"><canvas id="wkMt" aria-label="Vortex strength compared"></canvas></div>
    <p class="wk-see" id="wkSee"></p></div>
  <aside class="wk-side" aria-label="Wake vortex controls">
    <div class="wk-k" id="wkK1"></div><div id="wkGen"></div><div id="wkCfg"></div><div id="wkCtl"></div>
    <div class="wk-rd" id="wkRd"></div>
    <div class="wk-k" id="wkK2"></div><div id="wkFol"></div><div id="wkCtl2"></div>
    <div class="wk-roll" id="wkRoll" aria-live="polite"></div>
  </aside>
</div>
<div class="wk-notes" id="wkNotes"></div>`;
if(!sec.parentNode){ const quiz=el('quiz'); if(quiz) quiz.before(sec); else (document.querySelector('.atl-main')||document.body).appendChild(sec); }

/* ---------- controls ---------- */
const short=k=>AC[k].n.replace('Airbus ','').replace('Diamond ','');
let genS,cfgS,folS;
function mkSeg(){
  el('wkGen').innerHTML=''; el('wkCfg').innerHTML=''; el('wkFol').innerHTML='';
  const a=document.createElement('div'); el('wkGen').appendChild(a);
  genS=LAB.seg(a,Object.keys(AC).map(k=>[k,short(k)]),S.gen,v=>{ S.gen=v; G().kt=G().v[S.cfg][2]; mkCtl(); upd(); });
  const b=document.createElement('div'); el('wkCfg').appendChild(b);
  cfgS=LAB.seg(b,[['clean',L({en:'Clean',no:'Ren'})],['dirty',L({en:'Flaps and gear',no:'Klaffer og understell'})]],S.cfg,v=>{ S.cfg=v; G().kt=G().v[S.cfg][2]; mkCtl(); upd(); });
  const c=document.createElement('div'); el('wkFol').appendChild(c);
  folS=LAB.seg(c,Object.keys(AC).map(k=>[k,short(k)]),S.fol,v=>{ S.fol=v; upd(); });
}
function mkCtl(){ const box=el('wkCtl'), a=G(), r=a.v[S.cfg]; box.innerHTML=''; a.kt=Math.min(r[1],Math.max(r[0],a.kt));
  LAB.slider(box,{label:L({en:'Mass',no:'Masse'}),min:a.mr[0],max:a.mr[1],step:a.mr[1]>10000?500:10,v:a.m,f:v=>a.mr[1]>10000?nf(v/1000,1)+' t':nf(v,0)+' kg',on:v=>{ a.m=v; upd(); }});
  LAB.slider(box,{label:L({en:'Airspeed',no:'Fart'}),min:r[0],max:r[1],step:1,v:a.kt,f:v=>nf(v,0)+' kt',on:v=>{ a.kt=v; upd(); }});
  LAB.slider(box,{label:L({en:'Time behind the aircraft',no:'Tid bak flyet'}),min:0,max:180,step:1,v:S.t,f:v=>nf(v,0)+' s · '+nf(v*a.kt/3600,1)+' NM',on:v=>{ S.t=v; upd(); }});
  const b2=el('wkCtl2'); b2.innerHTML='';
  LAB.slider(b2,{label:L({en:'Your position across the wake',no:'Din posisjon på tvers av vaken'}),min:-60,max:60,step:0.5,v:S.fx,f:v=>v===0?L({en:'centre',no:'midten'}):(v<0?L({en:'left ',no:'venstre '}):L({en:'right ',no:'høyre '}))+nf(Math.abs(v),1)+' m',on:v=>{ S.fx=v; upd(); }});
}

/* ---------- drawing ---------- */
const CV=LAB.fit(el('wkCv'),()=>draw(),2), MT=LAB.fit(el('wkMt'),()=>meter(),2);
const CM=[[0,[7,11,16]],[4,[16,40,66]],[10,[20,92,128]],[20,[42,150,150]],[32,[214,160,56]],[50,[226,84,52]],[75,[246,210,190]],[110,[255,255,255]]];
const col=kt=>{ for(let i=1;i<CM.length;i++){ if(kt<=CM[i][0]){ const [k0,c0]=CM[i-1],[k1,c1]=CM[i], f=(kt-k0)/(k1-k0); return c0.map((c,j)=>c+(c1[j]-c)*f); } } return CM[CM.length-1][1]; };
let heat=null, heatKey='';
function draw(){
  const g=CV.ctx, W=CV.w, H=CV.h; if(!W) return; const a=G(), wk=wake(), narrow=W<560, tt=performance.now()/1000;
  const Wm=narrow?52:74, sc=W/Wm, Hm=H/sc, cx=W/2, cy=H*0.56, X=x=>cx+x*sc, Y=y=>cy-y*sc;   // world frame: origin at the pair centre
  /* swirl-speed field (fixed scale in kt for every aircraft) */
  const nx=narrow?110:170, ny=Math.round(nx*H/W), key=[S.gen,S.cfg,a.m,a.kt,S.t,nx,ny,S.gain].join();
  if(key!==heatKey){ const c=document.createElement('canvas'); c.width=nx; c.height=ny; const x2=c.getContext('2d'), id=x2.createImageData(nx,ny);
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const x=((i+0.5)/nx-0.5)*Wm, y=(cy-(j+0.5)/ny*H)/sc, [u,v]=swirl(x,y,wk), kt=Math.hypot(u,v)/KT*S.gain, c3=col(kt), k=(j*nx+i)*4;
      id.data[k]=c3[0]; id.data[k+1]=c3[1]; id.data[k+2]=c3[2]; id.data[k+3]=255; }
    x2.putImageData(id,0,0); heat=c; heatKey=key; }
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high'; g.drawImage(heat,0,0,W,H);
  /* rings: swirl faster than 10 kt and 30 kt (real speeds, not the colour gain) */
  g.setLineDash([5,5]); g.lineWidth=1.2;
  for(const sx of [-1,1]){ const x0=X(sx*wk.bp/2), y0=Y(0);
    if(wk.r10>wk.rc){ g.strokeStyle='rgba(240,200,120,.75)'; g.beginPath(); g.arc(x0,y0,wk.r10*sc,0,7); g.stroke(); }
    if(wk.r30>wk.rc){ g.strokeStyle='rgba(255,120,90,.9)'; g.beginPath(); g.arc(x0,y0,wk.r30*sc,0,7); g.stroke(); } }
  g.setLineDash([]);
  /* spiral streamlines turning with the vortex (turning rate scaled from the peak swirl, slowed for the eye) */
  const omega=Math.max(0.12,Math.min(3.2,wk.vmax/KT/35));
  for(const sx of [-1,1]){ const x0=X(sx*wk.bp/2), y0=Y(0), R=Math.max(wk.rc*2.2,Math.min(wk.r10,Wm*0.3))*sc, rot=-sx*tt*omega;
    for(let arm=0;arm<4;arm++){ g.beginPath(); for(let i=0;i<=70;i++){ const u=i/70, r=R*(0.06+0.94*u), an=rot+arm*Math.PI/2-sx*u*5.2; const px=x0+r*Math.cos(an), py=y0+r*Math.sin(an); i?g.lineTo(px,py):g.moveTo(px,py); }
      g.strokeStyle='rgba(255,255,255,.42)'; g.lineWidth=1.2; g.stroke(); }
    g.fillStyle='#fff'; g.beginPath(); g.arc(x0,y0,2.4,0,7); g.fill(); }
  /* the aircraft that made the wake, on its flight path above the pair */
  const pathY=Y(wk.depth);
  if(pathY>24){ g.save(); g.globalAlpha=0.95; rearview(g,X(0),pathY,sc,S.gen,S.cfg==='dirty','#dfe4e8'); g.restore();
    g.setLineDash([2,6]); g.strokeStyle='rgba(200,215,228,.5)'; g.beginPath(); g.moveTo(0,pathY); g.lineTo(W,pathY); g.stroke(); g.setLineDash([]);
    g.fillStyle='rgba(200,215,228,.8)'; g.font='10.5px IBM Plex Mono, monospace'; g.fillText(L({en:'flight path',no:'flybanen'}),10,pathY-5); }
  else { g.fillStyle='rgba(200,215,228,.9)'; g.font=(narrow?'11px':'12px')+' IBM Plex Mono, monospace'; g.textAlign='center';
    g.fillText('↑ '+L({en:'flight path ',no:'flybanen '})+nf(wk.depth*FT,0)+L({en:' ft above the wake',no:' ft over vaken'}),cx,narrow?88:62); g.textAlign='start'; }
  /* you: the following aircraft on the leader's path, rolled by the wake */
  const rr=rollRatio(wk), f=AC[S.fol], fy=Y(0), fx=X(S.fx), tilt=Math.max(-1,Math.min(1,rr.Cl/0.06/2.5))*35*DEG;
  g.save(); g.translate(fx,fy); g.rotate(tilt); g.shadowColor='rgba(0,0,0,.85)'; g.shadowBlur=8; rearview(g,0,0,sc,S.fol,false,'#ffffff'); g.restore();
  g.strokeStyle=rr.ratio>1?'#ff8f7a':rr.ratio>0.5?'#ffd27a':'#9fd3a8'; g.lineWidth=2; g.setLineDash([]); g.beginPath(); g.arc(fx,fy,Math.max(16,f.b/2*sc+8),Math.PI*1.15,Math.PI*1.85); g.stroke();
  g.font='600 11px Public Sans, sans-serif'; g.fillStyle=rr.ratio>1?'#ff8f7a':rr.ratio>0.5?'#ffd27a':'#9fd3a8'; g.textAlign='center'; g.fillText(L({en:'you',no:'deg'})+' · '+short(S.fol)+' · '+L({en:'roll ',no:'rull '})+nf(rr.ratio*100,0)+' %',fx,fy+Math.max(16,f.b/2*sc+8)+14); g.textAlign='start';
  /* header */
  g.fillStyle='rgba(7,11,16,.72)'; g.fillRect(0,0,W,narrow?72:46);
  g.font='600 '+(narrow?'12.5px':'14px')+' Public Sans, sans-serif'; g.fillStyle='#eef2f5';
  g.fillText(`${short(S.gen)} · ${a.mr[1]>10000?nf(a.m/1000,1)+' t':nf(a.m,0)+' kg'} · ${nf(a.kt,0)} kt · ${S.cfg==='clean'?L({en:'clean',no:'ren'}):L({en:'flaps and gear',no:'klaffer og understell'})}`,12,19);
  g.font=(narrow?'10.5px':'11.5px')+' IBM Plex Mono, monospace'; g.fillStyle='#aab6c1';
  g.fillText(`Γ ${nf(wk.Gam,0)} m²/s · ${L({en:'peak swirl',no:'maks virvelfart'})} ${nf(wk.vmax/KT,0)} kt · t = ${nf(S.t,0)} s`,12,37);
  /* legend: swirl speed */
  const lw=narrow?140:180, lx=narrow?12:W-lw-14, ly=narrow?48:12, gr=g.createLinearGradient(lx,0,lx+lw,0); for(let i=0;i<=10;i++){ const c3=col(i*8); gr.addColorStop(i/10,`rgb(${c3.map(Math.round).join(',')})`); }
  g.fillStyle=gr; g.fillRect(lx,ly,lw,8); g.fillStyle='#aab6c1'; g.font='10px IBM Plex Mono, monospace';
  g.fillText('0',lx,ly+21); g.textAlign='right'; g.fillText(L({en:'swirl, kt (×',no:'virvelfart, kt (×'})+S.gain+')',lx+lw,ly+21); g.textAlign='start';
  /* scale bar */
  const sb=10*sc; g.strokeStyle='#cfd8df'; g.lineWidth=1.5; g.beginPath(); g.moveTo(14,H-16); g.lineTo(14+sb,H-16); g.moveTo(14,H-20); g.lineTo(14,H-12); g.moveTo(14+sb,H-20); g.lineTo(14+sb,H-12); g.stroke();
  g.fillStyle='#cfd8df'; g.fillText('10 m',18+sb,H-12);
  g.fillStyle='rgba(240,200,120,.9)'; g.fillText(narrow?'- - 10 kt':'- - - '+L({en:'swirl > 10 kt',no:'virvelfart > 10 kt'}),70+sb,H-12);
  g.fillStyle='rgba(255,120,90,.95)'; g.fillText(narrow?'- - 30 kt':'- - - '+L({en:'swirl > 30 kt',no:'virvelfart > 30 kt'}),(narrow?140:210)+sb,H-12);
}
/* strength compared: log scale of Γ, the three aircraft at maximum mass, slow and clean, and the case on screen */
function meter(){
  const g=MT.ctx, W=MT.w, H=MT.h; if(!W) return; g.clearRect(0,0,W,H);
  const lo=Math.log10(5), hi=Math.log10(800), X=v=>14+(Math.log10(Math.max(5,Math.min(800,v)))-lo)/(hi-lo)*(W-28), y=36;
  const gr=g.createLinearGradient(14,0,W-14,0); [[0,'#14324f'],[0.4,'#2a9696'],[0.7,'#d6a038'],[1,'#e25434']].forEach(([o,c])=>gr.addColorStop(o,c));
  g.fillStyle=gr; g.fillRect(14,y-4,W-28,8);
  g.font='10px IBM Plex Mono, monospace'; g.fillStyle='#6A7884'; g.textAlign='center';
  [10,30,100,300].forEach(v=>{ g.fillRect(X(v)-0.5,y+5,1,5); g.fillText(v+' m²/s',X(v),y+21); });
  const ref=k=>{ const a=AC[k], V=a.v.clean[0]*KT, W0=a.mr[1]*G0, bp=Math.PI/4*a.b; return W0/(RHO*V*bp); };
  Object.keys(AC).forEach((k,i)=>{ const v=ref(k), nm=W<500?short(k).replace('King Air ',''):short(k), dy=W<500&&i===1?12:0; g.fillStyle='#13202A'; g.beginPath(); g.moveTo(X(v),y-6); g.lineTo(X(v)-4,y-12); g.lineTo(X(v)+4,y-12); g.closePath(); g.fill(); g.fillText(nm,X(v),y-15-dy); });
  const cur=wake().Gam; g.fillStyle='#B3261E'; g.beginPath(); g.arc(X(cur),y,6,0,7); g.fill(); g.strokeStyle='#fff'; g.lineWidth=2; g.stroke();
  g.textAlign='start'; g.fillStyle='#4C5B66'; g.font='600 11px Public Sans, sans-serif'; g.fillText(L({en:'Vortex strength Γ · triangles: heaviest, slowest, clean · red: now',no:'Virvelstyrke Γ · trekanter: tyngst, saktest, ren · rød: nå'}),14,H-4);
}

function readouts(){ const a=G(), wk=wake(), rr=rollRatio(wk);
  const r=(k,val,c)=>`<span>${L(k)}</span><b class="${c||''}">${val}</b>`;
  el('wkRd').innerHTML=
    r({en:'Vortex strength Γ',no:'Virvelstyrke Γ'},nf(wk.Gam,0)+' m²/s')+
    r({en:'Peak swirl speed',no:'Maks virvelfart'},nf(wk.vmax/KT,0)+' kt',wk.vmax/KT>60?'hl':'')+
    r({en:'Swirl over 10 kt out to',no:'Virvelfart over 10 kt ut til'},nf(wk.r10,0)+' m')+
    r({en:'Vortex spacing',no:'Avstand mellom virvlene'},nf(wk.bp,1)+' m')+
    r({en:'Sink rate now',no:'Synkerate nå'},nf(wk.w0*wk.decay*196.85,0)+' ft/min')+
    r({en:'Below the flight path',no:'Under flybanen'},nf(wk.depth*FT,0)+' ft')+
    r({en:'Strength left',no:'Styrke igjen'},nf(wk.decay*100,0)+' %')+
    r({en:'Wake category (ICAO)',no:'Vakekategori (ICAO)'},a.cat);
  const box=el('wkRoll'), cls=rr.ratio>1?'bad':rr.ratio>0.5?'warn':'ok';
  box.className='wk-roll '+cls;
  box.innerHTML=`<b>${L(cls==='bad'?{en:'The wake rolls you harder than your ailerons can stop',no:'Vaken ruller deg hardere enn balanserorene klarer å stoppe'}:cls==='warn'?{en:'Strong roll: most of your aileron is needed',no:'Kraftig rulling: du trenger det meste av balanserorene'}:{en:'Your ailerons can hold it',no:'Balanserorene klarer å holde det'})}</b>`+
    L({en:`Roll from the wake on the ${AC[S.fol].n}: ${nf(rr.ratio*100,0)} % of full aileron.`,no:`Rulling fra vaken på ${AC[S.fol].n}: ${nf(rr.ratio*100,0)} % av fullt balanseror.`});
  el('wkSee').innerHTML=L({en:`<b>What to see:</b> every aircraft is drawn to the same scale. Make the ${short(S.gen)} heavy and slow: the vortex strength rises in direct proportion to mass and falls with speed, and the area swirling faster than 10 kt grows with it. Put flaps and gear out and move time forward: the wake decays faster. The pair always sinks below the flight path, which is why you stay at or above the leader's path.`,
    no:`<b>Se etter:</b> alle flyene er tegnet i samme målestokk. Gjør ${short(S.gen)} tung og sakte: virvelstyrken øker i takt med massen og faller med farten, og området som virvler raskere enn 10 kt vokser med den. Sett ut klaffer og understell og flytt tiden fram: vaken dør raskere ut. Paret synker alltid under flybanen, og derfor holder du deg på eller over flybanen til flyet foran.`});
}
function text(){
  el('wkH').textContent=L({en:'Wingtip vortices and wake turbulence',no:'Vingetippvirvler og vaketurbulens'});
  el('wkL').textContent=L({en:'The two vortices behind the aircraft, seen from behind and drawn to the same scale for all three aircraft. Change mass, speed and configuration, move time forward, and put your own aircraft into the wake.',
    no:'De to virvlene bak flyet, sett bakfra og tegnet i samme målestokk for alle tre flyene. Endre masse, fart og konfigurasjon, flytt tiden fram, og sett ditt eget fly inn i vaken.'});
  el('wkK1').textContent=L({en:'The aircraft ahead',no:'Flyet foran'});
  el('wkK2').textContent=L({en:'You, behind it',no:'Du, bak det'});
  el('wkCv').setAttribute('aria-label',L({en:'Wake vortices seen from behind: swirl speed in colour, the aircraft ahead on its flight path and your aircraft in the wake',no:'Vakevirvler sett bakfra: virvelfart i farger, flyet foran på flybanen og ditt fly i vaken'}));
  el('wkNotes').innerHTML=[
    [{en:'Heavy, clean and slow',no:'Tung, ren og sakte'},{en:'Vortex strength rises in proportion to weight and falls with speed. Flaps and gear make a messier wake that decays sooner, so the strongest wake comes from a heavy aircraft that is clean and slow (FAA AIM 7-4-3).',no:'Virvelstyrken øker med vekten og faller med farten. Klaffer og understell gir en urolig vake som dør ut tidligere, så den sterkeste vaken kommer fra et tungt fly som er rent og sakte (FAA AIM 7-4-3).'}],
    [{en:'Where it goes',no:'Hvor den går'},{en:'The pair sinks several hundred ft/min and slows as it decays. Near the ground (within 100–200 ft) it moves sideways at 2–3 kt, so a light crosswind can hold one vortex over the runway.',no:'Paret synker flere hundre ft/min og bremser opp mens det dør ut. Nær bakken (innenfor 100–200 ft) beveger det seg sidelengs med 2–3 kt, så svak sidevind kan holde én virvel over banen.'}],
    [{en:'How to avoid it',no:'Slik unngår du den'},{en:'Stay at or above the leader\'s flight path, land beyond its touchdown point and lift off before its rotation point. Short-span aircraft are the most exposed: the roll can exceed full aileron.',no:'Hold deg på eller over flybanen til flyet foran, land etter touchdown-punktet og løft av før rotasjonspunktet. Fly med kort spennvidde er mest utsatt: rullingen kan bli større enn fullt balanseror.'}]
  ].map(([t,d])=>`<div><b>${L(t)}</b>${L(d)}</div>`).join('');
}
function upd(){ readouts(); draw(); meter(); }
let vis=false, lastF=0; LAB.visible(el('wkCv'),on=>vis=on);
(function loop(t){ requestAnimationFrame(loop); if(!vis||t-lastF<33) return; lastF=t; draw(); })(0);
mkSeg(); mkCtl(); text(); upd();
if(LAB.onLang) LAB.onLang(()=>{ mkSeg(); mkCtl(); text(); upd(); });
})();
