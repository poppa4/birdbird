/* NORDAP – inst-course.js: the step-by-step model for the Instrumentation labs (EASA 022).
   Five chapters, one basic principle per step: air data (airdata.html), gyroscopes and inertial systems (gyros.html),
   autoflight and alerting (autoflight.html). Uses course.js (COURSE), airdatacore.js (ADC) and gyrocore.js (GYC).
   Exports window.INSTDATA for atpllab.js. Own drawings; teaching values only. */
(function(){
'use strict';
if(!window.COURSE||!window.ADC||!window.GYC||!window.LAB) return;
const {U}=COURSE, A=ADC, Y=GYC, {L,nf}=LAB, t2=(en,no)=>({en,no}), C=U.C, D2R=Math.PI/180;
const no=()=>LAB.lang==='no';
const clamp=U.clamp, seg=U.seg;
const red=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const ft=v=>nf(Math.round(v),0)+' ft';
function bg(g,W,H){ const gr=g.createRadialGradient(W*.45,H*.2,10,W*.5,H*.5,Math.max(W,H)*.8); gr.addColorStop(0,'#1c2731'); gr.addColorStop(1,'#0b1116'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function sky(g,W,H,gy){ const gr=g.createLinearGradient(0,0,0,gy); gr.addColorStop(0,'#16273a'); gr.addColorStop(1,'#2a4a66'); g.fillStyle=gr; g.fillRect(0,0,W,gy); g.fillStyle='#24342b'; g.fillRect(0,gy,W,H-gy); }
/* a labelled box for block diagrams */
function box(g,x,y,w,h,t,s,col,o){ o=o||{}; U.panel(g,x,y,w,h,{r:7,bg:o.bg||'rgba(14,22,30,.92)',bd:col||'rgba(255,255,255,.2)'});
  U.txt(g,t,x+w/2,y+(s?h/2-2:h/2+5),{al:'center',col:col||C.ink,size:o.size||12.5,w:650});
  if(s) U.txt(g,s,x+w/2,y+h/2+14,{al:'center',col:C.dim,size:10.5,w:500}); }
function link(g,x0,y0,x1,y1,col,o){ U.arrow(g,x0,y0,x1,y1,col||'rgba(200,215,225,.55)',Object.assign({lw:1.8,head:8},o||{})); }
/* round dial with a needle; v0..v1 over sweep degrees starting at start (clockwise from up) */
function dial(g,cx,cy,r,v,v0,v1,o){ o=o||{}; const st=o.start??-135, sw=o.sweep??270;
  U.dot(g,cx,cy,r*1.06,'#05070a','rgba(255,255,255,.18)',1.2); U.dot(g,cx,cy,r,'#10171d');
  const n=o.ticks||10; for(let i=0;i<=n;i++){ const a=(st+sw*i/n-90)*D2R; U.line(g,cx+Math.cos(a)*r*.92,cy+Math.sin(a)*r*.92,cx+Math.cos(a)*r*.76,cy+Math.sin(a)*r*.76,'rgba(236,242,246,.8)',1.4);
    if(o.lab) U.txt(g,o.lab(v0+(v1-v0)*i/n),cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.6+4,{al:'center',col:C.ink,size:r>60?10.5:9,mono:true}); }
  const k=clamp((v-v0)/(v1-v0),-.03,1.03), a=(st+sw*k-90)*D2R; U.line(g,cx,cy,cx+Math.cos(a)*r*.86,cy+Math.sin(a)*r*.86,o.col||C.white,3); U.dot(g,cx,cy,4,'#c9d2da');
  if(o.title) U.txt(g,o.title,cx,cy+r*.42,{al:'center',col:C.dim,size:10.5,w:650}); if(o.read) U.txt(g,o.read,cx,cy+r*1.32,{al:'center',col:o.col||C.ink,size:12,mono:true,w:600}); }
/* horizontal bar with a label and value */
function bar(g,x,y,w,k,col,lab,val){ U.panel(g,x,y,w,14,{r:4,bg:'rgba(255,255,255,.05)'}); U.rr(g,x,y,Math.max(2,w*clamp(k,0,1)),14,4); g.fillStyle=col; g.fill();
  U.txt(g,lab,x,y-6,{col:C.dim,size:11,w:600}); U.txt(g,val,x+w,y-6,{al:'right',col,size:11.5,mono:true,w:600}); }
/* attitude indicator: pitch (deg, up +), bank (deg, right +) */
function adi(g,cx,cy,r,pitch,bank,o){ o=o||{}; g.save(); g.beginPath(); g.arc(cx,cy,r,0,7); g.clip();
  g.translate(cx,cy); g.rotate(-bank*D2R); const ppd=r/28, off=pitch*ppd;
  g.fillStyle='#2f6fa8'; g.fillRect(-r*2,-r*3+off,r*4,r*3); g.fillStyle='#7a5532'; g.fillRect(-r*2,off,r*4,r*3);
  U.line(g,-r*2,off,r*2,off,C.white,2);
  for(let p=-20;p<=20;p+=5){ if(!p) continue; const y=off-p*ppd, w=p%10===0?r*.32:r*.16; U.line(g,-w,y,w,y,'rgba(255,255,255,.85)',1.3); if(p%10===0) U.txt(g,String(Math.abs(p)),w+4,y+4,{col:C.white,size:9,mono:true}); }
  g.restore(); U.dot(g,cx,cy,r,null,'rgba(255,255,255,.3)',2);
  for(const b of [-60,-45,-30,-20,-10,10,20,30,45,60]){ const a=(b-90)*D2R; U.line(g,cx+Math.cos(a)*r*.9,cy+Math.sin(a)*r*.9,cx+Math.cos(a)*r,cy+Math.sin(a)*r,C.white,Math.abs(b)%30===0?2:1.2); }
  const ba=(-bank-90)*D2R; U.poly(g,[[cx+Math.cos(ba)*r*.86,cy+Math.sin(ba)*r*.86],[cx+Math.cos(ba-.06)*r*.76,cy+Math.sin(ba-.06)*r*.76],[cx+Math.cos(ba+.06)*r*.76,cy+Math.sin(ba+.06)*r*.76]],null,1,null,true,C.white);
  U.line(g,cx-r*.55,cy,cx-r*.18,cy,C.amber,4); U.line(g,cx+r*.18,cy,cx+r*.55,cy,C.amber,4); U.dot(g,cx,cy,3.5,C.amber);
  if(o.fd){ const [fp,fb]=o.fd; U.line(g,cx-r*.6,cy-fp*ppd,cx+r*.6,cy-fp*ppd,C.green,2.6); U.line(g,cx+fb*r*.03,cy-r*.6,cx+fb*r*.03,cy+r*.6,C.green,2.6); } }

/* =====================================================================================
   CHAPTER · AIR DATA (airdata.html)
   ===================================================================================== */
const air={k:'air',t:t2('Air data','Luftdata'),d:t2('Pitot and static pressure, and every instrument that is built on them.','Pitot- og statisk trykk, og alle instrumentene som bygger på dem.'),
 S:{cas:200,alt:10000,qnh:1013,set:1013,ind:5000,dT:-20,hst:4000,pa:30000,mach:.78,isa:0,roc:1500,fault:'static',phase:'desc'},
 steps:[
 {k:'pt',t:t2('Pitot and static pressure','Pitot- og statisk trykk'),
  d:t2('The <em>static ports</em> on the side of the fuselage feel the still air pressure around the aircraft: static pressure. The <em>pitot tube</em> faces the airflow and feels static pressure plus the push of the air rammed into it: total pressure. The difference, <em>dynamic pressure</em>, grows with speed.','<em>Statiske åpninger</em> på siden av flykroppen kjenner trykket i den rolige luften rundt flyet: statisk trykk. <em>Pitotrøret</em> peker mot luftstrømmen og kjenner statisk trykk pluss trykket fra luften som presses inn: totaltrykk. Forskjellen, <em>dynamisk trykk</em>, øker med farten.'),
  fx:t2('total = static + dynamic · altimeter and VSI: static only · ASI: total − static','total = statisk + dynamisk · høydemåler og variometer: bare statisk · fartsmåler: total − statisk'),
  look:t2('The nose with its pitot tube and static port, the pipes to the three instruments, and bars for the three pressures. Change the speed and height.','Nesen med pitotrøret og den statiske åpningen, rørene til de tre instrumentene, og stolper for de tre trykkene. Endre fart og høyde.'),
  ctl:[{k:'cas',label:t2('Airspeed (CAS)','Fart (CAS)'),min:0,max:340,step:5,f:v=>v+' kt'},{k:'alt',label:t2('Altitude','Høyde'),min:0,max:40000,step:500,f:v=>ft(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const ps=A.pressAt(S.alt), qc=A.qcFromCas(S.cas), pt=ps+qc, a=X.a, ph=X.ph;
    const fx=W*(ph?.16:.2), fy=H*.3, fw=W*(ph?.62:.34);
    g.save(); g.fillStyle='#cfd8df'; g.beginPath(); g.moveTo(fx+fw,fy-28); g.lineTo(fx+60,fy-28); g.quadraticCurveTo(fx,fy-24,fx,fy+4); g.quadraticCurveTo(fx,fy+30,fx+60,fy+34); g.lineTo(fx+fw,fy+34); g.closePath(); g.fill(); g.restore();
    U.line(g,fx-36,fy+8,fx+6,fy+8,'#e8eef2',4); U.dot(g,fx-36,fy+8,2.5,'#0b1116');
    const sx=fx+fw*.55; U.dot(g,sx,fy+10,4,'#0b1116','#5e6d7c',1.2);
    const tm=red()?0:X.tm; for(let i=0;i<5;i++){ const xx=fx-120+((tm*60*(.3+S.cas/340)+i*26)%110); U.arrow(g,xx,fy+8,xx+16,fy+8,'rgba(127,198,238,.7)',{lw:1.5,head:6}); }
    U.pill(g,L(t2('pitot: total','pitot: total')),fx-30,fy-20,{col:C.amber,size:10.5}); U.pill(g,L(t2('static port','statisk åpning')),sx,fy+52,{al:'center',col:C.blue,size:10.5});
    const iy=H*(ph?.64:.62), r=Math.min(W,H)*(ph?.09:.08), xs=ph?[W*.18,W*.5,W*.82]:[W*.12,W*.3,W*.48];
    const p1=[fx-20,fy+8], p2=[sx,fy+14];
    U.poly(g,[p1,[p1[0],iy-r-30],[xs[0]-8,iy-r-30],[xs[0]-8,iy-r]],C.amber,2,null,false);
    U.poly(g,[p2,[p2[0],iy-r-16],[xs[0]+8,iy-r-16],[xs[0]+8,iy-r]],C.blue,2); U.poly(g,[[p2[0],iy-r-16],[xs[2],iy-r-16],[xs[2],iy-r]],C.blue,2); U.line(g,xs[1],iy-r-16,xs[1],iy-r,C.blue,2);
    dial(g,xs[0],iy,r,S.cas,0,350,{title:'ASI',read:S.cas+' kt',col:C.white,ticks:7});
    dial(g,xs[1],iy,r,(S.alt%1000),0,1000,{title:'ALT',read:ft(S.alt),ticks:10,start:0,sweep:360});
    dial(g,xs[2],iy,r,0,-2000,2000,{title:'VSI',read:'0 ft/min',ticks:8,start:-90,sweep:180});
    if(!ph){ const bx=W*.62, bw=W*.32; bar(g,bx,H*.22,bw,ps/1013.25*a,C.blue,L(t2('Static','Statisk')),nf(ps,0)+' hPa'); bar(g,bx,H*.36,bw,pt/1100*a,C.amber,L(t2('Total','Total')),nf(pt,0)+' hPa'); bar(g,bx,H*.5,bw,qc/250*a,C.green,L(t2('Dynamic = total − static','Dynamisk = total − statisk')),nf(qc,1)+' hPa');
      U.wrap(g,L(t2('The ASI reads the dynamic pressure. The altimeter and VSI only need the static pressure.','Fartsmåleren leser det dynamiske trykket. Høydemåleren og variometeret trenger bare det statiske.')),bx,H*.64,bw,{col:C.dim,size:12,w:500,lh:17}); } },
  chip:S=>{ const ps=A.pressAt(S.alt), qc=A.qcFromCas(S.cas); return [[t2('Static','Statisk'),nf(ps,0)+' hPa'],[t2('Dynamic','Dynamisk'),nf(qc,1)+' hPa'],[t2('Total','Total'),nf(ps+qc,0)+' hPa']]; }},

 {k:'alt',t:t2('The altimeter and its setting','Høydemåleren og innstillingen'),
  d:t2('The altimeter is a barometer marked in feet: it turns static pressure into height using the standard atmosphere, about <em>27 ft per hPa</em> near the ground. The subscale sets the pressure it counts from: <em>QNH</em> gives altitude above sea level, <em>QFE</em> height above the airfield, and <em>1013</em> gives flight levels. Set the wrong pressure and the whole reading shifts.','Høydemåleren er et barometer merket i fot: den gjør statisk trykk om til høyde ved hjelp av standardatmosfæren, omtrent <em>27 ft per hPa</em> nær bakken. Underskalaen bestemmer trykket den regner fra: <em>QNH</em> gir høyde over havet, <em>QFE</em> høyde over flyplassen, og <em>1013</em> gir flygenivåer. Står feil trykk inne, flytter hele avlesningen seg.'),
  fx:t2('error ≈ 27 ft × (QNH − setting) · "high to low, look out below"','feil ≈ 27 ft × (QNH − innstilling) · «fra høyt til lavt, se opp for bakken»'),
  look:t2('The aircraft flies at the altitude it reads. The real local QNH and the pressure set in the window decide where it really is above the ground.','Flyet flyr i høyden det viser. Det virkelige lokale QNH og trykket i vinduet avgjør hvor det egentlig er over bakken.'),
  ctl:[{k:'qnh',label:t2('Real QNH','Virkelig QNH'),min:980,max:1040,step:1,f:v=>v+' hPa'},{k:'set',label:t2('Set on the altimeter','Satt på høydemåleren'),min:980,max:1040,step:1,f:v=>v+' hPa'},{k:'ind',label:t2('Indicated altitude','Vist høyde'),min:1000,max:9000,step:100,f:v=>ft(v)}],
  draw(g,W,H,S,X){ const gy=H*.86; sky(g,W,H,gy); const tru=S.ind+(S.qnh-S.set)*27.3, k=(gy-H*.1)/10000, a=X.a;
    for(let h=0;h<=10000;h+=1000){ const y=gy-h*k; U.line(g,W*.08,y,W*.6,y,'rgba(255,255,255,.07)',1); U.txt(g,nf(h,0),W*.06,y+4,{al:'right',col:C.dim2,size:9.5,mono:true}); }
    const x=W*.34, yt=gy-tru*k*a, yi=gy-S.ind*k;
    U.line(g,x,yi,W*.62,yi,'rgba(240,180,64,.8)',1.5,[6,4]); U.pill(g,L(t2('reads ','viser '))+ft(S.ind),W*.62,yi,{col:C.amber,size:11,mono:true});
    U.line(g,x,yt,x,gy,'rgba(113,204,147,.7)',2); U.txt(g,L(t2('really ','egentlig '))+ft(tru),x+8,(yt+gy)/2,{col:C.green,size:12,mono:true,w:600,halo:true});
    U.plane(g,x,yt,90,22,C.white);
    const cx=W*(X.ph?.78:.8), cy=H*.36, r=Math.min(W,H)*.15; dial(g,cx,cy,r,S.ind%1000,0,1000,{start:0,sweep:360,ticks:10,lab:v=>String(Math.round(v/100)%10),read:ft(S.ind)});
    U.pill(g,S.set+' hPa',cx,cy+r*.5,{al:'center',col:C.white,size:11,mono:true,r:3});
    const e=tru-S.ind; if(Math.abs(e)>20) U.pill(g,(e<0?L(t2('LOWER than you think: ','LAVERE enn du tror: ')):L(t2('higher than you think: ','høyere enn du tror: ')))+ft(Math.abs(e)),W*.34,H*.06+8,{al:'center',col:e<0?C.red:C.green,size:12,bg:e<0?'rgba(80,18,14,.9)':undefined}); },
  chip:S=>{ const tru=S.ind+(S.qnh-S.set)*27.3; return [[t2('Indicated','Vist'),ft(S.ind)],[t2('True altitude','Virkelig høyde'),ft(tru)],[t2('Error','Feil'),(tru-S.ind>=0?'+':'')+ft(tru-S.ind)]]; }},

 {k:'temp',t:t2('Temperature error','Temperaturfeil'),
  d:t2('The altimeter assumes standard temperature. Cold air is denser, so the pressure levels sit closer together and lower down: in cold air you are <em>lower than the altimeter shows</em>. The error is about <em>4 % of the height above the station for every 10 °C</em> colder than standard. Warm air does the opposite.','Høydemåleren antar standard temperatur. Kald luft er tettere, så trykknivåene ligger tettere og lavere: i kald luft er du <em>lavere enn høydemåleren viser</em>. Feilen er omtrent <em>4 % av høyden over stasjonen for hver 10 °C</em> kaldere enn standard. Varm luft gir det motsatte.'),
  fx:t2('error ≈ 4 % × height above station × (ISA deviation ÷ 10 °C) · cold: add to minimum altitudes','feil ≈ 4 % × høyde over stasjonen × (ISA-avvik ÷ 10 °C) · kaldt: legg til på minstehøyder'),
  look:t2('Two columns of air with the same pressure levels: one at ISA, one at your temperature. The aircraft flies on the same pressure level in both.','To luftsøyler med de samme trykknivåene: én i ISA, én med din temperatur. Flyet flyr på samme trykknivå i begge.'),
  ctl:[{k:'dT',label:t2('ISA deviation','ISA-avvik'),min:-40,max:30,step:1,f:v=>(v>0?'+':'')+v+' °C'},{k:'hst',label:t2('Height above station','Høyde over stasjonen'),min:500,max:8000,step:100,f:v=>ft(v)}],
  draw(g,W,H,S,X){ const gy=H*.86; sky(g,W,H,gy); const k=(gy-H*.12)/9000, f=1+S.dT/(273.15+15-0.00198*S.hst), a=X.a;
    const cols=[[W*.25,1,'ISA',C.dim],[W*.62,f,(S.dT>0?'ISA +':'ISA ')+S.dT+' °C',S.dT<0?C.blue:C.amber]];
    cols.forEach(([x,ff,lab,col])=>{ U.panel(g,x-W*.12,H*.1,W*.24,gy-H*.1,{r:4,bg:S.dT<0&&ff!==1?'rgba(127,198,238,.07)':ff!==1?'rgba(240,180,64,.06)':'rgba(255,255,255,.03)',bd:'rgba(255,255,255,.06)'});
      for(let h=1000;h<=9000;h+=1000){ const y=gy-h*k*(1+(ff-1)*a); U.line(g,x-W*.12,y,x+W*.12,y,'rgba(200,215,225,.22)',1); }
      U.txt(g,lab,x,H*.08,{al:'center',col,size:12,mono:true,w:600}); });
    const yI=gy-S.hst*k, yT=gy-S.hst*k*(1+(f-1)*a);
    U.plane(g,cols[0][0],yI,90,20,C.white); U.plane(g,cols[1][0],yT,90,20,S.dT<0?C.blue:C.amber);
    U.line(g,cols[0][0]+30,yI,cols[1][0]-30,yI,'rgba(255,255,255,.35)',1,[4,4]);
    const e=S.hst*(f-1); U.txt(g,(e<0?'':'+')+ft(e),cols[1][0]+W*.13,(yI+yT)/2+4,{col:e<0?C.red:C.green,size:13,mono:true,w:700,halo:true});
    U.line(g,0,gy,W,gy,'rgba(255,255,255,.25)',1); U.txt(g,L(t2('station','stasjon')),W*.02,gy+14,{col:C.dim,size:10.5}); },
  chip:S=>{ const f=1+S.dT/(273.15+15-0.00198*S.hst), e=S.hst*(f-1); return [[t2('Indicated','Vist'),ft(S.hst)],[t2('True','Virkelig'),ft(S.hst+e)],[t2('Rule 4 %/10 °C','Regel 4 %/10 °C'),ft(S.hst*.04*S.dT/10)]]; }},

 {k:'asi',t:t2('From IAS to TAS','Fra IAS til TAS'),
  d:t2('The airspeed indicator reads dynamic pressure, so it shows what the wing feels, not how fast you move through the air. <em>IAS</em> corrected for instrument and position error is <em>CAS</em>; corrected for compressibility it is <em>EAS</em>; corrected for density it is <em>TAS</em>. Higher up the air is thinner, so the same IAS means a much higher TAS.','Fartsmåleren leser dynamisk trykk, så den viser det vingen kjenner, ikke hvor fort du beveger deg gjennom luften. <em>IAS</em> rettet for instrument- og posisjonsfeil er <em>CAS</em>; rettet for kompressibilitet er den <em>EAS</em>; rettet for tetthet er den <em>TAS</em>. Høyere oppe er luften tynnere, så samme IAS betyr mye høyere TAS.'),
  fx:t2('ICE-T: IAS → CAS → EAS → TAS · TAS ≈ CAS + 2 % per 1000 ft · TAS = EAS ÷ √(density ratio)','ICE-T: IAS → CAS → EAS → TAS · TAS ≈ CAS + 2 % per 1000 ft · TAS = EAS ÷ √(tetthetsforhold)'),
  look:t2('The four speeds as a ladder. At sea level in ISA they are the same; climb and watch TAS pull away.','De fire fartene som en stige. Ved havnivå i ISA er de like; stig og se TAS dra fra.'),
  ctl:[{k:'cas',label:'CAS',min:100,max:340,step:5,f:v=>v+' kt'},{k:'pa',label:t2('Pressure altitude','Trykkhøyde'),min:0,max:41000,step:1000,f:v=>ft(v)},{k:'isa',label:t2('ISA deviation','ISA-avvik'),min:-20,max:20,step:1,f:v=>(v>0?'+':'')+v+' °C'}],
  draw(g,W,H,S,X){ bg(g,W,H); const s=A.speeds(S.cas,S.pa,S.isa), a=X.a, max=600, x0=W*.12, bw=W*.7, ph=X.ph;
    const rows=[['IAS',S.cas,C.dim,t2('what the needle shows','det nålen viser')],['CAS',S.cas,C.white,t2('+ instrument and position error','+ instrument- og posisjonsfeil')],['EAS',s.eas,C.blue,t2('− compressibility','− kompressibilitet')],['TAS',s.tas,C.green,t2('÷ √ density ratio','÷ √ tetthetsforhold')]];
    rows.forEach(([n,v,col,why],i)=>{ const y=H*(.18+i*.18); U.txt(g,n,x0-10,y+12,{al:'right',col,size:15,w:700,mono:true}); U.rr(g,x0,y,bw,22,5); g.fillStyle='rgba(255,255,255,.05)'; g.fill();
      U.rr(g,x0,y,Math.max(3,bw*v/max*a),22,5); g.fillStyle=col; g.globalAlpha=.85; g.fill(); g.globalAlpha=1;
      U.txt(g,nf(v,0)+' kt',x0+bw*v/max*a+8,y+16,{col,size:13,mono:true,w:600}); if(!ph) U.txt(g,L(why),x0,y+40,{col:C.dim2,size:10.5,w:500}); });
    U.txt(g,'M '+nf(s.M,2),W*.9,H*.88,{al:'right',col:C.amber,size:14,mono:true,w:700}); },
  chip:S=>{ const s=A.speeds(S.cas,S.pa,S.isa); return [['EAS',nf(s.eas,0)+' kt'],['TAS',nf(s.tas,0)+' kt'],[t2('2 % rule','2 %-regel'),nf(A.tasThumb(S.cas,S.pa),0)+' kt'],['Mach',nf(s.M,3)]]; }},

 {k:'mach',t:t2('Mach number and temperature','Mach-tall og temperatur'),
  d:t2('High up, jets fly a <em>Mach number</em>: TAS divided by the local speed of sound. The speed of sound depends only on the air temperature, so the same Mach number gives a lower TAS in colder air. The probe outside also warms up from the air rammed into it: it reads <em>TAT</em>, higher than the real outside air temperature, <em>SAT</em>.','Høyt oppe flyr jetfly et <em>Mach-tall</em>: TAS delt på lokal lydhastighet. Lydhastigheten avhenger bare av lufttemperaturen, så samme Mach-tall gir lavere TAS i kaldere luft. Sonden ute varmes også opp av luften som presses inn: den viser <em>TAT</em>, høyere enn den virkelige utetemperaturen, <em>SAT</em>.'),
  fx:t2('M = TAS ÷ LSS · LSS = 38.94 × √T(K) kt · TAT ≈ SAT × (1 + 0.2 M²), in kelvin','M = TAS ÷ LSS · LSS = 38,94 × √T(K) kt · TAT ≈ SAT × (1 + 0,2 M²), i kelvin'),
  look:t2('The Mach dial, two thermometers (SAT and TAT) and the TAS that results. Change the Mach number and the temperature.','Mach-skiven, to termometre (SAT og TAT) og TAS-en som blir resultatet. Endre Mach-tallet og temperaturen.'),
  ctl:[{k:'mach',label:'Mach',min:.3,max:.9,step:.01,f:v=>'M '+nf(v,2)},{k:'pa',label:t2('Pressure altitude','Trykkhøyde'),min:10000,max:41000,step:1000,f:v=>ft(v)},{k:'isa',label:t2('ISA deviation','ISA-avvik'),min:-20,max:20,step:1,f:v=>(v>0?'+':'')+v+' °C'}],
  draw(g,W,H,S,X){ bg(g,W,H); const sat=A.isaTemp(S.pa)+S.isa, a=A.sos(sat), tas=S.mach*a, tat=(sat+273.15)*(1+.2*S.mach*S.mach)-273.15, ph=X.ph;
    const r=Math.min(W,H)*.2, cx=W*(ph?.3:.24), cy=H*.45; dial(g,cx,cy,r,S.mach,.3,.9,{ticks:6,lab:v=>nf(v,1),title:'MACH',read:'M '+nf(S.mach,2),col:C.amber});
    const th=(x,t,lab,col)=>{ const y0=H*.78, y1=H*.16, k=clamp((t+70)/100,0,1); U.rr(g,x-7,y1,14,y0-y1,7); g.fillStyle='rgba(255,255,255,.06)'; g.fill(); U.rr(g,x-7,y0-(y0-y1)*k*X.a,14,(y0-y1)*k*X.a,7); g.fillStyle=col; g.fill(); U.dot(g,x,y0+6,11,col);
      U.txt(g,lab,x,y1-10,{al:'center',col,size:12,w:700,mono:true}); U.txt(g,(t>0?'+':'')+nf(t,0)+' °C',x,y0+32,{al:'center',col,size:12,mono:true}); };
    th(W*(ph?.62:.52),sat,'SAT',C.blue); th(W*(ph?.8:.64),tat,'TAT',C.amber);
    if(!ph){ U.txt(g,L(t2('Speed of sound','Lydhastighet')),W*.75,H*.3,{col:C.dim,size:12}); U.txt(g,nf(a,0)+' kt',W*.75,H*.36,{col:C.ink,size:18,mono:true,w:700});
      U.txt(g,'TAS = M × LSS',W*.75,H*.5,{col:C.dim,size:12,mono:true}); U.txt(g,nf(tas,0)+' kt',W*.75,H*.57,{col:C.green,size:22,mono:true,w:700}); } },
  chip:S=>{ const sat=A.isaTemp(S.pa)+S.isa, a=A.sos(sat); return [['SAT',nf(sat,0)+' °C'],['TAT',nf((sat+273.15)*(1+.2*S.mach*S.mach)-273.15,0)+' °C'],['LSS',nf(a,0)+' kt'],['TAS',nf(S.mach*a,0)+' kt']]; }},

 {k:'vsi',t:t2('The vertical speed indicator','Variometeret'),
  d:t2('The VSI compares the static pressure now with the static pressure a few seconds ago: a capsule is fed directly, the case through a small metered leak. When you climb, the case pressure lags behind, and the difference is the rate of climb. Because of that leak, a simple VSI <em>lags</em> by a few seconds; an <em>IVSI</em> adds small accelerometers to remove the lag.','Variometeret sammenligner det statiske trykket nå med det statiske trykket for noen sekunder siden: en kapsel får trykket direkte, huset gjennom en liten kalibrert lekkasje. Når du stiger, henger trykket i huset etter, og forskjellen er stigehastigheten. På grunn av lekkasjen <em>henger</em> et enkelt variometer noen sekunder etter; et <em>IVSI</em> har små akselerometre som fjerner forsinkelsen.'),
  fx:t2('reads the rate of change of static pressure · lag about 6 s · IVSI: accelerometers remove the lag','leser endringen i statisk trykk · forsinkelse omtrent 6 s · IVSI: akselerometre fjerner forsinkelsen'),
  look:t2('The aircraft pitches up into a climb every few seconds and levels off again. White: the real vertical speed. Amber: what a simple VSI shows. Green: an IVSI.','Flyet går over i stigning med noen sekunders mellomrom og flater ut igjen. Hvit: den virkelige vertikalhastigheten. Gul: det et enkelt variometer viser. Grønn: et IVSI.'),
  ctl:[{k:'roc',label:t2('Rate of climb','Stigehastighet'),min:500,max:3000,step:100,f:v=>v+' ft/min'}],
  draw(g,W,H,S,X){ bg(g,W,H); const T=16, tau=6, tm=red()?7:X.tm%T, real=t=>(t%T)>2&&(t%T)<9?S.roc:0;
    const lag=t=>{ let v=0; for(let s=0;s<=t;s+=.05){ v+=(real(s)-v)*(1-Math.exp(-.05/(tau/3))); } return v; };
    const x0=W*.08, x1=W*(X.ph?.92:.6), yb=H*.82, yt=H*.18, kx=(x1-x0)/T, ky=(yb-yt)/3200;
    U.line(g,x0,yb,x1,yb,'rgba(255,255,255,.2)',1); for(let v=1000;v<=3000;v+=1000){ U.line(g,x0,yb-v*ky,x1,yb-v*ky,'rgba(255,255,255,.06)',1); U.txt(g,v+'',x0-4,yb-v*ky+4,{al:'right',col:C.dim2,size:9.5,mono:true}); }
    const pr=[],pl=[],pi=[]; for(let t=0;t<=tm;t+=.1){ pr.push([x0+t*kx,yb-real(t)*ky]); pl.push([x0+t*kx,yb-lag(t)*ky]); pi.push([x0+t*kx,yb-Math.min(S.roc,lag(t)*1.0+(real(t)-lag(t))*.85)*ky]); }
    U.poly(g,pr,C.white,2); U.poly(g,pl,C.amber,2.4); U.poly(g,pi,C.green,1.6,[5,4]);
    if(!X.ph){ const r=Math.min(W,H)*.17, cx=W*.8, cy=H*.42, v=lag(tm); dial(g,cx,cy,r,v,-3000,3000,{start:-90,sweep:180,ticks:6,lab:v=>String(Math.abs(v/1000)),title:'VSI ×1000',read:nf(v,0)+' ft/min',col:C.amber}); } },
  chip:S=>[[t2('Real','Virkelig'),S.roc+' ft/min'],[t2('Lag','Forsinkelse'),'≈ 6 s']]},

 {k:'block',t:t2('Blocked pitot or static','Blokkert pitot eller statisk'),
  d:t2('Ice, insects or tape can block the system. A <em>blocked static port</em> freezes the altimeter and the VSI reads zero; the ASI then over-reads in a descent and under-reads in a climb. A <em>blocked pitot with the drain open</em> lets the pressure leak away and the ASI falls to zero. A <em>blocked pitot and drain</em> traps the pressure, and the ASI behaves like an altimeter: it over-reads in a climb.','Is, insekter eller tape kan blokkere systemet. En <em>blokkert statisk åpning</em> fryser høydemåleren, og variometeret viser null; fartsmåleren viser da for mye i nedstigning og for lite i stigning. Et <em>blokkert pitotrør med åpen drenering</em> lar trykket lekke ut, og fartsmåleren faller mot null. Er <em>både pitot og drenering blokkert</em>, låses trykket inne, og fartsmåleren oppfører seg som en høydemåler: den viser for mye i stigning.'),
  fx:t2('static blocked: ALT frozen, VSI 0, ASI wrong · pitot + drain blocked: ASI acts as an altimeter · fix: alternate static, pitot heat','statisk blokkert: ALT frosset, VSI 0, ASI feil · pitot + drenering blokkert: ASI virker som høydemåler · tiltak: alternativ statisk, pitotvarme'),
  look:t2('Pick a blockage and a climb or descent at constant real speed: the three instruments show what you would see, the arrows how each one is wrong.','Velg en blokkering og stigning eller nedstigning med konstant virkelig fart: de tre instrumentene viser det du ville sett, pilene hvordan hvert av dem tar feil.'),
  seg:[{k:'fault',label:t2('Blocked','Blokkert'),items:[['static',t2('Static','Statisk')],['pitot',t2('Pitot, drain open','Pitot, åpen drenering')],['both',t2('Pitot and drain','Pitot og drenering')]]},{k:'phase',label:t2('Flight','Flyging'),items:[['climb',t2('Climb','Stigning')],['desc',t2('Descent','Nedstigning')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const up=S.phase==='climb'?1:-1, tm=red()?6:X.tm%10, alt=8000+up*tm*200, alt0=8000, cas=220, ph=X.ph;
    const ps=A.pressAt(alt), ps0=A.pressAt(alt0), qc=A.qcFromCas(cas), pt=ps+qc, pt0=ps0+qc;
    let sps=ps, spt=pt; if(S.fault==='static'){ sps=ps0; } else if(S.fault==='pitot'){ spt=sps; } else if(S.fault==='both'){ spt=pt0; }
    const ias=A.casFromQc(Math.max(0,spt-sps)), salt=A.pressAlt(sps), vs=S.fault==='static'?0:up*1200;
    const r=Math.min(W,H)*(ph?.12:.14), xs=[W*.2,W*.5,W*.8], cy=H*.42;
    const ia=ias-cas, aa=salt-alt;
    dial(g,xs[0],cy,r,ias,0,350,{title:'ASI',read:nf(ias,0)+' kt',ticks:7}); dial(g,xs[1],cy,r,salt%1000,0,1000,{title:'ALT',read:ft(salt),start:0,sweep:360});
    dial(g,xs[2],cy,r,vs,-2000,2000,{title:'VSI',read:nf(vs,0)+' ft/min',start:-90,sweep:180,ticks:8});
    const tag=(x,d,thr,unit)=>{ const ok=Math.abs(d)<thr; U.pill(g,ok?L(t2('correct','riktig')):(d>0?L(t2('over-reads ','viser for mye ')):L(t2('under-reads ','viser for lite ')))+nf(Math.abs(d),0)+unit,x,cy+r*1.75,{al:'center',col:ok?C.green:C.red,size:10.5,bg:ok?undefined:'rgba(80,18,14,.9)'}); };
    tag(xs[0],ia,3,' kt'); tag(xs[1],aa,30,' ft'); tag(xs[2],S.fault==='static'?-up*1200:0,50,' ft/min');
    U.txt(g,L(t2('Real: ','Virkelig: '))+cas+' kt · '+ft(alt)+' · '+(up>0?'+':'−')+'1200 ft/min',W*.5,H*.1,{al:'center',col:C.dim,size:12,mono:true}); },
  chip:S=>[[t2('Blocked','Blokkert'),L({static:t2('static','statisk'),pitot:t2('pitot','pitot'),both:t2('pitot + drain','pitot + drenering')}[S.fault])],[t2('Fix','Tiltak'),S.fault==='static'?L(t2('alternate static','alternativ statisk')):L(t2('pitot heat','pitotvarme'))]]}
 ]};

/* =====================================================================================
   CHAPTER · GYROSCOPES (gyros.html)
   ===================================================================================== */
const gyro={k:'gyro',t:t2('Gyroscopes','Gyroer'),d:t2('Rigidity and precession, and the instruments built on them.','Stivhet og presesjon, og instrumentene som bygger på dem.'),
 S:{gview:'rig',rpm:20,pitch:5,bank:20,lat:60,min:30,tas:150,tb:15,slip:0,hdg:60},
 steps:[
 {k:'rig',t:t2('Rigidity and precession','Stivhet og presesjon'),
  d:t2('A fast-spinning wheel has two habits. <em>Rigidity</em>: it keeps pointing the same way in space, the faster, heavier and wider it is the more firmly. <em>Precession</em>: push on its rim and the wheel does not tilt where you push, but <em>90° further round</em> in the direction it spins.','Et hjul som spinner fort, har to vaner. <em>Stivhet</em>: det fortsetter å peke samme vei i rommet, og jo raskere, tyngre og bredere det er, jo fastere. <em>Presesjon</em>: dytter du på kanten, vipper ikke hjulet der du dytter, men <em>90° lenger rundt</em> i rotasjonsretningen.'),
  fx:t2('rigidity ∝ mass × radius² × rpm · precession: the force acts 90° later in the direction of rotation','stivhet ∝ masse × radius² × omdreininger · presesjon: kraften virker 90° senere i rotasjonsretningen'),
  look:t2('A spinning rotor. In "Precession", a push on the rim (red) makes the rotor tilt at the point 90° further round (green).','En rotor som spinner. I «Presesjon» får et dytt på kanten (rød) rotoren til å vippe i punktet 90° lenger rundt (grønt).'),
  seg:[{k:'gview',label:t2('Show','Vis'),items:[['rig',t2('Rigidity','Stivhet')],['prec',t2('Precession','Presesjon')]]}],
  ctl:[{k:'rpm',label:t2('Rotor speed','Rotorfart'),min:2,max:40,step:1,f:v=>v+' 000 rpm'}],
  draw(g,W,H,S,X){ bg(g,W,H); const cx=W*.5, cy=H*.5, R=Math.min(W,H)*.3, tm=red()?0:X.tm, spin=tm*S.rpm*.4;
    const tilt=S.gview==='prec'?Math.min(1,(tm%6)/3)*25:0;
    g.save(); g.translate(cx,cy); g.rotate(tilt*D2R*(S.gview==='prec'?1:0)); g.scale(1,.38);
    for(let i=0;i<3;i++){ U.dot(g,0,0,R-i*3,null,i?'rgba(127,198,238,.35)':C.blue,i?1:3); }
    for(let i=0;i<12;i++){ const a=spin+i*Math.PI/6; U.line(g,Math.cos(a)*R*.25,Math.sin(a)*R*.25,Math.cos(a)*R*.95,Math.sin(a)*R*.95,'rgba(127,198,238,.35)',2); }
    g.restore(); U.line(g,cx,cy-R*.9,cx,cy+R*.9,'rgba(255,255,255,.4)',2,[5,4]);
    U.arrow(g,cx+R*.55,cy+R*.42,cx-R*.2,cy+R*.42,'rgba(127,198,238,.7)',{lw:2});
    if(S.gview==='prec'){ U.arrow(g,cx-R*1.05,cy-R*.75,cx-R*1.05,cy-R*.1,C.red,{lw:4,head:12}); U.pill(g,L(t2('push here','dytt her')),cx-R*1.05,cy-R*.86,{al:'center',col:C.red,size:11});
      U.dot(g,cx,cy-R*.38,7,C.green); U.pill(g,L(t2('…it moves here (90° on)','… den beveger seg her (90° senere)')),cx,cy-R*.62,{al:'center',col:C.green,size:11}); }
    else U.txt(g,L(t2('Spin axis stays fixed in space','Spinnaksen står fast i rommet')),cx,H*.1,{al:'center',col:C.ink,size:13,w:600}); },
  chip:S=>[[t2('Rotor','Rotor'),S.rpm+' 000 rpm'],[t2('Rigidity','Stivhet'),S.rpm>25?L(t2('high','høy')):S.rpm>10?L(t2('medium','middels')):L(t2('low','lav'))]]},

 {k:'ai',t:t2('The attitude indicator','Kunstig horisont'),
  d:t2('The attitude indicator holds a gyro with its spin axis <em>vertical</em>, an earth gyro. Its rigidity keeps the artificial horizon level while the aircraft pitches and rolls around it, and a slow <em>erection system</em> pulls it back to the true vertical against small drifts. It is the centre of the instrument scan.','Den kunstige horisonten har en gyro med <em>loddrett</em> spinnakse, en jordgyro. Stivheten holder den kunstige horisonten vannrett mens flyet stamper og ruller rundt den, og et langsomt <em>oppretningssystem</em> trekker den tilbake til den virkelige loddlinjen mot små avdrifter. Den er sentrum i instrumentskanningen.'),
  fx:t2('earth gyro: spin axis vertical · shows pitch and bank · erection system keeps it vertical','jordgyro: loddrett spinnakse · viser stamp og krengning · oppretningssystemet holder den loddrett'),
  look:t2('The attitude indicator. Set a pitch and a bank: the horizon stays with the real horizon and the aircraft symbol moves with you.','Den kunstige horisonten. Sett stamp og krengning: horisonten følger den virkelige horisonten, og flysymbolet følger deg.'),
  ctl:[{k:'pitch',label:t2('Pitch','Stamp'),min:-15,max:20,step:1,f:v=>(v>0?'+':'')+v+'°'},{k:'bank',label:t2('Bank','Krengning'),min:-45,max:45,step:1,f:v=>Math.abs(v)+'° '+(v<0?L(t2('left','venstre')):v>0?L(t2('right','høyre')):'')}],
  draw(g,W,H,S,X){ bg(g,W,H); const r=Math.min(W,H)*.36; adi(g,W*.5,H*.5,r,S.pitch*X.a,S.bank*X.a); },
  chip:S=>[[t2('Pitch','Stamp'),(S.pitch>0?'+':'')+S.pitch+'°'],[t2('Bank','Krengning'),Math.abs(S.bank)+'°']]},

 {k:'di',t:t2('The heading indicator and drift','Kursgyroen og avdrift'),
  d:t2('The heading indicator holds a gyro with its spin axis <em>horizontal</em>, a tied gyro. Rigidity keeps it pointing one way in space, but the Earth turns under it: it seems to drift by up to <em>15° per hour × sin(latitude)</em>, plus small real errors. A plain heading indicator must therefore be <em>reset against the compass</em> about every 15 minutes.','Kursgyroen har en gyro med <em>vannrett</em> spinnakse, en bundet gyro. Stivheten holder den pekende én vei i rommet, men jorden roterer under den: den ser ut til å drive opptil <em>15° per time × sin(bredde)</em>, pluss små reelle feil. En enkel kursgyro må derfor <em>stilles mot kompasset</em> omtrent hvert 15. minutt.'),
  fx:t2('apparent drift (earth rate) = 15.04° per hour × sin(latitude) · reset against the compass every 15 min','tilsynelatende avdrift (jordrotasjon) = 15,04° per time × sin(bredde) · still mot kompasset hvert 15. min'),
  look:t2('The heading card after the minutes you set, compared with the real heading. The drift grows with latitude.','Kursskiven etter minuttene du har satt, sammenlignet med den virkelige kursen. Avdriften øker med bredden.'),
  ctl:[{k:'lat',label:t2('Latitude','Bredde'),min:0,max:90,step:1,f:v=>v+'° N'},{k:'min',label:t2('Time since reset','Tid siden innstilling'),min:0,max:60,step:1,f:v=>v+' min'}],
  draw(g,W,H,S,X){ bg(g,W,H); const rate=Y.earthRate(S.lat), dr=rate*S.min/60*X.a, hdg=60, r=Math.min(W,H)*.32, cx=W*(X.ph?.5:.38), cy=H*.5;
    U.dot(g,cx,cy,r*1.06,'#05070a','rgba(255,255,255,.18)',1.2); U.dot(g,cx,cy,r,'#10171d'); U.rose(g,cx,cy,r*.95,hdg+dr,{no:no()});
    U.plane(g,cx,cy,0,r*.22,C.amber,{shadow:false}); U.line(g,cx,cy-r*1.04,cx,cy-r*.86,C.amber,3);
    U.pill(g,L(t2('shows ','viser '))+U.d3(hdg+dr),cx,cy-r*1.2,{al:'center',col:C.amber,size:12,mono:true});
    if(!X.ph){ U.txt(g,L(t2('Real heading','Virkelig kurs')),W*.72,H*.3,{col:C.dim,size:12}); U.txt(g,U.d3(hdg),W*.72,H*.37,{col:C.white,size:20,mono:true,w:700});
      U.txt(g,L(t2('Drift','Avdrift')),W*.72,H*.5,{col:C.dim,size:12}); U.txt(g,nf(dr,1)+'°',W*.72,H*.57,{col:C.red,size:20,mono:true,w:700});
      U.txt(g,nf(rate,1)+'°/h',W*.72,H*.64,{col:C.dim,size:12,mono:true}); } },
  chip:S=>{ const r=Y.earthRate(S.lat); return [[t2('Earth rate','Jordrotasjon'),nf(r,1)+'°/h'],[L(t2('After ','Etter '))+S.min+' min',nf(r*S.min/60,1)+'°']]; }},

 {k:'tc',t:t2('Turn coordinator and slip ball','Svingkoordinator og kule'),
  d:t2('The turn indicator uses a <em>rate gyro</em>: precession measures how fast the aircraft turns. A <em>rate-one turn</em> is 3° per second, 360° in two minutes; the bank it needs grows with speed, about <em>TAS ÷ 10 + 7</em>. The ball below is a simple pendulum: in a balanced turn it stays in the middle; if it slides, step on the ball.','Svingviseren bruker en <em>hastighetsgyro</em>: presesjonen måler hvor fort flyet svinger. En <em>rate-one-sving</em> er 3° per sekund, 360° på to minutter; krengningen som trengs, øker med farten, omtrent <em>TAS ÷ 10 + 7</em>. Kulen under er en enkel pendel: i en balansert sving ligger den i midten; sklir den ut, trår du på kulen.'),
  fx:t2('rate one = 3°/s = 360° in 2 min · bank for rate one ≈ TAS ÷ 10 + 7 · "step on the ball"','rate one = 3°/s = 360° på 2 min · krengning for rate one ≈ TAS ÷ 10 + 7 · «trå på kulen»'),
  look:t2('The turn coordinator with the turn rate your bank and speed give, and the ball. Find the bank for a rate-one turn.','Svingkoordinatoren med svinghastigheten krengningen og farten din gir, og kulen. Finn krengningen for en rate-one-sving.'),
  ctl:[{k:'tas',label:'TAS',min:80,max:300,step:5,f:v=>v+' kt'},{k:'tb',label:t2('Bank','Krengning'),min:0,max:45,step:1,f:v=>v+'°'},{k:'slip',label:t2('Rudder balance','Sideror'),min:-1,max:1,step:.1,f:v=>Math.abs(v)<.05?L(t2('balanced','balansert')):v<0?L(t2('slip','sideglidning')):L(t2('skid','skrens'))}],
  draw(g,W,H,S,X){ bg(g,W,H); const rate=Y.turnRate(S.tas,S.tb), r=Math.min(W,H)*.32, cx=W*(X.ph?.5:.4), cy=H*.46, k=clamp(rate/3,0,2)*X.a;
    U.dot(g,cx,cy,r*1.06,'#05070a','rgba(255,255,255,.18)',1.2); U.dot(g,cx,cy,r,'#10171d');
    for(const s of [-1,1]){ const a=s*20*D2R; U.line(g,cx+Math.cos(a)*r*.62*s,cy+Math.sin(a)*r*.62,cx+Math.cos(a)*r*.86*s,cy+Math.sin(a)*r*.86,C.white,3); U.line(g,cx-r*.86,cy,cx-r*.62,cy,C.white,3); U.line(g,cx+r*.62,cy,cx+r*.86,cy,C.white,3); }
    U.txt(g,'L',cx-r*.7,cy+r*.42,{al:'center',col:C.white,size:13,w:700}); U.txt(g,'R',cx+r*.7,cy+r*.42,{al:'center',col:C.white,size:13,w:700}); U.txt(g,'2 MIN',cx,cy+r*.62,{al:'center',col:C.dim,size:10,mono:true});
    g.save(); g.translate(cx,cy); g.rotate(k*20*D2R); U.line(g,-r*.72,0,r*.72,0,C.white,4); U.dot(g,0,0,6,C.white); U.line(g,0,0,0,-r*.14,C.white,3); g.restore();
    const by=cy+r*.3; U.rr(g,cx-r*.42,by-11,r*.84,22,11); g.fillStyle='rgba(255,255,255,.08)'; g.fill(); U.line(g,cx-12,by-11,cx-12,by+11,C.white,1.5); U.line(g,cx+12,by-11,cx+12,by+11,C.white,1.5);
    U.dot(g,cx+S.slip*r*.3,by,9,'#111'); U.dot(g,cx+S.slip*r*.3,by,9,null,'#cfd8df',1.5);
    if(!X.ph){ U.txt(g,L(t2('Rate of turn','Svinghastighet')),W*.74,H*.28,{col:C.dim,size:12}); U.txt(g,nf(rate,1)+'°/s',W*.74,H*.35,{col:Math.abs(rate-3)<.2?C.green:C.white,size:20,mono:true,w:700});
      U.txt(g,L(t2('Rate-one bank','Krengning for rate one')),W*.74,H*.47,{col:C.dim,size:12}); U.txt(g,nf(Y.rateOneBank(S.tas),0)+'°',W*.74,H*.54,{col:C.amber,size:20,mono:true,w:700});
      U.txt(g,'TAS/10 + 7 = '+nf(Y.rateOneThumb(S.tas),0)+'°',W*.74,H*.61,{col:C.dim,size:11.5,mono:true}); } },
  chip:S=>{ const r=Y.turnRate(S.tas,S.tb); return [[t2('Rate','Rate'),nf(r,1)+'°/s'],[t2('360° takes','360° tar'),r>0.05?nf(360/r/60,1)+' min':'–'],[t2('Rate-one bank','Krengning rate one'),nf(Y.rateOneBank(S.tas),0)+'°']]; }},

 {k:'flux',t:t2('Flux valve and slaved compass','Fluxventil og slavestyrt kompass'),
  d:t2('A direct-reading compass swings in turns and acceleration. A <em>remote-indicating compass</em> fixes that: a <em>flux valve</em>, fixed in a wingtip away from the aircraft’s own magnetism, senses the direction of the Earth’s field, and slowly <em>slaves</em> a heading gyro to it. The gyro gives a steady picture; the flux valve stops it drifting. The result drives the HSI and RMI cards.','Et magnetkompass svinger i svinger og fartsendringer. Et <em>fjernavlest kompass</em> løser det: en <em>fluxventil</em>, festet i en vingetipp bort fra flyets egen magnetisme, kjenner retningen til jordens felt og <em>slavestyrer</em> sakte en kursgyro etter den. Gyroen gir et stødig bilde; fluxventilen hindrer at den driver. Resultatet styrer skivene på HSI og RMI.'),
  fx:t2('flux valve (senses the field) → slaving → heading gyro (steady) → HSI / RMI · no turning or acceleration errors','fluxventil (kjenner feltet) → slavestyring → kursgyro (stødig) → HSI / RMI · ingen sving- eller akselerasjonsfeil'),
  look:t2('From the flux valve in the wingtip to the heading card: the parts of a slaved compass system.','Fra fluxventilen i vingetippen til kursskiven: delene i et slavestyrt kompassystem.'),
  ctl:[{k:'hdg',label:t2('Heading','Kurs'),min:1,max:360,step:1,f:v=>U.d3(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, bw=W*(ph?.4:.16), bh=54, y=H*(ph?.2:.3);
    const xs=ph?[W*.06,W*.54]:[W*.03,W*.22,W*.41];
    box(g,xs[0],y,bw,bh,L(t2('Flux valve','Fluxventil')),L(t2('senses the field','kjenner feltet')),C.violet);
    if(!ph){ box(g,xs[1],y,bw,bh,L(t2('Slaving','Slavestyring')),L(t2('slow correction','langsom korreksjon')),C.amber); box(g,xs[2],y,bw,bh,L(t2('Heading gyro','Kursgyro')),L(t2('steady, no swing','stødig, svinger ikke')),C.blue);
      link(g,xs[0]+bw,y+bh/2,xs[1]-4,y+bh/2,C.violet); link(g,xs[1]+bw,y+bh/2,xs[2]-4,y+bh/2,C.amber); }
    else { box(g,xs[1],y,bw,bh,L(t2('Heading gyro','Kursgyro')),L(t2('slaved, steady','slavestyrt, stødig')),C.blue); link(g,xs[0]+bw,y+bh/2,xs[1]-4,y+bh/2,C.violet); }
    const r=Math.min(W,H)*(ph?.22:.23), cx=ph?W*.5:W*.8, cy=ph?H*.66:H*.42; link(g,ph?xs[1]+bw/2:xs[2]+bw,ph?y+bh:y+bh/2,ph?cx:cx-r-8,ph?cy-r-8:cy,C.blue);
    U.dot(g,cx,cy,r*1.06,'#05070a','rgba(255,255,255,.18)',1.2); U.dot(g,cx,cy,r,'#10171d'); U.rose(g,cx,cy,r*.95,S.hdg,{no:no()}); U.plane(g,cx,cy,0,r*.22,C.amber,{shadow:false});
    U.txt(g,'HSI / RMI',cx,cy+r*1.3,{al:'center',col:C.dim,size:11,w:600});
    if(!ph){ const fx=W*.14, fy=H*.72; for(let i=0;i<3;i++){ const a=(i*120-90+S.hdg*.0)*D2R; U.line(g,fx,fy,fx+Math.cos(a)*30,fy+Math.sin(a)*30,C.violet,4); }
      U.txt(g,L(t2('three-spoke flux valve','fluxventil med tre armer')),fx,fy+52,{al:'center',col:C.dim,size:10.5}); } },
  chip:S=>[[t2('Heading','Kurs'),U.d3(S.hdg)+'°M']]},

 {k:'ahrs',t:t2('AHRS: solid-state attitude and heading','AHRS: elektronisk holdning og kurs'),
  d:t2('Modern aircraft replace the spinning gyros with an <em>AHRS</em>, an attitude and heading reference system. Tiny solid-state <em>rate sensors</em> measure rotation, <em>accelerometers</em> sense the vertical, and a <em>magnetometer</em> senses magnetic north. A computer blends them into pitch, bank and heading for the displays. No moving parts, but it needs electrical power and its own alignment.','Moderne fly erstatter de spinnende gyroene med en <em>AHRS</em>, et referansesystem for holdning og kurs. Små elektroniske <em>rotasjonssensorer</em> måler rotasjon, <em>akselerometre</em> kjenner loddlinjen, og et <em>magnetometer</em> kjenner magnetisk nord. En datamaskin blander dem til stamp, krengning og kurs for skjermene. Ingen bevegelige deler, men den trenger strøm og sin egen oppretting.'),
  fx:t2('rate sensors + accelerometers + magnetometer → computer → attitude and heading on the PFD and ND','rotasjonssensorer + akselerometre + magnetometer → datamaskin → holdning og kurs på PFD og ND'),
  look:t2('The three sensor groups of an AHRS and what each contributes, combined into one attitude and heading.','De tre sensorgruppene i en AHRS og hva hver bidrar med, samlet til én holdning og kurs.'),
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, bw=W*(ph?.42:.24), bh=52, x0=W*.04, ys=[H*.16,H*.42,H*.68];
    const items=[[t2('Rate sensors','Rotasjonssensorer'),t2('how fast it rotates','hvor fort den roterer'),C.blue],[t2('Accelerometers','Akselerometre'),t2('where "down" is','hvor «ned» er'),C.green],[t2('Magnetometer','Magnetometer'),t2('magnetic north','magnetisk nord'),C.violet]];
    const cx=W*(ph?.56:.46), cw=W*(ph?.4:.2), cy=H*.42;
    items.forEach(([t,s,col],i)=>{ box(g,x0,ys[i],bw,bh,L(t),L(s),col); link(g,x0+bw,ys[i]+bh/2,cx-4,cy+bh/2,col); });
    box(g,cx,cy,cw,bh,L(t2('AHRS computer','AHRS-datamaskin')),L(t2('blends and corrects','blander og retter')),C.amber);
    if(!ph){ const r=Math.min(W,H)*.17; link(g,cx+cw,cy+bh/2,W*.84-r-8,cy+bh/2,C.amber); adi(g,W*.84,cy+bh/2,r,3,12); U.txt(g,'PFD',W*.84,cy+bh/2+r*1.3,{al:'center',col:C.dim,size:11,w:600}); } }}
 ]};

/* =====================================================================================
   CHAPTER · INERTIAL REFERENCE (gyros.html)
   ===================================================================================== */
const ins={k:'ins',t:t2('Inertial reference','Treghetsnavigasjon'),d:t2('Position from acceleration alone: how an IRS works and how it drifts.','Posisjon bare fra akselerasjon: hvordan en IRS virker, og hvordan den driver.'),
 S:{acc:2,ilat:60,hrs:4,irate:1.5},
 steps:[
 {k:'acc',t:t2('Accelerometers and integration','Akselerometre og integrasjon'),
  d:t2('An inertial system knows nothing from outside. It measures <em>acceleration</em> in each direction, adds it up over time to get <em>speed</em>, and adds speed up over time to get <em>distance</em>: integration, done twice. Start from a known position and it keeps track of where you are. Any small error in the acceleration is integrated twice too, which is why errors grow.','Et treghetssystem vet ingenting utenfra. Det måler <em>akselerasjon</em> i hver retning, summerer den over tid for å få <em>fart</em>, og summerer farten over tid for å få <em>distanse</em>: integrasjon, gjort to ganger. Start fra en kjent posisjon, så holder det rede på hvor du er. Enhver liten feil i akselerasjonen integreres også to ganger, og derfor vokser feilene.'),
  fx:t2('acceleration → ∫ → velocity → ∫ → distance · start position must be entered','akselerasjon → ∫ → fart → ∫ → distanse · startposisjonen må legges inn'),
  look:t2('A take-off run: the acceleration (top), the speed it builds (middle) and the distance covered (bottom).','En avgangsrulling: akselerasjonen (øverst), farten den bygger opp (midten) og distansen tilbakelagt (nederst).'),
  ctl:[{k:'acc',label:t2('Acceleration','Akselerasjon'),min:.5,max:4,step:.1,f:v=>nf(v,1)+' m/s²'}],
  draw(g,W,H,S,X){ bg(g,W,H); const T=30, tm=red()?T:Math.min(T,(X.tm%(T/2+4))*2), x0=W*.18, x1=W*.92, kx=(x1-x0)/T;
    const rows=[[H*.08,H*.3,t=>S.acc,4,'m/s²',C.amber,t2('Acceleration','Akselerasjon')],[H*.38,H*.6,t=>S.acc*t,120,'m/s',C.blue,t2('Speed','Fart')],[H*.68,H*.9,t=>S.acc*t*t/2,1800,'m',C.green,t2('Distance','Distanse')]];
    rows.forEach(([yt,yb,f,mx,u,col,lab],i)=>{ U.line(g,x0,yb,x1,yb,'rgba(255,255,255,.15)',1); U.txt(g,L(lab),x0,yt+2,{col,size:11.5,w:600});
      const p=[]; for(let t=0;t<=tm;t+=.25) p.push([x0+t*kx,yb-(yb-yt-14)*clamp(f(t)/mx,0,1)]); U.poly(g,p,col,2.4);
      U.txt(g,nf(f(tm),i===2?0:1)+' '+u,x1,yt+2,{al:'right',col,size:12,mono:true,w:600}); if(i<2) U.txt(g,'∫',W*.05,yb+18,{al:'center',col:C.dim,size:18,w:700}); }); },
  chip:S=>[[t2('After 30 s','Etter 30 s'),nf(S.acc*30*1.944,0)+' kt'],[t2('Distance','Distanse'),nf(S.acc*450,0)+' m']]},

 {k:'rlg',t:t2('The ring laser gyro','Ringlasergyroen'),
  d:t2('A <em>ring laser gyro</em> sends two laser beams round a closed path in opposite directions. When the unit rotates, one beam has slightly further to go than the other, and their frequencies differ in proportion to the rotation rate. No spinning parts, so it is reliable and needs no warm-up. At very low rates the beams lock together (<em>lock-in</em>), so the block is gently vibrated: <em>dither</em>.','En <em>ringlasergyro</em> sender to laserstråler rundt en lukket bane i hver sin retning. Når enheten roterer, får den ene strålen litt lenger vei enn den andre, og frekvensene deres skiller seg i forhold til rotasjonshastigheten. Ingen spinnende deler, så den er pålitelig og trenger ingen oppvarming. Ved svært lave rotasjoner låser strålene seg sammen (<em>lock-in</em>), så blokken vibreres forsiktig: <em>dither</em>.'),
  fx:t2('rotation → path difference → frequency difference ∝ rate · lock-in at low rates, cured by dither · three RLGs + three accelerometers','rotasjon → veiforskjell → frekvensforskjell ∝ rate · lock-in ved lave rater, løst med dither · tre RLG-er + tre akselerometre'),
  look:t2('A triangular ring laser gyro with its two counter-rotating beams. When the block rotates, the beams get out of step.','En trekantet ringlasergyro med to stråler som går hver sin vei. Når blokken roterer, kommer strålene ut av takt.'),
  draw(g,W,H,S,X){ bg(g,W,H); const cx=W*.5, cy=H*.54, R=Math.min(W,H)*.36, tm=red()?0:X.tm, rot=Math.sin(tm*.6)*12;
    const P=[0,1,2].map(i=>{ const a=(rot+i*120-90)*D2R; return [cx+Math.cos(a)*R,cy+Math.sin(a)*R]; });
    U.poly(g,P,'rgba(180,200,215,.35)',14,null,true); U.poly(g,P,'rgba(10,14,18,1)',8,null,true);
    const pt=(k)=>{ k=((k%1)+1)%1; const s=Math.floor(k*3), f=k*3-s, a=P[s], b=P[(s+1)%3]; return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]; };
    for(let i=0;i<8;i++){ const a=pt(tm*.25+i/8), b=pt(-tm*.25-i/8+.5); U.dot(g,a[0],a[1],3,C.red); U.dot(g,b[0],b[1],3,C.blue); }
    U.dot(g,P[0][0],P[0][1],10,'#2a3a46','#8e99a4'); U.txt(g,L(t2('laser','laser')),P[0][0],P[0][1]-16,{al:'center',col:C.dim,size:10.5});
    U.dot(g,P[1][0],P[1][1],8,'#2a3a46','#8e99a4'); U.txt(g,L(t2('detector','detektor')),P[1][0]+12,P[1][1]+18,{col:C.dim,size:10.5});
    U.pill(g,L(t2('rotation ','rotasjon '))+(rot>=0?'→':'←'),cx,cy,{al:'center',col:C.amber,size:11}); }},

 {k:'align',t:t2('Alignment','Oppretting'),
  d:t2('Before flight the IRS must <em>align</em>, with the aircraft standing still. Its accelerometers find the vertical from gravity. Its gyros sense the Earth’s rotation: the direction of that rotation gives <em>true north</em>, and the ratio of its vertical to horizontal part gives the <em>latitude</em>. It cannot find longitude itself, so the crew enters the present position. Near the poles the horizontal part becomes too small: no alignment above about 78°.','Før flyging må IRS-en <em>opprettes</em> mens flyet står stille. Akselerometrene finner loddlinjen fra tyngdekraften. Gyroene kjenner jordrotasjonen: retningen til den rotasjonen gir <em>rettvisende nord</em>, og forholdet mellom den loddrette og den vannrette delen gir <em>bredden</em>. Lengden kan den ikke finne selv, så besetningen legger inn posisjonen. Nær polene blir den vannrette delen for liten: ingen oppretting over omtrent 78°.'),
  fx:t2('vertical from gravity · true north and latitude from Earth rate (15°/h) · longitude entered by the crew · do not move the aircraft','loddlinje fra tyngdekraften · rettvisende nord og bredde fra jordrotasjonen (15°/t) · lengde legges inn av besetningen · ikke flytt flyet'),
  look:t2('The Earth’s rotation of 15° per hour split into a horizontal part (points to true north) and a vertical part. Slide the latitude and watch the horizontal part shrink.','Jordrotasjonen på 15° per time delt i en vannrett del (peker mot rettvisende nord) og en loddrett del. Flytt bredden og se den vannrette delen krympe.'),
  ctl:[{k:'ilat',label:t2('Latitude','Bredde'),min:0,max:85,step:1,f:v=>v+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const cx=W*(X.ph?.5:.36), cy=H*.55, R=Math.min(W,H)*.34, la=S.ilat*D2R;
    U.dot(g,cx,cy,R,'#16324a','rgba(127,178,229,.6)',1.5); U.line(g,cx,cy-R*1.2,cx,cy+R*1.2,'rgba(255,255,255,.3)',1.5,[5,4]);
    U.line(g,cx-R,cy,cx+R,cy,'rgba(240,180,64,.4)',1);
    const px=cx+Math.cos(la)*R, py=cy-Math.sin(la)*R; U.line(g,cx,cy,px,py,'rgba(255,255,255,.25)',1); U.dot(g,px,py,5,C.white);
    const L0=R*.7, h=Y.earthRateH(S.ilat)/15.04, v=Y.earthRate(S.ilat)/15.04;
    const ux=-Math.sin(la), uy=-Math.cos(la); /* horizontal north direction in the drawing */
    U.arrow(g,px,py,px+ux*L0*h*X.a,py+uy*L0*h*X.a,C.green,{lw:3}); U.arrow(g,px,py,px+Math.cos(la)*L0*v*X.a,py-Math.sin(la)*L0*v*X.a,C.blue,{lw:3});
    U.txt(g,L(t2('horizontal: true north','vannrett: rettvisende nord')),px+ux*L0*h-6,py+uy*L0*h-8,{al:'right',col:C.green,size:11,halo:true});
    U.txt(g,L(t2('vertical','loddrett')),px+Math.cos(la)*L0*v+6,py-Math.sin(la)*L0*v,{col:C.blue,size:11,halo:true});
    U.arrow(g,cx-14,cy-R*1.15,cx+14,cy-R*1.15,C.amber,{lw:2}); U.txt(g,'15°/h',cx+20,cy-R*1.15+4,{col:C.amber,size:11,mono:true});
    if(!X.ph){ const t=Y.alignMin(S.ilat); U.txt(g,L(t2('Alignment time','Opprettingstid')),W*.74,H*.36,{col:C.dim,size:12}); U.txt(g,isFinite(t)?'≈ '+nf(t,0)+' min':L(t2('not possible','ikke mulig')),W*.74,H*.43,{col:isFinite(t)?C.white:C.red,size:20,mono:true,w:700}); } },
  chip:S=>{ const t=Y.alignMin(S.ilat); return [[t2('Horizontal','Vannrett'),nf(Y.earthRateH(S.ilat),1)+'°/h'],[t2('Vertical','Loddrett'),nf(Y.earthRate(S.ilat),1)+'°/h'],[t2('Align','Oppretting'),isFinite(t)?'≈ '+nf(t,0)+' min':'–']]; }},

 {k:'drift',t:t2('Errors grow with time','Feilene vokser med tiden'),
  d:t2('Because every small error is integrated, an inertial position slowly <em>drifts</em>: a typical IRS is good to about <em>1–2 NM per hour</em> of flight. On top of that sits a <em>Schuler oscillation</em> with a period of 84 minutes, which keeps velocity errors bounded instead of growing for ever. In the end the drift is limited by updating the position from GNSS or DME.','Fordi hver lille feil integreres, driver en treghetsposisjon sakte: en typisk IRS er god til omtrent <em>1–2 NM per flytime</em>. Oppå det ligger en <em>Schuler-svingning</em> med en periode på 84 minutter, som holder fartsfeilene avgrenset i stedet for at de vokser for alltid. Til slutt begrenses avdriften ved å oppdatere posisjonen fra GNSS eller DME.'),
  fx:t2('typical drift ≈ 1–2 NM/h · Schuler period 84.4 min · position updates from GNSS/DME limit the error','typisk avdrift ≈ 1–2 NM/t · Schuler-periode 84,4 min · posisjonsoppdatering fra GNSS/DME begrenser feilen'),
  look:t2('The position error over a flight, with the slow growth and the 84-minute Schuler wobble on top.','Posisjonsfeilen gjennom en flytur, med den langsomme veksten og Schuler-svingningen på 84 minutter oppå.'),
  ctl:[{k:'hrs',label:t2('Flight time','Flytid'),min:1,max:12,step:.5,f:v=>nf(v,1)+' h'},{k:'irate',label:t2('Drift rate','Avdriftsrate'),min:.5,max:3,step:.1,f:v=>nf(v,1)+' NM/h'}],
  draw(g,W,H,S,X){ bg(g,W,H); const x0=W*.1, x1=W*.92, yb=H*.84, yt=H*.14, mx=S.irate*12*1.2, kx=(x1-x0)/12, ky=(yb-yt)/mx;
    U.line(g,x0,yb,x1,yb,'rgba(255,255,255,.2)',1); for(let h=0;h<=12;h+=2) U.txt(g,h+' h',x0+h*kx,yb+16,{al:'center',col:C.dim2,size:9.5,mono:true});
    const p=[]; for(let h=0;h<=S.hrs*X.a;h+=.02) p.push([x0+h*kx,yb-Y.inertialErr(h,S.irate)*ky]); U.poly(g,p,C.amber,2.4);
    U.line(g,x0,yb,x0+12*kx,yb-S.irate*12*ky,'rgba(255,255,255,.25)',1,[5,4]);
    const e=Y.inertialErr(S.hrs,S.irate); U.dot(g,x0+S.hrs*kx,yb-e*ky,5,C.amber); U.pill(g,nf(e,1)+' NM',x0+S.hrs*kx+8,yb-e*ky-14,{col:C.amber,size:11,mono:true}); },
  chip:S=>[[t2('Error','Feil'),nf(Y.inertialErr(S.hrs,S.irate),1)+' NM'],['Schuler',nf(Y.schulerMin(),1)+' min']]},

 {k:'irs',t:t2('IRS outputs and GNSS','IRS-data og GNSS'),
  d:t2('An IRS gives far more than position: <em>attitude</em> and <em>true heading</em> for the displays, groundspeed and track, and, combined with air data in the <em>ADIRU</em>, the wind. GNSS and IRS complement each other: GNSS is accurate but can be lost or jammed; the IRS never loses its signal but drifts. Blended, GNSS corrects the drift and the IRS covers the gaps.','En IRS gir langt mer enn posisjon: <em>holdning</em> og <em>rettvisende kurs</em> til skjermene, groundspeed og track, og sammen med luftdata i <em>ADIRU-en</em> vinden. GNSS og IRS utfyller hverandre: GNSS er nøyaktig, men kan forsvinne eller jammes; IRS-en mister aldri signalet, men driver. Blandet retter GNSS avdriften, og IRS-en dekker hullene.'),
  fx:t2('IRS: attitude, true heading, position, GS, track · + air data (ADIRU): wind · GNSS + IRS: accurate and continuous','IRS: holdning, rettvisende kurs, posisjon, GS, track · + luftdata (ADIRU): vind · GNSS + IRS: nøyaktig og sammenhengende'),
  look:t2('What goes into the inertial and air data unit and what comes out, and how GNSS and the IRS help each other.','Hva som går inn i treghets- og luftdataenheten, hva som kommer ut, og hvordan GNSS og IRS hjelper hverandre.'),
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, bw=W*(ph?.4:.22), bh=50;
    box(g,W*.04,H*.18,bw,bh,'IRS',L(t2('3 gyros + 3 accelerometers','3 gyroer + 3 akselerometre')),C.blue);
    box(g,W*.04,H*.44,bw,bh,'ADC',L(t2('pitot-static, temperature','pitot-statisk, temperatur')),C.amber);
    box(g,W*.04,H*.7,bw,bh,'GNSS',L(t2('accurate, can be lost','nøyaktig, kan forsvinne')),C.green);
    const mx=W*(ph?.56:.38), mw=W*(ph?.4:.22); box(g,mx,H*.44,mw,bh,L(t2('ADIRU / FMS','ADIRU / FMS')),L(t2('blended solution','blandet løsning')),C.white);
    [[H*.18,C.blue],[H*.44,C.amber],[H*.7,C.green]].forEach(([y,c])=>link(g,W*.04+bw,y+bh/2,mx-4,H*.44+bh/2,c));
    if(!ph){ const outs=[t2('Attitude','Holdning'),t2('True heading','Rettvisende kurs'),t2('Position','Posisjon'),t2('Groundspeed, track','Groundspeed, track'),t2('Wind','Vind')];
      outs.forEach((o,i)=>{ const y=H*(.16+i*.15); link(g,mx+mw,H*.44+bh/2,W*.72-4,y+8,'rgba(255,255,255,.35)',{lw:1.4}); U.pill(g,L(o),W*.72,y+8,{col:C.ink,size:11.5}); }); } }}
 ]};

/* =====================================================================================
   CHAPTER · AUTOFLIGHT (autoflight.html)
   ===================================================================================== */
const af={k:'af',t:t2('Autoflight','Automatikk'),d:t2('How the autopilot, flight director, autothrust, protections and FMS work together.','Hvordan autopilot, flight director, autothrust, beskyttelser og FMS virker sammen.'),
 S:{tgt:3000,afd:'on',phase:'clb',thr:'spd',aoa:6},
 steps:[
 {k:'loop',t:t2('The autopilot is a feedback loop','Autopiloten er en tilbakekoblingssløyfe'),
  d:t2('An autopilot compares where the aircraft <em>is</em> with where it <em>should be</em>, and moves the controls to shrink the difference, over and over. The <em>inner loop</em> holds attitude and damps disturbances; the <em>outer loop</em> gives guidance: it turns a target heading, altitude or track into the attitude the inner loop must fly.','En autopilot sammenligner hvor flyet <em>er</em> med hvor det <em>skal være</em>, og beveger rorene for å minske forskjellen, om og om igjen. Den <em>indre sløyfen</em> holder holdningen og demper forstyrrelser; den <em>ytre sløyfen</em> gir veiledning: den gjør en målkurs, høyde eller track om til holdningen den indre sløyfen skal fly.'),
  fx:t2('target − actual = error → command → servos → aircraft → sensors → back · inner loop: attitude · outer loop: guidance','mål − faktisk = feil → kommando → servoer → fly → sensorer → tilbake · indre sløyfe: holdning · ytre sløyfe: veiledning'),
  look:t2('The loop as blocks, and below it the aircraft capturing a new altitude: the error shrinks smoothly to zero.','Sløyfen som blokker, og under den flyet som fanger en ny høyde: feilen krymper jevnt mot null.'),
  ctl:[{k:'tgt',label:t2('Altitude change','Høydeendring'),min:500,max:5000,step:100,f:v=>v+' ft'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, bw=W*(ph?.2:.15), bh=44, y=H*.1, xs=[.03,.27,.51,.75].map(k=>W*k);
    const B=[[t2('Target','Mål'),C.amber],[t2('Computer','Datamaskin'),C.white],[t2('Servos','Servoer'),C.blue],[t2('Aircraft','Fly'),C.green]];
    B.forEach(([t,c],i)=>{ box(g,xs[i],y,bw,bh,L(t),null,c,{size:ph?10.5:12.5}); if(i<3) link(g,xs[i]+bw,y+bh/2,xs[i+1]-4,y+bh/2,c); });
    U.poly(g,[[xs[3]+bw/2,y+bh],[xs[3]+bw/2,y+bh+24],[xs[1]+bw/2,y+bh+24]],C.violet,1.8,[5,4]); link(g,xs[1]+bw/2,y+bh+24,xs[1]+bw/2,y+bh+4,C.violet);
    U.txt(g,L(t2('sensors: actual','sensorer: faktisk')),(xs[1]+xs[3])/2+bw/2,y+bh+38,{al:'center',col:C.violet,size:10.5});
    const T=14, tm=red()?T:X.tm%(T+3), x0=W*.08, x1=W*.92, yb=H*.9, yt=H*.38, kx=(x1-x0)/T, ky=(yb-yt)/S.tgt/1.15;
    U.line(g,x0,yb-S.tgt*ky,x1,yb-S.tgt*ky,'rgba(240,180,64,.6)',1.4,[6,4]); U.line(g,x0,yb,x1,yb,'rgba(255,255,255,.2)',1);
    const h=t=>S.tgt*(1-Math.exp(-t/2.6)*(1+t/2.6)); const p=[]; for(let t=0;t<=Math.min(T,tm);t+=.1) p.push([x0+t*kx,yb-h(t)*ky]); U.poly(g,p,C.green,2.4);
    const e=S.tgt-h(Math.min(T,tm)); U.pill(g,L(t2('error ','feil '))+nf(e,0)+' ft',x1,yt-6,{al:'right',col:C.amber,size:11,mono:true}); }},

 {k:'fd',t:t2('The flight director','Flight director'),
  d:t2('The <em>flight director</em> computes the same commands as the autopilot but shows them as two bars on the attitude indicator: put the aircraft symbol on the bars and you fly the mode. With the autopilot on, the bars show what it is doing. If the bars and the aircraft disagree for long, something is wrong: check the mode.','<em>Flight directoren</em> regner ut de samme kommandoene som autopiloten, men viser dem som to streker på den kunstige horisonten: legg flysymbolet på strekene, så flyr du modusen. Med autopiloten på viser strekene hva den gjør. Er strekene og flyet uenige lenge, er noe galt: sjekk modusen.'),
  fx:t2('FD = the autopilot’s commands shown to the pilot · fly the symbol onto the bars','FD = autopilotens kommandoer vist for piloten · fly symbolet inn på strekene'),
  look:t2('The attitude indicator with flight director bars commanding a climbing turn. With "Pilot flies", the aircraft symbol follows the bars a moment later.','Den kunstige horisonten med flight director-streker som ber om en stigende sving. Med «Piloten flyr» følger flysymbolet strekene et øyeblikk senere.'),
  seg:[{k:'afd',label:t2('Bars','Streker'),items:[['on',t2('Command only','Bare kommando')],['fly',t2('Pilot flies','Piloten flyr')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const tm=red()?3:X.tm%8, k=S.afd==='fly'?clamp((tm-1)/2.5,0,1):0, cp=7, cb=20;
    const p=2+cp*k*.9, b=cb*k*.9, r=Math.min(W,H)*.36; adi(g,W*.5,H*.5,r,p,b,{fd:[(cp-p)*.9,(cb-b)*.35]});
    U.pill(g,L(t2('command: climb 7°, bank 20° right','kommando: stig 7°, krengning 20° høyre')),W*.5,H*.06+6,{al:'center',col:C.green,size:11}); }},

 {k:'fma',t:t2('Modes and the FMA','Moduser og FMA'),
  d:t2('The autopilot does what its <em>modes</em> say, and the <em>flight mode annunciator</em> at the top of the PFD shows them: thrust mode, vertical mode, lateral mode, and the AP, FD and A/THR status. <em>Green</em> means engaged, <em>blue or cyan</em> means armed (waiting to engage). Read every change aloud: most automation surprises start with a mode you did not expect.','Autopiloten gjør det <em>modusene</em> sier, og <em>flight mode annunciator</em> øverst på PFD-en viser dem: skyvmodus, vertikal modus, lateral modus, og status for AP, FD og A/THR. <em>Grønn</em> betyr aktiv, <em>blå eller cyan</em> betyr armert (venter på å aktiveres). Les hver endring høyt: de fleste overraskelser med automatikken begynner med en modus du ikke ventet.'),
  fx:t2('FMA columns: thrust · vertical · lateral · approach · AP / FD / A/THR · green = active, blue = armed','FMA-kolonner: skyv · vertikal · lateral · innflyging · AP / FD / A/THR · grønn = aktiv, blå = armert'),
  look:t2('An Airbus-style FMA in three phases of flight. Each column is one part of the autopilot’s job.','En FMA i Airbus-stil i tre faser av flygingen. Hver kolonne er én del av autopilotens jobb.'),
  seg:[{k:'phase',label:t2('Phase','Fase'),items:[['clb',t2('Climb','Stigning')],['crz',t2('Cruise','Marsj')],['app',t2('Approach','Innflyging')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const M={clb:[['THR CLB',''],['CLB','ALT'],['NAV',''],['',''],['AP1','1FD2','A/THR']],crz:[['SPEED',''],['ALT CRZ',''],['NAV',''],['',''],['AP1','1FD2','A/THR']],app:[['SPEED',''],['G/S','FINAL'],['LOC',''],['CAT 3','DUAL'],['AP1+2','1FD2','A/THR']]}[S.phase];
    const heads=[t2('Thrust','Skyv'),t2('Vertical','Vertikal'),t2('Lateral','Lateral'),t2('Approach','Innflyging'),t2('Status','Status')];
    const x0=W*.04, cw=(W*.92)/5, y=H*.3, h=H*.3; U.panel(g,x0,y,cw*5,h,{r:4,bg:'#05080b',bd:'rgba(255,255,255,.25)'});
    M.forEach((c,i)=>{ const x=x0+i*cw; if(i) U.line(g,x,y,x,y+h,'rgba(255,255,255,.35)',1); U.txt(g,L(heads[i]),x+cw/2,y-10,{al:'center',col:C.dim,size:X.ph?9.5:11,w:600});
      const fsz=X.ph?10:14; U.txt(g,c[0],x+cw/2,y+h*.32,{al:'center',col:i===4?C.white:C.green,size:fsz,mono:true,w:600});
      if(c[1]) U.txt(g,c[1],x+cw/2,y+h*.62,{al:'center',col:i===4?C.white:i===3?C.white:C.blue,size:fsz,mono:true,w:600}); if(c[2]) U.txt(g,c[2],x+cw/2,y+h*.9,{al:'center',col:C.white,size:fsz,mono:true,w:600}); });
    U.txt(g,L(t2('green = active','grønn = aktiv')),x0,H*.75,{col:C.green,size:12,w:600}); U.txt(g,L(t2('blue = armed','blå = armert')),x0+W*.3,H*.75,{col:C.blue,size:12,w:600}); }},

 {k:'athr',t:t2('Autothrust','Autothrust'),
  d:t2('Autothrust works with the autopilot in one of two ways. In a <em>speed mode</em> the thrust is moved to hold the target speed while the elevator holds the path, for example in cruise and on the approach. In a <em>thrust mode</em> the thrust is fixed, at climb or idle, and the <em>elevator holds the speed</em> by changing the pitch, as in an open climb or descent.','Autothrust samarbeider med autopiloten på én av to måter. I en <em>fartsmodus</em> flyttes skyvet for å holde målfarten, mens høyderoret holder banen, for eksempel i marsj og under innflygingen. I en <em>skyvmodus</em> står skyvet fast, på stigeskyv eller tomgang, og <em>høyderoret holder farten</em> ved å endre stampen, som i en åpen stigning eller nedstigning.'),
  fx:t2('SPEED mode: thrust → speed, pitch → path · THR mode (climb/idle): thrust fixed, pitch → speed','SPEED-modus: skyv → fart, stamp → bane · THR-modus (stigning/tomgang): skyv fast, stamp → fart'),
  look:t2('Who controls what: the thrust levers and the elevator, and the target each one holds, in the two kinds of mode.','Hvem styrer hva: gasshendlene og høyderoret, og målet hver av dem holder, i de to typene modus.'),
  seg:[{k:'thr',label:t2('Mode','Modus'),items:[['spd',t2('Speed mode','Fartsmodus')],['thr',t2('Thrust mode','Skyvmodus')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const sp=S.thr==='spd', ph=X.ph, bw=W*(ph?.42:.28), bh=56;
    box(g,W*.05,H*.22,bw,bh,L(t2('Thrust','Skyv')),sp?L(t2('varies','varierer')):L(t2('fixed: CLB or IDLE','fast: CLB eller IDLE')),C.amber);
    box(g,W*.05,H*.6,bw,bh,L(t2('Elevator (pitch)','Høyderor (stamp)')),L(t2('varies','varierer')),C.blue);
    const tx=W*(ph?.56:.6), tw=W*(ph?.4:.32);
    box(g,tx,sp?H*.22:H*.6,tw,bh,L(t2('Speed','Fart')),L(t2('target held','mål holdes')),C.green);
    box(g,tx,sp?H*.6:H*.22,tw,bh,sp?L(t2('Path: altitude or G/S','Bane: høyde eller G/S')):L(t2('Path: whatever results','Bane: det som blir')),sp?L(t2('target held','mål holdes')):L(t2('climb or descent rate varies','stige- eller synkerate varierer')),sp?C.green:C.dim);
    link(g,W*.05+bw,H*.22+bh/2,tx-4,(sp?H*.22:H*.6)+bh/2,C.amber); link(g,W*.05+bw,H*.6+bh/2,tx-4,(sp?H*.6:H*.22)+bh/2,C.blue);
    U.txt(g,sp?'SPEED · ALT / G/S':'THR CLB · OP CLB',W*.5,H*.1,{al:'center',col:C.green,size:13,mono:true,w:700}); }},

 {k:'prot',t:t2('Envelope protection and the yaw damper','Konvoluttbeskyttelse og girdemper'),
  d:t2('Modern autoflight and fly-by-wire systems guard the edges of the flight envelope. <em>Angle-of-attack protection</em> stops the aircraft from stalling even with full back stick; <em>high-speed protection</em> pitches up near VMO/MMO; bank and load factor are limited. Separately, the <em>yaw damper</em> uses the rudder to damp Dutch roll, the swaying yaw-and-roll oscillation of swept-wing jets.','Moderne automatikk og fly-by-wire vokter kantene av flykonvolutten. <em>Angrepsvinkelbeskyttelse</em> hindrer flyet i å stalle selv med stikka helt bak; <em>høyfartsbeskyttelse</em> løfter nesen nær VMO/MMO; krengning og lastfaktor begrenses. For seg selv bruker <em>girdemperen</em> sideroret til å dempe dutch roll, den slingrende gir- og rullesvingningen på jetfly med pilformede vinger.'),
  fx:t2('α prot → α max (stall prevented) · high-speed protection near VMO/MMO · load factor +2.5 / −1 g clean · yaw damper: Dutch roll','α prot → α max (stall hindres) · høyfartsbeskyttelse nær VMO/MMO · lastfaktor +2,5 / −1 g rent · girdemper: dutch roll'),
  look:t2('The angle of attack rising towards the stall. The protections take over before the wing can stall.','Angrepsvinkelen som øker mot stall. Beskyttelsene tar over før vingen kan stalle.'),
  ctl:[{k:'aoa',label:t2('Angle of attack','Angrepsvinkel'),min:0,max:18,step:.5,f:v=>nf(v,1)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const x0=W*.1, x1=W*.9, y=H*.5, k=(x1-x0)/18, bands=[[0,10,C.green,t2('normal','normal')],[10,13,C.amber,'α prot'],[13,15,'#E58F3A','α floor'],[15,18,C.red,'α max / stall']];
    bands.forEach(([a,b,c,l])=>{ U.rr(g,x0+a*k,y-14,(b-a)*k,28,3); g.fillStyle=c; g.globalAlpha=.35; g.fill(); g.globalAlpha=1; U.txt(g,typeof l==='string'?l:L(l),x0+(a+b)/2*k,y+36,{al:'center',col:c,size:11,mono:typeof l==='string',w:600}); });
    const a=Math.min(S.aoa,15), xa=x0+a*k*X.a; U.line(g,xa,y-30,xa,y+20,C.white,3); U.pill(g,'α '+nf(a,1)+'°',xa,y-42,{al:'center',col:C.white,size:11,mono:true});
    const msg=S.aoa>=15?t2('stall prevented: α held at α max','stall hindret: α holdes på α max'):S.aoa>=13?t2('α floor: TOGA thrust set automatically','α floor: TOGA-skyv settes automatisk'):S.aoa>=10?t2('protection: stick now commands α','beskyttelse: stikka styrer nå α'):t2('normal law','normal lov');
    U.pill(g,L(msg),W*.5,H*.2,{al:'center',col:S.aoa>=10?C.amber:C.green,size:12}); }},

 {k:'fms',t:t2('The flight management system','Flight management system'),
  d:t2('The <em>FMS</em> is the aircraft’s navigator and planner. Its <em>navigation database</em>, updated every 28 days (AIRAC), holds the waypoints, airways and procedures. From the IRS, GNSS and radio aids it works out the <em>position</em>; from the aircraft model and the cost index it works out the <em>performance</em>: speeds, top of climb and descent, and fuel. It drives the ND and gives LNAV and VNAV guidance to the autopilot.','<em>FMS-en</em> er flyets navigatør og planlegger. <em>Navigasjonsdatabasen</em>, oppdatert hver 28. dag (AIRAC), har veipunktene, luftveiene og prosedyrene. Fra IRS, GNSS og radiohjelpemidler regner den ut <em>posisjonen</em>; fra flymodellen og kostindeksen regner den ut <em>ytelsen</em>: farter, topp av stigning og nedstigning, og drivstoff. Den styrer ND-en og gir LNAV- og VNAV-veiledning til autopiloten.'),
  fx:t2('database (AIRAC, 28 days) + position (IRS, GNSS, DME) + performance (cost index) → ND and LNAV / VNAV','database (AIRAC, 28 dager) + posisjon (IRS, GNSS, DME) + ytelse (kostindeks) → ND og LNAV / VNAV'),
  look:t2('What the FMS is built from and what it gives back to the crew and the autopilot.','Hva FMS-en er bygget av, og hva den gir tilbake til besetningen og autopiloten.'),
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, bw=W*(ph?.42:.24), bh=50;
    const ins=[[t2('Navigation database','Navigasjonsdatabase'),t2('AIRAC, every 28 days','AIRAC, hver 28. dag'),C.violet],[t2('Position','Posisjon'),t2('IRS, GNSS, DME/DME','IRS, GNSS, DME/DME'),C.blue],[t2('Performance','Ytelse'),t2('model + cost index','modell + kostindeks'),C.amber]];
    const mx=W*(ph?.54:.4), mw=W*(ph?.42:.2), my=H*.42;
    ins.forEach(([t,s,c],i)=>{ const y=H*(.14+i*.28); box(g,W*.04,y,bw,bh,L(t),L(s),c); link(g,W*.04+bw,y+bh/2,mx-4,my+bh/2,c); });
    box(g,mx,my,mw,bh,'FMS',L(t2('flight plan','flightplan')),C.white);
    if(!ph){ const outs=[[t2('ND: route and position','ND: rute og posisjon'),C.green],[t2('LNAV / VNAV to the AP','LNAV / VNAV til AP'),C.green],[t2('Speeds, TOD, fuel','Farter, TOD, drivstoff'),C.amber]];
      outs.forEach(([o,c],i)=>{ const y=H*(.2+i*.24); link(g,mx+mw,my+bh/2,W*.68-4,y+8,'rgba(255,255,255,.35)',{lw:1.4}); U.pill(g,L(o),W*.68,y+8,{col:c,size:11.5}); }); } }}
 ]};

/* =====================================================================================
   CHAPTER · DISPLAYS AND ALERTING (autoflight.html)
   ===================================================================================== */
const warn={k:'warn',t:t2('Displays and alerting','Skjermer og varsling'),d:t2('Electronic displays, how the aircraft warns you, and the systems that keep you clear of the ground and other traffic.','Elektroniske skjermer, hvordan flyet varsler deg, og systemene som holder deg unna bakken og annen trafikk.'),
 S:{lvl:'warn',saoa:8,tdist:4,tau:40},
 steps:[
 {k:'efis',t:t2('PFD and ND','PFD og ND'),
  d:t2('Glass cockpits put the basic six instruments onto one <em>primary flight display</em>: attitude in the middle, <em>speed tape</em> on the left, <em>altitude tape</em> on the right, vertical speed beside it, heading at the bottom and the FMA on top. The <em>navigation display</em> beside it shows the route, position and weather from above, in ARC, ROSE or PLAN mode.','Glasscockpit samler de seks grunninstrumentene på én <em>primær flyskjerm</em>: holdning i midten, <em>fartsbånd</em> til venstre, <em>høydebånd</em> til høyre, vertikalfart ved siden av, kurs nederst og FMA øverst. <em>Navigasjonsskjermen</em> ved siden av viser ruten, posisjonen og været ovenfra, i ARC-, ROSE- eller PLAN-modus.'),
  fx:t2('PFD: FMA top · speed left · attitude centre · altitude and V/S right · heading bottom · ND: ARC, ROSE, PLAN','PFD: FMA øverst · fart til venstre · holdning i midten · høyde og V/S til høyre · kurs nederst · ND: ARC, ROSE, PLAN'),
  look:t2('A simplified PFD: the same six things you scan on round dials, in one picture.','En forenklet PFD: de samme seks tingene du skanner på runde instrumenter, i ett bilde.'),
  draw(g,W,H,S,X){ bg(g,W,H); const s=Math.min(W*.9,H*1.25), x0=(W-s)/2, y0=H*.06, h=H*.88;
    U.panel(g,x0,y0,s,h,{r:6,bg:'#04070a',bd:'rgba(255,255,255,.25)'});
    const fy=y0+8, fh=h*.1; U.txt(g,'SPEED      ALT      NAV',x0+s/2,fy+fh*.7,{al:'center',col:C.green,size:X.ph?10:12.5,mono:true,w:600}); U.txt(g,L(t2('FMA','FMA')),x0+8,fy+fh*.7,{col:C.dim,size:9.5});
    const cx=x0+s*.5, cy=y0+h*.48, r=h*.27; adi(g,cx,cy,r,3,8);
    const tape=(x,w,lab,val,col)=>{ U.panel(g,x,cy-r*1.1,w,r*2.2,{r:2,bg:'#1a2229',bd:'rgba(255,255,255,.2)'}); for(let i=-4;i<=4;i++) U.line(g,x+(lab==='SPD'?w-10:0),cy+i*r*.25,x+(lab==='SPD'?w:10),cy+i*r*.25,C.white,1);
      U.panel(g,x-2,cy-12,w+4,24,{r:2,bg:'#000',bd:col}); U.txt(g,val,x+w/2,cy+5,{al:'center',col:C.white,size:12,mono:true,w:600}); U.txt(g,lab,x+w/2,cy-r*1.1-6,{al:'center',col:C.dim,size:9.5,mono:true}); };
    tape(x0+s*.06,s*.12,'SPD','250',C.amber); tape(x0+s*.76,s*.13,'ALT','12000',C.amber);
    U.panel(g,x0+s*.91,cy-r*.8,s*.05,r*1.6,{r:2,bg:'#1a2229'}); U.line(g,x0+s*.91,cy,x0+s*.96,cy-r*.3,C.green,2); U.txt(g,'V/S',x0+s*.935,cy-r*.85,{al:'center',col:C.dim,size:8.5,mono:true});
    const hy=y0+h*.88; U.panel(g,cx-r,hy-14,r*2,30,{r:2,bg:'#1a2229'}); for(let i=-3;i<=3;i++) U.txt(g,String(9+i).padStart(2,'0'),cx+i*r*.3,hy+5,{al:'center',col:C.white,size:10,mono:true}); U.line(g,cx,hy-16,cx,hy-6,C.amber,2.5); }},

 {k:'alert',t:t2('Warning, caution, advisory','Varsel, forsiktighet, råd'),
  d:t2('Alerts are graded so that the most urgent stand out. A <em>warning</em> (red, with a master warning light and a continuous aural alert) needs <em>immediate action</em>: fire, cabin altitude, stall. A <em>caution</em> (amber, master caution, single chime) needs <em>awareness and action later</em>. An <em>advisory</em> or memo is information only. ECAM and EICAS show them in order and give the checklist.','Varslene er gradert slik at de mest akutte skiller seg ut. Et <em>varsel</em> (rødt, med master warning-lys og vedvarende lydsignal) krever <em>umiddelbar handling</em>: brann, kabinhøyde, stall. En <em>caution</em> (gul, master caution, ett signal) krever <em>oppmerksomhet og handling senere</em>. Et <em>råd</em> eller memo er bare informasjon. ECAM og EICAS viser dem i rekkefølge og gir sjekklisten.'),
  fx:t2('red WARNING: immediate action · amber CAUTION: awareness, action later · advisory / memo: information','rød WARNING: handling nå · gul CAUTION: oppmerksomhet, handling senere · råd / memo: informasjon'),
  look:t2('The three levels, as they appear on the master lights and the alert display.','De tre nivåene, slik de vises på master-lysene og varselskjermen.'),
  seg:[{k:'lvl',label:t2('Level','Nivå'),items:[['warn',t2('Warning','Varsel')],['caut',t2('Caution','Forsiktighet')],['adv',t2('Advisory','Råd')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const lv=S.lvl, on=Math.floor((red()?0:X.tm)*2)%2===0;
    const mw=W*(X.ph?.36:.2), y=H*.14; U.panel(g,W*.08,y,mw,50,{r:6,bg:lv==='warn'&&on?'#a0241a':'#2a1210',bd:C.red}); U.txt(g,'MASTER WARN',W*.08+mw/2,y+30,{al:'center',col:lv==='warn'?'#fff':'#6a3a34',size:X.ph?10:12.5,mono:true,w:700});
    U.panel(g,W*.92-mw,y,mw,50,{r:6,bg:lv==='caut'?'#a07a12':'#2a2210',bd:C.amber}); U.txt(g,'MASTER CAUT',W*.92-mw/2,y+30,{al:'center',col:lv==='caut'?'#111':'#6a5a34',size:X.ph?10:12.5,mono:true,w:700});
    const E={warn:[['ENG 1 FIRE',C.red],['  - THR LEVER 1 ....... IDLE',C.blue],['  - ENG MASTER 1 ....... OFF',C.blue]],caut:[['HYD G RSVR LO LVL',C.amber],['  - PTU ................ OFF',C.blue]],adv:[['SEAT BELTS',C.green],['NO SMOKING',C.green]]}[lv];
    U.panel(g,W*.08,H*.38,W*.84,H*.46,{r:4,bg:'#04070a',bd:'rgba(255,255,255,.2)'}); E.forEach(([s,c],i)=>U.txt(g,s,W*.11,H*.48+i*24,{col:c,size:X.ph?10.5:13,mono:true,w:600}));
    const why={warn:t2('immediate action','handling nå'),caut:t2('aware now, act later','oppmerksom nå, handle senere'),adv:t2('information only','bare informasjon')}[lv];
    U.pill(g,L(why),W*.5,H*.92,{al:'center',col:lv==='warn'?C.red:lv==='caut'?C.amber:C.green,size:12}); }},

 {k:'stall',t:t2('Stall and overspeed warning','Stall- og overfartsvarsel'),
  d:t2('A <em>stall warning</em> must come before the stall with a clear margin. Angle-of-attack vanes or a lift detector on the leading edge feed a computer that triggers the <em>stick shaker</em> (and in light aircraft a horn). At the other end, an <em>overspeed warning</em>, the clacker, sounds above VMO or MMO.','Et <em>stallvarsel</em> skal komme før stallet med god margin. Angrepsvinkelfølere eller en løftsensor på forkanten gir signal til en datamaskin som utløser <em>stick shakeren</em> (og i småfly et horn). I den andre enden lyder et <em>overfartsvarsel</em>, klapringen, over VMO eller MMO.'),
  fx:t2('AoA vane → stall warning computer → stick shaker before the stall · overspeed: clacker above VMO / MMO','AoA-føler → stallvarslingsdatamaskin → stick shaker før stall · overfart: klapring over VMO / MMO'),
  look:t2('An angle-of-attack vane on the nose. Raise the angle of attack: the stick shaker comes before the critical angle.','En angrepsvinkelføler på nesen. Øk angrepsvinkelen: stick shakeren kommer før den kritiske vinkelen.'),
  ctl:[{k:'saoa',label:t2('Angle of attack','Angrepsvinkel'),min:0,max:18,step:.5,f:v=>nf(v,1)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const shk=S.saoa>=13, stall=S.saoa>=15.5, j=shk&&!red()?Math.sin(X.tm*60)*2:0, cx=W*.4+j, cy=H*.52;
    g.save(); g.translate(cx,cy); g.rotate(-S.saoa*D2R*X.a); g.fillStyle='#cfd8df'; g.beginPath(); g.ellipse(0,0,W*.28,H*.06,0,0,7); g.fill();
    U.line(g,-W*.2,-H*.06,-W*.2,-H*.11,'#e8eef2',2); g.restore();
    for(let i=0;i<6;i++){ const y=cy-H*.25+i*H*.1; U.arrow(g,W*.02,y,W*.12,y,'rgba(127,198,238,.6)',{lw:1.6}); }
    U.pill(g,'α '+nf(S.saoa,1)+'°',W*.4,H*.16,{al:'center',col:C.white,size:12,mono:true});
    U.pill(g,stall?L(t2('STALL','STALL')):shk?L(t2('STICK SHAKER','STICK SHAKER')):L(t2('normal','normal')),W*.8,H*.5,{al:'center',col:stall||shk?C.red:C.green,size:13,bg:shk?'rgba(80,18,14,.9)':undefined});
    U.txt(g,L(t2('shaker at 13°, stall at 15.5° (example wing)','shaker ved 13°, stall ved 15,5° (eksempelvinge)')),W*.8,H*.62,{al:'center',col:C.dim,size:10.5}); },
  chip:S=>[['α',nf(S.saoa,1)+'°'],[t2('Margin to stall','Margin til stall'),nf(Math.max(0,15.5-S.saoa),1)+'°']]},

 {k:'taws',t:t2('GPWS and TAWS','GPWS og TAWS'),
  d:t2('The <em>ground proximity warning system</em> watches the radio altimeter, vertical speed, configuration and glide slope for five dangerous patterns: excessive descent rate, closing too fast on terrain, losing height after take-off, too low with gear or flaps up, and too far below the glide slope. <em>Enhanced GPWS</em> (TAWS) adds a terrain database and GPS position, so it can <em>look ahead</em> of the aircraft. On "PULL UP": maximum climb at once.','<em>Bakkenærhetsvarslingssystemet</em> overvåker radiohøydemåleren, vertikalfarten, konfigurasjonen og glidebanen for fem farlige mønstre: for høy synkerate, for rask nærming til terrenget, høydetap etter avgang, for lavt uten understell eller klaffer, og for langt under glidebanen. <em>Enhanced GPWS</em> (TAWS) legger til en terrengdatabase og GPS-posisjon, så den kan <em>se fremover</em> for flyet. Ved «PULL UP»: maksimal stigning med én gang.'),
  fx:t2('GPWS modes 1–5: sink rate · closure rate · loss after T/O · terrain clearance · below G/S · EGPWS: database look-ahead · PULL UP → climb now','GPWS-modus 1–5: synkerate · nærmingsrate · tap etter avgang · terrengklaring · under G/S · EGPWS: database som ser fremover · PULL UP → stig nå'),
  look:t2('Flying towards a ridge. The look-ahead envelope in front of the aircraft gives the caution and then the warning, long before the radio altimeter could.','På vei mot en fjellrygg. Varslingsfeltet foran flyet gir først forsiktighet og så varsel, lenge før radiohøydemåleren kunne gjort det.'),
  ctl:[{k:'tdist',label:t2('Distance to the ridge','Avstand til ryggen'),min:.3,max:6,step:.1,f:v=>nf(v,1)+' NM'}],
  draw(g,W,H,S,X){ const gy=H*.9; sky(g,W,H,gy); const kx=W*.8/6, x0=W*.12, ax=x0, ay=H*.44, rx=x0+S.tdist*kx*X.a;
    g.fillStyle='#3c4a3a'; g.beginPath(); g.moveTo(0,gy); g.lineTo(rx-W*.1,gy); g.lineTo(rx+W*.05,H*.32); g.lineTo(rx+W*.2,gy); g.lineTo(W,gy); g.closePath(); g.fill();
    const c=S.tdist<2.2, w=S.tdist<1.2; g.save(); g.globalAlpha=.25; g.fillStyle=w?C.red:c?C.amber:C.green; g.beginPath(); g.moveTo(ax,ay); g.lineTo(ax+W*.32,ay+H*.06); g.lineTo(ax+W*.32,ay+H*.26); g.closePath(); g.fill(); g.restore();
    U.plane(g,ax,ay,90,22,C.white); U.pill(g,w?'TERRAIN · PULL UP':c?'CAUTION TERRAIN':L(t2('clear','klart')),W*.5,H*.1,{al:'center',col:w?C.red:c?C.amber:C.green,size:13,mono:true,bg:w?'rgba(80,18,14,.9)':undefined}); },
  chip:S=>[[t2('Ridge','Rygg'),nf(S.tdist,1)+' NM'],[t2('At 250 kt','Med 250 kt'),nf(S.tdist/250*3600,0)+' s']]},

 {k:'acas',t:t2('ACAS: TCAS II','ACAS: TCAS II'),
  d:t2('<em>TCAS</em> interrogates the transponders of nearby aircraft, like a small SSR, and works out the range, closure rate and relative altitude of each. It counts in <em>time to closest approach</em>, not distance. About 20–48 s before, depending on height, it gives a <em>traffic advisory</em> (TA): look out. About 15–35 s before, a <em>resolution advisory</em> (RA): climb or descend. Follow an RA promptly and smoothly, even against an ATC instruction. Against an aircraft with only Mode A you get a TA but no RA.','<em>TCAS</em> spør transponderne til fly i nærheten, som en liten SSR, og regner ut avstand, nærmingshastighet og relativ høyde for hver. Den regner i <em>tid til nærmeste punkt</em>, ikke avstand. Omtrent 20–48 s før, avhengig av høyden, gir den et <em>trafikkråd</em> (TA): se ut. Omtrent 15–35 s før et <em>løsningsråd</em> (RA): stig eller synk. Følg et RA raskt og jevnt, også mot en ATC-klarering. Mot et fly med bare Mode A får du TA, men ikke RA.'),
  fx:t2('TA ≈ 20–48 s, RA ≈ 15–35 s to closest approach · RA: follow within 5 s, 0.25 g · Mode C/S needed for an RA','TA ≈ 20–48 s, RA ≈ 15–35 s til nærmeste punkt · RA: følg innen 5 s, 0,25 g · Mode C/S trengs for RA'),
  look:t2('A traffic display with a converging aircraft. Shorten the time to closest approach and watch the symbol go from other traffic to a TA and then an RA.','En trafikkskjerm med et fly på kollisjonskurs. Kort ned tiden til nærmeste punkt og se symbolet gå fra annen trafikk til TA og så RA.'),
  ctl:[{k:'tau',label:t2('Time to closest approach','Tid til nærmeste punkt'),min:5,max:60,step:1,f:v=>v+' s'}],
  draw(g,W,H,S,X){ bg(g,W,H); const cx=W*(X.ph?.5:.4), cy=H*.55, R=Math.min(W,H)*.38; U.dot(g,cx,cy,R,null,'rgba(255,255,255,.15)',1); U.dot(g,cx,cy,R*.33,null,'rgba(255,255,255,.25)',1.2,[3,3]);
    U.plane(g,cx,cy,0,16,C.white); const rng=S.tau/60*R*.95, tx=cx+rng*.55, ty=cy-rng*.83, ra=S.tau<=25, ta=S.tau<=40;
    if(ra){ g.fillStyle=C.red; g.fillRect(tx-7,ty-7,14,14); } else if(ta){ U.dot(g,tx,ty,7,C.amber); } else { g.save(); g.translate(tx,ty); g.rotate(Math.PI/4); g.strokeStyle='#7FC6EE'; g.lineWidth=1.8; g.strokeRect(-5,-5,10,10); g.restore(); }
    U.txt(g,'-02 ↓',tx+11,ty+4,{col:ra?C.red:ta?C.amber:C.blue,size:11,mono:true});
    if(!X.ph){ U.pill(g,ra?'CLIMB, CLIMB':ta?'TRAFFIC, TRAFFIC':L(t2('other traffic','annen trafikk')),W*.8,H*.4,{al:'center',col:ra?C.red:ta?C.amber:C.blue,size:13,mono:true,bg:ra?'rgba(80,18,14,.9)':undefined});
      U.txt(g,ra?L(t2('RA: follow the green on the V/S','RA: følg det grønne på V/S')):ta?L(t2('TA: look out, no manoeuvre','TA: se ut, ingen manøver')):'',W*.8,H*.5,{al:'center',col:C.dim,size:11}); } },
  chip:S=>[[t2('Time','Tid'),S.tau+' s'],[t2('Alert','Varsel'),S.tau<=25?'RA':S.tau<=40?'TA':'–']]},

 {k:'rec',t:t2('Flight data and voice recorders','Ferdskriver og taleopptaker'),
  d:t2('Two crash-protected recorders, painted bright orange, keep the facts for accident investigation. The <em>flight data recorder</em> (FDR) stores hundreds of parameters, at least the last <em>25 hours</em>. The <em>cockpit voice recorder</em> (CVR) stores the crew’s voices and cockpit sounds: at least 2 hours, and <em>25 hours</em> on newer large aeroplanes. Each has an <em>underwater locator beacon</em> that pings for at least 30 days, 90 on newer units.','To krasjsikre opptakere, malt knallorange, tar vare på fakta for havariundersøkelser. <em>Ferdskriveren</em> (FDR) lagrer hundrevis av parametere, minst de siste <em>25 timene</em>. <em>Taleopptakeren</em> (CVR) lagrer besetningens stemmer og lyder i cockpit: minst 2 timer, og <em>25 timer</em> på nyere store fly. Hver har en <em>undervannspeiler</em> som sender signaler i minst 30 dager, 90 på nyere enheter.'),
  fx:t2('FDR: parameters, ≥ 25 h · CVR: voices and sounds, ≥ 2 h (25 h on newer large aeroplanes) · orange · underwater locator 30 / 90 days','FDR: parametere, ≥ 25 t · CVR: stemmer og lyder, ≥ 2 t (25 t på nyere store fly) · orange · undervannspeiler 30 / 90 dager'),
  look:t2('The two recorders in the tail, and what each one keeps.','De to opptakerne i halen, og hva hver av dem tar vare på.'),
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, bw=W*(ph?.42:.3), bh=H*.34;
    [[W*.06,'FDR',t2('flight data','flydata'),t2('hundreds of parameters, ≥ 25 h','hundrevis av parametere, ≥ 25 t')],[W*(ph?.52:.42),'CVR',t2('cockpit voice','cockpitlyd'),t2('voices and sounds, ≥ 2 h (25 h)','stemmer og lyder, ≥ 2 t (25 t)')]].forEach(([x,n,s,d])=>{
      U.rr(g,x,H*.24,bw,bh,10); g.fillStyle='#E8631A'; g.fill(); U.txt(g,n,x+bw/2,H*.24+bh*.42,{al:'center',col:'#111',size:22,w:800,mono:true}); U.txt(g,L(s),x+bw/2,H*.24+bh*.64,{al:'center',col:'#1a1a1a',size:12,w:700});
      U.wrap(g,L(d),x,H*.24+bh+26,bw,{col:C.ink,size:12,w:500,lh:17}); U.dot(g,x+bw-14,H*.24+14,6,'#222'); });
    U.txt(g,L(t2('underwater locator beacon: 30 / 90 days','undervannspeiler: 30 / 90 dager')),W*.5,H*.1,{al:'center',col:C.dim,size:11}); }}
 ]};

window.INSTDATA={CHAPTERS:{air,gyro,ins,af,warn},ILL:{},CARD:{},CARDKEY:{},U,t2};
})();
