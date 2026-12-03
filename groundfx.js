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
.gfx-vp{position:relative;background:#0b1118;border-radius:8px;overflow:hidden}
.gfx-vp canvas{display:block;width:100%;aspect-ratio:16/8.2}
@media (max-width:640px){.gfx-vp canvas{aspect-ratio:4/4.6}}
.gfx-tag{position:absolute;left:12px;bottom:10px;font:600 11px/1 var(--f-mono,monospace);letter-spacing:.06em;color:#c9a227;border:1px solid rgba(201,162,39,.5);border-radius:3px;padding:3px 6px}
.gfx-side{background:var(--sheet,#fff);border:1px solid var(--rule-2,#DCE3E6);border-radius:8px;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.gfx-side .seg{display:flex;flex-wrap:wrap}
.gfx-btns{display:flex;gap:8px;flex-wrap:wrap}
.gfx-btns button{flex:1;min-width:120px;border:1px solid var(--ink,#13202A);background:var(--ink,#13202A);color:#fff;border-radius:6px;padding:9px 12px;font:600 13.5px/1.2 var(--f-body,inherit);cursor:pointer}
.gfx-btns button.sec{background:transparent;color:var(--ink,#13202A)}
.gfx-btns button[aria-pressed="true"]{background:#c9a227;border-color:#c9a227;color:#13202A}
.gfx-z{font:600 14px/1.3 var(--f-body,inherit);display:flex;align-items:center;gap:8px}
.gfx-z i{width:10px;height:10px;border-radius:50%;display:inline-block}
.gfx-rd{display:grid;grid-template-columns:1fr auto;gap:6px 12px;font-size:13.5px;border-top:1px solid var(--rule-2,#DCE3E6);padding-top:10px}
.gfx-rd span{color:var(--ink-2,#4C5B66)}.gfx-rd b{font:600 14px/1.3 var(--f-mono,monospace);text-align:right;color:var(--ink,#13202A)}
.gfx-rd b.hl{color:#b3261e}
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
const parts=[]; for(let i=0;i<150;i++) parts.push({x:Math.random(),y:Math.random(),a:Math.random()});
let last=performance.now();
function sideShape(g,x,y,s,a){ /* simple side silhouette, nose to the left, length a.len*s */
  const Lh=a.len*s, H=Lh*0.11;
  g.save(); g.translate(x,y);
  g.fillStyle='#d9dee3'; g.strokeStyle='#6c7a86'; g.lineWidth=1;
  g.beginPath(); g.moveTo(-Lh*0.5,0); g.quadraticCurveTo(-Lh*0.5,-H*0.9,-Lh*0.38,-H); g.lineTo(Lh*0.3,-H); g.lineTo(Lh*0.5,-H*1.05); g.lineTo(Lh*0.5,-H*0.55); g.lineTo(Lh*0.28,H*0.25); g.lineTo(-Lh*0.42,H*0.3); g.quadraticCurveTo(-Lh*0.52,H*0.2,-Lh*0.5,0); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(Lh*0.32,-H); g.lineTo(Lh*0.48,-H*3.1); g.lineTo(Lh*0.52,-H*3.1); g.lineTo(Lh*0.5,-H); g.closePath(); g.fill(); g.stroke();   // fin
  g.fillStyle='#b8c1c9'; g.beginPath(); g.ellipse(-Lh*0.02,H*0.32,Lh*0.17,H*0.22,0,0,7); g.fill();   // wing root (seen from the side)
  g.strokeStyle='#4b5560'; g.lineWidth=Math.max(1.5,H*0.12); g.beginPath(); g.moveTo(-Lh*0.03,H*0.45); g.lineTo(-Lh*0.03,H*0.45+a.h0*s*0.85); g.moveTo(-Lh*0.4,H*0.3); g.lineTo(-Lh*0.4,H*0.3+a.h0*s*0.8); g.stroke();
  g.fillStyle='#22292f'; for(const gx of [-0.03,-0.4]){ g.beginPath(); g.arc(gx*Lh,H*0.45+a.h0*s*0.85,Math.max(2,H*0.25),0,7); g.fill(); }
  g.restore();
}
function draw(){
  const g=CV.ctx, W=CV.w, H=CV.h; if(!W) return; const a=ac(), v=vals(), narrow=W<560, now=performance.now(), dt=Math.min(0.05,(now-last)/1000); last=now;
  g.clearRect(0,0,W,H);
  const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#0b1220'); sky.addColorStop(1,'#16202c'); g.fillStyle=sky; g.fillRect(0,0,W,H);
  /* scale: show 1.6 spans of height above the runway */
  const iwN=W*0.5, ihN=iwN*0.72, gy=H*0.86, top=narrow?ihN+22:H*0.1, sc=Math.min((gy-top)/(1.6*a.b),W*(narrow?0.62:0.42)/a.len), xw=W*(narrow?0.6:0.38);
  /* ground-effect zone bands */
  const band=(h0,h1,al)=>{ g.fillStyle=`rgba(240,163,58,${al})`; g.fillRect(0,gy-h1*a.b*sc,W,(h1-h0)*a.b*sc); };
  band(0,0.25,0.11); band(0.25,1,0.05);
  g.setLineDash([4,5]); g.strokeStyle='rgba(240,163,58,.55)'; g.lineWidth=1;
  for(const hb of [0.25,1]){ const y=gy-hb*a.b*sc; g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
  g.setLineDash([]);
  g.font=(narrow?'10.5px':'11.5px')+' IBM Plex Mono, monospace'; g.fillStyle='rgba(240,163,58,.9)'; g.textAlign='right';
  if(gy-a.b*sc-6>top) g.fillText(L(narrow?{en:'1 span',no:'1 spennvidde'}:{en:'1 wingspan: edge of ground effect',no:'1 spennvidde: ytterkant av bakkeeffekt'}),W-10,gy-a.b*sc-6);
  g.fillText(L(narrow?{en:'¼ span',no:'¼ spennvidde'}:{en:'¼ wingspan: strong ground effect',no:'¼ spennvidde: sterk bakkeeffekt'}),W-10,gy-0.25*a.b*sc-6); g.textAlign='start';
  /* runway */
  const rg=g.createLinearGradient(0,gy,0,H); rg.addColorStop(0,'#2c3238'); rg.addColorStop(1,'#15191d'); g.fillStyle=rg; g.fillRect(0,gy,W,H-gy);
  g.fillStyle='#d9dde0'; const off=(S.play?now/1000*60:0)%60; for(let x=-off;x<W;x+=60) g.fillRect(x,gy+4,28,2);
  /* aircraft (wing at height h) */
  const wy=gy-v.h*sc;
  /* downwash particles: flow from left to right; behind the wing they are pushed down, and the ground turns them flat */
  const eps=0.10+0.05*(a.cl-1.2);   // downwash angle in free air (rad), scaled up for the picture
  parts.forEach(pt=>{
    let X=pt.x*W, Y=top+pt.y*(gy-top);
    const behind=X>xw-a.len*sc*0.05, d=Math.max(0,(X-(xw))/(a.b*sc));
    const near=Math.exp(-Math.abs(Y-wy)/(0.35*a.b*sc));
    let vy=behind?eps*3.2*near*Math.min(1,d*3+0.3)*v.p:0;                 // weaker downwash in ground effect
    const hgt=(gy-Y)/(a.b*sc); if(hgt<0.25) vy*=hgt/0.25;                  // the ground stops the vertical flow
    const vx=1;
    pt.x+=dt*0.22*vx; pt.y+=dt*0.22*vy*(W/(gy-top));
    if(pt.x>1||pt.y>0.995){ pt.x=Math.random()*0.15; pt.y=Math.random(); }
    X=pt.x*W; Y=top+pt.y*(gy-top);
    g.strokeStyle=behind&&near>0.15?`rgba(236,90,71,${0.25+0.55*near})`:'rgba(160,190,215,.35)'; g.lineWidth=1.4;
    g.beginPath(); g.moveTo(X,Y); g.lineTo(X-8,Y-vy*8); g.stroke();
  });
  sideShape(g,xw,wy-a.len*sc*0.04,sc,a);
  /* height marker */
  g.strokeStyle='#e6ebef'; g.lineWidth=1; g.beginPath(); g.moveTo(xw-a.len*sc*0.62,wy); g.lineTo(xw-a.len*sc*0.62,gy); g.stroke();
  [wy,gy].forEach(y=>{ g.beginPath(); g.moveTo(xw-a.len*sc*0.62-4,y); g.lineTo(xw-a.len*sc*0.62+4,y); g.stroke(); });
  g.fillStyle='#e6ebef'; g.font=(narrow?'11px':'12.5px')+' IBM Plex Mono, monospace';
  if(narrow){ g.fillText('h = '+nf(v.h*FT,0)+' ft · h/b '+nf(S.hb,2),8,top-4); }
  else { g.textAlign='right'; g.fillText('h = '+nf(v.h*FT,0)+' ft',xw-a.len*sc*0.62-8,(wy+gy)/2); g.fillText('h/b = '+nf(S.hb,2),xw-a.len*sc*0.62-8,(wy+gy)/2+16); g.textAlign='start'; }
  /* rear-view inset: tip vortices and their mirror images */
  const iw=narrow?iwN:W*0.27, ih=iw*0.72, ix=W-iw-(narrow?8:10), iy=narrow?8:12;
  g.fillStyle='rgba(8,13,19,.88)'; g.strokeStyle='rgba(255,255,255,.12)'; g.fillRect(ix,iy,iw,ih); g.strokeRect(ix,iy,iw,ih);
  const isc=iw/(1.5*a.b), igy=iy+ih*0.66, icx=ix+iw/2, iwy=igy-Math.min(v.h,0.5*a.b)*isc*1.3;
  g.fillStyle='#2c3238'; g.fillRect(ix,igy,iw,iy+ih-igy);
  g.strokeStyle='#d9dee3'; g.lineWidth=2.2; g.beginPath(); g.moveTo(icx-a.b/2*isc,iwy); g.lineTo(icx+a.b/2*isc,iwy); g.stroke();
  g.fillStyle='#d9dee3'; g.beginPath(); g.arc(icx,iwy+1,Math.max(3,a.b*0.05*isc),0,7); g.fill();
  const spread=1+0.35*(1-v.p), tt=now/1000;
  [-1,1].forEach(sg=>{ const vx=icx+sg*(Math.PI/8)*a.b*isc*spread, vy=iwy+4;
    for(let i=0;i<40;i++){ const u=i/40, r=Math.max(6,a.b*0.09*isc)*Math.sqrt(u), an=sg*tt*(2.4/(0.3+u))+i*2.4; g.globalAlpha=0.35*(1-u*0.6); g.fillStyle='#eef2f6'; g.beginPath(); g.arc(vx+r*Math.cos(an),vy+r*Math.sin(an),1.2+1.5*u,0,7); g.fill(); }
    g.globalAlpha=1;
    if(S.mirror){ const my=igy+(igy-vy); if(my<iy+ih-2){ g.save(); g.beginPath(); g.rect(ix,igy,iw,iy+ih-igy); g.clip(); g.setLineDash([3,3]); g.strokeStyle='#7fcbe8'; g.lineWidth=1.2; g.beginPath(); g.arc(vx,my,Math.max(6,a.b*0.07*isc),0,7); g.stroke(); g.restore(); g.setLineDash([]); } }
  });
  g.font='10.5px IBM Plex Mono, monospace'; g.fillStyle='#8b99a7'; g.fillText(L({en:'from behind: tip vortices',no:'bakfra: tippvirvler'}),ix+8,iy+14);
  if(S.mirror){ g.fillStyle='#7fcbe8'; g.fillText(L({en:'mirror vortices',no:'speilvirvler'}),ix+8,iy+ih-6); }
  /* zone label on the main view */
  const z=zone(S.hb), zy=narrow?24:34; g.font='600 '+(narrow?'12px':'13.5px')+' Public Sans, sans-serif'; g.fillStyle=z.c; g.fillText(L(z),12,zy);
  g.font=(narrow?'11px':'12px')+' IBM Plex Mono, monospace'; g.fillStyle='#c4ccd3';
  g.fillText(L({en:'Induced drag ',no:'Indusert motstand '})+nf(v.p*100,0)+' %',12,zy+18);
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
  el('gfxSee').innerHTML=L({en:`<b>What to see:</b> below about a quarter of the wingspan the red downwash behind the wing gets weaker and turns flat along the runway, and the tip vortices are pushed outwards. The ${a.n} then needs less α for the same lift and loses less speed: 10 kt extra floats about ${nf(v.floatI,0)} m instead of ${nf(v.floatO,0)} m.`,
    no:`<b>Se etter:</b> under omtrent en fjerdedel av spennvidden blir den røde nedvinden bak vingen svakere og legger seg flatt langs banen, og tippvirvlene presses utover. ${a.n} trenger da mindre α for samme løft og taper mindre fart: 10 kt ekstra gir rundt ${nf(v.floatI,0)} m flyting i stedet for ${nf(v.floatO,0)} m.`});
}
function text(){
  el('gfxH').textContent=L({en:'Ground effect',no:'Bakkeeffekt'});
  el('gfxL').textContent=L({en:'Close to the runway the ground blocks part of the downwash, so the wing flies as if it were longer: less induced drag and more lift at the same angle of attack. Fly the flare and the take-off, or set the height yourself.',
    no:'Nær banen stenger bakken for en del av nedvinden, så vingen flyr som om den var lengre: mindre indusert motstand og mer løft ved samme angrepsvinkel. Fly utflatingen og avgangen, eller still inn høyden selv.'});
  el('gfxFlare').textContent=L({en:'▶ Fly the flare',no:'▶ Fly utflatingen'});
  el('gfxTo').textContent=L({en:'▶ Take-off',no:'▶ Avgang'});
  el('gfxMirL').textContent=L({en:'Show the mirror vortices (how the model treats the ground)',no:'Vis speilvirvlene (slik modellen regner bakken)'});
  el('gfxCv').setAttribute('aria-label',L({en:'Side view of the aircraft over the runway with the downwash, and a rear view with the tip vortices',no:'Flyet sett fra siden over banen med nedvinden, og bakfra med tippvirvlene'}));
  el('gfxNotes').innerHTML=[
    [{en:'In the flare',no:'I utflatingen'},{en:'Drag falls as you enter ground effect, so extra speed bleeds off slowly and the aircraft floats. Cross the threshold at the right speed: every extra knot is runway.',no:'Motstanden faller når du kommer inn i bakkeeffekten, så ekstra fart forsvinner sakte og flyet flyter. Kryss terskelen med riktig fart: hver ekstra knop koster bane.'}],
    [{en:'On take-off',no:'Ved avgang'},{en:'The aircraft can lift off below the speed it needs to climb out of ground effect. As it climbs towards one span induced drag returns, and an aircraft lifted off too early can sink back.',no:'Flyet kan løfte seg under farten det trenger for å stige ut av bakkeeffekten. Når det stiger mot én spennvidde, kommer den induserte motstanden tilbake, og et fly som løftet seg for tidlig kan synke ned igjen.'}],
    [{en:'Pitch and the tail',no:'Pitch og haleflaten'},{en:'Less downwash also reaches the tailplane, so the nose tends to drop near the ground and you need more back pressure in the flare. Low-wing aircraft feel it more than high-wing ones.',no:'Mindre nedvind når også haleflaten, så nesen vil ned nær bakken, og du trenger mer baktrykk i utflatingen. Lavvingede fly merker det mer enn høyvingede.'}]
  ].map(([t,d])=>`<div><b>${L(t)}</b>${L(d)}</div>`).join('');
}
function upd(){ if(hs) hs.set(S.hb); readouts(); draw(); }
/* animation: flare from 1.2 b to touchdown in 9 s (eases out); take-off from the ground to 1.5 b in 9 s */
let vis=false; LAB.visible(el('gfxCv'),on=>vis=on);
(function loop(){ requestAnimationFrame(loop); if(!vis) return;
  if(S.play){ const t=Math.min(1,(performance.now()-S.t0)/9000), lo=minHb();
    S.hb=S.play==='flare'? lo+(1.2-lo)*Math.pow(1-t,1.8) : lo+(1.5-lo)*Math.pow(t,1.6);
    if(hs) hs.set(S.hb); readouts(); if(t>=1) stop(); }
  draw(); })();
mkSlider(); text(); upd();
if(LAB.onLang) LAB.onLang(()=>{ mkSlider(); text(); readouts(); draw(); });
})();
