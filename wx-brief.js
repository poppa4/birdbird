/* NORDAP – wx-brief.js: "Weather briefing for a flight" (wx-brief.html; EASA 050 10, meteorological information).
   Three views on one flight, Oslo (ENGM) to Bergen (ENBR):
   - Upper wind and temperature chart at a chosen flight level: barbs, temperatures as printed on the chart,
     the jet stream as shading, the wind component on the route and the wind profile with height.
   - Satellite picture of a December day in visible and infrared light: a front, open-cell cumulus and CBs over
     the sea, valley fog, snow on the mountains, cirrus and lee-wave cloud. Pick a feature to see how to tell it.
   - The route as a cross-section, put together from the METAR, TAF, SIGMET, SIGWX and wind chart of one of five
     realistic days: freezing rain, mountain waves, a jet stream with CAT, embedded CBs, radiation fog.
   Built on fpkit.js (the shared frame). Own design; all reports and fields invented for teaching, not for flight. */
(function(){
'use strict';
if(!window.FPK||!window.LAB) return;
const {L,nf}=LAB, {t2,clamp}=FPK;

/* ---------------- the map: lon 4–12.5 E, lat 58–62 N ---------------- */
const LON0=4, LON1=12.5, LAT0=58, LAT1=62;
const COAST=[[5.0,62.0],[5.3,61.9],[4.95,61.6],[4.95,61.2],[5.1,60.9],[4.95,60.6],[5.05,60.35],[5.15,60.0],[5.3,59.75],[5.25,59.4],[5.55,59.15],[5.55,58.85],[5.6,58.55],[5.9,58.4],[6.4,58.2],[6.9,58.05],[7.5,58.0],
 [8.0,58.1],[8.5,58.3],[9.0,58.6],[9.5,58.95],[9.9,59.0],[10.2,59.05],[10.45,59.4],[10.6,59.85],[10.75,59.85],[10.65,59.4],[10.9,59.15],[11.15,59.05],[11.35,58.95],[11.25,58.55],[11.6,58.2],[11.85,58.0],[12.5,58.0],[12.5,62.0]];
const APT={ENGM:[11.1,60.2],ENBR:[5.22,60.29],ENZV:[5.64,58.88]};
function inLand(lon,lat){ let c=false; for(let i=0,j=COAST.length-1;i<COAST.length;j=i++){ const [xi,yi]=COAST[i],[xj,yj]=COAST[j]; if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi)) c=!c; } return c; }
/* terrain height 0..1 (≈ 0–2000 m): Hardangervidda, Jotunheimen and the high ground between */
function elev(lon,lat){ if(!inLand(lon,lat)) return 0; const G=(x,y,a,rx,ry)=>a*Math.exp(-(((lon-x)/rx)**2+((lat-y)/ry)**2));
  return clamp(G(7.4,60.2,.75,1.1,.45)+G(8.3,61.5,1,.9,.45)+G(9.4,61.9,.6,.8,.4)+G(6.6,59.5,.5,.8,.4)+G(9.0,60.8,.35,.8,.5)+G(6.4,61.0,.45,.6,.5),0,1); }
function mapRect(x,y,w){ const h=w*(LAT1-LAT0)*2/(LON1-LON0)*.5/Math.cos(60*Math.PI/180)*.5*2; return {x,y,w,h:Math.round(w*0.94)}; }
const P=(R,lon,lat)=>[R.x+(lon-LON0)/(LON1-LON0)*R.w, R.y+(LAT1-lat)/(LAT1-LAT0)*R.h];
function drawMap(g,R,K,land,sea,line){ g.fillStyle=sea; g.fillRect(R.x,R.y,R.w,R.h); K.poly(g,COAST.map(([a,b])=>P(R,a,b)),line,1.2,null,true,land);
  g.strokeStyle='rgba(255,255,255,.18)'; g.lineWidth=1; g.strokeRect(R.x+.5,R.y+.5,R.w-1,R.h-1); }
function grat(g,R,K){ for(let lo=5;lo<=12;lo++){ const [x]=P(R,lo,60); K.line(g,x,R.y,x,R.y+R.h,'rgba(255,255,255,.06)',1); }
  for(let la=59;la<=61;la++){ const [,y]=P(R,5,la); K.line(g,R.x,y,R.x+R.w,y,'rgba(255,255,255,.06)',1); K.txt(g,la+'°N',R.x+4,y-3,'rgba(255,255,255,.35)','left',8.5); } }
function apts(g,R,K,col){ Object.entries(APT).forEach(([k,[lo,la]])=>{ const [x,y]=P(R,lo,la); K.dot(g,x,y,3.5,col||'#fff','#0c1217',1.5); K.txt(g,k,x+(k==='ENGM'?-6:6),y-6,col||'#fff',k==='ENGM'?'right':'left',9.5,700); }); }

/* ---------------- upper wind and temperature ---------------- */
const FLS=[50,100,180,240,300,340,390];
const TRACK={w:272,e:92};
function wind(S,lon,lat,fl){ const tp=S.trop, vf=fl<=tp?.12+.88*Math.pow(fl/tp,1.2):Math.max(.35,1-(fl-tp)/120);
  const jl=S.jlat+.35*Math.sin((lon-4)/8.5*Math.PI*1.2), gl=Math.exp(-(((lat-jl)/.75)**2));
  const kt=(8+.035*fl)+S.jkt*vf*gl, dir=(S.jdir+15*Math.sin((lon-4)/8.5*Math.PI)+(lat-S.jlat)*4+360)%360; return {kt,dir}; }
function temp(S,lat,fl){ return 15+S.tdev-1.98*Math.min(fl,S.trop)/10-(lat-60)*1.5+(fl>S.trop?(fl-S.trop)*.03:0); }
const isa=fl=>Math.max(-56.5,15-1.98*fl/10);
const chartT=t=>{ const r=Math.round(t); return r>0?'PS'+String(r).padStart(2,'0'):String(-r).padStart(2,'0'); };
function routeW(S,fl){ const n=12; let hw=0, xw=0, sp=0; const tr=TRACK[S.dirn]*Math.PI/180;
  for(let i=0;i<=n;i++){ const k=i/n, lon=APT.ENGM[0]+(APT.ENBR[0]-APT.ENGM[0])*k, lat=APT.ENGM[1]+(APT.ENBR[1]-APT.ENGM[1])*k, w=wind(S,lon,lat,fl), a=w.dir*Math.PI/180-tr;
    hw+=w.kt*Math.cos(a); xw+=w.kt*Math.sin(a); sp+=w.kt; } return {hw:hw/(n+1),xw:xw/(n+1),kt:sp/(n+1)}; }
const MID=[(APT.ENGM[0]+APT.ENBR[0])/2,(APT.ENGM[1]+APT.ENBR[1])/2];
function barb(g,x,y,dir,kt,col,sc){ sc=sc||1; const a=dir*Math.PI/180, u=[Math.sin(a),-Math.cos(a)], f=[-u[1],u[0]], L0=24*sc; let s=Math.round(kt/5)*5;
  g.strokeStyle=col; g.fillStyle=col; g.lineWidth=1.4; g.lineCap='round';
  if(s<5){ g.beginPath(); g.arc(x,y,3.5*sc,0,Math.PI*2); g.stroke(); return; }
  g.beginPath(); g.moveTo(x,y); g.lineTo(x+u[0]*L0,y+u[1]*L0); g.stroke(); let p=L0; const fl=10*sc, sp=4.2*sc;
  while(s>=50){ g.beginPath(); g.moveTo(x+u[0]*p,y+u[1]*p); g.lineTo(x+u[0]*p+f[0]*fl-u[0]*2*sc,y+u[1]*p+f[1]*fl-u[1]*2*sc); g.lineTo(x+u[0]*(p-sp*1.4),y+u[1]*(p-sp*1.4)); g.closePath(); g.fill(); p-=sp*1.8; s-=50; }
  while(s>=10){ g.beginPath(); g.moveTo(x+u[0]*p,y+u[1]*p); g.lineTo(x+u[0]*p+f[0]*fl+u[0]*3*sc,y+u[1]*p+f[1]*fl+u[1]*3*sc); g.stroke(); p-=sp; s-=10; }
  if(s>=5){ if(p===L0) p-=sp; g.beginPath(); g.moveTo(x+u[0]*p,y+u[1]*p); g.lineTo(x+u[0]*p+f[0]*fl*.6+u[0]*1.5*sc,y+u[1]*p+f[1]*fl*.6+u[1]*1.5*sc); g.stroke(); }
  K0.dot(g,x,y,1.8,col); g.lineCap='butt'; }
let K0=null;
function drawWind(g,W,top,S,K){ K0=K; const {C}=K, ph=K.ph; const mw=ph?W-20:Math.min(W*.6,600), R=mapRect(ph?10:20,top+10,mw); R.h=Math.round(mw*.94);
  drawMap(g,R,K,'#22302a','#142a3d','rgba(255,255,255,.25)');
  /* jet shading: isotachs 60 / 80 / 100 / 120 kt */
  const n=Math.round(R.w/4), m=Math.round(R.h/4); for(let i=0;i<n;i++) for(let j=0;j<m;j++){ const lon=LON0+(i+.5)/n*(LON1-LON0), lat=LAT1-(j+.5)/m*(LAT1-LAT0), v=wind(S,lon,lat,S.fl).kt;
    if(v>=60){ const xa=Math.round(R.x+i/n*R.w), xb=Math.round(R.x+(i+1)/n*R.w), ya=Math.round(R.y+j/m*R.h), yb=Math.round(R.y+(j+1)/m*R.h); g.fillStyle=v>=120?'rgba(201,182,242,.46)':v>=100?'rgba(201,182,242,.32)':v>=80?'rgba(201,182,242,.2)':'rgba(201,182,242,.1)'; g.fillRect(xa,ya,xb-xa,yb-ya); } }
  grat(g,R,K);
  const [ax,ay]=P(R,...APT.ENGM),[bx,by]=P(R,...APT.ENBR); K.line(g,ax,ay,bx,by,C.amb,2.4,[7,5]); apts(g,R,K);
  const cols=5, rows=5; for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){ const lon=LON0+(i+.5)/cols*(LON1-LON0), lat=LAT1-(j+.5)/rows*(LAT1-LAT0), w=wind(S,lon,lat,S.fl), [x,y]=P(R,lon,lat);
    barb(g,x,y,w.dir,w.kt,'#EEF2F5',ph?1.05:1.2); K.txt(g,chartT(temp(S,lat,S.fl)),x+5,y+14,'#F0C470','left',ph?9:10,700); }
  K.tag(g,'FL'+String(S.fl).padStart(3,'0')+' · '+L(t2('valid 12 UTC','gyldig 12 UTC')),R.x+8,R.y+R.h-14,C.txt,'left',10);
  /* right side (or below): barb key, the profile at the route midpoint, the numbers */
  let x=ph?10:R.x+R.w+22, y=ph?R.y+R.h+22:top+16, w=ph?W-20:W-x-18;
  K.txt(g,L(t2('Reading a barb','Lese en vindpil')),x,y,C.amb,'left',11.5,700,K.SANS); y+=14;
  [[5,'5'],[10,'10'],[50,'50'],[75,'75']].forEach(([v,s],i)=>{ const bx2=x+6+i*(w/4); barb(g,bx2,y+28,270,v,'#EEF2F5',1.25); K.txt(g,s+' kt',bx2,y+50,C.mut,'left',9.5,600); }); y+=66;
  y=K.para(g,L(t2('The staff points to where the wind comes from. Pennant 50, line 10, half line 5 kt. Temperatures are negative unless marked PS.','Staven peker dit vinden kommer fra. Trekant 50, strek 10, halv strek 5 kt. Temperaturer er negative om de ikke er merket PS.')),x,y,w,C.mut,ph?10:10.5,500)+8;
  /* wind with height at the midpoint */
  const px=x+34, pw=w-44, py=y+8, phh=ph?150:170, Y=fl=>py+phh-(fl/420)*phh, X=kt=>px+Math.min(kt,220)/220*pw;
  K.txt(g,L(t2('Wind speed with height, midway','Vindstyrke med høyden, midt på ruten')),x,y,C.txt,'left',10.5,650,K.SANS);
  [0,100,200,300,400].forEach(f=>{ K.line(g,px,Y(f),px+pw,Y(f),C.grid,1); K.txt(g,'FL'+f,px-4,Y(f)+3,C.dim,'right',8.5); });
  [0,100,200].forEach(v=>K.txt(g,v+'',X(v),py+phh+12,C.dim,'center',8.5));
  K.line(g,px,Y(S.trop),px+pw,Y(S.trop),C.vio,1,[4,3]); K.txt(g,L(t2('tropopause','tropopause')),px+pw,Y(S.trop)-3,C.vio,'right',8.5,600,K.SANS);
  const pts=[]; for(let f=0;f<=420;f+=10) pts.push([X(wind(S,MID[0],MID[1],f).kt),Y(f)]); K.poly(g,pts,C.blue,2.2);
  const wm=wind(S,MID[0],MID[1],S.fl); K.dot(g,X(wm.kt),Y(S.fl),5,C.amb,'#0c1217',1.5);
  y=py+phh+26; const rw=routeW(S,S.fl), ta=temp(S,MID[1],S.fl), dev=ta-isa(S.fl), tas=S.fl>=240?450:S.fl>=180?400:300;
  const lines=[t2(`At FL${String(S.fl).padStart(3,'0')} midway: ${F3(wm.dir)}/${Math.round(wm.kt)} kt, ${Math.round(ta)} °C (ISA ${sg(dev)}).`,`I FL${String(S.fl).padStart(3,'0')} midt på ruten: ${F3(wm.dir)}/${Math.round(wm.kt)} kt, ${Math.round(ta)} °C (ISA ${sg(dev)}).`),
   t2(`Track ${F3(TRACK[S.dirn])}°: average ${rw.hw>=0?'headwind':'tailwind'} ${Math.abs(Math.round(rw.hw))} kt. At ${tas} kt TAS the groundspeed is about ${Math.round(tas-rw.hw)} kt.`,`Kurs ${F3(TRACK[S.dirn])}°: i snitt ${rw.hw>=0?'motvind':'medvind'} ${Math.abs(Math.round(rw.hw))} kt. Med ${tas} kt TAS blir groundspeed omtrent ${Math.round(tas-rw.hw)} kt.`)];
  lines.forEach(s=>{ y=K.para(g,L(s),x,y,w,C.txt,ph?10.5:11,500)+4; });
  return Math.max(ph?y:R.y+R.h,y); }
