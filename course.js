/* NORDAP – course.js: the ATPL course model used by gennav.html (EASA 061) and radionav.html (EASA 062).
   One dark viewport: chapter tabs on top, an animated, interactive picture with a numbered step list beside it,
   Previous / Play / Next under the picture, the step's own controls in the Controls panel, and a "What you're seeing" line.
   Every step teaches one basic principle; a Key concepts card opens its step with COURSE.go(chapter, step).

   COURSE.mount(cfg):
     cfg.chapters [{k, t:{en,no}, S:{defaults}, steps:[step]}]
     step {k, t, d, fx?, look, ctl?, seg?, draw(g,W,H,S,X), chip?(S,X), drag?(S,x,y,X,phase), go?:{t,fn}}
       t, d, look, fx: {en,no}. d may hold <em>; fx is a short formula line (shown under the text).
       ctl: [{k, label:{en,no}, min, max, step, f:v=>string}] sliders bound to S[k] (S belongs to the chapter).
       seg: [{k, label:{en,no}, items:[[value,{en,no}],...]}] button groups bound to S[k].
       draw: X = {tm seconds, a arrival 0..1 (eased), fs font scale, ph phone, U helpers, L, nf, step, chapter}.
       chip: [[label{en,no}|string, value string, cls?], ...] for the read-out chip.
     COURSE.go(chapterKey, stepKey) opens a step (used by the Key concepts cards).
   EARTH: real-texture globe and charts drawn per pixel from img/globe/earth-day-2k.webp (inverse projections).
   Own design. Teaching values only; not for navigation. */
