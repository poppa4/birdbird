/* NORDAP – ifd.js: the page of the Integrated Flight Dynamics Lab (flightdynamics.html).
   ifdcore.js is the simulation (no DOM) and ifd3d.js draws it in three dimensions. This file is everything between the reader and those two:
   the loop that runs the model, the scenarios, the controls, the flight deck strip, the cause-and-effect map, the charts and the texts.

   Every control goes through cmd(key, value): it changes the state and writes the change to a log. The recorder keeps a full snapshot
   every five seconds. Because the model is deterministic, a snapshot plus the log rebuilds any earlier moment exactly, so the reader can
   drag the timeline back, look at everything as it was, and fly on from there. */
(function(){
'use strict';
const I=window.IFD; if(!I||!window.LAB) return;
const {L,el,nf}=LAB, t2=(en,no)=>({en,no});
const AC=I.AC, D2R=I.D2R, R2D=I.R2D, FT=I.FT, KT=I.KT, FPM=I.FPM, clamp=I.clamp;
const reduce=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
const MONO='"IBM Plex Mono",ui-monospace,Menlo,monospace', SANS='"Public Sans",system-ui,sans-serif';
const C={bg:'#0a0f13',pan:'#121b22',pan2:'#18232c',line:'rgba(255,255,255,.13)',grid:'rgba(255,255,255,.07)',dim:'#8B99A7',txt:'#C9D4DB',hi:'#EEF3F7',cy:'#7FCBE8',gr:'#71CC93',am:'#F0B440',rd:'#EC5A47',vi:'#B9A6F0',sky:'#3D7FB0',gnd:'#7A5A36'};
const n0=v=>nf(v,0), n1=v=>nf(v,1), n2=v=>nf(v,2), sg=(v,d)=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),d||0);
const mmss=t=>{ t=Math.max(0,t); const m=Math.floor(t/60), s=Math.floor(t%60); return m+':'+(s<10?'0':'')+s; };
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const deep=()=>LAB.depth==='deep';
function tx(g,s,x,y,col,al,size,wt,font){ g.font=`${wt||500} ${size||11}px ${font||MONO}`; g.fillStyle=col||C.txt; g.textAlign=al||'left'; g.fillText(s,x,y); }
function ln(g,x1,y1,x2,y2,col,w,dash){ g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.stroke(); g.setLineDash([]); }
function rr(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }

/* ================= state ================= */
let S=null, P=null;                 // the live aeroplane, and the rebuilt one while the timeline is dragged back (null = live)
const REC=I.Recorder(900);
let LOG=[], PLI=0;                  // inputs {t,k,v}; index of the next one to apply while rebuilding
let SC='free', RUN=true, RATE=1, VIEW='3d', CAM='chase', SEL=null, PSEL='drag';
const LAY={forces:true,flow:false,cp:false,xray:false,path:true};
let REF=null;                       // the pinned reference: {t, sig, n}
let EDT=[], CHT=[], CHV=[];                 // when each link of the map, and each step of the scenario's chain, first changed (sim time)
let PF=null, PFt=-1e9;              // margins and performance (IFD.perf), refreshed twice a second
let acc=0, lastTs=0, onScreen=true, noteT=0;
const Q=()=>P||S;                   // what the page shows

/* numbers used by the chain, the Numbers card and the reference */
function numsOf(Z,pf){ const o=Z.out, e=Z.eng, K=Z.fcs;
  return {t:Z.t,cas:o.cas,mach:o.mach,alt:o.alt,vs:o.vs/FPM,alpha:o.alpha*R2D,beta:o.beta*R2D,theta:o.theta*R2D,phi:o.phi*R2D,hdg:o.hdg,CL:o.CL,CLmax:o.CLmax,aStall:o.aStall*R2D,aProt:K.pa?K.pa.prot*R2D:0,
    LD:o.LD,D:o.D,T:o.T,L:o.L,ps:(o.T-o.D)*o.V/o.W/FPM,n1:Math.max(e[0].n1,e[1].n1),x:Math.max(e[0].x,e[1].x),tmax:e[0].tmax+e[1].tmax,ff:e[0].ff+e[1].ff,m:o.m,cg:o.cg,ths:AC.rig-Z.surf.it,sm:o.sm,Lt:o.Lt,
    gStall:o.CLmax*o.qb*AC.S/o.W,gBuf:STAB.CLbuf(clamp(o.mach,0.2,0.88))*o.qb*AC.S/o.W,vs1g:pf?pf.vs:null,sat:o.sat,rho:o.at.rho,nz:o.n[2],rud:Z.surf.rud,ail:Z.surf.ail,ice:Z.ice.wing}; }
const wUp=Z=>-Z.out.wind.wn[2]/FPM;                    // vertical speed of the air, ft/min, up positive

/* ================= scenarios ================= */
/* init: IFD.create options · setup(S): after creation · ev: [{t, f(S), n: note}] fired at a simulation time (also when a moment is rebuilt)
   drv(S): called every step while S.ui.drv is true · chain: the cause-and-effect steps, each lit when ok(S, R) first holds (R = reference numbers)
   rate: starting speed · rates: [{t, r}] speed changes that go with the script (live only) · g: default graphs · lay/cam/view: what to show */
const apOn=(S,o)=>{ const K=S.fcs; K.ap.on=true; K.athr.on=true; Object.assign(K.ap,o||{}); };
const SCN=[
{k:'free',t:t2('Free flight','Fri flyging'),init:{alt:10000,cas:250,zfm:58000,fuel:9000},setup:S=>apOn(S),rate:1,g:['spd','alt','eng'],
 see:t2('Steady flight at 10,000 ft and 250 kt with the autopilot and autothrust holding it there. Change anything in the controls and watch what else moves: the <b>Cause and effect</b> view lights the links that carry the change.',
        'Jevn flyging i 10 000 ft og 250 kt, med autopilot og autothrust som holder flyet der. Endre hva som helst i kontrollene og se hva annet som flytter seg: visningen <b>Årsak og virkning</b> lyser opp koblingene som bærer endringen.'),
 doIt:t2('Nothing has been changed yet. Try <b>Atmosphere → ISA deviation +20 °C</b> and see which links light up, or pick a scenario.','Ingenting er endret ennå. Prøv <b>Atmosfære → ISA-avvik +20 °C</b> og se hvilke koblinger som lyser opp, eller velg et scenario.'),chain:[]},

{k:'ice',t:t2('Icing','Ising'),init:{alt:15000,cas:210,zfm:58000,fuel:8000},setup:S=>apOn(S),rate:16,rates:[{t:150,r:4},{t:232,r:1}],g:['ice','spd','eng','aoa'],view:'3d',lay:{flow:true},cam:'wing',
 ev:[{t:4,f:S=>{ S.env.cloud=true; S.env.lwc=0.5; S.env.mvd=20; },n:t2('Into cloud with supercooled droplets. The wing anti-ice is off.','Inn i sky med underkjølte dråper. Vingeavisingen er av.')},
     {t:150,f:S=>{ S.fcs.ap.spdT=180; S.fcs.ap.spdMode='cas'; },n:t2('Two and a half minutes of ice. The crew slows to 180 kt: 1.23 times the stall speed of a clean wing.','To og et halvt minutt med is. Besetningen senker farten til 180 kt: 1,23 ganger steilefarten til en ren vinge.')},
     {t:232,n:t2('Buffet at a speed that was safe three minutes ago.','Buffet ved en fart som var trygg for tre minutter siden.')}],
 see:t2('Level at 15,000 ft and 210 kt, about to enter cloud at −15 °C with the wing anti-ice off. The run starts at 16 times real time. Watch the stall speed in the <b>Numbers</b> card climb toward the speed you are flying.',
        'Rett fram i 15 000 ft og 210 kt, på vei inn i sky ved −15 °C med vingeavisingen av. Kjøringen starter i 16 ganger virkelig tid. Følg med på steilefarten i kortet <b>Tall</b>: den klatrer mot farten du flyr.'),
 doIt:t2('Now switch on <b>Wing anti-ice</b> (Aircraft). The wing sheds its ice in about a minute and the margins come back. The tail has no anti-ice and keeps its ice.','Slå nå på <b>Vingeavising</b> (Fly). Vingen kvitter seg med isen på omtrent et minutt, og marginene kommer tilbake. Halen har ingen avising og beholder isen.'),
 chain:[
  {t:t2('Cloud, and a surface temperature below freezing: the droplets freeze where they hit','Sky, og en overflatetemperatur under frysepunktet: dråpene fryser der de treffer'),ok:S=>S.ice.on,v:S=>`${n1(S.ice.Trec)} °C`},
  {t:t2('Ice builds on the unprotected leading edges','Is bygger seg opp på de ubeskyttede forkantene'),ok:S=>S.ice.wing>0.04,v:S=>`${n1(S.ice.wing)} mm`},
  {t:t2('The rough leading edge lowers the maximum lift and the stall angle','Den ru forkanten senker maksimalt løft og steilevinkelen'),ok:(S,R)=>S.out.CLmax<R.CLmax*0.93,v:(S,R)=>`CLmax ${n2(R.CLmax)} → ${n2(S.out.CLmax)}`},
  {t:t2('The stall speed rises','Steilefarten øker'),ok:(S,R)=>Math.sqrt(R.CLmax/S.out.CLmax)>1.05,v:(S,R)=>`VS1g ${n0(R.vs1g)} → ${n0(PF&&!P?PF.vs:R.vs1g*Math.sqrt(R.CLmax/S.out.CLmax))} kt`},
  {t:t2('Drag rises, so the autothrust adds thrust to hold the speed','Motstanden øker, så autothrust legger på skyvekraft for å holde farten'),ok:(S,R)=>S.out.D>R.D*1.06&&S.eng[0].n1>R.n1+1.5,v:(S,R)=>`N1 ${n0(R.n1)} → ${n0(S.eng[0].n1)} %`},
  {t:t2('The stall angle is now below the protection angle: the wing can stall before the protection acts','Steilevinkelen er nå under beskyttelsesvinkelen: vingen kan steile før beskyttelsen griper inn'),ok:S=>S.out.aStall<S.fcs.pa.prot,v:S=>`${n1(S.out.aStall*R2D)}° < ${n1(S.fcs.pa.prot*R2D)}°`},
  {t:t2('Slowed to a normal speed for a clean wing, the flow starts to separate: buffet','Ved en fart som er normal for en ren vinge, begynner strømningen å løsne: buffet'),ok:S=>S.out.buf>0.2||S.out.sep>0.12,v:S=>`${n0(S.out.cas)} kt`}]},

{k:'high',t:t2('High altitude','Stor høyde'),init:{alt:37000,mach:0.78,zfm:60000,fuel:10000},setup:S=>apOn(S),rate:16,rates:[{t:600,r:1}],g:['alt','vs','aoa','eng'],view:'perf',
 ev:[{t:5,f:S=>{ S.fcs.ap.vert='op'; S.fcs.ap.altT=39000; },n:t2('Climb to FL390 at Mach 0.78, 70 tonnes.','Stigning til FL390 ved Mach 0,78, 70 tonn.')},
     {t:600,f:S=>{ S.env.turb=2; },n:t2('Level at FL390. The aeroplane runs into moderate turbulence.','Rett fram i FL390. Flyet kommer inn i moderat turbulens.')}],
 see:t2('70 tonnes at FL370, climbing to FL390 at Mach 0.78, 16 times faster than real time. In the <b>Performance</b> view the speed band narrows and the thrust in hand shrinks as the aeroplane climbs.',
        '70 tonn i FL370, på vei opp til FL390 ved Mach 0,78, 16 ganger raskere enn virkelig tid. I visningen <b>Ytelse</b> smalner fartsbåndet og skyvekraftreserven krymper mens flyet stiger.'),
 doIt:t2('Try the same climb 6 tonnes lighter (<b>Aircraft → Zero fuel mass</b>), or on a day 10 °C warmer than standard (<b>Atmosphere</b>).','Prøv samme stigning 6 tonn lettere (<b>Fly → Masse uten drivstoff</b>), eller på en dag 10 °C varmere enn standard (<b>Atmosfære</b>).'),
 chain:[
  {t:t2('Thinner air: at the same Mach number the wing needs a larger angle of attack','Tynnere luft: ved samme machtall trenger vingen større angrepsvinkel'),ok:(S,R)=>S.out.alt>R.alt+300&&S.out.alpha*R2D>R.alpha+0.04,v:(S,R)=>`α ${n2(R.alpha)}° → ${n2(S.out.alpha*R2D)}°`},
  {t:t2('The margin to buffet shrinks: less than 1.3 g in hand','Marginen til buffet krymper: mindre enn 1,3 g igjen'),ok:S=>numsOf(S).gBuf<1.3,v:S=>`${n2(numsOf(S).gBuf)} g`},
  {t:t2('Thinner air gives the engines less to work with: the thrust available falls','Tynnere luft gir motorene mindre å jobbe med: tilgjengelig skyvekraft faller'),ok:(S,R)=>S.eng[0].tmax+S.eng[1].tmax<R.tmax*0.98,v:(S,R)=>`${sg((S.eng[0].tmax+S.eng[1].tmax)/R.tmax*100-100,0)} %`},
  {t:t2('The climb fades','Stigningen dør ut'),ok:(S,R)=>S.out.alt>R.alt+600&&S.out.vs/FPM<230,v:S=>`${n0(S.out.vs/FPM)} ft/min`},
  {t:t2('Level at FL390 with little thrust and little lift in hand','Rett fram i FL390 med lite skyvekraft og lite løft å gå på'),ok:S=>S.fcs.ap.vert==='alt'&&Math.abs(S.out.alt-39000)<60,v:S=>`${n0(numsOf(S).ps)} ft/min · ${n2(numsOf(S).gBuf)} g`},
  {t:t2('A gust is enough: the angle of attack reaches the protection and the autopilot drops out','Et vindkast er nok: angrepsvinkelen når beskyttelsen og autopiloten faller ut'),ok:S=>S.t>600&&!S.fcs.ap.on,fz:1,v:S=>t2(`α ${n1(S.out.alpha*R2D)}°`,`α ${n1(S.out.alpha*R2D)}°`)}]},

{k:'pitot',t:t2('Pitot-static failure','Pitot-statisk feil'),init:{alt:35000,mach:0.78,zfm:58000,fuel:9000},setup:S=>apOn(S),rate:1,g:['src','eng','alt'],view:'3d',
 ev:[{t:6,f:S=>{ S.env.crystals=3; },n:t2('Ice crystals near the top of a storm. The probes are heated, but the crystals arrive faster than the heat can melt them.','Iskrystaller nær toppen av et uvær. Sondene er oppvarmet, men krystallene kommer raskere enn varmen klarer å smelte dem.')},
     {t:75,f:S=>{ S.env.crystals=0; },n:t2('Out of the crystals. The probes clear in about 20 seconds; the computers do not take the rejected sources back by themselves.','Ute av krystallene. Sondene åpner seg på omtrent 20 sekunder; computerne tar ikke de forkastede kildene tilbake av seg selv.')}],
 see:t2('Cruise at FL350 and Mach 0.78. In a few seconds the aeroplane meets ice crystals. Watch the three airspeed sources in the flight deck strip, and remember that the aeroplane itself has no fault.',
        'Cruise i FL350 og Mach 0,78. Om noen sekunder møter flyet iskrystaller. Følg de tre fartskildene i cockpitstripen, og husk at selve flyet ikke har noen feil.'),
 doIt:t2('Fly it on pitch and thrust: bring the <b>thrust levers</b> back to about 80 % N1 and keep the pitch near 2.5°. The speed tape cannot tell you the speed; pitch and thrust can.','Fly på pitch og skyvekraft: trekk <b>skyvehendlene</b> tilbake til omtrent 80 % N1 og hold pitch nær 2,5°. Fartsbåndet kan ikke fortelle deg farten; pitch og skyvekraft kan.'),
 chain:[
  {t:t2('Ice crystals collect in the pitot probes faster than the heating melts them','Iskrystaller samler seg i pitotrørene raskere enn varmen smelter dem'),ok:S=>Math.max(...S.ice.probe)>0.3,v:S=>S.ice.probe.map(x=>n0(Math.min(1,x)*100)).join(' / ')+' %'},
  {t:t2('The captain’s probe blocks first: its airspeed falls and the other two outvote it','Kapteinens sonde blokkeres først: farten den viser faller, og de to andre stemmer den ned'),ok:S=>S.vote.rej[0],fz:1,v:S=>`${n0(S.adr[0].cas)} kt`},
  {t:t2('A second probe blocks: the autothrust sees the speed fall and adds thrust','En sonde til blokkeres: autothrust ser farten falle og legger på skyvekraft'),ok:(S,R)=>S.vote.rej[0]&&Math.max(S.eng[0].x,S.eng[1].x)>R.x+0.05,v:(S,R)=>`N1 ${n0(R.n1)} → ${n0(S.eng[0].n1)} %`},
  {t:t2('Two sources that disagree: the computers cannot tell which one is right','To kilder som er uenige: computerne kan ikke vite hvem som har rett'),ok:S=>S.vote.dis,fz:1,v:S=>S.adr.map(a=>n0(a.cas)).join(' / ')+' kt'},
  {t:t2('No reliable air data: alternate law, autopilot and autothrust off, protections lost','Ingen pålitelige luftdata: alternativ lov, autopilot og autothrust av, beskyttelsene borte'),ok:S=>S.fcs.law!=='normal',v:S=>LAWN[S.fcs.law]},
  {t:t2('Thrust lock: the engines stay at the high thrust the autothrust left them at','Låst skyvekraft: motorene blir stående på den høye skyvekraften autothrust forlot dem med'),ok:(S,R)=>!S.fcs.athr.on&&S.eng[0].x>R.x+0.05,v:S=>`N1 ${n0(S.eng[0].n1)} %`},
  {t:t2('The real speed rises toward the limit while the indicated speed reads low','Den virkelige farten stiger mot grensen mens den viste farten er lav'),ok:(S,R)=>S.fcs.law!=='normal'&&S.out.mach>R.mach+0.008,v:S=>`Mach ${n2(S.out.mach)} · ${n0(S.adr[0].cas)} kt`}]},

{k:'eng',t:t2('Engine failure','Motorsvikt'),init:{alt:3000,cas:165,zfm:58000,fuel:8000,conf:2},rate:1,g:['lat','vs','eng','drag'],view:'3d',cam:'rear',
 setup:S=>{ I.trim(S,{alt:3000,cas:165,thr:1}); S.ctl.thr=[1,1]; Object.assign(S.fcs.ap,{on:true,vert:'op',altT:9000,spdT:165,spdMode:'cas'}); },
 ev:[{t:6,f:S=>{ S.fail.eng[0]=true; },n:t2('Engine 1 fails at take-off thrust.','Motor 1 svikter på avgangsskyvekraft.')},
     {t:34,n:t2('The autopilot holds the heading with bank and sideslip. Nobody has touched the rudder yet.','Autopiloten holder kursen med krengning og sideslip. Ingen har rørt sideroret ennå.')}],
 see:t2('Climbing out at 165 kt with flaps 1+F and take-off thrust, autopilot on. Engine 1 fails after six seconds. Watch the nose, the wings and the drag arrow.',
        'Utklatring i 165 kt med klaff 1+F og avgangsskyvekraft, autopilot på. Motor 1 svikter etter seks sekunder. Følg nesa, vingene og motstandspilen.'),
 doIt:t2('Now press <b>Centre the slip with rudder</b> (Automation and controls) and compare the drag and the climb rate before and after.','Trykk nå <b>Sentrer sideslipen med sideror</b> (Automatikk og kontroller) og sammenlign motstanden og stigehastigheten før og etter.'),
 chain:[
  {t:t2('One engine gone: half the thrust, and the dead engine drags','Én motor borte: halve skyvekraften, og den døde motoren bremser'),ok:S=>!S.eng[0].run,v:S=>`${n0(S.out.T/1000)} kN`},
  {t:t2('The live engine sits 5.75 m off the centreline: it yaws the nose toward the dead one','Den gode motoren sitter 5,75 m fra senterlinja: den girer nesa mot den døde'),ok:(S,R)=>!S.eng[0].run&&(Math.abs(I.w180(S.out.hdg-R.hdg))>1||Math.abs(S.out.beta)>1.5*D2R),v:S=>`${n0((S.eng[1].thr-S.eng[0].thr)*AC.yEng/1000)} kN·m`},
  {t:t2('The aeroplane now flies partly sideways through the air: sideslip','Flyet går nå delvis sidelengs gjennom lufta: sideslip'),ok:S=>Math.abs(S.out.beta)>3*D2R,v:S=>`β ${n1(Math.abs(S.out.beta*R2D))}°`},
  {t:t2('Sideslip on a swept wing rolls the aeroplane; the roll law holds it with aileron and spoilers','Sideslip på en pilvinge ruller flyet; rulleloven holder imot med balanseror og spoilere'),ok:S=>Math.abs(S.surf.ail)>8,v:S=>`${n0(Math.abs(S.surf.ail))}° · ${n0(Math.abs(S.surf.rsp)*100)} %`},
  {t:t2('Sideslip, aileron and spoilers add drag while half the thrust is gone: the climb collapses','Sideslip, balanseror og spoilere gir motstand mens halve skyvekraften er borte: stigningen kollapser'),ok:(S,R)=>!S.eng[0].run&&numsOf(S).ps<0.45*R.ps,v:(S,R)=>`${n0(R.ps)} → ${n0(numsOf(S).ps)} ft/min`},
  {t:t2('Its generator and hydraulic pump stop too: generator 2 feeds both buses, the transfer unit drives the green system','Generatoren og hydraulikkpumpa stopper også: generator 2 forsyner begge skinnene, overføringsenheten driver grønt system'),ok:S=>!S.sys.gen[0]&&!S.eng[0].run,v:S=>'GEN 2 · PTU'},
  {t:t2('Rudder toward the live engine centres the slip: the ailerons relax, the drag falls and the climb comes back','Sideror mot den gode motoren sentrerer sideslipen: balanserorene slapper av, motstanden faller og stigningen kommer tilbake'),ok:S=>!S.eng[0].run&&S.ctl.autoRud&&Math.abs(S.out.beta)<1.5*D2R&&Math.abs(S.surf.rud)>5,v:S=>`${n0(Math.abs(S.surf.rud))}° · ${n0(numsOf(S).ps)} ft/min`}]},

{k:'cg',t:t2('Centre of gravity','Tyngdepunkt'),init:{alt:35000,mach:0.78,zfm:58000,fuel:9000,cg:20},setup:S=>apOn(S),rate:4,g:['cg','ctl','eng'],view:'3d',lay:{xray:true},cam:'side',
 drv:S=>{ S.m.zfmCg=20+18*clamp((S.t-5)/60,0,1); },
 ev:[{t:5,n:t2('Thought experiment: the load slides aft, from 23 % to 38 % of the mean chord in one minute.','Tankeeksperiment: lasten glir bakover, fra 23 % til 38 % av middelkorden på ett minutt.')},
     {t:72,n:t2('Same aeroplane, same speed and altitude. Compare the numbers with the reference.','Samme fly, samme fart og høyde. Sammenlign tallene med referansen.')}],
 see:t2('Cruise at FL350. The centre of gravity is about to move aft while everything else stays the same. The x-ray shows the centre of gravity and the neutral point; the tail arrow shows the load on the tailplane.',
        'Cruise i FL350. Tyngdepunktet skal flytte seg bakover mens alt annet er likt. Røntgenvisningen viser tyngdepunktet og nøytralpunktet; halepilen viser kraften på haleflaten.'),
 doIt:t2('Feel the price: pause, note the angle of attack, then give the <b>pitch stick</b> a short pull. Start the scenario again and pull the same at the forward position.','Kjenn prisen: sett på pause, merk deg angrepsvinkelen, og gi <b>stikka</b> et kort drag. Start scenariet på nytt og dra like mye med tyngdepunktet foran.'),
 chain:[
  {t:t2('The centre of gravity moves aft, toward the neutral point','Tyngdepunktet flytter seg bakover, mot nøytralpunktet'),ok:(S,R)=>S.out.cg>R.cg+1,v:(S,R)=>`${n1(R.cg)} → ${n1(S.out.cg)} % MAC`},
  {t:t2('The tail has to push down less to balance the aeroplane','Halen trenger å presse mindre ned for å balansere flyet'),ok:(S,R)=>S.out.Lt>R.Lt+2000,v:(S,R)=>`${n0(R.Lt/1000)} → ${n0(S.out.Lt/1000)} kN`},
  {t:t2('The automatic trim follows: the stabiliser moves toward nose-down','Den automatiske trimmen følger etter: stabilisatoren går mot nese ned'),ok:(S,R)=>Math.abs((AC.rig-S.surf.it)-R.ths)>0.25,v:(S,R)=>`THS ${n1(R.ths)}° → ${n1(AC.rig-S.surf.it)}°`},
  {t:t2('With less down-load on the tail the wing carries less: lower angle of attack, less drag','Med mindre nedadrettet kraft på halen bærer vingen mindre: lavere angrepsvinkel, mindre motstand'),ok:(S,R)=>S.out.D<R.D*0.985,v:(S,R)=>`${sg(S.out.D/R.D*100-100,1)} %`},
  {t:t2('Less drag, less fuel','Mindre motstand, mindre drivstoff'),ok:(S,R)=>S.eng[0].ff+S.eng[1].ff<R.ff*0.985,v:(S,R)=>`${sg((S.eng[0].ff+S.eng[1].ff)/R.ff*100-100,1)} %`},
  {t:t2('The price: the static margin shrinks, so the aeroplane resists a disturbance less','Prisen: den statiske marginen krymper, så flyet står imot en forstyrrelse dårligere'),ok:(S,R)=>S.out.sm<R.sm-5,v:(S,R)=>`${n0(R.sm)} → ${n0(S.out.sm)} % MAC`}]},

{k:'wave',t:t2('Mountain wave','Fjellbølger'),init:{alt:35000,mach:0.78,zfm:58000,fuel:9000,windDir:270,windKt:60,hdg:270},setup:S=>apOn(S),rate:4,g:['air','vs','spd','eng'],view:'3d',lay:{flow:true},cam:'side',
 ev:[{t:6,f:S=>{ S.env.waveA=500; S.env.turb=1; },n:t2('Downwind of a mountain range, flying into a 60 kt wind: lee waves and light turbulence.','På lesiden av en fjellkjede, mot 60 kt vind: lebølger og lett turbulens.')}],
 see:t2('Cruise at FL350 into a 60 kt headwind that has crossed a mountain range. The air itself moves up and down by more than 1,000 ft/min. Watch the pitch, the thrust and the speed take turns.',
        'Cruise i FL350 mot 60 kt motvind som har krysset en fjellkjede. Selve lufta beveger seg opp og ned med over 1 000 ft/min. Se hvordan pitch, skyvekraft og fart bytter på.'),
 doIt:t2('Make the wave stronger (<b>Atmosphere → Wave amplitude</b>) or put the aeroplane at FL390 (<b>Flight condition</b>) and see how little is left to hold the speed with.','Gjør bølgen sterkere (<b>Atmosfære → Bølgeamplitude</b>) eller sett flyet i FL390 (<b>Flygetilstand</b>) og se hvor lite som er igjen å holde farten med.'),
 chain:[
  {t:t2('Wind across a ridge sets the air swinging up and down downstream: lee waves','Vind over en fjellrygg setter lufta i svingninger opp og ned på lesiden: lebølger'),ok:S=>S.env.waveA>0&&S.out.wind.lam>0,v:S=>`λ ${n0(S.out.wind.lam/1000)} km · ±${n0(S.out.wind.W/FPM)} ft/min`},
  {t:t2('In rising air the autopilot lowers the nose to hold the altitude; the speed rises and the autothrust takes thrust off','I stigende luft senker autopiloten nesa for å holde høyden; farten øker og autothrust tar av skyvekraft'),ok:(S,R)=>wUp(S)>300&&S.eng[0].n1<R.n1-3,fz:1,v:S=>`N1 ${n0(S.eng[0].n1)} %`},
  {t:t2('In sinking air it is the other way round: the nose comes up','I synkende luft er det omvendt: nesa kommer opp'),ok:(S,R)=>wUp(S)<-100&&S.out.theta*R2D>R.theta+0.3,fz:1,v:S=>`${n1(S.out.theta*R2D)}°`},
  {t:t2('Holding altitude in sinking air costs energy: the speed falls and the autothrust adds thrust','Å holde høyden i synkende luft koster energi: farten faller og autothrust legger på skyvekraft'),ok:(S,R)=>wUp(S)<0&&S.eng[0].n1>R.n1+3,fz:1,v:(S,R)=>`N1 ${n0(S.eng[0].n1)} %`},
  {t:t2('When the air sinks faster than the aeroplane can climb, the thrust is at its limit and the speed keeps falling','Når lufta synker fortere enn flyet kan stige, står skyvekraften på grensen og farten fortsetter å falle'),ok:(S,R)=>S.fcs.athr.on&&S.eng[0].x>I.xRate(S.out.at.pa,'clb')-0.012&&S.out.cas<R.cas-3,fz:1,v:S=>`Mach ${n2(S.out.mach)}`},
  {t:t2('Turbulence adds short, sharp changes of load factor on top','Turbulens legger korte, skarpe endringer i lastfaktor oppå'),ok:S=>S.env.turb>0&&Math.abs(S.out.n[2]-1)>0.12,fz:1,v:S=>`${n2(S.out.n[2])} g`}]}
];
const SCM={}; SCN.forEach(s=>{ SCM[s.k]=s; });
const LAWN={normal:t2('Normal law','Normal lov'),alternate:t2('Alternate law','Alternativ lov'),direct:t2('Direct law','Direkte lov')};

