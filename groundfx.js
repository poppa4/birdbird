/* NORDAP – groundfx.js: Wingtip vortices and ground effect, a section of the wind-tunnel lab (cfd.html, #ground).
   The aircraft seen from behind over the runway (geometry from physics.js, the same as the 3D models), with its two tip
   vortices drawn as smoke, the downwash between them, and the mirror vortices below the ground that make the ground a wall.
   Speed, mass and height change the picture: slow and heavy makes strong vortices; low makes the ground push them
   outwards and weakens the downwash. Buttons fly the flare and the take-off.
   MODEL, not CFD. Elliptic loading: vortex spacing b' = (π/4)b, circulation Γ = W / (ρ V b'), sink rate of the pair
   w = Γ / (2π b'), downwash angle ε = CL / (π e AR). Ground effect on induced drag φ = 33(h/b)^1.5 / (1 + 33(h/b)^1.5),
   a fit to the FAA handbook figures (−48 % at h = b/10, −24 % at b/4, −1.4 % at h = b). Typical values, not AFM data. */
(function(){
'use strict';
if(!window.LAB||!window.VLab) return;
const {L,nf}=LAB, el=id=>document.getElementById(id), P=window.VLab, DEG=Math.PI/180;
const FT=3.2808, KT=0.514444, G0=9.81, RHO=1.225;
/* landing values: wing height on the ground h0 (m), wing area S, CD0 landing config, threshold speed (kt) and speed range */
/* per phase: speed range and typical speed (kt), CD0 with gear and flaps out */
const AC={
  a320:{n:'Airbus A320',S:122.6,h0:2.3,e:0.8,ph:{to:{vr:[130,190],v:150,cd0:0.055},ldg:{vr:[115,170],v:135,cd0:0.085}}},
  b200:{n:'King Air B200',S:28.2,h0:1.25,e:0.8,ph:{to:{vr:[90,150],v:110,cd0:0.045},ldg:{vr:[80,140],v:100,cd0:0.065}}},
  da42:{n:'Diamond DA42',S:16.29,h0:0.75,e:0.8,ph:{to:{vr:[65,110],v:80,cd0:0.04},ldg:{vr:[60,105],v:78,cd0:0.055}}}
};
Object.keys(AC).forEach(k=>{ const A=P.AIRCRAFT[k]; AC[k].b=A.b; AC[k].mr=A.massRange; AC[k].m=Math.round((A.massRange[0]+A.massRange[1])/2/100)*100; AC[k].kt=AC[k].ph.ldg.v; });
const S={ac:'a320',hb:0.3,phase:'ldg',mirror:true};
const PH=()=>ac().ph[S.phase];
const ac=()=>AC[S.ac];
const phi=hb=>{ const k=33*Math.pow(Math.max(hb,0),1.5); return k/(1+k); };
function vals(){
  const a=ac(), AR=a.b*a.b/a.S, p=phi(S.hb), V=a.kt*KT, W=a.m*G0, q=0.5*RHO*V*V, CL=W/(q*a.S);
  const bp=Math.PI/4*a.b, Gam=W/(RHO*V*bp), sink=Gam/(2*Math.PI*bp), eps=CL/(Math.PI*a.e*AR)/DEG;
  const cdiO=CL*CL/(Math.PI*a.e*AR), cdiI=cdiO*p, DiI=cdiI*q*a.S;
  const sl=ar=>{ const a0=2*Math.PI*0.95; return a0/(1+a0/(Math.PI*a.e*ar)); }, aO=sl(AR), aI=sl(AR/Math.max(p,1e-3));
  const cd0=PH().cd0, ldO=CL/(cd0+cdiO), ldI=CL/(cd0+cdiI), v1=V+10*KT, dE=(v1*v1-V*V)/(2*G0);
  return {p,AR,CL,Gam,sink,eps,epsI:eps*p,DiI,dA:(CL/aO-CL/aI)/DEG,h:S.hb*a.b,floatI:dE*ldI,floatO:dE*ldO,stall:CL>2.6};
}
/* vortex strength of a reference case (A320, 60 t, 135 kt), so the drawn vortices grow and shrink with Γ */
const GREF=(()=>{ const W=60000*G0, V=135*KT, bp=Math.PI/4*35.8; return W/(RHO*V*bp); })();

/* ---------- markup ---------- */
const css=`
.gfx{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:14px;margin-top:14px;align-items:start}
@media (max-width:1000px){.gfx{grid-template-columns:minmax(0,1fr)}}
.gfx-vp{position:relative;background:#0a1017;border-radius:6px;overflow:hidden;border:1px solid #1c2731}
.gfx-vp canvas{display:block;width:100%;aspect-ratio:16/9}
@media (max-width:640px){.gfx-vp canvas{aspect-ratio:4/4}}
.gfx-tag{position:absolute;right:10px;bottom:10px;font:600 10px/1 var(--f-mono,monospace);letter-spacing:.08em;color:#c9a227;border:1px solid rgba(201,162,39,.45);border-radius:2px;padding:3px 5px}
.gfx-side{background:var(--sheet,#fff);border:1px solid var(--rule-2,#DCE3E6);border-radius:6px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.gfx-side .seg{display:flex;flex-wrap:wrap}
#gfxPh .seg,#gfxPh{display:flex}
.gfx-btns button{flex:1;min-width:120px;border:1px solid var(--ink,#13202A);background:var(--ink,#13202A);color:#fff;border-radius:6px;padding:9px 12px;font:600 13.5px/1.2 var(--f-body,inherit);cursor:pointer}
.gfx-btns button.sec{background:transparent;color:var(--ink,#13202A)}
.gfx-btns button[aria-pressed="true"]{background:#1F5A8F;border-color:#1F5A8F;color:#fff}
.gfx-z{font:600 14px/1.3 var(--f-body,inherit);display:flex;align-items:center;gap:8px}
.gfx-z i{width:10px;height:10px;border-radius:50%;display:inline-block}
.gfx-rd{display:grid;grid-template-columns:1fr auto;gap:6px 12px;font-size:13.5px;border-top:1px solid var(--rule-2,#DCE3E6);padding-top:10px}
.gfx-rd .h{grid-column:1/-1;font:600 11px/1 var(--f-mono,monospace);letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3,#6A7884);margin-top:6px}
.gfx-rd span{color:var(--ink-2,#4C5B66)}.gfx-rd b{font:600 14px/1.3 var(--f-mono,monospace);text-align:right;color:var(--ink,#13202A)}
.gfx-rd b.hl{color:#b3261e}
.gfx-chw canvas{display:block;width:100%;aspect-ratio:16/10}
.gfx-cap{margin:4px 0 0;font-size:12px;line-height:1.45;color:var(--ink-3,#6A7884)}
.gfx-chk{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--ink-2,#4C5B66);cursor:pointer}
.gfx-see{font-size:15px;line-height:1.55;margin:10px 0 0;max-width:90ch}
.gfx-notes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 28px;margin-top:16px;border-top:1px solid var(--ink,#13202A)}
@media (max-width:900px){.gfx-notes{grid-template-columns:minmax(0,1fr)}}
.gfx-notes div{padding:12px 0;border-bottom:1px solid var(--rule-2,#DCE3E6);font-size:14px;line-height:1.55;color:var(--ink-2,#4C5B66)}
.gfx-notes b{display:block;color:var(--ink,#13202A);font-size:15px;margin-bottom:3px}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

let sec=el('ground'); if(!sec){ sec=document.createElement('section'); sec.className='card'; sec.id='ground'; sec.dataset.step='explore'; }
sec.innerHTML=`<div class="eyebrow"></div><h2 id="gfxH"></h2><p class="lead" id="gfxL"></p>
<div class="gfx">
  <div><div class="gfx-vp"><canvas id="gfxCv" role="img"></canvas><span class="gfx-tag">MODEL</span></div><p class="gfx-see" id="gfxSee"></p></div>
  <aside class="gfx-side" aria-label="Ground effect controls">
    <div id="gfxAc"></div>
    <div id="gfxPh"></div>
    <div id="gfxCtl"></div>
    <div class="gfx-z" id="gfxZ"></div>
    <div class="gfx-rd" id="gfxRd"></div>
    <div class="gfx-chw"><canvas id="gfxCh" aria-label="Induced drag against height"></canvas><p class="gfx-cap" id="gfxCap"></p></div>
    <label class="gfx-chk"><input type="checkbox" id="gfxMir" checked> <span id="gfxMirL"></span></label>
  </aside>
</div>
<div class="gfx-notes" id="gfxNotes"></div>`;
if(!sec.parentNode){ const quiz=el('quiz'); if(quiz) quiz.before(sec); else (document.querySelector('.atl-main')||document.body).appendChild(sec); }

/* ---------- the aircraft seen from behind (same geometry as the 3D models; from the old wind tunnel) ---------- */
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

/* ---------- controls ---------- */
const acSeg=document.createElement('div'); el('gfxAc').appendChild(acSeg);
LAB.seg(acSeg,Object.keys(AC).map(k=>[k,AC[k].n.replace('Airbus ','').replace('Diamond ','')]),S.ac,v=>{ S.ac=v; ac().kt=PH().v; S.hb=Math.max(S.hb,minHb()); mkCtl(); upd(); });
const minHb=()=>Math.round(ac().h0/ac().b*1000)/1000;
let hs=null;
function mkCtl(){ const box=el('gfxCtl'); box.innerHTML=''; const a=ac();
  hs=LAB.slider(box,{label:L({en:'Wing height above the runway',no:'Vingens høyde over banen'}),min:minHb(),max:1.5,step:0.005,v:S.hb,f:v=>nf(v*a.b*FT,0)+' ft · h/b '+nf(v,2),on:v=>{ S.hb=v; upd(); }});
  LAB.slider(box,{label:L({en:'Airspeed',no:'Fart'}),min:PH().vr[0],max:PH().vr[1],step:1,v:a.kt,f:v=>nf(v,0)+' kt',on:v=>{ a.kt=v; upd(); }});
  LAB.slider(box,{label:L({en:'Mass',no:'Masse'}),min:a.mr[0],max:a.mr[1],step:a.mr[1]>10000?500:10,v:a.m,f:v=>a.mr[1]>10000?nf(v/1000,1)+' t':nf(v,0)+' kg',on:v=>{ a.m=v; upd(); }}); }
el('gfxMir').addEventListener('change',e=>{ S.mirror=e.target.checked; });
const phSeg=document.createElement('div'); el('gfxPh').appendChild(phSeg);
let phApi=null; function mkPh(){ phSeg.innerHTML=''; phSeg.className=''; phApi=LAB.seg(phSeg,[['to',L({en:'Take-off',no:'Avgang'})],['ldg',L({en:'Landing',no:'Landing'})]],S.phase,v=>{ S.phase=v; ac().kt=PH().v; mkCtl(); upd(); }); }

/* ---------- drawing ---------- */
const CV=LAB.fit(el('gfxCv'),()=>draw(),2), CH=LAB.fit(el('gfxCh'),()=>chart(),2);
const zone=hb=>hb<0.1?{en:'Deep in ground effect',no:'Dypt i bakkeeffekt',c:'#ec5a47'}:hb<0.25?{en:'In ground effect',no:'I bakkeeffekt',c:'#f0a33a'}:hb<1?{en:'Edge of ground effect',no:'I ytterkanten av bakkeeffekten',c:'#7fcbe8'}:{en:'Free air',no:'Fri luft',c:'#8b99a7'};
function draw(){
  const g=CV.ctx, W=CV.w, H=CV.h; if(!W) return; const a=ac(), v=vals(), narrow=W<560, tt=performance.now()/1000;
  const str=Math.max(0.35,Math.min(2.2,v.Gam/GREF));
  /* sky and runway, seen from behind */
  const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#08101a'); sky.addColorStop(0.75,'#142130'); sky.addColorStop(1,'#1b2735'); g.fillStyle=sky; g.fillRect(0,0,W,H);
  const gy=H*0.8, top=narrow?54:56, sc=Math.min(W/(1.75*a.b),(gy-top)/(Math.max(0.75,S.hb+0.42)*a.b)), cx=W/2;
  const gg=g.createLinearGradient(0,gy,0,H); gg.addColorStop(0,'#262d2b'); gg.addColorStop(1,'#0e1311'); g.fillStyle=gg; g.fillRect(0,gy,W,H-gy);
  const rw=Math.min(W*0.94,45*sc); g.fillStyle='#2f363b'; g.beginPath(); g.moveTo(cx-rw/2,gy); g.lineTo(cx+rw/2,gy); g.lineTo(cx+rw*0.75,H); g.lineTo(cx-rw*0.75,H); g.closePath(); g.fill();
  g.fillStyle='#dfe3e6'; for(const f of [-0.47,0.47]){ g.beginPath(); g.moveTo(cx+f*rw-1,gy); g.lineTo(cx+f*rw+1,gy); g.lineTo(cx+f*rw*1.5+1.5,H); g.lineTo(cx+f*rw*1.5-1.5,H); g.closePath(); g.fill(); }
  for(let i=0;i<4;i++){ const y0=gy+(H-gy)*(i/4+0.06); const w2=1+i*0.6; g.fillRect(cx-w2,y0,2*w2,(H-gy)/10); }
  g.fillStyle='#ffd88a'; for(const f of [-0.5,0.5]){ g.beginPath(); g.arc(cx+f*rw,gy-1,2.2,0,7); g.fill(); }
  /* ground-effect bands */
  g.setLineDash([4,6]); g.strokeStyle='rgba(240,163,58,.35)'; g.lineWidth=1;
  for(const hb of [0.25,1]){ const y=gy-hb*a.b*sc; if(y>top-4){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); } }
  g.setLineDash([]); g.font=(narrow?'10px':'11px')+' IBM Plex Mono, monospace'; g.fillStyle='rgba(240,163,58,.75)'; g.textAlign='right';
  if(gy-a.b*sc>top) g.fillText(L({en:'1 wingspan',no:'1 spennvidde'}),W-10,gy-a.b*sc-5);
  g.fillText(L({en:'¼ wingspan',no:'¼ spennvidde'}),W-10,gy-0.25*a.b*sc-5); g.textAlign='start';
  /* vortex positions: spacing (π/4)b in free air, pushed outwards near the ground */
  const wy=gy-v.h*sc, out=1+0.45*(1-v.p), vx=Math.PI/8*a.b*sc*out, vy=wy+0.35*sc;
  if(S.mirror){ const iy=gy+(gy-vy); g.save(); g.beginPath(); g.rect(0,gy,W,H-gy); g.clip(); g.globalAlpha=0.55; g.setLineDash([5,4]); g.strokeStyle='#7fcbe8'; g.lineWidth=1.5;
    [-1,1].forEach(sg=>{ const r=Math.max(7,0.05*a.b*sc*Math.sqrt(str)); g.beginPath(); g.arc(cx+sg*vx,iy,r,0,7); g.stroke(); g.beginPath(); g.arc(cx+sg*vx,iy,r*1.9,sg>0?0.4:Math.PI+0.4,sg>0?2.2:Math.PI+2.2); g.stroke(); });
    g.restore(); g.setLineDash([]); }
  /* downwash between the vortices: steady arrows, shorter near the ground; near the ground it turns outwards along the runway */
  const dwn=Math.min(1.5,v.epsI/5), room=Math.max(8,gy-wy-10), arrow=(x1,y1,x2,y2,al)=>{ g.strokeStyle=`rgba(236,110,86,${al})`; g.fillStyle=g.strokeStyle; g.lineWidth=1.6;
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); const an=Math.atan2(y2-y1,x2-x1); g.beginPath(); g.moveTo(x2,y2); g.lineTo(x2-6*Math.cos(an-0.45),y2-6*Math.sin(an-0.45)); g.lineTo(x2-6*Math.cos(an+0.45),y2-6*Math.sin(an+0.45)); g.closePath(); g.fill(); };
  for(let k=-4;k<=4;k++){ if(k===0) continue; const x=cx+k*vx*0.2, len=Math.min(room,(14+46*dwn)*(narrow?0.7:1)); arrow(x,wy+10,x,wy+10+len,0.35+0.45*Math.min(1,dwn)); }
  if(v.p<0.9) for(const sg of [-1,1]) arrow(cx+sg*vx*0.35,gy-6,cx+sg*vx*(0.35+0.55*(1-v.p)),gy-6,0.7*(1-v.p)+0.2);
  rearview(g,cx,wy,sc,S.ac,S.hb<0.35,'#d5dbe0');
  /* tip vortices: a soft core and smooth spiral arms; size and turning rate from the circulation (slow and steady) */
  [-1,1].forEach(sg=>{ const x0=cx+sg*vx, y0=vy, R=Math.max(12,0.12*a.b*sc*Math.sqrt(str)), rot=sg*tt*(0.35+0.35*str);
    const gl=g.createRadialGradient(x0,y0,0,x0,y0,R*1.25); gl.addColorStop(0,`rgba(225,232,238,${0.30+0.15*Math.min(1.5,str)})`); gl.addColorStop(0.45,'rgba(200,212,222,.10)'); gl.addColorStop(1,'rgba(200,212,222,0)');
    g.fillStyle=gl; g.beginPath(); g.arc(x0,y0,R*1.25,0,7); g.fill();
    for(let arm=0;arm<3;arm++){ g.beginPath(); for(let i=0;i<=60;i++){ const u=i/60, r=R*(0.08+0.92*u), an=rot+arm*2.094+sg*u*4.2; const px=x0+r*Math.cos(an), py=y0+r*Math.sin(an)*0.92; i?g.lineTo(px,py):g.moveTo(px,py); }
      g.strokeStyle=`rgba(235,240,245,${0.35+0.2*Math.min(1.5,str)})`; g.lineWidth=1.3; g.stroke(); }
    g.fillStyle='#f4f6f8'; g.beginPath(); g.arc(x0,y0,2.2,0,7); g.fill(); });
  /* height dimension */
  const dx=cx-a.b/2*sc-16; if(dx>30){ g.strokeStyle='rgba(230,235,239,.6)'; g.lineWidth=1; g.beginPath(); g.moveTo(dx,wy); g.lineTo(dx,gy); g.moveTo(dx-4,wy); g.lineTo(dx+4,wy); g.moveTo(dx-4,gy); g.lineTo(dx+4,gy); g.stroke();
    g.save(); g.translate(dx-6,(wy+gy)/2); g.rotate(-Math.PI/2); g.textAlign='center'; g.fillStyle='#e6ebef'; g.font=(narrow?'10px':'11px')+' IBM Plex Mono, monospace'; g.fillText(nf(v.h*FT,0)+' ft',0,0); g.restore(); }
  /* header */
  const z=zone(S.hb); g.font='600 '+(narrow?'12px':'13.5px')+' Public Sans, sans-serif'; g.fillStyle=z.c; g.fillText(L(z),12,22);
  g.font=(narrow?'10.5px':'11.5px')+' IBM Plex Mono, monospace'; g.fillStyle='#c4ccd3';
  g.fillText(`${nf(a.kt,0)} kt · ${a.mr[1]>10000?nf(a.m/1000,1)+' t':nf(a.m,0)+' kg'} · CL ${nf(v.CL,2)}`,12,40);
  g.textAlign='right'; g.fillStyle='#e6ebef'; g.fillText(L({en:'vortex strength ',no:'virvelstyrke '})+nf(v.Gam,0)+' m²/s',W-12,22);
  g.fillStyle='#c4ccd3'; g.fillText(L({en:'induced drag ',no:'indusert motstand '})+nf(v.p*100,0)+' %',W-12,40); g.textAlign='start';
  if(S.mirror){ g.font='10.5px IBM Plex Mono, monospace'; g.fillStyle='rgba(127,203,232,.9)'; g.fillText(L({en:'mirror vortices: the ground as a wall',no:'speilvirvler: bakken som en vegg'}),12,H-10); }
}
function chart(){
  const g=CH.ctx, W=CH.w, H=CH.h; if(!W) return; const p=vals().p;
  g.clearRect(0,0,W,H); const l=34,r=8,t=10,b=26, pw=W-l-r, ph=H-t-b, X=hb=>l+hb/1.5*pw, Y=f=>t+(1-f)*ph;
  g.strokeStyle='#C6D0D3'; g.lineWidth=1; g.strokeRect(l,t,pw,ph);
  g.font='10px IBM Plex Mono, monospace'; g.fillStyle='#6A7884';
  [0,0.5,1].forEach(f=>{ g.fillText(nf(f*100,0)+'%',2,Y(f)+3); g.strokeStyle='#E3E8EA'; g.beginPath(); g.moveTo(l,Y(f)); g.lineTo(l+pw,Y(f)); g.stroke(); });
  g.textAlign='center'; [0,0.25,0.5,1,1.5].forEach(hb=>g.fillText(String(hb),X(hb),H-12)); g.fillText('h / b',l+pw/2,H-1); g.textAlign='start';
  g.fillStyle='rgba(201,162,39,.12)'; g.fillRect(X(0),t,X(0.25)-X(0),ph);
  g.strokeStyle='#1F5A8F'; g.lineWidth=2; g.beginPath(); for(let i=0;i<=150;i++){ const hb=i/100; i?g.lineTo(X(hb),Y(phi(hb))):g.moveTo(X(hb),Y(phi(hb))); } g.stroke();
  g.fillStyle='#13202A'; [[0.1,0.524],[0.25,0.765],[1,0.986]].forEach(([hb,f])=>{ g.beginPath(); g.rect(X(hb)-2.5,Y(f)-2.5,5,5); g.fill(); });
  g.setLineDash([3,3]); g.strokeStyle='#6A7884'; g.beginPath(); g.moveTo(X(minHb()),t); g.lineTo(X(minHb()),t+ph); g.stroke(); g.setLineDash([]);
  g.fillStyle='#B3261E'; g.beginPath(); g.arc(X(Math.min(1.5,S.hb)),Y(p),4.5,0,7); g.fill();
}
function readouts(){ const v=vals(), z=zone(S.hb);
  el('gfxZ').innerHTML=`<i style="background:${z.c}"></i>${L(z)}`;
  const r=(k,val,c)=>`<span>${L(k)}</span><b class="${c||''}">${val}</b>`, h=k=>`<div class="h">${L(k)}</div>`;
  el('gfxRd').innerHTML=
    h({en:'Tip vortices',no:'Tippvirvler'})+
    r({en:'Lift coefficient CL',no:'Løftekoeffisient CL'},nf(v.CL,2),v.stall?'hl':'')+
    r({en:'Vortex strength Γ',no:'Virvelstyrke Γ'},nf(v.Gam,0)+' m²/s')+
    r({en:'Sink rate in free air',no:'Synkerate i fri luft'},nf(v.sink*196.85,0)+' ft/min')+
    r({en:'Downwash angle',no:'Nedvindsvinkel'},nf(v.eps,1)+'° → '+nf(v.epsI,1)+'°')+
    h({en:'Ground effect',no:'Bakkeeffekt'})+
    r({en:'Induced drag vs free air',no:'Indusert motstand mot fri luft'},nf(v.p*100,0)+' %',v.p<0.6?'hl':'')+
    r({en:'Induced drag',no:'Indusert motstand'},nf(v.DiI/1000,1)+' kN')+
    r({en:'α needed for the same lift',no:'α som trengs for samme løft'},'−'+nf(v.dA,1)+'°')+
    (S.phase==='ldg'
      ? r({en:'Float from 10 kt too fast',no:'Flyter ved 10 kt for fort'},nf(v.floatI,0)+' m',v.floatI>v.floatO*1.15?'hl':'')+r({en:'… without ground effect',no:'… uten bakkeeffekt'},nf(v.floatO,0)+' m')
      : r({en:'Induced drag when you climb out',no:'Indusert motstand når du stiger ut'},'+'+nf((1/Math.max(v.p,0.05)-1)*100,0)+' %',v.p<0.7?'hl':''));
  el('gfxSee').innerHTML=L({en:`<b>What to see:</b> slow and heavy gives the strongest vortices (now Γ ≈ ${nf(v.Gam,0)} m²/s). Lower the aircraft below a quarter of the span: the ground pushes the vortices outwards, the downwash between them weakens and spreads along the runway, and induced drag falls to ${nf(v.p*100,0)} %. ${S.phase==='ldg'?`That is why 10 kt too fast floats about ${nf(v.floatI,0)} m instead of ${nf(v.floatO,0)} m.`:`On take-off it works the other way: climbing out of ground effect, induced drag rises by ${nf((1/Math.max(v.p,0.05)-1)*100,0)} % and the aircraft needs more α for the same lift.`}`,
    no:`<b>Se etter:</b> sakte og tung gir de sterkeste virvlene (nå Γ ≈ ${nf(v.Gam,0)} m²/s). Senk flyet under en fjerdedel av spennvidden: bakken presser virvlene utover, nedvinden mellom dem svekkes og sprer seg langs banen, og den induserte motstanden faller til ${nf(v.p*100,0)} %. ${S.phase==='ldg'?`Derfor gir 10 kt for fort rundt ${nf(v.floatI,0)} m flyting i stedet for ${nf(v.floatO,0)} m.`:`Ved avgang virker det motsatt: når flyet stiger ut av bakkeeffekten, øker den induserte motstanden med ${nf((1/Math.max(v.p,0.05)-1)*100,0)} %, og flyet trenger mer α for samme løft.`}`});
}
function text(){
  el('gfxH').textContent=L({en:'Wingtip vortices and ground effect',no:'Vingetippvirvler og bakkeeffekt'});
  el('gfxL').textContent=L({en:'Choose take-off or landing, then change speed, mass and height and watch the tip vortices grow, shrink and move. Close to the runway the ground blocks part of the downwash: less induced drag and more lift at the same angle of attack.',
    no:'Velg avgang eller landing, og endre så fart, masse og høyde og se tippvirvlene vokse, krympe og flytte seg. Nær banen stenger bakken for en del av nedvinden: mindre indusert motstand og mer løft ved samme angrepsvinkel.'});
  el('gfxMirL').textContent=L({en:'Show the mirror vortices below the ground',no:'Vis speilvirvlene under bakken'});
  el('gfxCap').textContent=L({en:'Induced drag ÷ free air against height. Squares: FAA handbook figures. Dashed: the wing on the ground. Red: now.',no:'Indusert motstand ÷ fri luft mot høyde. Firkanter: tallene i FAA-håndboken. Stiplet: vingen på bakken. Rødt: nå.'});
  el('gfxCv').setAttribute('aria-label',L({en:'The aircraft seen from behind over the runway with its tip vortices, the downwash and the mirror vortices below the ground',no:'Flyet sett bakfra over banen med tippvirvlene, nedvinden og speilvirvlene under bakken'}));
  el('gfxNotes').innerHTML=[
    [{en:'Wake turbulence',no:'Vaketurbulens'},{en:'Heavy, clean and slow makes the strongest vortices. In free air they sink a few hundred ft/min; near the ground they spread sideways at about 2–3 kt and can drift onto a parallel runway with a light crosswind.',no:'Tung, ren og sakte gir de sterkeste virvlene. I fri luft synker de noen hundre ft/min; nær bakken sprer de seg sidelengs med rundt 2–3 kt og kan drive inn på en parallell bane i svak sidevind.'}],
    [{en:'In the flare',no:'I utflatingen'},{en:'Drag falls as you enter ground effect, so extra speed bleeds off slowly and the aircraft floats. Cross the threshold at the right speed: every extra knot is runway.',no:'Motstanden faller når du kommer inn i bakkeeffekten, så ekstra fart forsvinner sakte og flyet flyter. Kryss terskelen med riktig fart: hver ekstra knop koster bane.'}],
    [{en:'On take-off',no:'Ved avgang'},{en:'The aircraft can lift off below the speed it needs to climb out of ground effect. As it climbs towards one span induced drag returns, and an aircraft lifted off too early can sink back.',no:'Flyet kan løfte seg under farten det trenger for å stige ut av bakkeeffekten. Når det stiger mot én spennvidde, kommer den induserte motstanden tilbake, og et fly som løftet seg for tidlig kan synke ned igjen.'}]
  ].map(([t,d])=>`<div><b>${L(t)}</b>${L(d)}</div>`).join('');
}
function upd(){ if(hs) hs.set(S.hb); readouts(); draw(); chart(); }
let vis=false; LAB.visible(el('gfxCv'),on=>vis=on);
let lastF=0; (function loop(t){ requestAnimationFrame(loop); if(!vis||t-lastF<33) return; lastF=t; draw(); })(0);
mkPh(); mkCtl(); text(); upd();
if(LAB.onLang) LAB.onLang(()=>{ mkPh(); mkCtl(); text(); readouts(); draw(); chart(); });
})();
