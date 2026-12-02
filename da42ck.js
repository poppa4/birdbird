/* NORDAP – DA42 checklist panel for the DA42 3D cockpit trainer (da42-3d.html): the Checklist tab of the Procedures drawer.
   Two sources, one panel:
   - "Standard": NORDAP's own DA42 NG normal checklist, written for practice in plain challenge–response form. It follows the
     general order of the type's normal procedures (before start to shut-down) but is not any school's or operator's checklist and
     not for use in flight. Each list says when it is read. Items the trainer can see tick themselves the moment the control is
     set (●); the rest are ticked by a tap. Every item the trainer can point at has a "Show me" button; "Why" adds a one-line
     reason under the items that have one. Order is never enforced.
   - "My own": the shared own-checklist panel (ownck.js). A student who has picked their own checklist opens on it.
   The list that fits the start (apron, take-off, approach…) opens by itself. Nothing runs per frame: tick() returns at once
   except four times a second, and then tests only the open list's unticked items. */
(function(G){
'use strict';
const T=(en,no)=>({en,no:no==null?en:no});
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* ---------- extra tests on the page context c = {S, SYS, o, AP, cbAll()} (the rest come from DA42PROCS.CK) ---------- */
const X={
  g1000:{ctl:'mfd',f:c=>!!c.SYS.elec&&!!c.SYS.ack},
  ecuBoth:{ctl:'ecuL',f:c=>!!(c.SYS.ecuDone&&c.SYS.ecuDone[0]&&c.SYS.ecuDone[1])},
  xfeed:{ctl:'fselL',f:(c,m)=>{ if(c.SYS.fselL===1||c.SYS.fselR===1) m.b=1; return !!m.b&&c.SYS.fselL===0&&c.SYS.fselR===0; }},
  bothRun:{ctl:'engL',f:c=>c.S.eng.every(e=>e.run)&&c.SYS.start===0},
  posOn:{ctl:'nav',f:c=>!!c.SYS.nav},
  taxiOff:{ctl:'taxi',f:c=>!c.SYS.taxi},
  climbing:{ctl:'pfd',f:c=>!c.S.ground&&c.o.vs>100}
};

/* ---------- the checklist: [challenge, response, test key or null, why (optional)] ---------- */
const N=(en,no)=>T(en,no);
const CK=[
 {id:'start',t:'BEFORE START',when:T('Walk-round done, seated and strapped in, passengers briefed.','Walk-round gjort, fastspent i setet, passasjerer brifet.'),it:[
  ['DOORS AND CANOPY','CLOSED, LOCKED',null,N('Check the rear door and canopy locks with your hand, not just by eye.','Kjenn på låsene på bakdøra og canopyet, ikke bare se.')],
  ['HARNESSES','FASTENED',null],
  ['PARKING BRAKE','SET','park'],
  ['POWER LEVERS','IDLE','idle',N('The engines respond to the lever as soon as they run: idle keeps the start calm.','Motorene følger hendelen så snart de går: tomgang gir en rolig start.')],
  ['GEAR LEVER','DOWN','gear3'],
  ['AVIONICS MASTER','OFF','avioOff',N('Keeps the avionics off the bus while the starters draw current.','Holder avionikken unna strømmen mens starterne trekker mye.')],
  ['VOTERS','AUTO','votersAuto',N('AUTO lets each engine pick the healthy ECU by itself.','AUTO lar hver motor selv velge den friske ECU-en.')],
  ['ALTERNATORS','ON','altsOn'],
  ['FUEL PUMPS','OFF','pumpsOff'],
  ['FUEL SELECTORS','ON','fselsOn'],
  ['ELECTRICAL MASTER','ON','elecOn',N('The gear pump may run briefly to build pressure: it should stop by itself.','Understellspumpa kan gå en kort stund for å bygge trykk: den skal stoppe av seg selv.')],
  ['G1000','UP, ACKNOWLEDGED','g1000',N('Engine data only appears on the MFD once the start-up page is acknowledged.','Motordata vises først på MFD-en når oppstartssiden er kvittert.')]]},
 {id:'eng',t:'ENGINE START',when:T('Before start done and the propeller area clear. Left engine first, then right.','Før start ferdig og propellområdet klart. Venstre motor først, så høyre.'),it:[
  ['STROBE LIGHTS','ON','strobeOn',N('Tells everyone outside that the engines are about to start.','Viser alle ute at motorene skal startes.')],
  ['PROPELLER AREA','CLEAR',null],
  ['LEFT ENGINE MASTER','ON','engLOn'],
  ['LEFT GLOW LIGHT','OUT','glowL',N('A diesel needs the glow plugs to finish before it is cranked.','En diesel trenger at glødepluggene er ferdige før den dreies rundt.')],
  ['LEFT ENGINE','START, RUNNING','runL',N('Short starter runs only, and oil pressure up within seconds.','Bare korte startforsøk, og oljetrykket opp i løpet av sekunder.')],
  ['RIGHT ENGINE MASTER','ON','engROn'],
  ['RIGHT GLOW LIGHT','OUT','glowR'],
  ['RIGHT ENGINE','START, RUNNING','runR'],
  ['ENGINE PAGE','CHECKED',null,N('Oil pressure, temperatures and idle RPM in the normal range, no STARTER caution.','Oljetrykk, temperaturer og tomgangsturtall normalt, ingen STARTER-varsel.')]]},
 {id:'taxi0',t:'BEFORE TAXI',when:T('Both engines running and stable.','Begge motorer går stabilt.'),it:[
  ['AVIONICS MASTER','ON','avioOn'],
  ['PITOT HEAT','TESTED','pitotCycle',N('On, see the caption change, then off again on the ground.','På, se at varselet endrer seg, så av igjen på bakken.')],
  ['POSITION LIGHTS','ON','posOn'],
  ['AUTOPILOT','TESTED',null,N('Pre-flight test passed, engage, then disconnect with AP DISC.','Forhåndstesten bestått, koble inn, så ut med AP DISC.')],
  ['ELEVATOR TRIM','TAKE-OFF','trimTO'],
  ['ALTIMETERS','SET',null]]},
 {id:'taxi',t:'TAXI',when:T('Cleared to taxi, as the aircraft starts to move.','Klarert for taksing, når flyet begynner å rulle.'),it:[
  ['PARKING BRAKE','RELEASED','parkOff'],
  ['BRAKES','CHECKED',null],
  ['STEERING','CHECKED',null],
  ['FLIGHT INSTRUMENTS','CHECKED',null,N('Heading and turn indications move the right way in the turns.','Kurs og svingindikator beveger seg riktig vei i svingene.')],
  ['FUEL CROSSFEED','CHECKED, ON','xfeed',N('Crossfeed briefly, then back to ON: never take off on crossfeed.','Kort på crossfeed, så tilbake til ON: aldri ta av på crossfeed.')]]},
 {id:'bto',t:'BEFORE TAKE-OFF',when:T('At the holding point, engines warm, into wind if possible.','På holdeplassen, motorene varme, mot vinden om mulig.'),it:[
  ['PARKING BRAKE','SET','park'],
  ['DOORS AND CANOPY','CLOSED, NO DOOR CAPTION',null],
  ['CIRCUIT BREAKERS','IN','cbsIn'],
  ['ECU TEST','DONE, BOTH','ecuBoth',N('Both ECU channels run through a test; stop if a FAIL light stays on.','Begge ECU-kanalene testes; avbryt hvis et FAIL-lys blir stående.')],
  ['VOTERS','AUTO','votersAuto'],
  ['FUEL SELECTORS','ON','fselsOn'],
  ['ELEVATOR TRIM','TAKE-OFF','trimTO'],
  ['RUDDER TRIM','NEUTRAL','rudTrim0'],
  ['FLAPS','UP','flapsUp'],
  ['FLIGHT CONTROLS','FREE AND CORRECT',null],
  ['ENGINE PAGE','GREEN',null],
  ['TAKE-OFF BRIEFING','COMPLETE',null,N('Engine failure before and after rotation, and where you will go.','Motorsvikt før og etter rotasjon, og hvor du skal.')]]},
 {id:'lineup',t:'LINE-UP',when:T('Cleared to line up.','Klarert til å stille opp.'),it:[
  ['RUNWAY','CHECKED',null,N('Right runway, compass heading matches.','Riktig bane, kompasskursen stemmer.')],
  ['PARKING BRAKE','RELEASED','parkOff'],
  ['FUEL PUMPS','ON','pumpsOn',N('A back-up for the fuel supply during take-off.','En reserve for drivstofftilførselen under avgangen.')],
  ['LANDING LIGHT','ON','landOn'],
  ['STROBE LIGHTS','ON','strobeOn'],
  ['TAXI LIGHT','OFF','taxiOff'],
  ['TRANSPONDER','ALT',null]]},
 {id:'after',t:'AFTER TAKE-OFF',when:T('Positive climb, gear up, at a safe height.','Positiv stigning, understellet oppe, i trygg høyde.'),it:[
  ['GEAR','UP','gearUp'],
  ['FLAPS','UP','flapsUp'],
  ['FUEL PUMPS','OFF','pumpsOff'],
  ['LANDING LIGHT','AS REQUIRED',null],
  ['ENGINE PAGE','CHECKED',null]]},
 {id:'cruise',t:'CRUISE',when:T('Level at cruising altitude.','I planlagt marsjhøyde.'),it:[
  ['POWER','SET',null],
  ['TRIM','SET',null],
  ['FUEL','CHECKED',null,N('Quantity against the plan, and the balance between the tanks.','Mengde mot planen, og balansen mellom tankene.')],
  ['ENGINE PAGE','CHECKED',null]]},
 {id:'appr',t:'APPROACH',when:T('Before the approach or joining the circuit, briefing done.','Før innflygingen eller innkomsten til trafikkrunden, brifing gjort.'),it:[
  ['APPROACH BRIEFING','COMPLETE',null],
  ['ALTIMETERS','SET',null],
  ['HARNESSES','TIGHT',null],
  ['FUEL SELECTORS','ON','fselsOn'],
  ['FUEL PUMPS','ON','pumpsOn'],
  ['LANDING LIGHT','ON','landOn']]},
 {id:'ldg',t:'LANDING',when:T('On final, before the landing.','På finale, før landing.'),it:[
  ['GEAR','DOWN, THREE GREEN','gear3',N('Three green, no red: check it again on short final.','Tre grønne, ingen røde: sjekk igjen på kort finale.')],
  ['FLAPS','LANDING','flapsLdg'],
  ['PARKING BRAKE','RELEASED','parkOff',N('A set parking brake would lock the wheels on touchdown.','En satt parkeringsbrems låser hjulene ved landing.')],
  ['AUTOPILOT','OFF','apOff']]},
 {id:'ga',t:'GO-AROUND',when:T('As soon as the go-around is flown.','Så snart avbrutt landing er fløyet.'),it:[
  ['POWER','MAX','pwrMax'],
  ['FLAPS','APPROACH','flapsApp'],
  ['POSITIVE CLIMB','CHECKED','climbing'],
  ['GEAR','UP','gearUp'],
  ['FLAPS','UP','flapsUp'],
  ['FUEL PUMPS','OFF','pumpsOff']]},
 {id:'afterldg',t:'AFTER LANDING',when:T('Clear of the runway.','Klar av rullebanen.'),it:[
  ['FLAPS','UP','flapsUp'],
  ['FUEL PUMPS','OFF','pumpsOff'],
  ['LANDING LIGHT','OFF','landOff'],
  ['PITOT HEAT','OFF','pitotOff'],
  ['TRANSPONDER','AS REQUIRED',null]]},
 {id:'shut',t:'SHUT-DOWN',when:T('Parked on the stand.','Parkert på oppstillingsplassen.'),it:[
  ['PARKING BRAKE','SET','park'],
  ['ENGINES','COOLED',null,N('A short spell at low power lets the temperatures settle.','En kort stund på lav effekt lar temperaturene stabilisere seg.')],
  ['ELT','NOT TRANSMITTING','eltOff'],
  ['AVIONICS MASTER','OFF','avioOff'],
  ['ENGINE MASTERS','OFF','engsOff'],
  ['STROBE LIGHTS','OFF','strobeOff'],
  ['ELECTRICAL MASTER','OFF','elecOff']]}
];
/* which list opens for each start */
const START={apron:'start',takeoff:'lineup',to:'after',app:'appr',arr:'appr',hold:'appr',free:'cruise',clean:'cruise',ils:'appr',rnav:'appr',vor:'appr',steep:'cruise',stall:'cruise'};

const TX={std:T('Standard','Standard'),own:T('My own','Min egen'),
  src:T('NORDAP’s own DA42 NG normal checklist, written for practice in the sim. It follows the usual order of the type’s normal procedures, but it is not a school’s checklist and not for use in flight. Your school’s checklist takes precedence: switch to “My own” to use it.','NORDAPs egen sjekkliste for normale prosedyrer på DA42 NG, skrevet for trening i simulatoren. Den følger den vanlige rekkefølgen i typens normale prosedyrer, men er ikke en skoles sjekkliste og ikke for bruk i flyging. Skolens sjekkliste går foran: bytt til «Min egen» for å bruke den.'),
  when:T('When:','Når:'),show:T('Show me','Vis meg'),prev:T('Previous checklist','Forrige sjekkliste'),about:T('About this checklist','Om denne sjekklisten'),
  why:T('Why','Hvorfor'),whyT:T('Show why each item is there','Vis hvorfor punktene er med'),
  autoT:T('Ticks itself when the control is set','Krysses av selv når bryteren står riktig'),next:T('Next checklist','Neste sjekkliste'),done:T('completed','fullført'),
  clear:T('Clear ticks','Fjern kryss'),hint:T('Items marked ● tick themselves when the control is set; tap any item to tick it. Any order.','Punkter merket ● krysses av selv når bryteren står riktig; trykk på et punkt for å krysse av. Valgfri rekkefølge.'),
  list:T('Checklist','Sjekkliste'),prog:T('Checklists completed','Fullførte sjekklister')};

const CSS=`
.d4ck .seg{display:flex;gap:3px;margin:2px 0 8px}.d4ck .seg button{flex:1;font:600 12px var(--f-body);padding:7px 4px;border-radius:7px;border:1px solid #333a42;background:#1b2026;color:#dfe5ea;cursor:pointer}
.d4ck .seg button.on{background:#e8edf1;color:#0d1319;border-color:#e8edf1}
.d4ck .src{font-size:11px;color:#8e9aa5;line-height:1.4;margin:0 0 8px;padding:7px 9px;border-radius:8px;background:#141a1f}
.d4ck .nav{display:flex;gap:4px;margin:0 0 6px;align-items:stretch}
.d4ck .nav select{flex:1;min-width:0;font:800 12px var(--f-body);letter-spacing:.04em;padding:7px 8px;border-radius:7px;border:1px solid #333a42;background:#1b2026;color:#fff}
.d4ck .nav button{flex:0 0 32px;font:700 15px/1 var(--f-body);border-radius:7px;border:1px solid #333a42;background:#1b2026;color:#dfe5ea;cursor:pointer}
.d4ck .nav button:disabled{opacity:.35;cursor:default}.d4ck .nav .inf{flex-basis:28px;font:italic 700 13px Georgia,serif;color:#9aa7b2}.d4ck .nav [aria-expanded=true],.d4ck .nav [aria-pressed=true]{background:#e8edf1;color:#0d1319}
.d4ck .nav .why{flex:0 0 auto;padding:0 8px;font:600 11.5px var(--f-body)}
.d4ck .prog{display:flex;gap:2px;margin:0 0 8px}.d4ck .prog button{flex:1;height:5px;padding:0;border:0;border-radius:3px;background:#2a3139;cursor:pointer}
.d4ck .prog button.dn{background:#2fd17b}.d4ck .prog button.cur{background:#7fcbe8}.d4ck .prog button.cur.dn{background:#2fd17b;box-shadow:0 0 0 1.5px #7fcbe8}
.d4ck .card{border:1px solid #2a3139;border-radius:10px;background:#12171c;padding:8px 8px 9px}.d4ck .card.dn{border-color:#245a36}
.d4ck .when{font-size:11.5px;color:#9aa7b2;margin:0 2px 7px;line-height:1.35}.d4ck .when b{color:#7fcbe8;font-weight:700}
.d4ck ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:1px}
.d4ck li{display:block;padding:6px 6px;border-radius:6px;border:1px solid transparent;cursor:pointer;font:600 12.5px/1.3 var(--f-body);color:#e6ebef}
.d4ck li .ln{display:flex;align-items:baseline;gap:6px}.d4ck li .ln>i{flex:0 0 14px;height:14px;align-self:center;border-radius:4px;border:1.5px solid #4a5560;font:800 10px/11px var(--f-body);text-align:center;font-style:normal;color:#0d1319;box-sizing:border-box}
.d4ck li .c{flex:0 1 auto;min-width:0}.d4ck li .dt{flex:1 1 12px;min-width:12px;border-bottom:1.5px dotted #4a5560;transform:translateY(-3px)}
.d4ck li .r{flex:0 1 auto;font-weight:800;color:#fff;letter-spacing:.02em;text-align:right;max-width:52%}
.d4ck li .w{flex:0 0 10px;font:700 10px var(--f-body);color:#7fcbe8;text-align:center}
.d4ck li .y{display:block;margin:2px 0 0 20px;font:500 11px/1.35 var(--f-body);color:#8e9aa5}
.d4ck li.ok .ln>i{background:#3cdc6e;border-color:#3cdc6e}.d4ck li.ok .c,.d4ck li.ok .r{color:#7d8a95}.d4ck li.ok .dt{border-color:#2a3139}
.d4ck li.now{border-color:#7fcbe8;background:#162531}
.d4ck li .loc,.d4ck li .loc0{flex:0 0 22px;height:22px;align-self:center;margin:-3px -2px -3px 0}.d4ck li .loc{display:grid;place-items:center;padding:0;border:1px solid #333a42;border-radius:6px;background:#1b2026;color:#9fd8ee;cursor:pointer}
.d4ck li .loc svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}.d4ck li .loc:hover,.d4ck li .loc:focus-visible{background:#ffce40;border-color:#ffce40;color:#0d1319}
.d4ck .acts{display:flex;gap:6px;margin-top:8px;align-items:center}.d4ck .acts button{font:600 12px var(--f-body);padding:6px 10px;border-radius:7px;border:1px solid #333a42;background:#1b2026;color:#dfe5ea;cursor:pointer}
.d4ck .acts button.pri{background:#2fd17b;color:#05170c;border-color:#2fd17b;font-weight:700}.d4ck .acts .sp{flex:1}.d4ck .acts .cnt{font:700 11px var(--f-body);color:#8e9aa5}.d4ck .card.dn .cnt{color:#3cdc6e}
.d4ck .hint{font-size:11px;color:#6f7c87;margin:7px 2px 0;line-height:1.35}
@media (max-height:500px){.d4ck li{padding:4px 5px;font-size:12px}.d4ck .when{margin-bottom:4px;font-size:11px}.d4ck .seg button{padding:5px 4px}}
`;
const LOC='<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="4.6"/><path d="M8 1v3M8 12v3M1 8h3M12 8h3"/></svg>';

/* o: {box, own (element of the own-checklist panel), ownActive()->bool (the student has picked one), L(tr)->string,
       ctx()->page context, ck (DA42PROCS.CK), ctl(key)->control id, show(id,text), hl(id|null), onSrc(src)} */
function mount(o){
  const L=o.L, KEY='nordap.da42ck';
  if(!document.getElementById('d4ckcss')){ const s=document.createElement('style'); s.id='d4ckcss'; s.textContent=CSS; document.head.appendChild(s); }
  let pref={src:o.ownActive&&o.ownActive()?'own':'std',why:0}; try{ pref=Object.assign(pref,JSON.parse(localStorage.getItem(KEY))||{}); }catch(e){}
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(pref)); }catch(e){} };
  const st={sec:0,ticks:{},acc:0,memo:{},inf:false,lastHl:undefined};
  const root=document.createElement('div'); root.className='d4ck'; o.box.appendChild(root);
  root.innerHTML='<div class="seg" role="group"><button type="button" data-src="std"></button><button type="button" data-src="own"></button></div><div class="stdw"></div>';
  const stdW=root.querySelector('.stdw');
  const kk=(s,i)=>s+':'+i;
  const test=key=>X[key]||(o.ck&&o.ck[key])||null;
  const ctlOf=x=>{ const t=x&&x[2]&&test(x[2]); if(!t) return null; return X[x[2]]?X[x[2]].ctl:(o.ctl?o.ctl(x[2]):t.ctl)||null; };
  const ok=key=>{ const t=test(key); if(!t) return false; try{ return !!t.f(o.ctx(),st.memo[key]||(st.memo[key]={})); }catch(e){ return false; } };
  const cur=()=>{ const s=CK[st.sec]; return s?s.it.findIndex((x,i)=>!st.ticks[kk(st.sec,i)]):-1; };
  const showIdx=()=>{ const s=CK[st.sec]; if(!s) return -1; const c=cur(); if(c>=0&&ctlOf(s.it[c])) return c; return s.it.findIndex((x,i)=>!st.ticks[kk(st.sec,i)]&&ctlOf(x)); };
  const secDone=si=>CK[si].it.every((x,i)=>st.ticks[kk(si,i)]);
  function hl(){ if(!o.hl||pref.src!=='std') return; const s=CK[st.sec], c=cur(); const id=c>=0?ctlOf(s.it[c]):null; if(id!==st.lastHl){ st.lastHl=id; o.hl(id); } }
  function say(x){ const c=ctlOf(x); if(c&&o.show) o.show(c,x[0]+' — '+x[1]); }
  function draw(){
    root.querySelectorAll('.seg button').forEach(b=>{ b.textContent=L(TX[b.dataset.src]); b.classList.toggle('on',b.dataset.src===pref.src); b.setAttribute('aria-pressed',b.dataset.src===pref.src); });
    stdW.hidden=pref.src!=='std'; if(o.own) o.own.hidden=pref.src!=='own';
    if(pref.src!=='std'){ st.lastHl=undefined; return; }
    const s=CK[st.sec], ci=cur(), dn=secDone(st.sec), nx=CK[st.sec+1], pv=CK[st.sec-1];
    const canShow=showIdx()>=0, nOk=s.it.filter((x,i)=>st.ticks[kk(st.sec,i)]).length;
    stdW.innerHTML=`<div class="nav"><button type="button" class="ar" data-mv="-1" aria-label="${esc(L(TX.prev))}"${pv?'':' disabled'}>‹</button>
<select data-secsel aria-label="${esc(L(TX.list))}">${CK.map((c,i)=>`<option value="${i}"${i===st.sec?' selected':''}>${secDone(i)?'✓ ':''}${esc(c.t)}</option>`).join('')}</select>
<button type="button" class="ar" data-mv="1" aria-label="${esc(L(TX.next))}"${nx?'':' disabled'}>›</button><button type="button" class="why" data-why aria-pressed="${!!pref.why}" title="${esc(L(TX.whyT))}">${esc(L(TX.why))}</button><button type="button" class="inf" data-inf aria-expanded="${!!st.inf}" aria-label="${esc(L(TX.about))}">i</button></div>
<div class="prog" role="group" aria-label="${esc(L(TX.prog))}">${CK.map((c,i)=>`<button type="button" data-go="${i}" class="${secDone(i)?'dn':''}${i===st.sec?' cur':''}" title="${esc(c.t)}" aria-label="${esc(c.t)}${secDone(i)?' ✓':''}"></button>`).join('')}</div>
${st.inf?`<p class="src">${esc(L(TX.src))}</p>`:''}
<div class="card${dn?' dn':''}"><p class="when"><b>${esc(L(TX.when))}</b> ${esc(L(s.when))}</p>
<ul>${s.it.map((x,i)=>{ const d=st.ticks[kk(st.sec,i)], c=ctlOf(x); return `<li data-i="${i}" class="${d?'ok':''}${i===ci?' now':''}"><span class="ln"><i>${d?'✓':''}</i><span class="c">${esc(x[0])}</span><span class="dt"></span><span class="r">${esc(x[1])}</span><span class="w" title="${x[2]?esc(L(TX.autoT)):''}">${x[2]?'●':''}</span>${c?`<button type="button" class="loc" data-showi="${i}" title="${esc(L(TX.show))}: ${esc(x[0])}" aria-label="${esc(L(TX.show))}: ${esc(x[0])}">${LOC}</button>`:'<span class="loc0"></span>'}</span>${pref.why&&x[3]?`<span class="y">${esc(L(x[3]))}</span>`:''}</li>`; }).join('')}</ul>
<div class="acts"><span class="cnt">${dn?'✓ '+esc(s.t)+' '+esc(L(TX.done)):nOk+' / '+s.it.length}</span><span class="sp"></span>${canShow?`<button type="button" data-show>${esc(L(TX.show))}</button>`:''}${dn&&nx?`<button type="button" class="pri" data-next>${esc(nx.t)} ›</button>`:`<button type="button" data-clr aria-label="${esc(L(TX.clear))}" title="${esc(L(TX.clear))}">↺</button>`}</div></div>
<p class="hint">${esc(L(TX.hint))}</p>`;
    hl();
  }
  function go(n){ if(CK[n]&&n!==st.sec){ st.sec=n; draw(); } }
  root.addEventListener('click',e=>{ const t=e.target;
    const sb=t.closest('[data-src]'); if(sb){ pref.src=sb.dataset.src; save(); if(o.onSrc) o.onSrc(pref.src); draw(); return; }
    const mv=t.closest('[data-mv]'); if(mv){ go(st.sec+(+mv.dataset.mv)); return; }
    const g=t.closest('[data-go]'); if(g){ go(+g.dataset.go); return; }
    if(t.closest('[data-inf]')){ st.inf=!st.inf; draw(); return; }
    if(t.closest('[data-why]')){ pref.why=pref.why?0:1; save(); draw(); return; }
    const si=t.closest('[data-showi]'); if(si){ say(CK[st.sec].it[+si.dataset.showi]); return; }
    const li=t.closest('li[data-i]'); if(li&&stdW.contains(li)){ const k=kk(st.sec,+li.dataset.i); if(st.ticks[k]) delete st.ticks[k]; else st.ticks[k]=1; draw(); return; }
    if(t.closest('[data-show]')){ const i=showIdx(); if(i>=0) say(CK[st.sec].it[i]); return; }
    if(t.closest('[data-clr]')){ CK[st.sec].it.forEach((x,i)=>delete st.ticks[kk(st.sec,i)]); st.memo={}; draw(); return; }
    if(t.closest('[data-next]')){ go(st.sec+1); } });
  root.addEventListener('change',e=>{ if(e.target.matches('[data-secsel]')) go(+e.target.value); });
  const api={
    get src(){ return pref.src; },
    tick(dt){ if(pref.src!=='std') return; st.acc+=dt; if(st.acc<0.25) return; st.acc=0;
      const s=CK[st.sec]; let ch=false; s.it.forEach((x,i)=>{ const k=kk(st.sec,i); if(st.ticks[k]||!x[2]) return; if(ok(x[2])){ st.ticks[k]=1; ch=true; } });
      if(ch) draw(); },
    open(id){ const i=CK.findIndex(c=>c.id===id); if(i>=0) go(i); },
    /* a new start: clear every tick and open the list that fits it */
    reset(kind){ st.ticks={}; st.memo={}; const i=CK.findIndex(c=>c.id===(START[kind]||'start')); st.sec=i<0?0:i; st.lastHl=undefined; draw(); },
    useOwn(){ if(pref.src!=='own'){ pref.src='own'; save(); if(o.onSrc) o.onSrc('own'); draw(); } },
    render:draw
  };
  draw();
  return api;
}
const API={mount,CK,X,START};
if(typeof module!=='undefined'&&module.exports) module.exports=API;
G.DA42CK=API;
})(typeof window!=='undefined'?window:globalThis);