/* ================= commands: every way the reader can change the aeroplane ================= */
const setFuel=(S,kg)=>{ const sp=MBC.fuelSplit(kg); S.m.fL=S.m.fR=sp.wing/2; S.m.fC=sp.ctr; };
/* a new temperature at the same flight level: the pressure altitude is kept, the true altitude follows the warmer or colder air */
const setDT=(S,dT)=>{ const pa=S.out.at.pa; S.env.dT=dT; let a=0, b=16000; for(let i=0;i<40;i++){ const c=(a+b)/2; I.atmos(c,S.env.qnh,dT).pa<pa?a=c:b=c; } S.x.p[2]=-(a+b)/2; };
const ACT={
 ap:(S,v)=>{ const A=S.fcs.ap; A.on=!!v; if(v){ S.ctl.stick=[0,0]; if(A.vert==='alt'&&Math.abs(A.altT-S.vote.alt)>250) A.altT=Math.round(S.vote.alt/100)*100; A.hdgT=Math.round(S.out.hdg); S.fcs.apOff=null; } },
 athr:(S,v)=>{ const T=S.fcs.athr; if(v){ T.on=true; S.fcs.atOff=null; } else { T.on=false; T.floor=false; S.ctl.thr=[S.eng[0].x,S.eng[1].x].map(x=>Math.max(x,0)); if(!S.eng[0].run) S.ctl.thr[0]=S.ctl.thr[1]; if(!S.eng[1].run) S.ctl.thr[1]=S.ctl.thr[0]; } },
 vert:(S,v)=>{ const A=S.fcs.ap; A.vert=v; S.fcs.capV=null; if(v==='alt') A.altT=Math.round(S.vote.alt/100)*100; if(v==='vs') A.vsT=Math.round(S.vote.vs/100)*100; },
 altT:(S,v)=>{ const A=S.fcs.ap; A.altT=v; S.fcs.capV=null; if(A.vert==='alt'&&Math.abs(v-S.vote.alt)>250) A.vert='op'; },
 vsT:(S,v)=>{ S.fcs.ap.vsT=v; }, hdgT:(S,v)=>{ S.fcs.ap.hdgT=v; },
 spdT:(S,v)=>{ S.fcs.ap.spdT=v; S.fcs.ap.spdMode='cas'; }, machT:(S,v)=>{ S.fcs.ap.machT=v; S.fcs.ap.spdMode='mach'; },
 spdMode:(S,v)=>{ const A=S.fcs.ap; A.spdMode=v; if(v==='mach') A.machT=Math.round(S.vote.mach*100)/100; else A.spdT=Math.round(S.vote.cas); },
 stickP:(S,v)=>{ S.ctl.stick[0]=v; }, stickR:(S,v)=>{ S.ctl.stick[1]=v; }, ped:(S,v)=>{ S.ctl.ped=v; },
 thr:(S,v)=>{ S.ctl.thr=[v,v]; }, thr1:(S,v)=>{ S.ctl.thr[0]=v; }, thr2:(S,v)=>{ S.ctl.thr[1]=v; },
 autoRud:(S,v)=>{ S.ctl.autoRud=!!v; }, rudTrim:(S,v)=>{ S.ctl.rudTrim=v; },
 flap:(S,v)=>{ S.ctl.flapLv=+v; }, gear:(S,v)=>{ S.ctl.gearLv=v?1:0; }, sb:(S,v)=>{ S.ctl.spdBrk=v; },
 wai:(S,v)=>{ S.ctl.wai=!!v; }, eai:(S,v)=>{ S.ctl.eai=[!!v,!!v]; }, heat:(S,v)=>{ S.ctl.probeHeat=!!v; },
 dT:(S,v)=>setDT(S,v), qnh:(S,v)=>{ S.env.qnh=v; }, windDir:(S,v)=>{ S.env.windDir=v; }, windKt:(S,v)=>{ S.env.windKt=v; }, turb:(S,v)=>{ S.env.turb=+v; }, waveA:(S,v)=>{ S.env.waveA=v; },
 cloud:(S,v)=>{ S.env.cloud=!!v; }, lwc:(S,v)=>{ S.env.lwc=v; }, mvd:(S,v)=>{ S.env.mvd=v; }, crystals:(S,v)=>{ S.env.crystals=v; }, baro:(S,v)=>{ S.env.baro=v; }, seed:(S,v)=>{ S.env.rng=v|0; },
 iceSet:(S,v)=>{ S.ice.wing=v; S.ice.tail=v*1.3; if(v>0&&!S.ice.type) S.ice.type='rime'; },
 zfm:(S,v)=>{ S.m.zfm=v; }, fuel:(S,v)=>setFuel(S,v), cg:(S,v)=>{ S.m.zfmCg=v; S.ui.drv=false; },
 engFail:(S,v)=>{ S.fail.eng[v.i]=!!v.on; }, genFail:(S,v)=>{ S.fail.gen[v.i]=!!v.on; }, hydFail:(S,v)=>{ S.fail.hyd[v.k]=!!v.on; },
 pit:(S,v)=>{ S.sens[v.i].pit=v.s; }, sta:(S,v)=>{ S.sens[v.i].sta=v.s; },
 repair:S=>{ S.fail={eng:[false,false],gen:[false,false],hyd:{G:false,B:false,Y:false}}; for(const p of S.sens){ p.pit='ok'; p.sta='ok'; } S.ice.probe=[0,0,0]; S.env.crystals=0;
   Object.assign(S.vote,{rej:[false,false,false],t:[0,0,0],tDis:0,dis:false,unrel:false,rate:0}); S.ctl.forceLaw=null; S.sys.rat=false; },
 forceLaw:(S,v)=>{ S.ctl.forceLaw=v==='auto'?null:v; }, noFloor:(S,v)=>{ S.ctl.noFloor=!!v; }, ptu:(S,v)=>{ S.ctl.ptu=!!v; }, xfeed:(S,v)=>{ S.ctl.xfeed=!!v; }, apuGen:(S,v)=>{ S.ctl.apuGen=!!v; }, yPump:(S,v)=>{ S.ctl.yPump=!!v; },
 /* put the aeroplane somewhere else, trimmed in steady flight (the speed is kept below Mach 0.84) */
 jump:(S,v)=>{ const at=I.atmos(v.alt*FT,S.env.qnh,S.env.dT), o={alt:v.alt,keep:true}; if(I.machOfCas(v.cas,at.p)>0.84) o.mach=0.84; else o.cas=v.cas; const A=S.fcs.ap; I.trim(S,o); if(A.vert!=='alt'){ A.vert='alt'; } S.fcs.capV=null; }
};
/* One rule for an input, live or rebuilt: apply it, then bring the systems and the outputs up to date. The same calls in the same order
   are what makes a rebuilt moment identical to the one that was flown. */
const apply=(Z,k,v)=>{ ACT[k](Z,v); I.systems(Z,Z.out.cas); I.derive(Z,0); };
function cmd(k,v){ if(P) fork(); if(!ACT[k]) return; apply(S,k,v); LOG.push({t:S.t,k,v}); PFt=-1e9; uiT=0; }

/* ================= running, recording, rebuilding ================= */
function step1(Z,live){ const sc=SCM[Z.ui.sc], ev=sc.ev||[];
  while(Z.ui.ev<ev.length&&Z.t>=ev[Z.ui.ev].t-1e-9){ const e=ev[Z.ui.ev++]; if(e.f) e.f(Z); if(live&&e.n){ SAY=null; uiT=0; } }
  if(sc.drv&&Z.ui.drv) sc.drv(Z);
  I.step(Z); }
function watch(){ if(!REF) return; const mv=I.moved(REF.sig,I.signals(S)); for(let i=0;i<mv.length;i++) if(mv[i]>=0.34&&EDT[i]==null) EDT[i]=S.t;
  const ch=SCM[SC].chain; for(let i=0;i<ch.length;i++) if(CHT[i]==null){ let ok=false; try{ ok=!!ch[i].ok(S,REF.n); }catch(e){} if(ok){ CHT[i]=S.t; if(ch[i].fz){ try{ CHV[i]=ch[i].v(S,REF.n); }catch(e){} } } } }
function tick(){ step1(S,true); REC.push(S); if(S.frame%30===0) watch();
  const rs=SCM[SC].rates; if(rs) for(const r of rs) if(Math.abs(S.t-r.t)<S.dt*0.6&&S.ui.auto) setRate(r.r); }
function start(k,keepView){ const sc=SCM[k]||SCM.free; SC=sc.k; P=null; S=I.create(sc.init); S.ui={sc:sc.k,ev:0,drv:true,auto:true}; if(sc.setup) sc.setup(S);
  I.derive(S,0); REC.clear(); LOG=[]; REC.push(S); PF=I.perf(S); PFt=performance.now(); REF={t:0,sig:I.signals(S),n:numsOf(S,PF)}; EDT=[]; CHT=[]; CHV=[]; acc=0; RUN=true; setRate(sc.rate||1);
  if(!keepView){ if(sc.view&&sc.view!==VIEW) setView(sc.view); Object.assign(LAY,{forces:true,flow:false,cp:false,xray:false,path:true},sc.lay||{}); if(sc.cam) setCam(sc.cam); GSEL=(sc.g||['spd','alt','eng']).slice(); }
  CV=null; ENV=null; say(null); drawPre(); drawLay(); drawGsel(); drawRun(); see(); el('ordD').open=!sc.chain.length; uiT=0; }
/* rebuild the aeroplane as it was at time T: nearest snapshot before T, then the same steps with the same inputs */
function rebuild(T){ T=clamp(T,REC.t0(),REC.t1()); if(!P||T<P.t-1e-6||T-P.t>5.5){ const sn=REC.snapAt(T)||REC.snaps[0]; if(!sn) return; P=P||{}; I.restore(P,sn.s); PLI=LOG.findIndex(e=>e.t>=sn.t-1e-9); if(PLI<0) PLI=LOG.length; }
  const inputs=()=>{ while(PLI<LOG.length&&LOG[PLI].t<=P.t+1e-9){ const e=LOG[PLI++]; apply(P,e.k,e.v); } };
  let n=0; while(P.t<T-1e-6&&!P.stop&&n++<1300){ inputs(); step1(P,false); } inputs(); PFt=-1e9; uiT=0; }
function fork(){ if(!P) return; const T=P.t; I.restore(S,I.snapshot(P)); REC.truncate(T); LOG=LOG.filter(e=>e.t<=T+1e-9);
  for(const a of [EDT,CHT]) for(let i=0;i<a.length;i++) if(a[i]!=null&&a[i]>T){ a[i]=null; if(a===CHT) CHV[i]=null; } P=null; acc=0; S.ui.auto=false; drawRun(); }
function setRate(r){ RATE=r; const b=el('rateBar'); if(b) b.querySelectorAll('button').forEach(x=>{ const on=+x.dataset.r===r; x.classList.toggle('on',on); x.setAttribute('aria-pressed',String(on)); }); }
let SAY=null;
function say(n,sec){ if(!n){ SAY=null; noteT=0; } else { SAY=n; noteT=performance.now()+(sec||6)*1000; } uiT=0; }
function drawNote(){ const z=Q(), b=el('note'); let h=''; if(SAY&&!P) h=L(SAY); else { let e=null; for(const x of (SCM[SC].ev||[])) if(x.n&&x.t<=z.t+1e-6) e=x; if(e) h=`<small>${mmss(e.t)}</small> ${L(e.n)}`; } if(b._h!==h){ b.innerHTML=h; b._h=h; b.classList.toggle('on',!!h); } }
function pin(){ const z=Q(); const pf=I.perf(z); REF={t:z.t,sig:I.signals(z),n:numsOf(z,pf)}; EDT=[]; CV=null; uiT=0; }

/* ================= the three-dimensional view ================= */
let V3=null, CPF=null, cpT=0; const CPG={};
/* chordwise pressure for the wing colours: NORDAP's panel method (section.js) on the supercritical section with a plain flap, at the angle that
   gives the wing's lift coefficient, with the Prandtl–Glauert factor for the swept wing. Illustrative: one section stands for the whole wing. */
function cpFunc(z){ if(!window.VSection||!window.VLab) return null; const o=z.out, fl=Math.round(z.surf.flap/5)*5; let c=CPG[fl];
  if(!c){ const geo=VSection.build(VLab.AIRFOILS.sc,fl), a0=VSection.inviscid(geo,0), a4=VSection.inviscid(geo,4); let iLE=0; for(let i=1;i<geo.N;i++) if(geo.xc[i]<geo.xc[iLE]) iLE=i;
    let ya=0, yb=0; for(let i=0;i<geo.N;i++){ if(i<iLE) ya+=geo.yc[i]; else yb+=geo.yc[i]; } c=CPG[fl]={geo,cl0:a0.CL,k:(a4.CL-a0.CL)/4,iLE,upFirst:ya/Math.max(1,iLE)>yb/Math.max(1,geo.N-iLE)}; }
  const al=(clamp(o.CLwb,-0.3,2.6)-c.cl0)/c.k, inv=VSection.inviscid(c.geo,al), pg=1/Math.sqrt(1-Math.pow(Math.min(0.72,o.mach*Math.cos(25*D2R)),2)), sep=clamp(o.sep,0,1), up=[], lo=[];
  for(let i=0;i<c.geo.N;i++){ const isUp=(i<c.iLE)===c.upFirst; (isUp?up:lo).push([c.geo.xc[i],inv.Cp[i]*pg]); } up.sort((a,b)=>a[0]-b[0]); lo.sort((a,b)=>a[0]-b[0]);
  const at=(arr,f)=>{ let a=0, b=arr.length-1; if(f<=arr[0][0]) return arr[0][1]; if(f>=arr[b][0]) return arr[b][1]; while(b-a>1){ const m=(a+b)>>1; arr[m][0]<=f?a=m:b=m; } const t=(f-arr[a][0])/Math.max(1e-9,arr[b][0]-arr[a][0]); return arr[a][1]+t*(arr[b][1]-arr[a][1]); };
  return (f,isUp)=>{ const v=at(isUp?up:lo,f); return isUp?v*(1-sep)+(-0.45)*sep:v; }; }
function view3(z){ const o=z.out, U=z.surf;
  return {q:z.x.q,hdg:o.hdg,alpha:o.alpha,beta:o.beta,V:o.V,alt:o.alt,pN:z.x.p[0],pE:z.x.p[1],cg:o.cg,hn:o.hn,W:o.W,L:o.L,Lt:o.Lt,D:o.D,Y:o.Y,T1:z.eng[0].thr,T2:z.eng[1].thr,n1:[z.eng[0].n1,z.eng[1].n1],run:[z.eng[0].run,z.eng[1].run],
    surf:{elev:U.elev,it:U.it,ail:U.ail,rud:U.rud,slat:U.slat,flap:U.flap,gear:U.gear,sb:U.sb,rsp:U.rsp},ice:{wing:z.ice.wing,tail:z.ice.tail},sep:o.sep,eps:o.eps,cloud:z.env.cloud||z.env.crystals>0,
    fuel:{L:z.m.fL,R:z.m.fR,C:z.m.fC},cap:{W:MBC.A.WINGMAX/2,C:8250},hyd:z.sys.hyd,cp:LAY.cp?CPF:null}; }
const lay3=()=>({forces:LAY.forces,flow:LAY.flow,path:LAY.path,xray:LAY.xray,cp:LAY.cp,names:{lift:L(t2('Lift','Løft')),tail:L(t2('Tail','Hale')),weight:L(t2('Weight','Vekt')),drag:L(t2('Drag','Motstand')),vel:L(t2('Flight path','Flygebane')),np:'NP'}});
const CAMS=[['chase',t2('Chase','Bakfra')],['side',t2('Side','Side')],['rear',t2('Rear','Rett bak')],['front',t2('Front','Forfra')],['top',t2('Top','Ovenfra')],['wing',t2('Wing','Vinge')]];
const PSELS=[['drag',t2('Thrust and drag','Skyvekraft og motstand')],['lift',t2('Lift curve','Løftkurve')],['env',t2('Envelope','Fartsområde')]];
function setCam(c){ CAM=c; if(V3) V3.setCam(c); drawCam(); }
function drawCam(){ const b=el('camBar'); const narrow=el('stage').clientWidth<760;
  if(VIEW==='3d'&&V3) b.innerHTML=CAMS.map(([k,t])=>`<button type="button" data-c="${k}" class="${k===CAM?'on':''}" aria-pressed="${k===CAM}">${L(t)}</button>`).join('');
  else if(VIEW==='perf'&&narrow) b.innerHTML=PSELS.map(([k,t])=>`<button type="button" data-p="${k}" class="${k===PSEL?'on':''}" aria-pressed="${k===PSEL}">${L(t)}</button>`).join('');
  else b.innerHTML=''; }

/* ================= the flight deck strip ================= */
const MSG={ground:t2('Ground contact. Reset or pick a scenario.','Bakkekontakt. Nullstill eller velg et scenario.'),stall:t2('STALL','STEILING'),overspeed:t2('Overspeed','For høy fart'),
 eng1Fail:t2('Engine 1 failed','Motor 1 har sviktet'),eng2Fail:t2('Engine 2 failed','Motor 2 har sviktet'),emerElec:t2('Emergency electrical supply','Nødstrømforsyning'),
 altLaw:t2('Alternate law: protections lost','Alternativ lov: beskyttelsene er borte'),directLaw:t2('Direct law: trim by hand','Direkte lov: trim for hånd'),
 adrDisagree:t2('Air data disagree','Luftdata er uenige'),adrUnreliable:t2('Airspeed unreliable','Upålitelig fart'),adr1Rej:t2('Air data 1 rejected','Luftdata 1 forkastet'),adr2Rej:t2('Air data 2 rejected','Luftdata 2 forkastet'),adr3Rej:t2('Air data 3 rejected','Luftdata 3 forkastet'),
 heat1:t2('Probe heat 1 off','Sondevarme 1 av'),heat2:t2('Probe heat 2 off','Sondevarme 2 av'),heat3:t2('Probe heat 3 off','Sondevarme 3 av'),
 hydG:t2('Green hydraulics lost','Grønn hydraulikk tapt'),hydB:t2('Blue hydraulics lost','Blå hydraulikk tapt'),hydY:t2('Yellow hydraulics lost','Gul hydraulikk tapt'),gen1:t2('Generator 1 off','Generator 1 ute'),gen2:t2('Generator 2 off','Generator 2 ute'),
 rat:t2('Ram air turbine out','Ram air-turbinen er ute'),apOff:t2('Autopilot off','Autopilot av'),athrOff:t2('Autothrust off: thrust locked','Autothrust av: skyvekraften er låst'),aFloor:t2('Alpha floor: full thrust','Alpha floor: full skyvekraft'),
 aProt:t2('Angle of attack protection','Angrepsvinkelbeskyttelse'),hsProt:t2('High speed protection','Høyfartsbeskyttelse'),iceDet:t2('Ice detected','Is oppdaget'),buffet:t2('Buffet','Buffet')};
let INST=null, kf=null;
/* speeds the flight control computers would show: from the angle of attack and the clean-wing lift model (they do not know about ice) */
function fcSpeeds(z){ const o=z.out, pa=z.fcs.pa, U=z.surf, hl=I.hiLift(U.slat,U.flap), sl=AC.aw*I.slopeRatio(clamp(o.mach,0.1,0.88)), CL0=AC.CL0+hl.dCL0, cl=a=>Math.max(0.08,CL0+sl*a);
  const k=z.adr[0].cas*Math.sqrt(cl(o.alpha)/clamp(o.n[2],0.5,2.5)); kf=kf==null||!isFinite(kf)||Math.abs(k-kf)>40?k:kf+(k-kf)*0.08; const v=a=>kf/Math.sqrt(cl(a));
  return {prot:v(pa.prot),max:v(pa.max),sw:v(pa.sw),vls:1.23*kf/Math.sqrt(Math.max(0.2,pa.CLm)),vmax:Math.min(AC.VMO,I.casOfMach(AC.MMO,z.sens[0].ps||o.at.p))}; }
function fma(z){ const K=z.fcs, A=K.ap, T=K.athr, both=z.eng[0].run&&z.eng[1].run; let th, ve, la;
  if(!T.on) th=L(t2('MAN THR','MAN SKYV')); else if(T.floor) th='A.FLOOR'; else if(A.on&&A.vert==='op') th=A.altT>z.vote.alt?(both?'THR CLB':'THR MCT'):'THR IDLE'; else th=A.spdMode==='mach'?'MACH':'SPEED';
  if(!A.on) ve='—'; else if(A.vert==='alt') ve=Math.abs(A.altT-z.vote.alt)>60?'ALT*':'ALT'; else if(A.vert==='vs') ve='V/S '+sg(A.vsT,0); else ve=A.altT>z.vote.alt?'OP CLB':'OP DES';
  la=A.on?'HDG':'—'; return [th,ve,la,(A.on?'AP':'')+(A.on&&T.on?' · ':'')+(T.on?'A/THR':'')]; }
