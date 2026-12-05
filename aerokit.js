/* NORDAP – aerokit.js: shared pieces for the step-by-step models in the Aerodynamics labs (EASA 081 Principles of flight).
   Uses course.js (COURSE.U) for drawing. One teaching aircraft for every number: a typical narrow-body twin jet
   (64 t, 122.6 m² wing, CD0 0.024, k 0.043, CLmax clean 1.45). Teaching values only; not for operational use.
   AEROKIT = {M, rho, kt, ms, fpm, ...model functions, bg, jetSide, jetRear, jetTop, chart, curve, vec, note, tag, reg(key, chapters, spec)} */
(function(){
'use strict';
if(window.AEROKIT||!window.COURSE) return;
const U=COURSE.U, C=U.C, D2R=Math.PI/180, R2D=180/Math.PI, G0=9.80665;
const L=o=>window.LAB?LAB.L(o):o.en, nf=(v,d)=>window.LAB?LAB.nf(v,d||0):Number(v).toFixed(d||0), t2=(en,no)=>({en,no});
const no=()=>window.LAB&&LAB.lang==='no';

/* ---------------- the teaching aircraft ---------------- */
const M={m:64000,S:122.6,b:35.8,cd0:0.024,k:0.043,clmax:1.45,a:0.09,a0:-2.0};
const kt=ms=>ms/0.514444, ms=k=>k*0.514444, fpm=v=>v*196.85;
/* ISA density ratio up to 36 089 ft, then the stratosphere */
function sigma(ft){ const h=ft*0.3048; if(h<=11000){ const T=288.15-0.0065*h; return Math.pow(T/288.15,4.2559); } return 0.2971*Math.exp(-(h-11000)/6341.6); }
const rho=ft=>1.225*sigma(ft||0);
const Wn=m=>(m||M.m)*G0;
/* everything in EAS at sea-level density unless said otherwise */
const q=V=>0.5*1.225*V*V;
const CLreq=(V,m,n)=>(n||1)*Wn(m)/(q(V)*M.S);
const alpha=CL=>CL/M.a+M.a0;
const Dpar=V=>q(V)*M.S*M.cd0;
const Dind=(V,m,n)=>{ const cl=CLreq(V,m,n); return q(V)*M.S*M.k*cl*cl; };
const Dtot=(V,m,n)=>Dpar(V)+Dind(V,m,n);
const Vmd=(m,n)=>Math.sqrt(2*(n||1)*Wn(m)/(1.225*M.S))*Math.pow(M.k/M.cd0,0.25);
const Vmp=m=>Vmd(m)/Math.pow(3,0.25);
const Vs=(m,n,clmax)=>Math.sqrt(2*(n||1)*Wn(m)/(1.225*M.S*(clmax||M.clmax)));
const LDmax=1/(2*Math.sqrt(M.cd0*M.k));

/* ---------------- drawing ---------------- */
function bg(g,W,H){ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#17222c'); gr.addColorStop(1,'#0c1319'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function sky(g,W,H,yg){ const gr=g.createLinearGradient(0,0,0,yg); gr.addColorStop(0,'#16283a'); gr.addColorStop(1,'#26405a'); g.fillStyle=gr; g.fillRect(0,0,W,yg);
  const gg=g.createLinearGradient(0,yg,0,H); gg.addColorStop(0,'#2b3a2f'); gg.addColorStop(1,'#18211b'); g.fillStyle=gg; g.fillRect(0,yg,W,H-yg); U.line(g,0,yg,W,yg,'rgba(255,255,255,.25)',1); }
/* side view of a twin jet, nose to the right, centred on its CG; len = fuselage length in px; pitch in degrees, nose up positive */
function jetSide(g,x,y,len,pitch,o){ o=o||{}; const s=len/38, a=-(pitch||0)*D2R;
  g.save(); g.translate(x,y); g.rotate(a); g.scale(s,s); g.translate(-17,0);
  if(o.shadow!==false){ g.shadowColor='rgba(0,0,0,.5)'; g.shadowBlur=8/s; g.shadowOffsetY=2/s; }
  g.fillStyle=o.col||'#E9EEF2';
  /* fuselage */
  g.beginPath(); g.moveTo(-3,-1.6); g.lineTo(28,-1.9); g.quadraticCurveTo(34.5,-1.8,35,0.1); g.quadraticCurveTo(34,1.95,28,1.95); g.lineTo(2,1.95); g.lineTo(-3,0.6); g.closePath(); g.fill();
  /* fin and tailplane */
  g.beginPath(); g.moveTo(-3,-1.5); g.lineTo(-1.6,-8.2); g.lineTo(0.8,-8.2); g.lineTo(4.5,-1.8); g.closePath(); g.fill();
  g.shadowColor='transparent'; g.fillStyle=o.col2||'#B9C4CC';
  g.beginPath(); g.moveTo(-2.6,-0.2); g.lineTo(3.8,-0.6); g.lineTo(3.6,0.1); g.lineTo(-2.4,0.3); g.closePath(); g.fill();
  /* wing root and engine */
  g.beginPath(); g.moveTo(11,0.9); g.lineTo(20,0.4); g.lineTo(19,1.4); g.lineTo(13,1.7); g.closePath(); g.fill();
  g.fillStyle=o.col3||'#8E9BA6'; U.rr(g,17,1.9,5.6,1.9,0.8); g.fill();
  /* windows */
  g.fillStyle='rgba(20,30,40,.55)'; for(let i=0;i<14;i++) g.fillRect(6+i*1.55,-0.9,0.55,0.55);
  g.beginPath(); g.moveTo(31.3,-1.3); g.lineTo(33.4,-0.9); g.lineTo(33.6,-0.3); g.lineTo(31.2,-0.3); g.closePath(); g.fill();
  g.restore(); }
/* the aircraft seen from behind, wings level at bank 0; bank in degrees, right wing down positive; span = px */
function jetRear(g,x,y,span,bank,o){ o=o||{}; const s=span/36, a=(bank||0)*D2R;
  g.save(); g.translate(x,y); g.rotate(a); g.scale(s,s);
  if(o.shadow!==false){ g.shadowColor='rgba(0,0,0,.5)'; g.shadowBlur=8/s; }
  g.fillStyle=o.col||'#E9EEF2';
  g.beginPath(); g.moveTo(-18,0.9); g.lineTo(-2,-0.3); g.lineTo(2,-0.3); g.lineTo(18,0.9); g.lineTo(18,1.4); g.lineTo(2,1.2); g.lineTo(-2,1.2); g.lineTo(-18,1.4); g.closePath(); g.fill();
  g.beginPath(); g.arc(0,0,2.1,0,Math.PI*2); g.fill();
  g.beginPath(); g.moveTo(-0.5,-1.8); g.lineTo(-0.35,-9); g.lineTo(0.35,-9); g.lineTo(0.5,-1.8); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-6,-2.2); g.lineTo(6,-2.2); g.lineTo(6,-1.7); g.lineTo(-6,-1.7); g.closePath(); g.fill();
  g.shadowColor='transparent'; g.fillStyle=o.col3||'#8E9BA6';
  [-6.2,6.2].forEach(ex=>{ g.beginPath(); g.arc(ex,2.4,1.25,0,Math.PI*2); g.fill(); });
  g.restore(); }
/* the aircraft from above, nose along brg (deg clockwise from up) */
function jetTop(g,x,y,brg,size,col){ U.plane(g,x,y,brg,size,col); }

/* a chart frame: returns {X,Y,x,y,w,h}. o: x0,x1,y0,y1, xt,yt (titles), xs,ys (tick steps), xf,yf (tick formatters) */
function chart(g,x,y,w,h,o){ const X=v=>x+(v-o.x0)/(o.x1-o.x0)*w, Y=v=>y+h-(v-o.y0)/(o.y1-o.y0)*h;
  g.save(); g.fillStyle='rgba(8,12,16,.35)'; g.fillRect(x,y,w,h);
  if(o.xs) for(let v=Math.ceil(o.x0/o.xs)*o.xs;v<=o.x1+1e-9;v+=o.xs){ U.line(g,X(v),y,X(v),y+h,'rgba(200,215,225,.08)',1); U.txt(g,o.xf?o.xf(v):nf(v),X(v),y+h+13*U.fs,{al:'center',size:10,mono:true,col:C.dim}); }
  if(o.ys) for(let v=Math.ceil(o.y0/o.ys)*o.ys;v<=o.y1+1e-9;v+=o.ys){ U.line(g,x,Y(v),x+w,Y(v),'rgba(200,215,225,.08)',1); if(o.yf!==false) U.txt(g,o.yf?o.yf(v):nf(v),x-5,Y(v)+3.5,{al:'right',size:10,mono:true,col:C.dim}); }
  U.line(g,x,y+h,x+w,y+h,'rgba(220,230,238,.45)',1); U.line(g,x,y,x,y+h,'rgba(220,230,238,.45)',1);
  if(o.xt) U.txt(g,o.xt,x+w,y+h+27*U.fs,{al:'right',size:10.5,col:C.dim,w:500});
  if(o.yt) U.txt(g,o.yt,x+4,y-7,{size:10.5,col:C.dim,w:500});
  g.restore(); return {X,Y,x,y,w,h,o}; }
function curve(g,ch,f,a,b,col,lw,o){ o=o||{}; const pts=[], n=o.n||90; for(let i=0;i<=n;i++){ const v=a+(b-a)*i/n, r=f(v); if(r==null||!isFinite(r)) continue; const yy=ch.Y(r); if(o.clip!==false&&(yy<ch.y-2||yy>ch.y+ch.h+2)) continue; pts.push([ch.X(v),yy]); }
  g.save(); if(o.a!=null) g.globalAlpha*=o.a; U.poly(g,pts,col,lw||2,o.dash); g.restore(); return pts; }
/* a labelled force arrow from (x,y) along angle (deg, screen, 0 = right, positive = clockwise) with length len */
function vec(g,x,y,ang,len,col,label,o){ o=o||{}; if(len<2) return; const a=ang*D2R, x1=x+Math.cos(a)*len, y1=y+Math.sin(a)*len;
  U.arrow(g,x,y,x1,y1,col,{lw:o.lw||3,head:o.head||11,a:o.a,dash:o.dash});
  if(label){ const lx=x1+Math.cos(a)*(o.off||14)+(o.dx||0), ly=y1+Math.sin(a)*(o.off||14)+4+(o.dy||0); U.txt(g,label,lx,ly,{al:o.al||'center',col,size:o.size||13,w:700,halo:true,a:o.a}); } return [x1,y1]; }
/* small dark text box; lines are strings or {s,col} */
function note(g,x,y,lines,o){ o=o||{}; const fs=U.fs, pad=9, lh=(o.lh||16)*fs; let w=0; lines.forEach(l=>{ w=Math.max(w,U.tw(g,l.s||l,{size:l.size||11.5,mono:l.mono!==false,w:500})); });
  const bw=w+pad*2, bh=lines.length*lh+pad*1.2, x0=o.right?x-bw:x, y0=o.bottom?y-bh:y; U.panel(g,x0,y0,bw,bh,{r:6});
  lines.forEach((l,i)=>U.txt(g,l.s||l,x0+pad,y0+pad+11*fs+i*lh,{size:l.size||11.5,mono:l.mono!==false,col:l.col||C.ink,w:500})); return {x:x0,y:y0,w:bw,h:bh}; }
/* an angle arc at (x,y) from a1 to a2 (deg, screen) with a label */
function arc(g,x,y,r,a1,a2,col,label,o){ o=o||{}; g.save(); g.strokeStyle=col; g.lineWidth=1.6; g.beginPath(); g.arc(x,y,r,Math.min(a1,a2)*D2R,Math.max(a1,a2)*D2R); g.stroke(); g.restore();
  if(label){ const m=(a1+a2)/2*D2R; U.txt(g,label,x+Math.cos(m)*(r+(o.off||12)),y+Math.sin(m)*(r+(o.off||12))+4,{al:'center',col,size:o.size||12,w:700,mono:true,halo:true}); } }
/* a vertical marker on a chart */
function mark(g,ch,v,col,label,o){ o=o||{}; const x=ch.X(v); U.line(g,x,ch.y,x,ch.y+ch.h,col,1.2,[4,4],o.a); if(label) U.pill(g,label,x,ch.y+(o.top||12),{al:'center',col,size:10.5,a:o.a}); }

/* a cockpit-style speed tape: v = current speed; o.red = top of the low-speed red band, o.redHi = start of the overspeed band,
   o.marks = [{v,label,col}], o.trend = kt over the next 10 s, o.span = kt shown above and below */
function tape(g,x,y,w,h,v,o){ o=o||{}; const sp=o.span||45, Y=s=>y+h/2-(s-v)/sp*(h/2);
  g.save(); U.rr(g,x,y,w,h,4); g.fillStyle='#2a3440'; g.fill(); g.clip();
  if(o.red!=null&&o.red>v-sp){ g.fillStyle='rgba(236,90,71,.85)'; const t=Math.max(y,Y(o.red)); g.fillRect(x+w-9,t,9,y+h-t); g.fillStyle='rgba(236,90,71,.18)'; g.fillRect(x,t,w-9,y+h-t); }
  if(o.amber!=null&&o.amber>v-sp){ const t=Math.max(y,Y(o.amber)), b=o.red!=null?Y(o.red):y+h; g.fillStyle='rgba(240,180,64,.85)'; g.fillRect(x+w-9,t,9,Math.max(0,b-t)); }
  if(o.redHi!=null&&o.redHi<v+sp){ const b=Math.min(y+h,Y(o.redHi)); g.fillStyle='rgba(236,90,71,.85)'; for(let yy=y;yy<b;yy+=8) g.fillRect(x+w-9,yy,9,4); }
  for(let s0=Math.ceil((v-sp)/10)*10;s0<=v+sp;s0+=10){ const yy=Y(s0); U.line(g,x+w-18,yy,x+w-9,yy,'#E2E8EE',1.4); if(s0%20===0) U.txt(g,String(s0),x+w-22,yy+4,{al:'right',size:11,mono:true,col:'#E2E8EE'}); }
  (o.marks||[]).forEach(m=>{ const yy=Y(m.v); if(yy<y||yy>y+h) return; U.line(g,x+2,yy,x+w-9,yy,m.col||C.green,2); U.txt(g,m.label,x+4,yy-3,{size:9.5,mono:true,col:m.col||C.green,w:700}); });
  if(o.trend){ const y1=Y(v+o.trend); U.arrow(g,x+w-4,y+h/2,x+w-4,y1,C.green,{lw:2,head:7}); }
  g.restore();
  /* the readout box */
  const bh=28*U.fs; g.save(); g.fillStyle='#0b1116'; g.strokeStyle=o.warn?C.red:'#E2E8EE'; g.lineWidth=1.5; U.rr(g,x-6,y+h/2-bh/2,w-6,bh,3); g.fill(); g.stroke(); g.restore();
  U.txt(g,String(Math.round(v)),x+w-18,y+h/2+5.5*U.fs,{al:'right',size:15,mono:true,w:700,col:o.warn?C.red:C.white});
  if(o.title) U.txt(g,o.title,x+w/2,y-8,{al:'center',size:10.5,col:C.dim,w:600}); }
/* a labelled horizontal bar with an optional minimum mark */
function bar(g,x,y,w,v,max,col,label,valTxt,o){ o=o||{}; const h=(o.h||12)*U.fs; U.txt(g,label,x,y-6,{size:11.5,col:C.ink,w:600}); if(valTxt) U.txt(g,valTxt,x+w,y-6,{al:'right',size:11.5,col,mono:true,w:700});
  g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(x,y,w,h); g.fillStyle=col; g.fillRect(x,y,w*Math.max(0,Math.min(1,v/max)),h);
  if(o.min!=null){ const mx=x+w*o.min/max; U.line(g,mx,y-3,mx,y+h+3,'#fff',2); if(o.minLabel) U.txt(g,o.minLabel,mx,y+h+13,{al:'center',size:10,col:'#fff',mono:true}); } }

const fmtKt=v=>nf(Math.round(v))+' kt';
const kN=v=>nf(v/1000,0)+' kN';


/* ---------- linking words and pictures ----------
   Every named thing in a step is drawn with ann.* and a key; the same word in the step's text is coloured and underlined.
   Pointing at (or tapping) the word makes the thing pulse in the picture. */
const HL={k:null,t:0};
const lit=k=>k&&HL.k===k&&performance.now()-HL.t<4000;
const pulse=()=>.5+.5*Math.sin(performance.now()/160);
const ann={
  /* a long, clear line with a label at its end */
  line(g,p1,p2,col,label,k,o){ o=o||{}; if(!p1||!p2) return; const on=lit(k), w=(o.w||3)*(on?1.9:1);
    if(on){ g.save(); g.globalAlpha=.35*pulse(); U.line(g,p1[0],p1[1],p2[0],p2[1],col,w*3); g.restore(); }
    U.line(g,p1[0],p1[1],p2[0],p2[1],'rgba(8,12,16,.55)',w+2.5,o.dash); U.line(g,p1[0],p1[1],p2[0],p2[1],col,w,o.dash);
    if(o.arrow) U.arrow(g,p1[0],p1[1],p2[0],p2[1],col,{lw:w,head:12+w});
    if(label){ const ap=o.at==null?1:o.at, lx=p1[0]+(p2[0]-p1[0])*ap+(o.dx||0), ly=p1[1]+(p2[1]-p1[1])*ap+(o.dy||-16); U.pill(g,label,lx,ly,{al:o.al||'center',col,size:on?15:13.5,w:700,fit:o.fit}); } },
  /* an angle between two screen directions (degrees, screen: 0 = right, positive = clockwise) with a filled sector */
  angle(g,c,r,a1,a2,col,label,k,o){ o=o||{}; if(!c) return; const on=lit(k), lo=Math.min(a1,a2)*D2R, hi=Math.max(a1,a2)*D2R;
    g.save(); g.fillStyle=col; g.globalAlpha=on?.25+.25*pulse():.22; g.beginPath(); g.moveTo(c[0],c[1]); g.arc(c[0],c[1],r,lo,hi); g.closePath(); g.fill(); g.restore();
    g.save(); g.strokeStyle=col; g.lineWidth=on?4:2.6; g.beginPath(); g.arc(c[0],c[1],r,lo,hi); g.stroke(); g.restore();
    if(label){ const m=(lo+hi)/2, rr=r+(o.off||22);
      if(o.to){ const ax=c[0]+Math.cos(m)*r, ay=c[1]+Math.sin(m)*r; U.line(g,ax,ay,o.to[0],o.to[1],col,on?2:1.2); U.dot(g,ax,ay,3,col); U.pill(g,label,o.to[0],o.to[1],{al:o.al||'center',col,size:on?15:14,w:700,mono:true,fit:o.fit}); }
      else U.pill(g,label,c[0]+Math.cos(m)*rr+(o.dx||0),c[1]+Math.sin(m)*rr+(o.dy||0),{al:o.al||'center',col,size:on?15:14,w:700,mono:true,fit:o.fit}); } },
  /* a label pill that pulses when its word is pointed at */
  tag(g,q,txt,col,k,o){ o=o||{}; if(!q) return; const on=lit(k); U.pill(g,txt,q[0]+(o.dx||0),q[1]+(o.dy||0),{al:o.al||'center',col,size:on?15:(o.size||12.5),w:700,fit:o.fit}); if(on){ g.save(); g.globalAlpha=.6*pulse(); U.dot(g,q[0],q[1],14,null,col,3); g.restore(); } }
};
/* the words, in both languages, and the key and colour of the thing each names */
const TERMS=[
 ['chord',C.amber,['chord line','chord'],['kordelinjen','kordelinje','korden']],
 ['relwind',C.blue,['relative airflow','relative wind'],['relativ luftstrøm','relative luftstrømmen','relativ vind']],
 ['aoa',C.amber,['angle of attack'],['angrepsvinkelen','angrepsvinkel']],
 ['lift',C.green,['lift'],['løftet','løft']],
 ['weight',C.white,['weight'],['vekten','vekt']],
 ['thrust',C.blue,['thrust'],['skyvekraften','skyvekraft']],
 ['drag',C.red,['drag'],['motstanden','motstand']],
 ['path',C.cyan,['flight path','path'],['flygebanen','banen']],
 ['gamma',C.amber,['climb angle','flight path angle'],['stigevinkelen','banevinkelen','stigevinkel']],
 ['bank',C.amber,['bank angle','bank'],['krengningen','krengning']],
 ['cg',C.white,['centre of gravity','CG'],['tyngdepunktet','CG']],
 ['np',C.red,['neutral point'],['nøytralpunktet']],
 ['tail',C.blue,['tailplane','tail'],['haleflaten','halen']],
 ['fin',C.green,['fin'],['finnen']],
 ['beta',C.amber,['sideslip'],['sideglidning','sideglidningen']],
 ['vx',C.green,['Vx'],['Vx']],['vy',C.cyan,['Vy'],['Vy']],['vmd',C.amber,['VMD'],['VMD']],['vmp',C.cyan,['VMP'],['VMP']],
 ['vortex',C.violet,['wingtip vortices','wingtip vortex'],['vingetippvirvlene','vingetippvirvler']],
 ['helix',C.white,['helix angle'],['spiralvinkelen']],['blade',C.amber,['blade angle'],['bladvinkelen']],
 ['rudder',C.blue,['rudder'],['sideroret','sideror']],['vmca',C.red,['VMCA'],['VMCA']],
 ['shock',C.red,['shock wave','shock'],['sjokkbølgen','sjokket']],['sweep',C.green,['sweep'],['pilform','pilvinkel']]
];
const COLK={}; TERMS.forEach(t=>{ COLK[t[0]]=t[1]; });
function linkTerms(root){ if(!root) return; const no=window.LAB&&LAB.lang==='no';
  const list=[]; TERMS.forEach(([k,col,en,nb])=>(no?nb:en).forEach(w=>list.push([w,k,col]))); list.sort((a,b)=>b[0].length-a[0].length);
  const re=new RegExp('(^|[^\\p{L}])('+list.map(x=>x[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}])','giu');
  const walk=n=>{ if(n.nodeType===3){ const t=n.nodeValue; if(!re.test(t)) return; re.lastIndex=0; const f=document.createDocumentFragment(); let last=0, m;
      while((m=re.exec(t))){ const st=m.index+m[1].length; f.appendChild(document.createTextNode(t.slice(last,st))); const hit=list.find(x=>x[0].toLowerCase()===m[2].toLowerCase()); const sp=document.createElement('span'); sp.className='aterm'; sp.dataset.k=hit[1]; sp.style.setProperty('--tc',hit[2]); sp.textContent=m[2]; f.appendChild(sp); last=st+m[2].length; }
      f.appendChild(document.createTextNode(t.slice(last))); n.parentNode.replaceChild(f,n); return; }
    if(n.nodeType===1&&!/^(BUTTON|SUMMARY|SCRIPT|STYLE)$/.test(n.tagName)&&!n.classList.contains('aterm')&&!n.classList.contains('fx')) [...n.childNodes].forEach(walk); };
  walk(root); }
function hookTerms(course){ const css=document.createElement('style'); css.textContent='.aterm{color:var(--tc);font-weight:600;border-bottom:2px solid var(--tc);cursor:pointer;padding:0 1px}.ac-vp .aterm{color:var(--tc)}.th-list .aterm,.xsee .aterm,#acSee .aterm{color:inherit;border-bottom-color:var(--tc)}.xsee .aterm[data-k=weight],.xsee .aterm[data-k=cg],.th-list .aterm[data-k=weight],.th-list .aterm[data-k=cg]{border-bottom-color:#5F6D77}.aterm:hover{background:rgba(255,255,255,.08)}'; document.head.appendChild(css);
  const go=e=>{ const t=e.target.closest&&e.target.closest('.aterm'); if(!t) return; HL.k=t.dataset.k; HL.t=performance.now(); if(course&&course.redraw) course.redraw(); };
  document.addEventListener('mouseover',go); document.addEventListener('click',go);
  const roots=['acList','acCap','thList','acSee'].map(id=>document.getElementById(id)).filter(Boolean);
  let busy=false; const run=()=>{ if(busy) return; busy=true; roots.forEach(linkTerms); busy=false; };
  const mo=new MutationObserver(()=>{ mo.disconnect(); run(); roots.forEach(r=>mo.observe(r,{childList:true,subtree:true})); }); run(); roots.forEach(r=>mo.observe(r,{childList:true,subtree:true}));
  /* keep the pulse moving while a word is lit */
  setInterval(()=>{ if(HL.k&&performance.now()-HL.t<4200&&course&&course.redraw) course.redraw(); },60); }

/* ---------------- one lab page: chapters + reading ---------------- */
const REG={};
function reg(key,chapters,spec){ REG[key]={chapters,spec}; }
/* builds the theory list and the step-by-step model on the page from what reg() stored */
function build(key){ const r=REG[key]; if(!r||!window.ATPLLAB) return null;
  const vp=document.getElementById('acVp'); if(vp) vp.classList.add('aero-ac');
  if(!document.getElementById('aerokitCss')){ const st=document.createElement('style'); st.id='aerokitCss'; st.textContent='.aero-ac .vchip{flex-direction:row;flex-wrap:wrap;gap:2px 18px;max-width:calc(100% - 20px)}.aero-ac .vchip b{font-size:12px}'; document.head.appendChild(st); }
  const CH={}; r.chapters.forEach(c=>{ CH[c.k]=c; });
  const course=ATPLLAB.build({data:{CHAPTERS:CH,CARD:{},ILL:{},CARDKEY:{}},chapters:r.chapters.map(c=>c.k),spec:r.spec||{},cards:false,quizKey:key});
  /* a Key concepts card opens its own scene in the step-by-step model (spec.kmap: cardKey → [chapter, step, {values}]) */
  const km=(r.spec||{}).kmap; if(course&&km) document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('.kgo[data-k]'); if(!b||!km[b.dataset.k]) return;
    e.preventDefault(); e.stopImmediatePropagation(); const [c,st,vals,hk]=km[b.dataset.k]; if(vals){ const S=course.S(c); if(S) Object.assign(S,vals); } course.go(c,st,{scroll:true}); if(window.KCS&&KCS.spot){ const pg=(location.pathname.split('/').pop()||'').replace(/\.html$/,''), se=KCS.SEE&&KCS.SEE[pg]&&KCS.SEE[pg][b.dataset.k]; KCS.spot(b.closest('.kc'),document.getElementById('acVp'),se?L(se):'',null); } if(hk){ setTimeout(()=>{ HL.k=hk; HL.t=performance.now(); course.redraw(); },700); } },true);
  hookTerms(course);
  return course; }

window.AEROKIT={ann,HL,lit,COLK,U,C,D2R,R2D,G0,L,nf,t2,no,M,kt,ms,fpm,sigma,rho,Wn,q,CLreq,alpha,Dpar,Dind,Dtot,Vmd,Vmp,Vs,LDmax,
  bg,sky,jetSide,tape,bar,jetRear,jetTop,chart,curve,vec,note,arc,mark,fmtKt,kN,reg,build,REG};
})();