(function(){
'use strict';
if(window.COURSE) return;
const css=`
.ac-vp{background:radial-gradient(130% 100% at 40% 0%,#1f2a35 0%,#131b23 55%,#0c1217 100%)}
.ac-vp .vbar{padding:10px 10px 6px;border-bottom:1px solid rgba(255,255,255,.06)}
.ac-vp .vtabs button{font-size:13px;padding:6px 11px}
.ac-vp .vtabs .ac-one{font-family:var(--f-mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9CC6EE;padding:6px 4px}
.ac-vp .vtabs button i{font-style:normal;font-family:var(--f-mono);font-size:10.5px;color:#7F8B96;margin-right:6px}
.ac-vp .vtabs button.on i{color:#13181D}
.ac-vp .vtabs button.on{background:#E6EBEF;color:#13181D;border-color:#E6EBEF;font-weight:600}
.ac-body{display:grid;grid-template-columns:minmax(0,1fr) 336px;min-height:0}
.ac-stage{position:relative;min-width:0;display:flex;flex-direction:column}
.ac-stage .vcv{position:relative}
.ac-stage canvas{display:block;width:100%;aspect-ratio:16/10.4;max-height:680px;outline:0;touch-action:none}
.ac-stage canvas.drag{cursor:grab}
.ac-stage canvas:focus-visible{box-shadow:inset 0 0 0 2px var(--focus-dark)}
.ac-stage .vchip{max-width:min(250px,calc(100% - 20px));flex-direction:column;flex-wrap:nowrap;gap:4px}
.ac-stage .vchip b{font-size:12.5px}
.ac-tr{display:flex;align-items:center;gap:8px;padding:9px 12px 11px;border-top:1px solid rgba(255,255,255,.06);background:rgba(8,12,16,.35);margin-top:auto}
.ac-tr button{font-family:var(--f-body);font-size:12.5px;font-weight:500;background:rgba(18,22,26,.62);color:#C3CCD4;border:1px solid rgba(255,255,255,.12);border-radius:4px;padding:5px 12px;min-height:34px;cursor:pointer;white-space:nowrap}
.ac-tr button:hover{color:#fff;border-color:rgba(255,255,255,.3)}
.ac-tr button:focus-visible{outline:2px solid var(--focus-dark);outline-offset:2px}
.ac-tr button.pl{background:#E6EBEF;color:#13181D;border-color:#E6EBEF;font-weight:600;min-width:86px}
.ac-tr button[disabled]{opacity:.35;cursor:default}
.ac-tr .dots{flex:1;display:flex;justify-content:center;gap:6px;min-width:0;flex-wrap:wrap}
.ac-tr .dots button{all:unset;cursor:pointer;width:9px;height:9px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35)}
.ac-tr .dots button.on{background:#7FB2E5;border-color:#7FB2E5}
.ac-tr .dots button:focus-visible{outline:2px solid var(--focus-dark);outline-offset:2px}
.ac-tr .n{font-family:var(--f-mono);font-size:11.5px;color:#8E99A4;min-width:46px;text-align:right}
.ac-side{position:relative;background:#121a21;border-left:1px solid rgba(255,255,255,.07);min-width:0}
.ac-list{position:absolute;inset:0;display:flex;flex-direction:column;min-width:0}
.ac-list .ch{padding:14px 18px 10px;border-bottom:1px solid rgba(255,255,255,.06)}
.ac-list .ch .k{display:block;font-family:var(--f-mono);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#7FB2E5}
.ac-list .ch b{display:block;font-family:var(--f-display);font-stretch:92%;font-weight:700;font-size:18px;line-height:1.2;color:#F2F5F7;margin-top:3px}
.ac-list .ch p{margin:4px 0 0;font-size:12.5px;line-height:1.45;color:#9AA6B1}
.ac-list ol{list-style:none;margin:0;padding:6px 0 10px;overflow:auto;flex:1;scrollbar-width:thin}
.ac-list li{margin:0;padding:0}
.ac-list li>button{all:unset;box-sizing:border-box;display:grid;grid-template-columns:26px minmax(0,1fr);gap:0 10px;width:100%;padding:8px 16px 8px 14px;cursor:pointer;color:#8E99A4;border-left:3px solid transparent}
.ac-list li>button:hover{color:#E2E8EE;background:rgba(255,255,255,.03)}
.ac-list li>button:focus-visible{outline:2px solid var(--focus-dark);outline-offset:-2px}
.ac-list li i{font-style:normal;font-family:var(--f-mono);font-size:11px;width:22px;height:22px;border-radius:50%;border:1px solid rgba(255,255,255,.22);display:grid;place-items:center;margin-top:1px;color:#AEB8C1}
.ac-list li b{font-family:var(--f-display);font-stretch:92%;font-weight:650;font-size:14.5px;line-height:1.3;color:inherit;align-self:center}
.ac-list li .tx{grid-column:2;display:none}
.ac-list li .tx details.acm,.ac-cap details.acm{margin:2px 0 4px}
.ac-list li .tx details.acm summary,.ac-cap details.acm summary{cursor:pointer;font-size:12.5px;font-weight:600;color:#9CC6EE;list-style:none;padding:2px 0}
.ac-list li .tx details.acm summary::-webkit-details-marker,.ac-cap details.acm summary::-webkit-details-marker{display:none}
.ac-list li .tx details.acm summary::before,.ac-cap details.acm summary::before{content:"+ "}
.ac-list li .tx details.acm[open] summary::before,.ac-cap details.acm[open] summary::before{content:"− "}
.ac-list li .tx p{margin:6px 0 2px;font-size:13.5px;line-height:1.55;color:#C9D2DA}
.ac-list li .tx p em{font-style:normal;color:#fff;font-weight:600}
.ac-list li .tx .fx{margin:8px 0 4px;font-family:var(--f-mono);font-size:12px;line-height:1.5;color:#EAF1F6;background:rgba(127,178,229,.09);border:1px solid rgba(127,178,229,.22);border-radius:4px;padding:6px 9px;white-space:normal}
.ac-list li .tx .go{display:inline-block;margin:4px 0 6px;font-size:12px;font-weight:600;color:#9CC6EE;background:none;border:0;padding:2px 0;cursor:pointer;text-decoration:none}
.ac-list li .tx .go:hover{text-decoration:underline}
.ac-list li.on>button{color:#fff;border-left-color:#7FB2E5;background:rgba(127,178,229,.07)}
.ac-list li.on i{background:#7FB2E5;border-color:#7FB2E5;color:#13181D;font-weight:600}
.ac-list li.on .tx{display:block;padding:0 16px 10px 53px;border-left:3px solid #7FB2E5;background:rgba(127,178,229,.07)}
.ac-cap{display:none}
/* the step's own controls, inside the active step (dark) */
.ac-ctl{margin:10px 0 4px;padding:10px 0 2px;border-top:1px solid rgba(255,255,255,.08)}
.ac-ctl:empty{display:none}
.ac-ctl .ctl{margin:4px 0 10px}
.ac-ctl .ctl label{color:#AEB8C1;font-size:12.5px;margin-bottom:4px}
.ac-ctl .ctl label output{color:#F2F5F7;font-size:12.5px}
.ac-ctl input[type=range]{width:100%;accent-color:#7FB2E5;margin:0}
.ac-ctl .sgl{font-size:12.5px;color:#AEB8C1;margin:2px 0 5px}
.ac-ctl .seg{margin:0 0 10px;gap:3px}
.ac-ctl .seg button{font-size:12.5px;padding:5px 9px;background:rgba(18,22,26,.62);color:#AEB8C1;border:1px solid rgba(255,255,255,.12);border-radius:4px!important;margin:0;flex:0 1 auto}
.ac-ctl .seg button:hover{color:#fff;border-color:rgba(255,255,255,.3);background:rgba(18,22,26,.8)}
.ac-ctl .seg button.on{background:#E6EBEF;color:#13181D;border-color:#E6EBEF}
.ac-ctl .ac-none{font-size:12px;color:#8E99A4;margin:0;line-height:1.45}
body.depth-instructor .ac-list li b{font-size:16px}
body.depth-instructor .ac-list li .tx p{font-size:15.5px}
body.depth-instructor .ac-list li .tx .fx{font-size:13.5px}
body.depth-instructor .ac-body{grid-template-columns:minmax(0,1fr) 380px}
@media (max-width:1180px){.ac-body{grid-template-columns:minmax(0,1fr) 290px}}
@media (max-width:900px){
 .ac-body{grid-template-columns:minmax(0,1fr)}
 .ac-stage canvas{aspect-ratio:1/1;max-height:none}
 .ac-side{border-left:0;border-top:1px solid rgba(255,255,255,.07)}
 .ac-list{position:static}
 .ac-list .ch{padding:12px 14px 8px}.ac-list .ch p{display:none}
 .ac-list ol{display:none}
 .ac-cap{display:block;padding:10px 14px 14px}
 .ac-cap .k{display:block;font-family:var(--f-mono);font-size:10.5px;letter-spacing:.07em;text-transform:uppercase;color:#8E99A4}
 .ac-cap b{display:block;font-family:var(--f-display);font-stretch:92%;font-weight:650;font-size:17px;color:#fff;margin:2px 0 4px;line-height:1.25}
 .ac-cap p{margin:0;font-size:14.5px;line-height:1.55;color:#C9D2DA}
 .ac-cap p em{font-style:normal;color:#fff;font-weight:600}
 .ac-cap .fx{margin:8px 0 2px;font-family:var(--f-mono);font-size:12.5px;line-height:1.5;color:#EAF1F6;background:rgba(127,178,229,.09);border:1px solid rgba(127,178,229,.22);border-radius:4px;padding:6px 9px}
 .ac-cap .go{display:inline-block;margin-top:6px;font-size:13px;font-weight:600;color:#9CC6EE;background:none;border:0;padding:4px 0;cursor:pointer;text-decoration:none}
 .ac-vp .vbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.ac-vp .vbar::-webkit-scrollbar{display:none}
 .ac-vp .vtabs{flex-wrap:nowrap}
 .ac-tr{flex-wrap:wrap}.ac-tr .dots{order:5;flex-basis:100%;margin-top:2px}
 .ac-stage .vchip{max-width:min(200px,calc(100% - 20px))}
 .ac-stage .vchip b{font-size:11.5px}
}
@media (max-width:520px){.ac-stage canvas{aspect-ratio:1/1.12}}
@media (pointer:coarse){.ac-tr button{min-height:44px}.ac-tr .dots button{width:14px;height:14px}}
`;
const sty=document.createElement('style'); sty.textContent=css; document.head.appendChild(sty);
const L=o=>window.LAB?LAB.L(o):(o&&o.en!==undefined?o.en:o);
const nf=(v,d)=>window.LAB?LAB.nf(v,d||0):Number(v).toFixed(d||0);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* the first sentence shown, the rest behind a small "More" toggle: keeps the model panel calm */
const split2=h=>{ const m=String(h).match(/^([\s\S]+?[.!?:])\s+(?=[A-ZÆØÅ<«"(])/); return m?[m[1],String(h).slice(m[0].length)]:[String(h),'']; };
const shortP=h=>{ const [a,b]=split2(h); return `<p>${a}</p>`+(b?`<details class="acm"><summary>${L(t2('More','Mer'))}</summary><p>${b}</p></details>`:''); };
const t2=(en,no)=>({en,no});
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const D2R=Math.PI/180, R2D=180/Math.PI;

/* ---------------- drawing helpers ---------------- */
const FONT={mono:'"IBM Plex Mono", ui-monospace, monospace',body:'"Public Sans", system-ui, sans-serif',disp:'"Archivo", "Public Sans", system-ui, sans-serif'};
const C={ink:'#E2E8EE',dim:'#8E99A4',dim2:'#5E6D7C',faint:'rgba(255,255,255,.12)',grid:'rgba(200,215,225,.12)',mag:'#7FB2E5',blue:'#7FC6EE',cyan:'#7FCBE8',
  green:'#71CC93',amber:'#F0B440',red:'#EC5A47',violet:'#B9A3F2',white:'#F4F7F9',pink:'#E58FB8',sea:'#0f2131',land:'#2a3a33'};
const U={C,FONT,fs:1,D2R,R2D,
  clamp:(v,a,b)=>Math.max(a,Math.min(b,v)), lerp:(a,b,k)=>a+(b-a)*k,
  ease:k=>k<=0?0:k>=1?1:k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,
  /* part of the arrival animation: 0 before from, 1 after to */
  seg:(a,from,to)=>Math.max(0,Math.min(1,(a-from)/((to-from)||1))),
  norm:a=>((a%360)+360)%360,
  diff:(a,b)=>{ let d=((a-b)%360+540)%360-180; return d===-180?180:d; },
  d3:a=>{ let v=Math.round(((a%360)+360)%360)%360; return String(v===0?360:v).padStart(3,'0'); },
  txt(g,s,x,y,o){ o=o||{}; const sz=(o.size||12)*U.fs; g.font=(o.w||(o.mono?500:600))+' '+sz.toFixed(1)+'px '+(o.mono?FONT.mono:o.disp?FONT.disp:FONT.body);
    g.fillStyle=o.col||C.ink; g.textAlign=o.al||'left'; g.textBaseline=o.bl||'alphabetic'; const ga=g.globalAlpha; if(o.a!=null) g.globalAlpha=ga*o.a;
    if(o.halo){ g.strokeStyle=o.halo===true?'rgba(8,12,16,.85)':o.halo; g.lineWidth=3.2; g.lineJoin='round'; g.strokeText(s,x,y); }
    g.fillText(s,x,y); g.globalAlpha=ga; g.textBaseline='alphabetic'; g.textAlign='left'; return g.measureText(s).width; },
  tw(g,s,o){ o=o||{}; g.font=(o.w||(o.mono?500:600))+' '+((o.size||12)*U.fs).toFixed(1)+'px '+(o.mono?FONT.mono:FONT.body); return g.measureText(s).width; },
  pill(g,s,x,y,o){ o=o||{}; const fs=(o.size||11.5)*U.fs; g.font=(o.w||600)+' '+fs.toFixed(1)+'px '+(o.mono?FONT.mono:FONT.body);
    const w=g.measureText(s).width+(o.pad||14), h=fs+(o.ph||9); let x0=o.al==='right'?x-w:o.al==='center'?x-w/2:x;
    if(o.fit) x0=Math.max(4,Math.min(o.fit-w-4,x0));
    g.save(); if(o.a!=null) g.globalAlpha*=o.a;
    g.fillStyle=o.bg||'rgba(13,20,27,.92)'; g.strokeStyle=o.bd||o.col||'rgba(255,255,255,.2)'; g.lineWidth=1;
    g.beginPath(); g.roundRect?g.roundRect(x0,y-h/2,w,h,o.r!=null?o.r:h/2):g.rect(x0,y-h/2,w,h); g.fill(); g.stroke();
    g.fillStyle=o.tc||o.col||C.ink; g.textAlign='center'; g.textBaseline='middle'; g.fillText(s,x0+w/2,y+.5); g.restore(); return {x0,w,h}; },
  line(g,x1,y1,x2,y2,col,w,dash,a){ g.save(); if(a!=null) g.globalAlpha*=a; g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.restore(); },
  poly(g,pts,col,w,dash,close,fill){ if(pts.length<2) return; g.save(); g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); if(close) g.closePath();
    if(fill){ g.fillStyle=fill; g.fill(); } if(col){ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.lineJoin='round'; g.lineCap='round'; g.stroke(); } g.restore(); },
  dot(g,x,y,r,fill,stroke,w){ g.beginPath(); g.arc(x,y,r,0,Math.PI*2); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=w||1.5; g.stroke(); } },
  arrow(g,x0,y0,x1,y1,col,o){ o=o||{}; const a=Math.atan2(y1-y0,x1-x0), hs=o.head||8;
    g.save(); if(o.a!=null) g.globalAlpha*=o.a; g.strokeStyle=col; g.fillStyle=col; g.lineWidth=o.lw||2; g.lineCap='round'; if(o.dash) g.setLineDash(o.dash);
    g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1-Math.cos(a)*hs*.6,y1-Math.sin(a)*hs*.6); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x1-hs*Math.cos(a-.42),y1-hs*Math.sin(a-.42)); g.lineTo(x1-hs*Math.cos(a+.42),y1-hs*Math.sin(a+.42)); g.closePath(); g.fill();
    if(o.both){ const b=a+Math.PI; g.beginPath(); g.moveTo(x0,y0); g.lineTo(x0-hs*Math.cos(b-.42),y0-hs*Math.sin(b-.42)); g.lineTo(x0-hs*Math.cos(b+.42),y0-hs*Math.sin(b+.42)); g.closePath(); g.fill(); }
    g.restore(); },
  /* arc between two screen angles in degrees measured clockwise from north (screen up) */
  arcB(g,x,y,r,b1,b2,col,w,dash){ const d=U.diff(b2,b1); const a1=(b1-90)*D2R, a2=(b1+d-90)*D2R; g.save(); g.strokeStyle=col; g.lineWidth=w||1.5; g.setLineDash(dash||[]); g.beginPath(); g.arc(x,y,r,Math.min(a1,a2),Math.max(a1,a2)); g.stroke(); g.restore(); },
  rr(g,x,y,w,h,r){ g.beginPath(); g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h); },
  /* a small airliner seen from above, nose along brg (deg clockwise from screen up) */
  plane(g,x,y,brg,s,col,o){ o=o||{}; const PL=[[0,-1],[.09,-.8],[.1,-.25],[.92,.08],[.92,.2],[.1,.06],[.07,.58],[.36,.76],[.36,.86],[0,.8]];
    const a=brg*D2R, c=Math.cos(a), sn=Math.sin(a); const pts=PL.concat(PL.slice(1,-1).reverse().map(([px,py])=>[-px,py]));
    g.save(); if(o.shadow!==false){ g.shadowColor='rgba(0,0,0,.55)'; g.shadowBlur=6; g.shadowOffsetY=2; }
    g.fillStyle=col||'#F4F7F9'; g.beginPath(); pts.forEach(([px,py],i)=>{ const X=x+(px*c-py*sn)*s, Y=y+(px*sn+py*c)*s; i?g.lineTo(X,Y):g.moveTo(X,Y); }); g.closePath(); g.fill(); g.restore(); },
  /* a dark rounded panel (instrument bezel or info card) */
  panel(g,x,y,w,h,o){ o=o||{}; g.save(); U.rr(g,x,y,w,h,o.r==null?8:o.r); g.fillStyle=o.bg||'rgba(9,13,17,.78)'; g.fill(); g.strokeStyle=o.bd||'rgba(255,255,255,.1)'; g.lineWidth=1; g.stroke(); g.restore(); },
  /* compass rose ticks round (cx,cy) radius R, rotated so that `up` (deg) is at the top */
  rose(g,cx,cy,R,up,o){ o=o||{}; up=up||0; for(let b=0;b<360;b+=5){ const a=(b-up-90)*D2R, l=b%30===0?11:b%10===0?7:4, c=Math.cos(a), s=Math.sin(a);
      U.line(g,cx+c*R,cy+s*R,cx+c*(R-l),cy+s*(R-l),b%30===0?'rgba(236,242,246,.85)':'rgba(214,226,236,.35)',b%30===0?1.4:1); }
    if(o.labels!==false) for(let b=0;b<360;b+=30){ const a=(b-up-90)*D2R, x=cx+Math.cos(a)*(R-22), y=cy+Math.sin(a)*(R-22), card={0:'N',90:o.no?'Ø':'E',180:'S',270:o.no?'V':'W'}[b];
      U.txt(g,card||String(b/10),x,y+4,{al:'center',size:card?12.5:10.5,w:card?700:500,col:card?C.white:'#9AA6B1',mono:!card}); } },
  /* background grid for plan views */
  grid(g,W,H,step,col){ g.save(); g.strokeStyle=col||'rgba(200,215,225,.06)'; g.lineWidth=1; g.beginPath(); for(let x=(W/2)%step;x<W;x+=step){ g.moveTo(x+.5,0); g.lineTo(x+.5,H); } for(let y=(H/2)%step;y<H;y+=step){ g.moveTo(0,y+.5); g.lineTo(W,y+.5); } g.stroke(); g.restore(); },
  /* wrap text into lines that fit width w (returns the y after the last line) */
  wrap(g,s,x,y,w,o){ o=o||{}; const lh=(o.lh||16)*U.fs; const words=String(s).split(' '); let ln=''; const lines=[];
    U.tw(g,'',o); for(const wd of words){ const t=ln?ln+' '+wd:wd; if(g.measureText(t).width>w&&ln){ lines.push(ln); ln=wd; } else ln=t; } if(ln) lines.push(ln);
    lines.forEach((l,i)=>U.txt(g,l,x,y+i*lh,o)); return y+lines.length*lh; },
  /* sine wave from x0 to x1 around y, amplitude A, wavelength lam (px), phase (rad) */
  wave(g,x0,x1,y,A,lam,ph,col,w,env){ g.save(); g.strokeStyle=col; g.lineWidth=w||2; g.beginPath(); for(let x=x0;x<=x1;x+=1.5){ const k=env?env(x):1; const yy=y-A*k*Math.sin((x-x0)/lam*2*Math.PI-ph); x===x0?g.moveTo(x,yy):g.lineTo(x,yy); } g.stroke(); g.restore(); }
};

/* ---------------- EARTH: real-texture globe and charts ---------------- */
const EARTH=(function(){
  let tex=null, TW=0, TH=0, loading=false; const waiters=[]; const cache=new Map();
  function load(){ if(tex||loading) return; loading=true; const im=new Image(); im.decoding='async';
    im.onload=()=>{ TW=2048; TH=1024; const c=document.createElement('canvas'); c.width=TW; c.height=TH; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,TW,TH);
      const d=g.getImageData(0,0,TW,TH).data; tex=new Uint8ClampedArray(TW*TH*3);
      /* a calm chart grade: slightly darker and cooler, oceans deep blue, land muted */
      for(let i=0,j=0;i<d.length;i+=4,j+=3){ let r=d[i],gg=d[i+1],b=d[i+2]; const l=(r*.3+gg*.59+b*.11);
        r=l+(r-l)*.78; gg=l+(gg-l)*.78; b=l+(b-l)*.78; tex[j]=r*.86; tex[j+1]=gg*.9; tex[j+2]=Math.min(255,b*.98+6); }
      cache.clear(); waiters.splice(0).forEach(f=>f()); };
    im.onerror=()=>{ loading=false; };
    im.src='img/globe/earth-day-2k.webp'; }
  const ready=()=>!!tex;
  function onReady(f){ if(tex) f(); else { waiters.push(f); load(); } }
  function sample(lat,lon,out){ if(!tex){ out[0]=16; out[1]=36; out[2]=58; return out; }
    let u=((lon+180)/360)%1; if(u<0) u+=1; const v=Math.max(0,Math.min(0.99999,(90-lat)/180)); const i=((v*TH|0)*TW+(u*TW|0))*3; out[0]=tex[i]; out[1]=tex[i+1]; out[2]=tex[i+2]; return out; }
  /* subsolar point → daylight factor at (lat,lon): 1 day, ~0.16 night, smooth through twilight */
  function sunK(lat,lon,sun){ if(!sun) return 1; const p=lat*D2R, s=sun.lat*D2R, dl=(lon-sun.lon)*D2R; const e=Math.sin(p)*Math.sin(s)+Math.cos(p)*Math.cos(s)*Math.cos(dl); // sin(sun elevation)
    const t=Math.max(0,Math.min(1,(e+0.105)/0.21)); return 0.16+0.84*t*t*(3-2*t); }
  /* orthographic globe drawn at (cx,cy) radius R (css px); only the part inside the canvas is computed, so a globe larger than the view
     (a zoomed-in Earth) stays sharp and cheap. Returns f(lat,lon) → [x, y, visible, cos c]. o: {sun:{lat,lon}, dim, glow} */
  function ortho(g,cx,cy,R,lat0,lon0,o){ o=o||{}; const tf=g.getTransform?g.getTransform():{a:1}, sdpr=tf.a||1, CW=g.canvas.width/sdpr, CH=g.canvas.height/sdpr;
    const q=Math.min(sdpr,o.hq?2:1.5), bx0=Math.max(0,Math.floor(cx-R)), by0=Math.max(0,Math.floor(cy-R)), bx1=Math.min(CW,Math.ceil(cx+R)), by1=Math.min(CH,Math.ceil(cy+R));
    const sp0=Math.sin(lat0*D2R), cp0=Math.cos(lat0*D2R);
    const f=(lat,lon)=>{ const p=lat*D2R, l=(lon-lon0)*D2R, cc=sp0*Math.sin(p)+cp0*Math.cos(p)*Math.cos(l);
      return [cx+R*Math.cos(p)*Math.sin(l), cy-R*(cp0*Math.sin(p)-sp0*Math.cos(p)*Math.cos(l)), cc>=0, cc]; };
    if(bx1<=bx0||by1<=by0) return f;
    const NW=Math.max(8,Math.round((bx1-bx0)*q)), NH=Math.max(8,Math.round((by1-by0)*q));
    const key=['o',NW,NH,(cx-bx0).toFixed(1),(cy-by0).toFixed(1),R.toFixed(1),lat0.toFixed(2),lon0.toFixed(2),o.sun?o.sun.lat.toFixed(1)+','+o.sun.lon.toFixed(1):'',o.dim||1,ready()?1:0].join('|');
    if(o.glow!==false){ const gr=g.createRadialGradient(cx,cy,R*.96,cx,cy,R*1.12); gr.addColorStop(0,'rgba(120,170,220,.34)'); gr.addColorStop(1,'rgba(120,170,220,0)'); g.fillStyle=gr; g.beginPath(); g.arc(cx,cy,R*1.12,0,7); g.fill(); }
    let c=cache.get(key);
    if(!c){ c=document.createElement('canvas'); c.width=NW; c.height=NH; const gx=c.getContext('2d'); const im=gx.createImageData(NW,NH), d=im.data;
      const rgb=[0,0,0], dim=o.dim||1, inv=1/(R*q), ox=(cx-bx0)*q, oy=(cy-by0)*q;
      for(let py=0;py<NH;py++){ const y=(oy-py-.5)*inv; if(y>1||y<-1) continue; for(let px=0;px<NW;px++){ const x=(px+.5-ox)*inv, rr=x*x+y*y; if(rr>1) continue; const z=Math.sqrt(1-rr);
        const lat=Math.asin(Math.max(-1,Math.min(1,z*sp0+y*cp0)))*R2D, lon=lon0+Math.atan2(x,z*cp0-y*sp0)*R2D; sample(lat,lon,rgb);
        let k=(0.62+0.38*Math.max(0,(-x*.45+y*.5+z*.74)))*(0.55+0.45*Math.pow(z,.55))*dim; if(o.sun) k*=sunK(lat,lon,o.sun);
        const i=(py*NW+px)*4, edge=(1-Math.sqrt(rr))*R*q; d[i]=rgb[0]*k; d[i+1]=rgb[1]*k; d[i+2]=rgb[2]*k; d[i+3]=edge<1.2?255*Math.max(0,edge/1.2):255; } }
      gx.putImageData(im,0,0); if(cache.size>48) cache.delete(cache.keys().next().value); cache.set(key,c); }
    g.drawImage(c,bx0,by0,bx1-bx0,by1-by0);
    return f; }
  /* graticule on a projection f(lat,lon)->[x,y,vis] */
  function graticule(g,f,o){ o=o||{}; const st=o.step||15, col=o.col||'rgba(230,240,248,.22)'; g.save(); g.strokeStyle=col; g.lineWidth=o.w||0.8;
    const run=pts=>{ let on=false; g.beginPath(); for(const [la,lo] of pts){ const p=f(la,lo); if(p&&p[2]!==false&&isFinite(p[0])&&isFinite(p[1])){ on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); on=true; } else on=false; } g.stroke(); };
    for(let la=-90+st;la<90;la+=st){ const pts=[]; for(let lo=-180;lo<=180;lo+=2) pts.push([la,lo]); run(pts); }
    for(let lo=-180;lo<180;lo+=st){ const pts=[]; for(let la=-89;la<=89;la+=2) pts.push([la,lo]); run(pts); }
    g.restore(); }
  /* path of [lat,lon] points on a projection, broken where invisible */
  function path(g,f,pts,col,w,dash,a){ g.save(); if(a!=null) g.globalAlpha*=a; g.strokeStyle=col; g.lineWidth=w||2; g.setLineDash(dash||[]); g.lineCap='round'; g.lineJoin='round'; let on=false, prev=null; g.beginPath();
    for(const [la,lo] of pts){ const p=f(la,lo); const ok=p&&p[2]!==false&&isFinite(p[0])&&isFinite(p[1]); if(ok&&prev&&Math.hypot(p[0]-prev[0],p[1]-prev[1])>400) on=false; if(ok){ on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); on=true; prev=p; } else { on=false; prev=null; } }
    g.stroke(); g.restore(); }
  /* any chart: inv(x,y) in css px of the box → [lat,lon] or null. Drawn into the box (x0,y0,w,h). */
  function chart(g,x0,y0,w,h,inv,key,o){ o=o||{}; const dpr=Math.min(window.devicePixelRatio||1,1.5), q=o.q||1, NW=Math.max(20,Math.round(w*dpr*q)), NH=Math.max(20,Math.round(h*dpr*q));
    const k2=['c',key,NW,NH,o.sun?o.sun.lat.toFixed(1)+','+o.sun.lon.toFixed(1):'',ready()?1:0].join('|'); let c=cache.get(k2);
    if(!c){ c=document.createElement('canvas'); c.width=NW; c.height=NH; const gx=c.getContext('2d'); const im=gx.createImageData(NW,NH), d=im.data, rgb=[0,0,0], dim=o.dim||0.92;
      for(let py=0;py<NH;py++) for(let px=0;px<NW;px++){ const ll=inv((px+.5)/NW*w,(py+.5)/NH*h); const i=(py*NW+px)*4; if(!ll||!isFinite(ll[0])){ d[i+3]=0; continue; }
        sample(ll[0],ll[1],rgb); const k=dim*(o.sun?sunK(ll[0],ll[1],o.sun):1); d[i]=rgb[0]*k; d[i+1]=rgb[1]*k; d[i+2]=rgb[2]*k; d[i+3]=255; }
      gx.putImageData(im,0,0); if(cache.size>40) cache.delete(cache.keys().next().value); cache.set(k2,c); }
    g.drawImage(c,x0,y0,w,h); }
  return {load,ready,onReady,sample,ortho,graticule,path,chart,sunK};
})();