function drawPFD(g,x,y,w,h,z){ const o=z.out, K=z.fcs, a=z.adr[0], on=a.on!==false, A=K.ap; g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
  const fh=18, hb=15, top=y+fh+3, hh=h-fh-hb-6, spW=Math.min(54,w*0.2), alW=Math.min(64,w*0.235), vsW=16, gap=4, adX=x+spW+gap, adW=w-spW-alW-vsW-3*gap, cy=top+hh/2;
  /* mode line */
  const f=fma(z), cw=w/4; g.fillStyle=C.pan; g.fillRect(x,y,w,fh); for(let i=0;i<4;i++){ tx(g,w<260?f[i].replace(' · ','·'):f[i],x+cw*i+cw/2,y+13,i===3?C.hi:(i===0&&K.athr.floor?C.am:C.gr),'center',w<260?(i===3?8.5:9.5):10.5,600); if(i) ln(g,x+cw*i,y+3,x+cw*i,y+fh-3,C.line); }
  /* attitude */
  g.save(); g.beginPath(); rr(g,adX,top,adW,hh,6); g.clip(); const ppd=hh/44, th=o.theta*R2D, ph=o.phi; g.translate(adX+adW/2,cy); g.rotate(-ph); const yo=th*ppd;
  g.fillStyle=C.sky; g.fillRect(-400,-800+yo,800,800); g.fillStyle=C.gnd; g.fillRect(-400,yo,800,800); ln(g,-400,yo,400,yo,'#fff',1.5);
  for(let p=-30;p<=30;p+=2.5){ if(!p) continue; const yy=yo-p*ppd; if(Math.abs(yy)>hh/2+10) continue; const big=p%10===0, mid=p%5===0, hw=big?26:mid?14:7; ln(g,-hw,yy,hw,yy,'rgba(255,255,255,.92)',1); if(big){ tx(g,String(Math.abs(p)),-hw-4,yy+3.5,'#fff','right',9); tx(g,String(Math.abs(p)),hw+4,yy+3.5,'#fff','left',9); } }
  g.restore();
  /* bank scale and pointer, sideslip index */
  g.save(); g.translate(adX+adW/2,cy); const R=hh/2-6; g.strokeStyle='rgba(255,255,255,.85)'; g.lineWidth=1; for(const b of [-45,-30,-20,-10,0,10,20,30,45]){ const an=(-90+b)*D2R, r1=R-(b%30===0?7:4); g.beginPath(); g.moveTo(R*Math.cos(an),R*Math.sin(an)); g.lineTo(r1*Math.cos(an),r1*Math.sin(an)); g.stroke(); }
  g.rotate(-ph); g.fillStyle=C.am; g.beginPath(); g.moveTo(0,-R+8); g.lineTo(-5,-R+16); g.lineTo(5,-R+16); g.closePath(); g.fill(); const sx=clamp(o.beta*R2D*2.4,-22,22); g.fillStyle=Math.abs(o.beta*R2D)>2?C.cy:C.am; g.fillRect(-7+sx,-R+18,14,3.5); g.restore();
  /* aircraft symbol */
  g.strokeStyle='#111'; g.lineWidth=5; g.beginPath(); g.moveTo(adX+adW/2-34,cy); g.lineTo(adX+adW/2-12,cy); g.lineTo(adX+adW/2-12,cy+6); g.moveTo(adX+adW/2+34,cy); g.lineTo(adX+adW/2+12,cy); g.lineTo(adX+adW/2+12,cy+6); g.stroke();
  g.strokeStyle=C.am; g.lineWidth=2.5; g.stroke(); g.fillStyle=C.am; g.fillRect(adX+adW/2-2,cy-2,4,4);
  if(K.law!=='normal'){ const s=K.law==='direct'?L(t2('DIRECT LAW','DIREKTE LOV')):L(t2('ALTERNATE LAW','ALTERNATIV LOV')); g.fillStyle='rgba(10,15,19,.72)'; g.fillRect(adX+4,top+hh-20,adW-8,16); tx(g,s,adX+adW/2,top+hh-8,C.am,'center',w<250?9:10.5,600); }
  if(K.stall&&Math.floor(performance.now()/350)%2===0){ g.fillStyle='rgba(180,35,24,.92)'; g.fillRect(adX+adW/2-34,top+6,68,18); tx(g,L(MSG.stall),adX+adW/2,top+19,'#fff','center',11,700); }
  /* speed tape */
  g.fillStyle=C.pan2; g.fillRect(x,top,spW,hh); if(on){ const v=a.cas, ppk=hh/84, Y=s=>cy-(s-v)*ppk, sp=fcSpeeds(z); g.save(); g.beginPath(); g.rect(x,top,spW+6,hh); g.clip();
    for(let s=Math.ceil((v-45)/10)*10;s<=v+45;s+=10){ if(s<30) continue; const yy=Y(s); ln(g,x+spW-7,yy,x+spW,yy,C.dim); if(s%20===0) tx(g,String(s),x+spW-10,yy+3.5,C.txt,'right',w<250?9.5:11); }
    const bx=x+spW, bar=(s0,s1,col,hat)=>{ const y0=Y(Math.max(s0,s1)), y1=Y(Math.min(s0,s1)); if(y1<top||y0>top+hh) return; g.fillStyle=col; if(!hat){ g.fillRect(bx,y0,4,y1-y0); return; } for(let yy=Math.max(top,y0);yy<Math.min(top+hh,y1);yy+=6) g.fillRect(bx,yy,4,3); };
    if(v>35){ bar(sp.vmax,sp.vmax+80,C.rd,true);
      if(K.law==='normal'){ ln(g,bx+2,Y(sp.vls),bx+2,Y(sp.prot),C.am,2); bar(sp.prot,sp.max,C.am,true); bar(sp.max,0,C.rd); } else bar(sp.sw,0,C.rd,true); }
    const tg=A.spdMode==='mach'?I.casOfMach(A.machT,o.at.p):A.spdT; if(K.athr.on||A.on){ const yy=clamp(Y(tg),top+4,top+hh-4); g.fillStyle=C.cy; g.beginPath(); g.moveTo(bx+1,yy); g.lineTo(bx+8,yy-5); g.lineTo(bx+8,yy+5); g.closePath(); g.fill(); }
    const tr=clamp((K.casRate||0)*10,-40,40); if(Math.abs(tr)>2&&v>35){ ln(g,x+spW-3,cy,x+spW-3,Y(v+tr),C.am,1.5); }
    g.restore(); g.fillStyle='#0b1014'; g.strokeStyle=C.hi; g.lineWidth=1; rr(g,x+1,cy-10,spW-9,20,3); g.fill(); g.stroke(); tx(g,v<30?'—':n0(v),x+spW-12,cy+4.5,C.hi,'right',w<250?12:13.5,600); }
  else { tx(g,'SPD',x+spW/2,cy+4,C.rd,'center',12,700); }
  /* altitude tape and vertical speed */
  const ax=x+w-alW-vsW-gap; g.fillStyle=C.pan2; g.fillRect(ax,top,alW,hh); if(on){ const v=a.alt, ppf=hh/840, Y=s=>cy-(s-v)*ppf; g.save(); g.beginPath(); g.rect(ax-6,top,alW+6,hh); g.clip();
    for(let s=Math.ceil((v-460)/100)*100;s<=v+460;s+=100){ const yy=Y(s); ln(g,ax,yy,ax+6,yy,C.dim); if(s%500===0) tx(g,String(Math.round(s/100)).padStart(3,'0'),ax+10,yy+3.5,C.txt,'left',w<250?9.5:11); }
    if(A.on){ const yy=clamp(Y(A.altT),top+4,top+hh-4); g.fillStyle=C.cy; g.fillRect(ax-4,yy-7,4,14); }
    g.restore(); g.fillStyle='#0b1014'; g.strokeStyle=C.hi; rr(g,ax+7,cy-10,alW-8,20,3); g.fill(); g.stroke(); tx(g,n0(Math.round(v/10)*10),ax+alW-4,cy+4.5,C.hi,'right',w<250?11:12.5,600);
    const vx=x+w-vsW, vs=clamp(a.vs,-6000,6000), yv=cy-clamp(vs/2000,-1,1)*(hh/2-8); g.fillStyle=C.pan2; g.fillRect(vx,top,vsW,hh); ln(g,vx,cy,vx+vsW,cy,C.dim); ln(g,vx+vsW,cy,vx+2,yv,Math.abs(vs)>6000?C.am:C.gr,2);
    if(Math.abs(vs)>150) tx(g,String(Math.round(Math.abs(vs)/100)),vx+vsW/2,yv+(vs>0?-4:11),C.gr,'center',9); }
  else tx(g,'ALT',ax+alW/2,cy+4,C.rd,'center',12,700);
  /* heading and Mach */
  tx(g,'HDG '+String(Math.round(o.hdg)%360).padStart(3,'0')+'°',adX+adW/2,y+h-3,C.txt,'center',10); tx(g,on&&a.mach>0.45?'M '+a.mach.toFixed(2).slice(1):'',x+2,y+h-3,C.txt,'left',10); tx(g,'QNH '+n0(z.env.baro==='std'?1013:z.env.qnh),x+w-2,y+h-3,C.dim,'right',9.5);
  g.restore(); }
function drawSrc(g,x,y,w,h,z){ const o=z.out, V=z.vote, nm=[L(t2('CAPT','KAPT')),'F/O','STBY'], small=w<260, lw=small?40:52, cw=(w-lw)/4; g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
  tx(g,small?L(t2('AIR DATA','LUFTDATA')):L(t2('AIR DATA: THREE SOURCES AND THE TRUTH','LUFTDATA: TRE KILDER OG SANNHETEN')),x,y+11,C.dim,'left',9.5,600); const r0=y+29, rh=Math.min(26,(h-46)/3);
  for(let i=0;i<4;i++){ const cx=x+lw+cw*i+cw/2; tx(g,i<3?nm[i]:L(t2('ACTUAL','REELL')),cx,r0,i<3?C.txt:C.dim,'center',small?9:10,600); }
  tx(g,small?'IAS':'IAS kt',x,r0+rh,C.dim,'left',9.5); tx(g,small?'ALT':'ALT ft',x,r0+2*rh,C.dim,'left',9.5);
  for(let i=0;i<3;i++){ const a=z.adr[i], cx=x+lw+cw*i+cw/2, pw=a.on!==false, bad=Math.abs(a.cas-o.cas)>8, badA=Math.abs(a.alt-V.alt)>150&&Math.abs(a.alt-o.alt)>150, rej=V.rej[i];
    tx(g,pw?n0(a.cas):'– –',cx,r0+rh,pw?(bad?C.am:C.hi):C.rd,'center',small?12:14,600); tx(g,pw?n0(Math.round(a.alt/10)*10):'– –',cx,r0+2*rh,pw?(badA?C.am:C.hi):C.rd,'center',small?9.5:12);
    const st=!pw?[L(t2('no power','uten strøm')),C.rd]:rej?[L(t2('rejected','forkastet')),C.am]:V.src&&V.src.indexOf(i)>=0?[L(t2('in use','i bruk')),C.gr]:[L(t2('standby','reserve')),C.dim]; g.font=`500 ${small?8:9.5}px ${MONO}`; const tw=g.measureText(st[0]).width, x0=cx-(tw+9)/2; g.fillStyle=st[1]; g.beginPath(); g.arc(x0+2.5,r0+3*rh-3.2,2.5,0,7); g.fill(); tx(g,st[0],x0+9,r0+3*rh,C.txt,'left',small?8:9.5);
    const pr=z.sens[i], blk=pr.iced||pr.pit!=='ok', sb=pr.sta!=='ok'; if(blk||sb) tx(g,(blk&&sb?L(t2('pitot + static','pitot + statisk')):blk?'pitot':L(t2('static','statisk')))+' ✕',cx,r0+3*rh+12,C.am,'center',small||cw<70?8:9); }
  const cx=x+lw+cw*3+cw/2; tx(g,n0(o.cas),cx,r0+rh,C.dim,'center',small?12:14,600); tx(g,n0(Math.round(o.alt/10)*10),cx,r0+2*rh,C.dim,'center',small?9.5:12); tx(g,'M '+n2(o.mach),cx,r0+3*rh,C.dim,'center',9.5);
  ln(g,x+lw+cw*3,y+18,x+lw+cw*3,r0+3*rh+4,C.line); g.restore(); }
function drawEng(g,x,y,w,h,z){ const U=z.surf, K=z.fcs, gw=Math.min(74,(w-8)/2), r=Math.min(gw/2-4,(h-78)/1.25,30), small=w<200; g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip();
  tx(g,L(t2('ENGINES','MOTORER')),x,y+11,C.dim,'left',9.5,600);
  for(let i=0;i<2;i++){ const e=z.eng[i], cx=x+gw*i+gw/2, cy=y+22+r, a0=Math.PI*0.75, a1=Math.PI*2.25, an=v=>a0+(a1-a0)*clamp(v/105,0,1); g.lineWidth=3; g.strokeStyle='rgba(255,255,255,.16)'; g.beginPath(); g.arc(cx,cy,r,a0,a1); g.stroke();
    g.strokeStyle=e.run?C.gr:C.am; g.beginPath(); g.arc(cx,cy,r,a0,an(e.n1)); g.stroke(); const cm=K.athr.act?K.athr.x:z.ctl.thr[i], tn=ENGC.fan({alt:z.out.at.pa,dT:z.out.at.dTp,tas:z.out.tas,tl:clamp(cm,0,1)}).n1, aa=an(tn);
    if(e.run){ g.fillStyle=C.cy; g.beginPath(); g.arc(cx+(r+5)*Math.cos(aa),cy+(r+5)*Math.sin(aa),2.5,0,7); g.fill(); }
    ln(g,cx,cy,cx+(r-3)*Math.cos(an(e.n1)),cy+(r-3)*Math.sin(an(e.n1)),C.hi,1.5); tx(g,n1(e.n1),cx,cy+r*0.62+9,e.run?C.hi:C.am,'center',small?11:12.5,600); tx(g,e.run?'N1 '+(i+1):L(t2('FAILED','SVIKT')),cx,cy-r*0.3,e.run?C.dim:C.am,'center',8.5,e.run?500:700);
    tx(g,'EGT '+n0(e.egt),cx,cy+r+22,C.txt,'center',9); tx(g,'FF '+n0(e.ff),cx,cy+r+34,C.txt,'center',9); }
  const x2=x+2*gw+8, y0=y+26, lh=14.5, row=(k,v,col,i)=>{ tx(g,k,x2,y0+lh*i,C.dim,'left',9); tx(g,v,x+w-2,y0+lh*i,col||C.hi,'right',10); };
  if(w-2*gw>70){ row(L(t2('FLAPS','KLAFF')),I.CONF[clamp(Math.round(z.ctl.flapLv),0,5)][0]+(Math.abs(U.flap-I.CONF[clamp(Math.round(z.ctl.flapLv),0,5)][2])>0.5||Math.abs(U.slat-I.CONF[clamp(Math.round(z.ctl.flapLv),0,5)][1])>0.5?' …':''),null,0);
    row(L(t2('GEAR','HJUL')),U.gear>0.98?L(t2('DOWN','NEDE')):U.gear<0.02?L(t2('UP','OPPE')):'…',U.gear>0.98?C.gr:C.hi,1); row(L(t2('SPD BRK','LUFTBR.')),n0(U.sb*100)+' %',U.sb>0.05?C.am:C.hi,2);
    row('THS',n1(Math.abs(AC.rig-U.it))+'° '+(AC.rig-U.it>=0?'UP':'DN'),null,3); row(L(t2('RUDDER','SIDEROR')),n0(Math.abs(U.rud))+'° '+(Math.abs(U.rud)<0.5?'':U.rud>0?'R':'L'),null,4);
    row(L(t2('ANTI-ICE','AVISING')),(z.sys.wai?'WING ':'')+(z.sys.eai[0]||z.sys.eai[1]?'ENG':'')||'—',z.sys.wai||z.sys.eai[0]?C.cy:C.dim,5);
    row(L(t2('FUEL','DRIVST.')),n1(z.out.fuel/1000)+' t',null,6); }
  g.restore(); }
function drawMsg(g,x,y,w,h,z){ g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); tx(g,L(t2('MESSAGES','MELDINGER')),x,y+11,C.dim,'left',9.5,600); const ms=I.messages(z), bad=I.inRange(z); const yy=y+27, lh=14.5, max=Math.max(1,Math.floor((h-20)/lh));
  if(!ms.length&&!bad.length) tx(g,L(t2('None','Ingen')),x,yy,C.dim,'left',10.5,500,SANS);
  const cols=w>420&&max<4?2:1, cwid=w/cols, cap=max*cols; ms.slice(0,cap).forEach((m,i)=>{ const col=m.lvl>=3?C.rd:m.lvl===2?C.am:C.txt, xx=x+Math.floor(i/max)*cwid, y1=yy+(i%max)*lh; g.fillStyle=col; g.fillRect(xx,y1-8,3,10); let s=L(MSG[m.k]||t2(m.k,m.k)); g.font=`${m.lvl>=3?700:500} 10.5px ${SANS}`; while(s.length>8&&g.measureText(s).width>cwid-12) s=s.slice(0,-2); tx(g,s,xx+7,y1,col,'left',10.5,m.lvl>=3?700:500,SANS); });
  if(ms.length>cap) tx(g,'+'+(ms.length-cap),x+w-2,y+11,C.dim,'right',9.5);
  g.restore(); }
function drawInst(){ if(!INST||!INST.w) return; const g=INST.ctx, W=INST.w, H=INST.h, z=Q(); g.clearRect(0,0,W,H); g.fillStyle=C.bg; g.fillRect(0,0,W,H); const pad=10;
  if(W>=1000){ const pw=Math.min(310,W*0.3), sw=Math.min(300,W*0.27), ew=Math.min(290,W*0.25), mw=W-pw-sw-ew-pad*5;
    drawPFD(g,pad,6,pw,H-12,z); drawSrc(g,pad*2+pw,8,sw,H-14,z); drawEng(g,pad*3+pw+sw,8,ew,H-14,z); drawMsg(g,pad*4+pw+sw+ew,8,mw,H-14,z);
    for(const xx of [pad*1.5+pw,pad*2.5+pw+sw,pad*3.5+pw+sw+ew]) ln(g,xx,10,xx,H-10,C.grid); }
  else if(W>=700){ /* the usual desktop width: display, then air data over the messages, then the engines */
    const pw=Math.min(250,W*0.31), ew=Math.min(262,W*0.34), mw=W-pw-ew-pad*4, hs=Math.round((H-14)*0.6);
    drawPFD(g,pad,6,pw,H-12,z); drawSrc(g,pad*2+pw,8,mw,hs,z); ln(g,pad*2+pw,8+hs+3,pad*2+pw+mw,8+hs+3,C.grid); drawMsg(g,pad*2+pw,8+hs+8,mw,H-14-hs-8,z); drawEng(g,pad*3+pw+mw,8,ew,H-14,z);
    for(const xx of [pad*1.5+pw,pad*2.5+pw+mw]) ln(g,xx,10,xx,H-10,C.grid); }
  else { /* phones: the display across the top, air data and engines under it, messages last */
    const h3=58, h1=Math.round((H-h3)*0.54), h2=H-h3-h1, pw=Math.min(W-12,330), sw=Math.min(Math.round(W*0.62),250); drawPFD(g,(W-pw)/2,6,pw,h1-8,z); ln(g,6,h1+1,W-6,h1+1,C.grid);
    drawSrc(g,6,h1+6,sw,h2-10,z); drawEng(g,sw+14,h1+6,W-sw-20,h2-10,z); ln(g,6,h1+h2,W-6,h1+h2,C.grid); drawMsg(g,6,h1+h2+4,W-12,h3-6,z); } }

/* ================= cause and effect: the dependency map ================= */
const NODL={atm:t2('Atmosphere','Atmosfære'),ice:t2('Icing','Ising'),aero:t2('Aerodynamics','Aerodynamikk'),prop:t2('Engines','Motorer'),mass:t2('Mass and balance','Masse og balanse'),dyn:t2('Motion','Bevegelse'),elec:t2('Electrics','Elektrisk'),hyd:t2('Hydraulics','Hydraulikk'),
 bleed:t2('Bleed air','Avtappingsluft'),sens:t2('Sensors','Sensorer'),inst:t2('Instruments','Instrumenter'),fcs:t2('Flight controls','Flygekontroller'),perf:t2('Performance','Ytelse'),nav:t2('Navigation','Navigasjon')};
const NODV={atm:z=>`${n0(z.out.sat)} °C · ${n2(z.out.at.rho)} kg/m³`,ice:z=>z.ice.wing>0.05?`${n1(z.ice.wing)} mm`:z.ice.on?L(t2('building','bygger seg opp')):'—',aero:z=>`CL ${n2(z.out.CL)} · L/D ${n1(z.out.LD)}`,prop:z=>`N1 ${n0(z.eng[0].n1)} / ${n0(z.eng[1].n1)}`,
 mass:z=>`${n1(z.out.m/1000)} t · CG ${n0(z.out.cg)} %`,dyn:z=>`α ${n1(z.out.alpha*R2D)}° · ${n2(z.out.n[2])} g`,elec:z=>z.sys.emer?L(t2('emergency','nødstrøm')):`AC ${z.sys.ac1?'1':'–'} ${z.sys.ac2?'2':'–'}`,hyd:z=>['G','B','Y'].map(k=>z.sys.hyd[k]?k:'–').join(' '),
 bleed:z=>z.sys.wai||z.sys.eai[0]||z.sys.eai[1]?L(t2('anti-ice on','avising på')):L(t2('anti-ice off','avising av')),sens:z=>z.vote.ok?`${z.vote.n} ADR`:L(t2('unreliable','upålitelig')),inst:z=>`IAS ${z.adr[0].on!==false?n0(z.adr[0].cas):'–'}`,
 fcs:z=>L(LAWN[z.fcs.law]).split(' ')[0]+(z.fcs.ap.on?' · AP':''),perf:z=>`${n0(numsOf(z).ps)} ft/min`,nav:z=>`GS ${n0(z.out.gs)} · ${String(Math.round(z.out.trk)%360).padStart(3,'0')}°`};
const NPOS={atm:[0,.22],ice:[0,.68],aero:[1,.10],prop:[1,.40],mass:[1,.68],bleed:[1,.93],dyn:[2,.25],elec:[2,.62],hyd:[2,.90],sens:[3,.14],fcs:[3,.56],inst:[4,.14],nav:[4,.50],perf:[4,.86]};
const EDL={rho:t2('air density and speed of sound','lufttetthet og lydfart'),thrustLapse:t2('density and temperature at the intake','tetthet og temperatur i luftinntaket'),pressures:t2('static pressure, total pressure and temperature','statisk trykk, totaltrykk og temperatur'),
 icing:t2('supercooled water below freezing','underkjølt vann under frysepunktet'),wind:t2('wind, gusts and vertical air motion','vind, vindkast og vertikal luftbevegelse'),drift:t2('wind over the ground','vind over bakken'),
 iceAero:t2('a rough leading edge: less lift, more drag','en ru forkant: mindre løft, mer motstand'),probeIce:t2('ice in the probes','is i sondene'),iceMass:t2('the weight of the ice','vekten av isen'),inletIce:t2('ice on the intake lips','is på innløpsleppene'),
 forces:t2('lift, drag and pitching moment','løft, motstand og stampemoment'),thrust:t2('thrust and its yawing moment','skyvekraft og girmomentet den gir'),massCg:t2('mass, centre of gravity and inertia','masse, tyngdepunkt og treghet'),trim:t2('the tail load needed for balance','haleflatekraften som trengs for balanse'),
 fuelFlow:t2('fuel burned','forbrukt drivstoff'),generators:t2('engine-driven generators','motordrevne generatorer'),pumps:t2('engine-driven hydraulic pumps','motordrevne hydraulikkpumper'),bleedAir:t2('bleed air','avtappingsluft'),
 probeHeat:t2('power for probe heat and air data computers','strøm til sondevarme og luftdatacomputere'),computers:t2('power for the flight control and autoflight computers','strøm til flygekontroll- og autopilotcomputerne'),elecPumps:t2('electric pumps and the ram air turbine','elektriske pumper og ram air-turbinen'),
 actuators:t2('hydraulic power to the control surfaces','hydraulisk kraft til rorflatene'),antiIce:t2('hot air to the wing and the intakes','varm luft til vinge og innløp'),bleedPenalty:t2('thrust given up for bleed air','skyvekraft som går med til avtappingsluft'),
 truth:t2('true speed, altitude and angle of attack','virkelig fart, høyde og angrepsvinkel'),indications:t2('what the three air data sources show','det de tre luftdatakildene viser'),airData:t2('voted air data, or none','avstemte luftdata, eller ingen'),
 surfaces:t2('control surface positions','rorflatenes stilling'),thrustCmd:t2('thrust command','skyvekraftkommando'),state:t2('speed and altitude','fart og høyde'),polar:t2('maximum lift and lift-to-drag ratio','maksimalt løft og glidetall'),excess:t2('thrust available','tilgjengelig skyvekraft'),
 track:t2('track and ground speed','kurs over bakken og bakkefart'),modes:t2('control law and autoflight status','kontrollov og autopilotstatus')};
