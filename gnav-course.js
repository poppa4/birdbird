/* NORDAP – gnav-course.js: the ATPL course in General navigation (EASA 061) for gennav.html.
   Five chapters, one basic principle per step: the Earth, direction, time, charts and dead reckoning.
   Uses course.js (COURSE, EARTH) and gennavcore.js (GNAV) for every number. Teaching values; not for navigation. */
(function(){
'use strict';
if(!window.COURSE||!window.GNAV||!window.LAB) return;
const {U,EARTH:E}=COURSE, G=GNAV, {L,nf}=LAB, t2=(en,no)=>({en,no}), C=U.C, D2R=Math.PI/180, R2D=180/Math.PI;
const no=()=>LAB.lang==='no';
const T=()=>no()?'R':'T';
const clamp=U.clamp, lerp=U.lerp, seg=U.seg, d3=U.d3;
const red=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* formatting */
const NS=v=>v>=0?(no()?'N':'N'):(no()?'S':'S'), EW=v=>v>=0?(no()?'Ø':'E'):(no()?'V':'W');
const dm=v=>{ const a=Math.abs(v), d=Math.floor(a+1e-9), m=Math.round((a-d)*60); return m===60?`${d+1}°00′`:`${d}°${String(m).padStart(2,'0')}′`; };
const fLat=v=>dm(v)+NS(v), fLon=v=>{ const a=Math.abs(v), d=Math.floor(a+1e-9), m=Math.round((a-d)*60); return (m===60?`${String(d+1).padStart(3,'0')}°00′`:`${String(d).padStart(3,'0')}°${String(m).padStart(2,'0')}′`)+EW(v); };
const varTx=v=>Math.abs(v)<0.05?'0°':nf(Math.abs(v),0)+'° '+(v>0?(no()?'Ø':'E'):(no()?'V':'W'));
const hm=h=>{ h=((h%24)+24)%24; let H=Math.floor(h), M=Math.round((h-H)*60); if(M===60){ H=(H+1)%24; M=0; } return String(H).padStart(2,'0')+String(M).padStart(2,'0'); };
const dur=h=>{ const H=Math.floor(h+1e-9), M=Math.round((h-H)*60); return M===60?`${H+1} h 00 min`:`${H} h ${String(M).padStart(2,'0')} min`; };
const mins=m=>m<60?nf(m,0)+' min':Math.floor(m/60)+' h '+String(Math.round(m%60)).padStart(2,'0')+' min';
const MON=[t2('Jan','jan'),t2('Feb','feb'),t2('Mar','mar'),t2('Apr','apr'),t2('May','mai'),t2('Jun','jun'),t2('Jul','jul'),t2('Aug','aug'),t2('Sep','sep'),t2('Oct','okt'),t2('Nov','nov'),t2('Dec','des')];
const MD=[31,28,31,30,31,30,31,31,30,31,30,31];
const dateOf=n=>{ let m=0; n=Math.round(n); while(m<11&&n>MD[m]){ n-=MD[m]; m++; } return n+' '+L(MON[m]); };
/* shared backgrounds */
function bg(g,W,H){ const gr=g.createRadialGradient(W*.45,H*.2,10,W*.5,H*.5,Math.max(W,H)*.8); gr.addColorStop(0,'#1c2731'); gr.addColorStop(1,'#0b1116'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
function stars(g,W,H,n){ let s=7; const r=()=>{ s=(s*9301+49297)%233280; return s/233280; }; g.save(); for(let i=0;i<(n||90);i++){ g.globalAlpha=.15+r()*.45; g.fillStyle='#dfe8f0'; g.fillRect(r()*W,r()*H,1.2,1.2); } g.restore(); }
const par=(lat,a,b,st)=>{ const o=[]; a=a==null?-180:a; b=b==null?180:b; st=st||2; for(let lo=a;lo<=b+1e-9;lo+=st) o.push([lat,lo]); return o; };
const mer=(lon,a,b,st)=>{ const o=[]; a=a==null?-89.9:a; b=b==null?89.9:b; st=st||2; for(let la=a;la<=b+1e-9;la+=st) o.push([la,lon]); if(o.length&&o[o.length-1][0]!==b) o.push([b,lon]); return o; };
const P=(f,la,lo)=>f(la,lo);
/* inverse orthographic: screen → lat/lon (null off the globe) */
function invOrtho(x,y,cx,cy,R,lat0,lon0){ const X=(x-cx)/R, Y=(cy-y)/R, rr=X*X+Y*Y; if(rr>1) return null; const z=Math.sqrt(1-rr), sp=Math.sin(lat0*D2R), cp=Math.cos(lat0*D2R);
  return [Math.asin(z*sp+Y*cp)*R2D, U.norm(lon0+Math.atan2(X,z*cp-Y*sp)*R2D+180)-180]; }
/* screen direction of true north at a point on a projection */
function northDir(f,la,lo){ const a=f(la,lo), b=f(Math.min(89.99,la+0.25),lo); const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy)||1; return [dx/l,dy/l]; }
function dirAlong(f,la1,lo1,la2,lo2){ const a=f(la1,lo1), b=f(la2,lo2); const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy)||1; return [dx/l,dy/l]; }
/* a labelled place marker */
function place(g,x,y,s,col,o){ o=o||{}; U.dot(g,x,y,o.r||4.5,col||C.white,'rgba(8,12,16,.9)',1.5); if(s) U.pill(g,s,x+(o.dx==null?9:o.dx),y+(o.dy||0),{col:col||C.ink,size:o.size||11,al:o.al||'left',mono:o.mono,fit:o.fit}); }
/* the north arrow of a frame drawn from (x,y) along unit vector u */
function nArrow(g,x,y,u,len,col,lab,o){ o=o||{}; U.arrow(g,x,y,x+u[0]*len,y+u[1]*len,col,{lw:o.lw||2,head:o.head||9,a:o.a}); if(lab) U.txt(g,lab,x+u[0]*(len+12),y+u[1]*(len+12)+4,{col,size:o.size||11.5,w:700,al:'center',mono:true,a:o.a,halo:true}); }
/* the course box at the bottom-left of a picture, for a worked line or two */
function note(g,W,H,lines,o){ o=o||{}; const fs=U.fs, pad=10, lh=17*fs; let w=0; lines.forEach(l=>{ w=Math.max(w,U.tw(g,l.s||l,{size:l.size||12,mono:l.mono!==false,w:l.w||500})); });
  const bw=Math.min(W-20,w+pad*2), bh=lines.length*lh+pad*1.4, x=o.right?W-bw-10:10, y=o.top?10:H-bh-10; U.panel(g,x,y,bw,bh,{r:6});
  lines.forEach((l,i)=>U.txt(g,l.s||l,x+pad,y+pad+12*fs+i*lh,{size:l.size||12,mono:l.mono!==false,col:l.col||C.ink,w:l.w||500})); return {x,y,w:bw,h:bh}; }
const CITY={osl:[60.19,11.10,t2('Oslo','Oslo')],jfk:[40.64,-73.78,t2('New York','New York')],nrt:[35.76,140.39,t2('Tokyo','Tokyo')],anc:[61.17,-150.0,t2('Anchorage','Anchorage')],sin:[1.36,103.99,t2('Singapore','Singapore')],
  tos:[69.68,18.92,t2('Tromsø','Tromsø')],lyr:[78.25,15.47,t2('Longyearbyen','Longyearbyen')],eqa:[0,-20,t2('0°, 020°W','0°, 020°V')],eqb:[0,40,t2('0°, 040°E','0°, 040°Ø')]};

/* =====================================================================================
   CHAPTER 1 · THE EARTH
   ===================================================================================== */
const ch1={k:'earth',t:t2('The Earth','Jorden'),d:t2('Shape, position, the two kinds of circle and how distance is measured.','Formen, posisjon, de to typene sirkler og hvordan distanse måles.'),
 S:{lat:60,lon:10,inc:55,plat:45,route:'jfk',la1:40,la2:60,dlat_lon:30,dplat:60,dlong:40,clat:60,cdl:40},
 steps:[
 /* 1.1 shape and spin */
 {k:'shape',t:t2('A spinning, slightly flattened ball','En roterende, litt flattrykt kule'),
  d:t2('The Earth is very nearly a sphere, flattened by about <em>1/298</em> at the poles (the WGS-84 ellipsoid). It spins from <em>west to east</em> once a day about its axis, which is tilted <em>23.4°</em> to its orbit. For navigation we treat it as a sphere.',
       'Jorden er nesten en kule, flattrykt med omtrent <em>1/298</em> ved polene (WGS-84-ellipsoiden). Den roterer fra <em>vest mot øst</em> én gang i døgnet om aksen sin, som heller <em>23,4°</em> mot banen rundt sola. I navigasjon regner vi den som en kule.'),
  fx:t2('Equator 6378 km · poles 6357 km · once round = 360 × 60 = 21 600 NM','Ekvator 6378 km · polene 6357 km · rundt én gang = 360 × 60 = 21 600 NM'),
  look:t2('The globe turning west to east, the axis through the poles, the equator in amber and the tilt of the axis.','Kloden som roterer fra vest mot øst, aksen gjennom polene, ekvator i gult og hvor mye aksen heller.'),
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H); const ph=X.ph, R=Math.min(W*(ph?.34:.26),H*.3), cx=W*.5, cy=H*.52, lat0=16, lon0=red()?10:(10+X.tm*5)%360, a=X.a;
    /* the orbit normal and the tilt */
    const tilt=23.44*D2R, ax=Math.sin(tilt), ay=-Math.cos(tilt);
    U.line(g,cx-ax*R*1.5,cy-ay*R*1.5,cx+ax*R*1.5,cy+ay*R*1.5,'rgba(240,180,64,.55)',1.2,[5,5],seg(a,.5,.9));
    const f=E.ortho(g,cx,cy,R,lat0,lon0);
    E.graticule(g,f,{step:30,col:'rgba(230,240,248,.16)'});
    E.path(g,f,par(0),C.amber,2.2,null,seg(a,.2,.6));
    /* the axis: only the parts outside the globe and the near pole */
    const ny=cy-R*Math.cos(lat0*D2R);
    U.line(g,cx,ny,cx,cy-R*1.5,C.white,2,null,seg(a,.1,.4)); U.line(g,cx,cy+R,cx,cy+R*1.45,'rgba(244,247,249,.55)',2,[4,4],seg(a,.1,.4));
    U.dot(g,cx,ny,4,C.white);
    U.txt(g,L(t2('North Pole','Nordpolen')),cx-10,cy-R*1.38,{al:'right',col:C.white,size:12,a:seg(a,.3,.6),halo:true});
    U.txt(g,L(t2('South Pole','Sørpolen')),cx-10,cy+R*1.4,{al:'right',col:C.dim,size:12,a:seg(a,.3,.6),halo:true});
    /* tilt arc */
    if(a>.6){ g.save(); g.globalAlpha=seg(a,.6,1); g.strokeStyle=C.amber; g.lineWidth=1.4; g.beginPath(); g.arc(cx,cy,R*1.28,-Math.PI/2,-Math.PI/2+tilt); g.stroke(); g.restore();
      U.txt(g,'23.4°',cx+R*.2,cy-R*1.1,{col:C.amber,size:12,mono:true,a:seg(a,.6,1),halo:true});
      U.txt(g,L(t2('orbit axis','banens akse')),cx+ax*R*1.5+6,cy+ay*R*1.5+4,{col:'rgba(240,180,64,.8)',size:10.5,a:seg(a,.6,1),halo:true}); }
    /* spin arrow along the front of the equator */
    { const k=seg(a,.4,.8); if(k>0){ const pts=[]; for(let lo=lon0-55;lo<=lon0+55;lo+=3) pts.push(f(0,lo)); g.save(); g.globalAlpha=k; g.strokeStyle='rgba(127,198,238,.9)'; g.lineWidth=2.5;
      g.beginPath(); pts.forEach((p,i)=>{ const y=p[1]+R*.11; i?g.lineTo(p[0],y):g.moveTo(p[0],y); }); g.stroke(); const e=pts[pts.length-1], e0=pts[pts.length-2]; g.restore();
      U.arrow(g,e0[0],e0[1]+R*.11,e[0],e[1]+R*.11,C.blue,{lw:2.5,head:10,a:k});
      U.pill(g,L(t2('turns west → east','roterer vest → øst')),cx,cy+R*.32,{al:'center',col:C.blue,size:11.5,a:k}); } }
    U.pill(g,L(t2('Equator','Ekvator')),cx-R*1.02,cy+R*.1,{al:'right',col:C.amber,size:11,a:seg(a,.3,.7)});
    /* flattening, exaggerated */
    if(!ph||W>420){ const k=seg(a,.7,1); g.save(); g.globalAlpha=.75*k; g.strokeStyle='rgba(244,247,249,.55)'; g.setLineDash([3,5]); g.lineWidth=1; g.beginPath(); g.ellipse(cx,cy,R*1.06,R*0.96,0,0,7); g.stroke(); g.restore();
      U.txt(g,L(t2('dashed: flattening shown 20 × too large','stiplet: flattrykkingen vist 20 × for stor')),W-12,H-14,{col:C.dim,size:10.5,a:k,halo:true,al:'right'}); } },
  chip:()=>[[t2('Equatorial radius','Ekvatorradius'),'6378 km'],[t2('Polar radius','Polradius'),'6357 km'],[t2('Once round','Rundt én gang'),'21 600 NM']]},

 /* 1.2 latitude and longitude */
 {k:'latlon',t:t2('Latitude and longitude','Bredde og lengde'),
  d:t2('<em>Latitude</em> is the angle north or south of the equator, 0° to 90°. <em>Longitude</em> is the angle east or west of the Greenwich meridian, 0° to 180°. Both are angles measured at the centre of the Earth. Drag the dot.',
       '<em>Bredde</em> er vinkelen nord eller sør for ekvator, 0° til 90°. <em>Lengde</em> er vinkelen øst eller vest for Greenwich-meridianen, 0° til 180°. Begge er vinkler målt i jordens sentrum. Dra prikken.'),
  fx:t2('Parallels = lines of latitude (east–west) · meridians = lines of longitude (north–south)','Paralleller = breddesirkler (øst–vest) · meridianer = lengdelinjer (nord–sør)'),
  look:t2('Green: the latitude, along your meridian from the equator. Amber: the longitude, along the equator from Greenwich (violet).','Grønt: bredden, langs meridianen din fra ekvator. Gult: lengden, langs ekvator fra Greenwich (fiolett).'),
  ctl:[{k:'lat',label:t2('Latitude','Bredde'),min:-85,max:85,step:1,f:v=>fLat(v)},{k:'lon',label:t2('Longitude','Lengde'),min:-180,max:180,step:1,f:v=>fLon(v)}],
  view(S,W,H,ph){ const R=Math.min(W*(ph?.42:.33),H*.42); return {cx:W*.5,cy:H*.52,R,lat0:clamp(S.lat*.45,-40,40),lon0:clamp(S.lon,-160,160)*.5}; },
  drag(S,x,y,X){ const v=this.view(S,X.W,X.H,X.ph), p=invOrtho(x,y,v.cx,v.cy,v.R,v.lat0,v.lon0); if(p){ S.lat=Math.round(clamp(p[0],-85,85)); S.lon=Math.round(clamp(p[1],-180,180)); } },
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H,50); const v=this.view(S,W,H,X.ph), a=X.a; const f=E.ortho(g,v.cx,v.cy,v.R,v.lat0,v.lon0);
    E.graticule(g,f,{step:15,col:'rgba(230,240,248,.16)'});
    E.path(g,f,par(0),'rgba(240,180,64,.5)',1.2); E.path(g,f,mer(0),C.violet,2);
    const lo=S.lon, la=S.lat, k1=seg(a,.1,.55), k2=seg(a,.45,.95);
    /* longitude along the equator, latitude along the meridian */
    const eq=[]; for(let i=0;i<=60;i++) eq.push([0,lo*i/60*k1]); E.path(g,f,eq,C.amber,4);
    const mm=[]; for(let i=0;i<=60;i++) mm.push([la*i/60*k2,lo]); E.path(g,f,mm,C.green,4);
    E.path(g,f,mer(lo),'rgba(113,204,147,.45)',1.2,[4,4]); E.path(g,f,par(la),'rgba(127,198,238,.45)',1.2,[4,4]);
    /* centre lines (the angles are at the centre of the Earth) */
    const p=f(la,lo), q=f(0,lo); if(p[2]&&seg(a,.6,1)>0){ U.line(g,v.cx,v.cy,p[0],p[1],'rgba(244,247,249,.5)',1,[3,4],seg(a,.6,1)); U.line(g,v.cx,v.cy,q[0],q[1],'rgba(244,247,249,.5)',1,[3,4],seg(a,.6,1)); U.dot(g,v.cx,v.cy,3,'rgba(244,247,249,.7)'); }
    const gq=f(0,0); if(gq[2]) U.pill(g,L(t2('Greenwich 0°','Greenwich 0°')),gq[0],gq[1]-v.R*.42,{al:'center',col:C.violet,size:11});
    const qm=f(0,lo/2); if(qm[2]&&Math.abs(lo)>=4) U.pill(g,L(t2('long ','lengde '))+nf(Math.abs(lo),0)+'° '+EW(lo),qm[0],qm[1]+16,{al:'center',col:C.amber,size:11.5,a:k1});
    const lm=f(la/2,lo); if(lm[2]&&Math.abs(la)>=4) U.pill(g,L(t2('lat ','bredde '))+nf(Math.abs(la),0)+'° '+NS(la),lm[0]+10,lm[1],{col:C.green,size:11.5,a:k2});
    if(p[2]){ U.dot(g,p[0],p[1],7,'rgba(244,247,249,.25)'); U.dot(g,p[0],p[1],4.5,C.white,'#0b1116',1.5); U.pill(g,fLat(la)+'  '+fLon(lo),p[0],p[1]-18,{al:'center',col:C.white,size:12,mono:true,fit:W}); }
    S._v=v; },
  chip:S=>[[t2('Latitude','Bredde'),fLat(S.lat)],[t2('Longitude','Lengde'),fLon(S.lon)],[t2('From the equator','Fra ekvator'),nf(Math.abs(S.lat)*60,0)+' NM']]},

 /* 1.3 great and small circles */
 {k:'gc',t:t2('Great circles and small circles','Storsirkler og småsirkler'),
  d:t2('A <em>great circle</em> is any circle whose plane passes through the centre of the Earth: the equator and every meridian are great circles. The shortest route between two points runs along a great circle. A <em>small circle</em>, such as any parallel except the equator, does not pass through the centre.',
       'En <em>storsirkel</em> er en sirkel der planet går gjennom jordens sentrum: ekvator og alle meridianer er storsirkler. Den korteste ruten mellom to punkter går langs en storsirkel. En <em>småsirkel</em>, som alle paralleller unntatt ekvator, går ikke gjennom sentrum.'),
  fx:t2('Great circle: the biggest circle you can draw on a sphere · small circle radius = R × cos(lat)','Storsirkel: den største sirkelen du kan tegne på en kule · småsirkelens radius = R × cos(bredde)'),
  look:t2('Blue: a great circle and its plane through the centre (white dot). Amber: a parallel, a small circle whose plane misses the centre.','Blått: en storsirkel og planet gjennom sentrum (hvit prikk). Gult: en parallell, en småsirkel der planet ikke treffer sentrum.'),
  ctl:[{k:'inc',label:t2('Tilt of the great circle','Helning på storsirkelen'),min:0,max:90,step:1,f:v=>v+'°'},{k:'plat',label:t2('Latitude of the small circle','Bredde på småsirkelen'),min:-80,max:80,step:1,f:v=>fLat(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H,50); const ph=X.ph, R=Math.min(W*(ph?.40:.30),H*.40), cx=W*.5, cy=H*.52, lat0=24, lon0=red()?-30:(-30+X.tm*3)%360, a=X.a;
    const f=E.ortho(g,cx,cy,R,lat0,lon0,{dim:.85}); E.graticule(g,f,{step:30,col:'rgba(230,240,248,.12)'});
    const inc=S.inc*D2R, node=-40, gcp=[]; for(let t=0;t<=360;t+=2){ const tt=t*D2R; gcp.push([Math.asin(Math.sin(inc)*Math.sin(tt))*R2D,node+Math.atan2(Math.cos(inc)*Math.sin(tt),Math.cos(tt))*R2D]); }
    const scp=par(S.plat,-180,180,3);
    const plane=(pts,col,k)=>{ if(k<=0) return; g.save(); g.globalAlpha=k; g.beginPath(); pts.forEach((q,i)=>{ const p=f(q[0],q[1]); i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); }); g.closePath(); g.fillStyle=col; g.fill(); g.restore(); };
    plane(gcp,'rgba(127,178,229,.16)',seg(a,.2,.6)); plane(scp,'rgba(240,180,64,.13)',seg(a,.5,.9));
    /* back halves faint, front halves bright */
    const back=(pts,col)=>{ g.save(); g.strokeStyle=col; g.lineWidth=1.2; g.setLineDash([3,4]); let on=false; g.beginPath(); pts.forEach(q=>{ const p=f(q[0],q[1]); if(!p[2]){ on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); on=true; } else on=false; }); g.stroke(); g.restore(); };
    back(gcp,'rgba(127,178,229,.5)'); back(scp,'rgba(240,180,64,.45)');
    E.path(g,f,gcp,C.mag,3,null,seg(a,.1,.5)); E.path(g,f,scp,C.amber,3,null,seg(a,.4,.8));
    /* centres of the two planes */
    U.dot(g,cx,cy,4,C.white); U.txt(g,L(t2("Earth's centre","Jordens sentrum")),cx+8,cy+4,{col:C.white,size:11,halo:true});
    const sc=[cx,cy-R*(Math.cos(lat0*D2R)*Math.sin(S.plat*D2R))]; if(Math.abs(S.plat)>2){ U.dot(g,sc[0],sc[1],3.5,C.amber); U.line(g,cx,cy,sc[0],sc[1],'rgba(240,180,64,.5)',1,[2,3]); }
    /* labels at the front of each circle */
    let best=null; gcp.forEach(q=>{ const p=f(q[0],q[1]); if(p[2]&&(!best||p[3]>best[3])) best=p; }); if(best) U.pill(g,L(t2('great circle','storsirkel')),best[0],best[1]+16,{al:'center',col:C.mag,size:11.5,a:seg(a,.4,.8)});
    let bs=null; scp.forEach(q=>{ const p=f(q[0],q[1]); if(p[2]&&(!bs||p[3]>bs[3])) bs=p; }); if(bs) U.pill(g,L(t2('small circle','småsirkel'))+' · '+fLat(S.plat),bs[0],bs[1]-16,{al:'center',col:C.amber,size:11.5,a:seg(a,.6,1)}); },
  chip:S=>[[t2('Great circle radius','Storsirkelens radius'),'6371 km'],[t2('Small circle radius','Småsirkelens radius'),nf(6371*Math.cos(S.plat*D2R),0)+' km'],[t2('Its length','Lengden'),nf(21600*Math.cos(S.plat*D2R),0)+' NM']]},

 /* 1.4 rhumb line */
 {k:'rhumb',t:t2('Great circle or rhumb line','Storsirkel eller loksodrom'),
  d:t2('The <em>great circle</em> is the shortest route, but its true track changes all the way because the meridians it crosses converge. A <em>rhumb line</em> crosses every meridian at the same angle, so you can fly one constant track, but it is longer. The great circle always lies on the pole side of the rhumb line.',
       '<em>Storsirkelen</em> er den korteste ruten, men den rettvisende tracken endrer seg hele veien fordi meridianene den krysser møtes mot polen. En <em>loksodrom</em> krysser hver meridian med samme vinkel, så du kan fly én fast track, men den er lengre. Storsirkelen ligger alltid på polsiden av loksodromen.'),
  fx:t2('Same along the equator and along a meridian · biggest difference on long east–west routes at high latitude','Like langs ekvator og langs en meridian · størst forskjell på lange øst–vest-ruter på høy bredde'),
  look:t2('Blue: the great circle with its true track at start, middle and end. Amber dashed: the rhumb line with one constant track.','Blått: storsirkelen med rettvisende track ved start, midt og slutt. Gul stiplet: loksodromen med én fast track.'),
  seg:[{k:'route',label:t2('Route','Rute'),items:[['jfk',t2('Oslo–New York','Oslo–New York')],['nrt',t2('Oslo–Tokyo','Oslo–Tokyo')],['anc',t2('Tromsø–Anchorage','Tromsø–Anchorage')],['eq',t2('Along the equator','Langs ekvator')]]}],
  rt(S){ return {jfk:['osl','jfk'],nrt:['osl','nrt'],anc:['tos','anc'],eq:['eqa','eqb']}[S.route]||['osl','jfk']; },
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H,50); const [ka,kb]=this.rt(S), A=CITY[ka], B=CITY[kb], ph=X.ph, a=X.a;
    const gcp=G.gcPoints(A[0],A[1],B[0],B[1],120), mid=gcp[60]; const hd=G.gcDist(A[0],A[1],B[0],B[1])/2/3440.065; const R=Math.min(Math.min(W,H*1.25)*(ph?.42:.4)/Math.sin(Math.min(hd,1.3)),H*1.6), cx=W*.5, cy=H*.5+R*.0;
    const lat0=clamp(mid[0]*.85,-60,70), lon0=mid[1];
    const f=E.ortho(g,cx,cy,R,lat0,lon0); E.graticule(g,f,{step:15,col:'rgba(230,240,248,.14)'});
    const rl=G.rhumbPoints(A[0],A[1],B[0],B[1],160); const ka2=seg(a,.1,.6), kb2=seg(a,.4,.9);
    E.path(g,f,rl.slice(0,Math.max(2,Math.round(160*kb2))),C.amber,2.6,[7,5]);
    E.path(g,f,gcp.slice(0,Math.max(2,Math.round(120*ka2))),C.mag,3.2);
    /* track arrows along the great circle, with the local true track */
    if(a>.6){ [0,60,114].forEach(i=>{ const p=gcp[i], q=gcp[Math.min(i+6,120)], tr=G.gcTrack(p[0],p[1],B[0],B[1]); const s=f(p[0],p[1]), d=dirAlong(f,p[0],p[1],q[0],q[1]); if(!s[2]) return;
      U.arrow(g,s[0],s[1],s[0]+d[0]*34,s[1]+d[1]*34,C.mag,{lw:2.4,head:9,a:seg(a,.6,1)});
      const nd=northDir(f,p[0],p[1]); U.line(g,s[0],s[1],s[0]+nd[0]*30,s[1]+nd[1]*30,'rgba(244,247,249,.7)',1.2,[2,3],seg(a,.6,1));
      U.pill(g,d3(i===114?G.gcFinal(A[0],A[1],B[0],B[1]):tr)+'°'+T(),s[0]-d[1]*22+d[0]*14,s[1]+d[0]*22+d[1]*14,{al:'center',col:C.mag,size:11,mono:true,a:seg(a,.65,1)}); });
      const rr=G.rhumb(A[0],A[1],B[0],B[1]), rm=rl[80], s=f(rm[0],rm[1]); if(s[2]) U.pill(g,L(t2('rhumb ','loksodrom '))+d3(rr.trk)+'°'+T()+' '+L(t2('all the way','hele veien')),s[0],s[1]+30,{al:'center',col:C.amber,size:11,mono:true,a:seg(a,.7,1),fit:W}); }
    const pa=f(A[0],A[1]), pb=f(B[0],B[1]); if(pa[2]) place(g,pa[0],pa[1],L(A[2]),C.white,{fit:W}); if(pb[2]) place(g,pb[0],pb[1],L(B[2]),C.white,{fit:W}); },
  chip(S){ const [ka,kb]=this.rt(S), A=CITY[ka], B=CITY[kb], r=G.route(A[0],A[1],B[0],B[1]);
    return [[t2('Great circle','Storsirkel'),nf(r.gc,0)+' NM'],[t2('Rhumb line','Loksodrom'),nf(r.rl,0)+' NM'],[t2('Saved','Spart'),nf(r.rl-r.gc,0)+' NM'],[t2('GC track','GC-track'),d3(r.ini)+'° → '+d3(r.fin)+'°'],[t2('Rhumb track','Loksodrom-track'),d3(r.rlTrk)+'°']]; }},

 /* 1.5 the nautical mile */
 {k:'nm',t:t2('The nautical mile','Nautisk mil'),
  d:t2('One <em>nautical mile</em> is one minute of arc along a great circle, so along a meridian every degree of latitude is <em>60 NM</em>. A change of latitude converts straight into distance: subtract the latitudes (same hemisphere) or add them (opposite hemispheres) and multiply by 60.',
       'Én <em>nautisk mil</em> er ett bueminutt langs en storsirkel, så langs en meridian er hver breddegrad <em>60 NM</em>. En endring i bredde blir direkte til distanse: trekk breddene fra hverandre (samme halvkule) eller legg dem sammen (hver sin halvkule) og gang med 60.'),
  fx:t2('1 NM = 1′ = 1852 m · 1° = 60 NM · distance = Δlat (′)','1 NM = 1′ = 1852 m · 1° = 60 NM · distanse = Δbredde (′)'),
  look:t2('A slice through the Earth along a meridian. The green arc is the distance; the angle at the centre is the change of latitude.','Et snitt gjennom jorden langs en meridian. Den grønne buen er distansen; vinkelen i sentrum er endringen i bredde.'),
  ctl:[{k:'la1',label:t2('From latitude','Fra bredde'),min:-80,max:80,step:1,f:v=>fLat(v)},{k:'la2',label:t2('To latitude','Til bredde'),min:-80,max:80,step:1,f:v=>fLat(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, R=Math.min(W*(ph?.36:.24),H*.36), cx=W*(ph?.44:.3), cy=H*.52, a=X.a;
    /* the slice */
    const gr=g.createRadialGradient(cx-R*.3,cy-R*.3,R*.1,cx,cy,R); gr.addColorStop(0,'#2b4a63'); gr.addColorStop(1,'#13283a'); g.fillStyle=gr; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill();
    g.strokeStyle='rgba(200,220,235,.45)'; g.lineWidth=1.2; g.stroke();
    U.line(g,cx-R*1.08,cy,cx+R*1.12,cy,'rgba(240,180,64,.6)',1.2,[5,4]); U.txt(g,L(t2('equator','ekvator')),cx+R*1.14,cy+4,{col:C.amber,size:11});
    U.line(g,cx,cy-R*1.1,cx,cy+R*1.1,'rgba(244,247,249,.35)',1,[3,4]); U.txt(g,'N',cx,cy-R*1.14,{al:'center',col:C.white,size:12,w:700}); U.txt(g,'S',cx,cy+R*1.2,{al:'center',col:C.dim,size:12,w:700});
    const pt=la=>[cx+R*Math.cos(la*D2R),cy-R*Math.sin(la*D2R)];
    const A=pt(S.la1), B=pt(S.la2), k=seg(a,.2,.8);
    U.line(g,cx,cy,A[0],A[1],C.white,1.4); U.line(g,cx,cy,B[0],B[1],C.white,1.4);
    const a1=-S.la1*D2R, a2=-(S.la1+(S.la2-S.la1)*k)*D2R; g.save(); g.strokeStyle=C.green; g.lineWidth=5; g.lineCap='round'; g.beginPath(); g.arc(cx,cy,R,Math.min(a1,a2),Math.max(a1,a2)); g.stroke();
    g.strokeStyle=C.amber; g.lineWidth=1.6; g.beginPath(); g.arc(cx,cy,R*.24,Math.min(a1,a2),Math.max(a1,a2)); g.stroke(); g.restore();
    U.dot(g,A[0],A[1],4.5,C.white); U.dot(g,B[0],B[1],4.5,C.white); U.dot(g,cx,cy,3,C.white);
    const dl=Math.abs(S.la2-S.la1), am=-(S.la1+S.la2)/2*D2R;
    U.txt(g,'Δlat '+nf(dl,0)+'°',cx+Math.cos(am)*R*.3+6,cy+Math.sin(am)*R*.3+4,{col:C.amber,size:12,mono:true,halo:true,a:k});
    U.pill(g,nf(dl*60,0)+' NM',cx+Math.cos(am)*R*1.06+(Math.cos(am)>=0?8:-8),cy+Math.sin(am)*R*1.06,{al:Math.cos(am)>=0?'left':'right',col:C.green,size:13,mono:true,a:k,fit:W});
    U.pill(g,fLat(S.la1),A[0]-10,A[1],{al:'right',col:C.white,size:11,mono:true}); U.pill(g,fLat(S.la2),B[0]-10,B[1],{al:'right',col:C.white,size:11,mono:true});
    /* zoom: one minute of arc */
    if(!ph){ const zx=W*.76, zy=H*.5, zr=Math.min(W*.2,H*.32); U.panel(g,zx-zr,zy-zr*.9,zr*2,zr*1.8,{r:10});
      U.txt(g,L(t2('Zoom in on the arc','Zoom inn på buen')),zx,zy-zr*.62,{al:'center',col:C.dim,size:11});
      const y0=zy+zr*.35; U.line(g,zx-zr*.7,y0,zx+zr*.7,y0,C.green,4); for(let i=0;i<=6;i++){ const x=zx-zr*.7+i*zr*1.4/6; U.line(g,x,y0-6,x,y0+6,C.green,1.4); }
      U.txt(g,"1′ "+L(t2('of arc','bue')),zx,y0-16,{al:'center',col:C.white,size:13,mono:true}); U.txt(g,'= 1 NM = 1852 m',zx,y0+26,{al:'center',col:C.green,size:13,mono:true});
      U.txt(g,'60′ = 1° = 60 NM',zx,zy-zr*.25,{al:'center',col:C.amber,size:13,mono:true}); } },
  chip:S=>{ const dl=Math.abs(S.la2-S.la1); return [[t2('Change of latitude','Endring i bredde'),nf(dl,0)+'° = '+nf(dl*60,0)+'′'],[t2('Distance','Distanse'),nf(dl*60,0)+' NM'],[t2('In km','I km'),nf(dl*60*1.852,0)+' km']]; }},

 /* 1.6 departure */
 {k:'dep',t:t2('Departure: east–west distance','Departure: avstand øst–vest'),
  d:t2('Meridians meet at the poles, so a degree of longitude is 60 NM only on the equator. Along a parallel the distance, called <em>departure</em>, shrinks with the cosine of the latitude: at 60° a degree of longitude is just 30 NM.',
       'Meridianene møtes ved polene, så én lengdegrad er 60 NM bare på ekvator. Langs en parallell blir distansen, kalt <em>departure</em>, mindre med cosinus til bredden: på 60° er én lengdegrad bare 30 NM.'),
  fx:t2('departure (NM) = Δlong (′) × cos(lat)','departure (NM) = Δlengde (′) × cos(bredde)'),
  look:t2('Two meridians the same Δlong apart: the amber arc on the equator and the blue arc on your parallel span the same longitude.','To meridianer med samme Δlengde imellom: den gule buen på ekvator og den blå buen på parallellen din spenner over samme lengde.'),
  ctl:[{k:'dplat',label:t2('Latitude of the parallel','Bredde på parallellen'),min:0,max:85,step:1,f:v=>fLat(v)},{k:'dlong',label:t2('Change of longitude','Endring i lengde'),min:5,max:90,step:1,f:v=>v+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H,50); const ph=X.ph, R=Math.min(W*(ph?.42:.32),H*.42), cx=W*.5, cy=H*.56, lat0=32, lon0=10, a=X.a;
    const f=E.ortho(g,cx,cy,R,lat0,lon0,{dim:.9}); E.graticule(g,f,{step:15,col:'rgba(230,240,248,.12)'});
    const l1=lon0-S.dlong/2, l2=lon0+S.dlong/2; E.path(g,f,mer(l1),C.green,2); E.path(g,f,mer(l2),C.green,2);
    const k1=seg(a,.1,.5), k2=seg(a,.45,.9);
    E.path(g,f,par(0,l1,l1+S.dlong*k1,.5),C.amber,4.5); E.path(g,f,par(S.dplat,l1,l1+S.dlong*k2,.5),C.blue,4.5);
    const q=f(0,lon0), p=f(S.dplat,lon0);
    U.pill(g,nf(S.dlong*60,0)+' NM',q[0],q[1]+18,{al:'center',col:C.amber,size:12,mono:true,a:k1});
    if(p[2]) U.pill(g,nf(G.departure(S.dlong,S.dplat),0)+' NM',p[0],p[1]-18,{al:'center',col:C.blue,size:12,mono:true,a:k2});
    const n=f(89.9,0); U.dot(g,n[0],n[1],3.5,C.white); U.txt(g,L(t2('pole: meridians meet','polen: meridianene møtes')),n[0]+8,n[1]-6,{col:C.white,size:11,halo:true,a:seg(a,.6,1)});
    const ml=f(S.dplat*.5+5,l2); if(ml[2]) U.pill(g,'Δlong '+nf(S.dlong,0)+'°',ml[0]+10,ml[1],{col:C.green,size:11,mono:true}); },
  chip:S=>[[t2('Δlong','Δlengde'),nf(S.dlong*60,0)+'′'],[t2('On the equator','På ekvator'),nf(S.dlong*60,0)+' NM'],['cos '+nf(S.dplat,0)+'°',nf(Math.cos(S.dplat*D2R),3)],[t2('Departure','Departure'),nf(G.departure(S.dlong,S.dplat),0)+' NM']]},

 /* 1.7 convergency */
 {k:'conv',t:t2('Convergency and conversion angle','Konvergens og konverteringsvinkel'),
  d:t2('<em>Convergency</em> is the angle between two meridians at a given latitude. A great circle cuts each meridian at a different angle, so its track changes by exactly the convergency between start and end. The <em>conversion angle</em>, half the convergency, is the angle between the great circle and the rhumb line at each end. Quick check: <em>at the midpoint</em> the great-circle track is the same as the rhumb-line track.',
       '<em>Konvergens</em> er vinkelen mellom to meridianer på en gitt bredde. En storsirkel krysser hver meridian med ulik vinkel, så tracken endrer seg med nøyaktig konvergensen mellom start og slutt. <em>Konverteringsvinkelen</em>, halve konvergensen, er vinkelen mellom storsirkelen og loksodromen i hver ende. Rask sjekk: <em>midt på ruten</em> er storsirkeltracken den samme som loksodromtracken.'),
  fx:t2('convergency ≈ Δlong × sin(mean lat) · conversion angle = ½ convergency','konvergens ≈ Δlengde × sin(middelbredde) · konverteringsvinkel = ½ konvergens'),
  look:t2('White: true north at A and B. Their difference is the convergency (amber). Blue: the great circle; dashed amber: the rhumb line along the parallel. Halfway, the great-circle track equals the rhumb track.','Hvitt: rettvisende nord ved A og B. Forskjellen er konvergensen (gul). Blått: storsirkelen; gul stiplet: loksodromen langs parallellen. Halvveis er storsirkeltracken lik loksodromtracken.'),
  ctl:[{k:'clat',label:t2('Latitude of A and B','Bredde for A og B'),min:5,max:80,step:1,f:v=>fLat(v)},{k:'cdl',label:t2('Change of longitude','Endring i lengde'),min:10,max:80,step:1,f:v=>v+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a, la=S.clat, dl=S.cdl;
    /* a zoomed-in Earth: the patch round the two points fills the view */
    const span=Math.max(dl*Math.cos(la*D2R),12)*D2R, R=Math.min(W*.36/Math.sin(Math.min(span/2,1.2)),H*5), cx=W*.5, lat0=la+Math.min(14,dl*.25);
    const yA=-R*(Math.cos(lat0*D2R)*Math.sin(la*D2R)-Math.sin(lat0*D2R)*Math.cos(la*D2R)*Math.cos(dl/2*D2R)), cy=H*.74-yA;
    const f=E.ortho(g,cx,cy,R,lat0,0,{dim:.62,glow:R<H*.8}); E.graticule(g,f,{step:5,col:'rgba(230,240,248,.13)'});
    const A=[la,-dl/2], B=[la,dl/2]; const pa=f(A[0],A[1]), pb=f(B[0],B[1]);
    E.path(g,f,mer(A[1],la-30,89.9,.5),'rgba(244,247,249,.55)',1.4); E.path(g,f,mer(B[1],la-30,89.9,.5),'rgba(244,247,249,.55)',1.4);
    E.path(g,f,par(la,A[1],B[1],.5),C.amber,2.4,[7,5],seg(a,.3,.7));
    const gcp=G.gcPoints(A[0],A[1],B[0],B[1],80); E.path(g,f,gcp.slice(0,Math.max(2,Math.round(80*seg(a,.1,.6)))),C.mag,3.4);
    const nA=northDir(f,A[0],A[1]), nB=northDir(f,B[0],B[1]), L0=Math.min(W,H)*.2;
    nArrow(g,pa[0],pa[1],nA,L0,C.white,'N'); nArrow(g,pb[0],pb[1],nB,L0,C.white,'N');
    /* A's north copied to B, and the angle between */
    const k=seg(a,.55,1); if(k>0){ nArrow(g,pb[0],pb[1],nA,L0*.9,'rgba(244,247,249,.45)','',{a:k,lw:1.4}); const b1=Math.atan2(nA[1],nA[0]), b2=Math.atan2(nB[1],nB[0]); g.save(); g.globalAlpha=k; g.strokeStyle=C.amber; g.lineWidth=2.2; g.beginPath(); g.arc(pb[0],pb[1],L0*.62,Math.min(b1,b2),Math.max(b1,b2)); g.stroke(); g.restore();
      const bm=(b1+b2)/2; U.pill(g,'γ '+nf(G.convergency(A[0],A[1],B[0],B[1]).exact,1)+'°',pb[0]+Math.cos(bm)*L0*.62+12,pb[1]+Math.sin(bm)*L0*.62-6,{col:C.amber,size:12,mono:true,a:k,fit:W}); }
    /* great-circle track arrows at A and B */
    const dA=dirAlong(f,gcp[0][0],gcp[0][1],gcp[3][0],gcp[3][1]), dB=dirAlong(f,gcp[77][0],gcp[77][1],gcp[80][0],gcp[80][1]); const r=G.route(A[0],A[1],B[0],B[1]);
    U.arrow(g,pa[0],pa[1],pa[0]+dA[0]*L0*.8,pa[1]+dA[1]*L0*.8,C.mag,{lw:2.6,head:10,a:seg(a,.4,.8)}); U.arrow(g,pb[0],pb[1],pb[0]+dB[0]*L0*.8,pb[1]+dB[1]*L0*.8,C.mag,{lw:2.6,head:10,a:seg(a,.4,.8)});
    U.pill(g,d3(r.ini)+'°'+T(),pa[0]+dA[0]*L0*.8,pa[1]+dA[1]*L0*.8+18,{al:'center',col:C.mag,size:11.5,mono:true,a:seg(a,.5,.9)});
    U.pill(g,d3(r.fin)+'°'+T(),pb[0]+dB[0]*L0*.8,pb[1]+dB[1]*L0*.8+18,{al:'center',col:C.mag,size:11.5,mono:true,a:seg(a,.5,.9)});
    place(g,pa[0],pa[1],'A',C.white,{dx:-22}); place(g,pb[0],pb[1],'B',C.white,{dx:10});
    const mp=f(la,0); U.pill(g,L(t2('rhumb 090°','loksodrom 090°'))+T(),mp[0],mp[1]+20,{al:'center',col:C.amber,size:11,mono:true,a:seg(a,.5,.9)});
    /* the midpoint check: halfway along, the great circle runs at the rhumb-line track */
    const km=seg(a,.75,1); if(km>0){ const pm=f(gcp[40][0],gcp[40][1]), dM=dirAlong(f,gcp[38][0],gcp[38][1],gcp[42][0],gcp[42][1]), mt=G.gcTrack(gcp[40][0],gcp[40][1],B[0],B[1]);
      U.arrow(g,pm[0]-dM[0]*L0*.35,pm[1]-dM[1]*L0*.35,pm[0]+dM[0]*L0*.45,pm[1]+dM[1]*L0*.45,C.mag,{lw:2.2,head:9,a:km});
      U.pill(g,L(t2('midpoint ','midtpunkt '))+d3(mt)+'°'+T()+L(t2(' = rhumb',' = loksodrom')),pm[0],pm[1]-18,{al:'center',col:C.mag,size:11,mono:true,a:km,fit:W}); } },
  chip:S=>{ const c=G.convergency(S.clat,-S.cdl/2,S.clat,S.cdl/2); return [[t2('Convergency (exact)','Konvergens (eksakt)'),nf(c.exact,1)+'°'],[t2('Δlong × sin lat','Δlengde × sin bredde'),nf(c.approx,1)+'°'],[t2('Conversion angle','Konverteringsvinkel'),nf(c.approx/2,1)+'°'],[t2('GC track at midpoint','GC-track på midten'),d3(G.route(S.clat,-S.cdl/2,S.clat,S.cdl/2).rlTrk)+'°']]; }}
 ]};

/* =====================================================================================
   CHAPTER 2 · DIRECTION
   ===================================================================================== */
const ch2={k:'dir',t:t2('Direction','Retning'),d:t2('True, magnetic and compass north, and the Earth’s magnetic field.','Rettvisende, magnetisk og kompassnord, og jordens magnetfelt.'),
 S:{brg:60,varE:-6,thdg:100,dev:2,mlat:55,cmode:'turn',chdg:90},
 steps:[
 {k:'true',t:t2('Direction from true north','Retning fra rettvisende nord'),
  d:t2('Directions are angles measured <em>clockwise from north</em>, written with three figures from 001° to 360°. <em>True north</em> is the direction of the geographic North Pole along the meridian you are on. Drag the line.',
       'Retninger er vinkler målt <em>med klokka fra nord</em>, skrevet med tre sifre fra 001° til 360°. <em>Rettvisende nord</em> er retningen mot den geografiske nordpolen langs meridianen du er på. Dra linjen.'),
  fx:t2('north 360 (or 000) · east 090 · south 180 · west 270','nord 360 (eller 000) · øst 090 · sør 180 · vest 270'),
  look:t2('The angle from true north (white) round to the direction (blue), clockwise.','Vinkelen fra rettvisende nord (hvit) rundt til retningen (blå), med klokka.'),
  ctl:[{k:'brg',label:t2('Direction','Retning'),min:1,max:360,step:1,f:v=>d3(v)+'°'+T()}],
  geo(W,H,ph){ const R=Math.min(W*(ph?.42:.3),H*.4); return {cx:ph?W*.5:W*.42,cy:H*.52,R}; },
  drag(S,x,y,X){ const v=this.geo(X.W,X.H,X.ph); S.brg=Math.round(U.norm(Math.atan2(x-v.cx,v.cy-y)*R2D))||360; },
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const v=this.geo(W,H,X.ph), {cx,cy,R}=v, a=X.a;
    U.dot(g,cx,cy,R,'rgba(6,10,14,.55)','rgba(214,226,236,.4)',1.2); U.rose(g,cx,cy,R,0,{no:no()});
    U.arrow(g,cx,cy,cx,cy-R*1.12,C.white,{lw:2,head:10}); U.txt(g,L(t2('True north','Rettvisende nord')),cx+8,cy-R*1.1,{col:C.white,size:12,w:700,halo:true});
    const b=S.brg*seg(a,0,.8); U.arcB(g,cx,cy,R*.38,0,b<180?b:Math.min(b,359.9),C.amber,2.2);
    if(b>=180){ U.arcB(g,cx,cy,R*.38,0,180,C.amber,2.2); U.arcB(g,cx,cy,R*.38,180,b,C.amber,2.2); }
    const ex=cx+Math.sin(b*D2R)*R*.98, ey=cy-Math.cos(b*D2R)*R*.98; U.arrow(g,cx,cy,ex,ey,C.blue,{lw:3,head:12});
    U.plane(g,cx,cy,b,16,C.white);
    U.pill(g,d3(S.brg)+'°'+T(),cx+Math.sin(b/2*D2R)*R*.55,cy-Math.cos(b/2*D2R)*R*.55,{al:'center',col:C.amber,size:13,mono:true});
    if(!X.ph){ const x0=W*.76; [['N','360°'],[no()?'Ø':'E','090°'],['S','180°'],[no()?'V':'W','270°'],['NE','045°'],['SW','225°']].forEach(([k,vv],i)=>{ U.txt(g,k,x0,H*.28+i*30*U.fs,{col:C.dim,size:13,w:700}); U.txt(g,vv,x0+46,H*.28+i*30*U.fs,{col:C.white,size:13,mono:true}); }); } },
  chip:S=>[[t2('Direction','Retning'),d3(S.brg)+'°'+T()],[t2('Reciprocal','Motsatt'),d3(S.brg+180)+'°'+T()]]},

 {k:'var',t:t2('Variation: true to magnetic','Misvisning: rettvisende til magnetisk'),
  d:t2('A compass points to <em>magnetic north</em>, not true north. The angle between them is <em>variation</em>, east or west, and it changes with position: lines of equal variation are <em>isogonals</em>, and the line of zero variation is the <em>agonic line</em>. Variation east, magnetic least; variation west, magnetic best.',
       'Et kompass peker mot <em>magnetisk nord</em>, ikke rettvisende nord. Vinkelen mellom dem er <em>misvisning</em>, østlig eller vestlig, og den endrer seg med posisjonen: linjer med lik misvisning er <em>isogoner</em>, og linjen med null misvisning er <em>agonen</em>. Østlig misvisning, magnetisk minst; vestlig misvisning, magnetisk størst.'),
  fx:t2('magnetic = true − variation east (+ variation west)','magnetisk = rettvisende − østlig misvisning (+ vestlig misvisning)'),
  look:t2('White: true north. Violet: magnetic north. The aircraft’s heading measured from each gives the true and the magnetic heading.','Hvitt: rettvisende nord. Fiolett: magnetisk nord. Flyets kurs målt fra hver av dem gir rettvisende og magnetisk kurs.'),
  ctl:[{k:'varE',label:t2('Variation','Misvisning'),min:-20,max:20,step:1,f:v=>varTx(v)},{k:'thdg',label:t2('True heading','Rettvisende kurs'),min:1,max:360,step:1,f:v=>d3(v)+'°'+T()}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph;
    /* isogonals across a plan */
    g.save(); for(let i=-3;i<=3;i++){ const x0=W*.5+i*W*.16; g.strokeStyle=i===0?'rgba(185,163,242,.55)':'rgba(185,163,242,.2)'; g.lineWidth=i===0?1.8:1; g.setLineDash(i===0?[]:[5,6]); g.beginPath();
      for(let y=0;y<=H;y+=8){ const x=x0+Math.sin(y/H*2.2+i*.4)*W*.04; y?g.lineTo(x,y):g.moveTo(x,y); } g.stroke();
      const lb=i===0?L(t2('agonic 0°','agon 0°')):(Math.abs(i*4)+'° '+(i<0?(no()?'Ø':'E'):(no()?'V':'W'))); U.txt(g,lb,x0+Math.sin(.15*2.2+i*.4)*W*.04+4,H*.08,{col:'rgba(185,163,242,.8)',size:10.5,mono:true}); } g.restore();
    U.txt(g,L(t2('isogonals','isogoner')),10,H-12,{col:'rgba(185,163,242,.8)',size:11});
    const cx=clamp(W*.5-S.varE/4*W*.16,W*.15,W*.85), cy=H*.56, R=Math.min(W,H)*(ph?.36:.34);
    const tn=[0,-1], mn=[Math.sin(S.varE*D2R),-Math.cos(S.varE*D2R)];
    nArrow(g,cx,cy,tn,R,C.white,L(t2('TN','RN')));
    nArrow(g,cx,cy,mn,R*.92,C.violet,'MN',{a:seg(a,.2,.6)});
    if(Math.abs(S.varE)>=1) { U.arcB(g,cx,cy,R*.6,0,S.varE,C.violet,2); U.pill(g,varTx(S.varE),cx+Math.sin(S.varE/2*D2R)*R*.6+(S.varE>0?8:-8),cy-Math.cos(S.varE/2*D2R)*R*.6-12,{al:S.varE>0?'left':'right',col:C.violet,size:11.5,mono:true}); }
    const h=S.thdg; U.line(g,cx,cy,cx+Math.sin(h*D2R)*R*1.1,cy-Math.cos(h*D2R)*R*1.1,'rgba(127,198,238,.8)',2,[6,4]);
    U.plane(g,cx,cy,h,15,C.white);
    const k=seg(a,.4,1); if(k>0){ U.arcB(g,cx,cy,R*.3,0,h,'rgba(244,247,249,.6)',1.4); U.arcB(g,cx,cy,R*.42,S.varE,h,'rgba(185,163,242,.75)',1.4); }
    note(g,W,H,[{s:L(t2('True heading     ','Rettvisende kurs '))+d3(h)+'°'+T()},{s:L(t2('Variation        ','Misvisning       '))+(S.varE>0?'− ':'+ ')+nf(Math.abs(S.varE),0)+'° '+(S.varE>=0?(no()?'Ø':'E'):(no()?'V':'W')),col:C.violet},{s:L(t2('Magnetic heading ','Magnetisk kurs   '))+d3(G.toMag(h,S.varE))+'°M',col:C.white,w:600}],{right:true}); },
  chip:S=>[[t2('True','Rettvisende'),d3(S.thdg)+'°'+T()],[t2('Variation','Misvisning'),varTx(S.varE)],[t2('Magnetic','Magnetisk'),d3(G.toMag(S.thdg,S.varE))+'°M']]},

 {k:'dev',t:t2('Deviation: magnetic to compass','Deviasjon: magnetisk til kompass'),
  d:t2('The aircraft’s own metal and electrics bend the compass needle a little more: <em>deviation</em>. It depends on the aircraft and its heading, and is listed on the compass deviation card. Work the chain in order: True, Variation, Magnetic, Deviation, Compass.',
       'Flyets eget metall og elektriske anlegg bøyer kompassnålen litt til: <em>deviasjon</em>. Den avhenger av flyet og kursen, og står på deviasjonskortet ved kompasset. Regn kjeden i rekkefølge: Rettvisende, Misvisning, Magnetisk, Deviasjon, Kompass.'),
  fx:t2('T ∓ var = M ∓ dev = C   (east subtract, west add)','R ∓ misv = M ∓ dev = K   (østlig trekk fra, vestlig legg til)'),
  look:t2('Three norths at the aircraft: true (white), magnetic (violet) and compass (amber), and the chain worked out below.','Tre nord ved flyet: rettvisende (hvit), magnetisk (fiolett) og kompass (gul), og kjeden regnet ut under.'),
  ctl:[{k:'thdg',label:t2('True heading','Rettvisende kurs'),min:1,max:360,step:1,f:v=>d3(v)+'°'+T()},{k:'varE',label:t2('Variation','Misvisning'),min:-20,max:20,step:1,f:v=>varTx(v)},{k:'dev',label:t2('Deviation','Deviasjon'),min:-6,max:6,step:1,f:v=>varTx(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const a=X.a, ph=X.ph; const cx=W*.5, cy=H*(ph?.5:.56), R=Math.min(W,H)*.4;
    const v=S.varE, d=S.dev, sc=3; // angles drawn ×3 so small values can be seen
    const tn=[0,-1], mn=[Math.sin(v*sc*D2R),-Math.cos(v*sc*D2R)], cn=[Math.sin((v+d)*sc*D2R),-Math.cos((v+d)*sc*D2R)];
    nArrow(g,cx,cy,tn,R,C.white,L(t2('T','R'))); nArrow(g,cx,cy,mn,R*.95,C.violet,'M',{a:seg(a,.2,.5)}); nArrow(g,cx,cy,cn,R*.9,C.amber,L(t2('C','K')),{a:seg(a,.4,.7)});
    U.txt(g,L(t2('angles drawn 3 × larger','vinkler vist 3 × større')),cx,cy+36,{al:'center',col:C.dim,size:10.5});
    U.plane(g,cx,cy,S.thdg,14,C.white);
    /* the chain */
    const m=G.toMag(S.thdg,v), c=G.toCompass(m,d); const items=[[L(t2('True','Rettv.')),d3(S.thdg)+'°',C.white],[L(t2('Var','Misv.')),varTx(v),C.violet],['Mag',d3(m)+'°',C.violet],['Dev',varTx(d),C.amber],[L(t2('Compass','Kompass')),d3(c)+'°',C.amber]];
    const bw=Math.min(W-20,560), x0=(W-bw)/2, y0=H-(ph?92:70)*U.fs, cw=bw/5; U.panel(g,x0,y0,bw,(ph?78:58)*U.fs,{r:8});
    items.forEach(([k,vv,col],i)=>{ const x=x0+cw*i+cw/2, kk=seg(a,i*.15,i*.15+.3); U.txt(g,k,x,y0+20*U.fs,{al:'center',col:C.dim,size:11,a:kk}); U.txt(g,vv,x,y0+42*U.fs,{al:'center',col,size:ph?13:15,mono:true,w:600,a:kk}); if(i<4) U.txt(g,'→',x0+cw*(i+1),y0+34*U.fs,{al:'center',col:C.dim,size:12,a:kk}); }); },
  chip:S=>{ const m=G.toMag(S.thdg,S.varE); return [[t2('Magnetic','Magnetisk'),d3(m)+'°M'],[t2('Compass','Kompass'),d3(G.toCompass(m,S.dev))+'°C']]; }},

 {k:'field',t:t2("The Earth's magnetic field",'Jordens magnetfelt'),
  d:t2('The field lines leave the Earth near the south magnetic pole and re-enter near the north magnetic pole, which is not at the geographic pole. A free needle lines up with them: horizontal at the magnetic equator, dipping steeply near the poles. Only the <em>horizontal component</em> turns a compass, and it fades towards the magnetic poles, where the compass becomes sluggish and unreliable.',
       'Feltlinjene går ut av jorden nær den sørlige magnetiske polen og inn igjen nær den nordlige magnetiske polen, som ikke ligger ved den geografiske polen. En fritt opphengt nål legger seg langs dem: vannrett ved den magnetiske ekvator, med bratt inklinasjon nær polene. Bare den <em>horisontale komponenten</em> dreier et kompass, og den blir svakere mot de magnetiske polene, der kompasset blir tregt og upålitelig.'),
  fx:t2('tan(dip) = 2 × tan(magnetic latitude) · horizontal strength ∝ cos(magnetic latitude)','tan(inklinasjon) = 2 × tan(magnetisk bredde) · horisontal styrke ∝ cos(magnetisk bredde)'),
  look:t2('A slice through the Earth with the field lines. The needle at your magnetic latitude, and its horizontal (blue) and vertical (amber) parts.','Et snitt gjennom jorden med feltlinjene. Nålen på din magnetiske bredde, og den horisontale (blå) og vertikale (gule) delen.'),
  ctl:[{k:'mlat',label:t2('Magnetic latitude','Magnetisk bredde'),min:0,max:88,step:1,f:v=>v+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a, R=Math.min(W*(ph?.24:.2),H*.27), cx=W*(ph?.5:.38), cy=H*.52, tilt=10*D2R;
    /* field lines of a dipole whose axis is tilted 10° */
    g.save(); g.translate(cx,cy); g.rotate(-tilt);
    for(const Lr of [1.35,1.8,2.5,3.6]) for(const side of [-1,1]){ g.beginPath(); let first=true; for(let t=-80;t<=80;t+=2){ const lam=t*D2R, r=Lr*Math.cos(lam)**2; if(r<1) { first=true; continue; } const x=side*r*Math.cos(lam)*R, y=-r*Math.sin(lam)*R; first?g.moveTo(x,y):g.lineTo(x,y); first=false; }
      g.strokeStyle='rgba(127,178,229,'+(.5-(Lr-1.35)*.1)+')'; g.lineWidth=1.3; g.globalAlpha=seg(a,.1,.6); g.stroke(); }
    g.globalAlpha=1;
    U.line(g,0,-R*1.6,0,R*1.6,'rgba(185,163,242,.7)',1.4,[5,4]); U.txt(g,L(t2('magnetic axis','magnetisk akse')),4,-R*1.62,{col:C.violet,size:10.5});
    g.restore();
    const f=E.ortho(g,cx,cy,R,0,10,{glow:false}); void f;
    U.line(g,cx,cy-R*1.5,cx,cy+R*1.5,'rgba(244,247,249,.4)',1,[2,4]); U.txt(g,L(t2('true N','rettv. N')),cx+4,cy-R*1.52,{col:C.white,size:10.5});
    /* the needle on the surface at magnetic latitude mlat (right-hand side of the slice) */
    const lam=S.mlat*D2R, ang=-tilt+lam, px=cx+Math.cos(ang)*R*1.02, py=cy-Math.sin(ang)*R*1.02;
    const dip=Math.atan(2*Math.tan(lam)); // below the local horizontal
    const hx=-Math.sin(ang), hy=-Math.cos(ang); // local "north" along the surface towards the magnetic north pole
    const nx=hx*Math.cos(dip)+Math.cos(ang)*-Math.sin(dip), ny=hy*Math.cos(dip)+(Math.sin(ang))*Math.sin(dip);
    const Ln=R*.7; U.line(g,px-nx*Ln*.5,py-ny*Ln*.5,px+nx*Ln*.5,py+ny*Ln*.5,C.white,3); U.dot(g,px+nx*Ln*.5,py+ny*Ln*.5,4,C.red); U.dot(g,px,py,3,C.white);
    const Hl=Ln*Math.cos(dip)*.9, Zl=Ln*Math.sin(dip)*.9;
    U.arrow(g,px,py,px+hx*Hl,py+hy*Hl,C.blue,{lw:2.4,head:8,a:seg(a,.5,.9)}); U.arrow(g,px,py,px-Math.cos(ang)*Zl,py+Math.sin(ang)*Zl,C.amber,{lw:2.4,head:8,a:seg(a,.5,.9)});
    U.pill(g,L(t2('dip ','inkl. '))+nf(dip*R2D,0)+'°',px+12,py+16,{col:C.white,size:11.5,mono:true,fit:W});
    /* strength bar */
    const bx=ph?W*.1:W*.74, by=ph?H*.86:H*.3, bw=ph?W*.8:W*.2, k=Math.cos(lam);
    U.txt(g,L(t2('Horizontal part, % of the equator','Horisontal del, % av ekvator')),bx,by-10,{col:C.dim,size:11}); U.rr(g,bx,by,bw,12,3); g.fillStyle='rgba(255,255,255,.08)'; g.fill(); U.rr(g,bx,by,bw*k,12,3); g.fillStyle=k<.25?C.red:C.blue; g.fill();
    U.txt(g,nf(k*100,0)+' %',bx+bw,by+30,{al:'right',col:k<.25?C.red:C.white,size:13,mono:true});
    if(k<.25) U.txt(g,L(t2('compass unreliable','kompasset upålitelig')),bx,by+30,{col:C.red,size:11.5}); },
  chip:S=>{ const lam=S.mlat*D2R; return [[t2('Dip','Inklinasjon'),nf(Math.atan(2*Math.tan(lam))*R2D,0)+'°'],[t2('Horizontal part','Horisontal del'),nf(Math.cos(lam)*100,0)+' %']]; }},

 {k:'cerr',t:t2('Compass turning and acceleration errors','Svinge- og akselerasjonsfeil på kompasset'),
  d:t2('Because the needle is pulled down by <em>dip</em>, the magnet hangs off-centre, and in a turn or a speed change it swings. In the northern hemisphere: turning through <em>north</em> the compass lags, through <em>south</em> it leads (roll out early towards north, late towards south). Accelerating on an <em>east or west</em> heading shows a false turn towards north; decelerating, towards south. No error on the headings in between in each case.',
       'Fordi nålen trekkes nedover av <em>inklinasjonen</em>, henger magneten skjevt, og i en sving eller en fartsendring svinger den. På den nordlige halvkule: svinger du gjennom <em>nord</em>, henger kompasset etter; gjennom <em>sør</em> ligger det foran (rett ut tidlig mot nord, sent mot sør). Akselererer du på <em>øst- eller vestkurs</em>, viser det en falsk sving mot nord; bremser du, mot sør. Feilen er null på kursene midt imellom i hvert tilfelle.'),
  fx:t2('turning: largest through N and S, none through E and W · acceleration: largest on E and W, none on N and S · reversed in the southern hemisphere','sving: størst gjennom N og S, ingen gjennom Ø og V · akselerasjon: størst på Ø og V, ingen på N og S · motsatt på sørlige halvkule'),
  look:t2('Left: the aircraft and its real heading (white). Right: what the direct-reading compass shows (amber). The difference is the error.','Venstre: flyet og den virkelige kursen (hvit). Høyre: hva magnetkompasset viser (gul). Forskjellen er feilen.'),
  seg:[{k:'cmode',rebuild:true,label:t2('What the aircraft does','Hva flyet gjør'),items:[['turn',t2('Turns right (rate 1)','Svinger til høyre (rate 1)')],['acc',t2('Accelerates','Akselererer')],['dec',t2('Decelerates','Bremser')]]}],
  ctl:[{k:'chdg',label:t2('Heading','Kurs'),min:0,max:359,step:1,f:v=>d3(v)+'°',when:S=>S.cmode!=='turn'}],
  err(S,h){ if(S.cmode==='turn') return -22*Math.cos(h*D2R); const sgn=S.cmode==='acc'?1:-1; return -14*Math.sin(h*D2R)*sgn; },
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const ph=X.ph; const h=S.cmode==='turn'?(red()?30:U.norm(X.tm*18)):S.chdg; const e=this.err(S,h), ind=U.norm(h+e);
    const cx=ph?W*.5:W*.3, cy=ph?H*.27:H*.5, R=Math.min(W*(ph?.3:.2),H*(ph?.2:.34));
    U.dot(g,cx,cy,R,'rgba(6,10,14,.55)','rgba(214,226,236,.35)',1.2); U.rose(g,cx,cy,R,0,{no:no()}); U.plane(g,cx,cy,h,R*.3,C.white);
    U.arrow(g,cx,cy,cx+Math.sin(h*D2R)*R*.9,cy-Math.cos(h*D2R)*R*.9,'rgba(244,247,249,.8)',{lw:2,head:9});
    U.arrow(g,cx,cy,cx+Math.sin(ind*D2R)*R*.8,cy-Math.cos(ind*D2R)*R*.8,C.amber,{lw:2.4,head:9,dash:[5,4]});
    U.txt(g,L(t2('real heading','virkelig kurs'))+' '+d3(h)+'°',cx,cy+R*1.25,{al:'center',col:C.white,size:12,mono:true});
    /* the direct-reading compass: a card window */
    const bx=ph?W*.1:W*.56, by=ph?H*.6:H*.36, bw=ph?W*.8:W*.38, bh=ph?H*.16:H*.22; U.panel(g,bx,by,bw,bh,{r:10,bg:'#0a0e12'});
    g.save(); U.rr(g,bx+6,by+6,bw-12,bh-12,6); g.clip(); const pxd=bw/70; for(let d=-40;d<=40;d++){ const v=U.norm(Math.round(ind)+d); const x=bx+bw/2+(d-(ind-Math.round(ind)))*pxd; const big=v%10===0; U.line(g,x,by+bh*.62,x,by+bh*.62-(big?bh*.22:bh*.11),'#e8e2cf',big?1.6:1); if(v%30===0){ const lb={0:'N',90:no()?'Ø':'E',180:'S',270:no()?'V':'W'}[v]||String(v/10); U.txt(g,lb,x,by+bh*.34,{al:'center',col:'#f1ead4',size:15,w:700}); } }
    g.restore(); U.line(g,bx+bw/2,by+4,bx+bw/2,by+bh-4,C.amber,2.4);
    U.txt(g,L(t2('compass reads','kompasset viser'))+' '+d3(ind)+'°',bx+bw/2,by+bh+20,{al:'center',col:C.amber,size:12.5,mono:true,w:600});
    const lab=Math.abs(e)<1?L(t2('no error here','ingen feil her')):(e<0?L(t2('reads ','viser ')):L(t2('reads ','viser ')))+nf(Math.abs(e),0)+'° '+(S.cmode==='turn'?(e<0?L(t2('behind: it lags','bak: henger etter')):L(t2('ahead: it leads','foran: ligger foran'))):(e<0?L(t2('less: false turn north','mindre: falsk sving mot nord')):L(t2('more: false turn ','mer: falsk sving '))+(S.cmode==='acc'?L(t2('north','mot nord')):L(t2('south','mot sør')))));
    U.pill(g,lab,bx+bw/2,by-16,{al:'center',col:Math.abs(e)<1?C.green:C.white,size:11.5}); },
  chip(S,X){ const h=S.cmode==='turn'?U.norm(X.tm*18):S.chdg, e=this.err(S,h); return [[t2('Real','Virkelig'),d3(h)+'°'],[t2('Compass','Kompass'),d3(h+e)+'°'],[t2('Error','Feil'),nf(Math.abs(e),0)+'°']]; }}
 ]};

/* =====================================================================================
   CHAPTER 3 · TIME
   ===================================================================================== */
const subsolarLon=utc=>U.norm((12-utc)*15+180)-180;
const ch3={k:'time',t:t2('Time','Tid'),d:t2('Arc and time, UTC and local time, the seasons, sunrise, sunset and twilight.','Bue og tid, UTC og lokal tid, årstidene, soloppgang, solnedgang og skumring.'),
 S:{utc:12,lon:10,day:172,lat:60,tlat:60,tday:80},
 steps:[
 {k:'arc',t:t2('Arc and time','Bue og tid'),
  d:t2('The Earth turns 360° in 24 hours, so <em>15° of longitude is one hour</em> and 1° is four minutes. Noon is where the Sun is overhead your meridian; places further east see it first. Move the UTC time and watch the noon meridian sweep west.',
       'Jorden dreier 360° på 24 timer, så <em>15° lengde er én time</em> og 1° er fire minutter. Middag er når sola står over meridianen din; steder lenger øst får den først. Endre UTC-tiden og se middagsmeridianen gli vestover.'),
  fx:t2('15° = 1 h · 1° = 4 min · 15′ = 1 min · 1′ = 4 s','15° = 1 t · 1° = 4 min · 15′ = 1 min · 1′ = 4 s'),
  look:t2('The Earth seen from above the North Pole with the Sun to the right. Violet: Greenwich. White dot: your longitude.','Jorden sett ovenfra nordpolen med sola til høyre. Fiolett: Greenwich. Hvit prikk: din lengde.'),
  ctl:[{k:'utc',label:t2('UTC','UTC'),min:0,max:24,step:.25,f:v=>hm(v)+' UTC'},{k:'lon',label:t2('Your longitude','Din lengde'),min:-180,max:180,step:1,f:v=>fLon(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H,60); const ph=X.ph, R=Math.min(W*(ph?.36:.28),H*.36), cx=W*(ph?.48:.44), cy=H*.52, a=X.a;
    const ls=subsolarLon(S.utc), lon0=ls-90;
    /* the Sun and its rays */
    const sx=Math.min(W-30,cx+R*2.1); const sg=g.createRadialGradient(sx,cy,4,sx,cy,60); sg.addColorStop(0,'rgba(255,236,180,1)'); sg.addColorStop(.25,'rgba(255,214,120,.7)'); sg.addColorStop(1,'rgba(255,214,120,0)'); g.fillStyle=sg; g.beginPath(); g.arc(sx,cy,60,0,7); g.fill();
    for(let i=-3;i<=3;i++) U.line(g,sx-34,cy+i*R*.28,cx+R*1.15,cy+i*R*.28,'rgba(255,214,120,.18)',1.2,[6,8]);
    const f=E.ortho(g,cx,cy,R,90,lon0,{sun:{lat:0,lon:ls}}); E.graticule(g,f,{step:15,col:'rgba(230,240,248,.14)'});
    E.path(g,f,mer(0,0,89.9),C.violet,2.4); const gq=f(62,0); U.pill(g,'Greenwich',gq[0],gq[1],{al:'center',col:C.violet,size:10.5});
    /* local time ring (fixed to the Sun) */
    [[0,'12'],[90,'18'],[180,'00'],[270,'06']].forEach(([ang,s])=>{ const th=-ang*D2R; const x=cx+Math.cos(th)*R*1.24, y=cy+Math.sin(th)*R*1.24; U.txt(g,s,x,y+4,{al:'center',col:ang===0?C.amber:C.dim,size:12,mono:true,w:600}); });
    U.txt(g,L(t2('local time','lokal tid')),cx-R*1.18,cy-R*1.0,{col:C.dim,size:10.5});
    /* observer */
    const op=f(35,S.lon); U.line(g,cx,cy,op[0],op[1],'rgba(244,247,249,.55)',1.2,[3,3]); U.dot(g,op[0],op[1],5,C.white,'#0b1116',1.5);
    const lmt=G.lmtFromUtc(S.utc,S.lon); U.pill(g,'LMT '+hm(lmt),op[0]+10,op[1],{col:C.white,size:11.5,mono:true,fit:W});
    /* rotation arrow */
    if(!red()){ g.save(); g.strokeStyle='rgba(127,198,238,.7)'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,R*1.32,Math.PI*.9,Math.PI*1.25); g.stroke(); g.restore(); const e=Math.PI*1.25; U.arrow(g,cx+Math.cos(e-.05)*R*1.32,cy+Math.sin(e-.05)*R*1.32,cx+Math.cos(e)*R*1.32,cy+Math.sin(e)*R*1.32,C.blue,{head:9}); } },
  chip:S=>{ const lmt=G.lmtFromUtc(S.utc,S.lon); return [['UTC',hm(S.utc)],[t2('Arc to time','Bue til tid'),(S.lon>=0?'+':'−')+mins(Math.abs(S.lon)*4)],['LMT',hm(lmt)]]; }},

 {k:'lmt',t:t2('UTC, local mean time and standard time','UTC, lokal middeltid og standardtid'),
  d:t2('<em>UTC</em> is the one clock aviation uses everywhere. <em>Local mean time</em> (LMT) is UTC corrected by your longitude: east is ahead, west is behind. Countries use a <em>standard time</em> for a whole zone instead (Norway UTC+1, summer UTC+2). At the <em>date line</em> near 180° the date changes by one day.',
       '<em>UTC</em> er den ene klokka luftfarten bruker overalt. <em>Lokal middeltid</em> (LMT) er UTC rettet for lengden din: øst er foran, vest er bak. Land bruker i stedet en <em>standardtid</em> for en hel sone (Norge UTC+1, sommer UTC+2). Ved <em>datolinjen</em> nær 180° endres datoen med én dag.'),
  fx:t2('LMT = UTC + longitude east (− longitude west), in time','LMT = UTC + østlig lengde (− vestlig lengde), i tid'),
  look:t2('A world map at the chosen UTC: night shaded, the Sun’s noon meridian in amber, 15° time zones and the date line in red.','Et verdenskart ved valgt UTC: natt skyggelagt, sola sin middagsmeridian i gult, soner på 15° og datolinjen i rødt.'),
  ctl:[{k:'utc',label:t2('UTC','UTC'),min:0,max:24,step:.25,f:v=>hm(v)+' UTC'},{k:'lon',label:t2('Your longitude','Din lengde'),min:-180,max:180,step:1,f:v=>fLon(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const mx=10, my=ph?44:40, mw=W-20, mh=Math.min(H-my-(ph?120:96),mw*.62), top=-1, laT=72, laB=-62;
    const inv=(x,y)=>[laT-(y/mh)*(laT-laB),-180+x/mw*360];
    const ls=subsolarLon(S.utc);
    E.chart(g,mx,my,mw,mh,inv,'eq|'+mw+'|'+mh,{sun:{lat:0,lon:ls},dim:.95});
    const X2=lo=>mx+(lo+180)/360*mw, Y2=la=>my+(laT-la)/(laT-laB)*mh; void top;
    g.save(); g.beginPath(); g.rect(mx,my,mw,mh); g.clip();
    for(let z=-12;z<=12;z++){ const x0=X2(z*15-7.5), x1=X2(z*15+7.5); if(z%2===0){ g.fillStyle='rgba(255,255,255,.045)'; g.fillRect(x0,my,x1-x0,mh); } }
    U.line(g,X2(ls),my,X2(ls),my+mh,C.amber,2,null,seg(a,.1,.5)); U.line(g,X2(0),my,X2(0),my+mh,C.violet,1.6);
    U.line(g,X2(180)-1,my,X2(180)-1,my+mh,C.red,1.6,[5,4]); U.line(g,X2(-180)+1,my,X2(-180)+1,my+mh,C.red,1.6,[5,4]);
    g.restore(); g.strokeStyle='rgba(255,255,255,.18)'; g.strokeRect(mx+.5,my+.5,mw-1,mh-1);
    for(let z=-12;z<=12;z+=ph?4:2){ if(X2(z*15)<mx+14||X2(z*15)>mx+mw-14) continue; U.txt(g,(z>0?'+':z<0?'−':'±')+Math.abs(z),X2(z*15),my-8,{al:'center',col:C.dim,size:10.5,mono:true}); }
    U.pill(g,L(t2('Sun overhead · 12 noon','Sola i sør · kl 12')),clamp(X2(ls),90,W-90),my+mh-14,{al:'center',col:C.amber,size:11,a:seg(a,.2,.6)});
    U.txt(g,L(t2('date line','datolinjen')),X2(180)-6,my+mh+14,{al:'right',col:C.red,size:10.5});
    /* observer */
    const ox=X2(S.lon), oy=Y2(55); U.line(g,ox,my,ox,my+mh,'rgba(244,247,249,.7)',1.2,[3,3]); U.dot(g,ox,oy,5,C.white,'#0b1116',1.5);
    const lmt=S.utc+S.lon/15, zone=Math.round(S.lon/15), zt=S.utc+zone, day=v=>v>=24?L(t2(' (next day)',' (neste dag)')):v<0?L(t2(' (previous day)',' (dagen før)')):'';
    const lines=[{s:'UTC   '+hm(S.utc),col:C.white},{s:'LMT   '+hm(lmt)+day(lmt),col:C.white},{s:L(t2('Zone  ','Sone  '))+hm(zt)+'  (UTC'+(zone>=0?'+':'−')+Math.abs(zone)+')'+day(zt),col:C.amber}];
    note(g,W,H,lines); },
  chip:S=>{ const lmt=S.utc+S.lon/15; return [['UTC',hm(S.utc)],['LMT',hm(lmt)],[t2('Difference','Forskjell'),(S.lon>=0?'+':'−')+mins(Math.abs(S.lon)*4)]]; }},

 {k:'season',t:t2('Seasons and the length of the day','Årstidene og lengden på dagen'),
  d:t2('Because the axis is tilted, the Sun’s <em>declination</em> swings between 23.4° N in June and 23.4° S in December. The longer part of your parallel lies in daylight in summer; beyond the polar circles (66.6°) the Sun can stay up, or down, all day. At the equinoxes day and night are equal everywhere.',
       'Fordi aksen heller, svinger solas <em>deklinasjon</em> mellom 23,4° N i juni og 23,4° S i desember. Om sommeren ligger den største delen av parallellen din i dagslys; nord for polarsirkelen (66,6°) kan sola bli stående over, eller under, horisonten hele døgnet. Ved jevndøgn er dag og natt like lange overalt.'),
  fx:t2('day length from cos H = −tan(lat) × tan(dec)  (sunrise: Sun’s upper edge on the horizon)','daglengde fra cos H = −tan(bredde) × tan(dekl)  (soloppgang: solas øvre kant i horisonten)'),
  look:t2('The Earth lit from the right on the chosen date. Your parallel: amber in daylight, dark at night. Right: the day length through the year.','Jorden belyst fra høyre på valgt dato. Parallellen din: gul i dagslys, mørk om natten. Til høyre: daglengden gjennom året.'),
  ctl:[{k:'day',label:t2('Date','Dato'),min:1,max:365,step:1,f:v=>dateOf(v)},{k:'lat',label:t2('Latitude','Bredde'),min:-80,max:80,step:1,f:v=>fLat(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); stars(g,W,H,50); const ph=X.ph, a=X.a, dec=G.sunDecl(S.day); const R=Math.min(W*(ph?.34:.2),H*(ph?.28:.32)), cx=ph?W*.5:W*.29, cy=ph?H*.32:H*.56, lon0=0;
    const sun={lat:dec,lon:lon0+90}; const f=E.ortho(g,cx,cy,R,18,lon0,{sun}); E.graticule(g,f,{step:30,col:'rgba(230,240,248,.12)'});
    E.path(g,f,par(66.56),'rgba(244,247,249,.35)',1,[3,4]); E.path(g,f,par(-66.56),'rgba(244,247,249,.35)',1,[3,4]);
    /* the parallel, day part amber */
    const pts=par(S.lat,-180,180,2); let on=false; g.save(); g.lineWidth=3.5; g.lineCap='round';
    for(let i=1;i<pts.length;i++){ const p0=f(...pts[i-1]), p1=f(...pts[i]); if(!p0[2]||!p1[2]) continue; const day=E.sunK(pts[i][0],pts[i][1],{lat:dec,lon:sun.lon})>0.55; g.strokeStyle=day?C.amber:'rgba(127,178,229,.55)'; g.beginPath(); g.moveTo(p0[0],p0[1]); g.lineTo(p1[0],p1[1]); g.stroke(); on=true; } g.restore(); void on;
    U.arrow(g,cx+R*1.5,cy,cx+R*1.15,cy,'#FFD98A',{lw:2,head:8}); U.txt(g,L(t2('Sun','Sola')),cx+R*1.5,cy-8,{al:'center',col:'#FFD98A',size:11});
    /* the year graph */
    const gx=ph?20:W*.58, gy=ph?H*.66:H*.18, gw=ph?W-40:W*.38, gh=ph?H*.26:H*.6; U.panel(g,gx-10,gy-24,gw+20,gh+52,{r:8});
    U.txt(g,L(t2('Hours of daylight at ','Timer dagslys på '))+fLat(S.lat),gx,gy-8,{col:C.dim,size:11});
    const X2=d=>gx+(d-1)/364*gw, Y2=h=>gy+gh-h/24*gh; [0,6,12,18,24].forEach(h=>{ U.line(g,gx,Y2(h),gx+gw,Y2(h),'rgba(255,255,255,.07)',1); U.txt(g,String(h),gx-4,Y2(h)+4,{al:'right',col:C.dim2,size:9.5,mono:true}); });
    g.save(); g.strokeStyle=C.amber; g.lineWidth=2.2; g.beginPath(); for(let d=1;d<=365;d+=2){ const h=G.hoursAbove(S.lat,G.sunDecl(d),-0.833), x=X2(d), y=Y2(h); d===1?g.moveTo(x,y):g.lineTo(x,y); } g.stroke(); g.restore();
    [[1,'J'],[91,'A'],[182,'J'],[274,'O']].forEach(([d,s])=>U.txt(g,s,X2(d),gy+gh+14,{al:'center',col:C.dim2,size:9.5,mono:true}));
    const hd=G.hoursAbove(S.lat,dec,-0.833); U.dot(g,X2(S.day),Y2(hd),5,C.white,'#0b1116',1.5); U.line(g,X2(S.day),gy,X2(S.day),gy+gh,'rgba(255,255,255,.25)',1,[3,3]); },
  chip:S=>{ const dec=G.sunDecl(S.day), st=G.sunTimes(S.lat,dec); return [[t2('Declination','Deklinasjon'),nf(Math.abs(dec),1)+'° '+(dec>=0?'N':'S')],[t2('Daylight','Dagslys'),st.polarDay?L(t2('24 h (midnight sun)','24 t (midnattssol)')):st.polarNight?L(t2('0 h (polar night)','0 t (mørketid)')):dur(st.day)],[t2('Sunrise / sunset LMT','Soloppgang / -nedgang LMT'),st.polarDay||st.polarNight?'–':hm(st.rise)+' / '+hm(st.set)]]; }},

 {k:'twi',t:t2('Twilight','Skumring'),
  d:t2('After sunset the sky stays light while the Sun is just below the horizon. <em>Civil twilight</em> lasts until the Sun’s centre is 6° below the horizon; nautical twilight ends at 12° and astronomical at 18°. The Sun sinks steeply at the equator and at a shallow slant far north, so twilight is short in the tropics and long at high latitude.',
       'Etter solnedgang er himmelen lys mens sola er like under horisonten. <em>Borgerlig skumring</em> varer til solas sentrum er 6° under horisonten; nautisk skumring slutter ved 12° og astronomisk ved 18°. Sola synker bratt ved ekvator og skrått langt nord, så skumringen er kort i tropene og lang på høy bredde.'),
  fx:t2('civil 6° · nautical 12° · astronomical 18° below the horizon','borgerlig 6° · nautisk 12° · astronomisk 18° under horisonten'),
  look:t2('The western horizon after sunset. The Sun’s path below it gets shallower at higher latitude, so it takes longer to reach 6°.','Horisonten i vest etter solnedgang. Solas bane under den blir slakere jo lenger nord du er, så det tar lengre tid å nå 6°.'),
  ctl:[{k:'tlat',label:t2('Latitude','Bredde'),min:0,max:72,step:1,f:v=>fLat(v)},{k:'tday',label:t2('Date','Dato'),min:1,max:365,step:1,f:v=>dateOf(v)}],
  draw(g,W,H,S,X){ const ph=X.ph, a=X.a; const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#0b1420'); sky.addColorStop(.45,'#1d2d44'); sky.addColorStop(.55,'#3b3346'); sky.addColorStop(.56,'#0e1418'); sky.addColorStop(1,'#080c10'); g.fillStyle=sky; g.fillRect(0,0,W,H);
    const hy=H*.42, x0=W*.12, x1=W*.92, dec=G.sunDecl(S.tday);
    const h0=G.hoursAbove(S.tlat,dec,-0.833), h6=G.hoursAbove(S.tlat,dec,-6), h12=G.hoursAbove(S.tlat,dec,-12), h18=G.hoursAbove(S.tlat,dec,-18);
    const civ=(h6-h0)/2*60, nau=(h12-h0)/2*60, ast=(h18-h0)/2*60; /* minutes after sunset */
    const minW=ph?150:200, pxMin=(x1-x0)/minW, dpx=(H*.48)/20; /* depth: 20° fills the lower part */
    U.line(g,0,hy,W,hy,'rgba(255,214,140,.7)',1.6); U.txt(g,L(t2('horizon (west)','horisont (vest)')),W-10,hy-8,{al:'right',col:'rgba(255,214,140,.9)',size:11});
    [[6,L(t2('civil','borgerlig')),C.amber],[12,L(t2('nautical','nautisk')),C.blue],[18,L(t2('astronomical','astronomisk')),C.violet]].forEach(([d,s,col])=>{ const y=hy+d*dpx; U.line(g,0,y,W,y,col,1,[5,5],.6); U.txt(g,'−'+d+'° '+s,10,y-5,{col,size:10.5,a:.9}); });
    /* the Sun's path: depth below horizon against minutes after sunset (from the day-length maths) */
    const depthAt=m=>{ /* invert: find depth whose twilight duration ≈ m */ let lo=0, hi=30; if(m<=0) return 0; for(let i=0;i<30;i++){ const md=(lo+hi)/2, t=(G.hoursAbove(S.tlat,dec,-md)-h0)/2*60; if(!(t<m)||t>=720) hi=md; else lo=md; } return (lo+hi)/2; };
    const pts=[]; for(let m=0;m<=minW;m+=3){ pts.push([x0+m*pxMin,hy+depthAt(m)*dpx]); }
    U.poly(g,pts.slice(0,Math.max(2,Math.round(pts.length*seg(a,0,.7)))),'rgba(255,214,140,.75)',2,[2,4]);
    const mm=red()?civ:(X.tm*12)%Math.min(minW,Math.max(30,isFinite(ast)?ast+10:minW)); const sy=hy+depthAt(mm)*dpx, sxx=x0+mm*pxMin;
    const sg=g.createRadialGradient(sxx,sy,2,sxx,sy,24); sg.addColorStop(0,'rgba(255,224,160,1)'); sg.addColorStop(1,'rgba(255,200,120,0)'); g.fillStyle=sg; g.beginPath(); g.arc(sxx,sy,24,0,7); g.fill();
    for(let m=0;m<=minW;m+=30){ U.txt(g,'+'+m,x0+m*pxMin,H-12,{al:'center',col:C.dim,size:10,mono:true}); } U.txt(g,L(t2('minutes after sunset','minutter etter solnedgang')),x1,H-28,{al:'right',col:C.dim,size:10.5});
    const mk=(m,col)=>{ if(!(m>0&&m<minW)) return; const x=x0+m*pxMin; U.line(g,x,hy,x,H-34,col,1.2,[3,3]); };
    mk(civ,C.amber); mk(nau,C.blue);
    U.dot(g,x0,hy,4,'#FFD98A'); U.txt(g,L(t2('sunset','solnedgang')),x0,hy-10,{al:'center',col:'#FFD98A',size:11}); },
  chip:S=>{ const dec=G.sunDecl(S.tday), st=G.sunTimes(S.tlat,dec), h6=G.hoursAbove(S.tlat,dec,-6), civ=(h6-st.day)/2*60;
    return [[t2('Sunset LMT','Solnedgang LMT'),st.polarDay?L(t2('none (midnight sun)','ingen (midnattssol)')):st.polarNight?L(t2('none (polar night)','ingen (mørketid)')):hm(st.set)],
      [t2('End of civil twilight','Slutt borgerlig skumring'),h6>=24?L(t2('none: light all night','ingen: lyst hele natten')):st.polarNight&&h6<=0?'–':hm(12+h6/2)],[t2('Civil twilight lasts','Borgerlig skumring varer'),h6>=24||st.polarDay?'–':mins(civ)]]; }}
 ]};

/* =====================================================================================
   CHAPTER 4 · CHARTS
   ===================================================================================== */
const psi=la=>Math.log(Math.tan(Math.PI/4+la*D2R/2)), ipsi=y=>(2*Math.atan(Math.exp(y))-Math.PI/2)*R2D;
function lcc(s1,s2,lat0,lon0){ const p1=s1*D2R, p2=s2*D2R, t=p=>Math.tan(Math.PI/4+p/2);
  const n=Math.abs(p1-p2)<1e-6?Math.sin(p1):Math.log(Math.cos(p1)/Math.cos(p2))/Math.log(t(p2)/t(p1)), F=Math.cos(p1)*Math.pow(t(p1),n)/n, rho=la=>F/Math.pow(t(Math.min(la,89.9)*D2R),n), r0=rho(lat0);
  return {n,fwd:(la,lo)=>{ const r=rho(la), th=n*U.diff(lo,lon0)*D2R; return [r*Math.sin(th),r0-r*Math.cos(th)]; },
    inv:(x,y)=>{ const r=Math.sign(n)*Math.hypot(x,r0-y), th=Math.atan2(x,r0-y); return [2*Math.atan(Math.pow(F/r,1/n))*R2D-90,lon0+th/n*R2D]; },k:la=>n*rho(la)/Math.cos(la*D2R)}; }
/* fit a projection's box (x0..x1, y0..y1 in projection units, y up) into a screen rectangle */
function fitBox(b,rx,ry,rw,rh){ const s=Math.min(rw/(b[2]-b[0]),rh/(b[3]-b[1])), ox=rx+(rw-(b[2]-b[0])*s)/2, oy=ry+(rh-(b[3]-b[1])*s)/2;
  return {s,ox,oy,w:(b[2]-b[0])*s,h:(b[3]-b[1])*s,X:x=>ox+(x-b[0])*s,Y:y=>oy+(b[3]-y)*s,ix:X=>b[0]+(X-ox)/s,iy:Y=>b[3]-(Y-oy)/s}; }
/* a projection drawn as a chart: real texture, graticule, optional clip to a lat/lon window */
function chartDraw(g,fwd,inv,box,win,key,o){ o=o||{}; const fb=box; E.chart(g,fb.ox,fb.oy,fb.w,fb.h,(x,y)=>{ const ll=inv(fb.ix(fb.ox+x),fb.iy(fb.oy+y)); if(!ll||!isFinite(ll[0])) return null; if(win&&(ll[0]<win[0]||ll[0]>win[1]||(win[3]-win[2]<360&&(U.diff(ll[1],win[2])<0||U.diff(ll[1],win[3])>0)))) return null; return ll; },key,{dim:o.dim||.88});
  const f=(la,lo)=>{ const p=fwd(la,lo); return [fb.X(p[0]),fb.Y(p[1]),true]; }; return f; }
function tissot(g,f,la,lo,rNM,col){ const pts=[]; for(let b=0;b<=360;b+=10){ const d=rNM/3440.065, p1=la*D2R, l1=lo*D2R, br=b*D2R; const p2=Math.asin(Math.sin(p1)*Math.cos(d)+Math.cos(p1)*Math.sin(d)*Math.cos(br)), l2=l1+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(p1),Math.cos(d)-Math.sin(p1)*Math.sin(p2)); pts.push(f(p2*R2D,l2*R2D)); }
  U.poly(g,pts,col,1.6,null,true,'rgba(240,180,64,.16)'); }
const ch4={k:'charts',t:t2('Charts','Kart'),d:t2('Scale, what a projection keeps and loses, Mercator, Lambert and polar stereographic.','Målestokk, hva en projeksjon beholder og mister, Mercator, Lambert og polarstereografisk.'),
 S:{scale:500000,cm:10,mlat:60,s1:37,s2:65,plon:30,ptrk:90,pchart:'lcc',paid:'ndb',plat:60,pdl:10},
 steps:[
 {k:'scale',t:t2('Chart scale','Målestokk'),
  d:t2('The <em>scale</em> is chart length divided by real distance. On a 1:500 000 chart, 1 cm on the paper is 500 000 cm on the ground: 5 km, or about 2.7 NM. The bigger the number after the colon, the smaller the scale and the more ground the chart covers.',
       '<em>Målestokken</em> er lengde på kartet delt på virkelig avstand. På et kart i 1:500 000 er 1 cm på papiret 500 000 cm på bakken: 5 km, eller omtrent 2,7 NM. Jo større tallet etter kolon er, desto mindre målestokk og desto mer terreng dekker kartet.'),
  fx:t2('ground distance = chart distance × scale number','avstand på bakken = avstand på kartet × målestokktallet'),
  look:t2('A ruler on the chart and the ground distance it stands for at the chosen scale.','En linjal på kartet og hvor langt det er på bakken ved valgt målestokk.'),
  seg:[{k:'scale',label:t2('Scale','Målestokk'),items:[[250000,t2('1:250 000','1:250 000')],[500000,t2('1:500 000 (VFR)','1:500 000 (VFR)')],[1000000,t2('1:1 000 000','1:1 000 000')]]}],
  ctl:[{k:'cm',label:t2('Length on the chart','Lengde på kartet'),min:1,max:20,step:.5,f:v=>nf(v,1)+' cm'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const mx=10, my=10, mw=W-20, mh=H-(ph?110:84);
    /* a VFR chart sheet: paper, graticule, water, a town, an aerodrome; the chart shows more ground at a smaller scale */
    g.save(); U.rr(g,mx,my,mw,mh,6); g.fillStyle='#ECE7D6'; g.fill(); g.clip();
    const z=500000/S.scale, cxm=mx+mw*.45, cym=my+mh*.5, k=Math.min(mw,mh)/9*z; /* k = px per 10 km on the ground */
    const P2=(x,y)=>[cxm+x*k,cym+y*k];
    g.fillStyle='#B9D3E3'; g.beginPath(); for(let i=0;i<=60;i++){ const t=i/60*Math.PI*2, r=2.2+0.5*Math.sin(t*3)+0.3*Math.cos(t*5); const p=P2(3.2+Math.cos(t)*r*1.4,-1.6+Math.sin(t)*r*.8); i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); } g.closePath(); g.fill();
    g.beginPath(); const c0=P2(-14,-14); g.moveTo(c0[0],c0[1]); for(let i=0;i<=40;i++){ const y=-14+i*0.75; const p=P2(-7.5+Math.sin(i*.7)*0.8+Math.cos(i*.31)*1.2,y); g.lineTo(p[0],p[1]); } const c1=P2(-14,16); g.lineTo(c1[0],c1[1]); g.closePath(); g.fill();
    g.strokeStyle='rgba(60,90,120,.35)'; g.lineWidth=1; for(let i=-8;i<=8;i++){ const p=P2(i*2,0); U.line(g,p[0],my,p[0],my+mh,'rgba(80,90,100,.18)',1); const q=P2(0,i*2); U.line(g,mx,q[1],mx+mw,q[1],'rgba(80,90,100,.18)',1); }
    const town=P2(-2.2,1.6); g.fillStyle='#F2C94C'; g.beginPath(); g.ellipse(town[0],town[1],Math.max(4,.9*k),Math.max(3,.6*k),.3,0,7); g.fill();
    const ad=P2(1.5,3.2); g.strokeStyle='#7B3FA0'; g.lineWidth=2; g.beginPath(); g.arc(ad[0],ad[1],Math.max(5,.35*k),0,7); g.stroke(); U.line(g,ad[0]-Math.max(4,.3*k),ad[1]+Math.max(4,.3*k),ad[0]+Math.max(4,.3*k),ad[1]-Math.max(4,.3*k),'#7B3FA0',2);
    g.strokeStyle='rgba(123,63,160,.55)'; g.setLineDash([6,4]); g.beginPath(); g.arc(ad[0],ad[1],1.85*k,0,7); g.stroke(); g.setLineDash([]);
    U.txt(g,'CTR',ad[0]+1.3*k,ad[1]-1.3*k,{col:'#7B3FA0',size:11,w:700});
    g.restore(); g.strokeStyle='rgba(255,255,255,.25)'; U.rr(g,mx,my,mw,mh,6); g.stroke();
    /* the ruler: 1 cm on the chart = scale/100 000 km on the ground = k × scale/1e6 px */
    const pxPerCm=k*(S.scale/100000)/10, len=S.cm*pxPerCm; const rx=clamp(cxm-len/2,mx+8,mx+mw-len-8), ry=my+mh*.78;
    if(len>mw-20){ U.pill(g,L(t2('the ruler is longer than the view','linjalen er lengre enn bildet')),mx+mw/2,ry,{al:'center',col:C.red,size:11}); }
    else { U.panel(g,rx-8,ry-26,len+16,40,{r:4,bg:'rgba(250,247,236,.96)',bd:'rgba(0,0,0,.35)'});
      const stp=pxPerCm<14?5:1; for(let i=0;i<=S.cm*2;i++){ const x=rx+i*pxPerCm/2; if(i%2===1&&pxPerCm<14) continue; U.line(g,x,ry-26,x,ry-26+(i%2===0?12:7),'#1a2026',1); if(i%2===0&&(i/2)%stp===0) U.txt(g,String(i/2),x,ry,{al:'center',col:'#1a2026',size:9.5,mono:true}); }
      U.line(g,rx,ry+6,rx+len*seg(a,.1,.7),ry+6,C.red,3); }
    const km=S.cm*S.scale/100000; note(g,W,H,[{s:'1:'+nf(S.scale,0)+'  →  1 cm = '+nf(S.scale/100000,1)+' km'},{s:nf(S.cm,1)+' cm × '+nf(S.scale,0)+' = '+nf(km,1)+' km = '+nf(km/1.852,1)+' NM',col:C.amber,w:600}]); },
  chip:S=>{ const km=S.cm*S.scale/100000; return [[t2('On the chart','På kartet'),nf(S.cm,1)+' cm'],[t2('On the ground','På bakken'),nf(km,1)+' km'],[t2('In NM','I NM'),nf(km/1.852,1)+' NM']]; }},

 {k:'props',t:t2('What a projection keeps and loses','Hva en projeksjon beholder og mister'),
  d:t2('A curved Earth cannot be laid flat without stretching. The charts pilots use are <em>conformal</em>: angles and small shapes are correct, and the scale at a point is the same in every direction, but the scale changes from place to place. Each projection then decides how straight lines behave.',
       'En krum jord kan ikke legges flat uten at noe strekkes. Kartene piloter bruker er <em>konforme</em>: vinkler og små former er riktige, og målestokken i et punkt er den samme i alle retninger, men den endrer seg fra sted til sted. Hver projeksjon bestemmer så hvordan rette linjer oppfører seg.'),
  fx:t2('Mercator: rhumb line straight · Lambert: great circle ≈ straight · polar stereographic: great circle ≈ straight near the pole','Mercator: loksodrom rett · Lambert: storsirkel ≈ rett · polarstereografisk: storsirkel ≈ rett nær polen'),
  look:t2('The same circles of 800 NM across on the ground drawn on the three charts. They stay circles everywhere (conformal) but change size with the scale.','De samme sirklene på 800 NM over på bakken tegnet på de tre kartene. De forblir sirkler overalt (konformt), men endrer størrelse med målestokken.'),
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const n=3, gap=10, cols=ph?1:3, rows=ph?3:1, cw=(W-gap*(cols+1))/cols, chh=(H-gap*(rows+1)-(ph?0:30))/rows;
    const cells=[0,1,2].map(i=>{ const c=ph?0:i, r=ph?i:0; return [gap+c*(cw+gap),gap+r*(chh+gap)+(ph?0:22),cw,chh-(ph?0:0)]; });
    const lab=[[t2('Mercator','Mercator'),t2('rhumb lines straight','loksodromer rette')],[t2('Lambert conformal','Lambert konform'),t2('great circles ≈ straight','storsirkler ≈ rette')],[t2('Polar stereographic','Polarstereografisk'),t2('great circles ≈ straight','storsirkler ≈ rette')]];
    cells.forEach(([x,y,w,h],i)=>{ const k=seg(a,i*.2,i*.2+.4); g.save(); g.globalAlpha=k; let fwd,inv,b,win;
      if(i===0){ fwd=(la,lo)=>[lo*D2R,psi(la)]; inv=(x2,y2)=>[ipsi(y2),x2*R2D]; b=[-50*D2R,psi(10),40*D2R,psi(78)]; }
      else if(i===1){ const P=lcc(37,65,52,-5); fwd=P.fwd; inv=P.inv; const pts=[[25,-50],[25,40],[78,-50],[78,40],[78,-5]].map(q=>fwd(q[0],q[1])); b=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))]; win=[25,90,-50,40]; }
      else { fwd=(la,lo)=>{ const r=2*Math.tan(Math.PI/4-la*D2R/2); return [r*Math.sin(lo*D2R),-r*Math.cos(lo*D2R)]; }; inv=(x2,y2)=>{ const r=Math.hypot(x2,y2); return [90-2*Math.atan(r/2)*R2D,Math.atan2(x2,-y2)*R2D]; }; const rr=2*Math.tan(Math.PI/4-50*D2R/2); b=[-rr,-rr,rr,rr]; win=[50,90,-180,180]; }
      const sz=Math.min(w,h), bx=fitBox(b,x+(w-sz)/2,y+(h-sz)/2,sz,sz); const f=chartDraw(g,fwd,inv,bx,win,'pr'+i+'|'+Math.round(w)+'|'+Math.round(h),{});
      E.graticule(g,(la,lo)=>{ if(win&&(la<win[0]||U.diff(lo,win[2])<0||U.diff(lo,win[3])>0)) return null; const p=f(la,lo); return [p[0],p[1],p[0]>=bx.ox-1&&p[0]<=bx.ox+bx.w+1&&p[1]>=bx.oy-1&&p[1]<=bx.oy+bx.h+1]; },{step:10,col:'rgba(240,244,248,.18)'});
      const T0=i===0?[[15,-30],[45,-30],[70,-30],[15,15],[45,15],[70,15]]:i===1?[[35,-30],[50,-5],[65,20],[70,-35],[35,25]]:[[55,0],[65,90],[75,180],[85,-90],[65,-60]];
      g.save(); g.beginPath(); g.rect(bx.ox,bx.oy,bx.w,bx.h); g.clip(); T0.forEach(([la,lo])=>tissot(g,f,la,lo,400,C.amber)); g.restore();
      g.strokeStyle='rgba(255,255,255,.2)'; g.strokeRect(bx.ox+.5,bx.oy+.5,bx.w-1,bx.h-1);
      U.pill(g,L(lab[i][0]),bx.ox+8,bx.oy+16,{col:C.white,size:11.5}); U.pill(g,L(lab[i][1]),bx.ox+8,bx.oy+bx.h-14,{col:C.amber,size:10.5});
      g.restore(); }); }},

 {k:'merc',t:t2('Mercator','Mercator'),
  d:t2('On a <em>Mercator</em> chart the meridians are parallel and the parallels are spaced further apart towards the poles, so the scale grows with the secant of the latitude: twice as large at 60°. Rhumb lines are straight lines, which makes plotting a constant track easy, but great circles curve towards the nearer pole.',
       'På et <em>Mercator</em>-kart er meridianene parallelle, og parallellene ligger lenger fra hverandre mot polene, så målestokken vokser med sekans til bredden: dobbelt så stor på 60°. Loksodromer er rette linjer, som gjør det enkelt å plotte en fast track, men storsirkler krummer mot nærmeste pol.'),
  fx:t2('scale factor = sec(lat) = 1 ÷ cos(lat) · a rhumb line is a straight line','målestokkfaktor = sec(bredde) = 1 ÷ cos(bredde) · en loksodrom er en rett linje'),
  look:t2('Blue: the great circle Oslo–New York bulging north. Amber dashed: the straight rhumb line. The circles are all 600 NM across on the ground.','Blått: storsirkelen Oslo–New York som buler mot nord. Gul stiplet: den rette loksodromen. Sirklene er alle 600 NM over på bakken.'),
  ctl:[{k:'mlat',label:t2('Read the scale at','Les målestokken på'),min:0,max:80,step:1,f:v=>fLat(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a; const b=[-95*D2R,psi(5),45*D2R,psi(80)]; const bx=fitBox(b,8,8,W-16,H-16);
    const fwd=(la,lo)=>[lo*D2R,psi(la)], inv=(x,y)=>[ipsi(y),x*R2D]; const f=chartDraw(g,fwd,inv,bx,null,'merc|'+Math.round(W)+'|'+Math.round(H));
    g.save(); g.beginPath(); g.rect(bx.ox,bx.oy,bx.w,bx.h); g.clip();
    E.graticule(g,(la,lo)=>{ const p=f(la,lo); return [p[0],p[1],true]; },{step:10,col:'rgba(240,244,248,.2)'});
    [[10,-60],[30,-60],[50,-60],[65,-60],[75,-60]].forEach(([la,lo])=>tissot(g,f,la,lo,300,C.amber));
    const A=CITY.osl, B=CITY.jfk; const k=seg(a,.2,.8);
    U.poly(g,G.rhumbPoints(A[0],A[1],B[0],B[1],60).slice(0,Math.max(2,Math.round(60*k))).map(q=>f(q[0],q[1])),C.amber,2.6,[8,6]);
    U.poly(g,G.gcPoints(A[0],A[1],B[0],B[1],80).slice(0,Math.max(2,Math.round(80*k))).map(q=>f(q[0],q[1])),C.mag,3);
    const y=f(S.mlat,0)[1]; U.line(g,bx.ox,y,bx.ox+bx.w,y,'rgba(244,247,249,.85)',1.4,[6,4]);
    g.restore(); g.strokeStyle='rgba(255,255,255,.2)'; g.strokeRect(bx.ox+.5,bx.oy+.5,bx.w-1,bx.h-1);
    const pa=f(A[0],A[1]), pb=f(B[0],B[1]); place(g,pa[0],pa[1],L(A[2]),C.white,{fit:W}); place(g,pb[0],pb[1],L(B[2]),C.white,{fit:W});
    U.pill(g,'×'+nf(1/Math.cos(S.mlat*D2R),2)+' '+L(t2('at ','på '))+fLat(S.mlat),bx.ox+8,y-14,{al:'left',col:C.white,size:11.5,mono:true}); },
  chip:S=>[[t2('Scale factor','Målestokkfaktor'),'×'+nf(1/Math.cos(S.mlat*D2R),2)],[t2('1° of longitude','1° lengde'),nf(60*Math.cos(S.mlat*D2R),1)+' NM']]},

 {k:'lambert',t:t2('Lambert conformal conic','Lambert konform kjegleprojeksjon'),
  d:t2('A <em>Lambert</em> chart is projected onto a cone that cuts the Earth along two <em>standard parallels</em>, where the scale is exact; between them it is very slightly too small, outside slightly too large. Meridians are straight lines that converge, and a great circle is very nearly a straight line, which is why most aeronautical charts use it.',
       'Et <em>Lambert</em>-kart projiseres på en kjegle som skjærer jorden langs to <em>standardparalleller</em>, der målestokken er nøyaktig; mellom dem er den bitte litt for liten, utenfor litt for stor. Meridianene er rette linjer som møtes, og en storsirkel er nesten en rett linje, og derfor bruker de fleste flykart denne projeksjonen.'),
  fx:t2('chart convergency = Δlong × n, with n ≈ sin(parallel of origin) · great circle ≈ straight','kartkonvergens = Δlengde × n, der n ≈ sin(origoparallell) · storsirkel ≈ rett'),
  look:t2('Amber: the two standard parallels. Blue: the great circle Oslo–New York; dashed white: a ruler line between the two airports. They almost coincide.','Gult: de to standardparallellene. Blått: storsirkelen Oslo–New York; hvit stiplet: en linjallinje mellom flyplassene. De ligger nesten oppå hverandre.'),
  ctl:[{k:'s1',label:t2('Southern standard parallel','Sørlig standardparallell'),min:20,max:60,step:1,f:v=>fLat(v)},{k:'s2',label:t2('Northern standard parallel','Nordlig standardparallell'),min:40,max:80,step:1,f:v=>fLat(v),on:S=>{ if(S.s2<S.s1+4) S.s2=S.s1+4; }}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a; const s1=Math.min(S.s1,S.s2-2), s2=S.s2; const Pj=lcc(s1,s2,(s1+s2)/2,-30);
    const pts=[]; for(let lo=-85;lo<=25;lo+=5){ pts.push(Pj.fwd(22,lo)); pts.push(Pj.fwd(80,lo)); } const b=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
    const bx=fitBox(b,8,8,W-16,H-16); const win=[22,80,-85,25]; const f=chartDraw(g,Pj.fwd,Pj.inv,bx,win,'lcc|'+s1+'|'+s2+'|'+Math.round(W)+'|'+Math.round(H));
    E.graticule(g,(la,lo)=>{ if(la<22||la>80||U.diff(lo,-85)<0||U.diff(lo,25)>0) return null; return f(la,lo); },{step:10,col:'rgba(240,244,248,.2)'});
    const P2=la=>{ const o=[]; for(let lo=-85;lo<=25;lo+=1) o.push(f(la,lo)); return o; };
    U.poly(g,P2(s1),C.amber,2.2); U.poly(g,P2(s2),C.amber,2.2);
    const l1=f(s1,-85), l2=f(s2,-85); U.pill(g,fLat(s1),l1[0]+6,l1[1]-12,{col:C.amber,size:10.5,mono:true}); U.pill(g,fLat(s2),l2[0]+6,l2[1]-12,{col:C.amber,size:10.5,mono:true});
    const A=CITY.osl, B=CITY.jfk, pa=f(A[0],A[1]), pb=f(B[0],B[1]), k=seg(a,.2,.8);
    U.line(g,pa[0],pa[1],pa[0]+(pb[0]-pa[0])*k,pa[1]+(pb[1]-pa[1])*k,'rgba(244,247,249,.9)',1.4,[6,5]);
    U.poly(g,G.gcPoints(A[0],A[1],B[0],B[1],80).slice(0,Math.max(2,Math.round(80*k))).map(q=>f(q[0],q[1])),C.mag,3);
    U.poly(g,G.rhumbPoints(A[0],A[1],B[0],B[1],60).map(q=>f(q[0],q[1])),'rgba(240,180,64,.7)',1.6,[3,5]);
    place(g,pa[0],pa[1],L(A[2]),C.white,{fit:W}); place(g,pb[0],pb[1],L(B[2]),C.white,{fit:W});
    /* convergence between two meridians */
    const m1a=f(30,-60), m1b=f(75,-60), m2a=f(30,0), m2b=f(75,0); U.line(g,m1a[0],m1a[1],m1b[0],m1b[1],'rgba(244,247,249,.6)',1.4); U.line(g,m2a[0],m2a[1],m2b[0],m2b[1],'rgba(244,247,249,.6)',1.4);
    U.pill(g,'60° Δlong → '+nf(60*Pj.n,1)+'°',(m1b[0]+m2b[0])/2,Math.min(m1b[1],m2b[1])-14,{al:'center',col:C.white,size:11,mono:true,a:seg(a,.5,1)}); },
  chip:S=>{ const s1=Math.min(S.s1,S.s2-2), Pj=lcc(s1,S.s2,(s1+S.s2)/2,-30); const mid=(s1+S.s2)/2; return [['n',nf(Pj.n,3)],[t2('Parallel of origin','Origoparallell'),fLat(Math.asin(Pj.n)*R2D)],[t2('Scale between','Målestokk imellom'),'×'+nf(Pj.k(mid)/Pj.k(s1),3)],[t2('Scale at 75°','Målestokk på 75°'),'×'+nf(Pj.k(75)/Pj.k(s1),3)]]; }},

 {k:'polar',t:t2('Polar stereographic and grid','Polarstereografisk og grid'),
  d:t2('For the polar regions the chart is projected onto a plane touching the pole. Meridians are straight lines from the pole and the chart convergency equals the change of longitude (n = 1). Because true north swings round so fast here, crews use <em>grid north</em>, parallel to the Greenwich meridian: in the north, grid = true + west longitude, − east longitude.',
       'For polområdene projiseres kartet på et plan som berører polen. Meridianene er rette linjer ut fra polen, og kartkonvergensen er lik endringen i lengde (n = 1). Fordi rettvisende nord svinger så raskt rundt her, bruker besetningen <em>gridnord</em>, parallelt med Greenwich-meridianen: i nord er grid = rettvisende + vestlig lengde, − østlig lengde.'),
  fx:t2('northern hemisphere: grid direction = true direction + long W (− long E)','nordlige halvkule: grid-retning = rettvisende retning + lengde V (− lengde Ø)'),
  look:t2('At the aircraft: true north (white) points at the pole, grid north (green) stays parallel to Greenwich. The angle between them is the longitude.','Ved flyet: rettvisende nord (hvit) peker mot polen, gridnord (grønn) står parallelt med Greenwich. Vinkelen mellom dem er lengden.'),
  ctl:[{k:'plon',label:t2('Aircraft longitude','Flyets lengde'),min:-180,max:180,step:1,f:v=>fLon(v)},{k:'ptrk',label:t2('True track','Rettvisende track'),min:1,max:360,step:1,f:v=>d3(v)+'°'+T()}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a; const fwd=(la,lo)=>{ const r=2*Math.tan(Math.PI/4-la*D2R/2); return [r*Math.sin(lo*D2R),-r*Math.cos(lo*D2R)]; }, inv=(x,y)=>{ const r=Math.hypot(x,y); return [90-2*Math.atan(r/2)*R2D,Math.atan2(x,-y)*R2D]; };
    const rr=2*Math.tan(Math.PI/4-55*D2R/2), b=[-rr,-rr,rr,rr]; const bx=fitBox(b,8,8,W-16,H-16); const f=chartDraw(g,fwd,inv,bx,[55,90,-180,180],'pol|'+Math.round(W)+'|'+Math.round(H));
    E.graticule(g,(la,lo)=>la<55?null:f(la,lo),{step:10,col:'rgba(240,244,248,.2)'});
    const pc=f(90,0), p0=f(56,0); U.line(g,pc[0],pc[1],p0[0],p0[1],C.violet,2); U.pill(g,'Greenwich 0°',p0[0],p0[1]-12,{al:'center',col:C.violet,size:10.5});
    const A=CITY.osl, B=CITY.anc; const gp=G.gcPoints(A[0],A[1],B[0],B[1],60).map(q=>f(q[0],q[1])); U.poly(g,gp.slice(0,Math.max(2,Math.round(60*seg(a,.1,.6)))),C.mag,2.6);
    const pa=f(A[0],A[1]), pb=f(B[0],B[1]); place(g,pa[0],pa[1],L(A[2]),C.white,{fit:W}); place(g,pb[0],pb[1],L(B[2]),C.white,{fit:W,al:'left'});
    /* aircraft at 75N and its two norths */
    const q=f(75,S.plon); const tn=[pc[0]-q[0],pc[1]-q[1]], l=Math.hypot(...tn)||1; const u=[tn[0]/l,tn[1]/l], Lr=Math.min(W,H)*.17;
    nArrow(g,q[0],q[1],u,Lr,C.white,L(t2('TN','RN'))); nArrow(g,q[0],q[1],[0,-1],Lr,C.green,'GN',{a:seg(a,.3,.7)});
    const ang=Math.atan2(u[0],-u[1]); const tr=S.ptrk*D2R+ang; U.arrow(g,q[0],q[1],q[0]+Math.sin(tr)*Lr*1.2,q[1]-Math.cos(tr)*Lr*1.2,C.amber,{lw:2.6,head:10});
    U.plane(g,q[0],q[1],tr*R2D,12,C.white);
    const grid=U.norm(S.ptrk-S.plon); U.pill(g,L(t2('grid ','grid '))+d3(grid)+'°G',q[0]+Math.sin(tr)*Lr*1.2+8,q[1]-Math.cos(tr)*Lr*1.2,{col:C.amber,size:11.5,mono:true,fit:W}); },
  chip:S=>[[t2('True track','Rettvisende track'),d3(S.ptrk)+'°'+T()],[t2('Convergence','Konvergens'),nf(Math.abs(S.plon),0)+'° '+EW(S.plon)],[t2('Grid track','Grid-track'),d3(U.norm(S.ptrk-S.plon))+'°G']]}
 ,
 /* 4.6 plotting a radio bearing: which correction, convergency or conversion angle? */
 {k:'plot',t:t2('Plotting a bearing: convergency or conversion angle?','Plotte en peiling: konvergens eller konverteringsvinkel?'),
  d:t2('A radio bearing is a great circle, measured against the meridian <em>where it is measured</em>: a VOR at the station, an NDB (ADF) at the aircraft. Before you plot it, ask two questions. Where was it measured, and what does the chart draw straight? On a <em>Lambert</em> chart a great circle is straight, so a VOR bearing goes on as it is, and an NDB bearing needs the <em>convergency</em> to move it to the station’s meridian. On a <em>Mercator</em> chart a rhumb line is straight, so every bearing needs the <em>conversion angle</em>.',
       'En radiopeiling er en storsirkel, målt mot meridianen <em>der den måles</em>: en VOR ved stasjonen, en NDB (ADF) ved flyet. Før du plotter den, still to spørsmål. Hvor ble den målt, og hva tegner kartet rett? På et <em>Lambert</em>-kart er en storsirkel rett, så en VOR-peiling legges på som den er, mens en NDB-peiling trenger <em>konvergensen</em> for å flyttes til stasjonens meridian. På et <em>Mercator</em>-kart er en loksodrom rett, så hver peiling trenger <em>konverteringsvinkelen</em>.'),
  fx:t2('Lambert: VOR none · NDB ± convergency (Δlong × n) — Mercator: VOR and NDB ± conversion angle (½ Δlong × sin mean lat)','Lambert: VOR ingen · NDB ± konvergens (Δlengde × n) — Mercator: VOR og NDB ± konverteringsvinkel (½ Δlengde × sin middelbredde)'),
  look:t2('White arrows: true north at the station and at the aircraft. Green: the line you plot from the station, and it runs through the aircraft. Red dashed: the same bearing plotted with no correction, and how far it misses.','Hvite piler: rettvisende nord ved stasjonen og ved flyet. Grønt: linjen du plotter fra stasjonen, og den går gjennom flyet. Rød stiplet: samme peiling plottet uten korreksjon, og hvor langt den bommer.'),
  seg:[{k:'pchart',label:t2('Chart','Kart'),items:[['lcc',t2('Lambert','Lambert')],['merc',t2('Mercator','Mercator')]]},
       {k:'paid',label:t2('Bearing from','Peiling fra'),items:[['vor',t2('VOR: measured at the station','VOR: målt ved stasjonen')],['ndb',t2('NDB (ADF): measured at the aircraft','NDB (ADF): målt ved flyet')]]}],
  ctl:[{k:'plat',label:t2('Latitude','Bredde'),min:20,max:70,step:1,f:v=>fLat(v)},{k:'pdl',label:t2('Aircraft west of the station by','Flyet vest for stasjonen med'),min:3,max:20,step:1,f:v=>v+'° '+L(t2('long','lengde'))}],
  calc(S){ const la=S.plat, dl=S.pdl, St=[la,0], Ac=[la,-dl]; const qte=G.gcTrack(St[0],St[1],Ac[0],Ac[1]), quj=G.gcTrack(Ac[0],Ac[1],St[0],St[1]), rl=G.rhumb(St[0],St[1],Ac[0],Ac[1]).trk;
    const lam=S.pchart==='lcc', Pj=lcc(Math.max(2,la-4),Math.min(84,la+4),la,-dl/2), conv=Pj.n*dl, ca=dl*Math.sin(la*D2R)/2;
    const meas=S.paid==='vor'?qte:U.norm(quj+180);                      /* the bearing as you have it, read from the station */
    const plot=lam?qte:rl;                                              /* what the chart needs from the station's meridian */
    const corr=U.diff(plot,meas), dist=G.gcDist(St[0],St[1],Ac[0],Ac[1]), miss=dist*Math.sin(Math.abs(corr)*D2R);
    const kind=lam?(S.paid==='vor'?'none':'conv'):'ca', size=kind==='none'?0:(kind==='conv'?conv:ca);
    return {la,dl,St,Ac,qte,quj,rl,lam,Pj,conv,ca,meas,plot,corr,dist,miss,kind,size}; },
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, c=this.calc(S), la=c.la, dl=c.dl;
    const dLat=Math.max(2.5,dl*Math.cos(la*D2R)*.42), win=[Math.max(-80,la-dLat),Math.min(84,la+dLat),-dl-dl*.32,dl*.32];
    const fwd=c.lam?c.Pj.fwd:(q,lo)=>[lo*D2R,psi(q)], inv=c.lam?c.Pj.inv:(x,y)=>[ipsi(y),x*R2D];
    const pts=[]; for(let q=win[0];q<=win[1]+1e-9;q+=(win[1]-win[0])/8) for(let lo=win[2];lo<=win[3]+1e-9;lo+=(win[3]-win[2])/8) pts.push(fwd(q,lo));
    const b=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
    const bx=fitBox(b,8,8,W-16,H-16); const f=chartDraw(g,fwd,inv,bx,win,'plot|'+S.pchart+'|'+la+'|'+dl+'|'+Math.round(W)+'|'+Math.round(H));
    g.save(); g.beginPath(); g.rect(bx.ox,bx.oy,bx.w,bx.h); g.clip();
    E.graticule(g,(q,lo)=>(q<win[0]||q>win[1]||lo<win[2]||lo>win[3])?null:f(q,lo),{step:dl>10?5:2,col:'rgba(240,244,248,.2)'});
    const ps=f(c.St[0],c.St[1]), pa=f(c.Ac[0],c.Ac[1]); const Lr=Math.min(W,H)*.16;
    /* the two meridians and their norths */
    E.path(g,f,mer(c.St[1],win[0],win[1],.25),'rgba(244,247,249,.5)',1.3); E.path(g,f,mer(c.Ac[1],win[0],win[1],.25),'rgba(244,247,249,.5)',1.3);
    const nS=northDir(f,c.St[0],c.St[1]), nA=northDir(f,c.Ac[0],c.Ac[1]); nArrow(g,ps[0],ps[1],nS,Lr,C.white,L(t2('TN','RN'))); nArrow(g,pa[0],pa[1],nA,Lr,C.white,L(t2('TN','RN')));
    /* the true great circle (faint) for reference */
    U.poly(g,G.gcPoints(c.St[0],c.St[1],c.Ac[0],c.Ac[1],60).map(q=>f(q[0],q[1])),'rgba(127,178,229,.35)',1.4,[2,4]);
    /* a straight line on the chart from the station, at a true bearing read against the station's meridian */
    const dirB=b=>{ const e=[-nS[1],nS[0]], r=b*D2R; return [nS[0]*Math.cos(r)+e[0]*Math.sin(r),nS[1]*Math.cos(r)+e[1]*Math.sin(r)]; };
    const len=Math.hypot(pa[0]-ps[0],pa[1]-ps[1])*1.18;
    const uw=dirB(c.meas), ug=dirB(c.plot), kw=seg(a,.15,.5), kg=seg(a,.5,.9);
    if(c.kind!=='none'){ U.line(g,ps[0],ps[1],ps[0]+uw[0]*len*kw,ps[1]+uw[1]*len*kw,C.red,2.2,[7,5]);
      if(kw>.95){ const e=[ps[0]+uw[0]*len/1.18,ps[1]+uw[1]*len/1.18]; U.line(g,e[0],e[1],pa[0],pa[1],'rgba(236,90,71,.7)',1.2,[2,3]); U.pill(g,L(t2('misses by ','bommer med '))+nf(c.miss,0)+' NM',e[0],e[1]+(e[1]<pa[1]?-14:16),{al:'center',col:C.red,size:11.5,mono:true,fit:W}); } }
    U.line(g,ps[0],ps[1],ps[0]+ug[0]*len*kg,ps[1]+ug[1]*len*kg,C.green,2.8);
    /* where the bearing was measured */
    const mp=S.paid==='vor'?ps:pa; g.save(); g.strokeStyle=C.amber; g.lineWidth=2; g.beginPath(); g.arc(mp[0],mp[1],15,0,Math.PI*2); g.stroke(); g.restore();
    g.restore(); g.strokeStyle='rgba(255,255,255,.2)'; g.strokeRect(bx.ox+.5,bx.oy+.5,bx.w-1,bx.h-1);
    place(g,ps[0],ps[1],S.paid==='vor'?'VOR':'NDB',C.violet,{dx:14,dy:22}); U.plane(g,pa[0],pa[1],90,13,C.white); U.pill(g,L(t2('aircraft','fly')),pa[0],pa[1]+22,{al:'center',col:C.white,size:11});
    U.pill(g,L(t2('measured here','målt her')),mp[0],mp[1]-24,{al:'center',col:C.amber,size:11,fit:W});
    const lines=[{s:(S.paid==='vor'?'QTE ':'QUJ ')+d3(S.paid==='vor'?c.qte:c.quj)+'°'+T()+(S.paid==='ndb'?'  → '+L(t2('from NDB ','fra NDB '))+d3(c.meas)+'°':'')}];
    lines.push(c.kind==='none'?{s:L(t2('Lambert + VOR: plot it as it is','Lambert + VOR: plott den som den er')),col:C.green,w:600}
      :{s:(c.kind==='conv'?L(t2('convergency ','konvergens '))+nf(c.dl,0)+' × '+nf(c.Pj.n,2)+' = '+nf(c.size,1)+'°':L(t2('conversion angle ','konverteringsvinkel '))+'½ × '+nf(c.dl,0)+' × sin '+nf(la,0)+' = '+nf(c.size,1)+'°'),col:C.amber,w:600});
    lines.push({s:L(t2('plot from station ','plott fra stasjonen '))+d3(c.plot)+'°'+T(),col:C.green,w:600});
    note(g,W,H,lines,{top:true,right:true}); },
  chip(S){ const c=this.calc(S); return [[t2('Measured at','Målt ved'),L(S.paid==='vor'?t2('station','stasjonen'):t2('aircraft','flyet'))],[t2('Correction','Korreksjon'),L(c.kind==='none'?t2('none','ingen'):(c.kind==='conv'?t2('convergency','konvergens'):t2('conversion angle','konverteringsvinkel')))],[t2('Size','Størrelse'),nf(c.size,1)+'°'],[t2('Plot','Plott'),d3(c.plot)+'°']]; }}

 ]};

/* =====================================================================================
   CHAPTER 5 · DEAD RECKONING
   ===================================================================================== */
/* E6B-style vector with chevrons: 1 heading/TAS, 2 track/GS, 3 wind */
function vec(g,x1,y1,x2,y2,col,n,w,k){ k=k==null?1:k; const X2=x1+(x2-x1)*k, Y2=y1+(y2-y1)*k; g.save(); g.lineCap='round'; U.line(g,x1,y1,X2,Y2,col,w||3); const l=Math.hypot(X2-x1,Y2-y1); if(l>30){ const ux=(X2-x1)/l, uy=(Y2-y1)/l, nx=-uy, ny=ux, mx=(x1+X2)/2, my=(y1+Y2)/2;
  g.strokeStyle=col; g.lineWidth=2.2; g.lineJoin='round'; for(let i=0;i<n;i++){ const o=(i-(n-1)/2)*7+3, px=mx+ux*o, py=my+uy*o; g.beginPath(); g.moveTo(px-ux*7+nx*5,py-uy*7+ny*5); g.lineTo(px,py); g.lineTo(px-ux*7-nx*5,py-uy*7-ny*5); g.stroke(); } } g.restore(); }
const ch5={k:'dr',t:t2('Dead reckoning','Dødregning'),d:t2('Airspeeds, the wind triangle, time and fuel, 1 in 60, climb and descent, PET and PNR, and fixing your position.','Fartsbegreper, vindtrekanten, tid og drivstoff, 1 av 60, stigning og nedstigning, PET og PNR, og å bestemme posisjonen.'),
 S:{cas:250,alt:10000,isa:0,tas:120,trk:270,wd:330,ws:25,wang:40,cws:20,ctas:120,dist:120,gs:120,ff:35,off:4,flown:40,odist:120,sxm:'back',dgs:140,dang:3,dh:6000,dmode:'path',drod:2000,dtas:300,dtw:30,pD:600,pO:400,pH:500,pE:4,awd:300,aws:35},
 steps:[
 {k:'speeds',t:t2('IAS, CAS, TAS and Mach','IAS, CAS, TAS og Mach'),
  d:t2('The airspeed indicator reads dynamic pressure, so it reads low in thin air. <em>CAS</em> is IAS corrected for position and instrument error; <em>TAS</em>, your real speed through the air, is CAS corrected for density: it grows about 2 % per 1000 ft. High up you fly a <em>Mach number</em>: TAS ÷ the local speed of sound, which falls with temperature.',
       'Fartsmåleren måler dynamisk trykk, så den viser for lite i tynn luft. <em>CAS</em> er IAS rettet for posisjons- og instrumentfeil; <em>TAS</em>, den virkelige farten gjennom luften, er CAS rettet for tetthet: den øker omtrent 2 % per 1000 ft. Høyt oppe flyr du et <em>Mach-tall</em>: TAS ÷ lokal lydhastighet, som synker med temperaturen.'),
  fx:t2('TAS ≈ CAS × (1 + 0.02 × alt/1000) · LSS = 38.94 × √T(K) kt · M = TAS ÷ LSS','TAS ≈ CAS × (1 + 0,02 × høyde/1000) · LSS = 38,94 × √T(K) kt · M = TAS ÷ LSS'),
  look:t2('Altitude up the side. Blue: the constant CAS you hold. Green: the TAS it gives at each level (exact); dashed: the 2 % rule.','Høyde oppover. Blått: konstant CAS du holder. Grønt: TAS det gir i hver høyde (eksakt); stiplet: 2 %-regelen.'),
  ctl:[{k:'cas',label:t2('CAS','CAS'),min:100,max:340,step:5,f:v=>v+' kt'},{k:'alt',label:t2('Pressure altitude','Trykkhøyde'),min:0,max:41000,step:500,f:v=>nf(v,0)+' ft'},{k:'isa',label:t2('Temperature vs ISA','Temperatur mot ISA'),min:-20,max:20,step:1,f:v=>'ISA '+(v>=0?'+':'−')+Math.abs(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const x0=ph?46:70, x1=W-(ph?20:200), y0=24, y1=H-40, sp=[0,600], al=[0,41000];
    const XS=v=>x0+(v-sp[0])/(sp[1]-sp[0])*(x1-x0), YA=h=>y1-(h/al[1])*(y1-y0);
    for(let h=0;h<=40000;h+=10000){ U.line(g,x0,YA(h),x1,YA(h),'rgba(255,255,255,.07)',1); U.txt(g,h===0?'0':'FL'+h/100,x0-6,YA(h)+4,{al:'right',col:C.dim,size:10,mono:true}); }
    for(let v=0;v<=600;v+=100){ U.line(g,XS(v),y0,XS(v),y1,'rgba(255,255,255,.05)',1); U.txt(g,String(v),XS(v),y1+16,{al:'center',col:C.dim,size:10,mono:true}); } U.txt(g,'kt',x1,y1+30,{al:'right',col:C.dim,size:10});
    U.line(g,XS(S.cas),y0,XS(S.cas),y1,C.blue,2.2,null,seg(a,0,.4)); U.txt(g,'CAS '+S.cas,XS(S.cas)+4,y0+12,{col:C.blue,size:11,mono:true});
    const k=seg(a,.2,.9); const pts=[], rule=[]; let last=null; for(let h=0;h<=41000*k;h+=500){ const r=G.casToTas(S.cas,h,S.isa); if(r.mach>0.95){ break; } pts.push([XS(r.tas),YA(h)]); rule.push([XS(G.tasRule(S.cas,h)),YA(h)]); last=r; }
    U.poly(g,rule,'rgba(113,204,147,.5)',1.4,[4,4]); U.poly(g,pts,C.green,3);
    if(last&&last.mach>0.94){ const p=pts[pts.length-1]; U.txt(g,'M 0.95',p[0]+6,p[1]+4,{col:C.red,size:10.5,mono:true}); }
    /* the current level */
    const r=G.casToTas(S.cas,S.alt,S.isa), y=YA(S.alt); U.line(g,x0,y,x1,y,'rgba(244,247,249,.5)',1,[3,3]);
    if(r.mach<=0.95){ U.dot(g,XS(r.tas),y,5.5,C.white,'#0b1116',1.5); U.arrow(g,XS(S.cas),y,XS(r.tas)-7,y,'rgba(244,247,249,.8)',{lw:1.6,head:7}); }
    if(!ph){ const bx=W-186, by=H*.2, rows=[['CAS',S.cas+' kt',C.blue],['TAS',(r.mach>0.95?'>':'')+nf(r.tas,0)+' kt',C.green],[L(t2('2 % rule','2 %-regel')),nf(G.tasRule(S.cas,S.alt),0)+' kt','rgba(113,204,147,.8)'],['Mach',nf(r.mach,3),C.white],['OAT',nf(r.sat,1)+' °C',C.dim],['LSS',nf(G.speedOfSound(r.sat),0)+' kt',C.dim]];
      U.panel(g,bx,by,176,rows.length*28*U.fs+16,{r:8}); rows.forEach(([kk,v,col],i)=>{ U.txt(g,kk,bx+12,by+26*U.fs+i*28*U.fs,{col:C.dim,size:11.5}); U.txt(g,v,bx+164,by+26*U.fs+i*28*U.fs,{al:'right',col,size:14,mono:true,w:600}); }); } },
  chip:(S,X)=>{ if(X&&!X.ph) return null;   /* wide screens: the box beside the chart shows these numbers already (Dec 2026 review) */
    const r=G.casToTas(S.cas,S.alt,S.isa); return [['TAS',nf(r.tas,0)+' kt'],['Mach',nf(r.mach,3)],['OAT',nf(r.sat,1)+' °C']]; }},

 {k:'tri',t:t2('The wind triangle','Vindtrekanten'),
  d:t2('Three vectors nose to tail: <em>heading and TAS</em> (where the nose points, how fast through the air) plus the <em>wind</em> gives <em>track and groundspeed</em>. To fly a planned track you turn the nose into wind by the <em>wind correction angle</em>; the angle between heading and track is the <em>drift</em>.',
       'Tre vektorer spiss mot hale: <em>kurs og TAS</em> (der nesen peker, hvor fort gjennom luften) pluss <em>vinden</em> gir <em>track og groundspeed</em>. For å fly en planlagt track dreier du nesen mot vinden med <em>vindkorreksjonsvinkelen</em>; vinkelen mellom kurs og track er <em>avdriften</em>.'),
  fx:t2('one arrow (heading/TAS) + three arrows (wind) = two arrows (track/GS)','én pil (kurs/TAS) + tre piler (vind) = to piler (track/GS)'),
  look:t2('Blue (one chevron): heading and TAS. Amber (three): the wind. Green (two): track and groundspeed, ending on the line you want to fly.','Blått (én vinkel): kurs og TAS. Gult (tre): vinden. Grønt (to): track og groundspeed, som ender på linjen du vil fly.'),
  ctl:[{k:'trk',label:t2('Track wanted (true)','Ønsket track (rettv.)'),min:1,max:360,step:1,f:v=>d3(v)+'°'},{k:'tas',label:'TAS',min:60,max:500,step:5,f:v=>v+' kt'},{k:'wd',label:t2('Wind from','Vind fra'),min:1,max:360,step:1,f:v=>d3(v)+'°'},{k:'ws',label:t2('Wind speed','Vindstyrke'),min:0,max:120,step:1,f:v=>v+' kt'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const s=G.headingFor(S.tas,S.trk,S.wd,S.ws); const R=Math.min(W*(ph?.44:.3),H*.42), cx=W*(ph?.5:.44), cy=H*.5;
    U.dot(g,cx,cy,R,'rgba(6,10,14,.5)','rgba(214,226,236,.35)',1.2); U.rose(g,cx,cy,R,0,{no:no()});
    U.line(g,cx-Math.sin(S.trk*D2R)*R,cy+Math.cos(S.trk*D2R)*R,cx+Math.sin(S.trk*D2R)*R,cy-Math.cos(S.trk*D2R)*R,'rgba(244,247,249,.35)',1.2,[6,5]);
    if(!s.ok){ U.pill(g,L(t2('Not possible: crosswind stronger than TAS','Ikke mulig: sidevind sterkere enn TAS')),cx,cy,{al:'center',col:C.red,size:12}); return; }
    const sc=R*.86/Math.max(s.gs,S.tas,1), P2=(b,v)=>[cx+Math.sin(b*D2R)*v*sc,cy-Math.cos(b*D2R)*v*sc];
    const Hp=P2(s.hdg,S.tas), Gp=P2(s.trk,s.gs); const k1=seg(a,0,.35), k2=seg(a,.3,.65), k3=seg(a,.6,.95);
    vec(g,cx,cy,Hp[0],Hp[1],C.blue,1,3,k1); vec(g,Hp[0],Hp[1],Gp[0],Gp[1],C.amber,3,2.8,k2); vec(g,cx,cy,Gp[0],Gp[1],C.green,2,3.2,k3);
    U.dot(g,cx,cy,4,C.white);
    if(Math.abs(s.drift)>=.5&&k3>0) U.arcB(g,cx,cy,R*.36,s.hdg,s.trk,'rgba(244,247,249,.75)',1.4);
    const lab=(b,v,s2,col,side)=>{ const p=P2(b,v*.55), n=[Math.cos(b*D2R)*side,Math.sin(b*D2R)*side]; U.pill(g,s2,p[0]+n[0]*22,p[1]+n[1]*22,{al:'center',col,size:11.5,mono:true,fit:W}); };
    const side=Math.sign(U.diff(s.hdg,s.trk))||1;
    if(k1>.8) lab(s.hdg,S.tas,'HDG '+d3(s.hdg)+'° · TAS '+S.tas,C.blue,side);
    if(k3>.8) lab(s.trk,s.gs,'TRK '+d3(s.trk)+'° · GS '+nf(s.gs,0),C.green,-side);
    if(k2>.8&&S.ws>0){ const m=[(Hp[0]+Gp[0])/2,(Hp[1]+Gp[1])/2], d=[m[0]-cx,m[1]-cy], l=Math.hypot(...d)||1; U.pill(g,'W/V '+d3(S.wd)+'/'+S.ws,m[0]+d[0]/l*26,m[1]+d[1]/l*26,{al:'center',col:C.amber,size:11.5,mono:true,fit:W}); }
    if(!ph) note(g,W,H,[{s:'WCA   '+nf(Math.abs(s.wca),1)+'° '+(s.wca>=0?L(t2('right','høyre')):L(t2('left','venstre')))},{s:L(t2('drift ','avdr. '))+nf(Math.abs(s.drift),1)+'° '+(s.drift>=0?L(t2('right','høyre')):L(t2('left','venstre')))},{s:'GS    '+nf(s.gs,0)+' kt',col:C.green,w:600}],{right:true}); },
  chip:S=>{ const s=G.headingFor(S.tas,S.trk,S.wd,S.ws); return s.ok?[['HDG',d3(s.hdg)+'°'],['GS',nf(s.gs,0)+' kt'],['WCA',nf(Math.abs(s.wca),1)+'° '+(s.wca>=0?'R':'L')]]:[['',L(t2('not possible','ikke mulig')),'r']]; }},

 {k:'comp',t:t2('Head and crosswind, and maximum drift','Mot- og sidevind, og største avdrift'),
  d:t2('Split the wind along and across your track: <em>headwind = W × cos θ</em>, <em>crosswind = W × sin θ</em>, where θ is the angle between wind and track. <em>Maximum drift</em>, with the wind square on, is W ÷ TAS × 60 degrees; for smaller angles take the sine of it (clock code: 30° half, 45° three quarters, 60° nearly all).',
       'Del vinden langs og på tvers av tracken: <em>motvind = W × cos θ</em>, <em>sidevind = W × sin θ</em>, der θ er vinkelen mellom vind og track. <em>Største avdrift</em>, med vinden rett fra siden, er W ÷ TAS × 60 grader; for mindre vinkler tar du sinus av den (klokkekoden: 30° halvparten, 45° tre fjerdedeler, 60° nesten alt).'),
  fx:t2('max drift = W ÷ TAS × 60 · drift ≈ max drift × sin θ','største avdrift = W ÷ TAS × 60 · avdrift ≈ største avdrift × sin θ'),
  look:t2('The track points up. The wind (amber) splits into a headwind or tailwind part (along) and a crosswind part (across). The clock face shows the share of the full crosswind.','Tracken peker opp. Vinden (gul) deles i en mot- eller medvindsdel (langs) og en sidevindsdel (på tvers). Urskiven viser andelen av full sidevind.'),
  ctl:[{k:'wang',label:t2('Wind angle off the track','Vindens vinkel fra tracken'),min:0,max:180,step:5,f:v=>v+'°'},{k:'cws',label:t2('Wind speed','Vindstyrke'),min:5,max:80,step:1,f:v=>v+' kt'},{k:'ctas',label:'TAS',min:60,max:480,step:10,f:v=>v+' kt'}],
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const ph=X.ph, a=X.a; const cx=W*(ph?.5:.36), cy=H*.55, Lt=Math.min(W,H)*.36;
    U.arrow(g,cx,cy+Lt,cx,cy-Lt,'rgba(244,247,249,.75)',{lw:2,head:10}); U.txt(g,L(t2('track','track')),cx+8,cy-Lt+8,{col:C.white,size:11.5});
    const th=S.wang*D2R, wl=Lt*(.4+.55*S.cws/80); const wx=Math.sin(th), wy=-Math.cos(th); /* wind comes FROM angle th */
    const fx=cx+wx*wl, fy=cy+wy*wl; U.arrow(g,fx,fy,cx,cy,C.amber,{lw:3.2,head:12,a:seg(a,0,.4)}); U.txt(g,'W '+S.cws+' kt',fx+(wx>=0?8:-8),fy,{al:wx>=0?'left':'right',col:C.amber,size:12,mono:true,halo:true});
    const hw=S.cws*Math.cos(th), xw=S.cws*Math.sin(th), k=seg(a,.4,.9);
    const ax=cx, ay=cy-(hw/S.cws)*wl*k; U.arrow(g,ax,cy-(hw/S.cws)*wl,ax,cy,hw>=0?C.red:C.green,{lw:3,head:10,a:k});
    U.arrow(g,cx+(xw/S.cws)*wl,cy,cx,cy,C.blue,{lw:3,head:10,a:k}); void ay;
    U.pill(g,(hw>=0?L(t2('head ','mot ')):L(t2('tail ','med ')))+nf(Math.abs(hw),0)+' kt',cx-10,cy-(hw/S.cws)*wl*.5,{al:'right',col:hw>=0?C.red:C.green,size:11.5,mono:true,a:k});
    U.pill(g,L(t2('cross ','side '))+nf(xw,0)+' kt',cx+(xw/S.cws)*wl*.5,cy+18,{al:'center',col:C.blue,size:11.5,mono:true,a:k});
    U.dot(g,cx,cy,4,C.white);
    /* clock code */
    if(!ph){ const qx=W*.74, qy=H*.38, qr=Math.min(W*.12,H*.2); U.dot(g,qx,qy,qr,'rgba(6,10,14,.6)','rgba(214,226,236,.4)',1.2);
      const fr=Math.sin(Math.min(90,S.wang<=90?S.wang:180-S.wang)*D2R); g.save(); g.fillStyle='rgba(127,198,238,.35)'; g.beginPath(); g.moveTo(qx,qy); g.arc(qx,qy,qr,-Math.PI/2,-Math.PI/2+fr*2*Math.PI); g.closePath(); g.fill(); g.restore();
      [0,15,30,45].forEach((m,i)=>{ const an=(m/60)*2*Math.PI-Math.PI/2; U.txt(g,String(m),qx+Math.cos(an)*(qr+12),qy+Math.sin(an)*(qr+12)+4,{al:'center',col:C.dim,size:10,mono:true}); void i; });
      U.txt(g,nf(fr*100,0)+' %',qx,qy+5,{al:'center',col:C.white,size:15,mono:true,w:600}); U.txt(g,L(t2('of the full crosswind','av full sidevind')),qx,qy+qr+30,{al:'center',col:C.dim,size:11});
      const md=S.cws/S.ctas*60; note(g,W,H,[{s:L(t2('max drift ','største avdrift '))+nf(S.cws,0)+' ÷ '+S.ctas+' × 60 = '+nf(md,1)+'°'},{s:L(t2('drift ≈ ','avdrift ≈ '))+nf(md,1)+'° × '+nf(fr,2)+' = '+nf(md*fr,1)+'°',col:C.blue,w:600}],{right:true}); } },
  chip:S=>{ const th=S.wang*D2R, hw=S.cws*Math.cos(th), xw=S.cws*Math.sin(th); return [[hw>=0?t2('Headwind','Motvind'):t2('Tailwind','Medvind'),nf(Math.abs(hw),0)+' kt'],[t2('Crosswind','Sidevind'),nf(Math.abs(xw),0)+' kt'],[t2('Max drift','Største avdrift'),nf(S.cws/S.ctas*60,1)+'°'],[t2('Drift','Avdrift'),nf(Math.asin(Math.min(1,xw/S.ctas))*R2D,1)+'°']]; }},

 {k:'tsd',t:t2('Time, speed, distance and fuel','Tid, fart, distanse og drivstoff'),
  d:t2('Groundspeed turns distance into time, and fuel flow turns time into fuel. Work in minutes: GS ÷ 60 is the NM you cover each minute. Time = distance ÷ GS; fuel = time × fuel flow.',
       'Groundspeed gjør distanse om til tid, og drivstofforbruk gjør tid om til drivstoff. Regn i minutter: GS ÷ 60 er antall NM du flyr hvert minutt. Tid = distanse ÷ GS; drivstoff = tid × forbruk.'),
  fx:t2('time (min) = distance ÷ GS × 60 · fuel = fuel flow × time','tid (min) = distanse ÷ GS × 60 · drivstoff = forbruk × tid'),
  look:t2('The leg from A to B with a mark every 10 minutes, the aircraft flying it, and the fuel used so far.','Leggen fra A til B med et merke hvert 10. minutt, flyet som flyr den, og drivstoffet brukt så langt.'),
  ctl:[{k:'dist',label:t2('Distance','Distanse'),min:10,max:600,step:5,f:v=>v+' NM'},{k:'gs',label:t2('Groundspeed','Groundspeed'),min:60,max:500,step:5,f:v=>v+' kt'},{k:'ff',label:t2('Fuel flow','Forbruk'),min:5,max:3000,step:5,f:v=>v+' kg/h'}],
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const ph=X.ph; const x0=W*.08, x1=W*.92, y=H*.42; const T=S.dist/S.gs*60, fuel=S.ff*T/60;
    U.line(g,x0,y,x1,y,'rgba(244,247,249,.85)',2.2); place(g,x0,y,'A',C.white,{dx:-24}); place(g,x1,y,'B',C.white,{dx:10});
    for(let m=10;m<T;m+=10){ const x=x0+(m/T)*(x1-x0); U.line(g,x,y-8,x,y+8,C.amber,1.6); if(T<120||m%30===0) U.txt(g,m+'′',x,y+24,{al:'center',col:C.amber,size:10.5,mono:true}); }
    const p=red()?.5:((X.tm/8)%1), px=x0+p*(x1-x0); U.plane(g,px,y,90,14,C.white);
    U.pill(g,mins(p*T),px,y-28,{al:'center',col:C.white,size:11.5,mono:true}); U.pill(g,nf(p*S.dist,0)+' NM',px,y+46,{al:'center',col:C.blue,size:11,mono:true});
    const bx=x0, by=H*.68, bw=x1-x0; U.txt(g,L(t2('Fuel used','Drivstoff brukt')),bx,by-10,{col:C.dim,size:11}); U.rr(g,bx,by,bw,14,4); g.fillStyle='rgba(255,255,255,.07)'; g.fill(); U.rr(g,bx,by,bw*p,14,4); g.fillStyle=C.amber; g.fill();
    U.txt(g,nf(fuel*p,0)+' / '+nf(fuel,0)+' kg',bx+bw,by+32,{al:'right',col:C.amber,size:12.5,mono:true});
    note(g,W,H,[{s:S.dist+' NM ÷ '+S.gs+' kt × 60 = '+mins(T)},{s:L(t2('fuel ','drivstoff '))+S.ff+' kg/h × '+nf(T/60,2)+' h = '+nf(fuel,0)+' kg',col:C.amber,w:600}],{right:!ph}); },
  chip:S=>{ const T=S.dist/S.gs*60; return [[t2('NM per minute','NM per minutt'),nf(S.gs/60,2)],[t2('Time','Tid'),mins(T)],[t2('Fuel','Drivstoff'),nf(S.ff*T/60,0)+' kg']]; }},

 {k:'sixty',t:t2('The 1 in 60 rule','1 av 60-regelen'),
  d:t2('1° of error puts you about 1 NM off track for every 60 NM flown. So if you are off track, the <em>track error</em> = off-track ÷ distance flown × 60. First ask <em>why</em> you are off track (a wind different from the forecast, weather or traffic avoidance, ATC vectors) and what you want: to <em>parallel</em> the planned track needs one angle, the track error. To fly back to B needs two: the track error plus the <em>closing angle</em> = off-track ÷ distance to go × 60.',
       '1° feil gir omtrent 1 NM ut av track for hver 60 NM fløyet. Er du ute av track, er <em>trackfeilen</em> = avvik ÷ distanse fløyet × 60. Spør først <em>hvorfor</em> du er ute av track (en annen vind enn prognosen, unnamanøver for vær eller trafikk, vektorer fra ATC) og hva du vil: å fly <em>parallelt</em> med planlagt track krever én vinkel, trackfeilen. Å fly tilbake til B krever to: trackfeilen pluss <em>lukkevinkelen</em> = avvik ÷ distanse igjen × 60.'),
  fx:t2('parallel the track: turn = track error · back to B: turn = track error + closing angle','parallelt med tracken: sving = trackfeil · tilbake til B: sving = trackfeil + lukkevinkel'),
  look:t2('White: the planned track A–B. Green: where you actually went. Amber: the parallel and the line home to B.','Hvitt: planlagt track A–B. Grønt: der du faktisk fløy. Gult: parallellen og linjen inn til B.'),
  seg:[{k:'sxm',label:t2('What do you want?','Hva vil du?'),items:[['back',t2('Fly back to B: two angles','Tilbake til B: to vinkler')],['par',t2('Parallel the track: one angle','Parallelt med tracken: én vinkel')]]}],
  ctl:[{k:'off',label:t2('Off track (+ right)','Ute av track (+ høyre)'),min:-10,max:10,step:.5,f:v=>nf(Math.abs(v),1)+' NM '+(v>=0?L(t2('right','høyre')):L(t2('left','venstre')))},{k:'flown',label:t2('Distance flown','Distanse fløyet'),min:10,max:110,step:1,f:v=>v+' NM'},{k:'odist',label:t2('Leg length','Leggens lengde'),min:60,max:240,step:5,f:v=>v+' NM'}],
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const ph=X.ph, a=X.a; const flown=Math.min(S.flown,S.odist-5), togo=S.odist-flown, o=G.offTrack(S.off,flown,togo);
    const x0=W*.07, x1=W*.93, yc=H*(S.off>=0?.36:.64), kx=(x1-x0)/S.odist, ky=Math.max(1,Math.min(8,Math.floor((H*.24)/Math.max(.5,Math.abs(S.off))/kx)));
    const A=[x0,yc], B=[x1,yc], Pp=[x0+flown*kx,yc+S.off*kx*ky];
    U.line(g,A[0],A[1],B[0],B[1],'rgba(244,247,249,.85)',1.8); place(g,A[0],A[1],'A',C.white,{dx:-22}); place(g,B[0],B[1],'B',C.white,{dx:10});
    const k1=seg(a,0,.4); U.line(g,A[0],A[1],A[0]+(Pp[0]-A[0])*k1,A[1]+(Pp[1]-A[1])*k1,C.green,2.6);
    const par=S.sxm==='par';
    if(a>.4){ U.line(g,Pp[0],Pp[1],x1,Pp[1],par?C.amber:'rgba(240,180,64,.55)',par?2.4:1.4,par?null:[6,5],seg(a,.4,.7)); if(!par) U.line(g,Pp[0],Pp[1],B[0],B[1],C.amber,2.4,null,seg(a,.6,1)); }
    U.line(g,Pp[0],A[1],Pp[0],Pp[1],C.blue,1.4,[3,3]); U.plane(g,Pp[0],Pp[1],90+Math.atan2(Pp[1]-A[1],Pp[0]-A[0])*R2D,13,C.white);
    U.pill(g,nf(Math.abs(S.off),1)+' NM',Pp[0]+8,(A[1]+Pp[1])/2,{col:C.blue,size:11.5,mono:true});
    U.pill(g,'TE '+nf(Math.abs(o.te60),1)+'°',A[0]+(Pp[0]-A[0])*.45,A[1]+(Pp[1]-A[1])*.45+(S.off>=0?18:-18),{al:'center',col:C.green,size:11.5,mono:true});
    if(a>.6&&!par) U.pill(g,'CA '+nf(Math.abs(o.ca60),1)+'°',Pp[0]+(B[0]-Pp[0])*.55,Pp[1]+(B[1]-Pp[1])*.55+(S.off>=0?18:-18),{al:'center',col:C.amber,size:11.5,mono:true,a:seg(a,.6,1)});
    U.txt(g,L(t2('across-track distances drawn ','avstand på tvers vist '))+ky+' ×',x1,H-14,{al:'right',col:C.dim,size:10.5});
    const side=S.off>=0?L(t2('left','til venstre')):L(t2('right','til høyre'));
    note(g,W,H,par?[{s:'TE = '+nf(Math.abs(S.off),1)+' ÷ '+flown+' × 60 = '+nf(Math.abs(o.te60),1)+'°'},{s:L(t2('one angle: turn ','én vinkel: sving '))+nf(Math.abs(o.te60),1)+'° '+side,col:C.amber,w:600},{s:L(t2('stays ','blir liggende '))+nf(Math.abs(S.off),1)+' NM '+L(t2('off, parallel','ute, parallelt'))}]
      :[{s:'TE = '+nf(Math.abs(S.off),1)+' ÷ '+flown+' × 60 = '+nf(Math.abs(o.te60),1)+'°'},{s:'CA = '+nf(Math.abs(S.off),1)+' ÷ '+togo+' × 60 = '+nf(Math.abs(o.ca60),1)+'°'},{s:L(t2('two angles: turn ','to vinkler: sving '))+nf(Math.abs(o.turn60),1)+'° '+side,col:C.amber,w:600}],{top:S.off<0}); },
  chip:S=>{ const flown=Math.min(S.flown,S.odist-5), o=G.offTrack(S.off,flown,S.odist-flown); const par=S.sxm==='par'; return [[t2('Track error','Trackfeil'),nf(Math.abs(o.te60),1)+'°'],[t2('Closing angle','Lukkevinkel'),par?'—':nf(Math.abs(o.ca60),1)+'°'],[t2('Turn','Sving'),nf(Math.abs(par?o.te60:o.turn60),1)+'° '+(S.off>=0?'L':'R')]]; }},

 {k:'desc',t:t2('Climb and descent gradients','Stige- og synkegradienter'),
  d:t2('A 3° path drops about <em>318 ft per NM</em>, close to the rule of thumb of 300 ft per NM (1000 ft every 3 NM). The rate of descent you need grows with groundspeed: for 3°, about <em>GS × 5</em> ft/min. Plan the top of descent from the height to lose. From cruise, with a fixed rate of descent, work out the time, then the distance at the mean groundspeed, using the wind at <em>half the height</em>. Check the FMS with the rule of thumb: 3 NM per 1000 ft, plus about 1 NM per 10 kt of tailwind, plus room to slow down.',
       'En bane på 3° synker omtrent <em>318 ft per NM</em>, nær tommelfingerregelen 300 ft per NM (1000 ft hver 3. NM). Synkehastigheten du trenger øker med groundspeed: for 3° omtrent <em>GS × 5</em> ft/min. Planlegg toppen av nedstigningen ut fra høyden du skal ned. Fra marsjhøyde, med fast synkerate, finn tiden og så distansen med middel-groundspeed, med vinden i <em>halv høyde</em>. Sjekk FMS-en med tommelfingerregelen: 3 NM per 1000 ft, pluss omtrent 1 NM per 10 kt medvind, pluss plass til å sette ned farten.'),
  fx:t2('ft/NM = 6076 × tan(angle) · rate (ft/min) = ft/NM × GS ÷ 60 · distance = height ÷ ft/NM','ft/NM = 6076 × tan(vinkel) · rate (ft/min) = ft/NM × GS ÷ 60 · distanse = høyde ÷ ft/NM'),
  look:t2('The descent path from the top of descent to the runway, with the height lost each NM and the rate of descent you need.','Nedstigningsbanen fra toppen av nedstigningen til rullebanen, med høyden du taper hver NM og synkeraten du trenger.'),
  seg:[{k:'dmode',rebuild:true,label:t2('Plan the descent by','Planlegg nedstigningen etter'),items:[['path',t2('A path angle (3° approach)','En banevinkel (3° innflyging)')],['rate',t2('A rate of descent (top of descent)','En synkerate (toppen av nedstigningen)')]],on:S=>{ if(S.dmode==='rate'&&S.dh<15000) S.dh=30000; if(S.dmode==='path'&&S.dh>12000) S.dh=6000; }}],
  ctl:[{k:'dh',label:t2('Height to lose','Høyde å tape'),min:1000,max:36000,step:500,f:v=>nf(v,0)+' ft'},{k:'dang',label:t2('Path angle','Banevinkel'),min:2,max:6,step:.5,f:v=>nf(v,1)+'°',when:S=>S.dmode!=='rate'},{k:'dgs',label:t2('Groundspeed','Groundspeed'),min:80,max:320,step:10,f:v=>v+' kt',when:S=>S.dmode!=='rate'},
       {k:'drod',label:t2('Rate of descent','Synkerate'),min:500,max:3500,step:100,f:v=>nf(v,0)+' ft/min',when:S=>S.dmode==='rate'},{k:'dtas',label:t2('Mean TAS in the descent','Middel-TAS i nedstigningen'),min:120,max:450,step:10,f:v=>v+' kt',when:S=>S.dmode==='rate'},{k:'dtw',label:t2('Wind at half the height (+ tail)','Vind i halv høyde (+ medvind)'),min:-60,max:80,step:5,f:v=>(v>=0?'+':'−')+Math.abs(v)+' kt',when:S=>S.dmode==='rate'}],
  calc(S){ if(S.dmode==='rate'){ const gs=Math.max(40,S.dtas+S.dtw), t=S.dh/S.drod, dist=gs*t/60, fpn=S.dh/dist; return {rate:true,gs,t,dist,fpn,rod:S.drod,rule:S.dh/1000*3+S.dtw/10}; }
    const fpn=6076*Math.tan(S.dang*D2R), dist=S.dh/fpn; return {rate:false,gs:S.dgs,t:dist/S.dgs*60,dist,fpn,rod:fpn*S.dgs/60}; },
  draw(g,W,H,S,X){ const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#16273a'); sky.addColorStop(1,'#0b1218'); g.fillStyle=sky; g.fillRect(0,0,W,H); const ph=X.ph, a=X.a;
    const c=this.calc(S), fpn=c.fpn, dist=c.dist, rod=c.rod; const x0=W*.2, x1=W*.9, yg=H*.8, yt=H*.3; const kx=(x1-x0)/Math.max(dist,40/3), ky=(yg-yt)/Math.max(12000,S.dh);
    g.fillStyle='#10181d'; g.fillRect(0,yg,W,H-yg); U.line(g,0,yg,W,yg,'rgba(200,215,225,.35)',1.2); U.rr(g,x1-6,yg-3,60,6,2); g.fillStyle='#3a434b'; g.fill();
    for(let n=0;n<=Math.max(dist,13);n+=(dist>30?5:1)){ const x=x1-n*kx; if(x<x0-20) break; U.line(g,x,yg,x,yg+6,C.dim,1); if(n%(dist>30?10:2)===0) U.txt(g,nf(n,0),x,yg+20,{al:'center',col:C.dim,size:10,mono:true}); }
    U.txt(g,L(t2('NM to go','NM igjen')),x1,yg+36,{al:'right',col:C.dim,size:10});
    const T0=[x1-dist*kx,yg-S.dh*ky]; const k=seg(a,0,.7);
    U.line(g,T0[0],T0[1],T0[0]+(x1-T0[0])*k,T0[1]+(yg-T0[1])*k,C.green,3);
    U.line(g,x0-20,T0[1],T0[0],T0[1],'rgba(244,247,249,.5)',1.4,[6,5]); U.txt(g,nf(S.dh,0)+' ft',Math.max(8,T0[0]-90),T0[1]+18,{col:C.white,size:11.5,mono:true});
    U.dot(g,T0[0],T0[1],5,C.amber); U.pill(g,'TOD '+nf(dist,1)+' NM',T0[0],T0[1]-20,{al:'center',col:C.amber,size:11.5,mono:true,fit:W});
    const pp=red()?.5:((X.tm/7)%1); const px=T0[0]+(x1-T0[0])*pp, py=T0[1]+(yg-T0[1])*pp; U.plane(g,px,py,90+S.dang*3,12,C.white);
    if(c.rate){ const hx=T0[0]+(x1-T0[0])*.5, hy=T0[1]+(yg-T0[1])*.5; U.dot(g,hx,hy,4,C.blue); U.pill(g,L(t2('½ height: ','½ høyde: '))+(S.dtw>=0?'+':'−')+Math.abs(S.dtw)+' kt',hx+10,hy-14,{col:C.blue,size:11,mono:true,fit:W});
      note(g,W,H,[{s:L(t2('time ','tid '))+nf(S.dh,0)+' ÷ '+nf(S.drod,0)+' = '+nf(c.t,1)+' min'},{s:'GS '+S.dtas+(S.dtw>=0?' + ':' − ')+Math.abs(S.dtw)+' = '+nf(c.gs,0)+' kt'},{s:L(t2('distance ','distanse '))+nf(c.gs,0)+' × '+nf(c.t,1)+' ÷ 60 = '+nf(dist,1)+' NM',col:C.green,w:600},{s:L(t2('gross check: 3 × ','grovsjekk: 3 × '))+nf(S.dh/1000,1)+(S.dtw>=0?' + ':' − ')+nf(Math.abs(S.dtw)/10,0)+' ≈ '+nf(c.rule,0)+' NM',col:C.dim}],{top:true,right:true}); }
    else note(g,W,H,[{s:nf(S.dang,1)+'° → '+nf(fpn,0)+' ft/NM  ('+L(t2('rule ','regel '))+nf(S.dang*100,0)+')'},{s:L(t2('rate ','rate '))+nf(fpn,0)+' × '+S.dgs+' ÷ 60 = '+nf(rod,0)+' ft/min',col:C.green,w:600},{s:L(t2('time ','tid '))+mins(dist/S.dgs*60)}],{top:true,right:true}); },
  chip(S){ const c=this.calc(S); if(c.rate) return [[t2('Time','Tid'),nf(c.t,1)+' min'],[t2('Mean GS','Middel-GS'),nf(c.gs,0)+' kt'],[t2('TOD distance','TOD-distanse'),nf(c.dist,1)+' NM'],[t2('Gross check','Grovsjekk'),nf(c.rule,0)+' NM']];
    return [['ft/NM',nf(c.fpn,0)],[t2('Rate','Rate'),nf(c.rod,0)+' ft/min'],[t2('Distance','Distanse'),nf(c.dist,1)+' NM'],[t2('Gradient','Gradient'),nf(Math.tan(S.dang*D2R)*100,1)+' %']]; }},

 {k:'petpnr',t:t2('PET and PNR','PET og PNR'),
  d:t2('The <em>point of equal time</em> (PET) is where going on to B takes as long as returning to A; with a headwind out it moves towards B. The <em>point of no return</em> (PNR) is the furthest point from which you can still get back to A with your safe endurance.',
       '<em>Point of equal time</em> (PET) er der det tar like lang tid å fortsette til B som å snu til A; med motvind ut flytter det seg mot B. <em>Point of no return</em> (PNR) er det lengste punktet du kan fly til og fortsatt komme tilbake til A med sikker utholdenhet.'),
  fx:t2('PET distance = D × H ÷ (O + H) · PNR time = E × H ÷ (O + H)   (O = GS on, H = GS home)','PET-distanse = D × H ÷ (O + H) · PNR-tid = E × H ÷ (O + H)   (O = GS ut, H = GS hjem)'),
  look:t2('Left: time to continue (falling) and time to return (rising); they cross at the PET. Right: the out-and-back time against distance; it reaches your endurance at the PNR.','Venstre: tid å fortsette (synkende) og tid å snu (stigende); de krysser i PET. Høyre: tid ut og tilbake mot distanse; den når utholdenheten i PNR.'),
  ctl:[{k:'pD',label:t2('Distance A–B','Distanse A–B'),min:200,max:2000,step:50,f:v=>v+' NM'},{k:'pO',label:t2('GS on (towards B)','GS ut (mot B)'),min:150,max:600,step:10,f:v=>v+' kt'},{k:'pH',label:t2('GS home (towards A)','GS hjem (mot A)'),min:150,max:600,step:10,f:v=>v+' kt'},{k:'pE',label:t2('Safe endurance','Sikker utholdenhet'),min:1,max:10,step:.25,f:v=>nf(v,2)+' h'}],
  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a; const pet=G.pet(S.pD,S.pO,S.pH,S.pO), pnr=G.pnr(S.pE,S.pO,S.pH);
    const panel=(x,y,w,h,title,fn)=>{ U.panel(g,x,y,w,h,{r:8}); U.txt(g,title,x+12,y+20,{col:C.white,size:12.5,w:600}); fn(x+40,y+34,w-56,h-66); };
    const gw=ph?W-20:(W-30)/2, gh=ph?(H-30)/2:H-20;
    panel(10,10,gw,gh,'PET · '+nf(pet.dist,0)+' NM, '+mins(pet.dist/S.pO*60),(x,y,w,h)=>{ const tmax=Math.max(S.pD/S.pO,S.pD/S.pH)*60, XS=d=>x+d/S.pD*w, YS=t=>y+h-t/tmax*h;
      U.line(g,x,y+h,x+w,y+h,'rgba(255,255,255,.25)',1); U.line(g,x,y,x,y+h,'rgba(255,255,255,.25)',1);
      U.line(g,XS(0),YS(S.pD/S.pO*60),XS(S.pD),YS(0),C.green,2.6,null,seg(a,0,.5)); U.line(g,XS(0),YS(0),XS(S.pD),YS(S.pD/S.pH*60),C.amber,2.6,null,seg(a,.2,.7));
      U.txt(g,L(t2('time on to B','tid videre til B')),XS(0)+4,YS(S.pD/S.pO*60)+14,{col:C.green,size:10.5}); U.txt(g,L(t2('time back to A','tid tilbake til A')),XS(S.pD)-4,YS(S.pD/S.pH*60)+14,{al:'right',col:C.amber,size:10.5});
      const px=XS(pet.dist), py=YS(pet.dist/S.pH*60); if(a>.6){ U.line(g,px,py,px,y+h,'rgba(244,247,249,.6)',1,[3,3]); U.dot(g,px,py,5,C.white); U.pill(g,'PET '+nf(pet.dist,0)+' NM',px,y+h+16,{al:'center',col:C.white,size:11,mono:true}); }
      U.txt(g,'A',x,y+h+16,{al:'center',col:C.dim,size:10.5}); U.txt(g,'B',x+w,y+h+16,{al:'center',col:C.dim,size:10.5}); });
    panel(ph?10:20+gw,ph?20+gh:10,gw,gh,'PNR · '+nf(pnr.dist,0)+' NM, '+mins(pnr.t),(x,y,w,h)=>{ const dmax=Math.max(pnr.dist*1.3,S.pD*.3), tmax=S.pE*60*1.25, XS=d=>x+d/dmax*w, YS=t=>y+h-t/tmax*h;
      U.line(g,x,y+h,x+w,y+h,'rgba(255,255,255,.25)',1); U.line(g,x,y,x,y+h,'rgba(255,255,255,.25)',1);
      U.line(g,x,YS(S.pE*60),x+w,YS(S.pE*60),C.red,1.6,[6,4]); U.txt(g,L(t2('safe endurance','sikker utholdenhet')),x+w,YS(S.pE*60)-6,{al:'right',col:C.red,size:10.5});
      const tt=d=>(d/S.pO+d/S.pH)*60; U.line(g,XS(0),YS(0),XS(dmax),YS(tt(dmax)),C.blue,2.6,null,seg(a,.2,.7)); U.txt(g,L(t2('out + back','ut + tilbake')),XS(dmax*.55),YS(tt(dmax*.55))-8,{col:C.blue,size:10.5});
      const px=XS(pnr.dist), py=YS(S.pE*60); if(a>.6){ U.line(g,px,py,px,y+h,'rgba(244,247,249,.6)',1,[3,3]); U.dot(g,px,py,5,C.white); U.pill(g,'PNR '+nf(pnr.dist,0)+' NM',px,y+h+16,{al:'center',col:C.white,size:11,mono:true}); } }); },
  chip:null},

 {k:'fix',t:t2('Fixing your position','Å bestemme posisjonen'),
  d:t2('From the last fix you plot a <em>DR position</em> with your heading, TAS, the forecast wind and the time flown. A <em>fix</em> from two position lines, for example a VOR radial and a DME range, shows where you really are. The line from the last fix to the new one is the <em>track made good</em>; its length gives the real groundspeed, so you can find the actual wind and revise the ETA.',
       'Fra forrige fix plotter du en <em>DR-posisjon</em> med kurs, TAS, prognosevinden og tiden fløyet. En <em>fix</em> fra to posisjonslinjer, for eksempel en VOR-radial og en DME-avstand, viser hvor du faktisk er. Linjen fra forrige fix til den nye er <em>track made good</em>; lengden gir den virkelige groundspeeden, så du kan finne den faktiske vinden og rette ETA.'),
  fx:t2('GS = distance made good ÷ time · revised ETA = time now + distance to go ÷ GS','GS = distanse fløyet over bakken ÷ tid · ny ETA = tid nå + distanse igjen ÷ GS'),
  look:t2('From the last fix: the DR position (dashed blue) with the forecast wind, the fix where the radial and the DME arc cross, and the track made good (green).','Fra forrige fix: DR-posisjonen (stiplet blå) med prognosevinden, fixen der radialen og DME-buen krysser, og track made good (grønn).'),
  ctl:[{k:'awd',label:t2('Actual wind from','Faktisk vind fra'),min:1,max:360,step:5,f:v=>d3(v)+'°'},{k:'aws',label:t2('Actual wind speed','Faktisk vindstyrke'),min:0,max:80,step:1,f:v=>v+' kt'}],
  calc(S){ const tas=150, trk=90, fwd=270, fws=20, t=30, dist=150; const h=G.headingFor(tas,trk,fwd,fws), act=G.trackFrom(tas,h.hdg,S.awd,S.aws);
    const dr=[Math.sin(trk*D2R)*h.gs*t/60,Math.cos(trk*D2R)*h.gs*t/60], fx=[Math.sin(act.trk*D2R)*act.gs*t/60,Math.cos(act.trk*D2R)*act.gs*t/60];
    const togo=Math.hypot(dist-fx[0],-fx[1]), err=Math.hypot(fx[0]-dr[0],fx[1]-dr[1]); return {tas,trk,fwd,fws,t,dist,h,act,dr,fx,togo,err,etaPlan:dist/h.gs*60,etaNew:t+togo/act.gs*60}; },
  draw(g,W,H,S,X){ bg(g,W,H); U.grid(g,W,H,40); const ph=X.ph, a=X.a, c=this.calc(S); const x0=W*.08, x1=W*.92, yc=H*.5, k=(x1-x0)/c.dist; const P2=v=>[x0+v[0]*k,yc-v[1]*k];
    const A=[x0,yc], B=[x1,yc]; U.line(g,A[0],A[1],B[0],B[1],'rgba(244,247,249,.75)',1.6); place(g,A[0],A[1],L(t2('last fix','forrige fix')),C.white,{dx:-8,al:'right'}); place(g,B[0],B[1],'B',C.white,{dx:10});
    const dr=P2(c.dr), fx=P2(c.fx);
    U.line(g,A[0],A[1],dr[0],dr[1],C.blue,2,[6,5],seg(a,0,.3)); U.dot(g,dr[0],dr[1],5,'rgba(0,0,0,0)',C.blue,2); U.txt(g,'DR',dr[0]+8,dr[1]-8,{col:C.blue,size:11.5,w:700});
    /* position lines: a VOR radial and a DME arc through the fix */
    const vor=[x0+c.dist*.55*k,yc-c.dist*.42*k]; U.dot(g,vor[0],vor[1],5,C.violet); U.txt(g,'VOR/DME',vor[0]+8,vor[1]-6,{col:C.violet,size:11});
    const kk=seg(a,.3,.7); const dx=fx[0]-vor[0], dy=fx[1]-vor[1], rr=Math.hypot(dx,dy), ang=Math.atan2(dy,dx);
    g.save(); g.globalAlpha=kk; g.strokeStyle=C.violet; g.lineWidth=1.6; g.beginPath(); g.arc(vor[0],vor[1],rr,ang-.35,ang+.35); g.stroke(); g.restore();
    U.line(g,vor[0],vor[1],vor[0]+dx*1.35,vor[1]+dy*1.35,C.violet,1.6,[2,3],kk);
    const k3=seg(a,.6,1); U.line(g,A[0],A[1],A[0]+(fx[0]-A[0])*k3,A[1]+(fx[1]-A[1])*k3,C.green,2.6);
    if(k3>.9){ U.dot(g,fx[0],fx[1],6,C.green,'#0b1116',1.5); U.pill(g,'FIX',fx[0]+10,fx[1]+(fx[1]>yc?14:-14),{col:C.green,size:11,mono:true}); U.line(g,fx[0],fx[1],B[0],B[1],'rgba(240,180,64,.8)',1.6,[5,4]); }
    note(g,W,H,[{s:L(t2('forecast W/V ','prognose vind '))+d3(c.fwd)+'/'+c.fws+' · HDG '+d3(c.h.hdg)+'° · TAS '+c.tas},{s:L(t2('after 30 min: TMG ','etter 30 min: TMG '))+d3(c.act.trk)+'° · GS '+nf(c.act.gs,0)+' kt',col:C.green,w:600},{s:'ETA B: '+L(t2('planned ','planlagt '))+mins(c.etaPlan)+' → '+L(t2('revised ','ny '))+mins(c.etaNew),col:C.amber}],{right:true}); },
  chip(S){ const c=this.calc(S); return [[t2('DR to fix','DR til fix'),nf(c.err,1)+' NM'],['TMG',d3(c.act.trk)+'°'],['GS',nf(c.act.gs,0)+' kt'],[t2('Revised ETA','Ny ETA'),'+'+mins(c.etaNew)]]; }}
 ]};