const F3=v=>String(Math.round(((v%360)+360)%360)||360).padStart(3,'0');
const sg=v=>(v>=0?'+':'−')+Math.abs(Math.round(v));

/* ---------------- satellite ---------------- */
const SG=240, SGH=Math.round(SG*.94);
function hsh(i,j){ const h=Math.sin(i*127.1+j*311.7)*43758.5453; return h-Math.floor(h); }
function vn(x,y){ const i=Math.floor(x), j=Math.floor(y), fx=x-i, fy=y-j, s=t=>t*t*(3-2*t), a=hsh(i,j), b=hsh(i+1,j), c=hsh(i,j+1), d=hsh(i+1,j+1);
  return a+(b-a)*s(fx)+(c-a)*s(fy)+(a-b-c+d)*s(fx)*s(fy); }
function worley(x,y){ const i=Math.floor(x), j=Math.floor(y); let f1=9, f2=9; for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const px=i+a+hsh(i+a,j+b), py=j+b+hsh(j+b+17,i+a+5), d=Math.hypot(x-px,y-py); if(d<f1){ f2=f1; f1=d; } else if(d<f2) f2=d; } return {f1,f2}; }
const fbm=(x,y)=>(vn(x,y)*.55+vn(x*2.1,y*2.1)*.3+vn(x*4.3,y*4.3)*.15);
const FEAT={
 front:{lon:6.6,lat:60.4,rx:1.1,ry:1.9,t:t2('Frontal cloud band','Frontskybånd'),
  vis:t2('Bright white, a long band hundreds of km long, smooth to slightly textured.','Lyst hvitt, et langt bånd på hundrevis av km, glatt til litt strukturert.'),ir:t2('Bright white: the tops are high and cold.','Lyst hvitt: toppene er høye og kalde.'),
  fl:t2('Thick layered cloud from low to high: icing in the band, rain or snow, and maybe embedded CBs. The band moves with the front.','Tykke lagdelte skyer fra lavt til høyt: ising i båndet, regn eller snø, og kanskje innleirede CB. Båndet flytter seg med fronten.')},
 cu:{lon:4.6,lat:59.8,rx:.55,ry:1.6,t:t2('Open-cell cumulus','Åpne cumulusceller'),
  vis:t2('A speckled honeycomb of bright rings with dark centres, over the sea.','Et prikkete bikakemønster av lyse ringer med mørke sentre, over havet.'),ir:t2('Middle grey: the tops are lower and warmer than the front.','Middels grått: toppene er lavere og varmere enn fronten.'),
  fl:t2('Cold air moving over warmer sea behind the front: showers, gusts, moderate icing and turbulence in the cells.','Kald luft over varmere hav bak fronten: byger, kast, moderat ising og turbulens i cellene.')},
 cb:{lon:4.5,lat:58.7,rx:.45,ry:.45,t:t2('Cumulonimbus cluster','Cumulonimbus-klynge'),
  vis:t2('Brilliant white, round with sharp edges, sometimes a shadow from the overshooting top.','Skinnende hvitt, rundt med skarpe kanter, noen ganger skygge fra toppen som skyter over.'),ir:t2('The brightest of all: the coldest, highest tops, with an anvil spreading downwind.','Lysest av alt: de kaldeste, høyeste toppene, med en ambolt som sprer seg med vinden.'),
  fl:t2('Severe turbulence, icing, hail and lightning. Avoid by a wide margin; in a front they may be embedded and hidden in the band.','Kraftig turbulens, ising, hagl og lyn. Unngå med god margin; i en front kan de være innleiret og skjult i båndet.')},
 ci:{lon:11.2,lat:61.4,rx:1.2,ry:.7,t:t2('Cirrus','Cirrus'),
  vis:t2('Faint, grey and thin: you can see the ground through it.','Svakt, grått og tynt: du ser bakken gjennom.'),ir:t2('Bright: ice cloud at high level is cold, even though it is thin.','Lyst: isskyer i stor høyde er kalde, selv om de er tynne.'),
  fl:t2('Usually harmless in itself, but streaks along the wind ahead of a front or near a jet stream point to strong winds aloft and possible CAT.','Vanligvis ufarlig i seg selv, men striper langs vinden foran en front eller nær en jetstrøm tyder på sterk vind i høyden og mulig CAT.')},
 fog:{lon:11.0,lat:60.0,rx:.7,ry:.9,t:t2('Fog and low stratus','Tåke og lav stratus'),
  vis:t2('Smooth, flat white filling the valleys and lowlands, with sharp edges along the hills.','Glatt, flatt hvitt som fyller dalene og lavlandet, med skarpe kanter langs åsene.'),ir:t2('Hard to see: the top is about as warm as the ground around it.','Vanskelig å se: toppen er omtrent like varm som bakken rundt.'),
  fl:t2('Low visibility and RVR at the aerodromes under it. In winter the low sun may not clear it all day.','Dårlig sikt og RVR på flyplassene under. Om vinteren klarer den lave solen kanskje ikke å løse den opp hele dagen.')},
 wave:{lon:9.6,lat:61.4,rx:.6,ry:.5,t:t2('Lee-wave cloud','Lebølgeskyer'),
  vis:t2('Thin parallel bands across the wind, downwind of the mountains, standing still.','Tynne parallelle bånd på tvers av vinden, i le av fjellene, som står stille.'),ir:t2('Grey bands: middle-level cloud (lenticular).','Grå bånd: skyer i middels høyde (linseformede).'),
  fl:t2('Mountain waves: strong up- and downdraughts, and rotors with severe turbulence below the crest level in the lee.','Fjellbølger: kraftige opp- og nedvinder, og rotorer med kraftig turbulens under fjelltoppnivå i le.')},
 snow:{lon:7.6,lat:60.3,rx:.8,ry:.5,t:t2('Snow on the mountains','Snø på fjellet'),
  vis:t2('White, but fixed to the terrain: you see the valleys and lakes as dark lines through it.','Hvitt, men festet til terrenget: du ser dalene og vannene som mørke linjer gjennom.'),ir:t2('Grey, like the cold ground: no cloud tops.','Grått, som den kalde bakken: ingen skytopper.'),
  fl:t2('No weather in itself. Tell it from cloud by the valley pattern, by IR, and by comparing two pictures: snow does not move.','Ikke vær i seg selv. Skill det fra skyer på dalmønsteret, på IR, og ved å sammenligne to bilder: snø flytter seg ikke.')}};
let SAT=null;
function satData(){ if(SAT) return SAT; const vis=new Float32Array(SG*SGH), ir=new Float32Array(SG*SGH), tag=new Uint8Array(SG*SGH), keys=Object.keys(FEAT);
  for(let j=0;j<SGH;j++) for(let i=0;i<SG;i++){ const lon=LON0+(i+.5)/SG*(LON1-LON0), lat=LAT1-(j+.5)/SGH*(LAT1-LAT0), land=inLand(lon,lat), e=elev(lon,lat), n=fbm(lon*1.5,lat*2.5);
    let v=land?.15+.05*n:.05+.02*n, r=land?.30+.04*n:.17+.02*n, t=0; const add=(k,vv,rr)=>{ if(vv>v||rr>r){ if(vv>.25||rr>.45) t=keys.indexOf(k)+1; } v=Math.max(v,vv); r=Math.max(r,rr); };
    /* snow on the high ground, cut by dark valleys */
    if(e>.3){ const s2=clamp((e-.3)*2.2,0,1)*(.35+.65*fbm(lon*3.5,lat*7)); v=Math.max(v,.2+.6*s2); r=r+.07*s2; if(s2>.45&&t===0) t=keys.indexOf('snow')+1; }
    /* fog in the lowlands round Oslo, Romerike and the Glomma valley */
    if(land&&e<.16){ const E=(x,y,a,b)=>Math.exp(-(((lon-x)/a)**2+((lat-y)/b)**2)); const fz=Math.max(E(11.05,60.15,.5,.32),E(11.35,59.55,.22,.45),E(11.55,60.75,.22,.55),E(10.35,59.55,.25,.2),E(11.9,59.9,.3,.25));
      const fm=clamp((fz+.55*(fbm(lon*4,lat*7)-.5)-.36)*6,0,1)*clamp((.16-e)*25,0,1); if(fm>0) add('fog',.74*fm+v*(1-fm),r+.02*fm); }
    /* the front: a curved band from SW to NE, textured */
    const lc=5.7+(lat-58)*.5+.3*Math.sin((lat-58)*1.3), wd=.45+.15*vn(lat*2,1), fd=(lon-lc)/wd, fm=Math.exp(-fd*fd*fd*fd)*(.62+.5*fbm(lon*2,lat*3.5)); if(fm>.12) add('front',clamp(.95*fm,0,1),clamp(.9*fm,0,1));
    /* open cells behind it, over the sea: bright rings round dark centres */
    if(!land&&lon<lc-.65){ const wo=worley(lon*3+vn(lon*2,lat*3)*.6,lat*6), ring=clamp(1-(wo.f2-wo.f1)/.35,0,1)**1.4*(.7+.3*hsh(Math.floor(lon*3),Math.floor(lat*6)))*clamp((lc-.65-lon)*3,0,1); add('cu',.68*ring,.47*ring); }
    /* CBs with anvils blown to the north-east */
    [[4.5,58.7],[4.35,59.25],[4.45,60.95]].forEach(([x,y])=>{ const d=Math.hypot((lon-x)/.2,(lat-y)/.11); if(d<1.4) add('cb',.97*clamp(1.4-d,0,1)**.5,1.0*clamp(1.4-d,0,1)**.5);
      const ax=(lon-x-.42)/.5, ay=(lat-y-.12)/.16, da=Math.hypot(ax,ay); if(da<1) add('cb',.62*(1-da*da),.92*(1-da*da)); });
    /* cirrus streaks over Sweden, soft */
    if(lon>9.3&&lat>60.3){ const sm=Math.pow(Math.max(0,Math.sin((lon*.55-lat)*4+vn(lon*1.5,lat*1.5)*.8)),1.3)*clamp((lon-9.3)*1.2,0,1)*clamp((lat-60.3)*1.4,0,1)*(.6+.4*vn(lon*4,lat*8)); add('ci',v+.22*sm,.8*sm); }
    /* lee-wave bands east of Jotunheimen, across the SW wind */
    if(lon>8.8&&lon<10.4&&lat>60.9&&lat<62){ const u=(lon-8.8)*.71+(lat-60.9)*.71, wm=Math.pow(Math.max(0,Math.sin(u*10)),1.6)*clamp((lon-8.8)*3,0,1)*clamp((10.4-lon)*3,0,1)*clamp((lat-60.9)*4,0,1); add('wave',Math.max(v,.6*wm),.58*wm); }
    vis[j*SG+i]=clamp(v,0,1); ir[j*SG+i]=clamp(r,0,1); tag[j*SG+i]=t; }
  SAT={vis,ir,tag,img:{}}; return SAT; }
