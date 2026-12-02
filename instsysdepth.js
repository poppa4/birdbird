/* NORDAP – instsysdepth.js: Deep dive and Instructor content for Instrumentation (EASA 022) and
   Aircraft systems (EASA 021) labs. Read by depthkit.js. Every string EN/NO. */
(function(){
'use strict';
const T=(en,no)=>({en,no});
const QUIZ={h:T('Close with the quiz','Avslutt med quizen'),min:3,say:T('Run the quiz together: let the class vote before you reveal each answer.','Ta quizen sammen: la klassen stemme før du viser svaret.'),go:[],to:'#quiz',gol:T('Go to the quiz','Gå til quizen')};
const NEED=T('projector, the lab open','projektor, labben åpen'), LVL=T('PPL → ATPL','PPL → ATPL');
const S=n=>['#acTr [data-s="'+n+'"]'];
const C=(c,n)=>['#acTabs [data-c="'+c+'"]','#acTr [data-s="'+n+'"]'];
window.DEPTHDATA=Object.assign(window.DEPTHDATA||{},{

/* =============================== AIR DATA =============================== */
airdata:{model:'#acVp',
 deep:{lo:[['022',T('Air data: pitot-static, altimeter, ASI, Mach meter, VSI, ADC','Luftdata: pitot-statisk, høydemåler, fartsmåler, machmeter, variometer, ADC')]],
  f:[
   {h:T('Pitot and static','Pitot og statisk'),eq:'q = p<sub>t</sub> − p<sub>s</sub> = ½ ρ V²',d:T('The ASI measures dynamic pressure q, the altimeter static pressure, the VSI the rate of change of static pressure.','Fartsmåleren måler dynamisk trykk q, høydemåleren statisk trykk, variometeret endringen i statisk trykk.')},
   {h:T('Altimeter settings','Høydemålerinnstillinger'),eq:T('QNH → altitude · QFE → height · 1013.25 → flight level · ≈ 27 ft/hPa','QNH → høyde over havet · QFE → høyde over plassen · 1013,25 → flygenivå · ≈ 27 ft/hPa'),d:T('Wrong setting by 10 hPa: ≈ 270 ft error. Set too high, you are lower than indicated.','Feil innstilling med 10 hPa: ≈ 270 ft feil. For høyt innstilt, og du er lavere enn vist.')},
   {h:T('Temperature error','Temperaturfeil'),eq:T('≈ 4 % of height above the station per 10 °C off ISA','≈ 4 % av høyden over stasjonen per 10 °C fra ISA'),d:T('Cold: lower than indicated. Add the cold-temperature correction to procedure altitudes.','Kaldt: lavere enn vist. Legg til kuldekorreksjon på prosedyrehøyder.')},
   {h:'IAS → CAS → EAS → TAS',eq:T('TAS ≈ CAS + 2 % per 1000 ft','TAS ≈ CAS + 2 % per 1000 ft'),d:T('Position/instrument error → CAS; compressibility → EAS (matters fast and high); density → TAS.','Posisjons-/instrumentfeil → CAS; kompressibilitet → EAS (viktig fort og høyt); tetthet → TAS.')},
   {h:T('Mach meter','Machmeter'),eq:T('M from (p<sub>t</sub> − p<sub>s</sub>) / p<sub>s</sub> · no temperature needed','M fra (p<sub>t</sub> − p<sub>s</sub>) / p<sub>s</sub> · ingen temperatur trengs'),d:T('Constant CAS climb: Mach rises. Constant Mach in the troposphere: TAS falls as the air cools; above the tropopause it stays.','Stigning med konstant CAS: Mach øker. Konstant Mach i troposfæren: TAS synker når luften blir kaldere; over tropopausen er den konstant.')},
   {h:T('VSI','Variometer'),eq:T('metered leak · lag ≈ 6–9 s · IVSI removes it','kalibrert lekkasje · forsinkelse ≈ 6–9 s · IVSI fjerner den'),d:T('The instantaneous VSI adds an accelerometer.','Det momentane variometeret har et akselerometer.')},
   {h:T('Blockages','Blokkeringer'),eq:T('Static blocked: ALT frozen, VSI 0, ASI low in climb · Pitot + drain blocked: ASI acts as an altimeter','Statisk blokkert: høydemåler fryser, VSI 0, fartsmåler lav i stigning · Pitot + drenering blokkert: fartsmåleren oppfører seg som en høydemåler'),d:T('Pitot blocked with drain open: ASI falls to zero. Cabin alternate static: altimeter and ASI read high.','Pitot blokkert med åpen drenering: fartsmåleren faller til null. Alternativ statisk i kabinen: høydemåler og fartsmåler viser for høyt.')}],
  trap:[
   [T('Static blocked, climbing: the ASI over-reads.','Statisk blokkert i stigning: fartsmåleren viser for høyt.'),T('It <b>under-reads</b>.','Den viser <b>for lavt</b>.')],
   [T('Pitot and drain blocked: the ASI freezes.','Pitot og drenering blokkert: fartsmåleren fryser.'),T('It acts as an <b>altimeter</b>: rises as you climb.','Den oppfører seg som en <b>høydemåler</b>: stiger når du stiger.')],
   [T('The Mach meter needs temperature.','Machmeteret trenger temperatur.'),T('No: pressure ratio only.','Nei: bare trykkforholdet.')],
   [T('Climbing at constant Mach in the troposphere, TAS rises.','I stigning med konstant Mach i troposfæren øker TAS.'),T('It <b>falls</b> (colder air, lower speed of sound).','Den <b>synker</b> (kaldere luft, lavere lydfart).')],
   [T('Cabin alternate static makes the altimeter read low.','Alternativ statisk i kabinen gir for lav høydemåler.'),T('It reads <b>high</b>: cabin pressure is lower.','Den viser <b>for høyt</b>: kabintrykket er lavere.')],
   [T('QFE gives altitude above sea level.','QFE gir høyde over havet.'),T('Height above the aerodrome.','Høyde over flyplassen.')]]},
 teach:{h:T('What the air tells the instruments','Hva luften forteller instrumentene'),lvl:LVL,need:NEED,
  obj:T('explain how pitot and static pressure drive the ASI, altimeter and VSI, convert IAS to TAS and Mach, and diagnose a blocked pitot or static.','forklare hvordan pitot- og statisk trykk driver fartsmåler, høydemåler og variometer, regne IAS om til TAS og Mach, og finne en blokkert pitot eller statisk.'),
  flow:[
   {h:T('Hook: the ASI climbs with you','Åpning: fartsmåleren stiger med deg'),min:4,ask:T('The speed rises as you climb at constant power. What is blocked?','Farten øker når du stiger med fast effekt. Hva er blokkert?'),go:['#vtabs [data-v="blk"]'],to:'#explore'},
   {h:T('Pitot and static pressure','Pitot- og statisk trykk'),min:5,go:S(0)},
   {h:T('The altimeter and its setting','Høydemåleren og innstillingen'),min:6,ask:T('QNH 1003, 1013 still set: which way is the error?','QNH 1003, 1013 står inne: hvilken vei er feilen?'),go:['#vtabs [data-v="set"]','#pre [data-s="3"]'],to:'#explore'},
   {h:T('Temperature error','Temperaturfeil'),min:5,go:S(2)},
   {h:T('From IAS to TAS','Fra IAS til TAS'),min:6,go:['#vtabs [data-v="spd"]'],to:'#explore'},
   {h:T('Mach and temperature','Mach og temperatur'),min:5,go:S(4)},
   {h:T('The VSI','Variometeret'),min:4,go:S(5)},
   {h:T('Blocked pitot or static','Blokkert pitot eller statisk'),min:7,go:['#vtabs [data-v="blk"]'],to:'#explore'},
   QUIZ],
  myth:[
   [T('The ASI measures speed.','Fartsmåleren måler fart.'),T('It measures dynamic pressure; TAS needs density too.','Den måler dynamisk trykk; TAS krever tetthet i tillegg.')],
   [T('The altimeter measures height.','Høydemåleren måler høyde.'),T('It measures pressure and assumes ISA.','Den måler trykk og antar ISA.')],
   [T('A frozen altimeter means you are level.','En fastfrosset høydemåler betyr at du er plan.'),T('Check the VSI and the other altimeter: it may be a blocked static.','Sjekk variometeret og den andre høydemåleren: det kan være blokkert statisk.')]],
  q:[
   [T('Static blocked, descending: ASI?','Statisk blokkert, nedstigning: fartsmåler?'),T('Over-reads.','Viser for høyt.')],
   [T('CAS 160 kt at 6000 ft: TAS?','CAS 160 kt i 6000 ft: TAS?'),T('≈ 179 kt.','≈ 179 kt.')],
   [T('What does the Mach meter measure?','Hva måler machmeteret?'),T('The ratio (p<sub>t</sub> − p<sub>s</sub>) / p<sub>s</sub>.','Forholdet (p<sub>t</sub> − p<sub>s</sub>) / p<sub>s</sub>.')],
   [T('Why does the VSI lag?','Hvorfor henger variometeret etter?'),T('Its metered leak takes a few seconds to equalise.','Den kalibrerte lekkasjen bruker noen sekunder på å utjevne.')]]}},

/* =============================== GYROS AND INERTIAL =============================== */
gyros:{model:'#acVp',
 deep:{lo:[['022',T('Gyroscopic instruments, flux valve, AHRS','Gyroinstrumenter, fluxventil, AHRS')],['022',T('Inertial navigation and reference systems','Treghetsnavigasjon og -referanse')]],
  f:[
   {h:T('Rigidity and precession','Stivhet og presesjon'),eq:T('rigidity ∝ I·ω · precession 90° on in the direction of spin','stivhet ∝ I·ω · presesjon 90° videre i rotasjonsretningen'),d:T('A heavy, fast rotor holds its direction; a force on it shows up 90° later.','En tung, rask rotor holder retningen; en kraft på den viser seg 90° senere.')},
   {h:T('Three gyro instruments','Tre gyroinstrumenter'),eq:T('AI: vertical spin axis · DI: horizontal spin axis · turn: rate gyro','AI: vertikal spinnakse · DI: horisontal spinnakse · sving: rategyro'),d:T('The turn coordinator is canted about 30° so it senses both roll and yaw.','Svingkoordinatoren er vippet rundt 30° så den kjenner både rull og giring.')},
   {h:T('Apparent drift','Tilsynelatende drift'),eq:T('earth rate = 15°/h × sin lat','jordrotasjon = 15°/t × sin bredde'),d:T('The DI drifts with the Earth’s rotation: none at the equator, 15°/h at the pole. Realign with the compass every 15 min.','DI-en driver med jordrotasjonen: ingen ved ekvator, 15°/t ved polen. Juster mot kompasset hvert 15. minutt.'),ex:T('60° N: ≈ 13°/h.','60° N: ≈ 13°/t.')},
   {h:T('Slaved compass','Slavet kompass'),eq:T('flux valve senses the field · gyro smooths it','fluxventilen måler feltet · gyroen glatter det'),d:T('No turning or acceleration errors and no drift: the best of both.','Ingen sving- eller akselerasjonsfeil og ingen drift: det beste av begge.')},
   {h:'AHRS',eq:T('MEMS rate sensors + accelerometers + magnetometer','MEMS-ratesensorer + akselerometre + magnetometer'),d:T('Solid state, aligns quickly, aids itself with gravity and the magnetic field.','Uten bevegelige deler, justerer raskt, hjelper seg selv med tyngdekraft og magnetfelt.')},
   {h:T('Inertial navigation','Treghetsnavigasjon'),eq:T('acceleration → ∫ → velocity → ∫ → position','akselerasjon → ∫ → fart → ∫ → posisjon'),d:T('Errors grow with time (IRS ≈ 1–2 nm/h). Alignment by gyrocompassing finds true north and latitude; it is slow at high latitude and impossible near the poles. Ring laser gyros use the Sagnac effect, with dither against lock-in.','Feilene vokser med tiden (IRS ≈ 1–2 nm/t). Oppretting ved gyrokompassering finner rettvisende nord og breddegrad; den er treg på høye bredder og umulig nær polene. Ringlasergyroer bruker Sagnac-effekten, med dither mot lock-in.')}],
  trap:[
   [T('Precession acts where the force is applied.','Presesjon virker der kraften settes på.'),T('<b>90° later</b> in the direction of rotation.','<b>90° senere</b> i rotasjonsretningen.')],
   [T('Apparent drift is greatest at the equator.','Tilsynelatende drift er størst ved ekvator.'),T('<b>Zero</b> there, 15°/h at the poles.','<b>Null</b> der, 15°/t ved polene.')],
   [T('A ring laser gyro spins.','En ringlasergyro spinner.'),T('No rotor: it uses the <b>Sagnac effect</b>.','Ingen rotor: den bruker <b>Sagnac-effekten</b>.')],
   [T('INS errors stay constant.','INS-feil holder seg konstante.'),T('They <b>grow</b> with time.','De <b>vokser</b> med tiden.')],
   [T('An IRS aligns anywhere.','En IRS kan rettes opp hvor som helst.'),T('Not near the poles; slower at high latitude.','Ikke nær polene; tregere på høye bredder.')],
   [T('A slaved compass has turning errors.','Et slavet kompass har svingfeil.'),T('No: the gyro removes them.','Nei: gyroen fjerner dem.')],
   [T('Higher rotor speed means more precession.','Høyere rotorfart gir mer presesjon.'),T('<b>Less</b>: more rigidity.','<b>Mindre</b>: mer stivhet.')]]},
 teach:{h:T('Gyros and inertial: knowing which way is up','Gyroer og treghet: å vite hvilken vei som er opp'),lvl:LVL,need:NEED,
  obj:T('explain rigidity and precession, the errors of each gyro instrument, and how AHRS and IRS find attitude, heading and position.','forklare stivhet og presesjon, feilene i hvert gyroinstrument, og hvordan AHRS og IRS finner flystilling, kurs og posisjon.'),
  flow:[
   {h:T('Hook: the compass swings in the turn','Åpning: kompasset svinger i svingen'),min:4,ask:T('Why do we need a gyro at all?','Hvorfor trenger vi en gyro i det hele tatt?'),go:['#vtabs [data-v="cmp"]','#pre [data-s="1"]'],to:'#explore'},
   {h:T('Rigidity and precession','Stivhet og presesjon'),min:6,go:C(0,0)},
   {h:T('The attitude indicator','Horisonten'),min:5,go:C(0,1)},
   {h:T('Heading indicator and drift','Kursgyro og drift'),min:6,ask:T('Drift at 60° N per hour?','Drift ved 60° N per time?'),go:C(0,2)},
   {h:T('Turn coordinator and ball','Svingkoordinator og kule'),min:4,go:C(0,3)},
   {h:T('Flux valve and AHRS','Fluxventil og AHRS'),min:5,go:C(0,5)},
   {h:T('Inertial: accelerometers and integration','Treghet: akselerometre og integrasjon'),min:6,go:C(1,0)},
   {h:T('Alignment and drift','Oppretting og drift'),min:6,go:C(1,2)},
   QUIZ],
  myth:[
   [T('Gyros are perfect.','Gyroer er perfekte.'),T('They drift; that is why we slave and realign them.','De driver; derfor slaver og justerer vi dem.')],
   [T('The IRS knows where it is from GPS.','IRS vet hvor den er fra GPS.'),T('A pure IRS uses only its own sensors; hybrid systems blend in GNSS.','En ren IRS bruker bare egne sensorer; hybride systemer blander inn GNSS.')],
   [T('You can taxi during IRS alignment.','Du kan taxe under IRS-oppretting.'),T('Do not move the aircraft until it is aligned.','Ikke flytt flyet før den er rettet opp.')]],
  q:[
   [T('Apparent drift at the equator?','Tilsynelatende drift ved ekvator?'),T('Zero.','Null.')],
   [T('Why is the turn coordinator canted?','Hvorfor er svingkoordinatoren vippet?'),T('To sense roll as well as yaw.','For å kjenne rull i tillegg til giring.')],
   [T('What limits IRS accuracy over a long flight?','Hva begrenser IRS-nøyaktigheten på en lang tur?'),T('Errors that grow with time (≈ 1–2 nm/h).','Feil som vokser med tiden (≈ 1–2 nm/t).')],
   [T('Why can’t an IRS align at the pole?','Hvorfor kan ikke en IRS rettes opp ved polen?'),T('The horizontal earth-rate component it uses to find north is zero.','Den horisontale komponenten av jordrotasjonen den bruker for å finne nord er null.')]]}},

/* =============================== AUTOFLIGHT AND ALERTING =============================== */
autoflight:{model:'#acVp',
 deep:{lo:[['022',T('Automatic flight control, flight director, autothrust','Automatisk flygekontroll, flight director, autothrust')],['022',T('Envelope protection, FMS, electronic displays','Konvolutbeskyttelse, FMS, elektroniske skjermer')],['022',T('Alerting and proximity systems: stall warning, TAWS, ACAS','Varsling og nærhet: stallvarsel, TAWS, ACAS')]],
  f:[
   {h:T('A feedback loop','En tilbakekoblingssløyfe'),eq:T('sensor → computer → servo → surface → aircraft → sensor','sensor → datamaskin → servo → ror → fly → sensor'),d:T('Inner loop holds attitude; outer loop holds the path (heading, altitude, LOC, GS).','Indre sløyfe holder flystillingen; ytre sløyfe holder banen (kurs, høyde, LOC, GS).')},
   {h:T('The FMA','FMA'),eq:T('armed (blue) · active (green) · read it aloud','klar (blå) · aktiv (grønn) · les den høyt'),d:T('It is the only place that tells you what the automation will actually do.','Det er det eneste stedet som forteller hva automatikken faktisk kommer til å gjøre.')},
   {h:T('Autothrust','Autothrust'),eq:T('SPEED/MACH: thrust holds speed · CLB/IDLE: elevator holds speed','SPEED/MACH: skyvekraften holder farten · CLB/IDLE: høyderoret holder farten'),d:T('In V/S the rate has priority: the speed can decay if thrust is not enough.','I V/S har synkehastigheten prioritet: farten kan falle hvis skyvekraften ikke strekker til.')},
   {h:T('Envelope protection','Konvolutbeskyttelse'),eq:T('α-prot · α-floor → TOGA · bank ≤ 67° · +2.5/−1 g','α-prot · α-floor → TOGA · krengning ≤ 67° · +2,5/−1 g'),d:T('Fly-by-wire protections work in normal law only. The yaw damper damps Dutch roll and coordinates turns.','Fly-by-wire-beskyttelsene virker bare i normal law. Yaw damperen demper Dutch roll og koordinerer svinger.')},
   {h:'TAWS / EGPWS',eq:T('1 sink rate · 2 terrain closure · 3 sink after take-off · 4 terrain not in config · 5 below GS · 6 callouts · + look-ahead','1 synkehastighet · 2 terrengtilnærming · 3 synk etter avgang · 4 terreng uten konfigurasjon · 5 under GS · 6 utrop · + fremoverskuende'),d:T('PULL UP: full escape at once, no hesitation.','PULL UP: full unnamanøver med en gang, uten nøling.')},
   {h:'ACAS II (TCAS II)',eq:T('TA ≈ 20–48 s · RA ≈ 15–35 s · vertical RAs only · respond in 5 s at 0.25 g','TA ≈ 20–48 s · RA ≈ 15–35 s · bare vertikale RA · reager innen 5 s med 0,25 g'),d:T('Follow the RA even against an ATC instruction, then report it. Needs a Mode C/S transponder on the other aircraft.','Følg RA selv mot en instruks fra flygeleder, og rapporter etterpå. Krever transponder med Mode C/S på det andre flyet.')}],
  trap:[
   [T('Blue on the FMA means active.','Blått på FMA betyr aktiv.'),T('<b>Armed</b>; green is active.','<b>Klar</b>; grønt er aktiv.')],
   [T('Follow ATC over a TCAS RA.','Følg flygeleder fremfor en TCAS RA.'),T('Follow the <b>RA</b>.','Følg <b>RA</b>.')],
   [T('TCAS can command a turn.','TCAS kan kommandere en sving.'),T('RAs are <b>vertical</b> only.','RA er bare <b>vertikale</b>.')],
   [T('V/S mode protects the speed.','V/S-modus beskytter farten.'),T('V/S holds the rate; speed can decay.','V/S holder synkehastigheten; farten kan falle.')],
   [T('Alpha floor gives idle thrust.','Alpha floor gir tomgang.'),T('It gives <b>TOGA</b>.','Den gir <b>TOGA</b>.')],
   [T('GPWS mode 5 warns of terrain ahead.','GPWS mode 5 varsler terreng foran.'),T('It warns of being <b>below the glide slope</b>.','Den varsler at du er <b>under glidebanen</b>.')]]},
 teach:{h:T('Automation: know what it will do next','Automatikk: vit hva den gjør nå'),lvl:T('ATPL / MCC','ATPL / MCC'),need:NEED,
  obj:T('explain the autopilot loop, read the FMA, avoid the classic mode traps, and respond correctly to TAWS and TCAS.','forklare autopilotsløyfen, lese FMA, unngå de klassiske modusfellene, og reagere riktig på TAWS og TCAS.'),
  flow:[
   {h:T('Hook: "What is it doing now?"','Åpning: «Hva gjør den nå?»'),min:4,ask:T('Selected altitude behind you: what happens?','Valgt høyde bak deg: hva skjer?'),go:['#vtabs [data-v="ap"]','#pre [data-s="behind"]'],to:'#explore'},
   {h:T('The feedback loop','Tilbakekoblingssløyfen'),min:5,go:C(0,0)},
   {h:T('Modes and the FMA','Moduser og FMA'),min:6,go:C(0,2)},
   {h:T('Trap: V/S beyond the engines','Felle: V/S over evnen til motorene'),min:6,ask:T('What protects the speed here?','Hva beskytter farten her?'),go:['#vtabs [data-v="ap"]','#pre [data-s="vs"]'],to:'#explore'},
   {h:T('Trap: LOC instead of approach','Felle: LOC i stedet for approach'),min:5,go:['#vtabs [data-v="ap"]','#pre [data-s="loc"]'],to:'#explore'},
   {h:T('Envelope protection','Konvolutbeskyttelse'),min:5,go:C(0,4)},
   {h:T('TCAS: TA and RA','TCAS: TA og RA'),min:6,ask:T('ATC says descend, TCAS says climb. Which?','Flygeleder sier synk, TCAS sier stig. Hva gjør du?'),go:['#vtabs [data-v="tcas"]'],to:'#explore'},
   {h:T('EGPWS: pull up','EGPWS: pull up'),min:5,go:['#vtabs [data-v="gpws"]'],to:'#explore'},
   QUIZ],
  myth:[
   [T('The autopilot makes you safer automatically.','Autopiloten gjør deg tryggere automatisk.'),T('Only if you know what mode it is in.','Bare hvis du vet hvilken modus den er i.')],
   [T('TCAS sees everyone.','TCAS ser alle.'),T('Only aircraft with a working transponder.','Bare fly med fungerende transponder.')],
   [T('A PULL UP can be checked first.','En PULL UP kan sjekkes først.'),T('Fly the escape at once; check afterwards.','Fly unnamanøveren med en gang; sjekk etterpå.')]],
  q:[
   [T('What does α-floor do?','Hva gjør α-floor?'),T('Commands TOGA thrust at high angle of attack.','Kommanderer TOGA-skyvekraft ved høy innfallsvinkel.')],
   [T('TCAS RA response time and g?','Reaksjonstid og g for TCAS RA?'),T('Within 5 s, about 0.25 g.','Innen 5 s, rundt 0,25 g.')],
   [T('Which TAWS mode is "below glide slope"?','Hvilken TAWS-modus er «under glidebanen»?'),T('Mode 5.','Mode 5.')],
   [T('Why read the FMA aloud?','Hvorfor lese FMA høyt?'),T('It confirms the mode the automation is really in, for both pilots.','Det bekrefter for begge pilotene hvilken modus automatikken faktisk er i.')]]}},

/* =============================== ENGINES =============================== */
engines:{model:'#enVp',
 deep:{lo:[['021',T('Powerplant: piston, turboprop, turbojet, turbofan','Motor: stempel, turboprop, turbojet, turbofan')]],
  f:[
   {h:T('Piston power','Stempeleffekt'),eq:T('4 strokes: intake, compression, power, exhaust · −≈3 % per 1000 ft (unboosted)','4 takter: inntak, kompresjon, arbeid, eksos · −≈3 % per 1000 ft (uten turbo)'),d:T('Power follows the mass of air the engine swallows: less with altitude and heat.','Effekten følger luftmassen motoren tar inn: mindre med høyde og varme.')},
   {h:T('Mixture','Blanding'),eq:T('best power ≈ 100 °F rich of peak EGT · economy near or lean of peak','beste effekt ≈ 100 °F rikt for topp-EGT · økonomi nær eller magert for topp'),d:T('Lean with altitude to keep the ratio right; follow the engine maker’s method.','Len med høyden for å holde forholdet riktig; følg motorprodusentens metode.')},
   {h:T('Detonation and pre-ignition','Detonasjon og selvtenning'),eq:T('detonation: explosive burn after the spark · pre-ignition: burn before the spark','detonasjon: eksplosiv forbrenning etter tenning · selvtenning: forbrenning før tenning'),d:T('Causes: lean mixture, high power, high CHT, wrong fuel grade. Cure: enrich, reduce power, cool.','Årsaker: mager blanding, høy effekt, høy CHT, feil drivstoffkvalitet. Kur: rikere blanding, mindre effekt, kjøl ned.')},
   {h:T('Gas turbine','Gassturbin'),eq:T('compress → burn at constant pressure → expand · F = ṁ (V<sub>j</sub> − V<sub>0</sub>)','komprimer → brenn ved konstant trykk → ekspander · F = ṁ (V<sub>j</sub> − V<sub>0</sub>)'),d:T('High bypass moves a lot of air a little faster: better propulsive efficiency. On a modern turbofan ≈ 80 % of thrust comes from the fan.','Høy bypass flytter mye luft litt raskere: bedre fremdriftsvirkningsgrad. På en moderne turbofan kommer ≈ 80 % av skyvekraften fra fanen.')},
   {h:T('Limits and starts','Grenser og start'),eq:T('limit: turbine temperature (EGT/ITT) · hot · hung · wet start','grense: turbintemperatur (EGT/ITT) · varm · hengende · våt start'),d:T('Hot start: temperature over the limit. Hung start: lights but will not accelerate to idle. Wet start: no light-up, fuel pools.','Varm start: temperatur over grensen. Hengende start: tenner, men akselererer ikke til tomgang. Våt start: ingen tenning, drivstoff samles.')},
   {h:T('Flat rating','Flat rating'),eq:T('constant thrust up to the flat-rate temperature (≈ ISA+15), then falls','konstant skyvekraft opp til flat-rate-temperaturen (≈ ISA+15), så synker den'),d:T('Hot and high costs thrust; that is why take-off performance falls on hot days.','Varmt og høyt koster skyvekraft; derfor faller avgangsytelsen på varme dager.')}],
  trap:[
   [T('A hung start is when EGT goes over the limit.','En hengende start er når EGT går over grensen.'),T('That is a <b>hot</b> start; hung = no acceleration.','Det er en <b>varm</b> start; hengende = ingen akselerasjon.')],
   [T('Lean the mixture to cool the engine.','Len blandingen for å kjøle motoren.'),T('Leaning towards peak <b>raises</b> temperatures; rich cools.','Å lene mot topp <b>øker</b> temperaturene; rik kjøler.')],
   [T('Detonation and pre-ignition are the same.','Detonasjon og selvtenning er det samme.'),T('Detonation is after the spark, pre-ignition before.','Detonasjon er etter tenning, selvtenning før.')],
   [T('A turbofan gives the same thrust hot or cold.','En turbofan gir samme skyvekraft varmt og kaldt.'),T('Only up to its flat-rate temperature.','Bare opp til flat-rate-temperaturen.')],
   [T('Most turbofan thrust comes from the core.','Mest skyvekraft i en turbofan kommer fra kjernen.'),T('From the <b>fan</b> (≈ 80 %).','Fra <b>fanen</b> (≈ 80 %).')],
   [T('Turbines are limited mainly by RPM.','Turbiner begrenses mest av turtall.'),T('By <b>turbine temperature</b>.','Av <b>turbintemperatur</b>.')]]},
 teach:{h:T('Engines: air in, power out','Motorer: luft inn, kraft ut'),lvl:LVL,need:NEED,
  obj:T('explain how piston and turbine engines make power, read their main limits, and recognise a bad start.','forklare hvordan stempel- og turbinmotorer lager kraft, lese hovedgrensene, og kjenne igjen en dårlig start.'),
  flow:[
   {h:T('Hook: follow the air','Åpning: følg luften'),min:5,go:['#vtabs [data-v="walk"]'],to:'#explore'},
   {h:T('How it works','Hvordan det virker'),min:6,go:['#vtabs [data-v="how"]','#vtools [data-t="pist"]'],to:'#explore'},
   {h:T('Take it apart','Ta den fra hverandre'),min:6,go:['#vtabs [data-v="apart"]'],to:'#explore'},
   {h:T('Compare the four','Sammenlign de fire'),min:6,ask:T('Why is a turbofan efficient at M 0.8 and a turboprop at 300 kt?','Hvorfor er en turbofan effektiv ved M 0,8 og en turboprop ved 300 kt?'),go:['#vtabs [data-v="cmp"]'],to:'#explore'},
   {h:T('Start: hot, hung, wet','Start: varm, hengende, våt'),min:7,go:['#vtabs [data-v="start"]','#faultSeg [data-v="hot"]'],to:'#explore'},
   {h:T('Ratings: hot and high','Ytelser: varmt og høyt'),min:6,go:['#vtabs [data-v="rat"]','#pre [data-p="hot"]'],to:'#explore'},
   {h:T('Carburettor ice','Forgasserising'),min:4,go:['#pre [data-p="ice"]'],to:'#explore'},
   QUIZ],
  myth:[
   [T('Full rich is always safest.','Full rik er alltid tryggest.'),T('At altitude it wastes power and fouls plugs; lean as the maker says.','I høyden sløser det effekt og soter tennplugger; len slik produsenten sier.')],
   [T('A jet engine pushes against the air behind it.','En jetmotor dytter mot luften bak den.'),T('It accelerates air backwards; the reaction pushes the aircraft forward.','Den akselererer luft bakover; reaksjonen dytter flyet fremover.')],
   [T('More RPM always means more thrust.','Mer turtall betyr alltid mer skyvekraft.'),T('Temperature limits usually come first, especially hot and high.','Temperaturgrensene kommer som regel først, særlig varmt og høyt.')]],
  q:[
   [T('Unboosted engine at 8000 ft: power left?','Motor uten turbo i 8000 ft: hvor mye effekt igjen?'),T('≈ 75 %.','≈ 75 %.')],
   [T('EGT rises past the limit during start: what is it?','EGT stiger over grensen under start: hva er det?'),T('A hot start: cut off fuel.','En varm start: steng drivstoffet.')],
   [T('Where does most turbofan thrust come from?','Hvor kommer mesteparten av skyvekraften i en turbofan fra?'),T('The fan.','Fanen.')],
   [T('Signs of detonation?','Tegn på detonasjon?'),T('High CHT, rough running, loss of power.','Høy CHT, ujevn gange, tap av effekt.')]]}},

/* =============================== AIRCRAFT SYSTEMS =============================== */
jetsystems:{model:'#syVp',
 deep:{lo:[['021',T('Systems: electrics, hydraulics, fuel, flight controls, gear and brakes, ice and fire protection','Systemer: elektrisk, hydraulikk, drivstoff, flygekontroller, understell og bremser, is- og brannbeskyttelse')]],
  f:[
   {h:T('Electrics','Elektrisk'),eq:T('AC 115 V 400 Hz · DC 28 V · TR: AC → DC · inverter: DC → AC','AC 115 V 400 Hz · DC 28 V · TR: AC → DC · inverter: DC → AC'),d:T('Jets: IDGs at constant frequency, an APU generator, batteries and a RAT. Light twins: 28 V DC alternators. Load shedding keeps the essentials.','Jetfly: IDG med konstant frekvens, APU-generator, batterier og RAT. Lette tomotors: 28 V DC-generatorer. Lastavlasting holder det viktigste i gang.')},
   {h:T('Hydraulics','Hydraulikk'),eq:T('≈ 3000 psi · incompressible fluid · PTU · accumulators','≈ 3000 psi · inkompressibel væske · PTU · akkumulatorer'),d:T('Several independent systems (e.g. green, blue, yellow) so no single failure takes away the controls.','Flere uavhengige systemer (f.eks. grønn, blå, gul) så ingen enkeltfeil tar bort styringen.')},
   {h:T('Fuel','Drivstoff'),eq:T('Jet A-1 freezes at −47 °C · centre tank first · crossfeed','Jet A-1 fryser ved −47 °C · sentertank først · kryssmating'),d:T('Watch fuel temperature on long, cold flights; keep the tanks balanced.','Følg med på drivstofftemperaturen på lange, kalde turer; hold tankene i balanse.')},
   {h:T('Gear and brakes','Understell og bremser'),eq:T('gravity extension · anti-skid · autobrake · brake temperature','gravitasjonsutfelling · antiskrens · autobrems · bremsetemperatur'),d:T('Hot brakes after a rejected take-off can melt fuse plugs; keep clear of the wheels.','Varme bremser etter en avbrutt avgang kan smelte sikringsplugger; hold avstand til hjulene.')},
   {h:T('Ice protection','Isbeskyttelse'),eq:T('thermal (bleed/electric) anti-ice · pneumatic boots de-ice · probe heat','termisk (bleed/elektrisk) anti-ising · pneumatiske belger avising · probevarme'),d:T('Operate the boots at the first sign of ice, per current guidance.','Bruk belgene ved første tegn på is, etter dagens anbefalinger.')},
   {h:T('Fire protection','Brannbeskyttelse'),eq:T('dual-loop detection · two bottles per engine · APU auto on the ground','dobbel sløyfe for deteksjon · to flasker per motor · APU automatisk på bakken'),d:T('Engine bottles are fired by the crew; the APU fires itself on the ground.','Motorflaskene utløses av besetningen; APU-en utløser selv på bakken.')}],
  trap:[
   [T('Wait for ice to build before inflating the boots.','Vent til isen har bygget seg opp før du blåser opp belgene.'),T('Use them at the <b>first sign</b> of ice.','Bruk dem ved <b>første tegn</b> på is.')],
   [T('Hydraulic fluid compresses.','Hydraulikkvæske komprimeres.'),T('It is (practically) <b>incompressible</b>.','Den er (praktisk talt) <b>inkompressibel</b>.')],
   [T('The RAT powers everything.','RAT-en driver alt.'),T('Only the <b>essential</b> hydraulics and electrics.','Bare den <b>viktigste</b> hydraulikken og elektrisiteten.')],
   [T('Jet AC power is 28 V.','AC på jetfly er 28 V.'),T('115 V 400 Hz; DC is 28 V.','115 V 400 Hz; DC er 28 V.')],
   [T('A TR turns DC into AC.','En TR gjør DC om til AC.'),T('AC → DC; an inverter does DC → AC.','AC → DC; en inverter gjør DC → AC.')],
   [T('Engine fire bottles fire automatically in flight.','Brannflaskene for motorene utløses automatisk i luften.'),T('The <b>crew</b> fires them.','<b>Besetningen</b> utløser dem.')]]},
 teach:{h:T('Systems: what keeps working when something fails','Systemer: hva som virker når noe svikter'),lvl:LVL,need:NEED,
  obj:T('trace power through the electrical and hydraulic systems, predict what a failure takes away, and explain fuel, gear, ice and fire protection.','følge strømmen gjennom elektrisk og hydraulisk system, forutsi hva en feil tar bort, og forklare drivstoff, understell, is- og brannbeskyttelse.'),
  flow:[
   {h:T('Hook: both engines flame out','Åpning: begge motorene stopper'),min:4,ask:T('What still works?','Hva virker fortsatt?'),go:['#vtabs [data-v="elec"]','#clsSeg [data-v="jet"]','#fails [data-f="dual"]'],to:'#explore'},
   {h:T('Electrics: normal','Elektrisk: normalt'),min:6,go:['#reset','#vtabs [data-v="elec"]'],to:'#explore'},
   {h:T('Generator 1 fails','Generator 1 svikter'),min:5,go:['#reset','#fails [data-f="g1"]'],to:'#explore'},
   {h:T('Hydraulics','Hydraulikk'),min:6,go:['#reset','#vtabs [data-v="hyd"]'],to:'#explore'},
   {h:T('Fuel','Drivstoff'),min:5,go:['#vtabs [data-v="fuel"]'],to:'#explore'},
   {h:T('Flight controls','Flygekontroller'),min:5,go:['#vtabs [data-v="fc"]'],to:'#explore'},
   {h:T('Gear and brakes','Understell og bremser'),min:4,go:['#vtabs [data-v="gear"]'],to:'#explore'},
   {h:T('Ice and fire','Is og brann'),min:5,go:['#vtabs [data-v="ice"]'],to:'#explore'},
   QUIZ],
  myth:[
   [T('A light twin and a jet have the same systems.','Et lett tomotors og et jetfly har samme systemer.'),T('Switch the class in the lab: the architecture changes completely.','Bytt klasse i labben: arkitekturen endres helt.')],
   [T('Losing one generator is an emergency.','Å miste én generator er en nødsituasjon.'),T('The other picks up the load; the design expects it.','Den andre tar over lasten; konstruksjonen regner med det.')],
   [T('The battery lasts as long as you need.','Batteriet varer så lenge du trenger.'),T('Typically ≈ 30 min on the essentials: plan accordingly.','Typisk ≈ 30 min på det viktigste: planlegg deretter.')]],
  q:[
   [T('What does a TR do?','Hva gjør en TR?'),T('Converts AC to DC.','Gjør AC om til DC.')],
   [T('Jet A-1 freezing point?','Frysepunktet for Jet A-1?'),T('−47 °C.','−47 °C.')],
   [T('Why several hydraulic systems?','Hvorfor flere hydraulikksystemer?'),T('So no single failure removes the flight controls.','Så ingen enkeltfeil fjerner flygekontrollene.')],
   [T('Who fires an engine fire bottle in flight?','Hvem utløser en brannflaske for motoren i luften?'),T('The crew.','Besetningen.')]]}},

/* =============================== PRESSURISATION AND OXYGEN =============================== */
pressurisation:{model:'#prVp',
 deep:{lo:[['021',T('Pressurisation and air conditioning','Trykkabin og klimaanlegg')],['021 / 040',T('Oxygen systems; hypoxia and time of useful consciousness','Oksygensystemer; hypoksi og tid med brukbar bevissthet')],['NCO / CAT',T('Oxygen requirements','Krav til oksygen')]],
  f:[
   {h:T('Cabin altitude','Kabinhøyde'),eq:T('≤ 8000 ft · max Δp ≈ 8–9 psi · outflow, safety and negative relief valves','≤ 8000 ft · maks Δp ≈ 8–9 psi · utstrømnings-, sikkerhets- og negativ avlastningsventil'),d:T('The outflow valve controls cabin pressure; the safety valve caps the differential; the negative relief valve lets air in if outside pressure exceeds cabin.','Utstrømningsventilen styrer kabintrykket; sikkerhetsventilen begrenser differansen; den negative avlastningsventilen slipper luft inn hvis trykket ute er høyere enn i kabinen.')},
   {h:T('Cabin rates','Kabinrater'),eq:T('climb ≈ 500 ft/min · descent ≈ 300 ft/min','stigning ≈ 500 ft/min · synk ≈ 300 ft/min'),d:T('Ears handle climbs better than descents.','Ørene tåler stigning bedre enn synk.')},
   {h:'TUC',eq:T('FL250 3–5 min · FL300 1–2 min · FL350 30–60 s · FL400 15–20 s','FL250 3–5 min · FL300 1–2 min · FL350 30–60 s · FL400 15–20 s'),d:T('A rapid decompression roughly halves it. Masks first, then everything else.','En rask dekompresjon halverer den omtrent. Masker først, så alt annet.')},
   {h:T('Oxygen','Oksygen'),eq:T('masks drop ≈ 14 000 ft cabin · crew N / 100 % / EMERG · pax 12–22 min','masker faller ≈ 14 000 ft kabin · besetning N / 100 % / EMERG · pass. 12–22 min'),d:T('Passenger chemical oxygen will not last to landing: descend.','Kjemisk passasjeroksygen varer ikke til landing: gå ned.')},
   {h:T('Emergency descent','Nødnedstigning'),eq:T('masks on, communication, descend to 10 000 ft or MSA, speed brakes','masker på, kommunikasjon, ned til 10 000 ft eller MSA, luftbremser'),d:T('Watch for structural damage when choosing the speed.','Vurder strukturskade når du velger fart.')},
   {h:T('Oxygen rules (NCO)','Oksygenregler (NCO)'),eq:T('> 10 000 ft for more than 30 min · always > 13 000 ft','> 10 000 ft i mer enn 30 min · alltid > 13 000 ft'),d:T('Commercial (CAT) rules are stricter and tie to cabin altitude and descent profile.','Kommersielle regler (CAT) er strengere og knyttes til kabinhøyde og nedstigningsprofil.')}],
  trap:[
   [T('Cabin altitude equals aircraft altitude.','Kabinhøyden er lik flyets høyde.'),T('It is kept at <b>≤ 8000 ft</b>.','Den holdes på <b>≤ 8000 ft</b>.')],
   [T('TUC at FL350 is about 5 minutes.','TUC i FL350 er rundt 5 minutter.'),T('<b>30–60 seconds</b>.','<b>30–60 sekunder</b>.')],
   [T('A rapid decompression doubles TUC.','En rask dekompresjon dobler TUC.'),T('It roughly <b>halves</b> it.','Den omtrent <b>halverer</b> den.')],
   [T('Passenger oxygen lasts until landing.','Passasjeroksygenet varer til landing.'),T('Only 12–22 min: <b>descend</b>.','Bare 12–22 min: <b>gå ned</b>.')],
   [T('Crew masks in N give 100 % oxygen.','Besetningsmasker i N gir 100 % oksygen.'),T('N dilutes with cabin air; 100 % is pure; EMERG adds overpressure.','N blander med kabinluft; 100 % er rent; EMERG gir overtrykk.')],
   [T('The negative relief valve lets air out.','Den negative avlastningsventilen slipper luft ut.'),T('It lets air <b>in</b>.','Den slipper luft <b>inn</b>.')]]},
 teach:{h:T('Pressurisation: staying conscious at FL370','Trykkabin: å holde seg bevisst i FL370'),lvl:LVL,need:NEED,
  obj:T('explain how the cabin is pressurised, what happens in a rapid and a slow decompression, and fly the oxygen and descent drill.','forklare hvordan kabinen settes under trykk, hva som skjer ved rask og langsom dekompresjon, og fly oksygen- og nedstigningsdrillen.'),
  flow:[
   {h:T('Hook: a window lets go at FL370','Åpning: et vindu ryker i FL370'),min:4,ask:T('How long do you have to get your mask on?','Hvor lang tid har du på å få på masken?'),go:['#vtabs [data-v="rapid"]','#pre [data-s="0"]','#pBtn'],to:'#explore'},
   {h:T('A normal climb and descent','En normal stigning og nedstigning'),min:6,go:['#vtabs [data-v="norm"]','#pre [data-s="0"]','#pBtn'],to:'#explore'},
   {h:T('Wrong landing elevation','Feil landingshøyde'),min:5,ask:T('What happens at touchdown?','Hva skjer ved landing?'),go:['#vtabs [data-v="norm"]','#pre [data-s="3"]','#pBtn'],to:'#explore'},
   {h:T('Rapid decompression','Rask dekompresjon'),min:8,go:['#vtabs [data-v="rapid"]','#pre [data-s="0"]','#pBtn'],to:'#explore'},
   {h:T('The slow leak','Den langsomme lekkasjen'),min:7,ask:T('Why is this the more dangerous one?','Hvorfor er denne den farligste?'),go:['#vtabs [data-v="slow"]','#pBtn'],to:'#explore'},
   {h:T('Oxygen: masks, modes, minutes','Oksygen: masker, moduser, minutter'),min:8,go:['#vtabs [data-v="oxy"]'],to:'#explore'},
   QUIZ],
  myth:[
   [T('You will notice hypoxia.','Du merker hypoksi.'),T('It often feels like well-being: that is why the slow leak is so dangerous.','Det føles ofte som velvære: derfor er den langsomme lekkasjen så farlig.')],
   [T('Put the passengers’ masks on first.','Hjelp passasjerene med maskene først.'),T('Your own mask first, always.','Din egen maske først, alltid.')],
   [T('A pressurised aircraft does not need oxygen rules.','Et fly med trykkabin trenger ikke oksygenregler.'),T('The rules follow cabin altitude, so they apply the moment pressure is lost.','Reglene følger kabinhøyden, så de gjelder i det øyeblikket trykket forsvinner.')]],
  q:[
   [T('Maximum normal cabin altitude?','Høyeste normale kabinhøyde?'),T('8000 ft.','8000 ft.')],
   [T('TUC at FL300?','TUC i FL300?'),T('About 1–2 minutes.','Rundt 1–2 minutter.')],
   [T('NCO: when must the crew use oxygen?','NCO: når må besetningen bruke oksygen?'),T('Above 10 000 ft for more than 30 min, and always above 13 000 ft.','Over 10 000 ft i mer enn 30 min, og alltid over 13 000 ft.')],
   [T('First action in a rapid decompression?','Første handling ved rask dekompresjon?'),T('Oxygen masks on, 100 %.','Oksygenmasker på, 100 %.')]]}}
});
})();