const CHAPTERS=[ch1,ch2,ch3,ch4,ch5];

/* =====================================================================================
   KEY CONCEPTS: one card per step, in the order of the course (basics first)
   ===================================================================================== */
const {sv,tx,ar}=KCS;
const ILL={
 shape:()=>sv(`<circle cx="100" cy="34" r="24" fill="#1d3a52" stroke="#7FB2E5"/><ellipse cx="100" cy="34" rx="24" ry="6" fill="none" stroke="#F0B440" stroke-width="1.4"/><line x1="100" y1="2" x2="100" y2="66" stroke="#eef3f7" stroke-width="1.4"/>${tx(132,20,'23.4°','#F0B440','start',9)}`),
 latlon:()=>sv(`<circle cx="100" cy="34" r="26" fill="#1d3a52" stroke="#7FB2E5"/><path d="M74,34 Q100,42 126,34" stroke="#F0B440" stroke-width="2" fill="none"/><path d="M112,39 Q116,24 110,12" stroke="#71CC93" stroke-width="2.4" fill="none"/><circle cx="110" cy="12" r="3" fill="#fff"/>${tx(140,16,'lat','#71CC93','start',9)}${tx(140,44,'long','#F0B440','start',9)}`),
 gc:()=>sv(`<circle cx="100" cy="34" r="26" fill="#1d3a52" stroke="#7FB2E5"/><ellipse cx="100" cy="34" rx="26" ry="11" transform="rotate(-30 100 34)" fill="rgba(127,178,229,.2)" stroke="#7FB2E5" stroke-width="2"/><ellipse cx="100" cy="20" rx="20" ry="5" fill="none" stroke="#F0B440" stroke-width="1.6"/><circle cx="100" cy="34" r="2" fill="#fff"/>`),
 rhumb:()=>sv(`<path d="M20,52 Q100,4 180,52" stroke="#7FB2E5" stroke-width="2.4" fill="none"/><line x1="20" y1="52" x2="180" y2="52" stroke="#F0B440" stroke-width="2" stroke-dasharray="5 4"/>${tx(100,24,'GC','#7FB2E5','middle',9)}${tx(100,62,'RL','#F0B440','middle',9)}`),
 nm:()=>sv(`<path d="M40,58 A60,60 0 0 1 100,8" stroke="#71CC93" stroke-width="3" fill="none"/>${tx(108,20,"1′ = 1 NM",'#eef3f7','start',10)}${tx(108,40,'1° = 60 NM','#F0B440','start',10)}`),
 dep:()=>sv(`<line x1="70" y1="60" x2="96" y2="4" stroke="#71CC93"/><line x1="130" y1="60" x2="104" y2="4" stroke="#71CC93"/><line x1="72" y1="56" x2="128" y2="56" stroke="#F0B440" stroke-width="2.6"/><line x1="84" y1="30" x2="116" y2="30" stroke="#7FC6EE" stroke-width="2.6"/>${tx(140,32,'× cos lat','#7FC6EE','start',9)}`),
 conv:()=>sv(`<line x1="50" y1="62" x2="96" y2="4" stroke="#c9d2da"/><line x1="150" y1="62" x2="104" y2="4" stroke="#c9d2da"/><path d="M62,50 Q100,30 138,50" stroke="#7FB2E5" stroke-width="2" fill="none"/>${tx(100,24,'γ','#F0B440','middle',13)}`),
 true:()=>sv(`<circle cx="100" cy="34" r="26" fill="none" stroke="#5e6d7c"/>${ar(100,34,100,6,'#eef3f7')}${ar(100,34,124,22,'#7FC6EE')}${tx(132,18,'060°','#F0B440','start',9)}`),
 var:()=>sv(`${ar(90,60,90,6,'#eef3f7')}${ar(90,60,106,8,'#B9A3F2')}${tx(78,14,'TN','#eef3f7','end',9)}${tx(112,14,'MN','#B9A3F2','start',9)}${tx(140,40,'E least','#B9A3F2','start',9)}`),
 dev:()=>sv(`${tx(22,38,'T','#eef3f7','middle',12)}${ar(32,34,62,34,'#B9A3F2')}${tx(76,38,'M','#B9A3F2','middle',12)}${ar(88,34,118,34,'#F0B440')}${tx(132,38,'C','#F0B440','middle',12)}${tx(46,24,'var','#B9A3F2','middle',8)}${tx(104,24,'dev','#F0B440','middle',8)}`),
 field:()=>sv(`<circle cx="100" cy="34" r="16" fill="#1d3a52" stroke="#7FB2E5"/><path d="M100,18 C60,-10 40,70 100,50" stroke="#7FB2E5" fill="none"/><path d="M100,18 C140,-10 160,70 100,50" stroke="#7FB2E5" fill="none"/><line x1="146" y1="26" x2="166" y2="40" stroke="#fff" stroke-width="2"/>${tx(170,52,'dip','#eef3f7','start',8)}`),
 cerr:()=>sv(`<rect x="40" y="18" width="120" height="28" rx="4" fill="#0a0e12"/>${tx(100,38,'N','#f1ead4','middle',12)}<line x1="100" y1="14" x2="100" y2="50" stroke="#F0B440" stroke-width="2"/>${tx(100,62,'UNOS · ANDS','#eef3f7','middle',8)}`),
 arc:()=>sv(`<circle cx="70" cy="34" r="22" fill="none" stroke="#c9d2da"/><line x1="70" y1="34" x2="70" y2="14" stroke="#eef3f7" stroke-width="1.6"/><line x1="70" y1="34" x2="84" y2="40" stroke="#eef3f7" stroke-width="1.6"/>${tx(110,28,'15° = 1 h','#F0B440','start',10)}${tx(110,46,'1° = 4 min','#eef3f7','start',10)}`),
 lmt:()=>sv(`<rect x="10" y="10" width="180" height="44" fill="#14283a" stroke="#5e6d7c"/><rect x="10" y="10" width="70" height="44" fill="rgba(0,0,0,.45)"/><line x1="130" y1="10" x2="130" y2="54" stroke="#F0B440" stroke-width="2"/><line x1="186" y1="10" x2="186" y2="54" stroke="#EC5A47" stroke-dasharray="3 3"/>${tx(134,22,'12','#F0B440','start',9)}`),
 season:()=>sv(`<circle cx="100" cy="34" r="24" fill="#1d3a52"/><path d="M100,10 A24,24 0 0 1 100,58 Z" fill="#3c6a8f"/><ellipse cx="100" cy="22" rx="18" ry="4" fill="none" stroke="#F0B440" stroke-width="2"/>${tx(140,40,'23.4°','#F0B440','start',9)}`),
 twi:()=>sv(`<line x1="10" y1="22" x2="190" y2="22" stroke="#ffd68c"/><line x1="10" y1="34" x2="190" y2="34" stroke="#F0B440" stroke-dasharray="3 3"/><line x1="10" y1="46" x2="190" y2="46" stroke="#7FC6EE" stroke-dasharray="3 3"/><path d="M30,22 L170,58" stroke="#ffd68c" stroke-dasharray="2 3"/>${tx(186,32,'−6°','#F0B440','end',8)}${tx(186,44,'−12°','#7FC6EE','end',8)}`),
 scale:()=>sv(`<rect x="30" y="18" width="140" height="18" fill="#f0ecdc"/>${[0,1,2,3,4,5,6,7].map(i=>`<line x1="${30+i*20}" y1="18" x2="${30+i*20}" y2="26" stroke="#1a2026"/>`).join('')}${tx(100,52,'1:500 000','#eef3f7','middle',10)}`),
 props:()=>sv(`<rect x="12" y="10" width="54" height="44" fill="#14283a"/><rect x="73" y="10" width="54" height="44" fill="#14283a"/><rect x="134" y="10" width="54" height="44" fill="#14283a"/><circle cx="39" cy="26" r="5" fill="none" stroke="#F0B440"/><circle cx="39" cy="44" r="3" fill="none" stroke="#F0B440"/><circle cx="100" cy="32" r="4" fill="none" stroke="#F0B440"/><circle cx="161" cy="32" r="4" fill="none" stroke="#F0B440"/>`),
 merc:()=>sv(`${[20,50,80,110,140,170].map(x=>`<line x1="${x}" y1="6" x2="${x}" y2="58" stroke="#5e6d7c"/>`).join('')}${[52,40,24,6].map(y=>`<line x1="10" y1="${y}" x2="190" y2="${y}" stroke="#5e6d7c"/>`).join('')}<line x1="30" y1="50" x2="170" y2="16" stroke="#F0B440" stroke-width="2" stroke-dasharray="5 3"/><path d="M30,50 Q90,2 170,16" stroke="#7FB2E5" stroke-width="2" fill="none"/>`),
 lambert:()=>sv(`<path d="M20,60 L60,6 M70,62 L90,6 M130,62 L110,6 M180,60 L140,6" stroke="#5e6d7c"/><path d="M10,44 Q100,26 190,44" stroke="#F0B440" fill="none" stroke-width="1.6"/><path d="M10,24 Q100,8 190,24" stroke="#F0B440" fill="none" stroke-width="1.6"/><line x1="30" y1="50" x2="170" y2="20" stroke="#7FB2E5" stroke-width="2.2"/>`),
 polar:()=>sv(`<circle cx="100" cy="32" r="28" fill="none" stroke="#5e6d7c"/><circle cx="100" cy="32" r="14" fill="none" stroke="#5e6d7c"/>${[0,45,90,135].map(a=>`<line x1="${100+28*Math.cos(a*D2R)}" y1="${32+28*Math.sin(a*D2R)}" x2="${100-28*Math.cos(a*D2R)}" y2="${32-28*Math.sin(a*D2R)}" stroke="#5e6d7c"/>`).join('')}${ar(140,40,140,10,'#71CC93')}${tx(146,14,'GN','#71CC93','start',9)}`),
 plot:()=>sv(`<line x1="40" y1="60" x2="52" y2="6" stroke="#c9d2da"/><line x1="160" y1="60" x2="148" y2="6" stroke="#c9d2da"/><circle cx="46" cy="36" r="4" fill="#B9A3F2"/><line x1="46" y1="36" x2="154" y2="34" stroke="#71CC93" stroke-width="2.4"/><line x1="46" y1="36" x2="154" y2="18" stroke="#EC5A47" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M146,30 L162,34 L146,38 Z" fill="#eef3f7"/>${tx(100,56,'conv or CA?','#F0B440','middle',9)}`),
 speeds:()=>sv(`<rect x="20" y="12" width="80" height="8" rx="2" fill="#7FC6EE"/><rect x="20" y="28" width="120" height="8" rx="2" fill="#71CC93"/>${tx(106,20,'CAS','#7FC6EE','start',9)}${tx(146,36,'TAS','#71CC93','start',9)}${tx(20,54,'+2 % / 1000 ft','#eef3f7','start',9)}`),
 tri:()=>sv(`${ar(60,58,84,8,'#7FC6EE')}${ar(84,8,108,16,'#F0B440')}${ar(60,58,108,16,'#71CC93')}${tx(120,20,'W/V','#F0B440','start',9)}${tx(40,30,'HDG','#7FC6EE','start',8)}`),
 comp:()=>sv(`${ar(100,60,100,6,'#c9d2da')}${ar(150,12,104,34,'#F0B440')}${ar(150,34,104,34,'#7FC6EE')}${ar(100,12,100,30,'#EC5A47')}${tx(156,40,'cross','#7FC6EE','start',8)}`),
 tsd:()=>sv(`<line x1="16" y1="30" x2="184" y2="30" stroke="#eef3f7" stroke-width="2"/>${[50,84,118,152].map(x=>`<line x1="${x}" y1="24" x2="${x}" y2="36" stroke="#F0B440"/>`).join('')}${tx(100,52,'T = D ÷ GS','#eef3f7','middle',10)}`),
 sixty:()=>sv(`<line x1="16" y1="46" x2="184" y2="46" stroke="#c9d2da"/>${ar(16,46,184,22,'#71CC93')}<line x1="184" y1="46" x2="184" y2="22" stroke="#F0B440" stroke-width="1.6"/>${tx(100,58,'60 NM','#8b99a7','middle',8)}${tx(178,36,'1 NM','#F0B440','end',8)}`),
 desc:()=>sv(`<line x1="10" y1="56" x2="190" y2="56" stroke="#5e6d7c"/><line x1="20" y1="10" x2="180" y2="56" stroke="#71CC93" stroke-width="2.4"/>${tx(110,24,'3° ≈ 300 ft/NM','#eef3f7','start',9)}`),
 pet:()=>sv(`<line x1="16" y1="34" x2="184" y2="34" stroke="#c9d2da" stroke-width="2"/><circle cx="16" cy="34" r="4" fill="#eef3f7"/><circle cx="184" cy="34" r="4" fill="#eef3f7"/><path d="M108,30 L102,18 L114,18 Z" fill="#7FB2E5"/><path d="M140,38 L134,50 L146,50 Z" fill="#F0B440"/>${tx(108,14,'PET','#7FB2E5','middle',8)}${tx(140,60,'PNR','#F0B440','middle',8)}`),
 fix:()=>sv(`<line x1="16" y1="34" x2="184" y2="34" stroke="#c9d2da"/><line x1="16" y1="34" x2="110" y2="34" stroke="#7FC6EE" stroke-dasharray="4 3" stroke-width="2"/><line x1="16" y1="34" x2="104" y2="50" stroke="#71CC93" stroke-width="2.4"/><circle cx="104" cy="50" r="4" fill="#71CC93"/><path d="M130,10 A40,40 0 0 1 120,52" stroke="#B9A3F2" fill="none"/>`)};
