/* NORDAP – aero-mech.js: "Step by step" for Forces in flight (EASA 081 08 Flight mechanics, with 081 01 total drag).
   Three chapters in syllabus order: straight and level flight, climb and descent, the turn.
   Every number comes from aerokit.js (one typical twin jet). Teaching values only. */
(function(){
'use strict';
const K=window.AEROKIT; if(!K) return;
const {U,C,D2R,R2D,G0,L,nf,t2,M,kt,ms,fpm,CLreq,alpha,Dpar,Dind,Dtot,Vmd,Vmp,Vs,LDmax,bg,sky,jetSide,jetRear,jetTop,chart,curve,vec,note,arc,mark,fmtKt,kN}=K;
const seg=U.seg;
const tn=m=>nf(m/1000,1)+' t';
/* chart box that leaves room for the axis words */
const box=(W,H,X,o)=>{ o=o||{}; const l=(X.ph?44:58)*U.fs, r=(o.r||18), t=(o.t||66)*U.fs, b=(X.ph?40:44)*U.fs; const x0=o.x!=null?o.x:l, w0=(o.w!=null?o.w:W-l-r); return {x:x0,y:t,w:w0,h:(o.h!=null?o.h:H-t-b)}; };
const COL={L:C.green,W:'#F4F7F9',T:C.blue,D:C.red,par:'#E58FB8',ind:C.violet,tot:C.amber,P:C.cyan};

/* =====================================================================================
   CHAPTER 1 · STRAIGHT AND LEVEL FLIGHT  (081 08 01, 081 01 07)
   ===================================================================================== */
const ch1={k:'level',lo:'081 08 · 081 01',t:t2('Straight and level','Rett og plant'),
 d:t2('The four forces in balance, why speed sets the angle of attack, and where drag is lowest.','De fire kreftene i balanse, hvorfor farten bestemmer angrepsvinkelen, og hvor motstanden er minst.'),
 S:{v:250,m:64000,vs:180},
 steps:[
 {k:'m-four',t:t2('Four forces in balance','Fire krefter i balanse'),
  d:t2('In steady, straight and level flight the four forces cancel: <em>lift equals weight</em> and <em>thrust equals drag</em>. Nothing accelerates, so the speed and the height stay the same. Change the mass and see lift follow the weight.',
       'I stabil, rett og plan flyging opphever de fire kreftene hverandre: <em>løft er lik vekt</em> og <em>skyvekraft er lik motstand</em>. Ingenting akselererer, så farten og høyden holder seg. Endre massen og se løftet følge vekten.'),
  fx:t2('L = W = m·g   ·   T = D   ·   W ÷ D = L/D','L = W = m·g   ·   T = D   ·   W ÷ D = L/D'),
  look:t2('The aircraft at your speed and mass. Lift (green) and weight (white) to scale; thrust (blue) and drag (red) drawn five times longer so you can see them.','Flyet ved valgt fart og masse. Løft (grønt) og vekt (hvitt) i målestokk; skyvekraft (blått) og motstand (rødt) tegnet fem ganger lengre så de synes.'),
  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'v',label:t2('Airspeed (EAS)','Fart (EAS)'),min:160,max:340,step:5,f:v=>fmtKt(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, V=ms(S.v), cx=W*.5, cy=H*.52, cl=CLreq(V,S.m), al=alpha(cl), D=Dtot(V,S.m), Wt=S.m*G0;
    const sc=(H*.36)/(78000*G0), lw=Wt*sc, ld=D*sc*5;
    U.line(g,cx-W*.42,cy,cx+W*.42,cy,'rgba(127,178,229,.35)',1.2,[6,6]); U.txt(g,L(t2('flight path','flygebane')),cx+W*.42,cy-6,{al:'right',size:10.5,col:C.dim,halo:true});
    jetSide(g,cx,cy,Math.min(W*.5,H*.95),al*seg(a,0,.3));
    vec(g,cx,cy,-90,lw*seg(a,.1,.5),COL.L,'L');
    vec(g,cx,cy,90,lw*seg(a,.1,.5),COL.W,'W');
    const yt=cy+H*.2; U.line(g,cx-W*.2,yt,cx+W*.2,yt,'rgba(255,255,255,.08)',1);
    vec(g,cx+4,yt,0,ld*seg(a,.4,.8),COL.T,'T',{off:12});
    vec(g,cx-4,yt,180,ld*seg(a,.4,.8),COL.D,'D',{off:12}); },
  chip:S=>{ const V=ms(S.v), D=Dtot(V,S.m); return [[t2('Lift = weight','Løft = vekt'),nf(S.m*G0/1000)+' kN'],[t2('Thrust = drag','Skyvekraft = motstand'),nf(D/1000)+' kN'],['L/D',nf(S.m*G0/D,1)]]; }},

 {k:'m-aoa',t:t2('Speed sets the angle of attack','Farten bestemmer angrepsvinkelen'),
  d:t2('Lift must stay equal to the weight. Lift = ½ρV²·S·CL, so if the speed falls the lift coefficient must rise, and the only way to raise CL is a <em>higher angle of attack</em>. Slow flight is high-α flight; the stall comes when CL reaches its maximum.',
       'Løftet må hele tiden være lik vekten. Løft = ½ρV²·S·CL, så hvis farten faller, må løftekoeffisienten øke, og den eneste måten å øke CL på er <em>høyere angrepsvinkel</em>. Langsom flyging er flyging med høy α; stall kommer når CL når sin største verdi.'),
  fx:t2('CL = W ÷ (½ρV²S)   ·   half the speed → four times the CL','CL = W ÷ (½ρV²S)   ·   halv fart → fire ganger så stor CL'),
  look:t2('Top: the aircraft in level flight at your speed; the nose rises as you slow down. Below: the lift coefficient needed against speed, with the stall where it meets CLmax.','Øverst: flyet i plan flyging ved valgt fart; nesa går opp når du senker farten. Under: løftekoeffisienten som trengs mot farten, med stall der den treffer CLmax.'),
  ctl:[{k:'v',label:t2('Airspeed (EAS)','Fart (EAS)'),min:140,max:340,step:2,f:v=>fmtKt(v)},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, vs=kt(Vs(S.m)), v=Math.max(S.v,vs), V=ms(v), cl=CLreq(V,S.m), al=alpha(cl), yTop=H*.27;
    const jl=Math.min(W*.3,H*.42), jx=W*.36; U.line(g,W*.06,yTop,W*.94,yTop,'rgba(127,178,229,.35)',1.2,[6,6]);
    for(let i=0;i<3;i++) U.arrow(g,W*.04,yTop-H*.08+i*H*.08,W*.12,yTop-H*.08+i*H*.08,'rgba(127,198,238,.55)',{lw:1.5,head:7});
    jetSide(g,jx,yTop,jl,al);
    const cl0=jl*.62; U.line(g,jx,yTop,jx+Math.cos(-al*D2R)*cl0,yTop+Math.sin(-al*D2R)*cl0,C.amber,1.4,[3,3]);
    arc(g,jx,yTop,cl0*.9,-al,0,C.amber,'',{});
    U.pill(g,'α '+nf(al,1)+'°',jx+cl0+14,yTop-12,{col:C.amber,size:12,mono:true});
    U.txt(g,L(t2('relative airflow','relativ luftstrøm')),W*.04,yTop+H*.13,{size:10.5,col:C.blue,halo:true});
    const b=box(W,H,X,{t:H*.5/U.fs,h:H*.38}); const ch=chart(g,b.x,b.y,b.w,b.h,{x0:120,x1:340,y0:0,y1:1.8,xs:40,ys:0.5,yf:v=>nf(v,1),xt:L(t2('airspeed, kt EAS','fart, kt EAS')),yt:'CL'});
    U.line(g,ch.X(120),ch.Y(M.clmax),ch.X(340),ch.Y(M.clmax),C.red,1.2,[5,4]); U.txt(g,'CLmax',ch.X(338),ch.Y(M.clmax)-5,{al:'right',size:10.5,col:C.red,mono:true});
    g.save(); g.fillStyle='rgba(236,90,71,.12)'; g.fillRect(ch.X(120),ch.y,ch.X(vs)-ch.X(120),ch.h); g.restore();
    curve(g,ch,vv=>CLreq(ms(vv),S.m),120,340,C.green,2.4,{a:seg(a,0,.6)});
    U.dot(g,ch.X(v),ch.Y(cl),5.5,C.white,C.green,2);
    mark(g,ch,vs,C.red,'VS '+nf(vs),{top:ch.h-12});
    if(S.v<vs) U.pill(g,L(t2('below the stall speed','under stallfarten')),W*.5,yTop+H*.12,{al:'center',col:C.red}); },
  chip:S=>{ const V=ms(Math.max(S.v,kt(Vs(S.m)))), cl=CLreq(V,S.m); return [['CL',nf(cl,2)],[t2('Angle of attack','Angrepsvinkel'),nf(alpha(cl),1)+'°'],[t2('Stall speed','Stallfart'),fmtKt(kt(Vs(S.m)))]]; }},

 {k:'m-drag',t:t2('Two kinds of drag','To typer motstand'),
  d:t2('<em>Parasite drag</em> (skin friction, form and interference) grows with the square of the speed. <em>Induced drag</em>, the price of making lift, falls with the square of the speed, because at high speed the wing needs only a small angle of attack. Their sum is lowest at the <em>minimum drag speed, VMD</em>, where the two are equal.',
       '<em>Parasittmotstand</em> (friksjon, form og interferens) øker med farten i annen. <em>Indusert motstand</em>, prisen for å lage løft, faller med farten i annen, fordi vingen trenger liten angrepsvinkel i høy fart. Summen er minst ved <em>minste motstandsfart, VMD</em>, der de to er like store.'),
  fx:t2('Dp ∝ V²   ·   Di ∝ W² ÷ V²   ·   at VMD: Dp = Di and L/D is greatest','Dp ∝ V²   ·   Di ∝ W² ÷ V²   ·   ved VMD: Dp = Di og L/D er størst'),
  look:t2('Pink: parasite drag. Violet: induced drag. Amber: the total, with its lowest point at VMD. A heavier aircraft has more induced drag, so VMD moves to a higher speed.','Rosa: parasittmotstand. Fiolett: indusert motstand. Gult: summen, med laveste punkt ved VMD. Et tyngre fly har mer indusert motstand, så VMD flyttes til høyere fart.'),
  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'v',label:t2('Airspeed (EAS)','Fart (EAS)'),min:140,max:340,step:2,f:v=>fmtKt(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, b=box(W,H,X); const ch=chart(g,b.x,b.y,b.w,b.h,{x0:130,x1:340,y0:0,y1:90,xs:40,ys:20,xt:L(t2('airspeed, kt EAS','fart, kt EAS')),yt:L(t2('drag, kN','motstand, kN'))});
    const vm=kt(Vmd(S.m)), vs=kt(Vs(S.m));
    curve(g,ch,v=>Dpar(ms(v))/1000,130,340,COL.par,2,{a:seg(a,0,.4)});
    curve(g,ch,v=>v<vs?null:Dind(ms(v),S.m)/1000,130,340,COL.ind,2,{a:seg(a,.15,.55)});
    curve(g,ch,v=>v<vs?null:Dtot(ms(v),S.m)/1000,130,340,COL.tot,3,{a:seg(a,.35,.8)});
    mark(g,ch,vm,C.amber,'VMD '+nf(vm),{a:seg(a,.6,1)});
    const v=Math.max(S.v,vs), D=Dtot(ms(v),S.m)/1000; U.dot(g,ch.X(v),ch.Y(D),5.5,C.white,C.amber,2);
    const lx=ch.x+ch.w-8; U.txt(g,L(t2('total','total')),lx,ch.Y(Dtot(ms(338),S.m)/1000)-8,{al:'right',col:COL.tot,size:11.5,halo:true});
    U.txt(g,L(t2('parasite','parasitt')),lx,ch.Y(Dpar(ms(338))/1000)+16,{al:'right',col:COL.par,size:11.5,halo:true});
    U.txt(g,L(t2('induced','indusert')),ch.X(vs)+8,ch.Y(Dind(ms(vs+4),S.m)/1000)+18,{col:COL.ind,size:11.5,halo:true}); },
  chip:S=>{ const v=Math.max(S.v,kt(Vs(S.m))), V=ms(v); return [[t2('Parasite','Parasitt'),kN(Dpar(V))],[t2('Induced','Indusert'),kN(Dind(V,S.m))],['VMD',fmtKt(kt(Vmd(S.m)))]]; }},

 {k:'m-power',t:t2('Drag and power: VMD and VMP','Motstand og effekt: VMD og VMP'),
  d:t2('Power is drag times speed. Because it is multiplied by the speed, the power curve has its lowest point at a lower speed than the drag curve: the <em>minimum power speed, VMP</em>, about 0.76 × VMD. Least power means least fuel per hour (longest endurance for a propeller aircraft); least drag means the best glide and the steepest jet climb.',
       'Effekt er motstand ganger fart. Fordi den ganges med farten, har effektkurven sitt laveste punkt ved lavere fart enn motstandskurven: <em>minste effektfart, VMP</em>, omtrent 0,76 × VMD. Minst effekt betyr minst drivstoff per time (lengst utholdenhet for et propellfly); minst motstand betyr beste glidetall og brattest stigning for et jetfly.'),
  fx:t2('P = D × V   ·   VMP ≈ 0.76 × VMD   ·   at VMP: Di = 3 × Dp','P = D × V   ·   VMP ≈ 0,76 × VMD   ·   ved VMP: Di = 3 × Dp'),
  look:t2('Amber: drag required. Cyan: power required, the same drag multiplied by the speed. The power curve bottoms out first.','Gult: nødvendig motstand. Cyan: nødvendig effekt, samme motstand ganget med farten. Effektkurven når bunnen først.'),
  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, b=box(W,H,X,{r:X.ph?40:58}); const vs=kt(Vs(S.m));
    const ch=chart(g,b.x,b.y,b.w,b.h,{x0:130,x1:340,y0:0,y1:90,xs:40,ys:20,xt:L(t2('airspeed, kt EAS','fart, kt EAS')),yt:L(t2('drag, kN','motstand, kN'))});
    const Pmax=12; const PY=p=>ch.y+ch.h-p/Pmax*ch.h;
    for(let p=0;p<=Pmax;p+=4) U.txt(g,nf(p),ch.x+ch.w+5,PY(p)+3.5,{size:10,mono:true,col:C.cyan});
    U.txt(g,'MW',ch.x+ch.w+5,ch.y-7,{size:10.5,col:C.cyan,w:500});
    curve(g,ch,v=>v<vs?null:Dtot(ms(v),S.m)/1000,130,340,COL.tot,3,{a:seg(a,0,.5)});
    const pts=[]; for(let v=vs;v<=340;v+=2){ const P=Dtot(ms(v),S.m)*ms(v)/1e6; pts.push([ch.X(v),PY(P)]); } g.save(); g.globalAlpha=seg(a,.3,.8); U.poly(g,pts,COL.P,3); g.restore();
    const vm=kt(Vmd(S.m)), vp=kt(Vmp(S.m));
    mark(g,ch,vm,C.amber,'VMD '+nf(vm),{a:seg(a,.6,1)}); mark(g,ch,vp,C.cyan,'VMP '+nf(vp),{a:seg(a,.7,1),top:32});
    U.txt(g,L(t2('drag','motstand')),ch.x+ch.w-6,ch.Y(Dtot(ms(336),S.m)/1000)+16,{al:'right',col:COL.tot,size:11.5,halo:true});
    U.txt(g,L(t2('power','effekt')),ch.x+ch.w-6,PY(Dtot(ms(336),S.m)*ms(336)/1e6)-8,{al:'right',col:COL.P,size:11.5,halo:true}); },
  chip:S=>[['VMP',fmtKt(kt(Vmp(S.m)))],['VMD',fmtKt(kt(Vmd(S.m)))],[t2('Ratio','Forhold'),nf(Vmp(S.m)/Vmd(S.m),2)]]},

 {k:'m-speedstab',t:t2('Front and back of the drag curve','Forsiden og baksiden av motstandskurven'),
  d:t2('Hold the thrust and let a gust take a little speed away. Above VMD the drag falls as you slow, thrust is now larger than drag and the aircraft <em>speeds up again by itself</em>: speed stable. Below VMD the drag rises as you slow, so the aircraft <em>keeps slowing down</em>: speed unstable. On the back of the curve the pilot or the autothrust must work the thrust.',
       'Hold skyvekraften fast og la et vindkast ta litt fart. Over VMD faller motstanden når du blir langsommere, skyvekraften er nå større enn motstanden og flyet <em>øker farten igjen av seg selv</em>: fartsstabilt. Under VMD øker motstanden når du blir langsommere, så flyet <em>fortsetter å miste fart</em>: fartsustabilt. På baksiden av kurven må flygeren eller autothrust jobbe med skyvekraften.'),
  fx:t2('Above VMD: dD/dV > 0 → speed stable   ·   below VMD: dD/dV < 0 → speed unstable','Over VMD: dD/dV > 0 → fartsstabilt   ·   under VMD: dD/dV < 0 → fartsustabilt'),
  look:t2('The thrust line (blue) set equal to the drag at your speed. A gust knocks 10 kt off; watch the dot. Green arrows: it comes back. Red arrows: it runs away.','Skyvekraftlinjen (blå) satt lik motstanden ved valgt fart. Et vindkast tar 10 kt; følg prikken. Grønne piler: den kommer tilbake. Røde piler: den løper fra deg.'),
  ctl:[{k:'vs',label:t2('Trimmed speed (EAS)','Trimmet fart (EAS)'),min:160,max:320,step:5,f:v=>fmtKt(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, m=64000, b=box(W,H,X); const vsl=kt(Vs(m)), vm=kt(Vmd(m));
    const ch=chart(g,b.x,b.y,b.w,b.h,{x0:140,x1:330,y0:20,y1:80,xs:40,ys:20,xt:L(t2('airspeed, kt EAS','fart, kt EAS')),yt:L(t2('drag, kN','motstand, kN'))});
    g.save(); g.fillStyle='rgba(236,90,71,.08)'; g.fillRect(ch.X(140),ch.y,ch.X(vm)-ch.X(140),ch.h); g.fillStyle='rgba(113,204,147,.07)'; g.fillRect(ch.X(vm),ch.y,ch.x+ch.w-ch.X(vm),ch.h); g.restore();
    U.txt(g,L(t2('back side: unstable','baksiden: ustabil')),ch.X(141)+4,ch.y+16,{col:C.red,size:11,halo:true}); U.txt(g,L(t2('front side: stable','forsiden: stabil')),ch.x+ch.w-6,ch.y+16,{al:'right',col:C.green,size:11,halo:true});
    curve(g,ch,v=>v<vsl?null:Dtot(ms(v),m)/1000,140,330,COL.tot,3);
    mark(g,ch,vm,C.amber,'VMD',{top:34});
    const v0=S.vs, T=Dtot(ms(Math.max(v0,vsl)),m)/1000; U.line(g,ch.x,ch.Y(T),ch.x+ch.w,ch.Y(T),COL.T,2,[7,4]); U.txt(g,L(t2('thrust','skyvekraft')),ch.x+6,ch.Y(T)-6,{col:COL.T,size:11,halo:true});
    /* the disturbance: knocked 10 kt slow, then it either recovers or diverges */
    const per=6, tt=(X.tm%per)/per, stable=v0>vm; let v;
    if(tt<.15) v=v0; else { const k=(tt-.15)/.85; v=stable?v0-10*Math.exp(-4*k):Math.max(vsl+1,v0-10-k*(v0-vsl-8)); }
    v=Math.max(v,vsl+.5); const y=ch.Y(Dtot(ms(v),m)/1000);
    U.dot(g,ch.X(v0),ch.Y(T),4,null,C.white,1.5);
    U.dot(g,ch.X(v),y,6,C.white,stable?C.green:C.red,2.5);
    if(tt>.2){ const dir=stable?1:-1, col=stable?C.green:C.red; U.arrow(g,ch.X(v),y-16,ch.X(v)+dir*28,y-16,col,{lw:2.5,head:9}); }
    U.pill(g,stable?L(t2('speed stable: comes back','fartsstabil: kommer tilbake')):L(t2('speed unstable: keeps slowing','fartsustabil: fortsetter å miste fart')),ch.x+ch.w/2,ch.y+ch.h-18,{al:'center',col:stable?C.green:C.red,size:12}); },
  chip:S=>{ const vm=kt(Vmd(64000)); return [['VMD',fmtKt(vm)],[t2('Trimmed at','Trimmet ved'),fmtKt(S.vs)],[t2('Side','Side'),S.vs>vm?L(t2('front','forsiden')):L(t2('back','baksiden')),S.vs>vm?'ok':'warn']]; }}
 ]};

/* =====================================================================================
   CHAPTER 2 · CLIMB AND DESCENT  (081 08 02)
   ===================================================================================== */
const ch2={k:'climb',lo:'081 08',t:t2('Climb and descent','Stigning og nedstigning'),
 d:t2('Weight split along and across the path, what sets the climb angle and the climb rate, and the glide.','Vekten delt langs og på tvers av banen, hva som bestemmer stigevinkel og stigehastighet, og glidningen.'),
 S:{g:6,m:64000,T:100,h:20000,w:0,v:250},
 steps:[
 {k:'m-cforces',t:t2('Forces in a steady climb','Kreftene i en stabil stigning'),
  d:t2('On a climbing path the weight still points straight down, so split it in two: <em>W·cos γ</em> across the path, which the lift carries, and <em>W·sin γ</em> backwards along the path, which the thrust must carry <em>on top of the drag</em>. In a climb lift is slightly <em>less</em> than the weight, and thrust is more than drag.',
       'På en stigende bane peker vekten fortsatt rett ned, så del den i to: <em>W·cos γ</em> på tvers av banen, som løftet bærer, og <em>W·sin γ</em> bakover langs banen, som skyvekraften må bære <em>i tillegg til motstanden</em>. I stigning er løftet litt <em>mindre</em> enn vekten, og skyvekraften større enn motstanden.'),
  fx:t2('L = W·cos γ   ·   T = D + W·sin γ   ·   sin γ = (T − D) ÷ W','L = W·cos γ   ·   T = D + W·sin γ   ·   sin γ = (T − D) ÷ W'),
  look:t2('The weight (white) split into its two parts (dashed). Lift balances the part across the path; thrust balances drag plus the part along the path.','Vekten (hvit) delt i sine to deler (stiplet). Løftet balanserer delen på tvers av banen; skyvekraften balanserer motstanden pluss delen langs banen.'),
  ctl:[{k:'g',label:t2('Climb angle γ','Stigevinkel γ'),min:0,max:20,step:.5,f:v=>nf(v,1)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, gm=S.g, ph=X.ph, cx=ph?W*.5:W*.34, cy=ph?H*.42:H*.56, sc=ph?H*.22:H*.3, cg=Math.cos(gm*D2R), sg=Math.sin(gm*D2R), D=0.064, pa=-gm, span=ph?W*.45:W*.3;
    U.line(g,cx-cg*span,cy+sg*span,cx+cg*span,cy-sg*span,'rgba(127,178,229,.4)',1.4,[6,6]);
    U.line(g,cx-span,cy,cx+span,cy,'rgba(255,255,255,.12)',1);
    arc(g,cx,cy,span*.8,-gm,0,C.amber,'γ '+nf(gm,1)+'°',{off:14});
    g.save(); g.globalAlpha=.45; jetSide(g,cx,cy,span*.9,gm+2.5,{shadow:false}); g.restore(); U.dot(g,cx,cy,4,C.white);
    const k1=seg(a,0,.4), k2=seg(a,.3,.7), k3=seg(a,.6,1);
    vec(g,cx,cy,90,sc*k1,COL.W,'W',{off:16});
    vec(g,cx,cy,90+gm,cg*sc*k2,'rgba(244,247,249,.6)','',{dash:[5,4],lw:2});
    const e=[cx-Math.sin(gm*D2R)*cg*sc,cy+cg*cg*sc]; U.txt(g,'W·cos γ',e[0]-10,e[1]+6,{al:'right',size:11.5,col:'rgba(244,247,249,.8)',w:700,halo:true,a:k2});
    vec(g,cx,cy,180+pa,sg*sc*2*k2,'rgba(244,247,249,.6)','',{dash:[5,4],lw:2});
    U.txt(g,'W·sin γ',cx-cg*sg*sc*2-6,cy+sg*sg*sc*2+20,{al:'right',size:11.5,col:'rgba(244,247,249,.8)',w:700,halo:true,a:k2});
    vec(g,cx,cy,-90+pa,cg*sc*k3,COL.L,'L');
    vec(g,cx,cy,pa,(D+sg)*sc*2*k3,COL.T,'T',{off:14});
    /* the two balances, as bars */
    const bx=ph?16:W*.66, bw=ph?W-32:W*.3, by=ph?H*.72:H*.24, bh=14*U.fs, gap=ph?60*U.fs:62*U.fs, mx=1.1, sx=v=>bw*v/mx;
    const bar=(y,parts,title)=>{ U.txt(g,title,bx,y-8,{size:11.5,col:C.ink,w:600}); let x=bx; parts.forEach(([v,col,lab])=>{ const w=sx(v)*k3; g.fillStyle=col; g.fillRect(x,y,w,bh); if(lab&&w>30) U.txt(g,lab,x+4,y+bh-3.5,{size:10,col:'#0c1319',w:700,mono:true}); x+=w; }); };
    U.txt(g,L(t2('across the path','på tvers av banen')),bx,by-30*U.fs,{size:10.5,col:C.dim,mono:true});
    bar(by,[[cg,COL.L,'L']],L(t2('lift','løft'))); bar(by+bh+4,[[cg,'rgba(244,247,249,.75)','W·cos γ']],'');
    const by2=by+gap+bh*2;
    U.txt(g,L(t2('along the path (×4)','langs banen (×4)')),bx,by2-30*U.fs,{size:10.5,col:C.dim,mono:true});
    bar(by2,[[(D+sg)*4,COL.T,'T']],L(t2('thrust','skyvekraft'))); bar(by2+bh+4,[[D*4,COL.D,'D'],[sg*4,'rgba(244,247,249,.75)','W·sin γ']],''); },
  chip:S=>{ const g=S.g*D2R; return [['L ÷ W',nf(Math.cos(g),3)],['T ÷ W',nf(0.064+Math.sin(g),3)],[t2('Gradient','Gradient'),nf(Math.tan(g)*100,1)+' %']]; }},

 {k:'m-vxvy',t:t2('Best angle and best rate: Vx and Vy','Beste vinkel og beste rate: Vx og Vy'),
  d:t2('The climb <em>angle</em> depends on excess <em>thrust</em> (T − D): the most gradient comes at <em>Vx</em>. The climb <em>rate</em> depends on excess <em>power</em> (T − D)·V: the most feet per minute comes at <em>Vy</em>. For a jet, whose thrust hardly changes with speed, Vx is VMD and Vy is well above it. More mass or a hotter, higher airfield shrinks both.',
       'Stige<em>vinkelen</em> avhenger av overskudd av <em>skyvekraft</em> (T − D): mest gradient får du ved <em>Vx</em>. Stige<em>hastigheten</em> avhenger av overskudd av <em>effekt</em> (T − D)·V: flest fot per minutt får du ved <em>Vy</em>. For et jetfly, der skyvekraften nesten ikke endrer seg med farten, er Vx lik VMD og Vy godt over. Mer masse eller en varmere, høyere flyplass minker begge.'),
  fx:t2('sin γ = (T − D) ÷ W → max at Vx   ·   ROC = (T − D)·V ÷ W → max at Vy   ·   Vy > Vx','sin γ = (T − D) ÷ W → maks ved Vx   ·   ROC = (T − D)·V ÷ W → maks ved Vy   ·   Vy > Vx'),
  look:t2('Top: thrust available (blue) and drag (amber); the shaded gap is excess thrust, widest at Vx. Bottom: the rate of climb, highest at Vy.','Øverst: tilgjengelig skyvekraft (blå) og motstand (gul); det skraverte gapet er overskudd av skyvekraft, bredest ved Vx. Nederst: stigehastigheten, høyest ved Vy.'),
  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'T',label:t2('Thrust available (both engines)','Tilgjengelig skyvekraft (begge motorer)'),min:60,max:160,step:5,f:v=>nf(v)+' kN'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, T=S.T*1000, m=S.m, vs=kt(Vs(m)), Wt=m*G0, l=(X.ph?44:58)*U.fs, w=W-l-18, h1=H*.3;
    const c1=chart(g,l,58*U.fs,w,h1,{x0:140,x1:340,y0:0,y1:170,xs:40,ys:40,yt:L(t2('force, kN','kraft, kN'))});
    let bx=vs, bg_=-1, by=vs, br=-1; for(let v=vs;v<=340;v+=1){ const ex=T-Dtot(ms(v),m); if(ex>bg_){ bg_=ex; bx=v; } const r=ex*ms(v); if(r>br){ br=r; by=v; } }
    g.save(); g.globalAlpha=.18*seg(a,.3,.7); g.fillStyle=C.green; g.beginPath(); let st=false; for(let v=vs;v<=340;v+=2){ const d=Dtot(ms(v),m)/1000; if(d>S.T) continue; const x=c1.X(v); st?g.lineTo(x,c1.Y(d)):(g.moveTo(x,c1.Y(S.T)),g.lineTo(x,c1.Y(d)),st=true); }
    for(let v=340;v>=vs;v-=2){ const d=Dtot(ms(v),m)/1000; if(d>S.T) continue; g.lineTo(c1.X(v),c1.Y(S.T)); } g.closePath(); g.fill(); g.restore();
    U.line(g,c1.x,c1.Y(S.T),c1.x+c1.w,c1.Y(S.T),COL.T,2.5); curve(g,c1,v=>v<vs?null:Dtot(ms(v),m)/1000,140,340,COL.tot,2.5);
    if(bg_>0) mark(g,c1,bx,C.green,'Vx '+nf(bx));
    U.txt(g,L(t2('thrust available','tilgjengelig skyvekraft')),c1.x+c1.w-6,c1.Y(S.T)-6,{al:'right',col:COL.T,size:11,halo:true});
    U.txt(g,L(t2('drag','motstand')),c1.x+c1.w-6,c1.Y(Dtot(ms(336),m)/1000)+15,{al:'right',col:COL.tot,size:11,halo:true});
    const y2=58*U.fs+h1+34*U.fs, h2=H-y2-(X.ph?40:44)*U.fs; const rocMax=Math.max(500,Math.ceil(fpm(br/Wt)/1000)*1000+500);
    const c2=chart(g,l,y2,w,h2,{x0:140,x1:340,y0:0,y1:rocMax,xs:40,ys:rocMax>4000?2000:1000,xt:L(t2('airspeed, kt EAS','fart, kt EAS')),yt:L(t2('rate of climb, ft/min','stigehastighet, ft/min'))});
    curve(g,c2,v=>{ if(v<vs) return null; const r=(T-Dtot(ms(v),m))*ms(v)/Wt; return r>0?fpm(r):null; },140,340,C.cyan,2.6,{a:seg(a,.3,.8)});
    if(br>0) mark(g,c2,by,C.cyan,'Vy '+nf(by),{a:seg(a,.6,1)}); else U.pill(g,L(t2('no excess thrust: cannot climb','ingen overskudd av skyvekraft: kan ikke stige')),W/2,y2+h2/2,{al:'center',col:C.red}); },
  chip:S=>{ const T=S.T*1000, m=S.m, vs=kt(Vs(m)); let bg=-1e9, br=-1e9, bx=0, by=0; for(let v=vs;v<=340;v++){ const ex=T-Dtot(ms(v),m); if(ex>bg){ bg=ex; bx=v; } if(ex*ms(v)>br){ br=ex*ms(v); by=v; } }
    return [['Vx',fmtKt(bx)+' · '+nf(Math.max(0,bg/(m*G0)*100),1)+' %'],['Vy',fmtKt(by)+' · '+nf(Math.max(0,fpm(br/(m*G0))))+' ft/min']]; }},

 {k:'m-glide',t:t2('The glide','Glidningen'),
  d:t2('With no thrust, a component of the weight pulls the aircraft along the path. The glide angle is set by drag over lift, so the <em>glide ratio equals L/D</em> and the flattest glide is at <em>VMD</em>. Mass does not change the distance, only the speed: a heavy aircraft glides as far, just faster. A headwind shortens the distance over the ground, a tailwind stretches it.',
       'Uten skyvekraft er det en del av vekten som drar flyet langs banen. Glidevinkelen bestemmes av motstand delt på løft, så <em>glidetallet er lik L/D</em>, og flatest glidning får du ved <em>VMD</em>. Massen endrer ikke distansen, bare farten: et tungt fly glir like langt, bare fortere. Motvind korter distansen over bakken, medvind forlenger den.'),
  fx:t2('tan γ = D ÷ L = 1 ÷ (L/D)   ·   distance in still air = height × L/D','tan γ = D ÷ L = 1 ÷ (L/D)   ·   distanse i stille luft = høyde × L/D'),
  look:t2('The glide from your height to the ground at the best glide speed. The dashed line is the still-air glide; the solid line includes the wind.','Glidningen fra valgt høyde til bakken ved beste glidefart. Den stiplede linjen er glidningen i stille luft; den heltrukne tar med vinden.'),
  ctl:[{k:'h',label:t2('Height','Høyde'),min:2000,max:40000,step:1000,f:v=>nf(v)+' ft'},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'w',label:t2('Wind (− head, + tail)','Vind (− mot, + med)'),min:-80,max:80,step:5,f:v=>(v>0?'+':'')+nf(v)+' kt'}],
  draw(g,W,H,S,X){ const yg=H*.82; sky(g,W,H,yg); const a=X.a, ld=LDmax, dist=S.h/6076.1*ld, vg=kt(Vmd(S.m)), dg=dist*(1+S.w/vg);
    const maxNM=Math.max(dist,dg)*1.12, x0=W*.08, sx=(W*.88)/maxNM, ytop=yg-(H*.62);
    const yAt=f=>yg-(yg-ytop)*(1-f);
    U.line(g,x0,ytop,x0+dist*sx,yg,'rgba(244,247,249,.4)',1.6,[6,5]);
    const col=S.w===0?C.amber:(S.w<0?C.red:C.green); U.line(g,x0,ytop,x0+dg*sx,yg,col,2.6,null,seg(a,0,.5));
    const k=((X.tm/7)%1); jetSide(g,x0+(dg*sx)*k,ytop+(yg-ytop)*k,Math.min(W*.1,80),-Math.atan((yg-ytop)/(dg*sx))*R2D,{shadow:false});
    U.dot(g,x0+dg*sx,yg,4,col); U.pill(g,nf(dg)+' NM',x0+dg*sx,yg-16,{al:'center',col,size:11,fit:W});
    U.txt(g,nf(S.h)+' ft',x0+6,ytop+18,{col:C.white,size:12,mono:true,halo:true});
    for(let n=0;n<=maxNM;n+=(maxNM>80?20:10)){ U.line(g,x0+n*sx,yg,x0+n*sx,yg+6,'rgba(255,255,255,.4)',1); U.txt(g,nf(n),x0+n*sx,yg+18,{al:'center',size:10,mono:true,col:C.dim}); }
    U.txt(g,'NM',W-10,yg+18,{al:'right',size:10.5,col:C.dim});
    note(g,W-10,56,[{s:'L/D max '+nf(ld,1)+'   VMD '+nf(vg)+' kt',col:C.amber},{s:L(t2('still air ','stille luft '))+nf(dist)+' NM'},{s:L(t2('with wind ','med vind '))+nf(dg)+' NM',col:S.w<0?C.red:S.w>0?C.green:C.ink}],{right:true}); },
  chip:S=>{ const d=S.h/6076.1*LDmax, vg=kt(Vmd(S.m)); return [[t2('Glide ratio','Glidetall'),'1 : '+nf(LDmax,1)],[t2('Best glide speed','Beste glidefart'),fmtKt(vg)],[t2('Over the ground','Over bakken'),nf(d*(1+S.w/vg))+' NM']]; }}
 ]};

/* =====================================================================================
   CHAPTER 3 · THE TURN  (081 08 03)
   ===================================================================================== */
const ch3={k:'turn',lo:'081 08',t:t2('The turn','Svingen'),
 d:t2('Tilting the lift to turn: load factor, stall speed, radius and rate.','Løftet tippes for å svinge: lastfaktor, stallfart, radius og svingrate.'),
 S:{phi:30,m:64000,tas:250},
 steps:[
 {k:'m-turnn',t:t2('Bank and load factor','Krengning og lastfaktor'),
  d:t2('To turn, the aircraft banks and tilts its lift. The vertical part must still hold the weight, so the total lift must <em>grow</em>; the horizontal part pulls the aircraft round the turn. The ratio of lift to weight is the <em>load factor n = 1 ÷ cos φ</em>: 1.15 g at 30°, 1.41 g at 45°, 2 g at 60°.',
       'For å svinge krenger flyet og tipper løftet. Den loddrette delen må fortsatt bære vekten, så det totale løftet må <em>øke</em>; den vannrette delen trekker flyet rundt svingen. Forholdet mellom løft og vekt er <em>lastfaktoren n = 1 ÷ cos φ</em>: 1,15 g ved 30°, 1,41 g ved 45°, 2 g ved 60°.'),
  fx:t2('L·cos φ = W   ·   L·sin φ = m·V² ÷ r   ·   n = L ÷ W = 1 ÷ cos φ','L·cos φ = W   ·   L·sin φ = m·V² ÷ r   ·   n = L ÷ W = 1 ÷ cos φ'),
  look:t2('The aircraft from behind in a level turn. Lift (green) splits into a vertical part that balances the weight and a horizontal part that turns the aircraft.','Flyet sett bakfra i en plan sving. Løftet (grønt) deles i en loddrett del som balanserer vekten og en vannrett del som svinger flyet.'),
  ctl:[{k:'phi',label:t2('Bank angle φ','Krengning φ'),min:0,max:75,step:1,f:v=>nf(v)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, p=S.phi*D2R, n=1/Math.cos(p), cx=W*.5, cy=H*.64, sc=H*.27;
    U.line(g,W*.08,cy,W*.92,cy,'rgba(255,255,255,.12)',1); U.line(g,cx,cy-H*.45,cx,cy+H*.4,'rgba(255,255,255,.08)',1);
    jetRear(g,cx,cy,Math.min(W*.26,H*.42),S.phi);
    const k1=seg(a,0,.4), k2=seg(a,.4,.9);
    vec(g,cx,cy,90,sc*k1,COL.W,'W');
    const lx=cx+Math.sin(p)*n*sc, ly=cy-Math.cos(p)*n*sc;
    vec(g,cx,cy,-90+S.phi,n*sc*k1,COL.L,'L = '+nf(n,2)+' W',{al:'left',dx:6});
    if(S.phi>2){ U.line(g,cx,cy,cx,cy-sc*k2,'rgba(113,204,147,.55)',2,[5,4]); U.line(g,cx,cy-sc,lx,ly,'rgba(113,204,147,.55)',2,[5,4]);
      vec(g,cx,cy,0,Math.sin(p)*n*sc*k2,C.amber,L(t2('turns','svinger')),{lw:2.5,size:11.5,al:'left',off:8});
      arc(g,cx,cy,sc*.55,-90,-90+S.phi,C.amber,'φ',{off:10}); } },
  chip:S=>{ const n=1/Math.cos(S.phi*D2R); return [[t2('Load factor','Lastfaktor'),nf(n,2)+' g',n>2.5?'warn':''],[t2('Extra lift','Ekstra løft'),'+'+nf((n-1)*100)+' %']]; }},

 {k:'m-turnvs',t:t2('The stall speed rises in a turn','Stallfarten øker i sving'),
  d:t2('More lift at the same CLmax needs more speed. The stall speed in a turn is the level stall speed times <em>√n</em>: about 7 % higher at 30°, 19 % at 45° and 41 % at 60°. The wing still stalls at the same critical angle of attack.',
       'Mer løft ved samme CLmax krever mer fart. Stallfarten i sving er stallfarten i plan flyging ganger <em>√n</em>: omtrent 7 % høyere ved 30°, 19 % ved 45° og 41 % ved 60°. Vingen staller fortsatt ved samme kritiske angrepsvinkel.'),
  fx:t2('VS turn = VS × √n = VS ÷ √cos φ','VS sving = VS × √n = VS ÷ √cos φ'),
  look:t2('The stall speed against bank angle for your mass. The dot is your bank; the curve climbs steeply past 45°.','Stallfarten mot krengning for valgt masse. Prikken er krengningen din; kurven stiger bratt etter 45°.'),
  ctl:[{k:'phi',label:t2('Bank angle φ','Krengning φ'),min:0,max:75,step:1,f:v=>nf(v)+'°'},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, b=box(W,H,X); const v1=kt(Vs(S.m));
    const ch=chart(g,b.x,b.y,b.w,b.h,{x0:0,x1:75,y0:100,y1:300,xs:15,ys:50,xf:v=>nf(v)+'°',xt:L(t2('bank angle','krengning')),yt:L(t2('stall speed, kt EAS','stallfart, kt EAS'))});
    curve(g,ch,p=>v1/Math.sqrt(Math.cos(p*D2R)),0,75,C.red,3,{a:seg(a,0,.7)});
    U.line(g,ch.x,ch.Y(v1),ch.x+ch.w,ch.Y(v1),'rgba(236,90,71,.4)',1,[4,4]); U.txt(g,L(t2('wings level ','vingene vannrett '))+nf(v1),ch.x+6,ch.Y(v1)+15,{col:C.red,size:11,halo:true});
    const vv=v1/Math.sqrt(Math.cos(S.phi*D2R)); U.dot(g,ch.X(S.phi),ch.Y(vv),6,C.white,C.red,2.5);
    U.pill(g,nf(vv)+' kt',ch.X(S.phi),ch.Y(vv)-20,{al:'center',col:C.red,fit:W}); },
  chip:S=>{ const v1=kt(Vs(S.m)), n=1/Math.cos(S.phi*D2R); return [[t2('Level stall','Stall plant'),fmtKt(v1)],[t2('In the turn','I svingen'),fmtKt(v1*Math.sqrt(n))],['√n',nf(Math.sqrt(n),3)]]; }},

 {k:'m-turnr',t:t2('Radius and rate of turn','Svingradius og svingrate'),
  d:t2('The radius grows with the <em>square of the true airspeed</em> and shrinks with bank; the rate of turn grows with bank and falls with speed. A rate-one turn (3° per second, two minutes for 360°) needs a bank of about <em>TAS ÷ 10 + 7</em> degrees.',
       'Radien øker med <em>sann fart i annen</em> og minker med krengningen; svingraten øker med krengningen og faller med farten. En standardsving (3° per sekund, to minutter for 360°) krever en krengning på omtrent <em>TAS ÷ 10 + 7</em> grader.'),
  fx:t2('r = V² ÷ (g·tan φ)   ·   ω = g·tan φ ÷ V   ·   rate one: φ ≈ TAS/10 + 7','r = V² ÷ (g·tan φ)   ·   ω = g·tan φ ÷ V   ·   standardsving: φ ≈ TAS/10 + 7'),
  look:t2('The turn from above, drawn to scale with a 1 NM grid. The ghost circle is a rate-one turn at the same speed.','Svingen sett ovenfra, i målestokk med et rutenett på 1 NM. Den svake sirkelen er en standardsving ved samme fart.'),
  ctl:[{k:'tas',label:t2('True airspeed','Sann fart'),min:100,max:450,step:5,f:v=>fmtKt(v)},{k:'phi',label:t2('Bank angle φ','Krengning φ'),min:5,max:60,step:1,f:v=>nf(v)+'°'}],
  draw(g,W,H,S,X){ bg(g,W,H); const a=X.a, V=ms(S.tas), p=Math.max(1,S.phi)*D2R, r=V*V/(G0*Math.tan(p)), rNM=r/1852, w=G0*Math.tan(p)/V*R2D;
    const r1=V/(3*D2R), r1NM=r1/1852;
    const cx=W*.5, cy=H*.52, scale=(Math.min(W,H)*.4)/Math.max(rNM,r1NM,0.5);
    g.save(); g.strokeStyle='rgba(200,215,225,.07)'; g.lineWidth=1; for(let i=-20;i<=20;i++){ const x=cx+i*scale, y=cy+i*scale; if(x>0&&x<W){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); } if(y>0&&y<H){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); } } g.restore();
    g.save(); g.strokeStyle='rgba(127,198,238,.3)'; g.setLineDash([4,6]); g.beginPath(); g.arc(cx,cy,r1NM*scale,0,7); g.stroke(); g.restore();
    g.save(); g.strokeStyle=C.amber; g.lineWidth=2.6; g.globalAlpha=seg(a,0,.6); g.beginPath(); g.arc(cx,cy,rNM*scale,0,7); g.stroke(); g.restore();
    const th=(X.tm*w*D2R)%(Math.PI*2), px=cx+Math.cos(th)*rNM*scale, py=cy+Math.sin(th)*rNM*scale;
    U.line(g,cx,cy,px,py,'rgba(240,180,64,.5)',1.2,[3,3]); U.dot(g,cx,cy,3,C.amber);
    jetTop(g,px,py,th*R2D+180,Math.max(10,Math.min(22,W*.03)),C.white);
    U.txt(g,'r '+nf(rNM,2)+' NM',cx+6,cy-8,{col:C.amber,size:12,mono:true,halo:true});
    note(g,12,H-12,[{s:L(t2('rate ','svingrate '))+nf(w,2)+' °/s',col:C.amber},{s:L(t2('360° in ','360° på '))+nf(360/w)+' s'},{s:L(t2('rate one needs ','standardsving krever '))+nf(Math.atan(V*3*D2R/G0)*R2D)+'°',col:C.blue}],{bottom:true}); },
  chip:S=>{ const V=ms(S.tas), p=S.phi*D2R; return [[t2('Radius','Radius'),nf(V*V/(G0*Math.tan(p))/1852,2)+' NM'],[t2('Rate','Svingrate'),nf(G0*Math.tan(p)/V*R2D,2)+' °/s'],[t2('Rate-one bank','Krengning standardsving'),nf(Math.atan(V*3*D2R/G0)*R2D)+'°']]; }}
 ]};

/* ------------------------------- the reading ------------------------------- */
const spec={
 model:t2('Go through the chapters in order, the same order as the EASA 081 syllabus. Each step shows one principle; change the values beside it and use <b>Next</b> or <b>Play</b>.','Gå gjennom kapitlene i rekkefølge, samme rekkefølge som EASA 081-pensumet. Hvert steg viser ett prinsipp; endre verdiene ved siden av og bruk <b>Neste</b> eller <b>Spill av</b>.'),
 theory:{
  'm-four':{more:[t2('“Steady” means unaccelerated. A steady climb, a steady descent and a steady turn are also equilibria of a kind, but in a turn the lift must also supply the force that bends the path, and in a climb the weight is split along and across the path.','«Stabil» betyr uten akselerasjon. En stabil stigning, nedstigning og sving er også en slags likevekt, men i sving må løftet også gi kraften som bøyer banen, og i stigning deles vekten langs og på tvers av banen.')],
   tip:t2('The exam often asks for the ratio W ÷ T in level flight: it is L/D, because L = W and T = D.','Eksamen spør ofte om forholdet W ÷ T i plan flyging: det er L/D, fordi L = W og T = D.')},
  'm-aoa':{more:[t2('For each angle of attack there is one indicated (equivalent) airspeed at which the aircraft flies level at a given weight. That is why the speed tape works as an angle-of-attack indicator in steady flight, and why the stall speed is given in IAS and rises with weight (VS ∝ √W).','For hver angrepsvinkel er det én indikert (ekvivalent) fart der flyet flyr plant ved en gitt vekt. Derfor fungerer fartsmåleren som angrepsvinkelindikator i stabil flyging, og derfor oppgis stallfarten i IAS og øker med vekten (VS ∝ √W).')],
   tip:t2('Double the weight and the stall speed rises by √2, about 41 %. A 10 % heavier aircraft stalls about 5 % faster.','Dobler du vekten, øker stallfarten med √2, omtrent 41 %. Et fly som er 10 % tyngre staller omtrent 5 % fortere.')},
  'm-drag':{more:[t2('Parasite drag has three parts: skin friction, form (pressure) drag and interference drag where parts meet. Induced drag comes from the wingtip vortices and the downwash they cause: it tilts the lift backwards. Induced drag falls with a larger aspect ratio and with ground effect.','Parasittmotstand har tre deler: friksjon, formmotstand (trykkmotstand) og interferensmotstand der delene møtes. Indusert motstand kommer fra vingetippvirvlene og nedvasken de lager: den tipper løftet bakover. Indusert motstand minker med større sideforhold og i bakkeeffekt.')],
   tip:t2('At VMD the induced and parasite drag are equal, and L/D is at its maximum. VMD rises with √W.','Ved VMD er indusert motstand og parasittmotstand like store, og L/D er størst. VMD øker med √W.')},
  'm-power':{more:[t2('A piston-propeller aircraft gives roughly constant power, so its best endurance is near VMP and its best range near VMD. A jet gives roughly constant thrust and burns fuel in proportion to thrust, so its best endurance is near VMD and its best range at about 1.32 × VMD (where the ratio √CL ÷ CD is greatest).','Et stempelmotorfly med propell gir omtrent konstant effekt, så beste utholdenhet ligger nær VMP og beste rekkevidde nær VMD. Et jetfly gir omtrent konstant skyvekraft og bruker drivstoff i forhold til skyvekraften, så beste utholdenhet ligger nær VMD og beste rekkevidde ved omtrent 1,32 × VMD (der forholdet √CL ÷ CD er størst).')],
   tip:t2('Endurance: propeller at VMP, jet at VMD. Range: propeller at VMD, jet at 1.32 × VMD.','Utholdenhet: propell ved VMP, jet ved VMD. Rekkevidde: propell ved VMD, jet ved 1,32 × VMD.')},
  'm-speedstab':{more:[t2('On the back of the drag curve the speed is unstable: the slower you go, the more thrust you need. This is the region of the approach in a jet, which is why speed must be watched closely there and why autothrust is used.','På baksiden av motstandskurven er farten ustabil: jo langsommere du flyr, jo mer skyvekraft trenger du. Her ligger innflygingen i et jetfly, og derfor må farten følges nøye der og autothrust brukes.')],
   tip:t2('Speed stable means: a small speed change creates a force that brings the speed back.','Fartsstabil betyr: en liten fartsendring lager en kraft som bringer farten tilbake.')},
  'm-cforces':{more:[t2('Because the climb angle of an airliner is small, cos γ is close to 1 and lift is only a little less than weight. The climb itself is paid for entirely by the thrust: every kilonewton of excess thrust becomes gradient.','Fordi stigevinkelen til et trafikkfly er liten, er cos γ nær 1 og løftet bare litt mindre enn vekten. Selve stigningen betales helt av skyvekraften: hver kilonewton overskudd av skyvekraft blir gradient.')],
   tip:t2('In a steady climb L < W and T > D. In a steady descent L < W and T < D.','I stabil stigning er L < W og T > D. I stabil nedstigning er L < W og T < D.')},
  'm-vxvy':{more:[t2('Vx gives the most height for the distance flown, for obstacle clearance. Vy gives the most height for the time flown, to reach the cruise level quickly. With altitude Vx rises and Vy falls (in IAS) until they meet at the absolute ceiling, where no excess thrust is left.','Vx gir mest høyde for distansen du flyr, for å klare hindringer. Vy gir mest høyde for tiden du flyr, for å nå marsjhøyden raskt. Med høyden øker Vx og Vy faller (i IAS) til de møtes ved absolutt topphøyde, der det ikke er noe overskudd av skyvekraft igjen.')],
   tip:t2('A headwind steepens the climb gradient over the ground but does not change the rate of climb.','Motvind gjør stigegradienten over bakken brattere, men endrer ikke stigehastigheten.')},
  'm-glide':{more:[t2('Flaps, gear and a windmilling engine add drag, lower L/D and shorten the glide. Flying faster or slower than the best glide speed also shortens it. In a headwind it pays to fly a little faster than VMD, in a tailwind a little slower.','Klaffer, understell og en motor som vindmøller gir mer motstand, lavere L/D og kortere glidning. Å fly fortere eller langsommere enn beste glidefart korter den også. I motvind lønner det seg å fly litt fortere enn VMD, i medvind litt langsommere.')],
   tip:t2('Mass changes the best glide speed (∝ √W), not the glide angle or the still-air distance.','Massen endrer beste glidefart (∝ √W), ikke glidevinkelen eller distansen i stille luft.')},
  'm-turnn':{more:[t2('In a level turn the pilot pulls back to raise the angle of attack and get the extra lift. If the bank is increased without more lift, the vertical part of the lift falls below the weight and the aircraft descends.','I en plan sving trekker flygeren tilbake for å øke angrepsvinkelen og få det ekstra løftet. Økes krengningen uten mer løft, blir den loddrette delen av løftet mindre enn vekten, og flyet synker.')],
   tip:t2('n depends only on the bank angle in a level turn: not on the speed, the mass or the type.','n avhenger bare av krengningen i en plan sving: ikke av farten, massen eller flytypen.')},
  'm-turnvs':{more:[t2('A steep turn near the stall speed is dangerous: at 60° bank an aircraft that stalls at 130 kt wings level stalls at about 184 kt. The same √n rule gives the manoeuvring speed: VA = VS × √(limit load factor).','En bratt sving nær stallfarten er farlig: ved 60° krengning staller et fly som staller ved 130 kt med vingene vannrett, ved omtrent 184 kt. Den samme √n-regelen gir manøvreringsfarten: VA = VS × √(grenselastfaktor).')],
   tip:t2('Stall speed in a turn = VS × √n. At 60°, n = 2 and the stall speed rises by 41 %.','Stallfart i sving = VS × √n. Ved 60° er n = 2, og stallfarten øker med 41 %.')},
  'm-turnr':{more:[t2('At the same bank angle, doubling the true airspeed gives four times the radius and half the rate of turn. That is why jets turn wide at altitude, where the TAS is high, even at normal bank angles, and why bank is limited to about 25–30° in normal operations.','Ved samme krengning gir dobbel sann fart fire ganger så stor radius og halv svingrate. Derfor svinger jetfly vidt i høyden, der TAS er høy, selv med vanlig krengning, og derfor er krengningen begrenset til omtrent 25–30° i normal drift.')],
   tip:t2('Rate one = 3 °/s = 360° in 2 min. Bank for rate one ≈ TAS/10 + 7 (in kt).','Standardsving = 3 °/s = 360° på 2 min. Krengning for standardsving ≈ TAS/10 + 7 (i kt).')}
 }};

K.reg('forces',[ch1,ch2,ch3],spec);
})();