function satImg(ch,night){ const D=satData(), k=ch+night; if(D.img[k]) return D.img[k]; const c=document.createElement('canvas'); c.width=SG; c.height=SGH; const x=c.getContext('2d'), im=x.createImageData(SG,SGH);
  for(let p=0;p<SG*SGH;p++){ const v=ch==='ir'?D.ir[p]:(night?.02+.01*D.vis[p]:D.vis[p]), b=Math.round(255*Math.pow(v,ch==='ir'?1.1:.9)); im.data[p*4]=b; im.data[p*4+1]=b; im.data[p*4+2]=Math.min(255,b+(ch==='ir'?0:4)); im.data[p*4+3]=255; }
  x.putImageData(im,0,0); D.img[k]=c; return c; }
function drawSat(g,W,top,S,K){ const {C}=K, ph=K.ph; const mw=ph?W-20:Math.min(W*.6,600), R=mapRect(ph?10:20,top+10,mw); R.h=Math.round(mw*.94);
  g.imageSmoothingEnabled=true; g.drawImage(satImg(S.ch,S.night),R.x,R.y,R.w,R.h);
  K.poly(g,COAST.map(([a,b])=>P(R,a,b)).slice(0,-3),'rgba(240,196,112,.55)',1); g.strokeStyle='rgba(255,255,255,.25)'; g.strokeRect(R.x+.5,R.y+.5,R.w-1,R.h-1); apts(g,R,K,'#F0C470');
  const f=FEAT[S.feat], [fx,fy]=P(R,f.lon,f.lat), rx=f.rx/(LON1-LON0)*R.w, ry=f.ry/(LAT1-LAT0)*R.h;
  g.strokeStyle=C.blue; g.lineWidth=2; g.setLineDash([6,4]); g.beginPath(); g.ellipse(fx,fy,rx,ry,0,0,Math.PI*2); g.stroke(); g.setLineDash([]); K.tag(g,L(f.t),fx,fy-ry-10,C.blue,'center',10.5);
  K.tag(g,(S.ch==='ir'?'IR 10.8 µm':'VIS 0.6 µm')+' · '+L(S.night?t2('night','natt'):t2('day','dag'))+' · 3 Dec 12 UTC',R.x+8,R.y+R.h-14,C.txt,'left',10);
  if(S.ch==='vis'&&S.night) K.para(g,L(t2('No sunlight, no visible picture. At night use the infrared.','Uten sollys, ikke noe synlig bilde. Om natten bruker du infrarødt.')),R.x+30,R.y+R.h/2-10,R.w-60,C.amb,13,700);
  let x=ph?10:R.x+R.w+22, y=ph?R.y+R.h+24:top+18, w=ph?W-20:W-x-18;
  K.txt(g,L(f.t),x,y,C.amb,'left',ph?13:14,700,K.SANS); y+=20;
  [[t2('Visible','Synlig'),f.vis,S.ch==='vis'],[t2('Infrared','Infrarødt'),f.ir,S.ch==='ir'],[t2('For the flight','For flygingen'),f.fl,false]].forEach(([h,s,on])=>{
    K.txt(g,L(h),x,y,on?C.blue:C.mut,'left',10.5,700,K.SANS); y=K.para(g,L(s),x,y+15,w,C.txt,ph?10.5:11.5,500)+8; });
  y=K.para(g,L(t2('Visible light shows how much sunlight the cloud reflects: thick cloud is bright, thin cloud grey. Infrared shows temperature: cold, high tops are white, warm, low tops grey.','Synlig lys viser hvor mye sollys skyen reflekterer: tykke skyer er lyse, tynne grå. Infrarødt viser temperatur: kalde, høye topper er hvite, varme, lave topper grå.')),x,y+4,w,C.mut,ph?10:10.5,500);
  return Math.max(R.y+R.h,y); }

/* ---------------- the route as a cross-section, five days ---------------- */
const DIST=175, ZMAX=41000;
const terr=k=>700*(1-k)*Math.exp(-k*6)+4300*Math.exp(-(((k-.55)/.11)**2))+2600*Math.exp(-(((k-.36)/.12)**2))+1800*Math.exp(-(((k-.76)/.06)**2))+800*Math.exp(-(((k-.18)/.08)**2))+170*k;
const HZC={ice:'#7FCBE8',turb:'#F0B440',cb:'#EC5A47',fog:'#C9D2DA'};
const CASES={
 fzra:{t:t2('Freezing rain at Oslo','Underkjølt regn på Gardermoen'),trop:310,
  reps:[['METAR','METAR ENGM 030650Z 07006KT 3000 -FZRA BR BKN006 OVC012 M02/M03 Q0998='],['TAF','TAF ENGM 030500Z 0306/0406 08008KT 4000 -FZRA BKN008 OVC015 TEMPO 0306/0312 1500 FZRA BKN004 BECMG 0312/0314 20010KT 9999 -RA BKN012='],
   ['SIGMET','ENOR SIGMET 2 VALID 030600/031000 ENMI- ENOR POLARIS FIR SEV ICE (FZRA) OBS AT 0550Z WI 40NM OF N6012 E01105 SFC/FL030 STNR NC='],['SIGWX','MOD ICE FL060/XXX IN LYR CLD. FRZ LVL 065 E, 040 W.'],['FL100','230/45 MS08']],
  frz:[[[0,6500],[.4,5000],[.7,4100],[1,3800]],[[0,2800],[.2,3100],[.4,5000]]],warm:[[0,2800],[.2,3100],[.4,5000],[.2,5900],[0,6500]],
  cl:[{x0:0,x1:.85,b:800,t:19000,k:'ns'},{x0:.85,x1:1,b:2500,t:9000,k:'sc'}],
  hz:[{x0:0,x1:.3,b:0,t:3000,k:'ice',lab:t2('SEV ICE (FZRA)','SEV ICE (FZRA)')},{x0:0,x1:.85,b:6000,t:14000,k:'ice',lab:t2('MOD ICE','MOD ICE')}],
  sum:t2('A warm front pushes mild air over the cold air trapped in the eastern valleys. Rain from the warm layer falls into air below 0 °C and freezes on impact: severe icing from the surface to 3 000 ft at Oslo.','En varmfront skyver mild luft over den kalde luften som ligger igjen i dalene på Østlandet. Regn fra det varme laget faller ned i luft under 0 °C og fryser når det treffer: kraftig ising fra bakken til 3 000 ft på Gardermoen.'),
  act:t2('Freezing rain gives a very short holdover time after de-icing, and most operators do not take off in moderate or heavy freezing rain. Climb straight through the cold layer; the warm layer above is ice-free until you reach the cloud above 0 °C again.','Underkjølt regn gir svært kort holdover-tid etter avising, og de fleste operatører tar ikke av i moderat eller kraftig underkjølt regn. Stig rett gjennom det kalde laget; det varme laget over er isfritt til du når skyene over 0 °C igjen.')},
 mtw:{t:t2('Strong westerly over the mountains','Sterk vestavind over fjellet'),trop:330,
  reps:[['METAR','METAR ENBR 030650Z 27032G48KT 9999 -SHRA FEW015 BKN030 06/01 Q0981='],['TAF','TAF ENBR 030500Z 0306/0406 27030G50KT 9999 -SHRA FEW012 BKN025 TEMPO 0306/0318 4000 SHRA BKN012='],
   ['SIGMET','ENOR SIGMET 4 VALID 030600/031000 ENMI- ENOR POLARIS FIR SEV MTW FCST WI N6030 E00630 - N6030 E00900 - N5940 E00900 - N5940 E00630 - N6030 E00630 FL080/200 STNR INTSF='],['SIGWX','MOD TURB SFC/FL120 W COAST.'],['FL100','270/60 MS10'],['FL180','270/85 MS27']],
  frz:[[[0,2500],[1,3500]]],
  cl:[{x0:.56,x1:.78,b:3500,t:7500,k:'cap'},{x0:.3,x1:.42,b:14000,t:15500,k:'len'},{x0:.18,x1:.28,b:15000,t:16200,k:'len'},{x0:.34,x1:.44,b:5200,t:6400,k:'rot'},{x0:.82,x1:1,b:1500,t:6000,k:'cu'}],
  hz:[{x0:.28,x1:.6,b:8000,t:20000,k:'turb',lab:t2('SEV MTW','SEV MTW')},{x0:.3,x1:.48,b:0,t:8000,k:'turb',lab:t2('rotor','rotor')},{x0:.82,x1:1,b:0,t:12000,k:'turb',lab:t2('MOD TURB','MOD TURB')}],
  sum:t2('60 kt across the mountain range, increasing with height, with stable air near the crest: standing waves downwind of Hardangervidda, lenticular cloud on the crests and rotors under them. Gusts to 50 kt at Bergen.','60 kt på tvers av fjellkjeden, økende med høyden, med stabil luft nær toppene: stående bølger i le av Hardangervidda, linseformede skyer på bølgetoppene og rotorer under dem. Vindkast til 50 kt i Bergen.'),
  act:t2('Cross the range well above the SIGMET top (FL200) or plan the climb and descent so you are not low in the lee. Expect large altitude and speed changes in the waves; fly the turbulence speed. The rotor zone is the worst place to be.','Kryss fjellkjeden godt over SIGMET-toppen (FL200), eller planlegg stigning og nedstigning så du ikke er lavt i le. Regn med store endringer i høyde og fart i bølgene; fly turbulensfarten. Rotorsonen er det verste stedet å være.')},
 cat:{t:t2('A jet stream with CAT','Jetstrøm med CAT'),trop:320,jet:{x:.52,fl:330,kt:165},
  reps:[['SIGWX','JET FL330 165KT. CAT AREA 1: MOD FL280/380.'],['FL340','260/150 MS56'],['FL300','260/140 MS52'],['FL240','260/95 MS39'],['METAR','METAR ENBR 030650Z 24012KT 9999 FEW030 SCT250 05/M01 Q1006 NOSIG='],['TAF','TAF ENBR 030500Z 0306/0406 23012KT 9999 FEW025 SCT250='],['SIGMET','NIL']],
  frz:[[[0,1500],[1,3000]]],
  cl:[{x0:.12,x1:.62,b:25000,t:30000,k:'ci'}],
  hz:[{x0:.22,x1:.86,b:28000,t:38000,k:'turb',lab:t2('MOD CAT','MOD CAT')}],
  sum:t2('A jet stream at FL330, 165 kt, crosses the route. The wind changes fast with height and across the jet: clear-air turbulence in the SIGWX area from FL280 to FL380, with no cloud to warn you. The worst is usually on the cold side, just below the core.','En jetstrøm i FL330, 165 kt, krysser ruten. Vinden endrer seg raskt med høyden og på tvers av jeten: klarværsturbulens i SIGWX-området fra FL280 til FL380, uten skyer som varsler. Det verste er vanligvis på den kalde siden, rett under kjernen.'),
  act:t2('Westbound into the jet, a lower level also cuts the headwind: FL240 or FL260 is below the CAT and costs less fuel on this short sector. Seat belts on before entering the area; ask ATC and other aircraft for ride reports.','Vestover mot jeten gir et lavere nivå også mindre motvind: FL240 eller FL260 er under CAT og koster mindre drivstoff på denne korte strekningen. Setebeltelys på før området; spør ATC og andre fly om turbulensmeldinger.')},
 cb:{t:t2('Embedded CBs in a summer front','Innleirede CB i en sommerfront'),trop:380,
  reps:[['SIGMET','ENOR SIGMET 6 VALID 031200/031600 ENMI- ENOR POLARIS FIR EMBD TS OBS AT 1150Z WI N6040 E00630 - N6040 E00830 - N5950 E00830 - N5950 E00630 - N6040 E00630 TOP FL380 MOV E 20KT NC='],
   ['TAF','TAF ENBR 031100Z 0312/0412 20015KT 9999 -RA BKN015 TEMPO 0312/0318 4000 TSRA BKN012CB='],['METAR','METAR ENBR 031150Z 21016KT 9999 VCTS -RA FEW012CB BKN020 17/14 Q1004='],['SIGWX','ISOL EMBD CB FL380/XXX. FRZ LVL 110.'],['FL240','230/50 MS25']],
  frz:[[[0,11000],[1,10500]]],
  cl:[{x0:.25,x1:.8,b:3000,t:24000,k:'ns'},{x0:.4,x1:.6,b:2500,t:38000,k:'cb'}],
  hz:[{x0:.4,x1:.6,b:0,t:38000,k:'cb',lab:t2('EMBD CB FL380','EMBD CB FL380')},{x0:.25,x1:.8,b:11000,t:22000,k:'ice',lab:t2('MOD ICE','MOD ICE')}],
  sum:t2('A front with thunderstorms embedded in the layer cloud: you cannot see them from outside. Tops at FL380, freezing level near 11 000 ft. Severe turbulence, icing, hail and lightning in and near the cells.','En front med tordenvær innleiret i lagskyene: du ser dem ikke utenfra. Topper i FL380, frysenivå rundt 11 000 ft. Kraftig turbulens, ising, hagl og lyn i og nær cellene.'),
  act:t2('You cannot top FL380 with margin in an A320, so plan to go round: weather radar on, keep well clear of the cells (operators typically use about 20 NM at high level) and prefer the upwind side. Do not fly under the anvil. Check the TAF at Bergen for TSRA at your ETA.','Du kommer ikke over FL380 med margin i en A320, så planlegg å gå rundt: værradar på, hold god avstand til cellene (operatører bruker typisk rundt 20 NM i stor høyde) og velg helst siden mot vinden. Ikke fly under ambolten. Sjekk TAF-en for Bergen for TSRA ved din ETA.')},
 fog:{t:t2('Radiation fog at Oslo','Strålingståke på Gardermoen'),trop:320,
  reps:[['METAR','METAR ENGM 030620Z 00000KT 0350 R01L/0500N R19R/0600U FG VV001 M04/M04 Q1031 BECMG 1500 BR='],['TAF','TAF ENGM 030500Z 0306/0406 VRB02KT 0300 FG VV001 BECMG 0309/0311 4000 BR BKN005 BECMG 0311/0313 9999 NSW FEW020='],
   ['SIGMET','NIL'],['SIGWX','NIL SIG WX.'],['FL240','300/25 MS38'],['METAR','METAR ENBR 030620Z 09005KT CAVOK M01/M05 Q1030 NOSIG=']],
  frz:[[[0,0],[.1,1500],[1,0]]],
  cl:[],
  hz:[{x0:0,x1:.08,b:0,t:300,k:'fog',lab:t2('FG RVR 500 m','FG RVR 500 m')}],
  sum:t2('A clear, calm night under a high: the ground cools, the air above it reaches its dew point, and fog forms in the low ground around Oslo. Above it, an inversion and clear sky; Bergen has CAVOK.','En klar, stille natt under et høytrykk: bakken kjøles, luften over når duggpunktet, og det dannes tåke i lavlandet rundt Gardermoen. Over den en inversjon og klar himmel; Bergen har CAVOK.'),
  act:t2('The weather matters only at the start. The RVR must be at or above your take-off minimum (low-visibility take-off needs LVPs in force). If it is below the landing minimum at Oslo, plan a take-off alternate within the required distance. In December the low sun may not lift the fog until late morning, if at all.','Været betyr bare noe ved starten. RVR må være på eller over avgangsminimumet ditt (avgang i lav sikt krever at LVP er i kraft). Er den under landingsminimum på Gardermoen, planlegg et avgangsalternativ innenfor kravet. I desember klarer den lave solen kanskje ikke å løfte tåken før sent på formiddagen, hvis i det hele tatt.')}};
