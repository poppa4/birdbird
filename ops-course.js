/* NORDAP – ops-course.js: the step-by-step models for Air law (EASA 010), Operational procedures (070) and Communications (090).
   Chapters: rules (rules of the air), ats (air traffic services), ad (aerodromes), winter, req (alternates, fuel, approach ban),
   special (wind shear, EDTO, dangerous goods, smoke and decompression) and radio (communications).
   Uses course.js (COURSE). Exports window.OPSDATA for atpllab.js. Own drawings; teaching values only, not for operational use. */
(function(){
'use strict';
if(!window.COURSE||!window.LAB) return;
const {U}=COURSE, {L,nf}=LAB, t2=(en,no)=>({en,no}), C=U.C, D2R=Math.PI/180;
const no=()=>LAB.lang==='no';
const clamp=U.clamp;
const red=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const ft=v=>nf(Math.round(v),0)+' ft';
function bg(g,W,H){ const gr=g.createRadialGradient(W*.45,H*.2,10,W*.5,H*.5,Math.max(W,H)*.8); gr.addColorStop(0,'#1c2731'); gr.addColorStop(1,'#0b1116'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function night(g,W,H){ const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#070b12'); gr.addColorStop(1,'#111a22'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function sky(g,W,H,gy){ const gr=g.createLinearGradient(0,0,0,gy); gr.addColorStop(0,'#16273a'); gr.addColorStop(1,'#2a4a66'); g.fillStyle=gr; g.fillRect(0,0,W,gy); g.fillStyle='#24342b'; g.fillRect(0,gy,W,H-gy); }
function box(g,x,y,w,h,t,s,col,o){ o=o||{}; U.panel(g,x,y,w,h,{r:7,bg:o.bg||'rgba(14,22,30,.92)',bd:col||'rgba(255,255,255,.2)'});
  U.txt(g,t,x+w/2,y+(s?h/2-2:h/2+5),{al:'center',col:col||C.ink,size:o.size||12.5,w:650});
  if(s) U.txt(g,s,x+w/2,y+h/2+14,{al:'center',col:C.dim,size:o.ss||10.5,w:500}); }
function link(g,x0,y0,x1,y1,col,o){ U.arrow(g,x0,y0,x1,y1,col||'rgba(200,215,225,.55)',Object.assign({lw:1.8,head:8},o||{})); }
/* a list of lines in a dark panel; each line [text, colour, mono?] */
function sheet(g,x,y,w,lines,o){ o=o||{}; const lh=(o.lh||22)*U.fs, h=lines.length*lh+18; U.panel(g,x,y,w,h,{r:6,bg:o.bg||'#05080b',bd:'rgba(255,255,255,.2)'});
  lines.forEach((l,i)=>{ const [s,c,m]=Array.isArray(l)?l:[l]; U.txt(g,s,x+12,y+12+lh*.72+i*lh,{col:c||C.ink,size:o.size||12.5,mono:m!==false,w:m===false?600:500}); }); return h; }
function plane(g,x,y,brg,s,col){ U.plane(g,x,y,brg,s,col); }

/* =====================================================================================
   AIR LAW · RULES OF THE AIR
   ===================================================================================== */
const rules={k:'rules',t:t2('Rules of the air','Lufttrafikkregler'),d:t2('Who gives way, which level to fly, light signals, minimum heights and interception (SERA).','Hvem viker, hvilket nivå du flyr, lyssignaler, minstehøyder og avskjæring (SERA).'),
 S:{row:'conv',trk:90,fr:'ifr',sig:'sg',pos:'air',mh:'cong',ic:'follow'},
 steps:[
 {k:'row',t:t2('Right of way','Vikeplikt'),
  d:t2('When two aircraft converge at about the same level, the one that has the other <em>on its right gives way</em>. Head-on, <em>both turn right</em>. An aircraft <em>overtaking</em> keeps out of the way and passes on the right. Between categories, the less manoeuvrable has priority: power-driven aircraft give way to airships, gliders and balloons, and to aircraft towing.','Når to fly nærmer seg i omtrent samme høyde, <em>viker den som har den andre på sin høyre side</em>. Rett mot hverandre <em>svinger begge til høyre</em>. Et fly som <em>tar igjen</em> et annet, holder seg unna og passerer på høyre side. Mellom kategorier har den som er minst manøvrerbar, forrang: motordrevne fly viker for luftskip, seilfly og ballonger, og for fly som sleper.'),
  fx:t2('converging: give way to the right · head-on: both turn right · overtaking: pass on the right · balloon > glider > airship > power','kryssende: vik for den til høyre · mot hverandre: begge til høyre · forbikjøring: passer på høyre side · ballong > seilfly > luftskip > motorfly'),
  look:t2('Two aircraft seen from above. Green: has right of way and holds its course. Amber: must give way, with the avoiding turn drawn.','To fly sett ovenfra. Grønt: har forkjørsrett og holder kursen. Gult: må vike, med unnasvingen tegnet.'),
  seg:[{k:'row',label:t2('Situation','Situasjon'),items:[['conv',t2('Converging','Kryssende')],['head',t2('Head-on','Mot hverandre')],['over',t2('Overtaking','Forbikjøring')],['cat',t2('Glider','Seilfly')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const cx=W*.5, cy=H*.55, s=Math.min(W,H)*.06, tm=red()?.6:(X.tm%5)/5, k=Math.min(1,tm*1.3);
    if(S.row==='conv'){ plane(g,cx-W*.22+W*.14*k,cy,90,s,C.amber); plane(g,cx,cy+H*.3-H*.18*k,0,s,C.green);
      U.arrow(g,cx-W*.22,cy+40,cx-W*.1,cy+70,C.amber,{lw:2,dash:[5,4]}); U.pill(g,L(t2('has the other on its right: gives way','har den andre på høyre side: viker')),cx-W*.2,cy-60,{al:'center',col:C.amber,size:11.5}); U.pill(g,L(t2('right of way','forkjørsrett')),cx+50,cy+H*.25,{col:C.green,size:11.5}); }
    else if(S.row==='head'){ const d=W*.3*(1-k*.6); plane(g,cx-d,cy-k*k*30,90,s,C.amber); plane(g,cx+d,cy+k*k*30,270,s,C.amber);
      U.pill(g,L(t2('both alter heading to the right','begge endrer kurs til høyre')),cx,H*.15,{al:'center',col:C.amber,size:12}); }
    else if(S.row==='over'){ plane(g,cx,cy-H*.05,0,s,C.green); plane(g,cx+k*W*.06,cy+H*.28-k*H*.25,0,s*.9,C.amber);
      U.pill(g,L(t2('overtaking: keep clear, pass on the right','forbikjøring: hold avstand, passer på høyre side')),cx,H*.12,{al:'center',col:C.amber,size:12}); }
    else { plane(g,cx-W*.2+W*.12*k,cy,90,s,C.amber); g.save(); g.translate(cx,cy+H*.28-H*.16*k); g.fillStyle=C.green; g.beginPath(); g.moveTo(0,-s); g.lineTo(s*2.6,s*.2); g.lineTo(s*2.6,s*.45); g.lineTo(0,s*.1); g.lineTo(-s*2.6,s*.45); g.lineTo(-s*2.6,s*.2); g.closePath(); g.fill(); g.restore();
      U.pill(g,L(t2('the glider is on the left, but power-driven gives way to gliders','seilflyet er på venstre side, men motorfly viker for seilfly')),cx,H*.12,{al:'center',col:C.amber,size:11.5}); }
  }},

 {k:'lvls',t:t2('Cruising levels','Marsjhøyder'),
  d:t2('So that aircraft flying in opposite directions are separated even without ATC, the level follows the <em>magnetic track</em>. From 000° to 179° (east), fly <em>odd</em> thousands: IFR at FL 50, 70, 90…, VFR 500 ft above, FL 55, 75, 95…. From 180° to 359° (west), fly <em>even</em> thousands: IFR FL 60, 80…, VFR FL 65, 85…. In the RVSM band, FL 290–410, every 1000 ft is used, alternating east and west.','For at fly i motsatt retning skal være atskilt selv uten ATC, følger nivået den <em>magnetiske tracken</em>. Fra 000° til 179° (øst) flyr du <em>odde</em> tusen: IFR på FL 50, 70, 90 …, VFR 500 ft over, FL 55, 75, 95 …. Fra 180° til 359° (vest) flyr du <em>like</em> tusen: IFR FL 60, 80 …, VFR FL 65, 85 …. I RVSM-båndet, FL 290–410, brukes hver 1000 ft, vekselvis øst og vest.'),
  fx:t2('000–179° M: odd (IFR 050, 070 · VFR 055, 075) · 180–359° M: even (IFR 060, 080 · VFR 065, 085) · RVSM: east 290, 310 … 410, west 300, 320 … 400','000–179° M: odde (IFR 050, 070 · VFR 055, 075) · 180–359° M: like (IFR 060, 080 · VFR 065, 085) · RVSM: øst 290, 310 … 410, vest 300, 320 … 400'),
  look:t2('The compass split into an east and a west half, and the levels you may choose for your track.','Kompasset delt i en østlig og en vestlig halvdel, og nivåene du kan velge for din track.'),
  ctl:[{k:'trk',label:t2('Magnetic track','Magnetisk track'),min:0,max:359,step:1,f:v=>U.d3(v)}],
  seg:[{k:'fr',label:t2('Rules','Regler'),items:[['ifr','IFR'],['vfr','VFR']]}],
  draw(g,W,H,S,X){ bg(g,W,H); const cx=W*(X.ph?.5:.3), cy=H*.48, R=Math.min(W,H)*.3, east=S.trk<180;
    g.save(); g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,R,-Math.PI/2,Math.PI/2); g.closePath(); g.fillStyle=east?'rgba(113,204,147,.22)':'rgba(255,255,255,.04)'; g.fill();
    g.beginPath(); g.moveTo(cx,cy); g.arc(cx,cy,R,Math.PI/2,Math.PI*1.5); g.closePath(); g.fillStyle=!east?'rgba(127,198,238,.22)':'rgba(255,255,255,.04)'; g.fill(); g.restore();
    U.rose(g,cx,cy,R,0,{no:no()}); const a=(S.trk-90)*D2R; U.arrow(g,cx,cy,cx+Math.cos(a)*R*.8,cy+Math.sin(a)*R*.8,C.amber,{lw:3,head:12});
    U.txt(g,L(t2('ODD','ODDE')),cx+R*.45,cy+R*1.25,{al:'center',col:C.green,size:13,w:700}); U.txt(g,L(t2('EVEN','LIKE')),cx-R*.45,cy+R*1.25,{al:'center',col:C.blue,size:13,w:700});
    if(!X.ph){ const base=east?[50,70,90,110,130,150,170,190]:[60,80,100,120,140,160,180]; const v=S.fr==='vfr'; const lv=base.map(f=>'FL'+String(f+(v?5:0)).padStart(3,'0')).slice(0,7);
      const rv=east?['FL290','FL310','FL330','FL350','FL370','FL390','FL410']:['FL300','FL320','FL340','FL360','FL380','FL400'];
      U.txt(g,(v?'VFR':'IFR')+' · '+U.d3(S.trk)+'° M',W*.62,H*.14,{col:C.amber,size:13,mono:true,w:700});
      sheet(g,W*.62,H*.2,W*.15,lv.map(x=>[x,east?C.green:C.blue]),{size:12});
      if(!v){ U.txt(g,'RVSM',W*.8,H*.18,{col:C.dim,size:11,mono:true}); sheet(g,W*.8,H*.2,W*.15,rv.map(x=>[x,east?C.green:C.blue]),{size:12}); } } },
  chip:S=>[[t2('Track','Track'),U.d3(S.trk)+'° M'],[t2('Levels','Nivåer'),(S.trk<180?L(t2('odd','odde')):L(t2('even','like')))+(S.fr==='vfr'?' + 500':'')]]},

 {k:'light',t:t2('Light signals from the tower','Lyssignaler fra tårnet'),
  d:t2('If the radio fails, the tower can still talk to you with a signal lamp. The same colour means different things in the air and on the ground. <em>Steady green</em>: cleared to land, or cleared for take-off. <em>Steady red</em>: give way and keep circling, or stop. <em>Flashing green</em>: come back to land, or cleared to taxi. <em>Flashing red</em>: aerodrome unsafe, do not land, or taxi clear of the runway. <em>Flashing white</em>: land here and go to the apron, or return to the starting point.','Hvis radioen svikter, kan tårnet fortsatt snakke med deg med en signallampe. Samme farge betyr forskjellige ting i luften og på bakken. <em>Fast grønt</em>: klar til landing, eller klar til avgang. <em>Fast rødt</em>: vik og fortsett å sirkle, eller stopp. <em>Blinkende grønt</em>: kom tilbake for landing, eller klar til å takse. <em>Blinkende rødt</em>: flyplassen er utrygg, ikke land, eller taks bort fra rullebanen. <em>Blinkende hvitt</em>: land her og fortsett til oppstillingsplattformen, eller returner til utgangspunktet.'),
  fx:t2('red pyrotechnic: do not land for the time being · acknowledge in the air by rocking the wings (by day)','rød pyroteknisk: ikke land foreløpig · bekreft i luften ved å vippe vingene (om dagen)'),
  look:t2('The tower’s signal lamp aimed at you. Pick the signal and whether you are in the air or on the ground.','Tårnets signallampe rettet mot deg. Velg signalet og om du er i luften eller på bakken.'),
  seg:[{k:'sig',label:t2('Signal','Signal'),items:[['sg',t2('Steady green','Fast grønt')],['sr',t2('Steady red','Fast rødt')],['fg',t2('Flashing green','Blinkende grønt')],['fr',t2('Flashing red','Blinkende rødt')],['fw',t2('Flashing white','Blinkende hvitt')]]},{k:'pos',label:t2('You are','Du er'),items:[['air',t2('In the air','I luften')],['gnd',t2('On the ground','På bakken')]]}],
  draw(g,W,H,S,X){ night(g,W,H); const col={sg:'#4BE07A',sr:'#FF4A3A',fg:'#4BE07A',fr:'#FF4A3A',fw:'#FFFFFF'}[S.sig], fl=S.sig[0]==='f', on=!fl||red()||Math.floor(X.tm*3)%2===0;
    const tx=W*.18, ty=H*.36; g.fillStyle='#2a333b'; g.fillRect(tx-14,ty,28,H*.5); g.fillStyle='#3a4650'; g.fillRect(tx-34,ty-34,68,36);
    if(on){ const gr=g.createRadialGradient(tx+30,ty-16,2,tx+30,ty-16,W*.5); gr.addColorStop(0,col); gr.addColorStop(.04,col+'cc'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.beginPath(); g.moveTo(tx+30,ty-16); g.lineTo(W*.75,ty-90); g.lineTo(W*.75,ty+80); g.closePath(); g.globalAlpha=.35; g.fill(); g.globalAlpha=1; U.dot(g,tx+30,ty-16,7,col); }
    if(S.pos==='air') plane(g,W*.72,ty-10,270,Math.min(W,H)*.05,C.white); else { g.fillStyle='#333d33'; g.fillRect(0,H*.82,W,H*.18); plane(g,W*.72,H*.78,270,Math.min(W,H)*.05,C.white); }
    const M={air:{sg:t2('Cleared to land','Klar til landing'),sr:t2('Give way to other aircraft, continue circling','Vik for andre fly, fortsett å sirkle'),fg:t2('Return for landing','Kom tilbake for landing'),fr:t2('Aerodrome unsafe, do not land','Flyplassen er utrygg, ikke land'),fw:t2('Land at this aerodrome and proceed to the apron','Land her og fortsett til oppstillingsplattformen')},
      gnd:{sg:t2('Cleared for take-off','Klar til avgang'),sr:t2('Stop','Stopp'),fg:t2('Cleared to taxi','Klar til å takse'),fr:t2('Taxi clear of the landing area in use','Taks bort fra landingsområdet i bruk'),fw:t2('Return to the starting point on the aerodrome','Returner til utgangspunktet på flyplassen')}};
    U.pill(g,L(M[S.pos][S.sig]),W*.5,H*.12,{al:'center',col:col==='#FFFFFF'?C.white:col,size:14,fit:W}); }},

 {k:'minh',t:t2('Minimum heights','Minstehøyder'),
  d:t2('Except for take-off and landing, VFR flights must stay at least <em>1000 ft above the highest obstacle within 600 m</em> over cities and crowds, and <em>500 ft above the ground or water</em> elsewhere. IFR flights must stay <em>1000 ft above the highest obstacle within 8 km</em> of their estimated position, or <em>2000 ft</em> over high terrain and mountains.','Bortsett fra ved avgang og landing skal VFR-flyginger holde minst <em>1000 ft over det høyeste hinderet innenfor 600 m</em> over byer og folkemengder, og <em>500 ft over bakken eller vannet</em> ellers. IFR-flyginger skal holde <em>1000 ft over det høyeste hinderet innenfor 8 km</em> fra beregnet posisjon, eller <em>2000 ft</em> over høyt terreng og fjell.'),
  fx:t2('VFR: congested 1000 ft / 600 m · elsewhere 500 ft · IFR: 1000 ft / 8 km · mountains 2000 ft','VFR: tettbygd 1000 ft / 600 m · ellers 500 ft · IFR: 1000 ft / 8 km · fjell 2000 ft'),
  look:t2('A cross-section with the protected area and the clearance above the highest obstacle in it.','Et tverrsnitt med det beskyttede området og klaringen over det høyeste hinderet i det.'),
  seg:[{k:'mh',label:t2('Case','Tilfelle'),items:[['cong',t2('VFR, congested','VFR, tettbygd')],['open',t2('VFR, elsewhere','VFR, ellers')],['ifr','IFR'],['mtn',t2('IFR, mountains','IFR, fjell')]]}],
  draw(g,W,H,S,X){ const gy=H*.86; sky(g,W,H,gy); const P={cong:[1000,600,'m'],open:[500,0,''],ifr:[1000,8000,'m'],mtn:[2000,8000,'m']}[S.mh], ky=(gy-H*.2)/2600, cx=W*.5;
    const halfW=S.mh==='cong'?W*.18:S.mh==='open'?0:W*.38;
    if(S.mh==='cong'){ for(let i=-6;i<=6;i++){ const h=(i===1?500:120+((i*53)%140)); g.fillStyle='#46525c'; g.fillRect(cx+i*W*.03-8,gy-h*ky,16,h*ky); } }
    else if(S.mh==='mtn'){ g.fillStyle='#4a5a4a'; g.beginPath(); g.moveTo(cx-W*.45,gy); g.lineTo(cx-W*.15,gy-500*ky); g.lineTo(cx+W*.08,gy-1300*ky); g.lineTo(cx+W*.3,gy-300*ky); g.lineTo(cx+W*.45,gy); g.closePath(); g.fill(); }
    else { g.fillStyle='#3c4a3a'; g.beginPath(); g.moveTo(cx-W*.45,gy); for(let x=-.45;x<=.45;x+=.05) g.lineTo(cx+x*W,gy-(40+60*Math.sin(x*20)+ (S.mh==='ifr'&&Math.abs(x-.2)<.03?600:0))*ky); g.lineTo(cx+W*.45,gy); g.closePath(); g.fill(); }
    const top=S.mh==='cong'?500:S.mh==='mtn'?1300:S.mh==='ifr'?700:0, ay=gy-(top+P[0])*ky;
    if(halfW){ g.save(); g.globalAlpha=.12; g.fillStyle=C.amber; g.fillRect(cx-halfW,H*.18,halfW*2,gy-H*.18); g.restore(); U.line(g,cx-halfW,H*.18,cx-halfW,gy,'rgba(240,180,64,.5)',1,[4,4]); U.line(g,cx+halfW,H*.18,cx+halfW,gy,'rgba(240,180,64,.5)',1,[4,4]);
      U.pill(g,(S.mh==='cong'?'600 m':'8 km')+' '+L(t2('each side','til hver side')),cx+halfW-4,H*.22,{al:'right',col:C.amber,size:11}); }
    U.line(g,cx-W*.45,gy-top*ky,cx+W*.45,gy-top*ky,'rgba(255,255,255,.3)',1,[3,4]); U.line(g,cx-W*.45,ay,cx+W*.45,ay,C.green,1.6);
    U.arrow(g,W*.9,gy-top*ky,W*.9,ay,C.green,{lw:2,both:true}); U.txt(g,ft(P[0]),W*.9-6,(ay+gy-top*ky)/2+4,{al:'right',col:C.green,size:13,mono:true,w:700,halo:true});
    plane(g,cx,ay-10,90,Math.min(W,H)*.045,C.white); }},

 {k:'icpt',t:t2('Interception','Avskjæring'),
  d:t2('A military aircraft may intercept you if you stray into the wrong airspace or do not answer. Stay calm and follow: it will normally take up a position <em>ahead and to your left</em> and <em>rock its wings</em>, meaning "you have been intercepted, follow me". Rock your wings to acknowledge and follow. Call on <em>121.5 MHz</em> and squawk <em>7700</em> unless told otherwise.','Et militærfly kan avskjære deg hvis du kommer inn i feil luftrom eller ikke svarer. Hold roen og følg: det legger seg normalt <em>foran og til venstre</em> for deg og <em>vipper vingene</em>, som betyr «du er avskåret, følg meg». Vipp vingene for å bekrefte, og følg. Kall opp på <em>121,5 MHz</em> og squawk <em>7700</em> hvis ikke annet blir sagt.'),
  fx:t2('rocking wings ahead-left: follow me · abrupt climbing break-away: you may proceed · gear down over the runway: land here · 121.5 MHz · 7700','vipping av vinger foran til venstre: følg meg · brå stigende unnasving: du kan fortsette · understell ute over banen: land her · 121,5 MHz · 7700'),
  look:t2('The interceptor’s signals and what they mean. Pick a signal.','Avskjærerens signaler og hva de betyr. Velg et signal.'),
  seg:[{k:'ic',label:t2('Signal','Signal'),items:[['follow',t2('Rocking wings','Vipper vingene')],['go',t2('Break-away','Unnasving')],['land',t2('Gear down','Understell ute')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const s=Math.min(W,H)*.06, tm=red()?0:X.tm, cx=W*.5, cy=H*.6;
    plane(g,cx,cy,0,s,C.white);
    if(S.ic==='follow'){ g.save(); g.translate(cx-W*.12,cy-H*.2); g.scale(1+.25*Math.sin(tm*4),1); plane(g,0,0,0,s*.95,C.amber); g.restore(); }
    else if(S.ic==='go'){ const k=(tm%4)/4; plane(g,cx-W*.12-k*W*.15,cy-H*.2-k*H*.15,-90*k,s*.95,C.amber); }
    else { plane(g,cx-W*.12,cy-H*.2,0,s*.95,C.amber); U.dot(g,cx-W*.12,cy-H*.2+s*.4,3,C.green); U.dot(g,cx-W*.12-s*.35,cy-H*.2+s*.2,3,C.green); U.dot(g,cx-W*.12+s*.35,cy-H*.2+s*.2,3,C.green); }
    const M={follow:t2('"You have been intercepted. Follow me." Rock wings and follow.','«Du er avskåret. Følg meg.» Vipp vingene og følg.'),go:t2('"You may proceed."','«Du kan fortsette.»'),land:t2('"Land at this aerodrome." Lower the gear, follow and land.','«Land på denne flyplassen.» Senk understellet, følg og land.')}[S.ic];
    U.pill(g,L(M),cx,H*.12,{al:'center',col:C.amber,size:12.5,fit:W}); U.txt(g,'121.5 MHz · 7700',cx,H*.92,{al:'center',col:C.dim,size:12,mono:true}); }}
 ]};

/* =====================================================================================
   AIR LAW · AIR TRAFFIC SERVICES
   ===================================================================================== */
const ats={k:'ats',t:t2('Air traffic services','Lufttrafikktjenester'),d:t2('Who provides which service, clearances and readback, separation, wake turbulence and transition altitude.','Hvem gir hvilken tjeneste, klareringer og tilbakelesing, atskillelse, virvelturbulens og overgangshøyde.'),
 S:{lead:'H',fol:'M',sep:'vert',qnh:1013,ta:7000},
 steps:[
 {k:'units',t:t2('ATS units and services','ATS-enheter og tjenester'),
  d:t2('<em>Air traffic services</em> is the family name. <em>Air traffic control</em> prevents collisions and keeps traffic flowing, split into three units: <em>aerodrome control</em> (tower) for the runway and the circuit, <em>approach control</em> for arrivals and departures in the TMA, and <em>area control</em> for the airways. Outside controlled airspace a <em>flight information service</em> gives information but no clearances, and the <em>alerting service</em> starts search and rescue for every known flight.','<em>Lufttrafikktjenester</em> er samlebetegnelsen. <em>Flygekontrolltjeneste</em> hindrer kollisjoner og holder trafikken flytende, delt i tre enheter: <em>flyplasskontroll</em> (tårn) for rullebanen og trafikkrunden, <em>innflygingskontroll</em> for ankomster og avganger i TMA-en, og <em>områdekontroll</em> for luftveiene. Utenfor kontrollert luftrom gir en <em>flygeinformasjonstjeneste</em> informasjon, men ikke klareringer, og <em>alarmtjenesten</em> starter søk og redning for hver kjente flyging.'),
  fx:t2('ATS = ATC (TWR, APP, ACC) + FIS + alerting service · ATC: clearances · FIS: information only','ATS = ATC (TWR, APP, ACC) + FIS + alarmtjeneste · ATC: klareringer · FIS: bare informasjon'),
  look:t2('A flight from one airport to another, and the unit that looks after it in each part.','En flytur fra én flyplass til en annen, og enheten som tar seg av den i hver del.'),
  draw(g,W,H,S,X){ bg(g,W,H); const gy=H*.86, xs=[W*.08,W*.92]; U.line(g,0,gy,W,gy,'rgba(255,255,255,.25)',1);
    const prof=x=>{ const t=(x-xs[0])/(xs[1]-xs[0]); return gy-(t<.25?t/.25:t>.75?(1-t)/.25:1)*H*.55; };
    const zones=[[0,.09,'TWR',C.green],[.09,.25,'APP',C.blue],[.25,.75,'ACC',C.violet],[.75,.91,'APP',C.blue],[.91,1,'TWR',C.green]];
    zones.forEach(([a,b,n,c])=>{ const x0=xs[0]+(xs[1]-xs[0])*a, x1=xs[0]+(xs[1]-xs[0])*b; g.save(); g.globalAlpha=.1; g.fillStyle=c; g.fillRect(x0,H*.16,x1-x0,gy-H*.16); g.restore(); U.txt(g,n,(x0+x1)/2,H*.13,{al:'center',col:c,size:13,mono:true,w:700}); });
    const p=[]; for(let x=xs[0];x<=xs[1];x+=4) p.push([x,prof(x)]); U.poly(g,p,C.amber,2.2);
    const k=red()?.5:(X.tm%10)/10, px=xs[0]+(xs[1]-xs[0])*k; plane(g,px,prof(px),90,Math.min(W,H)*.035,C.white);
    U.txt(g,L(t2('FIS + alerting outside controlled airspace','FIS + alarmtjeneste utenfor kontrollert luftrom')),W*.5,H*.95,{al:'center',col:C.dim,size:11}); }},

 {k:'clr',t:t2('Flight plans, clearances and readback','Flightplan, klareringer og tilbakelesing'),
  d:t2('A <em>flight plan</em> is needed for IFR, for flights in controlled airspace that need a service, and across borders; file it at least <em>60 minutes</em> before departure. A <em>clearance</em> is permission to proceed under stated conditions, and it is only valid in controlled airspace. Read back the safety-critical parts word for word, so the controller can catch a mishearing: route, runway, levels, headings, speeds, altimeter settings, squawk and frequency changes.','En <em>flightplan</em> trengs for IFR, for flyginger i kontrollert luftrom som trenger en tjeneste, og over grenser; send den minst <em>60 minutter</em> før avgang. En <em>klarering</em> er tillatelse til å fortsette på bestemte vilkår, og den gjelder bare i kontrollert luftrom. Les tilbake de sikkerhetskritiske delene ord for ord, så flygelederen kan fange opp en misforståelse: rute, rullebane, nivåer, kurser, farter, høydemålerinnstillinger, squawk og frekvensbytter.'),
  fx:t2('FPL ≥ 60 min before EOBT · read back: route, runway, level, heading, speed, QNH, squawk, frequency, transition level','FPL ≥ 60 min før EOBT · les tilbake: rute, rullebane, nivå, kurs, fart, QNH, squawk, frekvens, overgangsnivå'),
  look:t2('A departure clearance with the parts that must be read back marked in amber.','En avgangsklarering med delene som må leses tilbake, merket i gult.'),
  draw(g,W,H,S,X){ bg(g,W,H); const lines=[['NAX123, cleared to ',C.ink],['GARDERMOEN',C.amber],[' via ',C.ink],['GM1T departure',C.amber],[', runway ',C.ink],['19R',C.amber],[', climb ',C.ink],['5000 ft',C.amber],[', squawk ',C.ink],['4521',C.amber],[', QNH ',C.ink],['1008',C.amber]];
    const x0=W*.06, w=W*.88; U.panel(g,x0,H*.18,w,H*.3,{r:8,bg:'#05080b',bd:'rgba(255,255,255,.2)'}); U.txt(g,'ATC',x0+14,H*.18+22,{col:C.dim,size:11,mono:true});
    let x=x0+14, y=H*.18+52; const sz=X.ph?11:14; lines.forEach(([s,c])=>{ const tw=U.tw(g,s,{size:sz,mono:true}); if(x+tw>x0+w-10){ x=x0+14; y+=26; } U.txt(g,s,x,y,{col:c,size:sz,mono:true,w:c===C.amber?700:500}); x+=tw; });
    U.panel(g,x0,H*.56,w,H*.2,{r:8,bg:'rgba(240,180,64,.08)',bd:'rgba(240,180,64,.4)'}); U.txt(g,L(t2('Readback','Tilbakelesing')),x0+14,H*.56+22,{col:C.amber,size:11,mono:true});
    U.wrap(g,'Cleared Gardermoen, GM1T, runway 19R, climb 5000 ft, squawk 4521, QNH 1008, NAX123',x0+14,H*.56+50,w-28,{col:C.white,size:sz,mono:true,lh:20}); }},

 {k:'sep',t:t2('Separation','Atskillelse'),
  d:t2('ATC keeps aircraft apart vertically or horizontally. <em>Vertically</em> the minimum is <em>1000 ft</em>, also between FL 290 and FL 410 for RVSM-approved aircraft, and 2000 ft above that. <em>Horizontally</em> with radar the usual minimum is <em>5 NM</em>, reduced to <em>3 NM</em> near the airport where the radar allows. Without radar, separation uses time and position reports and is much larger.','ATC holder flyene atskilt vertikalt eller horisontalt. <em>Vertikalt</em> er minimum <em>1000 ft</em>, også mellom FL 290 og FL 410 for RVSM-godkjente fly, og 2000 ft over det. <em>Horisontalt</em> med radar er vanlig minimum <em>5 NM</em>, redusert til <em>3 NM</em> nær flyplassen der radaren tillater det. Uten radar brukes tid og posisjonsrapporter, og atskillelsen blir mye større.'),
  fx:t2('vertical 1000 ft (RVSM FL290–410) · 2000 ft above FL410 · radar 5 NM (3 NM in the terminal area)','vertikalt 1000 ft (RVSM FL290–410) · 2000 ft over FL410 · radar 5 NM (3 NM i terminalområdet)'),
  look:t2('Two aircraft and the box of protected airspace ATC keeps between them.','To fly og boksen av beskyttet luftrom ATC holder mellom dem.'),
  seg:[{k:'sep',label:t2('Type','Type'),items:[['vert',t2('Vertical','Vertikal')],['radar',t2('Radar','Radar')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const s=Math.min(W,H)*.05, cx=W*.5;
    if(S.sep==='vert'){ const y1=H*.35, y2=H*.65; plane(g,cx-W*.15,y1,90,s,C.green); plane(g,cx+W*.15,y2,270,s,C.blue); U.line(g,W*.1,y1,W*.9,y1,'rgba(113,204,147,.4)',1,[5,4]); U.line(g,W*.1,y2,W*.9,y2,'rgba(127,198,238,.4)',1,[5,4]);
      U.arrow(g,W*.8,y1,W*.8,y2,C.amber,{lw:2,both:true}); U.txt(g,'1000 ft',W*.8+10,(y1+y2)/2+5,{col:C.amber,size:14,mono:true,w:700}); U.txt(g,'FL350',W*.12,y1-10,{col:C.green,size:12,mono:true}); U.txt(g,'FL340',W*.12,y2-10,{col:C.blue,size:12,mono:true}); }
    else { U.grid(g,W,H,30); const y=H*.55, d=W*.3; plane(g,cx-d/2,y,90,s,C.green); plane(g,cx+d/2,y,90,s,C.blue); U.dot(g,cx+d/2,y,d*.16,null,'rgba(240,180,64,.4)',1);
      U.arrow(g,cx-d/2,y+40,cx+d/2,y+40,C.amber,{lw:2,both:true}); U.txt(g,'5 NM',cx,y+62,{al:'center',col:C.amber,size:14,mono:true,w:700}); U.txt(g,L(t2('3 NM near the airport','3 NM nær flyplassen')),cx,y+84,{al:'center',col:C.dim,size:11}); } }},

 {k:'wake',t:t2('Wake turbulence','Virvelturbulens'),
  d:t2('Every wing leaves two strong vortices behind it, worst behind a <em>heavy, slow, clean</em> aircraft. They sink at a few hundred feet per minute, level off below the flight path and drift with the wind. So ATC spaces a light aircraft further behind a heavy one. Aircraft are grouped by maximum take-off mass: <em>L</em> up to 7 t, <em>M</em> up to 136 t, <em>H</em> above that, and <em>J</em> (super) for the A380.','Hver vinge etterlater to kraftige virvler, verst bak et <em>tungt, langsomt og rent</em> fly. De synker med noen hundre fot i minuttet, flater ut under flybanen og driver med vinden. Derfor gir ATC et lett fly større avstand bak et tungt. Flyene deles inn etter maksimal avgangsmasse: <em>L</em> opp til 7 t, <em>M</em> opp til 136 t, <em>H</em> over det, og <em>J</em> (super) for A380.'),
  fx:t2('radar spacing (NM): H behind J 6 · M behind J 7 · L behind J 8 · H behind H 4 · M behind H 5 · L behind H 6 · L behind M 5','radaravstand (NM): H bak J 6 · M bak J 7 · L bak J 8 · H bak H 4 · M bak H 5 · L bak H 6 · L bak M 5'),
  look:t2('A leader and a follower on final, with the vortices trailing and sinking behind the leader, and the spacing ATC applies.','Et fly foran og et bak på finalen, med virvlene som trekkes etter og synker bak det første, og avstanden ATC bruker.'),
  seg:[{k:'lead',label:t2('Leader','Foran'),items:[['J','J'],['H','H'],['M','M']]},{k:'fol',label:t2('Follower','Bak'),items:[['H','H'],['M','M'],['L','L']]}],
  draw(g,W,H,S,X){ bg(g,W,H); const T={J:{H:6,M:7,L:8},H:{H:4,M:5,L:6},M:{L:5}}, sp=(T[S.lead]||{})[S.fol]||3, s=Math.min(W,H)*.05, x1=W*.2, y=H*.45, k=W*.6/8, x2=x1+sp*k, tm=red()?0:X.tm;
    for(let i=0;i<14;i++){ const xx=x1+i*W*.04+((tm*20)%(W*.04)), sink=i*4; U.dot(g,xx,y+sink-8,5+i*.3,null,'rgba(127,198,238,'+(.5-i*.03)+')',1.4); U.dot(g,xx,y+sink+8,5+i*.3,null,'rgba(127,198,238,'+(.5-i*.03)+')',1.4); }
    plane(g,x1,y,270,s*(S.lead==='J'?1.3:S.lead==='H'?1.15:.9),C.white); plane(g,x2,y+20,270,s*(S.fol==='L'?.6:S.fol==='M'?.85:1.1),C.amber);
    U.arrow(g,x1,y+70,x2,y+70,C.amber,{lw:2,both:true}); U.txt(g,(T[S.lead]&&T[S.lead][S.fol]?sp+' NM':L(t2('radar minimum (3–5 NM)','radarminimum (3–5 NM)'))),(x1+x2)/2,y+92,{al:'center',col:C.amber,size:14,mono:true,w:700});
    U.txt(g,S.lead+' → '+S.fol,W*.5,H*.15,{al:'center',col:C.ink,size:14,mono:true,w:700}); },
  chip:S=>{ const T={J:{H:6,M:7,L:8},H:{H:4,M:5,L:6},M:{L:5}}; const v=(T[S.lead]||{})[S.fol]; return [[t2('Spacing','Avstand'),v?v+' NM':L(t2('no wake minimum','ingen virvelminimum'))]]; }},

 {k:'trans',t:t2('Transition altitude and level','Overgangshøyde og overgangsnivå'),
  d:t2('Low down you fly <em>altitudes</em> on the local QNH, so you know your height above terrain. High up everyone sets <em>1013 hPa</em> and flies <em>flight levels</em>, so all aircraft share one reference. Climbing, change to 1013 when passing the <em>transition altitude</em>. Descending, change to QNH when passing the <em>transition level</em>, the lowest flight level above the transition altitude. The gap between them is the transition layer.','Lavt nede flyr du <em>høyder</em> på lokalt QNH, så du vet hvor høyt du er over terrenget. Høyt oppe setter alle <em>1013 hPa</em> og flyr <em>flygenivåer</em>, så alle flyene har samme referanse. Når du stiger, bytter du til 1013 når du passerer <em>overgangshøyden</em>. Når du synker, bytter du til QNH når du passerer <em>overgangsnivået</em>, det laveste flygenivået over overgangshøyden. Mellomrommet er overgangslaget.'),
  fx:t2('climbing: 1013 at the TA · descending: QNH at the TL · TL rises when QNH is low · never cruise in the transition layer','stigning: 1013 ved TA · nedstigning: QNH ved TL · TL stiger når QNH er lavt · fly aldri marsj i overgangslaget'),
  look:t2('The vertical scale with the transition altitude, the layer, and the transition level that ATC would use for the QNH you set (illustrative).','Den vertikale skalaen med overgangshøyden, laget og overgangsnivået ATC ville brukt for QNH-en du setter (illustrerende).'),
  ctl:[{k:'qnh',label:'QNH',min:960,max:1050,step:1,f:v=>v+' hPa'},{k:'ta',label:t2('Transition altitude','Overgangshøyde'),min:3000,max:18000,step:1000,f:v=>ft(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const tl=(()=>{ for(let fl=10;fl<300;fl+=5){ const alt=fl*100+(S.qnh-1013.25)*27.3; if(alt>=S.ta+500) return fl; } return 300; })(), tlAlt=tl*100+(S.qnh-1013.25)*27.3;
    const lo=S.ta-4000, hi=S.ta+6000, yb=H*.9, yt=H*.1, ky=(yb-yt)/(hi-lo), Y=a=>yb-(a-lo)*ky, x0=W*.18, x1=W*.7;
    g.save(); g.fillStyle='rgba(240,180,64,.12)'; g.fillRect(x0,Y(tlAlt),x1-x0,Y(S.ta)-Y(tlAlt)); g.restore();
    U.line(g,x0,Y(S.ta),x1,Y(S.ta),C.green,2); U.txt(g,'TA '+ft(S.ta),x1+8,Y(S.ta)+4,{col:C.green,size:12.5,mono:true,w:700});
    U.line(g,x0,Y(tlAlt),x1,Y(tlAlt),C.blue,2); U.txt(g,'TL FL'+String(tl).padStart(3,'0'),x1+8,Y(tlAlt)+4,{col:C.blue,size:12.5,mono:true,w:700});
    U.txt(g,L(t2('transition layer','overgangslag')),(x0+x1)/2,(Y(tlAlt)+Y(S.ta))/2+4,{al:'center',col:C.amber,size:11.5});
    U.txt(g,L(t2('flight levels · 1013','flygenivåer · 1013')),(x0+x1)/2,Y(hi)+18,{al:'center',col:C.blue,size:12,w:600}); U.txt(g,L(t2('altitudes · QNH ','høyder · QNH '))+S.qnh,(x0+x1)/2,yb-8,{al:'center',col:C.green,size:12,w:600}); },
  chip:S=>{ let tl=300; for(let fl=10;fl<300;fl+=5){ if(fl*100+(S.qnh-1013.25)*27.3>=S.ta+500){ tl=fl; break; } } return [['TA',ft(S.ta)],['TL','FL'+String(tl).padStart(3,'0')]]; }}
 ]};

/* =====================================================================================
   AIR LAW · AERODROMES
   ===================================================================================== */
function runway(g,x0,y0,x1,y1,w){ g.fillStyle='#2b3034'; g.fillRect(x0,y0-w/2,x1-x0,w); }
const ad={k:'ad',t:t2('Aerodromes','Flyplasser'),d:t2('Runway numbers and markings, holding points and signs, runway, approach and taxiway lights.','Rullebanenummer og merking, venteposisjoner og skilt, rullebane-, innflygings- og taksebanelys.'),
 S:{hdg:192,disp:'no',sign:'hold',rem:1500,gpa:3},
 steps:[
 {k:'rwy',t:t2('Runway numbers and markings','Rullebanenummer og merking'),
  d:t2('A runway is numbered by its <em>magnetic direction</em> in tens of degrees, rounded: 192° becomes 19. Parallel runways add L, C or R. The white <em>threshold</em> stripes mark where the runway starts for landing; the large <em>aiming point</em> blocks are where you aim on an instrument approach, and the <em>touchdown zone</em> bars mark the first part to land in. A <em>displaced threshold</em> is shown by arrows: you may taxi and take off on that part, but not land on it.','En rullebane nummereres etter den <em>magnetiske retningen</em> i tiere av grader, avrundet: 192° blir 19. Parallelle baner får L, C eller R. De hvite <em>terskel</em>stripene viser hvor banen begynner for landing; de store <em>siktepunkt</em>-blokkene er der du sikter i en instrumentinnflyging, og <em>settesone</em>-feltene markerer første del å lande på. En <em>forskjøvet terskel</em> vises med piler: du kan takse og ta av på den delen, men ikke lande på den.'),
  fx:t2('designator = magnetic direction ÷ 10, rounded · L / C / R for parallel runways · displaced threshold: arrows, no landing before it','nummer = magnetisk retning ÷ 10, avrundet · L / C / R for parallelle baner · forskjøvet terskel: piler, ikke land før den'),
  look:t2('A runway from above with its markings. Change the magnetic direction and add a displaced threshold.','En rullebane ovenfra med merkingen. Endre den magnetiske retningen og legg til en forskjøvet terskel.'),
  ctl:[{k:'hdg',label:t2('Magnetic direction','Magnetisk retning'),min:5,max:355,step:1,f:v=>U.d3(v)+'°'}],
  seg:[{k:'disp',label:t2('Displaced threshold','Forskjøvet terskel'),items:[['no',t2('No','Nei')],['yes',t2('Yes','Ja')]]}],
  draw(g,W,H,S,X){ g.fillStyle='#24342b'; g.fillRect(0,0,W,H); const y=H*.5, w=H*.24, x0=W*.04, x1=W*.96; runway(g,x0,y,x1,y,w);
    const dsp=S.disp==='yes'?W*.16:0, th=x0+dsp+8, n=Math.round(S.hdg/10)||36, nr=String(n).padStart(2,'0');
    if(dsp){ for(let i=0;i<4;i++){ const ax=x0+12+i*dsp/4; U.arrow(g,ax,y,ax+dsp/5,y,C.white,{lw:2.5,head:9}); } U.line(g,x0+dsp,y-w/2,x0+dsp,y+w/2,C.white,4); }
    for(let i=0;i<8;i++){ const yy=y-w/2+w*(i+.5)/8; g.fillStyle=C.white; g.fillRect(th,yy-w/34,W*.05,w/17); }
    g.save(); g.translate(th+W*.09,y); g.rotate(Math.PI/2); U.txt(g,nr,0,10,{al:'center',col:C.white,size:Math.min(34,w*.4),w:800,mono:true}); g.restore();
    for(let x=th+W*.14;x<x1-W*.05;x+=W*.05) U.line(g,x,y,x+W*.025,y,C.white,2.5);
    g.fillStyle=C.white; g.fillRect(th+W*.27,y-w*.38,W*.08,w*.13); g.fillRect(th+W*.27,y+w*.25,W*.08,w*.13);
    for(let i=0;i<3;i++){ g.fillRect(th+W*.17+i*W*.045*(i?1.2:0)+(i?W*.06:0),y-w*.33,W*.02,w*.06); g.fillRect(th+W*.17+i*W*.045*(i?1.2:0)+(i?W*.06:0),y+w*.27,W*.02,w*.06); }
    U.pill(g,L(t2('threshold','terskel')),th+W*.025,y-w/2-16,{al:'center',col:C.white,size:10.5}); U.pill(g,L(t2('aiming point','siktepunkt')),th+W*.31,y+w/2+16,{al:'center',col:C.white,size:10.5}); U.pill(g,L(t2('touchdown zone','settesone')),th+W*.2,y-w/2-16,{al:'center',col:C.white,size:10.5});
    if(dsp) U.pill(g,L(t2('displaced: no landing here','forskjøvet: ikke land her')),x0+dsp/2,y+w/2+16,{al:'center',col:C.amber,size:10.5}); },
  chip:S=>[[t2('Designator','Nummer'),String(Math.round(S.hdg/10)||36).padStart(2,'0')],[t2('Other end','Andre ende'),String(((Math.round(S.hdg/10)+17)%36)+1).padStart(2,'0')]]},

 {k:'hold',t:t2('Holding points and signs','Venteposisjoner og skilt'),
  d:t2('Where a taxiway meets a runway there is a <em>runway-holding position</em>: two solid and two dashed yellow lines across the taxiway. The <em>solid lines face you</em> as you approach the runway: never cross them without a clearance. Signs follow a simple code: <em>white on red</em> is a mandatory instruction (a runway ahead, or no entry), <em>yellow on black</em> tells you where you are, and <em>black on yellow</em> points where to go.','Der en taksebane møter en rullebane, er det en <em>venteposisjon</em>: to heltrukne og to stiplede gule linjer på tvers av taksebanen. De <em>heltrukne linjene vender mot deg</em> når du nærmer deg banen: kryss dem aldri uten klarering. Skiltene følger en enkel kode: <em>hvitt på rødt</em> er en påbudt instruks (rullebane foran, eller innkjøring forbudt), <em>gult på svart</em> forteller hvor du er, og <em>svart på gult</em> viser hvor du skal.'),
  fx:t2('solid lines on your side: stop · red sign: mandatory · yellow on black: location · black on yellow: direction','heltrukne linjer på din side: stopp · rødt skilt: påbud · gult på svart: posisjon · svart på gult: retning'),
  look:t2('A taxiway joining runway 19R/01L, with the holding position marking and the three kinds of sign.','En taksebane som møter rullebane 19R/01L, med venteposisjonsmerkingen og de tre typene skilt.'),
  seg:[{k:'sign',label:t2('Sign','Skilt'),items:[['hold',t2('Mandatory','Påbud')],['loc',t2('Location','Posisjon')],['dir',t2('Direction','Retning')]]}],
  draw(g,W,H,S,X){ g.fillStyle='#24342b'; g.fillRect(0,0,W,H); const ry=H*.2, rw=H*.2; runway(g,0,ry,W,ry,rw); for(let x=10;x<W;x+=W*.06) U.line(g,x,ry,x+W*.03,ry,C.white,2.5);
    const tx=W*.4, tw=W*.08; g.fillStyle='#34393d'; g.fillRect(tx-tw/2,ry+rw/2,tw,H); U.line(g,tx,ry+rw/2,tx,H,'#F0C53A',2);
    const hy=ry+rw/2+H*.14; U.line(g,tx-tw/2,hy,tx+tw/2,hy,'#F0C53A',3); U.line(g,tx-tw/2,hy-7,tx+tw/2,hy-7,'#F0C53A',3); U.line(g,tx-tw/2,hy-18,tx+tw/2,hy-18,'#F0C53A',3,[6,5]); U.line(g,tx-tw/2,hy-25,tx+tw/2,hy-25,'#F0C53A',3,[6,5]);
    plane(g,tx,hy+H*.16,0,Math.min(W,H)*.045,C.white);
    const sx=tx+tw/2+16, sy=hy-6, sg=(bgc,fg,t)=>{ g.font='700 '+14*U.fs+'px '+U.FONT.mono; const w=g.measureText(t).width+18; g.fillStyle=bgc; g.fillRect(sx,sy-14,w,28); g.fillStyle=fg; g.textBaseline='middle'; g.fillText(t,sx+9,sy+1); g.textBaseline='alphabetic'; return w; };
    const M={hold:['#C8102E','#FFFFFF','19R-01L',t2('Mandatory: runway ahead. Stop unless cleared.','Påbud: rullebane foran. Stopp hvis ikke klarert.')],loc:['#111111','#F0C53A','B',t2('Location: you are on taxiway B.','Posisjon: du er på taksebane B.')],dir:['#F0C53A','#111111','← A   C →',t2('Direction: taxiway A to the left, C to the right.','Retning: taksebane A til venstre, C til høyre.')]}[S.sign];
    sg(M[0],M[1],M[2]); U.pill(g,L(M[3]),W*.5,H*.92,{al:'center',col:C.ink,size:12,fit:W}); }},

 {k:'rlights',t:t2('Runway lights','Rullebanelys'),
  d:t2('Runway lights tell you where you are and how much runway is left. <em>Green</em> marks the threshold, <em>red</em> the runway end. The <em>edge lights</em> are white, turning <em>yellow for the last 600 m</em> on an instrument runway. The <em>centreline lights</em> are white, then <em>alternate red and white</em> from 900 m to go, and are <em>all red</em> for the last 300 m.','Rullebanelysene forteller hvor du er, og hvor mye bane som er igjen. <em>Grønt</em> markerer terskelen, <em>rødt</em> enden av banen. <em>Kantlysene</em> er hvite og blir <em>gule de siste 600 m</em> på en instrumentbane. <em>Senterlinjelysene</em> er hvite, så <em>vekselvis røde og hvite</em> fra 900 m igjen, og <em>alle røde</em> de siste 300 m.'),
  fx:t2('threshold green · end red · edge white, yellow last 600 m · centreline white → red/white at 900 m → red at 300 m','terskel grønn · ende rød · kant hvit, gul siste 600 m · senterlinje hvit → rød/hvit ved 900 m → rød ved 300 m'),
  look:t2('A runway at night seen from above, and the aircraft rolling out. Move it along and read the runway remaining from the lights.','En rullebane om natten sett ovenfra, og flyet som ruller ut. Flytt det og les gjenværende bane fra lysene.'),
  ctl:[{k:'rem',label:t2('Runway remaining','Gjenværende bane'),min:0,max:2500,step:50,f:v=>v+' m'}],
  draw(g,W,H,S,X){ night(g,W,H); const y=H*.5, w=H*.22, x0=W*.06, x1=W*.94, L0=2800, k=(x1-x0)/L0; g.fillStyle='#141a1f'; g.fillRect(x0,y-w/2,x1-x0,w);
    for(let d=0;d<=L0;d+=60){ const x=x0+d*k, rem=L0-d, ec=rem<=600?'#FFC83A':'#F4F7F9'; U.dot(g,x,y-w/2,2.6,ec); U.dot(g,x,y+w/2,2.6,ec);
      const cc=rem<=300?'#FF3B30':rem<=900?((Math.round(d/60)%2)?'#FF3B30':'#F4F7F9'):'#F4F7F9'; U.dot(g,x,y,2.2,cc); }
    for(let i=0;i<9;i++){ U.dot(g,x0,y-w/2+w*i/8,3,'#3BE36A'); U.dot(g,x1,y-w/2+w*i/8,3,'#FF3B30'); }
    const px=x1-S.rem*k; plane(g,px,y,90,Math.min(W,H)*.05,'rgba(244,247,249,.85)');
    U.txt(g,'900 m',x1-900*k,y+w/2+22,{al:'center',col:C.dim,size:10,mono:true}); U.txt(g,'600 m',x1-600*k,y-w/2-12,{al:'center',col:C.amber,size:10,mono:true}); U.txt(g,'300 m',x1-300*k,y+w/2+22,{al:'center',col:C.red,size:10,mono:true}); },
  chip:S=>[[t2('Remaining','Igjen'),S.rem+' m'],[t2('Centreline','Senterlinje'),S.rem<=300?L(t2('red','rød')):S.rem<=900?L(t2('red / white','rød / hvit')):L(t2('white','hvit'))],[t2('Edge','Kant'),S.rem<=600?L(t2('yellow','gul')):L(t2('white','hvit'))]]},

 {k:'papi',t:t2('Approach lights and PAPI','Innflygingslys og PAPI'),
  d:t2('Approach lights reach out from the threshold to lead you in and show the centreline when you first see the ground. Beside the touchdown zone, the <em>PAPI</em> shows whether you are on the glide path: four lights, each white if you are above its angle and red if below. <em>Two white and two red</em>: on the path. More white: too high. More red: too low. All red: far too low, close to obstacles.','Innflygingslysene strekker seg ut fra terskelen for å lede deg inn og vise senterlinjen når du først ser bakken. Ved settesonen viser <em>PAPI</em> om du er på glidebanen: fire lys, hvert hvitt hvis du er over sin vinkel og rødt hvis du er under. <em>To hvite og to røde</em>: på banen. Flere hvite: for høyt. Flere røde: for lavt. Alle røde: altfor lavt, nær hindringer.'),
  fx:t2('PAPI: 2 white 2 red = on slope (usually 3°) · white = high · red = low · more white = higher, more red = lower','PAPI: 2 hvite 2 røde = på banen (vanligvis 3°) · hvitt = høyt · rødt = lavt'),
  look:t2('A side view of the approach and the PAPI as you see it. Change your approach angle.','Et sideriss av innflygingen og PAPI slik du ser den. Endre innflygingsvinkelen.'),
  ctl:[{k:'gpa',label:t2('Your approach angle','Din innflygingsvinkel'),min:1.5,max:4.5,step:.05,f:v=>nf(v,2)+'°'}],
  draw(g,W,H,S,X){ const gy=H*.82; sky(g,W,H,gy); const tx=W*.82, k=(W*.7)/6, ang=a=>Math.tan(a*D2R)*k*6*3;
    U.line(g,tx-W*.7,gy-ang(3),tx,gy,'rgba(255,255,255,.35)',1.2,[6,5]); U.line(g,tx-W*.7,gy-ang(S.gpa),tx,gy,C.amber,2); plane(g,tx-W*.55,gy-ang(S.gpa)*W*.55/(W*.7),90,Math.min(W,H)*.04,C.white);
    g.fillStyle='#2b3034'; g.fillRect(tx-20,gy,W*.18,8); const angs=[2.5,2.83,3.17,3.5], cx=W*.5, cy=H*.12;
    U.panel(g,cx-W*.17,cy-6,W*.34,46,{r:8,bg:'#05080b'}); angs.forEach((a,i)=>{ const wh=S.gpa>a; U.dot(g,cx-W*.12+i*W*.08,cy+17,12,wh?'#FFFFFF':'#FF3B30'); });
    const nW=angs.filter(a=>S.gpa>a).length; U.txt(g,[L(t2('far too low','altfor lavt')),L(t2('slightly low','litt lavt')),L(t2('on the glide path','på glidebanen')),L(t2('slightly high','litt høyt')),L(t2('too high','for høyt'))][nW],cx,cy+64,{al:'center',col:nW===2?C.green:C.amber,size:13,w:700}); },
  chip:S=>{ const n=[3.5,3.17,2.83,2.5].filter(a=>S.gpa>a).length; return [[t2('White','Hvite'),n+''],[t2('Red','Røde'),(4-n)+'']]; }},

 {k:'twy',t:t2('Taxiway lights and stop bars','Taksebanelys og stopplys'),
  d:t2('Off the runway the colours change. Taxiway <em>edge lights are blue</em> and <em>centreline lights are green</em>. Where the centreline leads off a runway or crosses the ILS sensitive area, it <em>alternates green and yellow</em>: you are not clear until the lights turn all green. A row of <em>red stop-bar lights</em> across a taxiway at a holding point means stop; it is switched off when you are cleared.','Utenfor rullebanen bytter fargene. Taksebanens <em>kantlys er blå</em> og <em>senterlinjelysene er grønne</em>. Der senterlinjen leder bort fra en rullebane eller krysser ILS-ens følsomme område, <em>veksler den mellom grønt og gult</em>: du er ikke klar før lysene er helt grønne. En rad med <em>røde stopplys</em> på tvers av en taksebane ved en venteposisjon betyr stopp; den slås av når du er klarert.'),
  fx:t2('edge blue · centreline green · green/yellow: runway exit or ILS area · red stop bar: stop until it goes out','kant blå · senterlinje grønn · grønn/gul: utkjøring eller ILS-område · rødt stopplys: stopp til det slukkes'),
  look:t2('A runway exit at night: the alternating lights leading off, the blue edges, and a stop bar at the next holding point.','En utkjøring om natten: de vekslende lysene som leder ut, de blå kantene, og et stopplys ved neste venteposisjon.'),
  draw(g,W,H,S,X){ night(g,W,H); const ry=H*.22, rw=H*.16; g.fillStyle='#141a1f'; g.fillRect(0,ry-rw/2,W,rw); for(let x=0;x<W;x+=W*.03) U.dot(g,x,ry,2,'#F4F7F9');
    const pts=[]; for(let t=0;t<=1;t+=.04){ const x=W*.3+t*W*.25, y=ry+(t*t)*H*.55; pts.push([x,y]); }
    pts.forEach(([x,y],i)=>{ const inR=y<ry+rw/2+H*.12; U.dot(g,x,y,2.6,inR?(i%2?'#F0C53A':'#3BE36A'):'#3BE36A'); U.dot(g,x-16,y+6,2.2,'#4A7BFF'); U.dot(g,x+16,y-6,2.2,'#4A7BFF'); });
    const sx=W*.72; for(let i=0;i<6;i++) U.dot(g,sx+i*10,H*.72,3.2,'#FF3B30'); U.txt(g,L(t2('stop bar','stopplys')),sx+25,H*.72+22,{al:'center',col:C.red,size:11});
    U.pill(g,L(t2('green/yellow: still in the runway or ILS area','grønn/gul: fortsatt i rullebane- eller ILS-området')),W*.5,H*.92,{al:'center',col:C.amber,size:11.5,fit:W}); }}
 ]};

/* =====================================================================================
   OPERATIONS · WINTER OPERATIONS
   ===================================================================================== */
const winter={k:'winter',t:t2('Winter operations','Vinteroperasjoner'),d:t2('Clean wings, de-icing and anti-icing, runway condition and aquaplaning.','Rene vinger, avising og anti-ising, rullebanetilstand og vannplaning.'),
 S:{frost:0,ftype:'II',precip:'lsn',rwycc:3,psi:200},
 steps:[
 {k:'clean',t:t2('The clean aircraft concept','Prinsippet om rent fly'),
  d:t2('A wing must be <em>clean</em> for take-off: no frost, ice or snow on the wings, tail and control surfaces. Even frost as rough as sandpaper can cut the maximum lift by a quarter or more and add drag, so the wing stalls at a <em>lower angle of attack</em> and a higher speed than the stall warning expects. That is why the rule has no exceptions.','En vinge må være <em>ren</em> ved avgang: ingen rim, is eller snø på vingene, haleflatene og rorflatene. Selv rim så ru som sandpapir kan redusere maksimalt løft med en fjerdedel eller mer og gi mer motstand, så vingen staller ved <em>lavere angrepsvinkel</em> og høyere fart enn stallvarselet forventer. Derfor har regelen ingen unntak.'),
  fx:t2('contamination: CL max ↓ (by 20–30 % or more), stall α ↓, drag ↑ · take off only with critical surfaces clean','forurensning: CL maks ↓ (20–30 % eller mer), stall-α ↓, motstand ↑ · ta bare av med kritiske flater rene'),
  look:t2('The lift curve of a clean wing and of a contaminated one. Add roughness and watch the peak drop and move to a smaller angle.','Løftekurven for en ren vinge og for en forurenset. Legg til ruhet og se toppen synke og flytte seg til lavere vinkel.'),
  ctl:[{k:'frost',label:t2('Contamination','Forurensning'),min:0,max:1,step:.05,f:v=>v<.05?L(t2('clean','ren')):v<.4?L(t2('light frost','lett rim')):v<.75?L(t2('frost / light snow','rim / lett snø')):L(t2('ice','is'))}],
  draw(g,W,H,S,X){ bg(g,W,H); const x0=W*.12, x1=W*.88, yb=H*.85, yt=H*.12, kx=(x1-x0)/20, ky=(yb-yt)/1.8, c=S.frost*X.a;
    const curve=(cm,am)=>{ const p=[]; for(let a=0;a<=20;a+=.2){ const cl=a<=am?cm*a/am:cm-(a-am)*.12*cm; p.push([x0+a*kx,yb-Math.max(0,cl)*ky]); } return p; };
    U.line(g,x0,yb,x1,yb,'rgba(255,255,255,.25)',1); U.line(g,x0,yb,x0,yt,'rgba(255,255,255,.25)',1); U.txt(g,'CL',x0-8,yt+10,{al:'right',col:C.dim,size:11,mono:true}); U.txt(g,'α',x1,yb+18,{al:'right',col:C.dim,size:12,mono:true});
    U.poly(g,curve(1.6,15),C.green,2.4); const cm=1.6*(1-.32*c), am=15-5*c; if(c>.02) U.poly(g,curve(cm,am),C.red,2.4);
    U.dot(g,x0+15*kx,yb-1.6*ky,5,C.green); U.dot(g,x0+am*kx,yb-cm*ky,5,C.red);
    U.pill(g,'−'+nf(32*c,0)+' % CL max',x0+am*kx,yb-cm*ky-22,{al:'center',col:C.red,size:11,mono:true}); },
  chip:S=>[[t2('Max lift','Maks løft'),'−'+nf(32*S.frost,0)+' %'],[t2('Stall angle','Stallvinkel'),'−'+nf(5*S.frost,1)+'°']]},

 {k:'fluids',t:t2('De-icing and anti-icing fluids','Avisings- og anti-isingsvæsker'),
  d:t2('<em>De-icing</em> removes what is on the aircraft; <em>anti-icing</em> protects it for a while afterwards. <em>Type I</em> fluid is thin and heated, good for de-icing but with a short protection time. <em>Types II and IV</em> are thickened: they stay on the wing and protect much longer, then shear off during the take-off run (Type III is for slower aircraft). The <em>holdover time</em> starts at the beginning of the final application and gets shorter the heavier the precipitation.','<em>Avising</em> fjerner det som ligger på flyet; <em>anti-ising</em> beskytter det en stund etterpå. <em>Type I</em>-væske er tynn og oppvarmet, god til avising, men med kort beskyttelsestid. <em>Type II og IV</em> er fortykket: de blir liggende på vingen og beskytter mye lenger, og blåses så av under avgangsrullingen (type III er for langsommere fly). <em>Holdover-tiden</em> starter ved begynnelsen av siste påføring, og blir kortere jo kraftigere nedbøren er.'),
  fx:t2('Type I: heated, de-icing, short HOT · II / IV: thickened, anti-icing, long HOT · HOT from the start of the final step · shorter in heavier precipitation','Type I: oppvarmet, avising, kort HOT · II / IV: fortykket, anti-ising, lang HOT · HOT fra start av siste trinn · kortere i kraftigere nedbør'),
  look:t2('Indicative holdover bars for each fluid type in the precipitation you choose. Real holdover tables are published each winter and must be used.','Veiledende holdover-stolper for hver væsketype i nedbøren du velger. Virkelige holdover-tabeller publiseres hver vinter og skal brukes.'),
  seg:[{k:'precip',label:t2('Precipitation','Nedbør'),items:[['frost',t2('Frost','Rim')],['lsn',t2('Light snow','Lett snø')],['msn',t2('Moderate snow','Moderat snø')],['fzra',t2('Freezing rain','Underkjølt regn')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const f={frost:1,lsn:.55,msn:.32,fzra:.18}[S.precip], base={I:20,II:60,IV:90}, x0=W*.18, bw=W*.7;
    [['I',C.amber,t2('heated, thin: mainly de-icing','oppvarmet, tynn: mest avising')],['II',C.green,t2('thickened: anti-icing','fortykket: anti-ising')],['IV',C.blue,t2('thickened, longest protection','fortykket, lengst beskyttelse')]].forEach(([t,c,why],i)=>{
      const y=H*(.2+i*.24), v=base[t]*f*X.a; U.txt(g,'Type '+t,x0-12,y+16,{al:'right',col:c,size:14,mono:true,w:700}); U.rr(g,x0,y,bw,24,5); g.fillStyle='rgba(255,255,255,.05)'; g.fill();
      U.rr(g,x0,y,bw*v/100,24,5); g.fillStyle=c; g.globalAlpha=.8; g.fill(); g.globalAlpha=1; U.txt(g,L(why),x0,y+44,{col:C.dim2,size:10.5}); });
    U.txt(g,L(t2('protection time (indicative, not a table)','beskyttelsestid (veiledende, ikke en tabell)')),W*.5,H*.92,{al:'center',col:C.dim,size:11}); }},

 {k:'rcam',t:t2('Runway condition and braking','Rullebanetilstand og bremsing'),
  d:t2('Contaminated runways are reported with a <em>runway condition code</em> (RWYCC) for each third of the runway, from <em>6</em> (dry) to <em>0</em> (no braking). The code comes from the contaminant, its depth and the temperature, and it maps to the braking action words pilots use: <em>good, good to medium, medium, medium to poor, poor</em> and less than poor. Lower codes mean longer landing distances and lower crosswind limits.','Forurensede rullebaner rapporteres med en <em>rullebanetilstandskode</em> (RWYCC) for hver tredjedel av banen, fra <em>6</em> (tørr) til <em>0</em> (ingen bremsing). Koden kommer fra forurensningen, dybden og temperaturen, og den svarer til ordene pilotene bruker om bremsevirkning: <em>good, good to medium, medium, medium to poor, poor</em> og less than poor. Lavere kode betyr lengre landingsdistanse og lavere sidevindsgrenser.'),
  fx:t2('6 dry · 5 good · 4 good to medium · 3 medium · 2 medium to poor · 1 poor · 0 less than poor (GRF, ICAO)','6 tørr · 5 good · 4 good to medium · 3 medium · 2 medium to poor · 1 poor · 0 less than poor (GRF, ICAO)'),
  look:t2('The runway condition assessment matrix, simplified: pick a code and see a typical contaminant and the braking action.','Vurderingsmatrisen for rullebanetilstand, forenklet: velg en kode og se en typisk forurensning og bremsevirkningen.'),
  ctl:[{k:'rwycc',label:'RWYCC',min:0,max:6,step:1,f:v=>String(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const R=[[6,t2('Dry','Tørr'),'—',C.green],[5,t2('Wet (≤ 3 mm), frost','Våt (≤ 3 mm), rim'),'GOOD',C.green],[4,t2('Compacted snow, OAT ≤ −15 °C','Kompakt snø, OAT ≤ −15 °C'),'GOOD TO MEDIUM','#9BD36B'],[3,t2('Slippery wet, dry/wet snow > 3 mm, compacted snow','Glatt våt, tørr/våt snø > 3 mm, kompakt snø'),'MEDIUM',C.amber],[2,t2('Standing water or slush > 3 mm','Stående vann eller sørpe > 3 mm'),'MEDIUM TO POOR','#E58F3A'],[1,t2('Ice','Is'),'POOR',C.red],[0,t2('Wet ice, water on compacted snow','Våt is, vann på kompakt snø'),'LESS THAN POOR','#B02A1E']];
    const x0=W*.04, w=W*.92, rh=(H*.86)/7; R.forEach(([c,t,b,col],i)=>{ const y=H*.07+i*rh, on=c===S.rwycc; U.panel(g,x0,y,w,rh-4,{r:5,bg:on?'rgba(255,255,255,.1)':'rgba(255,255,255,.03)',bd:on?col:'rgba(255,255,255,.06)'});
      U.txt(g,String(c),x0+22,y+rh*.62,{al:'center',col,size:16,mono:true,w:800}); U.txt(g,L(t),x0+48,y+rh*.62,{col:on?C.white:C.dim,size:X.ph?10:12.5,w:on?650:500}); if(!X.ph) U.txt(g,b,x0+w-12,y+rh*.62,{al:'right',col,size:12,mono:true,w:700}); }); },
  chip:S=>[['RWYCC',String(S.rwycc)],[t2('Braking','Bremsing'),['LESS THAN POOR','POOR','MEDIUM TO POOR','MEDIUM','GOOD TO MEDIUM','GOOD','—'][S.rwycc]]]},

 {k:'aqua',t:t2('Aquaplaning','Vannplaning'),
  d:t2('On standing water or slush the tyre can ride up on a wedge of water and lose contact with the runway: <em>aquaplaning</em>. Braking and steering then almost vanish. It starts above a speed set by the tyre pressure, roughly <em>9 × √(tyre pressure in psi)</em> knots for a rolling tyre, and lower, about 7.7 × √p, for a tyre that is not yet spinning at touchdown. Firm touchdowns, smooth braking and reverse thrust help.','På stående vann eller sørpe kan dekket gli opp på en kile av vann og miste kontakten med banen: <em>vannplaning</em>. Bremsing og styring forsvinner da nesten. Det starter over en fart som bestemmes av dekktrykket, omtrent <em>9 × √(dekktrykk i psi)</em> knop for et dekk som ruller, og lavere, omtrent 7,7 × √p, for et dekk som ennå ikke spinner ved landing. Faste landinger, jevn bremsing og reversskyv hjelper.'),
  fx:t2('V aquaplaning ≈ 9 × √p (rolling) · ≈ 7.7 × √p (non-rotating) · p in psi · speed in kt','V vannplaning ≈ 9 × √p (rullende) · ≈ 7,7 × √p (ikke-roterende) · p i psi · fart i kt'),
  look:t2('A tyre on a wet runway. Above the aquaplaning speed a wedge of water lifts it off. Change the tyre pressure.','Et dekk på en våt bane. Over vannplaningsfarten løfter en kile av vann det opp. Endre dekktrykket.'),
  ctl:[{k:'psi',label:t2('Tyre pressure','Dekktrykk'),min:30,max:220,step:5,f:v=>v+' psi'}],
  draw(g,W,H,S,X){ bg(g,W,H); const v1=9*Math.sqrt(S.psi), v2=7.7*Math.sqrt(S.psi), tm=red()?.5:(X.tm%8)/8, gs=40+tm*120, lift=gs>v1?Math.min(1,(gs-v1)/20):0, gy=H*.7, cx=W*.4, r=Math.min(W,H)*.18;
    g.fillStyle='#2b3034'; g.fillRect(0,gy,W,H-gy); g.fillStyle='rgba(127,198,238,.45)'; g.fillRect(0,gy-6,W,6);
    if(lift>0){ g.beginPath(); g.moveTo(cx+r*.2,gy-6); g.lineTo(cx+r*1.2,gy-6); g.lineTo(cx+r*.45,gy-6-lift*r*.3); g.closePath(); g.fill(); }
    const cy=gy-6-r-lift*r*.12; U.dot(g,cx,cy,r,'#15191c','#3a4249',6); U.dot(g,cx,cy,r*.45,'#596470');
    U.txt(g,nf(gs,0)+' kt',cx,cy-r-14,{al:'center',col:lift?C.red:C.ink,size:16,mono:true,w:700});
    if(!X.ph){ U.txt(g,L(t2('rolling tyre','rullende dekk')),W*.75,H*.3,{col:C.dim,size:12}); U.txt(g,nf(v1,0)+' kt',W*.75,H*.37,{col:C.amber,size:20,mono:true,w:700}); U.txt(g,L(t2('non-rotating','ikke-roterende')),W*.75,H*.47,{col:C.dim,size:12}); U.txt(g,nf(v2,0)+' kt',W*.75,H*.54,{col:C.red,size:20,mono:true,w:700}); }
    if(lift) U.pill(g,L(t2('AQUAPLANING','VANNPLANING')),cx,H*.12,{al:'center',col:C.red,size:13,bg:'rgba(80,18,14,.9)'}); },
  chip:S=>[[t2('Rolling','Rullende'),nf(9*Math.sqrt(S.psi),0)+' kt'],[t2('Non-rotating','Ikke-roterende'),nf(7.7*Math.sqrt(S.psi),0)+' kt']]}
 ]};

/* =====================================================================================
   OPERATIONS · ALTERNATES, FUEL AND MINIMA
   ===================================================================================== */
const req={k:'req',t:t2('Alternates, fuel and minima','Alternativer, drivstoff og minima'),d:t2('Take-off and destination alternates, the fuel you must carry, and the approach ban.','Avgangs- og destinasjonsalternativ, drivstoffet du må ha, og innflygingsforbudet.'),
 S:{eng:2,trip:4000,ff:2400,cont:'5'},
 steps:[
 {k:'toalt',t:t2('Take-off alternate','Avgangsalternativ'),
  d:t2('If the weather at the departure airport is too poor to come back and land there after an engine failure, you need a <em>take-off alternate</em> close by. For a twin it must be within <em>one hour</em> of flight at the one-engine-inoperative cruise speed in still air; for three or four engines, within <em>two hours</em>. Its weather must be good enough at the time you could arrive.','Er været på avgangsplassen for dårlig til å komme tilbake og lande der etter en motorstans, trenger du et <em>avgangsalternativ</em> i nærheten. For et tomotors fly må det ligge innenfor <em>én time</em> flyging med marsjfart på én motor i stille luft; for tre eller fire motorer innenfor <em>to timer</em>. Været der må være godt nok når du kan komme fram.'),
  fx:t2('twin: ≤ 1 h at OEI cruise speed (still air) · 3–4 engines: ≤ 2 h (all engines operating cruise speed)','tomotors: ≤ 1 t med OEI-marsjfart (stille luft) · 3–4 motorer: ≤ 2 t (marsjfart med alle motorer)'),
  look:t2('The circle within which a take-off alternate must lie, for a twin or a four-engine aircraft.','Sirkelen et avgangsalternativ må ligge innenfor, for et tomotors eller et firemotors fly.'),
  seg:[{k:'eng',label:t2('Engines','Motorer'),items:[[2,t2('Two','To')],[4,t2('Three or four','Tre eller fire')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const cx=W*.38, cy=H*.52, R=Math.min(W,H)*(S.eng===2?.22:.42)*X.a;
    U.dot(g,cx,cy,R,'rgba(113,204,147,.12)',C.green,1.6); U.dot(g,cx,cy,6,C.amber); U.pill(g,L(t2('departure (below landing minima)','avgang (under landingsminima)')),cx,cy+20,{al:'center',col:C.amber,size:11});
    U.dot(g,cx+Math.min(W,H)*.3,cy-Math.min(W,H)*.12,6,C.blue); U.pill(g,'ALTN',cx+Math.min(W,H)*.3+10,cy-Math.min(W,H)*.12-14,{col:C.blue,size:11,mono:true});
    U.txt(g,S.eng===2?L(t2('1 hour, one engine inoperative','1 time, én motor ute')):L(t2('2 hours','2 timer')),cx,cy-R-10,{al:'center',col:C.green,size:13,w:700}); }},

 {k:'dalt',t:t2('Destination alternate and planning minima','Destinasjonsalternativ og planleggingsminima'),
  d:t2('An IFR flight normally needs at least one <em>destination alternate</em>, so there is somewhere to go if the destination closes. The forecast weather at destination and alternate must be at or above the <em>planning minima</em> for a period around the expected arrival, and those are higher than the minima you may land with, to leave a margin for the forecast being wrong. In special cases, such as short flights with two separate runways and good weather, or an isolated destination with extra fuel, the rules allow no alternate.','En IFR-flyging trenger normalt minst ett <em>destinasjonsalternativ</em>, så du har et sted å dra hvis destinasjonen stenger. Værprognosen for destinasjon og alternativ må være på eller over <em>planleggingsminima</em> i en periode rundt forventet ankomst, og de er høyere enn minimaene du kan lande med, for å gi margin for at prognosen tar feil. I spesielle tilfeller, som korte turer med to separate rullebaner og godt vær, eller en isolert destinasjon med ekstra drivstoff, tillater reglene at du ikke har alternativ.'),
  fx:t2('IFR: destination alternate required (with exceptions) · forecast ≥ planning minima around ETA · planning minima > landing minima','IFR: destinasjonsalternativ kreves (med unntak) · prognose ≥ planleggingsminima rundt ETA · planleggingsminima > landingsminima'),
  look:t2('A route with its destination and alternate, and the time window around arrival in which the forecast must be good enough.','En rute med destinasjon og alternativ, og tidsvinduet rundt ankomst der prognosen må være god nok.'),
  draw(g,W,H,S,X){ bg(g,W,H); const a=[W*.1,H*.6], d=[W*.7,H*.45], al=[W*.86,H*.75];
    U.line(g,a[0],a[1],d[0],d[1],C.amber,2.2); U.line(g,d[0],d[1],al[0],al[1],C.blue,2,[6,5]);
    [[a,'DEP',C.ink],[d,'DEST',C.amber],[al,'ALTN',C.blue]].forEach(([p,n,c])=>{ U.dot(g,p[0],p[1],6,c); U.pill(g,n,p[0],p[1]-18,{al:'center',col:c,size:11,mono:true}); });
    const x0=W*.1, x1=W*.9, y=H*.16, k=(x1-x0)/6; U.line(g,x0,y,x1,y,'rgba(255,255,255,.3)',1); for(let h=0;h<=6;h++) U.txt(g,'+'+h+' h',x0+h*k,y+18,{al:'center',col:C.dim2,size:9.5,mono:true});
    g.save(); g.globalAlpha=.25; g.fillStyle=C.green; g.fillRect(x0+3*k,y-12,2*k,24); g.restore(); U.dot(g,x0+4*k,y,5,C.amber); U.txt(g,'ETA',x0+4*k,y-18,{al:'center',col:C.amber,size:11,mono:true});
    U.txt(g,L(t2('forecast ≥ planning minima','prognose ≥ planleggingsminima')),x0+4*k,y+36,{al:'center',col:C.green,size:11}); }},

 {k:'fuel',t:t2('The fuel you must carry','Drivstoffet du må ha'),
  d:t2('Fuel is planned in layers, each for a reason: <em>taxi</em> fuel; <em>trip</em> fuel to the destination; <em>contingency</em> for the unexpected, usually 5 % of trip (but at least 5 minutes of holding); <em>alternate</em> fuel to go around and fly to the alternate; <em>final reserve</em>, 30 minutes of holding at 1500 ft for a turbine aircraft, which you should never have to use; then any <em>additional</em> fuel the rules require and <em>extra</em> fuel at the commander’s discretion.','Drivstoffet planlegges i lag, hvert med en grunn: <em>taksedrivstoff</em>; <em>turdrivstoff</em> til destinasjonen; <em>reserve for det uventede</em> (contingency), vanligvis 5 % av turen (men minst 5 minutter venting); <em>alternativdrivstoff</em> for å gå rundt og fly til alternativet; <em>endelig reserve</em>, 30 minutter venting i 1500 ft for et turbinfly, som du aldri skal måtte bruke; så eventuelt <em>tilleggsdrivstoff</em> reglene krever og <em>ekstra</em> drivstoff etter fartøysjefens skjønn.'),
  fx:t2('taxi + trip + contingency (5 %, ≥ 5 min) + alternate + final reserve (30 min at 1500 ft, turbine) + additional + extra','takse + tur + contingency (5 %, ≥ 5 min) + alternativ + endelig reserve (30 min i 1500 ft, turbin) + tillegg + ekstra'),
  look:t2('The fuel stack for a trip, with each layer to scale. Change the trip fuel and the holding fuel flow.','Drivstoffstabelen for en tur, med hvert lag i målestokk. Endre turdrivstoffet og forbruket under venting.'),
  ctl:[{k:'trip',label:t2('Trip fuel','Turdrivstoff'),min:1000,max:20000,step:100,f:v=>nf(v,0)+' kg'},{k:'ff',label:t2('Holding fuel flow','Forbruk under venting'),min:1000,max:6000,step:100,f:v=>nf(v,0)+' kg/h'}],
  draw(g,W,H,S,X){ bg(g,W,H); const cont=Math.max(S.trip*.05,S.ff*5/60), fr=S.ff*.5, alt=S.trip*.25, L_=[[t2('Taxi','Takse'),200,C.dim],[t2('Trip','Tur'),S.trip,C.blue],[t2('Contingency','Contingency'),cont,C.green],[t2('Alternate','Alternativ'),alt,C.violet],[t2('Final reserve','Endelig reserve'),fr,C.red]];
    const tot=L_.reduce((s,x)=>s+x[1],0), x=W*.3, w=W*.22, yb=H*.92, k=(H*.8)/tot; let y=yb;
    L_.forEach(([t,v,c])=>{ const h=v*k*X.a; U.rr(g,x,y-h,w,Math.max(1,h-2),3); g.fillStyle=c; g.globalAlpha=.75; g.fill(); g.globalAlpha=1; if(h>14) U.txt(g,L(t)+'  '+nf(v,0)+' kg',x+w+12,y-h/2+4,{col:c,size:12,w:600}); y-=h; });
    U.txt(g,L(t2('Total','Totalt'))+' '+nf(tot,0)+' kg',x+w/2,y-10,{al:'center',col:C.white,size:13,mono:true,w:700}); },
  chip:S=>{ const cont=Math.max(S.trip*.05,S.ff*5/60); return [[t2('Contingency','Contingency'),nf(cont,0)+' kg'],[t2('Final reserve','Endelig reserve'),nf(S.ff*.5,0)+' kg']]; }},

 {k:'ban',t:t2('The approach ban','Innflygingsforbudet'),
  d:t2('You may start an approach whatever the weather, but you must <em>not continue it below 1000 ft above the aerodrome</em> (or into the final approach segment) if the reported RVR or visibility is below the minimum for that approach. If the reported value drops below the minimum <em>after</em> you have passed that point, you may continue to the decision altitude or minimum descent altitude, and land only if you have the required visual reference.','Du kan begynne en innflyging uansett vær, men du må <em>ikke fortsette under 1000 ft over flyplassen</em> (eller inn i sluttinnflygingssegmentet) hvis rapportert RVR eller sikt er under minimum for innflygingen. Faller den rapporterte verdien under minimum <em>etter</em> at du har passert det punktet, kan du fortsette til beslutningshøyden eller minste nedstigningshøyde, og lande bare hvis du har den visuelle referansen som kreves.'),
  fx:t2('reported RVR/VIS < minimum: no continuation below 1000 ft AAL · drops below after passing 1000 ft: continue to DA/MDA · land only with visual reference','rapportert RVR/sikt < minimum: ikke fortsett under 1000 ft over flyplassen · faller under etter 1000 ft: fortsett til DA/MDA · land bare med visuell referanse'),
  look:t2('An approach profile with the 1000 ft gate. Before the gate the reported visibility decides; after it, only your own visual reference at the minimum does.','En innflygingsprofil med porten i 1000 ft. Før porten avgjør rapportert sikt; etter den bare din egen visuelle referanse ved minimum.'),
  draw(g,W,H,S,X){ const gy=H*.86; sky(g,W,H,gy); const tx=W*.88, x0=W*.06, ky=(gy-H*.12)/3000, kx=(tx-x0)/10, gp=d=>gy-d*318*ky;
    U.line(g,x0,gp(10),tx,gy,C.amber,2.2); const gx=tx-1000/318*kx; U.line(g,gx,H*.1,gx,gy,C.green,2,[6,4]); U.pill(g,'1000 ft AAL',gx,H*.1,{al:'center',col:C.green,size:11,mono:true});
    U.txt(g,L(t2('reported RVR/VIS decides','rapportert RVR/sikt avgjør')),(x0+gx)/2,H*.22,{al:'center',col:C.green,size:12,w:600}); U.txt(g,L(t2('continue to DA/MDA','fortsett til DA/MDA')),(gx+tx)/2,H*.22,{al:'center',col:C.amber,size:12,w:600});
    const k=red()?.5:(X.tm%9)/9, px=x0+(tx-x0)*k; plane(g,px,gy-(tx-px)/kx*318*ky,90,Math.min(W,H)*.035,C.white); g.fillStyle='#2b3034'; g.fillRect(tx-6,gy,W*.1,6); }}
 ]};

/* =====================================================================================
   OPERATIONS · SPECIAL AND EMERGENCY
   ===================================================================================== */
const special={k:'special',t:t2('Special and emergency operations','Spesielle operasjoner og nød'),d:t2('Wind shear, EDTO, dangerous goods, and smoke, fire and decompression.','Vindskjær, EDTO, farlig gods, og røyk, brann og dekompresjon.'),
 S:{ws:'dec',edto:120,dg:9,em:'smoke'},
 steps:[
 {k:'wshear',t:t2('Wind shear','Vindskjær'),
  d:t2('Wind shear is a sudden change of wind along your path. A gain of headwind first makes the aircraft rise and speed up (<em>performance increasing</em>); a loss of headwind or a downdraught makes it sink and slow down (<em>performance decreasing</em>), the dangerous kind near the ground, as under a microburst. Avoid it if reported. If you meet it: <em>maximum thrust, wings level, pitch to the wind shear guidance or up to the stall warning</em>, and do not change the gear or flaps until you are clear.','Vindskjær er en plutselig endring av vinden langs banen din. En økning i motvind får først flyet til å stige og øke farten (<em>ytelsesøkende</em>); et tap av motvind eller en nedvind får det til å synke og miste fart (<em>ytelsesreduserende</em>), den farlige typen nær bakken, som under en mikroburst. Unngå den hvis den er rapportert. Møter du den: <em>maks skyv, vingene vannrett, stamp opp etter vindskjærveiledningen eller til stallvarselet</em>, og ikke endre understell eller klaffer før du er ute av den.'),
  fx:t2('headwind gain: IAS ↑, rises · headwind loss / downdraught: IAS ↓, sinks · recovery: TOGA, wings level, pitch to guidance or stall warning, no configuration change','økt motvind: IAS ↑, stiger · tap av motvind / nedvind: IAS ↓, synker · gjenoppretting: TOGA, vingene vannrett, stamp etter veiledning eller stallvarsel, ingen konfigurasjonsendring'),
  look:t2('An approach through a microburst: headwind first, then downdraught and tailwind. The path and IAS show what happens without a recovery.','En innflyging gjennom en mikroburst: først motvind, så nedvind og medvind. Banen og IAS viser hva som skjer uten gjenoppretting.'),
  draw(g,W,H,S,X){ const gy=H*.86; sky(g,W,H,gy); const mx=W*.55, tm=red()?.7:(X.tm%8)/8;
    for(let i=-3;i<=3;i++){ U.arrow(g,mx+i*W*.04,H*.12,mx+i*W*.04,gy-H*.2,'rgba(127,198,238,.5)',{lw:2}); }
    U.arrow(g,mx-W*.05,gy-H*.12,mx-W*.25,gy-H*.12,'rgba(127,198,238,.6)',{lw:2}); U.arrow(g,mx+W*.05,gy-H*.12,mx+W*.25,gy-H*.12,'rgba(127,198,238,.6)',{lw:2});
    const path=x=>{ const t=(x-W*.05)/(W*.9); const nom=H*.2+t*(gy-H*.24-H*.2); const dev=x<mx-W*.12?0:x<mx-W*.04?-Math.sin((x-(mx-W*.12))/(W*.08)*Math.PI/2)*H*.06:x<mx+W*.15?-H*.06+((x-(mx-W*.04))/(W*.19))*H*.2:H*.14; return nom+dev; };
    const p=[]; for(let x=W*.05;x<=W*.05+W*.9*tm;x+=4) p.push([x,path(x)]); U.poly(g,p,C.amber,2.2); U.line(g,W*.05,H*.2,W*.95,gy-H*.04,'rgba(255,255,255,.25)',1,[6,5]);
    const px=W*.05+W*.9*tm; plane(g,px,path(px),90,Math.min(W,H)*.035,C.white);
    const ias=px<mx-W*.12?140:px<mx-W*.04?155:px<mx+W*.15?125:115; U.pill(g,'IAS '+ias+' kt',W*.06,H*.08,{col:ias<135?C.red:ias>145?C.green:C.ink,size:12,mono:true}); }},

 {k:'edto',t:t2('EDTO (ETOPS)','EDTO (ETOPS)'),
  d:t2('A twin-engined airliner normally stays within <em>60 minutes</em> of an adequate airport, at the one-engine-inoperative cruise speed in still air, so that after an engine failure it can land soon. To fly further from land, over oceans or the Arctic, the operator needs an <em>EDTO (ETOPS) approval</em> for a longer time, such as 120 or 180 minutes, with extra requirements on the engines, systems, maintenance, crew and fuel.','Et tomotors trafikkfly holder seg normalt innenfor <em>60 minutter</em> fra en egnet flyplass, med marsjfart på én motor i stille luft, slik at det kan lande snart etter en motorstans. For å fly lenger fra land, over hav eller Arktis, trenger operatøren en <em>EDTO (ETOPS)-godkjenning</em> for lengre tid, som 120 eller 180 minutter, med ekstra krav til motorer, systemer, vedlikehold, besetning og drivstoff.'),
  fx:t2('twin beyond 60 min (OEI speed, still air) from an adequate aerodrome → EDTO approval (e.g. 120, 180 min)','tomotors utover 60 min (OEI-fart, stille luft) fra egnet flyplass → EDTO-godkjenning (f.eks. 120, 180 min)'),
  look:t2('Circles of the chosen diversion time round three airports on the North Atlantic, and whether the track stays inside them.','Sirkler med valgt avledningstid rundt tre flyplasser i Nord-Atlanteren, og om tracken holder seg innenfor.'),
  ctl:[{k:'edto',label:t2('Diversion time','Avledningstid'),min:60,max:180,step:30,f:v=>v+' min'}],
  draw(g,W,H,S,X){ g.fillStyle='#0f2131'; g.fillRect(0,0,W,H); const A=[[W*.12,H*.45,'BGO'],[W*.48,H*.25,'KEF'],[W*.86,H*.5,'YQX']], R=Math.min(W,H)*.0027*S.edto*X.a;
    g.fillStyle='#2a3a33'; [[W*.08,H*.42,W*.08],[W*.48,H*.25,W*.06],[W*.9,H*.55,W*.1]].forEach(([x,y,r])=>{ g.beginPath(); g.ellipse(x,y,r,r*.7,0,0,7); g.fill(); });
    A.forEach(([x,y,n])=>{ U.dot(g,x,y,R,'rgba(113,204,147,.12)','rgba(113,204,147,.6)',1.3); U.dot(g,x,y,4,C.amber); U.pill(g,n,x+8,y-12,{col:C.amber,size:10.5,mono:true}); });
    const tr=[[W*.12,H*.45],[W*.48,H*.5],[W*.86,H*.5]]; U.poly(g,tr,C.white,2,[6,4]);
    let ok=true; for(let i=0;i<tr.length-1;i++) for(let t=0;t<=1;t+=.02){ const x=tr[i][0]+(tr[i+1][0]-tr[i][0])*t, y=tr[i][1]+(tr[i+1][1]-tr[i][1])*t; if(!A.some(([ax,ay])=>Math.hypot(x-ax,y-ay)<=R)) ok=false; } U.pill(g,ok?L(t2('route covered','ruten er dekket')):L(t2('gap: this route needs a longer EDTO time','hull: ruten trenger lengre EDTO-tid')),W*.5,H*.9,{al:'center',col:ok?C.green:C.red,size:12}); }},

 {k:'dg',t:t2('Dangerous goods','Farlig gods'),
  d:t2('Some cargo can cause fire, toxic fumes or worse if it leaks. <em>Dangerous goods</em> are grouped in <em>nine classes</em> and may only be carried packed, labelled and loaded by the rules; some are forbidden on any aircraft. The commander must be told in writing what is on board and where, on the <em>NOTOC</em>. Lithium batteries, in class 9, are the most common cause of fires in the cabin today.','Noe last kan forårsake brann, giftig røyk eller verre hvis den lekker. <em>Farlig gods</em> er delt i <em>ni klasser</em> og kan bare fraktes pakket, merket og lastet etter reglene; noe er forbudt på alle fly. Fartøysjefen skal få skriftlig beskjed om hva som er om bord og hvor, på <em>NOTOC</em>. Litiumbatterier, i klasse 9, er i dag den vanligste årsaken til branner i kabinen.'),
  fx:t2('9 classes · NOTOC to the commander · some forbidden · lithium batteries: class 9','9 klasser · NOTOC til fartøysjefen · noe forbudt · litiumbatterier: klasse 9'),
  look:t2('The nine hazard classes as diamond labels. Pick one.','De ni fareklassene som diamantmerker. Velg én.'),
  ctl:[{k:'dg',label:t2('Class','Klasse'),min:1,max:9,step:1,f:v=>String(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const N=[t2('Explosives','Eksplosiver'),t2('Gases','Gasser'),t2('Flammable liquids','Brennbare væsker'),t2('Flammable solids','Brennbare faste stoffer'),t2('Oxidisers, peroxides','Oksiderende stoffer, peroksider'),t2('Toxic, infectious','Giftige, smittefarlige'),t2('Radioactive','Radioaktive'),t2('Corrosives','Etsende'),t2('Miscellaneous (e.g. lithium batteries)','Diverse (f.eks. litiumbatterier)')];
    const C9=['#F08A24','#3BA55C','#E0393E','#E0393E','#F2C230','#F4F7F9','#F2C230','#F4F7F9','#F4F7F9'], cols=X.ph?3:9, s=Math.min(W/(cols+1),H*.16);
    for(let i=0;i<9;i++){ const x=X.ph?W*(.2+(i%3)*.3):W*(.06+i*.11), y=X.ph?H*(.2+Math.floor(i/3)*.2):H*.35, on=i+1===S.dg; g.save(); g.translate(x,y); g.rotate(Math.PI/4); g.fillStyle=C9[i]; g.globalAlpha=on?1:.35; g.fillRect(-s*.35,-s*.35,s*.7,s*.7); g.strokeStyle=on?C.white:'#111'; g.lineWidth=on?3:1; g.strokeRect(-s*.35,-s*.35,s*.7,s*.7); g.restore();
      U.txt(g,String(i+1),x,y+s*.3,{al:'center',col:'#111',size:13,w:800,mono:true}); }
    U.pill(g,L(t2('Class ','Klasse '))+S.dg+': '+L(N[S.dg-1]),W*.5,X.ph?H*.85:H*.7,{al:'center',col:C.white,size:13,fit:W}); }},

 {k:'emerg',t:t2('Smoke, fire and decompression','Røyk, brann og dekompresjon'),
  d:t2('In an emergency the order is always the same: <em>aviate, navigate, communicate</em>. With smoke or fumes, the crew puts on <em>oxygen masks at 100 % and smoke goggles</em> first, then establishes communication, removes the source if it can, and <em>lands at the nearest suitable airport</em>. In a decompression: masks on, then an <em>emergency descent</em> to 10 000 ft or the minimum safe altitude if higher.','I en nødsituasjon er rekkefølgen alltid den samme: <em>fly, naviger, kommuniser</em>. Ved røyk eller damp tar besetningen først på <em>oksygenmasker på 100 % og røykbriller</em>, etablerer så kommunikasjon, fjerner kilden hvis mulig, og <em>lander på nærmeste egnede flyplass</em>. Ved dekompresjon: masker på, så <em>nødnedstigning</em> til 10 000 ft eller minste sikre høyde hvis den er høyere.'),
  fx:t2('masks first · aviate, navigate, communicate · smoke: land at the nearest suitable airport · decompression: emergency descent to 10 000 ft or MSA','masker først · fly, naviger, kommuniser · røyk: land på nærmeste egnede flyplass · dekompresjon: nødnedstigning til 10 000 ft eller MSA'),
  look:t2('The first actions in order for two emergencies.','De første tiltakene i rekkefølge for to nødsituasjoner.'),
  seg:[{k:'em',label:t2('Emergency','Nødsituasjon'),items:[['smoke',t2('Smoke / fire','Røyk / brann')],['decomp',t2('Decompression','Dekompresjon')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const L1=S.em==='smoke'?[[t2('1  Oxygen masks 100 %, smoke goggles','1  Oksygenmasker 100 %, røykbriller'),C.red],[t2('2  Crew communication established','2  Kommunikasjon i besetningen'),C.amber],[t2('3  MAYDAY, turn towards nearest suitable airport','3  MAYDAY, sving mot nærmeste egnede flyplass'),C.amber],[t2('4  Smoke / fire procedure: remove the source','4  Røyk-/brannprosedyre: fjern kilden'),C.blue],[t2('5  Land as soon as possible, prepare evacuation','5  Land så snart som mulig, forbered evakuering'),C.blue]]
     :[[t2('1  Oxygen masks on, 100 %','1  Oksygenmasker på, 100 %'),C.red],[t2('2  Crew communication established','2  Kommunikasjon i besetningen'),C.amber],[t2('3  Emergency descent: thrust idle, speed brakes','3  Nødnedstigning: skyv tomgang, luftbremser'),C.amber],[t2('4  MAYDAY, squawk 7700 if needed','4  MAYDAY, squawk 7700 om nødvendig'),C.blue],[t2('5  Level at 10 000 ft or MSA, then divert','5  Flat ut i 10 000 ft eller MSA, og så avled'),C.blue]];
    sheet(g,W*.06,H*.14,W*.88,L1.map(([t,c])=>[L(t),c,false]),{lh:X.ph?30:40,size:X.ph?11:14}); }}
 ]};

/* =====================================================================================
   COMMUNICATIONS · RADIO
   ===================================================================================== */
const radio={k:'radio',t:t2('Radio communication','Radiokommunikasjon'),d:t2('Spelling and numbers, the first call, readback, distress and urgency, and radio failure.','Bokstavering og tall, første kall, tilbakelesing, nød og il, og radiosvikt.'),
 S:{ex:'fl',em:'may',rf:'ifr'},
 steps:[
 {k:'alpha',t:t2('Spelling and numbers','Bokstavering og tall'),
  d:t2('Radio is noisy, so letters and numbers are spoken in a fixed way that cannot be confused. Letters use the <em>ICAO alphabet</em>: Alfa, Bravo, Charlie…. Some numbers are pronounced specially: <em>TREE</em> (3), <em>FOW-er</em> (4), <em>FIFE</em> (5), <em>NIN-er</em> (9). Most numbers are said digit by digit; altitudes use whole thousands and hundreds; headings always have three digits, and frequencies say <em>DAY-SEE-MAL</em>.','Radio har mye støy, så bokstaver og tall sies på en fast måte som ikke kan forveksles. Bokstavene bruker <em>ICAO-alfabetet</em>: Alfa, Bravo, Charlie …. Noen tall uttales spesielt: <em>TREE</em> (3), <em>FOW-er</em> (4), <em>FIFE</em> (5), <em>NIN-er</em> (9). De fleste tall sies siffer for siffer; høyder bruker hele tusen og hundre; kurser har alltid tre sifre, og frekvenser sier <em>DAY-SEE-MAL</em>.'),
  fx:t2('3 TREE · 4 FOW-er · 5 FIFE · 9 NIN-er · 1000 TOU-SAND · . DAY-SEE-MAL · heading 050 = "zero fife zero"','3 TREE · 4 FOW-er · 5 FIFE · 9 NIN-er · 1000 TOU-SAND · . DAY-SEE-MAL · kurs 050 = «zero fife zero»'),
  look:t2('How common items are written and how they are spoken on the radio. Pick an example.','Hvordan vanlige ting skrives og hvordan de sies på radio. Velg et eksempel.'),
  seg:[{k:'ex',label:t2('Example','Eksempel'),items:[['fl','FL'],['alt',t2('Altitude','Høyde')],['hdg',t2('Heading','Kurs')],['frq',t2('Frequency','Frekvens')],['cs',t2('Callsign','Kallesignal')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const E={fl:['FL 350','FLIGHT LEVEL TREE FIFE ZERO'],alt:['2 500 ft','TOO TOUSAND FIFE HUNDRED FEET'],hdg:['HDG 090','HEADING ZERO NIN-ER ZERO'],frq:['118.300','WUN WUN AIT DAY-SEE-MAL TREE'],cs:['LN-ABC','LIMA NOVEMBER ALFA BRAVO CHARLIE']}[S.ex];
    U.txt(g,E[0],W*.5,H*.32,{al:'center',col:C.white,size:X.ph?26:40,mono:true,w:700}); U.arrow(g,W*.5,H*.4,W*.5,H*.52,C.dim,{lw:2});
    U.wrap(g,E[1],W*.08,H*.62,W*.84,{col:C.amber,size:X.ph?14:20,mono:true,w:700,lh:X.ph?20:28});
    if(!X.ph){ const A='ALFA BRAVO CHARLIE DELTA ECHO FOXTROT GOLF HOTEL INDIA JULIETT KILO LIMA MIKE NOVEMBER OSCAR PAPA QUEBEC ROMEO SIERRA TANGO UNIFORM VICTOR WHISKEY X-RAY YANKEE ZULU'; U.wrap(g,A,W*.06,H*.1,W*.88,{col:C.dim2,size:10.5,mono:true,lh:15}); } }},

 {k:'call',t:t2('Callsigns and the first call','Kallesignaler og første kall'),
  d:t2('Every call follows the same order: <em>who you are calling, who you are</em>, then the message. On first contact give your position and level and what you want. You may shorten a registration callsign, such as LN-ABC to LN-BC, <em>only after the ground station has done so</em>; airline callsigns are never shortened. Listen before you transmit, and keep it short.','Hvert kall følger samme rekkefølge: <em>hvem du kaller, hvem du er</em>, og så meldingen. Ved første kontakt gir du posisjon og høyde og hva du vil. Du kan forkorte et registreringskallesignal, som LN-ABC til LN-BC, <em>bare etter at bakkestasjonen har gjort det</em>; flyselskapenes kallesignaler forkortes aldri. Lytt før du sender, og fatt deg i korthet.'),
  fx:t2('station called → own callsign → message (position, level, request) · abbreviate only after ATC does','stasjonen du kaller → eget kallesignal → melding (posisjon, høyde, ønske) · forkort bare etter at ATC har gjort det'),
  look:t2('A first call broken into its parts.','Et første kall delt opp i delene.'),
  draw(g,W,H,S,X){ bg(g,W,H); const P=[[t2('Who you call','Hvem du kaller'),'Farris Approach',C.blue],[t2('Who you are','Hvem du er'),'LN-ABC',C.green],[t2('Where','Hvor'),'Tønsberg',C.amber],[t2('Level','Høyde'),'2500 ft',C.amber],[t2('Request','Ønske'),'request crossing CTR',C.violet]];
    const x0=W*.06, w=W*.88, h=(H*.8)/5; P.forEach(([t,v,c],i)=>{ const y=H*.1+i*h; U.panel(g,x0,y,w,h-8,{r:6,bg:'rgba(255,255,255,.04)',bd:c}); U.txt(g,L(t),x0+14,y+h*.38,{col:C.dim,size:11}); U.txt(g,v,x0+14,y+h*.38+20,{col:c,size:X.ph?13:16,mono:true,w:700}); }); }},

 {k:'read',t:t2('Readback','Tilbakelesing'),
  d:t2('Some parts of a message must be <em>read back</em> word for word, because a misunderstanding could be dangerous: route clearances, anything about entering, landing on, taking off from, crossing or holding short of a <em>runway</em>, altimeter settings, squawk codes, frequencies, levels, headings and speeds, and the transition level. End the readback with your callsign. If the controller hears a mistake, they correct it; silence means it was right.','Noen deler av en melding skal <em>leses tilbake</em> ord for ord, fordi en misforståelse kan være farlig: ruteklareringer, alt om å kjøre inn på, lande på, ta av fra, krysse eller vente før en <em>rullebane</em>, høydemålerinnstillinger, squawk-koder, frekvenser, nivåer, kurser og farter, og overgangsnivået. Avslutt tilbakelesingen med kallesignalet ditt. Hører flygelederen en feil, retter de den; stillhet betyr at den var riktig.'),
  fx:t2('read back: clearances · runway instructions · QNH · squawk · frequency · level · heading · speed · transition level','les tilbake: klareringer · rullebaneinstrukser · QNH · squawk · frekvens · nivå · kurs · fart · overgangsnivå'),
  look:t2('An instruction from the tower and a correct readback.','En instruks fra tårnet og en riktig tilbakelesing.'),
  draw(g,W,H,S,X){ bg(g,W,H); const sz=X.ph?12:15, x0=W*.06, w=W*.88;
    U.panel(g,x0,H*.12,w,H*.3,{r:8,bg:'#05080b'}); U.txt(g,'TWR',x0+14,H*.12+22,{col:C.dim,size:11,mono:true}); U.wrap(g,'LN-BC, hold short runway 19, QNH 1012, after departing traffic line up runway 19',x0+14,H*.12+50,w-28,{col:C.white,size:sz,mono:true,lh:22});
    U.panel(g,x0,H*.52,w,H*.3,{r:8,bg:'rgba(113,204,147,.08)',bd:'rgba(113,204,147,.5)'}); U.txt(g,L(t2('You','Du')),x0+14,H*.52+22,{col:C.green,size:11,mono:true}); U.wrap(g,'Holding short runway 19, QNH 1012, after the departing traffic line up runway 19, LN-BC',x0+14,H*.52+50,w-28,{col:C.green,size:sz,mono:true,lh:22}); }},

 {k:'mayday',t:t2('Distress and urgency','Nød og il'),
  d:t2('Two levels of emergency call. <em>MAYDAY, MAYDAY, MAYDAY</em> is <em>distress</em>: grave and imminent danger, immediate help needed. <em>PAN PAN, PAN PAN, PAN PAN</em> is <em>urgency</em>: a serious condition, but no immediate danger. Say it on the frequency you are on, or on <em>121.5 MHz</em>, and squawk 7700 if needed. Then: station, callsign, the problem, your intentions, position, level and heading, and any other useful details.','To nivåer av nødmelding. <em>MAYDAY, MAYDAY, MAYDAY</em> er <em>nød</em>: alvorlig og overhengende fare, behov for hjelp straks. <em>PAN PAN, PAN PAN, PAN PAN</em> er <em>il</em>: en alvorlig situasjon, men ingen overhengende fare. Si det på frekvensen du er på, eller på <em>121,5 MHz</em>, og squawk 7700 om nødvendig. Så: stasjon, kallesignal, problemet, intensjonene dine, posisjon, høyde og kurs, og andre nyttige opplysninger.'),
  fx:t2('MAYDAY ×3: distress · PAN PAN ×3: urgency · 121.5 MHz · 7700 · station, callsign, nature, intentions, position, level, heading','MAYDAY ×3: nød · PAN PAN ×3: il · 121,5 MHz · 7700 · stasjon, kallesignal, art, intensjoner, posisjon, høyde, kurs'),
  look:t2('A distress or urgency message, part by part.','En nød- eller ilmelding, del for del.'),
  seg:[{k:'em',label:t2('Level','Nivå'),items:[['may',t2('Distress','Nød')],['pan',t2('Urgency','Il')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const m=S.em==='may', c=m?C.red:C.amber;
    const lines=[[m?'MAYDAY MAYDAY MAYDAY':'PAN PAN, PAN PAN, PAN PAN',c],['Farris Approach',C.blue],['LN-ABC',C.green],[m?'engine failure, forced landing':'rough running engine',C.white],[m?'landing in a field':'request vectors to Torp',C.white],['10 NM south of Tønsberg',C.amber],['2000 ft, heading 270',C.amber],['2 persons on board',C.dim]];
    sheet(g,W*.06,H*.08,W*.88,lines,{lh:X.ph?26:33,size:X.ph?11.5:14.5}); }},

 {k:'rcf',t:t2('Radio failure','Radiosvikt'),
  d:t2('If you lose two-way contact, squawk <em>7600</em> and keep listening, including on 121.5. <em>VFR</em>, or IFR in visual conditions: stay in VMC, land at the nearest suitable aerodrome and report your arrival. <em>IFR in cloud</em>: keep the last assigned speed and level, or the minimum safe level if higher, for <em>7 minutes</em> (20 where there is no radar), then follow your flight plan to the destination’s navaid, hold, start the approach at or as close as possible to the expected approach time or ETA, and land within 30 minutes of it if you can.','Mister du toveiskontakt, squawk <em>7600</em> og fortsett å lytte, også på 121,5. <em>VFR</em>, eller IFR i visuelle forhold: hold deg i VMC, land på nærmeste egnede flyplass og meld ankomst. <em>IFR i skyer</em>: hold siste tildelte fart og nivå, eller minste sikre nivå hvis det er høyere, i <em>7 minutter</em> (20 der det ikke er radar), følg så flightplanen til destinasjonens navigasjonshjelpemiddel, vent, start innflygingen ved eller så nær som mulig forventet innflygingstid eller ETA, og land innen 30 minutter etter den hvis du kan.'),
  fx:t2('7600 · VMC: land at nearest suitable · IMC: hold level 7 min (20 min without radar) → flight plan → hold → approach at EAT/ETA → land within 30 min','7600 · VMC: land på nærmeste egnede · IMC: hold nivå 7 min (20 min uten radar) → flightplan → vent → innflyging ved EAT/ETA → land innen 30 min'),
  look:t2('The radio failure procedure as a timeline, for VFR and for IFR in cloud.','Prosedyren for radiosvikt som en tidslinje, for VFR og for IFR i skyer.'),
  seg:[{k:'rf',label:t2('Flight','Flyging'),items:[['vfr',t2('VFR / VMC','VFR / VMC')],['ifr',t2('IFR in IMC','IFR i IMC')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const st=S.rf==='vfr'?[['7600',C.red],[t2('stay in VMC','hold deg i VMC'),C.green],[t2('land at nearest suitable aerodrome','land på nærmeste egnede flyplass'),C.amber],[t2('report arrival','meld ankomst'),C.blue]]
      :[['7600',C.red],[t2('last level and speed, 7 min','siste nivå og fart, 7 min'),C.amber],[t2('flight plan route and level','flightplanens rute og nivå'),C.amber],[t2('hold over the destination aid','vent over destinasjonens hjelpemiddel'),C.blue],[t2('approach at EAT / ETA','innflyging ved EAT / ETA'),C.blue],[t2('land within 30 min','land innen 30 min'),C.green]];
    const n=st.length, x0=W*.06, x1=W*.94, y=H*.5; U.line(g,x0,y,x1,y,'rgba(255,255,255,.3)',2);
    st.forEach(([t,c],i)=>{ const x=x0+(x1-x0)*i/(n-1); U.dot(g,x,y,8,c); const s=typeof t==='string'?t:L(t); if(X.ph) U.txt(g,(i+1)+'. '+s,W*.06,H*.12+i*22,{col:c,size:11.5,w:600}); else { const al=i===n-1?'right':i===0?'left':'center'; U.txt(g,s,x+(i===n-1?8:i===0?-8:0),y+(i%2?40:-26),{al,col:c,size:12,w:600}); } }); }}
 ]};

window.OPSDATA={CHAPTERS:{rules,ats,ad,winter,req,special,radio},ILL:{},CARD:{},CARDKEY:{},U,t2};
})();
