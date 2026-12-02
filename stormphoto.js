/* NORDAP – stormphoto.js: "The real thing" block in storms.html.
   Three photoreal stills of one single-cell storm (same camera): cumulus, mature, dissipating.
   A canvas on top draws the physics as layers you switch on: air flow, hail, icing, lightning,
   gust front, microburst on final and a height scale. "Fly through" sends an aircraft across
   the picture at a chosen altitude and logs what it meets. Coordinates are fractions of the photo
   (x 0 left → 1 right, y 0 top → 1 bottom). Height scale: ground y .87 = 0 ft, anvil top y .14 ≈ 36 000 ft.
   Every string EN/NO. */
(function(){
'use strict';
const {L,el}=LAB;
const t2=(en,no)=>({en,no});
const box=el('cbPhoto'); if(!box) return;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const GY=0.87, TY=0.14, TFT=36000;
const yOf=ft=>GY-ft/TFT*(GY-TY), ftOf=y=>(GY-y)/(GY-TY)*TFT;
const FZ=10000, M20=21000;

/* ---- the three stages: picture, outline and text ---- */
const ST={
 cu:{n:t2('Cumulus','Cumulus'),min:t2('first ≈15 min','første ≈15 min'),
   d:t2('Updrafts only. The tower grows because the rising air is warmer than the air around it. No rain reaches the ground yet.','Bare oppvind. Tårnet vokser fordi luften som stiger er varmere enn luften rundt. Ingen nedbør når bakken ennå.'),
   chips:[[t2('Updraft','Oppvind'),'≤ 3000 ft/min','a'],[t2('Icing','Ising'),t2('above 0 °C level','over 0 °C-nivået'),'a'],[t2('Lightning','Lyn'),t2('not yet','ikke ennå'),'']],
   cloud:[[.17,.78,.37,.78]], base:.78, top:.37},
 mat:{n:t2('Mature','Moden'),min:t2('≈15–30 min','≈15–30 min'),
   d:t2('Updrafts and downdrafts side by side. It starts when the rain reaches the ground. Hail, lightning, severe turbulence, icing and microbursts: the most dangerous stage.','Oppvind og nedvind side om side. Starter når regnet når bakken. Hagl, lyn, kraftig turbulens, ising og mikroburst: det farligste stadiet.'),
   chips:[[t2('Updraft','Oppvind'),'≤ 6000 ft/min','r'],[t2('Downdraft','Nedvind'),'≤ 2500 ft/min','r'],[t2('Hail','Hagl'),t2('also under the anvil','også under ambolten'),'r'],[t2('Lightning','Lyn'),t2('yes','ja'),'r']],
   cloud:[[.28,.66,.14,.73],[.09,.97,.14,.40],[.05,.92,.55,.73]], base:.73, top:.09},
 dis:{n:t2('Dissipating','Oppløsning'),min:t2('≈30 min +','≈30 min +'),
   d:t2('Downdrafts only. They have cut off the warm, moist inflow, so the storm rains itself out. The anvil drifts away and stays for hours.','Bare nedvind. Den har kuttet tilførselen av varm, fuktig luft, så stormen regner seg ut. Ambolten driver bort og blir værende i timevis.'),
   chips:[[t2('Downdraft','Nedvind'),t2('weak','svak'),''],[t2('Rain','Regn'),t2('light, widespread','lett, utbredt'),''],[t2('Lightning','Lyn'),t2('still possible','fortsatt mulig'),'a']],
   cloud:[[.05,.95,.35,.78],[.1,1,.14,.35]], base:.78, top:.14}
};
const ORDER=['cu','mat','dis'];
const COL={flow:'#ff8a6a',hail:'#F2F7FF',ice:'#8fe3ff',ltg:'#c9d8ff',gust:'#9FC7F0',mb:'#6EA8FF',alt:'#dfe6ec'};
const LAY=[['flow',t2('Air flow','Luftstrøm')],['hail',t2('Hail','Hagl')],['ice',t2('Icing','Ising')],['ltg',t2('Lightning','Lyn')],['gust',t2('Gust front','Vindkastfront')],['mb',t2('Microburst on final','Mikroburst på finalen')],['alt',t2('Heights','Høyder')]];
/* which layers exist in which stage */
const HAS={cu:{flow:1,ice:1,alt:1},mat:{flow:1,hail:1,ice:1,ltg:1,gust:1,mb:1,alt:1},dis:{flow:1,ice:1,ltg:1,gust:1,alt:1}};
const NOT={hail:t2('No hail in this stage: it needs the strong updraft of the mature cell.','Ikke hagl i dette stadiet: det trenger den sterke oppvinden i en moden celle.'),
  ltg:t2('No lightning yet: charge separation needs ice and graupel colliding in a strong updraft.','Ikke lyn ennå: ladningsseparasjon trenger is og sludd som kolliderer i sterk oppvind.'),
  gust:t2('No gust front yet: there is no downdraft to spread out along the ground.','Ingen vindkastfront ennå: det finnes ingen nedvind som sprer seg langs bakken.'),
  mb:t2('Microbursts belong to the mature stage, when the downdraft is strongest.','Mikroburst hører til det modne stadiet, når nedvinden er sterkest.')};
const S={st:'mat',on:{flow:true,alt:true},fly:null,ftPl:15000,log:[]};

/* ---- DOM ---- */
box.innerHTML=`<div class="cbp-stage seg" id="cbpSeg" role="group"></div>
<div class="cbp-wrap"><div class="cbp-vp" id="cbpVp">${ORDER.map(k=>`<img class="cbp-img${k===S.st?' on':''}" data-k="${k}" alt="" loading="lazy" decoding="async" src="img/storms/cb-${k}-960.webp" srcset="img/storms/cb-${k}-960.webp 960w, img/storms/cb-${k}-1600.webp 1600w" sizes="(min-width:1100px) 1040px, 100vw">`).join('')}
<canvas id="cbpCv"></canvas></div><div class="cbp-ro" id="cbpRo" aria-live="polite" hidden></div></div>
<div class="cbp-card" id="cbpCard" aria-live="polite"></div>
<div class="grp cbp-g" id="cbpLg"></div><div class="xtogs" id="cbpTogs"></div><p class="hint cbp-not" id="cbpNot"></p>
<div class="cbp-fly"><div id="cbpAlt"></div><button type="button" class="btn sm" id="cbpGo"></button></div>
<ul class="cbp-log" id="cbpLog"></ul>`;
const cv=el('cbpCv'), vp=el('cbpVp');
function segDraw(){ el('cbpSeg').innerHTML=ORDER.map((k,i)=>`<button type="button" data-v="${k}" class="${k===S.st?'on':''}" aria-pressed="${k===S.st}">${i+1} · ${L(ST[k].n)}</button>`).join(''); }
el('cbpSeg').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setSt(b.dataset.v); });
const SLO={label:'',min:2000,max:34000,step:1000,v:S.ftPl,min:2000,max:34000,step:1000,v:S.ftPl,f:v=>v>=6000?'FL'+String(Math.round(v/100)).padStart(3,'0'):v.toLocaleString(LAB.lang==='no'?'nb-NO':'en-GB')+' ft',on:v=>{ S.ftPl=v; if(!S.fly) draw(); }};
const slLab=()=>{ SLO.label=L(t2('Fly through at','Fly gjennom i')); }; slLab(); const slA=LAB.slider(el('cbpAlt'),SLO);
el('cbpGo').addEventListener('click',()=>{ if(S.fly){ S.fly=null; } else { S.fly={x:-.04}; S.log=[]; drawLog(); } btn(); });
el('cbpTogs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const k=b.dataset.k; S.on[k]=!S.on[k]; togs(); draw(); });

function setSt(k){ S.st=k; segDraw(); vp.querySelectorAll('.cbp-img').forEach(i=>i.classList.toggle('on',i.dataset.k===k)); S.fly=null; S.log=[]; card(); togs(); btn(); drawLog(); draw(); }
function head(){ el('cbpH').textContent=L(t2('The real thing: one storm, three stages','Slik ser det ut: én storm, tre stadier'));
  el('cbpLead').textContent=L(t2('The same storm from 40 km away. Switch stage, turn on the layers to see inside, then fly through it.','Den samme stormen sett fra 40 km avstand. Bytt stadium, slå på lagene for å se inn, og fly gjennom.')); }
function card(){ head(); const s=ST[S.st];
  el('cbpCard').innerHTML=`<div class="cbp-h"><b>${L(s.n)}</b><span>${L(s.min)}</span></div><p>${L(s.d)}</p><div class="cbp-chips">${s.chips.map(([a,b,c])=>`<span class="cbp-chip ${c}"><i>${L(a)}</i>${typeof b==='string'?b:L(b)}</span>`).join('')}</div>`; }
function togs(){ el('cbpLg').textContent=L(t2('Show','Vis'));
  el('cbpTogs').innerHTML=LAY.map(([k,t])=>{ const has=HAS[S.st][k]; return `<button type="button" class="xtog${has?'':' off'}" data-k="${k}" aria-pressed="${!!S.on[k]}"${!has&&NOT[k]?` title="${L(NOT[k])}"`:''}><i class="cbp-dot" style="background:${COL[k]}"></i>${L(t)}</button>`; }).join('');
  const miss=LAY.filter(([k])=>S.on[k]&&!HAS[S.st][k]&&NOT[k]);
  el('cbpNot').textContent=miss.length===1?L(NOT[miss[0][0]]):miss.length?L(t2('Not in this stage: ','Ikke i dette stadiet: '))+miss.map(([,t])=>L(t).toLowerCase()).join(', ')+'.':''; }
function btn(){ el('cbpGo').textContent=S.fly?'■ '+L(t2('Stop','Stopp')):'✈ '+L(t2('Fly through','Fly gjennom')); el('cbpGo').setAttribute('aria-pressed',!!S.fly); }

/* ---- physics at a point: what an aircraft meets (x fraction, altitude ft) ---- */
function inCloud(st,x,y){ return ST[st].cloud.some(([x0,x1,y0,y1])=>x>=x0&&x<=x1&&y>=y0&&y<=y1); }
function wx(st,x,ft){ const y=yOf(ft), s=ST[st], cl=inCloud(st,x,y), below=y>s.base;
  const r={cl,w:0,ice:0,hail:false,turb:0,rain:0,ltg:false,ws:false};
  if(st==='cu'){ if(cl){ const k=Math.sin(Math.PI*clamp((x-.17)/.61,0,1)); r.w=Math.round(k*3000/100)*100; r.turb=k>.5?2:1; if(ft>FZ) r.ice=2; }
    else if(below&&x>.2&&x<.75){ r.w=500; r.turb=1; } }
  else if(st==='mat'){
    const up=x>=.30&&x<=.46, dn=x>=.50&&x<=.76;
    if(cl){ r.turb=(x>.28&&x<.70&&y>.14)?3:2; r.ltg=true;
      if(up&&y>.12){ const k=Math.sin(Math.PI*clamp((y-.10)/.65,0,1)); r.w=Math.round((1500+4500*k)/100)*100; }
      else if(dn&&y>.42){ r.w=-Math.round((1000+1500*clamp((y-.42)/.3,0,1))/100)*100; r.rain=3; }
      if(x>.40&&x<.66&&y>.22) r.hail=true;
      if(y>yOf(M20)&&y<yOf(FZ)) r.ice=up?3:2; else if(y<yOf(M20)&&y>yOf(30000)) r.ice=1; }
    else if(below){ if(dn){ r.w=-Math.round((2000+(x>.54&&x<.66?2000:0))/100)*100; r.rain=3; r.turb=3; r.ws=true; if(x>.50&&x<.62) r.hail=true; }
      else if(x>.2&&x<.46){ r.w=800; r.turb=1; } else if(x>.76&&x<.95){ r.turb=2; r.ws=true; } }
    else if(y<.42&&x>.09&&x<1&&y>.10){ r.turb=1; if(x>.62&&x<.97) r.hail=y>.36; } }
  else { if(cl){ r.w=y>.35?-600:-200; r.turb=1; if(y>.35&&y<yOf(FZ)&&y>yOf(M20)) r.ice=1; r.ltg=y>.35&&y<.6; }
    else if(below&&x>.08&&x<.92){ r.w=-400; r.rain=1; r.turb=1; } }
  return r; }
const ICE=[null,t2('light','lett'),t2('moderate','moderat'),t2('severe, clear ice','kraftig, klaris')];
const TUR=[null,t2('light','lett'),t2('moderate','moderat'),t2('severe','kraftig')];
function hazards(r){ const o=[];
  if(r.w>=1000) o.push(['a',t2('Updraft','Oppvind'),'+'+r.w+' ft/min']); else if(r.w<=-1000) o.push(['r',t2('Downdraft','Nedvind'),r.w+' ft/min']);
  if(r.turb>=2) o.push([r.turb>2?'r':'a',t2('Turbulence','Turbulens'),TUR[r.turb]]);
  if(r.ice) o.push([r.ice>2?'r':'a',t2('Icing','Ising'),ICE[r.ice]]);
  if(r.hail) o.push(['r',t2('Hail','Hagl'),'']);
  if(r.ltg) o.push(['a',t2('Lightning risk','Lynfare'),'']);
  if(r.ws) o.push(['r',t2('Wind shear','Vindskjær'),'']);
  if(r.rain>2) o.push(['a',t2('Heavy rain','Kraftig regn'),'']);
  return o; }

/* ---- drawing ---- */
const G=LAB.fit(cv,()=>draw());
let parts=[], bolts=[], tAcc=0, last=0;
function seed(){ parts=[]; for(let i=0;i<150;i++) parts.push({u:Math.random(),v:Math.random(),p:Math.random()}); }
seed();
const P=(x,y)=>[x*G.w,y*G.h];
function arrowHead(g,x,y,a,s){ g.beginPath(); g.moveTo(x,y); g.lineTo(x-s*Math.cos(a-.5),y-s*Math.sin(a-.5)); g.lineTo(x-s*Math.cos(a+.5),y-s*Math.sin(a+.5)); g.closePath(); g.fill(); }
function tag(g,x,y,t,c,al,force){ if(G.w<520&&!force) return; const fs=G.w<520?10:11.5; g.font=`600 ${fs}px "IBM Plex Sans",system-ui,sans-serif`; const w=g.measureText(t).width+10, h=fs+7;
  let X=al==='r'?x-w:al==='c'?x-w/2:x; X=clamp(X,3,G.w-w-3); const Y=clamp(y-h/2,3,G.h-h-3);
  g.fillStyle='rgba(10,14,18,.72)'; g.beginPath(); g.roundRect?g.roundRect(X,Y,w,h,3):g.rect(X,Y,w,h); g.fill(); g.fillStyle=c; g.textBaseline='middle'; g.fillText(t,X+5,Y+h/2+.5); }
/* a streamline the particles follow: function of p in 0..1 → [x,y] */
function path(st,u,p){
  if(st==='cu'){ const x0=.24+u*.46; return [x0+.03*Math.sin(p*6+u*9),.88-p*(.88-.40-.06*Math.sin(Math.PI*(x0-.17)/.61))]; }
  if(st==='mat'){ if(u<.5){ const k=u*2; // updraft: inflow from the left low, up the tower, out into the anvil
      if(p<.2){ const q=p/.2; return [.14+k*.1+q*(.22-k*.06),.84-q*.08]; }
      if(p<.75){ const q=(p-.2)/.55; return [.33+k*.1+.015*Math.sin(q*9+k*5),.76-q*(.62-k*.02)]; }
      const q=(p-.75)/.25; return [.40+k*.06+q*(.45+k*.12),.15+k*.03+q*.08]; }
    const k=(u-.5)*2; // downdraft: from mid cloud down the shaft, splash out along the ground
    if(p<.7){ const q=p/.7; return [.54+k*.18+.01*Math.sin(q*7),.44+q*(.41)]; }
    const q=(p-.7)/.3, dir=k<.45?-1:1; return [.54+k*.18+dir*q*(.16+.1*Math.abs(k-.45)),.85+.005*Math.sin(q*12)]; }
  const x0=.1+u*.8; return [x0+.02*Math.sin(p*5+u*7),.40+p*.46]; }
function wAt(st,u,p){ if(st==='cu') return 1; if(st==='mat') return u<.5?(p<.2?.3:p<.75?1:.2):(p<.7?-.8:0); return -.4; }

const BLOB={cu:[[.47,.58,.27,.22]],mat:[[.46,.42,.19,.34],[.40,.62,.2,.12]],dis:[[.5,.57,.44,.22]]};
let OFF=null; function off(){ const W=Math.round(G.w), H=Math.round(G.h); if(!OFF){ OFF=document.createElement('canvas'); } if(OFF.width!==W||OFF.height!==H){ OFF.width=W; OFF.height=H; } return OFF; }
function cloudClip(g){ g.beginPath(); for(const [x0,x1,y0,y1] of ST[S.st].cloud){ g.rect(x0*G.w,y0*G.h,(x1-x0)*G.w,(y1-y0)*G.h); } g.clip(); }
function draw(){ const g=G.ctx; if(!g||!G.w) return; g.clearRect(0,0,G.w,G.h); const st=S.st, on=k=>S.on[k]&&HAS[st][k];
  const sm=G.w<520;
  /* icing band, clipped to the cloud */
  if(on('ice')){ const y1=yOf(FZ)*G.h, y0=(st==='cu'?ST.cu.top+.03:yOf(M20))*G.h; const o=off();
    const q=o.getContext('2d'); q.clearRect(0,0,G.w,G.h);
    q.fillStyle=st==='dis'?'rgba(143,227,255,.22)':'rgba(143,227,255,.34)'; q.fillRect(0,y0,G.w,y1-y0);
    q.strokeStyle='rgba(190,240,255,.8)'; q.lineWidth=1; for(let x=-G.h;x<G.w;x+=8){ q.beginPath(); q.moveTo(x,y1); q.lineTo(x+(y1-y0),y0); q.stroke(); }
    if(st==='mat'){ q.fillStyle='rgba(143,227,255,.35)'; q.fillRect(.31*G.w,y0,.15*G.w,y1-y0); }
    q.globalCompositeOperation='destination-in'; for(const [cx,cy,rx,ry] of BLOB[st]){ q.save(); q.translate(cx*G.w,cy*G.h); q.scale(rx*G.w,ry*G.h); const gr=q.createRadialGradient(0,0,0,0,0,1); gr.addColorStop(0,'rgba(0,0,0,1)'); gr.addColorStop(.7,'rgba(0,0,0,.9)'); gr.addColorStop(1,'rgba(0,0,0,0)'); q.fillStyle=gr; q.beginPath(); q.arc(0,0,1,0,7); q.fill(); q.restore(); }
    q.globalCompositeOperation='source-over'; g.drawImage(o,0,0,G.w,G.h);
    const lx=st==='cu'?.76:st==='mat'?.70:.93; tag(g,lx*G.w,(y0+y1)/2,L(st==='mat'?t2('Icing 0 to −20 °C · worst in updraft','Ising 0 til −20 °C · verst i oppvinden'):st==='cu'?t2('Icing: supercooled drops','Ising: underkjølte dråper'):t2('Icing: light','Ising: lett')),'#8fe3ff',st==='dis'?'r':'l'); }
  /* height scale */
  if(on('alt')){ g.strokeStyle='rgba(255,255,255,.35)'; g.fillStyle='#dfe6ec'; g.lineWidth=1; g.font=`500 ${sm?9.5:11}px "IBM Plex Mono",monospace`; g.textBaseline='middle';
    const X=sm?30:44; g.beginPath(); g.moveTo(X,yOf(0)*G.h); g.lineTo(X,yOf(36000)*G.h); g.stroke();
    for(let f=0;f<=36000;f+=sm?12000:6000){ const y=yOf(f)*G.h; g.beginPath(); g.moveTo(X-4,y); g.lineTo(X,y); g.stroke(); g.textAlign='right'; g.fillText(f===0?'0':(f/1000)+'k',X-6,y); }
    g.textAlign='left';
    const lv=(f,t,c)=>{ const y=yOf(f)*G.h; g.setLineDash([5,5]); g.strokeStyle=c; g.beginPath(); g.moveTo(X,y); g.lineTo(G.w,y); g.stroke(); g.setLineDash([]); tag(g,G.w-4,y,sm?t.split(' ·')[0]:t,c,'r',true); };
    lv(FZ,'0 °C · 10 000 ft','#8fe3ff'); lv(M20,'−20 °C','#b9c7ff'); if(!sm) lv(30000,'−40 °C',"#c9b9ff");
    const by=ST[st].base*G.h; tag(g,X+4,by+(sm?8:10),L(t2('cloud base','skybase')),'#dfe6ec','l'); }
  /* air flow particles */
  if(on('flow')){ for(const q of parts){ const [x,y]=path(st,q.u,q.p), [x2,y2]=path(st,q.u,Math.min(1,q.p+.02)); const w=wAt(st,q.u,q.p);
      const c=w>.15?'rgba(255,120,90,':w<-.15?'rgba(110,170,255,':'rgba(230,236,240,'; const a=Math.sin(Math.PI*q.p)*.95;
      g.strokeStyle=c+a+')'; g.fillStyle=c+a+')'; g.lineWidth=sm?1.4:1.8; const [X1,Y1]=P(x,y),[X2,Y2]=P(x2,y2);
      g.beginPath(); g.moveTo(X1,Y1); g.lineTo(X2,Y2); g.stroke(); arrowHead(g,X2,Y2,Math.atan2(Y2-Y1,X2-X1),sm?4:5); }
    if(st==='mat'){ tag(g,.36*G.w,.52*G.h,L(t2('Updraft ≤ 6000 ft/min','Oppvind ≤ 6000 ft/min')),'#ff9a80','c'); tag(g,.66*G.w,.50*G.h,L(t2('Downdraft','Nedvind')),'#8fbcff','c'); tag(g,.18*G.w,.80*G.h,L(t2('warm moist inflow','varm fuktig innstrømming')),'#ffc2b0','l'); }
    else if(st==='cu') tag(g,.47*G.w,.58*G.h,L(t2('Updraft everywhere','Oppvind overalt')),'#ff9a80','c');
    else tag(g,.5*G.w,.62*G.h,L(t2('Downdraft everywhere · inflow cut off','Nedvind overalt · tilførsel kuttet')),'#8fbcff','c'); }
  /* hail */
  if(on('hail')){ const t=performance.now()/1000; g.fillStyle='#F2F7FF'; g.strokeStyle='rgba(20,30,40,.6)';
    for(let i=0;i<34;i++){ const ph=(i*.137+t*.12)%1; let x,y;
      if(i<22){ const a=ph*Math.PI*2; x=.50+.075*Math.cos(a)+.004*Math.sin(i); y=.46+.17*Math.sin(a); } // the hail loop: up in the updraft, round, down
      else { x=.53+((i*.23)%1)*.08; y=.62+ph*.24; }
      const [X,Y]=P(x,y); g.beginPath(); g.arc(X,Y,sm?1.8:2.6,0,7); g.fill(); g.stroke(); }
    for(let i=0;i<8;i++){ const ph=(i*.31+t*.1)%1; const [X,Y]=P(.74+((i*.37)%1)*.14,.40+ph*.46); g.beginPath(); g.arc(X,Y,sm?1.4:2,0,7); g.fill(); }
    tag(g,.50*G.w,.27*G.h,L(t2('Hail grows on each loop','Haglet vokser for hver runde')),'#F2F7FF','c');
    tag(g,.86*G.w,.47*G.h,L(t2('hail from the anvil, in clear air','hagl fra ambolten, i klar luft')),'#F2F7FF','r'); }
  /* gust front */
  if(on('gust')){ const k=st==='dis'?.55:1, t=performance.now()/1000; g.strokeStyle=st==='dis'?'rgba(159,199,240,.6)':'#9FC7F0'; g.fillStyle=g.strokeStyle; g.lineWidth=2;
    for(const dir of [-1,1]){ const x0=.60, reach=(dir>0?.30:.22)*k, ph=(t*.25)%1;
      for(let j=0;j<3;j++){ const q=(ph+j/3)%1; const x=x0+dir*(.04+q*reach); const [X,Y]=P(x,.865); g.globalAlpha=Math.sin(Math.PI*q); g.beginPath(); g.moveTo(X-dir*14,Y); g.lineTo(X,Y); g.stroke(); arrowHead(g,X,Y,dir>0?0:Math.PI,6); }
      g.globalAlpha=1; const xf=x0+dir*(.04+reach); const [Xf,Yf]=P(xf,.865); g.beginPath(); g.moveTo(Xf,Yf); g.quadraticCurveTo(Xf+dir*8,Yf-22,Xf-dir*4,Yf-40); g.stroke(); }
    tag(g,.99*G.w,.80*G.h,L(st==='mat'?t2('Gust front · up to 15 km ahead','Vindkastfront · opptil 15 km foran'):t2('Gust front, weakening','Vindkastfront, svekkes')),'#9FC7F0','r'); }
  /* microburst on final */
  if(on('mb')){ const xr=.58; g.strokeStyle='#6EA8FF'; g.lineWidth=3; g.fillStyle='#6EA8FF';
    const [Xc,Yt]=P(xr,.74),[,Yg]=P(xr,.865); g.beginPath(); g.moveTo(Xc,Yt); g.lineTo(Xc,Yg-10); g.stroke(); arrowHead(g,Xc,Yg-6,Math.PI/2,8);
    for(const d of [-1,1]){ g.beginPath(); g.moveTo(Xc,Yg-4); g.quadraticCurveTo(Xc+d*G.w*.06,Yg+2,Xc+d*G.w*.09,Yg-10); g.stroke(); arrowHead(g,Xc+d*G.w*.09,Yg-10,d>0?-.6:Math.PI+.6,7); }
    /* approach path: plane flies left to right down a 3° path towards a runway at x .86 */
    const t=(performance.now()/1000*.09)%1, ax=.30+t*.56, ay=.80+t*.065; const [Xa,Ya]=P(ax,ay);
    g.setLineDash([4,4]); g.strokeStyle='rgba(113,204,147,.9)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(...P(.30,.80)); g.lineTo(...P(.86,.865)); g.stroke(); g.setLineDash([]);
    plane(g,Xa,Ya,'#F0B440');
    const ph=ax<xr-.07?[t2('Headwind: IAS rises, you go high','Motvind: IAS øker, du kommer høyt'),'#71CC93']:ax<xr+.03?[t2('Downdraft: pushed down','Nedvind: presses ned'),'#F0B440']:[t2('Tailwind: IAS drops, sink','Medvind: IAS faller, synker'),'#EC5A47'];
    tag(g,Xa,Ya-22,L(ph[0]),ph[1],'c'); tag(g,Xc+G.w*.02,.69*G.h,L(t2('Microburst < 4 km · up to 6000 ft/min','Mikroburst < 4 km · opptil 6000 ft/min')),'#6EA8FF','l'); }
  /* lightning */
  if(on('ltg')){ for(const b of bolts){ g.strokeStyle=`rgba(235,240,255,${b.a})`; g.lineWidth=b.cg?2.2:1.4; g.shadowColor='#c9d8ff'; g.shadowBlur=12; g.beginPath(); b.pts.forEach(([x,y],i)=>{ const [X,Y]=P(x,y); i?g.lineTo(X,Y):g.moveTo(X,Y); }); g.stroke(); } g.shadowBlur=0; }
  /* fly-through */
  if(S.fly||S.ftPl){ const y=yOf(S.ftPl)*G.h; g.setLineDash([2,6]); g.strokeStyle='rgba(240,180,64,.55)'; g.lineWidth=1.2; g.beginPath(); g.moveTo(0,y); g.lineTo(G.w,y); g.stroke(); g.setLineDash([]);
    if(S.fly){ plane(g,S.fly.x*G.w,y,'#F0B440'); } }
}
function plane(g,x,y,c){ g.save(); g.translate(x,y); g.fillStyle=c; g.strokeStyle='rgba(0,0,0,.6)'; g.lineWidth=1; g.beginPath();
  g.moveTo(12,0); g.lineTo(4,-2); g.lineTo(-2,-9); g.lineTo(-5,-9); g.lineTo(-2,-2); g.lineTo(-9,-2); g.lineTo(-12,-6); g.lineTo(-14,-6); g.lineTo(-12,0); g.lineTo(-14,3); g.lineTo(-12,3); g.lineTo(-9,2); g.lineTo(-2,2); g.lineTo(-5,9); g.lineTo(-2,9); g.lineTo(4,2); g.closePath(); g.fill(); g.stroke(); g.restore(); }
function bolt(cg){ const st=S.st; const x0=st==='mat'?.44+Math.random()*.2:.25+Math.random()*.5, y0=st==='mat'?.30+Math.random()*.2:.42;
  const pts=[[x0,y0]]; let x=x0,y=y0; const y1=cg?.865:y0+.02, dx=cg?0:(Math.random()<.5?-1:1)*.25;
  for(let i=0;i<14;i++){ const q=(i+1)/14; x=x0+dx*q+(Math.random()-.5)*.03; y=y0+(y1-y0)*q+(cg?0:(Math.random()-.5)*.03); pts.push([x,y]); }
  bolts.push({pts,a:1,cg}); }
function drawLog(){ el('cbpLog').innerHTML=S.log.map(([c,a,b])=>`<li class="${c}"><b>${L(a)}</b>${b?' · '+(typeof b==='string'?b:L(b)):''}</li>`).join('')||`<li class="mute">${L(t2('Pick an altitude and press Fly through: the log shows what the aircraft meets.','Velg en høyde og trykk Fly gjennom: loggen viser hva flyet møter.'))}</li>`; }
function ro(){ const r=el('cbpRo'); if(!S.fly){ r.hidden=true; return; } r.hidden=false; const w=wx(S.st,S.fly.x,S.ftPl), hz=hazards(w);
  r.innerHTML=`<b>${S.ftPl>=6000?'FL'+String(Math.round(S.ftPl/100)).padStart(3,'0'):S.ftPl+' ft'}</b> · ${L(w.cl?t2('in cloud','i sky'):t2('clear air','klar luft'))}${hz.length?'<br>'+hz.map(([c,a,b])=>`<span class="${c}">${L(a)}${b?' '+(typeof b==='string'?b:L(b)):''}</span>`).join(' · '):''}`;
  for(const h of hz){ const key=L(h[1]); if(!S.log.some(l=>L(l[1])===key)) { S.log.push(h); drawLog(); } else { const i=S.log.findIndex(l=>L(l[1])===key); const o=S.log[i]; if(h[0]==='r'&&o[0]!=='r'){ S.log[i]=h; drawLog(); } } } }

/* ---- loop: only runs while the block is on screen ---- */
let vis=false; LAB.visible(vp,v=>{ vis=v; if(v){ last=performance.now(); requestAnimationFrame(tick); } });
function tick(now){ if(!vis) return; const dt=Math.min(.05,(now-last)/1000); last=now;
  if(!reduce) for(const q of parts){ q.p+=dt*(.16+.1*q.u); if(q.p>1){ q.p=0; q.u=Math.random(); } }
  const st=S.st; if(S.on.ltg&&HAS[st].ltg&&!reduce){ tAcc+=dt; const rate=st==='mat'?1.1:4.5; if(tAcc>rate*(.4+Math.random())){ tAcc=0; bolt(st==='mat'?Math.random()<.45:Math.random()<.2); } }
  for(const b of bolts) b.a-=dt*2.6; bolts=bolts.filter(b=>b.a>0);
  if(S.fly){ S.fly.x+=dt*.09; ro(); if(S.fly.x>1.04){ S.fly=null; btn(); ro(); if(!S.log.length){ S.log.push(['ok',t2('Nothing significant: smooth air','Ingenting å melde: rolig luft'),'']); drawLog(); } } }
  draw(); requestAnimationFrame(tick); }

LAB.onLang(()=>{ slLab(); slA.set(slA.v); segDraw(); card(); togs(); btn(); drawLog(); ro(); draw(); });
segDraw(); card(); togs(); btn(); drawLog(); ro();
})();