const CKEYS=['fzra','mtw','cat','cb','fog'];
function path(S){ const c=S.cfl*100, pts=[]; let top=0; for(let i=0;i<=200;i++){ const k=i/200, a=Math.min(c,700+k*DIST*320,170+(1-k)*DIST*330); pts.push([k,a]); top=Math.max(top,a); } return {pts,top}; }
function hits(S){ const C0=CASES[S.wcase], pa=path(S), out=[];
  C0.hz.forEach(h=>{ let ph=null; pa.pts.forEach(([k,a])=>{ if(k>=h.x0&&k<=h.x1&&a>=h.b&&a<=h.t){ const p=a<pa.top-100?(k<.5?'climb':'descent'):'cruise'; if(!ph) ph=new Set(); ph.add(p); } }); if(ph) out.push({h,ph:[...ph]}); });
  return {list:out,top:pa.top}; }
const PHN={climb:t2('climb','stigning'),cruise:t2('cruise','marsj'),descent:t2('descent','nedstigning')};
function drawRoute(g,W,top,S,K){ const {C}=K, ph=K.ph, C0=CASES[S.wcase]; const x0=ph?42:62, x1=W-(ph?12:24), y0=top+26, hh=ph?250:Math.min(330,W*.33), y1=y0+hh, X=k=>x0+(x1-x0)*k, Y=a=>y1-(a<=10000?.4*a/10000:.4+.6*(a-10000)/(ZMAX-10000))*hh;
  g.fillStyle='rgba(8,14,20,.55)'; g.fillRect(x0,y0,x1-x0,hh);
  for(const f of [0,50,100,200,300,400]){ K.line(g,x0,Y(f*100),x1,Y(f*100),C.grid,1); K.txt(g,f?'FL'+f:'SFC',x0-5,Y(f*100)+3,C.dim,'right',8.5); }
  /* tropopause, warm layer, cloud */
  K.line(g,x0,Y(C0.trop*100),x1,Y(C0.trop*100),C.vio,1.2,[5,4]); K.txt(g,L(t2('tropopause','tropopause')),x1-4,Y(C0.trop*100)-4,C.vio,'right',8.5,600,K.SANS);
  if(C0.warm){ K.poly(g,C0.warm.map(([k,a])=>[X(k),Y(a)]),null,0,null,true,'rgba(236,90,71,.16)'); K.txt(g,L(t2('above 0 °C','over 0 °C')),X(.06),Y(4600),'#FF8A78','left',9,700,K.SANS); }
  C0.cl.forEach(c=>{ const col=c.k==='cb'?'rgba(238,243,247,.30)':c.k==='ci'?'rgba(238,243,247,.10)':'rgba(238,243,247,.17)';
    if(c.k==='len'||c.k==='rot'){ g.fillStyle=c.k==='len'?'rgba(238,243,247,.5)':'rgba(238,243,247,.28)'; g.beginPath(); g.ellipse(X((c.x0+c.x1)/2),Y((c.b+c.t)/2),(X(c.x1)-X(c.x0))/2,Math.max(3,(Y(c.b)-Y(c.t))/2),0,0,Math.PI*2); g.fill(); return; }
    if(c.k==='cb'){ const xm=X((c.x0+c.x1)/2), w2=(X(c.x1)-X(c.x0))/2; K.poly(g,[[xm-w2*.5,Y(c.b)],[xm-w2*.6,Y(c.t*.75)],[xm-w2*1.5,Y(c.t)],[xm+w2*1.8,Y(c.t)],[xm+w2*.6,Y(c.t*.75)],[xm+w2*.5,Y(c.b)]],'rgba(238,243,247,.5)',1,null,true,col); return; }
    g.fillStyle=col; K.rr(g,X(c.x0),Y(c.t),X(c.x1)-X(c.x0),Y(c.b)-Y(c.t),8); g.fill(); });
  /* the 0 °C lines */
  C0.frz.forEach(l=>{ K.poly(g,l.map(([k,a])=>[X(k),Y(a)]),C.blue,1.6,[3,3]); }); const fl0=C0.frz[0], fe=fl0[fl0.length-1]; K.txt(g,'0 °C',X(fe[0])-4,Y(fe[1])-5,C.blue,'right',9,700);
  /* hazards */
  C0.hz.forEach(h=>{ const col=HZC[h.k]; g.save(); g.globalAlpha=.2; g.fillStyle=col; g.fillRect(X(h.x0),Y(h.t),X(h.x1)-X(h.x0),Y(h.b)-Y(h.t)); g.restore();
    g.strokeStyle=col; g.lineWidth=1.3; g.setLineDash([5,3]); g.strokeRect(X(h.x0)+.5,Y(h.t)+.5,X(h.x1)-X(h.x0)-1,Y(h.b)-Y(h.t)-1); g.setLineDash([]);
    K.tag(g,L(h.lab),X((h.x0+h.x1)/2),Math.max(y0+10,Y(h.t)+(Y(h.b)-Y(h.t)<26?-10:12)),col,'center',ph?9:10); });
  if(C0.jet){ const jx=X(C0.jet.x), jy=Y(C0.jet.fl*100); K.dot(g,jx,jy,9,'rgba(201,182,242,.35)',C.vio,2); K.txt(g,'J',jx,jy+4,'#fff','center',10,700); K.tag(g,L(t2('jet core ','jetkjerne '))+C0.jet.kt+' kt',jx,jy-20,C.vio,'center',10); }
  /* terrain */
  const tp=[[X(0),y1]]; for(let i=0;i<=120;i++){ const k=i/120; tp.push([X(k),Y(terr(k))]); } tp.push([X(1),y1]); K.poly(g,tp,'rgba(255,255,255,.25)',1,null,true,'#24352B');
  /* wind across the mountains (mtw) */
  if(S.wcase==='mtw'){ for(let a=22000;a<=30000;a+=4000) K.arrow(g,X(.98),Y(a),X(.86),Y(a),'rgba(127,203,232,.85)',1.8); K.txt(g,L(t2('wind 270/60','vind 270/60')),X(.92),Y(30000)-8,C.blue,'center',9,700); }
  /* the flight */
  const H=hits(S), pa=path(S); const inH=(k,a)=>CASES[S.wcase].hz.find(h=>k>=h.x0&&k<=h.x1&&a>=h.b&&a<=h.t);
  for(let i=1;i<pa.pts.length;i++){ const [k0,a0]=pa.pts[i-1],[k1,a1]=pa.pts[i], hz=inH(k1,a1); K.line(g,X(k0),Y(a0),X(k1),Y(a1),hz?HZC[hz.k]:'#fff',hz?3.4:2.2); }
  K.tag(g,'FL'+Math.round(H.top/100)+(H.top<S.cfl*100-100?' '+L(t2('(highest reached on 175 NM)','(høyeste nådd på 175 NM)')):''),X(.5),Y(H.top)+(C0.jet?20:-14),'#fff','center',10);
  K.txt(g,'ENGM',X(0),y1+14,C.txt,'left',10,700); K.txt(g,'ENBR',X(1),y1+14,C.txt,'right',10,700); K.txt(g,DIST+' NM',X(.5),y1+14,C.dim,'center',9);
  /* the reports */
  let y=y1+38, w=x1-(ph?10:x0)+(ph?0:0); const xl=ph?10:x0;
  K.txt(g,L(t2('The briefing package','Briefingpakken')),xl,y,C.amb,'left',12,700,K.SANS); y+=16;
  C0.reps.forEach(([k,s])=>{ K.txt(g,k,xl,y+9,C.mut,'left',9.5,700); y=K.para(g,s,xl+(ph?58:70),y+9,w-(ph?58:70),C.txt,ph?9.5:10.5,500,K.MONO,1.35)+3; });
  y+=8; y=K.para(g,L(C0.sum),xl,y,w,C.txt,ph?10.5:11.5,500)+6;
  const hl=H.list; const msg=hl.length?L(t2('On your profile: ','På profilen din: '))+hl.map(o=>L(o.h.lab)+' ('+o.ph.map(p=>L(PHN[p])).join(', ')+')').join('; ')+'.':L(t2('Your profile misses the hazards on the chart.','Profilen din går klar av farene på kartet.'));
  y=K.para(g,msg,xl,y,w,hl.length?C.amb:C.ok,ph?10.5:11.5,650)+4;
  y=K.para(g,L(C0.act),xl,y,w,C.mut,ph?10.5:11,500);
  return y; }