let MAPC=null, MV=[], BOX={};
function mapLayout(W,H){ const port=W<560, bw=port?Math.min(96,(W-12)/4-5):Math.min(138,(W-30)/5-14), bh=port?36:44, top=port?10:50, bot=10; BOX={};
  for(const k of I.NODES){ const [c,p]=NPOS[k]; let cx, cy; if(port){ cx=10+bw/2+p*(W-20-bw); cy=top+bh/2+c/4*(H-top-bot-bh); } else { cx=14+bw/2+c/4*(W-28-bw); cy=top+bh/2+p*(H-top-bot-bh); } BOX[k]={x:cx-bw/2,y:cy-bh/2,w:bw,h:bh,cx,cy}; } return {port,bw,bh}; }
function edgePts(a,b){ const A=BOX[a], B=BOX[b], dx=B.cx-A.cx, dy=B.cy-A.cy, cut=(Bx,sx,sy)=>{ const tx_=Math.abs(sx)>1e-6?(Bx.w/2+3)/Math.abs(sx):1e9, ty=Math.abs(sy)>1e-6?(Bx.h/2+3)/Math.abs(sy):1e9, t=Math.min(tx_,ty); return [sx*t,sy*t]; };
  const len=Math.hypot(dx,dy)||1, ux=dx/len, uy=dy/len, s=cut(A,ux,uy), e=cut(B,-ux,-uy), x1=A.cx+s[0], y1=A.cy+s[1], x2=B.cx+e[0], y2=B.cy+e[1], k=0.09*len; return {x1,y1,x2,y2,mx:(x1+x2)/2-uy*k,my:(y1+y2)/2+ux*k}; }
function drawMap(){ if(!MAPC||!MAPC.w||VIEW!=='map') return; const g=MAPC.ctx, W=MAPC.w, H=MAPC.h, z=Q(), lay=mapLayout(W,H); g.clearRect(0,0,W,H);
  MV=REF?I.moved(REF.sig,I.signals(z)):[]; const now=reduce?0:performance.now()/1000, hot={};
  I.EDGES.forEach((e,i)=>{ const lit=MV[i]>=0.34, sel=SEL&&(e.a===SEL||e.b===SEL), p=edgePts(e.a,e.b); if(lit) hot[e.b]=1;
    g.beginPath(); g.moveTo(p.x1,p.y1); g.quadraticCurveTo(p.mx,p.my,p.x2,p.y2); g.lineWidth=lit?2.2:sel?1.6:1; g.strokeStyle=lit?C.am:sel?C.cy:SEL?'rgba(255,255,255,.07)':'rgba(255,255,255,.2)';
    if(lit){ g.setLineDash([7,5]); g.lineDashOffset=-now*26; } g.stroke(); g.setLineDash([]);
    const an=Math.atan2(p.y2-p.my,p.x2-p.mx), hs=lit?7:5; g.fillStyle=g.strokeStyle; g.beginPath(); g.moveTo(p.x2,p.y2); g.lineTo(p.x2-hs*Math.cos(an-0.42),p.y2-hs*Math.sin(an-0.42)); g.lineTo(p.x2-hs*Math.cos(an+0.42),p.y2-hs*Math.sin(an+0.42)); g.closePath(); g.fill(); });
  for(const k of I.NODES){ const b=BOX[k], sel=SEL===k; rr(g,b.x,b.y,b.w,b.h,5); g.fillStyle=sel?'#22323f':'#17222b'; g.fill(); g.lineWidth=sel?2:1.2; g.strokeStyle=sel?C.cy:hot[k]?C.am:'rgba(255,255,255,.22)'; g.stroke();
    let s=L(NODL[k]); g.font=`600 ${lay.port?10.5:12}px ${SANS}`; while(s.length>5&&g.measureText(s).width>b.w-8) s=s.slice(0,-2)+'.'; tx(g,s,b.cx,b.y+(lay.port?14:17),C.hi,'center',lay.port?10.5:12,600,SANS);
    let v=''; try{ v=NODV[k](z); }catch(e){} g.font=`500 ${lay.port?8.5:10}px ${MONO}`; while(v.length>4&&g.measureText(v).width>b.w-6) v=v.slice(0,-1); tx(g,v,b.cx,b.y+b.h-(lay.port?7:9),hot[k]?'#F5D9A0':'#9FB0BD','center',lay.port?8.5:10); } }
function mapHit(ev){ const r=el('cvMap').getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top; let hit=null; for(const k of I.NODES){ const b=BOX[k]; if(b&&x>=b.x-3&&x<=b.x+b.w+3&&y>=b.y-3&&y<=b.y+b.h+3) hit=k; } SEL=hit&&hit!==SEL?hit:null; see(); }

/* ================= performance: thrust and drag, the lift curve, the envelope ================= */
let PERFC=null, CV=null, ENV=null, JOB=null, cvT=0;
const confKey=z=>[Math.round(z.surf.slat),Math.round(z.surf.flap),z.surf.gear>0.5?1:0,Math.round(z.surf.sb*4),Math.round(I.iceIndex(z.ice.wing,z.ice.type)*12),Math.round(I.iceIndex(z.ice.tail,z.ice.type)*6)].join(',');
const cvKey=z=>[Math.round(z.out.alt/300),Math.round(z.out.m/150),Math.round(z.out.cg/2),confKey(z),Math.round(z.env.dT),(z.eng[0].run?1:0)+(z.eng[1].run?1:0),Math.round(z.out.mach*25)].join('|');
const envKey=z=>[Math.round(z.out.m/250),confKey(z),Math.round(z.env.dT/2),Math.round(z.env.qnh/5)].join('|');
function* cvJob(z,key){ const o=z.out, at=o.at, U=z.surf, iced=z.ice.wing>0.05||z.ice.tail>0.05, out={key,drag:[],clean:[],lift:[],liftC:[],iced};
  const m0=I.machOfCas(100,at.p), m1=Math.min(0.86,I.machOfCas(365,at.p));
  for(let i=0;i<=34;i++){ const M=m0+(m1-m0)*i/34, p=I.point(z,M); out.drag.push({cas:p.cas,D:p.D,Ta:p.Ta,st:p.stalled||p.L<0.985*o.W}); if(iced){ const pc=I.point(z,M,{clean:true}); out.clean.push({cas:pc.cas,D:pc.D,st:pc.stalled||pc.L<0.985*o.W}); } if(i%2) yield; }
  const hl=I.hiLift(U.slat,U.flap), cln=hl.sF<0.02&&hl.fF<0.02, kM=I.slopeRatio(o.mach), ip=I.icePenalty(I.iceIndex(z.ice.wing,z.ice.type),o.alpha), CLm=cln?I.clCeil(o.mach):hl.CLmax;
  for(let a=-4;a<=26;a+=0.5){ out.liftC.push([a,I.liftCurve(a*D2R,AC.CL0+hl.dCL0,AC.aw*kM,CLm).CL]); out.lift.push([a,I.liftCurve(a*D2R,AC.CL0+hl.dCL0,AC.aw*kM*ip.slope,CLm*ip.clmax).CL]); }
  CV=out; }
function* envJob(z,key){ const cln=z.surf.flap<1&&z.surf.slat<1&&z.ice.wing<0.05, out={key,pts:[],cln}; for(let h=0;h<=41820;h+=1640){ const at=I.atmos(h*FT,z.env.qnh,z.env.dT), a=I.stallSpeed(z,{at}), b=cln?STAB.buffetMach(z.out.m/1000,at.pa,1.3):null;
    out.pts.push({h:at.pa,lo:a.M,b0:b?b.lo:null,b1:b?b.hi:null,hi:Math.min(AC.MMO,I.machOfCas(AC.VMO,at.p))}); yield; } ENV=out; }
function jobs(){ if(VIEW==='perf'&&!JOB){ const z=Q(), now=performance.now(); if(!z.stop){ const ek=envKey(z), ck=cvKey(z); if(!ENV||ENV.key!==ek) JOB=envJob(z,ek); else if((!CV||CV.key!==ck)&&now-cvT>600){ cvT=now; JOB=cvJob(z,ck); } } }
  if(JOB){ const t0=performance.now(); let r; try{ do{ r=JOB.next(); }while(!r.done&&performance.now()-t0<3.5); }catch(e){ r={done:true}; } if(r.done) JOB=null; } }
const nice=(lo,hi,n)=>{ const raw=(hi-lo)/Math.max(1,n), p=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/p, st=(f<1.5?1:f<3?2:f<7?5:10)*p, a=[]; for(let v=Math.ceil(lo/st-1e-9)*st;v<=hi+1e-9;v+=st) a.push(Math.abs(v)<1e-9?0:v); return a; };
function frame(g,x,y,w,h,o){ const l=38, b=26, t=24, r=8, px=x+l, py=y+t, pw=w-l-r, ph=h-t-b, X=v=>px+(v-o.x0)/(o.x1-o.x0)*pw, Y=v=>py+ph-(v-o.y0)/(o.y1-o.y0)*ph;
  tx(g,o.title,x+4,y+14,C.hi,'left',12,600,SANS); g.strokeStyle=C.line; g.lineWidth=1; g.strokeRect(px+0.5,py+0.5,pw,ph);
  for(const v of nice(o.x0,o.x1,w<300?4:6)){ ln(g,X(v),py,X(v),py+ph,C.grid); tx(g,o.xf?o.xf(v):n0(v),X(v),py+ph+13,C.dim,'center',9.5); } for(const v of nice(o.y0,o.y1,5)){ ln(g,px,Y(v),px+pw,Y(v),C.grid); tx(g,o.yf?o.yf(v):n0(v),px-5,Y(v)+3.5,C.dim,'right',9.5); }
  tx(g,o.xl,px+pw,py+ph+24,C.dim,'right',9.5,500,SANS); tx(g,o.yl,px+pw,py-6,C.dim,'right',9.5,500,SANS); X.box=[px,py,pw,ph]; return {X,Y,px,py,pw,ph}; }
function path(g,pts,X,Y,col,w,dash,skip){ g.save(); if(X.box){ g.beginPath(); g.rect(X.box[0],X.box[1],X.box[2],X.box[3]); g.clip(); } g.beginPath(); let pen=false; for(const p of pts){ if(skip&&skip(p)){ pen=false; continue; } const xx=X(p[0]), yy=Y(p[1]); if(!isFinite(xx)||!isFinite(yy)){ pen=false; continue; } pen?g.lineTo(xx,yy):g.moveTo(xx,yy); pen=true; } g.strokeStyle=col; g.lineWidth=w||2; g.setLineDash(dash||[]); g.lineJoin='round'; g.stroke(); g.setLineDash([]); g.restore(); }
const dot=(g,x,y,col,r)=>{ g.fillStyle='#10171D'; g.beginPath(); g.arc(x,y,(r||4)+2,0,7); g.fill(); g.fillStyle=col; g.beginPath(); g.arc(x,y,r||4,0,7); g.fill(); };
function legend(g,x,y,items,maxW){ g.font=`500 10px ${SANS}`; const ws=items.map(it=>28+g.measureText(it[1]).width+8), rows=[[]]; let acc_=0; items.forEach((it,i)=>{ if(acc_+ws[i]>(maxW||1e9)&&rows[rows.length-1].length){ rows.push([]); acc_=0; } rows[rows.length-1].push(i); acc_+=ws[i]; });
  rows.forEach((r,j)=>{ let xx=x; const yy=y-(rows.length-1-j)*13; for(const i of r){ const [col,s,dash]=items[i]; ln(g,xx,yy-3,xx+14,yy-3,col,2,dash); tx(g,s,xx+18,yy,C.txt,'left',10,500,SANS); xx+=ws[i]; } }); }
function drawPerf(){ if(!PERFC||!PERFC.w||VIEW!=='perf') return; const g=PERFC.ctx, W=PERFC.w, H=PERFC.h, z=Q(), o=z.out, K=z.fcs; g.clearRect(0,0,W,H); const narrow=W<760, top=narrow?6:12, ph=H-top-(narrow?40:8);
  const pan=narrow?[PSEL]:['drag','lift','env'], pw=(W-12)/pan.length; pan.forEach((k,i)=>{ const x=6+pw*i, y=top;
    if(k==='drag'){ const d=CV?CV.drag:[], mx=Math.max(60,...d.filter(p=>!p.st).map(p=>Math.max(p.D,p.Ta)/1000),o.T/1000,o.D/1000)*1.12, f=frame(g,x,y,pw,ph,{x0:100,x1:370,y0:0,y1:mx,title:L(t2('Thrust and drag','Skyvekraft og motstand')),xl:'CAS, kt',yl:'kN'});
      if(CV){ const fly=p=>p[2]; if(CV.iced) path(g,CV.clean.map(p=>[p.cas,p.D/1000,p.st]),f.X,f.Y,'rgba(236,90,71,.5)',1.5,[4,3],fly); path(g,d.map(p=>[p.cas,p.Ta/1000]),f.X,f.Y,C.gr,2); path(g,d.map(p=>[p.cas,p.D/1000,p.st]),f.X,f.Y,C.rd,2,null,fly); }
      else tx(g,L(t2('calculating…','regner…')),f.px+f.pw/2,f.py+f.ph/2,C.dim,'center',10.5,500,SANS);
      if(PF){ const xs=f.X(PF.vs); if(xs>f.px&&xs<f.px+f.pw){ g.fillStyle='rgba(236,90,71,.10)'; g.fillRect(f.px,f.py,xs-f.px,f.ph); ln(g,xs,f.py,xs,f.py+f.ph,C.rd,1,[3,3]); tx(g,'VS1g '+n0(PF.vs),xs+3,f.py+11,C.txt,'left',9.5); } }
      const xc=f.X(clamp(o.cas,100,370)); ln(g,xc,f.Y(o.D/1000),xc,f.Y(Math.max(0,o.T/1000)),o.T>o.D?C.gr:C.rd,3); dot(g,xc,f.Y(o.D/1000),C.rd); dot(g,xc,f.Y(Math.max(0,o.T/1000)),C.gr);
      legend(g,f.px+2,f.py+f.ph-7,[[C.rd,L(t2('drag','motstand'))],[C.gr,L((z.eng[0].run&&z.eng[1].run)?t2('climb thrust','stigeskyvekraft'):t2('max continuous','maks kontinuerlig'))]].concat(CV&&CV.iced?[['rgba(236,90,71,.5)',L(t2('drag, clean','motstand, ren')),[4,3]]]:[]),f.pw-4); }
    if(k==='lift'){ const hi=CV?Math.max(1.2,...CV.liftC.map(p=>p[1]))*1.15:1.6, f=frame(g,x,y,pw,ph,{x0:-4,x1:24,y0:0,y1:hi,title:L(t2('Lift curve','Løftkurve')),xl:L(t2('angle of attack, °','angrepsvinkel, °')),yl:'CL',yf:n1});
      if(CV){ if(CV.iced) path(g,CV.liftC,f.X,f.Y,'rgba(127,203,232,.5)',1.5,[4,3]); path(g,CV.lift,f.X,f.Y,C.cy,2); }
      const pa=K.pa, mark=(a,col,s,row)=>{ const xx=f.X(a*R2D); if(xx<f.px||xx>f.px+f.pw) return; ln(g,xx,f.py,xx,f.py+f.ph,col,1,[3,3]); tx(g,s,xx+3,f.py+11+row*11,C.txt,'left',9.5); };
      if(pa){ if(K.law==='normal'){ mark(pa.prot,C.am,'α prot',0); mark(pa.max,C.rd,'α max',1); } else mark(pa.sw,C.rd,L(t2('stall warning','steilevarsel')),0); } mark(o.aStall,C.vi,L(t2('stall','steiling')),2);
      dot(g,f.X(clamp(o.alpha*R2D,-4,24)),f.Y(clamp(o.CLwb,0,hi)),C.hi);
      legend(g,f.px+2,f.py+f.ph-7,[[C.cy,L(t2('now','nå'))]].concat(CV&&CV.iced?[['rgba(127,203,232,.5)',L(t2('clean wing','ren vinge')),[4,3]]]:[]),f.pw-4); }
    if(k==='env'){ const f=frame(g,x,y,pw,ph,{x0:0.15,x1:0.9,y0:0,y1:42,title:L(t2('Speed band against altitude','Fartsbånd mot høyde')),xl:'Mach',yl:L(t2('pressure altitude, 1,000 ft','trykkhøyde, 1000 ft')),xf:n1});
      if(ENV){ const ok=p=>p.lo<0.9, P_=ENV.pts; g.beginPath(); let st=false; for(const p of P_){ if(!ok(p)||p.lo>p.hi) break; const xx=f.X(p.lo), yy=f.Y(p.h/1000); st?g.lineTo(xx,yy):g.moveTo(xx,yy); st=true; } for(let i=P_.length-1;i>=0;i--){ const p=P_[i]; if(!ok(p)||p.lo>p.hi) continue; g.lineTo(f.X(p.hi),f.Y(p.h/1000)); } g.closePath(); g.fillStyle='rgba(113,204,147,.10)'; g.fill();
        const bb=P_.filter(p=>p.b0!=null); if(bb.length>1) path(g,bb.map(p=>[p.b0,p.h/1000]).concat(bb.slice().reverse().map(p=>[p.b1,p.h/1000])),f.X,f.Y,C.am,1.5,[4,3]); path(g,P_.filter(ok).map(p=>[p.lo,p.h/1000]),f.X,f.Y,C.rd,2); path(g,P_.map(p=>[p.hi,p.h/1000]),f.X,f.Y,C.vi,2); }
      else tx(g,L(t2('calculating…','regner…')),f.px+f.pw/2,f.py+f.ph/2,C.dim,'center',10.5,500,SANS);
      dot(g,f.X(clamp(o.mach,0.15,0.9)),f.Y(clamp(o.pa/1000,0,42)),C.hi);
      legend(g,f.px+2,f.py+f.ph-7,[[C.rd,L(t2('stall, 1 g','steiling, 1 g'))]].concat(ENV&&ENV.cln?[[C.am,L(t2('buffet with 1.3 g','buffet med 1,3 g')),[4,3]]]:[],[[C.vi,'VMO / MMO']]),f.pw-4); } }); }

/* ================= systems ================= */
const SURF=[['ailL',t2('Left aileron','Venstre balanseror')],['ailR',t2('Right aileron','Høyre balanseror')],['elevL',t2('Left elevator','Venstre høyderor')],['elevR',t2('Right elevator','Høyre høyderor')],['rud',t2('Rudder','Sideror')],['ths',t2('Stabiliser trim','Stabilisatortrim')],
 ['spl',t2('Spoilers (5 pairs)','Spoilere (5 par)')],['slat',t2('Slats','Slats')],['flap',t2('Flaps','Klaffer')],['gear',t2('Landing gear','Understell')]];
function drawSys(){ if(VIEW!=='sys') return; const z=Q(), Y=z.sys, H=Y.hyd, dotc=(k,on)=>`<span class="dot ${k}${on?' on':''}"></span>`, K=z.fcs;
  const src=[['GEN 1',Y.gen[0],!z.eng[0].run||z.fail.gen[0]],['GEN 2',Y.gen[1],!z.eng[1].run||z.fail.gen[1]],['APU GEN',!!z.ctl.apuGen,false],['RAT',Y.ratOk,Y.rat&&!Y.ratOk],['AC 1',Y.ac1,!Y.ac1],['AC 2',Y.ac2,!Y.ac2],['ESS',Y.ess,!Y.ess]];
  const hy=[['G',t2('Green','Grønn')],['B',t2('Blue','Blå')],['Y',t2('Yellow','Gul')]];
  let h=`<div><h4>${L(t2('Electrical power','Elektrisk kraft'))}</h4><div class="src">${src.map(([n,on,bad])=>`<span class="${on?'on':bad?'bad':''}">${n}</span>`).join('')}</div>
   <table><thead><tr><th>${L(t2('Fed by','Forsynt av'))}</th><th>${L(t2('Bus','Skinne'))}</th><th></th></tr></thead><tbody>${[[t2('Air data 1 and probe heat 1 (captain)','Luftdata 1 og sondevarme 1 (kaptein)'),'ESS',Y.pw.adr[0]],[t2('Air data 2 and probe heat 2 (first officer)','Luftdata 2 og sondevarme 2 (styrmann)'),'AC 2',Y.pw.adr[1]],[t2('Air data 3 and probe heat 3 (standby)','Luftdata 3 og sondevarme 3 (reserve)'),'AC 1',Y.pw.adr[2]],
     [t2('Flight control computers','Flygekontrollcomputere'),'ESS',Y.pw.fcc>0],[t2('Autopilot and autothrust','Autopilot og autothrust'),'AC 1 / AC 2',Y.pw.afs],[t2('Blue hydraulic pump','Blå hydraulikkpumpe'),'AC 1 / RAT',Y.ac1||Y.ratOk]].map(([n,b,on])=>`<tr class="${on?'':'lost'}"><td>${L(n)}</td><td>${b}</td><td>${dotc('E',on)}</td></tr>`).join('')}</tbody></table>
   <p>${L(t2('Simplified. Each engine drives a generator; either one can feed both buses. With both lost, a ram air turbine drops out and drives an emergency generator through the blue hydraulic system.','Forenklet. Hver motor driver en generator; én alene kan forsyne begge skinnene. Mister flyet begge, felles en ram air-turbin ut og driver en nødgenerator gjennom det blå hydraulikksystemet.'))}</p></div>
  <div><h4>${L(t2('Hydraulics and what they move','Hydraulikk og det den beveger'))}</h4><div class="src">${hy.map(([k,n])=>`<span class="${H[k]?'on':'bad'}">${L(n)}</span>`).join('')}<span class="${z.ctl.ptu&&(H.G||H.Y)?'on':''}">PTU</span></div>
   <table><thead><tr><th></th><th>G</th><th>B</th><th>Y</th></tr></thead><tbody>${SURF.map(([k,n])=>{ const m=I.HYDMAP[k], any=m.some(s=>H[s]); return `<tr class="${any?'':'lost'}"><td>${L(n)}</td>${['G','B','Y'].map(s=>`<td>${m.indexOf(s)>=0?dotc(s,H[s]):''}</td>`).join('')}</tr>`; }).join('')}</tbody></table>
   <p>${L(t2('Green: engine 1. Yellow: engine 2 or an electric pump. Blue: an electric pump or the ram air turbine. The power transfer unit (PTU) lets green and yellow drive each other.','Grønn: motor 1. Gul: motor 2 eller en elektrisk pumpe. Blå: en elektrisk pumpe eller ram air-turbinen. Overføringsenheten (PTU) lar grønn og gul drive hverandre.'))}</p></div>
  <div><h4>${L(t2('Control law','Kontrollov'))}: ${L(LAWN[K.law])}</h4><table><tbody>${[[t2('Electrical supply to the computers','Strøm til computerne'),K.why.indexOf('elec')<0&&K.why.indexOf('emerElec')<0],[t2('Air data the computers can trust','Luftdata computerne kan stole på'),z.vote.ok],[t2('Two of green, yellow, blue as needed','To av grønn, gul og blå etter behov'),K.why.indexOf('hydGY')<0&&K.why.indexOf('hydGB')<0],[t2('At least one engine','Minst én motor'),K.why.indexOf('dualEng')<0]].map(([n,on])=>`<tr class="${on?'':'lost'}"><td>${L(n)}</td><td>${dotc('E',on)}</td></tr>`).join('')}</tbody></table>
   <p>${L(K.law==='normal'?t2('Normal law: the stick asks for load factor and roll rate; protections for angle of attack, speed, attitude and load factor are active.','Normal lov: stikka ber om lastfaktor og rullerate; beskyttelsene for angrepsvinkel, fart, flystilling og lastfaktor er aktive.'):K.law==='alternate'?t2('Alternate law: the stick still asks for load factor, but the protections are gone. Stall warning instead of angle of attack protection. Gear down gives direct law.','Alternativ lov: stikka ber fortsatt om lastfaktor, men beskyttelsene er borte. Steilevarsel i stedet for angrepsvinkelbeskyttelse. Hjul ned gir direkte lov.'):t2('Direct law: the stick moves the surfaces directly and the pilot trims the stabiliser by hand.','Direkte lov: stikka flytter rorflatene direkte, og piloten trimmer stabilisatoren for hånd.'))}</p></div>`;
  const b=el('sysBox'); if(b._h!==h){ b.innerHTML=h; b._h=h; } }

