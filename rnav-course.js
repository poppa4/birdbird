/* NORDAP – rnav-course.js: the ATPL course in Radio navigation (EASA 062) for radionav.html.
   Seven chapters, one basic principle per step: radio waves, VDF and NDB, VOR, DME, ILS, radar, and GNSS with PBN.
   Uses course.js (COURSE) and radnavcore.js (RADNAV) for the numbers. Teaching values; not for navigation. */
(function(){
'use strict';
if(!window.COURSE||!window.RADNAV||!window.LAB) return;
const {U}=COURSE, RN=RADNAV, {L,nf}=LAB, t2=(en,no)=>({en,no}), C=U.C, D2R=Math.PI/180, R2D=180/Math.PI;
const no=()=>LAB.lang==='no';
const clamp=U.clamp, seg=U.seg, d3=U.d3;
const red=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function bg(g,W,H){ const gr=g.createRadialGradient(W*.45,H*.2,10,W*.5,H*.5,Math.max(W,H)*.8); gr.addColorStop(0,'#1c2731'); gr.addColorStop(1,'#0b1116'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function note(g,W,H,lines,o){ o=o||{}; const fs=U.fs, pad=10, lh=17*fs; let w=0; lines.forEach(l=>{ w=Math.max(w,U.tw(g,l.s||l,{size:l.size||12,mono:l.mono!==false,w:l.w||500})); });
  const bw=Math.min(W-20,w+pad*2), bh=lines.length*lh+pad*1.4, x=o.right?W-bw-10:10, y=o.top?10:H-bh-10; U.panel(g,x,y,bw,bh,{r:6});
  lines.forEach((l,i)=>U.txt(g,l.s||l,x+pad,y+pad+12*fs+i*lh,{size:l.size||12,mono:l.mono!==false,col:l.col||C.ink,w:l.w||500})); return {x,y,w:bw,h:bh}; }
const fHz=f=>f>=1e9?nf(f/1e9,f<1e10?2:1)+' GHz':f>=1e6?nf(f/1e6,f<1e7?2:f<1e8?1:1)+' MHz':f>=1e3?nf(f/1e3,0)+' kHz':nf(f,0)+' Hz';
const fM=l=>l>=1000?nf(l/1000,l<1e4?2:1)+' km':l>=1?nf(l,l<10?2:l<100?1:0)+' m':l>=0.01?nf(l*100,1)+' cm':nf(l*1000,1)+' mm';
/* a station symbol: VOR hexagon, NDB dots, DME square */
function station(g,x,y,kind,lab,col){ col=col||C.violet; g.save(); g.strokeStyle=col; g.fillStyle=col; g.lineWidth=1.8;
  if(kind==='vor'||kind==='vordme'){ g.beginPath(); for(let i=0;i<6;i++){ const a=i*Math.PI/3; const px=x+Math.cos(a)*9, py=y+Math.sin(a)*9; i?g.lineTo(px,py):g.moveTo(px,py); } g.closePath(); g.stroke(); if(kind==='vordme'){ g.strokeRect(x-11,y-10,22,20); } U.dot(g,x,y,2,col); }
  else if(kind==='ndb'){ for(let r=4;r<=12;r+=4) for(let a=0;a<360;a+=30){ g.globalAlpha=.8; g.fillRect(x+Math.cos(a*D2R)*r-1,y+Math.sin(a*D2R)*r-1,2,2); } g.globalAlpha=1; U.dot(g,x,y,3,col); }
  else if(kind==='dme'){ g.strokeRect(x-8,y-8,16,16); U.dot(g,x,y,2,col); }
  else { U.dot(g,x,y,5,col); }
  g.restore(); if(lab) U.pill(g,lab,x+14,y-14,{col,size:11,mono:true}); }
/* round instrument bezel */
function bezel(g,cx,cy,r){ const gr=g.createRadialGradient(cx,cy-r*.3,r*.1,cx,cy,r*1.1); gr.addColorStop(0,'#1b232b'); gr.addColorStop(1,'#07090b'); U.dot(g,cx,cy,r*1.08,'#05070a','rgba(255,255,255,.18)',1.2); U.dot(g,cx,cy,r,gr); }
function card(g,cx,cy,r,up,o){ o=o||{}; for(let b=0;b<360;b+=5){ const a=(b-up-90)*D2R, l=b%30===0?r*.14:b%10===0?r*.09:r*.05, c=Math.cos(a), s=Math.sin(a); U.line(g,cx+c*r*.94,cy+s*r*.94,cx+c*(r*.94-l),cy+s*(r*.94-l),'rgba(236,242,246,.85)',b%30===0?1.4:1); }
  for(let b=0;b<360;b+=30){ const a=(b-up-90)*D2R, x=cx+Math.cos(a)*r*.66, y=cy+Math.sin(a)*r*.66; const lb={0:'N',90:o.no?'Ø':'E',180:'S',270:o.no?'V':'W'}[b]||String(b/10);
    g.save(); g.translate(x,y); g.rotate(a+Math.PI/2); U.txt(g,lb,0,4,{al:'center',col:C.white,size:r>70?12:10,w:lb.length===1&&isNaN(lb)?700:500,mono:!isNaN(lb)}); g.restore(); } }
/* fixed-card ADF (relative bearing indicator) */
function rbi(g,cx,cy,r,rb,o){ o=o||{}; bezel(g,cx,cy,r); card(g,cx,cy,r,0,{no:no()}); U.plane(g,cx,cy,0,r*.2,'rgba(240,180,64,.9)',{shadow:false});
  const a=(rb-90)*D2R; U.line(g,cx-Math.cos(a)*r*.6,cy-Math.sin(a)*r*.6,cx,cy,'rgba(127,198,238,.6)',3); U.arrow(g,cx,cy,cx+Math.cos(a)*r*.86,cy+Math.sin(a)*r*.86,C.blue,{lw:3,head:12}); U.dot(g,cx,cy,4,'#c9d2da');
  U.txt(g,o.label||'ADF',cx,cy+r*1.28,{al:'center',col:C.dim,size:11,w:600}); }
/* RMI: card turns with heading, needle head on the QDM */
function rmi(g,cx,cy,r,hdg,q,o){ o=o||{}; bezel(g,cx,cy,r); card(g,cx,cy,r,hdg,{no:no()}); U.line(g,cx,cy-r*1.02,cx,cy-r*.86,C.amber,3);
  const a=(q-hdg-90)*D2R; U.line(g,cx-Math.cos(a)*r*.82,cy-Math.sin(a)*r*.82,cx,cy,'rgba(113,204,147,.55)',3); U.arrow(g,cx,cy,cx+Math.cos(a)*r*.86,cy+Math.sin(a)*r*.86,C.green,{lw:3,head:12}); U.dot(g,cx,cy,4,'#c9d2da');
  U.txt(g,'RMI',cx,cy+r*1.28,{al:'center',col:C.dim,size:11,w:600}); }
/* CDI (VOR or ILS): OBS card, needle deflection in dots (±5 full scale), TO/FROM flag, optional glide slope */
function cdiG(g,cx,cy,r,obs,dots,flag,o){ o=o||{}; bezel(g,cx,cy,r); if(!o.ils){ card(g,cx,cy,r,obs,{no:no()}); U.line(g,cx,cy-r*1.02,cx,cy-r*.84,C.amber,3); }
  for(let i=-5;i<=5;i++){ if(i) U.dot(g,cx+i*r*.11,cy,i%5===0?2.6:2,'rgba(240,244,247,.8)'); }
  U.dot(g,cx,cy,r*.06,null,'rgba(240,244,247,.8)',1.4);
  const x=cx+clamp(dots,-5,5)*r*.11; U.line(g,x,cy-r*.56,x,cy+r*.56,flag==='OFF'?'rgba(244,247,249,.3)':C.white,3);
  if(o.gs!=null){ for(let i=-2;i<=2;i++) if(i) U.dot(g,cx+r*.72,cy+i*r*.16,2,'rgba(240,244,247,.8)'); const y=cy+clamp(o.gs,-2.5,2.5)*r*.16; U.dot(g,cx+r*.72,y,5,C.green); }
  const fl=flag==='OFF'?'OFF':flag; if(!o.ils) U.pill(g,fl,cx,cy+r*.32,{al:'center',col:flag==='OFF'?C.red:C.white,bg:flag==='OFF'?'rgba(80,18,14,.9)':'rgba(13,20,27,.95)',size:r>70?11:9.5,mono:true,r:3});
  U.txt(g,o.label||'CDI',cx,cy+r*1.28,{al:'center',col:C.dim,size:11,w:600});
  if(!o.ils) U.txt(g,'OBS '+d3(obs),cx,cy-r*1.14,{al:'center',col:C.amber,size:11,mono:true}); }

/* =====================================================================================
   CHAPTER 1 · RADIO WAVES
   ===================================================================================== */
const ch1={k:'waves',t:t2('Radio waves','Radiobølger'),d:t2('Frequency and wavelength, the bands, and how the waves travel.','Frekvens og bølgelengde, båndene, og hvordan bølgene brer seg.'),
 S:{lf:8.05,pclass:'lf',night:'day',hac:10000,hst:0},
 steps:[
 {k:'wave',t:t2('Frequency and wavelength','Frekvens og bølgelengde'),
  d:t2('A radio wave travels at the speed of light, 300 000 km/s. The <em>frequency</em> is how many waves pass each second; the <em>wavelength</em> is the length of one. Their product is always the speed of light, so a higher frequency means a shorter wave, and a shorter antenna.',
       'En radiobølge går med lysets hastighet, 300 000 km/s. <em>Frekvensen</em> er hvor mange bølger som passerer hvert sekund; <em>bølgelengden</em> er lengden av én. Produktet er alltid lyshastigheten, så høyere frekvens betyr kortere bølge, og kortere antenne.'),
  fx:t2('λ (m) = 300 ÷ f (MHz) · c = 3 × 10⁸ m/s','λ (m) = 300 ÷ f (MHz) · c = 3 × 10⁸ m/s'),
  look:t2('The wave moving to the right, one wavelength marked in white, and the same wave at a ten times higher frequency underneath.','Bølgen som beveger seg mot høyre, én bølgelengde markert i hvitt, og samme bølge med ti ganger høyere frekvens under.'),
  ctl:[{k:'lf',label:t2('Frequency','Frekvens'),min:4.5,max:10.3,step:.05,f:v=>fHz(Math.pow(10,v))}],
  draw(g,W,H,S,X){ bg(g,W,H); const f=Math.pow(10,S.lf), l=RN.lambda(f), ph=X.ph, a=X.a; const x0=W*.06, x1=W*.94, y1=H*.42, y2=H*.72, lamPx=(x1-x0)/3.2;
    const tm=red()?0:X.tm*2.2; U.line(g,x0,y1,x1,y1,'rgba(255,255,255,.08)',1); U.line(g,x0,y2,x1,y2,'rgba(255,255,255,.08)',1);
    U.wave(g,x0,x0+(x1-x0)*seg(a,0,.6),y1,H*.12,lamPx,tm,C.blue,2.6);
    U.wave(g,x0,x0+(x1-x0)*seg(a,.3,.9),y2,H*.06,lamPx/10,tm*10,C.amber,1.6);
    /* one wavelength */
    const xa=x0+lamPx*.25, xb=xa+lamPx; U.line(g,xa,y1-H*.17,xa,y1+H*.15,'rgba(244,247,249,.35)',1,[3,3]); U.line(g,xb,y1-H*.17,xb,y1+H*.15,'rgba(244,247,249,.35)',1,[3,3]);
    U.arrow(g,xa,y1-H*.15,xb,y1-H*.15,C.white,{lw:1.6,head:7,both:true}); U.pill(g,'λ = '+fM(l),(xa+xb)/2,y1-H*.15,{al:'center',col:C.white,size:12,mono:true});
    U.pill(g,fHz(f)+' · '+RN.band(f),x1,y1+H*.2,{al:'right',col:C.blue,size:11.5,mono:true});
    U.pill(g,fHz(f*10)+' · λ '+fM(l/10),x1,y2+H*.12,{al:'right',col:C.amber,size:11.5,mono:true});
    if(!ph) note(g,W,H,[{s:'λ = c ÷ f = 3·10⁸ ÷ '+fHz(f).replace(' ',' ')+' = '+fM(l)},{s:L(t2('quarter-wave antenna ≈ ','kvartbølgeantenne ≈ '))+fM(l/4),col:C.dim}]); },
  chip:S=>{ const f=Math.pow(10,S.lf); return [[t2('Frequency','Frekvens'),fHz(f)],[t2('Wavelength','Bølgelengde'),fM(RN.lambda(f))],[t2('Band','Bånd'),RN.band(f)]]; }},

 {k:'bands',t:t2('Frequency bands and the aids that use them','Frekvensbånd og hjelpemidlene som bruker dem'),
  d:t2('Radio frequencies are split into bands, each ten times higher than the last. Navigation aids are spread across them: the NDB in LF/MF, HF for long-range voice, VOR, ILS localiser and VHF voice in VHF, the glide path, DME, SSR and GNSS in UHF, and weather radar in SHF.',
       'Radiofrekvensene er delt i bånd, hvert ti ganger høyere enn det forrige. Navigasjonshjelpemidlene er spredt over dem: NDB i LF/MF, HF for tale over lange avstander, VOR, ILS-localiser og VHF-tale i VHF, glidebane, DME, SSR og GNSS i UHF, og værradar i SHF.'),
  fx:t2('LF 30–300 kHz · MF 0.3–3 MHz · HF 3–30 MHz · VHF 30–300 MHz · UHF 0.3–3 GHz · SHF 3–30 GHz','LF 30–300 kHz · MF 0,3–3 MHz · HF 3–30 MHz · VHF 30–300 MHz · UHF 0,3–3 GHz · SHF 3–30 GHz'),
  look:t2('A logarithmic frequency scale from 3 kHz to 30 GHz with each band and where the aids sit. The marker is your frequency.','En logaritmisk frekvensskala fra 3 kHz til 30 GHz med hvert bånd og hvor hjelpemidlene ligger. Merket er din frekvens.'),
  ctl:[{k:'lf',label:t2('Frequency','Frekvens'),min:3.5,max:10.4,step:.05,f:v=>fHz(Math.pow(10,v))}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const x0=W*.05, x1=W*.95, y=H*(ph?.34:.38), lo=Math.log10(3e3), hi=Math.log10(3e10), XS=f=>x0+(Math.log10(f)-lo)/(hi-lo)*(x1-x0);
    const cols=['#3a4a6a','#2f5d7c','#2b7187','#2e8483','#3b8e6b','#7a8a3b','#9a6b36','#8a4a4a'];
    RN.BANDS.slice(0,7).forEach((b,i)=>{ const xa=XS(b[1]), xb=XS(b[2]); g.save(); g.globalAlpha=seg(a,i*.08,i*.08+.3); g.fillStyle=cols[i]; g.fillRect(xa,y-22,xb-xa-1,44); U.txt(g,b[0],(xa+xb)/2,y+5,{al:'center',col:C.white,size:13,w:700}); g.restore(); });
    for(let e=4;e<=10;e++){ const x=XS(Math.pow(10,e)); U.line(g,x,y+24,x,y+30,C.dim,1); U.txt(g,fHz(Math.pow(10,e)),x,y+44,{al:'center',col:C.dim,size:10,mono:true}); }
    /* aids below the bar in rows */
    const rows=[]; RN.AIDS.forEach((ad,i)=>{ const xa=XS(ad[1]), xb=Math.max(XS(ad[2]),xa+3); let r=0; while(rows[r]&&rows[r].some(q=>!(xb+70<q[0]||xa>q[1]+70))) r++; (rows[r]=rows[r]||[]).push([xa,xb]);
      const yy=y+62+r*28*U.fs, k=seg(a,.4+i*.04,.6+i*.04); g.save(); g.globalAlpha=k; U.rr(g,xa,yy-4,xb-xa,8,3); g.fillStyle=C.amber; g.fill(); g.restore();
      U.txt(g,ad[0],xb+6,yy+4,{col:C.ink,size:11,a:k}); });
    const f=Math.pow(10,S.lf), xf=XS(f); U.line(g,xf,y-40,xf,y+30,C.white,2); U.pill(g,fHz(f),xf,y-48,{al:'center',col:C.white,size:12,mono:true,fit:W}); },
  chip:S=>{ const f=Math.pow(10,S.lf), aids=RN.AIDS.filter(x=>f>=x[1]*.9&&f<=x[2]*1.1).map(x=>x[0]); return [[t2('Band','Bånd'),RN.band(f)],[t2('Aids here','Hjelpemidler her'),aids.length?aids.join(', '):'–']]; }},

 {k:'prop',t:t2('How radio waves travel','Hvordan radiobølger brer seg'),
  d:t2('Low frequencies follow the curve of the Earth as a <em>surface wave</em>, further over sea than land, which is why an NDB reaches beyond the horizon. HF bounces off the ionosphere as a <em>sky wave</em>, leaving a <em>dead space</em> between the end of the surface wave and the first return. VHF and above go straight through the ionosphere: <em>line of sight</em> only. At night the lower ionosphere fades, so sky waves reach further and LF/MF sky waves appear.',
       'Lave frekvenser følger jordens krumning som en <em>overflatebølge</em>, lenger over sjø enn land, og derfor når en NDB forbi horisonten. HF reflekteres av ionosfæren som en <em>romsbølge</em>, med en <em>død sone</em> mellom slutten på overflatebølgen og første retur. VHF og høyere går rett gjennom ionosfæren: bare <em>siktlinje</em>. Om natten svekkes den nederste ionosfæren, så romsbølgene når lenger, og romsbølger i LF/MF dukker opp.'),
  fx:t2('LF/MF: surface wave · HF: sky wave (skip distance) · VHF and up: line of sight','LF/MF: overflatebølge · HF: romsbølge (hoppavstand) · VHF og høyere: siktlinje'),
  look:t2('A slice of the curved Earth with the ionosphere above. The transmitter is on the left; the coloured paths show where its signal can be received.','Et snitt av den krumme jorden med ionosfæren over. Senderen står til venstre; de fargede banene viser hvor signalet kan tas imot.'),
  seg:[{k:'pclass',label:t2('Frequency','Frekvens'),items:[['lf',t2('LF/MF (NDB)','LF/MF (NDB)')],['hf',t2('HF','HF')],['vhf',t2('VHF and up','VHF og høyere')]]},{k:'night',label:t2('Time of day','Tid på døgnet'),items:[['day',t2('Day','Dag')],['night',t2('Night','Natt')]]}],
  draw(g,W,H,S,X){ const ph=X.ph, a=X.a, night=S.night==='night'; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,night?'#05080d':'#132235'); sky.addColorStop(1,night?'#0b1118':'#1b2c3e'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const Re=W*1.6, cx=W*.5, cy=H*.92+Re, ang0=-Math.PI/2-.33, ang1=-Math.PI/2+.33;
    const P=(ang,h)=>[cx+Math.cos(ang)*(Re+h),cy+Math.sin(ang)*(Re+h)];
    /* ionosphere layers */
    const lay=[[night?0:H*.24,'D',.35],[H*.36,'E',.28],[night?H*.62:H*.52,'F',.32]];
    lay.forEach(([hh,n,al])=>{ if(!hh) return; g.save(); g.strokeStyle=`rgba(185,163,242,${al})`; g.lineWidth=H*.05; g.beginPath(); g.arc(cx,cy,Re+hh,ang0,ang1); g.stroke(); g.restore(); const p=P(ang1-.02,hh); U.txt(g,n,p[0]-6,p[1]+4,{al:'right',col:C.violet,size:12,w:700}); });
    g.fillStyle='#16241c'; g.beginPath(); g.arc(cx,cy,Re,0,7); g.fill(); g.strokeStyle='rgba(150,190,160,.5)'; g.lineWidth=1.4; g.beginPath(); g.arc(cx,cy,Re,ang0,ang1); g.stroke();
    const tx=P(ang0+.03,0); U.line(g,tx[0],tx[1],tx[0],tx[1]-24,C.white,2); U.dot(g,tx[0],tx[1]-24,3.5,C.white); U.txt(g,L(t2('transmitter','sender')),tx[0]+6,tx[1]-28,{col:C.white,size:11});
    const k=seg(a,0,.8);
    if(S.pclass==='lf'){ const reach=.55*k; g.save(); g.strokeStyle=C.green; g.lineWidth=5; g.globalAlpha=.85; g.beginPath(); g.arc(cx,cy,Re+6,ang0+.03,ang0+.03+reach); g.stroke(); g.restore();
      const e=P(ang0+.03+reach,14); U.pill(g,L(t2('surface wave','overflatebølge')),e[0],e[1]-14,{al:'center',col:C.green,size:11.5});
      if(night){ const top=lay[1][0], m=P(ang0+.03+.24,top), r=P(ang0+.03+.48,0); U.poly(g,[[tx[0],tx[1]-24],m,r],C.amber,2,[6,4]); U.pill(g,L(t2('sky wave at night: night effect','romsbølge om natten: natteffekt')),m[0],m[1]+20,{al:'center',col:C.amber,size:11}); } }
    else if(S.pclass==='hf'){ const sw=.08; g.save(); g.strokeStyle=C.green; g.lineWidth=5; g.globalAlpha=.85; g.beginPath(); g.arc(cx,cy,Re+6,ang0+.03,ang0+.03+sw*k); g.stroke(); g.restore();
      const top=lay[2][0], skip=night?.34:.24; for(let hop=0;hop<2;hop++){ const b0=ang0+.03+hop*skip, m=P(b0+skip/2,top), r=P(b0+skip,0), s0=hop?P(b0,0):[tx[0],tx[1]-24]; if(b0+skip>ang1) break; U.poly(g,[s0,m,r],C.amber,2.4,null,false); U.dot(g,r[0],r[1],4,C.amber); }
      const d0=P(ang0+.03+sw,10), d1=P(ang0+.03+skip,10); g.save(); g.strokeStyle=C.red; g.lineWidth=4; g.setLineDash([4,4]); g.beginPath(); g.arc(cx,cy,Re+8,ang0+.03+sw,ang0+.03+skip); g.stroke(); g.restore();
      U.pill(g,L(t2('dead space','død sone')),(d0[0]+d1[0])/2,(d0[1]+d1[1])/2-16,{al:'center',col:C.red,size:11});
      const sk=P(ang0+.03+skip,0); U.pill(g,L(t2('skip distance','hoppavstand')),(tx[0]+sk[0])/2,sk[1]+18,{al:'center',col:C.amber,size:11}); }
    else { const h=H*.18, ac=P(ang0+.5,h); U.plane(g,ac[0],ac[1],90,11,C.white);
      const tan=Math.acos(Re/(Re+24)); const e=P(ang0+.03+tan*k*3,0); U.line(g,tx[0],tx[1]-24,tx[0]+(ac[0]-tx[0])*k,tx[1]-24+(ac[1]-tx[1]+24)*k,C.blue,2.4);
      U.pill(g,L(t2('line of sight','siktlinje')),(tx[0]+ac[0])/2,(tx[1]+ac[1])/2-14,{al:'center',col:C.blue,size:11.5}); void e;
      const up=P(ang0+.2,H*.7); U.arrow(g,tx[0],tx[1]-24,up[0],up[1],'rgba(127,198,238,.5)',{lw:1.6,dash:[5,4]}); U.txt(g,L(t2('straight through the ionosphere','rett gjennom ionosfæren')),up[0]+8,up[1]+4,{col:C.blue,size:10.5}); }
    U.txt(g,night?L(t2('NIGHT: D layer gone','NATT: D-laget borte')):L(t2('DAY','DAG')),W-10,22,{al:'right',col:night?C.amber:C.dim,size:11,w:700}); }},

 {k:'los',t:t2('Line-of-sight range','Rekkevidde i siktlinje'),
  d:t2('VHF and higher frequencies stop at the radio horizon, a little beyond the visual one. The higher the aircraft and the station, the further they reach. This sets the range of VOR, DME, ILS, VHF voice and radar.',
       'VHF og høyere frekvenser stopper ved radiohorisonten, litt lenger enn den synlige. Jo høyere fly og stasjon er, desto lenger rekker de. Dette bestemmer rekkevidden for VOR, DME, ILS, VHF-tale og radar.'),
  fx:t2('range (NM) ≈ 1.23 × (√ aircraft height ft + √ station height ft)','rekkevidde (NM) ≈ 1,23 × (√ flyets høyde ft + √ stasjonens høyde ft)'),
  look:t2('The curved Earth (height greatly exaggerated) with the line from the station antenna just grazing the horizon to the aircraft.','Den krumme jorden (høydene sterkt overdrevet) med linjen fra stasjonsantennen som så vidt berører horisonten mot flyet.'),
  ctl:[{k:'hac',label:t2('Aircraft height','Flyets høyde'),min:500,max:40000,step:500,f:v=>nf(v,0)+' ft'},{k:'hst',label:t2('Station height','Stasjonens høyde'),min:0,max:3000,step:50,f:v=>nf(v,0)+' ft'}],
  draw(g,W,H,S,X){ const ph=X.ph, a=X.a; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#132235'); sky.addColorStop(1,'#1d3045'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const rng=RN.los(S.hac,S.hst), nmPx=(W*.78)/Math.max(160,rng*1.15), hk=(H*.6)/Math.max(S.hac*1.35,8000), Re=1.5129*nmPx*nmPx/(2*hk), x00=W*.1;
    /* an Earth bent with the same exaggeration as the heights, so the line of sight really grazes it */
    const hzS=1.23*Math.sqrt(Math.max(S.hst,0)); const cx=x00+hzS*nmPx, cy=H*.5+Re;
    const P=(nm,hft)=>{ const an=-Math.PI/2+Math.atan((nm-hzS)*nmPx/Re); return [cx+Math.cos(an)*(Re+hft*hk),cy+Math.sin(an)*(Re+hft*hk)]; };
    g.fillStyle='#16241c'; g.beginPath(); g.arc(cx,cy,Re,0,7); g.fill(); g.strokeStyle='rgba(150,190,160,.6)'; g.lineWidth=1.4; g.beginPath(); g.arc(cx,cy,Re,-Math.PI/2-Math.min(1.5,W/Re),-Math.PI/2+Math.min(1.5,W/Re)); g.stroke();
    const st=P(0,S.hst), ac=P(rng,S.hac), hz=P(hzS,0);
    U.line(g,P(0,0)[0],P(0,0)[1],st[0],st[1],C.violet,3); station(g,st[0],st[1],'vor','',C.violet);
    const k=seg(a,0,.8); U.line(g,st[0],st[1],st[0]+(ac[0]-st[0])*k,st[1]+(ac[1]-st[1])*k,C.blue,2.4);
    const far=P(rng*1.25,S.hac); U.line(g,ac[0],ac[1],far[0],far[1],'rgba(236,90,71,.6)',1.4,[4,4]);
    U.plane(g,ac[0],ac[1],90,12,C.white); U.dot(g,hz[0],hz[1],4,C.amber); U.txt(g,L(t2('radio horizon','radiohorisont')),hz[0],hz[1]+18,{al:'center',col:C.amber,size:10.5});
    U.pill(g,nf(rng,0)+' NM',(st[0]+ac[0])/2,(st[1]+ac[1])/2-16,{al:'center',col:C.blue,size:12.5,mono:true});
    U.pill(g,L(t2('beyond: no signal','bortenfor: ikke signal')),P(rng*1.18,S.hac)[0],P(rng*1.18,S.hac)[1]-16,{al:'center',col:C.red,size:10.5,fit:W});
    U.txt(g,L(t2('heights exaggerated','høyder overdrevet')),W-10,H-10,{al:'right',col:C.dim,size:10.5});
    note(g,W,H,[{s:'1.23 × (√'+nf(S.hac,0)+' + √'+nf(S.hst,0)+')'},{s:'= 1.23 × ('+nf(Math.sqrt(S.hac),0)+' + '+nf(Math.sqrt(S.hst),0)+') = '+nf(rng,0)+' NM',col:C.blue,w:600}],{top:true,right:true}); },
  chip:S=>[[t2('Range','Rekkevidde'),nf(RN.los(S.hac,S.hst),0)+' NM'],[t2('Aircraft part','Flyets del'),nf(1.23*Math.sqrt(S.hac),0)+' NM'],[t2('Station part','Stasjonens del'),nf(1.23*Math.sqrt(S.hst),0)+' NM']]}
 ]};

/* =====================================================================================
   CHAPTER 2 · VDF AND NDB/ADF
   ===================================================================================== */
const VAR=3; /* variation used in the VDF and ADF pictures, east */
function planGeo(W,H,ph){ return ph?{cx:W*.5,cy:H*.3,R:Math.min(W*.4,H*.24),ix:W*.5,iy:H*.74,ir:Math.min(W*.24,H*.15)}:{cx:W*.32,cy:H*.5,R:Math.min(W*.24,H*.38),ix:W*.76,iy:H*.47,ir:Math.min(W*.15,H*.3)}; }
function planBg(g,W,H,cx,cy,R){ bg(g,W,H); U.grid(g,W,H,40); for(let r=R/3;r<=R*1.01;r+=R/3) U.dot(g,cx,cy,r,null,'rgba(214,226,236,.12)',1); U.arrow(g,cx,cy-R*1.05,cx,cy-R*1.22,'rgba(244,247,249,.6)',{lw:1.4,head:7}); U.txt(g,'N',cx+6,cy-R*1.16,{col:C.dim,size:11,w:700}); }
const posAt=(cx,cy,R,brg,k)=>[cx+Math.sin(brg*D2R)*R*k,cy-Math.cos(brg*D2R)*R*k];
const ch2={k:'ndb',t:t2('VDF and NDB','VDF og NDB'),d:t2('Bearings measured on the ground and in the aircraft: VDF, the NDB and ADF, the RMI, and their errors.','Peilinger målt på bakken og i flyet: VDF, NDB og ADF, RMI og feilene deres.'),
 S:{vb:60,vcls:'B',qdr:120,mh:300,err:'coast'},
 steps:[
 {k:'vdf',t:t2('VDF: the ground finds your bearing','VDF: bakken finner peilingen din'),
  d:t2('When you transmit on a VHF channel, a <em>VHF direction-finding</em> station measures the direction your signal comes from and can tell you your bearing in Q-code. <em>QDM</em> is the magnetic heading to steer (in still air) to the station; <em>QDR</em> is your magnetic bearing from it; <em>QTE</em> the true bearing from it. Class A is within ±2°, B ±5°, C ±10°.',
       'Når du sender på en VHF-kanal, måler en <em>VHF-peilestasjon</em> hvilken retning signalet kommer fra og kan gi deg peilingen i Q-kode. <em>QDM</em> er magnetisk kurs å styre (i stille luft) mot stasjonen; <em>QDR</em> er din magnetiske peiling fra den; <em>QTE</em> den rettvisende peilingen fra den. Klasse A er innenfor ±2°, B ±5°, C ±10°.'),
  fx:t2('QDM = QDR ± 180 · QTE = QDR + variation east · QUJ = QTE ± 180','QDM = QDR ± 180 · QTE = QDR + østlig misvisning · QUJ = QTE ± 180'),
  look:t2('The VDF station measures the line to your aircraft. The wedge is the accuracy of the class. Drag the aircraft.','VDF-stasjonen måler linjen til flyet. Kilen er nøyaktigheten for klassen. Dra flyet.'),
  ctl:[{k:'vb',label:t2('Your magnetic bearing from the station (QDR)','Din magnetiske peiling fra stasjonen (QDR)'),min:1,max:360,step:1,f:v=>d3(v)+'°'}],
  seg:[{k:'vcls',label:t2('Class','Klasse'),items:[['A',t2('A ±2°','A ±2°')],['B',t2('B ±5°','B ±5°')],['C',t2('C ±10°','C ±10°')]]}],
  drag(S,x,y,X){ const v=planGeo(X.W,X.H,X.ph); S.vb=Math.round(U.norm(Math.atan2(x-v.cx,v.cy-y)*R2D))||360; },
  draw(g,W,H,S,X){ const v=planGeo(W,H,X.ph), {cx,cy,R}=v, a=X.a; planBg(g,W,H,cx,cy,R); const e={A:2,B:5,C:10}[S.vcls];
    const p=posAt(cx,cy,R,S.vb,.82);
    g.save(); g.globalAlpha=.25*seg(a,.3,.7); g.fillStyle=C.amber; g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,R,(S.vb-e-90)*D2R,(S.vb+e-90)*D2R); g.closePath(); g.fill(); g.restore();
    U.line(g,cx,cy,cx+(p[0]-cx)*seg(a,0,.5),cy+(p[1]-cy)*seg(a,0,.5),C.blue,2.4);
    station(g,cx,cy,'dot','VDF',C.violet); U.plane(g,p[0],p[1],S.vb+180,13,C.white);
    for(let i=0;i<3;i++){ const ph=((X.tm*.8+i/3)%1); if(red()) break; g.save(); g.globalAlpha=(1-ph)*.6; g.strokeStyle=C.blue; g.lineWidth=1.4; g.beginPath(); g.arc(p[0],p[1],8+ph*30,0,7); g.stroke(); g.restore(); }
    const q=[['QDM',d3(S.vb+180)+'°',L(t2('steer to the station','styr mot stasjonen'))],['QDR',d3(S.vb)+'°',L(t2('magnetic from the station','magnetisk fra stasjonen'))],['QTE',d3(S.vb+VAR)+'°',L(t2('true from the station','rettvisende fra stasjonen'))],['QUJ',d3(S.vb+VAR+180)+'°',L(t2('true to the station','rettvisende mot stasjonen'))]];
    if(!X.ph){ const bx=W*.62, by=H*.2; U.panel(g,bx,by,W*.35,q.length*44*U.fs+20,{r:8}); q.forEach(([k,vv,d],i)=>{ const y=by+30*U.fs+i*44*U.fs; U.txt(g,k,bx+14,y,{col:C.amber,size:14,mono:true,w:600}); U.txt(g,vv,bx+70*U.fs,y,{col:C.white,size:14,mono:true,w:600}); U.txt(g,d,bx+14,y+16*U.fs,{col:C.dim,size:11}); });
      U.txt(g,L(t2('variation 3° E','misvisning 3° Ø')),bx+14,by+q.length*44*U.fs+12,{col:C.dim,size:10.5}); } },
  chip:S=>[['QDM',d3(S.vb+180)+'°'],['QDR',d3(S.vb)+'°'],['QTE',d3(S.vb+VAR)+'°']]},

 {k:'adf',t:t2('NDB and ADF: relative bearing','NDB og ADF: relativ peiling'),
  d:t2('A <em>non-directional beacon</em> transmits the same signal in all directions on LF/MF. The aircraft’s <em>ADF</em> uses a loop and a sense antenna to find where it comes from. On a fixed-card indicator the needle shows the <em>relative bearing</em>, measured clockwise from the nose. Add your magnetic heading to get the QDM.',
       'Et <em>radiofyr</em> (NDB) sender samme signal i alle retninger på LF/MF. Flyets <em>ADF</em> bruker en rammeantenne og en sensantenne for å finne hvor det kommer fra. På et instrument med fast skive viser nålen den <em>relative peilingen</em>, målt med klokka fra nesen. Legg til magnetisk kurs for å få QDM.'),
  fx:t2('QDM = magnetic heading + relative bearing · QDR = QDM ± 180','QDM = magnetisk kurs + relativ peiling · QDR = QDM ± 180'),
  look:t2('Left: the NDB and your aircraft. Right: the ADF needle pointing at the beacon, measured from the nose.','Venstre: NDB-en og flyet ditt. Høyre: ADF-nålen som peker mot fyret, målt fra nesen.'),
  ctl:[{k:'mh',label:t2('Magnetic heading','Magnetisk kurs'),min:1,max:360,step:1,f:v=>d3(v)+'°'},{k:'qdr',label:t2('Your bearing from the NDB (QDR)','Din peiling fra NDB (QDR)'),min:1,max:360,step:1,f:v=>d3(v)+'°'}],
  drag(S,x,y,X){ const v=planGeo(X.W,X.H,X.ph); if(Math.hypot(x-v.cx,y-v.cy)>v.R*1.3) return; S.qdr=Math.round(U.norm(Math.atan2(x-v.cx,v.cy-y)*R2D))||360; },
  draw(g,W,H,S,X){ const v=planGeo(W,H,X.ph), {cx,cy,R}=v, a=X.a; planBg(g,W,H,cx,cy,R); const q=U.norm(S.qdr+180), rb=U.norm(q-S.mh), p=posAt(cx,cy,R,S.qdr,.72);
    station(g,cx,cy,'ndb','NDB',C.violet); U.line(g,p[0],p[1],p[0]+Math.sin(S.mh*D2R)*R*.5,p[1]-Math.cos(S.mh*D2R)*R*.5,'rgba(240,180,64,.7)',1.6,[5,4]);
    U.line(g,p[0],p[1],cx,cy,'rgba(127,198,238,.8)',1.8,null,seg(a,0,.5)); U.plane(g,p[0],p[1],S.mh,15,C.white);
    if(seg(a,.4,.9)>0) U.arcB(g,p[0],p[1],R*.22,S.mh,q,C.blue,2);
    U.pill(g,'RB '+d3(rb)+'°',p[0]+Math.sin((S.mh+U.diff(q,S.mh)/2)*D2R)*R*.3,p[1]-Math.cos((S.mh+U.diff(q,S.mh)/2)*D2R)*R*.3,{al:'center',col:C.blue,size:11.5,mono:true,a:seg(a,.5,1)});
    rbi(g,v.ix,v.iy,v.ir,rb); note(g,W,H,[{s:'MH '+d3(S.mh)+'° + RB '+d3(rb)+'° = QDM '+d3(q)+'°',col:C.white,w:600}],{right:true}); },
  chip:S=>{ const q=U.norm(S.qdr+180); return [['RB',d3(U.norm(q-S.mh))+'°'],['QDM',d3(q)+'°'],['QDR',d3(S.qdr)+'°']]; }},

 {k:'rmi',t:t2('The RMI','RMI'),
  d:t2('The <em>radio magnetic indicator</em> puts the needle on a compass card that turns with your heading, so the needle head reads the <em>QDM</em> directly and its tail the <em>QDR</em>. Turn the aircraft and the card turns, but the needle keeps pointing at the beacon.',
       '<em>Radio magnetic indicator</em> setter nålen på en kompasskive som dreier med kursen, så nålespissen viser <em>QDM</em> direkte og halen <em>QDR</em>. Drei flyet, så dreier skiven, men nålen fortsetter å peke mot fyret.'),
  fx:t2('RMI head = QDM · RMI tail = QDR · fixed-card ADF needs MH + RB','RMI-spiss = QDM · RMI-hale = QDR · fast skive krever MK + RP'),
  look:t2('The same situation on a fixed-card ADF and on an RMI. Change the heading: the ADF needle moves, the RMI needle stays on the QDM.','Samme situasjon på en ADF med fast skive og på en RMI. Endre kursen: ADF-nålen flytter seg, RMI-nålen blir stående på QDM.'),
  ctl:[{k:'mh',label:t2('Magnetic heading','Magnetisk kurs'),min:1,max:360,step:1,f:v=>d3(v)+'°'},{k:'qdr',label:t2('Your bearing from the NDB (QDR)','Din peiling fra NDB (QDR)'),min:1,max:360,step:1,f:v=>d3(v)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, q=U.norm(S.qdr+180), rb=U.norm(q-S.mh); const r=Math.min(W*(ph?.3:.17),H*(ph?.2:.3));
    const p1=ph?[W*.5,H*.26]:[W*.28,H*.47], p2=ph?[W*.5,H*.7]:[W*.72,H*.47];
    rbi(g,p1[0],p1[1],r,rb,{label:L(t2('ADF (fixed card) · RB ','ADF (fast skive) · RP '))+d3(rb)}); rmi(g,p2[0],p2[1],r,S.mh,q);
    U.pill(g,'QDM '+d3(q)+'°',p2[0]+r*1.15,p2[1]-r*.8,{col:C.green,size:12,mono:true,fit:W}); U.pill(g,'QDR '+d3(S.qdr)+'°',p2[0]+r*1.15,p2[1]+r*.8,{col:'rgba(113,204,147,.8)',size:11,mono:true,fit:W}); },
  chip:S=>{ const q=U.norm(S.qdr+180); return [['MH',d3(S.mh)+'°'],['QDM',d3(q)+'°'],['RB',d3(U.norm(q-S.mh))+'°']]; }},

 {k:'ndberr',t:t2('NDB errors','Feil på NDB'),
  d:t2('LF/MF signals are bent and disturbed: <em>night effect</em> (sky waves around dusk and dawn make the needle wander), <em>coastal refraction</em> (the wave bends crossing a coastline at a shallow angle), <em>mountain effect</em> (reflections) and <em>thunderstorms</em> (the needle swings towards the lightning). There is no failure flag, so keep listening to the ident.',
       'LF/MF-signaler bøyes og forstyrres: <em>natteffekt</em> (romsbølger rundt skumring og daggry gjør at nålen vandrer), <em>kystrefraksjon</em> (bølgen bøyes når den krysser en kystlinje med liten vinkel), <em>fjelleffekt</em> (refleksjoner) og <em>tordenvær</em> (nålen svinger mot lynet). Det finnes ikke noe feilflagg, så lytt på identen hele tiden.'),
  fx:t2('coastal refraction is least when the signal crosses the coast at 90° · no warning flag on an ADF','kystrefraksjon er minst når signalet krysser kysten på 90° · ADF har ikke feilflagg'),
  look:t2('The beacon, your aircraft and the signal path (blue). Dashed: where the needle wrongly points. The ADF on the right shows the error live.','Fyret, flyet ditt og signalbanen (blå). Stiplet: dit nålen feilaktig peker. ADF-en til høyre viser feilen direkte.'),
  seg:[{k:'err',label:t2('Error','Feil'),items:[['coast',t2('Coastal','Kyst')],['night',t2('Night','Natt')],['mtn',t2('Mountain','Fjell')],['cb',t2('Thunderstorm','Tordenvær')]]}],
  draw(g,W,H,S,X){ const ph=X.ph, a=X.a, tm=red()?0:X.tm; bg(g,W,H); const v=planGeo(W,H,ph); const nb=[v.cx-v.R*.7,v.cy+v.R*.35], ac=[v.cx+v.R*.7,v.cy-v.R*.4];
    let errDeg=0, path=[nb,ac];
    if(S.err==='coast'){ g.fillStyle='#1b2a20'; g.beginPath(); g.moveTo(0,0); g.lineTo(v.cx-v.R*.1,0); g.lineTo(v.cx+v.R*.15,H); g.lineTo(0,H); g.closePath(); g.fill(); g.fillStyle='#102231'; g.beginPath(); g.moveTo(v.cx-v.R*.1,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(v.cx+v.R*.15,H); g.closePath(); g.fill();
      U.txt(g,L(t2('land','land')),12,H-14,{col:C.dim,size:11}); U.txt(g,L(t2('sea','sjø')),W*.58,H-14,{col:C.blue,size:11});
      const t=.52, mid=[nb[0]+(ac[0]-nb[0])*t,nb[1]+(ac[1]-nb[1])*t-v.R*.18]; path=[nb,mid,ac]; errDeg=7; }
    else if(S.err==='night'){ g.fillStyle='rgba(4,6,10,.55)'; g.fillRect(0,0,W,H); errDeg=12*Math.sin(tm*1.7)+5*Math.sin(tm*4.1);
      const top=[(nb[0]+ac[0])/2,v.cy-v.R*1.15]; U.poly(g,[nb,top,ac],C.amber,1.6,[5,5]); U.pill(g,L(t2('sky wave','romsbølge')),top[0],top[1]+14,{al:'center',col:C.amber,size:11}); }
    else if(S.err==='mtn'){ const mx=(nb[0]+ac[0])/2, my=(nb[1]+ac[1])/2+v.R*.35; g.fillStyle='#2a3238'; g.beginPath(); g.moveTo(mx-v.R*.5,my+30); g.lineTo(mx-v.R*.15,my-v.R*.3); g.lineTo(mx+v.R*.1,my-v.R*.1); g.lineTo(mx+v.R*.4,my-v.R*.35); g.lineTo(mx+v.R*.7,my+30); g.closePath(); g.fill();
      U.poly(g,[nb,[mx+v.R*.1,my-v.R*.12],ac],'rgba(127,198,238,.5)',1.6,[4,4]); errDeg=6*Math.sin(tm*2.3)+3*Math.sin(tm*5.7); }
    else { const cb=[v.cx+v.R*.2,v.cy+v.R*.55]; const gr=g.createRadialGradient(cb[0],cb[1],4,cb[0],cb[1],v.R*.35); gr.addColorStop(0,'rgba(236,90,71,.6)'); gr.addColorStop(1,'rgba(236,90,71,0)'); g.fillStyle=gr; g.beginPath(); g.arc(cb[0],cb[1],v.R*.35,0,7); g.fill();
      U.txt(g,'CB',cb[0],cb[1]+4,{al:'center',col:C.red,size:13,w:700}); if(!red()&&(tm*3%1)<.12){ U.poly(g,[[cb[0]-6,cb[1]-20],[cb[0]+4,cb[1]-4],[cb[0]-4,cb[1]+2],[cb[0]+8,cb[1]+22]],'#ffe9a8',2); }
      const real=Math.atan2(nb[0]-ac[0],ac[1]-nb[1])*R2D, tocb=Math.atan2(cb[0]-ac[0],ac[1]-cb[1])*R2D; errDeg=U.diff(tocb,real)*(.55+.4*Math.sin(tm*2)); }
    U.poly(g,path,C.blue,2.4,null,false); station(g,nb[0],nb[1],'ndb','NDB',C.violet);
    const hdg=Math.atan2(ac[0]-nb[0],nb[1]-ac[1])*R2D; U.plane(g,ac[0],ac[1],hdg,13,C.white);
    const last=path[path.length-2], appBrg=Math.atan2(last[0]-ac[0],ac[1]-last[1])*R2D, trueBrg=Math.atan2(nb[0]-ac[0],ac[1]-nb[1])*R2D, shown=(S.err==='coast'?appBrg:trueBrg+errDeg);
    const Lr=v.R*1.2; U.line(g,ac[0],ac[1],ac[0]+Math.sin(shown*D2R)*Lr,ac[1]-Math.cos(shown*D2R)*Lr,'rgba(240,180,64,.85)',1.6,[6,4],seg(a,.3,.8));
    if(S.err==='coast') U.pill(g,L(t2('needle points here','nålen peker hit')),ac[0]+Math.sin(shown*D2R)*Lr*.8,ac[1]-Math.cos(shown*D2R)*Lr*.8-14,{al:'center',col:C.amber,size:11,fit:W});
    rbi(g,v.ix,v.iy,v.ir*.9,U.norm(shown-hdg),{label:L(t2('ADF','ADF'))+' · '+(Math.abs(U.diff(shown,trueBrg))<.5?'0°':nf(Math.abs(U.diff(shown,trueBrg)),0)+'° '+L(t2('error','feil')))}); },
  chip:S=>[[t2('Error type','Feiltype'),L({coast:t2('coastal refraction','kystrefraksjon'),night:t2('night effect','natteffekt'),mtn:t2('mountain effect','fjelleffekt'),cb:t2('thunderstorm','tordenvær')}[S.err])],[t2('Failure flag','Feilflagg'),L(t2('none: check the ident','ingen: sjekk identen'))]]}
 ]};

/* =====================================================================================
   CHAPTER 3 · VOR
   ===================================================================================== */
const ch3={k:'vor',t:t2('VOR','VOR'),d:t2('How the bearing is coded, radials and the CDI, and the limits of the system.','Hvordan peilingen kodes, radialer og CDI, og begrensningene i systemet.'),
 S:{rad:60,obs:90,vh:10000},
 steps:[
 {k:'phase',t:t2('How a VOR codes the bearing','Hvordan en VOR koder peilingen'),
  d:t2('A VOR on VHF sends two 30 Hz signals. The <em>reference</em> signal has the same phase in every direction; the <em>variable</em> signal’s phase changes with the direction from the station. The receiver measures the phase difference, and that difference is your magnetic bearing from the station: the <em>radial</em>.',
       'En VOR på VHF sender to signaler på 30 Hz. <em>Referansesignalet</em> har samme fase i alle retninger; <em>det variable</em> signalets fase endrer seg med retningen fra stasjonen. Mottakeren måler faseforskjellen, og den forskjellen er din magnetiske peiling fra stasjonen: <em>radialen</em>.'),
  fx:t2('phase difference = radial = magnetic bearing from the station · 108.00–117.95 MHz','faseforskjell = radial = magnetisk peiling fra stasjonen · 108,00–117,95 MHz'),
  look:t2('Left: the station and your aircraft on a radial (drag it). Right: the reference (green) and variable (blue) signals, shifted by the radial.','Venstre: stasjonen og flyet ditt på en radial (dra det). Høyre: referansesignalet (grønt) og det variable (blått), forskjøvet med radialen.'),
  ctl:[{k:'rad',label:t2('Your radial','Din radial'),min:1,max:360,step:1,f:v=>d3(v)}],
  drag(S,x,y,X){ const v=planGeo(X.W,X.H,X.ph); S.rad=Math.round(U.norm(Math.atan2(x-v.cx,v.cy-y)*R2D))||360; },
  draw(g,W,H,S,X){ const ph=X.ph, v=planGeo(W,H,ph), {cx,cy,R}=v, a=X.a; planBg(g,W,H,cx,cy,R);
    for(let r=0;r<360;r+=30){ const p=posAt(cx,cy,R,r,1); U.line(g,cx,cy,p[0],p[1],'rgba(185,163,242,.18)',1); U.txt(g,d3(r),cx+Math.sin(r*D2R)*R*1.1,cy-Math.cos(r*D2R)*R*1.1+4,{al:'center',col:C.dim,size:9.5,mono:true}); }
    const p=posAt(cx,cy,R,S.rad,.8); U.line(g,cx,cy,p[0],p[1],C.blue,2.6); station(g,cx,cy,'vor','',C.violet); U.plane(g,p[0],p[1],S.rad,13,C.white);
    U.pill(g,L(t2('radial ','radial '))+d3(S.rad),p[0]+12,p[1]-14,{col:C.blue,size:11.5,mono:true,fit:W});
    /* the two signals */
    const x0=ph?16:W*.6, x1=ph?W-16:W*.96, y1=ph?H*.68:H*.36, y2=ph?H*.86:H*.62, A=ph?H*.06:H*.08, lam=(x1-x0)/1.6, tm=red()?0:X.tm*1.2;
    U.txt(g,L(t2('reference 30 Hz','referanse 30 Hz')),x0,y1-A-10,{col:C.green,size:11}); U.txt(g,L(t2('variable 30 Hz','variabel 30 Hz')),x0,y2-A-10,{col:C.blue,size:11});
    U.wave(g,x0,x1,y1,A,lam,tm*2*Math.PI*.3,C.green,2.2); U.wave(g,x0,x1,y2,A,lam,tm*2*Math.PI*.3+S.rad*D2R*seg(a,.2,.9),C.blue,2.2);
    /* phase marker: a crest of each */
    const crest=(ph0)=>{ let x=x0+((ph0/(2*Math.PI)+.25)%1+1)%1*lam; return x; };
    const xr=crest(tm*2*Math.PI*.3), xv=crest(tm*2*Math.PI*.3+S.rad*D2R*seg(a,.2,.9)); U.line(g,xr,y1-A,xr,y2+A,'rgba(113,204,147,.6)',1,[3,3]); U.line(g,xv,y2-A,xv,y2+A,'rgba(127,198,238,.7)',1,[3,3]);
    U.pill(g,'Δφ = '+d3(S.rad)+'°',(x0+x1)/2,(y1+y2)/2,{al:'center',col:C.white,size:12,mono:true}); },
  chip:S=>[[t2('Radial','Radial'),d3(S.rad)],[t2('Phase difference','Faseforskjell'),d3(S.rad)+'°'],['QDM',d3(S.rad+180)+'°']]},

 {k:'cdi',t:t2('Radials, OBS and CDI','Radialer, OBS og CDI'),
  d:t2('Set a course with the <em>OBS</em>. The <em>CDI</em> needle shows how far that course line is from you, 2° per dot and full scale at 10°, and the <em>TO/FROM</em> flag shows whether the course takes you towards or away from the station. It depends only on where you are, not on your heading: fly roughly the course you set and the needle points towards the line.',
       'Sett en kurs med <em>OBS</em>. <em>CDI</em>-nålen viser hvor langt kurslinjen er fra deg, 2° per prikk og fullt utslag ved 10°, og <em>TO/FROM</em>-flagget viser om kursen fører deg mot eller fra stasjonen. Den avhenger bare av hvor du er, ikke av kursen du flyr: fly omtrent kursen du har satt, så peker nålen mot linjen.'),
  fx:t2('1 dot = 2° · full scale = 10° · abeam the station the flag shows OFF','1 prikk = 2° · fullt utslag = 10° · tvers av stasjonen viser flagget OFF'),
  look:t2('Dashed: the selected course through the station. Blue: your radial. Right: the CDI with the needle and the TO/FROM flag. Drag the aircraft.','Stiplet: valgt kurs gjennom stasjonen. Blått: din radial. Høyre: CDI med nålen og TO/FROM-flagget. Dra flyet.'),
  ctl:[{k:'obs',label:t2('OBS course','OBS-kurs'),min:1,max:360,step:1,f:v=>d3(v)},{k:'rad',label:t2('Your radial','Din radial'),min:1,max:360,step:1,f:v=>d3(v)}],
  drag(S,x,y,X){ const v=planGeo(X.W,X.H,X.ph); S.rad=Math.round(U.norm(Math.atan2(x-v.cx,v.cy-y)*R2D))||360; },
  draw(g,W,H,S,X){ const ph=X.ph, v=planGeo(W,H,ph), {cx,cy,R}=v, a=X.a; planBg(g,W,H,cx,cy,R); const c=RN.cdi(S.obs,S.rad);
    /* TO and FROM halves */
    g.save(); g.globalAlpha=.08; g.fillStyle=C.green; g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,R,(S.obs-180)*D2R,(S.obs)*D2R); g.closePath(); g.fill(); g.restore();
    const e1=posAt(cx,cy,R,S.obs,1.15), e2=posAt(cx,cy,R,S.obs+180,1.15); U.line(g,e2[0],e2[1],e1[0],e1[1],'rgba(240,180,64,.85)',2,[8,6]); U.arrow(g,cx,cy,posAt(cx,cy,R,S.obs,.5)[0],posAt(cx,cy,R,S.obs,.5)[1],C.amber,{lw:2,head:9});
    U.txt(g,'FROM',posAt(cx,cy,R,S.obs,.62)[0]+8,posAt(cx,cy,R,S.obs,.62)[1],{col:'rgba(113,204,147,.9)',size:10.5,mono:true}); U.txt(g,'TO',posAt(cx,cy,R,S.obs+180,.62)[0]+8,posAt(cx,cy,R,S.obs+180,.62)[1],{col:'rgba(127,198,238,.9)',size:10.5,mono:true});
    const p=posAt(cx,cy,R,S.rad,.8); U.line(g,cx,cy,p[0],p[1],C.blue,2,null,seg(a,0,.4)); station(g,cx,cy,'vor','',C.violet); U.plane(g,p[0],p[1],c.from?S.obs:S.obs,13,C.white);
    cdiG(g,v.ix,v.iy,v.ir,S.obs,c.dots,c.flag);
    const side=c.flag==='OFF'?'':c.dev>0?L(t2('fly right','fly til høyre')):c.dev<0?L(t2('fly left','fly til venstre')):L(t2('on course','på kurs'));
    U.pill(g,side,v.ix,v.iy+v.ir*1.5,{al:'center',col:C.white,size:11.5}); },
  chip:S=>{ const c=RN.cdi(S.obs,S.rad); return [[t2('Radial','Radial'),d3(S.rad)],[t2('Deviation','Avvik'),c.flag==='OFF'?'–':nf(Math.abs(c.dev),0)+'° '+(c.dev>=0?'R':'L')],['TO/FROM',c.flag]]; }},

 {k:'vorlim',t:t2('VOR range, accuracy and the cone of confusion','VOR: rekkevidde, nøyaktighet og forvirringskjeglen'),
  d:t2('The VOR is line of sight, so its range grows with height. The bearing is good to about <em>±5°</em> in total; a <em>Doppler VOR</em> cuts the site errors from nearby buildings and terrain. Right over the station the signal is lost in the <em>cone of confusion</em>: the needle swings and the flag shows OFF until you are through it.',
       'VOR er siktlinje, så rekkevidden øker med høyden. Peilingen er god til omtrent <em>±5°</em> totalt; en <em>doppler-VOR</em> reduserer stedsfeil fra bygninger og terreng i nærheten. Rett over stasjonen forsvinner signalet i <em>forvirringskjeglen</em>: nålen svinger og flagget viser OFF til du er gjennom den.'),
  fx:t2('range ≈ 1.23 × √h · cone radius ≈ height (NM) × tan(about 45°)','rekkevidde ≈ 1,23 × √h · kjeglens radius ≈ høyde (NM) × tan(omtrent 45°)'),
  look:t2('A side view: the station, the cone above it, and an aircraft flying overhead. The flag goes OFF inside the cone.','Sett fra siden: stasjonen, kjeglen over den, og et fly som passerer over. Flagget går til OFF inne i kjeglen.'),
  ctl:[{k:'vh',label:t2('Height','Høyde'),min:2000,max:40000,step:1000,f:v=>nf(v,0)+' ft'}],
  draw(g,W,H,S,X){ const ph=X.ph, a=X.a; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#132235'); sky.addColorStop(1,'#1b2c3e'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const gy=H*.84, sx=W*.5, hk=(H*.68)/40000, y=gy-S.vh*hk; g.fillStyle='#16241c'; g.fillRect(0,gy,W,H-gy); station(g,sx,gy-6,'vor','',C.violet);
    const cr=S.vh*hk*Math.tan(45*D2R); g.save(); g.globalAlpha=.22*seg(a,0,.5); g.fillStyle=C.red; g.beginPath(); g.moveTo(sx,gy-6); g.lineTo(sx-H*.6,gy-6-H*.6); g.lineTo(sx+H*.6,gy-6-H*.6); g.closePath(); g.fill(); g.restore();
    U.line(g,sx,gy-6,sx-H*.6,gy-6-H*.6,'rgba(236,90,71,.6)',1.2,[4,4]); U.line(g,sx,gy-6,sx+H*.6,gy-6-H*.6,'rgba(236,90,71,.6)',1.2,[4,4]);
    U.txt(g,L(t2('cone of confusion','forvirringskjegle')),sx,gy-H*.5,{al:'center',col:C.red,size:12,w:600});
    U.line(g,0,y,W,y,'rgba(244,247,249,.25)',1,[3,4]);
    const t=red()?.45:((X.tm/9)%1), px=W*.05+t*W*.9; U.plane(g,px,y,90,12,C.white);
    const inC=Math.abs(px-sx)<cr; U.pill(g,inC?'OFF':(px<sx?'TO':'FROM'),px,y-22,{al:'center',col:inC?C.red:C.white,size:11,mono:true,bg:inC?'rgba(80,18,14,.9)':undefined});
    U.arrow(g,sx-cr,y+16,sx+cr,y+16,C.amber,{lw:1.4,head:6,both:true}); U.pill(g,nf(2*cr/hk/6076,1)+' NM',sx,y+30,{al:'center',col:C.amber,size:11,mono:true});
    note(g,W,H,[{s:L(t2('range at ','rekkevidde i '))+nf(S.vh,0)+' ft ≈ '+nf(RN.los(S.vh,0),0)+' NM'},{s:L(t2('accuracy ≈ ±5°  →  ','nøyaktighet ≈ ±5°  →  '))+'±'+nf(Math.tan(5*D2R)*60,1)+' NM '+L(t2('at 60 NM','på 60 NM')),col:C.dim}]); },
  chip:S=>[[t2('LOS range','Rekkevidde'),nf(RN.los(S.vh,0),0)+' NM'],[t2('Cone width','Kjeglens bredde'),nf(2*RN.cone(S.vh,45),1)+' NM']]}
 ]};

/* =====================================================================================
   CHAPTER 4 · DME
   ===================================================================================== */
const ch4={k:'dme',t:t2('DME','DME'),d:t2('How distance is timed, slant range, and how the system is used.','Hvordan avstand tidsmåles, skrå avstand, og hvordan systemet brukes.'),
 S:{dd:20,dg:10,dh:20000,nac:60},
 steps:[
 {k:'pulse',t:t2('Timing the echo','Å tidsmåle svaret'),
  d:t2('The aircraft sends pairs of pulses on UHF. The ground station waits a fixed <em>50 µs</em> and replies on a frequency 63 MHz away. The receiver times the round trip, takes off the 50 µs, and every <em>12.36 µs</em> left over is one nautical mile of range. Groundspeed and time to the station come from how fast the range changes.',
       'Flyet sender pulspar på UHF. Bakkestasjonen venter fast <em>50 µs</em> og svarer på en frekvens 63 MHz unna. Mottakeren måler tiden fram og tilbake, trekker fra 50 µs, og hver <em>12,36 µs</em> som er igjen er én nautisk mil. Groundspeed og tid til stasjonen kommer fra hvor fort avstanden endrer seg.'),
  fx:t2('range (NM) = (time − 50 µs) ÷ 12.36 µs · 962–1213 MHz','avstand (NM) = (tid − 50 µs) ÷ 12,36 µs · 962–1213 MHz'),
  look:t2('A pulse pair going out to the station, the 50 µs wait, and the reply coming back, with the clock running.','Et pulspar som går ut til stasjonen, ventetiden på 50 µs, og svaret som kommer tilbake, med klokka som går.'),
  ctl:[{k:'dd',label:t2('Range to the station','Avstand til stasjonen'),min:1,max:200,step:1,f:v=>v+' NM'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph; const x0=W*.1, x1=W*.88, y=H*.42; const tot=RN.dmeUs(S.dd), oneWay=S.dd*RN.usPerNM/2;
    U.line(g,x0,y,x1,y,'rgba(255,255,255,.12)',1,[4,6]); U.plane(g,x0,y,90,15,C.white); station(g,x1,y,'dme','DME',C.violet);
    const period=tot*1.25, t=red()?oneWay+50+oneWay*.5:((X.tm*60)%period); /* slow-motion clock: 60 µs per second shown */
    let px=null, phase='';
    if(t<oneWay){ px=x0+(x1-x0)*t/oneWay; phase=L(t2('interrogation going out','spørring på vei ut')); }
    else if(t<oneWay+50){ phase=L(t2('station waits 50 µs','stasjonen venter 50 µs')); const k=(t-oneWay)/50; g.save(); g.strokeStyle=C.amber; g.lineWidth=3; g.beginPath(); g.arc(x1,y,22,-Math.PI/2,-Math.PI/2+k*2*Math.PI); g.stroke(); g.restore(); }
    else if(t<tot){ px=x1-(x1-x0)*(t-oneWay-50)/oneWay; phase=L(t2('reply coming back','svaret kommer tilbake')); }
    else phase=L(t2('range found','avstand funnet'));
    if(px!=null){ const col=t<oneWay?C.blue:C.green; [0,10].forEach(o=>{ U.rr(g,px-3+(t<oneWay?-o:o),y-12,5,24,2); g.fillStyle=col; g.fill(); }); }
    U.pill(g,phase,W*.5,y-44,{al:'center',col:C.white,size:12});
    const bx=W*.1, by=H*.66, bw=W*.78; U.rr(g,bx,by,bw,16,4); g.fillStyle='rgba(255,255,255,.07)'; g.fill();
    const w1=oneWay/tot*bw, w2=50/tot*bw; [[0,w1,C.blue],[w1,w2,C.amber],[w1+w2,w1,C.green]].forEach(([x,w,c])=>{ U.rr(g,bx+x,by,w,16,3); g.fillStyle=c; g.globalAlpha=.75; g.fill(); g.globalAlpha=1; });
    U.line(g,bx+Math.min(t,tot)/tot*bw,by-6,bx+Math.min(t,tot)/tot*bw,by+22,C.white,2);
    U.txt(g,nf(Math.min(t,tot),0)+' µs',bx+bw,by+40,{al:'right',col:C.white,size:13,mono:true});
    U.txt(g,'out '+nf(oneWay,0)+' µs · wait 50 µs · back '+nf(oneWay,0)+' µs',bx,by+40,{col:C.dim,size:11,mono:true});
    if(!ph) note(g,W,H,[{s:'('+nf(tot,1)+' − 50) ÷ 12.36 = '+nf(S.dd,1)+' NM',col:C.green,w:600}],{right:true}); },
  chip:S=>[[t2('Round trip','Tur-retur'),nf(RN.dmeUs(S.dd),1)+' µs'],[t2('Range','Avstand'),S.dd+' NM']]},

 {k:'slant',t:t2('Slant range','Skrå avstand'),
  d:t2('DME measures the straight line from the aircraft to the station, the <em>slant range</em>, not the distance over the ground. The difference is large only when you are high and close: overhead at 6000 ft the DME reads about 1 NM. When the range in NM is more than the height in thousands of feet, the error is small.',
       'DME måler den rette linjen fra flyet til stasjonen, den <em>skrå avstanden</em>, ikke avstanden over bakken. Forskjellen er stor bare når du er høyt og nær: rett over stasjonen i 6000 ft viser DME omtrent 1 NM. Når avstanden i NM er større enn høyden i tusen fot, er feilen liten.'),
  fx:t2('ground² = slant² − height² (height in NM = ft ÷ 6076)','bakke² = skrå² − høyde² (høyde i NM = ft ÷ 6076)'),
  look:t2('A side view: the slant range the DME reads (blue), the real ground distance (green) and your height (amber).','Sett fra siden: skrå avstand som DME viser (blå), den virkelige bakkeavstanden (grønn) og høyden din (gul).'),
  ctl:[{k:'dg',label:t2('Ground distance','Bakkeavstand'),min:0,max:40,step:.5,f:v=>nf(v,1)+' NM'},{k:'dh',label:t2('Height','Høyde'),min:1000,max:40000,step:500,f:v=>nf(v,0)+' ft'}],
  draw(g,W,H,S,X){ const a=X.a; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#132235'); sky.addColorStop(1,'#1b2c3e'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const hNM=S.dh/6076.12, sl=Math.hypot(S.dg,hNM), gy=H*.82, x0=W*.12, scale=Math.min((W*.74)/Math.max(S.dg,1),(H*.66)/Math.max(hNM,.5)), sx=x0, ax=x0+S.dg*scale, ay=gy-hNM*scale;
    g.fillStyle='#16241c'; g.fillRect(0,gy,W,H-gy); station(g,sx,gy-4,'dme','DME',C.violet);
    U.line(g,sx,gy,ax,gy,C.green,3,null,seg(a,0,.4)); U.line(g,ax,gy,ax,ay,C.amber,2.4,[5,4],seg(a,.2,.6)); U.line(g,sx,gy-4,sx+(ax-sx)*seg(a,.4,1),gy-4+(ay-gy+4)*seg(a,.4,1),C.blue,3);
    U.plane(g,ax,ay,90,13,C.white);
    U.pill(g,L(t2('ground ','bakke '))+nf(S.dg,1)+' NM',(sx+ax)/2,gy+18,{al:'center',col:C.green,size:11.5,mono:true});
    U.pill(g,nf(S.dh,0)+' ft = '+nf(hNM,2)+' NM',ax+10,(gy+ay)/2,{col:C.amber,size:11.5,mono:true,fit:W});
    U.pill(g,'DME '+nf(sl,1)+' NM',(sx+ax)/2-16,(gy+ay)/2-16,{al:'right',col:C.blue,size:12.5,mono:true});
    U.txt(g,L(t2('drawn to the same scale both ways','tegnet i samme målestokk begge veier')),W-10,H-10,{al:'right',col:C.dim,size:10.5}); },
  chip:S=>{ const h=S.dh/6076.12, sl=Math.hypot(S.dg,h); return [[t2('DME reads','DME viser'),nf(sl,1)+' NM'],[t2('Ground','Bakke'),nf(S.dg,1)+' NM'],[t2('Error','Feil'),nf(sl-S.dg,2)+' NM']]; }},

 {k:'dmeuse',t:t2('Pairing, accuracy and capacity','Paring, nøyaktighet og kapasitet'),
  d:t2('DME is usually co-located with a VOR or ILS and <em>paired</em> with it: tuning the VHF frequency selects the DME channel too. Its ident is heard about once for every three of the VOR’s. A standard DME is accurate to about <em>±0.25 NM + 1.25 %</em> of the range, and a ground station can serve about <em>100 aircraft</em>; beyond that it answers the strongest interrogations.',
       'DME står vanligvis sammen med en VOR eller ILS og er <em>paret</em> med den: velger du VHF-frekvensen, velges DME-kanalen også. Identen høres omtrent én gang for hver tredje VOR-ident. En standard DME er nøyaktig til omtrent <em>±0,25 NM + 1,25 %</em> av avstanden, og en bakkestasjon kan betjene omtrent <em>100 fly</em>; flere enn det, og den svarer de sterkeste spørringene.'),
  fx:t2('accuracy ≈ ±(0.25 NM + 1.25 % of range) · about 100 aircraft per station','nøyaktighet ≈ ±(0,25 NM + 1,25 % av avstanden) · omtrent 100 fly per stasjon'),
  look:t2('Aircraft round a DME station. Each green line is an aircraft being answered; red ones beyond the capacity (the furthest, weakest) are not.','Fly rundt en DME-stasjon. Hver grønne linje er et fly som får svar; røde fly over kapasiteten (de lengste, svakeste) får ikke.'),
  ctl:[{k:'nac',label:t2('Aircraft interrogating','Fly som spør'),min:10,max:160,step:5,f:v=>v},{k:'dd',label:t2('Your range','Din avstand'),min:1,max:200,step:1,f:v=>v+' NM'}],
  draw(g,W,H,S,X){ bg(g,W,H); const cx=W*.5, cy=H*.5, R=Math.min(W,H)*.44; for(let r=R/4;r<=R;r+=R/4) U.dot(g,cx,cy,r,null,'rgba(214,226,236,.08)',1);
    let s=11; const rnd=()=>{ s=(s*9301+49297)%233280; return s/233280; }; const acs=[]; for(let i=0;i<S.nac;i++){ const d=Math.sqrt(rnd()), b=rnd()*360; acs.push([d,b]); } acs.sort((p,q)=>p[0]-q[0]);
    acs.forEach(([d,b],i)=>{ const x=cx+Math.sin(b*D2R)*R*d, y=cy-Math.cos(b*D2R)*R*d, ok=i<100; U.line(g,cx,cy,x,y,ok?'rgba(113,204,147,.25)':'rgba(236,90,71,.35)',1); U.dot(g,x,y,2.6,ok?C.green:C.red); });
    station(g,cx,cy,'vordme','',C.violet);
    const acc=0.25+0.0125*S.dd; note(g,W,H,[{s:nf(Math.min(100,S.nac),0)+' '+L(t2('answered','får svar'))+(S.nac>100?' · '+(S.nac-100)+' '+L(t2('not answered','uten svar')):''),col:S.nac>100?C.red:C.green,w:600},{s:L(t2('accuracy at ','nøyaktighet på '))+S.dd+' NM: ±'+nf(acc,2)+' NM'}]); },
  chip:S=>[[t2('Accuracy','Nøyaktighet'),'±'+nf(0.25+0.0125*S.dd,2)+' NM'],[t2('Answered','Får svar'),Math.min(100,S.nac)+' / '+S.nac,S.nac>100?'r':'g']]}
 ]};

/* =====================================================================================
   CHAPTER 5 · ILS
   ===================================================================================== */
const ch5={k:'ils',t:t2('ILS','ILS'),d:t2('The localiser, the glide path, the marker beacons and the categories of approach.','Localiseren, glidebanen, markørfyrene og innflygingskategoriene.'),
 S:{la:1.2,ld:8,ga:3.4,gd:5},
 steps:[
 {k:'loc',t:t2('The localiser','Localiseren'),
  d:t2('From an antenna beyond the far end of the runway, the localiser sends two overlapping lobes on VHF: <em>90 Hz</em> on the left of the centreline as you approach, <em>150 Hz</em> on the right. Where they are equal you are on the centreline. Full scale is about <em>2.5°</em> each side, four times as sensitive as a VOR. It covers ±10° out to 25 NM and ±35° out to 17 NM.',
       'Fra en antenne bortenfor enden av rullebanen sender localiseren to overlappende lober på VHF: <em>90 Hz</em> til venstre for senterlinjen når du flyr inn, <em>150 Hz</em> til høyre. Der de er like sterke, er du på senterlinjen. Fullt utslag er omtrent <em>2,5°</em> til hver side, fire ganger så følsomt som en VOR. Dekningen er ±10° ut til 25 NM og ±35° ut til 17 NM.'),
  fx:t2('108.10–111.95 MHz, odd tenths · full scale ≈ ±2.5° · 0.155 DDM','108,10–111,95 MHz, odde tideler · fullt utslag ≈ ±2,5° · 0,155 DDM'),
  look:t2('Plan view: the two lobes, the coverage, and your aircraft. The indicator on the right shows which way to fly.','Sett ovenfra: de to lobene, dekningen, og flyet ditt. Instrumentet til høyre viser hvilken vei du skal fly.'),
  ctl:[{k:'la',label:t2('Off the centreline (+ right)','Fra senterlinjen (+ høyre)'),min:-5,max:5,step:.1,f:v=>nf(Math.abs(v),1)+'° '+(v>=0?L(t2('right','høyre')):L(t2('left','venstre')))},{k:'ld',label:t2('Distance from the runway','Avstand fra rullebanen'),min:1,max:25,step:.5,f:v=>nf(v,1)+' NM'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const ant=[ph?W*.9:W*.62,H*(ph?.34:.5)], len=ph?W*.82:W*.56, nmPx=len/25;
    /* coverage */
    g.save(); g.globalAlpha=.06; g.fillStyle=C.white; g.beginPath(); g.moveTo(ant[0],ant[1]); g.lineTo(ant[0]-Math.cos(10*D2R)*len,ant[1]-Math.sin(10*D2R)*len); g.lineTo(ant[0]-Math.cos(10*D2R)*len,ant[1]+Math.sin(10*D2R)*len); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(ant[0],ant[1]); const l2=17*nmPx; g.lineTo(ant[0]-Math.cos(35*D2R)*l2,ant[1]-Math.sin(35*D2R)*l2); g.lineTo(ant[0]-Math.cos(35*D2R)*l2,ant[1]+Math.sin(35*D2R)*l2); g.closePath(); g.fill(); g.restore();
    U.txt(g,'25 NM ±10°',ant[0]-len+4,ant[1]-Math.sin(10*D2R)*len-6,{col:C.dim,size:10.5}); U.txt(g,'17 NM ±35°',ant[0]-Math.cos(35*D2R)*l2,ant[1]-Math.sin(35*D2R)*l2-6,{col:C.dim,size:10.5});
    /* lobes: 90 Hz above (left of the approach), 150 Hz below */
    const lobe=(sgn,col)=>{ g.save(); g.globalAlpha=.34*seg(a,0,.6); g.fillStyle=col; g.beginPath(); g.moveTo(ant[0],ant[1]); for(let ph2=0;ph2<=12;ph2+=.5){ const r=len*.95*Math.pow(Math.sin(Math.PI*ph2/12),.6); const ang=sgn*ph2*D2R; g.lineTo(ant[0]-Math.cos(ang)*r,ant[1]+Math.sin(ang)*r); } g.closePath(); g.fill(); g.restore(); };
    lobe(-1,C.blue); lobe(1,C.amber);
    U.txt(g,'90 Hz',ant[0]-len*.55,ant[1]-len*.07,{col:C.blue,size:12,w:700}); U.txt(g,'150 Hz',ant[0]-len*.55,ant[1]+len*.09,{col:C.amber,size:12,w:700});
    U.line(g,ant[0],ant[1],ant[0]-len,ant[1],'rgba(244,247,249,.6)',1.2,[6,5]);
    /* runway before the antenna */
    const rl=Math.max(14,1.6*nmPx); U.rr(g,ant[0]-rl-6,ant[1]-3,rl,6,1); g.fillStyle='#4a535b'; g.fill(); U.dot(g,ant[0],ant[1],3.5,C.violet);
    const ap=[ant[0]-S.ld*nmPx*Math.cos(S.la*D2R),ant[1]+S.ld*nmPx*Math.sin(S.la*D2R)]; U.plane(g,ap[0],ap[1],90,12,C.white);
    const dots=clamp(-S.la/0.5,-5,5); const ir=ph?Math.min(W*.18,H*.12):Math.min(W*.12,H*.22); const ix=ph?W*.5:W*.86, iy=ph?H*.78:H*.5;
    cdiG(g,ix,iy,ir,90,dots,'TO',{label:'LOC',ils:true}); U.pill(g,Math.abs(S.la)<.05?L(t2('on the centreline','på senterlinjen')):S.la>0?L(t2('fly left','fly til venstre')):L(t2('fly right','fly til høyre')),ix,iy+ir*1.55,{al:'center',col:C.white,size:11.5}); },
  chip:S=>[[t2('Deviation','Avvik'),nf(Math.abs(S.la),1)+'° '+(S.la>=0?'R':'L')],[t2('Dots','Prikker'),nf(Math.min(5,Math.abs(S.la)/.5),1)],[t2('Off the line','Fra linjen'),nf(Math.abs(Math.tan(S.la*D2R)*S.ld*6076),0)+' ft']]},

 {k:'gp',t:t2('The glide path','Glidebanen'),
  d:t2('A UHF antenna beside the runway, about 300 m in from the threshold, sends <em>90 Hz</em> above the path and <em>150 Hz</em> below it. The path is usually <em>3°</em>, about 318 ft per NM, and full scale is about ±0.7°. It is usable from 0.45 to 1.75 times the path angle out to 10 NM. Above the real path there are <em>false glide paths</em>, the first near 6° with reversed sensing, so always intercept from below.',
       'En UHF-antenne ved siden av rullebanen, omtrent 300 m inn fra terskelen, sender <em>90 Hz</em> over banen og <em>150 Hz</em> under. Banen er vanligvis <em>3°</em>, omtrent 318 ft per NM, og fullt utslag er omtrent ±0,7°. Den kan brukes fra 0,45 til 1,75 ganger banevinkelen ut til 10 NM. Over den virkelige banen finnes <em>falske glidebaner</em>, den første nær 6° med omvendt utslag, så avskjær alltid nedenfra.'),
  fx:t2('3° ≈ 318 ft/NM · coverage 0.45θ–1.75θ, ±8°, 10 NM · paired with the LOC frequency','3° ≈ 318 ft/NM · dekning 0,45θ–1,75θ, ±8°, 10 NM · paret med LOC-frekvensen'),
  look:t2('Side view, angles drawn larger: the 3° path between the 90 Hz and 150 Hz lobes, the coverage, a false path above, and your aircraft.','Sett fra siden, vinklene tegnet større: banen på 3° mellom lobene på 90 Hz og 150 Hz, dekningen, en falsk bane over, og flyet ditt.'),
  ctl:[{k:'ga',label:t2('Your angle above the runway','Din vinkel over rullebanen'),min:.5,max:7,step:.1,f:v=>nf(v,1)+'°'},{k:'gd',label:t2('Distance','Avstand'),min:1,max:10,step:.5,f:v=>nf(v,1)+' NM'}],
  draw(g,W,H,S,X){ const ph=X.ph, a=X.a; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#132235'); sky.addColorStop(1,'#1b2c3e'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const gy=H*.84, gpx=ph?W*.92:W*.66, len=ph?W*.84:W*.6, ex=3; /* angles × 3 */ const A=d=>d*ex*D2R, P=(deg,dist)=>[gpx-Math.cos(A(deg))*dist,gy-Math.sin(A(deg))*dist];
    g.fillStyle='#16241c'; g.fillRect(0,gy,W,H-gy); U.rr(g,gpx-len*.05,gy-2,len*.12,4,1); g.fillStyle='#4a535b'; g.fill();
    /* coverage wedge 0.45θ–1.75θ */
    g.save(); g.globalAlpha=.07; g.fillStyle=C.white; g.beginPath(); g.moveTo(gpx,gy); g.lineTo(...P(1.35,len)); g.lineTo(...P(5.25,len)); g.closePath(); g.fill(); g.restore();
    const lobe=(lo,hi,col)=>{ g.save(); g.globalAlpha=.3*seg(a,0,.6); g.fillStyle=col; g.beginPath(); g.moveTo(gpx,gy); for(let t=0;t<=1;t+=.05) g.lineTo(...P(lo+(hi-lo)*t,len*(.92-.25*Math.abs(t-.5)))); g.closePath(); g.fill(); g.restore(); };
    lobe(3,5.6,C.blue); lobe(.4,3,C.amber);
    U.line(g,gpx,gy,...P(3,len*1.02),C.white,2); U.line(g,gpx,gy,...P(6,len*.85),'rgba(236,90,71,.7)',1.4,[5,4]);
    const fp=P(6,len*.62); U.pill(g,L(t2('false path ≈ 6° (reversed)','falsk bane ≈ 6° (omvendt)')),fp[0],fp[1]-14,{al:'center',col:C.red,size:10.5});
    const lp=P(4.6,len*.55), bp=P(1.6,len*.6); U.txt(g,'90 Hz',lp[0],lp[1],{al:'center',col:C.blue,size:12,w:700}); U.txt(g,'150 Hz',bp[0],bp[1],{al:'center',col:C.amber,size:12,w:700});
    const dpx=len/10, ap=P(S.ga,S.gd*dpx); U.plane(g,ap[0],ap[1],90-S.ga*ex,12,C.white); U.dot(g,gpx,gy,3.5,C.violet);
    const dev=S.ga-3, dots=clamp(-dev/0.7*2.5,-2.5,2.5)*(S.ga>4.5&&S.ga<7.5?-1:1); const rev=S.ga>4.5;
    const ir=ph?Math.min(W*.17,H*.11):Math.min(W*.11,H*.2), ix=ph?W*.5:W*.86, iy=ph?H*.24:H*.36;
    cdiG(g,ix,iy,ir,0,0,'TO',{label:'ILS',gs:dots,ils:true});
    U.pill(g,Math.abs(dev)<.08?L(t2('on the path','på banen')):dev>0?L(t2('high: fly down','høyt: fly ned')):L(t2('low: fly up','lavt: fly opp')),ix,iy+ir*1.55,{al:'center',col:rev?C.red:C.white,size:11.5});
    U.txt(g,L(t2('angles drawn 3 × larger','vinkler tegnet 3 × større')),10,H-10,{col:C.dim,size:10.5});
    note(g,W,H,[{s:L(t2('on path at ','på banen ved '))+nf(S.gd,1)+' NM: '+nf(RN.gpHeight(S.gd,3),0)+' ft'},{s:L(t2('you: ','du: '))+nf(RN.gpHeight(S.gd,S.ga),0)+' ft',col:C.white,w:600}],{right:true}); },
  chip:S=>[[t2('Path height','Banehøyde'),nf(RN.gpHeight(S.gd,3),0)+' ft'],[t2('Your height','Din høyde'),nf(RN.gpHeight(S.gd,S.ga),0)+' ft'],[t2('Deviation','Avvik'),nf(S.ga-3,1)+'°']]},

 {k:'mkr',t:t2('Markers and categories','Markører og kategorier'),
  d:t2('<em>Marker beacons</em> send a narrow fan straight up on 75 MHz so you can check your height at fixed points: the outer marker (blue light, 400 Hz dashes) about 4–7 NM out, the middle marker (amber, 1300 Hz dot-dash) near 0.6 NM, the inner marker (white, 3000 Hz dots) near the threshold. Many ILS use DME instead. The <em>category</em> of the approach sets how low you may go.',
       '<em>Markørfyr</em> sender en smal vifte rett opp på 75 MHz, så du kan sjekke høyden på faste punkter: yttermarkøren (blått lys, 400 Hz streker) omtrent 4–7 NM ute, midtmarkøren (gult, 1300 Hz prikk-strek) nær 0,6 NM, innermarkøren (hvitt, 3000 Hz prikker) nær terskelen. Mange ILS bruker DME i stedet. <em>Kategorien</em> på innflygingen bestemmer hvor lavt du kan gå.'),
  fx:t2('CAT I: DH ≥ 200 ft, RVR ≥ 550 m · CAT II: DH ≥ 100 ft, RVR ≥ 300 m · CAT III: DH < 100 ft or none','CAT I: DH ≥ 200 ft, RVR ≥ 550 m · CAT II: DH ≥ 100 ft, RVR ≥ 300 m · CAT III: DH < 100 ft eller ingen'),
  look:t2('An aircraft on the glide path flying through the three marker fans; each lights its lamp as you pass over it.','Et fly på glidebanen som flyr gjennom de tre markørviftene; hver tenner sin lampe når du passerer over.'),
  draw(g,W,H,S,X){ const ph=X.ph; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#132235'); sky.addColorStop(1,'#1b2c3e'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const gy=H*.78, x1=W*.92, nm=(W*.84)/6, hk=3*D2R*3; const yAt=d=>gy-Math.tan(hk)*d*nm;
    g.fillStyle='#16241c'; g.fillRect(0,gy,W,H-gy); U.rr(g,x1-6,gy-2,40,4,1); g.fillStyle='#4a535b'; g.fill();
    U.line(g,x1,gy,x1-6*nm,yAt(6),'rgba(244,247,249,.55)',1.4,[6,5]);
    const MK=[[5.2,'OM','400 Hz  – – –',C.blue],[0.6,'MM','1300 Hz  · – · –',C.amber],[0.15,'IM','3000 Hz  · · · ·',C.white]];
    const t=red()?.5:((X.tm/12)%1), d=6*(1-t), ap=[x1-d*nm,yAt(d)];
    MK.forEach(([dd,n,tone,col])=>{ const x=x1-dd*nm; const inside=Math.abs(d-dd)<.12+dd*.02; g.save(); g.globalAlpha=inside?.4:.14; g.fillStyle=col; g.beginPath(); g.moveTo(x,gy); g.lineTo(x-H*.08,gy-H*.42); g.lineTo(x+H*.08,gy-H*.42); g.closePath(); g.fill(); g.restore();
      U.dot(g,x,gy,3.5,col); U.txt(g,n,x+(n==='IM'?10:n==='MM'?-10:0),gy+18,{al:'center',col,size:12,w:700}); void tone; });
    U.plane(g,ap[0],ap[1],90-9,12,C.white);
    /* the marker lamps */
    const lx=W*.1, ly=H*.12; MK.forEach(([dd,n,,col],i)=>{ const on=Math.abs(d-dd)<.12+dd*.02&&(red()||Math.floor(X.tm*6)%2===0); U.dot(g,lx+i*44,ly,14,on?col:'rgba(255,255,255,.06)','rgba(255,255,255,.25)',1.2); U.txt(g,n[0],lx+i*44,ly+5,{al:'center',col:on?'#0b1116':C.dim,size:12,w:700}); U.txt(g,MK[i][2],lx,ly+34+i*15*U.fs,{col:col,size:10.5,mono:true}); });
    if(!ph){ const rows=[['CAT I','DH ≥ 200 ft','RVR ≥ 550 m'],['CAT II','DH ≥ 100 ft','RVR ≥ 300 m'],['CAT III','DH < 100 ft '+L(t2('or none','eller ingen')),'']]; const bx=W-300, by=14;
      U.panel(g,bx,by,290,rows.length*24*U.fs+16,{r:8}); rows.forEach((r,i)=>{ const y=by+26*U.fs+i*24*U.fs; U.txt(g,r[0],bx+12,y,{col:C.amber,size:12,mono:true,w:600}); U.txt(g,r[1],bx+78,y,{col:C.white,size:11.5,mono:true}); U.txt(g,r[2],bx+278,y,{al:'right',col:C.dim,size:11,mono:true}); }); } }}
 ]};

/* =====================================================================================
   CHAPTER 6 · RADAR
   ===================================================================================== */
const TGT=[[18,40],[55,130],[95,250],[140,300],[230,70],[300,200]];
const ch6={k:'radar',t:t2('Radar','Radar'),d:t2('Primary radar, the secondary radar and transponder, and airborne weather radar.','Primærradar, sekundærradar og transponder, og værradar i flyet.'),
 S:{prf:600,pw:2,xmode:'C',sq:'4521',tilt:-1},
 steps:[
 {k:'psr',t:t2('Primary radar','Primærradar'),
  d:t2('A primary radar sends a short pulse and listens for the echo from the aircraft’s skin: the time gives the <em>range</em>, the antenna’s direction the <em>bearing</em>. It needs no equipment in the aircraft. The <em>pulse repetition frequency</em> sets the maximum range, because each echo must be back before the next pulse; the <em>pulse length</em> sets the minimum range and how close two targets can be and still be seen apart.',
       'En primærradar sender en kort puls og lytter etter ekkoet fra flyskroget: tiden gir <em>avstanden</em>, antennens retning gir <em>peilingen</em>. Flyet trenger ikke noe utstyr. <em>Pulsrepetisjonsfrekvensen</em> bestemmer maksimal rekkevidde, fordi hvert ekko må være tilbake før neste puls; <em>pulslengden</em> bestemmer minste avstand og hvor nær to mål kan være og fortsatt skilles.'),
  fx:t2('range = c × t ÷ 2 (12.36 µs per NM) · max range = c ÷ (2 × PRF) · min range ≈ c × pulse length ÷ 2','avstand = c × t ÷ 2 (12,36 µs per NM) · maks rekkevidde = c ÷ (2 × PRF) · min avstand ≈ c × pulslengde ÷ 2'),
  look:t2('A radar screen with its sweep. The dashed ring is the maximum range from the PRF; targets beyond it are lost or come back at the wrong range (second-trace echoes, shown hollow).','En radarskjerm med sveipet. Den stiplede ringen er maksimal rekkevidde fra PRF; mål utenfor forsvinner eller kommer tilbake på feil avstand (andre-runde-ekko, vist hule).'),
  ctl:[{k:'prf',label:'PRF',min:250,max:2000,step:50,f:v=>v+' /s'},{k:'pw',label:t2('Pulse length','Pulslengde'),min:.5,max:10,step:.5,f:v=>nf(v,1)+' µs'}],
  draw(g,W,H,S,X){ g.fillStyle='#06100b'; g.fillRect(0,0,W,H); const cx=W*.5, cy=H*.52, R=Math.min(W,H)*.45, mr=RN.maxRange(S.prf), disp=320, k=R/disp;
    for(let r=50;r<=disp;r+=50){ U.dot(g,cx,cy,r*k,null,'rgba(110,230,150,.16)',1); U.txt(g,String(r),cx+3,cy-r*k+12,{col:'rgba(110,230,150,.5)',size:9.5,mono:true}); }
    U.dot(g,cx,cy,Math.min(mr,disp)*k,null,'rgba(240,180,64,.8)',1.6); g.save(); g.setLineDash([]); g.restore();
    const mn=RN.minRange(S.pw); U.dot(g,cx,cy,Math.max(2,mn*k),'rgba(236,90,71,.18)','rgba(236,90,71,.6)',1);
    const sw=red()?45:(X.tm*60)%360; g.save(); const gr=g.createConicGradient?g.createConicGradient((sw-90-40)*D2R,cx,cy):null; if(gr){ gr.addColorStop(0,'rgba(110,230,150,0)'); gr.addColorStop(40/360,'rgba(110,230,150,.25)'); gr.addColorStop(40/360+.001,'rgba(110,230,150,0)'); g.fillStyle=gr; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill(); } g.restore();
    U.line(g,cx,cy,cx+Math.sin(sw*D2R)*R,cy-Math.cos(sw*D2R)*R,'rgba(110,230,150,.9)',1.6);
    TGT.forEach(([r,b])=>{ const fade=Math.max(.15,1-((U.norm(sw-b))/360)); const real=r<=mr; const rr=real?r:r%mr; const x=cx+Math.sin(b*D2R)*rr*k, y=cy-Math.cos(b*D2R)*rr*k; if(r<mn) return;
      g.save(); g.globalAlpha=fade; if(real){ U.dot(g,x,y,4,'#6EE696'); } else { U.dot(g,x,y,4,null,'#F0B440',1.6); U.txt(g,nf(rr,0)+' ≠ '+r,x+6,y-6,{col:C.amber,size:9.5,mono:true}); } g.restore(); });
    U.txt(g,L(t2('max range ','maks rekkevidde '))+nf(mr,0)+' NM',cx,cy+Math.min(mr,disp)*k+14>H-6?cy-Math.min(mr,disp)*k-6:cy+Math.min(mr,disp)*k+14,{al:'center',col:C.amber,size:11,mono:true,halo:true}); },
  chip:S=>[[t2('Max range','Maks rekkevidde'),nf(RN.maxRange(S.prf),0)+' NM'],[t2('Min range','Min avstand'),nf(RN.minRange(S.pw)*1852,0)+' m'],[t2('Echo from 100 NM','Ekko fra 100 NM'),nf(RN.echoUs(100),0)+' µs']]},

 {k:'ssr',t:t2('Secondary radar and the transponder','Sekundærradar og transponder'),
  d:t2('A <em>secondary surveillance radar</em> asks on 1030 MHz and the aircraft’s transponder answers on 1090 MHz, so the reply is strong and carries data. <em>Mode A</em> sends one of 4096 codes, <em>Mode C</em> adds pressure altitude (referenced to 1013 hPa, in 100 ft steps), and <em>Mode S</em> adds a unique 24-bit address, selective interrogation and data link. 7700 emergency, 7600 radio failure, 7500 unlawful interference.',
       'En <em>sekundærradar</em> spør på 1030 MHz, og flyets transponder svarer på 1090 MHz, så svaret er sterkt og bærer data. <em>Mode A</em> sender én av 4096 koder, <em>Mode C</em> legger til trykkhøyde (mot 1013 hPa, i steg på 100 ft), og <em>Mode S</em> legger til en unik 24-biters adresse, selektiv spørring og datalink. 7700 nød, 7600 radiosvikt, 7500 ulovlig inngrep.'),
  fx:t2('ask 1030 MHz · reply 1090 MHz · 4096 Mode A codes · Mode C: pressure altitude, 1013 hPa','spørsmål 1030 MHz · svar 1090 MHz · 4096 Mode A-koder · Mode C: trykkhøyde, 1013 hPa'),
  look:t2('What the controller sees of your aircraft for the mode and code you choose.','Hva flygelederen ser av flyet ditt for modusen og koden du velger.'),
  seg:[{k:'xmode',label:t2('Transponder mode','Transpondermodus'),items:[['A',t2('Mode A','Mode A')],['C',t2('Mode C','Mode C')],['S',t2('Mode S','Mode S')]]},{k:'sq',label:t2('Squawk','Squawk'),items:[['4521',t2('4521','4521')],['7000',t2('7000','7000')],['7600',t2('7600','7600')],['7700',t2('7700','7700')]]}],
  draw(g,W,H,S,X){ g.fillStyle='#06100b'; g.fillRect(0,0,W,H); const ph=X.ph, cx=W*(ph?.5:.36), cy=H*.52, R=Math.min(W*(ph?.45:.32),H*.44);
    for(let r=R/4;r<=R;r+=R/4) U.dot(g,cx,cy,r,null,'rgba(110,230,150,.14)',1); station(g,cx,cy,'dot','SSR','#6EE696');
    const ac=[cx+R*.55,cy-R*.3]; const emerg=S.sq==='7700'||S.sq==='7600'||S.sq==='7500', col=emerg?C.red:'#6EE696';
    const t=red()?.5:((X.tm*.6)%1); const p=t<.5?t*2:2-t*2; const dx=ac[0]-cx, dy=ac[1]-cy;
    if(t<.5){ U.dot(g,cx+dx*p,cy+dy*p,4,C.blue); U.txt(g,'1030',cx+dx*p+6,cy+dy*p-6,{col:C.blue,size:10,mono:true}); } else { U.dot(g,cx+dx*p,cy+dy*p,4,C.amber); U.txt(g,'1090',cx+dx*p+6,cy+dy*p-6,{col:C.amber,size:10,mono:true}); }
    U.rr(g,ac[0]-5,ac[1]-5,10,10,1); g.strokeStyle=col; g.lineWidth=1.6; g.stroke(); U.line(g,ac[0],ac[1],ac[0]+18,ac[1]-14,col,1);
    const lines=[]; if(S.xmode==='S') lines.push('NOR123'); lines.push(S.sq); if(S.xmode!=='A') lines.push('FL095 ↑'); if(S.xmode==='S') lines.push('SEL 120');
    lines.forEach((l,i)=>U.txt(g,l,ac[0]+22,ac[1]-14+i*15*U.fs,{col:emerg&&l===S.sq?C.red:col,size:12,mono:true,w:600}));
    if(emerg) U.pill(g,{'7700':'EMERGENCY','7600':'RADIO FAILURE','7500':'HIJACK'}[S.sq],ac[0]+22,ac[1]-34,{col:C.red,size:11,mono:true,bg:'rgba(80,18,14,.9)'});
    if(!ph){ const rows=[['Mode A',L(t2('identity code (4096)','identitetskode (4096)'))],['Mode C',L(t2('+ pressure altitude','+ trykkhøyde'))],['Mode S',L(t2('+ address, data link, callsign','+ adresse, datalink, kallesignal'))],['ADS-B',L(t2('broadcasts its own GNSS position','sender egen GNSS-posisjon'))]];
      const bx=W*.7, by=H*.2; U.panel(g,bx,by,W*.28,rows.length*40*U.fs+16,{r:8}); rows.forEach((r,i)=>{ const y=by+26*U.fs+i*40*U.fs; U.txt(g,r[0],bx+12,y,{col:r[0]==='Mode '+S.xmode?C.white:C.dim,size:12.5,mono:true,w:600}); U.txt(g,r[1],bx+12,y+16*U.fs,{col:C.dim,size:11}); }); } },
  chip:S=>[[t2('Mode','Modus'),S.xmode],[t2('Code','Kode'),S.sq],[t2('Altitude shown','Høyde vist'),S.xmode==='A'?L(t2('no','nei')):L(t2('yes (1013)','ja (1013)'))]]},

 {k:'wxr',t:t2('Airborne weather radar','Værradar i flyet'),
  d:t2('The weather radar in the nose works in the SHF band (about 9.3 GHz) and sees <em>water</em>: wet hail and heavy rain return strongly, dry snow and ice crystals hardly at all, and turbulence itself not at all. The beam is a few degrees wide, so use the <em>tilt</em>: up to scan the storm’s wet core, down for ground mapping. A strong cell can hide what lies behind it (<em>attenuation</em>).',
       'Værradaren i nesen arbeider i SHF-båndet (omtrent 9,3 GHz) og ser <em>vann</em>: våt hagl og kraftig regn gir sterkt ekko, tørr snø og iskrystaller nesten ikke, og selve turbulensen ikke i det hele tatt. Strålen er noen grader bred, så bruk <em>tilten</em>: opp for å skanne den våte kjernen i uværet, ned for bakkekartlegging. En sterk celle kan skjule det som ligger bak (<em>demping</em>).'),
  fx:t2('green < yellow < red < magenta · wet hail strongest · dry snow and ice weak · tilt the beam to scan','grønn < gul < rød < magenta · våt hagl sterkest · tørr snø og is svakt · tilt strålen for å skanne'),
  look:t2('Top: a side view of the beam from your aircraft at FL200 and two storms. Bottom: the radar display showing what the beam hits.','Øverst: strålen fra flyet i FL200 og to uvær sett fra siden. Nederst: radarskjermen med det strålen treffer.'),
  ctl:[{k:'tilt',label:t2('Antenna tilt','Antennetilt'),min:-10,max:10,step:.5,f:v=>(v>0?'+':'')+nf(v,1)+'°'}],
  cells:[{r:35,w:10,base:2000,top:41000,core:[4000,22000]},{r:62,w:12,base:3000,top:30000,core:[6000,16000]}],
  refl(r,alt){ for(const c of this.cells){ if(Math.abs(r-c.r)<c.w/2&&alt>c.base&&alt<c.top){ const k=Math.max(0,1-Math.abs(r-c.r)/(c.w/2)); const wet=alt>=c.core[0]&&alt<=c.core[1]?1:alt<c.core[0]?.7:.25; return k*wet*(c.r<50?1:.8); } } return 0; },
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const top=10, sh=H*.5, x0=W*.06, x1=W*.96, maxR=80, kx=(x1-x0)/maxR, ky=(sh-30)/45000, gy=top+sh-10, alt0=20000; const Y=alt=>gy-alt*ky;
    g.fillStyle='#16241c'; g.fillRect(0,gy,W,sh*.06);
    /* storms */
    this.cells.forEach(c=>{ const cx2=x0+c.r*kx; if(window.CORE&&CORE.U.cumulus) CORE.U.cumulus(g,cx2,Y(c.base),Y(c.top),c.w*kx,{anvil:c.top>35000?c.w*kx*1.1:0,seed:c.r,alpha:.9});
      else { g.fillStyle='rgba(220,228,236,.5)'; g.fillRect(cx2-c.w*kx/2,Y(c.top),c.w*kx,Y(c.base)-Y(c.top)); }
      const gr=g.createRadialGradient(cx2,Y((c.core[0]+c.core[1])/2),2,cx2,Y((c.core[0]+c.core[1])/2),c.w*kx*.45); gr.addColorStop(0,'rgba(236,90,71,.55)'); gr.addColorStop(1,'rgba(236,90,71,0)'); g.fillStyle=gr; g.beginPath(); g.ellipse(cx2,Y((c.core[0]+c.core[1])/2),c.w*kx*.45,(Y(c.core[0])-Y(c.core[1]))/2,0,0,7); g.fill(); });
    U.txt(g,'0 °C',x0+4,Y(15000)-4,{col:C.dim,size:10,mono:true}); U.line(g,x0,Y(15000),x1,Y(15000),'rgba(127,198,238,.35)',1,[3,5]);
    /* the beam */
    const bw=3.5, tiltU=(S.tilt+bw/2)*D2R, tiltL=(S.tilt-bw/2)*D2R; g.save(); g.globalAlpha=.25*seg(a,0,.5); g.fillStyle=C.amber; g.beginPath(); g.moveTo(x0,Y(alt0));
    g.lineTo(x1,Y(alt0)-Math.tan(tiltU)*maxR*6076*ky); g.lineTo(x1,Y(alt0)-Math.tan(tiltL)*maxR*6076*ky); g.closePath(); g.fill(); g.restore();
    U.plane(g,x0,Y(alt0),90,11,C.white); U.txt(g,'FL200',x0+12,Y(alt0)-10,{col:C.white,size:10.5,mono:true});
    /* the display: an arc sector */
    const dcx=W*.5, dcy=H-12, dR=Math.min(H*.42,W*.46); U.panel(g,dcx-dR-10,dcy-dR-12,2*dR+20,dR+20,{r:8,bg:'rgba(4,6,8,.9)'});
    for(let rr=20;rr<=maxR;rr+=20){ g.save(); g.strokeStyle='rgba(255,255,255,.14)'; g.beginPath(); g.arc(dcx,dcy,rr/maxR*dR,-Math.PI*.8,-Math.PI*.2); g.stroke(); g.restore(); }
    const col=v=>v>.85?'#D44DD8':v>.6?'#EC5A47':v>.35?'#F0D040':v>.12?'#3FBF5A':null;
    let atten=0; for(let r=1;r<=maxR;r+=1){ let v=0; for(let e=-bw/2;e<=bw/2;e+=.5){ const alt=alt0+Math.tan((S.tilt+e)*D2R)*r*6076; if(alt<=0){ v=Math.max(v,.2); continue; } v=Math.max(v,this.refl(r,alt)); }
      v=v*(1-Math.min(.85,atten)); atten+=v*.06; const c=col(v); if(!c) continue; g.save(); g.strokeStyle=c; g.lineWidth=dR/maxR+.6; g.beginPath(); g.arc(dcx,dcy,r/maxR*dR,-Math.PI*.66,-Math.PI*.58); g.stroke(); g.restore(); }
    U.txt(g,L(t2('weather radar · 80 NM','værradar · 80 NM')),dcx-dR,dcy-dR-2,{col:C.dim,size:10.5}); },
  chip:S=>[[t2('Tilt','Tilt'),(S.tilt>0?'+':'')+nf(S.tilt,1)+'°'],[t2('Beam width','Strålebredde'),'≈ 3.5°'],[t2('Hits the ground at','Treffer bakken på'),S.tilt-1.75<0?nf(20000/6076/Math.tan(-(S.tilt-1.75)*D2R),0)+' NM':'–']]}
 ]};

/* =====================================================================================
   CHAPTER 7 · GNSS AND PBN
   ===================================================================================== */
const ch7={k:'gnss',t:t2('GNSS and PBN','GNSS og PBN'),d:t2('Ranges from satellites, errors and integrity, and performance-based navigation.','Avstander fra satellitter, feil og integritet, og ytelsesbasert navigasjon.'),
 S:{clk:.6,spread:110,nsat:5,spec:'rnp1'},
 steps:[
 {k:'pr',t:t2('Position from satellite ranges','Posisjon fra satellittavstander'),
  d:t2('Each satellite broadcasts its position and the exact time. The receiver times how long the signal took and turns it into a range. Its own clock is not perfect, so every range is wrong by the same amount: a <em>pseudo-range</em>. With ranges from <em>four satellites</em> it can solve for latitude, longitude, height and its clock error together.',
       'Hver satellitt sender sin posisjon og nøyaktig tid. Mottakeren måler hvor lang tid signalet brukte og gjør det om til en avstand. Dens egen klokke er ikke perfekt, så alle avstandene er feil med samme mengde: en <em>pseudoavstand</em>. Med avstander fra <em>fire satellitter</em> kan den løse for bredde, lengde, høyde og klokkefeilen samtidig.'),
  fx:t2('range = c × time · 1 µs clock error = 300 m on every range · 4 satellites: x, y, z and time','avstand = c × tid · 1 µs klokkefeil = 300 m på hver avstand · 4 satellitter: x, y, z og tid'),
  look:t2('In two dimensions: three range circles. With a clock error they miss each other (amber); solving for the clock pulls them back to one point (green).','I to dimensjoner: tre avstandssirkler. Med klokkefeil bommer de på hverandre (gult); når klokkefeilen løses, møtes de i ett punkt (grønt).'),
  ctl:[{k:'clk',label:t2('Receiver clock error','Mottakerens klokkefeil'),min:-1,max:1,step:.05,f:v=>(v>=0?'+':'−')+nf(Math.abs(v),2)+' µs'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const rx=W*.5, ry=H*.6; const sats=[[W*.18,H*.16],[W*.55,H*.08],[W*.86,H*.2]];
    const err=S.clk*Math.min(W,H)*.12; const k1=seg(a,0,.5), k2=seg(a,.6,1);
    sats.forEach((s,i)=>{ const d=Math.hypot(s[0]-rx,s[1]-ry); U.dot(g,s[0],s[1],null,null); g.save(); g.strokeStyle=C.amber; g.lineWidth=2; g.globalAlpha=k1; g.beginPath(); g.arc(s[0],s[1],d+err,0,7); g.stroke(); g.restore();
      g.save(); g.strokeStyle=C.green; g.lineWidth=1.4; g.globalAlpha=.7*k2; g.setLineDash([5,5]); g.beginPath(); g.arc(s[0],s[1],d,0,7); g.stroke(); g.restore();
      g.save(); g.translate(s[0],s[1]); g.fillStyle='#C9D2DA'; g.fillRect(-5,-5,10,10); g.fillStyle=C.blue; g.fillRect(-18,-3,10,6); g.fillRect(8,-3,10,6); g.restore(); U.txt(g,'SV'+(i+1),s[0],s[1]-12,{al:'center',col:C.white,size:11,mono:true}); });
    U.dot(g,rx,ry,6,C.green,'#0b1116',1.5); U.pill(g,L(t2('true position','virkelig posisjon')),rx+10,ry+16,{col:C.green,size:11});
    note(g,W,H,[{s:L(t2('clock error ','klokkefeil '))+nf(S.clk,2)+' µs × 300 m = '+nf(Math.abs(S.clk)*300,0)+' m '+L(t2('on every range','på hver avstand'))},{s:L(t2('a 4th satellite solves the clock','en 4. satellitt løser klokka')),col:C.green,w:600}]); },
  chip:S=>[[t2('Range error','Avstandsfeil'),nf(Math.abs(S.clk)*300,0)+' m'],[t2('Satellites for 3D + time','Satellitter for 3D + tid'),'4']]},

 {k:'dop',t:t2('Errors, geometry and integrity','Feil, geometri og integritet'),
  d:t2('The biggest error source is the <em>ionosphere</em>, which slows the signal; others are the troposphere, satellite clock and orbit errors, and <em>multipath</em>. Errors grow when the satellites are bunched together (poor <em>DOP</em>). <em>RAIM</em> checks the solution with spare satellites: five to detect a bad one, six to exclude it. <em>SBAS</em> (EGNOS in Europe) sends corrections and integrity from geostationary satellites.',
       'Den største feilkilden er <em>ionosfæren</em>, som bremser signalet; andre er troposfæren, satellittenes klokke- og banefeil, og <em>flerveisutbredelse</em>. Feilene vokser når satellittene står samlet (dårlig <em>DOP</em>). <em>RAIM</em> kontrollerer løsningen med ekstra satellitter: fem for å oppdage en feil, seks for å utelukke den. <em>SBAS</em> (EGNOS i Europa) sender korreksjoner og integritet fra geostasjonære satellitter.'),
  fx:t2('position error ≈ range error × DOP · RAIM: 5 satellites detect, 6 exclude · EGNOS = European SBAS','posisjonsfeil ≈ avstandsfeil × DOP · RAIM: 5 satellitter oppdager, 6 utelukker · EGNOS = europeisk SBAS'),
  look:t2('The sky above you with the satellites in view. Spread them out and the error ellipse shrinks; take some away and RAIM loses its checks.','Himmelen over deg med satellittene i sikte. Spre dem ut, så krymper feilellipsen; ta bort noen, så mister RAIM kontrollene.'),
  ctl:[{k:'spread',label:t2('Spread of the satellites','Spredning av satellittene'),min:20,max:170,step:5,f:v=>v+'°'},{k:'nsat',label:t2('Satellites in view','Satellitter i sikte'),min:3,max:8,step:1,f:v=>v}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, cx=W*(ph?.5:.36), cy=H*(ph?.55:.78), R=Math.min(W*(ph?.42:.3),H*.6);
    g.save(); g.strokeStyle='rgba(214,226,236,.25)'; g.beginPath(); g.arc(cx,cy,R,Math.PI,2*Math.PI); g.stroke(); g.restore(); U.line(g,cx-R*1.1,cy,cx+R*1.1,cy,'rgba(150,190,160,.6)',1.4);
    const n=S.nsat; for(let i=0;i<n;i++){ const ang=(90-S.spread/2+S.spread*(n>1?i/(n-1):.5))*D2R; const x=cx-Math.cos(ang)*R, y=cy-Math.sin(ang)*R; U.line(g,cx,cy,x,y,'rgba(127,198,238,.35)',1); g.save(); g.translate(x,y); g.fillStyle='#C9D2DA'; g.fillRect(-4,-4,8,8); g.fillStyle=C.blue; g.fillRect(-14,-2,8,4); g.fillRect(6,-2,8,4); g.restore(); }
    const dop=n<4?Infinity:1/Math.max(.08,Math.sin(S.spread/2*D2R))*(4/Math.min(n,8))**.5*1.1; const ex=Math.min(R*.5,10*dop), ey=Math.min(R*.5,14*dop*(1+.3/Math.max(.2,Math.sin(S.spread/2*D2R))));
    if(isFinite(dop)){ g.save(); g.fillStyle='rgba(236,90,71,.2)'; g.strokeStyle=C.red; g.beginPath(); g.ellipse(cx,cy-ey*.2,ex,ey*.6,0,0,7); g.fill(); g.stroke(); g.restore(); }
    U.dot(g,cx,cy,4,C.white);
    const raim=n>=6?L(t2('RAIM: detect and exclude (FDE)','RAIM: oppdage og utelukke (FDE)')):n===5?L(t2('RAIM: can detect a faulty satellite','RAIM: kan oppdage en feil satellitt')):n===4?L(t2('no RAIM: position only','ingen RAIM: bare posisjon')):L(t2('no 3D position','ingen 3D-posisjon'));
    if(!ph){ const bx=W*.68, by=H*.22; U.panel(g,bx,by,W*.3,110*U.fs,{r:8}); U.txt(g,'DOP',bx+12,by+26*U.fs,{col:C.dim,size:11}); U.txt(g,isFinite(dop)?nf(dop,1):'–',bx+W*.3-12,by+26*U.fs,{al:'right',col:dop<2?C.green:dop<4?C.amber:C.red,size:16,mono:true,w:600});
      U.wrap(g,raim,bx+12,by+56*U.fs,W*.3-24,{col:n>=5?C.green:C.red,size:12,lh:16}); } },
  chip:S=>{ const n=S.nsat, dop=n<4?Infinity:1/Math.max(.08,Math.sin(S.spread/2*D2R))*(4/Math.min(n,8))**.5*1.1; return [['DOP',isFinite(dop)?nf(dop,1):'–'],['RAIM',n>=6?'FDE':n===5?L(t2('detect','oppdage')):L(t2('none','ingen')),n>=5?'g':'r']]; }},

 {k:'pbn',t:t2('Performance-based navigation','Ytelsesbasert navigasjon'),
  d:t2('PBN describes a route by the <em>accuracy</em> the aircraft must hold, not by the aid it uses. RNAV 1 means within 1 NM for 95 % of the flight time. An <em>RNP</em> specification adds <em>on-board performance monitoring and alerting</em>: the system warns the crew if it can no longer guarantee that accuracy. RNP APCH gives the LNAV, LNAV/VNAV and LPV approach minima.',
       'PBN beskriver en rute med <em>nøyaktigheten</em> flyet må holde, ikke med hjelpemiddelet det bruker. RNAV 1 betyr innenfor 1 NM i 95 % av flytiden. En <em>RNP</em>-spesifikasjon legger til <em>overvåking og varsling om bord</em>: systemet varsler besetningen hvis det ikke lenger kan garantere nøyaktigheten. RNP APCH gir minima for LNAV, LNAV/VNAV og LPV.'),
  fx:t2('RNAV X / RNP X: within X NM for 95 % of the time · RNP = RNAV + monitoring and alerting','RNAV X / RNP X: innenfor X NM i 95 % av tiden · RNP = RNAV + overvåking og varsling'),
  look:t2('The planned track with the 95 % accuracy band (green) for the specification you choose, and the aircraft’s real path inside it.','Planlagt track med nøyaktighetsbåndet for 95 % (grønt) for spesifikasjonen du velger, og flyets virkelige bane innenfor.'),
  go:{t:t2('Go deeper: GNSS and RNAV lab','Gå dypere: GNSS- og RNAV-labben'),href:'gnss.html'},
  seg:[{k:'spec',label:t2('Specification','Spesifikasjon'),items:[['rnav10',t2('RNAV 10','RNAV 10')],['rnav5',t2('RNAV 5','RNAV 5')],['rnav1',t2('RNAV 1','RNAV 1')],['rnp1',t2('RNP 1','RNP 1')],['apch',t2('RNP APCH','RNP APCH')],['ar',t2('RNP AR','RNP AR')]]}],
  SP:{rnav10:[10,0,t2('oceanic and remote','hav og avsidesliggende')],rnav5:[5,0,t2('en route (B-RNAV)','underveis (B-RNAV)')],rnav1:[1,0,t2('SIDs, STARs, terminal','SID, STAR, terminal')],rnp1:[1,1,t2('SIDs, STARs, terminal','SID, STAR, terminal')],apch:[.3,1,t2('final approach','sluttinnflyging')],ar:[.1,1,t2('special approval','særskilt godkjenning')]},
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const sp=this.SP[S.spec], x0=W*.06, x1=W*.94, y=H*.5, half=Math.min(H*.32,H*.32*Math.pow(sp[0]/10,.45));
    g.save(); g.fillStyle='rgba(113,204,147,.16)'; g.fillRect(x0,y-half,x1-x0,2*half); g.restore(); U.line(g,x0,y-half,x1,y-half,'rgba(113,204,147,.7)',1.2,[5,4]); U.line(g,x0,y+half,x1,y+half,'rgba(113,204,147,.7)',1.2,[5,4]);
    U.line(g,x0,y,x1,y,'rgba(244,247,249,.8)',1.6);
    const pts=[]; for(let x=x0;x<=x1;x+=4){ const t=(x-x0)/(x1-x0); pts.push([x,y+half*.55*(Math.sin(t*9+X.tm*.4)*.6+Math.sin(t*23)*.25)]); } U.poly(g,pts,C.blue,2);
    U.pill(g,'± '+nf(sp[0],sp[0]<1?1:0)+' NM (95 %)',x1,y-half-14,{al:'right',col:C.green,size:12,mono:true});
    U.pill(g,sp[1]?L(t2('monitoring and alerting on board','overvåking og varsling om bord')):L(t2('no alerting required','ikke krav om varsling')),x0,y+half+20,{col:sp[1]?C.green:C.amber,size:11.5});
    U.pill(g,L(sp[2]),x0,y-half-14,{col:C.white,size:11.5}); },
  chip(S){ const sp=this.SP[S.spec]; return [[t2('Accuracy','Nøyaktighet'),'± '+nf(sp[0],sp[0]<1?1:0)+' NM'],[t2('Alerting','Varsling'),sp[1]?L(t2('yes','ja')):L(t2('no','nei')),sp[1]?'g':'a']]; }}
 ]};

const CHAPTERS=[ch1,ch2,ch3,ch4,ch5,ch6,ch7];

/* =====================================================================================
   KEY CONCEPTS, KEY POINTS AND QUIZ
   ===================================================================================== */
const {sv,tx,ar}=KCS;
const ILL={
 wave:()=>sv(`<path d="M10,34 ${Array.from({length:12},(_,i)=>`Q${18+i*16},${i%2?50:18} ${26+i*16},34`).join(' ')}" stroke="#7FC6EE" stroke-width="2" fill="none"/>${tx(100,60,'λ = 300 ÷ f (MHz)','#eef3f7','middle',9)}`),
 bands:()=>sv(`${['LF','MF','HF','VHF','UHF','SHF'].map((b,i)=>`<rect x="${10+i*31}" y="16" width="30" height="20" fill="${['#2f5d7c','#2b7187','#2e8483','#3b8e6b','#7a8a3b','#9a6b36'][i]}"/>${tx(25+i*31,30,b,'#fff','middle',8)}`).join('')}${tx(100,54,'NDB · VOR · DME · radar','#F0B440','middle',8)}`),
 prop:()=>sv(`<path d="M0,60 Q100,44 200,60" stroke="#71CC93" stroke-width="2" fill="none"/><path d="M0,16 Q100,2 200,16" stroke="#B9A3F2" stroke-width="4" fill="none" opacity=".5"/><path d="M20,54 L70,12 L120,50" stroke="#F0B440" stroke-width="1.6" fill="none"/>`),
 los:()=>sv(`<path d="M0,62 Q100,40 200,62" stroke="#71CC93" fill="none" stroke-width="1.6"/><line x1="20" y1="50" x2="180" y2="14" stroke="#7FC6EE" stroke-width="2"/>${tx(100,24,'1.23 √h','#eef3f7','middle',9)}`),
 vdf:()=>sv(`<circle cx="60" cy="40" r="4" fill="#B9A3F2"/><line x1="60" y1="40" x2="150" y2="14" stroke="#7FC6EE" stroke-width="2"/><path d="M60,40 L150,6 L152,24 Z" fill="rgba(240,180,64,.3)"/>${tx(150,52,'QDM QDR QTE','#F0B440','middle',8)}`),
 adf:()=>sv(`<circle cx="100" cy="32" r="26" fill="#0d1218" stroke="#5e6d7c"/>${ar(100,32,120,14,'#7FC6EE')}${tx(140,56,'MH + RB','#eef3f7','start',8)}`),
 rmi:()=>sv(`<circle cx="100" cy="32" r="26" fill="#0d1218" stroke="#5e6d7c"/>${ar(100,32,78,14,'#71CC93')}${tx(140,24,'head QDM','#71CC93','start',8)}${tx(140,44,'tail QDR','#71CC93','start',8)}`),
 ndberr:()=>sv(`<path d="M20,50 Q90,40 110,26 T190,12" stroke="#7FC6EE" stroke-width="2" fill="none"/><line x1="110" y1="0" x2="120" y2="64" stroke="#5e6d7c"/>${tx(40,20,'coast','#F0B440','start',9)}`),
 phase:()=>sv(`<path d="M10,22 ${Array.from({length:6},(_,i)=>`Q${26+i*32},${i%2?36:8} ${42+i*32},22`).join(' ')}" stroke="#71CC93" stroke-width="1.6" fill="none"/><path d="M26,46 ${Array.from({length:5},(_,i)=>`Q${42+i*32},${i%2?60:32} ${58+i*32},46`).join(' ')}" stroke="#7FC6EE" stroke-width="1.6" fill="none"/>`),
 cdi:()=>sv(`<circle cx="100" cy="32" r="26" fill="#0d1218" stroke="#5e6d7c"/><line x1="92" y1="14" x2="92" y2="50" stroke="#fff" stroke-width="2.4"/>${[-4,-2,2,4].map(i=>`<circle cx="${100+i*5}" cy="32" r="1.4" fill="#ccc"/>`).join('')}${tx(150,36,'TO','#eef3f7','start',9)}`),
 vorlim:()=>sv(`<line x1="0" y1="58" x2="200" y2="58" stroke="#71CC93"/><path d="M100,56 L50,4 L150,4 Z" fill="rgba(236,90,71,.25)" stroke="#EC5A47" stroke-dasharray="3 3"/>${tx(100,40,'OFF','#EC5A47','middle',9)}`),
 pulse:()=>sv(`<rect x="30" y="24" width="4" height="16" fill="#7FC6EE"/><rect x="38" y="24" width="4" height="16" fill="#7FC6EE"/><rect x="150" y="24" width="16" height="16" fill="none" stroke="#B9A3F2"/>${tx(100,58,'12.36 µs / NM','#eef3f7','middle',9)}`),
 slant:()=>sv(`<line x1="20" y1="56" x2="170" y2="56" stroke="#71CC93" stroke-width="2"/><line x1="170" y1="56" x2="170" y2="12" stroke="#F0B440" stroke-dasharray="3 3"/><line x1="20" y1="56" x2="170" y2="12" stroke="#7FC6EE" stroke-width="2"/>`),
 dmeuse:()=>sv(`<rect x="92" y="24" width="16" height="16" fill="none" stroke="#B9A3F2"/>${[[40,14],[60,50],[150,16],[170,48],[130,58]].map(([x,y])=>`<line x1="100" y1="32" x2="${x}" y2="${y}" stroke="#71CC93" opacity=".5"/><circle cx="${x}" cy="${y}" r="2.5" fill="#71CC93"/>`).join('')}`),
 loc:()=>sv(`<path d="M190,32 Q100,4 10,20 L190,32 Z" fill="rgba(127,198,238,.35)"/><path d="M190,32 Q100,60 10,44 L190,32 Z" fill="rgba(240,180,64,.35)"/>${tx(60,24,'90','#7FC6EE','middle',9)}${tx(60,48,'150','#F0B440','middle',9)}`),
 gp:()=>sv(`<line x1="0" y1="58" x2="200" y2="58" stroke="#71CC93"/><line x1="190" y1="58" x2="10" y2="20" stroke="#fff" stroke-width="2"/>${tx(80,24,'3°','#eef3f7','middle',10)}`),
 mkr:()=>sv(`${[[40,'#7FC6EE'],[140,'#F0B440'],[176,'#eef3f7']].map(([x,c])=>`<path d="M${x},58 L${x-12},10 L${x+12},10 Z" fill="${c}" opacity=".35"/>`).join('')}<line x1="0" y1="58" x2="200" y2="58" stroke="#71CC93"/>`),
 psr:()=>sv(`<circle cx="100" cy="32" r="28" fill="#06100b" stroke="#2c6a43"/><circle cx="100" cy="32" r="16" fill="none" stroke="#2c6a43"/><line x1="100" y1="32" x2="122" y2="14" stroke="#6EE696"/><circle cx="114" cy="20" r="2.5" fill="#6EE696"/>`),
 ssr:()=>sv(`<rect x="70" y="22" width="10" height="10" fill="none" stroke="#6EE696"/>${tx(86,22,'4521','#6EE696','start',9)}${tx(86,34,'FL095','#6EE696','start',9)}${tx(100,58,'1030 / 1090 MHz','#eef3f7','middle',8)}`),
 wxr:()=>sv(`<path d="M10,40 L190,24 L190,46 Z" fill="rgba(240,180,64,.25)"/><rect x="110" y="8" width="20" height="50" fill="rgba(220,228,236,.4)"/><circle cx="120" cy="30" r="6" fill="#EC5A47"/>`),
 pr:()=>sv(`${[[40,10],[100,4],[160,12]].map(([x,y])=>`<rect x="${x-3}" y="${y-3}" width="6" height="6" fill="#c9d2da"/><circle cx="${x}" cy="${y}" r="${Math.hypot(100-x,50-y)}" fill="none" stroke="#F0B440" opacity=".7"/>`).join('')}<circle cx="100" cy="50" r="3" fill="#71CC93"/>`),
 dop:()=>sv(`<path d="M40,58 A60,60 0 0 1 160,58" stroke="#5e6d7c" fill="none"/>${[50,80,120,150].map(x=>`<rect x="${x-3}" y="${58-Math.sqrt(3600-(x-100)**2)-3}" width="6" height="6" fill="#c9d2da"/>`).join('')}<ellipse cx="100" cy="52" rx="8" ry="5" fill="rgba(236,90,71,.4)"/>`),
 pbn:()=>sv(`<rect x="10" y="20" width="180" height="24" fill="rgba(113,204,147,.2)"/><line x1="10" y1="32" x2="190" y2="32" stroke="#fff"/><path d="M10,32 Q50,24 90,36 T190,30" stroke="#7FC6EE" fill="none" stroke-width="2"/>${tx(100,58,'RNP 1 · ±1 NM 95 %','#71CC93','middle',8)}`)};
const CARD={
 wave:[t2('Wavelength = speed of light ÷ frequency: λ (m) = 300 ÷ f (MHz).','Bølgelengde = lysets hastighet ÷ frekvens: λ (m) = 300 ÷ f (MHz).'),t2('Higher frequency, shorter wave, shorter antenna.','Høyere frekvens, kortere bølge, kortere antenne.')],
 bands:[t2('Each band is ten times higher than the last: NDB in LF/MF, VOR and LOC in VHF, DME, GP and SSR in UHF.','Hvert bånd er ti ganger høyere enn det forrige: NDB i LF/MF, VOR og LOC i VHF, DME, GP og SSR i UHF.'),t2('HF carries long-range voice; weather radar works in SHF.','HF brukes til tale over lange avstander; værradar arbeider i SHF.')],
 prop:[t2('LF/MF follow the Earth as surface waves, HF bounces off the ionosphere, VHF and up go in straight lines.','LF/MF følger jorden som overflatebølger, HF reflekteres av ionosfæren, VHF og høyere går i rette linjer.'),t2('At night the D layer fades: sky waves reach further and LF/MF sky waves cause night effect.','Om natten svekkes D-laget: romsbølger når lenger, og romsbølger i LF/MF gir natteffekt.')],
 los:[t2('VHF range is line of sight: about 1.23 × (√ aircraft height + √ station height) NM.','VHF-rekkevidde er siktlinje: omtrent 1,23 × (√ flyhøyde + √ stasjonshøyde) NM.'),t2('Heights in feet; climb higher to hear a station further away.','Høyder i fot; stig høyere for å høre en stasjon lenger unna.')],
 vdf:[t2('A VDF station measures the bearing of your transmission: QDM to steer, QDR from it, QTE true from it.','En VDF-stasjon måler peilingen til sendingen din: QDM å styre, QDR fra den, QTE rettvisende fra den.'),t2('Class A ±2°, B ±5°, C ±10°.','Klasse A ±2°, B ±5°, C ±10°.')],
 adf:[t2('The ADF needle on a fixed card shows the relative bearing from the nose: QDM = MH + RB.','ADF-nålen på fast skive viser relativ peiling fra nesen: QDM = MK + RP.'),t2('The NDB sends on LF/MF in all directions.','NDB sender på LF/MF i alle retninger.')],
 rmi:[t2('On an RMI the needle head reads the QDM and the tail the QDR directly.','På en RMI viser nålespissen QDM og halen QDR direkte.'),t2('The card turns with heading; the needle keeps pointing at the station.','Skiven dreier med kursen; nålen fortsetter å peke mot stasjonen.')],
 ndberr:[t2('Night effect, coastal refraction, mountains and thunderstorms all bend an ADF bearing.','Natteffekt, kystrefraksjon, fjell og tordenvær bøyer alle en ADF-peiling.'),t2('There is no failure flag: monitor the ident.','Det finnes ikke feilflagg: overvåk identen.')],
 phase:[t2('A VOR’s variable signal lags the reference by your magnetic bearing from the station: the radial.','Det variable signalet fra en VOR ligger etter referansen med din magnetiske peiling fra stasjonen: radialen.'),t2('Two 30 Hz signals, 108.00–117.95 MHz.','To signaler på 30 Hz, 108,00–117,95 MHz.')],
 cdi:[t2('The CDI shows the selected course relative to you, 2° per dot, with a TO/FROM flag.','CDI viser valgt kurs i forhold til deg, 2° per prikk, med TO/FROM-flagg.'),t2('It depends on position, not heading; full scale is 10°.','Den avhenger av posisjon, ikke kurs; fullt utslag er 10°.')],
 vorlim:[t2('VOR is line of sight, good to about ±5°, and unusable in the cone of confusion overhead.','VOR er siktlinje, god til omtrent ±5°, og ubrukelig i forvirringskjeglen rett over.'),t2('A Doppler VOR reduces site errors.','En doppler-VOR reduserer stedsfeil.')],
 pulse:[t2('DME times a pulse round trip: (time − 50 µs) ÷ 12.36 µs = NM.','DME tidsmåler en puls tur-retur: (tid − 50 µs) ÷ 12,36 µs = NM.'),t2('UHF, 962–1213 MHz; groundspeed comes from the rate of change of range.','UHF, 962–1213 MHz; groundspeed kommer fra hvor fort avstanden endrer seg.')],
 slant:[t2('DME reads slant range: overhead at 6000 ft it shows about 1 NM.','DME viser skrå avstand: rett over i 6000 ft viser den omtrent 1 NM.'),t2('The error is small when the range in NM exceeds the height in thousands of feet.','Feilen er liten når avstanden i NM er større enn høyden i tusen fot.')],
 dmeuse:[t2('DME is paired with a VOR or ILS, accurate to about ±0.25 NM + 1.25 %, and serves about 100 aircraft.','DME er paret med en VOR eller ILS, nøyaktig til omtrent ±0,25 NM + 1,25 %, og betjener omtrent 100 fly.'),t2('Its ident comes about once for every three VOR idents.','Identen kommer omtrent én gang for hver tredje VOR-ident.')],
 loc:[t2('The localiser: 90 Hz on the left, 150 Hz on the right, full scale about ±2.5°.','Localiseren: 90 Hz til venstre, 150 Hz til høyre, fullt utslag omtrent ±2,5°.'),t2('Coverage ±10° to 25 NM and ±35° to 17 NM; four times as sensitive as a VOR.','Dekning ±10° til 25 NM og ±35° til 17 NM; fire ganger så følsom som en VOR.')],
 gp:[t2('The glide path: 90 Hz above, 150 Hz below, usually 3° (about 318 ft per NM).','Glidebanen: 90 Hz over, 150 Hz under, vanligvis 3° (omtrent 318 ft per NM).'),t2('False paths lie above it, so intercept from below.','Falske baner ligger over, så avskjær nedenfra.')],
 mkr:[t2('Marker beacons check height at fixed points; the category sets the decision height and RVR.','Markørfyr kontrollerer høyden på faste punkter; kategorien bestemmer beslutningshøyde og RVR.'),t2('OM blue 400 Hz, MM amber 1300 Hz, IM white 3000 Hz. CAT I: DH 200 ft, RVR 550 m.','OM blå 400 Hz, MM gul 1300 Hz, IM hvit 3000 Hz. CAT I: DH 200 ft, RVR 550 m.')],
 psr:[t2('Primary radar times the echo from the skin; the PRF sets the maximum range.','Primærradar tidsmåler ekkoet fra skroget; PRF bestemmer maksimal rekkevidde.'),t2('Max range = c ÷ (2 × PRF); the pulse length sets the minimum range.','Maks rekkevidde = c ÷ (2 × PRF); pulslengden bestemmer minste avstand.')],
 ssr:[t2('SSR asks on 1030 MHz and the transponder replies on 1090 MHz with a code and, in Mode C or S, altitude.','SSR spør på 1030 MHz og transponderen svarer på 1090 MHz med kode og, i Mode C eller S, høyde.'),t2('7700 emergency, 7600 radio failure, 7500 unlawful interference.','7700 nød, 7600 radiosvikt, 7500 ulovlig inngrep.')],
 wxr:[t2('Weather radar sees water, strongest in wet hail and heavy rain; tilt the beam to scan.','Værradar ser vann, sterkest i våt hagl og kraftig regn; tilt strålen for å skanne.'),t2('Dry snow and turbulence do not show, and strong cells can hide what is behind.','Tørr snø og turbulens vises ikke, og sterke celler kan skjule det som er bak.')],
 pr:[t2('GNSS turns signal travel time into ranges; four satellites solve position and the clock.','GNSS gjør signalets gangtid om til avstander; fire satellitter løser posisjon og klokke.'),t2('Each µs of clock error is 300 m on every range.','Hvert µs klokkefeil er 300 m på hver avstand.')],
 dop:[t2('The ionosphere is the largest GNSS error; poor geometry (DOP) multiplies the errors.','Ionosfæren er den største GNSS-feilen; dårlig geometri (DOP) forsterker feilene.'),t2('RAIM needs 5 satellites to detect a fault and 6 to exclude it; EGNOS is Europe’s SBAS.','RAIM trenger 5 satellitter for å oppdage en feil og 6 for å utelukke den; EGNOS er Europas SBAS.')],
 pbn:[t2('PBN sets the accuracy you must hold: RNAV 1 / RNP 1 = within 1 NM for 95 % of the time.','PBN bestemmer nøyaktigheten du må holde: RNAV 1 / RNP 1 = innenfor 1 NM i 95 % av tiden.'),t2('RNP adds on-board monitoring and alerting.','RNP legger til overvåking og varsling om bord.')]};
let course=null;
function cards(){ const items=[]; CHAPTERS.forEach(c=>{ items.push({grp:c.t,sub:c.d}); c.steps.forEach(s=>{ const cd=CARD[s.k]||[s.t,s.t]; items.push({k:s.k,t:s.t,d:cd[0],dd:cd[1],ill:ILL[s.k]||ILL.wave,see:s.look,click:()=>course&&course.go(c.k,s.k),to:'#acVp'}); }); }); return items; }
const TAKE=[
 t2('<b>λ (m) = 300 ÷ f (MHz).</b> LF/MF: surface wave; HF: sky wave with skip distance; VHF and up: line of sight, 1.23 × (√h₁ + √h₂) NM.','<b>λ (m) = 300 ÷ f (MHz).</b> LF/MF: overflatebølge; HF: romsbølge med hoppavstand; VHF og høyere: siktlinje, 1,23 × (√h₁ + √h₂) NM.'),
 t2('<b>QDM = MH + RB.</b> QDR = QDM ± 180; the RMI head reads the QDM directly.','<b>QDM = MK + RP.</b> QDR = QDM ± 180; RMI-spissen viser QDM direkte.'),
 t2('<b>NDB bearings are bent</b> by night effect, coasts, mountains and storms, and there is no failure flag: monitor the ident.','<b>NDB-peilinger bøyes</b> av natteffekt, kyst, fjell og uvær, og det finnes ikke feilflagg: overvåk identen.'),
 t2('<b>A VOR gives the radial from a phase difference.</b> The CDI depends on position, not heading: 2° per dot, 10° full scale, and OFF in the cone overhead.','<b>En VOR gir radialen fra en faseforskjell.</b> CDI avhenger av posisjon, ikke kurs: 2° per prikk, 10° fullt utslag, og OFF i kjeglen over stasjonen.'),
 t2('<b>DME = (time − 50 µs) ÷ 12.36 µs.</b> It reads slant range; overhead it shows your height in NM.','<b>DME = (tid − 50 µs) ÷ 12,36 µs.</b> Den viser skrå avstand; rett over viser den høyden din i NM.'),
 t2('<b>ILS: 90 Hz left and above, 150 Hz right and below.</b> Localiser ±2.5° full scale, glide path 3° ±0.7°; intercept the glide path from below.','<b>ILS: 90 Hz til venstre og over, 150 Hz til høyre og under.</b> Localiser ±2,5° fullt utslag, glidebane 3° ±0,7°; avskjær glidebanen nedenfra.'),
 t2('<b>Primary radar: max range = c ÷ (2 × PRF).</b> SSR: 1030 MHz asks, 1090 MHz answers; Mode C gives pressure altitude (1013).','<b>Primærradar: maks rekkevidde = c ÷ (2 × PRF).</b> SSR: 1030 MHz spør, 1090 MHz svarer; Mode C gir trykkhøyde (1013).'),
 t2('<b>Weather radar sees water, not turbulence.</b> Tilt to scan the wet core; a strong cell can hide another behind it.','<b>Værradar ser vann, ikke turbulens.</b> Tilt for å skanne den våte kjernen; en sterk celle kan skjule en annen bak seg.'),
 t2('<b>GNSS needs 4 satellites</b> (x, y, z, time); RAIM 5 to detect and 6 to exclude a fault; the ionosphere is the largest error.','<b>GNSS trenger 4 satellitter</b> (x, y, z, tid); RAIM 5 for å oppdage og 6 for å utelukke en feil; ionosfæren er den største feilen.'),
 t2('<b>RNP = RNAV + on-board monitoring and alerting.</b> RNP 1: within 1 NM for 95 % of the time.','<b>RNP = RNAV + overvåking og varsling om bord.</b> RNP 1: innenfor 1 NM i 95 % av tiden.')];
const QUIZ_NEW=[
 {q:t2('What is the wavelength of a 300 kHz NDB signal?','Hva er bølgelengden til et NDB-signal på 300 kHz?'),a:[t2('1000 m','1000 m'),t2('100 m','100 m'),t2('10 km','10 km')],c:0,e:t2('λ = 300 ÷ 0.3 MHz = 1000 m.','λ = 300 ÷ 0,3 MHz = 1000 m.')},
 {q:t2('An aircraft at 10 000 ft and a VOR at sea level. About what is the line-of-sight range?','Et fly i 10 000 ft og en VOR ved havnivå. Omtrent hvor stor er rekkevidden i siktlinje?'),a:[t2('123 NM','123 NM'),t2('100 NM','100 NM'),t2('200 NM','200 NM')],c:0,e:t2('1.23 × √10 000 = 1.23 × 100 = 123 NM.','1,23 × √10 000 = 1,23 × 100 = 123 NM.')},
 {q:t2('Which frequency band does a DME use?','Hvilket frekvensbånd bruker en DME?'),a:[t2('UHF','UHF'),t2('VHF','VHF'),t2('MF','MF')],c:0,e:t2('DME works around 962–1213 MHz, in UHF.','DME arbeider rundt 962–1213 MHz, i UHF.')},
 {q:t2('Why does an NDB bearing become unreliable around dusk and dawn?','Hvorfor blir en NDB-peiling upålitelig rundt skumring og daggry?'),a:[t2('Sky waves interfere with the surface wave (night effect)','Romsbølger forstyrrer overflatebølgen (natteffekt)'),t2('The beacon reduces power at night','Fyret reduserer effekten om natten'),t2('Coastal refraction is worst at night','Kystrefraksjon er verst om natten')],c:0,e:t2('As the D layer fades, sky waves return and mix with the surface wave.','Når D-laget svekkes, kommer romsbølger tilbake og blandes med overflatebølgen.')},
 {q:t2('Coastal refraction is least when the NDB signal…','Kystrefraksjon er minst når NDB-signalet …'),a:[t2('crosses the coastline at 90°','krysser kystlinjen på 90°'),t2('runs parallel to the coastline','går parallelt med kystlinjen'),t2('is received at night','tas imot om natten')],c:0,e:t2('The bending is least when the wave crosses the coast at right angles.','Bøyningen er minst når bølgen krysser kysten vinkelrett.')},
 {q:t2('What does a VOR receiver measure to find the radial?','Hva måler en VOR-mottaker for å finne radialen?'),a:[t2('The phase difference between two 30 Hz signals','Faseforskjellen mellom to signaler på 30 Hz'),t2('The time for a pulse to return','Tiden en puls bruker tilbake'),t2('The strength of the 90 and 150 Hz lobes','Styrken på lobene på 90 og 150 Hz')],c:0,e:t2('The variable signal lags the reference by the magnetic bearing from the station.','Det variable signalet ligger etter referansen med den magnetiske peilingen fra stasjonen.')},
 {q:t2('A CDI shows full deflection on a VOR. How far off the selected course are you at least?','En CDI viser fullt utslag på en VOR. Hvor langt fra valgt kurs er du minst?'),a:[t2('10°','10°'),t2('2.5°','2,5°'),t2('5°','5°')],c:0,e:t2('5 dots of 2° each: 10°.','5 prikker på 2° hver: 10°.')},
 {q:t2('DME round-trip time 297 µs. What is the range?','DME tur-retur-tid 297 µs. Hva er avstanden?'),a:[t2('20 NM','20 NM'),t2('24 NM','24 NM'),t2('12 NM','12 NM')],c:0,e:t2('(297 − 50) ÷ 12.36 ≈ 20 NM.','(297 − 50) ÷ 12,36 ≈ 20 NM.')},
 {q:t2('Overhead a DME station at FL120, the DME shows about…','Rett over en DME-stasjon i FL120 viser DME omtrent …'),a:[t2('2 NM','2 NM'),t2('0 NM','0 NM'),t2('12 NM','12 NM')],c:0,e:t2('Slant range: 12 000 ft ÷ 6076 ≈ 2 NM.','Skrå avstand: 12 000 ft ÷ 6076 ≈ 2 NM.')},
 {q:t2('On the localiser you hear mostly 90 Hz. Where are you, as seen approaching?','På localiseren hører du mest 90 Hz. Hvor er du, sett inn mot rullebanen?'),a:[t2('Left of the centreline: fly right','Til venstre for senterlinjen: fly til høyre'),t2('Right of the centreline: fly left','Til høyre for senterlinjen: fly til venstre'),t2('Above the glide path','Over glidebanen')],c:0,e:t2('90 Hz predominates on the left of the localiser; the needle tells you to fly right.','90 Hz dominerer til venstre for localiseren; nålen sier fly til høyre.')},
 {q:t2('Why intercept the glide path from below?','Hvorfor avskjære glidebanen nedenfra?'),a:[t2('False glide paths lie above the real one','Falske glidebaner ligger over den virkelige'),t2('The signal is weaker below','Signalet er svakere under'),t2('Markers only work from below','Markørene virker bare nedenfra')],c:0,e:t2('The first false path near 6° even has reversed sensing.','Den første falske banen nær 6° har til og med omvendt utslag.')},
 {q:t2('A primary radar has a PRF of 1000 pulses per second. Its maximum unambiguous range is about…','En primærradar har PRF på 1000 pulser i sekundet. Maksimal entydig rekkevidde er omtrent …'),a:[t2('81 NM','81 NM'),t2('162 NM','162 NM'),t2('300 NM','300 NM')],c:0,e:t2('c ÷ (2 × 1000) = 150 km ≈ 81 NM.','c ÷ (2 × 1000) = 150 km ≈ 81 NM.')},
 {q:t2('An SSR interrogates on … and the transponder replies on …','En SSR spør på … og transponderen svarer på …'),a:[t2('1030 MHz / 1090 MHz','1030 MHz / 1090 MHz'),t2('1090 MHz / 1030 MHz','1090 MHz / 1030 MHz'),t2('9.3 GHz / 1030 MHz','9,3 GHz / 1030 MHz')],c:0,e:t2('Ask 1030, answer 1090.','Spør 1030, svar 1090.')},
 {q:t2('What gives the strongest echo on an airborne weather radar?','Hva gir sterkest ekko på en værradar i flyet?'),a:[t2('Wet hail','Våt hagl'),t2('Dry snow','Tørr snø'),t2('Clear-air turbulence','Klarluftturbulens')],c:0,e:t2('Large wet particles reflect best; dry snow and ice crystals poorly; turbulence not at all.','Store våte partikler reflekterer best; tørr snø og iskrystaller dårlig; turbulens ikke i det hele tatt.')},
 {q:t2('How many satellites does RAIM need to detect a faulty satellite?','Hvor mange satellitter trenger RAIM for å oppdage en feil satellitt?'),a:[t2('5','5'),t2('4','4'),t2('6','6')],c:0,e:t2('Four give a fix; a fifth lets RAIM detect a fault; a sixth lets it exclude it.','Fire gir en posisjon; en femte lar RAIM oppdage en feil; en sjette lar den utelukke den.')},
 {q:t2('What does an RNP specification have that an RNAV specification does not?','Hva har en RNP-spesifikasjon som en RNAV-spesifikasjon ikke har?'),a:[t2('On-board performance monitoring and alerting','Overvåking og varsling av ytelsen om bord'),t2('A smaller accuracy value','En mindre nøyaktighetsverdi'),t2('The use of GNSS','Bruk av GNSS')],c:0,e:t2('Both can be any accuracy; RNP adds monitoring and alerting.','Begge kan ha hvilken som helst nøyaktighet; RNP legger til overvåking og varsling.')}];

function texts(){ const e=id=>document.getElementById(id);
  if(e('acLead')) e('acLead').innerHTML=L(t2('The whole EASA 062 syllabus as short steps, one basic principle each. Pick a chapter, go through the steps with <b>Next</b> or <b>Play</b>, and change the values beside each step to see the principle at work. Then fly it in the simulator below.','Hele EASA 062-pensumet som korte steg, ett grunnprinsipp hvert. Velg et kapittel, gå gjennom stegene med <b>Neste</b> eller <b>Spill av</b>, og endre verdiene ved hvert steg for å se prinsippet i bruk. Fly det så i simulatoren under.')); }
function start(){
  course=COURSE.mount({chapters:CHAPTERS}); window.RNCOURSE=course;
  KCS.render(document.getElementById('kcGrid'),cards());
  texts(); LAB.onLang(texts);
  const tk=document.getElementById('take'); const drawTake=()=>{ if(tk) tk.innerHTML=TAKE.map(x=>`<li>${L(x)}</li>`).join(''); }; drawTake(); LAB.onLang(drawTake);
  const qb=document.getElementById('qbox'); if(qb) LAB.quiz(qb,'radionav',()=>LAB.shuffle([...(window.RNQZ||[]),...QUIZ_NEW]),15);
}
window.RNC={CHAPTERS,TAKE,QUIZ_NEW};
start();
})();
