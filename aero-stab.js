/* NORDAP – aero-stab.js: "Step by step" for Stability, controls and load factor (EASA 081 04 Stability, 081 05 Control, 081 06 Limitations).
   Four chapters in syllabus order: static stability in pitch, dynamic and lateral stability, control, load factor.
   Numbers from aerokit.js (one typical twin jet); stability derivatives are teaching values. Not for operational use. */
(function(){
'use strict';
const K=window.AEROKIT; if(!K) return;
const {U,C,D2R,R2D,G0,L,nf,t2,M,kt,ms,Vs,bg,jetSide,jetRear,jetTop,chart,curve,vec,note,arc,mark,fmtKt}=K;
const seg=U.seg;
const tn=m=>nf(m/1000,1)+' t';
const box=(W,H,X,o)=>{ o=o||{}; const l=(X.ph?44:58)*U.fs, r=(o.r||18), t=(o.t||66)*U.fs, b=(X.ph?40:44)*U.fs; const x0=o.x!=null?o.x:l, w0=(o.w!=null?o.w:W-l-r); return {x:x0,y:t,w:w0,h:(o.h!=null?o.h:H-t-b)}; };
const NP=48;        /* neutral point, stick fixed, % MAC */
const FWD=15, AFT=40;
const STAB=[['pos',t2('Positive','Positiv')],['neu',t2('Neutral','Nøytral')],['neg',t2('Negative','Negativ')]];

/* a simple time-history plot: f(t) for t in [0,T] */
function hist(g,ch,f,T,col,lw,a,n){ curve(g,ch,f,0,T,col,lw||2.4,{a,n:n||240,clip:true}); }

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
  look:t2('The CG (white), the wing’s lift (green) behind it and the tail force (blue) far aft. A forward CG needs more tail down-force; an aft CG needs less.','CG (hvit), vingeløftet (grønt) bak det og halekraften (blå) langt bak. Et CG langt fram krever mer nedoverkraft fra halen; et CG langt bak krever mindre.'),
  ctl:[{k:'cg',label:t2('CG position','CG-posisjon'),min:10,max:45,step:1,f:v=>nf(v)+' % MAC'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, cy=H*.44, len=Math.min(W*.72,H*1.25), s=len/38, xc=W*.5, U2=u=>xc+(u-17)*s;
    jetSide(g,xc,cy,len,0);
    const macU=[13.2,17.6], onA=p=>U2(macU[0]+(macU[1]-macU[0])*p/100);
    /* magnified MAC ruler */
    const r0=W*.22, r1=W*.78, R_=p=>r0+(r1-r0)*p/100, yb=H*.8;
    g.save(); g.fillStyle='rgba(127,178,229,.06)'; g.beginPath(); g.moveTo(onA(0),cy+len*.05); g.lineTo(onA(100),cy+len*.05); g.lineTo(r1,yb-6); g.lineTo(r0,yb-6); g.closePath(); g.fill(); g.restore();
    U.line(g,r0,yb,r1,yb,C.dim,3); U.txt(g,'MAC',r0-10,yb+4,{al:'right',size:11,col:C.dim,mono:true});
    [0,25,50,75,100].forEach(p=>{ U.line(g,R_(p),yb-5,R_(p),yb+5,C.dim,1); U.txt(g,p+'%',R_(p),yb+19,{al:'center',size:10,col:C.dim,mono:true}); });
    const Ltail=0.02+0.0045*(27-S.cg), sc=H*.26, xcg=onA(S.cg), xac=onA(27), xt=U2(1.2);
    U.dot(g,R_(S.cg),yb,6,C.white); U.dot(g,R_(27),yb,5,C.green); U.line(g,R_(S.cg),yb-14,R_(27),yb-14,C.amber,1.6);
    U.txt(g,'CG',R_(S.cg),yb-30,{al:'center',size:11,col:C.white,w:700}); U.txt(g,L(t2('lift','løft')),R_(27),yb+34,{al:'center',size:10.5,col:C.green,w:700});
    U.dot(g,xcg,cy,6,'#0c1319',C.white,2.5);
    vec(g,xac,cy,-90,(1+Ltail)*sc*seg(a,0,.5),C.green,L(t2('wing lift','vingeløft')),{off:12});
    vec(g,xcg,cy+4,90,sc*.9*seg(a,0,.5),'#F4F7F9','W',{off:14,lw:2.5});
    const tl=Ltail*sc*6; vec(g,xt,cy-tl-6,90,tl*seg(a,.4,.9),C.blue,'',{lw:3});
    U.txt(g,L(t2('tail down-force','nedoverkraft hale'))+' ×6',xt+10,cy-tl-12,{col:C.blue,size:11,halo:true,a:seg(a,.4,.9)}); },
  chip:S=>{ const Lt=0.02+0.0045*(27-S.cg); return [[t2('Tail load','Halelast'),'−'+nf(Lt*100,1)+' % W'],[t2('Wing lift','Vingeløft'),nf(100+Lt*100,1)+' % W'],[t2('Trim drag','Trimmotstand'),S.cg<20?L(t2('higher','høyere')):S.cg>32?L(t2('lower','lavere')):L(t2('normal','normal'))]]; }},

 {k:'s-static',t:t2('What static stability means','Hva statisk stabilitet betyr'),
  d:t2('Static stability is the <em>first tendency</em> after a disturbance. <em>Positive</em>: a restoring moment pushes the aircraft back towards where it was. <em>Neutral</em>: it stays where it was put. <em>Negative</em>: the moment pushes it further away. Think of a ball in a bowl, on a table and on a dome.',
       'Statisk stabilitet er den <em>første tendensen</em> etter en forstyrrelse. <em>Positiv</em>: et gjenopprettende moment skyver flyet tilbake mot der det var. <em>Nøytral</em>: det blir der det ble satt. <em>Negativ</em>: momentet skyver det enda lenger bort. Tenk på en kule i en skål, på et bord og på en kuppel.'),
  fx:t2('Statically stable in pitch: a nose-up disturbance creates a nose-down moment','Statisk stabil i pitch: en forstyrrelse med nesa opp gir et moment med nesa ned'),
  look:t2('Left: the ball in the bowl, on the table or on the dome. Right: the aircraft after a gust pitches its nose up; the arrow shows the moment it then feels.','Til venstre: kulen i skålen, på bordet eller på kuppelen. Til høyre: flyet etter at et vindkast har løftet nesa; pila viser momentet det da får.'),
  seg:[{k:'st',label:t2('Static stability','Statisk stabilitet'),items:STAB}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, cx=ph?W*.5:W*.26, cy=ph?H*.32:H*.55, R=ph?W*.3:W*.17, per=4, t=(X.tm%per)/per;
    const st=S.st, col=st==='pos'?C.green:st==='neu'?C.amber:C.red;
    const sf=u=>st==='pos'?cy+R*.45*(1-u*u):st==='neu'?cy:cy-R*.45*(1-u*u);
    const pts=[]; for(let u=-1;u<=1.001;u+=.02) pts.push([cx+u*R,sf(u)]); U.poly(g,pts,'rgba(220,230,238,.6)',2.5);
    let u; if(st==='pos') u=.55*Math.cos(t*Math.PI*2*1.2)*Math.exp(-t*2.2); else if(st==='neu') u=Math.min(.55,t*3*.55); else u=Math.min(.98,.1+Math.pow(t,1.6)*1.6);
    U.dot(g,cx+u*R,sf(u)-9,9,col);
    U.pill(g,L(STAB.find(x=>x[0]===st)[1]),cx,cy+(ph?R*.75:R*.85),{al:'center',col,size:12});
    /* the aircraft */
    const ax=ph?W*.5:W*.7, ay=ph?H*.74:H*.5, th=st==='pos'?8*Math.cos(t*Math.PI*2*.9)*Math.exp(-t*2):st==='neu'?8:8+t*16;
    U.line(g,ax-W*.2,ay,ax+W*.2,ay,'rgba(127,178,229,.3)',1,[6,6]);
    jetSide(g,ax,ay,ph?W*.6:W*.36,th);
    if(st!=='neu'){ const dir=st==='pos'?1:-1, r=ph?W*.2:W*.13; g.save(); g.strokeStyle=col; g.lineWidth=2.6; g.beginPath(); const a0=-Math.PI*.25, a1=a0+dir*.7; g.arc(ax,ay,r,Math.min(a0,a1),Math.max(a0,a1)); g.stroke(); g.restore();
      const ea=dir>0?a0+.7:a0-.7, ex=ax+Math.cos(ea)*r, ey=ay+Math.sin(ea)*r; U.arrow(g,ex-dir*Math.sin(-ea)*2,ey-dir*Math.cos(ea)*2,ex+dir*-Math.sin(ea)*10,ey+dir*Math.cos(ea)*10,col,{lw:2.6,head:10});
      U.pill(g,st==='pos'?L(t2('nose-down moment: back to trim','moment nese ned: tilbake til trim')):L(t2('nose-up moment: further away','moment nese opp: enda lenger bort')),ax,ay-(ph?W*.24:W*.15),{al:'center',col,size:11.5,fit:W}); }
    else U.pill(g,L(t2('no moment: stays where it was put','intet moment: blir der det ble satt')),ax,ay-(ph?W*.24:W*.15),{al:'center',col,size:11.5,fit:W}); },
  chip:S=>[[t2('After a nose-up gust','Etter et vindkast nese opp'),S.st==='pos'?L(t2('returns','går tilbake')):S.st==='neu'?L(t2('stays','blir')):L(t2('diverges','går bort')),S.st==='pos'?'g':S.st==='neg'?'r':'a']]},

 {k:'s-cm',t:t2('The Cm–α curve and the neutral point','Cm–α-kurven og nøytralpunktet'),
  d:t2('Plot the pitching moment coefficient Cm against the angle of attack. A <em>negative slope</em> means stable: more α gives a nose-down moment. Moving the CG aft makes the slope flatter; with the CG at the <em>neutral point</em> the slope is zero and the aircraft is neutrally stable. Behind it, the slope turns positive: unstable.',
       'Tegn momentkoeffisienten Cm mot angrepsvinkelen. En <em>negativ helning</em> betyr stabil: mer α gir et moment med nesa ned. Flyttes CG bakover, blir helningen slakere; med CG i <em>nøytralpunktet</em> er helningen null og flyet nøytralt stabilt. Bak det blir helningen positiv: ustabilt.'),
  fx:t2('dCm/dCL = (h − hn)   ·   stable when dCm/dα < 0, i.e. CG ahead of the neutral point','dCm/dCL = (h − hn)   ·   stabil når dCm/dα < 0, altså CG foran nøytralpunktet'),
  look:t2('The aircraft pivots on its CG. A gust lifts the nose 8°; then watch which way the moment acts. Move the CG on the scale below: ahead of the neutral point it comes back, at it it stays, behind it it pitches further up.','Flyet dreier om CG. Et vindkast løfter nesa 8°; se så hvilken vei momentet virker. Flytt CG på skalaen under: foran nøytralpunktet kommer det tilbake, i det blir det, bak det pitcher det videre opp.'),

  ctl:[{k:'cg',label:t2('CG position','CG-posisjon'),min:10,max:60,step:1,f:v=>nf(v)+' % MAC'}],

  draw(g,W,H,S,X){ const ph=X.ph, yg=H*.92; K.sky(g,W,H,yg); const a=X.a, m=NP-S.cg, per=6, t=(X.tm%per), cy=H*.38, len=ph?W*.78:Math.min(W*.6,H*1.05), cx=W*.5, s=len/38, U2=u=>cx+(u-17)*s;
    let th; if(t<.6) th=8*t/.6; else { const k=t-.6; th=m>2?8*Math.exp(-1.4*k)*Math.cos(2.4*k):m<-2?Math.min(30,8+4*(Math.exp(.55*k)-1)):8; }
    for(let i=0;i<5;i++){ const y=cy-H*.2+i*H*.1, off=(X.tm*140+i*41)%(W*.14); for(let x=-off;x<W;x+=W*.14) U.line(g,x,y,x+W*.07,y,'rgba(200,225,245,.16)',1.4); }
    const macU=[13.2,17.6], onA=p=>U2(macU[0]+(macU[1]-macU[0])*p/100), xcg=onA(S.cg), xnp=onA(NP);
    jetSide(g,xcg,cy,len,th);
    U.dot(g,xcg,cy,6,'#0c1319',C.white,2.5);
    if(t<.6) U.pill(g,L(t2('gust: nose up 8°','vindkast: nese opp 8°')),cx,H*.08,{al:'center',col:C.amber,size:12});
    else { const col=m>2?C.green:m<-2?C.red:C.amber, txt=m>2?t2('nose-down moment: back to trim','moment nese ned: tilbake til trim'):m<-2?t2('nose-up moment: pitches further up','moment nese opp: pitcher videre opp'):t2('no moment: stays nose-up','intet moment: blir med nesa oppe');
      U.pill(g,L(txt),cx,H*.08,{al:'center',col,size:12,fit:W});
      if(Math.abs(m)>2){ const r=len*.16, d=m>2?1:-1; g.save(); g.strokeStyle=col; g.lineWidth=3; g.beginPath(); g.arc(xcg,cy,r,-Math.PI*.15-(d>0?0:.6),-Math.PI*.15+(d>0?.6:0)); g.stroke(); g.restore();
        const ea=d>0?-Math.PI*.15+.6:-Math.PI*.15-.6; U.arrow(g,xcg+Math.cos(ea-.12*d)*r,cy+Math.sin(ea-.12*d)*r,xcg+Math.cos(ea)*r,cy+Math.sin(ea)*r,col,{lw:3,head:10}); } }
    /* the lever: CG against the neutral point */
    const r0=W*.12, r1=W*.88, R_=p=>r0+(r1-r0)*p/60, yb=H*.76;
    U.line(g,r0,yb,r1,yb,C.dim,2.5); for(let p=0;p<=60;p+=10){ U.line(g,R_(p),yb-4,R_(p),yb+4,C.dim,1); U.txt(g,p+'%',R_(p),yb+17,{al:'center',size:10,col:C.dim,mono:true}); }
    U.line(g,R_(NP),yb-16,R_(NP),yb+6,C.red,2.5); U.txt(g,L(t2('neutral point','nøytralpunkt')),R_(NP),yb-22,{al:'center',size:10.5,col:C.red,w:700});
    g.fillStyle=C.white; g.beginPath(); g.moveTo(R_(S.cg),yb-2); g.lineTo(R_(S.cg)-8,yb-16); g.lineTo(R_(S.cg)+8,yb-16); g.closePath(); g.fill(); U.txt(g,'CG',R_(S.cg),yb-22,{al:'center',size:11,col:C.white,w:700});
    U.txt(g,L(t2('static margin ','statisk margin '))+nf(m)+' % MAC',W/2,yb+36,{al:'center',size:12,col:m>2?C.green:m<-2?C.red:C.amber,w:700,mono:true}); },
  chip:S=>[['CG',nf(S.cg)+' % MAC'],[t2('Neutral point','Nøytralpunkt'),NP+' % MAC'],[t2('Static margin','Statisk margin'),nf(NP-S.cg)+' % MAC',S.cg<NP?'g':'r']]},

 {k:'s-margin',t:t2('Static margin and the CG limits','Statisk margin og CG-grensene'),
  d:t2('The distance from the CG forward to the neutral point is the <em>static margin</em>. A big margin (forward CG) gives a very stable aircraft with heavy stick forces, more trim drag and, at the <em>forward limit</em>, just enough elevator to rotate and flare. A small margin (aft CG) gives light forces, less trim drag and less fuel burn; the <em>aft limit</em> keeps a safe margin.',
       'Avstanden fra CG fram til nøytralpunktet er den <em>statiske marginen</em>. Stor margin (CG langt fram) gir et svært stabilt fly med tunge spakkrefter, mer trimmotstand og, ved <em>fremre grense</em>, akkurat nok høyderor til å rotere og flate ut. Liten margin (CG langt bak) gir lette krefter, mindre trimmotstand og lavere forbruk; <em>bakre grense</em> sikrer en trygg margin.'),
  fx:t2('Static margin = hn − h   ·   stick force per g falls as the CG moves aft','Statisk margin = hn − h   ·   spakkraft per g faller når CG flyttes bakover'),
  look:t2('The MAC with the certified CG range (green), the neutral point and your CG. The bars show what the CG position does to stability, stick force and trim drag.','MAC med det sertifiserte CG-området (grønt), nøytralpunktet og ditt CG. Søylene viser hva CG-posisjonen gjør med stabilitet, spakkraft og trimmotstand.'),
  ctl:[{k:'cg',label:t2('CG position','CG-posisjon'),min:5,max:55,step:1,f:v=>nf(v)+' % MAC'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, x0=W*.08, x1=W*.92, X_=p=>x0+(x1-x0)*p/60, y=H*.3;
    g.fillStyle='rgba(113,204,147,.18)'; g.fillRect(X_(FWD),y-16,X_(AFT)-X_(FWD),32);
    U.line(g,x0,y,x1,y,C.dim,2);
    for(let p=0;p<=60;p+=10){ U.line(g,X_(p),y-5,X_(p),y+5,C.dim,1); U.txt(g,p+'%',X_(p),y+22,{al:'center',size:10,col:C.dim,mono:true}); }
    U.pill(g,L(t2('forward limit','fremre grense')),X_(FWD),y-30,{al:'center',col:C.green,size:10.5}); U.pill(g,L(t2('aft limit','bakre grense')),X_(AFT),y-30,{al:'center',col:C.green,size:10.5});
    U.line(g,X_(NP),y-22,X_(NP),y+22,C.red,2); U.pill(g,L(t2('neutral point','nøytralpunkt')),X_(NP),y+40,{al:'center',col:C.red,size:10.5});
    const col=S.cg<FWD||S.cg>AFT?C.red:C.green; U.dot(g,X_(S.cg),y,9,'#0c1319',col,3); U.pill(g,'CG',X_(S.cg),y-52,{al:'center',col,size:11});
    if(S.cg<NP){ U.line(g,X_(S.cg),y+56,X_(NP),y+56,C.amber,2); U.txt(g,L(t2('static margin ','statisk margin '))+nf(NP-S.cg)+'%',(X_(S.cg)+X_(NP))/2,y+72,{al:'center',col:C.amber,size:11,mono:true,halo:true}); }
    /* three bars */
    const m=Math.max(-.2,(NP-S.cg)/(NP-5)), rows=[[t2('Stability','Stabilitet'),m,C.green],[t2('Stick force per g','Spakkraft per g'),Math.max(0,m),C.blue],[t2('Trim drag','Trimmotstand'),Math.max(.05,(NP-S.cg)/(NP-5)*.9),C.amber]];
    const by=ph?H*.62:H*.62, bw=ph?W*.5:W*.4, bxs=ph?W*.42:W*.34;
    rows.forEach(([lab,v,c],i)=>{ const yy=by+i*30*U.fs; U.txt(g,L(lab),bxs-10,yy+11,{al:'right',size:11.5,col:C.ink}); g.fillStyle='rgba(255,255,255,.06)'; g.fillRect(bxs,yy,bw,14); g.fillStyle=v<0?C.red:c; g.fillRect(bxs,yy,bw*Math.max(0,Math.min(1,v))*seg(a,.2,.8),14); if(v<=0) U.txt(g,L(t2('unstable','ustabil')),bxs+6,yy+11.5,{size:10.5,col:C.red,w:700}); }); },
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

  draw(g,W,H,S,X){ const ph=X.ph, yg=H*.92; K.sky(g,W,H,yg); const a=X.a, z={pos:.18,neu:0,neg:-.07}[S.dy], col=S.dy==='pos'?C.green:S.dy==='neu'?C.amber:C.red;
    const per=10, k=(X.tm%per)/per, x0=W*.04, x1=W*.96, ym=H*.5, A=H*.14, w=2*Math.PI*3.2;
    const yAt=f=>ym-Math.max(-H*.4,Math.min(H*.4,A*Math.exp(-z*w*f)*Math.sin(w*f)));
    U.line(g,x0,ym,x1,ym,'rgba(255,255,255,.25)',1,[6,6]); U.txt(g,L(t2('trimmed path','trimmet bane')),x1,ym-6,{al:'right',size:10.5,col:C.dim});
    const pts=[]; for(let f=0;f<=k;f+=.004) pts.push([x0+f*(x1-x0),yAt(f)]); U.poly(g,pts,col,2.6);
    const xa=x0+k*(x1-x0), ya=yAt(k), ya2=yAt(Math.min(1,k+.004)); const ang=-Math.atan2(ya2-ya,(x1-x0)*.004)*R2D;
    jetSide(g,xa,ya,ph?W*.2:W*.12,ang,{shadow:false});
    U.pill(g,L(S.dy==='pos'?t2('each swing smaller: dynamically stable','hver svingning mindre: dynamisk stabil'):S.dy==='neu'?t2('swings stay the same: neutral','svingningene holder seg: nøytral'):t2('each swing bigger: dynamically unstable','hver svingning større: dynamisk ustabil')),W/2,H*.1,{al:'center',col,size:12,fit:W}); },
  chip:S=>[[t2('Oscillation','Svingning'),S.dy==='pos'?L(t2('dies out','dør ut')):S.dy==='neu'?L(t2('stays','holder seg')):L(t2('grows','vokser')),S.dy==='pos'?'g':S.dy==='neg'?'r':'a']]},

 {k:'s-modes',t:t2('Short period and phugoid','Kortperiode og fugoide'),
  d:t2('In pitch an aircraft has two natural motions. The <em>short period</em>: the angle of attack swings in a few seconds at almost constant speed, and dies out in one or two cycles. The <em>phugoid</em>: speed and height trade over about a minute at almost constant angle of attack, lightly damped but so slow the pilot corrects it without noticing.',
       'I pitch har et fly to naturlige bevegelser. <em>Kortperioden</em>: angrepsvinkelen svinger i løpet av noen sekunder ved nesten konstant fart, og dør ut etter én eller to svingninger. <em>Fugoiden</em>: fart og høyde byttes over omtrent ett minutt ved nesten konstant angrepsvinkel, svakt dempet, men så langsom at flygeren retter den uten å merke det.'),
  fx:t2('Short period: seconds, heavily damped, α changes · phugoid: about a minute, lightly damped, V and height change','Kortperiode: sekunder, sterkt dempet, α endres · fugoide: omtrent ett minutt, svakt dempet, V og høyde endres'),
  look:t2('Choose the mode. The chart shows what changes and how fast; the picture shows the aircraft moving through it.','Velg modus. Diagrammet viser hva som endres og hvor fort; bildet viser flyet gjennom bevegelsen.'),
  seg:[{k:'mode',label:t2('Mode','Modus'),items:[['sp',t2('Short period','Kortperiode')],['ph',t2('Phugoid','Fugoide')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, sp=S.mode==='sp', T=sp?8:180, b=box(W,H,X,{t:H*.46/U.fs,h:H*.4});
    const ch=chart(g,b.x,b.y,b.w,b.h,{x0:0,x1:T,y0:-1.2,y1:1.2,xs:sp?2:30,ys:1,xf:v=>nf(v)+' s',yf:false,xt:L(t2('time','tid'))});
    U.line(g,ch.x,ch.Y(0),ch.x+ch.w,ch.Y(0),'rgba(255,255,255,.3)',1);
    const fa=sp?(t=>Math.exp(-1.2*t)*Math.cos(2.2*t)):(t=>.06*Math.exp(-.004*t)*Math.cos(.075*t));
    const fv=sp?(t=>.06*Math.exp(-.4*t)*Math.sin(2.2*t)):(t=>Math.exp(-.006*t)*Math.cos(.075*t));
    const fh=sp?(t=>.04):(t=>Math.exp(-.006*t)*Math.sin(.075*t));
    hist(g,ch,fa,T,C.amber,2.6,seg(a,0,.6)); hist(g,ch,fv,T,C.cyan,2.6,seg(a,.2,.8)); if(!sp) hist(g,ch,fh,T,C.green,2.2,seg(a,.4,1));
    U.txt(g,'α',ch.x+8,ch.y+14,{col:C.amber,size:12,w:700}); U.txt(g,L(t2('speed','fart')),ch.x+28,ch.y+14,{col:C.cyan,size:12,w:700}); if(!sp) U.txt(g,L(t2('height','høyde')),ch.x+80,ch.y+14,{col:C.green,size:12,w:700});
    /* the aircraft through the mode */
    const per=sp?6:14, t=(X.tm%per)/per*(sp?4:84), yb=H*.24;
    if(sp){ const th=6*fa(t); U.line(g,W*.1,yb,W*.9,yb,'rgba(127,178,229,.3)',1,[6,6]); jetSide(g,W*.5,yb,Math.min(W*.4,H*.5),th); U.pill(g,L(t2('nose bobs, path barely changes','nesa vipper, banen endres lite')),W*.5,yb+H*.13,{al:'center',col:C.amber,size:11}); }
    else { const pts=[]; for(let x=0;x<=1;x+=.01) pts.push([W*.08+x*W*.84,yb-H*.09*Math.sin(x*Math.PI*2*1.2)]); U.poly(g,pts,'rgba(113,204,147,.5)',1.6,[5,5]);
      const k=(X.tm%per)/per, xx=W*.08+k*W*.84, yy=yb-H*.09*Math.sin(k*Math.PI*2*1.2), slope=-Math.atan2(-H*.09*Math.cos(k*Math.PI*2*1.2)*Math.PI*2*1.2,W*.84)*R2D;
      jetSide(g,xx,yy,Math.min(W*.18,H*.24),slope,{shadow:false}); U.pill(g,L(t2('climbs and slows, dives and speeds up','stiger og mister fart, dykker og øker farten')),W*.5,yb+H*.13,{al:'center',col:C.green,size:11}); } },
  chip:S=>S.mode==='sp'?[[t2('Period','Periode'),'≈ 3 s'],[t2('Damping','Demping'),L(t2('heavy','sterk')),'g']]:[[t2('Period','Periode'),'≈ 80 s'],[t2('Damping','Demping'),L(t2('light','svak')),'a']]},

 {k:'s-latdir',t:t2('Directional and lateral stability','Retningsstabilitet og sidestabilitet'),
  d:t2('After a sideslip the <em>fin</em> meets the air at an angle and makes a side force that yaws the nose back into the relative wind: <em>directional</em> (weathercock) stability. At the same time the <em>dihedral effect</em> rolls the wings away from the slip: the lower wing meets the air at a higher angle of attack and lifts more. Sweepback and a high wing add to it; that is <em>lateral</em> stability.',
       'Etter en sideglidning møter <em>finnen</em> luften på skrå og lager en sidekraft som girer nesa tilbake mot den relative vinden: <em>retningsstabilitet</em> (værhanestabilitet). Samtidig ruller <em>V-formeffekten</em> vingene bort fra glidningen: den nedre vingen møter luften med større angrepsvinkel og løfter mer. Pilform og høy vinge øker den; det er <em>sidestabilitet</em>.'),
  fx:t2('Sideslip β → fin force yaws the nose into wind · sideslip β → dihedral effect rolls the wings level','Sideglidning β → finnekraft girer nesa mot vinden · sideglidning β → V-formeffekt ruller vingene vannrett'),
  look:t2('Directional: the aircraft from above in a sideslip, with the side force on the fin. Lateral: from behind, in a bank with the slip towards the low wing.','Retning: flyet ovenfra i en sideglidning, med sidekraften på finnen. Side: bakfra, i krengning med glidning mot den lave vingen.'),
  seg:[{k:'ax',label:t2('Show','Vis'),items:[['dir',t2('Directional (yaw)','Retning (giring)')],['lat',t2('Lateral (roll)','Side (rulling)')]]}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, ph=X.ph, per=6, t=(X.tm%per)/per;
    if(S.ax==='dir'){ const cx=W*.5, cy=H*.55, beta=15*Math.exp(-t*1.6)*Math.cos(t*4.5), sz=Math.min(W,H)*.32;
      for(let i=-3;i<=3;i++) U.arrow(g,cx+i*W*.09,cy-H*.45,cx+i*W*.09,cy-H*.34,'rgba(127,198,238,.45)',{lw:1.5,head:7});
      U.txt(g,L(t2('relative wind','relativ vind')),cx+W*.31,cy-H*.36,{col:C.blue,size:10.5,halo:true});
      jetTop(g,cx,cy,beta,sz,C.white);
      const tx=cx-Math.sin(beta*D2R)*sz*.88, ty=cy+Math.cos(beta*D2R)*sz*.88;
      if(Math.abs(beta)>1){ const dir=beta>0?-1:1; U.arrow(g,tx,ty,tx+dir*Math.abs(beta)*4,ty,C.green,{lw:3,head:10}); U.txt(g,L(t2('fin force','finnekraft')),tx+dir*(Math.abs(beta)*4+8),ty+4,{al:dir>0?'left':'right',col:C.green,size:11.5,halo:true}); }
      U.pill(g,'β '+nf(beta,1)+'°',cx,cy+sz*1.25,{al:'center',col:C.amber,size:12}); }
    else { const cx=W*.5, cy=H*.52, phi=20*Math.exp(-t*2.5), span=Math.min(W*.6,H*.9);
      jetRear(g,cx,cy,span,phi);
      U.arrow(g,cx-W*.3,cy+H*.02,cx-W*.18,cy+H*.06,'rgba(127,198,238,.7)',{lw:2,head:8}); U.txt(g,L(t2('slip','glidning')),cx-W*.3,cy-6,{col:C.blue,size:11,halo:true});
      const wx=cx+Math.cos(phi*D2R)*span*.4, wy=cy+Math.sin(phi*D2R)*span*.4, wx2=cx-Math.cos(phi*D2R)*span*.4, wy2=cy-Math.sin(phi*D2R)*span*.4;
      vec(g,wx,wy,-90+phi,H*.2*seg(a,0,.6)*(phi>1?1:0),C.green,L(t2('more lift','mer løft')),{size:11});
      vec(g,wx2,wy2,-90+phi,H*.1*seg(a,0,.6)*(phi>1?1:0),'rgba(113,204,147,.6)','',{lw:2});
      U.pill(g,'φ '+nf(phi,1)+'°',cx,cy+H*.3,{al:'center',col:C.amber,size:12}); } },
  chip:S=>[[t2('Restored by','Rettes av'),S.ax==='dir'?L(t2('the fin','finnen')):L(t2('dihedral effect','V-formeffekt'))]]},

 {k:'s-dutch',t:t2('Dutch roll and spiral','Dutch roll og spiral'),
  d:t2('The balance between lateral and directional stability decides the lateral modes. <em>Strong dihedral effect against a small fin</em>: the aircraft rolls hard out of every slip and overshoots, yawing and rolling together a quarter cycle apart: <em>Dutch roll</em>. <em>A big fin against weak dihedral</em>: the nose follows every slip into the turn faster than the wings level, and the bank slowly grows: the <em>spiral</em>. Swept-wing jets need a <em>yaw damper</em>.',
       'Balansen mellom side- og retningsstabilitet bestemmer sidemodusene. <em>Sterk V-formeffekt mot en liten finne</em>: flyet ruller kraftig ut av hver glidning og skyter over, giring og rulling sammen med en kvart periodes forskyvning: <em>Dutch roll</em>. <em>Stor finne mot svak V-formeffekt</em>: nesa følger hver glidning inn i svingen raskere enn vingene rettes opp, og krengningen vokser sakte: <em>spiralen</em>. Jetfly med pilvinger trenger en <em>girdemper</em>.'),
  fx:t2('Lateral ≫ directional → Dutch roll · directional ≫ lateral → spiral instability','Side ≫ retning → Dutch roll · retning ≫ side → spiralinstabilitet'),
  look:t2('The same aircraft after a disturbance, seen from behind (bank) and from above (yaw). Slide right for more dihedral effect against the fin: the yaw and roll start to swing together (Dutch roll). Slide left for a bigger fin: the bank slowly grows (spiral).','Det samme flyet etter en forstyrrelse, sett bakfra (krengning) og ovenfra (giring). Skyv mot høyre for mer V-formeffekt mot finnen: giring og rulling begynner å svinge sammen (Dutch roll). Skyv mot venstre for større finne: krengningen vokser sakte (spiral).'),

  ctl:[{k:'r',label:t2('Lateral ÷ directional stability','Side- ÷ retningsstabilitet'),min:.3,max:2.5,step:.05,f:v=>nf(v,2)}],

  draw(g,W,H,S,X){ bg(g,W,H); const ph=X.ph, a=X.a, r=S.r, per=24, t=(X.tm%per)*1.6;
    const zeta=Math.max(-.02,.22-.16*(r-.3)), w=1.4, lam=.06*(1-r)/(.7);
    const bank=t=>8*Math.exp(-zeta*w*t)*Math.cos(w*t)*Math.min(1,r)+(lam>0?Math.min(40,2*(Math.exp(lam*t)-1)):0);
    const yaw=t=>8/Math.max(.6,r)*Math.exp(-zeta*w*t)*Math.cos(w*t-Math.PI/2)*.6;
    const p=bank(t), y=yaw(t);
    const c1=ph?[W*.5,H*.3]:[W*.28,H*.5], c2=ph?[W*.5,H*.7]:[W*.72,H*.5], sz=ph?Math.min(W*.6,H*.32):Math.min(W*.36,H*.6);
    U.txt(g,L(t2('from behind: bank','bakfra: krengning')),c1[0],c1[1]-sz*.55,{al:'center',size:11.5,col:C.amber,w:700});
    U.line(g,c1[0]-sz*.55,c1[1],c1[0]+sz*.55,c1[1],'rgba(255,255,255,.12)',1); jetRear(g,c1[0],c1[1],sz,p);
    U.txt(g,nf(p,1)+'°',c1[0],c1[1]+sz*.4,{al:'center',size:13,col:C.amber,mono:true,w:700});
    U.txt(g,L(t2('from above: yaw','ovenfra: giring')),c2[0],c2[1]-sz*.55,{al:'center',size:11.5,col:C.cyan,w:700});
    U.line(g,c2[0],c2[1]-sz*.45,c2[0],c2[1]+sz*.45,'rgba(255,255,255,.12)',1); jetTop(g,c2[0],c2[1],y*2,sz*.42,C.white);
    U.txt(g,nf(y,1)+'°',c2[0],c2[1]+sz*.5,{al:'center',size:13,col:C.cyan,mono:true,w:700});
    const lab=r>1.4?t2('Dutch roll: yaw and roll swing together','Dutch roll: giring og rulling svinger sammen'):r<.75?t2('spiral: the bank slowly grows','spiral: krengningen vokser sakte'):t2('balanced: both die out','balansert: begge dør ut');
    U.pill(g,L(lab),W/2,H-22,{al:'center',col:r>1.4||r<.75?C.red:C.green,size:12,fit:W}); },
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
  look:t2('From above, rolling right. The drag on each wingtip (red) and the yaw it causes (amber). Change the design and watch the yaw shrink or reverse.','Ovenfra, rulling mot høyre. Motstanden på hver vingetipp (rød) og giringen den gir (gul). Endre konstruksjonen og se giringen bli mindre eller snu.'),
  seg:[{k:'ail',label:t2('Aileron design','Balanserortype'),items:AIL}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, cx=W*.5, cy=H*.55, sz=Math.min(W,H)*.26;
    const dd={plain:[1,.35],diff:[.6,.55],frise:[.55,.65],spl:[.15,.9]}[S.ail], yawv=(dd[0]-dd[1]);
    const yaw=-yawv*12*seg(a,.3,1);
    jetTop(g,cx,cy,yaw,sz,C.white);
    const ca=Math.cos(yaw*D2R), sa=Math.sin(yaw*D2R), tip=(s)=>[cx+s*ca*sz*.9-sa*sz*.1,cy+s*sa*sz*.9+ca*sz*.1];
    const [lx,ly]=tip(-1), [rx,ry]=tip(1);
    vec(g,lx,ly+6,90+yaw,dd[0]*H*.18*seg(a,0,.5),C.red,L(t2('drag','motstand')),{size:11});
    vec(g,rx,ry+6,90+yaw,dd[1]*H*.18*seg(a,0,.5),C.red,S.ail==='spl'?L(t2('spoiler drag','spoilermotstand')):L(t2('drag','motstand')),{size:11});
    U.pill(g,L(t2('left aileron down','venstre ror ned')),lx,ly-26,{al:'center',col:C.green,size:10.5,fit:W});
    U.pill(g,S.ail==='spl'?L(t2('right spoiler up','høyre spoiler opp')):L(t2('right aileron up','høyre ror opp')),rx,ry-26,{al:'center',col:C.blue,size:10.5,fit:W});
    const col=yawv>0.05?C.red:yawv<-0.05?C.green:C.amber;
    U.pill(g,yawv>0.05?L(t2('nose yaws left: adverse','nesa girer mot venstre: ugunstig')):yawv<-0.05?L(t2('nose yaws right: with the turn','nesa girer mot høyre: med svingen')):L(t2('almost no yaw','nesten ingen giring')),cx,cy-sz*1.05,{al:'center',col,size:12});
    U.txt(g,L(t2('rolling right →','ruller mot høyre →')),W-12,H-14,{al:'right',col:C.dim,size:11}); },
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

  draw(g,W,H,S,X){ const ph=X.ph, yg=H*.92; K.sky(g,W,H,yg); const a=X.a, vs=kt(Vs(S.m)), ws=S.m*G0/M.S, dn=0.8*1.225*ms(S.v)*(S.u*0.3048)*(M.a*R2D)/(2*ws);
    const per=5, k=(X.tm%per)/per, gx=W*(1.1-k*1.3), gw=W*.16, cx=ph?W*.42:W*.38, cy=H*.5, inG=Math.abs(cx-gx)<gw/2, sm=Math.max(0,1-Math.abs(cx-gx)/(gw/2));
    const n=1+dn*sm;
    g.save(); g.fillStyle='rgba(127,198,238,.08)'; g.fillRect(gx-gw/2,0,gw,yg); g.restore();
    for(let i=0;i<4;i++) for(let j=0;j<5;j++){ const xx=gx-gw/2+gw*(i+.5)/4, yy=yg-((X.tm*120+j*H*.2)%(yg)); U.arrow(g,xx,yy+18,xx,yy,'rgba(127,198,238,.55)',{lw:1.6,head:6}); }
    U.txt(g,L(t2('up-gust ','oppvindkast '))+nf(S.u)+' ft/s',gx,H*.08,{al:'center',size:11,col:C.blue,halo:true});
    jetSide(g,cx,cy-sm*H*.04,ph?W*.5:Math.min(W*.38,H*.7),sm*4);
    /* g-meter */
    const mx=ph?W-60*U.fs:W*.84, my=H*.5, R=ph?44*U.fs:Math.min(W*.09,H*.2);
    g.save(); g.lineWidth=8; const ang=v=>Math.PI*(.75+1.5*(v+1)/4.5);
    g.strokeStyle='rgba(255,255,255,.1)'; g.beginPath(); g.arc(mx,my,R,ang(-1),ang(3.5)); g.stroke();
    g.strokeStyle=C.red; g.beginPath(); g.arc(mx,my,R,ang(2.5),ang(3.5)); g.stroke(); g.restore();
    for(let v=-1;v<=3;v++){ const an=ang(v); U.txt(g,String(v),mx+Math.cos(an)*(R-18),my+Math.sin(an)*(R-18)+4,{al:'center',size:10,mono:true,col:C.dim}); }
    const an=ang(Math.min(3.5,n)); U.line(g,mx,my,mx+Math.cos(an)*(R-6),my+Math.sin(an)*(R-6),n>2.5?C.red:C.white,3); U.dot(g,mx,my,4,C.white);
    U.txt(g,nf(n,2)+' g',mx,my+R*.55,{al:'center',size:14,mono:true,w:700,col:n>2.5?C.red:C.white}); U.txt(g,L(t2('peak ','topp '))+nf(1+dn,2)+' g',mx,my+R*.55+18,{al:'center',size:10.5,mono:true,col:C.amber});
    const stall=(S.v/vs)**2<1+dn, over=1+dn>2.5;
    U.pill(g,stall?L(t2('too slow: the gust would stall the wing','for sakte: vindkastet ville stalle vingen')):over?L(t2('too fast: the gust would overload the structure','for fort: vindkastet ville overbelaste strukturen')):L(t2('inside the limits','innenfor grensene')),cx,yg-24,{al:'center',col:stall||over?C.red:C.green,size:12,fit:W}); },
  chip:S=>{ const ws=S.m*G0/M.S, dn=0.8*1.225*ms(S.v)*(S.u*0.3048)*(M.a*R2D)/(2*ws); return [[t2('Gust jump','Vindkasthopp'),'±'+nf(dn,2)+' g'],[t2('Wing loading','Vingebelastning'),nf(ws/G0)+' kg/m²']]; }}
 ]};

const spec={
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