/* ================= controls ================= */
LAB.add({},{'Integrated Flight Dynamics Lab':'Integrert flydynamikklab','The integrated lab':'Den integrerte labben','Recording':'Opptak','Speed':'Hastighet','Camera':'Kamera','View':'Visning','Level':'Nivå',
 'Aircraft':'Fly','Cause and effect':'Årsak og virkning','Performance':'Ytelse','Systems':'Systemer','Pilot':'Pilot','Advanced':'Avansert','Controls':'Kontroller','Scenario':'Scenario','Flight condition':'Flygetilstand',
 'Automation and controls':'Automatikk og kontroller','Atmosphere':'Atmosfære','Failures':'Feil','Show':'Vis','Altitude':'Høyde','Speed (CAS)':'Fart (CAS)','Autopilot':'Autopilot','Autothrust':'Autothrust','Centre the slip with rudder':'Sentrer sideslipen med sideror',
 'Hold altitude':'Hold høyde','Vertical speed':'Vertikalfart','Climb or descend':'Stig eller synk','Target altitude':'Målhøyde','Target vertical speed':'Mål for vertikalfart','Target speed':'Målfart','Target Mach':'Mål-Mach','Heading':'Kurs',
 'Pitch stick':'Stikke: pitch','Roll stick':'Stikke: rull','Thrust levers':'Skyvehendler','Rudder pedals':'Siderorspedaler','Rudder trim':'Siderortrim','ISA deviation':'ISA-avvik','Wind speed':'Vindstyrke','Wind from':'Vind fra','Turbulence':'Turbulens',
 'None':'Ingen','Light':'Lett','Moderate':'Moderat','Severe':'Kraftig','Wave amplitude':'Bølgeamplitude','Cloud with supercooled droplets':'Sky med underkjølte dråper','Water in the cloud':'Vann i skyen','Droplet size':'Dråpestørrelse','Ice crystals':'Iskrystaller',
 'Zero fuel mass':'Masse uten drivstoff','Fuel':'Drivstoff','Centre of gravity (zero fuel)':'Tyngdepunkt (uten drivstoff)','Flaps':'Klaff','Gear down':'Hjul ned','Wing anti-ice':'Vingeavising','Engine anti-ice':'Motoravising','Probe heat':'Sondevarme','Speedbrake':'Luftbrems',
 'Ice on the wing':'Is på vingen','Engine 1':'Motor 1','Engine 2':'Motor 2','Generator 1':'Generator 1','Generator 2':'Generator 2','Green hydraulics':'Grønn hydraulikk','Blue hydraulics':'Blå hydraulikk','Yellow hydraulics':'Gul hydraulikk',
 'Captain':'Kaptein','First officer':'Styrmann','Standby':'Reserve','Repair everything':'Reparer alt','Forces':'Krefter','Airflow':'Luftstrøm','Pressure':'Trykk','X-ray':'Røntgen','Flight path':'Flygebane','Control law':'Kontrollov','Automatic':'Automatisk',
 'Normal':'Normal','Alternate':'Alternativ','Direct':'Direkte','Alpha floor off':'Alpha floor av','Power transfer unit':'Overføringsenhet (PTU)','Fuel crossfeed':'Kryssmating av drivstoff','APU generator':'APU-generator','Yellow electric pump':'Gul elektrisk pumpe',
 'Altimeter setting':'Høydemålerinnstilling','Speed target as':'Fartsmål som','Pitot probes blocked (drain open)':'Pitotrør blokkert (drenering åpen)','Pitot and drain blocked':'Pitot og drenering blokkert','Static ports blocked':'Statiske porter blokkert',
 'By hand':'For hånd','Icing':'Ising','Engines and power':'Motorer og kraft','Dragging puts the aeroplane there, trimmed in steady flight.':'Når du drar, settes flyet dit, trimmet i jevn flyging.','Used when the autothrust is off.':'Brukes når autothrust er av.',
 'Springs back to the centre. More than a quarter of the travel switches the autopilot off.':'Fjærer tilbake til midten. Mer enn en kvart vandring kobler ut autopiloten.','Sets the ice directly instead of waiting for it to build.':'Setter isen direkte i stedet for å vente på at den bygger seg opp.',
 'The same flight level in warmer or colder air.':'Samme flygenivå i varmere eller kaldere luft.'});
const SYNC=[]; let uiT=0;
function sl(box,o,get){ const api=LAB.slider(box,o); SYNC.push(()=>{ if(document.activeElement===api.inp) return; const v=get(Q()); if(v!=null&&isFinite(v)&&Math.abs(api.v-v)>=o.step*0.5) api.set(clamp(v,o.min,o.max)); }); return api; }
function spring(api,key){ const back=()=>{ if(api.v!==0){ api.set(0); cmd(key,0); } }; for(const e of ['pointerup','pointercancel','touchend','blur']) api.inp.addEventListener(e,back); }
function tog(box,label,get,on,cls){ const b=document.createElement('button'); b.type='button'; b.className='xtog'+(cls?' '+cls:''); box.appendChild(b); const draw=()=>{ b.textContent=LAB.T(label); }; draw(); LAB.onLang(draw);
  b.addEventListener('click',()=>on(!get(Q()))); SYNC.push(()=>{ const v=!!get(Q()); if(b.classList.contains('on')!==v){ b.classList.toggle('on',v); b.setAttribute('aria-pressed',String(v)); } }); return b; }
function sgm(box,items,get,on,cls){ const d=document.createElement('div'); if(cls) d.className=cls; d.setAttribute('role','group'); box.appendChild(d); const api=LAB.seg(d,items,String(get(Q())),on); SYNC.push(()=>{ const v=String(get(Q())); if(String(api.v)!==v) api.set(v); }); return api; }
function sub(box,label,cls){ const d=document.createElement('div'); d.className='sub'+(cls?' '+cls:''); box.appendChild(d); const draw=()=>{ d.textContent=LAB.T(label); }; draw(); LAB.onLang(draw); return d; }
function row(box,cls){ const d=document.createElement('div'); d.className=cls||'xtogs'; box.appendChild(d); return d; }
function showIf(node,test){ SYNC.push(()=>{ const h=!test(Q()); if(node.hidden!==h) node.hidden=h; }); }
function buildControls(){ const kt=v=>n0(v)+' kt', ft=v=>n0(v)+' ft', pc=v=>n0(v)+' %', dg=v=>String(Math.round(v)).padStart(3,'0')+'°';
  /* flight condition */
  let b=el('fcCtl'); const jump=(alt,cas)=>{ cmd('jump',{alt,cas}); if(S.out.gamma<-0.004&&Math.max(S.eng[0].x,S.eng[1].x)>0.98) say(t2('Not enough thrust for level flight here: the aeroplane is trimmed in a descent.','Ikke nok skyvekraft til å fly rett fram her: flyet er trimmet i nedstigning.'),6); };
  sl(b,{label:'Altitude',min:0,max:41000,step:500,v:10000,f:ft,on:v=>jump(v,Math.round(Q().out.cas)),hint:'Dragging puts the aeroplane there, trimmed in steady flight.'},z=>Math.round(z.out.alt/500)*500);
  sl(b,{label:'Speed (CAS)',min:120,max:350,step:5,v:250,f:kt,on:v=>jump(Math.round(Q().out.alt),v)},z=>Math.round(z.out.cas/5)*5);
  /* automation and controls */
  b=el('auCtl'); let r=row(b); tog(r,'Autopilot',z=>z.fcs.ap.on,v=>cmd('ap',v)); tog(r,'Autothrust',z=>z.fcs.athr.on,v=>cmd('athr',v)); tog(r,'Centre the slip with rudder',z=>z.ctl.autoRud,v=>cmd('autoRud',v));
  sgm(b,[['alt','Hold altitude'],['vs','Vertical speed'],['op','Climb or descend']],z=>z.fcs.ap.vert,v=>cmd('vert',v));
  sl(b,{label:'Target altitude',min:0,max:41000,step:500,v:10000,f:ft,on:v=>cmd('altT',v)},z=>z.fcs.ap.altT);
  let s=sl(b,{label:'Target vertical speed',min:-3000,max:3000,step:100,v:0,f:v=>sg(v,0)+' ft/min',on:v=>cmd('vsT',v)},z=>z.fcs.ap.vsT); showIf(s.el,z=>z.fcs.ap.vert==='vs');
  s=sl(b,{label:'Target speed',min:120,max:350,step:5,v:250,f:kt,on:v=>cmd('spdT',v)},z=>z.fcs.ap.spdT); showIf(s.el,z=>z.fcs.ap.spdMode!=='mach');
  s=sl(b,{label:'Target Mach',min:0.5,max:0.84,step:0.01,v:0.78,f:v=>n2(v),on:v=>cmd('machT',v)},z=>z.fcs.ap.machT); showIf(s.el,z=>z.fcs.ap.spdMode==='mach');
  sub(b,'Speed target as','deep'); sgm(b,[['cas','CAS'],['mach','Mach']],z=>z.fcs.ap.spdMode,v=>cmd('spdMode',v),'deep');
  sl(b,{label:'Heading',min:0,max:355,step:5,v:0,f:dg,on:v=>cmd('hdgT',v)},z=>Math.round(z.fcs.ap.hdgT/5)*5%360);
  sub(b,'By hand');
  spring(sl(b,{label:'Pitch stick',min:-1,max:1,step:0.05,v:0,f:v=>v>0?L(t2('pull','dra'))+' '+n0(v*100)+' %':v<0?L(t2('push','skyv'))+' '+n0(-v*100)+' %':'0',on:v=>cmd('stickP',v),hint:'Springs back to the centre. More than a quarter of the travel switches the autopilot off.'},z=>z.ctl.stick[0]),'stickP');
  spring(sl(b,{label:'Roll stick',min:-1,max:1,step:0.05,v:0,f:v=>v>0?L(t2('right','høyre'))+' '+n0(v*100)+' %':v<0?L(t2('left','venstre'))+' '+n0(-v*100)+' %':'0',on:v=>cmd('stickR',v)},z=>z.ctl.stick[1]),'stickR');
  sl(b,{label:'Thrust levers',min:0,max:100,step:1,v:50,f:v=>pc(v)+' · N1 '+n0(Math.max(Q().eng[0].n1,Q().eng[1].n1))+' %',on:v=>cmd('thr',v/100),hint:'Used when the autothrust is off.'},z=>Math.round(Math.max(z.ctl.thr[0],z.ctl.thr[1])*100));
  s=sl(b,{label:'Rudder pedals',min:-1,max:1,step:0.05,v:0,f:v=>v>0?L(t2('right','høyre'))+' '+n0(v*100)+' %':v<0?L(t2('left','venstre'))+' '+n0(-v*100)+' %':'0',on:v=>cmd('ped',v)},z=>z.ctl.ped); spring(s,'ped'); s.el.classList.add('deep');
  s=sl(b,{label:'Rudder trim',min:-20,max:20,step:1,v:0,f:v=>sg(v,0)+'°',on:v=>cmd('rudTrim',v)},z=>z.ctl.rudTrim); s.el.classList.add('deep');
  /* atmosphere */
  b=el('atCtl'); sl(b,{label:'ISA deviation',min:-30,max:30,step:1,v:0,f:v=>sg(v,0)+' °C',on:v=>cmd('dT',v),hint:'The same flight level in warmer or colder air.'},z=>z.env.dT);
  sl(b,{label:'Wind speed',min:0,max:120,step:5,v:0,f:kt,on:v=>cmd('windKt',v)},z=>z.env.windKt); sl(b,{label:'Wind from',min:0,max:355,step:5,v:270,f:dg,on:v=>cmd('windDir',v)},z=>z.env.windDir);
  sub(b,'Turbulence'); sgm(b,[[0,'None'],[1,'Light'],[2,'Moderate'],[3,'Severe']],z=>z.env.turb,v=>cmd('turb',+v));
  sl(b,{label:'Wave amplitude',min:0,max:800,step:50,v:0,f:v=>n0(v)+' m'+(v>0&&Q().out.wind.W?' · ±'+n0(Q().out.wind.W/FPM)+' ft/min':''),on:v=>cmd('waveA',v)},z=>z.env.waveA);
  sub(b,'Icing'); r=row(b); tog(r,'Cloud with supercooled droplets',z=>z.env.cloud,v=>cmd('cloud',v));
  sl(b,{label:'Water in the cloud',min:0.1,max:1.5,step:0.1,v:0.5,f:v=>n1(v)+' g/m³',on:v=>cmd('lwc',v)},z=>z.env.lwc); s=sl(b,{label:'Droplet size',min:10,max:200,step:5,v:20,f:v=>n0(v)+' µm',on:v=>cmd('mvd',v)},z=>z.env.mvd); s.el.classList.add('deep');
  sl(b,{label:'Ice crystals',min:0,max:3,step:0.5,v:0,f:v=>v?n1(v):L(t2('none','ingen')),on:v=>cmd('crystals',v)},z=>z.env.crystals);
  s=sl(b,{label:'QNH',min:960,max:1050,step:1,v:1013,f:v=>n0(v)+' hPa',on:v=>cmd('qnh',v)},z=>Math.round(z.env.qnh)); s.el.classList.add('deep');
  /* aircraft */
  b=el('acCtl'); sl(b,{label:'Zero fuel mass',min:42,max:62,step:0.5,v:58,f:v=>n1(v)+' t',on:v=>cmd('zfm',v*1000)},z=>z.m.zfm/1000); sl(b,{label:'Fuel',min:1,max:18.5,step:0.5,v:9,f:v=>n1(v)+' t',on:v=>cmd('fuel',v*1000)},z=>Math.round((z.m.fL+z.m.fR+z.m.fC)/500)/2);
  sl(b,{label:'Centre of gravity (zero fuel)',min:14,max:40,step:1,v:27,f:v=>n0(v)+' % MAC',on:v=>cmd('cg',v)},z=>Math.round(z.m.zfmCg));
  sub(b,'Flaps'); sgm(b,I.CONF.map((c,i)=>[i,c[0]]),z=>Math.round(z.ctl.flapLv),v=>cmd('flap',+v));
  r=row(b); r.style.marginTop='8px'; tog(r,'Gear down',z=>z.ctl.gearLv,v=>cmd('gear',v)); tog(r,'Wing anti-ice',z=>z.ctl.wai,v=>cmd('wai',v)); tog(r,'Engine anti-ice',z=>z.ctl.eai[0],v=>cmd('eai',v)); tog(r,'Probe heat',z=>z.ctl.probeHeat,v=>cmd('heat',v));
  sl(b,{label:'Speedbrake',min:0,max:100,step:25,v:0,f:pc,on:v=>cmd('sb',v/100)},z=>z.ctl.spdBrk*100);
  sl(b,{label:'Ice on the wing',min:0,max:30,step:0.5,v:0,f:v=>n1(v)+' mm',on:v=>cmd('iceSet',v),hint:'Sets the ice directly instead of waiting for it to build.'},z=>Math.round(z.ice.wing*2)/2);
  /* failures */
  b=el('flCtl'); sub(b,'Engines and power'); r=row(b,'ifd-fail'); tog(r,'Engine 1',z=>z.fail.eng[0],v=>cmd('engFail',{i:0,on:v})); tog(r,'Engine 2',z=>z.fail.eng[1],v=>cmd('engFail',{i:1,on:v}));
  tog(r,'Generator 1',z=>z.fail.gen[0],v=>cmd('genFail',{i:0,on:v})); tog(r,'Generator 2',z=>z.fail.gen[1],v=>cmd('genFail',{i:1,on:v}));
  tog(r,'Green hydraulics',z=>z.fail.hyd.G,v=>cmd('hydFail',{k:'G',on:v})); tog(r,'Blue hydraulics',z=>z.fail.hyd.B,v=>cmd('hydFail',{k:'B',on:v})); tog(r,'Yellow hydraulics',z=>z.fail.hyd.Y,v=>cmd('hydFail',{k:'Y',on:v}));
  const three=(lab,key,st,cls)=>{ sub(b,lab,cls); const rr_=row(b,'ifd-fail'+(cls?' '+cls:'')); ['Captain','First officer','Standby'].forEach((n,i)=>tog(rr_,n,z=>z.sens[i][key]===st,v=>cmd(key,{i,s:v?st:'ok'}))); };
  three('Pitot probes blocked (drain open)','pit','blocked'); three('Pitot and drain blocked','pit','sealed','deep'); three('Static ports blocked','sta','blocked');
  const rp=document.createElement('button'); rp.type='button'; rp.className='btn sm'; rp.style.marginTop='10px'; b.appendChild(rp); const drp=()=>{ rp.textContent=LAB.T('Repair everything'); }; drp(); LAB.onLang(drp); rp.addEventListener('click',()=>cmd('repair'));
  /* advanced */
  b=el('advCtl'); sub(b,'Control law'); sgm(b,[['auto','Automatic'],['normal','Normal'],['alternate','Alternate'],['direct','Direct']],z=>z.ctl.forceLaw||'auto',v=>cmd('forceLaw',v));
  r=row(b); r.style.marginTop='8px'; tog(r,'Alpha floor off',z=>z.ctl.noFloor,v=>cmd('noFloor',v)); tog(r,'Power transfer unit',z=>z.ctl.ptu,v=>cmd('ptu',v)); tog(r,'Fuel crossfeed',z=>z.ctl.xfeed,v=>cmd('xfeed',v)); tog(r,'APU generator',z=>z.ctl.apuGen,v=>cmd('apuGen',v)); tog(r,'Yellow electric pump',z=>z.ctl.yPump,v=>cmd('yPump',v));
  sub(b,'Altimeter setting'); sgm(b,[['qnh','QNH'],['std','STD']],z=>z.env.baro,v=>cmd('baro',v)); }
function drawPre(){ el('pre').innerHTML=SCN.map(s=>`<button type="button" class="btn sm${s.k===SC?' on':''}" data-sc="${s.k}" aria-pressed="${s.k===SC}">${L(s.t)}</button>`).join(''); el('xsv').textContent=L(SCM[SC].t); }
const LAYS=[['forces','Forces'],['flow','Airflow'],['cp','Pressure'],['xray','X-ray'],['path','Flight path']];
function drawLay(){ el('layCtl').innerHTML=LAYS.map(([k,t])=>`<button type="button" class="xtog${LAY[k]?' on':''}" data-l="${k}" aria-pressed="${!!LAY[k]}">${LAB.T(t)}</button>`).join(''); }
function drawRun(){ const b=el('bRun'); b.textContent=P?L(t2('Fly on from here','Fly videre herfra')):S&&S.stop?L(t2('Start again','Start på nytt')):RUN?L(t2('Pause','Pause')):L(t2('Run','Kjør')); el('bLive').textContent=L(t2('Back to now','Tilbake til nå')); el('bLive').hidden=!P;
  const lf=el('liveFlag'); lf.textContent=L(t2('EARLIER','TIDLIGERE')); lf.classList.toggle('on',!!P); }
function setView(v){ VIEW=v; SEL=null; const map={ '3d':'p3d',map:'pMap',perf:'pPerf',sys:'pSys' }; for(const k in map) el(map[k]).classList.toggle('on',k===v); el('stage').classList.toggle('sys',v==='sys'); if(VTAB&&String(VTAB.v)!==v) VTAB.set(v);
  drawCam(); see(); uiT=0; requestAnimationFrame(()=>{ if(V3&&v==='3d') V3.resize(); window.dispatchEvent(new Event('resize')); }); }
let VTAB=null;
function see(){ const z=Q(); let h;
  if(VIEW==='map'&&SEL){ const ins=I.EDGES.filter(e=>e.b===SEL), outs=I.EDGES.filter(e=>e.a===SEL), li=(e,k)=>`${L(EDL[e.k])} (${L(NODL[e[k]]).toLowerCase()})`;
    h=`<b>${L(NODL[SEL])}.</b> ${L(t2('Gets','Får'))}: ${ins.length?ins.map(e=>li(e,'a')).join('; '):'—'}. ${L(t2('Feeds','Gir'))}: ${outs.length?outs.map(e=>li(e,'b')).join('; '):'—'}.`; }
  else if(VIEW==='map') h=L(t2('Each box is a part of the aeroplane and an arrow means “feeds”. An arrow lights up when what it carries has changed since the reference, so the chain of cause and effect is read off the model itself. Tap a box to see what it gets and what it feeds.',
      'Hver boks er en del av flyet, og en pil betyr «forsyner». En pil lyser opp når det den bærer har endret seg siden referansen, så kjeden av årsak og virkning leses rett ut av modellen. Trykk på en boks for å se hva den får og hva den gir videre.'));
  else if(VIEW==='perf') h=L(t2('<b>Thrust and drag</b>: where the two dots sit on top of each other the speed is steady; green above red is thrust in hand. <b>Lift curve</b>: the white dot is the wing now, the dashed lines are where the computers protect and where the wing really stalls. <b>Speed band</b>: stall or buffet on the left, the speed limit on the right; the white dot is the aeroplane.',
      '<b>Skyvekraft og motstand</b>: der de to prikkene ligger oppå hverandre er farten jevn; grønn over rød er skyvekraft til overs. <b>Løftkurve</b>: den hvite prikken er vingen nå, de stiplede linjene viser hvor computerne beskytter og hvor vingen faktisk steiler. <b>Fartsbånd</b>: steiling eller buffet til venstre, fartsgrensen til høyre; den hvite prikken er flyet.'));
  else if(VIEW==='sys') h=L(t2('Who powers what. A filled dot is a source that is alive; a row turns red when nothing is left to drive it. Fail an engine, a generator or a hydraulic system under <b>Failures</b> and see what the others take over.',
      'Hvem som forsyner hva. En fylt prikk er en kilde som lever; en rad blir rød når ingenting er igjen til å drive den. La en motor, en generator eller et hydraulikksystem svikte under <b>Feil</b> og se hva de andre tar over.'));
  else h=L(SCM[SC].see)+' '+L(t2('Arrows: lift and weight to one scale; thrust, drag and side force eight times longer. Drag to look around.','Piler: løft og vekt i én skala; skyvekraft, motstand og sidekraft åtte ganger lengre. Dra for å se deg rundt.'));
  el('xsee').innerHTML=h; }

/* ================= readouts under and over the model ================= */
function drawChip(){ const z=Q(), o=z.out, K=z.fcs, c=el('chip'); let h='';
  if(VIEW==='3d'){ const sp=(k,v,cl)=>`<span><i>${k}</i><b${cl?` class="${cl}"`:''}>${v}</b></span>`;
    h=sp('CAS',n0(o.cas)+' kt')+sp('MACH',n2(o.mach))+sp(L(t2('ALTITUDE','HØYDE')),n0(o.alt)+' ft')+sp('V/S',sg(Math.round(o.vs/FPM/10)*10,0)+' ft/min')+sp('α',n1(o.alpha*R2D)+'°',o.sep>0.15?'r':'')+(Math.abs(o.beta)>0.5*D2R?sp('β',n1(o.beta*R2D)+'°','a'):'')+sp(L(t2('LOAD','LAST')),n2(o.n[2])+' g')+sp(L(t2('LAW','LOV')),L(LAWN[K.law]).split(' ')[0],K.law==='normal'?'g':'a')+(z.ice.wing>0.05?sp(L(t2('ICE','IS')),n1(z.ice.wing)+' mm','a'):''); }
  else if(VIEW==='map'&&REF){ const n=MV.filter(v=>v>=0.34).length; h=`<span><i>${L(t2('LINKS CHANGED SINCE THE REFERENCE','KOBLINGER ENDRET SIDEN REFERANSEN'))} (t = ${mmss(REF.t)})</i><b${n?' class="a"':''}>${n} / ${I.EDGES.length}</b></span>`; }
  if(c._h!==h){ c.innerHTML=h; c._h=h; }
  const bad=I.inRange(z), rf=el('rangeFlag'), RN={alt:t2('altitude','høyde'),mach:t2('Mach','Mach'),alpha:t2('angle of attack','angrepsvinkel'),beta:t2('sideslip','sideslip'),mass:t2('mass','masse'),cg:t2('centre of gravity','tyngdepunkt')};
  rf.classList.toggle('on',bad.length>0); if(bad.length) rf.textContent=L(t2('Outside the range the model is built for','Utenfor området modellen er laget for'))+': '+bad.map(k=>L(RN[k])).join(', '); }
function drawChain(){ const sc=SCM[SC], z=Q(), R=REF.n, T=z.t; el('hChain').textContent=L(t2('Cause and effect','Årsak og virkning'))+': '+L(sc.t);
  let h=sc.chain.map((c,i)=>{ const on=CHT[i]!=null&&CHT[i]<=T+0.3; let v=''; if(on){ try{ v=c.fz&&CHV[i]!=null?CHV[i]:c.v(z,R); }catch(e){} if(v&&typeof v!=='string') v=L(v); } return `<li class="${on?'on':''}">${L(c.t)}${on&&v?` <b class="v">${esc(v)}</b>`:''}${on?` <small style="color:var(--ink-3)">${mmss(CHT[i])}</small>`:''}</li>`; }).join('');
  const c=el('chain'); if(c._h!==h){ c.innerHTML=h; c._h=h; } c.hidden=!sc.chain.length;
  const done=sc.chain.length?sc.chain.filter((c,i)=>CHT[i]!=null).length>=Math.max(1,sc.chain.length-1):true, d=el('doBox'); d.hidden=!(done&&sc.doIt); const dh=sc.doIt?L(sc.doIt):''; if(d._h!==dh){ d.innerHTML=dh; d._h=dh; }
  const ord=I.EDGES.map((e,i)=>({e,t:EDT[i]})).filter(x=>x.t!=null&&x.t<=T+0.3).sort((a,b)=>a.t-b.t), oh=ord.slice(0,14).map(x=>`<li><small>${mmss(x.t)}</small> ${L(NODL[x.e.a])} → ${L(NODL[x.e.b])}: ${L(EDL[x.e.k])}</li>`).join('')+(ord.length>14?`<li>+ ${ord.length-14}</li>`:'');
  const o=el('ord'); if(o._h!==oh){ o.innerHTML=oh||`<li>${L(t2('Nothing has changed since the reference.','Ingenting er endret siden referansen.'))}</li>`; o._h=oh; }
  el('ordS').textContent=L(t2('Links in the order they changed, read from the model','Koblinger i den rekkefølgen de endret seg, lest ut av modellen'))+' ('+ord.length+')'; }
