/* NORDAP – fpm-course.js: the step model for the Flight planning and monitoring lab (fpm.html, EASA 033).
   Six chapters following the syllabus: 033 01 VFR plan, 02 IFR plan, 03 fuel, 04 pre-flight, 05 ICAO flight plan, 06 monitoring.
   Uses course.js (COURSE) and fpmcore.js (FPM). Exports window.FPMDATA. Own drawings; fictional route data; teaching values only. */
(function(){
'use strict';
if(!window.COURSE||!window.FPM||!window.LAB) return;
const {U}=COURSE, F=FPM, {L,nf}=LAB, t2=(en,no)=>({en,no}), C=U.C, D2R=Math.PI/180;
const no=()=>LAB.lang==='no';
const clamp=U.clamp, d3=U.d3;
const red=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const ft=v=>nf(Math.round(v),0)+' ft', kg=v=>nf(Math.round(v),0)+' kg', mins=m=>{ m=Math.round(m); return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'; };
const hhmm=m=>{ m=((Math.round(m)%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'); };
function bg(g,W,H){ const gr=g.createRadialGradient(W*.45,H*.2,10,W*.5,H*.5,Math.max(W,H)*.8); gr.addColorStop(0,'#1c2731'); gr.addColorStop(1,'#0b1116'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function paper(g,W,H){ g.fillStyle='#EEF1E8'; g.fillRect(0,0,W,H); }
function box(g,x,y,w,h,t,s,col,o){ o=o||{}; U.panel(g,x,y,w,h,{r:7,bg:o.bg||'rgba(14,22,30,.92)',bd:col||'rgba(255,255,255,.2)'});
  U.txt(g,t,x+w/2,y+(s?h/2-2:h/2+5),{al:'center',col:col||C.ink,size:o.size||12.5,w:650}); if(s) U.txt(g,s,x+w/2,y+h/2+14,{al:'center',col:C.dim,size:10.5,w:500}); }
function link(g,x0,y0,x1,y1,col,o){ U.arrow(g,x0,y0,x1,y1,col||'rgba(200,215,225,.55)',Object.assign({lw:1.8,head:8},o||{})); }
/* a table: cols [{h, w(frac), al}], rows [[cells]], highlight column index */
function table(g,x,y,w,cols,rows,o){ o=o||{}; const rh=(o.rh||26)*U.fs, sz=o.size||12; let cx=x; const xs=cols.map(c=>{ const a=cx; cx+=c.w*w; return a; });
  U.panel(g,x,y,w,rh*(rows.length+1)+6,{r:6,bg:o.bg||'#05080b',bd:'rgba(255,255,255,.18)'});
  cols.forEach((c,i)=>{ if(o.hl===i){ g.save(); g.fillStyle='rgba(240,180,64,.12)'; g.fillRect(xs[i],y+2,c.w*w,rh*(rows.length+1)); g.restore(); }
    U.txt(g,c.h,xs[i]+(c.al==='right'?c.w*w-8:8),y+rh*.68,{al:c.al==='right'?'right':'left',col:C.dim,size:sz-1.5,mono:true}); });
  U.line(g,x+4,y+rh+2,x+w-4,y+rh+2,'rgba(255,255,255,.2)',1);
  rows.forEach((r,j)=>r.forEach((v,i)=>{ const cell=typeof v==='object'&&v?v:{s:v}; U.txt(g,String(cell.s),xs[i]+(cols[i].al==='right'?cols[i].w*w-8:8),y+rh*(j+1)+rh*.7,{al:cols[i].al==='right'?'right':'left',col:cell.c||C.ink,size:sz,mono:true,w:cell.b?700:500}); }));
  return rh*(rows.length+1)+6; }

/* fictional VFR route: Torp – Kongsberg – Notodden – Geilo (true tracks, NM) */
const VLEGS=[{n:'ENTO → KGB',tt:328,dist:31,vari:-2},{n:'KGB → NOT',tt:285,dist:17,vari:-2},{n:'NOT → GEILO',tt:322,dist:62,vari:-1}];
/* fictional IFR levels with winds */
const WINDS=[[100,250,25,-12],[140,260,35,-20],[180,260,45,-27],[240,270,60,-38],[300,270,80,-45],[340,270,95,-50],[380,280,85,-55]];

/* =====================================================================================
   033 01 · VFR NAVIGATION PLAN
   ===================================================================================== */
const vfr={k:'vfr',t:t2('VFR plan','VFR-plan'),d:t2('From the VFR chart to a navigation log you can fly (033 01).','Fra VFR-kartet til en navigasjonslogg du kan fly (033 01).'),
 S:{show:'h',tas:110,wd:270,ws:20,alt:6500,ceil:7500,ff:30},
 steps:[
 {k:'chart',t:t2('Reading the VFR chart','Å lese VFR-kartet'),
  d:t2('Planning starts on the chart. Draw the route between clear turning points, then read what matters along it: the <em>highest terrain and obstacles</em> (the maximum elevation figure in each grid square), the <em>airspace</em> you will pass through or under, and the <em>frequencies</em> you will need.','Planleggingen starter på kartet. Tegn ruten mellom tydelige vendepunkter, og les så det som betyr noe langs den: det <em>høyeste terrenget og hindrene</em> (maksimal høydeangivelse i hver rute), <em>luftrommet</em> du skal gjennom eller under, og <em>frekvensene</em> du trenger.'),
  fx:t2('MEF = highest terrain or obstacle in the square, rounded up · read airspace lower and upper limits · note frequencies','MEF = høyeste terreng eller hinder i ruten, rundet opp · les nedre og øvre grense for luftrommet · noter frekvensene'),
  look:t2('A simplified VFR chart with the route, the maximum elevation figures, obstacles, a CTR and a TMA step.','Et forenklet VFR-kart med ruten, maksimale høydeangivelser, hindre, en CTR og et TMA-trinn.'),
  seg:[{k:'show',label:t2('Look for','Se etter'),items:[['h',t2('Heights','Høyder')],['a',t2('Airspace','Luftrom')],['f',t2('Frequencies','Frekvenser')]]}],
  draw(g,W,H,S,X){ paper(g,W,H); const P=[[.18,.82],[.38,.52],[.5,.46],[.8,.14]].map(([x,y])=>[x*W,y*H]);
    g.strokeStyle='rgba(60,110,160,.25)'; g.lineWidth=1; for(let i=1;i<5;i++){ U.line(g,W*i/5,0,W*i/5,H,'rgba(60,110,160,.25)',1); U.line(g,0,H*i/4,W,H*i/4,'rgba(60,110,160,.25)',1); }
    g.fillStyle='rgba(140,170,110,.28)'; g.beginPath(); g.ellipse(W*.65,H*.3,W*.2,H*.18,.3,0,7); g.fill(); g.fillStyle='rgba(120,150,95,.3)'; g.beginPath(); g.ellipse(W*.7,H*.22,W*.1,H*.08,.3,0,7); g.fill();
    const hl=S.show; const MEF=[[.1,.1,'3'],[.3,.1,'4'],[.5,.1,'5'],[.7,.1,'6'],[.9,.1,'7'],[.1,.35,'2'],[.3,.35,'3'],[.5,.35,'4'],[.7,.35,'6'],[.9,.35,'5'],[.1,.6,'1'],[.3,.6,'2'],[.5,.6,'3'],[.7,.6,'3'],[.1,.85,'1'],[.3,.85,'1']];
    MEF.forEach(([x,y,v])=>{ const s=hl==='h'?1:.45; g.save(); g.globalAlpha=s; U.txt(g,v,x*W-6,y*H+12,{col:'#5a2a7a',size:22,w:800}); U.txt(g,'5',x*W+8,y*H+4,{col:'#5a2a7a',size:12,w:800}); g.restore(); });
    if(hl==='h'){ [[.6,.28],[.42,.5]].forEach(([x,y])=>{ g.fillStyle='#1d3a7a'; g.beginPath(); g.moveTo(x*W,y*H-14); g.lineTo(x*W-5,y*H); g.lineTo(x*W+5,y*H); g.closePath(); g.fill(); U.txt(g,'2340',x*W+8,y*H-2,{col:'#1d3a7a',size:10,mono:true,w:700}); }); }
    g.save(); g.globalAlpha=hl==='a'?1:.35; g.strokeStyle='#1d5aa0'; g.lineWidth=2.4; g.beginPath(); g.arc(P[0][0],P[0][1],H*.14,0,7); g.stroke(); g.setLineDash([8,5]); g.strokeStyle='#c0326a'; g.beginPath(); g.arc(P[0][0],P[0][1],H*.38,-1.5,0.1); g.stroke(); g.restore();
    if(hl==='a'){ U.pill(g,'CTR SFC–2500 ft',P[0][0]+W*.07,P[0][1]+H*.06,{col:'#1d5aa0',bg:'rgba(255,255,255,.9)',size:11,mono:true}); U.pill(g,'TMA 3500 ft – FL195',P[0][0]+W*.23,P[0][1]-H*.36,{col:'#c0326a',bg:'rgba(255,255,255,.9)',size:11,mono:true}); }
    if(hl==='f'){ U.pill(g,'TORP TWR 118.650',P[0][0]+W*.02,P[0][1]-H*.2,{col:'#1d3a7a',bg:'rgba(255,255,255,.92)',size:11,mono:true}); U.pill(g,'KGB VOR 117.6',P[1][0]+12,P[1][1]+16,{col:'#1d3a7a',bg:'rgba(255,255,255,.92)',size:11,mono:true}); U.pill(g,'FARRIS APP 134.050',W*.62,H*.6,{col:'#1d3a7a',bg:'rgba(255,255,255,.92)',size:11,mono:true}); }
    U.poly(g,P,'#c21f1f',3); ['ENTO','KGB','NOT','GEILO'].forEach((n,i)=>{ U.dot(g,P[i][0],P[i][1],6,'#fff','#c21f1f',2.5); U.txt(g,n,P[i][0]+10,P[i][1]-8,{col:'#222',size:12,w:700,mono:true}); }); }},

 {k:'tc',t:t2('Track and distance','Track og distanse'),
  d:t2('Measure each leg on the chart. The <em>true track</em> is the angle from true north, read with a protractor centred on a meridian near the middle of the leg. The <em>distance</em> is read on the latitude scale, where 1′ of latitude is 1 NM. Then apply the local variation to get the magnetic track you will fly.','Mål hver etappe på kartet. <em>Rettvisende track</em> er vinkelen fra rettvisende nord, lest med gradskive sentrert på en meridian nær midten av etappen. <em>Distansen</em> leses på breddeskalaen, der 1′ bredde er 1 NM. Bruk så lokal misvisning for å få den magnetiske tracken du skal fly.'),
  fx:t2('true track: protractor on a meridian at mid-leg · distance: latitude scale (1′ = 1 NM) · magnetic = true + W / − E variation','rettvisende track: gradskive på en meridian midt på etappen · distanse: breddeskalaen (1′ = 1 NM) · magnetisk = rettvisende + V / − Ø misvisning'),
  look:t2('A protractor laid on the first leg with its centre on a meridian, and the distance stepped off on the latitude scale.','En gradskive lagt på første etappe med sentrum på en meridian, og distansen målt på breddeskalaen.'),
  draw(g,W,H,S,X){ paper(g,W,H); const a=[W*.25,H*.82], b=[W*.6,H*.22], mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    U.line(g,mid[0],0,mid[0],H,'rgba(60,110,160,.6)',1.2); U.txt(g,L(t2('meridian','meridian')),mid[0]+6,16,{col:'#1d5aa0',size:11});
    U.line(g,a[0],a[1],b[0],b[1],'#c21f1f',3); U.dot(g,a[0],a[1],6,'#fff','#c21f1f',2.5); U.dot(g,b[0],b[1],6,'#fff','#c21f1f',2.5);
    const R=Math.min(W,H)*.22*X.a; g.save(); g.globalAlpha=.85; g.fillStyle='rgba(255,255,255,.55)'; g.strokeStyle='#333'; g.lineWidth=1; g.beginPath(); g.arc(mid[0],mid[1],R,0,7); g.fill(); g.stroke();
    for(let d=0;d<360;d+=10){ const r=(d-90)*D2R, l=d%30?6:12; U.line(g,mid[0]+Math.cos(r)*R,mid[1]+Math.sin(r)*R,mid[0]+Math.cos(r)*(R-l),mid[1]+Math.sin(r)*(R-l),'#333',1); } g.restore();
    U.arcB(g,mid[0],mid[1],R*.55,0,328-360,'#c21f1f',2); U.txt(g,'328° T',mid[0]-R*.75,mid[1]-R*.5,{col:'#c21f1f',size:14,w:800,mono:true});
    const sx=W*.88; U.line(g,sx,H*.1,sx,H*.9,'#333',1.5); for(let i=0;i<=40;i++){ const y=H*.1+i*(H*.8/40); U.line(g,sx,y,sx-(i%10?5:12),y,'#333',1); if(i%10===0) U.txt(g,(40-i)+"′",sx+6,y+4,{col:'#333',size:10,mono:true}); }
    U.arrow(g,sx-20,H*.1+9*(H*.8/40),sx-20,H*.1+40*(H*.8/40),'#c21f1f',{lw:2,both:true}); U.txt(g,'31 NM',sx-26,H*.6,{al:'right',col:'#c21f1f',size:13,w:800,mono:true});
    U.pill(g,'328° T + 2° W = 330° M',W*.3,H*.08,{al:'center',col:'#222',bg:'rgba(255,255,255,.92)',size:12,mono:true}); }},

 {k:'vlog',t:t2('The VFR navigation log','VFR-navigasjonsloggen'),
  d:t2('Now combine the legs with the forecast wind. For each leg the wind triangle gives the <em>heading</em> to fly and the <em>groundspeed</em>; distance ÷ groundspeed gives the <em>time</em>, and time × fuel flow the <em>fuel</em>. Add the times for the ETA at each point. This is the plan you will check against in flight.','Kombiner nå etappene med varslet vind. For hver etappe gir vindtrekanten <em>kursen</em> du skal styre og <em>groundspeeden</em>; distanse ÷ groundspeed gir <em>tiden</em>, og tid × forbruk gir <em>drivstoffet</em>. Legg sammen tidene for ETA ved hvert punkt. Dette er planen du kontrollerer mot i luften.'),
  fx:t2('wind triangle → heading, GS · time = dist ÷ GS · fuel = time × flow · MH = TH + W / − E variation','vindtrekant → kurs, GS · tid = dist ÷ GS · drivstoff = tid × forbruk · MH = TH + V / − Ø misvisning'),
  look:t2('The navigation log for the three legs, worked out live from your TAS and wind.','Navigasjonsloggen for de tre etappene, regnet ut fortløpende fra din TAS og vind.'),
  ctl:[{k:'tas',label:'TAS',min:80,max:180,step:5,f:v=>v+' kt'},{k:'wd',label:t2('Wind from','Vind fra'),min:0,max:355,step:5,f:v=>d3(v)+'° T'},{k:'ws',label:t2('Wind speed','Vindstyrke'),min:0,max:50,step:1,f:v=>v+' kt'},{k:'ff',label:t2('Fuel flow','Forbruk'),min:15,max:60,step:1,f:v=>v+' kg/h'}],
  draw(g,W,H,S,X){ bg(g,W,H); const log=F.navlog(VLEGS.map(l=>Object.assign({wdir:S.wd,wspd:S.ws},l)),S.tas,S.ff,0); const ph=X.ph;
    const cols=ph?[{h:'LEG',w:.3},{h:'MH',w:.14,al:'right'},{h:'GS',w:.14,al:'right'},{h:'TIME',w:.2,al:'right'},{h:'FUEL',w:.22,al:'right'}]
      :[{h:'LEG',w:.2},{h:'TT',w:.08,al:'right'},{h:'DIST',w:.09,al:'right'},{h:'WCA',w:.09,al:'right'},{h:'TH',w:.08,al:'right'},{h:'VAR',w:.08,al:'right'},{h:'MH',w:.08,al:'right'},{h:'GS',w:.08,al:'right'},{h:'TIME',w:.1,al:'right'},{h:'FUEL',w:.12,al:'right'}];
    const rows=log.map((r,i)=>ph?[VLEGS[i].n,{s:d3(r.mh),c:C.amber,b:1},nf(r.gs,0),mins(r.min),nf(r.fuel,1)]:[VLEGS[i].n,d3(r.tt),r.dist,(r.wca>=0?'+':'')+nf(r.wca,0),d3(r.th),(VLEGS[i].vari<0?Math.abs(VLEGS[i].vari)+'W':VLEGS[i].vari+'E'),{s:d3(r.mh),c:C.amber,b:1},nf(r.gs,0),mins(r.min),nf(r.fuel,1)]);
    const tot=log[log.length-1]; rows.push(ph?[{s:L(t2('Total','Sum')),b:1},'','',{s:mins(tot.cumMin),c:C.green,b:1},{s:nf(log.reduce((a,r)=>a+r.fuel,0),1),c:C.green,b:1}]:[{s:L(t2('Total','Sum')),b:1},'',tot.cumDist,'','','','','',{s:mins(tot.cumMin),c:C.green,b:1},{s:nf(log.reduce((a,r)=>a+r.fuel,0),1),c:C.green,b:1}]);
    table(g,W*.03,H*.24,W*.94,cols,rows,{size:ph?11:12.5,rh:ph?26:30});
    U.txt(g,'W/V '+d3(S.wd)+'/'+S.ws+' · TAS '+S.tas+' kt',W*.97,H*.08,{al:'right',col:C.dim,size:12,mono:true}); },
  chip:S=>{ const log=F.navlog(VLEGS.map(l=>Object.assign({wdir:S.wd,wspd:S.ws},l)),S.tas,S.ff,0); return [[t2('Total time','Total tid'),mins(log[2].cumMin)],[t2('Trip fuel','Turdrivstoff'),nf(log.reduce((a,r)=>a+r.fuel,0),0)+' kg']]; }},

 {k:'valt',t:t2('Choosing the altitude','Å velge høyde'),
  d:t2('The cruising altitude has to satisfy several limits at once: high enough above the <em>terrain and obstacles</em> (MEF plus a margin, and the SERA minimum heights), <em>below or clear of controlled airspace</em> you have no clearance for, on the right <em>semicircular level</em> for your magnetic track, and with cloud clearance to stay in VMC. Pick the level that meets them all, then plan checkpoints every 10–15 minutes.','Marsjhøyden må oppfylle flere grenser samtidig: høyt nok over <em>terreng og hindre</em> (MEF pluss margin, og minstehøydene i SERA), <em>under eller utenfor kontrollert luftrom</em> du ikke har klarering til, på riktig <em>halvsirkelnivå</em> for den magnetiske tracken, og med skyavstand så du holder deg i VMC. Velg nivået som oppfyller alt, og planlegg så kontrollpunkter hvert 10.–15. minutt.'),
  fx:t2('terrain: ≥ MEF + margin · airspace: below the base unless cleared · semicircular: VFR odd + 500 (000–179° M), even + 500 (180–359° M) · VMC cloud clearance','terreng: ≥ MEF + margin · luftrom: under grensen hvis ikke klarert · halvsirkel: VFR odde + 500 (000–179° M), like + 500 (180–359° M) · VMC skyavstand'),
  look:t2('A profile along the route: terrain, the TMA base, and the altitude you choose. Green if it fits every limit.','Et profil langs ruten: terreng, TMA-grensen og høyden du velger. Grønn hvis den passer alle grensene.'),
  ctl:[{k:'alt',label:t2('Cruise altitude','Marsjhøyde'),min:1500,max:7500,step:500,f:v=>ft(v)},{k:'ceil',label:t2('TMA base','TMA-grense'),min:3500,max:9500,step:500,f:v=>ft(v)}],
  draw(g,W,H,S,X){ const gy=H*.9; g.fillStyle='#16273a'; g.fillRect(0,0,W,H); const ky=(gy-H*.08)/9000, x0=W*.04, x1=W*.96;
    const terr=x=>{ const t=(x-x0)/(x1-x0); return 300+t*2600+Math.sin(t*14)*500*t+(t>.7?(t-.7)*3500:0); };
    g.fillStyle='#3a4a3a'; g.beginPath(); g.moveTo(x0,gy); for(let x=x0;x<=x1;x+=4) g.lineTo(x,gy-terr(x)*ky); g.lineTo(x1,gy); g.closePath(); g.fill();
    let maxT=0; for(let x=x0;x<=x1;x+=4) maxT=Math.max(maxT,terr(x)); const mef=Math.ceil((maxT+300)/100)*100;
    g.save(); g.fillStyle='rgba(192,50,106,.18)'; g.fillRect(x0,H*.08,(x1-x0)*.55,gy-S.ceil*ky-H*.08); g.restore(); U.line(g,x0,gy-S.ceil*ky,x0+(x1-x0)*.55,gy-S.ceil*ky,'#E58FB8',2,[6,4]); U.txt(g,'TMA '+ft(S.ceil),x0+6,gy-S.ceil*ky-6,{col:'#E58FB8',size:11.5,mono:true});
    U.line(g,x0,gy-mef*ky,x1,gy-mef*ky,'rgba(240,180,64,.6)',1.2,[4,4]); U.txt(g,'MEF '+ft(mef),x1-4,gy-mef*ky-6,{al:'right',col:C.amber,size:11.5,mono:true});
    const okT=S.alt>=mef+500, okA=S.alt<S.ceil, okS=S.alt>=2500&&(S.alt-500)%2000===0; const ok=okT&&okA&&okS, col=ok?C.green:C.red;
    U.line(g,x0,gy-S.alt*ky,x1,gy-S.alt*ky,col,2.6); U.plane(g,W*.3,gy-S.alt*ky,90,Math.min(W,H)*.035,col);
    const lines=[[okT,t2('terrain clearance','terrengklaring')],[okA,t2('below the TMA','under TMA-en')],[okS,t2('VFR level for 330° M (even + 500)','VFR-nivå for 330° M (like + 500)')]];
    U.panel(g,W*.55,H*.06,W*.42,lines.length*22+16,{r:6}); lines.forEach(([o,t],i)=>U.txt(g,(o?'✓ ':'✗ ')+L(t),W*.57,H*.06+26+i*22,{col:o?C.green:C.red,size:12,w:600})); },
  chip:S=>[[t2('Altitude','Høyde'),ft(S.alt)]]}
 ]};

/* =====================================================================================
   033 02 · IFR NAVIGATION PLAN
   ===================================================================================== */
const ifr={k:'ifr',t:t2('IFR plan','IFR-plan'),d:t2('Minimum altitudes, the right level, the route structure and the descent (033 02).','Minstehøyder, riktig nivå, rutestrukturen og nedstigningen (033 02).'),
 S:{ma:'mea',trk:250,ctop:35000,elev:200,dgs:280},
 steps:[
 {k:'minalt',t:t2('Minimum altitudes on IFR charts','Minstehøyder på IFR-kart'),
  d:t2('IFR charts print several minimum altitudes, each protecting against something different. <em>MEA</em>, minimum en-route altitude, guarantees obstacle clearance <em>and</em> navigation signal along the airway. <em>MOCA</em> guarantees obstacle clearance only. <em>Grid MORA</em> gives obstacle clearance anywhere in a grid square, off the airways. <em>MSA</em> gives 1000 ft clearance within 25 NM of an approach aid.','IFR-kart viser flere minstehøyder, som hver beskytter mot noe forskjellig. <em>MEA</em>, minste høyde underveis, garanterer hinderklaring <em>og</em> navigasjonssignal langs luftveien. <em>MOCA</em> garanterer bare hinderklaring. <em>Grid MORA</em> gir hinderklaring hvor som helst i en rute, utenfor luftveiene. <em>MSA</em> gir 1000 ft klaring innenfor 25 NM fra et innflygingshjelpemiddel.'),
  fx:t2('MEA: obstacles + signal · MOCA: obstacles only · grid MORA: 1000 ft (2000 ft above 5000 ft terrain) in the square · MSA: 1000 ft within 25 NM','MEA: hindre + signal · MOCA: bare hindre · grid MORA: 1000 ft (2000 ft over terreng på 5000 ft) i ruten · MSA: 1000 ft innenfor 25 NM'),
  look:t2('A cross-section along an airway between two VORs, and the altitude each figure guarantees. Pick one.','Et tverrsnitt langs en luftvei mellom to VOR-er, og høyden hvert tall garanterer. Velg ett.'),
  seg:[{k:'ma',label:t2('Altitude','Høyde'),items:[['mea','MEA'],['moca','MOCA'],['mora','Grid MORA'],['msa','MSA']]}],
  draw(g,W,H,S,X){ const gy=H*.88; g.fillStyle='#16273a'; g.fillRect(0,0,W,H); const ky=(gy-H*.12)/9000, x0=W*.06, x1=W*.94;
    const terr=x=>{ const t=(x-x0)/(x1-x0); return 1200+Math.max(0,Math.sin(t*Math.PI*1.3))*3600+Math.sin(t*25)*300; };
    g.fillStyle='#3a4a3a'; g.beginPath(); g.moveTo(x0,gy); for(let x=x0;x<=x1;x+=4) g.lineTo(x,gy-terr(x)*ky); g.lineTo(x1,gy); g.closePath(); g.fill();
    let mx=0; for(let x=x0;x<=x1;x+=4) mx=Math.max(mx,terr(x)); const moca=Math.ceil((mx+1000)/100)*100, mea=Math.max(moca,7000), mora=Math.ceil((mx+400+1000)/100)*100;
    const V=(x,n)=>{ U.dot(g,x,gy-6,7,null,C.violet,2); U.txt(g,n,x,gy+18,{al:'center',col:C.violet,size:11,mono:true}); }; V(x0+8,'VOR A'); V(x1-8,'VOR B');
    const show={mea:[mea,C.green,t2('signal from both VORs and obstacle clearance','signal fra begge VOR-ene og hinderklaring')],moca:[moca,C.amber,t2('obstacle clearance only: signal not guaranteed far from the VOR','bare hinderklaring: signal ikke garantert langt fra VOR-en')],mora:[mora,C.blue,t2('clearance anywhere in the grid square, off airways too','klaring overalt i ruten, også utenfor luftveier')],msa:[mx+1000,C.pink,t2('1000 ft clearance within 25 NM of the aid, for arrival','1000 ft klaring innenfor 25 NM fra hjelpemiddelet, for ankomst')]}[S.ma];
    U.line(g,x0,gy-show[0]*ky,x1,gy-show[0]*ky,show[1],2.6); U.txt(g,S.ma.toUpperCase().replace('MORA','Grid MORA')+' '+ft(show[0]),x0+6,gy-show[0]*ky-8,{col:show[1],size:13,mono:true,w:700,halo:true});
    if(S.ma==='moca'||S.ma==='mea'){ g.save(); g.globalAlpha=.18; g.fillStyle=C.violet; g.beginPath(); g.moveTo(x0+8,gy-6); g.lineTo(x0+W*.3,gy-7500*ky); g.lineTo(x0+8,gy-7500*ky); g.fill(); g.beginPath(); g.moveTo(x1-8,gy-6); g.lineTo(x1-W*.3,gy-7500*ky); g.lineTo(x1-8,gy-7500*ky); g.fill(); g.restore(); }
    U.pill(g,L(show[2]),W*.5,H*.07,{al:'center',col:show[1],size:12,fit:W}); }},

 {k:'level',t:t2('Choosing the cruising level','Å velge marsjnivå'),
  d:t2('The level must be <em>at or above the MEA</em>, on the right <em>semicircular</em> level for the track, and within the aircraft’s performance. Within those, the <em>wind</em> often decides: headwinds usually grow with height, so the level with the best groundspeed, not the highest, may give the shortest time. A jet also burns less fuel higher, so the best level balances the two.','Nivået må være <em>på eller over MEA</em>, på riktig <em>halvsirkelnivå</em> for tracken, og innenfor flyets ytelse. Innenfor det avgjør ofte <em>vinden</em>: motvinden øker vanligvis med høyden, så nivået med best groundspeed, ikke det høyeste, kan gi kortest tid. Et jetfly bruker også mindre drivstoff høyere oppe, så det beste nivået balanserer de to.'),
  fx:t2('≥ MEA · semicircular for the magnetic track · compare groundspeed (TAS + wind component) and fuel flow at each level','≥ MEA · halvsirkel for magnetisk track · sammenlign groundspeed (TAS + vindkomponent) og forbruk på hvert nivå'),
  look:t2('Winds and groundspeeds at each flight level for a westbound flight. The levels you may use are bright; the best groundspeed is highlighted.','Vind og groundspeed på hvert flygenivå for en vestgående flyging. Nivåene du kan bruke er lyse; beste groundspeed er uthevet.'),
  ctl:[{k:'trk',label:t2('Magnetic track','Magnetisk track'),min:180,max:359,step:5,f:v=>d3(v)+'° M'}],
  draw(g,W,H,S,X){ bg(g,W,H); const tas=fl=>fl<250?300+fl*.3:450, ok=fl=>{ const f=fl/10; return S.trk>=180?(f%2===0):(f%2===1); };
    const rows=WINDS.map(([fl,wd,ws])=>{ const c=Math.cos((wd-S.trk)*D2R)*ws, gs=tas(fl)-c; return {fl,wd,ws,tas:tas(fl),comp:-c,gs,ok:ok(fl)}; });
    const best=rows.filter(r=>r.ok).reduce((a,b)=>b.gs>a.gs?b:a,{gs:-1});
    const cols=[{h:'FL',w:.16},{h:'W/V',w:.24},{h:'TAS',w:.16,al:'right'},{h:L(t2('COMP','KOMP')),w:.2,al:'right'},{h:'GS',w:.24,al:'right'}];
    table(g,W*.08,H*.16,W*.84,cols,rows.slice().reverse().map(r=>{ const c=r.ok?(r===best?C.green:C.ink):C.dim2; return [{s:'FL'+r.fl,c,b:r===best},{s:d3(r.wd)+'/'+r.ws,c},{s:nf(r.tas,0),c},{s:(r.comp>=0?'+':'')+nf(r.comp,0),c:r.ok?(r.comp<0?C.red:C.green):C.dim2},{s:nf(r.gs,0)+' kt',c,b:r===best}]; }),{size:X.ph?11:13,rh:X.ph?26:32});
    U.txt(g,L(t2('track ','track '))+d3(S.trk)+'° M · '+(S.trk>=180?L(t2('even levels','like nivåer')):L(t2('odd levels','odde nivåer'))),W*.92,H*.07,{al:'right',col:C.dim,size:12,mono:true}); },
  chip:S=>[[t2('Levels','Nivåer'),S.trk>=180?L(t2('even','like')):L(t2('odd','odde'))]]},

 {k:'struct',t:t2('SID, airway, STAR and approach','SID, luftvei, STAR og innflyging'),
  d:t2('An IFR route is built from published pieces. The <em>SID</em> takes you from the runway into the airway system, the <em>airways</em> or direct routes carry you en route, the <em>STAR</em> brings you to the initial approach fix, and the <em>instrument approach</em> takes you to the runway. Each chart gives the altitudes, speeds and frequencies for its part, and the flight plan lists them in order.','En IFR-rute bygges av publiserte deler. <em>SID-en</em> tar deg fra rullebanen inn i luftveisystemet, <em>luftveiene</em> eller direkteruter bærer deg underveis, <em>STAR-en</em> fører deg til initial approach fix, og <em>instrumentinnflygingen</em> tar deg til banen. Hvert kart gir høydene, fartene og frekvensene for sin del, og flightplanen lister dem i rekkefølge.'),
  fx:t2('runway → SID → airway / DCT → STAR → IAF → approach → runway · each segment has its own chart','rullebane → SID → luftvei / DCT → STAR → IAF → innflyging → rullebane · hvert segment har sitt eget kart'),
  look:t2('The pieces of an IFR route from Oslo to Bergen in profile, with the chart that covers each one.','Delene av en IFR-rute fra Oslo til Bergen i profil, med kartet som dekker hver av dem.'),
  draw(g,W,H,S,X){ bg(g,W,H); const gy=H*.82, x0=W*.04, x1=W*.96, prof=t=>t<.15?t/.15*.7:t<.2?.7+(t-.15)/.05*.3:t<.72?1:t<.86?1-(t-.72)/.14*.6:.4-(t-.86)/.14*.4, top=H*.2;
    const segs=[[0,.17,'SID',C.green],[.17,.72,L(t2('AIRWAY','LUFTVEI')),C.blue],[.72,.86,'STAR',C.amber],[.86,1,'APP',C.pink]];
    segs.forEach(([a,b,n,c])=>{ const p=[]; for(let t=a;t<=b+.001;t+=.01) p.push([x0+(x1-x0)*t,gy-(gy-top)*prof(t)]); U.poly(g,p,c,3); U.pill(g,n,x0+(x1-x0)*(a+b)/2,gy-(gy-top)*prof((a+b)/2)-22,{al:'center',col:c,size:11.5,mono:true}); });
    U.line(g,x0,gy,x1,gy,'rgba(255,255,255,.25)',1); U.txt(g,'ENGM 01L',x0,gy+18,{col:C.dim,size:11,mono:true}); U.txt(g,'ENBR 17',x1,gy+18,{al:'right',col:C.dim,size:11,mono:true});
    U.dot(g,x0+(x1-x0)*.86,gy-(gy-top)*prof(.86),5,C.white); U.txt(g,'IAF',x0+(x1-x0)*.86,gy-(gy-top)*prof(.86)+18,{al:'center',col:C.white,size:10.5,mono:true}); }},

 {k:'tod',t:t2('Top of descent','Toppen av nedstigningen'),
  d:t2('Plan where to start down. On a 3° path you lose about <em>300 ft per NM</em>, so the rule of thumb is <em>3 NM per 1000 ft</em> to lose, plus a little for slowing down. The rate of descent to stay on that path is about <em>groundspeed × 5</em> ft/min. A tailwind stretches the distance you cover while descending, so start earlier.','Planlegg hvor du begynner nedstigningen. På en bane på 3° taper du omtrent <em>300 ft per NM</em>, så tommelfingerregelen er <em>3 NM per 1000 ft</em> du skal tape, pluss litt for å bremse. Synkeraten for å holde den banen er omtrent <em>groundspeed × 5</em> ft/min. Medvind strekker distansen du flyr mens du synker, så begynn tidligere.'),
  fx:t2('TOD distance ≈ 3 × height to lose (thousands of ft) · ROD ≈ GS × 5 · tailwind: start earlier','TOD-distanse ≈ 3 × høyde å tape (tusen fot) · synkerate ≈ GS × 5 · medvind: begynn tidligere'),
  look:t2('The descent profile from cruise to the airfield, with the top of descent marked and the rate needed.','Nedstigningsprofilen fra marsjhøyde til flyplassen, med toppen av nedstigningen markert og synkeraten som trengs.'),
  ctl:[{k:'ctop',label:t2('Cruise level','Marsjnivå'),min:10000,max:41000,step:1000,f:v=>'FL'+Math.round(v/100)},{k:'elev',label:t2('Airfield elevation','Flyplasshøyde'),min:0,max:5000,step:100,f:v=>ft(v)},{k:'dgs',label:t2('Descent GS','GS i nedstigning'),min:180,max:450,step:10,f:v=>v+' kt'}],
  draw(g,W,H,S,X){ bg(g,W,H); const h=S.ctop-S.elev, d=F.todRule(h), gy=H*.85, x1=W*.92, x0=W*.06, kx=(x1-x0)/140, ky=(gy-H*.3)/41000;
    U.line(g,x0,gy,x1,gy,'rgba(255,255,255,.3)',1); const tx=x1-d*kx*X.a; U.line(g,x0,gy-S.ctop*ky,tx,gy-S.ctop*ky,C.blue,2.4); U.line(g,tx,gy-S.ctop*ky,x1,gy-S.elev*ky,C.amber,2.4);
    U.dot(g,tx,gy-S.ctop*ky,6,C.amber); U.pill(g,'TOD '+nf(d,0)+' NM',tx,gy-S.ctop*ky-20,{al:'center',col:C.amber,size:12,mono:true}); U.dot(g,x1,gy-S.elev*ky,5,C.green);
    for(let n=0;n<=140;n+=20) U.txt(g,n+'',x1-n*kx,gy+16,{al:'center',col:C.dim2,size:9.5,mono:true}); U.txt(g,'NM',x1+6,gy+16,{col:C.dim2,size:9.5,mono:true});
    U.txt(g,L(t2('rate ≈ ','rate ≈ '))+nf(S.dgs*5,0)+' ft/min',W*.5,H*.1,{al:'center',col:C.ink,size:14,mono:true,w:700}); },
  chip:S=>{ const h=S.ctop-S.elev; return [[t2('To lose','Å tape'),ft(h)],['TOD',nf(F.todRule(h),0)+' NM'],[t2('Rate','Rate'),nf(S.dgs*5,0)+' ft/min'],[t2('Time','Tid'),mins(F.todRule(h)/S.dgs*60)]]; }}
 ]};

/* =====================================================================================
   033 03 · FUEL PLANNING
   ===================================================================================== */
const fuel={k:'fuel',t:t2('Fuel','Drivstoff'),d:t2('The fuel policy, units, the decision-point procedure and isolated aerodromes (033 03).','Drivstoffpolicyen, enheter, beslutningspunktprosedyren og isolerte flyplasser (033 03).'),
 S:{trip:6000,hold:2400,altn:1400,litres:8000,sg:.8,dp:.8,cff:2500},
 steps:[
 {k:'stack',t:t2('The fuel you must carry','Drivstoffet du må ha'),
  d:t2('Commercial fuel planning adds layers, each with a job: <em>taxi</em>; <em>trip</em> to the destination; <em>contingency</em>, normally 5 % of trip but at least 5 minutes of holding; <em>alternate</em> fuel for a missed approach and diversion; <em>final reserve</em>, 30 minutes holding at 1500 ft for a turbine aircraft; then <em>additional</em> fuel if the rules require it, and <em>discretionary</em> extra.','Kommersiell drivstoffplanlegging legger på lag, hvert med en jobb: <em>takse</em>; <em>tur</em> til destinasjonen; <em>contingency</em>, normalt 5 % av turen, men minst 5 minutter venting; <em>alternativ</em>-drivstoff for avbrutt innflyging og avledning; <em>endelig reserve</em>, 30 minutter venting i 1500 ft for et turbinfly; så <em>tilleggsdrivstoff</em> hvis reglene krever det, og <em>ekstra</em> etter skjønn.'),
  fx:t2('taxi + trip + contingency (5 %, ≥ 5 min) + alternate + final reserve (30 min) + additional + extra = block fuel','takse + tur + contingency (5 %, ≥ 5 min) + alternativ + endelig reserve (30 min) + tillegg + ekstra = blokkdrivstoff'),
  look:t2('The fuel stack to scale, worked out from the trip fuel, the alternate fuel and the holding fuel flow.','Drivstoffstabelen i målestokk, regnet ut fra turdrivstoff, alternativdrivstoff og forbruk under venting.'),
  ctl:[{k:'trip',label:t2('Trip fuel','Turdrivstoff'),min:1000,max:30000,step:100,f:v=>kg(v)},{k:'altn',label:t2('Alternate fuel','Alternativdrivstoff'),min:500,max:5000,step:100,f:v=>kg(v)},{k:'hold',label:t2('Holding fuel flow','Forbruk under venting'),min:1000,max:8000,step:100,f:v=>v+' kg/h'}],
  draw(g,W,H,S,X){ bg(g,W,H); const st=F.stack({taxi:200,trip:S.trip,altn:S.altn,hold:S.hold}); const L_=[['Taxi',st.taxi,C.dim],[t2('Trip','Tur'),st.trip,C.blue],['Contingency',st.cont,C.green],[t2('Alternate','Alternativ'),st.altn,C.violet],[t2('Final reserve','Endelig reserve'),st.fr,C.red]];
    const x=W*.22, w=W*.24, yb=H*.92, k=(H*.76)/st.min; let y=yb;
    L_.forEach(([t,v,c])=>{ const h=v*k*X.a; U.rr(g,x,y-h,w,Math.max(1,h-2),3); g.fillStyle=c; g.globalAlpha=.8; g.fill(); g.globalAlpha=1;
      U.line(g,x+w,y-h/2,x+w+20,y-h/2,c,1); U.txt(g,(typeof t==='string'?t:L(t))+'  '+kg(v),x+w+24,y-h/2+4,{col:c,size:12,w:600}); y-=h; });
    U.txt(g,L(t2('Minimum block fuel','Minste blokkdrivstoff'))+'  '+kg(st.min),x,y-12,{col:C.white,size:13,mono:true,w:700});
    if(!X.ph){ U.txt(g,st.cont===S.trip*.05?L(t2('contingency = 5 % of trip','contingency = 5 % av turen')):L(t2('contingency = 5 min holding (more than 5 %)','contingency = 5 min venting (mer enn 5 %)')),W*.62,H*.7,{col:C.green,size:12}); U.txt(g,L(t2('final reserve = 30 min × ','endelig reserve = 30 min × '))+S.hold+' kg/h',W*.62,H*.76,{col:C.red,size:12}); } },
  chip:S=>{ const st=F.stack({taxi:200,trip:S.trip,altn:S.altn,hold:S.hold}); return [['Contingency',kg(st.cont)],[t2('Final reserve','Endelig reserve'),kg(st.fr)],[t2('Minimum','Minimum'),kg(st.min)]]; }},

 {k:'units',t:t2('Mass, volume and density','Masse, volum og tetthet'),
  d:t2('Fuel is planned by <em>mass</em> (kg or lb), because engines burn mass and the aircraft’s weight limits are in mass, but it is pumped by <em>volume</em> (litres or gallons). The link is the <em>specific gravity</em>, about 0.8 kg per litre for jet fuel, and it changes with temperature. Getting the units wrong is a classic cause of fuel accidents.','Drivstoff planlegges i <em>masse</em> (kg eller lb), fordi motorene brenner masse og flyets vektgrenser er i masse, men det fylles i <em>volum</em> (liter eller gallon). Koblingen er <em>egenvekten</em>, omtrent 0,8 kg per liter for jetdrivstoff, og den endrer seg med temperaturen. Feil enheter er en klassisk årsak til drivstoffulykker.'),
  fx:t2('kg = litres × SG · 1 USG = 3.785 L · 1 Imp gal = 4.546 L · 1 kg = 2.205 lb','kg = liter × SG · 1 USG = 3,785 L · 1 Imp gal = 4,546 L · 1 kg = 2,205 lb'),
  look:t2('A refuelling: the litres on the truck turned into the kilograms and pounds the plan needs. Change the volume and the specific gravity.','En fylling: literne på tankbilen gjort om til kiloene og pundene planen trenger. Endre volumet og egenvekten.'),
  ctl:[{k:'litres',label:t2('Uplift','Påfylt'),min:500,max:30000,step:100,f:v=>nf(v,0)+' L'},{k:'sg',label:'SG',min:.72,max:.84,step:.005,f:v=>nf(v,3)}],
  draw(g,W,H,S,X){ bg(g,W,H); const kgv=F.kgFromL(S.litres,S.sg), lb=F.lbFromKg(kgv), usg=S.litres/F.L_PER_USG;
    const items=[[nf(S.litres,0)+' L',t2('volume pumped','volum fylt'),C.blue],[nf(usg,0)+' USG',t2('US gallons','US gallons'),C.dim],['× '+nf(S.sg,3),t2('specific gravity','egenvekt'),C.amber],[nf(kgv,0)+' kg',t2('mass for the plan','masse for planen'),C.green],[nf(lb,0)+' lb',t2('pounds','pund'),C.dim]];
    items.forEach(([v,t,c],i)=>{ const y=H*(.14+i*.16); U.txt(g,v,W*.5,y+12,{al:'center',col:c,size:X.ph?20:26,mono:true,w:700}); U.txt(g,L(t),W*.5,y+32,{al:'center',col:C.dim,size:11}); if(i===2||i===3) U.arrow(g,W*.5,y-18,W*.5,y-4,'rgba(255,255,255,.4)',{lw:1.5}); }); },
  chip:S=>[['kg',nf(F.kgFromL(S.litres,S.sg),0)],['lb',nf(F.lbFromKg(F.kgFromL(S.litres,S.sg)),0)]]},

 {k:'dp',t:t2('The decision-point procedure','Beslutningspunktprosedyren'),
  d:t2('On a long flight, 5 % contingency on the whole trip is a lot of extra weight. With the <em>decision-point procedure</em> you plan to a far destination, but only carry contingency for the part <em>after</em> a decision point; at that point you decide: if the fuel is enough, continue; if not, divert to a nearer destination for which the fuel is enough. The required fuel is the <em>larger</em> of the two plans.','På en lang tur er 5 % contingency på hele turen mye ekstra vekt. Med <em>beslutningspunktprosedyren</em> planlegger du til en fjern destinasjon, men har bare contingency for delen <em>etter</em> et beslutningspunkt; der avgjør du: holder drivstoffet, fortsetter du; hvis ikke, avleder du til en nærmere destinasjon som drivstoffet holder til. Påkrevd drivstoff er det <em>største</em> av de to planene.'),
  fx:t2('A: trip to D1 + 5 % of (DP→D1) + altn D1 + FR · B: trip to D2 + 5 % of (DP→D2) + altn D2 + FR · required = max(A, B)','A: tur til D1 + 5 % av (DP→D1) + altn D1 + FR · B: tur til D2 + 5 % av (DP→D2) + altn D2 + FR · påkrevd = maks(A, B)'),
  look:t2('A route with a decision point, the far destination D1 and the nearer D2. Move the decision point and compare the two fuel figures with the standard plan.','En rute med et beslutningspunkt, den fjerne destinasjonen D1 og den nærmere D2. Flytt beslutningspunktet og sammenlign de to drivstofftallene med standardplanen.'),
  ctl:[{k:'dp',label:t2('Decision point (share of the trip)','Beslutningspunkt (andel av turen)'),min:.5,max:.95,step:.01,f:v=>nf(v*100,0)+' %'}],
  draw(g,W,H,S,X){ bg(g,W,H); const trip1=20000, tripDP=trip1*S.dp, trip2=tripDP+(trip1-tripDP)*.45, r=F.decisionPoint({taxi:200,trip1,tripDP,altn1:2000,trip2,altn2:1800,fr:1300});
    const A=[W*.06,H*.3], D1=[W*.94,H*.3], dpx=A[0]+(D1[0]-A[0])*S.dp, D2=[dpx+(D1[0]-dpx)*.45,H*.52];
    U.line(g,A[0],A[1],D1[0],D1[1],C.blue,2.4); U.line(g,dpx,A[1],D2[0],D2[1],C.amber,2,[6,4]);
    [[A,'DEP',C.ink],[[dpx,A[1]],'DP',C.white],[D1,'D1',C.blue],[D2,'D2',C.amber]].forEach(([p,n,c])=>{ U.dot(g,p[0],p[1],6,c); U.pill(g,n,p[0],p[1]-18,{al:'center',col:c,size:11,mono:true}); });
    const bars=[[L(t2('Standard (5 % of whole trip)','Standard (5 % av hele turen)')),r.std,C.dim],['A → D1',r.a,C.blue],['B → D2',r.b,C.amber]], x0=X.ph?W*.06:W*.3, bw=X.ph?W*.58:W*.5, mx=r.std*1.02;
    bars.forEach(([t,v,c],i)=>{ const y=H*(.64+i*.11); if(X.ph) U.txt(g,t,x0,y-4,{col:c,size:10,w:600}); else U.txt(g,t,x0-10,y+12,{al:'right',col:c,size:11.5,w:600}); U.rr(g,x0,y,bw*(v-15000)/(mx-15000)*X.a,18,4); g.fillStyle=c; g.globalAlpha=.75; g.fill(); g.globalAlpha=1; U.txt(g,kg(v),x0+bw*(v-15000)/(mx-15000)*X.a+6,y+14,{col:c,size:11.5,mono:true}); });
    U.pill(g,L(t2('saves ','sparer '))+kg(r.saved),W*.5,H*.1,{al:'center',col:C.green,size:12.5}); },
  chip:S=>{ const trip1=20000, tripDP=trip1*S.dp, r=F.decisionPoint({taxi:200,trip1,tripDP,altn1:2000,trip2:tripDP+(trip1-tripDP)*.45,altn2:1800,fr:1300}); return [[t2('Required','Påkrevd'),kg(r.req)],[t2('Saved','Spart'),kg(r.saved)]]; }},

 {k:'iso',t:t2('Isolated aerodromes and additional fuel','Isolerte flyplasser og tilleggsdrivstoff'),
  d:t2('If there is no usable alternate within reach, the destination is <em>isolated</em>. Instead of alternate fuel and final reserve you then carry enough to <em>hold for two hours</em> at normal cruise consumption above the destination (turbine aircraft), so you can wait out the weather. <em>Additional fuel</em> covers other worst cases the plan must survive, such as an engine failure or a decompression at the most critical point of the route.','Finnes det ikke noe brukbart alternativ innen rekkevidde, er destinasjonen <em>isolert</em>. I stedet for alternativdrivstoff og endelig reserve har du da nok til å <em>vente i to timer</em> med normalt marsjforbruk over destinasjonen (turbinfly), så du kan vente ut været. <em>Tilleggsdrivstoff</em> dekker andre verste tilfeller planen må tåle, som motorstans eller dekompresjon på det mest kritiske punktet på ruten.'),
  fx:t2('isolated aerodrome (turbine): 2 h at normal cruise consumption above destination, including final reserve · additional fuel: worst case (engine failure, decompression)','isolert flyplass (turbin): 2 t med normalt marsjforbruk over destinasjonen, inkludert endelig reserve · tilleggsdrivstoff: verste tilfelle (motorstans, dekompresjon)'),
  look:t2('An island airport with no alternate within reach, and the two-hour holding fuel compared with a normal alternate plan.','En øyflyplass uten alternativ innen rekkevidde, og to timers ventedrivstoff sammenlignet med en vanlig alternativplan.'),
  ctl:[{k:'cff',label:t2('Cruise fuel flow','Marsjforbruk'),min:1000,max:7000,step:100,f:v=>v+' kg/h'}],
  draw(g,W,H,S,X){ g.fillStyle='#0f2131'; g.fillRect(0,0,W,H); const cx=W*.6, cy=H*.5; g.fillStyle='#2a3a33'; g.beginPath(); g.ellipse(cx,cy,W*.06,H*.05,0,0,7); g.fill(); U.dot(g,cx,cy,5,C.amber); U.pill(g,'DEST',cx,cy-20,{al:'center',col:C.amber,size:11,mono:true});
    U.dot(g,cx,cy,Math.min(W,H)*.32,null,'rgba(236,90,71,.5)',1.4); U.txt(g,L(t2('no alternate within reach','ingen alternativ innen rekkevidde')),cx,cy+Math.min(W,H)*.32+16,{al:'center',col:C.red,size:11.5});
    const tm=red()?0:X.tm; for(let i=0;i<1;i++){ const a=tm*.8, rx=W*.1, ry=H*.07; U.plane(g,cx+Math.cos(a)*rx,cy-H*.18+Math.sin(a)*ry,(a*180/Math.PI+180)%360,Math.min(W,H)*.03,C.white); U.dot(g,cx,cy-H*.18,1,null); }
    U.panel(g,W*.04,H*.1,W*.32,92,{r:6}); U.txt(g,L(t2('2 h holding','2 t venting')),W*.06,H*.1+26,{col:C.dim,size:12}); U.txt(g,kg(F.isolated(S.cff)),W*.06,H*.1+56,{col:C.amber,size:22,mono:true,w:700}); U.txt(g,'2 × '+S.cff+' kg/h',W*.06,H*.1+78,{col:C.dim2,size:11,mono:true}); },
  chip:S=>[[t2('Isolated fuel','Isolert drivstoff'),kg(F.isolated(S.cff))]]}
 ]};

/* =====================================================================================
   033 04 · PRE-FLIGHT PREPARATION
   ===================================================================================== */
const pre={k:'pre',t:t2('Pre-flight','Før flyging'),d:t2('NOTAMs, weather against planning minima, and PET and PSR (033 04).','NOTAM, vær mot planleggingsminima, og PET og PSR (033 04).'),
 S:{nf:'q',eta:14,wcomp:0},
 steps:[
 {k:'notam',t:t2('Reading a NOTAM','Å lese en NOTAM'),
  d:t2('A <em>NOTAM</em> warns of anything that has changed and matters for your flight: a closed runway, an unserviceable navaid, an obstacle, a restricted area. Read all NOTAMs for departure, route, destination and alternates. The key fields: <em>A)</em> where, <em>B)</em> and <em>C)</em> from and until (UTC), <em>D)</em> the schedule if any, <em>E)</em> the plain-language text, <em>F)</em> and <em>G)</em> lower and upper limits.','En <em>NOTAM</em> varsler om alt som har endret seg og betyr noe for flygingen din: en stengt rullebane, et navigasjonshjelpemiddel ute av drift, et hinder, et restriksjonsområde. Les alle NOTAM for avgang, rute, destinasjon og alternativer. De viktigste feltene: <em>A)</em> hvor, <em>B)</em> og <em>C)</em> fra og til (UTC), <em>D)</em> tidsplan om det finnes, <em>E)</em> teksten i klartekst, <em>F)</em> og <em>G)</em> nedre og øvre grense.'),
  fx:t2('A) location · B) from · C) until (EST = estimated, PERM = permanent) · D) schedule · E) text · F) / G) lower / upper limit','A) sted · B) fra · C) til (EST = beregnet, PERM = permanent) · D) tidsplan · E) tekst · F) / G) nedre / øvre grense'),
  look:t2('A sample NOTAM. Pick a field to see what it tells you.','En eksempel-NOTAM. Velg et felt for å se hva det forteller deg.'),
  seg:[{k:'nf',label:t2('Field','Felt'),items:[['q','Q)'],['a','A)'],['b','B) C)'],['e','E)']]}],
  draw(g,W,H,S,X){ bg(g,W,H); const lines=[['q','Q) ENOR/QMRLC/IV/NBO/A/000/999/6012N01105E005'],['a','A) ENGM'],['b','B) 2612030600 C) 2612031400'],['e','E) RWY 01L/19R CLSD DUE TO SNOW CLEARING']];
    const x0=W*.05, w=W*.9; U.panel(g,x0,H*.12,w,lines.length*34+24,{r:6,bg:'#05080b'}); U.txt(g,'A0731/26 NOTAMN',x0+14,H*.12+20,{col:C.dim,size:11.5,mono:true});
    lines.forEach(([k,s],i)=>{ const on=k===S.nf; if(on){ g.save(); g.fillStyle='rgba(240,180,64,.14)'; g.fillRect(x0+6,H*.12+28+i*34,w-12,30); g.restore(); } U.txt(g,s,x0+14,H*.12+48+i*34,{col:on?C.amber:C.ink,size:X.ph?9.5:13,mono:true,w:on?700:500}); });
    const E={q:t2('Q-line: FIR (ENOR), subject code (QMRLC = runway closed), traffic (IV = IFR and VFR), purpose, scope (A = aerodrome), levels, position and radius.','Q-linjen: FIR (ENOR), emnekode (QMRLC = rullebane stengt), trafikk (IV = IFR og VFR), formål, omfang (A = flyplass), nivåer, posisjon og radius.'),a:t2('A) the location: Oslo Gardermoen (ENGM).','A) stedet: Oslo Gardermoen (ENGM).'),b:t2('B) from 3 December 2026 0600 UTC, C) until 1400 UTC (YYMMDDhhmm).','B) fra 3. desember 2026 kl. 0600 UTC, C) til kl. 1400 UTC (ÅÅMMDDttmm).'),e:t2('E) in plain language: runway 01L/19R closed for snow clearing. Plan the other runway, or a later departure.','E) i klartekst: rullebane 01L/19R stengt for snørydding. Planlegg den andre banen, eller senere avgang.')}[S.nf];
    U.wrap(g,L(E),x0,H*.12+lines.length*34+60,w,{col:C.ink,size:13,w:500,lh:19}); }},

 {k:'met',t:t2('Weather against planning minima','Vær mot planleggingsminima'),
  d:t2('For each destination and alternate, check the <em>TAF</em> for a <em>window from one hour before to one hour after your ETA</em>. The forecast in that window must be at or above the <em>planning minima</em>, which are higher than landing minima. Changes inside the window count: a <em>BECMG</em> to worse weather applies from its start, an improvement only from its end, and <em>TEMPO</em> and <em>PROB</em> groups are judged by the rules in the operator’s manual.','For hver destinasjon og hvert alternativ kontrollerer du <em>TAF</em> for et <em>vindu fra én time før til én time etter ETA</em>. Prognosen i vinduet må være på eller over <em>planleggingsminima</em>, som er høyere enn landingsminima. Endringer i vinduet teller: en <em>BECMG</em> til dårligere vær gjelder fra starten, en forbedring først fra slutten, og <em>TEMPO</em>- og <em>PROB</em>-grupper vurderes etter reglene i operatørens håndbok.'),
  fx:t2('window = ETA − 1 h to ETA + 1 h · forecast ≥ planning minima throughout · BECMG worse: from start · BECMG better: from end','vindu = ETA − 1 t til ETA + 1 t · prognose ≥ planleggingsminima hele tiden · BECMG dårligere: fra start · BECMG bedre: fra slutt'),
  look:t2('A TAF on a timeline, with the planning window around your ETA. Move the ETA and see which groups fall inside.','En TAF på en tidslinje, med planleggingsvinduet rundt ETA. Flytt ETA og se hvilke grupper som havner innenfor.'),
  ctl:[{k:'eta',label:'ETA',min:7,max:22,step:.25,f:v=>hhmm(v*60)+' UTC'}],
  draw(g,W,H,S,X){ bg(g,W,H); const x0=W*.06, x1=W*.94, h0=6, h1=24, kx=(x1-x0)/(h1-h0), X_=h=>x0+(h-h0)*kx, y=H*.5;
    const G=[[6,12,'9999 SCT035',C.green,0],[12,14,'BECMG 1214 4000 BR BKN012',C.amber,1],[14,18,'4000 BR BKN012',C.amber,1],[15,18,'TEMPO 1518 1200 BR OVC004',C.red,2],[18,24,'BECMG 1820 9999 SCT030',C.green,0]];
    U.txt(g,'TAF ENBR 030500Z 0306/0406',x1,H*.1,{al:'right',col:C.dim,size:12,mono:true});
    G.forEach(([a,b,t,c,row])=>{ const yy=y-40+row*34; U.rr(g,X_(a),yy,X_(b)-X_(a)-2,26,4); g.fillStyle=c; g.globalAlpha=.25; g.fill(); g.globalAlpha=1; g.strokeStyle=c; g.lineWidth=1; g.stroke(); if(!X.ph||row===0) U.txt(g,t,X_(a)+6,yy+17,{col:c,size:X.ph?8.5:10.5,mono:true}); });
    for(let h=h0;h<=h1;h+=2) U.txt(g,String(h).padStart(2,'0'),X_(h),y+80,{al:'center',col:C.dim2,size:10,mono:true});
    const wa=Math.max(h0,S.eta-1), wb=Math.min(h1,S.eta+1); g.save(); g.fillStyle='rgba(127,198,238,.12)'; g.fillRect(X_(wa),y-56,X_(wb)-X_(wa),130); g.restore(); U.line(g,X_(S.eta),y-60,X_(S.eta),y+74,C.blue,2); U.pill(g,'ETA '+hhmm(S.eta*60),X_(S.eta),y-70,{al:'center',col:C.blue,size:11,mono:true});
    const worst=G.filter(([a,b])=>b>wa&&a<wb).reduce((m,gg)=>Math.max(m,gg[4]),0);
    U.pill(g,worst===0?L(t2('window clear: at or above planning minima','vinduet er klart: på eller over planleggingsminima')):worst===1?L(t2('BKN012 in the window: check against the planning minima','BKN012 i vinduet: kontroller mot planleggingsminima')):L(t2('TEMPO OVC004 in the window: apply the operator’s TEMPO rules','TEMPO OVC004 i vinduet: bruk operatørens TEMPO-regler')),W*.5,H*.9,{al:'center',col:worst===0?C.green:worst===1?C.amber:C.red,size:12,fit:W}); },
  chip:S=>[[t2('Window','Vindu'),hhmm((S.eta-1)*60)+'–'+hhmm((S.eta+1)*60)]]},

 {k:'psr',t:t2('PET and PSR','PET og PSR'),
  d:t2('Two points answer two questions before a long sector. The <em>point of equal time</em> (PET): if something happens here, is it quicker to go on or turn back? The <em>point of safe return</em> (PSR, or PNR): how far can I go and still return to the departure with the fuel I may use? Both depend on the wind; any wind brings the PSR closer.','To punkter svarer på to spørsmål før en lang etappe. <em>Point of equal time</em> (PET): skjer noe her, er det raskere å fortsette eller snu? <em>Point of safe return</em> (PSR, eller PNR): hvor langt kan jeg fly og fortsatt komme tilbake til avgangsplassen med drivstoffet jeg kan bruke? Begge avhenger av vinden; all vind flytter PSR nærmere.'),
  fx:t2('PET from A = D × H ÷ (O + H) · time to PSR = E × H ÷ (O + H) · O = GS on, H = GS home, E = safe endurance','PET fra A = D × H ÷ (O + H) · tid til PSR = E × H ÷ (O + H) · O = GS videre, H = GS hjem, E = sikker utholdenhet'),
  look:t2('A 1000 NM sector at TAS 400 kt with 4 h safe endurance. Add a head or tailwind on the way out and watch PET and PSR move.','En etappe på 1000 NM med TAS 400 kt og 4 t sikker utholdenhet. Legg til mot- eller medvind på vei ut og se PET og PSR flytte seg.'),
  ctl:[{k:'wcomp',label:t2('Wind component outbound','Vindkomponent ut'),min:-80,max:80,step:5,f:v=>v<0?L(t2('headwind ','motvind '))+(-v)+' kt':v>0?L(t2('tailwind ','medvind '))+v+' kt':L(t2('calm','stille'))}],
  draw(g,W,H,S,X){ bg(g,W,H); const D=1000, O=400+S.wcomp, Hh=400-S.wcomp, pet=D*Hh/(O+Hh), tpsr=4*Hh/(O+Hh), psr=tpsr*O; const x0=W*.06, x1=W*.94, k=(x1-x0)/D, y=H*.5;
    U.line(g,x0,y,x1,y,C.blue,3); U.dot(g,x0,y,7,C.ink); U.dot(g,x1,y,7,C.ink); U.txt(g,'A',x0,y+26,{al:'center',col:C.ink,size:13,w:700}); U.txt(g,'B',x1,y+26,{al:'center',col:C.ink,size:13,w:700});
    const mk=(d,n,c,up)=>{ const x=x0+Math.min(D,d)*k*X.a; U.line(g,x,y-30,x,y+30,c,2.5); U.pill(g,n+' '+nf(d,0)+' NM',x,up?y-44:y+48,{al:'center',col:c,size:12,mono:true}); };
    mk(pet,'PET',C.amber,true); mk(psr,'PSR',C.red,false); U.line(g,x0+D/2*k,y-10,x0+D/2*k,y+10,'rgba(255,255,255,.35)',1);
    if(S.wcomp) U.arrow(g,W*.5,H*.16,W*.5+(S.wcomp>0?60:-60),H*.16,C.blue,{lw:2.5}); },
  chip:S=>{ const O=400+S.wcomp, Hh=400-S.wcomp; return [['PET',nf(1000*Hh/(O+Hh),0)+' NM'],['PSR',nf(4*Hh/(O+Hh)*O,0)+' NM']]; }}
 ]};

/* =====================================================================================
   033 05 · ICAO FLIGHT PLAN
   ===================================================================================== */
const ITEMS=[['7','NAX123',t2('Aircraft identification: the callsign, max 7 characters (registration or airline code + flight number).','Luftfartøyets identifikasjon: kallesignalet, maks 7 tegn (registrering eller selskapskode + flightnummer).')],
 ['8','I S',t2('Flight rules: I (IFR), V (VFR), Y (IFR then VFR), Z (VFR then IFR). Type of flight: S scheduled, N non-scheduled, G general aviation, M military, X other.','Flygeregler: I (IFR), V (VFR), Y (IFR så VFR), Z (VFR så IFR). Type flyging: S rute, N ikke-rute, G allmennflyging, M militær, X annet.')],
 ['9','B738/M',t2('Type of aircraft (ICAO designator) and wake turbulence category: L, M, H or J.','Flytype (ICAO-kode) og virvelkategori: L, M, H eller J.')],
 ['10','SDE2E3FGHIRWY/LB1',t2('Equipment: before the slash, communication and navigation (S = standard VHF, VOR, ILS; R = PBN approved, with details in item 18); after it, surveillance (L, B1: Mode S with ADS-B).','Utstyr: før skråstreken, kommunikasjon og navigasjon (S = standard VHF, VOR, ILS; R = PBN-godkjent, med detaljer i felt 18); etter, overvåking (L, B1: Mode S med ADS-B).')],
 ['13','ENGM0730',t2('Departure aerodrome and estimated off-block time (EOBT) in UTC.','Avgangsflyplass og beregnet tid for å forlate oppstillingsplassen (EOBT) i UTC.')],
 ['15','N0450F350 GM1T ... T402 ... BR1A',t2('Cruising speed (N0450 = 450 kt TAS) and level (F350), then the route: SID, airways and points, STAR. DCT for a direct leg.','Marsjfart (N0450 = 450 kt TAS) og nivå (F350), så ruten: SID, luftveier og punkter, STAR. DCT for en direkte etappe.')],
 ['16','ENBR0045 ENZV ENGM',t2('Destination with the total estimated elapsed time (EET, here 45 min), then one or two alternates.','Destinasjon med total beregnet flytid (EET, her 45 min), så ett eller to alternativer.')],
 ['18','PBN/B1D1O1S1 DOF/261203 REG/LNNGA',t2('Other information, in a fixed order with indicators: PBN/ capabilities, DOF/ date of flight, REG/ registration, RMK/ remarks… "0" if none.','Annen informasjon, i fast rekkefølge med indikatorer: PBN/ egenskaper, DOF/ dato, REG/ registrering, RMK/ merknader … «0» hvis ingen.')],
 ['19','E/0230 P/142 R/VE S/M J/L',t2('Supplementary information, kept with the filed plan, used for search and rescue: endurance (E/), persons on board (P/), radios, survival and life jackets.','Tilleggsinformasjon, lagret med planen, brukt til søk og redning: utholdenhet (E/), personer om bord (P/), radioer, overlevelses- og redningsutstyr.')]];
const fpl={k:'fpl',t:t2('ICAO flight plan','ICAO-flightplan'),d:t2('The flight plan form item by item, the route field, and filing rules (033 05).','Flightplanskjemaet felt for felt, rutefeltet og reglene for innsending (033 05).'),
 S:{item:'15',delay:20},
 steps:[
 {k:'form',t:t2('The flight plan, item by item','Flightplanen, felt for felt'),
  d:t2('The ICAO flight plan is a fixed form so that every ATC unit in the world can read it. The items you fill in are numbered: <em>7</em> callsign, <em>8</em> flight rules and type, <em>9</em> aircraft type and wake category, <em>10</em> equipment, <em>13</em> departure and EOBT, <em>15</em> speed, level and route, <em>16</em> destination, EET and alternates, <em>18</em> other information and <em>19</em> supplementary information.','ICAO-flightplanen er et fast skjema så alle ATC-enheter i verden kan lese den. Feltene du fyller ut er nummerert: <em>7</em> kallesignal, <em>8</em> flygeregler og type, <em>9</em> flytype og virvelkategori, <em>10</em> utstyr, <em>13</em> avgang og EOBT, <em>15</em> fart, nivå og rute, <em>16</em> destinasjon, EET og alternativer, <em>18</em> annen informasjon og <em>19</em> tilleggsinformasjon.'),
  fx:t2('7 ID · 8 rules/type · 9 type/wake · 10 equipment · 13 DEP/EOBT · 15 speed, level, route · 16 DEST/EET/ALTN · 18 other · 19 supplementary','7 ID · 8 regler/type · 9 type/virvel · 10 utstyr · 13 DEP/EOBT · 15 fart, nivå, rute · 16 DEST/EET/ALTN · 18 annet · 19 tillegg'),
  look:t2('A filled-in flight plan. Pick an item to see what it means.','En utfylt flightplan. Velg et felt for å se hva det betyr.'),
  seg:[{k:'item',label:t2('Item','Felt'),items:ITEMS.map(i=>[i[0],i[0]])}],
  draw(g,W,H,S,X){ bg(g,W,H); const x0=W*.04, w=W*.92, rh=X.ph?24:28; U.panel(g,x0,H*.05,w,ITEMS.length*rh+16,{r:6,bg:'#EEF1E8',bd:'#c8cfc3'});
    ITEMS.forEach(([n,v],i)=>{ const y=H*.05+10+i*rh, on=n===S.item; if(on){ g.save(); g.fillStyle='rgba(240,180,64,.35)'; g.fillRect(x0+4,y,w-8,rh-2); g.restore(); }
      U.txt(g,n,x0+14,y+rh*.7,{col:'#555',size:11,mono:true,w:700}); U.txt(g,'– '+v,x0+46,y+rh*.7,{col:'#111',size:X.ph?10:13,mono:true,w:on?700:500}); });
    const it=ITEMS.find(i=>i[0]===S.item); U.wrap(g,L(t2('Item ','Felt '))+it[0]+': '+L(it[2]),x0,H*.05+ITEMS.length*rh+44,w,{col:C.ink,size:13,w:500,lh:19}); }},

 {k:'route',t:t2('Item 15: speed, level and route','Felt 15: fart, nivå og rute'),
  d:t2('Item 15 starts with the cruising <em>speed</em> (N + four figures for knots TAS, or M + three for a Mach number) and <em>level</em> (F + three figures for a flight level, A + three for an altitude in hundreds of feet, or VFR). Then the route: the SID, each airway with the point where you join and leave it, <em>DCT</em> for direct legs, and the STAR. A change of speed or level en route is written at the point where it happens.','Felt 15 begynner med <em>marsjfart</em> (N + fire siffer for knop TAS, eller M + tre for Mach-tall) og <em>nivå</em> (F + tre siffer for flygenivå, A + tre for høyde i hundre fot, eller VFR). Så ruten: SID-en, hver luftvei med punktet der du går inn og ut av den, <em>DCT</em> for direkte etapper, og STAR-en. En endring av fart eller nivå underveis skrives ved punktet der den skjer.'),
  fx:t2('N0450 = 450 kt · M078 = Mach 0.78 · F350 = FL350 · A055 = 5500 ft · point/N0440F370 = change at that point · DCT = direct','N0450 = 450 kt · M078 = Mach 0,78 · F350 = FL350 · A055 = 5500 ft · punkt/N0440F370 = endring ved punktet · DCT = direkte'),
  look:t2('An item 15 broken into its pieces, and the same route drawn as a strip.','Et felt 15 delt opp i bitene sine, og den samme ruten tegnet som en stripe.'),
  draw(g,W,H,S,X){ bg(g,W,H); const P=[['N0450F350',C.amber,t2('speed and level','fart og nivå')],['GM1T',C.green,'SID'],['DIKAS',C.ink,t2('point','punkt')],['T402',C.blue,t2('airway','luftvei')],['BAMOR/N0440F370',C.violet,t2('change at BAMOR','endring ved BAMOR')],['DCT',C.pink,t2('direct','direkte')],['ROVEN',C.ink,t2('point','punkt')],['BR1A',C.green,'STAR']];
    let x=W*.04, y=H*.2; const sz=X.ph?11:14; P.forEach(([s,c,t])=>{ const tw=U.tw(g,s+' ',{size:sz,mono:true}); if(x+tw>W*.96){ x=W*.04; y+=64; } U.txt(g,s,x,y,{col:c,size:sz,mono:true,w:700}); U.txt(g,L(typeof t==='string'?{en:t,no:t}:t),x,y+20,{col:C.dim,size:10.5}); x+=tw+14; });
    const sy=H*.78, xs=[.06,.2,.42,.58,.76,.94].map(k=>k*W); U.poly(g,xs.map(x=>[x,sy]),C.blue,2.4); ['ENGM','DIKAS','BAMOR','ROVEN','IAF','ENBR'].forEach((n,i)=>{ U.dot(g,xs[i],sy,5,C.white); U.txt(g,n,xs[i],sy+20,{al:'center',col:C.dim,size:10.5,mono:true}); }); }},

 {k:'file',t:t2('Filing, delays and changes','Innsending, forsinkelser og endringer'),
  d:t2('File the flight plan at least <em>60 minutes before EOBT</em> (often earlier for busy routes). In Europe it goes to the Network Manager’s <em>IFPS</em>, which checks it and sends it to every ATC unit on the route. If you are delayed, send a delay message: under SERA after <em>30 minutes</em> for a controlled flight (60 for an uncontrolled one); in the IFPS zone any change of more than <em>15 minutes</em> to the EOBT must be sent.','Send flightplanen minst <em>60 minutter før EOBT</em> (ofte tidligere på travle ruter). I Europa går den til Network Managers <em>IFPS</em>, som kontrollerer den og sender den til hver ATC-enhet langs ruten. Blir du forsinket, send en forsinkelsesmelding: etter SERA etter <em>30 minutter</em> for en kontrollert flyging (60 for en ukontrollert); i IFPS-sonen skal enhver endring av EOBT på mer enn <em>15 minutter</em> sendes.'),
  fx:t2('file ≥ 60 min before EOBT · DLA / CHG: IFPS > 15 min · SERA: 30 min controlled, 60 min uncontrolled · CNL to cancel','send ≥ 60 min før EOBT · DLA / CHG: IFPS > 15 min · SERA: 30 min kontrollert, 60 min ukontrollert · CNL for å kansellere'),
  look:t2('A timeline around the EOBT. Slide the delay and see when a delay message is due.','En tidslinje rundt EOBT. Flytt forsinkelsen og se når en forsinkelsesmelding må sendes.'),
  ctl:[{k:'delay',label:t2('Delay','Forsinkelse'),min:0,max:90,step:5,f:v=>v+' min'}],
  draw(g,W,H,S,X){ bg(g,W,H); const x0=W*.06, x1=W*.94, m0=-90, m1=90, kx=(x1-x0)/(m1-m0), X_=m=>x0+(m-m0)*kx, y=H*.5;
    U.line(g,x0,y,x1,y,'rgba(255,255,255,.3)',2); for(let m=m0;m<=m1;m+=30) U.txt(g,(m>0?'+':'')+m,X_(m),y+22,{al:'center',col:C.dim2,size:10,mono:true});
    U.line(g,X_(-60),y-30,X_(-60),y+10,C.green,2); U.pill(g,L(t2('file by EOBT − 60','send innen EOBT − 60')),X_(-60),y-42,{al:'center',col:C.green,size:11});
    U.line(g,X_(0),y-60,X_(0),y+10,C.white,2.4); U.pill(g,'EOBT',X_(0),y-72,{al:'center',col:C.white,size:11,mono:true});
    g.save(); g.fillStyle='rgba(240,180,64,.25)'; g.fillRect(X_(0),y-6,S.delay*kx,12); g.restore();
    U.line(g,X_(15),y-20,X_(15),y+10,C.amber,1.5,[4,3]); U.txt(g,'IFPS 15',X_(15),y+40,{al:'center',col:C.amber,size:10,mono:true}); U.line(g,X_(30),y-20,X_(30),y+10,C.red,1.5,[4,3]); U.txt(g,'SERA 30',X_(30),y+56,{al:'center',col:C.red,size:10,mono:true});
    U.pill(g,S.delay>15?L(t2('send a DLA (delay) message','send en DLA-melding (forsinkelse)')):L(t2('no message needed yet','ingen melding trengs ennå')),W*.5,H*.86,{al:'center',col:S.delay>15?C.amber:C.green,size:12.5}); }}
 ]};

/* =====================================================================================
   033 06 · FLIGHT MONITORING AND IN-FLIGHT RE-PLANNING
   ===================================================================================== */
const mon={k:'mon',t:t2('Monitoring','Overvåking'),d:t2('Fuel and time checks in flight, and what to do when the plan no longer holds (033 06).','Drivstoff- og tidskontroller underveis, og hva du gjør når planen ikke holder (033 06).'),
 S:{xb:4,gsA:430},
 steps:[
 {k:'fchk',t:t2('The fuel check','Drivstoffkontrollen'),
  d:t2('At each waypoint, write the <em>actual fuel</em> beside the <em>planned fuel</em> on the flight log. One difference can be a gauge or a wind; a difference that <em>keeps growing</em> is a trend. Project it forward: if the fuel at destination will fall below alternate plus final reserve, act early, while you still have choices.','Ved hvert veipunkt skriver du <em>faktisk drivstoff</em> ved siden av <em>planlagt drivstoff</em> i loggen. Én forskjell kan være en måler eller en vind; en forskjell som <em>fortsetter å vokse</em>, er en trend. Fremskriv den: faller drivstoffet ved destinasjonen under alternativ pluss endelig reserve, handler du tidlig, mens du fortsatt har valg.'),
  fx:t2('actual − planned at each waypoint · a growing difference is a trend · projected at destination ≥ alternate + final reserve','faktisk − planlagt ved hvert veipunkt · en voksende forskjell er en trend · fremskrevet ved destinasjon ≥ alternativ + endelig reserve'),
  look:t2('Planned fuel remaining (white) and actual (amber) along the route, with the projection to destination against the alternate and reserve lines.','Planlagt gjenværende drivstoff (hvitt) og faktisk (gult) langs ruten, med fremskrivingen til destinasjonen mot linjene for alternativ og reserve.'),
  ctl:[{k:'xb',label:t2('Extra burn','Ekstra forbruk'),min:0,max:12,step:.5,f:v=>'+'+nf(v,1)+' %'}],
  draw(g,W,H,S,X){ bg(g,W,H); const T=180, f0=12000, ff=2600, plan=t=>f0-ff*t/60, act=t=>f0-ff*(1+S.xb/100)*t/60, now=red()?100:40+((X.tm*8)%140), altn=1400, fr=1300;
    const x0=W*.16, x1=W*.94, yb=H*.86, yt=H*.2, kx=(x1-x0)/T, ky=(yb-yt)/f0;
    U.line(g,x0,yb-(altn+fr)*ky,x1,yb-(altn+fr)*ky,C.violet,1.4,[6,4]); U.txt(g,L(t2('alternate + final reserve','alternativ + endelig reserve')),x1,yb-(altn+fr)*ky-6,{al:'right',col:C.violet,size:11});
    U.line(g,x0,yb-fr*ky,x1,yb-fr*ky,C.red,1.4,[6,4]); U.txt(g,L(t2('final reserve','endelig reserve')),x1,yb-fr*ky-6,{al:'right',col:C.red,size:11});
    const pp=[], pa=[], pr=[]; for(let t=0;t<=T;t+=2){ pp.push([x0+t*kx,yb-plan(t)*ky]); if(t<=now) pa.push([x0+t*kx,yb-act(t)*ky]); else pr.push([x0+t*kx,yb-act(t)*ky]); }
    U.poly(g,pp,'rgba(255,255,255,.7)',2); U.poly(g,pa,C.amber,2.6); U.poly(g,pr,C.amber,1.6,[5,4]);
    for(let t=0;t<=now;t+=30){ U.dot(g,x0+t*kx,yb-act(t)*ky,4,C.amber); }
    const at=act(T); U.pill(g,L(t2('at destination ','ved destinasjon '))+kg(at),x1-4,yb-at*ky-18,{al:'right',col:at<altn+fr?C.red:C.green,size:11.5,mono:true}); },
  chip:S=>{ const at=12000-2600*(1+S.xb/100)*3; return [[t2('At destination','Ved destinasjon'),kg(at)],[t2('Margin','Margin'),kg(at-2700)]]; }},

 {k:'gs',t:t2('Groundspeed check and revised ETA','Groundspeed-kontroll og ny ETA'),
  d:t2('Compare the <em>time</em> you actually passed each waypoint with the planned time. From the distance between two fixes and the time it took, work out the real <em>groundspeed</em>, then a <em>revised ETA</em> for the rest of the route. Tell ATC if the ETA for the next reporting point changes by more than the limit (often 2–3 minutes), and recheck the fuel against the new time.','Sammenlign <em>tiden</em> du faktisk passerte hvert veipunkt med planlagt tid. Fra distansen mellom to fixer og tiden det tok regner du ut den virkelige <em>groundspeeden</em>, og så en <em>ny ETA</em> for resten av ruten. Si fra til ATC hvis ETA for neste rapporteringspunkt endres mer enn grensen (ofte 2–3 minutter), og kontroller drivstoffet mot den nye tiden.'),
  fx:t2('GS = distance between fixes ÷ time · revised ETA = now + distance to go ÷ GS · report ETA changes to ATC','GS = distanse mellom fixer ÷ tid · ny ETA = nå + gjenværende distanse ÷ GS · meld ETA-endringer til ATC'),
  look:t2('A planned groundspeed of 450 kt against the one you actually measure, and what it does to the arrival time over the 900 NM still to go.','Planlagt groundspeed på 450 kt mot den du faktisk måler, og hva den gjør med ankomsttiden over de 900 NM som gjenstår.'),
  ctl:[{k:'gsA',label:t2('Actual groundspeed','Faktisk groundspeed'),min:380,max:520,step:5,f:v=>v+' kt'}],
  draw(g,W,H,S,X){ bg(g,W,H); const togo=900, tp=togo/450*60, ta=togo/S.gsA*60, d=ta-tp, x0=W*.08, x1=W*.92, k=(x1-x0)/(Math.max(tp,ta)*1.05), y1=H*.38, y2=H*.6;
    U.txt(g,L(t2('Planned','Planlagt'))+' 450 kt',x0,y1-12,{col:C.dim,size:12,mono:true}); U.rr(g,x0,y1,tp*k*X.a,20,4); g.fillStyle='rgba(255,255,255,.5)'; g.fill(); U.txt(g,mins(tp),x0+tp*k+8,y1+15,{col:C.ink,size:12,mono:true});
    U.txt(g,L(t2('Actual ','Faktisk '))+S.gsA+' kt',x0,y2-12,{col:C.amber,size:12,mono:true}); U.rr(g,x0,y2,ta*k*X.a,20,4); g.fillStyle=C.amber; g.fill(); U.txt(g,mins(ta),x0+ta*k+8,y2+15,{col:C.amber,size:12,mono:true});
    U.pill(g,(d>=0?'+':'−')+nf(Math.abs(d),0)+' min '+(d>=0?L(t2('later','senere')):L(t2('earlier','tidligere'))),W*.5,H*.82,{al:'center',col:Math.abs(d)>3?C.red:C.green,size:13,mono:true}); },
  chip:S=>[[t2('Revised','Ny'),'ETA '+(S.gsA>=450?'−':'+')+nf(Math.abs(900/S.gsA*60-120),0)+' min']]},

 {k:'replan',t:t2('In-flight re-planning','Omplanlegging underveis'),
  d:t2('When the plan no longer holds, work down the options early: <em>fly more economically</em> (speed or level), take the <em>shorter route</em> ATC can give, choose a <em>closer alternate</em>, or <em>divert</em> to refuel. If you may land with less than final reserve, declare <em>MINIMUM FUEL</em>; if you will, declare <em>MAYDAY FUEL</em>. Re-planning in flight follows the same rules as before departure, with the fuel you actually have.','Når planen ikke holder, gå gjennom valgene tidlig: <em>fly mer økonomisk</em> (fart eller nivå), ta den <em>kortere ruten</em> ATC kan gi, velg et <em>nærmere alternativ</em>, eller <em>avled</em> for å fylle drivstoff. Kan du komme til å lande med mindre enn endelig reserve, si <em>MINIMUM FUEL</em>; vil du gjøre det, si <em>MAYDAY FUEL</em>. Omplanlegging underveis følger de samme reglene som før avgang, med drivstoffet du faktisk har.'),
  fx:t2('options: economy speed / level → shortcut → closer alternate → divert · MINIMUM FUEL: may land below FR · MAYDAY FUEL: will land below FR','valg: økonomisk fart / nivå → snarvei → nærmere alternativ → avled · MINIMUM FUEL: kan lande under FR · MAYDAY FUEL: vil lande under FR'),
  look:t2('The ladder of options, from the gentlest to the strongest, and the two fuel calls.','Stigen av valg, fra det mildeste til det sterkeste, og de to drivstoffmeldingene.'),
  draw(g,W,H,S,X){ bg(g,W,H); const st=[[t2('Fly economy speed or a better level','Fly økonomisk fart eller et bedre nivå'),C.green],[t2('Ask ATC for a shorter route','Be ATC om en kortere rute'),C.green],[t2('Choose a closer alternate','Velg et nærmere alternativ'),C.amber],[t2('Divert and refuel','Avled og fyll drivstoff'),C.amber],[t2('"MINIMUM FUEL": may land below final reserve','«MINIMUM FUEL»: kan lande under endelig reserve'),'#E58F3A'],[t2('"MAYDAY MAYDAY MAYDAY FUEL": will land below final reserve','«MAYDAY MAYDAY MAYDAY FUEL»: vil lande under endelig reserve'),C.red]];
    const h=(H*.84)/st.length; st.forEach(([t,c],i)=>{ const y=H*.08+i*h, x=W*.06+i*W*.03; U.panel(g,x,y,W*.88-i*W*.06,h-8,{r:6,bg:'rgba(255,255,255,.04)',bd:c}); U.txt(g,(i+1)+'  '+L(t),x+12,y+h*.58,{col:c,size:X.ph?10.5:13,w:600}); }); }}
 ]};

window.FPMDATA={CHAPTERS:{vfr,ifr,fuel,pre,fpl,mon},ILL:{},CARD:{},CARDKEY:{},U,t2};
})();
