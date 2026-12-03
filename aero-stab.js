/* NORDAP – aero-stab.js: "Step by step" for Stability, controls and load factor (EASA 081 04 Stability, 081 05 Control, 081 06 Limitations).
   Four chapters in syllabus order: static stability in pitch, dynamic and lateral stability, control, load factor.
   Numbers from aerokit.js (one typical twin jet); stability derivatives are teaching values. Not for operational use. */
(function(){
'use strict';
const K=window.AEROKIT; if(!K) return;
const {U,C,D2R,R2D,G0,L,nf,t2,M,kt,ms,Vs,bg,bar,tape,jetSide,jetRear,jetTop,chart,curve,vec,note,arc,mark,fmtKt}=K;
const seg=U.seg;
const tn=m=>nf(m/1000,1)+' t';
const box=(W,H,X,o)=>{ o=o||{}; const l=(X.ph?44:58)*U.fs, r=(o.r||18), t=(o.t||66)*U.fs, b=(X.ph?40:44)*U.fs; const x0=o.x!=null?o.x:l, w0=(o.w!=null?o.w:W-l-r); return {x:x0,y:t,w:w0,h:(o.h!=null?o.h:H-t-b)}; };
const NP=48;
const FM=p=>0.5-4.2*p/100;   /* % MAC → metres forward of the wing root in the model */        /* neutral point, stick fixed, % MAC */
const FWD=15, AFT=40;
const STAB=[['pos',t2('Positive','Positiv')],['neu',t2('Neutral','Nøytral')],['neg',t2('Negative','Negativ')]];

/* a simple time-history plot: f(t) for t in [0,T] */
function hist(g,ch,f,T,col,lw,a,n){ curve(g,ch,f,0,T,col,lw||2.4,{a,n:n||240,clip:true}); }


/* ---------- the 3D stage (aero3d.js) ---------- */
const A=window.A3D, ALT=1200;
const V3=(x,y,z)=>A.V(x,y,z);
let g_=null, W_=0;
const tag=(p,txt,col,o)=>{ o=o||{}; const q=A.P(p); if(q) K.ann.tag(g_,q,txt,col,o.k,{dx:o.dx,dy:o.dy,al:o.al,size:o.size,fit:W_}); return q; };
const begin=(g,W)=>{ g_=g; W_=W; return A&&A.begin(); };
const no3d=(g,W,H)=>{ bg(g,W,H); U.txt(g,L(t2('3D is not available in this browser.','3D er ikke tilgjengelig i denne nettleseren.')),W/2,H/2,{al:'center',col:C.dim,size:13}); };
const sway=(X,amp)=>Math.sin(X.tm*.25)*(amp||14)*D2R;

/* =====================================================================================
   CHAPTER 1 · STATIC STABILITY IN PITCH  (081 04 01, 081 04 02)
   ===================================================================================== */
const ch1={k:'pitch',lo:'081 04',t:t2('Static stability in pitch','Statisk stabilitet i pitch'),
 d:t2('Moments about the CG, what “stable” means, the Cm–α curve and the neutral point.','Momenter om CG, hva «stabil» betyr, Cm–α-kurven og nøytralpunktet.'),
 S:{cg:25,st:'pos',m:64000},
 steps:[
 {k:'s-moment',t:t2('Moments about the centre of gravity','Momenter om tyngdepunktet'),
  d:t2('The aircraft pitches about its <em>centre of gravity</em>. The wing’s lift acts at the aerodynamic centre, normally behind the CG, so it pitches the nose down. The <em>tailplane</em> balances this with a small downward force on a long arm, which means the wing must lift a little more than the weight. Move the CG and see the tail load change.',
       'Flyet pitcher om <em>tyngdepunktet</em> (CG). Vingeløftet virker i det aerodynamiske senteret, normalt bak CG, så det pitcher nesa ned. <em>Haleflaten</em> balanserer dette med en liten kraft nedover på en lang arm, som betyr at vingen må løfte litt mer enn vekten. Flytt CG og se halelasten endre seg.'),
  fx:t2('Lwing × a = Ltail × l   ·   Lwing = W + Ltail (tail pushing down)','Lvinge × a = Lhale × l   ·   Lvinge = W + Lhale (halen presser ned)'),
  look:t2('The aircraft from the side with its centre of gravity (white). The wing’s lift (green) acts just behind it; the tailplane (blue) balances the pitching moment on its long arm. The strip below magnifies the wing’s mean chord so you can see where the CG sits.','Flyet fra siden med tyngdepunktet (hvitt). Vingeløftet (grønt) virker like bak; haleflaten (blå) balanserer momentet på sin lange arm. Stripen under forstørrer vingens midlere korde så du ser hvor CG ligger.'),

  ctl:[{k:'cg',label:t2('CG position','CG-posisjon'),min:10,max:45,step:1,f:v=>nf(v)+' % MAC'}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, Lt=0.02+0.0045*(27-S.cg), sc=13;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,1.5,0,0);
    const pc=A.local(ac,FM(S.cg),0,0), pa=A.local(ac,FM(27),0,0), pt=A.local(ac,-18.5,.6,0);
    const eL=A.vec('L',0x71CC93,pa,V3(0,1,0),(1+Lt)*sc*seg(a,0,.5),.6), eW=A.vec('W',0xF4F7F9,pc,V3(0,-1,0),sc*seg(a,0,.5),.6);
    const tl=Math.abs(Lt)*sc*6, eT=A.vec('Tl',0x7FC6EE,pt.clone().add(V3(0,Lt>0?tl+2:-2,0)),V3(0,Lt>0?-1:1,0),tl*seg(a,.4,.9),.5);
    A.camera(V3(ph?-4:-2,ALT+4,ph?120:92),V3(ph?-4:-2,ALT-2,0),30); A.draw(g,W,H);
    const q=A.P(pc); if(q){ U.dot(g,q[0],q[1],6,'#0c1319',C.white,2.5); K.ann.tag(g,q,'CG',C.white,'cg',{dy:-20}); }
    if(eL) tag(eL,L(t2('wing lift','vingeløft')),C.green,{dy:-12,k:'lift'}); if(eW) tag(eW,'W','#E9EEF2',{dy:12,k:'weight'});
    if(eT) tag(pt.clone().add(V3(0,Lt>0?tl+6:-6,0)),L(Lt>0?t2('tail pushes down','halen presser ned'):t2('tail lifts','halen løfter'))+' ×6',C.blue,{dy:Lt>0?-12:12,k:'tail'});
    /* MAC ruler, magnified */
    const r0=W*.22, r1=W*.78, R_=p=>r0+(r1-r0)*p/100, yb=H*.84, m0=A.P(A.local(ac,FM(0),-1.3,0)), m1=A.P(A.local(ac,FM(100),-1.3,0));
    if(m0&&m1){ g.save(); g.fillStyle='rgba(12,19,25,.35)'; g.beginPath(); g.moveTo(m0[0],m0[1]); g.lineTo(m1[0],m1[1]); g.lineTo(r1,yb-8); g.lineTo(r0,yb-8); g.closePath(); g.fill(); g.restore(); }
    U.panel(g,r0-46,yb-30*U.fs,r1-r0+70,58*U.fs,{r:6});
    U.line(g,r0,yb,r1,yb,'#C9D2DA',3); U.txt(g,'MAC',r0-10,yb+4,{al:'right',size:11,col:C.dim,mono:true});
    [0,25,50,75,100].forEach(p=>{ U.line(g,R_(p),yb-5,R_(p),yb+5,'#C9D2DA',1); U.txt(g,p+'%',R_(p),yb+19,{al:'center',size:10,col:C.dim,mono:true}); });
    U.dot(g,R_(Math.min(100,Math.max(0,S.cg))),yb,7,C.white); U.txt(g,'CG',R_(S.cg),yb-12,{al:'center',size:11,col:C.white,w:700}); U.dot(g,R_(27),yb,5,C.green); },
  chip:S=>{ const Lt=0.02+0.0045*(27-S.cg); return [[t2('Tail load','Halelast'),'−'+nf(Lt*100,1)+' % W'],[t2('Wing lift','Vingeløft'),nf(100+Lt*100,1)+' % W'],[t2('Trim drag','Trimmotstand'),S.cg<20?L(t2('higher','høyere')):S.cg>32?L(t2('lower','lavere')):L(t2('normal','normal'))]]; }},

 {k:'s-static',t:t2('What static stability means','Hva statisk stabilitet betyr'),
  d:t2('Static stability is the <em>first tendency</em> after a disturbance. <em>Positive</em>: a restoring moment pushes the aircraft back towards where it was. <em>Neutral</em>: it stays where it was put. <em>Negative</em>: the moment pushes it further away. Think of a ball in a bowl, on a table and on a dome.',
       'Statisk stabilitet er den <em>første tendensen</em> etter en forstyrrelse. <em>Positiv</em>: et gjenopprettende moment skyver flyet tilbake mot der det var. <em>Nøytral</em>: det blir der det ble satt. <em>Negativ</em>: momentet skyver det enda lenger bort. Tenk på en kule i en skål, på et bord og på en kuppel.'),
  fx:t2('Statically stable in pitch: a nose-up disturbance creates a nose-down moment','Statisk stabil i pitch: en forstyrrelse med nesa opp gir et moment med nesa ned'),
  look:t2('After a gust lifts the nose, the moment the aircraft feels (arrow) decides the first tendency. The small picture is the same idea as a ball in a bowl, on a table or on a dome.','Etter at et vindkast har løftet nesa, avgjør momentet flyet får (pila) den første tendensen. Det lille bildet er samme idé som en kule i en skål, på et bord eller på en kuppel.'),

  seg:[{k:'st',label:t2('Static stability','Statisk stabilitet'),items:STAB}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, per=5, t=(X.tm%per)/per, st=S.st, col=st==='pos'?C.green:st==='neu'?C.amber:C.red;
    const th=st==='pos'?8*Math.cos(t*Math.PI*2*.9)*Math.exp(-t*2):st==='neu'?8:Math.min(28,8+t*20);
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,th,0,0);
    A.camera(V3(ph?-2:-12,ALT+4,ph?120:100),V3(ph?-2:-12,ALT,0),30); A.draw(g,W,H);
    const q=A.P(V3(0,ALT,0)); if(q&&st!=='neu'){ const r=Math.min(W,H)*.2, d=st==='pos'?1:-1; g.save(); g.strokeStyle=col; g.lineWidth=3; g.beginPath(); g.arc(q[0],q[1],r,-.9,-.9+d*.7,d<0); g.stroke(); g.restore();
      const ea=-.9+d*.7; U.arrow(g,q[0]+Math.cos(ea-d*.1)*r,q[1]+Math.sin(ea-d*.1)*r,q[0]+Math.cos(ea)*r,q[1]+Math.sin(ea)*r,col,{lw:3,head:11}); }
    U.pill(g,L(st==='pos'?t2('nose-down moment: back to trim','moment nese ned: tilbake til trim'):st==='neu'?t2('no moment: stays where it was put','intet moment: blir der det ble satt'):t2('nose-up moment: further away','moment nese opp: enda lenger bort')),W*.5,H*.1,{al:'center',col,size:12,fit:W});
    /* the ball analogy, small */
    const bx=ph?W*.5:W*.18, by=ph?H*.8:H*.78, R=ph?W*.2:W*.1; U.panel(g,bx-R-14,by-R*.75,2*R+28,R*1.25,{r:8});
    const sf=u=>st==='pos'?by+R*.35*(1-u*u)-R*.2:st==='neu'?by:by-R*.35*(1-u*u); const pts=[]; for(let u=-1;u<=1.001;u+=.05) pts.push([bx+u*R,sf(u)]); U.poly(g,pts,'#C9D2DA',2.2);
    let u; if(st==='pos') u=.55*Math.cos(t*Math.PI*2*1.2)*Math.exp(-t*2.2); else if(st==='neu') u=Math.min(.55,t*3*.55); else u=Math.min(.98,.1+Math.pow(t,1.6)*1.6);
    U.dot(g,bx+u*R,sf(u)-7,7,col); },
  chip:S=>[[t2('After a nose-up gust','Etter et vindkast nese opp'),S.st==='pos'?L(t2('returns','går tilbake')):S.st==='neu'?L(t2('stays','blir')):L(t2('diverges','går bort')),S.st==='pos'?'g':S.st==='neg'?'r':'a']]},

 {k:'s-cm',t:t2('The Cm–α curve and the neutral point','Cm–α-kurven og nøytralpunktet'),
  d:t2('Plot the pitching moment coefficient Cm against the angle of attack. A <em>negative slope</em> means stable: more α gives a nose-down moment. Moving the CG aft makes the slope flatter; with the CG at the <em>neutral point</em> the slope is zero and the aircraft is neutrally stable. Behind it, the slope turns positive: unstable.',
       'Tegn momentkoeffisienten Cm mot angrepsvinkelen. En <em>negativ helning</em> betyr stabil: mer α gir et moment med nesa ned. Flyttes CG bakover, blir helningen slakere; med CG i <em>nøytralpunktet</em> er helningen null og flyet nøytralt stabilt. Bak det blir helningen positiv: ustabilt.'),
  fx:t2('dCm/dCL = (h − hn)   ·   stable when dCm/dα < 0, i.e. CG ahead of the neutral point','dCm/dCL = (h − hn)   ·   stabil når dCm/dα < 0, altså CG foran nøytralpunktet'),
  look:t2('The aircraft pivots on its CG. A gust lifts the nose 8°; then watch which way the moment acts. Move the CG on the scale below: ahead of the neutral point it comes back, at it it stays, behind it it pitches further up.','Flyet dreier om CG. Et vindkast løfter nesa 8°; se så hvilken vei momentet virker. Flytt CG på skalaen under: foran nøytralpunktet kommer det tilbake, i det blir det, bak det pitcher det videre opp.'),

  ctl:[{k:'cg',label:t2('CG position','CG-posisjon'),min:10,max:60,step:1,f:v=>nf(v)+' % MAC'}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, m=NP-S.cg, per=6, t=(X.tm%per);
    let th; if(t<.6) th=8*t/.6; else { const k=t-.6; th=m>2?8*Math.exp(-1.4*k)*Math.cos(2.4*k):m<-2?Math.min(30,8+4*(Math.exp(.55*k)-1)):8; }
    const ac=A.plane('main','a320'), pc0=FM(S.cg); A.pose(ac,0,ALT,0,0,0,0); const cgW=A.local(ac,pc0,0,0); A.pose(ac,-pc0,ALT,0,0,0,0);
    /* rotate about the CG: place the aircraft so the CG stays put */
    const r=Math.hypot(pc0,0), c=Math.cos(th*D2R), s2=Math.sin(th*D2R); A.pose(ac,-pc0*c,ALT-pc0*s2,0,th,0,0);
    A.camera(V3(ph?-2:-4,ALT+4,ph?120:96),V3(ph?-2:-4,ALT,0),30); A.draw(g,W,H);
    const q=A.P(V3(0,ALT,0)); if(q){ U.dot(g,q[0],q[1],6,'#0c1319',C.white,2.5); K.ann.tag(g,q,'CG',C.white,'cg',{dy:-20}); }
    const col=m>2?C.green:m<-2?C.red:C.amber;
    if(t<.6) U.pill(g,L(t2('gust: nose up 8°','vindkast: nese opp 8°')),W/2,H*.1,{al:'center',col:C.amber,size:12});
    else U.pill(g,L(m>2?t2('nose-down moment: back to trim','moment nese ned: tilbake til trim'):m<-2?t2('nose-up moment: pitches further up','moment nese opp: pitcher videre opp'):t2('no moment: stays nose-up','intet moment: blir med nesa oppe')),W/2,H*.1,{al:'center',col,size:12,fit:W});
    const r0=W*.12, r1=W*.88, R_=p=>r0+(r1-r0)*p/60, yb=H*.84; U.panel(g,r0-20,yb-40*U.fs,r1-r0+40,74*U.fs,{r:6});
    U.line(g,r0,yb,r1,yb,'#C9D2DA',2.5); for(let p=0;p<=60;p+=10){ U.line(g,R_(p),yb-4,R_(p),yb+4,'#C9D2DA',1); U.txt(g,p+'%',R_(p),yb+17,{al:'center',size:10,col:C.dim,mono:true}); }
    U.line(g,R_(NP),yb-16,R_(NP),yb+6,C.red,2.5); U.txt(g,L(t2('neutral point','nøytralpunkt')),R_(NP),yb-22,{al:'center',size:10.5,col:C.red,w:700});
    g.fillStyle=C.white; g.beginPath(); g.moveTo(R_(S.cg),yb-2); g.lineTo(R_(S.cg)-8,yb-16); g.lineTo(R_(S.cg)+8,yb-16); g.closePath(); g.fill(); U.txt(g,'CG '+nf(S.cg)+'%',R_(S.cg),yb-22,{al:'center',size:11,col:C.white,w:700}); },
  chip:S=>[['CG',nf(S.cg)+' % MAC'],[t2('Neutral point','Nøytralpunkt'),NP+' % MAC'],[t2('Static margin','Statisk margin'),nf(NP-S.cg)+' % MAC',S.cg<NP?'g':'r']]},

 {k:'s-margin',t:t2('Static margin and the CG limits','Statisk margin og CG-grensene'),
  d:t2('The distance from the CG forward to the neutral point is the <em>static margin</em>. A big margin (forward CG) gives a very stable aircraft with heavy stick forces, more trim drag and, at the <em>forward limit</em>, just enough elevator to rotate and flare. A small margin (aft CG) gives light forces, less trim drag and less fuel burn; the <em>aft limit</em> keeps a safe margin.',
       'Avstanden fra CG fram til nøytralpunktet er den <em>statiske marginen</em>. Stor margin (CG langt fram) gir et svært stabilt fly med tunge spakkrefter, mer trimmotstand og, ved <em>fremre grense</em>, akkurat nok høyderor til å rotere og flate ut. Liten margin (CG langt bak) gir lette krefter, mindre trimmotstand og lavere forbruk; <em>bakre grense</em> sikrer en trygg margin.'),
  fx:t2('Static margin = hn − h   ·   stick force per g falls as the CG moves aft','Statisk margin = hn − h   ·   spakkraft per g faller når CG flyttes bakover'),
  look:t2('The aircraft from above with the certified CG range painted on the wing root (green), the neutral point (red) and your CG. The bars show what moving the CG does.','Flyet ovenfra med det sertifiserte CG-området malt på vingeroten (grønt), nøytralpunktet (rødt) og ditt CG. Søylene viser hva det gjør å flytte CG.'),

  ctl:[{k:'cg',label:t2('CG position','CG-posisjon'),min:5,max:55,step:1,f:v=>nf(v)+' % MAC'}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,1.5,0,0);
    A.camera(V3(0,ALT+40,ph?110:82),V3(ph?0:6,ALT-2,0),34); A.draw(g,W,H);
    const P0=A.P(A.local(ac,FM(0),.3,0)), P1=A.P(A.local(ac,FM(60),.3,0));
    if(P0&&P1){ const X_=p=>P0[0]+(P1[0]-P0[0])*p/60, Y_=p=>P0[1]+(P1[1]-P0[1])*p/60;
      g.save(); g.strokeStyle='rgba(113,204,147,.9)'; g.lineWidth=7; g.beginPath(); g.moveTo(X_(FWD),Y_(FWD)); g.lineTo(X_(AFT),Y_(AFT)); g.stroke(); g.restore();
      U.dot(g,X_(NP),Y_(NP),6,C.red); U.dot(g,X_(S.cg),Y_(S.cg),7,'#0c1319',S.cg<FWD||S.cg>AFT?C.red:C.white,3);
      U.pill(g,'CG',X_(S.cg),Y_(S.cg)-22,{al:'center',col:C.white,size:11}); U.pill(g,L(t2('neutral point','nøytralpunkt')),X_(NP),Y_(NP)+22,{al:'center',col:C.red,size:10.5}); }
    const m=Math.max(-.2,(NP-S.cg)/(NP-5)), rows=[[t2('Stability','Stabilitet'),m,C.green],[t2('Stick force per g','Spakkraft per g'),Math.max(0,m),C.blue],[t2('Trim drag','Trimmotstand'),Math.max(.05,m*.9),C.amber]];
    const bx=ph?16:W*.1, bw=ph?W-32:W*.4, by=H*.66; U.panel(g,bx-12,by-34*U.fs,bw+24,H-by+20*U.fs,{r:8});
    U.txt(g,L(t2('static margin ','statisk margin '))+nf(NP-S.cg)+' % MAC'+(S.cg<FWD||S.cg>AFT?L(t2(' · outside the limits',' · utenfor grensene')):''),bx,by-14*U.fs,{size:12,col:S.cg<FWD||S.cg>AFT?C.red:C.white,w:700,mono:true});
    rows.forEach(([lab,v,c],i)=>bar(g,bx,by+14*U.fs+i*34*U.fs,bw,Math.max(0,v),1,v<=0?C.red:c,L(lab),'')); },
  chip:S=>[[t2('Static margin','Statisk margin'),nf(NP-S.cg)+' % MAC',S.cg<NP?'':'r'],[t2('Within limits','Innenfor grensene'),S.cg>=FWD&&S.cg<=AFT?L(t2('yes','ja')):L(t2('no','nei')),S.cg>=FWD&&S.cg<=AFT?'g':'r']]}
 ]};