const NUM=[['g',t2('Flight','Flyging')],['cas',t2('Airspeed (CAS)','Fart (CAS)'),'kt',0],['mach',t2('Mach number','Machtall'),'',2],['alt',t2('Altitude','Høyde'),'ft',0],['vs',t2('Vertical speed','Vertikalfart'),'ft/min',0],
 ['g',t2('Lift and drag','Løft og motstand')],['alpha',t2('Angle of attack','Angrepsvinkel'),'°',1],['CL',t2('Lift coefficient','Løftkoeffisient'),'',2],['LD',t2('Lift-to-drag ratio','Glidetall'),'',1],['D',t2('Drag','Motstand'),'kN',1,1e-3],
 ['g',t2('Margins','Marginer')],['vs1g',t2('Stall speed, 1 g','Steilefart, 1 g'),'kt',0],['aStall',t2('Angle of attack at the stall','Angrepsvinkel ved steiling'),'°',1],['gStall',t2('Load factor before the stall','Lastfaktor før steiling'),'g',2],['ps',t2('Climb the excess thrust gives','Stigning overskuddet av skyvekraft gir'),'ft/min',0],
 ['g',t2('Engines','Motorer')],['n1',t2('N1','N1'),'%',0],['T',t2('Thrust','Skyvekraft'),'kN',1,1e-3],['ff',t2('Fuel flow','Drivstofforbruk'),'kg/h',0],
 ['g',t2('Balance','Balanse')],['m',t2('Mass','Masse'),'t',1,1e-3],['cg',t2('Centre of gravity','Tyngdepunkt'),'% MAC',1],['ths',t2('Stabiliser (+ nose up)','Stabilisator (+ nese opp)'),'°',1],['sm',t2('Static margin','Statisk margin'),'% MAC',0]];
function drawNum(){ const z=Q(), now=numsOf(z,PF), R=REF.n; el('hNum').textContent=L(t2('Numbers','Tall'));
  let h=`<thead><tr><th></th><th>${L(t2('Reference','Referanse'))} ${mmss(REF.t)}</th><th>${L(t2('Now','Nå'))}</th><th>${L(t2('Change','Endring'))}</th></tr></thead><tbody>`;
  for(const r of NUM){ if(r[0]==='g'){ h+=`<tr class="grp"><td colspan="4">${L(r[1])}</td></tr>`; continue; } const k=r[2]||1, sc=r[4]||1, a=R[r[0]], b=now[r[0]]; if(a==null||b==null){ h+=`<tr><td>${L(r[1])}</td><td>–</td><td>–</td><td></td></tr>`; continue; }
    const d=(b-a)*sc, tiny=Math.abs(d)<0.5*Math.pow(10,-r[3]); h+=`<tr><td>${L(r[1])}${r[2]?` <small style="color:var(--ink-3)">${r[2]}</small>`:''}</td><td>${nf(a*sc,r[3])}</td><td><b>${nf(b*sc,r[3])}</b></td><td class="d">${tiny?'':sg(d,r[3])}</td></tr>`; }
  h+='</tbody>'; const t=el('num'); if(t._h!==h){ t.innerHTML=h; t._h=h; } el('bRef').textContent=L(t2('Use this moment as the reference','Bruk dette øyeblikket som referanse')); }

/* ================= graphs: what the recorder kept ================= */
const CI=I.CI;
const GR={spd:{t:t2('Airspeed','Fart'),u:'kt',s:[['cas',t2('actual','virkelig'),C.hi],['cas1',t2('captain’s display','kapteinens skjerm'),C.cy,[5,3]]]},
 src:{t:t2('Airspeed: three sources','Fart: tre kilder'),u:'kt',s:[['cas',t2('actual','virkelig'),C.hi],['cas1',t2('captain','kaptein'),C.cy],['cas2',t2('first officer','styrmann'),C.vi],['cas3',t2('standby','reserve'),C.gr]]},
 alt:{t:t2('Altitude','Høyde'),u:'ft',s:[['alt',t2('actual','virkelig'),C.hi],['alt1',t2('captain’s display','kapteinens skjerm'),C.cy,[5,3]]]},
 vs:{t:t2('Vertical speed','Vertikalfart'),u:'ft/min',s:[['vs',t2('aeroplane','fly'),C.hi]]},
 air:{t:t2('Vertical speed of the air','Luftas vertikalfart'),u:'ft/min',s:[[r=>-r[CI.wD]/FPM,t2('air','luft'),C.cy]]},
 aoa:{t:t2('Angle of attack','Angrepsvinkel'),u:'°',s:[['alpha',t2('now','nå'),C.hi],['aStall',t2('stall','steiling'),C.vi,[5,3]],['aProt',t2('protection','beskyttelse'),C.am,[2,3]]]},
 att:{t:t2('Pitch and flight path','Pitch og flygebane'),u:'°',s:[['theta',t2('pitch','pitch'),C.hi],['gamma',t2('flight path','flygebane'),C.cy]]},
 lat:{t:t2('Bank, sideslip and rudder','Krengning, sideslip og sideror'),u:'°',s:[['phi',t2('bank','krengning'),C.hi],['beta',t2('sideslip','sideslip'),C.cy],['rud',t2('rudder','sideror'),C.vi]]},
 eng:{t:t2('N1','N1'),u:'%',s:[['n1a',t2('engine 1','motor 1'),C.cy],['n1b',t2('engine 2','motor 2'),C.gr]]},
 drag:{t:t2('Thrust and drag','Skyvekraft og motstand'),u:'kN',s:[[r=>r[CI.T]/1000,t2('thrust','skyvekraft'),C.gr],[r=>r[CI.D]/1000,t2('drag','motstand'),C.vi]]},
 ice:{t:t2('Ice thickness','Istykkelse'),u:'mm',s:[['ice',t2('wing','vinge'),C.cy],['iceT',t2('tail','hale'),C.vi]]},
 ctl:{t:t2('Elevator and stabiliser (+ nose up)','Høyderor og stabilisator (+ nese opp)'),u:'°',s:[['elev',t2('elevator','høyderor'),C.cy],['ths',t2('stabiliser','stabilisator'),C.vi]]},
 cg:{t:t2('Centre of gravity and static margin','Tyngdepunkt og statisk margin'),u:'% MAC',s:[['cg',t2('centre of gravity','tyngdepunkt'),C.hi],['sm',t2('static margin','statisk margin'),C.am]]},
 g:{t:t2('Load factor','Lastfaktor'),u:'g',s:[['nz',t2('load factor','lastfaktor'),C.hi]]}};
let GSEL=['spd','alt','eng'], GC=null, gOn=false, gHover=null, GX=null;
function drawGsel(){ el('gsel').innerHTML=Object.keys(GR).map(k=>`<button type="button" class="xtog${GSEL.indexOf(k)>=0?' on':''}" data-g="${k}" aria-pressed="${GSEL.indexOf(k)>=0}">${L(GR[k].t)}</button>`).join(''); el('hGraph').textContent=L(t2('Graphs: the recording','Grafer: opptaket')); }
function drawGraph(){ if(!GC||!GC.w||!gOn) return; const g=GC.ctx, W=GC.w, H=GC.h, n=REC.n; g.clearRect(0,0,W,H); const sel=GSEL.filter(k=>GR[k]).slice(0,4); if(!sel.length||n<2){ tx(g,L(t2('Pick what to plot above.','Velg hva som skal tegnes over.')),W/2,H/2,C.dim,'center',11,500,SANS); return; }
  const t0=REC.t0(), t1=Math.max(REC.t1(),t0+30), l=46, r=10, bx=18, ph=(H-bx-4)/sel.length, X=t=>l+(t-t0)/(t1-t0)*(W-l-r), st=Math.max(1,Math.floor(n/((W-l-r)/1.5))), tc=gHover!=null?gHover:Q().t, ic=REC.indexAt(tc), val=(s,row)=>typeof s[0]==='function'?s[0](row):row[CI[s[0]]];
  GX={l,r,t0,t1,W};
  sel.forEach((k,j)=>{ const G=GR[k], y0=4+j*ph, top=y0+17, bot=y0+ph-5; let lo=1e9, hi=-1e9; for(let i=0;i<n;i+=st){ const row=REC.row(i); for(const s of G.s){ const v=val(s,row); if(v<lo) lo=v; if(v>hi) hi=v; } }
    if(!(hi>lo)){ hi=lo+1; } const pad=Math.max((hi-lo)*0.12,Math.abs(hi)*0.004,0.05); lo-=pad; hi+=pad; const Y=v=>bot-(v-lo)/(hi-lo)*(bot-top);
    g.fillStyle='rgba(255,255,255,.025)'; g.fillRect(l,top,W-l-r,bot-top); for(const v of nice(lo,hi,3)){ ln(g,l,Y(v),W-r,Y(v),C.grid); tx(g,nf(v,Math.abs(hi-lo)<4?1:0),l-5,Y(v)+3.5,C.dim,'right',9.5); }
    for(const s of G.s){ g.beginPath(); for(let i=0;i<n;i+=st){ const row=REC.row(i), xx=X(row[0]), yy=Y(val(s,row)); i?g.lineTo(xx,yy):g.moveTo(xx,yy); } const row=REC.row(n-1); g.lineTo(X(row[0]),Y(val(s,row))); g.strokeStyle=s[2]; g.lineWidth=1.8; g.setLineDash(s[3]||[]); g.lineJoin='round'; g.stroke(); g.setLineDash([]); }
    tx(g,L(G.t)+(G.u?', '+G.u:''),l+2,y0+12,C.hi,'left',11,600,SANS); let xr=W-r; const row=REC.row(ic);
    for(let q=G.s.length-1;q>=0;q--){ const s=G.s[q], v=val(s,row), lab=L(s[1])+' '+nf(v,Math.abs(hi-lo)<4?2:Math.abs(hi-lo)<40?1:0); g.font=`500 10px ${SANS}`; const w=g.measureText(lab).width; tx(g,lab,xr,y0+12,C.txt,'right',10,500,SANS); ln(g,xr-w-17,y0+9,xr-w-4,y0+9,s[2],2,s[3]); xr-=w+26; dot(g,X(row[0]),Y(v),s[2],2.5); } });
  for(const v of nice(t0,t1,W<500?4:8)) tx(g,mmss(v),X(v),H-5,C.dim,'center',9.5);
  const xc=X(clamp(tc,t0,t1)); ln(g,xc,4,xc,H-bx,gHover!=null?C.cy:'rgba(255,255,255,.55)',1,gHover!=null?[3,3]:[]);
  /* scripted events of the scenario as ticks on the time axis */
  for(const e of (SCM[SC].ev||[])) if(e.t>=t0&&e.t<=REC.t1()){ const xe=X(e.t); g.fillStyle=C.am; g.beginPath(); g.moveTo(xe,H-bx); g.lineTo(xe-4,H-bx+6); g.lineTo(xe+4,H-bx+6); g.closePath(); g.fill(); } }
const gTime=ev=>{ if(!GX) return null; const r=el('ifdGraph').getBoundingClientRect(), x=ev.clientX-r.left; return clamp(GX.t0+(x-GX.l)/(GX.W-GX.l-GX.r)*(GX.t1-GX.t0),REC.t0(),REC.t1()); };

/* ================= advanced: build-up, modes, equations, model register ================= */
const DRG=[['p0',t2('Zero-lift drag','Nulløftmotstand')],['ind',t2('Induced (lift)','Indusert (løft)')],['wave',t2('Compressibility','Kompressibilitet')],['conf',t2('Flaps and slats','Klaffer og slats')],['gear',t2('Landing gear','Understell')],['sp',t2('Spoilers and speedbrake','Spoilere og luftbrems')],['ice',t2('Ice','Is')],['tail',t2('Trim (tail)','Trim (hale)')],['sep',t2('Separated flow','Avløst strømning')],['slip',t2('Sideslip and rudder','Sideslip og sideror')]];
const MODL={atm:t2('Atmosphere','Atmosfære'),airdata:t2('Air data','Luftdata'),eom:t2('Equations of motion','Bevegelsesligninger'),trim:t2('Trim and balance','Trim og balanse'),drag:t2('Drag','Motstand'),thrust:t2('Thrust','Skyvekraft'),fuel:t2('Fuel flow','Drivstofforbruk'),lift:t2('Lift and stall','Løft og steiling'),
 stab:t2('Stability and control','Stabilitet og kontroll'),turb:t2('Turbulence','Turbulens'),iceAcc:t2('Ice build-up','Isoppbygging'),iceAero:t2('Ice on the wing: aerodynamics','Is på vingen: aerodynamikk'),engOut:t2('Engine out','Motor ute'),buffet:t2('Buffet boundary','Buffetgrense'),
 freeze:t2('Freezing and probe blockage','Frysing og blokkerte sonder'),laws:t2('Control laws and protections','Kontrollover og beskyttelser'),systems:t2('Electrical and hydraulic systems','Elektrisk og hydraulisk system'),wave:t2('Mountain wave','Fjellbølge'),penal:t2('Bleed and intake penalties','Tap fra avtapping og innløpsis')};
const MODN={atm:'ICAO Doc 7488 standardatmosfære (gjennom airdatacore.js)',airdata:'Kompressible pitotrelasjoner, lukket form',eom:'Stivt legeme (Stevens & Lewis), RK4, 120 Hz: energi og spinn bevart, konvergens i tidssteg',trim:'Kraft- og momentbalanse; kryssjekket mot lukket trim i stab.js og Lanchesters fugoide',
 drag:'Parabolsk polar (STAB) + Korn / Lock for motstandsøkning; sammenlignet med OpenAP A320 (Sun m.fl. 2020)',thrust:'ENGC turbofan med høydetap (avgangsskyvekraft sammenlignet med OpenAP); stigeinnstillingen er en to-talls tilpasning til OpenAP; maks kontinuerlig er antatt',fuel:'ENGC drivstofforbruk med én faktor for klassen; sammenlignet med OpenAP i cruise',
 lift:'Løftkurvehelling: Helmbold–Diederich med Prandtl–Glauert; steileform: parabel og 28 % fall; CLmax per konfigurasjon fra A320-treneren',stab:'Vinge-kropp pluss hale med nedstrøm (STAB); sidederiverte fra STAB.latDerivs',turb:'Dryden-formene i MIL-F-8785C; RMS av de genererte vindkastene er testet',
 iceAcc:'Oppsamlingseffektivitet: Finstad, Lozowski & Gates (1988); vekst = E·LWC·V·n / ρ(is)',iceAero:'Forholdstall fra NORDAPs profilmodell (section.js) med ruhet; brukt på hele vingen',engOut:'Skyvekraftmoment fra geometri; vindmøllemotstand 0,75 m²; siderorskraften setter VMCA nær 110 kt',
 buffet:'STAB.CLbuf buffetgrense; CLmax = 1,12 × start',freeze:'Frysefraksjon fra overflatetemperatur og vanninnhold; iskrystaller blokkerer oppvarmede sonder',laws:'Lastfaktorkommando, beskyttelser og regler for lovskifte: forenklet fra den offentlige beskrivelsen av A320-lovene',
 systems:'Elektrisk og hydraulisk arkitektur forenklet til det flygekontrollene og sensorene trenger',wave:'Én stående lebølge, λ = 2πU/N fra temperaturgradienten',penal:'Skyvekrafttap for avtapping og innløpsis (prosenter valgt)'};
