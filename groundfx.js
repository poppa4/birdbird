/* NORDAP – groundfx.js: Ground effect, a stand-alone section of the wind-tunnel lab (cfd.html, #ground).
   Side view of the aircraft over the runway with live downwash, a rear view with the tip vortices and their mirror
   images below the ground, and the numbers a pilot uses: induced drag, lift at the same α, the α needed, and how far
   10 kt of extra speed floats you. Buttons fly the flare and the take-off through the ground-effect zone.
   MODEL, not CFD: induced drag in ground effect φ = 33(h/b)^1.5 / (1 + 33(h/b)^1.5), a fit to the FAA handbook figures (h = wing
   height, b = span); lift slope from the finite-wing formula with the effective aspect ratio AR/φ; float distance from the
   energy of the extra speed over the drag in ground effect (typical CD0 for the landing configuration). Typical values,
   not AFM data. */
(function(){
'use strict';
if(!window.LAB) return;
const {L,nf}=LAB, el=id=>document.getElementById(id);
const FT=3.2808, KT=0.514444, G0=9.81;
/* aircraft: span b, wing area S, wing height on the ground h0 (m), CL in the flare, CD0 landing config, threshold speed (kt), Oswald e */
const AC={
  a320:{n:'Airbus A320',b:35.8,S:122.6,h0:2.9,cl:1.45,cd0:0.085,vt:135,e:0.8,len:37.6,low:true},
  b200:{n:'King Air B200',b:16.61,S:28.2,h0:1.25,cl:1.35,cd0:0.065,vt:100,e:0.8,len:13.3,low:true},
  da42:{n:'Diamond DA42',b:13.42,S:16.29,h0:0.75,cl:1.3,cd0:0.055,vt:80,e:0.8,len:8.6,low:true}
};
const S={ac:'a320',hb:0.30,play:null,mirror:true,t0:0};
const ac=()=>AC[S.ac];
/* induced drag in ground effect ÷ free air: fit to the FAA handbook figures (−48 % at h = b/10, −24 % at b/4, −1.4 % at h = b) */
const phi=hb=>{ const k=33*Math.pow(Math.max(hb,0),1.5); return k/(1+k); };
const AR=a=>a.b*a.b/a.S;
const slope=(ar,e)=>{ const a0=2*Math.PI*0.95; return a0/(1+a0/(Math.PI*e*ar)); };
function vals(){
  const a=ac(), ar=AR(a), p=phi(S.hb), are=ar/Math.max(p,1e-3);
  const aO=slope(ar,a.e), aI=slope(are,a.e);
  const cdiO=a.cl*a.cl/(Math.PI*a.e*ar), cdiI=cdiO*p;
  const ldO=a.cl/(a.cd0+cdiO), ldI=a.cl/(a.cd0+cdiI);
  const v1=(a.vt+10)*KT, v0=a.vt*KT, dE=(v1*v1-v0*v0)/(2*G0);
  return {p, ar, are, lift:aI/aO-1, dA:(a.cl/aO-a.cl/aI)*57.2958, h:S.hb*a.b, cdiO, cdiI,
    dragDrop:1-(a.cd0+cdiI)/(a.cd0+cdiO), floatI:dE*ldI, floatO:dE*ldO};
}
const zone=hb=>hb<0.1?{en:'Deep in ground effect',no:'Dypt i bakkeeffekt',c:'#ec5a47'}:hb<0.25?{en:'In ground effect',no:'I bakkeeffekt',c:'#f0a33a'}:hb<1?{en:'Edge of ground effect',no:'I ytterkanten av bakkeeffekten',c:'#7fcbe8'}:{en:'Free air',no:'Fri luft',c:'#8b99a7'};

/* ---------- markup ---------- */
const css=`
.gfx{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;margin-top:14px;align-items:start}
@media (max-width:1000px){.gfx{grid-template-columns:minmax(0,1fr)}}
.gfx-vp{position:relative;background:#0d141c;border-radius:6px;overflow:hidden;border:1px solid #1c2731}
.gfx-vp canvas{display:block;width:100%;aspect-ratio:16/9}
@media (max-width:640px){.gfx-vp canvas{aspect-ratio:4/4.2}.gfx-tag{display:none}}
.gfx-tag{position:absolute;right:12px;top:40px;font:600 10px/1 var(--f-mono,monospace);letter-spacing:.08em;color:#c9a227;border:1px solid rgba(201,162,39,.45);border-radius:2px;padding:3px 5px}
.gfx-side{background:var(--sheet,#fff);border:1px solid var(--rule-2,#DCE3E6);border-radius:6px;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.gfx-side .seg{display:flex;flex-wrap:wrap}
.gfx-btns{display:flex;gap:8px;flex-wrap:wrap}
.gfx-btns button{flex:1;min-width:120px;border:1px solid var(--ink,#13202A);background:var(--ink,#13202A);color:#fff;border-radius:6px;padding:9px 12px;font:600 13.5px/1.2 var(--f-body,inherit);cursor:pointer}
.gfx-btns button.sec{background:transparent;color:var(--ink,#13202A)}
.gfx-btns button[aria-pressed="true"]{background:#1F5A8F;border-color:#1F5A8F;color:#fff}
.gfx-z{font:600 14px/1.3 var(--f-body,inherit);display:flex;align-items:center;gap:8px}
.gfx-z i{width:10px;height:10px;border-radius:50%;display:inline-block}
.gfx-rd{display:grid;grid-template-columns:1fr auto;gap:6px 12px;font-size:13.5px;border-top:1px solid var(--rule-2,#DCE3E6);padding-top:10px}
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
    <div class="gfx-btns"><button type="button" id="gfxFlare"></button><button type="button" class="sec" id="gfxTo"></button></div>
    <div id="gfxH2"></div>
    <div class="gfx-z" id="gfxZ"></div>
    <div class="gfx-rd" id="gfxRd"></div>
    <div class="gfx-chw"><canvas id="gfxCh" aria-label="Induced drag against height"></canvas><p class="gfx-cap" id="gfxCap"></p></div>
    <label class="gfx-chk"><input type="checkbox" id="gfxMir" checked> <span id="gfxMirL"></span></label>
  </aside>
</div>
<div class="gfx-notes" id="gfxNotes"></div>`;
if(!sec.parentNode){ const quiz=el('quiz'); if(quiz) quiz.before(sec); else (document.querySelector('.atl-main')||document.body).appendChild(sec); }

/* ---------- controls ---------- */
const acSeg=document.createElement('div'); el('gfxAc').appendChild(acSeg);
LAB.seg(acSeg,Object.keys(AC).map(k=>[k,AC[k].n.replace('Airbus ','').replace('Diamond ','')]),S.ac,v=>{ stop(); S.ac=v; S.hb=Math.max(S.hb,minHb()); mkSlider(); upd(); });
const minHb=()=>Math.round(ac().h0/ac().b*1000)/1000;
let hs=null;
function mkSlider(){ el('gfxH2').innerHTML=''; const a=ac();
  hs=LAB.slider(el('gfxH2'),{label:L({en:'Wing height above the runway',no:'Vingens høyde over banen'}),min:minHb(),max:1.5,step:0.005,v:S.hb,
    f:v=>nf(v*a.b*FT,0)+' ft · h/b '+nf(v,2),on:v=>{ stop(); S.hb=v; upd(); }}); }
el('gfxMir').addEventListener('change',e=>{ S.mirror=e.target.checked; draw(); });
function stop(){ S.play=null; el('gfxFlare').setAttribute('aria-pressed','false'); el('gfxTo').setAttribute('aria-pressed','false'); }
function play(kind){ if(S.play===kind){ stop(); return; } stop(); S.play=kind; S.t0=performance.now();
  el(kind==='flare'?'gfxFlare':'gfxTo').setAttribute('aria-pressed','true'); }
el('gfxFlare').addEventListener('click',()=>play('flare'));
el('gfxTo').addEventListener('click',()=>play('to'));

/* ---------- drawing ---------- */
const CV=LAB.fit(el('gfxCv'),()=>draw(),2);
const CH=LAB.fit(el('gfxCh'),()=>chart(),2);
/* Crossflow behind the wing, seen from behind (Trefftz plane): the two tip vortices of strength ±Γ at height h and
   half-spacing s = (π/4)(b/2) (elliptic loading), and their mirror images at −h, which is exactly how potential
   theory makes the ground a wall. Colour = vertical velocity (downwash red, upwash blue), white lines = streamlines
   (contours of the stream function). Normalised by the downwash at the wing centre in free air. */
const DIV=t=>{ /* diverging, perceptual: deep blue → near-black → warm red */
  t=Math.max(-1,Math.min(1,t)); const k=Math.abs(t), c0=[17,24,33];
  const c1=t<0?[236,98,72]:[78,150,214]; const e=Math.pow(k,0.8);
  return [c0[0]+(c1[0]-c0[0])*e, c0[1]+(c1[1]-c0[1])*e, c0[2]+(c1[2]-c0[2])*e]; };
let img=null, imgKey='';
function field(a,h,mir){
  const s=Math.PI/8*a.b, V=[[-s,h,-1],[s,h,1]].concat(mir?[[-s,-h,1],[s,-h,-1]]:[]);
  const vel=(x,y)=>{ let u=0,v=0; for(const [xv,yv,G] of V){ const dx=x-xv, dy=y-yv, r2=Math.max(dx*dx+dy*dy,(0.035*a.b)**2); u+=-G*dy/r2; v+=G*dx/r2; } return [u/(2*Math.PI),v/(2*Math.PI)]; };
  const psi=(x,y)=>{ let p=0; for(const [xv,yv,G] of V){ const r=Math.sqrt(Math.max((x-xv)**2+(y-yv)**2,(0.035*a.b)**2)); p+=-G*Math.log(r); } return p/(2*Math.PI); };
  return {vel,psi,s};
}
function wRef(a){ const s=Math.PI/8*a.b; return 2/(2*Math.PI*s); }   // free-air downwash at the centre
function draw(){
  const g=CV.ctx, W=CV.w, H=CV.h; if(!W) return; const a=ac(), v=vals(), narrow=W<560;
  /* frame: span-wise x from −0.85b to 0.85b, height y from −0.35b (below ground, mirror) to 1.05b */
  const pad={l:12,r:12,t:narrow?72:48,b:narrow?42:30};
  const yTop=Math.max(1.05*a.b,v.h+0.45*a.b), yBot=-0.32*a.b, pw=W-pad.l-pad.r, ph=H-pad.t-pad.b;
  const half=Math.max(0.75*a.b,(pw/ph)*(yTop-yBot)/2), x0=-half, x1=half, sx=pw/(x1-x0), sy=ph/(yTop-yBot), sc=Math.min(sx,sy);
  const ox=pad.l+(pw-(x1-x0)*sc)/2, X=x=>ox+(x-x0)*sc, Y=y=>pad.t+(yTop-y)*sc, gyP=Y(0);
  g.fillStyle='#0d141c'; g.fillRect(0,0,W,H);
  /* colour field (computed on a coarse grid, smoothed by the browser) */
  const F=field(a,v.h,true), wr=wRef(a), nx=narrow?110:180, ny=Math.round(nx*((yTop-yBot)/(x1-x0)));
  const key=[S.ac,v.h.toFixed(2),nx].join();
  if(key!==imgKey){ const c=document.createElement('canvas'); c.width=nx; c.height=ny; const cx=c.getContext('2d'), id=cx.createImageData(nx,ny);
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const x=x0+(i+0.5)/nx*(x1-x0), y=yTop-(j+0.5)/ny*(yTop-yBot);
      const k=(j*nx+i)*4; if(y<0){ id.data[k]=12;id.data[k+1]=17;id.data[k+2]=23;id.data[k+3]=255; continue; }
      const w=F.vel(x,y)[1]/wr, c3=DIV(w*0.9); id.data[k]=c3[0];id.data[k+1]=c3[1];id.data[k+2]=c3[2];id.data[k+3]=255; }
    cx.putImageData(id,0,0); img=c; imgKey=key; }
  g.save(); g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high'; g.drawImage(img,X(x0),Y(yTop),(x1-x0)*sc,(yTop-yBot)*sc); g.restore();
  /* streamlines: contours of ψ by marching squares */
  const cn=narrow?90:150, cm=Math.round(cn*((yTop-yBot)/(x1-x0))), P=new Float32Array((cn+1)*(cm+1));
  for(let j=0;j<=cm;j++) for(let i=0;i<=cn;i++) P[j*(cn+1)+i]=F.psi(x0+i/cn*(x1-x0),yTop-j/cm*(yTop-yBot));
  const step=0.045, lv=[]; for(let q=-1.4;q<=1.4;q+=step) lv.push(q);
  g.save(); g.beginPath(); g.rect(X(x0),Y(yTop),(x1-x0)*sc,(yTop-yBot)*sc); g.clip();
  const cw=(x1-x0)*sc/cn, chh=(yTop-yBot)*sc/cm, bx=X(x0), by=Y(yTop);
  for(const L0 of lv){ g.beginPath();
    for(let j=0;j<cm;j++) for(let i=0;i<cn;i++){ const p00=P[j*(cn+1)+i]-L0, p10=P[j*(cn+1)+i+1]-L0, p01=P[(j+1)*(cn+1)+i]-L0, p11=P[(j+1)*(cn+1)+i+1]-L0;
      const m=(p00>0?1:0)|(p10>0?2:0)|(p11>0?4:0)|(p01>0?8:0); if(m===0||m===15) continue;
      const e=[]; const lerp=(a1,a2)=>a1/(a1-a2);
      if((m&1)!==((m&2)>>1)) e.push([i+lerp(p00,p10),j]); if(((m&2)>>1)!==((m&4)>>2)) e.push([i+1,j+lerp(p10,p11)]);
      if(((m&4)>>2)!==((m&8)>>3)) e.push([i+lerp(p01,p11),j+1]); if(((m&8)>>3)!==(m&1)) e.push([i,j+lerp(p00,p01)]);
      for(let k=0;k+1<e.length;k+=2){ g.moveTo(bx+e[k][0]*cw,by+e[k][1]*chh); g.lineTo(bx+e[k+1][0]*cw,by+e[k+1][1]*chh); } }
    g.strokeStyle='rgba(232,238,243,.42)'; g.lineWidth=0.9; g.stroke(); }
  /* below the ground: the mirror half, dimmed unless asked for */
  g.fillStyle=S.mirror?'rgba(9,13,18,.55)':'rgba(9,13,18,.96)'; g.fillRect(X(x0),gyP,(x1-x0)*sc,Y(yBot)-gyP);
  g.restore();
  /* ground */
  g.strokeStyle='#e6ebef'; g.lineWidth=1.6; g.beginPath(); g.moveTo(X(x0),gyP); g.lineTo(X(x1),gyP); g.stroke();
  g.strokeStyle='rgba(230,235,239,.35)'; g.lineWidth=1; for(let x=X(x0);x<X(x1);x+=9){ g.beginPath(); g.moveTo(x,gyP); g.lineTo(x-6,gyP+6); g.stroke(); }
  /* vortex cores (and mirror images) */
  const core=(x,y,cw,dash)=>{ g.save(); g.setLineDash(dash?[3,3]:[]); g.strokeStyle=dash?'rgba(127,203,232,.85)':'#f4f6f8'; g.lineWidth=1.4; g.beginPath(); g.arc(X(x),Y(y),5,0,7); g.stroke();
    g.beginPath(); g.arc(X(x),Y(y),11,cw?-0.3:Math.PI-0.3,cw?1.6:Math.PI+1.6,!cw); g.stroke(); g.restore(); };
  core(-F.s,v.h,false,false); core(F.s,v.h,true,false);
  if(S.mirror){ core(-F.s,-v.h,true,true); core(F.s,-v.h,false,true); }
  /* the wing, seen from behind */
  g.strokeStyle='#f4f6f8'; g.lineWidth=3; g.beginPath(); g.moveTo(X(-a.b/2),Y(v.h)); g.lineTo(X(a.b/2),Y(v.h)); g.stroke();
  g.fillStyle='#f4f6f8'; g.beginPath(); g.arc(X(0),Y(v.h)+1,Math.max(3,a.b*0.042*sc),0,7); g.fill();
  /* dimensions: h and b, engineering style */
  g.strokeStyle='rgba(230,235,239,.75)'; g.fillStyle='#e6ebef'; g.lineWidth=1; g.font=(narrow?'10.5px':'11.5px')+' IBM Plex Mono, monospace';
  const dxh=X(-a.b/2)-14; g.beginPath(); g.moveTo(dxh,Y(v.h)); g.lineTo(dxh,gyP); g.moveTo(dxh-4,Y(v.h)); g.lineTo(dxh+4,Y(v.h)); g.moveTo(dxh-4,gyP); g.lineTo(dxh+4,gyP); g.stroke();
  g.save(); g.translate(dxh-6,(Y(v.h)+gyP)/2); g.rotate(-Math.PI/2); g.textAlign='center'; g.fillText('h '+nf(v.h*FT,0)+' ft',0,0); g.restore();
  const dyb=Y(v.h)-16; g.beginPath(); g.moveTo(X(-a.b/2),dyb); g.lineTo(X(a.b/2),dyb); g.moveTo(X(-a.b/2),dyb-4); g.lineTo(X(-a.b/2),dyb+4); g.moveTo(X(a.b/2),dyb-4); g.lineTo(X(a.b/2),dyb+4); g.stroke();
  g.textAlign='center'; g.fillText('b '+nf(a.b,1)+' m',X(0),dyb-5); g.textAlign='start';
  /* header and legend */
  g.font='600 '+(narrow?'12px':'13px')+' Public Sans, sans-serif'; g.fillStyle='#e6ebef';
  g.fillText(L({en:'Flow behind the wing, seen from behind',no:'Strømningen bak vingen, sett bakfra'}),12,20);
  g.font=(narrow?'10.5px':'11px')+' IBM Plex Mono, monospace'; g.fillStyle='#8b99a7';
  g.fillText(a.n+' · h/b '+nf(S.hb,2)+' · '+L({en:'induced drag ',no:'indusert motstand '})+nf(v.p*100,0)+' %',12,36);
  const lw=narrow?120:150, lx=narrow?12:W-lw-14, ly=narrow?44:16; const grd=g.createLinearGradient(lx,0,lx+lw,0);
  for(let i=0;i<=10;i++){ const c3=DIV(-1+i/5); grd.addColorStop(i/10,`rgb(${c3.map(Math.round).join(',')})`); }
  g.fillStyle=grd; g.fillRect(lx,ly,lw,7); g.fillStyle='#8b99a7'; g.font='10px IBM Plex Mono, monospace';
  g.fillText(L({en:'downwash',no:'nedvind'}),lx,ly+19); g.textAlign='right'; g.fillText(L({en:'upwash',no:'oppvind'}),lx+lw,ly+19); g.textAlign='start';
  if(S.mirror){ g.fillStyle='rgba(127,203,232,.9)'; g.fillText(L({en:'mirror vortices: the ground as a wall',no:'speilvirvler: bakken som en vegg'}),12,narrow?H-26:H-12); }
  /* centre downwash vs free air (from the vortex model) */
  const wC=F.vel(0,v.h)[1]/(-wr); g.fillStyle='#e6ebef'; g.font=(narrow?'10.5px':'11.5px')+' IBM Plex Mono, monospace';
  const wt=L({en:'downwash at the wing ',no:'nedvind ved vingen '})+nf(Math.max(0,wC)*100,0)+' %';
  if(narrow) g.fillText(wt,12,H-10); else { g.textAlign='right'; g.fillText(wt,W-12,H-12); g.textAlign='start'; }
}
/* induced drag ÷ free air against height, FAA handbook points, the aircraft's own wing height marked */
function chart(){
  const g=CH.ctx, W=CH.w, H=CH.h; if(!W) return; const a=ac(), p=vals().p;
  g.clearRect(0,0,W,H); const l=34,r=8,t=10,b=26, pw=W-l-r, ph=H-t-b, X=hb=>l+hb/1.5*pw, Y=f=>t+(1-f)*ph;
  g.strokeStyle='var(--rule)'; g.strokeStyle='#C6D0D3'; g.lineWidth=1; g.strokeRect(l,t,pw,ph);
  g.font='10px IBM Plex Mono, monospace'; g.fillStyle='#6A7884';
  [0,0.5,1].forEach(f=>{ g.fillText(nf(f*100,0)+'%',2,Y(f)+3); g.strokeStyle='#E3E8EA'; g.beginPath(); g.moveTo(l,Y(f)); g.lineTo(l+pw,Y(f)); g.stroke(); });
  g.textAlign='center'; [0,0.25,0.5,1,1.5].forEach(hb=>g.fillText(String(hb),X(hb),H-12)); g.fillText('h / b',l+pw/2,H-1); g.textAlign='start';
  g.fillStyle='rgba(201,162,39,.12)'; g.fillRect(X(0),t,X(0.25)-X(0),ph);
  g.strokeStyle='#1F5A8F'; g.lineWidth=2; g.beginPath(); for(let i=0;i<=150;i++){ const hb=i/100; i?g.lineTo(X(hb),Y(phi(hb))):g.moveTo(X(hb),Y(phi(hb))); } g.stroke();
  g.fillStyle='#13202A'; [[0.1,0.524],[0.25,0.765],[1,0.986]].forEach(([hb,f])=>{ g.beginPath(); g.rect(X(hb)-2.5,Y(f)-2.5,5,5); g.fill(); });
  const h0=minHb(); g.setLineDash([3,3]); g.strokeStyle='#6A7884'; g.beginPath(); g.moveTo(X(h0),t); g.lineTo(X(h0),t+ph); g.stroke(); g.setLineDash([]);
  g.fillStyle='#B3261E'; g.beginPath(); g.arc(X(Math.min(1.5,S.hb)),Y(p),4.5,0,7); g.fill();
}
function readouts(){ const v=vals(), a=ac(), z=zone(S.hb);
  el('gfxZ').innerHTML=`<i style="background:${z.c}"></i>${L(z)}`;
  const r=(k,val,c)=>`<span>${L(k)}</span><b class="${c||''}">${val}</b>`;
  el('gfxRd').innerHTML=
    r({en:'Induced drag vs free air',no:'Indusert motstand mot fri luft'},nf(v.p*100,0)+' %',v.p<0.6?'hl':'')+
    r({en:'Total drag in the flare',no:'Total motstand i utflatingen'},'−'+nf(v.dragDrop*100,0)+' %')+
    r({en:'Lift at the same α',no:'Løft ved samme α'},'+'+nf(v.lift*100,0)+' %')+
    r({en:'α needed for the same lift',no:'α som trengs for samme løft'},'−'+nf(v.dA,1)+'°')+
    r({en:'Effective aspect ratio',no:'Effektivt sideforhold'},nf(v.ar,1)+' → '+(v.are>99?'> 99':nf(v.are,1)))+
    r({en:'Float from 10 kt too fast',no:'Flyter ved 10 kt for fort'},nf(v.floatI,0)+' m',v.floatI>v.floatO*1.15?'hl':'')+
    r({en:'… without ground effect',no:'… uten bakkeeffekt'},nf(v.floatO,0)+' m');
  el('gfxSee').innerHTML=L({en:`<b>What to see:</b> the ground acts as a wall, which the model represents with a mirror image of the two tip vortices. Lower the wing and the mirror vortices cancel more of the downwash at the wing (the red area shrinks and the streamlines flatten along the runway). Less downwash means less induced drag: the ${a.n} needs ${nf(v.dA,1)}° less α for the same lift, and 10 kt too fast floats about ${nf(v.floatI,0)} m instead of ${nf(v.floatO,0)} m.`,
    no:`<b>Se etter:</b> bakken virker som en vegg, og modellen viser det med et speilbilde av de to tippvirvlene. Senk vingen, og speilvirvlene opphever mer av nedvinden ved vingen (det røde feltet krymper og strømlinjene legger seg flatt langs banen). Mindre nedvind betyr mindre indusert motstand: ${a.n} trenger ${nf(v.dA,1)}° mindre α for samme løft, og 10 kt for fort gir rundt ${nf(v.floatI,0)} m flyting i stedet for ${nf(v.floatO,0)} m.`});
}
function text(){
  el('gfxH').textContent=L({en:'Ground effect',no:'Bakkeeffekt'});
  el('gfxL').textContent=L({en:'Close to the runway the ground blocks part of the downwash, so the wing flies as if it were longer: less induced drag and more lift at the same angle of attack. Fly the flare and the take-off, or set the height yourself.',
    no:'Nær banen stenger bakken for en del av nedvinden, så vingen flyr som om den var lengre: mindre indusert motstand og mer løft ved samme angrepsvinkel. Fly utflatingen og avgangen, eller still inn høyden selv.'});
  el('gfxFlare').textContent=L({en:'▶ Fly the flare',no:'▶ Fly utflatingen'});
  el('gfxTo').textContent=L({en:'▶ Take-off',no:'▶ Avgang'});
  el('gfxCap').textContent=L({en:'Induced drag ÷ free air against height. Squares: FAA handbook figures. Dashed: the wing on the ground. Red: now.',no:'Indusert motstand ÷ fri luft mot høyde. Firkanter: tallene i FAA-håndboken. Stiplet: vingen på bakken. Rødt: nå.'});
  el('gfxMirL').textContent=L({en:'Show the mirror vortices (how the model treats the ground)',no:'Vis speilvirvlene (slik modellen regner bakken)'});
  el('gfxCv').setAttribute('aria-label',L({en:'Side view of the aircraft over the runway with the downwash, and a rear view with the tip vortices',no:'Flyet sett fra siden over banen med nedvinden, og bakfra med tippvirvlene'}));
  el('gfxNotes').innerHTML=[
    [{en:'In the flare',no:'I utflatingen'},{en:'Drag falls as you enter ground effect, so extra speed bleeds off slowly and the aircraft floats. Cross the threshold at the right speed: every extra knot is runway.',no:'Motstanden faller når du kommer inn i bakkeeffekten, så ekstra fart forsvinner sakte og flyet flyter. Kryss terskelen med riktig fart: hver ekstra knop koster bane.'}],
    [{en:'On take-off',no:'Ved avgang'},{en:'The aircraft can lift off below the speed it needs to climb out of ground effect. As it climbs towards one span induced drag returns, and an aircraft lifted off too early can sink back.',no:'Flyet kan løfte seg under farten det trenger for å stige ut av bakkeeffekten. Når det stiger mot én spennvidde, kommer den induserte motstanden tilbake, og et fly som løftet seg for tidlig kan synke ned igjen.'}],
    [{en:'Pitch and the tail',no:'Pitch og haleflaten'},{en:'Less downwash also reaches the tailplane, so the nose tends to drop near the ground and you need more back pressure in the flare. Low-wing aircraft feel it more than high-wing ones.',no:'Mindre nedvind når også haleflaten, så nesen vil ned nær bakken, og du trenger mer baktrykk i utflatingen. Lavvingede fly merker det mer enn høyvingede.'}]
  ].map(([t,d])=>`<div><b>${L(t)}</b>${L(d)}</div>`).join('');
}
function upd(){ if(hs) hs.set(S.hb); readouts(); draw(); chart(); }
/* animation: flare from 1.2 b to touchdown in 9 s (eases out); take-off from the ground to 1.5 b in 9 s */
let vis=false; LAB.visible(el('gfxCv'),on=>vis=on);
(function loop(){ requestAnimationFrame(loop); if(!vis) return;
  if(S.play){ const t=Math.min(1,(performance.now()-S.t0)/9000), lo=minHb();
    S.hb=S.play==='flare'? lo+(1.2-lo)*Math.pow(1-t,1.8) : lo+(1.5-lo)*Math.pow(t,1.6);
    if(hs) hs.set(S.hb); readouts(); if(t>=1) stop(); draw(); chart(); } })();
mkSlider(); text(); upd();
if(LAB.onLang) LAB.onLang(()=>{ mkSlider(); text(); readouts(); draw(); chart(); });
})();