/* =====================================================================================
   CHAPTER 2 · DYNAMIC AND LATERAL STABILITY  (081 04 03, 081 04 04)
   ===================================================================================== */
const ch2={k:'dyn',lo:'081 04',t:t2('Dynamic and lateral stability','Dynamisk stabilitet og sidestabilitet'),
 d:t2('What happens over time, the two pitch modes, and stability in yaw and roll.','Hva som skjer over tid, de to pitchmodusene, og stabilitet i giring og rulling.'),
 S:{dy:'pos',mode:'sp',ax:'dir',r:1},
 steps:[
 {k:'s-dynamic',t:t2('Dynamic stability','Dynamisk stabilitet'),
  d:t2('Dynamic stability is what happens <em>over time</em>. A statically stable aircraft swings back past its trim and oscillates. If the swings die out it is <em>dynamically stable</em> (damped); if they stay the same size it is neutral; if they grow it is <em>dynamically unstable</em>. Static stability is needed for dynamic stability, but it is not enough.',
       'Dynamisk stabilitet er hva som skjer <em>over tid</em>. Et statisk stabilt fly svinger tilbake forbi trim og pendler. Dør svingningene ut, er det <em>dynamisk stabilt</em> (dempet); holder de seg like store, er det nøytralt; vokser de, er det <em>dynamisk ustabilt</em>. Statisk stabilitet er nødvendig for dynamisk stabilitet, men ikke nok.'),
  fx:t2('Damped (positive) · undamped (neutral) · divergent (negative)','Dempet (positiv) · udempet (nøytral) · divergent (negativ)'),
  look:t2('The flight path after a disturbance, drawn as the aircraft flies it. All three start the same way; only the damping differs.','Flygebanen etter en forstyrrelse, tegnet mens flyet flyr den. Alle tre starter likt; bare dempingen er forskjellig.'),

  seg:[{k:'dy',label:t2('Dynamic stability','Dynamisk stabilitet'),items:STAB}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, z={pos:.18,neu:0,neg:-.07}[S.dy], col=S.dy==='pos'?C.green:S.dy==='neu'?C.amber:C.red;
    const per=10, k=(X.tm%per)/per, Lx=2400, Am=120, w=2*Math.PI*3.2;
    const yAt=f=>ALT+Math.max(-300,Math.min(300,Am*Math.exp(-z*w*f)*Math.sin(w*f)));
    const x=k*Lx, y=yAt(k), y2=yAt(Math.min(1,k+.002)), ang=Math.atan2(y2-y,Lx*.002)*R2D;
    const ac=A.plane('main','a320'); ac.userData.sc=4; A.pose(ac,x,y,0,ang,0,0);
    A.camera(V3(Lx/2,ALT+120,ph?2600:1900),V3(Lx/2,ALT,0),40); A.draw(g,W,H);
    const p0=A.P(V3(0,ALT,0)), p1=A.P(V3(Lx,ALT,0)); if(p0&&p1){ U.line(g,p0[0],p0[1],p1[0],p1[1],'rgba(255,255,255,.6)',1.2,[6,6]); U.txt(g,L(t2('trimmed path','trimmet bane')),p1[0],p1[1]-8,{al:'right',size:10.5,col:'#fff',halo:true}); }
    const pts=[]; for(let f=0;f<=k;f+=.004){ const q=A.P(V3(f*Lx,yAt(f),0)); if(q) pts.push(q); } U.poly(g,pts,col,3);
    U.pill(g,L(S.dy==='pos'?t2('each swing smaller: dynamically stable','hver svingning mindre: dynamisk stabil'):S.dy==='neu'?t2('swings stay the same: neutral','svingningene holder seg: nøytral'):t2('each swing bigger: dynamically unstable','hver svingning større: dynamisk ustabil')),W/2,H*.1,{al:'center',col,size:12,fit:W});
    U.txt(g,L(t2('aircraft drawn ×4','fly tegnet ×4')),W-12,H-12,{al:'right',size:10,col:'#0c1319'}); },
  chip:S=>[[t2('Oscillation','Svingning'),S.dy==='pos'?L(t2('dies out','dør ut')):S.dy==='neu'?L(t2('stays','holder seg')):L(t2('grows','vokser')),S.dy==='pos'?'g':S.dy==='neg'?'r':'a']]},

 {k:'s-modes',t:t2('Short period and phugoid','Kortperiode og fugoide'),
  d:t2('In pitch an aircraft has two natural motions. The <em>short period</em>: the angle of attack swings in a few seconds at almost constant speed, and dies out in one or two cycles. The <em>phugoid</em>: speed and height trade over about a minute at almost constant angle of attack, lightly damped but so slow the pilot corrects it without noticing.',
       'I pitch har et fly to naturlige bevegelser. <em>Kortperioden</em>: angrepsvinkelen svinger i løpet av noen sekunder ved nesten konstant fart, og dør ut etter én eller to svingninger. <em>Fugoiden</em>: fart og høyde byttes over omtrent ett minutt ved nesten konstant angrepsvinkel, svakt dempet, men så langsom at flygeren retter den uten å merke det.'),
  fx:t2('Short period: seconds, heavily damped, α changes · phugoid: about a minute, lightly damped, V and height change','Kortperiode: sekunder, sterkt dempet, α endres · fugoide: omtrent ett minutt, svakt dempet, V og høyde endres'),
  look:t2('Short period: close up, the nose bobs at almost constant speed and settles within a few seconds. Phugoid: from a distance, the aircraft climbs and slows, then dives and speeds up, once a minute or so.','Kortperiode: på nært hold vipper nesa ved nesten konstant fart og roer seg på noen sekunder. Fugoide: på avstand stiger flyet og mister fart, så dykker det og øker farten, omtrent én gang i minuttet.'),

  seg:[{k:'mode',label:t2('Mode','Modus'),items:[['sp',t2('Short period','Kortperiode')],['ph',t2('Phugoid','Fugoide')]]}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, sp=S.mode==='sp';
    const fa=sp?(t=>Math.exp(-1.2*t)*Math.cos(2.2*t)):(t=>.06*Math.cos(.075*t));
    if(sp){ const per=5, t=(X.tm%per)*.8, th=1.5+7*fa(t); const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,th,0,0);
      A.camera(V3(-6,ALT+3,ph?120:95),V3(-6,ALT,0),30); A.draw(g,W,H);
      U.pill(g,L(t2('the nose bobs and settles in a few seconds; speed and path barely change','nesa vipper og roer seg på noen sekunder; fart og bane endres lite')),W/2,H*.1,{al:'center',col:C.amber,size:12,fit:W});
      U.pill(g,'α '+nf(th,1)+'°',W/2,H-24,{al:'center',col:C.amber,size:13}); }
    else { const per=14, k=(X.tm%per)/per, Lx=9000, Am=260, w=2*Math.PI*1.2; const yA=f=>ALT+Am*Math.sin(w*f), x=k*Lx, y=yA(k), y2=yA(Math.min(1,k+.002)), ang=Math.atan2(y2-y,Lx*.002)*R2D;
      const ac=A.plane('main','a320'); ac.userData.sc=8; A.pose(ac,x,y,0,ang,0,0);
      A.camera(V3(Lx/2,ALT+300,ph?9000:7200),V3(Lx/2,ALT,0),40); A.draw(g,W,H);
      const pts=[]; for(let f=0;f<=1;f+=.01){ const q=A.P(V3(f*Lx,yA(f),0)); if(q) pts.push(q); } U.poly(g,pts,'rgba(113,204,147,.8)',2,[6,4]);
      const v=250-40*Math.sin(w*k); U.pill(g,L(t2('climbs and slows, dives and speeds up (about a minute per cycle)','stiger og mister fart, dykker og øker farten (omtrent ett minutt per svingning)')),W/2,H*.1,{al:'center',col:C.green,size:12,fit:W});
      tape(g,ph?W-64*U.fs:W-100*U.fs,H*.18,ph?52*U.fs:72*U.fs,H*.6,v,{span:50,title:'IAS'});
      U.txt(g,L(t2('heights ×8, aircraft ×8','høyder ×8, fly ×8')),W-12,H-12,{al:'right',size:10,col:'#0c1319'}); } },
  chip:S=>S.mode==='sp'?[[t2('Period','Periode'),'≈ 3 s'],[t2('Damping','Demping'),L(t2('heavy','sterk')),'g']]:[[t2('Period','Periode'),'≈ 80 s'],[t2('Damping','Demping'),L(t2('light','svak')),'a']]},

 {k:'s-latdir',t:t2('Directional and lateral stability','Retningsstabilitet og sidestabilitet'),
  d:t2('After a sideslip the <em>fin</em> meets the air at an angle and makes a side force that yaws the nose back into the relative wind: <em>directional</em> (weathercock) stability. At the same time the <em>dihedral effect</em> rolls the wings away from the slip: the lower wing meets the air at a higher angle of attack and lifts more. Sweepback and a high wing add to it; that is <em>lateral</em> stability.',
       'Etter en sideglidning møter <em>finnen</em> luften på skrå og lager en sidekraft som girer nesa tilbake mot den relative vinden: <em>retningsstabilitet</em> (værhanestabilitet). Samtidig ruller <em>V-formeffekten</em> vingene bort fra glidningen: den nedre vingen møter luften med større angrepsvinkel og løfter mer. Pilform og høy vinge øker den; det er <em>sidestabilitet</em>.'),
  fx:t2('Sideslip β → fin force yaws the nose into wind · sideslip β → dihedral effect rolls the wings level','Sideglidning β → finnekraft girer nesa mot vinden · sideglidning β → V-formeffekt ruller vingene vannrett'),
  look:t2('Directional: the aircraft from above in a sideslip, with the side force on the fin. Lateral: from behind, in a bank with the slip towards the low wing.','Retning: flyet ovenfra i en sideglidning, med sidekraften på finnen. Side: bakfra, i krengning med glidning mot den lave vingen.'),
  seg:[{k:'ax',label:t2('Show','Vis'),items:[['dir',t2('Directional (yaw)','Retning (giring)')],['lat',t2('Lateral (roll)','Side (rulling)')]]}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, per=6, t=(X.tm%per)/per;
    const ac=A.plane('main','a320');
    if(S.ax==='dir'){ const beta=15*Math.exp(-t*1.6)*Math.cos(t*4.5); A.pose(ac,0,ALT,0,1,0,beta);
      const fin=A.local(ac,-19,4,0); const e=Math.abs(beta)>1?A.vec('F',0x71CC93,fin,V3(0,0,beta>0?1:-1),Math.abs(beta)*1.6,.6):null;
      A.camera(V3(-20,ALT+150,1),V3(-4,ALT,0),36); A.draw(g,W,H);
      for(let i=-3;i<=3;i++){ const q0=A.P(V3(48,ALT,i*10)), q1=A.P(V3(34,ALT,i*10)); if(q0&&q1) U.arrow(g,q0[0],q0[1],q1[0],q1[1],'rgba(255,255,255,.75)',{lw:1.6,head:7}); }
      if(e) tag(e,L(t2('fin force','finnekraft')),C.green,{al:beta>0?'left':'right',dx:beta>0?8:-8,k:'fin'});
      const cq=A.P(V3(0,ALT,0)), nq=A.P(A.local(ac,26,0,0)), wq=A.P(V3(26,ALT,0)); if(cq&&nq&&wq){ K.ann.line(g,cq,wq,C.blue,L(t2('relative airflow','relativ luftstrøm')),'relwind',{w:2.4,dash:[6,4],dy:-14}); K.ann.angle(g,cq,Math.hypot(wq[0]-cq[0],wq[1]-cq[1])*.7,Math.atan2(nq[1]-cq[1],nq[0]-cq[0])*R2D,Math.atan2(wq[1]-cq[1],wq[0]-cq[0])*R2D,C.amber,'β','beta',{off:20}); }
      U.pill(g,'β '+nf(beta,1)+'° · '+L(t2('the fin yaws the nose back into the wind','finnen girer nesa tilbake mot vinden')),W/2,H-24,{al:'center',col:C.amber,size:12,fit:W}); }
    else { const phi=20*Math.exp(-t*2.2); A.pose(ac,0,ALT,0,2,phi,0);
      const pR=A.local(ac,-4,1,13), pL=A.local(ac,-4,1,-13), up=A.local(ac,0,1,0).sub(A.local(ac,0,0,0));
      const eR=A.vec('LR',0x71CC93,pR,up,phi>1?22:14,.5), eL2=A.vec('LL',0x4E8F66,pL,up,14,.4);
      A.camera(V3(-130,ALT+8,0),V3(0,ALT+4,0),30); A.draw(g,W,H);
      if(eR&&phi>1) tag(eR,L(t2('low wing: more lift','lav vinge: mer løft')),C.green,{dy:-12,k:'lift'});
      U.pill(g,'φ '+nf(phi,1)+'° · '+L(t2('the dihedral effect rolls the wings level','V-formeffekten ruller vingene vannrett')),W/2,H-24,{al:'center',col:C.amber,size:12,fit:W}); } },
  chip:S=>[[t2('Restored by','Rettes av'),S.ax==='dir'?L(t2('the fin','finnen')):L(t2('dihedral effect','V-formeffekt'))]]},

 {k:'s-dutch',t:t2('Dutch roll and spiral','Dutch roll og spiral'),
  d:t2('The balance between lateral and directional stability decides the lateral modes. <em>Strong dihedral effect against a small fin</em>: the aircraft rolls hard out of every slip and overshoots, yawing and rolling together a quarter cycle apart: <em>Dutch roll</em>. <em>A big fin against weak dihedral</em>: the nose follows every slip into the turn faster than the wings level, and the bank slowly grows: the <em>spiral</em>. Swept-wing jets need a <em>yaw damper</em>.',
       'Balansen mellom side- og retningsstabilitet bestemmer sidemodusene. <em>Sterk V-formeffekt mot en liten finne</em>: flyet ruller kraftig ut av hver glidning og skyter over, giring og rulling sammen med en kvart periodes forskyvning: <em>Dutch roll</em>. <em>Stor finne mot svak V-formeffekt</em>: nesa følger hver glidning inn i svingen raskere enn vingene rettes opp, og krengningen vokser sakte: <em>spiralen</em>. Jetfly med pilvinger trenger en <em>girdemper</em>.'),
  fx:t2('Lateral ≫ directional → Dutch roll · directional ≫ lateral → spiral instability','Side ≫ retning → Dutch roll · retning ≫ side → spiralinstabilitet'),
  look:t2('The aircraft after a disturbance, from behind and to the side. The amber line is the right wingtip’s track: loops mean yaw and roll are swinging together (Dutch roll); a line that keeps falling away is the spiral.','Flyet etter en forstyrrelse, bakfra og fra siden. Den gule linjen er sporet til høyre vingetupp: løkker betyr at giring og rulling svinger sammen (Dutch roll); en linje som stadig faller unna er spiralen.'),


  ctl:[{k:'r',label:t2('Lateral ÷ directional stability','Side- ÷ retningsstabilitet'),min:.3,max:2.5,step:.05,f:v=>nf(v,2)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, r=S.r, per=24, t=(X.tm%per)*1.6;
    const zeta=Math.max(-.02,.22-.16*(r-.3)), w=1.4, lam=.06*(1-r)/(.7);
    const bank=t=>8*Math.exp(-zeta*w*t)*Math.cos(w*t)*Math.min(1,r)+(lam>0?Math.min(40,2*(Math.exp(lam*t)-1)):0);
    const yaw=t=>8/Math.max(.6,r)*Math.exp(-zeta*w*t)*Math.cos(w*t-Math.PI/2)*.6;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,2,bank(t),yaw(t)*1.5);
    A.camera(V3(-120,ALT+40,-55),V3(0,ALT,0),32); A.draw(g,W,H);
    /* the wingtip's track over the last seconds, as seen from here */
    const pts=[]; for(let k=Math.max(0,t-6);k<=t;k+=.05){ A.pose(ac,0,ALT,0,2,bank(k),yaw(k)*1.5); const q=A.P(A.local(ac,-8,1.5,17.5)); if(q) pts.push(q); } A.pose(ac,0,ALT,0,2,bank(t),yaw(t)*1.5);
    U.poly(g,pts,'rgba(240,180,64,.85)',2.4);
    U.panel(g,10,10+34*U.fs,ph?W-20:W*.32,46*U.fs,{r:6}); U.txt(g,L(t2('bank ','krengning '))+nf(bank(t),1)+'°',20,30+34*U.fs,{size:12,col:C.amber,mono:true,w:700}); U.txt(g,L(t2('yaw ','giring '))+nf(yaw(t),1)+'°',20,48+34*U.fs,{size:12,col:C.cyan,mono:true,w:700});
    const lab=r>1.4?t2('Dutch roll: yaw and roll swing together; the tip traces loops','Dutch roll: giring og rulling svinger sammen; tuppen tegner løkker'):r<.75?t2('spiral: the bank slowly grows','spiral: krengningen vokser sakte'):t2('balanced: both die out','balansert: begge dør ut');
    U.pill(g,L(lab),W/2,H-24,{al:'center',col:r>1.4||r<.75?C.red:C.green,size:12,fit:W}); },
  chip:S=>[[t2('Dutch roll','Dutch roll'),S.r>1.4?L(t2('pronounced','tydelig')):L(t2('well damped','godt dempet')),S.r>1.4?'r':'g'],[t2('Spiral','Spiral'),S.r<.75?L(t2('unstable','ustabil')):L(t2('stable or neutral','stabil eller nøytral')),S.r<.75?'r':'g']]}
 ]};