const STL={validated:t2('Validated','Validert'),approximate:t2('Approximate','Tilnærmet'),illustrative:t2('Illustrative','Illustrativ')};
let MD=null, mdT=0;
function drawAdv(){ if(!deep()) return; const z=Q(), o=z.out, qS=o.qb*AC.S, tot=DRG.reduce((a,[k])=>a+Math.max(0,o.P[k]||0),0)||1; el('hAdv').textContent=L(t2('Under the surface','Under overflaten'));
  if(performance.now()-mdT>1500){ mdT=performance.now(); try{ MD=I.modes(z); }catch(e){ MD=null; } }
  const md=(m,n)=>m?`<tr><td>${n}</td><td>${n1(m.period)} s</td><td>${n2(m.zeta)}</td></tr>`:`<tr><td>${n}</td><td>–</td><td>–</td></tr>`;
  const h=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:14px 22px">
   <div><div class="sub" style="font:500 11px/1.2 var(--f-mono);color:var(--ink-3);letter-spacing:.04em;text-transform:uppercase;margin:0 0 6px">${L(t2('Drag, part by part','Motstand, del for del'))}: ${n1(o.D/1000)} kN</div><div class="ifd-bars">${DRG.filter(([k])=>(o.P[k]||0)*qS>30).map(([k,n])=>`<span>${L(n)}</span><i style="width:${Math.max(1,Math.round(o.P[k]/tot*100))}%"></i><b>${n1(o.P[k]*qS/1000)}</b>`).join('')}</div></div>
   <div><div class="sub" style="font:500 11px/1.2 var(--f-mono);color:var(--ink-3);letter-spacing:.04em;text-transform:uppercase;margin:0 0 6px">${L(t2('Modes of the bare airframe here','Svingeformene til flykroppen her'))}</div><table class="ifd-num"><thead><tr><th></th><th>${L(t2('Period','Periode'))}</th><th style="text-transform:none">ζ</th></tr></thead><tbody>${MD?md(MD.sp,L(t2('Short period','Kort periode')))+md(MD.ph,L(t2('Phugoid','Fugoide')))+md(MD.dr,L(t2('Dutch roll','Dutch roll'))):''}
     <tr><td>${L(t2('Roll time constant','Tidskonstant i rull'))}</td><td>${MD&&MD.roll?n2(-1/MD.roll)+' s':'–'}</td><td></td></tr><tr><td>${L(t2('Spiral','Spiral'))}</td><td>${MD&&MD.spiral?(MD.spiral>0?L(t2('doubles in','dobles på'))+' '+n0(0.693/MD.spiral)+' s':L(t2('halves in','halveres på'))+' '+n0(-0.693/MD.spiral)+' s'):'–'}</td><td></td></tr></tbody></table></div>
   <div><div class="sub" style="font:500 11px/1.2 var(--f-mono);color:var(--ink-3);letter-spacing:.04em;text-transform:uppercase;margin:0 0 6px">${L(t2('State now','Tilstand nå'))}</div><table class="ifd-num"><tbody>
     <tr><td>CL · CD</td><td>${nf(o.CL,3)} · ${nf(o.CD,4)}</td></tr><tr><td>${L(t2('Wing CLmax here (ice, Mach, flaps)','Vingens CLmax her (is, Mach, klaff)'))}</td><td>${n2(o.CLmax)}</td></tr><tr><td>${L(t2('Reynolds number','Reynoldstall'))}</td><td>${n1(o.Re/1e6)} · 10⁶</td></tr>
     <tr><td>${L(t2('Neutral point','Nøytralpunkt'))}</td><td>${n0(o.hn)} % MAC</td></tr><tr><td>${L(t2('Density · speed of sound','Tetthet · lydfart'))}</td><td>${nf(o.at.rho,3)} kg/m³ · ${n0(o.at.a)} m/s</td></tr><tr><td>${L(t2('Time step · fingerprint','Tidssteg · fingeravtrykk'))}</td><td>1/120 s · ${I.hash(z)}</td></tr></tbody></table></div></div>
   <div class="ifd-eq" style="margin-top:12px">m·dV/dt = F<sub>aero</sub>(α, β, M, δ, ice) + F<sub>thrust</sub> + m·g − ω × m·V &nbsp;·&nbsp; I·dω/dt = M<sub>aero</sub> + M<sub>thrust</sub> − ω × I·ω &nbsp;·&nbsp; dq/dt = ½·q ⊗ ω &nbsp;·&nbsp; RK4, 120 Hz</div>`;
  const b=el('advBox'); if(b._h!==h){ b.innerHTML=h; b._h=h; } }
function drawReg(){ el('hReg').textContent=L(t2('What each part of the model rests on','Hva hver del av modellen bygger på')); el('regLead').innerHTML=L(t2('<b>Validated</b>: checked against an independent reference by the automated tests. <b>Approximate</b>: a published method or typical value, right in trend and size, not checked against data for this aeroplane. <b>Illustrative</b>: shows the mechanism; the numbers are chosen to be reasonable.',
    '<b>Validert</b>: kontrollert mot en uavhengig referanse av de automatiske testene. <b>Tilnærmet</b>: en publisert metode eller typisk verdi, riktig i trend og størrelse, ikke kontrollert mot data for dette flyet. <b>Illustrativ</b>: viser mekanismen; tallene er valgt slik at de er rimelige.'));
  el('reg').innerHTML=`<thead><tr><th>${L(t2('Part','Del'))}</th><th>${L(t2('Status','Status'))}</th><th>${L(t2('Built on','Bygger på'))}</th><th>${L(t2('Range','Område'))}</th></tr></thead><tbody>`+I.MODELS.map(m=>`<tr><td>${L(MODL[m.id]||t2(m.id,m.id))}</td><td><span class="st ${m.st}">${L(STL[m.st])}</span></td><td>${esc(LAB.lang==='no'&&MODN[m.id]?MODN[m.id]:m.ref)}</td><td>${esc(LAB.lang==='no'&&MODR[m.range]||m.range)}</td></tr>`).join('')+'</tbody>'; }

/* ================= Key concepts ================= */
const go=id=>{ const t=el(id); if(t) t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); };
const {sv,ar,tx:kt_}=KCS, bx=(x,y,w,h,s,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#17222b" stroke="${c||'#5E6D7C'}"/>`+kt_(x+w/2,y+h/2+3,s,'#c9d2da','middle',7.5);
const plane=(x,y,c)=>`<path d="M${x-16},${y} L${x+14},${y-2} L${x+18},${y} L${x+14},${y+2} Z M${x-3},${y-1} L${x-9},${y-11} L${x-5},${y-11} L${x+4},${y-1} Z M${x-14},${y-1} L${x-17},${y-7} L${x-14},${y-7} L${x-10},${y-1} Z" fill="${c||'#DDE4EA'}"/>`;
const KC=[
 {grp:t2('One aeroplane, one state','Ett fly, én tilstand'),sub:t2('What “integrated” means here','Hva «integrert» betyr her')},
 {k:'state',t:t2('One shared state','Én felles tilstand'),d:t2('Every part of the model reads from, and writes to, <b>one state</b>: position, speed, attitude, mass, the air around the aeroplane and the condition of every system. Nothing has a private copy.','Hver del av modellen leser fra, og skriver til, <b>én tilstand</b>: posisjon, fart, flystilling, masse, lufta rundt flyet og tilstanden til hvert system. Ingenting har sin egen kopi.'),
  dd:t2('That is why a change anywhere can show up anywhere else. The model takes 120 steps a second: in each one the air acts on the aeroplane, the systems and computers react, and the forces move it a little.','Derfor kan en endring ett sted dukke opp hvor som helst. Modellen tar 120 steg i sekundet: i hvert av dem virker lufta på flyet, systemene og computerne reagerer, og kreftene flytter det litt.'),
  see:t2('The boxes are the parts; the arrows show which feeds which.','Boksene er delene; pilene viser hvem som forsyner hvem.'),ill:()=>sv(bx(8,8,50,16,'atmosphere')+bx(8,40,50,16,'engines')+bx(76,24,48,16,'motion','#F0B440')+bx(144,8,48,16,'sensors')+bx(144,40,48,16,'controls')+ar(58,16,76,28,'#F0B440')+ar(58,48,76,36,'#8B99A7')+ar(124,28,144,16,'#8B99A7')+ar(168,24,168,40,'#8B99A7')+ar(144,48,124,36,'#8B99A7')),
  click:()=>{ start('free',true); setView('map'); },to:'#ifdVp'},
 {k:'forces',t:t2('Four forces, three moments','Fire krefter, tre momenter'),d:t2('Lift, weight, thrust and drag decide where the aeroplane goes; the moments about its three axes decide where it points. <b>Trim</b> is the state where all of them cancel.','Løft, vekt, skyvekraft og motstand bestemmer hvor flyet går; momentene om de tre aksene bestemmer hvor det peker. <b>Trim</b> er tilstanden der alle opphever hverandre.'),
  dd:t2('Six equations for six degrees of freedom. The angle of attack, the stabiliser and the thrust are solved together: change one force and the others must follow.','Seks ligninger for seks frihetsgrader. Angrepsvinkel, stabilisator og skyvekraft løses sammen: endre én kraft, og de andre må følge etter.'),
  see:t2('The arrows are the forces, to scale.','Pilene er kreftene, i riktig målestokk.'),ill:()=>sv(plane(100,34)+ar(100,30,100,6,'#7FCBE8')+ar(100,36,100,60,'#EEF3F7')+ar(120,34,160,34,'#71CC93')+ar(82,34,50,34,'#EC5A47')+kt_(104,12,'L','#7FCBE8')+kt_(104,58,'W','#EEF3F7')+kt_(150,29,'T','#71CC93')+kt_(54,29,'D','#EC5A47')),
  click:()=>{ start('free',true); setView('3d'); LAY.forces=true; drawLay(); },to:'#ifdVp'},
 {grp:t2('Follow one change through the aeroplane','Følg én endring gjennom flyet'),sub:t2('Six scenarios','Seks scenarier')},
 {k:'ice',t:t2('Ice changes the wing, not the instruments','Is endrer vingen, ikke instrumentene'),d:t2('A thin, rough layer on the leading edge takes away lift at high angle of attack and adds drag. The stall speed rises, and <b>nothing on the speed tape shows it</b>.','Et tynt, ru lag på forkanten tar bort løft ved høy angrepsvinkel og gir mer motstand. Steilefarten øker, og <b>ingenting på fartsbåndet viser det</b>.'),
  dd:t2('The protections and the lowest selectable speed are computed for a clean wing. With ice the wing can stall before they act: that is why speed is added and the anti-ice is used early.','Beskyttelsene og laveste valgbare fart er beregnet for en ren vinge. Med is kan vingen steile før de griper inn: derfor legger man på fart og bruker avisingen tidlig.'),
  see:t2('White on the leading edge is ice. Watch the stall speed in the Numbers card.','Hvitt på forkanten er is. Følg steilefarten i kortet Tall.'),ill:()=>sv(`<path d="M20,52 Q60,14 100,10 Q120,9 124,22" fill="none" stroke="#7FCBE8" stroke-width="1.6" stroke-dasharray="3 2"/><path d="M20,52 Q60,24 92,22 Q108,22 114,34" fill="none" stroke="#7FCBE8" stroke-width="1.8"/>`+kt_(128,20,'clean','#8B99A7')+kt_(118,40,'iced','#c9d2da')+`<line x1="20" y1="54" x2="180" y2="54" stroke="#5E6D7C"/>`+kt_(178,62,'α','#8B99A7','end')),
  click:()=>start('ice'),to:'#ifdVp'},
 {k:'alt',t:t2('High altitude: the margins close','Stor høyde: marginene lukker seg'),d:t2('Thinner air means less thrust and a higher angle of attack for the same Mach number. The low-speed limit and the high-speed limit move toward each other, and the thrust in hand fades.','Tynnere luft betyr mindre skyvekraft og høyere angrepsvinkel for samme machtall. Lavfartsgrensen og høyfartsgrensen nærmer seg hverandre, og skyvekraftreserven svinner.'),
  dd:t2('A heavier aeroplane or a warmer day lowers the altitude where this happens. The manoeuvre margin is given as the load factor to buffet; 1.3 g is the usual planning minimum.','Et tyngre fly eller en varmere dag senker høyden der dette skjer. Manøvermarginen oppgis som lastfaktoren til buffet; 1,3 g er det vanlige planleggingsminimumet.'),
  see:t2('The speed band against altitude: the white dot climbs into the narrow end.','Fartsbåndet mot høyde: den hvite prikken klatrer inn i den smale enden.'),ill:()=>sv(`<path d="M40,58 Q70,40 108,10" fill="none" stroke="#EC5A47" stroke-width="1.8"/><path d="M150,58 L150,34 Q140,20 122,10" fill="none" stroke="#B9A6F0" stroke-width="1.8"/><circle cx="112" cy="20" r="3.5" fill="#EEF3F7"/>`+kt_(34,50,'stall','#c9d2da','end')+kt_(156,50,'limit','#c9d2da')),
  click:()=>start('high'),to:'#ifdVp'},
 {k:'pitot',t:t2('The instruments are not the aeroplane','Instrumentene er ikke flyet'),d:t2('Airspeed is computed from two pressures. Block a probe and the number is wrong while the aeroplane flies exactly as before. Three sources let one bad one be outvoted; <b>two bad ones cannot be told from one good one</b>.','Fart beregnes fra to trykk. Blokker en sonde, og tallet er feil mens flyet flyr akkurat som før. Tre kilder gjør at én dårlig kan stemmes ned; <b>to dårlige kan ikke skilles fra én god</b>.'),
  dd:t2('The computers then give up what depends on air data: autopilot, autothrust and the protections. A known pitch attitude and thrust still give a known speed.','Computerne gir da slipp på det som avhenger av luftdata: autopilot, autothrust og beskyttelsene. En kjent pitch og skyvekraft gir fortsatt en kjent fart.'),
  see:t2('The three airspeeds in the flight deck strip, next to the actual one.','De tre fartene i cockpitstripen, ved siden av den virkelige.'),ill:()=>sv(bx(14,18,44,28,'264')+bx(70,18,44,28,'262')+bx(126,18,44,28,'81','#F0B440')+kt_(36,12,'CAPT','#8B99A7','middle',7)+kt_(92,12,'F/O','#8B99A7','middle',7)+kt_(148,12,'STBY','#8B99A7','middle',7)+kt_(100,58,'actual 264 kt','#c9d2da','middle')),
  click:()=>start('pitot'),to:'#ifdVp'},
 {k:'eng',t:t2('One engine out: a chain, not one event','Én motor ute: en kjede, ikke én hendelse'),d:t2('The live engine yaws the aeroplane, the yaw becomes sideslip, sideslip rolls a swept wing, and the controls that hold it add drag. <b>Rudder</b> breaks the chain at the first link.','Den gode motoren girer flyet, giret blir til sideslip, sideslip ruller en pilvinge, og rorene som holder imot gir motstand. <b>Sideror</b> bryter kjeden i første ledd.'),
  dd:t2('The failed engine also takes a generator, a hydraulic pump and a bleed air source with it. The systems are built so that the remaining sources cover what is needed.','Motoren som svikter tar også med seg en generator, en hydraulikkpumpe og en avtappingskilde. Systemene er bygd slik at kildene som er igjen dekker det som trengs.'),
  see:t2('The nose swings, the wings tilt, the red drag arrow grows.','Nesa svinger, vingene tipper, den røde motstandspilen vokser.'),ill:()=>sv(`<path d="M100,8 L104,26 L140,36 L140,40 L104,36 L102,52 L110,57 L110,59 L100,57 L90,59 L90,57 L98,52 L96,36 L60,40 L60,36 L96,26 Z" fill="#DDE4EA"/>`+ar(124,36,124,12,'#71CC93')+`<path d="M76,22 A30,30 0 0 0 60,40" fill="none" stroke="#F0B440" stroke-width="1.6"/>`+ar(62,37,59,42,'#F0B440')+kt_(130,14,'thrust','#c9d2da')+kt_(52,20,'yaw','#c9d2da','end')),
  click:()=>start('eng'),to:'#ifdVp'},
 {k:'cg',t:t2('Centre of gravity: efficiency against stability','Tyngdepunkt: effektivitet mot stabilitet'),d:t2('An aft centre of gravity needs less down-load on the tail, so the wing carries less and the drag falls. The same move brings it closer to the neutral point: the aeroplane resists a disturbance less.','Et tyngdepunkt langt bak trenger mindre nedadrettet kraft på halen, så vingen bærer mindre og motstanden faller. Samme flytting bringer det nærmere nøytralpunktet: flyet står imot en forstyrrelse dårligere.'),
  dd:t2('The certified limits keep the static margin positive with a reserve. Fly-by-wire hides much of the change in feel, but not the change in trim, drag or tail load.','De sertifiserte grensene holder den statiske marginen positiv med en reserve. Fly-by-wire skjuler mye av endringen i følelse, men ikke endringen i trim, motstand eller halelast.'),
  see:t2('X-ray: the centre of gravity (amber) moves toward the neutral point (blue).','Røntgen: tyngdepunktet (gult) flytter seg mot nøytralpunktet (blått).'),ill:()=>sv(`<line x1="24" y1="34" x2="176" y2="34" stroke="#5E6D7C" stroke-width="2"/><circle cx="84" cy="34" r="5" fill="#F0B440"/><circle cx="118" cy="34" r="5" fill="#7FCBE8"/>`+ar(90,24,108,24,'#F0B440')+ar(84,40,84,58,'#EEF3F7')+ar(108,30,108,10,'#7FCBE8')+ar(168,34,168,50,'#B9A6F0')+kt_(84,18,'CG','#c9d2da','middle')+kt_(122,48,'NP','#c9d2da')+kt_(160,60,'tail','#c9d2da','end')),
  click:()=>start('cg'),to:'#ifdVp'},
 {k:'wave',t:t2('The air is part of the system','Lufta er en del av systemet'),d:t2('When the air itself moves up and down, holding altitude means trading speed. Pitch, thrust and speed take turns, and at high altitude there is little thrust to trade with.','Når lufta selv beveger seg opp og ned, betyr det å holde høyden at du bytter med fart. Pitch, skyvekraft og fart bytter på, og i stor høyde er det lite skyvekraft å bytte med.'),
  dd:t2('Lee waves stand still over the ground while the aeroplane flies through them. Their wavelength, 2πU/N, is set by the wind speed and the stability of the air.','Lebølger står stille over bakken mens flyet flyr gjennom dem. Bølgelengden, 2πU/N, bestemmes av vindstyrken og stabiliteten i lufta.'),
  see:t2('The streaks show the air; the graphs show pitch, thrust and speed taking turns.','Stripene viser lufta; grafene viser pitch, skyvekraft og fart som bytter på.'),ill:()=>sv(`<path d="M10,40 Q30,16 50,40 T90,40 T130,40 T170,40 T210,40" fill="none" stroke="#7FCBE8" stroke-width="1.6"/><path d="M4,60 L22,44 L34,60 Z" fill="#5E6D7C"/>`+plane(112,24)+kt_(190,60,'λ = 2πU/N','#8B99A7','end')),
  click:()=>start('wave'),to:'#ifdVp'},
 {grp:t2('How far to trust it','Hvor langt du kan stole på den')},
 {k:'valid',t:t2('Validated, approximate, illustrative','Validert, tilnærmet, illustrativ'),d:t2('Each part of the model carries a status. <b>Validated</b> parts are tested against an independent reference; <b>approximate</b> parts use a published method with typical values; <b>illustrative</b> parts show the mechanism with reasonable numbers.','Hver del av modellen har en status. <b>Validerte</b> deler er testet mot en uavhengig referanse; <b>tilnærmede</b> deler bruker en publisert metode med typiske verdier; <b>illustrative</b> deler viser mekanismen med rimelige tall.'),
  dd:t2('It is a teaching model of an A320-size aeroplane, not a certified simulator and not the manufacturer’s data. Advanced mode lists every part with its status, source and range.','Det er en læremodell av et fly på størrelse med A320, ikke en sertifisert simulator og ikke produsentens data. Avansert modus lister hver del med status, kilde og gyldighetsområde.'),
  see:t2('The list of parts, each with its status and source.','Listen over deler, hver med status og kilde.'),ill:()=>sv(bx(10,22,56,20,'validated','#2B774B')+bx(72,22,58,20,'approximate','#B7791F')+bx(136,22,56,20,'illustrative','#5E6D7C')),
  click:()=>{ LAB.setDepth('deep'); },to:'#cReg'}
];

/* ================= Try it ================= */
let active=null; const ans={}, touched={}, TS={};
const TASKS=[
 {k:'ice',model:1,q:t2('Icing: let the ice build, read how far the stall speed has risen, then switch on the wing anti-ice and get it back to within 5 kt of where it started.','Ising: la isen bygge seg opp, les av hvor mye steilefarten har økt, slå så på vingeavisingen og få den tilbake til innenfor 5 kt av der den startet.'),
  setup:()=>{ start('ice'); TS.ice={max:0}; },
  check:()=>{ if(SC!=='ice'||!TS.ice) return {ok:0,m:t2('Press “Do it in the model” to start the icing scenario.','Trykk «Gjør det i modellen» for å starte isingsscenariet.')}; const R=REF.n, v=PF?PF.vs:R.vs1g, d=v-R.vs1g; TS.ice.max=Math.max(TS.ice.max,S.ice.wing);
    if(TS.ice.max<1) return {ok:0,m:t2(`Ice on the wing: ${n1(S.ice.wing)} mm. Let it build past 1 mm.`,`Is på vingen: ${n1(S.ice.wing)} mm. La den bygge seg opp over 1 mm.`)};
    if(!S.ctl.wai) return {ok:0,m:t2(`Stall speed ${n0(v)} kt: ${n0(d)} kt above the clean wing. Switch on <b>Wing anti-ice</b> (Aircraft).`,`Steilefart ${n0(v)} kt: ${n0(d)} kt over den rene vingen. Slå på <b>Vingeavising</b> (Fly).`)};
    if(d>5) return {ok:0,m:t2(`Anti-ice on: ${n1(S.ice.wing)} mm left on the wing, stall speed ${n0(v)} kt.`,`Avising på: ${n1(S.ice.wing)} mm igjen på vingen, steilefart ${n0(v)} kt.`)};
    return {ok:1,m:t2(`Yes: the stall speed is back at ${n0(v)} kt. The tail has no anti-ice and still carries ${n1(S.ice.tail)} mm, and the hot air costs thrust.`,`Ja: steilefarten er tilbake på ${n0(v)} kt. Halen har ingen avising og bærer fortsatt ${n1(S.ice.tail)} mm, og den varme lufta koster skyvekraft.`)}; }},
 {k:'eng',model:1,q:t2('Engine failure: wait for the failure and let the sideslip settle. Then centre the slip with rudder. How much drag did the sideslip cost?','Motorsvikt: vent på svikten og la sideslipen stabilisere seg. Sentrer så sideslipen med sideror. Hvor mye motstand kostet sideslipen?'),
  setup:()=>{ start('eng'); TS.eng={d0:null}; },
  check:()=>{ if(SC!=='eng'||!TS.eng) return {ok:0,m:t2('Press “Do it in the model” to start the engine failure scenario.','Trykk «Gjør det i modellen» for å starte scenariet med motorsvikt.')}; const o=S.out, N=numsOf(S), b=Math.abs(o.beta*R2D);
    if(S.eng[0].run) return {ok:0,m:t2('Both engines are running. Wait for it.','Begge motorene går. Vent på det.')};
    if(!S.ctl.autoRud){ const set=S.t>26; if(set) TS.eng.d0={D:o.D,ps:N.ps}; return {ok:0,m:t2(`Sideslip ${n1(b)}°, drag ${n1(o.D/1000)} kN. ${set?'Now press <b>Centre the slip with rudder</b>.':'Let it settle for a few seconds.'}`,`Sideslip ${n1(b)}°, motstand ${n1(o.D/1000)} kN. ${set?'Trykk nå <b>Sentrer sideslipen med sideror</b>.':'La det stabilisere seg noen sekunder.'}`)}; }
    if(!TS.eng.d0) return {ok:0,m:t2('Start again and let the sideslip settle before you use the rudder, so there is something to compare with.','Start på nytt og la sideslipen stabilisere seg før du bruker sideroret, så du har noe å sammenligne med.')};
    if(b>1) return {ok:0,m:t2(`Rudder ${n0(Math.abs(S.surf.rud))}°: sideslip ${n1(b)}° and falling.`,`Sideror ${n0(Math.abs(S.surf.rud))}°: sideslip ${n1(b)}° og på vei ned.`)};
    return {ok:1,m:t2(`Yes: drag ${n1(TS.eng.d0.D/1000)} → ${n1(o.D/1000)} kN with ${n0(Math.abs(S.surf.rud))}° of rudder toward the live engine. That is ${n0((TS.eng.d0.D-o.D)*o.V/o.W/FPM)} ft/min of climb.`,`Ja: motstand ${n1(TS.eng.d0.D/1000)} → ${n1(o.D/1000)} kN med ${n0(Math.abs(S.surf.rud))}° sideror mot den gode motoren. Det tilsvarer ${n0((TS.eng.d0.D-o.D)*o.V/o.W/FPM)} ft/min stigning.`)}; }},
 {k:'pitot',model:1,q:t2('Pitot-static failure: when the autopilot drops out, keep the aeroplane between FL345 and FL355 and below Mach 0.80 for one minute. The speed tape is wrong: use pitch and the thrust levers.','Pitot-statisk feil: når autopiloten faller ut, hold flyet mellom FL345 og FL355 og under Mach 0,80 i ett minutt. Fartsbåndet viser feil: bruk pitch og skyvehendlene.'),
  setup:()=>{ start('pitot'); TS.pit={t0:null}; },
  check:()=>{ if(SC!=='pitot'||!TS.pit) return {ok:0,m:t2('Press “Do it in the model” to start the pitot-static scenario.','Trykk «Gjør det i modellen» for å starte det pitot-statiske scenariet.')}; const o=S.out, n=n0(Math.max(S.eng[0].n1,S.eng[1].n1));
    if(S.fcs.law==='normal') return {ok:0,m:t2('The autopilot is still flying. Watch the three airspeeds.','Autopiloten flyr fortsatt. Følg med på de tre fartene.')};
    if(TS.pit.done) return {ok:1,m:TS.pit.done};
    const inb=Math.abs(o.alt-35000)<500&&o.mach<0.80&&o.mach>0.70; if(!inb){ TS.pit.t0=null; return {ok:0,m:t2(`Outside the band: actual Mach ${n2(o.mach)}, ${n0(o.alt)} ft. ${o.mach>=0.80?'Bring the <b>thrust levers</b> back.':o.mach<=0.70?'Add thrust.':'Use the pitch stick gently.'}`,`Utenfor båndet: virkelig Mach ${n2(o.mach)}, ${n0(o.alt)} ft. ${o.mach>=0.80?'Trekk <b>skyvehendlene</b> tilbake.':o.mach<=0.70?'Legg på skyvekraft.':'Bruk stikka forsiktig.'}`)}; }
    if(TS.pit.t0==null) TS.pit.t0=S.t; const d=S.t-TS.pit.t0; if(d<60) return {ok:0,m:t2(`${n0(d)} s inside the band. Actual Mach ${n2(o.mach)}, N1 ${n} %, pitch ${n1(o.theta*R2D)}°.`,`${n0(d)} s innenfor båndet. Virkelig Mach ${n2(o.mach)}, N1 ${n} %, pitch ${n1(o.theta*R2D)}°.`)};
    TS.pit.done=t2(`Yes: a minute on pitch and thrust alone. About ${n1(o.theta*R2D)}° of pitch and ${n} % N1 hold Mach ${n2(o.mach)} here, whatever the speed tape says.`,`Ja: ett minutt på bare pitch og skyvekraft. Omtrent ${n1(o.theta*R2D)}° pitch og ${n} % N1 holder Mach ${n2(o.mach)} her, uansett hva fartsbåndet sier.`); return {ok:1,m:TS.pit.done}; }},
 {k:'bank',q:t2('Level at FL390 the load factor to buffet is 1.21 g. What is the steepest level turn before buffet starts?','Rett fram i FL390 er lastfaktoren til buffet 1,21 g. Hva er den bratteste svingen i konstant høyde før buffet starter?'),
  opts:[t2('About 15° of bank','Omtrent 15° krengning'),t2('About 25° of bank','Omtrent 25° krengning'),t2('About 34° of bank','Omtrent 34° krengning'),t2('About 45° of bank','Omtrent 45° krengning')],c:2,
  e:()=>[t2('Right. In a level turn n = 1 / cos φ, so φ = arccos(1 / 1.21) ≈ 34°. A normal 25° turn already uses 1.10 g of it, and a gust takes the rest.','Riktig. I en sving i konstant høyde er n = 1 / cos φ, så φ = arccos(1 / 1,21) ≈ 34°. En vanlig sving med 25° bruker allerede 1,10 g av det, og et vindkast tar resten.'),
   t2('Not quite. In a level turn n = 1 / cos φ: 25° needs 1.10 g, 34° needs 1.21 g, 45° needs 1.41 g.','Ikke helt. I en sving i konstant høyde er n = 1 / cos φ: 25° krever 1,10 g, 34° krever 1,21 g, 45° krever 1,41 g.')],show:()=>{ start('high'); go('ifdVp'); }},
 {k:'cgq',q:t2('In cruise the centre of gravity moves from 23 % to 38 % of the mean chord. Which is true?','I cruise flytter tyngdepunktet seg fra 23 % til 38 % av middelkorden. Hva stemmer?'),
  opts:[t2('Drag and fuel flow fall; the static margin shrinks','Motstand og drivstofforbruk faller; den statiske marginen krymper'),t2('Drag rises because the tail has to work harder','Motstanden øker fordi halen må jobbe hardere'),t2('Nothing changes in trim; only the feel changes','Ingenting endres i trim; bare følelsen endres'),t2('The stall speed rises','Steilefarten øker')],c:0,
  e:()=>{ let a='', b=''; try{ const z=I.create({alt:35000,mach:0.78,zfm:58000,fuel:9000,cg:20}), p0=I.point(z,0.78), p1=I.point(z,0.78,{h:z.mp.h+0.15}); a=n1(p0.D/1000); b=n1(p1.D/1000); }catch(e){}
    return [t2(`Right. In the model the drag goes from ${a} to ${b} kN: the tail pushes down less, so the wing has less to carry. The price is a smaller static margin.`,`Riktig. I modellen går motstanden fra ${a} til ${b} kN: halen presser mindre ned, så vingen har mindre å bære. Prisen er en mindre statisk margin.`),
     t2(`Not quite. An aft centre of gravity unloads the tail: drag ${a} → ${b} kN in the model. What you lose is static margin.`,`Ikke helt. Et tyngdepunkt lenger bak avlaster halen: motstand ${a} → ${b} kN i modellen. Det du taper er statisk margin.`)]; },show:()=>{ start('cg'); go('ifdVp'); }},
 {k:'vote',q:t2('Two of three airspeed sources read 80 kt low and agree with each other. What does a voting system do?','To av tre fartskilder viser 80 kt for lavt og er enige med hverandre. Hva gjør et avstemmingssystem?'),
  opts:[t2('It rejects the one that is right','Det forkaster den som har rett'),t2('It averages all three','Det tar gjennomsnittet av alle tre'),t2('It always trusts the captain’s source','Det stoler alltid på kapteinens kilde'),t2('It switches to the standby instrument','Det bytter til reserveinstrumentet')],c:0,
  e:()=>[t2('Right. A vote finds the odd one out; it cannot know which side is right. That is why a common cause, such as ice in several probes at once, is the dangerous case.','Riktig. En avstemming finner den som skiller seg ut; den kan ikke vite hvilken side som har rett. Derfor er en felles årsak, som is i flere sonder samtidig, det farlige tilfellet.'),
   t2('Not quite. A vote only finds the odd one out. With two wrong sources that agree, the odd one out is the correct one.','Ikke helt. En avstemming finner bare den som skiller seg ut. Med to gale kilder som er enige, er det den riktige som skiller seg ut.')],show:()=>{ start('pitot'); go('ifdVp'); }}];
function drawTasks(){ el('tasks').innerHTML=TASKS.map((t,i)=>`<li class="task" id="task-${t.k}"><span class="n">${L(t2('Task','Oppgave'))} ${i+1}</span><p class="q">${L(t.q)}</p>`+
   (t.model?`<div class="btns"><button type="button" class="btn pri sm" data-go="${t.k}">${L(t2('Do it in the model','Gjør det i modellen'))} ↑</button></div><span class="fb" id="fb-${t.k}"></span>`:'')+
   (t.opts?(()=>{ const a=ans[t.k], e=a!=null?t.e():null; return `<div class="opts">${t.opts.map((o,j)=>`<button type="button" data-t="${t.k}" data-o="${j}" class="${a!=null&&j===t.c?'right':''}${a===j&&j!==t.c?' wrong':''}">${L(o)}</button>`).join('')}</div><span class="fb${a===t.c?' ok':''}">${e?L(e[a===t.c?0:1]):''}</span><div class="btns"><button type="button" class="btn sm" data-show="${t.k}">${L(t2('Show it in the model','Vis i modellen'))} ↑</button></div>`; })():'')+`</li>`).join('');
  drawTbox(); liveTasks(); }
function drawTbox(){ const b=el('tbox'), t=TASKS.find(x=>x.k===active); if(!t){ b.hidden=true; return; } const i=TASKS.indexOf(t); b.hidden=false;
  b.innerHTML=`<span class="k">${L(t2('Task','Oppgave'))} ${i+1}<button type="button" aria-label="${L(t2('Close the task','Lukk oppgaven'))}" data-close="1">×</button></span>${L(t.q)}<span class="fb" data-tfb="1"></span>`; b.querySelector('[data-close]').onclick=()=>{ active=null; drawTbox(); }; }
function liveTasks(){ if(P) return; TASKS.filter(t=>t.model&&touched[t.k]).forEach(t=>{ let r; try{ r=t.check(); }catch(e){ return; } const html=L(r.m), f=el('fb-'+t.k); if(f&&f._h!==html){ f.innerHTML=html; f._h=html; f.classList.toggle('ok',!!r.ok); }
    if(active===t.k){ const g=document.querySelector('#tbox [data-tfb]'); if(g&&g._h!==html){ g.innerHTML=html; g._h=html; g.classList.toggle('ok',!!r.ok); } } }); }

/* ================= texts ================= */
const MODR={'0–20 km, ISA −40 to +40 °C':'0–20 km, ISA −40 til +40 °C','flat, non-rotating Earth; principal inertias':'flat, ikke-roterende jord; hovedtreghetsakser','attached flow':'tilliggende strømning','Mach 0.2–0.82, clean':'Mach 0,2–0,82, ren konfigurasjon','0–39,000 ft, Mach 0–0.8':'0–39 000 ft, Mach 0–0,8',
 'cruise':'cruise','α −5° to 25°':'α −5° til 25°','above 2,000 ft':'over 2 000 ft','drops 10–200 µm':'dråper 10–200 µm','index 0–3':'indeks 0–3','in flight':'i lufta','Mach 0.3–0.86':'Mach 0,3–0,86','in flight, gear and flaps any':'i lufta, alle hjul- og klaffstillinger'};
function texts(){
  LAB.tx({lead:'Ett fly, alle fagene på én gang. De andre labbene tar flyet fra hverandre: løft her, motorer der, luftdata et annet sted. Denne setter det sammen igjen. Endre én ting, som temperaturen, is på vingen, en blokkert sonde, en motor som svikter eller tyngdepunktet, og følg hva det gjør med alt det andre.'});
  el('kin').innerHTML=L(t2('Each concept below is one way a change travels through the aeroplane. Read the card, then press <b>Show it in the model</b> and watch it happen. The single-subject labs go deeper: <a href="tunnel.html">lift and stall</a>, <a href="airdata.html">air data</a>, <a href="stability.html">stability</a>, <a href="propeller.html">engine failure</a>, <a href="engines.html">engines</a>, <a href="massbalance.html">mass and balance</a>, <a href="hazards.html">icing and turbulence</a>.',
    'Hvert begrep under er én måte en endring forplanter seg gjennom flyet på. Les kortet, trykk <b>Vis i modellen</b> og se det skje. Enkeltfaglabbene går dypere: <a href="tunnel.html">løft og steiling</a>, <a href="airdata.html">luftdata</a>, <a href="stability.html">stabilitet</a>, <a href="propeller.html">motorsvikt</a>, <a href="engines.html">motorer</a>, <a href="massbalance.html">masse og balanse</a>, <a href="hazards.html">ising og turbulens</a>.'));
  el('xLead').innerHTML=L(t2('One model, running live: atmosphere, aerodynamics, engines, mass and balance, electrics, hydraulics, sensors, flight control laws and performance share one state and are stepped together 120 times a second. Pick a scenario, or change anything yourself. Pause, drag the timeline back, and fly on from any earlier moment.',
    'Én modell som kjører direkte: atmosfære, aerodynamikk, motorer, masse og balanse, elektrisk, hydraulikk, sensorer, kontrollover og ytelse deler én tilstand og regnes sammen 120 ganger i sekundet. Velg et scenario, eller endre hva som helst selv. Sett på pause, dra tidslinja tilbake, og fly videre fra et hvilket som helst tidligere øyeblikk.'));
  el('modeHint').textContent=L(deep()?t2('Advanced mode: forces part by part, the modes of motion, the equations, extra controls and the status of every part of the model.','Avansert modus: krefter del for del, svingeformene, ligningene, flere kontroller og statusen til hver del av modellen.'):t2('Pilot mode: the controls and numbers a crew works with. Advanced mode adds the engineering underneath.','Pilotmodus: kontrollene og tallene en besetning jobber med. Avansert modus legger til ingeniørlaget under.'));
  el('tryLead').innerHTML=L(t2('Six tasks. Three you fly in the model above, with live feedback in a box in the control panel; three you answer here and then see in the model.','Seks oppgaver. Tre flyr du i modellen over, med fortløpende tilbakemelding i en boks i kontrollpanelet; tre svarer du på her og ser så i modellen.'));
  const TK=[t2('The aeroplane is <b>one system</b>: a change in the air, the mass, an engine or a sensor travels through aerodynamics, controls and performance before you see it.','Flyet er <b>ett system</b>: en endring i lufta, massen, en motor eller en sensor går gjennom aerodynamikk, kontroller og ytelse før du ser den.'),
   t2('<b>Ice</b> raises the stall speed and lowers the stall angle without touching the instruments; protections and minimum speeds are computed for a clean wing.','<b>Is</b> øker steilefarten og senker steilevinkelen uten å røre instrumentene; beskyttelser og minimumsfarter er beregnet for en ren vinge.'),
   t2('At <b>high altitude</b> the stall or buffet speed and the speed limit close in while the thrust in hand fades; mass and temperature decide where.','I <b>stor høyde</b> nærmer steile- eller buffetfarten og fartsgrensen seg hverandre mens skyvekraftreserven svinner; masse og temperatur avgjør hvor.'),
   t2('<b>The instruments are not the aeroplane</b>: with blocked probes it flies as before. A known pitch and thrust give a known speed.','<b>Instrumentene er ikke flyet</b>: med blokkerte sonder flyr det som før. En kjent pitch og skyvekraft gir en kjent fart.'),
   t2('<b>One engine out</b> is a chain: yaw, sideslip, roll, drag. Rudder toward the live engine stops it at the first link.','<b>Én motor ute</b> er en kjede: gir, sideslip, rull, motstand. Sideror mot den gode motoren stopper den i første ledd.'),
   t2('An <b>aft centre of gravity</b> saves drag and costs stability; a forward one does the opposite.','Et <b>tyngdepunkt langt bak</b> sparer motstand og koster stabilitet; et langt framme gjør det motsatte.'),
   t2('When the <b>air itself moves</b>, holding altitude means trading speed; what you can trade with is the thrust in hand.','Når <b>lufta selv beveger seg</b>, betyr det å holde høyden at du bytter med fart; det du har å bytte med er skyvekraftreserven.'),
   t2('A model is only as good as its sources: know which parts are <b>validated</b>, which are <b>approximate</b> and which are <b>illustrative</b>.','En modell er bare så god som kildene sine: vit hvilke deler som er <b>validert</b>, hvilke som er <b>tilnærmet</b> og hvilke som er <b>illustrative</b>.')];
  el('take').innerHTML=TK.map(x=>`<li>${L(x)}</li>`).join('');
  el('foot').innerHTML=L(t2('<b>Model and limitations.</b> A six-degree-of-freedom teaching model of an A320-size aeroplane, written by NORDAP from published methods and typical values. It is not a certified flight simulator and not the manufacturer’s data. The atmosphere, the air data relations and the equations of motion are validated by automated tests; drag, climb thrust and fuel flow are compared with the open OpenAP model (drag within 6 %, climb thrust within about 10 %, cruise fuel flow within about 8 % on average); icing, buffet, the control laws and the systems are simplified to show the mechanisms. Rigid aeroplane over a flat, non-rotating Earth, 0 to 41,000 ft, Mach 0.12 to 0.86. The pressure colours on the wing come from one two-dimensional section and are illustrative. The autopilot here leaves the rudder to you with an engine out; the real one trims it. Follow the FCOM, the AFM and your operator’s procedures.',
    '<b>Modell og begrensninger.</b> En læremodell med seks frihetsgrader av et fly på størrelse med A320, skrevet av NORDAP fra publiserte metoder og typiske verdier. Den er ikke en sertifisert flysimulator og ikke produsentens data. Atmosfæren, luftdatarelasjonene og bevegelsesligningene er validert av automatiske tester; motstand, stigeskyvekraft og drivstofforbruk er sammenlignet med den åpne OpenAP-modellen (motstand innenfor 6 %, stigeskyvekraft innenfor omtrent 10 %, drivstofforbruk i cruise innenfor omtrent 8 % i snitt); ising, buffet, kontrollovene og systemene er forenklet for å vise mekanismene. Stivt fly over en flat, ikke-roterende jord, 0 til 41 000 ft, Mach 0,12 til 0,86. Trykkfargene på vingen kommer fra ett todimensjonalt profil og er illustrative. Autopiloten her overlater sideroret til deg med en motor ute; den virkelige trimmer det. Følg FCOM, AFM og operatørens prosedyrer.')); }
const startQuiz=()=>LAB.quiz(el('qbox'),'ifd',()=>LAB.shuffle([
 {q:t2('Ice is building on the wing and the autothrust is holding the speed. What do the engine indications show first?','Is bygger seg opp på vingen og autothrust holder farten. Hva viser motorinstrumentene først?'),a:[t2('N1 creeps up: more thrust is needed for the same speed','N1 kryper oppover: det trengs mer skyvekraft for samme fart'),t2('N1 falls','N1 faller'),t2('EGT falls','EGT faller'),t2('Nothing changes','Ingenting endres')],c:0,e:t2('Ice adds drag. The speed stays where the autothrust holds it, so the rising thrust is the first clue.','Is gir motstand. Farten blir der autothrust holder den, så den økende skyvekraften er det første tegnet.')},
 {q:t2('Why can an iced wing stall before the angle of attack protection acts?','Hvorfor kan en iset vinge steile før angrepsvinkelbeskyttelsen griper inn?'),a:[t2('The protection angles are computed for a clean wing; ice lowers the real stall angle below them','Beskyttelsesvinklene er beregnet for en ren vinge; is senker den virkelige steilevinkelen under dem'),t2('Ice blocks the angle of attack vanes','Is blokkerer angrepsvinkelvingene'),t2('The protection is switched off in icing','Beskyttelsen er slått av i ising'),t2('Ice makes the aeroplane heavier','Is gjør flyet tyngre')],c:0,e:t2('The computers do not know the shape of the leading edge. A rough leading edge stalls at a lower angle than the one they protect.','Computerne kjenner ikke formen på forkanten. En ru forkant steiler ved en lavere vinkel enn den de beskytter.')},
 {q:t2('Climbing at a constant Mach number, the angle of attack…','I stigning med konstant machtall vil angrepsvinkelen…'),a:[t2('increases: the air is thinner, so the wing needs more angle for the same lift','øke: lufta er tynnere, så vingen trenger større vinkel for samme løft'),t2('decreases','minke'),t2('stays the same','være uendret'),t2('depends only on the thrust','bare avhenge av skyvekraften')],c:0,e:t2('Lift is ½ρV²·S·CL. At constant Mach in the troposphere the dynamic pressure falls with altitude, so CL and the angle of attack must rise.','Løft er ½ρV²·S·CL. Ved konstant Mach i troposfæren faller det dynamiske trykket med høyden, så CL og angrepsvinkelen må øke.')},
 {q:t2('“1.3 g to buffet” means the aeroplane can…','«1,3 g til buffet» betyr at flyet kan…'),a:[t2('fly a level turn of about 40° of bank before buffet starts','fly en sving i konstant høyde med omtrent 40° krengning før buffet starter'),t2('climb 1.3 times faster','stige 1,3 ganger raskere'),t2('fly 30 % above its ceiling','fly 30 % over tjenestehøyden'),t2('exceed MMO by 0.3','overskride MMO med 0,3')],c:0,e:t2('In a level turn n = 1 / cos φ; 1.3 g is 40° of bank. Gusts use the same margin.','I en sving i konstant høyde er n = 1 / cos φ; 1,3 g er 40° krengning. Vindkast bruker av samme margin.')},
 {q:t2('The captain’s pitot probe blocks in cruise with its drain hole open. The captain’s airspeed…','Kapteinens pitotrør blokkeres i cruise med dreneringshullet åpent. Kapteinens fart…'),a:[t2('falls toward zero while the real speed is unchanged','faller mot null mens den virkelige farten er uendret'),t2('rises','øker'),t2('freezes at the last value','fryser på siste verdi'),t2('follows the altitude','følger høyden')],c:0,e:t2('The trapped pressure leaks out through the drain, so pitot pressure falls to static pressure: no dynamic pressure, no indicated speed.','Det fangede trykket lekker ut gjennom dreneringen, så pitottrykket faller til statisk trykk: ikke noe dynamisk trykk, ingen vist fart.')},
 {q:t2('After unreliable airspeed the autothrust is off with the thrust locked. What is the risk if nobody touches the levers?','Etter upålitelig fart er autothrust av med låst skyvekraft. Hva er risikoen hvis ingen rører hendlene?'),a:[t2('The thrust stays where the autothrust left it, so the real speed drifts away','Skyvekraften blir stående der autothrust forlot den, så den virkelige farten driver av gårde'),t2('The engines go to idle','Motorene går til tomgang'),t2('The engines shut down','Motorene stopper'),t2('None: thrust lock holds the speed','Ingen: låst skyvekraft holder farten')],c:0,e:t2('Thrust lock holds a lever position, not a speed. If the autothrust was chasing a false indication when it dropped out, that thrust is wrong for the real speed.','Låst skyvekraft holder en hendelstilling, ikke en fart. Hvis autothrust jaget en falsk indikasjon da den falt ut, er den skyvekraften feil for den virkelige farten.')},
 {q:t2('The left engine fails in the climb and nobody uses the rudder. The aeroplane…','Venstre motor svikter i stigningen og ingen bruker sideroret. Flyet…'),a:[t2('yaws left and sideslips; the roll control holds the wings with aileron and spoilers, at the cost of drag','girer til venstre og får sideslip; rullekontrollen holder vingene med balanseror og spoilere, og det koster motstand'),t2('yaws right','girer til høyre'),t2('pitches up','løfter nesa'),t2('is unaffected in normal law','påvirkes ikke i normal lov')],c:0,e:t2('The live right engine pushes the nose left. The sideslip that follows rolls a swept wing, and holding it level needs aileron and spoilers.','Den gode høyre motoren skyver nesa til venstre. Sideslipen som følger ruller en pilvinge, og å holde den plant krever balanseror og spoilere.')},
 {q:t2('Why does centring the sideslip improve the climb on one engine?','Hvorfor blir stigningen på én motor bedre når sideslipen sentreres?'),a:[t2('It removes the drag of the sideslip and of the aileron and spoilers that held the wings','Det fjerner motstanden fra sideslipen og fra balanseror og spoilere som holdt vingene'),t2('It increases the thrust of the live engine','Det øker skyvekraften til den gode motoren'),t2('It reduces the weight','Det reduserer vekten'),t2('It restarts the failed engine’s generator','Det starter generatoren til den sviktende motoren igjen')],c:0,e:t2('Thrust and weight are unchanged; what changes is drag. On one engine a few kilonewtons of drag are a large share of the excess thrust.','Skyvekraft og vekt er uendret; det som endres er motstanden. På én motor er noen få kilonewton motstand en stor del av skyvekraftoverskuddet.')},
 {q:t2('The centre of gravity moves aft in cruise. Which is true?','Tyngdepunktet flytter seg bakover i cruise. Hva stemmer?'),a:[t2('Less tail down-load, less drag, smaller static margin','Mindre nedadrettet halelast, mindre motstand, mindre statisk margin'),t2('More tail down-load, more drag','Mer nedadrettet halelast, mer motstand'),t2('Larger static margin','Større statisk margin'),t2('No change in stabiliser trim','Ingen endring i stabilisatortrim')],c:0,e:t2('The tail’s down-load is extra weight for the wing to carry. Reduce it and the drag falls, but the centre of gravity is now closer to the neutral point.','Halens nedadrettede kraft er ekstra vekt som vingen må bære. Reduser den og motstanden faller, men tyngdepunktet er nå nærmere nøytralpunktet.')},
 {q:t2('In a mountain wave the autopilot holds altitude through the sinking air. What happens?','I en fjellbølge holder autopiloten høyden gjennom den synkende lufta. Hva skjer?'),a:[t2('Pitch up, speed falls, the autothrust adds thrust up to its limit','Nesa opp, farten faller, autothrust legger på skyvekraft opp til grensen'),t2('Pitch down, speed rises','Nesa ned, farten øker'),t2('Nothing: the altitude is constant','Ingenting: høyden er konstant'),t2('The altimeter over-reads','Høydemåleren viser for høyt')],c:0,e:t2('To stay level in sinking air the aeroplane must climb through it. That costs energy, which comes from speed until the thrust catches up.','For å holde høyden i synkende luft må flyet stige gjennom den. Det koster energi, som tas fra farten til skyvekraften tar igjen.')},
 {q:t2('In this lab, which part of the model is validated against an independent reference?','Hvilken del av modellen i denne labben er validert mot en uavhengig referanse?'),a:[t2('The atmosphere and the equations of motion','Atmosfæren og bevegelsesligningene'),t2('The flight control laws','Kontrollovene'),t2('The ice shapes','Isformene'),t2('The hydraulic architecture','Hydraulikkarkitekturen')],c:0,e:t2('Those are tested against the ICAO standard atmosphere and the conservation laws. The control laws, the icing and the systems are simplified to show the mechanisms.','De testes mot ICAOs standardatmosfære og bevaringslovene. Kontrollovene, isingen og systemene er forenklet for å vise mekanismene.')}
]),10);

/* ================= the loop ================= */
let fr=0, pendT=null, MODE=null;
function ui(){ const z=Q(), now=performance.now(); if(now-PFt>(P?200:500)){ try{ PF=I.perf(z); }catch(e){} PFt=now; }
  for(const f of SYNC) f(); if(LAY.cp&&VIEW==='3d'&&now-cpT>300){ cpT=now; try{ CPF=cpFunc(z); }catch(e){ CPF=null; } }
  drawChip(); drawNote(); drawChain(); drawNum(); drawSys(); drawAdv(); liveTasks();
  const sc=el('scrub'); sc.max=String(Math.max(REC.t1(),0.05)); if(!P||document.activeElement!==sc) sc.value=String(z.t); sc.setAttribute('aria-valuetext',mmss(z.t));
  el('clk').textContent=mmss(z.t)+(P?' / '+mmss(REC.t1()):''); }
function loop(ts){ requestAnimationFrame(loop); const dtR=Math.min(0.1,(ts-lastTs)/1000||0); lastTs=ts; if(document.hidden||!onScreen) return; fr++;
  if(pendT!=null){ const T=pendT; pendT=null; if(T>=REC.t1()-0.03) P=null; else rebuild(T); drawRun(); uiT=0; }
  if(RUN&&!P&&!S.stop){ acc=Math.min(acc+dtR*RATE,RATE*0.12); const t0=performance.now(); let n=0; while(acc>=S.dt){ tick(); acc-=S.dt; if(S.stop) break; if((++n&7)===0&&performance.now()-t0>10){ acc=0; break; } } if(S.stop){ drawRun(); uiT=0; } }
  jobs(); const z=Q();
  if(VIEW==='3d'&&V3){ try{ V3.update(view3(z),lay3(),RUN&&!P&&!z.stop?dtR*Math.min(RATE,2):0); }catch(e){} }
  if(fr&1) drawInst(); if(VIEW==='map'&&fr%3===0) drawMap(); if(VIEW==='perf'&&fr%6===0) drawPerf();
  if(ts-uiT>240){ uiT=ts; ui(); drawGraph(); }
  if(noteT&&performance.now()>noteT){ say(null); } }

/* ================= start ================= */
S=I.create(SCM.free.init); S.ui={sc:'free',ev:0,drv:true,auto:true}; SCM.free.setup(S); I.derive(S,0); REF={t:0,sig:I.signals(S),n:numsOf(S,null)};
LAB.start('ifd');
VTAB=LAB.seg(el('vtabs'),[['3d','Aircraft'],['map','Cause and effect'],['perf','Performance'],['sys','Systems']],'3d',v=>setView(v));
el('rateBar').innerHTML=[1,4,16].map(r=>`<button type="button" class="sec" data-r="${r}" aria-pressed="false">×${r}</button>`).join('');
buildControls();
MODE=LAB.seg(el('modeSeg'),[['short','Pilot'],['deep','Advanced']],deep()?'deep':'short',v=>LAB.setDepth(v));
try{ V3=window.IFD3D?IFD3D.create(el('p3d'),{}):null; }catch(e){ V3=null; }
if(!V3){ el('p3d').innerHTML=`<p style="position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:24px;text-align:center;color:#AEB8C1;font-size:14px">${L(t2('This device cannot draw the three-dimensional view (WebGL is not available). The other views and the whole model work as normal.','Denne enheten kan ikke tegne 3D-visningen (WebGL er ikke tilgjengelig). De andre visningene og hele modellen fungerer som normalt.'))}</p>`; }
else new ResizeObserver(()=>V3.resize()).observe(el('p3d'));
{ const fitInst=()=>{ const c=el('ifdInst'), h=(el('ifdVp').clientWidth>=700?212:350)+'px'; if(c.style.height!==h) c.style.height=h; }; new ResizeObserver(fitInst).observe(el('ifdVp')); fitInst(); }
INST=LAB.fit(el('ifdInst'),null,2); MAPC=LAB.fit(el('cvMap'),null,2); PERFC=LAB.fit(el('cvPerf'),null,2); GC=LAB.fit(el('ifdGraph'),null,2);
LAB.visible(el('xapp'),v=>{ onScreen=v; lastTs=performance.now(); }); LAB.visible(el('cGraph'),v=>{ gOn=v; });
new ResizeObserver(()=>drawCam()).observe(el('stage'));
el('pre').addEventListener('click',e=>{ const b=e.target.closest('[data-sc]'); if(b){ active=null; drawTbox(); start(b.dataset.sc); see(); } });
el('layCtl').addEventListener('click',e=>{ const b=e.target.closest('[data-l]'); if(!b) return; const k=b.dataset.l; LAY[k]=!LAY[k]; if(k==='cp'&&LAY.cp){ try{ CPF=cpFunc(Q()); }catch(er){ CPF=null; } } drawLay(); if(VIEW!=='3d'&&LAY[k]) setView('3d'); });
el('camBar').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.c) setCam(b.dataset.c); else if(b.dataset.p){ PSEL=b.dataset.p; drawCam(); } });
el('gsel').addEventListener('click',e=>{ const b=e.target.closest('[data-g]'); if(!b) return; const k=b.dataset.g, i=GSEL.indexOf(k); if(i>=0) GSEL.splice(i,1); else { GSEL.push(k); if(GSEL.length>4) GSEL.shift(); } drawGsel(); drawGraph(); });
el('bRun').addEventListener('click',()=>{ if(P){ fork(); RUN=true; } else if(S.stop) start(SC,true); else RUN=!RUN; lastTs=performance.now(); drawRun(); });
el('bLive').addEventListener('click',()=>{ P=null; drawRun(); uiT=0; });
el('scrub').addEventListener('input',e=>{ pendT=+e.target.value; });
el('rateBar').addEventListener('click',e=>{ const b=e.target.closest('[data-r]'); if(!b) return; setRate(+b.dataset.r); S.ui.auto=false; });
el('bRef').addEventListener('click',pin);
el('cvMap').addEventListener('click',mapHit);
{ const gc=el('ifdGraph'); gc.addEventListener('pointermove',e=>{ gHover=gTime(e); drawGraph(); }); gc.addEventListener('pointerleave',()=>{ gHover=null; drawGraph(); }); gc.addEventListener('click',e=>{ const T=gTime(e); if(T!=null) pendT=T; }); }
el('tasks').addEventListener('click',e=>{ const gb=e.target.closest('[data-go]'), o=e.target.closest('[data-o]'), sh=e.target.closest('[data-show]');
  if(gb){ const t=TASKS.find(x=>x.k===gb.dataset.go); active=t.k; touched[t.k]=1; t.setup(); see(); drawTbox(); go('ifdVp'); return; }
  if(o){ ans[o.dataset.t]=+o.dataset.o; drawTasks(); return; }
  if(sh){ active=null; drawTbox(); TASKS.find(x=>x.k===sh.dataset.show).show(); see(); } });