/* the short line on each card and the deeper text (Deep dive) */
const CARD={
 shape:[t2('The Earth is nearly a sphere, turning west to east once a day about a tilted axis.','Jorden er nesten en kule som roterer fra vest mot øst én gang i døgnet om en skrå akse.'),t2('It is flattened by about 1/298 (WGS-84); navigation uses a sphere, 21 600 NM round.','Den er flattrykt med omtrent 1/298 (WGS-84); i navigasjon brukes en kule som er 21 600 NM rundt.')],
 latlon:[t2('Latitude is the angle north or south of the equator; longitude the angle east or west of Greenwich.','Bredde er vinkelen nord eller sør for ekvator; lengde er vinkelen øst eller vest for Greenwich.'),t2('Both are measured at the centre of the Earth: latitude 0–90°, longitude 0–180°.','Begge måles i jordens sentrum: bredde 0–90°, lengde 0–180°.')],
 gc:[t2('A great circle’s plane passes through the Earth’s centre; a small circle’s does not.','Planet til en storsirkel går gjennom jordens sentrum; en småsirkel sitt gjør det ikke.'),t2('The equator and all meridians are great circles; every other parallel is a small circle. The shortest route lies on a great circle.','Ekvator og alle meridianer er storsirkler; alle andre paralleller er småsirkler. Den korteste ruten ligger på en storsirkel.')],
 rhumb:[t2('A great circle is shortest but its track changes; a rhumb line keeps one track but is longer.','En storsirkel er kortest, men tracken endrer seg; en loksodrom holder én track, men er lengre.'),t2('The great circle lies on the pole side of the rhumb line. They coincide along the equator and along a meridian.','Storsirkelen ligger på polsiden av loksodromen. De faller sammen langs ekvator og langs en meridian.')],
 nm:[t2('One nautical mile is one minute of arc, so one degree of latitude is 60 NM.','Én nautisk mil er ett bueminutt, så én breddegrad er 60 NM.'),t2('1 NM = 1852 m. Distance along a meridian = change of latitude in minutes.','1 NM = 1852 m. Distanse langs en meridian = endring i bredde i minutter.')],
 dep:[t2('Departure, the east–west distance, is Δlong in minutes × cos(latitude).','Departure, avstanden øst–vest, er Δlengde i minutter × cos(bredde).'),t2('At 60° a degree of longitude is 30 NM; at the pole it is nothing.','På 60° er én lengdegrad 30 NM; ved polen er den null.')],
 conv:[t2('Convergency, the angle between two meridians, is about Δlong × sin(mean latitude).','Konvergens, vinkelen mellom to meridianer, er omtrent Δlengde × sin(middelbredde).'),t2('The great-circle track changes by the convergency. The conversion angle, half of it, separates the great circle from the rhumb line at each end. Halfway along, the great-circle track equals the rhumb track: a quick way to rule out wrong answers.','Storsirkeltracken endrer seg med konvergensen. Konverteringsvinkelen, halvparten, skiller storsirkelen fra loksodromen i hver ende. Halvveis er storsirkeltracken lik loksodromtracken: en rask måte å luke ut gale svar på.')],
 true:[t2('Directions are measured clockwise from north, in three figures from 001 to 360.','Retninger måles med klokka fra nord, med tre sifre fra 001 til 360.'),t2('True north is along your meridian to the geographic North Pole.','Rettvisende nord er langs meridianen din mot den geografiske nordpolen.')],
 var:[t2('Variation is the angle between true and magnetic north and changes with position.','Misvisning er vinkelen mellom rettvisende og magnetisk nord og endrer seg med posisjonen.'),t2('Variation east, magnetic least; variation west, magnetic best. Isogonals join equal variation; the agonic line has none.','Østlig misvisning, magnetisk minst; vestlig misvisning, magnetisk størst. Isogoner binder sammen lik misvisning; agonen har ingen.')],
 dev:[t2('Deviation is the aircraft’s own error between magnetic and compass north.','Deviasjon er flyets egen feil mellom magnetisk nord og kompassnord.'),t2('It depends on heading and is listed on the deviation card. Chain: True, Variation, Magnetic, Deviation, Compass.','Den avhenger av kursen og står på deviasjonskortet. Kjeden: Rettvisende, Misvisning, Magnetisk, Deviasjon, Kompass.')],
 field:[t2('Only the horizontal part of the Earth’s field turns a compass, and it fades near the magnetic poles.','Bare den horisontale delen av jordens magnetfelt dreier et kompass, og den blir svak nær de magnetiske polene.'),t2('Dip is zero at the magnetic equator and 90° at the poles: tan(dip) = 2 tan(magnetic latitude).','Inklinasjonen er null ved den magnetiske ekvator og 90° ved polene: tan(inkl.) = 2 tan(magnetisk bredde).')],
 cerr:[t2('Turning through north the compass lags, through south it leads; accelerating east or west shows a false turn north.','Svinger du gjennom nord, henger kompasset etter, gjennom sør ligger det foran; akselererer du på øst eller vest, viser det en falsk sving mot nord.'),t2('Northern hemisphere: undershoot north, overshoot south (UNOS); accelerate north, decelerate south (ANDS). Reversed in the south.','Nordlige halvkule: rett ut før nord, etter sør (UNOS); akselerer = nord, brems = sør (ANDS). Motsatt i sør.')],
 arc:[t2('The Earth turns 15° an hour, so 1° of longitude is four minutes of time.','Jorden dreier 15° i timen, så 1° lengde er fire minutter.'),t2('Places further east see noon earlier.','Steder lenger øst har middag tidligere.')],
 lmt:[t2('Local mean time is UTC plus east longitude (minus west), turned into time.','Lokal middeltid er UTC pluss østlig lengde (minus vestlig), regnet om til tid.'),t2('Countries use standard time for a zone; the date changes at the date line near 180°.','Land bruker standardtid for en sone; datoen skifter ved datolinjen nær 180°.')],
 season:[t2('The Sun’s declination swings ±23.4° through the year, which sets the length of the day.','Solas deklinasjon svinger ±23,4° gjennom året, og det bestemmer hvor lang dagen er.'),t2('Beyond 66.6° the Sun can stay up or down all day; at the equinoxes day and night are equal.','Nord for 66,6° kan sola stå over eller under horisonten hele døgnet; ved jevndøgn er dag og natt like lange.')],
 twi:[t2('Civil twilight lasts until the Sun is 6° below the horizon.','Borgerlig skumring varer til sola er 6° under horisonten.'),t2('Nautical ends at 12°, astronomical at 18°. Twilight is short in the tropics and long at high latitude.','Nautisk slutter ved 12°, astronomisk ved 18°. Skumringen er kort i tropene og lang på høy bredde.')],
 scale:[t2('Ground distance = chart distance × the scale number: at 1:500 000, 1 cm is 5 km.','Avstand på bakken = avstand på kartet × målestokktallet: i 1:500 000 er 1 cm 5 km.'),t2('A bigger number means a smaller scale and more ground on the chart.','Et større tall betyr mindre målestokk og mer terreng på kartet.')],
 props:[t2('Aviation charts are conformal: angles and small shapes are right, but the scale varies.','Flykart er konforme: vinkler og små former er riktige, men målestokken varierer.'),t2('Each projection then decides whether rhumb lines or great circles come out straight.','Hver projeksjon bestemmer så om loksodromer eller storsirkler blir rette.')],
 merc:[t2('Mercator: rhumb lines are straight, and the scale grows with sec(latitude).','Mercator: loksodromer er rette, og målestokken vokser med sec(bredde).'),t2('Meridians are parallel; great circles curve towards the nearer pole.','Meridianene er parallelle; storsirkler krummer mot nærmeste pol.')],
 lambert:[t2('Lambert: great circles are nearly straight, and the scale is exact on two standard parallels.','Lambert: storsirkler er nesten rette, og målestokken er nøyaktig på to standardparalleller.'),t2('Meridians converge: chart convergency = Δlong × n, with n ≈ sin(parallel of origin).','Meridianene møtes: kartkonvergens = Δlengde × n, der n ≈ sin(origoparallell).')],
 polar:[t2('Polar stereographic: meridians run straight from the pole and chart convergency equals Δlong.','Polarstereografisk: meridianene går rett ut fra polen, og kartkonvergensen er lik Δlengde.'),t2('Grid north is parallel to Greenwich. In the north, grid = true + long W (− long E).','Gridnord er parallell med Greenwich. I nord er grid = rettvisende + lengde V (− lengde Ø).')],
 plot:[t2('Before plotting a bearing, ask where it was measured and what the chart draws straight.','Før du plotter en peiling, spør hvor den ble målt og hva kartet tegner rett.'),t2('Lambert: VOR as it is, NDB ± convergency. Mercator: VOR and NDB ± conversion angle. Draw it first, then correct.','Lambert: VOR som den er, NDB ± konvergens. Mercator: VOR og NDB ± konverteringsvinkel. Tegn det først, så korriger.')],
 speeds:[t2('TAS is CAS corrected for density, about 2 % more per 1000 ft.','TAS er CAS rettet for tetthet, omtrent 2 % mer per 1000 ft.'),t2('Mach = TAS ÷ the local speed of sound, 38.94 × √T(K) kt.','Mach = TAS ÷ lokal lydhastighet, 38,94 × √T(K) kt.')],
 tri:[t2('Heading/TAS plus the wind gives track/groundspeed: the triangle of velocities.','Kurs/TAS pluss vinden gir track/groundspeed: hastighetstrekanten.'),t2('Turn the nose into wind by the wind correction angle to hold a track; drift is the angle between heading and track.','Drei nesen mot vinden med vindkorreksjonsvinkelen for å holde en track; avdrift er vinkelen mellom kurs og track.')],
 comp:[t2('Headwind = W × cos θ, crosswind = W × sin θ; maximum drift = W ÷ TAS × 60.','Motvind = W × cos θ, sidevind = W × sin θ; største avdrift = W ÷ TAS × 60.'),t2('Clock code: at 30° use half the full value, at 45° three quarters, at 60° nearly all.','Klokkekoden: ved 30° bruk halve fulle verdien, ved 45° tre fjerdedeler, ved 60° nesten alt.')],
 tsd:[t2('Time = distance ÷ groundspeed; fuel = time × fuel flow.','Tid = distanse ÷ groundspeed; drivstoff = tid × forbruk.'),t2('GS ÷ 60 is the distance you cover each minute.','GS ÷ 60 er distansen du flyr hvert minutt.')],
 sixty:[t2('1° of error puts you 1 NM off track for every 60 NM flown.','1° feil gir 1 NM ute av track for hver 60 NM fløyet.'),t2('First ask why you are off track. Parallel the track: one angle, the track error. Back to B: two, track error + closing angle (off ÷ to go × 60).','Spør først hvorfor du er ute av track. Parallelt med tracken: én vinkel, trackfeilen. Tilbake til B: to, trackfeil + lukkevinkel (avvik ÷ igjen × 60).')],
 desc:[t2('A 3° path drops about 300 ft per NM, so the rate of descent is about GS × 5 ft/min.','En bane på 3° synker omtrent 300 ft per NM, så synkeraten er omtrent GS × 5 ft/min.'),t2('Distance to descend = height ÷ ft per NM. From cruise: time = height ÷ rate, distance at the mean GS using the wind at half the height. Gross check: 3 NM per 1000 ft + 1 NM per 10 kt tailwind.','Distanse til nedstigning = høyde ÷ ft per NM. Fra marsjhøyde: tid = høyde ÷ synkerate, distanse med middel-GS og vinden i halv høyde. Grovsjekk: 3 NM per 1000 ft + 1 NM per 10 kt medvind.')],
 pet:[t2('The PET is where going on takes as long as turning back; the PNR is the furthest point you can still return from.','PET er der det tar like lang tid å fortsette som å snu; PNR er det lengste punktet du fortsatt kan snu fra.'),t2('PET = D × H ÷ (O + H). PNR time = E × H ÷ (O + H). Any wind brings the PNR closer.','PET = D × H ÷ (O + H). PNR-tid = E × H ÷ (O + H). All vind flytter PNR nærmere.')],
 fix:[t2('A fix from two position lines shows the error in your DR position.','En fix fra to posisjonslinjer viser feilen i DR-posisjonen din.'),t2('Track made good and distance made good give the real wind, the groundspeed and a revised ETA.','Track made good og distanse fløyet over bakken gir den virkelige vinden, groundspeed og ny ETA.')]};
const CARDKEY={petpnr:'pet'};

window.GNAVDATA={CHAPTERS:{earth:ch1,dir:ch2,time:ch3,charts:ch4,dr:ch5},ILL,CARD,CARDKEY,U,G,t2};
})();
