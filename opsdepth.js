/* NORDAP – opsdepth.js: Deep dive and Instructor content for the Operational procedures labs
   ops-alternates and ops-special (EASA 070/071). Read by depthkit.js. Every string EN/NO. */
(function(){
'use strict';
const T=(en,no)=>({en,no});
const QUIZ={h:T('Close with the quiz','Avslutt med quizen'),min:3,say:T('Run the quiz together: let the class vote before you reveal each answer.','Ta quizen sammen: la klassen stemme før du viser svaret.'),go:[],to:'#quiz',gol:T('Go to the quiz','Gå til quizen')};
const TRY={h:T('Try it together','Prøv sammen'),min:6,say:T('Do the tasks on the board; one student drives the model.','Gjør oppgavene på tavla; én elev styrer modellen.'),go:[],to:'#try',gol:T('Go to Try it','Gå til Prøv selv')};
const NEED=T('projector, the lab open','projektor, labben åpen'), LVL=T('ATPL','ATPL');
const S=n=>['#acTr [data-s="'+n+'"]'];
window.DEPTHDATA=Object.assign(window.DEPTHDATA||{},{

'ops-alternates':{model:'#acVp',
 deep:{lo:[['071',T('Operational procedures: alternates, planning minima, fuel, approach ban','Operative prosedyrer: alternativer, planleggingsminima, drivstoff, innflygingsforbud')],['EU Air Ops',T('CAT.OP.MPA','CAT.OP.MPA')]],
  f:[
   {h:T('Take-off alternate','Avgangsalternativ'),eq:T('twin: within 1 h at OEI cruise speed (still air) · 3+ engines: 2 h','tomotors: innen 1 t med OEI-marsjfart (stille luft) · 3+ motorer: 2 t'),d:T('Needed when you could not return to the departure aerodrome, for weather or performance.','Kreves når du ikke kan returnere til avgangsplassen, på grunn av vær eller ytelse.')},
   {h:T('Destination alternate','Destinasjonsalternativ'),eq:T('weather ≥ planning minima from ETA − 1 h to ETA + 1 h','vær ≥ planleggingsminima fra ETA − 1 t til ETA + 1 t'),d:T('Planning minima are higher than landing minima, to leave a margin for a worse forecast.','Planleggingsminima er høyere enn landingsminima, for å gi margin mot dårligere prognose.')},
   {h:T('The fuel to carry','Drivstoffet du må ha'),eq:T('taxi + trip + contingency + alternate + final reserve + additional + extra','taxi + tur + kontingens + alternativ + endelig reserve + tillegg + ekstra'),d:T('Final reserve 30 min (turbine) at 1500 ft above the aerodrome.','Endelig reserve 30 min (turbin) i 1500 ft over flyplassen.')},
   {h:T('Approach ban','Innflygingsforbud'),eq:T('below minimum RVR/VIS: do not continue below 1000 ft AAL or into the final approach segment','under minimum RVR/sikt: ikke fortsett under 1000 ft over flyplassen eller inn i sluttinnflygingen'),d:T('If the RVR drops after that point, you may continue to DA/MDA.','Hvis RVR faller etter det punktet, kan du fortsette til DA/MDA.')}],
  trap:[
   [T('A twin’s take-off alternate may be 2 h away.','Avgangsalternativet for et tomotors kan være 2 t unna.'),T('<b>1 h</b> at OEI cruise speed.','<b>1 t</b> med OEI-marsjfart.')],
   [T('Alternate weather must only be good at ETA.','Været på alternativet må bare være godt ved ETA.'),T('From <b>ETA − 1 h to ETA + 1 h</b>.','Fra <b>ETA − 1 t til ETA + 1 t</b>.')],
   [T('Planning minima equal landing minima.','Planleggingsminima er lik landingsminima.'),T('They are <b>higher</b>.','De er <b>høyere</b>.')],
   [T('The approach ban stops you starting any approach.','Innflygingsforbudet stopper deg fra å starte en innflyging.'),T('It stops you continuing past 1000 ft AAL / the FAF with the RVR below minimum.','Det stopper deg fra å fortsette forbi 1000 ft over flyplassen / FAF med RVR under minimum.')]]},
 teach:{h:T('Alternates, minima and the approach ban','Alternativer, minima og innflygingsforbudet'),lvl:LVL,need:NEED,
  obj:T('decide when a take-off and destination alternate are needed, apply planning minima, and use the approach ban correctly.','avgjøre når avgangs- og destinasjonsalternativ trengs, bruke planleggingsminima, og bruke innflygingsforbudet riktig.'),
  flow:[
   {h:T('Hook: fog at departure','Åpning: tåke på avgangsplassen'),min:4,ask:T('You can take off, but not come back. What do you need?','Du kan ta av, men ikke komme tilbake. Hva trenger du?'),go:S(0)},
   {h:T('Take-off alternate','Avgangsalternativ'),min:8,go:S(0)},
   {h:T('Destination alternate and planning minima','Destinasjonsalternativ og planleggingsminima'),min:10,go:S(1)},
   {h:T('The fuel you must carry','Drivstoffet du må ha'),min:7,go:S(2)},
   {h:T('The approach ban','Innflygingsforbudet'),min:8,ask:T('RVR falls below minimum at 800 ft AAL: continue?','RVR faller under minimum ved 800 ft over flyplassen: fortsette?'),go:S(3)},
   TRY,QUIZ],
  myth:[
   [T('If the destination is CAVOK, no alternate is needed.','Er destinasjonen CAVOK, trengs ikke alternativ.'),T('Only when all the specific conditions for no alternate are met.','Bare når alle de spesifikke vilkårene for å slippe alternativ er oppfylt.')],
   [T('The approach ban is about the cloud base.','Innflygingsforbudet handler om skybasen.'),T('It is about reported RVR or visibility.','Det handler om rapportert RVR eller sikt.')]],
  q:[
   [T('Time window for alternate weather?','Tidsvindu for været på alternativet?'),T('ETA − 1 h to ETA + 1 h.','ETA − 1 t til ETA + 1 t.')],
   [T('Where is the approach-ban point?','Hvor er punktet for innflygingsforbud?'),T('1000 ft above the aerodrome or the final approach segment.','1000 ft over flyplassen eller sluttinnflygingen.')]]}},

'ops-special':{model:'#acVp',
 deep:{lo:[['071',T('Special procedures: wind shear, EDTO, dangerous goods, smoke and fire, decompression','Spesielle prosedyrer: vindskjær, EDTO, farlig gods, røyk og brann, dekompresjon')]],
  f:[
   {h:T('Wind shear','Vindskjær'),eq:T('signs: ±15 kt IAS · ±500 ft/min · ±5° pitch · ±1 dot GS','tegn: ±15 kt IAS · ±500 ft/min · ±5° pitch · ±1 prikk GS'),d:T('Escape: TOGA, pitch for the escape (follow the FD/SRS or PLI), no configuration changes until clear. Before V1: reject.','Unnamanøver: TOGA, pitch for unnamanøveren (følg FD/SRS eller PLI), ingen konfigurasjonsendring før du er klar. Før V1: avbryt.')},
   {h:T('EDTO (ETOPS)','EDTO (ETOPS)'),eq:T('twins beyond 60 min (OEI, still air) from an adequate aerodrome need approval','tomotors mer enn 60 min (OEI, stille luft) fra en egnet flyplass krever godkjenning'),d:T('Approved times such as 120 or 180 min; en route alternates must meet EDTO weather minima.','Godkjente tider som 120 eller 180 min; underveisalternativer må oppfylle EDTO-værminima.')},
   {h:T('Dangerous goods','Farlig gods'),eq:T('9 classes · ICAO Technical Instructions · NOTOC to the commander','9 klasser · ICAO Technical Instructions · NOTOC til fartøysjefen'),d:T('Lithium batteries are the classic cabin risk.','Litiumbatterier er den klassiske risikoen i kabinen.')},
   {h:T('Smoke and fire','Røyk og brann'),eq:T('masks 100 % / EMERG · smoke removal · land as soon as possible','masker 100 % / EMERG · røykfjerning · land så snart som mulig'),d:T('Lithium battery fire: extinguish, then cool with water or another non-alcoholic liquid.','Brann i litiumbatteri: slukk, avkjøl så med vann eller annen alkoholfri væske.')}],
  trap:[
   [T('Wind shear: take power off when the speed rises.','Vindskjær: ta av gass når farten øker.'),T('Expect the loss that follows: do <b>not</b>.','Vent tapet som følger: <b>ikke</b> gjør det.')],
   [T('In the escape, retract flaps to reduce drag.','I unnamanøveren, ta inn klaffene for å redusere motstanden.'),T('<b>No configuration changes</b> until clear.','<b>Ingen konfigurasjonsendring</b> før du er klar.')],
   [T('EDTO applies to every aircraft.','EDTO gjelder alle fly.'),T('To twins (in CAT) beyond the threshold time.','Til tomotors (i CAT) utover terskeltiden.')],
   [T('Halon alone deals with a lithium battery fire.','Halon alene håndterer en brann i litiumbatteri.'),T('Then <b>cool</b> it with liquid.','Så må det <b>avkjøles</b> med væske.')],
   [T('The NOTOC goes to the passengers.','NOTOC gis til passasjerene.'),T('To the <b>commander</b>.','Til <b>fartøysjefen</b>.')]]},
 teach:{h:T('When things go wrong: special procedures','Når noe går galt: spesielle prosedyrer'),lvl:LVL,need:NEED,
  obj:T('recognise wind shear and fly the escape, explain EDTO, handle dangerous goods, and run the smoke, fire and decompression drills.','kjenne igjen vindskjær og fly unnamanøveren, forklare EDTO, håndtere farlig gods, og kjøre drillene for røyk, brann og dekompresjon.'),
  flow:[
   {h:T('Hook: +20 kt on short final','Åpning: +20 kt på kort finale'),min:4,ask:T('What comes next, and what do you do?','Hva kommer så, og hva gjør du?'),go:S(0)},
   {h:T('Wind shear','Vindskjær'),min:10,go:S(0)},
   {h:T('EDTO','EDTO'),min:8,go:S(1)},
   {h:T('Dangerous goods','Farlig gods'),min:7,go:S(2)},
   {h:T('Smoke, fire and decompression','Røyk, brann og dekompresjon'),min:8,go:S(3)},
   TRY,QUIZ],
  myth:[
   [T('Wind shear is rare in Norway.','Vindskjær er sjelden i Norge.'),T('Terrain-induced shear and gusts are common at many Norwegian airports.','Terrengindusert skjær og vindkast er vanlig på mange norske flyplasser.')],
   [T('A phone in the seat is harmless.','En telefon i setet er ufarlig.'),T('A crushed lithium battery can start a fire: retrieve it with the crew.','Et klemt litiumbatteri kan starte brann: hent det sammen med besetningen.')]],
  q:[
   [T('Wind shear escape: three key actions?','Unnamanøver ved vindskjær: tre hovedhandlinger?'),T('TOGA, pitch for the escape, no configuration change.','TOGA, pitch for unnamanøveren, ingen konfigurasjonsendring.')],
   [T('EDTO threshold for twins?','EDTO-terskel for tomotors?'),T('60 min at OEI speed in still air.','60 min med OEI-fart i stille luft.')],
   [T('How many DG classes?','Hvor mange klasser farlig gods?'),T('Nine.','Ni.')]]}}
});
})();
