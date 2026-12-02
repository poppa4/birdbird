/* NORDAP – pic-mb.js: "Mass and balance in one picture" for massbalance.html (uses corepic.js and mbcore.js).
   Three scenes built up in nine steps:
   the aircraft in side view (datum, arms, the CG, % MAC, the three forces in pitch, a forward and an aft loading),
   the mass ladder (DOM, ZFM, TOM, LM against their limits, and the traffic load each limit allows),
   and the envelope (mass against CG with the zero fuel, take-off and landing points).
   Same illustrative A320-sized aeroplane as the lab (MBC). Not AFM or weight-and-balance-manual data. */
(function(){
'use strict';
if(!window.CORE||!window.MBC) return;
const {C,clamp,lerp,ease,at,txt,pill,arrow,jet}=CORE.U;
const L=o=>LAB.L(o), nf=(v,d)=>LAB.nf(v,d||0), M=MBC, A=M.A, T=(en,no)=>L({en,no});
const tt=v=>nf(v/1000,1)+' t', kg=v=>nf(Math.round(v),0)+' kg';
const B0=Object.assign({},M.DEF), BF=Object.assign({},M.DEF,{A:58,B:55,C:42,fwd:1500,aft:1000,bulk:100}), BA=Object.assign({},M.DEF,{A:40,B:54,C:60,fwd:700,aft:2200,bulk:500});
const KEYS=['A','B','C','fwd','aft','bulk'];
const mix=(a,b,k)=>{ const o=Object.assign({},a); KEYS.forEach(q=>{ o[q]=lerp(a[q],b[q],k); }); return o; };
const COL={dom:'#5A6978',tl:'#7FC6EE',fuel:'#F0B440',burnt:'rgba(240,180,64,.13)'};

const steps=[
 {t:{en:'Every load has an arm',no:'Hver last har en arm'},
  d:{en:'Measure from a fixed line, the <em>datum</em>. Each load has a mass and an <em>arm</em>: its distance from the datum. Mass × arm is its <em>moment</em>, how hard it turns the aircraft about the datum.',
     no:'Mål fra en fast linje, <em>datum</em>. Hver last har en masse og en <em>arm</em>: avstanden fra datum. Masse × arm er <em>momentet</em>, hvor hardt lasten dreier flyet om datum.'}},
 {t:{en:'Add the moments: the centre of gravity',no:'Legg sammen momentene: tyngdepunktet'},
  d:{en:'Add all the masses and all the moments. <em>Total moment ÷ total mass</em> is the arm of the centre of gravity, the one point where the aircraft would balance.',
     no:'Legg sammen alle massene og alle momentene. <em>Totalt moment ÷ total masse</em> er armen til tyngdepunktet, det ene punktet der flyet ville balansert.'}},
 {t:{en:'Measured along the wing: % MAC',no:'Målt langs vingen: % MAC'},
  d:{en:'What counts is where the CG lies relative to the wing. So it is given as a percentage of the <em>mean aerodynamic chord</em>, from its leading edge (0 %) to its trailing edge (100 %).',
     no:'Det som teller, er hvor CG ligger i forhold til vingen. Derfor oppgis den som prosent av <em>midlere aerodynamisk korde</em>, fra forkanten (0 %) til bakkanten (100 %).'}},
 {t:{en:'Three forces in pitch',no:'Tre krefter i pitch'},
  d:{en:'The weight acts at the CG. The wing lifts a little behind it, which tips the nose down, so the <em>tail pushes down</em> to balance. The wing has to carry the weight and that tail force.',
     no:'Vekten virker i CG. Vingen løfter litt bak, og det tipper nesen ned, så <em>halen presser ned</em> for å balansere. Vingen må bære vekten og den halekraften.'}},
 {t:{en:'Forward CG: stable but heavy',no:'Fremre CG: stabilt, men tungt'},
  d:{en:'Move the load forward: the CG follows and the tail must push down harder. More lift needed means a <em>higher stall speed, more drag and more fuel</em>, and a heavy rotation. The forward limit is where the elevator runs out.',
     no:'Flytt lasten fremover: CG følger etter, og halen må presse hardere ned. Mer løft betyr <em>høyere steilefart, mer motstand og mer drivstoff</em>, og en tung rotasjon. Fremre grense er der høyderoret ikke strekker til.'}},
 {t:{en:'Aft CG: efficient but touchy',no:'Bakre CG: effektivt, men følsomt'},
  d:{en:'Move the load aft: little tail force, less drag. But the CG is now closer to the <em>neutral point</em>, where the aircraft stops correcting itself. The aft limit keeps a safe distance from it.',
     no:'Flytt lasten bakover: liten halekraft, mindre motstand. Men CG er nå nærmere <em>nøytralpunktet</em>, der flyet slutter å rette seg opp selv. Bakre grense holder trygg avstand til det.'}},
 {t:{en:'How heavy: the mass ladder',no:'Hvor tungt: massestigen'},
  d:{en:'Dry operating mass plus traffic load is the <em>zero fuel mass</em>. Add the take-off fuel: <em>take-off mass</em>. Burn the trip fuel: <em>landing mass</em>. Each of the three has a limit of its own.',
     no:'Tørr operativ masse pluss trafikklast er <em>masse uten drivstoff</em>. Legg til avgangsdrivstoffet: <em>avgangsmasse</em>. Brenn turdrivstoffet: <em>landingsmasse</em>. Hver av de tre har sin egen grense.'}},
 {t:{en:'The lowest limit decides',no:'Den laveste grensen bestemmer'},
  d:{en:'Each limit allows a different traffic load. The <em>smallest</em> one is the allowed traffic load today. What is left of it after the actual load is the <em>underload</em>.',
     no:'Hver grense tillater en ulik trafikklast. Den <em>minste</em> er tillatt trafikklast i dag. Det som er igjen etter den faktiske lasten, er <em>underlasten</em>.'}},
 {t:{en:'Mass and CG together: the envelope',no:'Masse og CG sammen: konvolutten'},
  d:{en:'Plot mass against CG. The zero fuel, take-off and landing points must all lie <em>inside the envelope</em>, because the CG moves as the fuel goes in and burns off.',
     no:'Plott masse mot CG. Punktene uten drivstoff, ved avgang og ved landing må alle ligge <em>innenfor konvolutten</em>, fordi CG flytter seg når drivstoffet fylles og brennes.'},
  go:{en:'Open the trim sheet',no:'Åpne trimarket',fn:()=>{ const b=document.querySelector('#vtabs button[data-v="env"]'); if(b) b.click(); const v=document.querySelector('[data-lab-model]'); if(v) v.scrollIntoView({behavior:'smooth',block:'start'}); }}}];

const ln=(g,x1,y1,x2,y2,col,w,dash)=>{ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.setLineDash([]); };
function cgSym(g,x,y,r,col){ g.save(); g.translate(x,y); g.fillStyle='#10171d'; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.fill(); g.fillStyle=col||'#fff';
  g.beginPath(); g.moveTo(0,0); g.arc(0,0,r,-Math.PI/2,0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0,0); g.arc(0,0,r,Math.PI/2,Math.PI); g.closePath(); g.fill();
  g.strokeStyle=col||'#fff'; g.lineWidth=1.6; g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.stroke(); g.restore(); }

/* ---------- scene A: the aircraft, its loads and the forces ---------- */
function sceneA(g,W,H,p,tm,sm,fs){
  const kf=ease(at(p,4,.8)), ka=ease(at(p,5,.8));
  const S=ka>0?mix(BF,BA,ka):mix(B0,BF,kf), R=M.cg(S), Fz=M.forces(R.to.m,R.to.pct);
  const a0=-1.6, a1=42.4, pad=sm?6:20, s=(W-2*pad)/(a1-a0), X=a=>pad+(a-a0)*s, ua=clamp(s/16,.5,1.15);
  const gy=H*(sm?.52:.59), Z=z=>gy-z*s;
  ln(g,X(a0),gy+.5,X(a1),gy+.5,'rgba(255,255,255,.16)',1);
  /* datum and the ruler of arms */
  ln(g,X(0),Z(8.6),X(0),gy+20,C.amber,1.3,[4,3]); txt(g,T('datum','datum'),X(0)+5,Z(1.0),{size:11*fs,col:C.amber});
  ln(g,X(0),gy+14,X(41),gy+14,'rgba(255,255,255,.3)',1);
  for(let a=0;a<=40;a+=5){ ln(g,X(a),gy+14,X(a),gy+19,'rgba(255,255,255,.3)',1); if(!sm||a%10===0) txt(g,String(a),X(a),gy+31,{size:10*fs,col:C.dim,al:'center',mono:true}); }
  txt(g,T('arm, metres from the datum','arm, meter fra datum'),X(41),gy+45,{size:10*fs,col:C.dim,al:'right'});
  /* the aeroplane, nose to the left so that the arms grow aft */
  g.save(); g.translate(X(A.NOSE+17.2),gy); g.scale(-1,1); jet(g,{x:0,y:0,s,gear:1,eng:[1,1],tm}); g.restore();
  const zone=(x1,x2,z1,z2,frac,col)=>{ const x=X(x1), w=X(x2)-X(x1), y=Z(z2), h=Z(z1)-Z(z2), f=clamp(frac,0,1); g.fillStyle='rgba(13,19,24,.6)'; g.fillRect(x,y,w,h);
    g.save(); g.globalAlpha*=0.3+0.65*f; g.fillStyle=col; g.fillRect(x,y+h*(1-f),w,h*f); g.restore(); g.strokeStyle=col; g.lineWidth=1; g.strokeRect(x+.5,y+.5,w-1,h-1); };
  zone(6.9,14.4,3.75,5.7,S.A/A.SEATS,C.blue); zone(14.6,22.8,3.75,5.7,S.B/A.SEATS,C.blue); zone(22.9,30.7,3.75,5.7,S.C/A.SEATS,C.blue);
  zone(7.6,12.4,2.25,3.5,S.fwd/A.HOLD.fwd,C.violet); zone(22.0,27.0,2.25,3.5,S.aft/A.HOLD.aft,C.violet); zone(27.3,29.7,2.4,3.5,S.bulk/A.HOLD.bulk,C.violet);
  { const sp=M.fuelSplit(S.tof); zone(15.6,18.4,2.2,3.0,sp.ctr/(A.FUELMAX-A.WINGMAX),C.amber); zone(18.6,21.0,2.2,3.0,sp.wing/A.WINGMAX,C.amber); }
  /* step 1: one load, its arm and its moment */
  const kAnn=1-at(p,2,.8);
  if(kAnn>0.01){ g.save(); g.globalAlpha*=kAnn; const ya=Z(7.7), xa=X(A.ARM.aft);
    arrow(g,X(0)+2,ya,xa,ya,C.amber,{lw:1.8,head:7}); ln(g,xa,ya,xa,Z(3.5),C.amber,1,[3,3]);
    txt(g,T('arm','arm')+' '+nf(A.ARM.aft,1)+' m',(X(0)+xa)/2,ya-7,{size:11.5*fs,col:C.amber,al:'center'});
    pill(g,nf(B0.aft)+' kg × '+nf(A.ARM.aft,1)+' m = '+nf(B0.aft*A.ARM.aft)+' kg·m',sm?W/2:(X(0)+xa)/2,sm?H*.07:ya-34,{size:11.5*fs,col:C.ink,al:'center',fit:W,mono:true});
    g.restore(); }
  /* step 2: the CG */
  const k1=ease(at(p,1,.9)), xg=X(R.to.arm);
  if(k1>0.01){ g.save(); g.globalAlpha*=k1; ln(g,xg,Z(4.3),xg,gy+14,'rgba(255,255,255,.4)',1,[2,3]); cgSym(g,xg,Z(4.3),(sm?6:8)*(0.6+0.4*k1));
    const kFormula=k1*(1-at(p,3,.8)); if(kFormula>0.01) pill(g,T('CG = total moment ÷ total mass = ','CG = totalt moment ÷ total masse = ')+nf(R.to.arm,2)+' m',W/2,sm?H*.07:H*.075,{size:12*fs,al:'center',fit:W,a:kFormula/k1});
    g.restore(); }
  /* step 3: % MAC */
  const k2=ease(at(p,2,.9)), yb=gy+(sm?66:84), bh=sm?12:16, bx0=W*(sm?.07:.2), bx1=W*(sm?.93:.8), P=q=>bx0+(bx1-bx0)*clamp(q,-2,102)/100, E=M.limits(clamp(R.to.m,M.MMIN,A.MTOM));
  if(k2>0.01){ g.save(); g.globalAlpha*=k2; const xm0=X(A.LEMAC), xm1=X(A.LEMAC+A.MAC), ym=Z(1.5);
    ln(g,xm0,ym,xm1,ym,C.green,2.4); ln(g,xm0,ym-4,xm0,ym+4,C.green,1.6); ln(g,xm1,ym-4,xm1,ym+4,C.green,1.6);
    ln(g,xm0,ym+4,bx0,yb,'rgba(113,204,147,.35)',1); ln(g,xm1,ym+4,bx1,yb,'rgba(113,204,147,.35)',1);
    g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(bx0,yb,bx1-bx0,bh);
    const k4=at(p,4,.6); if(k4>0.01){ g.save(); g.globalAlpha*=k4; g.fillStyle='rgba(113,204,147,.30)'; g.fillRect(P(E.f),yb,P(E.a)-P(E.f),bh); ln(g,P(E.f),yb-3,P(E.f),yb+bh+3,C.green,2); ln(g,P(E.a),yb-3,P(E.a),yb+bh+3,C.green,2);
      if(sm) txt(g,T('allowed range','tillatt område'),(P(E.f)+P(E.a))/2,yb+bh+31*fs,{size:10.5*fs,col:C.green,al:'center'});
      else { txt(g,T('forward limit','fremre grense'),P(E.f)+3,yb+bh+31*fs,{size:10.5*fs,col:C.green,al:'right'}); txt(g,T('aft limit','bakre grense'),P(E.a)-3,yb+bh+31*fs,{size:10.5*fs,col:C.green,al:'left'}); } g.restore(); }
    for(let q=0;q<=100;q+=25){ ln(g,P(q),yb+bh,P(q),yb+bh+5,'rgba(255,255,255,.3)',1); if(sm&&q===75) continue; txt(g,q+(q===100?' % MAC':' %'),P(q),yb+bh+16*fs,{size:10*fs,col:C.dim,al:q===100?'right':q===0?'left':'center',mono:true}); }
    const k5=at(p,5,.7); if(k5>0.01){ g.save(); g.globalAlpha*=k5; ln(g,P(A.NP),yb-7,P(A.NP),yb+bh+7,C.amber,1.6,[3,2]); txt(g,T('neutral point','nøytralpunkt'),P(A.NP)+5,yb-10,{size:10.5*fs,col:C.amber}); g.restore(); }
    cgSym(g,P(R.to.pct),yb+bh/2,sm?6:7.5);
    pill(g,'CG '+nf(R.to.pct,0)+' % MAC',P(R.to.pct),yb-16,{size:11.5*fs,al:'center',fit:W});
    g.restore(); }
  /* step 4 on: lift, weight and the tail */
  const k3=ease(at(p,3,.9));
  if(k3>0.01){ g.save(); g.globalAlpha*=k3; const xl=X(M.armOf(A.CP)), xt=X(A.TAILARM), wl=(20+46*R.to.m/80000)*ua, ll=(20+46*Fz.lift/80000)*ua, tl=(0.5+3.0*clamp(Math.abs(Fz.tail)/5000,0,1))*s;
    arrow(g,xl,Z(6.4),xl,Z(6.4)-ll*k3,C.green,{lw:3,head:9}); txt(g,T('lift','løft'),xl+8,Z(6.4)-ll+12,{size:12*fs,col:C.green});
    arrow(g,xg,Z(4.3),xg,Z(4.3)+wl*k3,C.white,{lw:3,head:9}); txt(g,T('weight','vekt'),xg-8,Z(4.3)+wl-3,{size:12*fs,col:C.white,al:'right'});
    arrow(g,xt,Z(3.9),xt,Z(3.9)+tl*k3,C.violet,{lw:3,head:9}); txt(g,T('tail','hale'),xt+8,Z(3.9)+tl*.5+4,{size:12*fs,col:C.violet});
    const kv=at(p,4,.6); if(kv>0.01){ const s1=T('tail down-force ','nedoverkraft på halen ')+tt(Fz.tail), s2=T('stall speed +','steilefart +')+nf(Fz.vs*100,1)+' %';
      if(sm){ pill(g,s1,W/2,H*.07,{size:11*fs,col:C.violet,al:'center',fit:W,a:kv}); pill(g,s2,W/2,H*.07+24*fs,{size:11*fs,al:'center',fit:W,a:kv}); }
      else pill(g,s1+'  ·  '+s2,W/2,H*.075,{size:12*fs,al:'center',fit:W,a:kv}); }
    g.restore(); }
}

/* ---------- scene B: the mass ladder and the limit that decides ---------- */
function sceneB(g,W,H,p,sm,fs){
  const R=M.masses(B0), k6=at(p,6,1), k7=ease(at(p,7,.9));
  const bx0=W*(sm?.13:.09), bx1=W*(sm?.95:.56), by0=H*(sm?.11:.16), by1=H*(sm?.52:.80);
  const mLo=36000, mHi=81000, Y=m=>by1-(by1-by0)*(clamp(m,mLo,mHi)-mLo)/(mHi-mLo);
  /* axis */
  ln(g,bx0,by0-6,bx0,by1,'rgba(255,255,255,.3)',1); ln(g,bx0,by1+.5,bx1,by1+.5,'rgba(255,255,255,.3)',1);
  for(let m=40000;m<=80000;m+=10000){ ln(g,bx0-4,Y(m),bx1,Y(m),'rgba(255,255,255,.07)',1); txt(g,nf(m/1000),bx0-7,Y(m)+4,{size:10*fs,col:C.dim,al:'right',mono:true}); }
  txt(g,'t',bx0-7,by0-12,{size:10*fs,col:C.dim,al:'right',mono:true});
  const bars=[{n:'DOM',v:A.DOM,parts:[[A.DOM,COL.dom]]},
    {n:'ZFM',v:R.zfm,parts:[[A.DOM,COL.dom],[R.tl,COL.tl]],lim:A.MZFM,ln:'MZFM'},
    {n:'TOM',v:R.tom,parts:[[A.DOM,COL.dom],[R.tl,COL.tl],[B0.tof,COL.fuel]],lim:A.MTOM,ln:'MTOM'},
    {n:'LM',v:R.lm,parts:[[A.DOM,COL.dom],[R.tl,COL.tl],[B0.tof-B0.trip,COL.fuel],[B0.trip,COL.burnt,1]],lim:A.MLM,ln:'MLM'}];
  const gap=(bx1-bx0)/bars.length, bw=gap*(sm?.56:.5);
  bars.forEach((b,i)=>{ const k=ease(clamp(k6*4.4-i,0,1)); if(k<=0.01) return; g.save(); g.globalAlpha*=k; const x=bx0+gap*(i+.5)-bw/2; let m=0;
    b.parts.forEach(([dm,col,ghost])=>{ const yA=Y(m), yB=Y(m+dm*k); if(m+dm>mLo){ if(ghost){ g.strokeStyle='rgba(240,180,64,.7)'; g.setLineDash([3,3]); g.lineWidth=1; g.strokeRect(x+.5,yB+.5,bw-1,Math.max(0,yA-yB-1)); g.setLineDash([]); g.fillStyle=col; g.fillRect(x,yB,bw,yA-yB); }
        else { g.fillStyle=col; g.fillRect(x,yB,bw,yA-yB); } } m+=dm; });
    txt(g,b.n,x+bw/2,by1+17*fs,{size:12*fs,col:C.ink,al:'center'}); txt(g,tt(b.v),x+bw/2,by1+31*fs,{size:10.5*fs,col:C.dim,al:'center',mono:true});
    if(b.lim){ ln(g,x-gap*.16,Y(b.lim),x+bw+gap*.16,Y(b.lim),C.red,2); const s0=b.ln+' '+nf(b.lim/1000,1); g.font='600 '+(10.5*fs)+'px '+CORE.U.FONT.body; const tw=g.measureText(s0).width; g.fillStyle='rgba(14,20,26,.82)'; g.fillRect(x+bw/2-tw/2-4,Y(b.lim)-19*fs,tw+8,15*fs); txt(g,s0,x+bw/2,Y(b.lim)-7,{size:10.5*fs,col:C.red,al:'center'}); }
    g.restore(); });
  /* what was added or taken away between the bars */
  const ops=[T('+ crew, catering','+ besetning, catering'),T('+ traffic load','+ trafikklast'),T('+ take-off fuel','+ avgangsdrivstoff'),T('− trip fuel','− turdrivstoff')];
  if(!sm) bars.forEach((b,i)=>{ if(i===0) return; const k=ease(clamp(k6*4.4-i,0,1)); if(k<=0.01) return; const x=bx0+gap*i; ln(g,x,by1+6,x,by1+(i===2?58:44)*fs,'rgba(255,255,255,.18)',1); txt(g,ops[i],x,by1+(i===2?70:56)*fs,{size:10.5*fs,col:i===1?C.blue:C.amber,al:'center',a:k}); });
  else if(k7<0.99){ g.save(); g.globalAlpha*=1-k7; const lx=bx0, ly=by1+50*fs; [[COL.dom,T('dry operating mass','tørr operativ masse')],[COL.tl,T('traffic load','trafikklast')],[COL.fuel,T('fuel','drivstoff')]].reduce((x,[c,s])=>{ g.fillStyle=c; g.fillRect(x,ly-8,9,9); return x+15+txt(g,s,x+13,ly,{size:10*fs,col:C.dim})+10; },lx); g.restore(); }
  /* step 8: the traffic load each limit allows */
  if(k7>0.01){ g.save(); g.globalAlpha*=k7;
    const px0=W*(sm?.22:.69), px1=W*(sm?.92:.95), py0=H*(sm?.72:.30), rowH=(sm?24:38)*fs, tMax=26000, PX=v=>px0+(px1-px0)*clamp(v,0,tMax)/tMax;
    txt(g,T('Traffic load each limit allows','Trafikklast hver grense tillater'),sm?W*.06:px0-W*.07,py0-18*fs,{size:12.5*fs,col:C.ink});
    const names={zfm:'MZFM',tom:'MTOM',lm:'MLM'};
    R.lim.forEach((l,i)=>{ const y=py0+i*rowH, gov=l.k===R.gov.k, h=(sm?12:16)*fs; txt(g,names[l.k],px0-8,y+h*.78,{size:11*fs,col:gov?C.green:C.dim,al:'right'});
      g.fillStyle='rgba(255,255,255,.06)'; g.fillRect(px0,y,px1-px0,h); g.fillStyle=gov?C.green:'rgba(142,153,164,.55)'; g.fillRect(px0,y,(PX(l.v)-px0)*k7,h);
      txt(g,tt(l.v),PX(l.v)+6,y+h*.78,{size:10.5*fs,col:gov?C.green:C.dim,mono:true}); });
    const yT=py0-6, yBm=py0+3*rowH-4; ln(g,PX(R.tl),yT,PX(R.tl),yBm,C.blue,2);
    txt(g,T('actual ','faktisk ')+tt(R.tl),PX(R.tl),yBm+14*fs,{size:10.5*fs,col:C.blue,al:'center'});
    const gi=R.lim.findIndex(l=>l.k===R.gov.k), yg=py0+gi*rowH+(sm?12:16)*fs+5; ln(g,PX(R.tl),yg,PX(R.gov.v),yg,C.white,1.4); ln(g,PX(R.gov.v),yg-3,PX(R.gov.v),yg+3,C.white,1.4);
    pill(g,T('underload ','underlast ')+kg(R.under),sm?W/2:(px0+px1)/2,yBm+(sm?34:40)*fs,{size:11.5*fs,al:'center',fit:W});
    g.restore(); }
}

/* ---------- scene C: the envelope ---------- */
function sceneC(g,W,H,p,sm,fs){
  const k=at(p,8,1), R=M.cg(B0);
  const x0=W*(sm?.15:.11), x1=W*(sm?.95:.86), y0=H*(sm?.15:.13), y1=H*(sm?.84:.84), q0=10, q1=46, m0=38000, m1=81000;
  const X=q=>x0+(x1-x0)*(q-q0)/(q1-q0), Y=m=>y1-(y1-y0)*(m-m0)/(m1-m0);
  ln(g,x0,y0,x0,y1,'rgba(255,255,255,.3)',1); ln(g,x0,y1+.5,x1,y1+.5,'rgba(255,255,255,.3)',1);
  for(let q=10;q<=45;q+=5){ ln(g,X(q),y1,X(q),y1+5,'rgba(255,255,255,.3)',1); if(!sm||q%10===0) txt(g,String(q),X(q),y1+17*fs,{size:10*fs,col:C.dim,al:'center',mono:true}); }
  txt(g,T('CG, % MAC','CG, % MAC'),x1,y1+31*fs,{size:10.5*fs,col:C.dim,al:'right'});
  for(let m=40000;m<=80000;m+=10000){ ln(g,x0-4,Y(m),x1,Y(m),'rgba(255,255,255,.06)',1); txt(g,nf(m/1000),x0-7,Y(m)+4,{size:10*fs,col:C.dim,al:'right',mono:true}); }
  txt(g,T('mass, t','masse, t'),sm?4:x0-7,y0-9,{size:10.5*fs,col:C.dim,al:sm?'left':'right'});
  /* the envelope */
  const ke=ease(clamp(k*4,0,1)); g.save(); g.globalAlpha*=ke; g.beginPath();
  for(let m=M.MMIN;m<=A.MTOM;m+=500){ const e=M.limits(m); m===M.MMIN?g.moveTo(X(e.f),Y(m)):g.lineTo(X(e.f),Y(m)); }
  for(let m=A.MTOM;m>=M.MMIN;m-=500){ const e=M.limits(m); g.lineTo(X(e.a),Y(m)); } g.closePath();
  g.fillStyle='rgba(113,204,147,.12)'; g.fill(); g.strokeStyle=C.green; g.lineWidth=2; g.stroke();
  [[A.MZFM,'MZFM'],[A.MLM,'MLM'],[A.MTOM,'MTOM']].forEach(([m,t])=>{ const e=M.limits(m); ln(g,X(e.f),Y(m),X(e.a),Y(m),'rgba(236,90,71,.8)',1.2,[4,4]); txt(g,t,x1+4,Y(m)+4,{size:10.5*fs,col:C.red,al:sm?'right':'left'}); if(!sm) ln(g,X(e.a),Y(m),x1,Y(m),'rgba(236,90,71,.25)',1,[2,4]); });
  txt(g,T('forward limit','fremre grense'),X(15)+8,Y(45000),{size:10.5*fs,col:C.green}); txt(g,T('aft limit','bakre grense'),X(39)-8,Y(45000),{size:10.5*fs,col:C.green,al:'right'});
  g.restore();
  /* the three points and the fuel between them */
  const kz=ease(clamp(k*4-1,0,1)), kl=clamp(k*4-1.6,0,1), kt=ease(clamp(k*4-2.4,0,1)), kb=clamp(k*4-2.8,0,1), kd=ease(clamp(k*4-3.4,0,1));
  const part=(pts,kk,col,dash,w)=>{ const n=Math.max(1,Math.round((pts.length-1)*kk)); if(kk<=0.01) return; g.strokeStyle=col; g.lineWidth=w||2; g.setLineDash(dash||[]); g.beginPath(); for(let i=0;i<=n;i++){ const q=pts[i]; i?g.lineTo(X(q.pct),Y(q.m)):g.moveTo(X(q.pct),Y(q.m)); } g.stroke(); g.setLineDash([]); };
  part(R.load,kl,C.amber,[2,4],2); part(R.path,kb,C.violet,[],2.4);
  const pt=(q,kk,col,lab,al,dy)=>{ if(kk<=0.01) return; g.save(); g.globalAlpha*=kk; g.fillStyle=col; g.beginPath(); g.arc(X(q.pct),Y(q.m),5.5,0,Math.PI*2); g.fill(); g.strokeStyle='#0e141a'; g.lineWidth=1.5; g.stroke();
    pill(g,lab,X(q.pct)+(al==='right'?-10:10),Y(q.m)+(dy||0),{size:11*fs,col,al,fit:W}); g.restore(); };
  pt(R.zf,kz,C.blue,T('zero fuel','uten drivstoff')+' '+tt(R.zf.m),'right',6);
  pt(R.to,kt,C.white,T('take-off','avgang')+' '+tt(R.to.m),'left',-4);
  pt(R.ld,kd,C.violet,T('landing','landing')+' '+tt(R.ld.m),'left',8);
  if(kd>0.01) pill(g,T('all three inside: within limits for the whole flight','alle tre innenfor: innenfor grensene hele flygingen'),W/2,sm?H*.045:H*.06,{size:11.5*fs,col:C.green,al:'center',fit:W,a:kd});
}

function draw(g,W,H,p,tm){
  const sm=W<640, fs=sm?.88:1, kB=at(p,6,.7), kC=at(p,8,.7), aA=1-kB, aB=kB*(1-kC), aC=kC;
  if(aA>0.01){ g.save(); g.globalAlpha=aA; sceneA(g,W,H,p,tm,sm,fs); g.restore(); }
  if(aB>0.01){ g.save(); g.globalAlpha=aB; sceneB(g,W,H,p,sm,fs); g.restore(); }
  if(aC>0.01){ g.save(); g.globalAlpha=aC; sceneC(g,W,H,p,sm,fs); g.restore(); }
}

function mount(){
  const host=document.getElementById('corePic'); if(!host) return;
  CORE.mount(host,{id:'essentials',steps,draw,aspect:16/10.6,aspectSm:1/1.06,dwell:6.5,
    title:{en:'Mass and balance in one picture',no:'Masse og balanse i ett bilde'},
    sub:{en:'Where the mass sits, what that does to the aircraft, how heavy it may be, and how the two meet in one envelope.',no:'Hvor massen ligger, hva det gjør med flyet, hvor tungt det kan være, og hvordan de to møtes i én konvolutt.'},
    label:{en:'Animated side view of an airliner with its loads, datum, centre of gravity and the forces in pitch, then the mass ladder against its limits, then the centre-of-gravity envelope.',no:'Animert sideriss av et rutefly med lasten, datum, tyngdepunktet og kreftene i pitch, deretter massestigen mot grensene, og til slutt tyngdepunktskonvolutten.'},
    foot:{en:'Illustrative aircraft the size of an A320: DOM 42.5 t, MZFM 61 t, MTOM 78 t, MLM 64.5 t. Not flight manual or load sheet data.',no:'Illustrerende fly på størrelse med A320: DOM 42,5 t, MZFM 61 t, MTOM 78 t, MLM 64,5 t. Ikke data fra flygehåndbok eller lasteark.'}});
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
})();