/* =====================================================================================
   CHAPTER 3 · CONTROL  (081 05)
   ===================================================================================== */
const AIL=[['plain',t2('Plain','Vanlig')],['diff',t2('Differential','Differensiell')],['frise',t2('Frise','Frise')],['spl',t2('Roll spoilers','Rullespoilere')]];
const ch3={k:'ctrl',lo:'081 05',t:t2('Control','Styring'),
 d:t2('Adverse yaw and its cures, and how tabs hold or lighten a control.','Ugunstig giring og kurene for den, og hvordan klaffer holder eller letter et ror.'),
 S:{ail:'plain',tab:8,tt:'trim'},
 steps:[
 {k:'s-adverse',t:t2('Adverse yaw','Ugunstig giring'),
  d:t2('Roll right: the left aileron goes down and the right one up. The down-going aileron raises the angle of attack on its wing, so that wing makes more lift <em>and more induced drag</em>. The extra drag yaws the nose <em>away</em> from the turn: adverse yaw. Rudder in the direction of the turn cures it; designers reduce it with differential or Frise ailerons, or roll with spoilers instead.',
       'Rull mot høyre: venstre balanseror går ned og høyre opp. Roret som går ned øker angrepsvinkelen på sin vinge, så den vingen gir mer løft <em>og mer indusert motstand</em>. Den ekstra motstanden girer nesa <em>bort</em> fra svingen: ugunstig giring. Sideror i svingretningen kurerer det; konstruktørene reduserer det med differensielle eller Frise-balanseror, eller ruller med spoilere i stedet.'),
  fx:t2('Down aileron → more lift and more drag → nose yaws away from the roll','Ror ned → mer løft og mer motstand → nesa girer bort fra rullingen'),
  look:t2('From above and behind, rolling right. The red arrows are the drag on each wingtip; the unequal drag yaws the nose. Change the aileron design and watch the yaw.','Ovenfra og bakfra, ruller mot høyre. De røde pilene er motstanden på hver vingetupp; ulik motstand girer nesa. Endre balanserortypen og se giringen.'),

  seg:[{k:'ail',label:t2('Aileron design','Balanserortype'),items:AIL}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph;
    const dd={plain:[1,.35],diff:[.6,.55],frise:[.55,.65],spl:[.15,.9]}[S.ail], yawv=dd[0]-dd[1], yaw=yawv*10*seg(a,.3,1);
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,1,6,yaw);
    const tl=A.local(ac,-6,1,-16), tr=A.local(ac,-6,1,16), back=A.local(ac,-1,0,0).sub(A.local(ac,0,0,0));
    const e1=A.vec('dl',0xEC5A47,tl,back,dd[0]*18*seg(a,0,.5),.6), e2=A.vec('dr',0xEC5A47,tr,back,dd[1]*18*seg(a,0,.5),.6);
    A.camera(V3(-95,ALT+110,0),V3(-5,ALT,0),36); A.draw(g,W,H);
    tag(tl,L(t2('left aileron down: more lift, more drag','venstre ror ned: mer løft, mer motstand')),C.green,{dy:-20});
    tag(tr,S.ail==='spl'?L(t2('right spoiler up: drag','høyre spoiler opp: motstand')):L(t2('right aileron up','høyre ror opp')),C.blue,{dy:-20});
    const col=yawv>0.05?C.red:yawv<-0.05?C.green:C.amber;
    U.pill(g,yawv>0.05?L(t2('rolling right, but the nose yaws LEFT: adverse yaw','ruller mot høyre, men nesa girer mot VENSTRE: ugunstig giring')):yawv<-0.05?L(t2('nose yaws with the turn','nesa girer med svingen')):L(t2('almost no yaw','nesten ingen giring')),W/2,H-24,{al:'center',col,size:12,fit:W}); },
  chip:S=>{ const dd={plain:[1,.35],diff:[.6,.55],frise:[.55,.65],spl:[.15,.9]}[S.ail], y=dd[0]-dd[1]; return [[t2('Yaw','Giring'),y>.05?L(t2('adverse','ugunstig')):y<-.05?L(t2('proverse','gunstig')):L(t2('small','liten')),y>.05?'r':'g']]; }},

 {k:'s-tabs',t:t2('Trim and other tabs','Trimklaff og andre klaffer'),
  d:t2('A tab is a small surface on the trailing edge of a control. Moved one way, the air pushes it and swings the control the <em>other</em> way. A <em>trim tab</em> is set by the pilot to hold the control with zero stick force. A <em>balance tab</em> moves against the control by itself to lighten it; an <em>anti-balance tab</em> moves with it to make it heavier; a <em>servo tab</em> is moved by the pilot and flies the control.',
       'En klaff (tab) er en liten flate på bakkanten av et ror. Beveges den én vei, skyver luften på den og svinger roret den <em>andre</em> veien. En <em>trimklaff</em> settes av flygeren for å holde roret med null spakkraft. En <em>balanseklaff</em> beveger seg av seg selv mot roret for å gjøre det lettere; en <em>anti-balanseklaff</em> beveger seg med roret for å gjøre det tyngre; en <em>servoklaff</em> beveges av flygeren og flyr roret.'),
  fx:t2('Tab up → elevator down → nose down · trim tab: zero hinge moment at the chosen elevator angle','Klaff opp → høyderor ned → nesa ned · trimklaff: null hengselmoment ved valgt høyderorsvinkel'),
  look:t2('The tailplane in section with the elevator and its tab. The air force on the tab (cyan) swings the elevator round its hinge.','Haleflaten i snitt med høyderoret og klaffen. Luftkraften på klaffen (cyan) svinger høyderoret om hengslet.'),
  seg:[{k:'tt',label:t2('Tab','Klaff'),items:[['trim',t2('Trim','Trim')],['bal',t2('Balance','Balanse')],['anti',t2('Anti-balance','Anti-balanse')],['servo',t2('Servo','Servo')]]}],
  ctl:[{k:'tab',label:t2('Tab or stick input','Klaff- eller spakutslag'),min:-15,max:15,step:1,f:v=>(v>0?'+':'')+nf(v)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, cx=W*.3, cy=H*.5, c=Math.min(W*.3,H*.5);
    let el, tb; const u=S.tab;
    if(S.tt==='trim'||S.tt==='servo'){ tb=u; el=-u*.9; } else if(S.tt==='bal'){ el=u; tb=-u*.8; } else { el=u; tb=u*.6; }
    for(let i=0;i<4;i++) U.arrow(g,W*.03,cy-H*.15+i*H*.1,W*.1,cy-H*.15+i*H*.1,'rgba(127,198,238,.45)',{lw:1.5,head:7});
    /* tailplane section */
    g.save(); g.fillStyle='#C9D3DA'; g.beginPath(); g.ellipse(cx,cy,c*.5,c*.08,0,0,7); g.fill(); g.restore();
    const hx=cx+c*.5, ea=el*D2R, ex=hx+Math.cos(ea)*c*.45, ey=cy+Math.sin(ea)*c*.45;
    g.save(); g.strokeStyle='#C9D3DA'; g.lineWidth=c*.09; g.lineCap='round'; g.beginPath(); g.moveTo(hx,cy); g.lineTo(ex,ey); g.stroke(); g.restore();
    const ta=(el+tb)*D2R, tx=ex+Math.cos(ta)*c*.16, ty=ey+Math.sin(ta)*c*.16;
    g.save(); g.strokeStyle=C.amber; g.lineWidth=c*.045; g.lineCap='round'; g.beginPath(); g.moveTo(ex,ey); g.lineTo(tx,ty); g.stroke(); g.restore();
    U.dot(g,hx,cy,4,'#0c1319',C.white,1.5); U.txt(g,L(t2('hinge','hengsel')),hx,cy-c*.14,{al:'center',size:10.5,col:C.dim});
    if(Math.abs(tb)>.5){ const fx=(ex+tx)/2, fy=(ey+ty)/2, dir=tb>0?-1:1; vec(g,fx,fy,dir>0?90:-90,Math.abs(tb)*2.4*seg(a,0,.6),C.cyan,L(t2('air on tab','luft på klaff')),{lw:2.5,size:11}); }
    U.txt(g,L(t2('elevator ','høyderor '))+(el>0?L(t2('down ','ned ')):el<0?L(t2('up ','opp ')):'')+nf(Math.abs(el))+'°',W*.62,H*.3,{col:C.ink,size:13,w:700});
    U.txt(g,L(t2('tab ','klaff '))+(tb>0?L(t2('down ','ned ')):tb<0?L(t2('up ','opp ')):'')+nf(Math.abs(tb))+'°',W*.62,H*.3+22*U.fs,{col:C.amber,size:13,w:700});
    const what={trim:t2('Holds the elevator with no stick force.','Holder høyderoret uten spakkraft.'),bal:t2('Moves against the elevator: lighter stick.','Beveger seg mot høyderoret: lettere spak.'),anti:t2('Moves with the elevator: heavier stick.','Beveger seg med høyderoret: tyngre spak.'),servo:t2('The pilot moves only the tab; the tab flies the elevator.','Flygeren beveger bare klaffen; klaffen flyr høyderoret.')}[S.tt];
    U.txt(g,L(what),W*.62,H*.3+48*U.fs,{col:C.dim,size:11.5,w:500}); },
  chip:S=>[[t2('Tab type','Klafftype'),L({trim:t2('trim','trim'),bal:t2('balance','balanse'),anti:t2('anti-balance','anti-balanse'),servo:t2('servo','servo')}[S.tt])]]}
 ]};