/* ---------------- the engine ---------------- */
function mount(cfg){
  const el=id=>document.getElementById(id);
  const vp=el(cfg.vp||'acVp'), cv=el(cfg.canvas||'acCv'), chip=el(cfg.chip||'acChip'), tabs=el(cfg.tabs||'acTabs'), list=el(cfg.list||'acList'), cap=el(cfg.cap||'acCap'),
    tr=el(cfg.tr||'acTr'), see=el(cfg.see||'acSee'), chaps=el(cfg.chaps||'acChaps');
  const ctl=document.createElement('div'); ctl.className='ac-ctl'; const MQ=matchMedia('(max-width:900px)');
  if(!vp||!cv) return null;
  const CH=cfg.chapters; const S0=CH.map(c=>JSON.stringify(c.S||{})); CH.forEach(c=>{ c.S=c.S||{}; });
  let ci=0, si=0, arr=1, arrT0=0, playing=false, playT0=0, tm0=performance.now(), raf=0, onScreen=true;
  const ch=()=>CH[ci], st=()=>CH[ci].steps[si];
  const ST=LAB.fit(cv,()=>frame(),2);
  const depth=()=>document.body.classList.contains('depth-instructor')?'instructor':document.body.classList.contains('depth-short')?'short':'deep';
  const X={U,L,nf,t2,EARTH,get ph(){ return ST.w<560; },tm:0,a:1,fs:1};

  /* ---- markup that depends on the chapter / step ---- */
  function drawTabs(){ if(CH.length<2){ tabs.innerHTML=`<span class="ac-one">${esc(L(CH[0].t))}</span>`; return; } tabs.innerHTML=CH.map((c,i)=>`<button type="button" role="tab" data-c="${i}" class="${i===ci?'on':''}"><i>${i+1}</i>${esc(L(c.t))}</button>`).join(''); }
  function drawChaps(){ if(!chaps) return; chaps.innerHTML=CH.map((c,i)=>`<button type="button" data-c="${i}" class="${i===ci?'on':''}"><i>${i+1}</i><span>${esc(L(c.t))}</span><small>${c.steps.length} ${L(t2('steps','steg'))}</small></button>`).join(''); }
  const fxH=s=>s.fx?`<div class="fx">${L(s.fx)}</div>`:'';
  const goH=s=>s.go?(s.go.href?`<a class="go" href="${s.go.href}">${esc(L(s.go.t))} →</a>`:`<button type="button" class="go" data-go="1">${esc(L(s.go.t))} →</button>`):'';
  function drawList(){ const c=ch();
    list.innerHTML=`<div class="ch"><span class="k">${CH.length>1?L(t2('Chapter','Kapittel'))+' '+(ci+1)+' '+L(t2('of','av'))+' '+CH.length:c.steps.length+' '+L(t2('steps','steg'))}</span><b>${esc(L(c.t))}</b>${c.d?`<p>${L(c.d)}</p>`:''}</div>
      <ol>${c.steps.map((s,i)=>`<li class="${i===si?'on':''}"><button type="button" data-s="${i}" aria-current="${i===si?'step':'false'}"><i>${i+1}</i><b>${esc(L(s.t))}</b></button><div class="tx">${shortP(L(s.d))}${fxH(s)}${goH(s)}</div></li>`).join('')}</ol>`;
    const on=list.querySelector('li.on'); if(on){ const ol=list.querySelector('ol'); const top=on.offsetTop-ol.offsetTop; if(top<ol.scrollTop||top+on.offsetHeight>ol.scrollTop+ol.clientHeight) ol.scrollTop=Math.max(0,top-8); }
    if(cap){ const s=st(); cap.innerHTML=`<span class="k">${L(t2('Step','Steg'))} ${si+1} / ${c.steps.length}</span><b>${esc(L(s.t))}</b>${shortP(L(s.d))}${fxH(s)}${goH(s)}`; }
    placeCtl(); }
  function placeCtl(){ const t=MQ.matches&&cap?cap:list.querySelector('li.on .tx'); if(t&&ctl.parentElement!==t) t.appendChild(ctl); }
  if(MQ.addEventListener) MQ.addEventListener('change',placeCtl);
  function drawTr(){ const n=ch().steps.length;
    tr.innerHTML=`<button type="button" data-t="prev" ${ci===0&&si===0?'disabled':''} aria-label="${esc(L(t2('Previous step','Forrige steg')))}">◂ ${esc(L(t2('Previous','Forrige')))}</button>`+
      `<button type="button" class="pl" data-t="play" aria-pressed="${playing}">${playing?'❚❚ '+esc(L(t2('Pause','Pause'))):'▶ '+esc(L(t2('Play','Spill av')))}</button>`+
      `<button type="button" data-t="next" ${ci===CH.length-1&&si===n-1?'disabled':''} aria-label="${esc(L(t2('Next step','Neste steg')))}">${esc(L(t2('Next','Neste')))} ▸</button>`+
      `<span class="dots">${ch().steps.map((s,i)=>`<button type="button" data-s="${i}" class="${i===si?'on':''}" aria-label="${esc(L(t2('Step','Steg'))+' '+(i+1)+': '+L(s.t))}"></button>`).join('')}</span><span class="n">${si+1} / ${n}</span>`; }
  const sliders=[];
  function drawCtl(){ const s=st(), S=ch().S; sliders.length=0; ctl.innerHTML='';
    (s.seg||[]).forEach(o=>{ if(o.when&&!o.when(S)) return; const lb=document.createElement('div'); lb.className='sgl'; lb.textContent=L(o.label); ctl.appendChild(lb); const b=document.createElement('div'); ctl.appendChild(b);
      LAB.seg(b,o.items.map(([v,t])=>[v,L(t)]),S[o.k],v=>{ const it=o.items.find(x=>String(x[0])===String(v)); S[o.k]=it?it[0]:v; if(o.on) o.on(S); stopPlay(); if(o.rebuild) drawCtl(); kick(); }); });
    (s.ctl||[]).forEach(o=>{ if(o.when&&!o.when(S)) return; const lab=o.label; const sl=LAB.slider(ctl,{get label(){ return L(lab); },min:o.min,max:o.max,step:o.step,v:S[o.k],f:v=>o.f?o.f(v,S):String(v),on:v=>{ S[o.k]=v; if(o.on) o.on(S); stopPlay(); sliders.forEach(x=>x.o!==o&&x.o.sync&&x.api.set(S[x.o.k])); kick(); }});
      sliders.push({o,api:sl}); });
    if(!(s.ctl||[]).length&&!(s.seg||[]).length){ ctl.innerHTML=`<p class="ac-none">${esc(L(s.drag?t2('Drag in the picture to change it, or press Play to go through the chapter.','Dra i bildet for å endre det, eller trykk Spill av for å gå gjennom kapitlet.'):t2('Nothing to set in this step: watch the picture, or press Play to go through the chapter.','Ingenting å stille på i dette steget: se på bildet, eller trykk Spill av for å gå gjennom kapitlet.')))}</p>`; }
    else if(s.drag){ const p=document.createElement('p'); p.className='ac-none'; p.style.marginTop='6px'; p.textContent=L(t2('You can also drag in the picture.','Du kan også dra i bildet.')); ctl.appendChild(p); }
    cv.classList.toggle('drag',!!s.drag); }
  function drawSee(){ if(see){ const s=st(); see.innerHTML=s.look?`<b>${esc(L(t2('What you are seeing','Hva du ser')))}:</b> ${L(s.look)}`:''; } }
  function drawChip(){ const s=st(); if(!s.chip){ chip.innerHTML=''; return; } let rows=s.chip(ch().S,X)||[]; if(ST.w<560) rows=rows.slice(0,2);
    chip.innerHTML=rows.map(([k,v,c])=>`<span><i>${esc(typeof k==='string'?k:L(k))}</i><b${c?` class="${c}"`:''}>${v}</b></span>`).join(''); }
  function all(){ drawTabs(); drawChaps(); drawList(); drawTr(); drawCtl(); drawSee(); drawChip(); cv.setAttribute('aria-label',L(ch().t)+' · '+L(st().t)+'. '+(st().look?L(st().look).replace(/<[^>]+>/g,''):'')); kick(); }

  /* ---- navigation ---- */
  function set(c,s,o){ o=o||{}; c=U.clamp(c,0,CH.length-1); s=U.clamp(s,0,CH[c].steps.length-1); const changed=c!==ci||s!==si; ci=c; si=s;
    if(changed||o.anim){ arr=reduced()?1:0; arrT0=performance.now(); }
    const sp=CH[ci].steps[si]; if(sp.enter) sp.enter(CH[ci].S); all(); if(o.scroll) vp.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'}); }
  function next(){ const n=ch().steps.length; if(si<n-1) set(ci,si+1); else if(ci<CH.length-1) set(ci+1,0); else stopPlay(); }
  function prev(){ if(si>0) set(ci,si-1); else if(ci>0) set(ci-1,CH[ci-1].steps.length-1); }
  function stopPlay(){ if(playing){ playing=false; drawTr(); } }
  function togglePlay(){ playing=!playing; if(playing){ const n=ch().steps.length; if(si===n-1) set(ci,0); playT0=performance.now(); } drawTr(); kick(); }
  tabs.addEventListener('click',e=>{ const b=e.target.closest('button[data-c]'); if(!b) return; stopPlay(); set(+b.dataset.c,0); });
  if(chaps) chaps.addEventListener('click',e=>{ const b=e.target.closest('button[data-c]'); if(!b) return; stopPlay(); set(+b.dataset.c,0,{scroll:matchMedia('(max-width:900px)').matches}); });
  list.addEventListener('click',e=>{ const g=e.target.closest('[data-go]'); if(g){ const s=st(); if(s.go&&s.go.fn) s.go.fn(); return; } const b=e.target.closest('button[data-s]'); if(!b) return; stopPlay(); set(ci,+b.dataset.s); });
  if(cap) cap.addEventListener('click',e=>{ const g=e.target.closest('[data-go]'); if(g){ const s=st(); if(s.go&&s.go.fn) s.go.fn(); } });
  tr.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.s!=null){ stopPlay(); set(ci,+b.dataset.s); return; }
    const t=b.dataset.t; if(t==='play') togglePlay(); else { stopPlay(); t==='next'?next():prev(); } });
  cv.tabIndex=0;
  cv.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'||e.key==='PageDown'){ e.preventDefault(); stopPlay(); next(); } else if(e.key==='ArrowLeft'||e.key==='PageUp'){ e.preventDefault(); stopPlay(); prev(); } else if(e.key===' '){ e.preventDefault(); togglePlay(); } });
  /* drag in the picture */
  let dragging=false;
  const pos=e=>{ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  cv.addEventListener('pointerdown',e=>{ const s=st(); if(!s.drag) return; dragging=true; cv.setPointerCapture(e.pointerId); stopPlay(); const [x,y]=pos(e); s.drag(ch().S,x,y,ctx(),'down'); syncSliders(); kick(); });
  cv.addEventListener('pointermove',e=>{ if(!dragging) return; const s=st(); const [x,y]=pos(e); s.drag(ch().S,x,y,ctx(),'move'); syncSliders(); kick(); });
  const up=()=>{ dragging=false; }; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  function syncSliders(){ sliders.forEach(x=>x.api.set(ch().S[x.o.k])); }
  /* Reset: the chapter's starting values (view, depth and language stay) */
  LAB.reset(()=>{ CH.forEach((c,i)=>{ const o=JSON.parse(S0[i]); Object.keys(c.S).forEach(k=>delete c.S[k]); Object.assign(c.S,o); }); stopPlay(); set(ci,si,{anim:true}); },vp);

  /* ---- drawing ---- */
  function ctx(){ X.W=ST.w; X.H=ST.h; X.fs=U.fs; X.step=st(); X.chapter=ch(); X.depth=depth(); return X; }
  function frame(){ if(!ST.w) return; const g=ST.ctx; g.setTransform(ST.dpr,0,0,ST.dpr,0,0); g.clearRect(0,0,ST.w,ST.h);
    U.fs=depth()==='instructor'?1.18:ST.w<420?0.9:ST.w<700?0.95:1;
    const now=performance.now(); X.tm=(now-tm0)/1000; X.a=U.ease(arr); ctx();
    try{ st().draw(g,ST.w,ST.h,ch().S,X); }catch(err){ console.error(err); }
    if(st().chip&&(now-lastChip>120)){ lastChip=now; drawChip(); } }
  let lastChip=0;
  function loop(){ raf=0; const now=performance.now();
    if(arr<1){ arr=Math.min(1,(now-arrT0)/(st().dur||1100)); }
    if(playing){ const dw=(st().dwell||8)*1000; if(now-playT0>dw){ playT0=now; next(); } }
    frame(); if(onScreen&&!document.hidden) raf=requestAnimationFrame(loop); }
  function kick(){ if(!raf&&onScreen) raf=requestAnimationFrame(loop); }
  LAB.visible(vp,v=>{ onScreen=v; if(v) kick(); else stopPlay(); });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) kick(); });
  LAB.onLang(()=>{ all(); });
  document.addEventListener('labdepth',()=>{ kick(); });
  EARTH.onReady(()=>kick());

  const api={ go(ck,sk,o){ const c=CH.findIndex(x=>x.k===ck); if(c<0) return; const s=sk==null?0:Math.max(0,CH[c].steps.findIndex(x=>x.k===sk)); stopPlay(); set(c,s,Object.assign({anim:true},o||{})); },
    get chapter(){ return ch().k; }, get step(){ return st().k; }, redraw:kick, S:k=>(CH.find(c=>c.k===k)||{}).S };
  set(0,0,{anim:true});
  return api;
}

window.COURSE={mount,U,EARTH,t2};
})();
