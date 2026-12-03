/* NORDAP – aero-hs.js: "Step by step" for High-speed flight (EASA 081 02 High-speed aerodynamics, 081 03 Mach tuck and upset, 081 06 Limitations).
   Three chapters: Mach and the speeds, transonic flow and sweep, Mach tuck, buffet and the speed limits.
   ISA atmosphere; the aircraft is the typical twin jet of aerokit.js with teaching buffet and drag-rise values. Not for operational use. */
(function(){
'use strict';
const K=window.AEROKIT; if(!K) return;
const {U,C,D2R,R2D,G0,L,nf,t2,M,kt,ms,bg,tape,bar,jetSide,jetTop,chart,curve,vec,note,arc,mark,fmtKt}=K;
const seg=U.seg;
const box=(W,H,X,o)=>{ o=o||{}; const l=(X.ph?48:62)*U.fs, r=(o.r||18), t=(o.t||66)*U.fs, b=(X.ph?40:44)*U.fs; const x0=o.x!=null?o.x:l, w0=(o.w!=null?o.w:W-l-r); return {x:x0,y:t,w:w0,h:(o.h!=null?o.h:H-t-b)}; };
const FLf=ft=>'FL'+String(Math.round(ft/100)).padStart(3,'0');

/* ---- ISA ---- */
const TK=ft=>ft<=36089?288.15-0.0019812*ft:216.65;
const del=ft=>ft<=36089?Math.pow(TK(ft)/288.15,5.2559):0.22336*Math.exp(-(ft-36089)/20806);
const aKt=ft=>38.967*Math.sqrt(TK(ft));
const A0=661.47;
function casFromM(Mn,ft){ const p=del(ft), qc=p*(Math.pow(1+0.2*Mn*Mn,3.5)-1); return A0*Math.sqrt(5*(Math.pow(qc+1,2/7)-1)); }
function mFromCas(cas,ft){ const qc=Math.pow(1+0.2*(cas/A0)**2,3.5)-1, p=del(ft); return Math.sqrt(5*(Math.pow(qc/p+1,2/7)-1)); }
/* ---- transonic teaching numbers ---- */
const MCRIT0=0.72, SWEEP=25;
const mcrit=sw=>Math.min(.95,MCRIT0/Math.cos(sw*D2R)*0.97+0.03*(1-Math.cos(sw*D2R)));
const cdw=(Mn,mc)=>Mn<=mc?0:20*Math.pow(Mn-mc,4)+0.4*Math.pow(Math.max(0,Mn-mc-0.06),2);
const fLoc=x=>1+0.3*Math.exp(-Math.pow((x-0.28)/0.3,2));      /* local-to-free-stream Mach on the upper surface */
/* buffet: the CL at which buffet starts, against Mach */
const CLb=Mn=>Mn<0.6?0.95:Mn<0.78?0.95-(Mn-0.6):Math.max(0.05,0.77-6*(Mn-0.78)-30*Math.max(0,Mn-0.82)**2);
const CLreq=(Mn,ft,m,n)=>(n||1)*(m||M.m)*G0/(0.7*101325*del(ft)*Mn*Mn*M.S);
function buffetRange(ft,m,n){ let lo=null, hi=null; for(let Mn=0.1;Mn<=0.95;Mn+=0.001){ const ok=CLreq(Mn,ft,m,n)<=CLb(Mn); if(ok&&lo==null) lo=Mn; if(ok) hi=Mn; } return lo==null?null:[lo,hi]; }
const VMO=350, MMO=0.82;


/* ---------- the 3D stage (aero3d.js) ---------- */
const A=window.A3D, ALT=1200;
const V3=(x,y,z)=>A.V(x,y,z);
let g_=null, W_=0;
const tag=(p,txt,col,o)=>{ const q=A.P(p); if(q) U.pill(g_,txt,q[0]+((o&&o.dx)||0),q[1]+((o&&o.dy)||0),{al:(o&&o.al)||'center',col,size:(o&&o.size)||12,fit:W_}); return q; };
const begin=(g,W)=>{ g_=g; W_=W; return A&&A.begin(); };
const no3d=(g,W,H)=>{ bg(g,W,H); U.txt(g,L(t2('3D is not available in this browser.','3D er ikke tilgjengelig i denne nettleseren.')),W/2,H/2,{al:'center',col:C.dim,size:13}); };
const sway=(X,amp)=>Math.sin(X.tm*.25)*(amp||14)*D2R;

/* =====================================================================================
   CHAPTER 1 · MACH NUMBER AND THE SPEEDS  (081 02 01)
   ===================================================================================== */
const ch1={k:'mach',lo:'081 02',t:t2('Mach and the speeds','Mach og fartene'),
 d:t2('The speed of sound, Mach number, the crossover and the flow regimes.','Lydhastigheten, machtallet, overgangshøyden og strømningsområdene.'),
 S:{ft:35000,tas:450,cas:300,mn:.78,mm:.8},
 steps:[
 {k:'h-sound',t:t2('Speed of sound and Mach number','Lydhastighet og machtall'),
  d:t2('The speed of sound depends <em>only on the air temperature</em>: about 661 kt at sea level in ISA, falling as the air cools with height to about 573 kt at the tropopause, then constant. The <em>Mach number</em> is the true airspeed divided by the local speed of sound, so the same TAS gives a higher Mach number in colder air.',
       'Lydhastigheten avhenger <em>bare av lufttemperaturen</em>: omtrent 661 kt ved havnivå i ISA, synkende når luften blir kaldere med høyden til omtrent 573 kt ved tropopausen, deretter konstant. <em>Machtallet</em> er sann fart delt på den lokale lydhastigheten, så samme TAS gir høyere machtall i kaldere luft.'),
  fx:t2('a = 38.95 × √T (kt, T in kelvin)   ·   M = TAS ÷ a','a = 38,95 × √T (kt, T i kelvin)   ·   M = TAS ÷ a'),
  look:t2('The aircraft at your altitude. The panel compares your true airspeed with the speed of sound in the air around you; their ratio is the Mach number. Climb and the air cools, so the same TAS gives a higher Mach number.','Flyet i valgt høyde. Panelet sammenligner din sanne fart med lydhastigheten i luften rundt deg; forholdet er machtallet. Stig, og luften blir kaldere, så samme TAS gir høyere machtall.'),


  ctl:[{k:'tas',label:t2('True airspeed','Sann fart'),min:250,max:560,step:5,f:v=>fmtKt(v)},{k:'ft',label:t2('Altitude','Høyde'),min:0,max:45000,step:500,f:v=>FLf(v)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, sA=aKt(S.ft), mn=S.tas/sA, alt=Math.max(300,S.ft*.3048);
    const ac=A.plane('main','a320'); A.pose(ac,0,alt,0,2,0,0);
    A.camera(V3(ph?-10:28,alt+12,ph?120:100),V3(ph?-10:28,alt-3,0),32); A.draw(g,W,H);
    const bx=ph?16:W*.52, bw=ph?W-32:W*.4, by=ph?H*.6:H*.22, mx=Math.max(700,S.tas*1.1); U.panel(g,bx-14,by-48*U.fs,bw+28,ph?H*.38:H*.6,{r:8});
    U.txt(g,FLf(S.ft)+' · '+nf(TK(S.ft)-273.15)+' °C',bx,by-24*U.fs,{size:13,col:C.white,w:700,mono:true});
    bar(g,bx,by+6,bw,sA,mx,C.amber,L(t2('speed of sound here','lydhastighet her')),nf(sA)+' kt',{h:16});
    bar(g,bx,by+56*U.fs,bw,S.tas,mx,C.cyan,L(t2('your true airspeed','din sanne fart')),nf(S.tas)+' kt',{h:16});
    U.txt(g,'M = '+nf(S.tas)+' ÷ '+nf(sA)+' =',bx,by+112*U.fs,{size:13.5,col:C.ink,mono:true}); U.txt(g,nf(mn,3),bx+bw,by+112*U.fs,{al:'right',size:22,col:mn>=1?C.red:C.white,mono:true,w:700});
    if(!ph) U.txt(g,L(t2('colder air → slower sound → higher Mach for the same TAS','kaldere luft → lavere lydhastighet → høyere mach for samme TAS')),bx,by+140*U.fs,{size:11.5,col:C.dim}); },
  chip:S=>[[t2('Temperature','Temperatur'),nf(TK(S.ft)-273.15)+' °C'],[t2('Speed of sound','Lydhastighet'),fmtKt(aKt(S.ft))],['Mach',nf(S.tas/aKt(S.ft),3)]]},

 {k:'h-cross',t:t2('IAS, Mach and the crossover','IAS, mach og overgangshøyden'),
  d:t2('Climbing at a constant <em>IAS</em>, the TAS and the Mach number both rise. Climbing at a constant <em>Mach number</em>, the IAS falls. A jet climbs at a fixed IAS until the Mach number reaches the planned value, the <em>crossover altitude</em>, then holds the Mach number. Above the crossover the limit that matters is MMO; below it, VMO.',
       'Stiger du med konstant <em>IAS</em>, øker både TAS og machtallet. Stiger du med konstant <em>machtall</em>, faller IAS. Et jetfly stiger med fast IAS til machtallet når planlagt verdi, <em>overgangshøyden</em>, og holder så machtallet. Over overgangshøyden er det MMO som begrenser; under den VMO.'),
  fx:t2('Constant IAS in the climb → M rises · constant M in the climb → IAS falls','Konstant IAS i stigning → M øker · konstant M i stigning → IAS faller'),
  look:t2('The climb played out: blue while the IAS is held and the Mach number creeps up, amber once the Mach number is reached and held while the IAS falls. Right: the speed tape and Mach readout as on the PFD.','Stigningen spilt av: blått mens IAS holdes og machtallet kryper opp, gult når machtallet er nådd og holdes mens IAS faller. Til høyre: fartsbåndet og machvisningen som på PFD-en.'),

  ctl:[{k:'cas',label:t2('Climb IAS','Stige-IAS'),min:250,max:340,step:5,f:v=>fmtKt(v)},{k:'mn',label:t2('Climb Mach','Stige-mach'),min:.6,max:.85,step:.01,f:v=>'M '+nf(v,2)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, per=14, k=Math.min(1,(X.tm%per)/(per-2)), h=2000+k*37000;
    let hx=null; for(let hh=0;hh<=45000;hh+=50){ if(mFromCas(S.cas,hh)>=S.mn){ hx=hh; break; } }
    const atMach=hx!=null&&h>=hx, cas=atMach?casFromM(S.mn,h):S.cas, mn=atMach?S.mn:mFromCas(S.cas,h), alt=h*.3048;
    const ac=A.plane('main','a320'); A.pose(ac,0,alt,0,10,0,0);
    A.camera(V3(ph?-12:20,alt+14,ph?120:100),V3(ph?-12:20,alt,0),32); A.draw(g,W,H);
    const tx=ph?W-64*U.fs:W-100*U.fs, tw=ph?52*U.fs:72*U.fs; tape(g,tx,H*.12,tw,H*.6,cas,{span:40,title:'IAS'});
    U.panel(g,tx-6,H*.76,tw,34*U.fs,{r:4,bg:'#0b1116',bd:atMach?C.amber:'#E2E8EE'}); U.txt(g,'M '+nf(mn,3).replace(/^0/,''),tx-6+tw/2,H*.76+23*U.fs,{al:'center',size:15,mono:true,w:700,col:atMach?C.amber:C.white});
    U.txt(g,FLf(h),tx-6+tw/2,H*.76+52*U.fs,{al:'center',size:12,mono:true,col:'#0c1319',w:700});
    /* the profile, small */
    const px=16, pw=ph?W*.5:W*.32, py=H-110*U.fs, phh=86*U.fs, Y_=ft=>py+phh-(ft-2000)/37000*phh; U.panel(g,px-8,py-24*U.fs,pw+16,phh+34*U.fs,{r:6});
    U.txt(g,L(t2('climb profile','stigeprofil')),px,py-8*U.fs,{size:10.5,col:C.dim});
    const p1=[],p2=[]; for(let f=0;f<=k;f+=.01){ const hh=2000+f*37000; (hx!=null&&hh>=hx?p2:p1).push([px+f*pw,Y_(hh)]); } U.poly(g,p1,C.blue,2.4); if(p2.length) U.poly(g,[p1[p1.length-1]].concat(p2),C.amber,2.4);
    if(hx!=null){ U.line(g,px,Y_(hx),px+pw,Y_(hx),'rgba(240,180,64,.5)',1,[3,3]); U.txt(g,FLf(hx),px+pw,Y_(hx)-4,{al:'right',size:10,col:C.amber,mono:true}); }
    U.pill(g,atMach?L(t2('above the crossover: holding Mach, IAS falls','over overgangshøyden: holder mach, IAS faller')):L(t2('below the crossover: holding IAS, Mach rises','under overgangshøyden: holder IAS, mach øker')),W*.42,H*.1,{al:'center',col:atMach?C.amber:C.blue,size:12,fit:W}); },
  chip:S=>{ let hx=null; for(let h=0;h<=45000;h+=50){ if(mFromCas(S.cas,h)>=S.mn){ hx=h; break; } } return [[t2('Crossover','Overgangshøyde'),hx!=null?FLf(hx):'—'],[t2('IAS at FL390','IAS ved FL390'),fmtKt(casFromM(S.mn,39000))]]; }},

 {k:'h-regimes',t:t2('Subsonic, transonic, supersonic','Subsonisk, transonisk, supersonisk'),
  d:t2('A moving aircraft sends pressure waves ahead at the speed of sound. Below Mach 1 they run ahead and warn the air, which starts to move aside before the aircraft arrives. At Mach 1 they pile up into a wall: the shock wave. Above Mach 1 they trail behind in a <em>Mach cone</em>. Between about M 0.75 and 1.2 the flow is <em>transonic</em>: partly subsonic and partly supersonic.',
       'Et fly i bevegelse sender trykkbølger foran seg med lydhastighet. Under mach 1 løper de foran og varsler luften, som begynner å flytte seg før flyet kommer. Ved mach 1 hoper de seg opp til en vegg: sjokkbølgen. Over mach 1 blir de liggende etter i en <em>machkjegle</em>. Mellom omtrent M 0,75 og 1,2 er strømningen <em>transonisk</em>: dels subsonisk og dels supersonisk.'),
  fx:t2('Subsonic M < 0.75 · transonic 0.75–1.2 · supersonic 1.2–5 · Mach angle μ = arcsin(1/M)','Subsonisk M < 0,75 · transonisk 0,75–1,2 · supersonisk 1,2–5 · machvinkel μ = arcsin(1/M)'),
  look:t2('The aircraft sends out a pressure wave at each instant (white circles), each spreading at the speed of sound. Slide the Mach number past 1 and the waves fall behind the aircraft into a cone.','Flyet sender ut en trykkbølge hvert øyeblikk (hvite sirkler), som hver sprer seg med lydhastigheten. Skyv machtallet forbi 1, og bølgene havner bak flyet i en kjegle.'),

  ctl:[{k:'mm',label:t2('Mach number','Machtall'),min:.3,max:2,step:.05,f:v=>'M '+nf(v,2)}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, Mn=S.mm, a0=340, per=6, T=(X.tm%per)/per*1.0, spd=Mn*a0, L0=-260;
    const x=L0+spd*T; const ac=A.plane('main','a320'); ac.userData.sc=3; A.pose(ac,x,ALT,0,1,0,0);
    A.camera(V3(0,ALT+5,ph?720:520),V3(0,ALT,0),40); A.draw(g,W,H);
    const c0=A.P(V3(0,ALT,0)), c1=A.P(V3(100,ALT,0)); const pxm=c0&&c1?(c1[0]-c0[0])/100:1;
    for(let i=0;i<=12;i++){ const ti=i*T/12; const cx=L0+spd*ti, r=a0*(T-ti); const q=A.P(V3(cx,ALT,0)); if(!q) continue; g.save(); g.strokeStyle='rgba(16,52,92,'+(.85-(T-ti)*.5)+')'; g.lineWidth=2; g.beginPath(); g.arc(q[0],q[1],r*pxm,0,7); g.stroke(); g.restore(); }
    if(Mn>1){ const mu=Math.asin(1/Mn), q=A.P(V3(x,ALT,0)); if(q){ const Lc=W*.5; U.line(g,q[0],q[1],q[0]-Math.cos(mu)*Lc,q[1]-Math.sin(mu)*Lc,C.red,2.4); U.line(g,q[0],q[1],q[0]-Math.cos(mu)*Lc,q[1]+Math.sin(mu)*Lc,C.red,2.4); U.txt(g,'μ '+nf(mu*R2D,1)+'°',q[0]-60,q[1]-12,{col:C.red,size:12,mono:true,w:700,halo:true}); } }
    const reg=Mn<.75?t2('subsonic: the waves run ahead and warn the air','subsonisk: bølgene løper foran og varsler luften'):Mn<1.2?t2('transonic: the waves pile up at the nose','transonisk: bølgene hoper seg opp ved nesa'):t2('supersonic: the waves trail behind in a Mach cone','supersonisk: bølgene ligger etter i en machkjegle');
    U.pill(g,'M '+nf(Mn,2)+' · '+L(reg),W/2,H-24,{al:'center',col:Mn<.75?C.green:Mn<1.2?C.amber:C.red,size:12,fit:W}); },
  chip:S=>[[t2('Regime','Område'),L(S.mm<.75?t2('subsonic','subsonisk'):S.mm<1.2?t2('transonic','transonisk'):t2('supersonic','supersonisk'))],[t2('Mach angle','Machvinkel'),S.mm>1?nf(Math.asin(1/S.mm)*R2D,1)+'°':'—']]}
 ]};

/* =====================================================================================
   CHAPTER 2 · TRANSONIC FLOW AND SWEEP  (081 02 02, 081 02 03)
   ===================================================================================== */
const ch2={k:'trans',lo:'081 02',t:t2('Transonic flow and sweep','Transonisk strømning og pilform'),
 d:t2('Critical Mach number, the shock wave and its drag, and why airliners have swept wings.','Kritisk machtall, sjokkbølgen og motstanden den gir, og hvorfor trafikkfly har pilvinger.'),
 S:{m:.8,sw:25},
 steps:[
 {k:'h-mcrit',t:t2('Critical Mach number','Kritisk machtall'),
  d:t2('Air speeds up over the curved upper surface, so locally it moves faster than the aircraft. The free-stream Mach number at which the local flow first reaches <em>Mach 1</em> somewhere on the wing is the <em>critical Mach number, MCRIT</em>. Above it a pocket of supersonic flow sits on the upper surface.',
       'Luften akselererer over den krumme oversiden, så lokalt går den fortere enn flyet. Det frie machtallet der den lokale strømmen først når <em>mach 1</em> et sted på vingen, er det <em>kritiske machtallet, MCRIT</em>. Over det ligger en lomme med supersonisk strømning på oversiden.'),
  fx:t2('Local M = free-stream M × speed-up over the surface   ·   MCRIT: local M first reaches 1','Lokal M = fri M × akselerasjonen over flaten   ·   MCRIT: lokal M når 1 for første gang'),
  look:t2('Top: the wing section with the supersonic pocket (red) and the shock at its back. Bottom: the local Mach number along the upper surface; it is supersonic where it rises above the line at 1.','Øverst: vingesnittet med den supersoniske lommen (rødt) og sjokket bak den. Nederst: lokalt machtall langs oversiden; det er supersonisk der det går over linjen ved 1.'),
  ctl:[{k:'m',label:t2('Free-stream Mach','Fritt machtall'),min:.5,max:.9,step:.005,f:v=>'M '+nf(v,3)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, cx0=W*.12, cw=W*.76, yf=H*.3, th=cw*.06;
    const up=x=>yf-th*(1.2*Math.sqrt(x)-.3*x-1.1*x*x+.2*x*x*x)*2.2, lo=x=>yf+th*(.9*Math.sqrt(x)-.4*x-.5*x*x)*1.2;
    const sup=[]; for(let x=0;x<=1;x+=.01) if(fLoc(x)*S.m>=1) sup.push(x);
    if(sup.length){ const x1=sup[0], x2=sup[sup.length-1]; g.save(); g.fillStyle='rgba(236,90,71,.25)'; g.beginPath(); g.moveTo(cx0+x1*cw,up(x1)); for(let x=x1;x<=x2;x+=.01){ const h=(fLoc(x)*S.m-1)*cw*.9+6; g.lineTo(cx0+x*cw,up(x)-h); } g.lineTo(cx0+x2*cw,up(x2)); g.closePath(); g.fill(); g.restore();
      const hs=(fLoc(sup[Math.floor(sup.length/2)])*S.m-1)*cw*.9+16; U.line(g,cx0+x2*cw,up(x2),cx0+x2*cw,up(x2)-hs,C.red,3); U.txt(g,L(t2('shock','sjokk')),cx0+x2*cw+6,up(x2)-hs+4,{col:C.red,size:11.5,w:700,halo:true}); }
    g.save(); g.fillStyle='#D8E0E6'; g.beginPath(); for(let x=0;x<=1.0001;x+=.01) g.lineTo(cx0+x*cw,up(x)); for(let x=1;x>=0;x-=.01) g.lineTo(cx0+x*cw,lo(x)); g.closePath(); g.fill(); g.restore();
    const b=box(W,H,X,{t:H*.5/U.fs,h:H*.36}); const ch=chart(g,b.x,b.y,b.w,b.h,{x0:0,x1:1,y0:.4,y1:1.3,xs:.25,ys:.2,xf:v=>nf(v*100)+'%',yf:v=>nf(v,1),xt:L(t2('position along the chord','posisjon langs korden')),yt:L(t2('local Mach','lokal mach'))});
    g.save(); g.fillStyle='rgba(236,90,71,.1)'; g.fillRect(ch.x,ch.Y(1.3),ch.w,ch.Y(1)-ch.Y(1.3)); g.restore();
    U.line(g,ch.x,ch.Y(1),ch.x+ch.w,ch.Y(1),C.red,1.5,[5,4]); U.txt(g,'M 1',ch.x+ch.w-6,ch.Y(1)-6,{al:'right',col:C.red,size:11,mono:true});
    curve(g,ch,x=>fLoc(x)*S.m,0,1,C.amber,3,{a:seg(a,0,.6)}); U.line(g,ch.x,ch.Y(S.m),ch.x+ch.w,ch.Y(S.m),'rgba(127,198,238,.5)',1.2,[3,3]);
    U.txt(g,L(t2('free stream','fri strøm')),ch.x+6,ch.Y(S.m)+14,{col:C.blue,size:10.5}); },
  chip:S=>{ const mc=1/1.3; return [['MCRIT',nf(mc,3)],[t2('Peak local Mach','Høyeste lokale mach'),nf(S.m*1.3,3),S.m>mc?'r':'g']]; }},

 {k:'h-shock',t:t2('Shock wave, wave drag and buffet','Sjokkbølge, bølgemotstand og buffet'),
  d:t2('Above MCRIT the supersonic pocket ends in a <em>shock wave</em>. Across it the pressure jumps; the boundary layer behind it may separate, giving <em>buffet</em> and a sudden rise in drag, the <em>wave drag</em>. The Mach number where drag starts to climb steeply is the <em>drag divergence Mach number, MDD</em>. As the Mach number rises the shock moves aft and grows stronger.',
       'Over MCRIT ender den supersoniske lommen i en <em>sjokkbølge</em>. Over den hopper trykket; grensesjiktet bak kan løsne, som gir <em>buffet</em> og en brå økning i motstanden, <em>bølgemotstanden</em>. Machtallet der motstanden begynner å stige bratt, er <em>motstandsdivergensmachtallet, MDD</em>. Når machtallet øker, flytter sjokket seg bakover og blir sterkere.'),
  fx:t2('MCRIT < MDD < 1   ·   above MDD: drag rises steeply, shock-induced separation → buffet','MCRIT < MDD < 1   ·   over MDD: motstanden stiger bratt, sjokkindusert avløsning → buffet'),
  look:t2('The wing section at your Mach number. Above MCRIT a supersonic pocket and a shock appear; the shock moves aft and grows. Past MDD the flow behind it separates (buffet: the section shakes) and the wave drag takes off.','Vingesnittet ved valgt machtall. Over MCRIT oppstår en supersonisk lomme og et sjokk; sjokket flytter seg bakover og blir sterkere. Forbi MDD løsner strømmen bak det (buffet: profilet rister) og bølgemotstanden tar av.'),

  ctl:[{k:'m',label:t2('Mach number','Machtall'),min:.5,max:.95,step:.005,f:v=>'M '+nf(v,3)}],

  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a, mc=MCRIT0; let mdd=mc; for(let Mn=mc;Mn<.95;Mn+=.001){ if((cdw(Mn+.001,mc)-cdw(Mn,mc))/.001>=.1){ mdd=Mn; break; } }
    const shake=S.m>mdd?Math.sin(X.tm*55)*Math.min(4,(S.m-mdd)*60):0;
    const cx0=W*.1, cw=W*.8, yf=H*.42+shake, th=cw*.06;
    const up=x=>yf-th*(1.2*Math.sqrt(x)-.3*x-1.1*x*x+.2*x*x*x)*2.2, lo=x=>yf+th*(.9*Math.sqrt(x)-.4*x-.5*x*x)*1.2;
    const fl=x=>1+0.3*Math.exp(-Math.pow((x-0.28)/0.3,2)), m=S.m*1.0;
    const sup=[]; for(let x=0;x<=1;x+=.005) if(fl(x)*m*1.04>=1) sup.push(x);
    if(sup.length){ const x2=Math.min(.85,sup[sup.length-1]+(S.m-mc)*.8), hs=(S.m-mc+.05)*cw*1.2;
      g.save(); g.fillStyle='rgba(236,90,71,.22)'; g.beginPath(); g.moveTo(cx0+sup[0]*cw,up(sup[0])); g.quadraticCurveTo(cx0+(sup[0]+x2)/2*cw,up((sup[0]+x2)/2)-hs*1.2,cx0+x2*cw,up(x2)-hs); g.lineTo(cx0+x2*cw,up(x2)); g.closePath(); g.fill(); g.restore();
      U.line(g,cx0+x2*cw,up(x2),cx0+x2*cw,up(x2)-hs,C.red,3.5); U.txt(g,L(t2('shock','sjokk')),cx0+x2*cw+6,up(x2)-hs,{col:C.red,size:12,w:700,halo:true});
      U.txt(g,L(t2('supersonic','supersonisk')),cx0+(sup[0]+x2)/2*cw,up((sup[0]+x2)/2)-hs*.45,{al:'center',col:'#F4B0A6',size:11,halo:true});
      if(S.m>mdd){ const n=Math.round((S.m-mdd)*120)+3; for(let i=0;i<n;i++){ const xx=x2+(i/n)*(1.15-x2), r=4+(S.m-mdd)*60*(i/n)+Math.sin(X.tm*6+i)*2; g.save(); g.strokeStyle='rgba(240,180,64,.55)'; g.lineWidth=1.6; g.beginPath(); g.arc(cx0+xx*cw,up(Math.min(1,xx))-r-2,r,0,7); g.stroke(); g.restore(); }
        U.txt(g,L(t2('separated flow → buffet','avløst strømning → buffet')),cx0+cw*.98,up(.9)-(S.m-mdd)*cw*.4-24,{al:'right',col:C.amber,size:11.5,halo:true}); } }
    g.save(); g.fillStyle='#D8E0E6'; g.beginPath(); for(let x=0;x<=1.0001;x+=.01) g.lineTo(cx0+x*cw,up(x)); for(let x=1;x>=0;x-=.01) g.lineTo(cx0+x*cw,lo(x)); g.closePath(); g.fill(); g.restore();
    const cd=.022+cdw(S.m,mc), bx=W*.1, bw=W*.8, by=H*.72;
    U.txt(g,L(t2('drag','motstand')),bx,by-8,{size:11.5,col:C.ink,w:600});
    g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(bx,by,bw,14); g.fillStyle=C.amber; g.fillRect(bx,by,bw*.022/.08,14); g.fillStyle=C.red; g.fillRect(bx+bw*.022/.08,by,bw*Math.min(1-.022/.08,cdw(S.m,mc)/.08),14);
    U.txt(g,L(t2('normal drag','vanlig motstand')),bx,by+30,{size:10.5,col:C.amber}); if(cdw(S.m,mc)>.001) U.txt(g,L(t2('+ wave drag','+ bølgemotstand')),bx+bw*.022/.08+6,by+30,{size:10.5,col:C.red});
    U.pill(g,'M '+nf(S.m,3)+(S.m<mc?' · '+L(t2('below MCRIT: no shock','under MCRIT: intet sjokk')):S.m<mdd?' · '+L(t2('shock forming','sjokk dannes')):' · '+L(t2('above MDD','over MDD'))),W/2,H*.12,{al:'center',col:S.m<mc?C.green:S.m<mdd?C.amber:C.red,size:12,fit:W}); },
  chip:S=>{ const cd=.022+cdw(S.m,MCRIT0); return [['CD',nf(cd,4)],[t2('Wave drag','Bølgemotstand'),nf(cdw(S.m,MCRIT0)/.022*100)+' % '+L(t2('of CD0','av CD0')),S.m>MCRIT0?'r':'']]; }},

 {k:'h-sweep',t:t2('Why swept wings','Hvorfor pilvinger'),
  d:t2('On a swept wing only the part of the airflow <em>at right angles to the leading edge</em> is accelerated over the section; the part along the span is not. The wing behaves as if the Mach number were <em>M × cos Λ</em>, so MCRIT and MDD rise. The price: lower CLmax, a tendency to tip stall, more dihedral effect and Dutch roll.',
       'På en pilvinge er det bare den delen av luftstrømmen som står <em>vinkelrett på forkanten</em> som akselereres over profilet; delen langs spennet blir det ikke. Vingen oppfører seg som om machtallet var <em>M × cos Λ</em>, så MCRIT og MDD øker. Prisen: lavere CLmax, tendens til tippstall, mer V-formeffekt og Dutch roll.'),
  fx:t2('M effective = M × cos Λ   ·   MCRIT swept ≈ MCRIT straight ÷ cos Λ','M effektiv = M × cos Λ   ·   MCRIT pil ≈ MCRIT rett ÷ cos Λ'),
  look:t2('A wing from above with your sweep angle. The airflow (white) splits into a part across the leading edge (amber), which the section feels, and a part along it (dim), which it does not.','En vinge ovenfra med valgt pilvinkel. Luftstrømmen (hvit) deles i en del på tvers av forkanten (gul), som profilet merker, og en del langs den (svak), som det ikke merker.'),
  ctl:[{k:'sw',label:t2('Sweep angle Λ','Pilvinkel Λ'),min:0,max:45,step:1,f:v=>nf(v)+'°'},{k:'m',label:t2('Flight Mach','Flymach'),min:.5,max:.9,step:.01,f:v=>'M '+nf(v,2)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, rx=ph?W*.2:W*.22, ry=H*.25, span=ph?W*.66:W*.46, cr=H*.2, Lm=S.sw*D2R, tipx=rx+span, tipy=ry+Math.tan(Lm)*span, tc=cr*.45;
    g.save(); g.fillStyle='#D8E0E6'; g.beginPath(); g.moveTo(rx,ry); g.lineTo(tipx,tipy); g.lineTo(tipx,tipy+tc); g.lineTo(rx,ry+cr); g.closePath(); g.fill(); g.restore();
    U.line(g,rx-12,ry-H*.1,rx-12,H*.95,'rgba(255,255,255,.2)',1,[4,4]);
    /* the airflow vector and its parts at mid-span */
    const mx=rx+span*.5, my=ry+Math.tan(Lm)*span*.5, V=H*.3;
    U.arrow(g,mx,my-V-8,mx,my-8,C.white,{lw:2.6,head:10}); U.txt(g,'M '+nf(S.m,2),mx+8,my-V,{col:C.white,size:12,w:700,mono:true,halo:true});
    const nxa=Math.cos(Lm), n=[-Math.sin(Lm),Math.cos(Lm)], vn=V*Math.cos(Lm), tdir=[Math.cos(Lm),Math.sin(Lm)];
    const s0=[mx-n[0]*vn-0,my-8-n[1]*vn]; U.arrow(g,s0[0],s0[1],mx,my-8,C.amber,{lw:2.6,head:9,a:seg(a,.3,.8)});
    U.line(g,mx,my-V-8,s0[0],s0[1],'rgba(255,255,255,.35)',1.5,[4,3],seg(a,.3,.8));
    U.txt(g,'M cos Λ = '+nf(S.m*Math.cos(Lm),3),s0[0]-8,s0[1]+4,{al:'right',col:C.amber,size:12,w:700,mono:true,halo:true});
    arc(g,rx,ry,40,0,S.sw,C.green,'Λ',{off:12});
    const mcS=mcrit(S.sw), mc0=MCRIT0; const nx=ph?14:W*.72, ny=ph?H*.86:H*.6;
    U.txt(g,'MCRIT '+L(t2('straight','rett'))+'  '+nf(mc0,3),nx,ny,{size:12,col:C.dim,mono:true}); U.txt(g,'MCRIT '+L(t2('swept','pil'))+'  '+nf(mcS,3),nx,ny+20*U.fs,{size:12.5,col:C.green,mono:true,w:700});
    U.txt(g,S.m>mcS?L(t2('above MCRIT: shock on the wing','over MCRIT: sjokk på vingen')):L(t2('below MCRIT: no shock','under MCRIT: intet sjokk')),nx,ny+42*U.fs,{size:11.5,col:S.m>mcS?C.red:C.green,w:600}); },
  chip:S=>[[t2('Effective Mach','Effektiv mach'),nf(S.m*Math.cos(S.sw*D2R),3)],['MCRIT',nf(mcrit(S.sw),3),S.m>mcrit(S.sw)?'r':'g']]}
 ]};

/* =====================================================================================
   CHAPTER 3 · MACH TUCK, BUFFET AND THE LIMITS  (081 02, 081 03, 081 06)
   ===================================================================================== */
const ch3={k:'lim',lo:'081 03 · 081 06',t:t2('Mach tuck, buffet and limits','Mach tuck, buffet og grenser'),
 d:t2('The nose-down tuck, the buffet boundaries, the coffin corner and the speed limits against altitude.','Nesetunge tuck, buffetgrensene, kistehjørnet og fartsgrensene mot høyden.'),
 S:{m:.8,ft:37000,mass:64000,n:1.3,trim:1},
 steps:[
 {k:'h-tuck',t:t2('Mach tuck','Mach tuck'),
  d:t2('As the Mach number rises past MCRIT the shock moves aft, and with it the <em>centre of pressure</em>; on a swept wing the tips lose lift first, moving it further aft; and the tailplane gets less downwash. All three pitch the nose <em>down</em>, and nose down means more speed: <em>Mach tuck</em>. A <em>Mach trimmer</em> adds nose-up trim automatically with Mach number.',
       'Når machtallet øker forbi MCRIT, flytter sjokket seg bakover, og med det <em>trykksenteret</em>; på en pilvinge mister tippene løft først, som flytter det enda lenger bak; og haleflaten får mindre nedvask. Alle tre pitcher nesa <em>ned</em>, og nese ned betyr mer fart: <em>mach tuck</em>. En <em>machtrimmer</em> legger automatisk inn trim nese opp med machtallet.'),
  fx:t2('M > MCRIT → CP moves aft + tip stall (sweep) + less downwash → nose-down moment','M > MCRIT → CP flyttes bakover + tippstall (pil) + mindre nedvask → moment nese ned'),
  look:t2('The aircraft at your Mach number. Past MCRIT the shock and the centre of pressure move aft and the nose tucks down. Switch the Mach trimmer on and it adds nose-up trim to hold the attitude.','Flyet ved valgt machtall. Forbi MCRIT flytter sjokket og trykksenteret seg bakover, og nesa tucker ned. Slå på machtrimmeren, så legger den inn trim nese opp for å holde holdningen.'),

  seg:[{k:'trim',label:t2('Mach trimmer','Machtrimmer'),items:[[1,t2('On','På')],[0,t2('Off','Av')]]}],
  ctl:[{k:'m',label:t2('Mach number','Machtall'),min:.6,max:.92,step:.005,f:v=>'M '+nf(v,3)}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, mc=mcrit(SWEEP);
    const cm=Mn=>-(Math.max(0,Mn-mc+.03)**2)*9, cmt=Mn=>S.trim?cm(Mn)*.12:cm(Mn);
    const th=2+Math.max(-12,cmt(S.m)*60); const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,th,0,0);
    const pc=A.local(ac,-2,1.5,0), e=th<1?A.vec('CP',0xEC5A47,A.local(ac,-6,3,0),V3(0,-1,0),Math.min(20,(2-th)*2.4),.5):null;
    A.camera(V3(ph?-4:-14,ALT+4,ph?120:96),V3(ph?-4:-14,ALT,0),30); A.draw(g,W,H);
    if(e) tag(e,L(t2('centre of pressure moves aft','trykksenteret flyttes bakover')),C.red,{dy:16});
    U.pill(g,th<0?L(t2('nose tucks down','nesa tucker ned')):L(t2('nose holds','nesa holder')),W*.42,H*.1,{al:'center',col:th<0?C.red:C.green,size:12,fit:W});
    U.pill(g,'M '+nf(S.m,3)+' · MCRIT '+nf(mc,3)+' · '+L(t2('Mach trimmer ','machtrimmer '))+(S.trim?L(t2('on','på')):L(t2('off','av'))),W*.42,H-24,{al:'center',col:S.trim?C.green:C.red,size:12,fit:W}); },
  chip:S=>[['MCRIT',nf(mcrit(SWEEP),3)],[t2('Mach trimmer','Machtrimmer'),S.trim?L(t2('on','på')):L(t2('off','av')),S.trim?'g':'r']]},

 {k:'h-buffet',t:t2('Buffet boundaries and the coffin corner','Buffetgrenser og kistehjørnet'),
  d:t2('At each altitude two buffet limits close in: <em>low-speed buffet</em>, where the wing approaches the stall, and <em>high-speed buffet</em>, where shock-induced separation starts. As altitude and mass rise they move together; where they meet is the <em>coffin corner</em>. Airliners keep a margin of at least <em>1.3 g</em> (about 40° of bank) to buffet in cruise.',
       'I hver høyde lukker to buffetgrenser seg inn: <em>lavfartsbuffet</em>, der vingen nærmer seg stall, og <em>høyfartsbuffet</em>, der sjokkindusert avløsning starter. Når høyden og massen øker, går de mot hverandre; der de møtes er <em>kistehjørnet</em>. Trafikkfly holder en margin på minst <em>1,3 g</em> (omtrent 40° krengning) til buffet i marsj.'),
  fx:t2('CL needed rises with altitude (lower pressure) and with g · buffet margin 1.3 g ≈ 40° bank','Nødvendig CL øker med høyden (lavere trykk) og med g · buffetmargin 1,3 g ≈ 40° krengning'),
  look:t2('The usable Mach range at each altitude (green band) for your mass and g. The amber band is 1 g. Where the band narrows to nothing is the coffin corner.','Brukbart machområde i hver høyde (grønt bånd) for valgt masse og g. Det gule båndet er 1 g. Der båndet krymper til ingenting er kistehjørnet.'),
  ctl:[{k:'mass',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>nf(v/1000,1)+' t'},{k:'n',label:t2('Load factor (bank)','Lastfaktor (krengning)'),min:1,max:1.6,step:.05,f:v=>nf(v,2)+' g · '+nf(Math.acos(1/v)*R2D)+'°'},{k:'ft',label:t2('Cruise altitude','Marsjhøyde'),min:25000,max:43000,step:1000,f:v=>FLf(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, b=box(W,H,X); const ch=chart(g,b.x,b.y,b.w,b.h,{x0:.4,x1:.9,y0:25000,y1:45000,xs:.1,ys:5000,xf:v=>nf(v,1),yf:v=>FLf(v),xt:L(t2('Mach number','machtall')),yt:L(t2('altitude','høyde'))});
    const band=(n,col,fill)=>{ const L1=[],R1=[]; let top=null; for(let h=25000;h<=45000;h+=250){ const r=buffetRange(h,S.mass,n); if(!r){ if(top==null) top=h; continue; } L1.push([ch.X(r[0]),ch.Y(h)]); R1.push([ch.X(r[1]),ch.Y(h)]); }
      if(L1.length) U.poly(g,L1.concat(R1.reverse()),col,2,null,true,fill); return top; };
    const top1=band(1,'rgba(240,180,64,.6)','rgba(240,180,64,.08)'); const topn=band(S.n,C.green,'rgba(113,204,147,.14)');
    if(topn) { U.line(g,ch.x,ch.Y(topn),ch.x+ch.w,ch.Y(topn),C.red,1.2,[4,4]); U.txt(g,L(t2('max altitude at ','maks høyde ved '))+nf(S.n,2)+' g: '+FLf(topn),ch.x+ch.w-6,ch.Y(topn)-6,{al:'right',col:C.red,size:11,halo:true}); }
    const r=buffetRange(S.ft,S.mass,S.n); U.line(g,ch.x,ch.Y(S.ft),ch.x+ch.w,ch.Y(S.ft),'rgba(255,255,255,.4)',1);
    if(r){ U.line(g,ch.X(r[0]),ch.Y(S.ft),ch.X(r[1]),ch.Y(S.ft),C.white,4); U.pill(g,'M '+nf(r[0],2)+' – '+nf(r[1],2),ch.X((r[0]+r[1])/2),ch.Y(S.ft)-18,{al:'center',col:C.white,size:11.5,fit:W}); }
    else U.pill(g,L(t2('no margin at this level','ingen margin i denne høyden')),ch.x+ch.w/2,ch.Y(S.ft)-18,{al:'center',col:C.red,size:11.5});
    U.txt(g,L(t2('low-speed buffet','lavfartsbuffet')),ch.x+8,ch.y+ch.h-10,{col:C.green,size:11}); U.txt(g,L(t2('high-speed buffet','høyfartsbuffet')),ch.x+ch.w-8,ch.y+ch.h-10,{al:'right',col:C.green,size:11}); },
  chip:S=>{ const r=buffetRange(S.ft,S.mass,S.n); return [[t2('Usable Mach','Brukbar mach'),r?nf(r[0],2)+'–'+nf(r[1],2):'—',r?'':'r'],[t2('Bank for this g','Krengning for denne g'),nf(Math.acos(1/S.n)*R2D)+'°']]; }},

 {k:'h-limits',t:t2('Speed limits against altitude','Fartsgrenser mot høyden'),
  d:t2('Low down the maximum speed is an <em>IAS</em>, <em>VMO</em>, set by dynamic pressure on the structure. Higher up it is a <em>Mach number</em>, <em>MMO</em>, set by compressibility; in IAS it falls with height. The two meet at a crossover. The stall speed in IAS hardly changes with height, but as Mach number it rises. The envelope narrows towards the top.',
       'Lavt er maksfarten en <em>IAS</em>, <em>VMO</em>, satt av det dynamiske trykket på strukturen. Høyere opp er den et <em>machtall</em>, <em>MMO</em>, satt av kompressibilitet; i IAS faller den med høyden. De to møtes ved en overgangshøyde. Stallfarten i IAS endrer seg nesten ikke med høyden, men som machtall øker den. Konvolutten blir smalere mot toppen.'),
  fx:t2('VMO: IAS limit (structure) · MMO: Mach limit (compressibility) · both in force; whichever is reached first','VMO: IAS-grense (struktur) · MMO: machgrense (kompressibilitet) · begge gjelder; den som nås først'),
  look:t2('IAS against altitude. Red: VMO, then MMO in IAS above the crossover. Amber: the 1 g stall speed (low-speed buffet) for your mass. The aircraft must stay between them.','IAS mot høyden. Rødt: VMO, så MMO i IAS over overgangshøyden. Gult: stallfarten ved 1 g (lavfartsbuffet) for valgt masse. Flyet må holde seg mellom dem.'),
  ctl:[{k:'mass',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>nf(v/1000,1)+' t'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, b=box(W,H,X); const ch=chart(g,b.x,b.y,b.w,b.h,{x0:100,x1:400,y0:0,y1:42000,xs:50,ys:10000,yf:v=>v?FLf(v):'0',xt:L(t2('indicated airspeed, kt','indikert fart, kt')),yt:L(t2('altitude','høyde'))});
    const lim=h=>Math.min(VMO,casFromM(MMO,h)); let hx=0; for(let h=0;h<=42000;h+=100){ if(casFromM(MMO,h)<VMO){ hx=h; break; } }
    const stall=h=>{ const r=buffetRange(h,S.mass,1); return r?casFromM(r[0],h):null; };
    const P=[],Q=[]; for(let h=0;h<=42000;h+=250){ const s=stall(h); if(s==null) break; P.push([ch.X(lim(h)),ch.Y(h)]); Q.push([ch.X(s),ch.Y(h)]); }
    U.poly(g,P.concat(Q.slice().reverse()),null,0,null,true,'rgba(113,204,147,.1)');
    U.poly(g,P,C.red,3); U.poly(g,Q,C.amber,3);
    U.line(g,ch.x,ch.Y(hx),ch.x+ch.w,ch.Y(hx),'rgba(255,255,255,.3)',1,[4,4]); U.txt(g,L(t2('crossover ','overgang '))+FLf(hx),ch.x+6,ch.Y(hx)-6,{size:11,col:C.dim});
    U.txt(g,'VMO '+VMO,ch.X(VMO)+6,ch.Y(8000),{col:C.red,size:11.5,mono:true,halo:true}); U.txt(g,'MMO '+nf(MMO,2),ch.X(lim(38000))+6,ch.Y(38000),{col:C.red,size:11.5,mono:true,halo:true});
    U.txt(g,L(t2('stall / low-speed buffet','stall / lavfartsbuffet')),ch.X(stall(12000))+6,ch.Y(12000),{col:C.amber,size:11,halo:true}); },
  chip:S=>{ let hx=0; for(let h=0;h<=42000;h+=100){ if(casFromM(MMO,h)<VMO){ hx=h; break; } } return [['VMO / MMO',VMO+' kt / '+nf(MMO,2)],[t2('Crossover','Overgangshøyde'),FLf(hx)],[t2('MMO at FL390','MMO ved FL390'),fmtKt(casFromM(MMO,39000))+' IAS']]; }}
 ]};

const spec={
 kmap:{drag:['trans','h-shock'],ia:['mach','h-cross'],mach:['mach','h-sound'],xover:['mach','h-cross'],mcrit:['trans','h-mcrit'],shock:['trans','h-shock'],sweep:['trans','h-sweep'],tuck:['lim','h-tuck',{m:.86,trim:0}],buffet:['lim','h-buffet'],coffin:['lim','h-buffet',{n:1.3,ft:41000}]},
 model:t2('Three chapters in EASA 081 order: Mach and the speeds, transonic flow and sweep, then Mach tuck, buffet and the limits. Each step shows one principle.','Tre kapitler i EASA 081-rekkefølge: mach og fartene, transonisk strømning og pilform, så mach tuck, buffet og grensene. Hvert steg viser ett prinsipp.'),
 theory:{
  'h-sound':{tip:t2('The speed of sound depends only on temperature: not on pressure or density.','Lydhastigheten avhenger bare av temperaturen: ikke av trykk eller tetthet.')},
  'h-cross':{more:[t2('In a descent at constant Mach the IAS rises until it reaches the planned descent IAS, then the IAS is held and the Mach number falls. In the cruise, if the temperature drops at constant Mach, the TAS falls.','I nedstigning med konstant mach øker IAS til den når planlagt nedstignings-IAS; så holdes IAS og machtallet faller. Faller temperaturen i marsj med konstant mach, faller TAS.')],tip:t2('Climbing at constant IAS: TAS and Mach rise. Climbing at constant Mach: IAS falls; TAS falls up to the tropopause, then stays.','Stigning med konstant IAS: TAS og mach øker. Stigning med konstant mach: IAS faller; TAS faller opp til tropopausen og holder seg så.')},
  'h-regimes':{tip:t2('The Mach angle is μ = arcsin(1/M): the faster, the narrower the cone.','Machvinkelen er μ = arcsin(1/M): jo fortere, desto smalere kjegle.')},
  'h-mcrit':{more:[t2('MCRIT falls with angle of attack (more speed-up over the upper surface), with thickness and with camber. Thin, supercritical sections with a flat top delay it.','MCRIT faller med angrepsvinkelen (mer akselerasjon over oversiden), med tykkelse og med krumning. Tynne, superkritiske profiler med flat overside utsetter den.')],tip:t2('MCRIT is the free-stream Mach number at which the local flow first reaches Mach 1.','MCRIT er det frie machtallet der den lokale strømmen først når mach 1.')},
  'h-shock':{more:[t2('Across a normal shock the flow slows from supersonic to subsonic, the pressure, density and temperature rise, and energy is lost: that loss is the wave drag. An oblique shock turns the flow and slows it less.','Over et normalsjokk bremses strømmen fra supersonisk til subsonisk, trykk, tetthet og temperatur øker, og energi går tapt: det tapet er bølgemotstanden. Et skrått sjokk dreier strømmen og bremser den mindre.')],tip:t2('Shock stall: separation behind the shock. It gives high-speed buffet and loss of lift.','Sjokkstall: avløsning bak sjokket. Det gir høyfartsbuffet og tap av løft.')},
  'h-sweep':{more:[t2('Sweep also reduces the lift-curve slope and CLmax, so swept-wing jets need powerful slats and flaps. Swept wings tend to stall at the tips first, which moves the centre of pressure forward and pitches the nose up; wing fences, vortilons and washout fight it.','Pilform minsker også helningen på løftekurven og CLmax, så jetfly med pilvinger trenger kraftige slats og klaffer. Pilvinger har tendens til å stalle ved tippene først, som flytter trykksenteret fram og pitcher nesa opp; vingegjerder, vortiloner og vridning motvirker det.')],tip:t2('Sweep raises MCRIT and MDD; it lowers CLmax and gives more dihedral effect.','Pilform øker MCRIT og MDD; den senker CLmax og gir mer V-formeffekt.')},
  'h-tuck':{tip:t2('Mach tuck is nose-down. The Mach trimmer (or the flight control law) corrects it automatically.','Mach tuck er nese ned. Machtrimmeren (eller styreloven) retter det automatisk.')},
  'h-buffet':{more:[t2('A heavier aircraft or a steeper bank needs more CL at the same Mach number, so both buffet limits close in. That is why the optimum and maximum altitudes fall with mass, and why turbulence at high altitude is a real danger near the coffin corner.','Et tyngre fly eller en brattere krengning trenger mer CL ved samme machtall, så begge buffetgrensene lukker seg. Derfor faller optimal og maksimal høyde med massen, og derfor er turbulens i stor høyde en reell fare nær kistehjørnet.')],tip:t2('1.3 g buffet margin is about 40° of bank, or a gust of the same size.','1,3 g buffetmargin tilsvarer omtrent 40° krengning, eller et vindkast av samme størrelse.')},
  'h-limits':{more:[t2('Overspeed warnings sound at VMO or MMO. Above them the design limits VD and MD give a margin for upsets and gusts; flutter and control problems such as aileron reversal start there.','Overfartsvarsel lyder ved VMO eller MMO. Over dem gir konstruksjonsgrensene VD og MD en margin for uønskede flytilstander og vindkast; flutter og styringsproblemer som balanserorreversering begynner der.')],tip:t2('Below the crossover VMO limits; above it MMO limits.','Under overgangshøyden begrenser VMO; over den begrenser MMO.')}
 }};

K.reg('highspeed',[ch1,ch2,ch3],spec);
})();