/* =====================================================================================
   CHAPTER 4 · LIMITATIONS: LOAD FACTOR  (081 06)
   ===================================================================================== */
const VC=320, VD=370, NMAX=2.5, NMIN=-1;
const ch4={k:'vn',lo:'081 06',t:t2('Load factor and the V-n diagram','Lastfaktor og V-n-diagrammet'),
 d:t2('The flight envelope in speed and g, the manoeuvring speed, and gusts.','Flykonvolutten i fart og g, manøvreringsfarten og vindkast.'),
 S:{v:250,n:1,m:64000,u:50},
 steps:[
 {k:'s-vn',t:t2('The manoeuvre envelope','Manøverkonvolutten'),
  d:t2('The V-n diagram shows every combination of speed and load factor the aircraft may fly. On the left the <em>stall curves</em>: at low speed the wing cannot make more g before it stalls (n = (V/VS)²). Across the top and bottom the <em>limit load factors</em>: +2.5 g and −1 g for a transport aircraft. On the right the design diving speed <em>VD</em>. Where the stall curve meets +2.5 g is the <em>manoeuvring speed VA</em>.',
       'V-n-diagrammet viser alle kombinasjoner av fart og lastfaktor flyet kan fly. Til venstre <em>stallkurvene</em>: ved lav fart kan ikke vingen lage mer g før den staller (n = (V/VS)²). Øverst og nederst <em>grenselastfaktorene</em>: +2,5 g og −1 g for et transportfly. Til høyre konstruksjonsdykkfarten <em>VD</em>. Der stallkurven møter +2,5 g, ligger <em>manøvreringsfarten VA</em>.'),
  fx:t2('n = (V ÷ VS)² on the stall line   ·   VA = VS × √2.5   ·   transport: +2.5 / −1 g (flaps up)','n = (V ÷ VS)² på stallinjen   ·   VA = VS × √2,5   ·   transport: +2,5 / −1 g (klaffer inne)'),
  look:t2('The envelope for your mass. Move the dot with speed and g: green inside, amber where the wing stalls first, red where the structure is overloaded.','Konvolutten for valgt masse. Flytt prikken med fart og g: grønt innenfor, gult der vingen staller først, rødt der strukturen overbelastes.'),
  ctl:[{k:'v',label:t2('Speed (EAS)','Fart (EAS)'),min:100,max:400,step:5,f:v=>fmtKt(v)},{k:'n',label:t2('Load factor','Lastfaktor'),min:-1.5,max:3.5,step:.1,f:v=>nf(v,1)+' g'},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, b=box(W,H,X); const ch=chart(g,b.x,b.y,b.w,b.h,{x0:0,x1:420,y0:-1.8,y1:3.5,xs:100,ys:1,yf:v=>nf(v)+' g',xt:L(t2('speed, kt EAS','fart, kt EAS')),yt:'n'});
    const vs=kt(Vs(S.m)), vsn=vs*1.25, va=vs*Math.sqrt(NMAX), vneg=vsn*Math.sqrt(-NMIN);
    U.line(g,ch.x,ch.Y(0),ch.x+ch.w,ch.Y(0),'rgba(255,255,255,.3)',1); U.line(g,ch.x,ch.Y(1),ch.x+ch.w,ch.Y(1),'rgba(255,255,255,.12)',1,[3,4]);
    const env=[]; for(let v=0;v<=va;v+=2) env.push([ch.X(v),ch.Y((v/vs)**2)]); env.push([ch.X(va),ch.Y(NMAX)],[ch.X(VD),ch.Y(NMAX)],[ch.X(VD),ch.Y(0)],[ch.X(VC),ch.Y(NMIN)],[ch.X(vneg),ch.Y(NMIN)]); for(let v=vneg;v>=0;v-=2) env.push([ch.X(v),ch.Y(-((v/vsn)**2))]);
    g.save(); g.globalAlpha=seg(a,0,.6); U.poly(g,env,C.green,2.6,null,false,'rgba(113,204,147,.08)'); g.restore();
    U.line(g,ch.X(vs),ch.Y(1),ch.X(vs),ch.Y(0),'rgba(113,204,147,.4)',1,[3,3]); U.txt(g,'VS',ch.X(vs),ch.Y(0)+14,{al:'center',size:10,col:C.green,mono:true});
    curve(g,ch,v=>(v/vs)**2,va,420,'rgba(236,90,71,.35)',1.5,{dash:[4,4]});
    mark(g,ch,va,C.amber,'VA '+nf(va),{top:12}); mark(g,ch,VC,C.dim,'VC',{top:ch.h-14}); mark(g,ch,VD,C.red,'VD',{top:ch.h-14});
    U.txt(g,'+2.5 g',ch.x+ch.w-6,ch.Y(NMAX)-6,{al:'right',col:C.green,size:11,mono:true}); U.txt(g,'−1 g',ch.x+ch.w-6,ch.Y(NMIN)+15,{al:'right',col:C.green,size:11,mono:true});
    const nst=S.n>=0?(S.v/vs)**2:-((S.v/vsn)**2), stall=S.n>=0?S.n>nst:S.n<nst, over=S.n>NMAX||S.n<NMIN||S.v>VD;
    const col=over?C.red:stall?C.amber:C.green; U.dot(g,ch.X(S.v),ch.Y(S.n),7,C.white,col,3);
    U.pill(g,over?L(t2('structure overloaded','strukturen overbelastet')):stall?L(t2('the wing stalls first','vingen staller først')):L(t2('inside the envelope','innenfor konvolutten')),ch.X(Math.min(S.v,370)),ch.Y(S.n)-22,{al:'center',col,size:11.5,fit:W}); },
  chip:S=>{ const vs=kt(Vs(S.m)); return [['VS 1 g',fmtKt(vs)],['VA',fmtKt(vs*Math.sqrt(NMAX))],[t2('Max g at this speed','Maks g ved denne farten'),nf(Math.min(NMAX,(S.v/vs)**2),2)+' g']]; }},

 {k:'s-gust',t:t2('Gust loads and the turbulence speed','Vindkastlaster og turbulensfarten'),
  d:t2('A vertical gust changes the angle of attack in an instant, and the load factor jumps. The jump grows with <em>speed</em> and with the gust, and falls with <em>wing loading</em>: a heavy aircraft feels the same gust less. Flying slower in turbulence keeps the jump small, but not so slow that the gust stalls the wing: that is the <em>turbulence speed</em>.',
       'Et vertikalt vindkast endrer angrepsvinkelen på et øyeblikk, og lastfaktoren hopper. Hoppet øker med <em>farten</em> og med vindkastet, og minker med <em>vingebelastningen</em>: et tungt fly kjenner samme vindkast mindre. Å fly langsommere i turbulens holder hoppet lite, men ikke så langsomt at vindkastet staller vingen: det er <em>turbulensfarten</em>.'),
  fx:t2('Δn ≈ ρ0 · V · U · a ÷ (2 W/S)   ·   faster or lighter → bigger jump','Δn ≈ ρ0 · V · U · a ÷ (2 W/S)   ·   fortere eller lettere → større hopp'),
  look:t2('The aircraft flies through a vertical gust and the g-meter jumps. Fly faster, make the aircraft lighter or the gust stronger and the jump grows. Too slow and the same gust would stall the wing instead.','Flyet flyr gjennom et vertikalt vindkast, og g-måleren hopper. Fly fortere, gjør flyet lettere eller vindkastet sterkere, og hoppet vokser. For sakte, og det samme vindkastet ville stallet vingen i stedet.'),

  ctl:[{k:'v',label:t2('Speed (EAS)','Fart (EAS)'),min:150,max:370,step:5,f:v=>fmtKt(v)},{k:'u',label:t2('Vertical gust','Vertikalt vindkast'),min:10,max:66,step:2,f:v=>nf(v)+' ft/s'},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, vs=kt(Vs(S.m)), ws=S.m*G0/M.S, dn=0.8*1.225*ms(S.v)*(S.u*0.3048)*(M.a*R2D)/(2*ws);
    const per=5, k=(X.tm%per)/per, gx=260-k*520, sm=Math.max(0,1-Math.abs(gx)/45), n=1+dn*sm;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT+sm*3,0,2+sm*2,0,0);
    A.camera(V3(-30,ALT+10,ph?150:120),V3(ph?-10:20,ALT,0),32); A.draw(g,W,H);
    for(let i=0;i<5;i++) for(let j=0;j<4;j++){ const yy=ALT-30+((X.tm*25+j*18)%72), xx=gx-36+i*18; const q0=A.P(V3(xx,yy,-20)), q1=A.P(V3(xx,yy+10,-20)); if(q0&&q1) U.arrow(g,q0[0],q0[1],q1[0],q1[1],'rgba(127,198,238,.85)',{lw:1.8,head:7}); }
    const gq=A.P(V3(gx,ALT+44,-20)); if(gq) U.pill(g,L(t2('up-gust ','oppvindkast '))+nf(S.u)+' ft/s',gq[0],gq[1],{al:'center',col:C.blue,size:11,fit:W});
    const mx=ph?W-60*U.fs:W-110*U.fs, my=H*.5, R=ph?44*U.fs:Math.min(W*.08,H*.18); U.panel(g,mx-R-14,my-R-14,2*R+28,2*R+50,{r:10});
    g.save(); g.lineWidth=8; const ang=v=>Math.PI*(.75+1.5*(v+1)/4.5); g.strokeStyle='rgba(255,255,255,.12)'; g.beginPath(); g.arc(mx,my,R,ang(-1),ang(3.5)); g.stroke(); g.strokeStyle=C.red; g.beginPath(); g.arc(mx,my,R,ang(2.5),ang(3.5)); g.stroke(); g.restore();
    for(let v=-1;v<=3;v++){ const an=ang(v); U.txt(g,String(v),mx+Math.cos(an)*(R-18),my+Math.sin(an)*(R-18)+4,{al:'center',size:10,mono:true,col:C.dim}); }
    const an=ang(Math.min(3.5,n)); U.line(g,mx,my,mx+Math.cos(an)*(R-6),my+Math.sin(an)*(R-6),n>2.5?C.red:C.white,3); U.dot(g,mx,my,4,C.white);
    U.txt(g,nf(n,2)+' g',mx,my+R*.55,{al:'center',size:14,mono:true,w:700,col:n>2.5?C.red:C.white}); U.txt(g,L(t2('peak ','topp '))+nf(1+dn,2)+' g',mx,my+R+24,{al:'center',size:10.5,mono:true,col:C.amber});
    const stall=(S.v/vs)**2<1+dn, over=1+dn>2.5;
    U.pill(g,stall?L(t2('too slow: the gust would stall the wing','for sakte: vindkastet ville stalle vingen')):over?L(t2('too fast: the gust would overload the structure','for fort: vindkastet ville overbelaste strukturen')):L(t2('inside the limits','innenfor grensene')),W*.42,H-24,{al:'center',col:stall||over?C.red:C.green,size:12,fit:W}); },
  chip:S=>{ const ws=S.m*G0/M.S, dn=0.8*1.225*ms(S.v)*(S.u*0.3048)*(M.a*R2D)/(2*ws); return [[t2('Gust jump','Vindkasthopp'),'±'+nf(dn,2)+' g'],[t2('Wing loading','Vingebelastning'),nf(ws/G0)+' kg/m²']]; }}
 ]};