/* ---------------- the lab ---------------- */
const tk={K:null};
FPK.lab({key:'wxbrief',
 views:[['wind',t2('Upper wind chart','Høydevindkart')],['sat',t2('Satellite','Satellitt')],['route',t2('The route','Ruten')]],
 S:{fl:340,jkt:150,jlat:60.2,jdir:262,trop:320,tdev:-8,dirn:'w',ch:'ir',night:0,feat:'front',wcase:'cat',cfl:340},
 draw:{wind:drawWind,sat:drawSat,route:drawRoute},
 chip(S){ if(S.mode==='wind'){ const wm=wind(S,MID[0],MID[1],S.fl), rw=routeW(S,S.fl), ta=temp(S,MID[1],S.fl); return [['FL',String(S.fl).padStart(3,'0')],[t2('Wind midway','Vind midt på'),F3(wm.dir)+'/'+Math.round(wm.kt)+' kt'],[t2('Temperature','Temperatur'),Math.round(ta)+' °C'],['ISA',sg(ta-isa(S.fl))],[rw.hw>=0?t2('Headwind','Motvind'):t2('Tailwind','Medvind'),Math.abs(Math.round(rw.hw))+' kt',rw.hw>40?'a':'g']]; }
  if(S.mode==='sat') return [[t2('Channel','Kanal'),S.ch==='ir'?'IR':'VIS'],[t2('Time','Tid'),L(S.night?t2('night','natt'):t2('day','dag'))],[t2('Feature','Fenomen'),L(FEAT[S.feat].t),'a']];
  const H=hits(S); return [[t2('Day','Dag'),L(CASES[S.wcase].t)],[t2('Cruise','Marsj'),'FL'+Math.round(H.top/100)],[t2('Hazards on the profile','Farer på profilen'),H.list.length,H.list.length?'r':'g']]; },
 legend(S,K){ const C=K.C; if(S.mode==='wind') return [['rgba(201,182,242,.6)',t2('60 / 80 / 100 / 120 kt and more','60 / 80 / 100 / 120 kt og mer')],[C.amb,t2('the route','ruten'),'ln'],['#F0C470',t2('temperature as printed','temperatur slik den står')],[C.blue,t2('wind with height','vind med høyden'),'ln']];
  if(S.mode==='sat') return [['#fff',S.ch==='ir'?t2('cold (high tops)','kaldt (høye topper)'):t2('bright (thick cloud, snow)','lyst (tykke skyer, snø)')],['#555',S.ch==='ir'?t2('warm (low tops, ground)','varmt (lave topper, bakke)'):t2('dark (sea, thin cloud)','mørkt (hav, tynne skyer)')],[C.blue,t2('selected feature','valgt fenomen'),'ln']];
  return [['#fff',t2('your profile','profilen din'),'ln'],[HZC.ice,t2('icing','ising')],[HZC.turb,t2('turbulence','turbulens')],[HZC.cb,'CB'],[C.blue,t2('0 °C','0 °C'),'ln'],[C.vio,t2('tropopause','tropopause'),'ln']]; },
 see(S){ if(S.mode==='wind') return t2('<b>The wind chart for one flight level, as the WAFS charts show it.</b> Each barb is the forecast wind at that point; the number beside it the temperature, negative unless marked PS. The shading is the jet stream. On the right, the wind at the middle of the route at every level: it grows up to the tropopause and falls off above it.','<b>Vindkartet for ett flygenivå, slik WAFS-kartene viser det.</b> Hver vindpil er varslet vind i punktet; tallet ved siden av er temperaturen, negativ om den ikke er merket PS. Skraveringen er jetstrømmen. Til høyre vinden midt på ruten i alle nivåer: den øker opp til tropopausen og avtar over den.');
  if(S.mode==='sat') return t2('<b>One moment, 3 December at 12 UTC, in two kinds of light.</b> Switch between visible and infrared and pick a feature: the pair tells you more than either picture alone. Fog is bright in the visible but almost invisible in the infrared; thin cirrus is the opposite.','<b>Ett øyeblikk, 3. desember kl. 12 UTC, i to slags lys.</b> Bytt mellom synlig og infrarødt og velg et fenomen: paret forteller mer enn hvert bilde alene. Tåke er lys i synlig men nesten usynlig i infrarødt; tynn cirrus er motsatt.');
  return t2('<b>The briefing put together along the route.</b> The cross-section is drawn from the reports below it: the SIGMET and SIGWX areas, the 0 °C level, the cloud, the tropopause and the jet. The white line is your climb, cruise and descent; it turns to the hazard colour where it goes through one. Move the cruise level and see what changes.','<b>Briefingen satt sammen langs ruten.</b> Snittet er tegnet ut fra rapportene under det: SIGMET- og SIGWX-områdene, 0 °C-nivået, skyene, tropopausen og jeten. Den hvite linjen er stigning, marsj og nedstigning; den får farefargen der den går gjennom en fare. Flytt marsjnivået og se hva som endrer seg.'); },
 ctl:[
  {h:t2('Wind chart','Vindkart'),pv:'wind',items:[{k:'fl',label:t2('Flight level','Flygenivå'),num:true,seg:FLS.map(f=>[String(f),{en:'FL'+String(f).padStart(3,'0'),no:'FL'+String(f).padStart(3,'0')}])},{k:'jkt',label:t2('Jet stream core speed','Jetstrømmens kjernefart'),min:40,max:200,step:5,f:v=>v+' kt'},{k:'dirn',label:t2('Direction of flight','Flyretning'),seg:[['w',t2('ENGM → ENBR','ENGM → ENBR')],['e',t2('ENBR → ENGM','ENBR → ENGM')]]}]},
  {h:t2('Satellite','Satellitt'),pv:'sat',items:[{k:'ch',label:t2('Channel','Kanal'),seg:[['vis',t2('Visible','Synlig')],['ir',t2('Infrared','Infrarødt')]]},{k:'night',label:t2('Time','Tid'),num:true,seg:[['0',t2('Day','Dag')],['1',t2('Night','Natt')]]},{k:'feat',label:t2('Feature','Fenomen'),seg:Object.keys(FEAT).map(k=>[k,FEAT[k].t])}]},
  {h:t2('The route','Ruten'),pv:'route',items:[{k:'wcase',label:t2('The day','Dagen'),seg:CKEYS.map(k=>[k,CASES[k].t])},{k:'cfl',label:t2('Planned cruise level','Planlagt marsjnivå'),min:100,max:390,step:10,f:v=>'FL'+v}]}],
 scn:{wind:[[t2('Jet at FL340','Jet i FL340'),{fl:340,jkt:150,dirn:'w'}],[t2('Low level: FL100','Lavt: FL100'),{fl:100,jkt:150}],[t2('Above the tropopause: FL390','Over tropopausen: FL390'),{fl:390,jkt:150}],[t2('Eastbound with the jet','Østover med jeten'),{fl:340,dirn:'e',jkt:150}],[t2('Weak flow','Svak vind'),{jkt:45,fl:340}]],
  sat:[[t2('The front in infrared','Fronten i infrarødt'),{ch:'ir',night:0,feat:'front'}],[t2('Fog: visible against infrared','Tåke: synlig mot infrarødt'),{ch:'vis',night:0,feat:'fog'}],[t2('Thin cirrus','Tynn cirrus'),{ch:'ir',night:0,feat:'ci'}],[t2('Snow or cloud?','Snø eller skyer?'),{ch:'vis',night:0,feat:'snow'}],[t2('CBs over the sea','CB over havet'),{ch:'ir',night:0,feat:'cb'}],[t2('At night','Om natten'),{ch:'vis',night:1,feat:'front'}]],
  route:CKEYS.map(k=>[CASES[k].t,{wcase:k,cfl:k==='cat'?340:k==='mtw'?240:k==='cb'?330:k==='fzra'?280:300}]).concat([[t2('CAT: go lower','CAT: gå lavere'),{wcase:'cat',cfl:260}]])},
 tasks:[
  {k:'barb',q:t2('A barb has one pennant, two full lines and a half line. What is the wind speed? (kt)','En vindpil har én trekant, to hele streker og en halv strek. Hva er vindstyrken? (kt)'),ins:[{lab:'kt',v:75,tol:0}],pre:{mode:'wind',fl:340},
   e:t2('50 + 10 + 10 + 5 = 75 kt.','50 + 10 + 10 + 5 = 75 kt.')},
  {k:'temp',q:t2('On the FL340 wind chart a barb has “52” beside it. What is the temperature?','På vindkartet for FL340 står det «52» ved en vindpil. Hva er temperaturen?'),opts:[t2('−52 °C','−52 °C'),t2('+52 °C','+52 °C'),t2('52 °F','52 °F'),t2('ISA +52','ISA +52')],c:0,pre:{mode:'wind',fl:340},
   e:t2('Temperatures on the wind and temperature charts are negative unless marked PS (plus).','Temperaturer på vind- og temperaturkartene er negative om de ikke er merket PS (pluss).')},
  {k:'hw',q:t2('Track 250°, wind 290/100 kt. What is the headwind component? (kt)','Kurs 250°, vind 290/100 kt. Hva er motvindskomponenten? (kt)'),ins:[{lab:t2('Headwind (kt)','Motvind (kt)'),v:76.6,tol:1.5}],pre:{mode:'wind',fl:340},
   e:t2('100 × cos 40° = 77 kt.','100 × cos 40° = 77 kt.')},
  {k:'isa',q:t2('The chart gives −40 °C at FL300. What is the ISA deviation? (°C)','Kartet gir −40 °C i FL300. Hva er ISA-avviket? (°C)'),ins:[{lab:'ISA ±',v:4.4,tol:.6}],pre:{mode:'wind',fl:300},
   e:t2('ISA at FL300 = 15 − 1.98 × 30 = −44.4 °C, so −40 °C is ISA +4.4.','ISA i FL300 = 15 − 1,98 × 30 = −44,4 °C, så −40 °C er ISA +4,4.')},
  {k:'jetfl',q:t2('Where in height is the jet stream core usually found?','Hvor i høyden ligger jetstrømmens kjerne vanligvis?'),opts:[t2('Just below the tropopause','Rett under tropopausen'),t2('Near the ground','Nær bakken'),t2('High in the stratosphere','Høyt i stratosfæren'),t2('At the freezing level','Ved frysenivået')],c:0,pre:{mode:'wind',fl:340},
   e:t2('The wind grows with height up to the tropopause and falls off above it; the core is just below the tropopause break.','Vinden øker med høyden opp til tropopausen og avtar over den; kjernen ligger rett under bruddet i tropopausen.')},
  {k:'fogsat',q:t2('Which looks bright in the visible picture but is hard to see in the infrared?','Hva er lyst i det synlige bildet, men vanskelig å se i infrarødt?'),opts:[t2('Fog and low stratus','Tåke og lav stratus'),t2('Cirrus','Cirrus'),t2('A CB','En CB'),t2('A frontal band','Et frontbånd')],c:0,pre:{mode:'sat',ch:'vis',night:0,feat:'fog'},
   e:t2('Thick enough to reflect sunlight, but with a top about as warm as the ground.','Tykk nok til å reflektere sollys, men med en topp omtrent like varm som bakken.')},
  {k:'cisat',q:t2('Thin cirrus in the infrared picture looks…','Tynn cirrus i det infrarøde bildet ser ut…'),opts:[t2('bright, because it is cold','lys, fordi den er kald'),t2('dark, because it is thin','mørk, fordi den er tynn'),t2('invisible','usynlig'),t2('the same as fog','som tåke')],c:0,pre:{mode:'sat',ch:'ir',night:0,feat:'ci'},
   e:t2('Infrared shows temperature; ice cloud at high level is cold even when thin.','Infrarødt viser temperatur; isskyer i stor høyde er kalde selv når de er tynne.')},
  {k:'night',q:t2('At night, which satellite channel still shows the cloud?','Om natten, hvilken satellittkanal viser fortsatt skyene?'),opts:[t2('Infrared','Infrarødt'),t2('Visible','Synlig'),t2('Neither','Ingen'),t2('Both equally','Begge like godt')],c:0,pre:{mode:'sat',ch:'vis',night:1},
   e:t2('Infrared measures the heat the cloud gives off, day and night; visible needs sunlight.','Infrarødt måler varmen skyen sender ut, dag og natt; synlig trenger sollys.')},
  {k:'fzra',q:t2('What is needed for freezing rain?','Hva trengs for underkjølt regn?'),opts:[t2('A layer above 0 °C aloft, over a layer below 0 °C near the ground','Et lag over 0 °C i høyden, over et lag under 0 °C nær bakken'),t2('A CB','En CB'),t2('Temperature below −20 °C','Temperatur under −20 °C'),t2('Strong wind','Sterk vind')],c:0,pre:{mode:'route',wcase:'fzra',cfl:280},
   e:t2('Snow melts in the warm layer and the drops fall, supercooled, into the cold layer below, where they freeze on impact.','Snøen smelter i det varme laget, og dråpene faller underkjølt ned i det kalde laget under, der de fryser når de treffer.')},
  {k:'rotor',q:t2('In a mountain wave, where are rotors found?','I en fjellbølge, hvor finner du rotorer?'),opts:[t2('In the lee, below the crest level','I le, under fjelltoppnivå'),t2('Upwind of the mountains','På lo-siden av fjellene'),t2('At the tropopause','Ved tropopausen'),t2('Above the lenticular cloud','Over linseskyene')],c:0,pre:{mode:'route',wcase:'mtw',cfl:240},
   e:t2('Under the wave crests downwind of the range, at about the height of the ridge; marked by rotor cloud when there is enough moisture.','Under bølgetoppene i le av fjellkjeden, omtrent i høyde med ryggen; synlige som rotorskyer når det er nok fuktighet.')},
  {k:'cat',q:t2('The SIGWX shows CAT FL280/380 around a jet at FL330. Which planned level on this short sector avoids it?','SIGWX viser CAT FL280/380 rundt en jet i FL330. Hvilket planlagt nivå på denne korte strekningen unngår det?'),opts:[t2('FL260','FL260'),t2('FL300','FL300'),t2('FL340','FL340'),t2('FL370','FL370')],c:0,pre:{mode:'route',wcase:'cat',cfl:260},
   e:t2('Below FL280 you are under the area, and westbound you also have less headwind.','Under FL280 er du under området, og vestover har du også mindre motvind.')},
  {k:'fog',dp:1,q:t2('Radiation fog forms most readily…','Strålingståke dannes lettest…'),opts:[t2('on a clear, calm night with moist air','en klar, stille natt med fuktig luft'),t2('in strong wind','i sterk vind'),t2('under a thick cloud cover','under et tykt skydekke'),t2('over the open sea','over åpent hav')],c:0,pre:{mode:'route',wcase:'fog',cfl:300},
   e:t2('The ground loses heat to a clear sky; light wind mixes the cooling into a shallow layer that reaches its dew point.','Bakken mister varme mot en klar himmel; svak vind blander avkjølingen inn i et tynt lag som når duggpunktet.')}],
 kc:K=>{ const {sv,tx}=KCS, g=o=>K.go(o); return [
  {grp:t2('Upper air charts','Høydekart'),sub:t2('Wind and temperature at your level','Vind og temperatur i ditt nivå')},
  Object.assign({k:'barb',t:t2('Wind barbs','Vindpiler'),d:t2('The staff points <b>to where the wind comes from</b>. Pennant 50 kt, full line 10, half line 5.','Staven peker <b>dit vinden kommer fra</b>. Trekant 50 kt, hel strek 10, halv strek 5.'),
   dd:t2('On the WAFS wind and temperature charts the barbs are on a grid; read the one nearest your route, or interpolate.','På WAFS-kartene for vind og temperatur står vindpilene i et rutenett; les den nærmest ruten, eller interpoler.'),see:t2('The key beside the chart.','Nøkkelen ved siden av kartet.'),
   ill:()=>sv(`<path d="M40,46 L150,46" stroke="#eef2f5" stroke-width="2.5"/><path d="M150,46 L140,20 L132,46 Z" fill="#eef2f5"/><path d="M126,46 L118,22 M114,46 L106,22" stroke="#eef2f5" stroke-width="2.5"/>${tx(60,30,'70 kt','#f0c470','middle',11)}`)},g({mode:'wind',fl:340})),
  Object.assign({k:'temp',t:t2('Temperatures on the chart','Temperaturer på kartet'),d:t2('Printed beside each barb, <b>negative unless marked PS</b>. Compare with ISA: 15 °C less 2 °C per 1 000 ft.','Står ved hver vindpil, <b>negative om de ikke er merket PS</b>. Sammenlign med ISA: 15 °C minus 2 °C per 1 000 ft.'),
   dd:t2('The temperature gives you the ISA deviation for performance and the true airspeed for a given Mach number.','Temperaturen gir ISA-avviket for ytelse og den sanne farten for et gitt Mach-tall.'),see:t2('The yellow numbers.','De gule tallene.'),
   ill:()=>sv(`${tx(100,40,'270/150  56','#f0c470','middle',16)}`)},g({mode:'wind',fl:340})),
  Object.assign({k:'jet',t:t2('The jet stream','Jetstrømmen'),d:t2('A narrow band of strong wind, <b>80 kt or more</b> on the SIGWX, just <b>below the tropopause</b>. Strongest in winter.','Et smalt bånd med sterk vind, <b>80 kt eller mer</b> på SIGWX, rett <b>under tropopausen</b>. Sterkest om vinteren.'),
   dd:t2('Above the tropopause the wind falls off quickly. The polar front jet lies over the polar front, which is why it so often crosses Norway.','Over tropopausen avtar vinden raskt. Polarfrontjeten ligger over polarfronten, og derfor krysser den så ofte Norge.'),see:t2('The violet shading, and the profile with height.','Den fiolette skraveringen, og profilen med høyden.'),
   ill:()=>sv(`<path d="M10,44 C60,20 120,60 190,30" stroke="#c9b6f2" stroke-width="10" fill="none" opacity=".5"/><path d="M10,44 C60,20 120,60 190,30" stroke="#c9b6f2" stroke-width="2" fill="none"/>`)},g({mode:'wind',fl:340,jkt:150})),
  Object.assign({k:'comp',t:t2('Wind on the route','Vind på ruten'),d:t2('Headwind = wind × cos(angle between wind and track). Westbound into a westerly jet, a <b>lower level</b> can pay.','Motvind = vind × cos(vinkelen mellom vind og kurs). Vestover mot en jet fra vest kan et <b>lavere nivå</b> lønne seg.'),
   dd:t2('Compare the groundspeed at two or three levels against the fuel flow at each; on a short sector the lower level often wins.','Sammenlign groundspeed i to–tre nivåer mot forbruket i hvert; på en kort strekning vinner ofte det lavere nivået.'),see:t2('The numbers under the profile.','Tallene under profilen.'),
   ill:()=>sv(`<path d="M20,40 L180,40" stroke="#f0b440" stroke-width="2" stroke-dasharray="6 4"/><path d="M170,22 L110,22" stroke="#7fcbe8" stroke-width="2.5"/><path d="M110,22 l8,-5 v10 z" fill="#7fcbe8"/>`)},g({mode:'wind',fl:240})),
  {grp:t2('Satellite pictures','Satellittbilder'),sub:t2('Two kinds of light','To slags lys')},
  Object.assign({k:'vis',t:t2('Visible','Synlig'),d:t2('Reflected sunlight: <b>thick cloud and snow are bright</b>, thin cloud grey, the sea dark. Only by day.','Reflektert sollys: <b>tykke skyer og snø er lyse</b>, tynne skyer grå, havet mørkt. Bare om dagen.'),
   dd:t2('Texture tells you the type: smooth for stratus and fog, lumpy for cumulus, shadows for tall tops.','Strukturen forteller typen: glatt for stratus og tåke, klumpete for cumulus, skygger for høye topper.'),see:t2('Fog over the eastern lowlands.','Tåke over Østlandet.'),
   ill:()=>sv(`<rect x="10" y="10" width="180" height="46" fill="#22272b"/><path d="M30,50 C60,30 90,46 120,34 C140,28 160,44 180,40 L180,56 L30,56 Z" fill="#e6e9ec"/>`)},g({mode:'sat',ch:'vis',night:0,feat:'fog'})),
  Object.assign({k:'ir',t:t2('Infrared','Infrarødt'),d:t2('Temperature: <b>cold, high tops white</b>, warm low tops and the ground grey. Day and night.','Temperatur: <b>kalde, høye topper hvite</b>, varme lave topper og bakken grå. Dag og natt.'),
   dd:t2('Water vapour pictures (around 6 µm) show the moisture in the upper air, and the dry slots and jet streams in it.','Vanndampbilder (rundt 6 µm) viser fuktigheten i høyden, og de tørre sonene og jetstrømmene i den.'),see:t2('The front and the CBs in infrared.','Fronten og CB-ene i infrarødt.'),
   ill:()=>sv(`<rect x="10" y="10" width="180" height="46" fill="#3a3f44"/><circle cx="70" cy="33" r="16" fill="#fff"/><ellipse cx="110" cy="28" rx="34" ry="8" fill="#e9ecef"/>`)},g({mode:'sat',ch:'ir',night:0,feat:'cb'})),
  Object.assign({k:'tell',t:t2('Telling them apart','Å skille dem'),d:t2('Put the two side by side: <b>fog</b> bright in VIS, grey in IR; <b>cirrus</b> faint in VIS, bright in IR; <b>snow</b> fixed to the valleys.','Sett de to ved siden av hverandre: <b>tåke</b> lys i VIS, grå i IR; <b>cirrus</b> svak i VIS, lys i IR; <b>snø</b> festet til dalene.'),
   dd:t2('A loop of several pictures shows movement: cloud moves, snow does not.','En sløyfe av flere bilder viser bevegelse: skyer flytter seg, snø gjør det ikke.'),see:t2('Snow on Hardangervidda in the visible picture.','Snø på Hardangervidda i det synlige bildet.'),
   ill:()=>sv(`${tx(55,30,'VIS','#eef2f5','middle',12)}${tx(145,30,'IR','#eef2f5','middle',12)}<rect x="25" y="38" width="60" height="14" fill="#e6e9ec"/><rect x="115" y="38" width="60" height="14" fill="#55595d"/>`)},g({mode:'sat',ch:'vis',night:0,feat:'snow'})),
  {grp:t2('Putting it together','Sette det sammen'),sub:t2('The hazards along one route','Farene langs én rute')},
  Object.assign({k:'sigmet',t:t2('SIGMET and SIGWX','SIGMET og SIGWX'),d:t2('<b>SIGMET</b>: an observed or forecast hazard now (valid up to 4 h). <b>SIGWX</b>: the forecast chart of jets, CAT, CBs, icing and fronts.','<b>SIGMET</b>: en observert eller varslet fare nå (gyldig inntil 4 t). <b>SIGWX</b>: varselkartet med jeter, CAT, CB, ising og fronter.'),
   dd:t2('SIGMET phenomena include TS (OBSC, EMBD, FRQ, SQL), SEV TURB, SEV ICE (and FZRA), SEV MTW, HVY DS/SS, VA and RDOACT CLD.','SIGMET-fenomener er blant annet TS (OBSC, EMBD, FRQ, SQL), SEV TURB, SEV ICE (og FZRA), SEV MTW, HVY DS/SS, VA og RDOACT CLD.'),see:t2('The reports under the cross-section.','Rapportene under snittet.'),
   ill:()=>sv(`${tx(100,30,'SEV MTW','#f0b440','middle',15)}${tx(100,50,'FL080/200','#eef2f5','middle',11)}`)},g({mode:'route',wcase:'mtw',cfl:240})),
  Object.assign({k:'fzra',t:t2('Freezing rain','Underkjølt regn'),d:t2('Needs a <b>warm layer aloft over cold air at the ground</b>. Gives severe clear ice in seconds, from the surface up to the warm layer.','Krever et <b>varmt lag i høyden over kald luft ved bakken</b>. Gir kraftig klaris på sekunder, fra bakken opp til det varme laget.'),
   dd:t2('The drops are large (SLD) and run back past the protected areas before freezing; ice protection designed for normal droplets cannot cope.','Dråpene er store (SLD) og renner bakover forbi de beskyttede områdene før de fryser; isbeskyttelse laget for vanlige dråper klarer det ikke.'),see:t2('The red warm layer over Oslo.','Det røde varme laget over Gardermoen.'),
   ill:()=>sv(`<rect x="10" y="10" width="180" height="16" fill="rgba(236,90,71,.35)"/><rect x="10" y="30" width="180" height="24" fill="rgba(127,203,232,.25)"/>${tx(100,22,'+2 °C','#ff8a78','middle',10)}${tx(100,46,'−2 °C  FZRA','#7fcbe8','middle',10)}`)},g({mode:'route',wcase:'fzra',cfl:280})),
  Object.assign({k:'mtw',t:t2('Mountain waves','Fjellbølger'),d:t2('Strong wind <b>across a ridge</b>, increasing with height, stable air at the crest: waves in the lee, <b>rotors below the crest</b>.','Sterk vind <b>på tvers av en rygg</b>, økende med høyden, stabil luft ved toppen: bølger i le, <b>rotorer under toppen</b>.'),
   dd:t2('Lenticular cloud marks the wave crests and stays in place while the wind blows through it. In dry air the waves are there with no cloud at all.','Linseskyer markerer bølgetoppene og står stille mens vinden blåser gjennom dem. I tørr luft er bølgene der uten skyer i det hele tatt.'),see:t2('The cross-section with a westerly.','Snittet med vestavind.'),
   ill:()=>sv(`<path d="M10,56 L70,56 L100,24 L130,56 L190,56" fill="#24352b"/><path d="M100,18 C120,6 140,30 160,18 C170,12 180,20 190,16" stroke="#7fcbe8" stroke-width="2" fill="none"/><ellipse cx="150" cy="12" rx="14" ry="4" fill="#eef2f5"/>`)},g({mode:'route',wcase:'mtw',cfl:240})),
  Object.assign({k:'cat',t:t2('CAT','CAT'),d:t2('Turbulence in clear air where the wind changes fast: around <b>jet streams</b>, worst on the <b>cold side just below the core</b>.','Turbulens i klar luft der vinden endrer seg raskt: rundt <b>jetstrømmer</b>, verst på <b>den kalde siden rett under kjernen</b>.'),
   dd:t2('A wind shear of more than about 5 kt per 1 000 ft vertically, or 20 kt per 100 NM horizontally, points to CAT. Ride reports from other aircraft are the best guide.','En vindskjær på mer enn rundt 5 kt per 1 000 ft vertikalt, eller 20 kt per 100 NM horisontalt, tyder på CAT. Meldinger fra andre fly er den beste veiledningen.'),see:t2('The jet day at FL340.','Jetdagen i FL340.'),
   ill:()=>sv(`<circle cx="100" cy="30" r="12" fill="rgba(201,182,242,.4)" stroke="#c9b6f2"/>${tx(100,35,'J','#fff','middle',12)}<rect x="40" y="14" width="120" height="34" fill="none" stroke="#f0b440" stroke-dasharray="5 3"/>`)},g({mode:'route',wcase:'cat',cfl:340})),
  Object.assign({k:'embd',t:t2('Embedded CBs','Innleirede CB'),d:t2('<b>EMBD</b>: thunderstorms hidden in layer cloud. You cannot see them; the <b>weather radar</b> and the SIGMET are your eyes.','<b>EMBD</b>: tordenvær skjult i lagskyer. Du ser dem ikke; <b>værradaren</b> og SIGMET-en er øynene dine.'),
   dd:t2('Severe turbulence, icing and hail can extend well outside the visible cell, under the anvil and on the downwind side.','Kraftig turbulens, ising og hagl kan strekke seg godt utenfor den synlige cellen, under ambolten og på le-siden.'),see:t2('The summer front.','Sommerfronten.'),
   ill:()=>sv(`<rect x="10" y="22" width="180" height="26" rx="6" fill="rgba(238,243,247,.2)"/><path d="M85,48 L80,20 L60,10 L150,10 L120,20 L115,48 Z" fill="rgba(236,90,71,.35)" stroke="#ec5a47"/>`)},g({mode:'route',wcase:'cb',cfl:330})),
  Object.assign({k:'fog',t:t2('Fog at the aerodrome','Tåke på flyplassen'),d:t2('<b>Radiation fog</b>: clear, calm night. <b>Advection fog</b>: moist air over a colder surface. Both decide the take-off and landing, not the cruise.','<b>Strålingståke</b>: klar, stille natt. <b>Adveksjonståke</b>: fuktig luft over en kaldere overflate. Begge avgjør avgang og landing, ikke marsjen.'),
   dd:t2('Read the trend in the METAR and the BECMG groups in the TAF for when it lifts, and compare the RVR with your minima.','Les trenden i METAR og BECMG-gruppene i TAF-en for når den letter, og sammenlign RVR med minimaene dine.'),see:t2('The fog day.','Tåkedagen.'),
   ill:()=>sv(`<rect x="10" y="38" width="180" height="18" fill="rgba(201,210,218,.5)"/>${tx(100,28,'R01L/0500N FG','#eef2f5','middle',11)}`)},g({mode:'route',wcase:'fog',cfl:300}))]; },
 dd:()=>{ const Pp=s=>`<p>${s}</p>`; return [
  ['charts',t2('The forecast charts','Varselkartene'),t2('Wind and temperature, and significant weather','Vind og temperatur, og signifikant vær'),t2(
   Pp('The World Area Forecast System (WAFS) produces <b>wind and temperature charts</b> for fixed flight levels (for example FL050, 100, 180, 240, 300, 340, 390, 450) and <b>significant weather (SIGWX) charts</b>, each valid at a fixed time (00, 06, 12, 18 UTC). High-level SIGWX covers FL250–630; medium and low-level charts cover the levels below for regional and low-level flights.')+Pp('On the SIGWX: jet streams (with speed and level, from 80 kt), CAT areas with their levels, CB areas (ISOL, OCNL, FRQ, EMBD) with bases and tops (XXX = below the chart), moderate and severe icing and turbulence, the tropopause height, fronts and the freezing level.'),
   Pp('World Area Forecast System (WAFS) lager <b>vind- og temperaturkart</b> for faste flygenivåer (for eksempel FL050, 100, 180, 240, 300, 340, 390, 450) og <b>kart over signifikant vær (SIGWX)</b>, hvert gyldig på et fast tidspunkt (00, 06, 12, 18 UTC). SIGWX for store høyder dekker FL250–630; kart for middels og lave høyder dekker nivåene under for regionale og lave flyginger.')+Pp('På SIGWX: jetstrømmer (med fart og nivå, fra 80 kt), CAT-områder med nivåer, CB-områder (ISOL, OCNL, FRQ, EMBD) med base og topp (XXX = under kartet), moderat og kraftig ising og turbulens, tropopausehøyden, fronter og frysenivået.'))],
  ['sat',t2('Satellite pictures','Satellittbilder'),t2('Orbits and channels','Baner og kanaler'),t2(
   Pp('<b>Geostationary</b> satellites (such as Meteosat) sit 36 000 km above the equator and see the same disc every few minutes, but the view of the Nordic countries is oblique. <b>Polar-orbiting</b> satellites pass much lower and give sharper pictures of the north, a few times a day.')+Pp('<b>Visible</b> (around 0.6 µm): reflected sunlight, by day only. <b>Infrared</b> (around 10.8 µm): the temperature of what the satellite sees, day and night; cold is shown white. <b>Water vapour</b> (around 6.2 µm): moisture in the upper air, showing the flow even where there is no cloud.'),
   Pp('<b>Geostasjonære</b> satellitter (som Meteosat) står 36 000 km over ekvator og ser den samme skiven med få minutters mellomrom, men ser Norden skrått. <b>Polarbane</b>-satellitter passerer mye lavere og gir skarpere bilder av nord, noen ganger i døgnet.')+Pp('<b>Synlig</b> (rundt 0,6 µm): reflektert sollys, bare om dagen. <b>Infrarødt</b> (rundt 10,8 µm): temperaturen på det satellitten ser, dag og natt; kaldt vises hvitt. <b>Vanndamp</b> (rundt 6,2 µm): fuktigheten i høyden, som viser strømningen også der det ikke er skyer.'))],
  ['sigmet',t2('SIGMET, AIRMET and GAMET','SIGMET, AIRMET og GAMET'),t2('Warnings for the route','Varsler for ruten'),t2(
   Pp('A <b>SIGMET</b> warns of weather that may affect the safety of all aircraft: thunderstorms (OBSC, EMBD, FRQ, SQL TS, with or without hail), severe turbulence, severe icing (and FZRA), severe mountain waves, heavy dust or sand storms, volcanic ash and radioactive cloud. Valid up to 4 hours (6 for volcanic ash and tropical cyclones).')+Pp('An <b>AIRMET</b> covers the same kinds of hazard at lower intensity for low-level flights (below FL100, or FL150 in mountains). A <b>GAMET</b> is an area forecast for low-level flights in abbreviated plain language.'),
   Pp('En <b>SIGMET</b> varsler om vær som kan påvirke sikkerheten for alle fly: tordenvær (OBSC, EMBD, FRQ, SQL TS, med eller uten hagl), kraftig turbulens, kraftig ising (og FZRA), kraftige fjellbølger, kraftige støv- eller sandstormer, vulkansk aske og radioaktive skyer. Gyldig inntil 4 timer (6 for vulkansk aske og tropiske sykloner).')+Pp('En <b>AIRMET</b> dekker samme slags farer med lavere styrke for lave flyginger (under FL100, eller FL150 i fjellet). En <b>GAMET</b> er et områdevarsel for lave flyginger i forkortet klartekst.'))],
  ['ice',t2('Icing along the route','Ising langs ruten'),t2('Where to expect it','Hvor du kan vente den'),t2(
   Pp('Icing needs <b>supercooled liquid water</b>: cloud or precipitation between 0 °C and about −20 °C is the main band, most severe near 0 to −10 °C in cumuliform cloud. <b>Rime</b> (small drops, freezing at once, rough and white), <b>clear ice</b> (large drops spreading before they freeze, heavy and smooth), <b>mixed</b> in between. Freezing rain and drizzle are <b>supercooled large drops (SLD)</b>, which run back past the protected areas.')+Pp('On the chart: find the freezing level, the cloud above it, and the SIGWX and SIGMET icing areas. Plan to spend as little time as possible between 0 °C and −15 °C in cloud.'),
   Pp('Ising krever <b>underkjølt vann</b>: skyer eller nedbør mellom 0 °C og rundt −20 °C er hovedbåndet, verst nær 0 til −10 °C i cumulusskyer. <b>Rimis</b> (små dråper som fryser med en gang, ru og hvit), <b>klaris</b> (store dråper som sprer seg før de fryser, tung og glatt), <b>blandet</b> i mellom. Underkjølt regn og yr er <b>store underkjølte dråper (SLD)</b>, som renner bakover forbi de beskyttede områdene.')+Pp('På kartet: finn frysenivået, skyene over det, og isingsområdene i SIGWX og SIGMET. Planlegg å være kortest mulig mellom 0 °C og −15 °C i skyer.'))],
  ['order',t2('A briefing, in order','En briefing, i rekkefølge'),t2('From the big picture to the runway','Fra det store bildet til rullebanen'),t2(
   Pp('1. <b>The big picture</b>: surface analysis and satellite: where are the fronts and highs, and how do they move? 2. <b>The route</b>: SIGWX, wind and temperature charts and SIGMETs: jets, CAT, CBs, icing, mountain waves, the freezing level; choose the level. 3. <b>The aerodromes</b>: METAR and TAF for departure, destination and alternates against the minima, in the window around your times. 4. <b>Decide</b>: go, delay, another level or route, more fuel, another alternate.'),
   Pp('1. <b>Det store bildet</b>: bakkeanalyse og satellitt: hvor er frontene og høytrykkene, og hvordan flytter de seg? 2. <b>Ruten</b>: SIGWX, vind- og temperaturkart og SIGMET: jeter, CAT, CB, ising, fjellbølger, frysenivået; velg nivå. 3. <b>Flyplassene</b>: METAR og TAF for avgang, destinasjon og alternativer mot minimaene, i vinduet rundt tidene dine. 4. <b>Bestem</b>: dra, vent, et annet nivå eller rute, mer drivstoff, et annet alternativ.'))]]; },
 take:[t2('<b>Barbs:</b> the staff points into the wind; pennant 50, line 10, half 5 kt. Chart temperatures are negative unless marked PS.','<b>Vindpiler:</b> staven peker mot vinden; trekant 50, strek 10, halv 5 kt. Temperaturene på kartet er negative om de ikke er merket PS.'),
  t2('<b>Jet stream:</b> just below the tropopause, 80 kt or more; CAT worst on the cold side just below the core.','<b>Jetstrøm:</b> rett under tropopausen, 80 kt eller mer; CAT verst på den kalde siden rett under kjernen.'),
  t2('<b>Satellite:</b> visible shows thickness (by day), infrared shows temperature (day and night). Fog bright in VIS, grey in IR.','<b>Satellitt:</b> synlig viser tykkelse (om dagen), infrarødt viser temperatur (dag og natt). Tåke lys i VIS, grå i IR.'),
  t2('<b>Freezing rain:</b> warm air aloft over cold air at the ground; severe icing from the surface.','<b>Underkjølt regn:</b> varm luft i høyden over kald luft ved bakken; kraftig ising fra bakken.'),
  t2('<b>Mountain waves:</b> strong wind across a ridge in stable air; rotors in the lee below the crest.','<b>Fjellbølger:</b> sterk vind på tvers av en rygg i stabil luft; rotorer i le under toppen.'),
  t2('<b>Brief in order:</b> big picture, route, aerodromes, decide.','<b>Brief i rekkefølge:</b> det store bildet, ruten, flyplassene, bestem.')],
 maid:[t2('Picture, route, field, decide','Bilde, rute, flyplass, bestem'),t2('Start wide and narrow down: you cannot judge a TAF without knowing what weather system is coming.','Start bredt og snevre inn: du kan ikke vurdere en TAF uten å vite hvilket værsystem som kommer.')],
 quiz:()=>[
  {q:t2('A wind barb with two pennants and one full line is…','En vindpil med to trekanter og én hel strek er…'),a:[t2('110 kt','110 kt'),t2('120 kt','120 kt'),t2('60 kt','60 kt'),t2('21 kt','21 kt')],c:0,e:t2('50 + 50 + 10.','50 + 50 + 10.')},
  {q:t2('On a wind and temperature chart, "PS02" means…','På et vind- og temperaturkart betyr «PS02»…'),a:[t2('+2 °C','+2 °C'),t2('−2 °C','−2 °C'),t2('pressure 1002 hPa','trykk 1002 hPa'),t2('ISA +2','ISA +2')],c:0,e:t2('PS = plus; without it the temperature is negative.','PS = pluss; uten det er temperaturen negativ.')},
  {q:t2('The jet stream core is usually found…','Jetstrømmens kjerne ligger vanligvis…'),a:[t2('just below the tropopause','rett under tropopausen'),t2('just above the tropopause','rett over tropopausen'),t2('at the freezing level','ved frysenivået'),t2('at 5 000 ft','i 5 000 ft')],c:0,e:t2('The wind peaks at the tropopause and falls off above it.','Vinden er sterkest ved tropopausen og avtar over den.')},
  {q:t2('CAT near a jet stream is most likely…','CAT nær en jetstrøm er mest sannsynlig…'),a:[t2('on the cold side, just below the core','på den kalde siden, rett under kjernen'),t2('in the core itself','i selve kjernen'),t2('on the warm side, far above','på den varme siden, langt over'),t2('only in cloud','bare i skyer')],c:0,e:t2('Where the shear is strongest: the polar side, just below the core.','Der skjæret er sterkest: polarsiden, rett under kjernen.')},
  {q:t2('In an infrared satellite picture, white means…','I et infrarødt satellittbilde betyr hvitt…'),a:[t2('cold, usually high cloud tops','kaldt, vanligvis høye skytopper'),t2('thick cloud','tykke skyer'),t2('warm ground','varm bakke'),t2('snow','snø')],c:0,e:t2('IR shows temperature; the coldest is shown white.','IR viser temperatur; det kaldeste vises hvitt.')},
  {q:t2('Fog in the satellite pictures is…','Tåke i satellittbildene er…'),a:[t2('bright in visible, hard to see in infrared','lys i synlig, vanskelig å se i infrarødt'),t2('bright in both','lys i begge'),t2('dark in visible, bright in infrared','mørk i synlig, lys i infrarødt'),t2('invisible in both','usynlig i begge')],c:0,e:t2('It reflects sunlight, but its top is about as warm as the ground.','Den reflekterer sollys, men toppen er omtrent like varm som bakken.')},
  {q:t2('A SIGMET is normally valid for no more than…','En SIGMET er normalt gyldig i høyst…'),a:[t2('4 hours','4 timer'),t2('1 hour','1 time'),t2('12 hours','12 timer'),t2('24 hours','24 timer')],c:0,e:t2('4 hours; up to 6 for volcanic ash and tropical cyclones.','4 timer; inntil 6 for vulkansk aske og tropiske sykloner.')},
  {q:t2('"EMBD TS" in a SIGMET means thunderstorms that are…','«EMBD TS» i en SIGMET betyr tordenvær som er…'),a:[t2('hidden in layer cloud','skjult i lagskyer'),t2('in a line','på en linje'),t2('isolated','isolerte'),t2('dissipating','i oppløsning')],c:0,e:t2('Embedded: not visible from outside the cloud.','Innleiret: ikke synlig utenfor skyene.')},
  {q:t2('Freezing rain at the ground needs…','Underkjølt regn ved bakken krever…'),a:[t2('a layer above 0 °C aloft over a sub-zero layer near the ground','et lag over 0 °C i høyden over et lag under null nær bakken'),t2('a CB','en CB'),t2('a strong jet stream','en sterk jetstrøm'),t2('temperatures below −20 °C','temperaturer under −20 °C')],c:0,e:t2('Snow melts in the warm layer and the drops supercool in the cold layer below.','Snøen smelter i det varme laget, og dråpene underkjøles i det kalde laget under.')},
  {q:t2('Rotors in a mountain wave are found…','Rotorer i en fjellbølge finnes…'),a:[t2('in the lee, below the crest level','i le, under fjelltoppnivå'),t2('on the windward side','på lo-siden'),t2('above the lenticular cloud','over linseskyene'),t2('only in summer','bare om sommeren')],c:0,e:t2('Under the wave crests downwind of the ridge.','Under bølgetoppene på le-siden av ryggen.')},
  {q:t2('Radiation fog usually clears…','Strålingståke letter vanligvis…'),a:[t2('as the sun heats the ground or the wind increases','når solen varmer bakken eller vinden øker'),t2('when the temperature falls','når temperaturen faller'),t2('at sunset','ved solnedgang'),t2('when the wind drops','når vinden løyer')],c:0,e:t2('Heating or mixing lifts it; in midwinter the low sun may not manage.','Oppvarming eller blanding løfter den; midt på vinteren klarer den lave solen det kanskje ikke.')},
  {q:t2('Visible satellite pictures are of no use…','Synlige satellittbilder er ubrukelige…'),a:[t2('at night','om natten'),t2('over the sea','over havet'),t2('in summer','om sommeren'),t2('for fronts','for fronter')],c:0,e:t2('They show reflected sunlight.','De viser reflektert sollys.')}],
 qn:10,
 dict:{'Weather briefing for a flight':'Værbriefing for en flyging','NORDAP Virtual Labs · Meteorology':'NORDAP Virtual Labs · Meteorologi'},
 leadNo:'Fra kartene til avgjørelsen: les vind- og temperaturkartet, tolk satellittbildene i synlig og infrarødt lys, og sett METAR, TAF, SIGMET og SIGWX sammen langs ruten på fem realistiske dager.',
 kin:t2('The ideas behind a weather briefing: upper air charts, satellite pictures, and the hazards along the route.','Ideene bak en værbriefing: høydekart, satellittbilder og farene langs ruten.'),
 xLead:t2('One route, Oslo to Bergen, three views. Read the Upper wind chart for your level, the Satellite picture for the big picture, and then the whole briefing along The route on five different days.','Én rute, Gardermoen til Bergen, tre visninger. Les Høydevindkartet for nivået ditt, Satellittbildet for det store bildet, og så hele briefingen langs Ruten på fem forskjellige dager.'),
 foot:t2('<b>Model and limitations.</b> Teaching model, not for flight. The charts, satellite pictures, METARs, TAFs, SIGMETs and SIGWX texts are invented to show typical cases, and the wind and temperature fields are simple formulas. Report formats follow ICAO Annex 3 as adopted in Regulation (EU) 2017/373; operational limits (take-off minima, holdover times, CB avoidance distances) are the operator’s. Always use the official briefing.',
  '<b>Modell og begrensninger.</b> Undervisningsmodell, ikke for flyging. Kartene, satellittbildene, METAR, TAF, SIGMET og SIGWX-tekstene er oppdiktet for å vise typiske tilfeller, og vind- og temperaturfeltene er enkle formler. Rapportformatene følger ICAO Annex 3 slik den er tatt inn i forordning (EU) 2017/373; operative grenser (avgangsminima, holdover-tider, avstand til CB) er operatørens. Bruk alltid den offisielle briefingen.'),
 core:{title:t2('A weather briefing, in one picture','En værbriefing, i ett bilde'),sub:t2('The wind at your level, the big picture from space, and the hazards on the route.','Vinden i nivået ditt, det store bildet fra verdensrommet, og farene på ruten.'),
  label:t2('An upper wind chart, satellite pictures in visible and infrared light, and the route cross-section on three days.','Et høydevindkart, satellittbilder i synlig og infrarødt lys, og snittet langs ruten på tre dager.'),
  foot:t2('Invented charts, pictures and reports. Not for flight.','Oppdiktede kart, bilder og rapporter. Ikke for flyging.'),snap:['fl','night'],
  steps:[{mode:'wind',s:{fl:100},t:t2('The wind at FL100','Vinden i FL100'),d:t2('Barbs and temperatures as the chart prints them.','Vindpiler og temperaturer slik kartet skriver dem.')},
   {mode:'wind',s:{fl:340},t:t2('The jet at FL340','Jeten i FL340'),d:t2('Just below the tropopause the wind is strongest.','Rett under tropopausen er vinden sterkest.')},
   {mode:'sat',s:{ch:'ir',feat:'front'},t:t2('The front in infrared','Fronten i infrarødt'),d:t2('Cold, high tops are white.','Kalde, høye topper er hvite.')},
   {mode:'sat',s:{ch:'vis',feat:'fog'},t:t2('Fog in visible light','Tåke i synlig lys'),d:t2('Bright here, almost gone in the infrared.','Lys her, nesten borte i infrarødt.')},
   {mode:'route',s:{wcase:'fzra',cfl:280},t:t2('Freezing rain at Oslo','Underkjølt regn på Gardermoen'),d:t2('A warm layer aloft over the cold ground.','Et varmt lag i høyden over kald bakke.')},
   {mode:'route',s:{wcase:'mtw',cfl:240},t:t2('Waves over the mountains','Bølger over fjellet'),d:t2('Rotors in the lee, below the crests.','Rotorer i le, under toppene.')},
   {mode:'route',s:{wcase:'cat',cfl:260},t:t2('Under the CAT','Under CAT'),d:t2('A lower level misses the turbulence and the headwind.','Et lavere nivå unngår turbulensen og motvinden.')}]}
});
})();
