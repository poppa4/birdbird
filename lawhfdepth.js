/* NORDAP – lawhfdepth.js: Deep dive and Instructor content for Air law (EASA 010, SERA, ICAO Annex 14)
   and Human performance (EASA 040). Read by depthkit.js. Every string EN/NO. */
(function(){
'use strict';
const T=(en,no)=>({en,no});
const QUIZ={h:T('Close with the quiz','Avslutt med quizen'),min:3,say:T('Run the quiz together: let the class vote before you reveal each answer.','Ta quizen sammen: la klassen stemme før du viser svaret.'),go:[],to:'#quiz',gol:T('Go to the quiz','Gå til quizen')};
const TRY={h:T('Try it together','Prøv sammen'),min:6,say:T('Do the tasks on the board; one student drives the model.','Gjør oppgavene på tavla; én elev styrer modellen.'),go:[],to:'#try',gol:T('Go to Try it','Gå til Prøv selv')};
const NEED=T('projector, the lab open','projektor, labben åpen'), LVL=T('PPL → ATPL','PPL → ATPL');
const S=n=>['#acTr [data-s="'+n+'"]'];
const V=(v,p)=>['#vtabs [data-v="'+v+'"]'].concat(p==null?[]:['#pre [data-s="'+p+'"]']);
const A=p=>['#pre [data-p="'+p+'"]'];
window.DEPTHDATA=Object.assign(window.DEPTHDATA||{},{

/* =============================== AIRSPACE =============================== */
airspace:{model:'#avp',
 deep:{lo:[['010',T('Air law: airspace classes, VMC minima, special VFR','Luftfartsrett: luftromsklasser, VMC-minima, spesiell VFR')],['SERA',T('SERA.5001, 5005, 5010, 6001','SERA.5001, 5005, 5010, 6001')]],
  f:[
   {h:T('Classes A–G','Klasse A–G'),eq:T('A IFR only · B all separated · C IFR from all · D IFR from IFR · E IFR from IFR, VFR no clearance · F advisory · G information','A bare IFR · B alle separert · C IFR fra alle · D IFR fra IFR · E IFR fra IFR, VFR uten klarering · F rådgivning · G informasjon'),d:T('Where VFR is not separated, ATC gives traffic information.','Der VFR ikke separeres, gir flygeleder trafikkinformasjon.')},
   {h:T('VMC minima','VMC-minima'),eq:T('≥ FL100: 8 km, 1500 m / 1000 ft · below: 5 km, 1500 m / 1000 ft · F/G low: 5 km, clear of cloud, surface in sight','≥ FL100: 8 km, 1500 m / 1000 ft · under: 5 km, 1500 m / 1000 ft · F/G lavt: 5 km, klar av skyer, bakken i sikte'),d:T('"Low" means at or below 3000 ft AMSL or 1000 ft above terrain, whichever is higher.','«Lavt» betyr på eller under 3000 ft over havet eller 1000 ft over terrenget, det som er høyest.')},
   {h:T('VFR in a control zone','VFR i en kontrollsone'),eq:T('ground visibility ≥ 5 km · ceiling ≥ 1500 ft','bakkesikt ≥ 5 km · skydekke ≥ 1500 ft'),d:T('Below that, ask for special VFR or go IFR.','Under dette: be om spesiell VFR eller fly IFR.')},
   {h:T('Special VFR','Spesiell VFR'),eq:T('vis ≥ 1500 m · ceiling ≥ 600 ft · clear of cloud · surface in sight · ≤ 140 kt','sikt ≥ 1500 m · skydekke ≥ 600 ft · klar av skyer · bakken i sikte · ≤ 140 kt'),d:T('Only in a control zone, with a clearance.','Bare i en kontrollsone, med klarering.')},
   {h:T('Zones and areas','Soner og områder'),eq:'TMZ · RMZ · P · R · D',d:T('TMZ: transponder mandatory; RMZ: radio mandatory; P prohibited, R restricted, D danger. Check NOTAM for active times.','TMZ: transponder påbudt; RMZ: radio påbudt; P forbudt, R restriksjon, D fare. Sjekk NOTAM for aktive tider.')}],
  trap:[
   [T('In class E, VFR needs a clearance.','I klasse E trenger VFR klarering.'),T('No: only IFR does.','Nei: bare IFR gjør det.')],
   [T('Class D separates VFR from IFR.','Klasse D separerer VFR fra IFR.'),T('Only IFR from IFR; the rest get traffic information.','Bare IFR fra IFR; resten får trafikkinformasjon.')],
   [T('Special VFR needs 5 km.','Spesiell VFR krever 5 km.'),T('<b>1500 m</b>, ceiling 600 ft, ≤ 140 kt.','<b>1500 m</b>, skydekke 600 ft, ≤ 140 kt.')],
   [T('Class G low: 1500 m from cloud.','Klasse G lavt: 1500 m fra skyer.'),T('<b>Clear of cloud</b>, surface in sight.','<b>Klar av skyer</b>, bakken i sikte.')],
   [T('Above FL100, 5 km is enough.','Over FL100 holder 5 km.'),T('<b>8 km</b>.','<b>8 km</b>.')],
   [T('VFR in a CTR: 3 km and 1000 ft.','VFR i en kontrollsone: 3 km og 1000 ft.'),T('<b>5 km and 1500 ft</b>.','<b>5 km og 1500 ft</b>.')]]},
 teach:{h:T('Airspace: who may fly where, and in what weather','Luftrom: hvem kan fly hvor, og i hvilket vær'),lvl:LVL,need:NEED,
  obj:T('name the services in each airspace class, apply the VMC minima and the CTR and special VFR rules, and avoid an airspace bust.','nevne tjenestene i hver luftromsklasse, bruke VMC-minima og reglene for kontrollsone og spesiell VFR, og unngå luftromskrenkelse.'),
  flow:[
   {h:T('Hook: climbing into the TMA','Åpning: stiger inn i TMA'),min:4,ask:T('Where did it go wrong?','Hvor gikk det galt?'),go:A('bust')},
   {h:T('The circuit at the aerodrome','Landingsrunden ved flyplassen'),min:5,go:A('circ')},
   {h:T('VFR under the TMA','VFR under TMA'),min:6,go:A('under')},
   {h:T('VFR in class E','VFR i klasse E'),min:5,ask:T('Who separates you from IFR traffic here?','Hvem separerer deg fra IFR-trafikk her?'),go:A('e')},
   {h:T('Low cloud: special VFR','Lave skyer: spesiell VFR'),min:6,go:A('svfr')},
   {h:T('IFR in class G','IFR i klasse G'),min:5,go:A('ifrg')},
   {h:T('An active restricted area','Et aktivt restriksjonsområde'),min:4,go:A('r')},
   {h:T('Side view of the whole structure','Sidebilde av hele strukturen'),min:4,go:['#aTabs [data-v="side"]']},
   QUIZ],
  myth:[
   [T('Class G means no rules.','Klasse G betyr ingen regler.'),T('VMC minima, right of way and minimum heights still apply.','VMC-minima, vikeplikt og minstehøyder gjelder fortsatt.')],
   [T('If ATC did not say anything, I am fine.','Sa ikke flygeleder noe, er alt greit.'),T('You are responsible for not entering airspace without a clearance.','Du har ansvaret for ikke å fly inn i luftrom uten klarering.')],
   [T('Special VFR is a right.','Spesiell VFR er en rettighet.'),T('ATC may refuse it, e.g. with IFR traffic.','Flygeleder kan avslå, f.eks. med IFR-trafikk.')]],
  q:[
   [T('VMC at FL120?','VMC i FL120?'),T('8 km, 1500 m horizontally and 1000 ft vertically from cloud.','8 km, 1500 m horisontalt og 1000 ft vertikalt fra skyer.')],
   [T('Ceiling 1200 ft in the CTR: VFR?','Skydekke 1200 ft i kontrollsonen: VFR?'),T('Not normal VFR; special VFR if visibility ≥ 1500 m and cleared.','Ikke vanlig VFR; spesiell VFR hvis sikten ≥ 1500 m og du er klarert.')],
   [T('Which class separates IFR from VFR?','Hvilken klasse separerer IFR fra VFR?'),T('B and C.','B og C.')]]}},

/* =============================== RULES OF THE AIR =============================== */
'law-rules':{model:'#acVp',
 deep:{lo:[['010',T('Rules of the air: right of way, cruising levels, signals, minimum heights, interception','Lufttrafikkregler: vikeplikt, marsjhøyder, signaler, minstehøyder, avskjæring')],['SERA',T('SERA sections 3, 5 and 11; Appendix 1','SERA del 3, 5 og 11; vedlegg 1')]],
  f:[
   {h:T('Right of way','Vikeplikt'),eq:T('converging: give way to the right · head-on: both turn right · overtaking: pass on the right','kryssende: vik for den til høyre · mot hverandre: begge svinger høyre · forbikjøring: forbi på høyre side'),d:T('Powered aircraft give way to airships, gliders and balloons; landing aircraft and those in emergency have priority.','Motordrevne fly viker for luftskip, seilfly og ballonger; fly som lander og fly i nød har forrang.')},
   {h:T('Cruising levels','Marsjhøyder'),eq:T('MT 000–179 odd · 180–359 even · VFR + 500','MT 000–179 odde · 180–359 like · VFR + 500'),d:T('Magnetic track, not heading.','Magnetisk track, ikke kurs.')},
   {h:T('Light signals','Lyssignaler'),eq:T('steady green: land/take off · flashing green: return / taxi · steady red: give way / stop · flashing red: do not land / clear the area · flashing white: land, go to apron / return to start','fast grønt: land/ta av · blinkende grønt: kom tilbake / taxe · fast rødt: vik / stopp · blinkende rødt: ikke land / kom deg ut av området · blinkende hvitt: land, til oppstilling / tilbake til start'),d:T('Air meaning first, ground meaning second. A red flare: do not land for the time being.','Betydning i luften først, på bakken etterpå. En rød lysrakett: ikke land inntil videre.')},
   {h:T('Minimum heights (VFR)','Minstehøyder (VFR)'),eq:T('congested: 1000 ft above the highest obstacle within 600 m · elsewhere 500 ft','tettbygd: 1000 ft over høyeste hindring innen 600 m · ellers 500 ft'),d:T('Except for take-off and landing or with permission.','Unntatt ved avgang og landing eller med tillatelse.')},
   {h:T('Interception','Avskjæring'),eq:T('rock wings = follow me · break away = you may go · gear down over the runway = land here','vippe vingene = følg meg · bryte av = du kan dra · hjul ned over banen = land her'),d:T('Follow the interceptor, call on 121.5 MHz, squawk 7700 unless told otherwise.','Følg avskjæringsflyet, ring på 121,5 MHz, squawk 7700 om ikke annet er sagt.')}],
  trap:[
   [T('Converging: the aircraft on the left has right of way.','Kryssende: flyet til venstre har forkjørsrett.'),T('The one on the <b>right</b>.','Det til <b>høyre</b>.')],
   [T('Head-on: both turn left.','Mot hverandre: begge svinger venstre.'),T('Both turn <b>right</b>.','Begge svinger <b>høyre</b>.')],
   [T('Overtake on the left.','Kjør forbi på venstre side.'),T('Alter to the <b>right</b>.','Endre kurs til <b>høyre</b>.')],
   [T('Flashing green in the air: cleared to land.','Blinkende grønt i luften: klarert for landing.'),T('Return for landing; <b>steady</b> green is cleared to land.','Kom tilbake for landing; <b>fast</b> grønt er klarert for landing.')],
   [T('Over a town, 500 ft is enough.','Over en by holder 500 ft.'),T('1000 ft above the highest obstacle within 600 m.','1000 ft over høyeste hindring innen 600 m.')],
   [T('A glider gives way to a powered aircraft.','Et seilfly viker for et motorfly.'),T('The <b>powered</b> aircraft gives way.','<b>Motorflyet</b> viker.')]]},
 teach:{h:T('The rules of the air','Lufttrafikkreglene'),lvl:LVL,need:NEED,
  obj:T('apply right of way, choose the cruising level, read tower light signals, keep minimum heights and respond to an interception.','bruke vikepliktreglene, velge marsjhøyde, lese lyssignaler fra tårnet, holde minstehøyder og reagere på en avskjæring.'),
  flow:[
   {h:T('Hook: two aircraft converging','Åpning: to fly på kryssende kurs'),min:4,ask:T('Who gives way?','Hvem viker?'),go:S(0)},
   {h:T('Right of way','Vikeplikt'),min:8,go:S(0)},
   {h:T('Cruising levels','Marsjhøyder'),min:6,ask:T('VFR, MT 190, above 3000 ft: which level?','VFR, MT 190, over 3000 ft: hvilken høyde?'),go:S(1)},
   {h:T('Light signals','Lyssignaler'),min:8,go:S(2)},
   {h:T('Minimum heights','Minstehøyder'),min:5,go:S(3)},
   {h:T('Interception','Avskjæring'),min:5,go:S(4)},
   TRY,QUIZ],
  myth:[
   [T('Right of way means I can hold my course no matter what.','Forkjørsrett betyr at jeg kan holde kursen uansett.'),T('You must still act to avoid a collision.','Du må fortsatt handle for å unngå kollisjon.')],
   [T('Light signals are outdated.','Lyssignaler er utdatert.'),T('They are the backup when the radio fails: know them.','De er reserven når radioen svikter: kunn dem.')],
   [T('Low flying is only a noise issue.','Lavflyging er bare et støyproblem.'),T('Minimum heights give you options if the engine stops.','Minstehøyder gir deg muligheter hvis motoren stopper.')]],
  q:[
   [T('Steady red to an aircraft in flight?','Fast rødt til et fly i luften?'),T('Give way to other aircraft and continue circling.','Vik for andre fly og fortsett å sirkle.')],
   [T('Interceptor rocks its wings: meaning?','Avskjæringsflyet vipper vingene: betydning?'),T('You have been intercepted: follow me.','Du er avskåret: følg meg.')],
   [T('VFR, MT 090: levels above 3000 ft?','VFR, MT 090: høyder over 3000 ft?'),T('Odd thousands + 500: 3500, 5500 …','Odde tusen + 500: 3500, 5500 …')]]}},

/* =============================== ATS =============================== */
'law-ats':{model:'#acVp',
 deep:{lo:[['010',T('Air traffic services: ATC, FIS, alerting; clearances; separation; wake turbulence; altimetry','Lufttrafikktjenester: ATC, FIS, alarm; klareringer; separasjon; vaketurbulens; høydemåling')],['ICAO Doc 4444',T('PANS-ATM','PANS-ATM')]],
  f:[
   {h:T('ATS units and services','ATS-enheter og tjenester'),eq:T('ATC (area, approach, tower) · FIS · alerting · advisory','ATC (område, innflyging, tårn) · FIS · alarmtjeneste · rådgivning'),d:T('Alerting phases: INCERFA uncertainty, ALERFA alert, DETRESFA distress.','Alarmfaser: INCERFA uvisshet, ALERFA beredskap, DETRESFA nød.')},
   {h:T('Readback','Tilbakelesing'),eq:T('clearances · runway · altimeter settings · SSR codes · levels · headings · speeds · transition levels','klareringer · bane · høydemålerinnstillinger · SSR-koder · nivåer · kurser · farter · overgangsnivåer'),d:T('Anything safety-related must be read back; traffic information and weather need not.','Alt sikkerhetsrelatert må leses tilbake; trafikkinformasjon og vær trenger ikke.')},
   {h:T('Separation','Separasjon'),eq:T('radar 5 nm (3 nm terminal) · vertical 1000 ft to FL410 (RVSM) · 2000 ft above','radar 5 nm (3 nm terminal) · vertikalt 1000 ft til FL410 (RVSM) · 2000 ft over'),d:T('RVSM (FL290–410) needs approved aircraft and accurate altimetry.','RVSM (FL290–410) krever godkjente fly og nøyaktig høydemåling.')},
   {h:T('Wake categories','Vakekategorier'),eq:T('L ≤ 7000 kg · M 7000–136 000 kg · H ≥ 136 000 kg · J (A380)','L ≤ 7000 kg · M 7000–136 000 kg · H ≥ 136 000 kg · J (A380)'),d:T('Approach spacing (ICAO): M behind H 5 nm, L behind H 6 nm, L behind M 5 nm; behind J up to 8 nm.','Avstand på innflyging (ICAO): M bak H 5 nm, L bak H 6 nm, L bak M 5 nm; bak J opptil 8 nm.')},
   {h:T('Transition','Overgang'),eq:T('climb: STD at the transition altitude · descent: QNH at the transition level','stigning: STD ved overgangshøyden · nedstigning: QNH ved overgangsnivået'),d:T('Below TA report altitude, above TL report flight level. You never cruise in the transition layer.','Under TA oppgir du høyde, over TL flygenivå. Du marsjerer aldri i overgangslaget.')}],
  trap:[
   [T('Wake category L is under 5700 kg.','Vakekategori L er under 5700 kg.'),T('≤ <b>7000 kg</b>.','≤ <b>7000 kg</b>.')],
   [T('Climbing: set STD at the transition level.','Stigning: sett STD ved overgangsnivået.'),T('At the transition <b>altitude</b>.','Ved overgangs<b>høyden</b>.')],
   [T('Descending: set QNH at the transition altitude.','Nedstigning: sett QNH ved overgangshøyden.'),T('At the transition <b>level</b>.','Ved overgangs<b>nivået</b>.')],
   [T('Traffic information must be read back.','Trafikkinformasjon må leses tilbake.'),T('No; clearances, levels, headings, codes and settings must.','Nei; klareringer, nivåer, kurser, koder og innstillinger må.')],
   [T('RVSM gives 1000 ft above FL410.','RVSM gir 1000 ft over FL410.'),T('<b>2000 ft</b> above FL410.','<b>2000 ft</b> over FL410.')],
   [T('DETRESFA is the uncertainty phase.','DETRESFA er uvisshetsfasen.'),T('INCERFA; DETRESFA is distress.','INCERFA; DETRESFA er nød.')]]},
 teach:{h:T('ATS: clearances, separation and the transition','ATS: klareringer, separasjon og overgangen'),lvl:LVL,need:NEED,
  obj:T('name the ATS services, read back correctly, explain separation and wake spacing, and set the altimeter at the right point.','nevne ATS-tjenestene, lese tilbake riktig, forklare separasjon og vakeavstand, og stille høydemåleren på riktig sted.'),
  flow:[
   {h:T('Hook: "Climb FL80, squawk 4521"','Åpning: «Climb FL80, squawk 4521»'),min:4,ask:T('What must you read back, and when do you set 1013?','Hva må du lese tilbake, og når stiller du 1013?'),go:S(1)},
   {h:T('ATS units and services','ATS-enheter og tjenester'),min:6,go:S(0)},
   {h:T('Flight plans, clearances, readback','Flygeplaner, klareringer, tilbakelesing'),min:8,go:S(1)},
   {h:T('Separation','Separasjon'),min:7,go:S(2)},
   {h:T('Wake turbulence','Vaketurbulens'),min:6,ask:T('A light aircraft behind a heavy: spacing?','Et lett fly bak et tungt: avstand?'),go:S(3)},
   {h:T('Transition altitude and level','Overgangshøyde og -nivå'),min:6,go:S(4)},
   TRY,QUIZ],
  myth:[
   [T('Tower separates VFR from VFR.','Tårnet separerer VFR fra VFR.'),T('In most classes it gives traffic information; you see and avoid.','I de fleste klasser gir det trafikkinformasjon; du ser og unngår.')],
   [T('Roger means yes, I will.','Roger betyr ja, jeg skal.'),T('Roger means received; Wilco means will comply.','Roger betyr mottatt; Wilco betyr vil etterkomme.')],
   [T('The transition layer is a good cruise level.','Overgangslaget er en god marsjhøyde.'),T('You never cruise in it.','Du marsjerer aldri i det.')]],
  q:[
   [T('L behind H on approach (ICAO)?','L bak H på innflyging (ICAO)?'),T('6 nm.','6 nm.')],
   [T('Second phase of the alerting service?','Andre fase i alarmtjenesten?'),T('ALERFA.','ALERFA.')],
   [T('Vertical separation at FL370 (RVSM)?','Vertikal separasjon i FL370 (RVSM)?'),T('1000 ft.','1000 ft.')]]}},

/* =============================== AERODROMES =============================== */
'law-aerodromes':{model:'#acVp',
 deep:{lo:[['010',T('Aerodromes: markings, signs, lights (ICAO Annex 14)','Flyplasser: merking, skilt, lys (ICAO Annex 14)')]],
  f:[
   {h:T('Runway designator','Banenummer'),eq:T('magnetic direction ÷ 10, rounded · L/C/R for parallels','magnetisk retning ÷ 10, avrundet · L/C/R for parallelle'),d:T('Threshold stripes show the runway width; the aiming point is ≈ 300 m in (400 m on long runways).','Terskelstripene viser banebredden; siktepunktet er ≈ 300 m inn (400 m på lange baner).')},
   {h:T('Holding positions and signs','Venteposisjoner og skilt'),eq:T('pattern A: solid lines on the holding side · mandatory signs red/white · location black/yellow · direction yellow/black','mønster A: hele linjer på ventesiden · påbudsskilt rødt/hvitt · posisjon svart/gult · retning gult/svart'),d:T('Never cross the solid lines of a runway-holding position without a clearance.','Kryss aldri de hele linjene på en venteposisjon uten klarering.')},
   {h:T('Runway lights','Banelys'),eq:T('edge white, last 600 m yellow · centreline white, red/white from 900 m, red last 300 m · threshold green · end red','kant hvit, siste 600 m gul · senterlinje hvit, rød/hvit fra 900 m, rød siste 300 m · terskel grønn · ende rød'),d:T('The colours tell you how much runway is left.','Fargene forteller hvor mye bane som er igjen.')},
   {h:'PAPI',eq:T('2 white 2 red on path · all white too high · all red too low','2 hvite 2 røde på banen · alle hvite for høyt · alle røde for lavt'),d:T('3 red, 1 white: slightly low. 3 white, 1 red: slightly high.','3 røde, 1 hvit: litt lavt. 3 hvite, 1 rød: litt høyt.')},
   {h:T('Taxiway lights','Taxebanelys'),eq:T('centreline green · edge blue · stop bar red · lead-on green/yellow in ILS areas','senterlinje grønn · kant blå · stoppskranke rød · innføringslys grønt/gult i ILS-områder'),d:T('Never cross a lit red stop bar.','Kryss aldri en tent rød stoppskranke.')}],
  trap:[
   [T('Runway edge lights are yellow all the way.','Kantlysene er gule hele veien.'),T('White, the <b>last 600 m</b> yellow.','Hvite, de <b>siste 600 m</b> gule.')],
   [T('You may cross the solid lines of a holding position.','Du kan krysse de hele linjene i en venteposisjon.'),T('Not without a clearance.','Ikke uten klarering.')],
   [T('PAPI 3 white 1 red: on path.','PAPI 3 hvite 1 rød: på banen.'),T('Slightly <b>high</b>.','Litt <b>høyt</b>.')],
   [T('Taxiway edge lights are green.','Kantlysene på taxebanen er grønne.'),T('<b>Blue</b>; the centreline is green.','<b>Blå</b>; senterlinjen er grønn.')],
   [T('Runway 27 points at 270° true.','Bane 27 peker mot 270° rettvisende.'),T('<b>Magnetic</b>.','<b>Magnetisk</b>.')]]},
 teach:{h:T('Reading the aerodrome','Å lese flyplassen'),lvl:LVL,need:NEED,
  obj:T('read runway markings, signs and holding positions, and use runway, approach and taxiway lights and the PAPI.','lese banemerking, skilt og venteposisjoner, og bruke bane-, innflygings- og taxelys og PAPI.'),
  flow:[
   {h:T('Hook: a runway incursion at night','Åpning: en baneinntrenging om natten'),min:4,ask:T('Which sign or light would have stopped it?','Hvilket skilt eller lys ville stoppet det?'),go:S(4)},
   {h:T('Runway numbers and markings','Banenummer og merking'),min:7,go:S(0)},
   {h:T('Holding points and signs','Venteposisjoner og skilt'),min:8,go:S(1)},
   {h:T('Runway lights','Banelys'),min:6,ask:T('Red and white centreline: how much runway is left?','Rød og hvit senterlinje: hvor mye bane er igjen?'),go:S(2)},
   {h:T('Approach lights and PAPI','Innflygingslys og PAPI'),min:6,go:S(3)},
   {h:T('Taxiway lights and stop bars','Taxebanelys og stoppskranker'),min:5,go:S(4)},
   TRY,QUIZ],
  myth:[
   [T('Signs are just for big airports.','Skilt er bare for store flyplasser.'),T('Incursions happen everywhere: the red signs mean stop.','Inntrenginger skjer overalt: de røde skiltene betyr stopp.')],
   [T('The PAPI keeps you clear of everything.','PAPI holder deg klar av alt.'),T('Only within its coverage and on the published path.','Bare innenfor dekningen og på den publiserte banen.')],
   [T('A cleared take-off means the runway is clear.','Klarert for avgang betyr at banen er klar.'),T('Look anyway: it is your last check.','Se likevel: det er din siste kontroll.')]],
  q:[
   [T('PAPI shows 4 red: what do you do?','PAPI viser 4 røde: hva gjør du?'),T('You are too low: correct up at once.','Du er for lav: korriger opp med en gang.')],
   [T('Colour of a location sign?','Farge på et posisjonsskilt?'),T('Black with yellow letters.','Svart med gule bokstaver.')],
   [T('All-red centreline lights: how far to the end?','Bare røde senterlinjelys: hvor langt til enden?'),T('Less than 300 m.','Mindre enn 300 m.')]]}},

/* =============================== SPATIAL ORIENTATION =============================== */
orientation:{model:'#orVp',
 deep:{lo:[['040',T('Human performance: senses, spatial disorientation, visual illusions','Menneskelig ytelse: sansene, romlig desorientering, synsillusjoner')]],
  f:[
   {h:T('The inner ear','Det indre øret'),eq:T('canals: angular acceleration (threshold ≈ 2°/s²) · otoliths: linear acceleration + gravity','buegangene: vinkelakselerasjon (terskel ≈ 2°/s²) · otolittene: lineær akselerasjon + tyngdekraft'),d:T('A constant turn stops being felt after ≈ 10–20 s; the otoliths cannot tell tilt from acceleration.','En jevn sving merkes ikke etter ≈ 10–20 s; otolittene kan ikke skille vipping fra akselerasjon.')},
   {h:T('The leans','The leans'),eq:T('slow roll below threshold → correction feels like a roll the other way','langsom rull under terskelen → korreksjonen føles som rull motsatt vei'),d:T('You lean towards the side you think is up.','Du lener deg mot siden du tror er opp.')},
   {h:T('Graveyard spiral','Dødsspiralen'),eq:T('long turn feels level · nose drops · pulling tightens it','lang sving føles plan · nesen faller · å trekke strammer den'),d:T('Level the wings on the attitude indicator first, then the pitch.','Rett opp vingene på horisonten først, så pitch.')},
   {h:T('Somatogravic illusion','Somatogravisk illusjon'),eq:T('forward acceleration feels like pitch-up','akselerasjon fremover føles som nese opp'),d:T('At night on take-off or go-around the pilot pushes down into the ground. Trust the AI.','Om natten ved avgang eller go-around skyver piloten ned mot bakken. Stol på horisonten.')},
   {h:T('Approach illusions','Innflygingsillusjoner'),eq:T('upslope, narrow, black hole, haze, featureless → you fly low','oppoverbakke, smal, svart hull, dis, uten kjennetegn → du flyr lavt'),d:T('A downslope or wide runway does the opposite: you fly high. Use the PAPI or the glide path.','En nedoverbakke eller bred bane gjør motsatt: du flyr høyt. Bruk PAPI eller glidebanen.')}],
  trap:[
   [T('You will feel a slow roll.','Du merker en langsom rull.'),T('Not below the threshold.','Ikke under terskelen.')],
   [T('In a long level turn your ear knows you are turning.','I en lang plan sving vet øret at du svinger.'),T('After 10–20 s it feels level.','Etter 10–20 s føles det plant.')],
   [T('Acceleration on a go-around feels like descending.','Akselerasjon i en go-around føles som å synke.'),T('It feels like <b>climbing</b>.','Det føles som å <b>stige</b>.')],
   [T('An upsloping runway makes you fly high.','En bane i oppoverbakke gjør at du flyr høyt.'),T('You feel high and fly <b>low</b>.','Du føler deg høy og flyr <b>lavt</b>.')],
   [T('A narrow runway makes you feel low.','En smal bane får deg til å føle deg lav.'),T('You feel <b>high</b> and fly low.','Du føler deg <b>høy</b> og flyr lavt.')]]},
 teach:{h:T('When your body lies to you','Når kroppen lyver for deg'),lvl:LVL,need:NEED,
  obj:T('explain how the inner ear works and fails, recognise the leans, the graveyard spiral and the somatogravic illusion, and name the approach illusions.','forklare hvordan det indre øret virker og svikter, kjenne igjen the leans, dødsspiralen og den somatogravisk illusjonen, og nevne innflygingsillusjonene.'),
  flow:[
   {h:T('Hook: eyes closed in a swivel chair','Åpning: lukkede øyne i en kontorstol'),min:4,ask:T('Spin a student slowly, then stop: which way do they feel turning?','Snurr en elev sakte, stopp: hvilken vei føler de at de svinger?')},
   {h:T('The leans: slow roll','The leans: langsom rull'),min:7,go:V('leans',0),to:'#explore'},
   {h:T('Brisk roll','Rask rull'),min:4,go:V('leans',1),to:'#explore'},
   {h:T('Graveyard spiral','Dødsspiralen'),min:8,ask:T('Why does pulling back make it worse?','Hvorfor blir det verre av å trekke?'),go:V('spiral'),to:'#explore'},
   {h:T('False climb on the go-around','Falsk stigning i go-around'),min:8,go:V('soma'),to:'#explore'},
   {h:T('Approach illusions','Innflygingsillusjoner'),min:8,go:V('app'),to:'#explore'},
   QUIZ],
  myth:[
   [T('Experienced pilots do not get disoriented.','Erfarne piloter blir ikke desorienterte.'),T('Everyone does; the experienced ones trust the instruments.','Alle blir det; de erfarne stoler på instrumentene.')],
   [T('You can fly by feel in cloud for a short while.','Du kan fly etter følelsen i sky en liten stund.'),T('Studies of VFR pilots in cloud show control loss within minutes.','Studier av VFR-piloter i sky viser tap av kontroll innen minutter.')],
   [T('A visual approach needs no instruments.','En visuell innflyging trenger ingen instrumenter.'),T('At night and over featureless ground, use the PAPI and glide path.','Om natten og over terreng uten kjennetegn, bruk PAPI og glidebane.')]],
  q:[
   [T('Which organ senses angular acceleration?','Hvilket organ kjenner vinkelakselerasjon?'),T('The semicircular canals.','Buegangene.')],
   [T('Black-hole approach: high or low?','Innflyging mot et svart hull: høyt eller lavt?'),T('Low.','Lavt.')],
   [T('First action in a graveyard spiral?','Første handling i en dødsspiral?'),T('Level the wings on the attitude indicator.','Rett opp vingene på horisonten.')]]}},

/* =============================== HUMAN PERFORMANCE =============================== */
humanperf:{model:'#hpVp',
 deep:{lo:[['040',T('Human performance: information processing, workload, stress, fatigue, TEM, CRM','Menneskelig ytelse: informasjonsbehandling, arbeidsbelastning, stress, tretthet, TEM, CRM')]],
  f:[
   {h:T('Arousal and performance','Aktivering og ytelse'),eq:T('inverted U (Yerkes–Dodson)','omvendt U (Yerkes–Dodson)'),d:T('Too little: boredom and missed cues. Too much: tunnel vision and errors.','For lite: kjedsomhet og oversette tegn. For mye: tunnelsyn og feil.')},
   {h:T('Attention and workload','Oppmerksomhet og arbeidsbelastning'),eq:T('limited channel · task switching costs time','begrenset kapasitet · oppgavebytte koster tid'),d:T('Brief early, prepare in quiet phases, so the peak never exceeds capacity.','Brif tidlig, forbered i rolige faser, så toppen aldri overstiger kapasiteten.')},
   {h:T('Startle and surprise','Skvett og overraskelse'),eq:T('seconds of degraded performance · pause, assess, act','sekunder med redusert ytelse · stopp, vurder, handle'),d:T('Fly the aircraft first; the startle passes.','Fly flyet først; skvetten går over.')},
   {h:T('Fatigue','Tretthet'),eq:T('circadian low 02–06 · 17 h awake ≈ 0.05 % BAC · 24 h ≈ 0.1 %','døgnrytmebunn 02–06 · 17 t våken ≈ 0,5 ‰ · 24 t ≈ 1 ‰'),d:T('Only sleep fixes it; caffeine masks it briefly.','Bare søvn løser det; koffein maskerer det en kort stund.')},
   {h:'TEM',eq:T('threats → errors → undesired aircraft states','trusler → feil → uønskede flytilstander'),d:T('Countermeasures: briefings, SOPs, monitoring and cross-checking, speaking up.','Mottiltak: brifinger, SOP-er, overvåking og kryssjekk, si fra.')},
   {h:T('Alcohol','Alkohol'),eq:T('EU limit for crew 0.2 ‰','EU-grense for besetning 0,2 ‰'),d:T('Plan the time; the body clears ≈ 0.1–0.15 ‰ per hour, regardless of coffee or sleep.','Planlegg tiden; kroppen forbrenner ≈ 0,1–0,15 ‰ per time, uansett kaffe eller søvn.')}],
  trap:[
   [T('More arousal always means better performance.','Mer aktivering betyr alltid bedre ytelse.'),T('It is an <b>inverted U</b>.','Det er en <b>omvendt U</b>.')],
   [T('Experience makes you immune to startle.','Erfaring gjør deg immun mot skvett.'),T('No one is; training shortens it.','Ingen er det; trening forkorter den.')],
   [T('Coffee cures fatigue.','Kaffe kurerer tretthet.'),T('It masks it briefly; only sleep cures it.','Den maskerer den en kort stund; bare søvn kurerer den.')],
   [T('Errors mean a bad pilot.','Feil betyr en dårlig pilot.'),T('Errors are normal; managing them is the skill.','Feil er normalt; å håndtere dem er ferdigheten.')],
   [T('Humans can multitask.','Mennesker kan multitaske.'),T('We switch between tasks, with a cost each time.','Vi bytter mellom oppgaver, med en kostnad hver gang.')]]},
 teach:{h:T('The pilot as a system','Piloten som et system'),lvl:LVL,need:NEED,
  obj:T('explain how workload, startle and fatigue reduce performance, and use TEM to catch threats and errors before they become an undesired state.','forklare hvordan arbeidsbelastning, skvett og tretthet reduserer ytelsen, og bruke TEM til å fange trusler og feil før de blir en uønsket tilstand.'),
  flow:[
   {h:T('Hook: a late runway change','Åpning: et sent banebytte'),min:4,ask:T('Where does the workload peak, and what could you have done earlier?','Hvor topper arbeidsbelastningen, og hva kunne du gjort tidligere?'),go:V('wl',1),to:'#explore'},
   {h:T('A normal flight','En normal tur'),min:5,go:V('wl',0),to:'#explore'},
   {h:T('The same, briefed early','Det samme, brifet tidlig'),min:7,go:V('wl',2),to:'#explore'},
   {h:T('Startle on short final','Skvett på kort finale'),min:7,go:V('wl',3),to:'#explore'},
   {h:T('Fatigue and the body clock','Tretthet og døgnrytmen'),min:8,ask:T('Duty starts 05:00 after 4 h sleep: what changes?','Tjenesten starter kl. 05 etter 4 t søvn: hva endres?'),go:V('fat',4),to:'#explore'},
   {h:T('Threat and error management','Trussel- og feilhåndtering'),min:8,go:V('tem'),to:'#explore'},
   QUIZ],
  myth:[
   [T('Good pilots do not make mistakes.','Gode piloter gjør ikke feil.'),T('Good pilots catch them.','Gode piloter fanger dem.')],
   [T('Speaking up is impolite.','Å si fra er uhøflig.'),T('It is part of the job, whatever the rank.','Det er en del av jobben, uansett rang.')],
   [T('I can push through tiredness.','Jeg kan presse meg gjennom tretthet.'),T('Fatigue hides itself: you are the worst judge of your own state.','Tretthet skjuler seg selv: du er den dårligste til å vurdere din egen tilstand.')]],
  q:[
   [T('What is the circadian low?','Hva er døgnrytmebunnen?'),T('About 02:00–06:00, when alertness is lowest.','Rundt kl. 02–06, når årvåkenheten er lavest.')],
   [T('First step after a startle?','Første steg etter en skvett?'),T('Fly the aircraft: pause, assess, act.','Fly flyet: stopp, vurder, handle.')],
   [T('Give one TEM countermeasure.','Gi ett mottiltak i TEM.'),T('A thorough briefing, SOPs, cross-checking or speaking up.','En grundig brifing, SOP-er, kryssjekk eller å si fra.')]]}}
});
})();
