/* NORDAP – perfdepth.js: Deep dive and Instructor content for Mass and balance (031), Performance (032),
   Flight planning (033) and Winter operations (071). Read by depthkit.js. Every string EN/NO. */
(function(){
'use strict';
const T=(en,no)=>({en,no});
const QUIZ={h:T('Close with the quiz','Avslutt med quizen'),min:3,say:T('Run the quiz together: let the class vote before you reveal each answer.','Ta quizen sammen: la klassen stemme før du viser svaret.'),go:[],to:'#quiz',gol:T('Go to the quiz','Gå til quizen')};
const TRY={h:T('Try it together','Prøv sammen'),min:6,say:T('Do the tasks on the board; one student drives the model.','Gjør oppgavene på tavla; én elev styrer modellen.'),go:[],to:'#try',gol:T('Go to Try it','Gå til Prøv selv')};
const NEED=T('projector, the lab open','projektor, labben åpen'), LVL=T('PPL → ATPL','PPL → ATPL');
const S=n=>['#acTr [data-s="'+n+'"]'];
const C=(c,n)=>['#acTabs [data-c="'+c+'"]','#acTr [data-s="'+n+'"]'];
const V=(v,p)=>['#vtabs [data-v="'+v+'"]'].concat(p==null?[]:['#pre [data-s="'+p+'"]']);
window.DEPTHDATA=Object.assign(window.DEPTHDATA||{},{

/* =============================== MASS AND BALANCE =============================== */
massbalance:{model:'#mbVp',
 deep:{lo:[['031',T('Mass and balance: definitions, limits, CG, loading, trim sheet','Masse og balanse: definisjoner, grenser, tyngdepunkt, lasting, trimskjema')]],
  f:[
   {h:T('The mass chain','Massekjeden'),eq:'BEM → DOM → ZFM → TOM → LM',d:T('BEM + crew and equipment = DOM; + traffic load = ZFM; + fuel = ramp mass; − taxi = TOM; − trip = LM. Check each against its limit (MZFM, MTOM, MLM).','BEM + besetning og utstyr = DOM; + trafikklast = ZFM; + drivstoff = rampemasse; − taxi = TOM; − tur = LM. Sjekk hver mot sin grense (MZFM, MTOM, MLM).')},
   {h:T('CG','Tyngdepunkt'),eq:'CG = Σ (mass × arm) / Σ mass',d:T('Every load has an arm from the datum; its moment is mass × arm.','Hver last har en arm fra referansepunktet; momentet er masse × arm.')},
   {h:'% MAC',eq:'% MAC = (CG − LEMAC) / MAC × 100',d:T('Jets give CG limits in % of the mean aerodynamic chord.','Jetfly oppgir tyngdepunktsgrenser i % av middelkorden.'),ex:T('CG 18.4 m, LEMAC 17.0 m, MAC 4.2 m: 33 % MAC.','Tyngdepunkt 18,4 m, LEMAC 17,0 m, MAC 4,2 m: 33 % MAC.')},
   {h:T('Moving a load','Å flytte last'),eq:'ΔCG = m × d / M',d:T('Only the moved mass and distance count; the total mass stays the same.','Bare massen som flyttes og distansen teller; totalmassen er den samme.'),ex:T('100 kg moved 10 m in a 50 000 kg aircraft: ΔCG = 0.02 m.','100 kg flyttet 10 m i et fly på 50 000 kg: ΔCG = 0,02 m.')},
   {h:T('Fuel mass','Drivstoffmasse'),eq:T('kg = litres × SG · Jet A-1 ≈ 0.8 · AVGAS ≈ 0.72','kg = liter × SG · Jet A-1 ≈ 0,8 · AVGAS ≈ 0,72'),d:T('Always plan in mass; volume changes with temperature.','Planlegg alltid i masse; volum endres med temperatur.'),ex:T('10 000 l at 0.8: 8000 kg.','10 000 l ved 0,8: 8000 kg.')},
   {h:T('Standard masses','Standardmasser'),eq:T('all adult 84 kg · child 35 kg (≥ 30 seats)','voksen 84 kg · barn 35 kg (≥ 30 seter)'),d:T('Use actual masses when standard values would mislead (e.g. a sports team).','Bruk faktiske masser når standardverdier blir misvisende (f.eks. et idrettslag).')},
   {h:T('Floor limits','Gulvgrenser'),eq:T('area load (kg/m²) · running load (kg/m)','arealbelastning (kg/m²) · løpende last (kg/m)'),d:T('A heavy item on a small footprint needs a spreader board.','En tung gjenstand på liten flate trenger en lastfordeler.')}],
  trap:[
   [T('MZFM protects the landing gear.','MZFM beskytter understellet.'),T('It protects the <b>wing root</b>: fuel in the wings relieves bending.','Den beskytter <b>vingeroten</b>: drivstoff i vingene avlaster bøyningen.')],
   [T('Burning fuel always moves the CG forward.','Forbrent drivstoff flytter alltid tyngdepunktet frem.'),T('It depends on where the tanks are.','Det avhenger av hvor tankene er.')],
   [T('Traffic load includes fuel.','Trafikklast inkluderer drivstoff.'),T('Passengers, baggage and cargo only.','Bare passasjerer, bagasje og last.')],
   [T('DOM includes the payload.','DOM inkluderer nyttelasten.'),T('No: BEM + crew, their baggage and operating items.','Nei: BEM + besetning, deres bagasje og operativt utstyr.')],
   [T('Moving cargo aft moves the CG forward.','Å flytte last bakover flytter tyngdepunktet frem.'),T('It moves it <b>aft</b>.','Det flytter det <b>bakover</b>.')],
   [T('In limits at take-off, in limits all flight.','Innenfor grensene ved avgang, innenfor hele turen.'),T('Check ZFM and landing too.','Sjekk ZFM og landing også.')]]},
 teach:{h:T('Mass and balance: will it fly safely?','Masse og balanse: flyr den trygt?'),lvl:LVL,need:NEED,
  obj:T('build the mass chain, compute the CG and % MAC, move loads to fix an out-of-limit CG, and read a trim sheet.','bygge massekjeden, regne tyngdepunkt og % MAC, flytte last for å rette et tyngdepunkt utenfor grensene, og lese et trimskjema.'),
  flow:[
   {h:T('Hook: the ferry flight','Åpning: fergeflyvningen'),min:4,ask:T('Empty cabin, full fuel: is the CG still fine?','Tom kabin, fulle tanker: er tyngdepunktet fortsatt greit?'),go:V('env',3),to:'#explore'},
   {h:T('How it connects','Hvordan det henger sammen'),min:6,go:V('link',0),to:'#explore'},
   {h:T('The masses','Massene'),min:7,ask:T('Which limit protects the wing root?','Hvilken grense beskytter vingeroten?'),go:V('mass'),to:'#explore'},
   {h:T('Balance: moments','Balanse: momenter'),min:7,go:V('bal',0),to:'#explore'},
   {h:T('Nose-heavy','Nesetung'),min:5,go:V('env',1),to:'#explore'},
   {h:T('Tail-heavy','Haletung'),min:5,ask:T('How much cargo must move forward?','Hvor mye last må flyttes frem?'),go:V('env',2),to:'#explore'},
   {h:T('The cargo hold','Lasterommet'),min:5,go:V('cargo'),to:'#explore'},
   QUIZ],
  myth:[
   [T('If it is under MTOM, it is fine.','Er den under MTOM, er det greit.'),T('The CG and the other mass limits matter just as much.','Tyngdepunktet og de andre massegrensene er like viktige.')],
   [T('Passengers weigh what the standard says.','Passasjerer veier det standarden sier.'),T('Standard masses are averages; use actual masses when they clearly differ.','Standardmasser er gjennomsnitt; bruk faktiske masser når de klart avviker.')],
   [T('CG only matters for big aircraft.','Tyngdepunktet betyr bare noe for store fly.'),T('A light aircraft is even more sensitive to where people sit.','Et lett fly er enda mer følsomt for hvor folk sitter.')]],
  q:[
   [T('CG 12.6 m, LEMAC 11.0 m, MAC 4.0 m: % MAC?','Tyngdepunkt 12,6 m, LEMAC 11,0 m, MAC 4,0 m: % MAC?'),T('40 %.','40 %.')],
   [T('200 kg moved 5 m aft in a 20 000 kg aircraft: ΔCG?','200 kg flyttet 5 m bakover i et fly på 20 000 kg: ΔCG?'),T('0.05 m aft.','0,05 m bakover.')],
   [T('What is ZFM?','Hva er ZFM?'),T('DOM + traffic load: everything except usable fuel.','DOM + trafikklast: alt unntatt brukbart drivstoff.')],
   [T('5000 l Jet A-1 at 0.8: mass?','5000 l Jet A-1 ved 0,8: masse?'),T('4000 kg.','4000 kg.')]]}},

/* =============================== PERFORMANCE =============================== */
performance:{model:'#pfVp',
 deep:{lo:[['032',T('Performance: take-off, climb, landing (CS-25 / Class A, Class B)','Ytelse: avgang, stigning, landing (CS-25 / klasse A, klasse B)')]],
  f:[
   {h:T('Take-off speeds','Avgangsfarter'),eq:'VMCG ≤ V1 ≤ VR ≤ V2 · V1 ≤ VMBE · V2 ≥ 1.13 VSR, ≥ 1.1 VMCA',d:T('V1: the last moment to start a reject, and the first to continue. VR ≥ 1.05 VMCA.','V1: siste øyeblikk for å starte en avbrutt avgang, og første for å fortsette. VR ≥ 1,05 VMCA.')},
   {h:T('Declared distances','Deklarerte distanser'),eq:'TODA = TORA + clearway · ASDA = TORA + stopway',d:T('Required must fit available: TOR ≤ TORA, TOD ≤ TODA, ASD ≤ ASDA. Clearway credit ≤ ½ TORA.','Påkrevd må passe i tilgjengelig: TOR ≤ TORA, TOD ≤ TODA, ASD ≤ ASDA. Clearway telles maks ½ TORA.')},
   {h:T('What lengthens the take-off','Hva gjør avgangen lengre'),eq:T('mass² · density altitude · tailwind · uphill · wet · contamination','masse² · tetthetshøyde · medvind · oppoverbakke · våt · forurensning'),d:T('Plan with no more than 50 % of the headwind and at least 150 % of the tailwind.','Planlegg med maks 50 % av motvinden og minst 150 % av medvinden.'),ex:T('+10 % mass ≈ +20 % take-off distance.','+10 % masse ≈ +20 % avgangsdistanse.')},
   {h:T('Wet runway','Våt bane'),eq:T('screen height 15 ft (35 ft dry) · lower V1','skjermhøyde 15 ft (35 ft tørt) · lavere V1'),d:T('A lower V1 protects the stop; the lower screen height accepts a shorter continued take-off.','Lavere V1 beskytter stoppet; lavere skjermhøyde aksepterer en kortere fortsatt avgang.')},
   {h:T('Climb gradients (OEI)','Stigegradienter (én motor ute)'),eq:T('2nd segment: twin 2.4 % · three 2.7 % · four 3.0 % · net = gross − 0.8 % (twin)','2. segment: tomotors 2,4 % · tre 2,7 % · fire 3,0 % · netto = brutto − 0,8 % (tomotors)'),d:T('The net path must clear obstacles by 35 ft.','Nettobanen må klare hindringer med 35 ft.')},
   {h:T('Landing','Landing'),eq:T('dry: required = actual / 0.6 · wet: × 1.15','tørr: påkrevd = faktisk / 0,6 · våt: × 1,15'),d:T('Jets must stop within 60 % of the landing distance available on a dry runway.','Jetfly må stoppe innen 60 % av tilgjengelig landingsdistanse på tørr bane.'),ex:T('Actual 1200 m: required 2000 m dry, 2300 m wet.','Faktisk 1200 m: påkrevd 2000 m tørr, 2300 m våt.')}],
  trap:[
   [T('V1 is the rotation speed.','V1 er rotasjonsfarten.'),T('That is VR; V1 is the decision speed.','Det er VR; V1 er beslutningsfarten.')],
   [T('Clearway adds to ASDA.','Clearway legges til ASDA.'),T('<b>Stopway</b> adds to ASDA; clearway to TODA.','<b>Stopway</b> legges til ASDA; clearway til TODA.')],
   [T('You may plan with the full headwind.','Du kan planlegge med full motvind.'),T('50 % of headwind, 150 % of tailwind.','50 % av motvind, 150 % av medvind.')],
   [T('Wet-runway screen height is 35 ft.','Skjermhøyden på våt bane er 35 ft.'),T('<b>15 ft</b>.','<b>15 ft</b>.')],
   [T('Required landing distance = actual distance.','Påkrevd landingsdistanse = faktisk distanse.'),T('Actual ÷ 0.6 on a dry runway.','Faktisk ÷ 0,6 på tørr bane.')],
   [T('2.4 % is the all-engine second-segment gradient.','2,4 % er gradienten i 2. segment med alle motorer.'),T('It is the <b>one-engine-out</b> requirement for twins.','Det er kravet med <b>én motor ute</b> for tomotors.')]]},
 teach:{h:T('Performance: will it fit the runway?','Ytelse: får vi plass på banen?'),lvl:T('ATPL','ATPL'),need:NEED,
  obj:T('define the take-off speeds and declared distances, predict what hot, high, wet and tailwind do, and apply the climb and landing rules.','definere avgangsfartene og de deklarerte distansene, forutsi hva varmt, høyt, vått og medvind gjør, og bruke reglene for stigning og landing.'),
  flow:[
   {h:T('Hook: a short runway','Åpning: en kort bane'),min:4,ask:T('What do stopway and clearway buy you?','Hva gir stopway og clearway deg?'),go:V('to',4),to:'#explore'},
   {h:T('The speeds','Fartene'),min:7,go:V('spd',0),to:'#explore'},
   {h:T('Take-off on a standard day','Avgang på en standarddag'),min:6,go:V('to',0),to:'#explore'},
   {h:T('Hot and high','Varmt og høyt'),min:6,go:V('to',1),to:'#explore'},
   {h:T('Wet runway','Våt bane'),min:5,ask:T('Why does V1 go down?','Hvorfor går V1 ned?'),go:V('to',2),to:'#explore'},
   {h:T('Tailwind 10 kt','Medvind 10 kt'),min:4,go:V('to',3),to:'#explore'},
   {h:T('Climb-out','Utstigning'),min:5,go:V('climb',0),to:'#explore'},
   {h:T('Landing','Landing'),min:5,go:V('land',0),to:'#explore'},
   QUIZ],
  myth:[
   [T('V1 is a speed you can reject above.','V1 er en fart du kan avbryte over.'),T('Above V1 you go, unless the aircraft cannot fly.','Over V1 fortsetter du, med mindre flyet ikke kan fly.')],
   [T('Performance is only about the engines.','Ytelse handler bare om motorene.'),T('Runway, slope, wind, temperature, surface and mass all count.','Bane, helning, vind, temperatur, overflate og masse teller alle.')],
   [T('A long runway means no planning.','En lang bane betyr ingen planlegging.'),T('Climb limits and obstacles can still limit the mass.','Stigegrenser og hindringer kan fortsatt begrense massen.')]],
  q:[
   [T('TORA 2000 m, clearway 400 m: TODA?','TORA 2000 m, clearway 400 m: TODA?'),T('2400 m.','2400 m.')],
   [T('Forecast tailwind 4 kt: what do you plan with?','Varslet medvind 4 kt: hva planlegger du med?'),T('6 kt (150 %).','6 kt (150 %).')],
   [T('Second-segment gradient, twin?','Gradient i 2. segment, tomotors?'),T('2.4 % (one engine out).','2,4 % (én motor ute).')],
   [T('Actual landing 1500 m, dry: required?','Faktisk landing 1500 m, tørt: påkrevd?'),T('2500 m.','2500 m.')]]}},

/* =============================== FLIGHT PLANNING PERFORMANCE =============================== */
flightplanning:{model:'#fpVp',
 deep:{lo:[['032',T('Climb, cruise and descent performance','Ytelse i stigning, marsj og nedstigning')],['033',T('Fuel planning','Drivstoffplanlegging')]],
  f:[
   {h:T('Ceilings','Tak'),eq:T('absolute: ROC 0 · service: 100 ft/min (piston), 500 ft/min (jet)','absolutt: stigning 0 · tjeneste: 100 ft/min (stempel), 500 ft/min (jet)'),d:T('Heavier and hotter lowers both.','Tyngre og varmere senker begge.')},
   {h:T('Specific range','Spesifikk rekkevidde'),eq:T('SR = TAS / FF (NAM/kg) · SGR = GS / FF','SR = TAS / FF (NAM/kg) · SGR = GS / FF'),d:T('The distance per kg of fuel: through the air, or over the ground with the wind.','Distansen per kg drivstoff: gjennom luften, eller over bakken med vinden.'),ex:T('TAS 450 kt, FF 2400 kg/h: 0.19 NAM/kg.','TAS 450 kt, FF 2400 kg/t: 0,19 NAM/kg.')},
   {h:T('Optimum altitude','Optimal høyde'),eq:T('rises as weight falls → step climbs','øker når vekten synker → trinnstigninger'),d:T('Too high: buffet margin and thrust limit; too low: higher fuel flow.','For høyt: buffetmargin og skyvegrense; for lavt: høyere forbruk.')},
   {h:T('Cost index','Kostnadsindeks'),eq:T('CI = time cost / fuel cost · CI 0 = max range','CI = tidskostnad / drivstoffkostnad · CI 0 = maks rekkevidde'),d:T('Higher CI flies faster and burns more fuel to save time.','Høyere CI flyr raskere og bruker mer drivstoff for å spare tid.')},
   {h:T('Fuel policy','Drivstoffpolicy'),eq:T('taxi + trip + contingency + alternate + final reserve + additional + extra','taxi + tur + kontingens + alternativ + endelig reserve + tillegg + ekstra'),d:T('Final reserve: 30 min (turbine) or 45 min (piston). Contingency typically 5 % of trip.','Endelig reserve: 30 min (turbin) eller 45 min (stempel). Kontingens typisk 5 % av tur.')},
   {h:T('Wind and range','Vind og rekkevidde'),eq:T('headwind: fly faster · tailwind: slightly slower','motvind: fly raskere · medvind: litt saktere'),d:T('The same logic as best glide in wind.','Samme logikk som beste glidefart i vind.')}],
  trap:[
   [T('The service ceiling is where you stop climbing.','Tjenestetaket er der du slutter å stige.'),T('That is the <b>absolute</b> ceiling.','Det er det <b>absolutte</b> taket.')],
   [T('Optimum altitude falls as fuel burns.','Optimal høyde synker når drivstoffet brennes.'),T('It <b>rises</b>.','Den <b>øker</b>.')],
   [T('Cost index 0 is the fastest.','Kostnadsindeks 0 er raskest.'),T('It is the <b>most economical</b> (max range).','Den er den <b>mest økonomiske</b> (maks rekkevidde).')],
   [T('Into a headwind, fly slower for range.','I motvind, fly saktere for rekkevidde.'),T('Fly <b>faster</b>.','Fly <b>raskere</b>.')],
   [T('Final reserve for jets is 45 minutes.','Endelig reserve for jetfly er 45 minutter.'),T('<b>30 min</b>; 45 min is for pistons.','<b>30 min</b>; 45 min gjelder stempelfly.')]]},
 teach:{h:T('Climb, cruise and fuel','Stigning, marsj og drivstoff'),lvl:LVL,need:NEED,
  obj:T('read climb and cruise performance, choose a cruise level, and build the fuel figure.','lese ytelse for stigning og marsj, velge marsjhøyde, og bygge drivstofftallet.'),
  flow:[
   {h:T('Hook: heavy and high','Åpning: tungt og høyt'),min:4,ask:T('Why can the heavy aircraft not reach FL390?','Hvorfor når ikke det tunge flyet FL390?'),go:V('climb',2),to:'#explore'},
   {h:T('Climb at sea level','Stigning ved havet'),min:7,go:V('climb',0),to:'#explore'},
   {h:T('Light and low','Lett og lavt'),min:5,go:V('climb',1),to:'#explore'},
   {h:T('Cruise: speed and level','Marsj: fart og høyde'),min:9,ask:T('Cost index 0 or 80 with a delay at the gate?','Kostnadsindeks 0 eller 80 når du er forsinket ved gaten?'),go:V('cruise',0),to:'#explore'},
   {h:T('Cruise heavy','Marsj tungt'),min:5,go:V('cruise',2),to:'#explore'},
   {h:T('Fuel','Drivstoff'),min:10,go:V('fuel',0),to:'#explore'},
   QUIZ],
  myth:[
   [T('Higher is always cheaper.','Høyere er alltid billigere.'),T('Only up to the optimum for today’s weight.','Bare opp til optimal høyde for dagens vekt.')],
   [T('Extra fuel is free insurance.','Ekstra drivstoff er gratis forsikring.'),T('It costs fuel to carry; take what the plan and judgement say.','Det koster drivstoff å bære; ta det planen og skjønnet sier.')],
   [T('Fly at max speed to save fuel into wind.','Fly maks fart for å spare drivstoff i motvind.'),T('Somewhat faster than best range, not maximum.','Litt raskere enn beste rekkevidde, ikke maks.')]],
  q:[
   [T('Final reserve, turbine aircraft?','Endelig reserve, turbinfly?'),T('30 min holding at 1500 ft above the aerodrome.','30 min venting i 1500 ft over flyplassen.')],
   [T('Service ceiling of a jet?','Tjenestetak for et jetfly?'),T('Where ROC falls to 500 ft/min.','Der stigningen faller til 500 ft/min.')],
   [T('What does a step climb do?','Hva gjør en trinnstigning?'),T('Follows the optimum altitude up as weight falls.','Følger optimal høyde opp når vekten synker.')]]}},

/* =============================== WINTER OPERATIONS =============================== */
'ops-winter':{model:'#acVp',
 deep:{lo:[['071',T('Special operational procedures: winter operations, de/anti-icing, contaminated runways','Spesielle operative prosedyrer: vinterdrift, avising/anti-ising, forurensede baner')]],
  f:[
   {h:T('Clean aircraft concept','Ren vinge-prinsippet'),eq:T('no frost, ice or snow on critical surfaces at take-off','ingen rim, is eller snø på kritiske flater ved avgang'),d:T('Exceptions only as the flight manual allows (e.g. limited underwing frost).','Unntak bare slik flyhåndboken tillater (f.eks. begrenset rim under vingen).')},
   {h:T('Fluids','Væsker'),eq:T('Type I de-ice (short HOT) · Type II/III/IV anti-ice (longer HOT)','Type I avising (kort HOT) · Type II/III/IV anti-ising (lengre HOT)'),d:T('Two-step: de-ice, then anti-ice within 3 min. HOT starts at the beginning of the final step. A pre-take-off contamination check if in doubt.','To trinn: avis, så anti-is innen 3 min. HOT starter ved begynnelsen av siste trinn. Sjekk for forurensning før avgang ved tvil.')},
   {h:T('Runway condition (GRF)','Banetilstand (GRF)'),eq:T('RWYCC 6 dry … 0 less than poor · per third of the runway','RWYCC 6 tørr … 0 dårligere enn dårlig · per tredjedel av banen'),d:T('5 good, 4 good to medium, 3 medium, 2 medium to poor, 1 poor, 0 less than poor.','5 god, 4 god til middels, 3 middels, 2 middels til dårlig, 1 dårlig, 0 dårligere enn dårlig.')},
   {h:T('Contaminated runway','Forurenset bane'),eq:T('> 25 % of the area covered by > 3 mm water/slush/snow, or ice/compacted snow','> 25 % av arealet dekket av > 3 mm vann/sludd/snø, eller is/hardpakket snø'),d:T('Use the contaminated-runway performance data and the RWYCC from the RCR/SNOWTAM.','Bruk ytelsesdata for forurenset bane og RWYCC fra RCR/SNOWTAM.')},
   {h:T('Aquaplaning','Vannplaning'),eq:T('V (kt) ≈ 9 √p (psi) spin-up · ≈ 7.7 √p locked wheel','V (kt) ≈ 9 √p (psi) roterende · ≈ 7,7 √p låst hjul'),d:T('Dynamic, viscous and reverted-rubber aquaplaning. Firm touchdown, early reversers, no locked wheels.','Dynamisk, viskøs og «reverted rubber»-vannplaning. Fast landing, tidlig reverser, ingen låste hjul.'),ex:T('Tyre 200 psi: ≈ 127 kt.','Dekk 200 psi: ≈ 127 kt.')}],
  trap:[
   [T('A little frost on the wing is fine.','Litt rim på vingen er greit.'),T('Clean aircraft concept: <b>remove it</b>.','Ren vinge-prinsippet: <b>fjern det</b>.')],
   [T('HOT starts when de-icing ends.','HOT starter når avisingen er ferdig.'),T('At the <b>start</b> of the final application.','Ved <b>start</b> av siste påføring.')],
   [T('Type I gives the longest holdover.','Type I gir lengst holdover.'),T('The <b>shortest</b>; Type IV the longest.','Den <b>korteste</b>; Type IV den lengste.')],
   [T('RWYCC 6 means poor braking.','RWYCC 6 betyr dårlig bremseeffekt.'),T('6 is <b>dry</b>; 0 is less than poor.','6 er <b>tørr</b>; 0 er dårligere enn dårlig.')],
   [T('Every tyre aquaplanes at the same speed.','Alle dekk vannplaner ved samme fart.'),T('It depends on <b>tyre pressure</b>: ≈ 9√p.','Den avhenger av <b>dekktrykk</b>: ≈ 9√p.')]]},
 teach:{h:T('Winter operations','Vinterdrift'),lvl:LVL,need:NEED,
  obj:T('apply the clean aircraft concept, choose and time de/anti-icing, read the runway condition code, and avoid aquaplaning.','bruke ren vinge-prinsippet, velge og tidsberegne avising/anti-ising, lese banetilstandskoden, og unngå vannplaning.'),
  flow:[
   {h:T('Hook: light snow at Gardermoen','Åpning: lett snø på Gardermoen'),min:4,ask:T('De-iced at 06:00, holding point at 06:25: can you go?','Avist kl. 06:00, ved venteposisjonen kl. 06:25: kan du dra?'),go:S(1)},
   {h:T('The clean aircraft concept','Ren vinge-prinsippet'),min:7,go:S(0)},
   {h:T('Fluids and holdover','Væsker og holdover'),min:10,go:S(1)},
   {h:T('Runway condition and braking','Banetilstand og bremsing'),min:10,ask:T('RWYCC 3/3/2: which third limits you?','RWYCC 3/3/2: hvilken tredjedel begrenser deg?'),go:S(2)},
   {h:T('Aquaplaning','Vannplaning'),min:6,go:S(3)},
   TRY,QUIZ],
  myth:[
   [T('Snow blows off on the take-off roll.','Snøen blåser av under avgangsrullingen.'),T('Not reliably: wet snow sticks and freezes.','Ikke pålitelig: våt snø fester seg og fryser.')],
   [T('Holdover tables are exact.','Holdover-tabeller er eksakte.'),T('They are guidance; heavy precipitation shortens them.','De er veiledning; kraftig nedbør forkorter dem.')],
   [T('Braking action good means like a dry runway.','God bremseeffekt betyr som tørr bane.'),T('Good (5) is still less than dry (6).','God (5) er fortsatt mindre enn tørr (6).')]],
  q:[
   [T('When does HOT start?','Når starter HOT?'),T('At the beginning of the final (anti-icing) application.','Ved begynnelsen av siste påføring (anti-ising).')],
   [T('Tyre pressure 144 psi: aquaplaning speed?','Dekktrykk 144 psi: vannplaningsfart?'),T('≈ 9 × 12 = 108 kt.','≈ 9 × 12 = 108 kt.')],
   [T('RWYCC for medium braking?','RWYCC for middels bremseeffekt?'),T('3.','3.')]]}},

/* =============================== FLIGHT PLANNING AND MONITORING =============================== */
fpm:{model:'#acVp',
 deep:{lo:[['033',T('Flight planning and monitoring: VFR and IFR planning, fuel, pre-flight, ICAO flight plan, in-flight monitoring','Flygeplanlegging og overvåking: VFR- og IFR-planlegging, drivstoff, forberedelser, ICAO-flygeplan, overvåking underveis')]],
  f:[
   {h:T('Cruising levels','Marsjhøyder'),eq:T('magnetic track 000–179: odd · 180–359: even · VFR + 500 ft','magnetisk track 000–179: odde · 180–359: like · VFR + 500 ft'),d:T('VFR semicircular rule applies above 3000 ft AGL.','VFR-regelen for halvsirkel gjelder over 3000 ft over bakken.'),ex:T('VFR, MT 250: 4500, 6500 …','VFR, MT 250: 4500, 6500 …')},
   {h:T('IFR minimum altitude (SERA)','IFR minstehøyde (SERA)'),eq:T('1000 ft above the highest obstacle within 8 km · 2000 ft over high terrain','1000 ft over høyeste hindring innen 8 km · 2000 ft over høyt terreng'),d:T('Use MEA, MOCA, MORA/grid MORA from the charts; correct for cold temperatures.','Bruk MEA, MOCA, MORA/grid MORA fra kartene; korriger for kulde.')},
   {h:T('Fuel stack','Drivstoffoppsett'),eq:T('taxi + trip + contingency + alternate + final reserve + additional + extra','taxi + tur + kontingens + alternativ + endelig reserve + tillegg + ekstra'),d:T('Isolated aerodrome (turbine): 2 h at normal cruise consumption above the destination, including final reserve.','Isolert flyplass (turbin): 2 t med normalt marsjforbruk over destinasjonen, inkludert endelig reserve.')},
   {h:T('Units','Enheter'),eq:T('kg = l × SG · lb = kg × 2.2 · 1 USG = 3.785 l','kg = l × SG · lb = kg × 2,2 · 1 USG = 3,785 l'),d:T('Most fuel mistakes are unit mistakes.','De fleste drivstoffeilene er enhetsfeil.'),ex:T('5000 l at 0.8: 4000 kg ≈ 8800 lb.','5000 l ved 0,8: 4000 kg ≈ 8800 lb.')},
   {h:T('Top of descent','Toppen av nedstigningen'),eq:T('3 nm per 1000 ft · ROD ≈ GS × 5','3 nm per 1000 ft · synk ≈ GS × 5'),d:T('Add distance for deceleration and tailwind.','Legg til distanse for nedbremsing og medvind.'),ex:T('FL350 to 1500 ft: ≈ 100 nm.','FL350 til 1500 ft: ≈ 100 nm.')},
   {h:T('ICAO flight plan','ICAO-flygeplan'),eq:T('Item 7 ident · 8 rules/type (I V Y Z) · 9 type/wake · 10 equipment · 13 dep/EOBT · 15 route · 16 dest/EET/altn · 18 other','Felt 7 kjennetegn · 8 regler/type (I V Y Z) · 9 type/vake · 10 utstyr · 13 avgang/EOBT · 15 rute · 16 dest/EET/altn · 18 annet'),d:T('Y = IFR first, then VFR; Z = VFR first. Update the plan if delayed more than 15 min.','Y = IFR først, så VFR; Z = VFR først. Oppdater planen ved mer enn 15 min forsinkelse.')},
   {h:T('In-flight fuel check','Drivstoffsjekk underveis'),eq:T('actual vs planned at each checkpoint · fuel at destination ≥ alternate + final reserve','faktisk mot planlagt ved hvert punkt · drivstoff ved destinasjon ≥ alternativ + endelig reserve'),d:T('A trend of extra burn early is a decision point, not a surprise at the end.','En trend med ekstra forbruk tidlig er et beslutningspunkt, ikke en overraskelse på slutten.')}],
  trap:[
   [T('The VFR semicircular rule uses true track.','VFR-halvsirkelregelen bruker rettvisende track.'),T('<b>Magnetic</b> track.','<b>Magnetisk</b> track.')],
   [T('VFR westbound: odd thousands + 500.','VFR vestover: odde tusen + 500.'),T('<b>Even</b> thousands + 500.','<b>Like</b> tusen + 500.')],
   [T('Contingency fuel is 10 % of trip.','Kontingensdrivstoff er 10 % av tur.'),T('Typically <b>5 %</b>.','Typisk <b>5 %</b>.')],
   [T('Item 8 Z means IFR first, then VFR.','Felt 8 Z betyr IFR først, så VFR.'),T('That is <b>Y</b>; Z is VFR first.','Det er <b>Y</b>; Z er VFR først.')],
   [T('A flight plan stays valid however late you are.','En flygeplan gjelder uansett hvor sent du er.'),T('Update it for delays over <b>15 min</b>.','Oppdater den ved forsinkelse over <b>15 min</b>.')]]},
 teach:{h:T('From chart to filed plan to arrival','Fra kart til innlevert plan til ankomst'),lvl:LVL,need:NEED,
  obj:T('plan a VFR and an IFR flight, build the fuel, file the ICAO flight plan, and monitor fuel and time en route.','planlegge en VFR- og en IFR-tur, bygge drivstoffet, levere ICAO-flygeplanen, og følge med på drivstoff og tid underveis.'),
  flow:[
   {h:T('Hook: 40 kg less than planned at the half-way point','Åpning: 40 kg mindre enn planlagt halvveis'),min:4,ask:T('What do you do now, not later?','Hva gjør du nå, ikke senere?'),go:C(5,0)},
   {h:T('VFR: chart, track, nav log','VFR: kart, track, navigasjonslogg'),min:8,go:C(0,2)},
   {h:T('Choosing the altitude','Velge høyden'),min:4,ask:T('VFR, MT 250, terrain 3000 ft: which level?','VFR, MT 250, terreng 3000 ft: hvilken høyde?'),go:C(0,3)},
   {h:T('IFR: minimum altitudes and levels','IFR: minstehøyder og nivåer'),min:6,go:C(1,0)},
   {h:T('Top of descent','Toppen av nedstigningen'),min:4,go:C(1,3)},
   {h:T('Fuel: the stack','Drivstoff: oppsettet'),min:7,go:C(2,0)},
   {h:T('Pre-flight: NOTAM and MET','Forberedelser: NOTAM og MET'),min:4,go:C(3,0)},
   {h:T('The ICAO flight plan','ICAO-flygeplanen'),min:5,go:C(4,0)},
   QUIZ],
  myth:[
   [T('Planning is done once you file.','Planleggingen er ferdig når du har levert.'),T('Monitoring en route is half the job.','Overvåking underveis er halve jobben.')],
   [T('More fuel always means safer.','Mer drivstoff betyr alltid tryggere.'),T('Within limits yes, but it costs performance and fuel: plan the right amount.','Innenfor grensene ja, men det koster ytelse og drivstoff: planlegg riktig mengde.')],
   [T('The GPS makes the nav log unnecessary.','GPS gjør navigasjonsloggen unødvendig.'),T('The log is your plan to check against when the GPS lies or fails.','Loggen er planen du sjekker mot når GPS-en lyver eller svikter.')]],
  q:[
   [T('IFR, MT 095: which levels?','IFR, MT 095: hvilke nivåer?'),T('Odd: FL70, 90, 110 …','Odde: FL70, 90, 110 …')],
   [T('FL240 to sea level: TOD distance?','FL240 til havnivå: avstand til TOD?'),T('≈ 72 nm.','≈ 72 nm.')],
   [T('Item 8 for IFR then VFR?','Felt 8 for IFR så VFR?'),T('Y.','Y.')],
   [T('Isolated aerodrome extra (turbine)?','Ekstra for isolert flyplass (turbin)?'),T('2 h at normal cruise consumption including final reserve.','2 t med normalt marsjforbruk inkludert endelig reserve.')]]}}
});
})();