document.addEventListener('labdepth',()=>{ if(MODE) MODE.set(deep()?'deep':'short'); texts(); drawReg(); uiT=0; });
LAB.reset(()=>{ active=null; drawTbox(); start(SC,true); });
KCS.render(el('kcGrid'),KC); startQuiz();
LAB.onLang(()=>{ texts(); drawPre(); drawLay(); drawGsel(); drawCam(); drawRun(); drawReg(); drawTasks(); see(); uiT=0; });
texts(); drawReg(); drawTasks(); start('free'); see();
window.IFDLAB={get S(){ return S; },get P(){ return P; },get chain(){ return SCM[SC].chain.map((c,i)=>CHT[i]==null?null:Math.round(CHT[i]*10)/10); },get links(){ return EDT.filter(x=>x!=null).length; },tasks:()=>TASKS.filter(t=>t.model).map(t=>{ try{ const r=t.check(); return [t.k,r.ok,L(r.m).replace(/<[^>]+>/g,'')]; }catch(e){ return [t.k,'ERR '+e.message]; } }),start,cmd,setView,setCam,rebuild:T=>{ pendT=T; },ff:sec=>{ const n=Math.round(sec*120); for(let i=0;i<n&&!S.stop;i++) tick(); uiT=0; },lay:LAY,pause:v=>{ RUN=!v; drawRun(); }};
requestAnimationFrame(loop);
})();
