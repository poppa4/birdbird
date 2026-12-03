/* NORDAP – aero-prop.js: "Step by step" for Propellers and engine failure (EASA 081 07 Propellers, 081 08 asymmetric thrust).
   Three chapters: the propeller as a rotating wing, single-engine effects, engine failure on a twin and VMCA.
   Teaching model: a typical light twin (two 2 m propellers turning clockwise seen from behind). Not for operational use. */
(function(){
'use strict';
const K=window.AEROKIT; if(!K) return;
const {U,C,D2R,R2D,G0,L,nf,t2,kt,ms,bg,tape,bar,chart,curve,vec,note,arc,mark,fmtKt}=K;
const seg=U.seg;
const box=(W,H,X,o)=>{ o=o||{}; const l=(X.ph?44:58)*U.fs, r=(o.r||18), t=(o.t||66)*U.fs, b=(X.ph?40:44)*U.fs; const x0=o.x!=null?o.x:l, w0=(o.w!=null?o.w:W-l-r); return {x:x0,y:t,w:w0,h:(o.h!=null?o.h:H-t-b)}; };

/* ---- blade section aerodynamics (at 75 % radius) ---- */
const RPM=2200, RAD=1.0, R75=0.75*RAD, OMR=RPM*2*Math.PI/60*R75;   /* ≈ 173 m/s */
const helix=(tas,r)=>Math.atan(ms(tas)/(RPM*2*Math.PI/60*(r||R75)))*R2D;
const cl=al=>al<=15?0.1*al:Math.max(.55,1.5-0.08*(al-15));
const cd=al=>0.012+0.0006*al*al;
function eff(tas,beta){ const ph=helix(tas)*D2R, al=beta-helix(tas); if(tas<1) return 0; const c=cl(al), d=cd(al); const T=c*Math.cos(ph)-d*Math.sin(ph), Q=c*Math.sin(ph)+d*Math.cos(ph); if(T<=0) return 0; return Math.max(0,Math.min(.92,T/Q*Math.tan(ph))); }
const CSOPT=4, BMIN=12, BMAX=48;
const csBeta=tas=>Math.max(BMIN,Math.min(BMAX,helix(tas)+CSOPT));

/* ---- the light twin: yawing moments ---- */
const TW={T0:7000,y:2.5,A:Math.PI*RAD*RAD,Sv:2.6,cy:1.0,l:{fwd:6.0,aft:5.3}};
const thrust=(v,f)=>TW.T0*f*Math.max(0,1-0.0028*v);
const wmDrag=(v,st)=>0.5*1.225*ms(v)**2*TW.A*(st==='wm'?0.42:st==='stop'?0.16:0.05);
const Nyaw=(v,S)=>(thrust(v,S.tf)+wmDrag(v,S.pr))*TW.y;
const Nrud=(v,S)=>0.5*1.225*ms(v)**2*TW.Sv*TW.cy*TW.l[S.cgp]*(1+0.012*S.bank*2.2);
function vmc(S){ for(let v=40;v<=200;v+=.5){ if(Nrud(v,S)>=Nyaw(v,S)) return v; } return 200; }


/* one blade section with its airflow, for side-by-side comparisons */
function bladePanel(g,x,y,w,h,tas,beta,title,col){ const cx=x+w*.62, cy=y+h*.48, om=Math.min(w*.5,h*.6), sc=om/OMR, V=ms(tas), phi=helix(tas), al=beta-phi, bl=Math.min(w*.45,h*.55);
  U.panel(g,x,y,w,h,{r:8,bg:'rgba(9,13,17,.45)'}); U.txt(g,title,x+12,y+20,{size:12.5,col,w:700});
  U.line(g,cx-om,cy,cx+bl*.3,cy,'rgba(255,255,255,.12)',1);
  U.arrow(g,cx-om,cy-V*sc,cx,cy,'rgba(244,247,249,.7)',{lw:1.8,head:8,dash:[5,4]});
  g.save(); g.translate(cx,cy); g.rotate(beta*D2R); g.fillStyle='#D8E0E6'; g.beginPath(); g.ellipse(0,0,bl*.5,bl*.075,0,0,7); g.fill(); g.restore();
  const c=al>15?C.red:al<0?C.amber:C.green;
  U.txt(g,'β '+nf(beta)+'°',x+12,y+h-50*U.fs,{size:12,col:C.amber,mono:true,w:700});
  U.txt(g,'α '+nf(al,1)+'°',x+12,y+h-32*U.fs,{size:12,col:c,mono:true,w:700});
  U.txt(g,al>15?L(t2('blade stalled','bladet staller')):al<0?L(t2('windmilling','vindmølle')):L(t2('working well','arbeider godt')),x+12,y+h-14*U.fs,{size:11,col:c,w:600});
  const e=eff(tas,beta); g.fillStyle='rgba(255,255,255,.08)'; g.fillRect(x+w*.5,y+h-22*U.fs,w*.44,10); g.fillStyle=col; g.fillRect(x+w*.5,y+h-22*U.fs,w*.44*e,10); U.txt(g,L(t2('efficiency ','virkningsgrad '))+nf(e*100)+'%',x+w*.94,y+h-28*U.fs,{al:'right',size:10.5,col:C.dim,mono:true}); }

/* light twin from above, nose along brg; o.dead = 'L'|'R'; o.prop: blade state for the dead side */
function twinTop(g,x,y,brg,s,o){ o=o||{}; g.save(); g.translate(x,y); g.rotate(brg*D2R); g.scale(s,s);
  g.shadowColor='rgba(0,0,0,.45)'; g.shadowBlur=6/s; g.fillStyle='#E9EEF2';
  U.rr(g,-0.07,-0.62,0.14,1.25,0.07); g.fill();
  g.beginPath(); g.moveTo(-0.62,-0.12); g.lineTo(0.62,-0.12); g.lineTo(0.6,0.0); g.lineTo(-0.6,0.0); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-0.22,0.5); g.lineTo(0.22,0.5); g.lineTo(0.2,0.58); g.lineTo(-0.2,0.58); g.closePath(); g.fill();
  g.shadowColor='transparent'; g.fillStyle='#B9C4CC'; [-0.26,0.26].forEach(ex=>{ U.rr(g,ex-0.045,-0.3,0.09,0.32,0.04); g.fill(); });
  [-0.26,0.26].forEach((ex,i)=>{ const dead=(o.dead==='L'&&i===0)||(o.dead==='R'&&i===1);
    if(dead&&o.prop==='fe'){ g.strokeStyle='#8E9BA6'; g.lineWidth=0.025; g.beginPath(); g.moveTo(ex-0.02,-0.3); g.lineTo(ex+0.02,-0.3); g.stroke(); }
    else { g.strokeStyle=dead?'rgba(240,180,64,.8)':'rgba(220,230,238,.55)'; g.lineWidth=0.018; g.beginPath(); g.moveTo(ex-0.18,-0.31); g.lineTo(ex+0.18,-0.31); g.stroke(); } });
  g.restore(); }


/* ---------- the 3D stage (aero3d.js) ---------- */
const A=window.A3D, ALT=1200;
const V3=(x,y,z)=>A.V(x,y,z);
let g_=null, W_=0;
const tag=(p,txt,col,o)=>{ const q=A.P(p); if(q) U.pill(g_,txt,q[0]+((o&&o.dx)||0),q[1]+((o&&o.dy)||0),{al:(o&&o.al)||'center',col,size:(o&&o.size)||12,fit:W_}); return q; };
const begin=(g,W)=>{ g_=g; W_=W; return A&&A.begin(); };
const no3d=(g,W,H)=>{ bg(g,W,H); U.txt(g,L(t2('3D is not available in this browser.','3D er ikke tilgjengelig i denne nettleseren.')),W/2,H/2,{al:'center',col:C.dim,size:13}); };
const sway=(X,amp)=>Math.sin(X.tm*.25)*(amp||14)*D2R;


/* the light twin in 3D: nacelle centres (fwd, up, right) */
const NACL=[3.0,.1,-2.65], NACR=[3.0,.1,2.65], FIN=[-6.2,2.2,0];

/* =====================================================================================
   CHAPTER 1 · THE PROPELLER  (081 07 01–03)
   ===================================================================================== */
const ch1={k:'prop',lo:'081 07',t:t2('The propeller','Propellen'),
 d:t2('A rotating wing: blade angle, helix angle, twist, fixed pitch against constant speed, windmilling and feathering.','En roterende vinge: bladvinkel, spiralvinkel, vridning, fast stigning mot konstant turtall, vindmølle og fløying.'),
 S:{tas:120,beta:25,pr:'wm'},
 steps:[
 {k:'p-blade',t:t2('A rotating wing','En roterende vinge'),
  d:t2('Each blade section moves in a helix: round with the rotation and forward with the aircraft. The air it meets comes from the sum of the two, at the <em>helix angle φ</em>. The blade is set at the <em>blade angle β</em>, so its angle of attack is <em>α = β − φ</em>. The blade’s lift, tilted forward, gives the <em>thrust</em>; tilted sideways, it is the torque the engine must overcome.',
       'Hvert bladsnitt går i en spiral: rundt med rotasjonen og framover med flyet. Luften det møter kommer fra summen av de to, med <em>spiralvinkelen φ</em>. Bladet står med <em>bladvinkelen β</em>, så angrepsvinkelen er <em>α = β − φ</em>. Bladets løft, tippet framover, gir <em>skyvekraften</em>; tippet sideveis er det dreiemomentet motoren må overvinne.'),
  fx:t2('tan φ = V ÷ (ω·r)   ·   α = β − φ   ·   faster flight → larger φ → smaller α','tan φ = V ÷ (ω·r)   ·   α = β − φ   ·   raskere flyging → større φ → mindre α'),
  look:t2('A blade section at 75 % radius. Cyan: rotation; blue: forward speed; white: the relative airflow they make. Amber: the blade angle. Green: thrust; violet: the torque force.','Et bladsnitt ved 75 % radius. Cyan: rotasjon; blått: fart framover; hvitt: den relative luftstrømmen de gir. Gult: bladvinkelen. Grønt: skyvekraft; fiolett: dreiemomentkraften.'),
  ctl:[{k:'tas',label:t2('True airspeed','Sann fart'),min:0,max:220,step:5,f:v=>fmtKt(v)},{k:'beta',label:t2('Blade angle β','Bladvinkel β'),min:8,max:50,step:1,f:v=>nf(v)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, cx=ph?W*.55:W*.42, cy=H*.42, sc=(ph?W*.36:H*.36)/OMR, V=ms(S.tas), phi=helix(S.tas), al=S.beta-phi;
    /* rotation to the left on screen, forward = up */
    const rx=cx-OMR*sc, ry=cy, fx=cx, fy=cy-V*sc;
    U.line(g,cx-W*.4,cy,cx+W*.1,cy,'rgba(255,255,255,.1)',1);
    U.txt(g,L(t2('plane of rotation','rotasjonsplan')),cx-W*.39,cy+16,{size:10.5,col:C.dim});
    vec(g,cx,cy,180,OMR*sc*seg(a,0,.4),C.cyan,'ω·r',{off:16,lw:2.5});
    if(V>1) vec(g,cx,cy,-90,V*sc*seg(a,.2,.5),C.blue,'V',{off:12,lw:2.5});
    /* relative airflow comes from ahead-left towards the blade: draw the resultant of the two */
    U.arrow(g,rx,fy,cx,cy,'rgba(244,247,249,.8)',{lw:2,head:9,dash:[6,4],a:seg(a,.4,.7)});
    U.txt(g,L(t2('relative airflow','relativ luftstrøm')),rx,fy-10,{al:'left',size:11,col:C.white,halo:true,a:seg(a,.4,.7)});
    /* the blade section at angle β to the plane of rotation, leading edge to the left */
    const bl=Math.min(W*.2,H*.32), b=S.beta*D2R; g.save(); g.translate(cx,cy); g.rotate(b); g.fillStyle='#D8E0E6'; g.beginPath(); g.ellipse(0,0,bl*.5,bl*.075,0,0,7); g.fill(); g.restore();
    g.save(); g.translate(cx,cy); g.rotate(b); g.strokeStyle='rgba(240,180,64,.8)'; g.setLineDash([3,3]); g.beginPath(); g.moveTo(-bl*.85,0); g.lineTo(bl*.6,0); g.stroke(); g.restore();
    arc(g,cx,cy,bl*.62,180,180+S.beta,C.amber,'',{}); U.txt(g,'β',cx-bl*.62-12,cy-bl*.62*Math.sin(S.beta*D2R/2)+4,{al:'right',col:C.amber,size:12,w:700,mono:true,halo:true});
    if(S.tas>0){ arc(g,cx,cy,bl*1.05,180,180+phi,'rgba(244,247,249,.7)','',{}); U.txt(g,'φ',cx-bl*1.05-12,cy-bl*1.05*Math.sin(phi*D2R/2)+4,{al:'right',col:C.white,size:12,w:700,mono:true,halo:true}); }
    /* lift ⟂ relative airflow, drag along it */
    const c=cl(al), d=cd(al), Lm=H*.22*Math.max(0,c)/1.5, ang=-90-phi;   /* screen angle of lift: perpendicular to airflow, forward-ish */
    const Tf=(c*Math.cos(phi*D2R)-d*Math.sin(phi*D2R)), Qf=(c*Math.sin(phi*D2R)+d*Math.cos(phi*D2R));
    if(c>0.02){ vec(g,cx,cy,ang,Lm*seg(a,.5,.9),'rgba(113,204,147,.5)','',{lw:2,dash:[4,3]});
      vec(g,cx,cy,-90,Math.max(0,Tf)/1.5*H*.22*seg(a,.6,1),C.green,L(t2('thrust','skyvekraft')),{off:14});
      vec(g,cx,cy,180,Qf/1.5*H*.22*seg(a,.6,1),C.violet,'',{lw:2.4}); }
    const col=al>15?C.red:al<0?C.amber:C.green;
    const nx=ph?14:W*.66, ny=ph?H*.78:H*.3; U.txt(g,'α = β − φ',nx,ny,{size:13,col:C.ink,w:700,mono:true});
    U.txt(g,nf(S.beta)+'° − '+nf(phi,1)+'° = '+nf(al,1)+'°',nx,ny+22*U.fs,{size:13,col,w:700,mono:true});
    U.txt(g,al>15?L(t2('blade stalled','bladet staller')):al<0?L(t2('negative α: windmilling, drag not thrust','negativ α: vindmølle, motstand og ikke skyvekraft')):L(t2('working: thrust forward','arbeider: skyvekraft framover')),nx,ny+44*U.fs,{size:11.5,col,w:600}); },
  chip:S=>{ const p=helix(S.tas), al=S.beta-p; return [[t2('Helix angle φ','Spiralvinkel φ'),nf(p,1)+'°'],[t2('Blade α','Bladets α'),nf(al,1)+'°',al>15||al<0?'r':'g'],[t2('Efficiency','Virkningsgrad'),nf(eff(S.tas,S.beta)*100)+' %']]; }},

 {k:'p-twist',t:t2('Why the blade is twisted','Hvorfor bladet er vridd'),
  d:t2('Every section turns at the same rpm, but the tip travels much further each turn than the root, so the rotational speed grows with radius and the helix angle falls. To keep a good angle of attack along the whole blade, the <em>blade angle is reduced from root to tip</em>: the blade is twisted.',
       'Alle snitt går med samme turtall, men tuppen går mye lenger hver omdreining enn roten, så rotasjonsfarten øker med radien og spiralvinkelen faller. For å holde en god angrepsvinkel langs hele bladet blir <em>bladvinkelen mindre fra rot til tupp</em>: bladet er vridd.'),
  fx:t2('ω·r grows with radius → φ falls → β must fall towards the tip','ω·r øker med radien → φ faller → β må falle mot tuppen'),
  look:t2('Four sections from root (left) to tip (right): the velocity triangle at each, and the blade angle each needs for a 4° angle of attack.','Fire snitt fra rot (venstre) til tupp (høyre): fartstrekanten ved hvert, og bladvinkelen hvert trenger for 4° angrepsvinkel.'),
  ctl:[{k:'tas',label:t2('True airspeed','Sann fart'),min:40,max:220,step:5,f:v=>fmtKt(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, rs=[.3,.5,.75,1], V=ms(S.tas), sc=(H*.45)/(RPM*2*Math.PI/60*RAD);
    rs.forEach((r,i)=>{ const cx=W*(.14+i*.24), cy=H*.62, om=RPM*2*Math.PI/60*r*RAD, phi=Math.atan(V/om)*R2D, beta=phi+CSOPT, k=seg(a,i*.15,i*.15+.4);
      U.line(g,cx,cy,cx-om*sc*k,cy,C.cyan,2.2); U.line(g,cx-om*sc*k,cy,cx-om*sc*k,cy-V*sc*k,C.blue,2.2); U.line(g,cx-om*sc*k,cy-V*sc*k,cx,cy,'rgba(244,247,249,.6)',1.6,[4,3]);
      const bl=W*.09; g.save(); g.translate(cx,cy); g.rotate(beta*D2R); g.fillStyle='#D8E0E6'; g.beginPath(); g.ellipse(0,0,bl*.5,bl*.08,0,0,7); g.fill(); g.restore();
      U.txt(g,nf(r*100)+'% R',cx,H*.2,{al:'center',size:12,col:C.ink,w:700});
      U.txt(g,'φ '+nf(phi,1)+'°',cx,H*.2+20*U.fs,{al:'center',size:11.5,col:C.white,mono:true});
      U.txt(g,'β '+nf(beta,1)+'°',cx,H*.2+38*U.fs,{al:'center',size:11.5,col:C.amber,mono:true,w:700}); });
    U.txt(g,L(t2('root','rot')),W*.14,H*.92,{al:'center',size:11,col:C.dim}); U.txt(g,L(t2('tip','tupp')),W*.86,H*.92,{al:'center',size:11,col:C.dim}); },
  chip:S=>{ const V=ms(S.tas), b=r=>Math.atan(V/(RPM*2*Math.PI/60*r))*R2D+CSOPT; return [[t2('Root β','β ved rot'),nf(b(.3),1)+'°'],[t2('Tip β','β ved tupp'),nf(b(1),1)+'°'],[t2('Twist','Vridning'),nf(b(.3)-b(1),1)+'°']]; }},

 {k:'p-cs',t:t2('Fixed pitch or constant speed','Fast stigning eller konstant turtall'),
  d:t2('With a <em>fixed-pitch</em> propeller the blade angle never changes, so the angle of attack falls as the speed rises: too high at the start of the take-off roll (the blade may stall), right at one cruise speed, and negative in a fast dive (windmilling). A <em>constant-speed</em> propeller lets a governor turn the blades to hold the chosen rpm, which keeps the angle of attack near its best over a wide speed range: fine pitch for take-off, coarse for cruise.',
       'Med en propell med <em>fast stigning</em> endres aldri bladvinkelen, så angrepsvinkelen faller når farten øker: for høy i starten av startrullet (bladet kan stalle), riktig ved én marsjfart, og negativ i et raskt dykk (vindmølle). En propell med <em>konstant turtall</em> lar en regulator vri bladene for å holde valgt turtall, som holder angrepsvinkelen nær den beste over et stort fartsområde: fin stigning ved start, grov i marsj.'),
  fx:t2('Fixed pitch: α = β − φ falls with speed   ·   constant speed: β follows φ, α stays near the best','Fast stigning: α = β − φ faller med farten   ·   konstant turtall: β følger φ, α holder seg nær det beste'),
  look:t2('The same blade section at the same speed on two propellers. The fixed-pitch blade keeps its angle, so its angle of attack changes with speed; the constant-speed blade turns to keep a good angle of attack. Slide the speed from 0 to 220 kt.','Det samme bladsnittet ved samme fart på to propeller. Bladet med fast stigning beholder vinkelen, så angrepsvinkelen endres med farten; bladet med konstant turtall vrir seg for å holde en god angrepsvinkel. Skyv farten fra 0 til 220 kt.'),

  ctl:[{k:'beta',label:t2('Fixed-pitch blade angle','Bladvinkel, fast stigning'),min:12,max:40,step:1,f:v=>nf(v)+'°'},{k:'tas',label:t2('True airspeed','Sann fart'),min:0,max:220,step:5,f:v=>fmtKt(v)}],

  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a, pad=12;
    const w=ph?W-pad*2:(W-pad*3)/2, h=ph?(H-pad*3-50)/2:H*.74, y0=56*U.fs;
    bladePanel(g,pad,y0,w,h,S.tas,S.beta,L(t2('Fixed pitch','Fast stigning')),C.amber);
    bladePanel(g,ph?pad:pad*2+w,ph?y0+h+pad:y0,w,h,S.tas,csBeta(S.tas),L(t2('Constant speed','Konstant turtall')),C.green);
    U.txt(g,L(t2('same aircraft, same speed: ','samme fly, samme fart: '))+nf(S.tas)+' kt',W/2,H-14,{al:'center',size:11.5,col:C.dim}); },
  chip:S=>[[t2('Fixed pitch α','Fast stigning α'),nf(S.beta-helix(S.tas),1)+'°'],[t2('Constant speed β','Konstant turtall β'),nf(csBeta(S.tas),1)+'°'],[t2('Efficiency','Virkningsgrad'),nf(eff(S.tas,S.beta)*100)+' / '+nf(eff(S.tas,csBeta(S.tas))*100)+' %']]},

 {k:'p-wm',t:t2('Windmilling and feathering','Vindmølle og fløying'),
  d:t2('When the engine stops, the airflow meets the blade at a negative angle of attack and <em>drives the propeller round</em>: it windmills, and the whole disc acts like a large air brake. A stopped propeller drags less. <em>Feathering</em> turns the blades edge-on to the airflow (β about 85–90°), so they stop turning and the drag becomes very small.',
       'Når motoren stopper, møter luftstrømmen bladet med negativ angrepsvinkel og <em>driver propellen rundt</em>: den vindmøller, og hele skiven virker som en stor luftbrems. En stanset propell gir mindre motstand. <em>Fløying</em> vrir bladene med kanten mot luftstrømmen (β omtrent 85–90°), så de slutter å rotere og motstanden blir svært liten.'),
  fx:t2('Drag: windmilling > stopped > feathered   ·   feathered β ≈ 85–90°','Motstand: vindmølle > stanset > fløyet   ·   fløyet β ≈ 85–90°'),
  look:t2('A light twin with the left engine dead. Choose what its propeller does: windmilling (turned by the air, most drag), stopped, or feathered (least drag). The bars compare the drag at 100 kt.','Et lett tomotorsfly med venstre motor død. Velg hva propellen gjør: vindmølle (drevet rundt av luften, mest motstand), stanset, eller fløyet (minst motstand). Søylene sammenligner motstanden ved 100 kt.'),

  seg:[{k:'pr',label:t2('Dead propeller','Død propell'),items:[['wm',t2('Windmilling','Vindmølle')],['stop',t2('Stopped','Stanset')],['fe',t2('Feathered','Fløyet')]]}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph;
    const ac=A.plane('twin','b200'); A.pose(ac,0,ALT,0,2,0,0); A.spin(ac,X.tm,[S.pr==='wm'?4:null,30]);
    const pl=A.local(ac,...NACL), back=V3(-1,0,0), d=wmDrag(100,S.pr), e=A.vec('D',0xEC5A47,pl.clone().add(V3(-2.5,0,0)),back,d/2400*10*seg(a,0,.6),.3);
    A.camera(V3(14,ALT+5,-17),V3(0,ALT,-1),36); A.draw(g,W,H);
    tag(pl.clone().add(V3(1,2.2,0)),L(S.pr==='wm'?t2('windmilling: driven round by the air','vindmølle: drevet rundt av luften'):S.pr==='stop'?t2('stopped','stanset'):t2('feathered: blades edge-on','fløyet: bladene med kanten mot luften')),C.amber,{dy:-12});
    if(e) tag(e,L(t2('drag ','motstand '))+nf(d)+' N',C.red,{dy:16});
    
    const bx=ph?16:W*.06, bw=ph?W-32:W*.34, by=H*.7, dmax=wmDrag(100,'wm'); U.panel(g,bx-12,by-28*U.fs,bw+24,H-by+16*U.fs,{r:8});
    [['wm',t2('windmilling','vindmølle')],['stop',t2('stopped','stanset')],['fe',t2('feathered','fløyet')]].forEach(([k,lab],i)=>bar(g,bx,by+i*32*U.fs,bw,wmDrag(100,k),dmax,k===S.pr?C.red:'rgba(236,90,71,.35)',L(lab),nf(wmDrag(100,k))+' N')); },
  chip:S=>[[t2('Drag at 100 kt','Motstand ved 100 kt'),nf(wmDrag(100,S.pr))+' N']]}
 ]};

/* =====================================================================================
   CHAPTER 2 · SINGLE-ENGINE EFFECTS  (081 07 04)
   ===================================================================================== */
const GY=[['pd',t2('Pitch down','Pitch ned')],['pu',t2('Pitch up','Pitch opp')],['yl',t2('Yaw left','Gir venstre')],['yr',t2('Yaw right','Gir høyre')]];
const ch2={k:'single',lo:'081 07',t:t2('Propeller effects','Propelleffekter'),
 d:t2('Why a propeller turning clockwise (seen from behind) pulls the nose left: P-factor, slipstream, torque and gyroscopic precession.','Hvorfor en propell som går med klokka (sett bakfra) trekker nesa mot venstre: P-faktor, propellstrøm, dreiemoment og gyroskopisk presesjon.'),
 S:{aoa:10,gy:'pd'},
 steps:[
 {k:'p-pfactor',t:t2('P-factor (asymmetric blade effect)','P-faktor (asymmetrisk bladeffekt)'),
  d:t2('At a high angle of attack the propeller disc is tilted to the airflow. The <em>descending blade</em> (on the right, for a propeller turning clockwise from behind) meets the air at a higher angle of attack and makes more thrust than the ascending blade. The centre of thrust moves to the right and the nose yaws <em>left</em>. Strongest at low speed and high power: take-off and climb.',
       'Ved høy angrepsvinkel står propellskiven på skrå mot luftstrømmen. Det <em>nedadgående bladet</em> (til høyre for en propell som går med klokka sett bakfra) møter luften med større angrepsvinkel og gir mer skyvekraft enn det oppadgående. Skyvesenteret flyttes mot høyre, og nesa girer mot <em>venstre</em>. Sterkest ved lav fart og høy effekt: start og stigning.'),
  fx:t2('Descending blade: α higher → more thrust → thrust line offset → yaw towards the ascending blade','Nedadgående blad: høyere α → mer skyvekraft → skyvelinjen forskjøvet → giring mot det oppadgående bladet'),
  look:t2('The aircraft from above. The thrust of each half of the disc (green) and where the centre of thrust sits. Raise the angle of attack and watch it move right.','Flyet ovenfra. Skyvekraften fra hver halvdel av skiven (grønt) og hvor skyvesenteret ligger. Øk angrepsvinkelen og se det flytte seg mot høyre.'),
  ctl:[{k:'aoa',label:t2('Aircraft angle of attack','Flyets angrepsvinkel'),min:0,max:16,step:1,f:v=>nf(v)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, cx=W*.5, cy=H*.62, s=Math.min(W*.5,H*.72);
    g.save(); g.translate(cx,cy); g.scale(s,s); g.fillStyle='#E9EEF2'; U.rr(g,-0.05,-0.3,0.1,0.75,0.05); g.fill(); g.beginPath(); g.moveTo(-0.45,-0.12); g.lineTo(0.45,-0.12); g.lineTo(0.45,0.0); g.lineTo(-0.45,0.0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-0.16,0.38); g.lineTo(0.16,0.38); g.lineTo(0.16,0.44); g.lineTo(-0.16,0.44); g.closePath(); g.fill(); g.restore();
    const dy=cy-s*.32, half=s*.13; U.line(g,cx-half*1.1,dy,cx+half*1.1,dy,'rgba(220,230,238,.6)',2);
    const k=S.aoa/16, tl=.5-0.18*k, tr=.5+0.18*k, sc=H*.32;
    vec(g,cx-half*.55,dy,-90,tl*sc*seg(a,0,.6),C.green,L(t2('up-going','oppadgående')),{size:10.5,off:12});
    vec(g,cx+half*.55,dy,-90,tr*sc*seg(a,0,.6),C.green,L(t2('down-going','nedadgående')),{size:10.5,off:12});
    const off=(tr-tl)*half*.55; U.dot(g,cx+off,dy,5,C.amber); U.line(g,cx,dy-6,cx,dy+s*.75,'rgba(255,255,255,.18)',1,[4,4]);
    U.txt(g,L(t2('centre of thrust','skyvesenter')),cx+off+8,dy+16,{size:10.5,col:C.amber,halo:true});
    if(S.aoa>1){ g.save(); g.strokeStyle=C.red; g.lineWidth=2.6; g.beginPath(); g.arc(cx,cy,s*.2,-Math.PI*.75,-Math.PI*.55); g.stroke(); g.restore(); U.arrow(g,cx-s*.2*Math.cos(Math.PI*.25)+2,cy-s*.2*Math.sin(Math.PI*.25)+2,cx-s*.2*Math.cos(Math.PI*.25)-6,cy-s*.2*Math.sin(Math.PI*.25)+8,C.red,{lw:2.6,head:9});
      U.pill(g,L(t2('nose yaws left','nesa girer mot venstre')),cx-s*.32,cy-s*.05,{al:'center',col:C.red,size:11.5,fit:W}); }
    U.txt(g,L(t2('propeller turns clockwise seen from behind','propellen går med klokka sett bakfra')),12,H-14,{size:10.5,col:C.dim}); },
  chip:S=>[[t2('Thrust offset','Skyveforskyvning'),S.aoa<1?L(t2('none','ingen')):L(t2('to the right','mot høyre'))],[t2('Yaw','Giring'),S.aoa<1?'—':L(t2('left','venstre')),S.aoa>1?'r':'']]},

 {k:'p-gyro',t:t2('Gyroscopic precession','Gyroskopisk presesjon'),
  d:t2('A spinning propeller is a gyroscope. Push on its disc and the effect appears <em>90° later in the direction of rotation</em>. Pitching the nose down (lifting the tail on a tailwheel aircraft) pushes the top of the disc forward; 90° on, the right side moves forward and the nose yaws <em>left</em>.',
       'En propell som roterer er et gyroskop. Skyver du på skiven, kommer virkningen <em>90° senere i rotasjonsretningen</em>. Å pitche nesa ned (løfte halen på et halehjulsfly) skyver toppen av skiven framover; 90° lenger rundt går høyre side framover, og nesa girer mot <em>venstre</em>.'),
  fx:t2('Clockwise from behind: pitch down → yaw left · pitch up → yaw right · yaw left → pitch up · yaw right → pitch down','Med klokka sett bakfra: pitch ned → gir venstre · pitch opp → gir høyre · gir venstre → pitch opp · gir høyre → pitch ned'),
  look:t2('The propeller disc seen from behind, turning clockwise. Amber: where your input pushes the disc. Green: where the disc actually moves, 90° later.','Propellskiven sett bakfra, med klokka. Gult: der inputen din skyver på skiven. Grønt: der skiven faktisk beveger seg, 90° senere.'),
  seg:[{k:'gy',label:t2('Your input','Din input'),items:GY}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, cx=W*.5, cy=H*.54, R=Math.min(W,H)*.3;
    g.save(); g.strokeStyle='rgba(220,230,238,.35)'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,R,0,7); g.stroke(); g.restore();
    const sp=X.tm*2.5; for(let i=0;i<2;i++){ const an=sp+i*Math.PI; U.line(g,cx-Math.cos(an)*R*.95,cy-Math.sin(an)*R*.95,cx+Math.cos(an)*R*.95,cy+Math.sin(an)*R*.95,'rgba(216,224,230,.5)',5); }
    g.save(); g.strokeStyle=C.cyan; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,R*1.12,-Math.PI*.4,-Math.PI*.1); g.stroke(); g.restore();
    U.arrow(g,cx+R*1.12*Math.cos(-Math.PI*.14),cy+R*1.12*Math.sin(-Math.PI*.14),cx+R*1.12*Math.cos(-Math.PI*.08),cy+R*1.12*Math.sin(-Math.PI*.08),C.cyan,{lw:2,head:9});
    U.txt(g,L(t2('rotation','rotasjon')),cx+R*.9,cy-R*.95,{size:11,col:C.cyan});
    /* input point (screen angle) and the result 90° clockwise */
    const inp={pd:[-90,t2('top pushed forward','toppen skyves framover')],pu:[-90,t2('top pushed back','toppen skyves bakover')],yl:[180,t2('left side pushed back','venstre side skyves bakover')],yr:[0,t2('right side pushed back','høyre side skyves bakover')]}[S.gy];
    const res={pd:t2('right side moves forward: nose yaws LEFT','høyre side går framover: nesa girer mot VENSTRE'),pu:t2('right side moves back: nose yaws RIGHT','høyre side går bakover: nesa girer mot HØYRE'),yl:t2('top moves back: nose pitches UP','toppen går bakover: nesa pitcher OPP'),yr:t2('bottom moves back: nose pitches DOWN','bunnen går bakover: nesa pitcher NED')}[S.gy];
    const a0=inp[0]*D2R, a1=(inp[0]+90)*D2R, p0=[cx+Math.cos(a0)*R,cy+Math.sin(a0)*R], p1=[cx+Math.cos(a1)*R,cy+Math.sin(a1)*R];
    U.dot(g,p0[0],p0[1],9,C.amber); U.dot(g,p1[0],p1[1],9*seg(a,.4,.8),C.green);
    g.save(); g.strokeStyle='rgba(113,204,147,.6)'; g.setLineDash([4,4]); g.lineWidth=1.6; g.beginPath(); g.arc(cx,cy,R*.8,a0,a1); g.stroke(); g.restore();
    U.txt(g,'90°',cx+Math.cos((a0+a1)/2)*R*.62,cy+Math.sin((a0+a1)/2)*R*.62+4,{al:'center',size:12,col:C.green,mono:true,w:700});
    U.pill(g,L(inp[1]),p0[0],p0[1]-22,{al:'center',col:C.amber,size:11,fit:W});
    U.pill(g,L(res),cx,cy+R*1.32,{al:'center',col:C.green,size:12,fit:W,a:seg(a,.5,1)});
    U.txt(g,L(t2('seen from behind','sett bakfra')),12,H-14,{size:10.5,col:C.dim}); },
  chip:S=>[[t2('Result','Resultat'),L({pd:t2('yaw left','gir venstre'),pu:t2('yaw right','gir høyre'),yl:t2('pitch up','pitch opp'),yr:t2('pitch down','pitch ned')}[S.gy])]]}
 ]};

/* =====================================================================================
   CHAPTER 3 · ENGINE FAILURE ON A TWIN  (081 08 asymmetric thrust)
   ===================================================================================== */
const ch3={k:'oei',lo:'081 08',t:t2('Engine failure on a twin','Motorstans på tomotors'),
 d:t2('The yawing moment, the rudder that opposes it, VMCA and what moves it, and the critical engine.','Girmomentet, sideroret som motvirker det, VMCA og hva som flytter den, og den kritiske motoren.'),
 S:{v:100,tf:1,pr:'wm',cgp:'aft',bank:0},
 steps:[
 {k:'p-asym',t:t2('The yawing moment','Girmomentet'),
  d:t2('When one engine fails, the live engine’s thrust on one side and the dead propeller’s drag on the other both <em>yaw the aircraft towards the dead engine</em>, and the yaw causes a roll the same way. The rudder must hold it. Its force grows with the <em>square of the speed</em>, while the yawing moment stays roughly the same: the slower you fly, the less rudder you have in hand.',
       'Når én motor stanser, girer både skyvekraften fra den levende motoren på den ene siden og motstanden fra den døde propellen på den andre <em>flyet mot den døde motoren</em>, og giringen gir rulling samme vei. Sideroret må holde det. Kraften øker med <em>farten i annen</em>, mens girmomentet holder seg omtrent likt: jo langsommere du flyr, jo mindre sideror har du til rådighet.'),
  fx:t2('Yawing moment = (T_live + D_dead) × arm   ·   rudder moment ∝ ½ρV²','Girmoment = (T_levende + D_død) × arm   ·   sidermoment ∝ ½ρV²'),
  look:t2('The twin from above and behind, left engine failed. Green: thrust from the live engine; red: drag from the dead one; blue: the rudder’s side force at the fin. Below VMCA (the red band) the rudder cannot hold the yaw.','Tomotorsflyet ovenfra og bakfra, venstre motor stanset. Grønt: skyvekraft fra den levende motoren; rødt: motstand fra den døde; blått: sidekraften fra sideroret ved finnen. Under VMCA (det røde båndet) klarer ikke sideroret å holde giringen.'),

  ctl:[{k:'v',label:t2('Indicated airspeed','Indikert fart'),min:60,max:160,step:1,f:v=>fmtKt(v)}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, ny=Nyaw(S.v,S), nr=Nrud(S.v,S), ok=nr>=ny;
    const yaw=ok?0:Math.min(25,(ny-nr)/ny*60*((X.tm%4)/4));
    const ac=A.plane('twin','b200'); A.pose(ac,0,ALT,0,2,0,yaw); A.spin(ac,X.tm,[S.pr==='wm'?4:null,30]);
    const fwd=A.local(ac,1,0,0).sub(A.local(ac,0,0,0)), side=A.local(ac,0,0,-1).sub(A.local(ac,0,0,0)), sc=10/TW.T0;
    const eT=A.vec('T',0x71CC93,A.local(ac,...NACR).add(fwd.clone().multiplyScalar(1.5)),fwd,thrust(S.v,S.tf)*sc*seg(a,0,.5),.3);
    const eD=A.vec('D',0xEC5A47,A.local(ac,...NACL).sub(fwd.clone().multiplyScalar(1.5)),fwd.clone().negate(),wmDrag(S.v,S.pr)*sc*seg(a,.2,.6),.3);
    const eR=A.vec('R',0x7FC6EE,A.local(ac,...FIN),side,Math.min(nr,ny)/TW.l[S.cgp]*sc*.9*seg(a,.4,.9),.3);
    A.camera(V3(-28,ALT+30,-4),V3(.5,ALT,0),38); A.draw(g,W,H);
    if(eT) tag(eT,L(t2('thrust','skyvekraft')),C.green,{dy:-12}); if(eD) tag(eD,L(t2('dead engine drag','motstand død motor')),C.red,{dy:14}); if(eR) tag(eR,L(t2('rudder','sideror')),C.blue,{al:'right',dx:-8});
    U.pill(g,ok?L(t2('rudder holds it','sideroret holder')):L(t2('not enough rudder: yaws towards the dead engine','ikke nok sideror: girer mot den døde motoren')),W*.42,H*.1,{al:'center',col:ok?C.green:C.red,size:12,fit:W});
    tape(g,ph?W-64*U.fs:W-100*U.fs,H*.12,ph?52*U.fs:72*U.fs,H*.74,S.v,{red:vmc(S),span:40,title:'IAS',warn:!ok}); },
  chip:S=>[[t2('Yawing moment','Girmoment'),nf(Nyaw(S.v,S)/1000,1)+' kNm'],[t2('Max rudder moment','Maks sidermoment'),nf(Nrud(S.v,S)/1000,1)+' kNm',Nrud(S.v,S)>=Nyaw(S.v,S)?'g':'r'],['VMCA',fmtKt(vmc(S))]]},

 {k:'p-vmc',t:t2('VMCA and what moves it','VMCA og hva som flytter den'),
  d:t2('<em>VMCA</em> is the lowest speed at which, with the critical engine suddenly failed, the aircraft can be kept under control with the other at take-off power and <em>no more than 5° of bank</em> towards it. It is where the rudder line meets the yawing-moment line. More thrust, an aft CG (shorter rudder arm), a windmilling propeller or less bank all <em>raise</em> it.',
       '<em>VMCA</em> er den laveste farten der flyet, med den kritiske motoren plutselig stanset, kan holdes under kontroll med den andre på startytelse og <em>ikke mer enn 5° krengning</em> mot den. Den ligger der sideror-linjen møter girmoment-linjen. Mer skyvekraft, CG bak (kortere arm for sideroret), en propell i vindmølle eller mindre krengning <em>øker</em> den.'),
  fx:t2('VMCA: max rudder moment = yawing moment   ·   certification: max 5° bank, most unfavourable CG, propeller windmilling','VMCA: maks sidermoment = girmoment   ·   sertifisering: maks 5° krengning, mest ugunstig CG, propell i vindmølle'),
  look:t2('The twin with the left engine failed and the speed tape: the red band is below VMCA for these conditions. Change the conditions and watch the red band move; fly below it and the rudder can no longer hold the yaw.','Tomotorsflyet med venstre motor stanset og fartsbåndet: det røde båndet er under VMCA for disse forholdene. Endre forholdene og se det røde båndet flytte seg; fly under det, og sideroret klarer ikke lenger å holde giringen.'),

  seg:[{k:'pr',label:t2('Dead propeller','Død propell'),items:[['wm',t2('Windmilling','Vindmølle')],['fe',t2('Feathered','Fløyet')]]},{k:'cgp',label:t2('CG','CG'),items:[['aft',t2('Aft limit','Bakre grense')],['fwd',t2('Forward limit','Fremre grense')]]}],
  ctl:[{k:'v',label:t2('Indicated airspeed','Indikert fart'),min:60,max:140,step:1,f:v=>fmtKt(v)},{k:'tf',label:t2('Live engine thrust (density)','Skyvekraft levende motor (tetthet)'),min:.6,max:1.1,step:.05,f:v=>nf(v*100)+' %'},{k:'bank',label:t2('Bank towards the live engine','Krengning mot levende motor'),min:-5,max:5,step:1,f:v=>(v>0?'+':'')+nf(v)+'°'}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, v0=vmc(S), v=S.v, ny=Nyaw(v,S), nr=Nrud(v,S), ok=nr>=ny;
    const yaw=ok?0:Math.min(25,(ny-nr)/ny*60*((X.tm%4)/4));
    const ac=A.plane('twin','b200'); A.pose(ac,0,ALT,0,2,S.bank,yaw); A.spin(ac,X.tm,[S.pr==='wm'?4:null,30*S.tf]);
    const fwd=A.local(ac,1,0,0).sub(A.local(ac,0,0,0)), side=A.local(ac,0,0,-1).sub(A.local(ac,0,0,0)), sc=10/TW.T0;
    A.vec('T',0x71CC93,A.local(ac,...NACR).add(fwd.clone().multiplyScalar(1.5)),fwd,thrust(v,S.tf)*sc,.3);
    A.vec('D',0xEC5A47,A.local(ac,...NACL).sub(fwd.clone().multiplyScalar(1.5)),fwd.clone().negate(),wmDrag(v,S.pr)*sc,.3);
    A.vec('R',0x7FC6EE,A.local(ac,...FIN),side,Math.min(nr,ny)/TW.l[S.cgp]*sc*.9,.3);
    A.camera(V3(-30,ALT+12,-20),V3(1,ALT,0),36); A.draw(g,W,H);
    U.pill(g,ok?L(t2('controllable','kontrollerbart')):L(t2('below VMCA: yaws away','under VMCA: girer unna')),W*.42,H*.1,{al:'center',col:ok?C.green:C.red,size:12,fit:W});
    tape(g,ph?W-64*U.fs:W-100*U.fs,H*.12,ph?52*U.fs:72*U.fs,H*.7,v,{red:v0,marks:[{v:vmc({tf:1,pr:'wm',cgp:'aft',bank:0}),label:L(t2('certified','sertif.')),col:'#8E99A4'}],span:40,title:'IAS',warn:!ok});
    U.txt(g,'VMCA '+nf(v0)+' kt',ph?W-64*U.fs:W-100*U.fs,H*.9,{size:12.5,col:C.red,mono:true,w:700}); },
  chip:S=>{ const v0=vmc(S), vb=vmc({tf:1,pr:'wm',cgp:'aft',bank:0}); return [['VMCA',fmtKt(v0)],[t2('Certified case','Sertifisert tilfelle'),fmtKt(vb)],[t2('Change','Endring'),(v0>vb?'+':'')+nf(v0-vb,1)+' kt',v0>vb+.5?'r':v0<vb-.5?'g':'']]; }},

 {k:'p-critical',t:t2('The critical engine','Den kritiske motoren'),
  d:t2('When both propellers turn clockwise (seen from behind), the descending blade of each is on its right side. At high power and low speed (P-factor) the right engine’s thrust acts <em>further from the centreline</em> than the left’s. Losing the <em>left</em> engine leaves the right one with the longer arm, the biggest yawing moment and the highest VMCA: the left engine is the <em>critical engine</em>. Remember <em>PAST</em>: P-factor, Accelerated slipstream, Spiralling slipstream, Torque.',
       'Når begge propellene går med klokka (sett bakfra), er det nedadgående bladet på høyre side av hver. Ved høy effekt og lav fart (P-faktor) virker skyvekraften fra høyre motor <em>lenger fra senterlinjen</em> enn fra venstre. Mister du <em>venstre</em> motor, står høyre igjen med lengst arm, størst girmoment og høyest VMCA: venstre motor er den <em>kritiske motoren</em>. Husk <em>PAST</em>: P-faktor, Akselerert propellstrøm, Spiralformet propellstrøm, Torque (dreiemoment).'),
  fx:t2('Both clockwise: left engine critical   ·   counter-rotating propellers: no critical engine','Begge med klokka: venstre motor kritisk   ·   motroterende propeller: ingen kritisk motor'),
  look:t2('The twin from above at high power. The amber dots are each engine’s centre of thrust, shifted right by P-factor. Compare the arms to the centreline.','Tomotorsflyet ovenfra ved høy effekt. De gule prikkene er skyvesenteret for hver motor, flyttet mot høyre av P-faktor. Sammenlign armene til senterlinjen.'),

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, off=.45;
    const ac=A.plane('twin','b200'); A.pose(ac,0,ALT,0,8,0,0); A.spin(ac,X.tm,[30,30]);
    const pL=A.local(ac,NACL[0]+1,NACL[1],NACL[2]+off), pR=A.local(ac,NACR[0]+1,NACR[1],NACR[2]+off), up=V3(1,0,0);
    A.vec('TL',0x71CC93,pL,up,9*seg(a,0,.5),.25); A.vec('TR',0x71CC93,pR,up,9*seg(a,0,.5),.25);
    A.camera(V3(-6,ALT+34,0),V3(.5,ALT,0),40); A.draw(g,W,H);
    const c=A.P(A.local(ac,4,0,0)), qL=A.P(pL), qR=A.P(pR), c2=A.P(A.local(ac,-6,0,0));
    if(c&&qL&&qR&&c2){ U.line(g,c[0],c[1]-200,c2[0],c2[1]+200,'rgba(255,255,255,.5)',1.2,[5,5]);
      U.dot(g,qL[0],qL[1],6,C.amber); U.dot(g,qR[0],qR[1],6,C.amber);
      const yL=qL[1]+34, yR=qR[1]+56; U.line(g,c[0],yL,qL[0],yL,C.green,2.4); U.line(g,c[0],yR,qR[0],yR,C.red,2.4);
      U.pill(g,L(t2('left arm ','venstre arm '))+nf(TW.y-off,2)+' m',qL[0]-8,yL,{al:'right',col:C.green,size:11}); U.pill(g,L(t2('right arm ','høyre arm '))+nf(TW.y+off,2)+' m',qR[0]+8,yR,{al:'left',col:C.red,size:11}); }
    U.pill(g,L(t2('both propellers turn clockwise: thrust shifts right (P-factor)','begge propellene går med klokka: skyvekraften flyttes mot høyre (P-faktor)')),W/2,H*.1,{al:'center',col:C.amber,size:12,fit:W});
    U.pill(g,L(t2('lose the LEFT engine: the right one has the longer arm → left is critical','mist VENSTRE motor: høyre har lengst arm → venstre er kritisk')),W/2,H-24,{al:'center',col:C.red,size:12,fit:W}); },
  chip:()=>[[t2('Critical engine','Kritisk motor'),L(t2('left','venstre')),'r']]}
 ]};

const spec={
 kmap:{wing:['prop','p-blade'],blade:['prop','p-blade'],fpcs:['prop','p-cs'],wm:['prop','p-wm',{pr:'wm'}],feather:['prop','p-wm',{pr:'fe'}],tend:['single','p-pfactor'],pf:['single','p-pfactor'],gyro:['single','p-gyro'],crit:['oei','p-critical'],past:['oei','p-critical'],vmca:['oei','p-vmc'],dead:['oei','p-asym']},
 model:t2('Three chapters in EASA 081 order: the propeller, propeller effects and engine failure on a twin. Each step shows one principle.','Tre kapitler i EASA 081-rekkefølge: propellen, propelleffekter og motorstans på tomotors. Hvert steg viser ett prinsipp.'),
 theory:{
  'p-blade':{more:[t2('The blade angle is measured between the chord of the blade section and the plane of rotation. The geometric pitch is the distance the propeller would move forward in one turn if it moved like a screw in a solid; the effective pitch is the distance it really moves, and the difference is the slip.','Bladvinkelen måles mellom korden i bladsnittet og rotasjonsplanet. Geometrisk stigning er distansen propellen ville gått framover på én omdreining hvis den gikk som en skrue i et fast stoff; effektiv stigning er distansen den faktisk går, og forskjellen er slippet.')],tip:t2('Same blade angle, higher speed → larger helix angle → smaller angle of attack and less thrust.','Samme bladvinkel, høyere fart → større spiralvinkel → mindre angrepsvinkel og mindre skyvekraft.')},
  'p-twist':{tip:t2('Blade angle is largest at the root and smallest at the tip.','Bladvinkelen er størst ved roten og minst ved tuppen.')},
  'p-cs':{more:[t2('With a constant-speed propeller the throttle sets the manifold pressure (power) and the propeller lever sets the rpm. To increase power: mixture rich, propeller up, then throttle; to decrease: throttle, then propeller.','Med en propell med konstant turtall setter gassen innsugstrykket (effekten) og propellhendelen setter turtallet. For mer effekt: blanding rik, propell opp, så gass; for mindre: gass, så propell.')],tip:t2('Fine pitch (small β) for take-off and landing, coarse pitch (large β) for cruise.','Fin stigning (liten β) for start og landing, grov stigning (stor β) for marsj.')},
  'p-wm':{more:[t2('Most twin-engine propellers feather automatically or by a lever when oil pressure is lost. Feathering also stops a damaged engine turning and lowers VMCA, because the dead propeller drags much less.','De fleste propellene på tomotors fly fløyes automatisk eller med en hendel når oljetrykket forsvinner. Fløying stopper også en skadet motor fra å rotere og senker VMCA, fordi den døde propellen gir mye mindre motstand.')],tip:t2('Windmilling gives the most drag, feathered the least.','Vindmølle gir mest motstand, fløyet minst.')},
  'p-pfactor':{more:[t2('Three other effects add to it. The spiralling slipstream wraps round the fuselage and hits the left side of the fin. The torque reaction rolls the aircraft opposite to the rotation and loads the left wheel on the ground. Gyroscopic precession acts when the attitude changes. All four point the nose left for a clockwise propeller.','Tre andre virkninger legger seg til. Den spiralformede propellstrømmen vikler seg rundt flykroppen og treffer venstre side av finnen. Dreiemomentet ruller flyet motsatt av rotasjonen og belaster venstre hjul på bakken. Gyroskopisk presesjon virker når holdningen endres. Alle fire peker nesa mot venstre for en propell som går med klokka.')],tip:t2('Clockwise propeller (from behind): P-factor, slipstream, torque and precession all yaw the nose left.','Propell med klokka (bakfra): P-faktor, propellstrøm, dreiemoment og presesjon girer alle nesa mot venstre.')},
  'p-gyro':{tip:t2('Precession: the effect appears 90° later in the direction of rotation.','Presesjon: virkningen kommer 90° senere i rotasjonsretningen.')},
  'p-asym':{more:[t2('After an engine failure the first actions are to hold the yaw with rudder, keep wings nearly level with up to 5° of bank towards the live engine, and keep the speed. The ball in the slip indicator is about half a ball towards the live engine at zero sideslip.','Etter en motorstans er de første tiltakene å holde giringen med sideror, holde vingene nesten vannrett med inntil 5° krengning mot den levende motoren, og holde farten. Kulen i glideindikatoren ligger omtrent en halv kule mot den levende motoren ved null sideglidning.')],tip:t2('Dead foot, dead engine: the foot that does no work is on the side of the failed engine.','Død fot, død motor: foten som ikke jobber, er på siden til motoren som har stanset.')},
  'p-vmc':{more:[t2('VMCA is certified with the critical engine inoperative and its propeller windmilling (or in the position it goes to automatically), take-off power on the other, the most unfavourable (aft) CG, the gear up, flaps in take-off position and the aircraft trimmed for take-off. VMCA in IAS falls with altitude, because the live engine gives less thrust in thinner air.','VMCA sertifiseres med den kritiske motoren ute av drift og propellen i vindmølle (eller i stillingen den automatisk går til), startytelse på den andre, mest ugunstig (bakre) CG, understellet oppe, klaffer i startstilling og flyet trimmet for start. VMCA i IAS faller med høyden, fordi den levende motoren gir mindre skyvekraft i tynnere luft.')],tip:t2('Raises VMCA: more thrust, aft CG, windmilling propeller, bank towards the dead engine. Lowers it: bank towards the live engine (up to 5°), feathering, forward CG.','Øker VMCA: mer skyvekraft, CG bak, propell i vindmølle, krengning mot den døde motoren. Senker den: krengning mot den levende motoren (inntil 5°), fløying, CG fram.')},
  'p-critical':{tip:t2('PAST: P-factor, Accelerated slipstream, Spiralling slipstream, Torque. With clockwise propellers, the left engine is critical.','PAST: P-faktor, Akselerert propellstrøm, Spiralformet propellstrøm, Torque. Med propeller som går med klokka er venstre motor kritisk.')}
 }};

K.reg('propeller',[ch1,ch2,ch3],spec);
})();