const spec={
 kmap:{static:['pitch','s-static'],dyn:['dyn','s-dynamic'],cg:['pitch','s-moment',null,'cg'],mac:['pitch','s-moment',null,'cg'],tail:['pitch','s-moment',null,'tail'],np:['pitch','s-cm',null,'cg'],fwd:['pitch','s-margin',{cg:15}],aft:['pitch','s-margin',{cg:40}],env:['pitch','s-margin'],latdir:['dyn','s-latdir',null,'fin'],dutch:['dyn','s-dutch',{r:2}],spiral:['dyn','s-dutch',{r:.4}],vn:['vn','s-vn'],gust:['vn','s-gust'],advyaw:['ctrl','s-adverse',null,'drag'],aerobal:['ctrl','s-tabs',{tt:'bal'}],tabs:['ctrl','s-tabs',{tt:'trim'}]},
 model:t2('Four chapters in EASA 081 order: stability in pitch, dynamic and lateral stability, control and the load-factor limits. Each step shows one principle.','Fire kapitler i EASA 081-rekkefølge: stabilitet i pitch, dynamisk stabilitet og sidestabilitet, styring og lastfaktorgrensene. Hvert steg viser ett prinsipp.'),
 theory:{
  's-moment':{more:[t2('Because the tail usually pushes down, it adds to the load the wing must carry. This trim drag is smallest with an aft CG, which is why airlines load towards the aft limit and some aircraft move fuel to a tail tank in cruise.','Fordi halen som regel presser ned, legger den til lasten vingen må bære. Denne trimmotstanden er minst med CG langt bak, og derfor laster flyselskapene mot bakre grense, og noen fly flytter drivstoff til en haletank i marsj.')],tip:t2('Forward CG: more tail down-force, more wing lift, higher stall speed, more drag.','CG fram: mer nedoverkraft fra halen, mer vingeløft, høyere stallfart, mer motstand.')},
  's-static':{more:[t2('Static stability says nothing about what happens afterwards, only which way the first moment acts. An aircraft with positive static stability can still oscillate for a long time; that is dynamic stability, the next chapter.','Statisk stabilitet sier ingenting om hva som skjer etterpå, bare hvilken vei det første momentet virker. Et fly med positiv statisk stabilitet kan likevel svinge lenge; det er dynamisk stabilitet, neste kapittel.')],tip:t2('Positive static stability: tends to return. Neutral: stays. Negative: diverges.','Positiv statisk stabilitet: vil tilbake. Nøytral: blir. Negativ: går bort.')},
  's-cm':{more:[t2('The neutral point is the aerodynamic centre of the whole aircraft: the point about which the pitching moment does not change with angle of attack. The tailplane moves it well aft of the wing’s own aerodynamic centre.','Nøytralpunktet er det aerodynamiske senteret for hele flyet: punktet der momentet ikke endrer seg med angrepsvinkelen. Haleflaten flytter det godt bak vingens eget aerodynamiske senter.')],tip:t2('Stable: dCm/dα negative. CG at the neutral point: neutral. CG behind it: unstable.','Stabil: dCm/dα negativ. CG i nøytralpunktet: nøytral. CG bak det: ustabil.')},
  's-margin':{more:[t2('Stick force per g is the pull needed for each extra g. It falls as the CG moves aft and reaches zero at the manoeuvre point. The aft CG limit keeps a minimum stick force per g so the pilot cannot overstress the aircraft with a light pull.','Spakkraft per g er trekket som trengs for hver ekstra g. Den faller når CG flyttes bakover og blir null i manøverpunktet. Bakre CG-grense sikrer en minste spakkraft per g, så flygeren ikke kan overbelaste flyet med et lett trekk.')],tip:t2('Forward limit: set by elevator authority (rotation and flare). Aft limit: set by stability and stick force per g.','Fremre grense: settes av høyderorets evne (rotasjon og utflating). Bakre grense: settes av stabilitet og spakkraft per g.')},
  's-dynamic':{tip:t2('A dynamically stable aircraft is always statically stable; a statically stable one is not always dynamically stable.','Et dynamisk stabilt fly er alltid statisk stabilt; et statisk stabilt fly er ikke alltid dynamisk stabilt.')},
  's-modes':{more:[t2('The short period is so fast that a pilot trying to stop it with the elevator can end up in phase with it: pilot-induced oscillation. The best action is to hold the controls still and let the damping work.','Kortperioden er så rask at en flyger som prøver å stoppe den med høyderoret, kan havne i takt med den: flygerindusert svingning (PIO). Det beste er å holde rorene i ro og la dempingen virke.')],tip:t2('Phugoid: speed and height swap at nearly constant α, period of about a minute.','Fugoide: fart og høyde byttes ved nesten konstant α, periode på omtrent ett minutt.')},
  's-latdir':{more:[t2('Dihedral, sweepback, a high wing and a high fin all add to the dihedral effect. Anhedral and a low wing reduce it. Large swept-wing jets often have anhedral to stop the sweep giving too much dihedral effect.','V-form, pilform, høy vinge og høy finne øker alle V-formeffekten. Negativ V-form og lav vinge reduserer den. Store jetfly med pilvinger har ofte negativ V-form for at pilformen ikke skal gi for mye V-formeffekt.')],tip:t2('Directional stability: the fin, about the normal axis. Lateral stability: dihedral effect, about the longitudinal axis.','Retningsstabilitet: finnen, om høyaksen. Sidestabilitet: V-formeffekt, om lengdeaksen.')},
  's-dutch':{more:[t2('Dutch roll gets worse at high altitude and low speed, where the damping is weakest. Without the yaw damper, damp it with small aileron inputs against the roll; rudder inputs out of phase can make it worse.','Dutch roll blir verre i stor høyde og lav fart, der dempingen er svakest. Uten girdemper demper du den med små balanserorsutslag mot rullingen; sideror i feil takt kan gjøre den verre.')],tip:t2('Large lateral against small directional stability → Dutch roll. The reverse → spiral instability.','Stor side- mot liten retningsstabilitet → Dutch roll. Omvendt → spiralinstabilitet.')},
  's-adverse':{tip:t2('Differential ailerons: the up aileron moves further. Frise ailerons: the up aileron’s nose dips into the airflow and adds drag on that side.','Differensielle balanseror: roret som går opp, går lenger. Frise-balanseror: nesa på roret som går opp, stikker ned i luftstrømmen og gir motstand på den siden.')},
  's-tabs':{tip:t2('A tab always moves opposite to the control surface it drives, except an anti-balance tab.','En klaff beveger seg alltid motsatt av roret den driver, unntatt en anti-balanseklaff.')},
  's-vn':{more:[t2('Below VA a full, abrupt elevator input stalls the wing before the limit load is reached, so the structure is protected. Above VA it is not. VA falls with mass, because a lighter aircraft stalls at a lower speed. With flaps down the positive limit is usually +2 g.','Under VA staller vingen ved fullt, brått høyderorsutslag før grenselasten nås, så strukturen er beskyttet. Over VA er den ikke det. VA faller med massen, fordi et lettere fly staller ved lavere fart. Med klaffer ute er positiv grense vanligvis +2 g.')],tip:t2('Limit load: may be reached without permanent deformation. Ultimate load = 1.5 × limit load.','Grenselast: kan nås uten varig deformasjon. Bruddlast = 1,5 × grenselast.')},
  's-gust':{more:[t2('The certification gusts are given as equivalent gust velocities (for example 66 ft/s at VB, 50 ft/s at VC, 25 ft/s at VD at low level). The turbulence speed VRA (or VB) is chosen between the speed where a gust would stall the wing and the speed where it would overload the structure.','Sertifiseringsvindkastene oppgis som ekvivalente vindkasthastigheter (for eksempel 66 ft/s ved VB, 50 ft/s ved VC, 25 ft/s ved VD i lav høyde). Turbulensfarten VRA (eller VB) velges mellom farten der et vindkast ville stalle vingen og farten der det ville overbelaste strukturen.')],tip:t2('A lighter aircraft and a higher speed both give a bigger load-factor change in the same gust.','Et lettere fly og høyere fart gir begge større lastfaktorendring i samme vindkast.')}
 }};

K.reg('stability',[ch1,ch2,ch3,ch4],spec);
})();
