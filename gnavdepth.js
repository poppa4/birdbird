/* NORDAP – gnavdepth.js: Deep dive and Instructor content for the General navigation labs (EASA 061).
   Read by depthkit.js. Course steps are clicked through '#acTr [data-s="n"]'. Every string EN/NO. */
(function(){
'use strict';
const T=(en,no)=>({en,no});
const QUIZ={h:T('Close with the quiz','Avslutt med quizen'),min:3,say:T('Run the quiz together: let the class vote before you reveal each answer.','Ta quizen sammen: la klassen stemme før du viser svaret.'),go:[],to:'#quiz',gol:T('Go to the quiz','Gå til quizen')};
const TRY={h:T('Try it together','Prøv sammen'),min:6,say:T('Do the tasks on the board; one student drives the model.','Gjør oppgavene på tavla; én elev styrer modellen.'),go:[],to:'#try',gol:T('Go to Try it','Gå til Prøv selv')};
const NEED=T('projector, the lab open','projektor, labben åpen'), LVL=T('PPL → ATPL','PPL → ATPL');
const S=n=>['#acTr [data-s="'+n+'"]'];
window.DEPTHDATA=Object.assign(window.DEPTHDATA||{},{

/* =============================== THE EARTH =============================== */
'gnav-earth':{model:'#acVp',
 deep:{lo:[['061 01',T('Basics of navigation: the Earth, position, distance','Grunnleggende navigasjon: jorden, posisjon, distanse')]],
  f:[
   {h:T('The nautical mile','Nautisk mil'),eq:T('1 nm = 1′ of great-circle arc = 1852 m ≈ 6076 ft · 1° = 60 nm','1 nm = 1′ storsirkelbue = 1852 m ≈ 6076 ft · 1° = 60 nm'),d:T('That is why latitude converts straight to distance along a meridian.','Derfor kan breddegrad regnes rett om til distanse langs en meridian.'),ex:T('59° N to 69° N along a meridian: 10 × 60 = 600 nm.','59° N til 69° N langs en meridian: 10 × 60 = 600 nm.')},
   {h:T('Departure','Departure (øst–vest-distanse)'),eq:T('dep (nm) = dlong (′) × cos lat','dep (nm) = dlong (′) × cos bredde'),d:T('Meridians converge, so a degree of longitude shrinks towards the poles.','Meridianene møtes, så en lengdegrad blir kortere mot polene.'),ex:T('10° of longitude at 60° N: 600 × 0.5 = 300 nm.','10° lengde ved 60° N: 600 × 0,5 = 300 nm.')},
   {h:T('Shape of the Earth','Jordens form'),eq:T('oblate spheroid · flattening ≈ 1/298 · equatorial diameter ≈ 23 nm longer','flattrykt kule · flattrykking ≈ 1/298 · ekvatordiameteren ≈ 23 nm lengre'),d:T('Navigation sums usually treat it as a sphere; WGS-84 is the reference for GNSS.','Navigasjonsregning bruker som regel en kule; WGS-84 er referansen for GNSS.')},
   {h:T('Great circle and rhumb line','Storsirkel og loksodrom'),eq:T('GC: shortest, track changes · RL: constant track, longer','Storsirkel: kortest, kursen endres · Loksodrom: fast kurs, lengre'),d:T('The great circle always lies on the polar side of the rhumb line. Meridians and the equator are both.','Storsirkelen ligger alltid på polsiden av loksodromen. Meridianer og ekvator er begge deler.')},
   {h:T('Convergency and conversion angle','Konvergens og konverteringsvinkel'),eq:T('conv = Δlong × sin(mean lat) · CA = ½ conv','konv = Δlengde × sin(middelbredde) · KV = ½ konv'),d:T('Convergency is the change of great-circle track between two meridians; the conversion angle is the difference between the GC and rhumb-line tracks at either end.','Konvergens er endringen i storsirkelkurs mellom to meridianer; konverteringsvinkelen er forskjellen mellom storsirkel- og loksodromkurs i hver ende.'),ex:T('Δlong 20° at mean lat 60°: conv ≈ 17.3°, CA ≈ 8.7°.','Δlengde 20° ved middelbredde 60°: konv ≈ 17,3°, KV ≈ 8,7°.')}],
  trap:[
   [T('A rhumb line is the shortest route.','En loksodrom er korteste vei.'),T('The <b>great circle</b> is.','<b>Storsirkelen</b> er det.')],
   [T('One degree of longitude is always 60 nm.','En lengdegrad er alltid 60 nm.'),T('Only on the equator: × cos lat.','Bare ved ekvator: × cos bredde.')],
   [T('The great circle lies on the equator side of the rhumb line.','Storsirkelen ligger på ekvatorsiden av loksodromen.'),T('On the <b>polar</b> side.','På <b>polsiden</b>.')],
   [T('Convergency = Δlong × cos lat.','Konvergens = Δlengde × cos bredde.'),T('× <b>sin</b> of the mean latitude.','× <b>sin</b> til middelbredden.')],
   [T('Parallels of latitude are great circles.','Breddesirkler er storsirkler.'),T('Only the equator; the others are small circles.','Bare ekvator; de andre er småsirkler.')],
   [T('The polar diameter is the longer one.','Poldiameteren er den lengste.'),T('The <b>equatorial</b> diameter is ≈ 23 nm longer.','<b>Ekvatordiameteren</b> er ≈ 23 nm lengre.')]]},
 teach:{h:T('Where on Earth are we?','Hvor på jorden er vi?'),lvl:LVL,need:NEED,
  obj:T('give a position in latitude and longitude, turn arcs into distances, and explain why the shortest route is not a straight line on most charts.','angi en posisjon i bredde og lengde, regne buer om til distanser, og forklare hvorfor korteste vei ikke er en rett linje på de fleste kart.'),
  flow:[
   {h:T('Hook: Oslo to New York over Greenland','Åpning: Oslo–New York over Grønland'),min:4,ask:T('Why does the flight go so far north?','Hvorfor går flyet så langt nord?'),go:S(3)},
   {h:T('The shape of the Earth','Jordens form'),min:4,go:S(0)},
   {h:T('Latitude and longitude','Bredde og lengde'),min:6,ask:T('Give the position of Gardermoen roughly.','Angi Gardermoens posisjon omtrent.'),go:S(1)},
   {h:T('Great and small circles','Stor- og småsirkler'),min:5,go:S(2)},
   {h:T('Great circle or rhumb line','Storsirkel eller loksodrom'),min:6,go:S(3)},
   {h:T('The nautical mile','Nautisk mil'),min:4,ask:T('How far is it from 60° N to the North Pole?','Hvor langt er det fra 60° N til Nordpolen?'),go:S(4)},
   {h:T('Departure','Departure'),min:6,ask:T('10° of longitude along 60° N: how many nm?','10° lengde langs 60° N: hvor mange nm?'),go:S(5)},
   {h:T('Convergency','Konvergens'),min:5,go:S(6)},
   TRY,QUIZ],
  myth:[
   [T('A straight line on the chart is the shortest way.','En rett linje på kartet er korteste vei.'),T('Depends on the projection; on a Mercator chart the shortest way is curved.','Avhenger av projeksjonen; på et Mercator-kart er korteste vei buet.')],
   [T('A nautical mile is just a longer statute mile.','En nautisk mil er bare en lengre landmil.'),T('It is defined by the Earth: one minute of arc.','Den er definert av jorden: ett bueminutt.')],
   [T('Flying due east follows a great circle.','Å fly rett øst følger en storsirkel.'),T('Only on the equator; elsewhere east is a rhumb line along a parallel.','Bare ved ekvator; ellers er øst en loksodrom langs en breddesirkel.')]],
  q:[
   [T('Distance from 62° N to 65° N on the same meridian?','Distanse fra 62° N til 65° N på samme meridian?'),T('3 × 60 = 180 nm.','3 × 60 = 180 nm.')],
   [T('Departure for 4° of longitude at 60° N?','Departure for 4° lengde ved 60° N?'),T('240 × 0.5 = 120 nm.','240 × 0,5 = 120 nm.')],
   [T('Which is the only parallel that is a great circle?','Hvilken breddesirkel er en storsirkel?'),T('The equator.','Ekvator.')],
   [T('Convergency between 010° E and 020° E at 60° N?','Konvergens mellom 010° Ø og 020° Ø ved 60° N?'),T('10 × sin 60 ≈ 8.7°.','10 × sin 60 ≈ 8,7°.')]]}},

/* =============================== DIRECTION AND THE COMPASS =============================== */
'gnav-direction':{model:'#acVp',
 deep:{lo:[['061 01',T('Direction: true, magnetic, compass','Retning: rettvisende, magnetisk, kompass')],['061 02',T('Magnetism and compasses','Magnetisme og kompass')]],
  f:[
   {h:'T → V → M → D → C',eq:T('East is least, west is best (for V and D)','Øst trekkes fra, vest legges til (for V og D)'),d:T('Variation depends on where you are; deviation on the aircraft and its heading.','Misvisning avhenger av hvor du er; deviasjon av flyet og kursen.'),ex:T('TH 090, var 5° E → MH 085; dev 2° W → CH 087.','RK 090, misv. 5° Ø → MK 085; dev. 2° V → KK 087.')},
   {h:T('Isogonals','Isogoner'),eq:T('lines of equal variation · agonic line = 0°','linjer med lik misvisning · agonisk linje = 0°'),d:T('Variation changes slowly over the years; charts print the year and the annual change.','Misvisningen endres sakte over årene; kartene oppgir året og den årlige endringen.')},
   {h:T('The Earth’s field','Jordens magnetfelt'),eq:T('H strongest at the magnetic equator, zero at the poles · dip 0° → 90°','H sterkest ved magnetisk ekvator, null ved polene · inklinasjon 0° → 90°'),d:T('The compass only uses the horizontal component H, so it becomes unreliable near the magnetic poles.','Kompasset bruker bare den horisontale komponenten H, så det blir upålitelig nær de magnetiske polene.')},
   {h:T('Acceleration errors','Akselerasjonsfeil'),eq:'ANDS (NH): Accelerate North, Decelerate South',d:T('Greatest on east/west headings, zero on north/south. Reversed in the southern hemisphere.','Størst på øst/vest-kurser, null på nord/sør. Motsatt på sørlig halvkule.')},
   {h:T('Turning errors','Svingfeil'),eq:'UNOS (NH): Undershoot North, Overshoot South',d:T('Greatest on north/south headings. Turning to north, roll out before the compass shows north; to south, after.','Størst på nord/sør-kurser. Sving mot nord: rett opp før kompasset viser nord; mot sør: etter.')},
   {h:T('Deviation','Deviasjon'),eq:T('aircraft magnetism · compass swing · deviation card','flyets magnetisme · kompassjustering · deviasjonskort'),d:T('A compass swing removes what it can; the deviation card shows what is left, per heading.','En kompassjustering fjerner det den kan; deviasjonskortet viser resten, per kurs.')}],
  trap:[
   [T('Variation east: add it to get magnetic.','Østlig misvisning: legg til for å få magnetisk.'),T('<b>Subtract</b>: east is least.','<b>Trekk fra</b>: øst trekkes fra.')],
   [T('Deviation depends on where you are.','Deviasjon avhenger av hvor du er.'),T('It depends on the <b>aircraft and heading</b>; variation depends on location.','Den avhenger av <b>flyet og kursen</b>; misvisning avhenger av stedet.')],
   [T('Acceleration errors are greatest heading north.','Akselerasjonsfeil er størst på nordlig kurs.'),T('Greatest on <b>east/west</b> headings.','Størst på <b>øst/vest</b>-kurser.')],
   [T('Turning to north, roll out when the compass shows north.','Ved sving mot nord, rett opp når kompasset viser nord.'),T('Roll out <b>before</b> (undershoot north).','Rett opp <b>før</b> (undershoot north).')],
   [T('Dip is greatest at the magnetic equator.','Inklinasjonen er størst ved magnetisk ekvator.'),T('Zero there, 90° at the magnetic poles.','Null der, 90° ved de magnetiske polene.')],
   [T('The agonic line is where variation is largest.','Den agoniske linjen er der misvisningen er størst.'),T('It is where variation is <b>zero</b>.','Det er der misvisningen er <b>null</b>.')]]},
 teach:{h:T('Which north?','Hvilken nord?'),lvl:LVL,need:NEED,
  obj:T('convert between true, magnetic and compass, and predict the compass errors in turns and accelerations.','regne mellom rettvisende, magnetisk og kompass, og forutsi kompassfeilene i svinger og akselerasjon.'),
  flow:[
   {h:T('Hook: three norths','Åpning: tre nord'),min:4,ask:T('The runway is 01, the chart says 010°T. Why do they differ?','Banen er 01, kartet sier 010° rettvisende. Hvorfor er de ulike?'),go:S(0)},
   {h:T('True north','Rettvisende nord'),min:5,go:S(0)},
   {h:T('Variation','Misvisning'),min:8,ask:T('TH 250, var 4° E: magnetic heading?','RK 250, misv. 4° Ø: magnetisk kurs?'),go:S(1)},
   {h:T('Deviation','Deviasjon'),min:6,go:S(2)},
   {h:T('The Earth’s field and dip','Jordens felt og inklinasjon'),min:6,go:S(3)},
   {h:T('Turning and acceleration errors','Sving- og akselerasjonsfeil'),min:8,ask:T('Accelerating on 090 in Norway: which way does the compass swing?','Akselerasjon på 090 i Norge: hvilken vei svinger kompasset?'),go:S(4)},
   TRY,QUIZ],
  myth:[
   [T('The compass points to the North Pole.','Kompasset peker mot Nordpolen.'),T('To the magnetic north pole, through the local field, plus the aircraft’s own deviation.','Mot den magnetiske nordpolen, gjennom det lokale feltet, pluss flyets egen deviasjon.')],
   [T('The compass is accurate in a turn.','Kompasset er nøyaktig i en sving.'),T('Only in straight, unaccelerated flight.','Bare i rett, uakselerert flyging.')],
   [T('Variation is fixed for ever.','Misvisningen er fast for alltid.'),T('It drifts every year; check the chart date.','Den endres hvert år; sjekk kartets dato.')]],
  q:[
   [T('MH 180, var 3° W: true heading?','MK 180, misv. 3° V: rettvisende kurs?'),T('177°T (west is best: M = T + W, so T = M − W).','177° rettvisende (vest legges til: M = R + V, så R = M − V).')],
   [T('Decelerating on 270 in the NH: compass shows?','Retardasjon på 270 på nordlig halvkule: kompasset viser?'),T('A turn towards south (ANDS).','En sving mot sør (ANDS).')],
   [T('Turning left onto 360 from 270: when do you roll out?','Venstresving fra 270 til 360: når retter du opp?'),T('Before the compass shows north (undershoot).','Før kompasset viser nord (undershoot).')],
   [T('Why is the compass poor near the magnetic poles?','Hvorfor er kompasset dårlig nær de magnetiske polene?'),T('The horizontal component H is weak and dip is steep.','Den horisontale komponenten H er svak og inklinasjonen bratt.')]]}},

/* =============================== TIME =============================== */
'gnav-time':{model:'#acVp',
 deep:{lo:[['061 01',T('Time: arc and time, UTC, LMT, standard time, sunrise, sunset, twilight','Tid: bue og tid, UTC, LMT, standardtid, soloppgang, solnedgang, skumring')]],
  f:[
   {h:T('Arc and time','Bue og tid'),eq:'360° = 24 h · 15° = 1 h · 1° = 4 min · 15′ = 1 min · 1′ = 4 s',d:T('The Earth turns 15° an hour.','Jorden roterer 15° i timen.'),ex:T('10° 45′ E: 40 min + 3 min = 43 min ahead of UTC in LMT.','10° 45′ Ø: 40 min + 3 min = 43 min foran UTC i lokal middeltid.')},
   {h:'UTC · LMT · standard',eq:T('LMT = UTC + longitude east (in time)','LMT = UTC + østlig lengde (i tid)'),d:T('Standard (zone) time is set by law: Norway UTC+1, summer UTC+2. Aviation uses UTC.','Standardtid (sonetid) er fastsatt ved lov: Norge UTC+1, sommer UTC+2. Luftfarten bruker UTC.')},
   {h:T('Date line','Datolinjen'),eq:T('westbound: add a day · eastbound: subtract','vestover: legg til en dag · østover: trekk fra'),d:T('It roughly follows 180°.','Den følger omtrent 180°.')},
   {h:T('Seasons','Årstider'),eq:T('declination ±23.4° · Arctic Circle 66° 34′ N','deklinasjon ±23,4° · polarsirkelen 66° 34′ N'),d:T('Midsummer sun at midnight: altitude = lat + 23.4° − 90°.','Midnattssolens høyde ved sommersolverv: bredde + 23,4° − 90°.')},
   {h:T('Twilight','Skumring'),eq:T('civil 6° · nautical 12° · astronomical 18° below the horizon','sivil 6° · nautisk 12° · astronomisk 18° under horisonten'),d:T('SERA night: from the end of evening civil twilight to the start of morning civil twilight. Twilight lasts longer at high latitude.','Natt etter SERA: fra slutten av sivil kveldsskumring til starten av sivil morgenskumring. Skumringen varer lenger på høye bredder.'),ex:T('Midsummer, Oslo (59.9° N): sun 6.6° below at midnight, so a short night. Trondheim (63.4° N): no night at all.','Sankthans, Oslo (59,9° N): solen 6,6° under ved midnatt, så en kort natt. Trondheim (63,4° N): ingen natt i det hele tatt.')}],
  trap:[
   [T('Going east, local time gets earlier.','Østover blir lokal tid tidligere.'),T('<b>Later</b>.','<b>Senere</b>.')],
   [T('Westbound over the date line: subtract a day.','Vestover over datolinjen: trekk fra en dag.'),T('<b>Add</b> a day.','<b>Legg til</b> en dag.')],
   [T('1° of longitude = 1 hour.','1° lengde = 1 time.'),T('<b>4 minutes</b>.','<b>4 minutter</b>.')],
   [T('SERA night begins at sunset.','Natt etter SERA begynner ved solnedgang.'),T('At the end of evening <b>civil twilight</b>.','Ved slutten av sivil <b>kveldsskumring</b>.')],
   [T('Twilight is longest near the equator.','Skumringen er lengst nær ekvator.'),T('Shortest there; longest at high latitude.','Kortest der; lengst på høye bredder.')],
   [T('Day and night are equal at the solstices.','Dag og natt er like lange ved solverv.'),T('At the <b>equinoxes</b>.','Ved <b>jevndøgn</b>.')]]},
 teach:{h:T('Time, sun and night','Tid, sol og natt'),lvl:LVL,need:NEED,
  obj:T('convert between arc and time, UTC and local time, and work out when night begins for VFR.','regne mellom bue og tid, UTC og lokal tid, og finne ut når natten begynner for VFR.'),
  flow:[
   {h:T('Hook: a June evening in Trondheim','Åpning: en junikveld i Trondheim'),min:4,ask:T('When does night start for VFR there?','Når begynner natten for VFR der?'),go:S(3)},
   {h:T('Arc and time','Bue og tid'),min:7,ask:T('Bergen 5° 13′ E: LMT minus UTC?','Bergen 5° 13′ Ø: LMT minus UTC?'),go:S(0)},
   {h:T('UTC and local time','UTC og lokal tid'),min:8,go:S(1)},
   {h:T('Seasons and day length','Årstider og dagslengde'),min:8,go:S(2)},
   {h:T('Twilight and night','Skumring og natt'),min:8,go:S(3)},
   TRY,QUIZ],
  myth:[
   [T('Night is when it gets dark.','Natt er når det blir mørkt.'),T('For SERA it starts at the end of evening civil twilight.','Etter SERA starter den ved slutten av sivil kveldsskumring.')],
   [T('Summer time changes UTC.','Sommertid endrer UTC.'),T('UTC never changes; only local time does.','UTC endres aldri; bare lokal tid gjør det.')],
   [T('The midnight sun starts exactly at the Arctic Circle.','Midnattssolen starter nøyaktig ved polarsirkelen.'),T('Refraction lets you see it a little south of it too.','Lysbrytning gjør at du ser den litt sør for den også.')]],
  q:[
   [T('Convert 20° 30′ of arc to time.','Gjør om 20° 30′ bue til tid.'),T('1 h 22 min.','1 t 22 min.')],
   [T('12:00 UTC: local mean time at 30° E?','12:00 UTC: lokal middeltid ved 30° Ø?'),T('14:00 LMT.','14:00 LMT.')],
   [T('Which twilight defines SERA night?','Hvilken skumring definerer natt etter SERA?'),T('Civil twilight (sun 6° below the horizon).','Sivil skumring (solen 6° under horisonten).')],
   [T('Why is there no night in Trondheim at midsummer?','Hvorfor er det ingen natt i Trondheim ved sankthans?'),T('The sun never gets more than 6° below the horizon: 63.4 + 23.4 − 90 ≈ −3°.','Solen kommer aldri mer enn 6° under horisonten: 63,4 + 23,4 − 90 ≈ −3°.')]]}},

/* =============================== CHARTS =============================== */
'gnav-charts':{model:'#acVp',
 deep:{lo:[['061 03',T('Charts: scale, projections, Mercator, Lambert, polar stereographic, grid','Kart: målestokk, projeksjoner, Mercator, Lambert, polarstereografisk, grid')]],
  f:[
   {h:T('Scale','Målestokk'),eq:T('chart length = Earth distance × scale','kartlengde = distanse på jorden × målestokk'),d:T('1:500 000 means 1 cm on the chart is 5 km on the ground.','1:500 000 betyr at 1 cm på kartet er 5 km på bakken.'),ex:T('1:1 000 000: 10 cm = 100 km ≈ 54 nm.','1:1 000 000: 10 cm = 100 km ≈ 54 nm.')},
   {h:T('Conformal','Konform'),eq:T('angles correct at every point · scale equal in all directions at a point','vinkler riktige i hvert punkt · målestokken lik i alle retninger i et punkt'),d:T('All aviation charts are conformal (orthomorphic). Area is not kept.','Alle luftfartskart er konforme (ortomorfe). Arealet beholdes ikke.')},
   {h:'Mercator',eq:T('scale ∝ sec lat · rhumb lines straight · GC curved (concave to the equator)','målestokk ∝ sec bredde · loksodromer rette · storsirkler buet (konkave mot ekvator)'),d:T('Good near the equator, useless near the poles.','God nær ekvator, ubrukelig nær polene.'),ex:T('Scale at 60° is twice the equator scale.','Målestokken ved 60° er dobbel av ved ekvator.')},
   {h:T('Lambert conformal conic','Lambert konform kjegleprojeksjon'),eq:T('scale exact on the standard parallels · smaller between · larger outside · n = sin(parallel of origin)','målestokken riktig på standardparallellene · mindre mellom · større utenfor · n = sin(origoparallellen)'),d:T('A great circle is nearly a straight line; chart convergency = Δlong × n. The standard chart for mid-latitudes.','En storsirkel er nesten en rett linje; kartkonvergens = Δlengde × n. Standardkartet på midlere bredder.')},
   {h:T('Polar stereographic','Polarstereografisk'),eq:T('correct at the pole, expanding outwards · n = 1, convergence = Δlong','riktig ved polen, øker utover · n = 1, konvergens = Δlengde'),d:T('Used with grid navigation at high latitude, where true north changes fast along a track.','Brukes med gridnavigasjon på høye bredder, der rettvisende nord endrer seg raskt langs ruten.')}],
  trap:[
   [T('On Mercator a straight line is the shortest route.','På Mercator er en rett linje korteste vei.'),T('It is a <b>rhumb line</b>; the great circle is curved.','Det er en <b>loksodrom</b>; storsirkelen er buet.')],
   [T('Lambert scale is exact everywhere.','Lambert-målestokken er riktig overalt.'),T('Only on the <b>standard parallels</b>.','Bare på <b>standardparallellene</b>.')],
   [T('Between the standard parallels the scale is larger.','Mellom standardparallellene er målestokken større.'),T('<b>Smaller</b> (contracted).','<b>Mindre</b>.')],
   [T('Conformal means equal area.','Konform betyr likt areal.'),T('It keeps <b>angles and local shape</b>, not area.','Den beholder <b>vinkler og lokal form</b>, ikke areal.')],
   [T('Mercator scale shrinks towards the poles.','Mercator-målestokken minker mot polene.'),T('It <b>grows</b> with sec lat.','Den <b>øker</b> med sec bredde.')],
   [T('Polar stereographic convergence = Δlong × sin lat.','Polarstereografisk konvergens = Δlengde × sin bredde.'),T('= Δlong (n = 1).','= Δlengde (n = 1).')]]},
 teach:{h:T('Flattening the Earth','Å gjøre jorden flat'),lvl:LVL,need:NEED,
  obj:T('use a chart scale, say what each projection keeps and loses, and pick the right chart for the job.','bruke en kartmålestokk, si hva hver projeksjon beholder og mister, og velge riktig kart til jobben.'),
  flow:[
   {h:T('Hook: Greenland on the classroom map','Åpning: Grønland på klasseromskartet'),min:4,ask:T('Why does Greenland look as big as Africa?','Hvorfor ser Grønland like stort ut som Afrika?'),go:S(2)},
   {h:T('Scale','Målestokk'),min:6,ask:T('1:500 000, 8 cm on the chart: how many nm?','1:500 000, 8 cm på kartet: hvor mange nm?'),go:S(0)},
   {h:T('What a projection keeps and loses','Hva en projeksjon beholder og mister'),min:6,go:S(1)},
   {h:'Mercator',min:7,go:S(2)},
   {h:'Lambert',min:8,ask:T('Where is the scale exact?','Hvor er målestokken riktig?'),go:S(3)},
   {h:T('Polar stereographic and grid','Polarstereografisk og grid'),min:7,go:S(4)},
   TRY,QUIZ],
  myth:[
   [T('Every chart shows true distances.','Alle kart viser riktige distanser.'),T('Only near the lines where the scale is exact.','Bare nær linjene der målestokken er riktig.')],
   [T('Draw a straight line, fly the heading.','Tegn en rett linje, fly kursen.'),T('On a Lambert chart the true track changes along a long great-circle line; measure it at the mid-meridian.','På et Lambert-kart endrer rettvisende kurs seg langs en lang storsirkellinje; mål den ved midtmeridianen.')],
   [T('Mercator is a bad projection.','Mercator er en dårlig projeksjon.'),T('It is perfect for constant headings near the equator; it is just wrong for the poles.','Den er perfekt for faste kurser nær ekvator; den er bare feil for polene.')]],
  q:[
   [T('1:250 000: what is 4 cm on the ground?','1:250 000: hva er 4 cm på bakken?'),T('10 km ≈ 5.4 nm.','10 km ≈ 5,4 nm.')],
   [T('On Mercator, how does a great circle look?','Hvordan ser en storsirkel ut på Mercator?'),T('Curved, concave towards the equator.','Buet, konkav mot ekvator.')],
   [T('Lambert with parallel of origin 60°: chart convergency for 10° Δlong?','Lambert med origoparallell 60°: kartkonvergens for 10° Δlengde?'),T('10 × sin 60 ≈ 8.7°.','10 × sin 60 ≈ 8,7°.')],
   [T('Why grid navigation near the pole?','Hvorfor gridnavigasjon nær polen?'),T('True north changes quickly along the track; grid north stays the same.','Rettvisende nord endrer seg raskt langs ruten; gridnord er den samme.')]]}},

/* =============================== DEAD RECKONING (GENNAV) =============================== */
gennav:{model:'#acVp',
 deep:{lo:[['061 04',T('Dead-reckoning navigation: speeds, wind triangle, 1 in 60, gradients','Dødregning: farter, vindtrekant, 1 i 60, gradienter')],['061 05',T('In-flight navigation: PET, PNR, fixing','Navigasjon under flyging: PET, PNR, posisjonsbestemmelse')]],
  f:[
   {h:'IAS → CAS → EAS → TAS → Mach',eq:T('TAS ≈ CAS + 2 % per 1000 ft','TAS ≈ CAS + 2 % per 1000 ft'),d:T('Instrument and position error give CAS; compressibility gives EAS; density gives TAS.','Instrument- og posisjonsfeil gir CAS; kompressibilitet gir EAS; tetthet gir TAS.'),ex:T('CAS 150 kt at 8000 ft: ≈ 150 × 1.16 ≈ 174 kt TAS.','CAS 150 kt i 8000 ft: ≈ 150 × 1,16 ≈ 174 kt TAS.')},
   {h:T('Wind correction angle','Vindkorreksjonsvinkel'),eq:T('WCA ≈ crosswind / TAS × 60 · max drift ≈ W / TAS × 60','VKV ≈ sidevind / TAS × 60 · maks avdrift ≈ W / TAS × 60'),d:T('Heading and TAS plus wind give track and ground speed.','Kurs og TAS pluss vind gir track og groundspeed.'),ex:T('20 kt crosswind at 120 kt TAS: ≈ 10°.','20 kt sidevind ved 120 kt TAS: ≈ 10°.')},
   {h:T('Head- and crosswind','Mot- og sidevind'),eq:T('XW = W sin θ · HW = W cos θ · 30° ½ · 45° 0.7 · 60° 0.9','SV = W sin θ · MV = W cos θ · 30° ½ · 45° 0,7 · 60° 0,9'),d:T('The clock code for quick mental sums.','Klokkemetoden for rask hoderegning.'),ex:T('20 kt at 30° off the runway: 10 kt across, 17 kt along.','20 kt 30° fra banen: 10 kt på tvers, 17 kt langs.')},
   {h:T('1 in 60','1 i 60'),eq:T('TE = off × 60 / gone · CA = off × 60 / to go · alter TE + CA','TE = avvik × 60 / fløyet · CA = avvik × 60 / igjen · endre TE + CA'),d:T('1 nm off after 60 nm is 1°.','1 nm ute etter 60 nm er 1°.'),ex:T('4 nm left after 40 nm, 80 nm to go: TE 6°, CA 3°: alter 9° right for the destination.','4 nm til venstre etter 40 nm, 80 nm igjen: TE 6°, CA 3°: endre 9° til høyre mot målet.')},
   {h:T('Descent gradients','Nedstigningsgradienter'),eq:T('ROD = gradient (ft/nm) × GS / 60 · 3° ≈ 318 ft/nm ≈ GS × 5','Synk = gradient (ft/nm) × GS / 60 · 3° ≈ 318 ft/nm ≈ GS × 5'),d:T('Top of descent: 3 nm per 1000 ft on a 3° path.','Toppen av nedstigningen: 3 nm per 1000 ft på en 3° bane.'),ex:T('GS 140 kt on 3°: ≈ 700 ft/min.','GS 140 kt på 3°: ≈ 700 ft/min.')},
   {h:'PET',eq:'D<sub>PET</sub> = D × H / (O + H)',d:T('Depends only on distance and ground speeds out (O) and home (H). It moves into wind.','Avhenger bare av distanse og groundspeed ut (O) og hjem (H). Den flytter seg mot vinden.'),ex:T('D 400 nm, O 200, H 250: 400 × 250 / 450 ≈ 222 nm.','D 400 nm, O 200, H 250: 400 × 250 / 450 ≈ 222 nm.')},
   {h:'PNR',eq:'T<sub>PNR</sub> = E × H / (O + H)',d:T('Depends on safe endurance E. Distance = T × O.','Avhenger av sikker utholdenhet E. Distanse = T × O.'),ex:T('E 4 h, O 200, H 250: T ≈ 2.22 h = 2 h 13 min, ≈ 444 nm.','E 4 t, O 200, H 250: T ≈ 2,22 t = 2 t 13 min, ≈ 444 nm.')}],
  trap:[
   [T('TAS is lower than CAS at altitude.','TAS er lavere enn CAS i høyden.'),T('<b>Higher</b>: thinner air.','<b>Høyere</b>: tynnere luft.')],
   [T('PET depends on fuel.','PET avhenger av drivstoff.'),T('Only on distance and ground speeds; <b>PNR</b> depends on endurance.','Bare av distanse og groundspeed; <b>PNR</b> avhenger av utholdenhet.')],
   [T('A headwind outbound moves the PET towards departure.','Motvind utover flytter PET mot avgangsstedet.'),T('It moves it <b>further out</b> (into wind).','Den flytter den <b>lenger ut</b> (mot vinden).')],
   [T('To regain track, alter by the track error.','For å komme tilbake på track, endre med track error.'),T('TE only makes you parallel; add the closing angle.','TE gjør deg bare parallell; legg til closing angle.')],
   [T('A 3° path needs the same rate of descent at any speed.','En 3° bane krever samme synk ved enhver fart.'),T('ROD ≈ GS × 5.','Synk ≈ GS × 5.')],
   [T('With no wind PET is at the start.','Uten vind er PET ved start.'),T('Halfway.','Halvveis.')]]},
 teach:{h:T('Dead reckoning: the navigator’s toolkit','Dødregning: navigatørens verktøykasse'),lvl:LVL,need:NEED,
  obj:T('turn IAS into TAS, solve the wind triangle, correct with 1 in 60, plan a descent and find PET and PNR.','gjøre IAS om til TAS, løse vindtrekanten, korrigere med 1 i 60, planlegge en nedstigning og finne PET og PNR.'),
  flow:[
   {h:T('Hook: drifting off track','Åpning: driver ut av track'),min:3,ask:T('4 nm off after 40 nm: how many degrees, and what now?','4 nm ute etter 40 nm: hvor mange grader, og hva nå?'),go:['#vtabs [data-v="off"]'],to:'#explore'},
   {h:T('Speeds','Farter'),min:5,go:S(0)},
   {h:T('The wind triangle','Vindtrekanten'),min:7,ask:T('20 kt crosswind at 120 kt TAS: WCA?','20 kt sidevind ved 120 kt TAS: VKV?'),go:['#vtabs [data-v="solve"]','#pre [data-s="1"]'],to:'#explore'},
   {h:T('Head and crosswind','Mot- og sidevind'),min:4,go:S(2)},
   {h:T('1 in 60','1 i 60'),min:7,go:['#vtabs [data-v="off"]'],to:'#explore'},
   {h:T('Descent planning','Nedstigningsplanlegging'),min:5,ask:T('FL100 to 1000 ft on 3°: where do you start down?','FL100 til 1000 ft på 3°: hvor starter du ned?'),go:S(5)},
   {h:'PET · PNR',min:8,ask:T('One engine out: does the PET move?','Én motor ute: flytter PET seg?'),go:['#vtabs [data-v="pet"]','#casePre [data-c="oei"]'],to:'#explore'},
   TRY,QUIZ],
  myth:[
   [T('Ground speed is what the ASI shows.','Groundspeed er det fartsmåleren viser.'),T('The ASI shows IAS; ground speed needs TAS and wind.','Fartsmåleren viser IAS; groundspeed krever TAS og vind.')],
   [T('PET and PNR are the same thing.','PET og PNR er det samme.'),T('PET: equal time on or back. PNR: the last point you can still get back.','PET: lik tid videre eller tilbake. PNR: siste punkt du fortsatt kan komme tilbake fra.')],
   [T('Turn back to the track by the error angle.','Snu tilbake til track med feilvinkelen.'),T('That only parallels it; double it to regain track, or add CA for the destination.','Det gir bare parallell kurs; doble den for å komme tilbake på track, eller legg til CA for målet.')]],
  q:[
   [T('CAS 120 kt at 10 000 ft: approx TAS?','CAS 120 kt i 10 000 ft: omtrentlig TAS?'),T('≈ 120 × 1.2 = 144 kt.','≈ 120 × 1,2 = 144 kt.')],
   [T('Wind 45° off the nose at 30 kt: crosswind?','Vind 45° fra nesen, 30 kt: sidevind?'),T('≈ 21 kt (0.7 × 30).','≈ 21 kt (0,7 × 30).')],
   [T('GS 160 kt on a 3° glide path: ROD?','GS 160 kt på 3° glidebane: synk?'),T('≈ 800 ft/min.','≈ 800 ft/min.')],
   [T('D 300 nm, GS out 150, home 200: PET?','D 300 nm, GS ut 150, hjem 200: PET?'),T('300 × 200 / 350 ≈ 171 nm.','300 × 200 / 350 ≈ 171 nm.')]]}}
});
})();
