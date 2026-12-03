/* NORDAP – aero-mech.js: "Step by step" for Forces in flight (EASA 081 08 Flight mechanics, with 081 01 total drag).
   Three chapters in syllabus order: straight and level flight, climb and descent, the turn.
   Every number comes from aerokit.js (one typical twin jet). Teaching values only. */
(function(){
'use strict';
const K=window.AEROKIT; if(!K) return;
const {U,C,D2R,R2D,G0,L,nf,t2,M,kt,ms,fpm,CLreq,alpha,Dpar,Dind,Dtot,Vmd,Vmp,Vs,LDmax,bg,sky,tape,bar,jetSide,jetRear,jetTop,chart,curve,vec,note,arc,mark,fmtKt,kN}=K;
const seg=U.seg;
const tn=m=>nf(m/1000,1)+' t';
/* chart box that leaves room for the axis words */
const box=(W,H,X,o)=>{ o=o||{}; const l=(X.ph?44:58)*U.fs, r=(o.r||18), t=(o.t||66)*U.fs, b=(X.ph?40:44)*U.fs; const x0=o.x!=null?o.x:l, w0=(o.w!=null?o.w:W-l-r); return {x:x0,y:t,w:w0,h:(o.h!=null?o.h:H-t-b)}; };
const COL={L:C.green,W:'#F4F7F9',T:C.blue,D:C.red,par:'#E58FB8',ind:C.violet,tot:C.amber,P:C.cyan};


/* ---------- the 3D stage (aero3d.js) ---------- */
const A=window.A3D, ALT=1200;
const V3=(x,y,z)=>A.V(x,y,z);
const tag=(p,txt,col,o)=>{ o=o||{}; const q=A.P(p); if(q) K.ann.tag(g_,q,txt,col,o.k,{dx:o.dx,dy:o.dy,al:o.al,size:o.size,fit:W_}); return q; };
let g_=null, W_=0;
const begin=(g,W)=>{ g_=g; W_=W; return A&&A.begin(); };
const no3d=(g,W,H)=>{ bg(g,W,H); U.txt(g,L(t2('3D is not available in this browser.','3D er ikke tilgjengelig i denne nettleseren.')),W/2,H/2,{al:'center',col:C.dim,size:13}); };
/* a slow, small camera sway so the scene reads as 3D */
const sway=(X,amp)=>Math.sin(X.tm*.25)*(amp||14)*D2R;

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
  look:t2('The aircraft in steady level flight, in 3D. Lift and weight are equal and opposite; thrust and drag are equal and opposite (drawn five times longer). Change mass or speed and watch the arrows follow.','Flyet i stabil, plan flyging, i 3D. Løft og vekt er like store og motsatt rettet; skyvekraft og motstand er like store og motsatt rettet (tegnet fem ganger lengre). Endre masse eller fart og se pilene følge med.'),

  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'v',label:t2('Airspeed (EAS)','Fart (EAS)'),min:160,max:340,step:5,f:v=>fmtKt(v)}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, V=ms(S.v), cl=CLreq(V,S.m), al=alpha(cl), D=Dtot(V,S.m), Wt=S.m*G0, ph=X.ph;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,al,0,0);
    const sc=30/(78000*G0), c=V3(0,ALT,0), up=A.local(ac,0,1,0).sub(c).normalize();
    const eL=A.vec('L',0x71CC93,c,V3(0,1,0),Wt*sc*seg(a,0,.5)), eW=A.vec('W',0xF4F7F9,c,V3(0,-1,0),Wt*sc*seg(a,0,.5));
    const eT=A.vec('T',0x7FC6EE,V3(4,ALT-3,0),V3(1,0,0),D*sc*5*seg(a,.3,.8)), eD=A.vec('D',0xEC5A47,V3(-4,ALT-3,0),V3(-1,0,0),D*sc*5*seg(a,.3,.8));
    const th=-35*D2R+sway(X,18), dist=ph?120:95; A.camera(V3(Math.sin(th)*dist,ALT+18,Math.cos(th)*dist),V3(-2,ALT-2,0),ph?44:34); A.draw(g,W,H);
    if(eL) tag(eL,L(t2('lift ','løft '))+nf(Wt/1000)+' kN',C.green,{dy:-14,k:'lift'}); if(eW) tag(eW,L(t2('weight ','vekt '))+nf(Wt/1000)+' kN','#E9EEF2',{dy:14,k:'weight'});
    if(eT) tag(eT,L(t2('thrust ','skyvekraft '))+nf(D/1000)+' kN',C.blue,{al:'left',dx:8,k:'thrust'}); if(eD) tag(eD,L(t2('drag ','motstand '))+nf(D/1000)+' kN',C.red,{al:'right',dx:-8,k:'drag'});
    U.txt(g,L(t2('thrust and drag drawn ×5','skyvekraft og motstand tegnet ×5')),W-12,H-14,{al:'right',size:10.5,col:'#0c1319'}); },
  chip:S=>{ const V=ms(S.v), D=Dtot(V,S.m); return [[t2('Lift = weight','Løft = vekt'),nf(S.m*G0/1000)+' kN'],[t2('Thrust = drag','Skyvekraft = motstand'),nf(D/1000)+' kN'],['L/D',nf(S.m*G0/D,1)]]; }},

 {k:'m-aoa',t:t2('Speed sets the angle of attack','Farten bestemmer angrepsvinkelen'),
  d:t2('The <em>angle of attack</em> is the angle between the chord line and the relative airflow. Lift must stay equal to the weight. Lift = ½ρV²·S·CL, so if the speed falls the lift coefficient must rise, and the only way to raise CL is a <em>higher angle of attack</em>. Slow flight is high-α flight; the stall comes when CL reaches its maximum.',
       '<em>Angrepsvinkelen</em> er vinkelen mellom kordelinjen og den relative luftstrømmen. Løftet må hele tiden være lik vekten. Løft = ½ρV²·S·CL, så hvis farten faller, må løftekoeffisienten øke, og den eneste måten å øke CL på er <em>høyere angrepsvinkel</em>. Langsom flyging er flyging med høy α; stall kommer når CL når sin største verdi.'),
  fx:t2('CL = W ÷ (½ρV²S)   ·   half the speed → four times the CL','CL = W ÷ (½ρV²S)   ·   halv fart → fire ganger så stor CL'),
  look:t2('The aircraft from the side in level flight. Amber: the chord line. Blue: the relative airflow, straight from ahead. The shaded angle between them is the angle of attack. Slow down and watch it grow.','Flyet fra siden i plan flyging. Gult: kordelinjen. Blått: den relative luftstrømmen, rett forfra. Den skraverte vinkelen mellom dem er angrepsvinkelen. Sakk farten og se den vokse.'),


  ctl:[{k:'v',label:t2('Airspeed (EAS)','Fart (EAS)'),min:140,max:340,step:2,f:v=>fmtKt(v)},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],



  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, vs=kt(Vs(S.m)), v=Math.max(S.v,vs), V=ms(v), cl=CLreq(V,S.m), al=alpha(cl);
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,al,0,0);
    A.camera(V3(ph?-2:10,ALT+3,ph?120:96),V3(ph?-2:10,ALT,0),30); A.draw(g,W,H);
    const c=A.P(V3(0,ALT,0)), nose=A.P(A.local(ac,30,0,0)), tail=A.P(A.local(ac,-24,0,0)), fwd=A.P(V3(32,ALT,0)), back=A.P(V3(-26,ALT,0));
    /* relative airflow: arrows meeting the aircraft from straight ahead */
    if(fwd&&back){ const dx=fwd[0]-back[0]; for(let i=-2;i<=2;i++){ if(!i) continue; const y=c[1]+i*H*.09, off=((X.tm*90)%60); U.arrow(g,fwd[0]+dx*.45-off,y,fwd[0]+dx*.2-off,y,'rgba(127,198,238,.8)',{lw:2,head:8}); } }
    if(c&&nose&&tail&&fwd&&back){
      K.ann.line(g,[back[0]-30,back[1]],[fwd[0]+W*.08,fwd[1]],C.blue,L(t2('relative airflow','relativ luftstrøm')),'relwind',{w:3,dy:22,al:'right',at:1});
      K.ann.line(g,[tail[0]-(nose[0]-tail[0])*.08,tail[1]-(nose[1]-tail[1])*.08],[nose[0]+(nose[0]-tail[0])*.12,nose[1]+(nose[1]-tail[1])*.12],C.amber,L(t2('chord line','kordelinje')),'chord',{w:3,dy:-18,al:'right',at:1});
      const r=Math.hypot(fwd[0]-c[0],fwd[1]-c[1])*.82; K.ann.angle(g,c,r,Math.atan2(nose[1]-c[1],nose[0]-c[0])*R2D,0,al>12?C.red:C.amber,'α '+nf(al,1)+'°','aoa',{off:30}); }
    tape(g,ph?W-64*U.fs:W-110*U.fs,H*.14,ph?52*U.fs:80*U.fs,H*.66,v,{red:vs,marks:[{v:kt(Vmd(S.m)),label:'VMD',col:C.green}],title:'IAS',warn:S.v<vs});
    U.pill(g,S.v<vs?L(t2('below the stall speed: cannot fly level','under stallfarten: kan ikke fly plant')):L(t2('angle of attack = angle between chord line and relative airflow','angrepsvinkel = vinkelen mellom kordelinjen og den relative luftstrømmen')),W*.44,H-24,{al:'center',col:S.v<vs?C.red:C.white,size:12.5,fit:W}); },
  chip:S=>{ const V=ms(Math.max(S.v,kt(Vs(S.m)))), cl=CLreq(V,S.m); return [['CL',nf(cl,2)],[t2('Angle of attack','Angrepsvinkel'),nf(alpha(cl),1)+'°'],[t2('Stall speed','Stallfart'),fmtKt(kt(Vs(S.m)))]]; }},

 {k:'m-drag',t:t2('Two kinds of drag','To typer motstand'),
  d:t2('<em>Parasite drag</em> (skin friction, form and interference) grows with the square of the speed. <em>Induced drag</em>, the price of making lift, falls with the square of the speed, because at high speed the wing needs only a small angle of attack. Their sum is lowest at the <em>minimum drag speed, VMD</em>, where the two are equal.',
       '<em>Parasittmotstand</em> (friksjon, form og interferens) øker med farten i annen. <em>Indusert motstand</em>, prisen for å lage løft, faller med farten i annen, fordi vingen trenger liten angrepsvinkel i høy fart. Summen er minst ved <em>minste motstandsfart, VMD</em>, der de to er like store.'),
  fx:t2('Dp ∝ V²   ·   Di ∝ W² ÷ V²   ·   at VMD: Dp = Di and L/D is greatest','Dp ∝ V²   ·   Di ∝ W² ÷ V²   ·   ved VMD: Dp = Di og L/D er størst'),
  look:t2('The aircraft at your speed. Pink streaks: skin friction, which grows with speed. Violet spiral: the wingtip vortex, the source of induced drag, which grows as you slow down. The bars show each part and the total; the white mark is the least total drag, at VMD.','Flyet ved valgt fart. Rosa striper: friksjon, som øker med farten. Fiolett spiral: vingetippvirvelen, kilden til indusert motstand, som øker når du sakker farten. Søylene viser hver del og summen; det hvite merket er minst total motstand, ved VMD.'),

  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'v',label:t2('Airspeed (EAS)','Fart (EAS)'),min:140,max:340,step:2,f:v=>fmtKt(v)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, a=X.a, vs=kt(Vs(S.m)), v=Math.max(S.v,vs), V=ms(v), al=alpha(CLreq(V,S.m)), Dp=Dpar(V), Di=Dind(V,S.m);
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,al,0,0);
    const r=1.2+Di/2600, spin=-X.tm*(3+v/60);
    [1,-1].forEach((sd,i)=>{ const tip=A.local(ac,-8.4,.6,sd*17.6); A.vortex('tip'+i,tip,150,r*.7,14,spin*sd,0x8C6FE0,.85); });
    const sc=24/60000, base=V3(-12,ALT-4,0);
    const e1=A.vec('Dp',0xE58FB8,base,V3(-1,0,0),Dp*sc*seg(a,0,.5),.9), e2=A.vec('Di',0xB9A3F2,e1||base,V3(-1,0,0),Di*sc*seg(a,.3,.8),.9);
    const sw=sway(X,10); A.camera(V3(-40+Math.sin(sw)*30,ALT+50,-150),V3(-45,ALT-4,0),ph?50:38); A.draw(g,W,H);
    tag(A.local(ac,-8.4,3,17.6+r),L(t2('wingtip vortex → induced drag','vingetippvirvel → indusert motstand')),C.violet,{dy:-r*2-16,k:'vortex'});
    tag(A.local(ac,8,2.5,0),L(t2('skin friction and form → parasite drag','friksjon og form → parasittmotstand')),'#E58FB8',{dy:-26});
    const bx=ph?16:W*.06, bw=ph?W-32:W*.4, by=H*(ph?.7:.68);
    U.panel(g,bx-10,by-26*U.fs,bw+20,H-by+14*U.fs,{r:8});
    bar(g,bx,by,bw,Dp/1000,80,'#E58FB8',L(t2('parasite drag','parasittmotstand')),nf(Dp/1000)+' kN');
    bar(g,bx,by+38*U.fs,bw,Di/1000,80,C.violet,L(t2('induced drag','indusert motstand')),nf(Di/1000)+' kN');
    bar(g,bx,by+76*U.fs,bw,(Dp+Di)/1000,80,C.amber,L(t2('total drag','total motstand')),nf((Dp+Di)/1000)+' kN',{min:Dtot(Vmd(S.m),S.m)/1000,minLabel:'VMD '+nf(kt(Vmd(S.m)))}); },
  chip:S=>{ const v=Math.max(S.v,kt(Vs(S.m))), V=ms(v); return [[t2('Parasite','Parasitt'),kN(Dpar(V))],[t2('Induced','Indusert'),kN(Dind(V,S.m))],['VMD',fmtKt(kt(Vmd(S.m)))]]; }},

 {k:'m-power',t:t2('Drag and power: VMD and VMP','Motstand og effekt: VMD og VMP'),
  d:t2('Power is drag times speed. Because it is multiplied by the speed, the power curve has its lowest point at a lower speed than the drag curve: the <em>minimum power speed, VMP</em>, about 0.76 × VMD. Least power means least fuel per hour (longest endurance for a propeller aircraft); least drag means the best glide and the steepest jet climb.',
       'Effekt er motstand ganger fart. Fordi den ganges med farten, har effektkurven sitt laveste punkt ved lavere fart enn motstandskurven: <em>minste effektfart, VMP</em>, omtrent 0,76 × VMD. Minst effekt betyr minst drivstoff per time (lengst utholdenhet for et propellfly); minst motstand betyr beste glidetall og brattest stigning for et jetfly.'),
  fx:t2('P = D × V   ·   VMP ≈ 0.76 × VMD   ·   at VMP: Di = 3 × Dp','P = D × V   ·   VMP ≈ 0,76 × VMD   ·   ved VMP: Di = 3 × Dp'),
  look:t2('The aircraft at your speed and what the engine must deliver: thrust (equal to drag) and power (drag times speed). The white marks are the least of each: drag is least at VMD, power at the lower VMP.','Flyet ved valgt fart og hva motoren må levere: skyvekraft (lik motstanden) og effekt (motstand ganger fart). De hvite merkene er minst av hver: motstanden er minst ved VMD, effekten ved den lavere VMP.'),

  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, vs=kt(Vs(S.m)), v=Math.max(S.v||kt(Vmd(S.m)),vs), V=ms(v), D=Dtot(V,S.m), P=D*V, vmd=kt(Vmd(S.m)), vmp=kt(Vmp(S.m));
    const Dmin=Dtot(Vmd(S.m),S.m), Pmin=Dtot(Vmp(S.m),S.m)*Vmp(S.m);
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,alpha(CLreq(V,S.m)),0,0); const ph2=(X.tm*30)%360; 
    A.vec('T',0x7FC6EE,V3(6,ALT-3.5,0),V3(1,0,0),D/60000*24);
    const th=-30*D2R+sway(X,10); A.camera(V3(Math.sin(th)*100+(ph?0:28),ALT+16,Math.cos(th)*100),V3(ph?0:28,ALT,0),ph?44:34); A.draw(g,W,H);
    const bx=ph?16:W*.5, bw=ph?W-32:W*.3, by=ph?H*.62:H*.2;
    U.panel(g,bx-12,by-40*U.fs,bw+24,(ph?H*.36:H*.62),{r:8});
    U.txt(g,L(t2('the engines must give','motorene må gi')),bx,by-18*U.fs,{size:11.5,col:C.dim});
    bar(g,bx,by+6,bw,D/1000,90,C.amber,L(t2('thrust = drag','skyvekraft = motstand')),nf(D/1000)+' kN',{min:Dmin/1000,minLabel:'VMD '+nf(vmd)});
    bar(g,bx,by+58*U.fs,bw,P/1e6,12,C.cyan,L(t2('power = drag × speed','effekt = motstand × fart')),nf(P/1e6,1)+' MW',{min:Pmin/1e6,minLabel:'VMP '+nf(vmp)});
    if(!ph){ U.txt(g,L(t2('VMP: least fuel per hour','VMP: minst drivstoff per time')),bx,by+120*U.fs,{size:11.5,col:C.cyan,w:600}); U.txt(g,L(t2('VMD: least drag, best glide','VMD: minst motstand, beste glidning')),bx,by+140*U.fs,{size:11.5,col:C.amber,w:600}); }
    tape(g,ph?W-64*U.fs:W-96*U.fs,H*.12,ph?52*U.fs:66*U.fs,ph?H*.4:H*.7,v,{red:vs,marks:[{v:vmd,label:'VMD',col:C.amber},{v:vmp,label:'VMP',col:C.cyan}],span:70,title:'IAS'}); },
  chip:S=>[['VMP',fmtKt(kt(Vmp(S.m)))],['VMD',fmtKt(kt(Vmd(S.m)))],[t2('Ratio','Forhold'),nf(Vmp(S.m)/Vmd(S.m),2)]]},

 {k:'m-speedstab',t:t2('Front and back of the drag curve','Forsiden og baksiden av motstandskurven'),
  d:t2('Hold the thrust and let a gust take a little speed away. Above VMD the drag falls as you slow, thrust is now larger than drag and the aircraft <em>speeds up again by itself</em>: speed stable. Below VMD the drag rises as you slow, so the aircraft <em>keeps slowing down</em>: speed unstable. On the back of the curve the pilot or the autothrust must work the thrust.',
       'Hold skyvekraften fast og la et vindkast ta litt fart. Over VMD faller motstanden når du blir langsommere, skyvekraften er nå større enn motstanden og flyet <em>øker farten igjen av seg selv</em>: fartsstabilt. Under VMD øker motstanden når du blir langsommere, så flyet <em>fortsetter å miste fart</em>: fartsustabilt. På baksiden av kurven må flygeren eller autothrust jobbe med skyvekraften.'),
  fx:t2('Above VMD: dD/dV > 0 → speed stable   ·   below VMD: dD/dV < 0 → speed unstable','Over VMD: dD/dV > 0 → fartsstabilt   ·   under VMD: dD/dV < 0 → fartsustabilt'),
  look:t2('Thrust is held fixed and a gust takes 10 kt. Watch the speed tape and the two arrows. Above VMD drag falls as you slow, thrust wins and the speed comes back. Below VMD drag rises as you slow and the speed keeps falling.','Skyvekraften holdes fast, og et vindkast tar 10 kt. Følg fartsbåndet og de to pilene. Over VMD faller motstanden når du blir saktere, skyvekraften vinner og farten kommer tilbake. Under VMD øker motstanden når du blir saktere, og farten fortsetter å falle.'),

  ctl:[{k:'vs',label:t2('Trimmed speed (EAS)','Trimmet fart (EAS)'),min:160,max:320,step:5,f:v=>fmtKt(v)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, m=64000, vsl=kt(Vs(m)), vm=kt(Vmd(m)), v0=S.vs;
    const per=8, tt=(X.tm%per)/per, stable=v0>vm; let v;
    if(tt<.12) v=v0; else { const k=(tt-.12)/.88; v=stable?v0-10*Math.exp(-3.5*k):Math.max(vsl+1,v0-10-Math.pow(k,1.4)*(v0-vsl-8)); }
    const T=Dtot(ms(Math.max(v0,vsl)),m), D=Dtot(ms(Math.max(v,vsl+.5)),m), sc=30/70000;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,alpha(CLreq(ms(Math.max(v,vsl+.5)),m)),0,0);
    const eT=A.vec('T',0x7FC6EE,V3(6,ALT-4,2),V3(1,0,0),T*sc,.8), eD=A.vec('D',0xEC5A47,V3(-6,ALT-4,2),V3(-1,0,0),D*sc,.8);
    A.camera(V3(ph?-10:14,ALT+6,ph?150:120),V3(ph?-10:14,ALT-2,0),30); A.draw(g,W,H);
    if(eT) tag(eT,L(t2('thrust (held)','skyvekraft (fast)')),C.blue,{al:'left',dx:8}); if(eD) tag(eD,L(t2('drag','motstand')),C.red,{al:'right',dx:-8});
    if(tt>.12){ const net=T-D; U.pill(g,net>0?L(t2('thrust > drag: speeds up','skyvekraft > motstand: øker farten')):L(t2('drag > thrust: keeps slowing','motstand > skyvekraft: fortsetter å miste fart')),W*.42,H*.1,{al:'center',col:net>0?C.green:C.red,size:12,fit:W}); }
    else U.pill(g,L(t2('gust: −10 kt','vindkast: −10 kt')),W*.42,H*.1,{al:'center',col:C.amber,size:12});
    tape(g,ph?W-64*U.fs:W-100*U.fs,H*.1,ph?52*U.fs:72*U.fs,H*.72,v,{red:vsl,marks:[{v:v0,label:L(t2('trim','trim')),col:C.white},{v:vm,label:'VMD',col:C.amber}],trend:(stable?1:-1)*(tt>.12?6:0),title:'IAS',warn:!stable&&tt>.5});
    U.pill(g,stable?L(t2('front side: speed stable','forsiden: fartsstabil')):L(t2('back side: speed unstable','baksiden: fartsustabil')),W*.42,H-24,{al:'center',col:stable?C.green:C.red,size:12,fit:W}); },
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

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, gm=S.g, ph=X.ph, cg=Math.cos(gm*D2R), sg=Math.sin(gm*D2R), D=0.064, sc=24;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,gm+2.5,0,0);
    const c=V3(0,ALT,0), fwd=V3(cg,sg,0), nrm=V3(-sg,cg,0);
    const eW=A.vec('W',0xF4F7F9,c,V3(0,-1,0),sc*seg(a,0,.4),.7);
    const eWc=A.vec('Wc',0x8E99A4,c,nrm.clone().negate(),cg*sc*seg(a,.3,.7),.45), eWs=A.vec('Ws',0x8E99A4,c,fwd.clone().negate(),sg*sc*2*seg(a,.3,.7),.45);
    const eL=A.vec('L',0x71CC93,c,nrm,cg*sc*seg(a,.6,1),.7), eT=A.vec('T',0x7FC6EE,c.clone().add(V3(0,-3,2)),fwd,(D+sg)*sc*2*seg(a,.6,1),.6);
    A.camera(V3(ph?-4:-6,ALT+2,ph?150:128),V3(ph?-4:-6,ALT,0),32); A.draw(g,W,H);
    if(eW) tag(eW,'W','#E9EEF2',{dy:12,k:'weight'}); if(eWc) tag(eWc,'W·cos γ','#B9C4CC',{al:'left',dx:6}); if(eWs) tag(eWs,'W·sin γ','#B9C4CC',{al:'right',dx:-6});
    if(eL) tag(eL,'L = W·cos γ',C.green,{dy:-12,k:'lift'}); if(eT) tag(eT,'T = D + W·sin γ',C.blue,{al:'left',dx:8,k:'thrust'});
    const q=A.P(c), q2=A.P(c.clone().add(V3(40,0,0))), q3=A.P(c.clone().add(fwd.clone().multiplyScalar(40)));
    if(q&&q2&&q3){ K.ann.line(g,q,q2,'#E9EEF2',L(t2('horizontal','vannrett')),null,{w:2,dash:[6,5],dy:16,al:'right'}); K.ann.line(g,q,q3,C.cyan,L(t2('flight path','flygebanen')),'path',{w:2.6,dy:-14,al:'right'});
      const a3=Math.atan2(q3[1]-q[1],q3[0]-q[0])*R2D; K.ann.angle(g,q,Math.hypot(q2[0]-q[0],q2[1]-q[1])*.85,a3,0,C.amber,'γ '+nf(gm,1)+'°','gamma',{off:26}); }
    U.txt(g,L(t2('along the path: thrust carries the drag and part of the weight (×2)','langs banen: skyvekraften bærer motstanden og en del av vekten (×2)')),12,H-14,{size:10.5,col:'#0c1319',w:600}); },
  chip:S=>{ const g=S.g*D2R; return [['L ÷ W',nf(Math.cos(g),3)],['T ÷ W',nf(0.064+Math.sin(g),3)],[t2('Gradient','Gradient'),nf(Math.tan(g)*100,1)+' %']]; }},

 {k:'m-vxvy',t:t2('Best angle and best rate: Vx and Vy','Beste vinkel og beste rate: Vx og Vy'),
  d:t2('The climb <em>angle</em> depends on excess <em>thrust</em> (T − D): the most gradient comes at <em>Vx</em>. The climb <em>rate</em> depends on excess <em>power</em> (T − D)·V: the most feet per minute comes at <em>Vy</em>. For a jet, whose thrust hardly changes with speed, Vx is VMD and Vy is well above it. More mass or a hotter, higher airfield shrinks both.',
       'Stige<em>vinkelen</em> avhenger av overskudd av <em>skyvekraft</em> (T − D): mest gradient får du ved <em>Vx</em>. Stige<em>hastigheten</em> avhenger av overskudd av <em>effekt</em> (T − D)·V: flest fot per minutt får du ved <em>Vy</em>. For et jetfly, der skyvekraften nesten ikke endrer seg med farten, er Vx lik VMD og Vy godt over. Mer masse eller en varmere, høyere flyplass minker begge.'),
  fx:t2('sin γ = (T − D) ÷ W → max at Vx   ·   ROC = (T − D)·V ÷ W → max at Vy   ·   Vy > Vx','sin γ = (T − D) ÷ W → maks ved Vx   ·   ROC = (T − D)·V ÷ W → maks ved Vy   ·   Vy > Vx'),
  look:t2('Two identical aircraft take off together. Green climbs at Vx, the steepest angle: it clears the obstacle. Blue climbs at Vy, the fastest rate: it is lower over the obstacle but higher after a minute.','To like fly letter samtidig. Grønt stiger ved Vx, brattest vinkel: det klarer hinderet. Blått stiger ved Vy, raskest rate: det er lavere over hinderet, men høyere etter ett minutt.'),

  ctl:[{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'T',label:t2('Thrust available (both engines)','Tilgjengelig skyvekraft (begge motorer)'),min:60,max:160,step:5,f:v=>nf(v)+' kN'}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, T=S.T*1000, m=S.m, Wt=m*G0, vs=kt(Vs(m));
    let bx=vs, bg_=-1e9, by=vs, br=-1e9; for(let v=vs;v<=340;v+=1){ const ex=T-Dtot(ms(v),m); if(ex>bg_){ bg_=ex; bx=v; } if(ex*ms(v)>br){ br=ex*ms(v); by=v; } }
    if(bg_<=0){ bg(g,W,H); U.pill(g,L(t2('not enough thrust to climb','ikke nok skyvekraft til å stige')),W/2,H/2,{al:'center',col:C.red,size:13}); return; }
    const EX=3, gx=bg_/Wt, rx=fpm(gx*ms(bx)), ry=fpm(br/Wt), Tt=60, x0=1800;
    const per=Tt/5+3, tt=Math.min(Tt,(X.tm%per)*5);
    const posX=t=>[x0+ms(bx)*t,ms(bx)*t*gx*EX], posY=t=>[x0+ms(by)*t,(ry/196.85)*t*EX];
    const dO=ms(bx)*Tt*.45, hO=((rx/196.85)*(dO/ms(bx))*.5+(ry/196.85)*(dO/ms(by))*.5);
    A.runway(0,0,2600,45); A.mast('obs',x0+dO,0,hO*EX);
    const [ax,ay]=posX(tt), [cx,cy]=posY(tt); const gX=Math.atan(gx*EX)*R2D, gY=Math.atan((ry/196.85)/ms(by)*EX)*R2D;
    const p1=A.plane('vx','a320'), p2=A.plane('vy','a320'); p1.userData.sc=10; p2.userData.sc=10;
    A.pose(p1,ax,ay+12,-90,gX,0,0); A.pose(p2,cx,cy+12,90,gY,0,0);
    const xa=1200, xb=Math.max(ax,cx,x0+dO)+500, yb=Math.max(ay,cy,hO*EX)+150, cxm=(xa+xb)/2, cym=yb/2, fv=ph?48:36, asp=W/H;
    const d=Math.max((xb-xa)/2/Math.tan(fv/2*D2R)/asp,(yb)/2/Math.tan(fv/2*D2R))*1.12; A.camera(V3(cxm-d*.18,cym+d*.12,d),V3(cxm,cym,0),fv); A.draw(g,W,H);
    const trail=(f,col)=>{ const pts=[]; for(let t=0;t<=tt;t+=1){ const [x,y]=f(t); const q=A.P(V3(x,y+12,f===posX?-90:90)); if(q) pts.push(q); } U.poly(g,pts,col,2.6); };
    trail(posX,C.green); trail(posY,C.cyan);
    const q1=tag(V3(ax,ay+60,-90),'Vx '+nf(bx)+' kt',C.green,{dy:-14,k:'vx'}), q2=tag(V3(cx,cy-30,90),'Vy '+nf(by)+' kt',C.cyan,{dy:18,k:'vy'});
    tag(V3(x0+dO,hO*EX,0),L(t2('obstacle ','hinder '))+nf(Math.round(hO*3.28/10)*10)+' ft',C.red,{dy:-16});
    const tO=dO/ms(by); if(tt>=tO&&(ry/196.85)*tO<hO) tag(V3(x0+dO,(ry/196.85)*tO*EX,90),L(t2('Vy: too low here','Vy: for lavt her')),C.red,{dy:24});
    U.panel(g,10,10+34*U.fs,ph?W-20:W*.5,58*U.fs,{r:6});
    U.txt(g,L(t2('Vx: most height per mile → clears the obstacle','Vx: mest høyde per distanse → klarer hinderet')),20,30+34*U.fs,{size:11.5,col:C.green,w:600});
    U.txt(g,L(t2('Vy: most height per minute → highest after 60 s','Vy: mest høyde per minutt → høyest etter 60 s')),20,50+34*U.fs,{size:11.5,col:C.cyan,w:600});
    U.pill(g,L(t2('time ','tid '))+nf(tt)+' s'+(tt>=Tt?' · Vy '+nf(ry)+' ft · Vx '+nf(rx)+' ft':''),W/2,H-22,{al:'center',col:C.white,size:12,fit:W});
    U.txt(g,L(t2('heights ×3, aircraft ×10','høyder ×3, fly ×10')),W-12,H-12,{al:'right',size:10,col:'#0c1319'}); },
  chip:S=>{ const T=S.T*1000, m=S.m, vs=kt(Vs(m)); let bg=-1e9, br=-1e9, bx=0, by=0; for(let v=vs;v<=340;v++){ const ex=T-Dtot(ms(v),m); if(ex>bg){ bg=ex; bx=v; } if(ex*ms(v)>br){ br=ex*ms(v); by=v; } }
    return [['Vx',fmtKt(bx)+' · '+nf(Math.max(0,bg/(m*G0)*100),1)+' %'],['Vy',fmtKt(by)+' · '+nf(Math.max(0,fpm(br/(m*G0))))+' ft/min']]; }},

 {k:'m-glide',t:t2('The glide','Glidningen'),
  d:t2('With no thrust, a component of the weight pulls the aircraft along the path. The glide angle is set by drag over lift, so the <em>glide ratio equals L/D</em> and the flattest glide is at <em>VMD</em>. Mass does not change the distance, only the speed: a heavy aircraft glides as far, just faster. A headwind shortens the distance over the ground, a tailwind stretches it.',
       'Uten skyvekraft er det en del av vekten som drar flyet langs banen. Glidevinkelen bestemmes av motstand delt på løft, så <em>glidetallet er lik L/D</em>, og flatest glidning får du ved <em>VMD</em>. Massen endrer ikke distansen, bare farten: et tungt fly glir like langt, bare fortere. Motvind korter distansen over bakken, medvind forlenger den.'),
  fx:t2('tan γ = D ÷ L = 1 ÷ (L/D)   ·   distance in still air = height × L/D','tan γ = D ÷ L = 1 ÷ (L/D)   ·   distanse i stille luft = høyde × L/D'),
  look:t2('The glide from your height to the ground at the best glide speed. The dashed line is the still-air glide; the solid line includes the wind.','Glidningen fra valgt høyde til bakken ved beste glidefart. Den stiplede linjen er glidningen i stille luft; den heltrukne tar med vinden.'),
  ctl:[{k:'h',label:t2('Height','Høyde'),min:2000,max:40000,step:1000,f:v=>nf(v)+' ft'},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)},{k:'w',label:t2('Wind (− head, + tail)','Vind (− mot, + med)'),min:-80,max:80,step:5,f:v=>(v>0?'+':'')+nf(v)+' kt'}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, ld=LDmax, vg=kt(Vmd(S.m)), hM=S.h*.3048, dA=hM*ld, dG=dA*(1+S.w/vg);
    const per=12, k=(X.tm%per)/per, x=dG*k, y=hM*(1-k);
    const ac=A.plane('main','a320'); ac.userData.sc=4; A.pose(ac,x,y+20,0,-Math.atan(hM/dG)*R2D+1,0,0);
    A.ring('land',dG,0,Math.max(300,dG*.012),0xF0B440); A.ring('still',dA,0,Math.max(300,dA*.012),0xF4F7F9);
    ac.userData.sc=1; A.pose(ac,x,y+20,0,-Math.atan(hM/dG)*R2D+1,0,0);
    A.camera(V3(x-150,y+60,ph?150:110),V3(x+40,y+8,0),ph?50:40); A.draw(g,W,H);
    /* the whole glide in a strip along the bottom */
    const col=S.w<0?C.red:S.w>0?C.green:C.amber, sx=16, sw=W-32, sy=H-74*U.fs, sh=50*U.fs, mx=Math.max(dA,dG)*1.05, PX=d=>sx+d/mx*sw, PY=h=>sy+sh-h/hM*sh;
    U.panel(g,sx-8,sy-20*U.fs,sw+16,sh+40*U.fs,{r:6}); U.line(g,sx,sy+sh,sx+sw,sy+sh,'rgba(255,255,255,.4)',1);
    if(S.w) U.line(g,PX(0),PY(hM),PX(dA),PY(0),'rgba(255,255,255,.45)',1.4,[5,4]); U.line(g,PX(0),PY(hM),PX(dG),PY(0),col,2.4);
    U.dot(g,PX(x),PY(y),5,C.white); U.txt(g,nf(dG/1852)+' NM',PX(dG),sy+sh+14*U.fs,{al:'center',size:10.5,col,mono:true,w:700}); if(S.w) U.txt(g,nf(dA/1852),PX(dA),sy-6,{al:'center',size:10,col:C.dim,mono:true});
    U.txt(g,L(t2('the whole glide (profile)','hele glidningen (profil)')),sx,sy-6,{size:10.5,col:C.dim});
    tag(V3(x,y+20,0),nf(y*3.28)+' ft',C.white,{dy:-40});
    U.panel(g,10,10+34*U.fs,ph?W-20:W*.42,40*U.fs,{r:6});
    U.txt(g,'L/D '+nf(ld,1)+' → '+nf(S.h)+' ft × '+nf(ld,1)+' = '+nf(dA/1852)+' NM',20,32+34*U.fs,{size:12,col:C.amber,mono:true,w:600});
     },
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

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const a=X.a, ph=X.ph, p=S.phi*D2R, n=1/Math.cos(p), sc=26;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,2,S.phi,0);
    const c=V3(0,ALT,0), up=V3(0,Math.cos(p),Math.sin(p));
    const eW=A.vec('W',0xF4F7F9,c,V3(0,-1,0),sc*seg(a,0,.4),.7), eL=A.vec('L',0x71CC93,c,up,n*sc*seg(a,0,.5),.75);
    const eV=S.phi>2?A.vec('Lv',0x4E8F66,c.clone().add(V3(0,0,0)),V3(0,1,0),sc*seg(a,.4,.9),.45):null, eHz=S.phi>2?A.vec('Lh',0xF0B440,c,V3(0,0,1),Math.sin(p)*n*sc*seg(a,.4,.9),.6):null;
    A.camera(V3(-130,ALT+8,0),V3(0,ALT+4,0),ph?40:30); A.draw(g,W,H);
    if(eL) tag(eL,'L = '+nf(n,2)+' × W',C.green,{dy:-14,k:'lift'}); if(eW) tag(eW,'W','#E9EEF2',{dy:14,k:'weight'}); if(eHz) tag(eHz,L(t2('turns the aircraft','svinger flyet')),C.amber,{al:'left',dx:8}); if(eV) tag(eV,L(t2('holds the weight','bærer vekten')),'#9fd3b2',{al:'right',dx:-8});
    const c2=A.P(c), up2=A.P(c.clone().add(V3(0,24,0))), wing=A.P(A.local(ac,0,0,20)), hor=A.P(c.clone().add(V3(0,0,20)));
    if(c2&&up2&&wing&&hor){ K.ann.line(g,c2,hor,'#E9EEF2',L(t2('horizon','horisont')),null,{w:2,dash:[6,5],dy:16}); K.ann.line(g,c2,wing,C.amber,L(t2('wings','vingene')),'bank',{w:2.4,dy:-14});
      K.ann.angle(g,c2,Math.hypot(hor[0]-c2[0],hor[1]-c2[1])*.75,0,Math.atan2(wing[1]-c2[1],wing[0]-c2[0])*R2D,C.amber,'φ '+nf(S.phi)+'°','bank',{off:24}); }
    U.pill(g,L(t2('bank ','krengning '))+nf(S.phi)+'° → '+nf(n,2)+' g',W/2,H*.1,{al:'center',col:C.white,size:13}); },
  chip:S=>{ const n=1/Math.cos(S.phi*D2R); return [[t2('Load factor','Lastfaktor'),nf(n,2)+' g',n>2.5?'warn':''],[t2('Extra lift','Ekstra løft'),'+'+nf((n-1)*100)+' %']]; }},

 {k:'m-turnvs',t:t2('The stall speed rises in a turn','Stallfarten øker i sving'),
  d:t2('More lift at the same CLmax needs more speed. The stall speed in a turn is the level stall speed times <em>√n</em>: about 7 % higher at 30°, 19 % at 45° and 41 % at 60°. The wing still stalls at the same critical angle of attack.',
       'Mer løft ved samme CLmax krever mer fart. Stallfarten i sving er stallfarten i plan flyging ganger <em>√n</em>: omtrent 7 % høyere ved 30°, 19 % ved 45° og 41 % ved 60°. Vingen staller fortsatt ved samme kritiske angrepsvinkel.'),
  fx:t2('VS turn = VS × √n = VS ÷ √cos φ','VS sving = VS × √n = VS ÷ √cos φ'),
  look:t2('The aircraft from behind in a level turn at 190 kt, and the speed tape. As the bank grows the load factor rises and the red stall band climbs up the tape towards your speed.','Flyet bakfra i en plan sving ved 190 kt, og fartsbåndet. Når krengningen øker, stiger lastfaktoren og det røde stallbåndet kryper oppover mot farten din.'),

  ctl:[{k:'phi',label:t2('Bank angle φ','Krengning φ'),min:0,max:75,step:1,f:v=>nf(v)+'°'},{k:'m',label:t2('Mass','Masse'),min:45000,max:78000,step:500,f:v=>tn(v)}],


  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, v1=kt(Vs(S.m)), n=1/Math.cos(S.phi*D2R), vt=v1*Math.sqrt(n), ias=190;
    const ac=A.plane('main','a320'); A.pose(ac,0,ALT,0,3,S.phi,0); const e=A.vec('L',0x71CC93,V3(0,ALT,0),V3(0,Math.cos(S.phi*D2R),Math.sin(S.phi*D2R)),26*n,.75);
    A.camera(V3(-130,ALT+8,ph?0:16),V3(0,ALT+4,ph?0:16),ph?40:30); A.draw(g,W,H);
    if(e) tag(e,nf(n,2)+' g',C.green,{dy:-12});
    const stall=vt>=ias;
    tape(g,ph?W-64*U.fs:W-110*U.fs,H*.1,ph?52*U.fs:80*U.fs,H*.74,ias,{red:vt,marks:[{v:v1,label:L(t2('VS level','VS plant')),col:'#8E99A4'}],span:60,title:'IAS',warn:stall});
    U.pill(g,stall?L(t2('STALL: the red band has reached your speed','STALL: det røde båndet har nådd farten din')):L(t2('stall speed in this turn ','stallfart i denne svingen '))+nf(vt)+' kt',W*.42,H-24,{al:'center',col:stall?C.red:C.white,size:12,fit:W});
    U.pill(g,L(t2('bank ','krengning '))+nf(S.phi)+'°',W*.42,H*.1,{al:'center',col:C.amber,size:12}); },
  chip:S=>{ const v1=kt(Vs(S.m)), n=1/Math.cos(S.phi*D2R); return [[t2('Level stall','Stall plant'),fmtKt(v1)],[t2('In the turn','I svingen'),fmtKt(v1*Math.sqrt(n))],['√n',nf(Math.sqrt(n),3)]]; }},

 {k:'m-turnr',t:t2('Radius and rate of turn','Svingradius og svingrate'),
  d:t2('The radius grows with the <em>square of the true airspeed</em> and shrinks with bank; the rate of turn grows with bank and falls with speed. A rate-one turn (3° per second, two minutes for 360°) needs a bank of about <em>TAS ÷ 10 + 7</em> degrees.',
       'Radien øker med <em>sann fart i annen</em> og minker med krengningen; svingraten øker med krengningen og faller med farten. En standardsving (3° per sekund, to minutter for 360°) krever en krengning på omtrent <em>TAS ÷ 10 + 7</em> grader.'),
  fx:t2('r = V² ÷ (g·tan φ)   ·   ω = g·tan φ ÷ V   ·   rate one: φ ≈ TAS/10 + 7','r = V² ÷ (g·tan φ)   ·   ω = g·tan φ ÷ V   ·   standardsving: φ ≈ TAS/10 + 7'),
  look:t2('The turn seen from above and behind, over the ground. Amber: your turn; blue: a rate-one turn (3°/s) at the same speed. Speed up and the circle grows with the square of the speed; bank more and it shrinks. The aircraft is drawn larger than life so you can see it.','Svingen sett ovenfra og bakfra, over bakken. Gult: din sving; blått: en standardsving (3°/s) ved samme fart. Øk farten, og sirkelen vokser med farten i annen; krenge mer, og den krymper. Flyet er tegnet større enn i virkeligheten så du ser det.'),

  ctl:[{k:'tas',label:t2('True airspeed','Sann fart'),min:100,max:450,step:5,f:v=>fmtKt(v)},{k:'phi',label:t2('Bank angle φ','Krengning φ'),min:5,max:60,step:1,f:v=>nf(v)+'°'}],

  draw(g,W,H,S,X){ if(!begin(g,W)) return no3d(g,W,H); const ph=X.ph, V=ms(S.tas), p=Math.max(1,S.phi)*D2R, r=V*V/(G0*Math.tan(p)), w=G0*Math.tan(p)/V, r1=V/(3*D2R), hh=900;
    const th=X.tm*w, x=Math.sin(th)*r, z=-Math.cos(th)*r;
    const ac=A.plane('main','a320'); ac.userData.sc=Math.max(4,r/220); A.pose(ac,x,hh,z,2,S.phi,-th*R2D);
    A.ring('turn',0,0,r,0xF0B440,hh); A.ring('rate1',0,0,r1,0x7FC6EE,hh-2);
    const R=Math.max(r,r1); A.fog(R*8,R*25);
    A.camera(V3(-R*1.5,hh+R*1.35,R*1.9),V3(0,hh,0),ph?52:42); A.draw(g,W,H);
    const qa=A.P(V3(x,hh,z)); if(qa){ U.dot(g,qa[0],qa[1],5,'rgba(255,255,255,.0)',C.white,2); }
    tag(V3(0,hh,-r),L(t2('radius ','radius '))+nf(r/1852,2)+' NM',C.amber,{dy:-14}); tag(V3(0,hh,r1),L(t2('rate one ','standardsving '))+nf(Math.atan(V*3*D2R/G0)*R2D)+'°',C.blue,{dy:16});
    U.panel(g,10,10+34*U.fs,ph?W-20:W*.36,40*U.fs,{r:6});
    U.txt(g,L(t2('rate ','svingrate '))+nf(w*R2D,2)+' °/s · 360° '+L(t2('in ','på '))+nf(2*Math.PI/w)+' s',20,32+34*U.fs,{size:12,col:C.amber,mono:true,w:600}); },
  chip:S=>{ const V=ms(S.tas), p=S.phi*D2R; return [[t2('Radius','Radius'),nf(V*V/(G0*Math.tan(p))/1852,2)+' NM'],[t2('Rate','Svingrate'),nf(G0*Math.tan(p)/V*R2D,2)+' °/s'],[t2('Rate-one bank','Krengning standardsving'),nf(Math.atan(V*3*D2R/G0)*R2D)+'°']]; }}
 ]};

/* ------------------------------- the reading ------------------------------- */
const spec={
 kmap:{lift:['level','m-four',null,'lift'],weight:['level','m-four',null,'weight'],td:['level','m-four',null,'drag'],steady:['level','m-four'],climb:['climb','m-cforces',null,'gamma'],vxvy:['climb','m-vxvy',null,'vx'],desc:['climb','m-glide'],glide:['climb','m-glide',{w:0}],gwind:['climb','m-glide',{w:-40}],dcurve:['level','m-drag',null,'vortex'],turn:['turn','m-turnn',null,'bank'],rate1:['turn','m-turnr'],vsturn:['turn','m-turnvs',null,'bank']},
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
