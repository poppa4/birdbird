/* NORDAP – rnavdepth.js: Deep dive and Instructor content for the Radio navigation labs (EASA 062, PANS-OPS).
   Read by depthkit.js. Every string EN/NO. */
(function(){
'use strict';
const T=(en,no)=>({en,no});
const QUIZ={h:T('Close with the quiz','Avslutt med quizen'),min:3,say:T('Run the quiz together: let the class vote before you reveal each answer.','Ta quizen sammen: la klassen stemme før du viser svaret.'),go:[],to:'#quiz',gol:T('Go to the quiz','Gå til quizen')};
const TRY={h:T('Try it together','Prøv sammen'),min:6,say:T('Do the tasks on the board; one student drives the model.','Gjør oppgavene på tavla; én elev styrer modellen.'),go:[],to:'#try',gol:T('Go to Try it','Gå til Prøv selv')};
const NEED=T('projector, the lab open','projektor, labben åpen'), LVL=T('PPL/IR → ATPL','PPL/IR → ATPL');
const S=n=>['#acTr [data-s="'+n+'"]'];
const VS=(c,n)=>['#acTabs [data-c="'+c+'"]','#acTr [data-s="'+n+'"]'];
window.DEPTHDATA=Object.assign(window.DEPTHDATA||{},{

/* =============================== RADIO WAVES =============================== */
'rnav-waves':{model:'#acVp',
 deep:{lo:[['062 01',T('Basic radio propagation theory','Grunnleggende radiobølgeteori')]],
  f:[
   {h:T('Frequency and wavelength','Frekvens og bølgelengde'),eq:'c = f · λ · λ (m) = 300 / f (MHz)',d:T('Antenna size follows the wavelength, which is why NDB masts are tall and VHF antennas small.','Antennestørrelsen følger bølgelengden, derfor er NDB-master høye og VHF-antenner små.'),ex:T('VOR 113 MHz: λ ≈ 2.7 m. NDB 350 kHz: λ ≈ 860 m.','VOR 113 MHz: λ ≈ 2,7 m. NDB 350 kHz: λ ≈ 860 m.')},
   {h:T('Bands and aids','Bånd og hjelpemidler'),eq:'LF/MF NDB · HF comms · VHF VOR, LOC, COM · UHF DME, GP, SSR, GNSS · SHF WX radar',d:T('VOR 108–117.975 MHz, LOC 108.1–111.95 (odd tenths), VHF COM 118–136.975, DME 962–1213 MHz, GP 329–335 MHz, SSR 1030/1090 MHz, GPS L1 1575.42 MHz, weather radar ≈ 9.3 GHz.','VOR 108–117,975 MHz, LOC 108,1–111,95 (odde tideler), VHF COM 118–136,975, DME 962–1213 MHz, GP 329–335 MHz, SSR 1030/1090 MHz, GPS L1 1575,42 MHz, værradar ≈ 9,3 GHz.')},
   {h:T('How waves travel','Hvordan bølgene går'),eq:T('ground wave (LF/MF) · sky wave (HF) · space wave (VHF and up)','bakkebølge (LF/MF) · romsbølge (HF) · direkte bølge (VHF og opp)'),d:T('Ground waves follow the curve of the Earth; sky waves bounce off the ionosphere with a skip zone; VHF and above go in straight lines.','Bakkebølger følger jordkrumningen; romsbølger reflekteres av ionosfæren med en død sone; VHF og høyere går rett.')},
   {h:T('Line-of-sight range','Rekkevidde i synslinje'),eq:'D (nm) ≈ 1.23 (√h<sub>tx</sub> + √h<sub>rx</sub>)  (ft)',d:T('Double the height gives only √2 the range.','Dobbel høyde gir bare √2 ganger rekkevidden.'),ex:T('FL100 to a sea-level station: 1.23 × 100 ≈ 123 nm.','FL100 til en stasjon ved havet: 1,23 × 100 ≈ 123 nm.')},
   {h:T('Night effect','Natteffekt'),eq:T('the D layer fades at night → LF/MF sky waves return','D-laget forsvinner om natten → LF/MF-romsbølger kommer tilbake'),d:T('Sky and ground waves from an NDB mix: the ADF needle wanders, worst around dusk and dawn.','Rom- og bakkebølger fra en NDB blandes: ADF-nålen vandrer, verst ved skumring og daggry.')}],
  trap:[
   [T('VHF reaches beyond the horizon.','VHF når forbi horisonten.'),T('Line of sight only.','Bare synslinje.')],
   [T('Higher frequency means longer wavelength.','Høyere frekvens betyr lengre bølgelengde.'),T('<b>Shorter</b>.','<b>Kortere</b>.')],
   [T('NDB range improves at night.','NDB-rekkevidden blir bedre om natten.'),T('Sky-wave interference makes it <b>less reliable</b>.','Interferens fra romsbølger gjør den <b>mindre pålitelig</b>.')],
   [T('Doubling altitude doubles VHF range.','Dobbel høyde dobler VHF-rekkevidden.'),T('× √2.','× √2.')],
   [T('The ionosphere reflects VHF.','Ionosfæren reflekterer VHF.'),T('It reflects <b>HF</b>; VHF passes through.','Den reflekterer <b>HF</b>; VHF går gjennom.')],
   [T('DME uses VHF.','DME bruker VHF.'),T('<b>UHF</b> (962–1213 MHz).','<b>UHF</b> (962–1213 MHz).')]]},
 teach:{h:T('Radio waves: why each aid lives where it does','Radiobølger: hvorfor hvert hjelpemiddel ligger der det ligger'),lvl:LVL,need:NEED,
  obj:T('relate frequency to wavelength, place each aid in its band, and predict range from propagation and height.','koble frekvens til bølgelengde, plassere hvert hjelpemiddel i sitt bånd, og forutsi rekkevidde fra utbredelse og høyde.'),
  flow:[
   {h:T('Hook: the VOR goes quiet behind the mountain','Åpning: VOR-en blir stille bak fjellet'),min:4,ask:T('Why does the NDB still work there?','Hvorfor virker NDB-en fortsatt der?'),go:S(2)},
   {h:T('Frequency and wavelength','Frekvens og bølgelengde'),min:7,go:S(0)},
   {h:T('Bands and the aids that use them','Bånd og hjelpemidlene som bruker dem'),min:8,go:S(1)},
   {h:T('How radio waves travel','Hvordan radiobølger går'),min:8,go:S(2)},
   {h:T('Line of sight','Synslinje'),min:7,ask:T('At FL100, how far can you receive a sea-level VOR?','I FL100, hvor langt kan du ta inn en VOR ved havet?'),go:S(3)},
   TRY,QUIZ],
  myth:[
   [T('Radio goes in straight lines.','Radio går i rette linjer.'),T('Only VHF and above; LF/MF follows the ground, HF bounces off the sky.','Bare VHF og høyere; LF/MF følger bakken, HF spretter fra himmelen.')],
   [T('More power always means more VHF range.','Mer effekt gir alltid lengre VHF-rekkevidde.'),T('The horizon limits it first.','Horisonten begrenser den først.')],
   [T('HF is just old-fashioned VHF.','HF er bare gammeldags VHF.'),T('It is the band that reaches over the horizon, which is why oceanic flights still carry it.','Det er båndet som når over horisonten, derfor har havkryssende fly det fortsatt.')]],
  q:[
   [T('Wavelength at 300 MHz?','Bølgelengde ved 300 MHz?'),T('1 m.','1 m.')],
   [T('Which band does DME use?','Hvilket bånd bruker DME?'),T('UHF.','UHF.')],
   [T('FL250 to a VOR at 900 ft: range?','FL250 til en VOR i 900 ft: rekkevidde?'),T('1.23 × (158 + 30) ≈ 231 nm.','1,23 × (158 + 30) ≈ 231 nm.')],
   [T('Why does the ADF wander at dusk?','Hvorfor vandrer ADF-en i skumringen?'),T('Night effect: sky waves return as the D layer fades.','Natteffekt: romsbølger kommer tilbake når D-laget forsvinner.')]]}},

/* =============================== NDB, ADF, VDF =============================== */
'rnav-ndb':{model:'#acVp',
 deep:{lo:[['062 02',T('Radio aids: ground D/F, NDB/ADF','Radiohjelpemidler: VDF, NDB/ADF')]],
  f:[
   {h:T('Relative to magnetic','Relativ til magnetisk'),eq:'QDM = MH + RB (− 360)',d:T('The ADF on a fixed card shows relative bearing; add the heading to get the bearing to the station.','ADF med fast skala viser relativ peiling; legg til kursen for peilingen til stasjonen.'),ex:T('MH 060, RB 330: QDM 030, QDR 210.','MK 060, RB 330: QDM 030, QDR 210.')},
   {h:T('Q-codes','Q-koder'),eq:T('QDM to (mag) · QDR from (mag) · QTE from (true) · QUJ to (true)','QDM til (mag) · QDR fra (mag) · QTE fra (rettv.) · QUJ til (rettv.)'),d:T('VDF classes: A ±2°, B ±5°, C ±10°.','VDF-klasser: A ±2°, B ±5°, C ±10°.')},
   {h:'RMI',eq:T('head = QDM · tail = QDR · card = heading','spiss = QDM · hale = QDR · skala = kurs'),d:T('The RMI does the addition for you.','RMI-en gjør addisjonen for deg.')},
   {h:T('NDB errors','NDB-feil'),eq:T('night · coastal refraction · mountain · thunderstorm · quadrantal · interference','natt · kystbrytning · fjell · tordenvær · kvadrantfeil · interferens'),d:T('Coastal refraction is least crossing the coast at 90° and worst at shallow angles. In a thunderstorm the needle may point at the CB. Accuracy ≈ ±5°.','Kystbrytning er minst når du krysser kysten i 90° og verst ved spisse vinkler. I tordenvær kan nålen peke mot CB-en. Nøyaktighet ≈ ±5°.')},
   {h:T('Homing and tracking','Homing og tracking'),eq:T('homing: nose on the needle → curved track into wind','homing: nesen på nålen → buet bane mot vinden'),d:T('Tracking needs a wind correction; with the correct WCA the needle sits that many degrees off the nose, opposite the drift.','Tracking krever vindkorreksjon; med riktig VKV står nålen så mange grader fra nesen, motsatt avdriften.')}],
  trap:[
   [T('The fixed-card ADF shows the magnetic bearing.','ADF med fast skala viser magnetisk peiling.'),T('It shows <b>relative</b> bearing; the RMI shows magnetic.','Den viser <b>relativ</b> peiling; RMI-en viser magnetisk.')],
   [T('QDR is the bearing to the station.','QDR er peilingen til stasjonen.'),T('QDR is <b>from</b> the station.','QDR er <b>fra</b> stasjonen.')],
   [T('Coastal refraction is worst crossing at 90°.','Kystbrytning er verst ved kryssing i 90°.'),T('<b>Least</b> at 90°, worst at shallow angles.','<b>Minst</b> i 90°, verst ved spisse vinkler.')],
   [T('Night effect is worst at noon.','Natteffekt er verst midt på dagen.'),T('Around <b>dusk and dawn</b>.','Rundt <b>skumring og daggry</b>.')],
   [T('Homing in a crosswind gives a straight track.','Homing i sidevind gir en rett bane.'),T('A <b>curved</b> track that ends into wind.','En <b>buet</b> bane som ender mot vinden.')],
   [T('The RMI tail shows QDM.','RMI-halen viser QDM.'),T('The tail shows <b>QDR</b>.','Halen viser <b>QDR</b>.')]]},
 teach:{h:T('NDB and ADF: where is the station?','NDB og ADF: hvor er stasjonen?'),lvl:LVL,need:NEED,
  obj:T('convert relative to magnetic bearings, read an RMI, and list the NDB errors and when they bite.','regne relativ peiling om til magnetisk, lese en RMI, og liste NDB-feilene og når de slår til.'),
  flow:[
   {h:T('Hook: the needle points at the storm','Åpning: nålen peker mot stormen'),min:4,ask:T('Can you trust the ADF now?','Kan du stole på ADF-en nå?'),go:S(3)},
   {h:T('VDF: the ground finds you','VDF: bakken finner deg'),min:7,go:S(0)},
   {h:T('ADF: relative bearing','ADF: relativ peiling'),min:9,ask:T('MH 300, RB 090: QDM?','MK 300, RB 090: QDM?'),go:S(1)},
   {h:T('The RMI','RMI-en'),min:7,go:S(2)},
   {h:T('NDB errors','NDB-feil'),min:8,go:S(3)},
   TRY,QUIZ],
  myth:[
   [T('The ADF needle shows the way to fly.','ADF-nålen viser veien å fly.'),T('It shows where the station is; flying the nose onto it is homing, not tracking.','Den viser hvor stasjonen er; å legge nesen på den er homing, ikke tracking.')],
   [T('The NDB is as accurate as a VOR.','NDB er like nøyaktig som VOR.'),T('≈ ±5° and many error sources; VOR is more accurate.','≈ ±5° og mange feilkilder; VOR er mer nøyaktig.')],
   [T('QDM and QDR are the same line.','QDM og QDR er samme linje.'),T('Same line, opposite directions: they differ by 180°.','Samme linje, motsatt retning: de skiller seg med 180°.')]],
  q:[
   [T('MH 150, RB 040: QDM and QDR?','MK 150, RB 040: QDM og QDR?'),T('QDM 190, QDR 010.','QDM 190, QDR 010.')],
   [T('VDF class B accuracy?','Nøyaktighet for VDF klasse B?'),T('±5°.','±5°.')],
   [T('Crossing the coast at 20°: what error?','Krysser kysten i 20°: hvilken feil?'),T('Coastal refraction, large at shallow angles.','Kystbrytning, stor ved spisse vinkler.')],
   [T('On an RMI, which end gives the QDR?','På en RMI, hvilken ende gir QDR?'),T('The tail.','Halen.')]]}},

/* =============================== VOR AND DME =============================== */
'rnav-vor':{model:'#acVp',
 deep:{lo:[['062 02',T('Radio aids: VOR and DME','Radiohjelpemidler: VOR og DME')]],
  f:[
   {h:T('VOR principle','VOR-prinsippet'),eq:T('radial = phase difference of two 30 Hz signals','radial = faseforskjell mellom to 30 Hz-signaler'),d:T('A reference phase and a rotating variable phase. Doppler VORs are less affected by terrain. Radials are magnetic.','En referansefase og en roterende variabel fase. Doppler-VOR påvirkes mindre av terreng. Radialene er magnetiske.')},
   {h:T('CDI and TO/FROM','CDI og TO/FROM'),eq:T('full scale ±10° · 5 dots → 2°/dot','fullt utslag ±10° · 5 prikker → 2°/prikk'),d:T('Deflection and TO/FROM depend on where you are relative to the selected course, never on the heading.','Utslag og TO/FROM avhenger av hvor du er i forhold til valgt kurs, aldri av flyets kurs.'),ex:T('3 dots at 30 nm: 6° ≈ 3 nm off.','3 prikker på 30 nm: 6° ≈ 3 nm ute.')},
   {h:T('Range and limits','Rekkevidde og begrensninger'),eq:T('line of sight · cone of confusion overhead · accuracy ≈ ±5°','synslinje · forvirringskjegle over stasjonen · nøyaktighet ≈ ±5°'),d:T('Over the station the indications are unreliable for a short time.','Over stasjonen er indikasjonene upålitelige en kort stund.')},
   {h:'DME',eq:T('UHF 962–1213 MHz · ≈ 12.36 µs per nm round trip · ±0.25 nm + 1.25 %','UHF 962–1213 MHz · ≈ 12,36 µs per nm tur-retur · ±0,25 nm + 1,25 %'),d:T('The aircraft interrogates, the station replies 63 MHz away after a 50 µs delay.','Flyet spør, stasjonen svarer 63 MHz unna etter 50 µs forsinkelse.')},
   {h:T('Slant range','Skrådistanse'),eq:'ground = √(slant² − h²) · 6076 ft = 1 nm',d:T('Overhead, the DME shows your height in nm. The error is small once the distance in nm exceeds the height in thousands of ft.','Over stasjonen viser DME høyden din i nm. Feilen er liten når distansen i nm overstiger høyden i tusen fot.'),ex:T('Overhead at FL120: DME ≈ 2 nm.','Over stasjonen i FL120: DME ≈ 2 nm.')},
   {h:T('DME ground speed','DME-groundspeed'),eq:T('valid only flying straight to or from the station','gyldig bare rett mot eller fra stasjonen'),d:T('Flying across a radial the DME rate is less than ground speed.','På tvers av en radial er DME-endringen mindre enn groundspeed.')}],
  trap:[
   [T('The radial depends on the aircraft heading.','Radialen avhenger av flyets kurs.'),T('It depends only on <b>position</b>.','Den avhenger bare av <b>posisjonen</b>.')],
   [T('TO/FROM shows whether you are flying towards the station.','TO/FROM viser om du flyr mot stasjonen.'),T('It shows which side of the station you are on relative to the <b>selected course</b>.','Den viser hvilken side av stasjonen du er på i forhold til <b>valgt kurs</b>.')],
   [T('VOR full scale is 5°.','Fullt utslag på VOR er 5°.'),T('≈ <b>10°</b>.','≈ <b>10°</b>.')],
   [T('DME shows ground distance.','DME viser bakkedistanse.'),T('<b>Slant range</b>.','<b>Skrådistanse</b>.')],
   [T('DME ground speed is valid on any track.','DME-groundspeed gjelder på alle tracks.'),T('Only directly to or from the station.','Bare rett mot eller fra stasjonen.')],
   [T('VOR radials are true.','VOR-radialer er rettvisende.'),T('<b>Magnetic</b> (except true-referenced stations in the far north).','<b>Magnetiske</b> (unntatt rettvisende stasjoner langt nord).')]]},
 teach:{h:T('VOR and DME: radial and range','VOR og DME: radial og avstand'),lvl:LVL,need:NEED,
  obj:T('read a radial, CDI and TO/FROM, and use DME distance correctly, including slant range.','lese en radial, CDI og TO/FROM, og bruke DME-distanse riktig, også skrådistanse.'),
  flow:[
   {h:T('Hook: the needle swings over the station','Åpning: nålen svinger over stasjonen'),min:4,ask:T('Is the VOR broken?','Er VOR-en i ustand?'),go:VS(0,2)},
   {h:T('How a VOR codes the bearing','Hvordan VOR koder peilingen'),min:7,go:VS(0,0)},
   {h:T('Radials, OBS and CDI','Radialer, OBS og CDI'),min:9,ask:T('OBS 090, FROM, needle right: where are you?','OBS 090, FROM, nålen til høyre: hvor er du?'),go:VS(0,1)},
   {h:T('Range and cone of confusion','Rekkevidde og forvirringskjegle'),min:5,go:VS(0,2)},
   {h:T('DME pulses','DME-pulser'),min:6,go:VS(1,0)},
   {h:T('Slant range','Skrådistanse'),min:6,ask:T('Overhead at FL180: DME reads?','Over stasjonen i FL180: DME viser?'),go:VS(1,1)},
   TRY,QUIZ],
  myth:[
   [T('Turn towards the radial number.','Sving mot radialnummeret.'),T('Fly towards the CDI needle when the OBS is set close to your heading.','Fly mot CDI-nålen når OBS er satt nær kursen din.')],
   [T('DME zero means you are on the ground at the station.','DME null betyr at du er på bakken ved stasjonen.'),T('Overhead, it shows your height.','Over stasjonen viser den høyden din.')],
   [T('The CDI tells you which way you are heading.','CDI viser hvilken vei du flyr.'),T('It tells you where the course is, regardless of heading.','Den viser hvor kursen er, uavhengig av flyets kurs.')]],
  q:[
   [T('5 dots full scale: how many degrees per dot?','5 prikker fullt utslag: hvor mange grader per prikk?'),T('2°.','2°.')],
   [T('Overhead at 12 000 ft: DME?','Over stasjonen i 12 000 ft: DME?'),T('≈ 2 nm.','≈ 2 nm.')],
   [T('Flying 090 across radial 360: is DME ground speed valid?','Kurs 090 på tvers av radial 360: gjelder DME-groundspeed?'),T('No: only to or from the station.','Nei: bare mot eller fra stasjonen.')],
   [T('Why does a CVOR suffer in mountains?','Hvorfor sliter en CVOR i fjell?'),T('Reflections (site error); Doppler VORs are less sensitive.','Refleksjoner (stedsfeil); Doppler-VOR er mindre følsom.')]]}},

/* =============================== ILS =============================== */
'rnav-ils':{model:'#acVp',
 deep:{lo:[['062 02',T('Radio aids: ILS','Radiohjelpemidler: ILS')],['ICAO Annex 10',T('ILS signals and categories','ILS-signaler og kategorier')]],
  f:[
   {h:T('Localiser','Localiser'),eq:T('VHF 108.10–111.95 (odd tenths) · 90/150 Hz · full scale ≈ ±2.5°','VHF 108,10–111,95 (odde tideler) · 90/150 Hz · fullt utslag ≈ ±2,5°'),d:T('Coverage ±10° to 25 nm and ±35° to 17 nm. About four times as sensitive as a VOR needle.','Dekning ±10° til 25 nm og ±35° til 17 nm. Rundt fire ganger så følsom som en VOR-nål.')},
   {h:T('Glide path','Glidebane'),eq:T('UHF 329–335 MHz (paired) · 3° · full scale ≈ ±0.7° · false paths above','UHF 329–335 MHz (paret) · 3° · fullt utslag ≈ ±0,7° · falske baner over'),d:T('False glide paths at about 6° and 9°: always intercept from below.','Falske glidebaner rundt 6° og 9°: avskjær alltid nedenfra.')},
   {h:T('On the glide path','På glidebanen'),eq:T('≈ 300 ft per nm · ROD ≈ GS × 5','≈ 300 ft per nm · synk ≈ GS × 5'),d:T('Use it to cross-check height against DME distance.','Bruk det til å kryssjekke høyde mot DME-distanse.'),ex:T('5 nm from the threshold: ≈ 1500 ft above it.','5 nm fra terskelen: ≈ 1500 ft over den.')},
   {h:T('Markers','Markeringsfyr'),eq:T('75 MHz · OM blue 400 Hz · MM amber 1300 Hz · IM white 3000 Hz','75 MHz · OM blå 400 Hz · MM gul 1300 Hz · IM hvit 3000 Hz'),d:T('Many ILS now use DME or a fix instead of markers.','Mange ILS bruker nå DME eller et fix i stedet for markeringsfyr.')},
   {h:T('Categories','Kategorier'),eq:T('CAT I DH ≥ 200 ft, RVR ≥ 550 m · CAT II DH 100–200 ft, RVR ≥ 300 m · CAT III < 100 ft','CAT I DH ≥ 200 ft, RVR ≥ 550 m · CAT II DH 100–200 ft, RVR ≥ 300 m · CAT III < 100 ft'),d:T('CAT II/III need approved crews, aircraft and protected ILS critical areas (LVP).','CAT II/III krever godkjente besetninger, fly og beskyttede ILS-kritiske områder (LVP).')}],
  trap:[
   [T('Intercept the glide path from above.','Avskjær glidebanen ovenfra.'),T('From <b>below</b>: false paths lie above.','<b>Nedenfra</b>: falske baner ligger over.')],
   [T('LOC full scale is 10° like a VOR.','LOC fullt utslag er 10° som en VOR.'),T('≈ <b>2.5°</b>.','≈ <b>2,5°</b>.')],
   [T('The glide path is VHF.','Glidebanen er VHF.'),T('<b>UHF</b>, paired with the LOC frequency.','<b>UHF</b>, paret med LOC-frekvensen.')],
   [T('The middle marker is blue.','Midtmarkeringen er blå.'),T('<b>Amber</b>; the outer marker is blue.','<b>Gul</b>; ytre markering er blå.')],
   [T('CAT II has a DH below 100 ft.','CAT II har DH under 100 ft.'),T('<b>100–200 ft</b>.','<b>100–200 ft</b>.')],
   [T('The rate of descent on the GP is fixed.','Synkehastigheten på GP er fast.'),T('It follows ground speed: ≈ GS × 5.','Den følger groundspeed: ≈ GS × 5.')]]},
 teach:{h:T('The ILS: two beams to the runway','ILS: to stråler til rullebanen'),lvl:LVL,need:NEED,
  obj:T('explain how the localiser and glide path work, cross-check height with distance, and know the categories.','forklare hvordan localiser og glidebane virker, kryssjekke høyde mot distanse, og kjenne kategoriene.'),
  flow:[
   {h:T('Hook: a glide path at 9°','Åpning: en glidebane på 9°'),min:4,ask:T('Why would an aircraft intercepting from above dive at the ground?','Hvorfor ville et fly som avskjærer ovenfra stupe mot bakken?'),go:S(1)},
   {h:T('The localiser','Localiseren'),min:10,ask:T('Half-scale on the LOC at 6 nm: how far off?','Halvt utslag på LOC ved 6 nm: hvor langt ute?'),go:S(0)},
   {h:T('The glide path','Glidebanen'),min:10,ask:T('GS 130 kt: what rate of descent?','GS 130 kt: hvilken synk?'),go:S(1)},
   {h:T('Markers and categories','Markeringsfyr og kategorier'),min:10,go:S(2)},
   TRY,QUIZ],
  myth:[
   [T('The ILS lands the aircraft.','ILS lander flyet.'),T('It gives guidance; the pilot or the autoland does the landing.','Den gir veiledning; piloten eller autoland lander.')],
   [T('Any glide path signal is safe.','Alle glidebanesignaler er trygge.'),T('False paths exist above the real one.','Det finnes falske baner over den ekte.')],
   [T('Markers are required for an ILS.','Markeringsfyr er påkrevd for ILS.'),T('Most now use DME or GNSS fixes.','De fleste bruker nå DME- eller GNSS-fix.')]],
  q:[
   [T('Height on a 3° GP at 4 nm?','Høyde på 3° GP ved 4 nm?'),T('≈ 1200 ft above the threshold.','≈ 1200 ft over terskelen.')],
   [T('Which marker is amber?','Hvilken markering er gul?'),T('The middle marker.','Midtmarkeringen.')],
   [T('CAT I minima?','CAT I-minima?'),T('DH ≥ 200 ft, RVR ≥ 550 m (or 800 m visibility).','DH ≥ 200 ft, RVR ≥ 550 m (eller 800 m sikt).')],
   [T('Why intercept from below?','Hvorfor avskjære nedenfra?'),T('False glide paths lie above at about 6° and 9°.','Falske glidebaner ligger over, rundt 6° og 9°.')]]}},

/* =============================== RADAR =============================== */
'rnav-radar':{model:'#acVp',
 deep:{lo:[['062 03',T('Radar: ground radar, SSR, airborne weather radar','Radar: bakkeradar, SSR, værradar')]],
  f:[
   {h:T('Range','Avstand'),eq:'R = c · t / 2 · ≈ 12.36 µs per nm · R<sub>max</sub> = c / (2 · PRF)',d:T('A lower PRF gives more range; a shorter pulse gives better range resolution.','Lavere PRF gir lengre rekkevidde; kortere puls gir bedre avstandsoppløsning.')},
   {h:T('Primary radar','Primærradar'),eq:T('pure reflection · no transponder needed','ren refleksjon · ingen transponder trengs'),d:T('Sees anything that reflects: aircraft, weather, terrain clutter. Bearing resolution set by the beam width.','Ser alt som reflekterer: fly, vær, terrengekko. Peilingsoppløsning settes av strålebredden.')},
   {h:'SSR',eq:T('interrogate 1030 MHz · reply 1090 MHz · Mode A 4096 codes · C pressure altitude · S 24-bit address','spørring 1030 MHz · svar 1090 MHz · Mode A 4096 koder · C trykkhøyde · S 24-bits adresse'),d:T('Mode C sends pressure altitude (1013.25) in 100 ft steps; the ground converts it. 7500 unlawful interference, 7600 radio failure, 7700 emergency, 7000 VFR in Europe.','Mode C sender trykkhøyde (1013,25) i trinn på 100 ft; bakken gjør den om. 7500 ulovlig inngrep, 7600 radiosvikt, 7700 nød, 7000 VFR i Europa.')},
   {h:T('Weather radar','Værradar'),eq:T('X-band ≈ 9.3 GHz (3 cm) · sees water, not ice or turbulence','X-bånd ≈ 9,3 GHz (3 cm) · ser vann, ikke is eller turbulens'),d:T('Wet hail and rain return strongly, dry snow hardly. Strong rain attenuates what is behind it.','Vått hagl og regn gir sterkt ekko, tørr snø nesten ikke. Kraftig regn demper det som ligger bak.')},
   {h:T('Tilt','Tilt'),eq:T('1° ≈ 100 ft per nm','1° ≈ 100 ft per nm'),d:T('Use it to place the beam on the wet part of the storm.','Bruk den til å legge strålen på den våte delen av stormen.'),ex:T('1° up at 60 nm moves the beam ≈ 6000 ft.','1° opp ved 60 nm flytter strålen ≈ 6000 ft.')}],
  trap:[
   [T('Mode C reports altitude on QNH.','Mode C rapporterer høyde på QNH.'),T('<b>Pressure altitude</b> (1013.25).','<b>Trykkhøyde</b> (1013,25).')],
   [T('SSR interrogates on 1090 MHz.','SSR spør på 1090 MHz.'),T('Interrogates on <b>1030</b>, replies on 1090.','Spør på <b>1030</b>, svarer på 1090.')],
   [T('Primary radar needs a transponder.','Primærradar trenger transponder.'),T('No: it is pure reflection.','Nei: det er ren refleksjon.')],
   [T('Weather radar shows turbulence.','Værradar viser turbulens.'),T('It shows <b>precipitation</b>.','Den viser <b>nedbør</b>.')],
   [T('7600 means hijack.','7600 betyr kapring.'),T('7500 unlawful interference; 7600 radio failure.','7500 ulovlig inngrep; 7600 radiosvikt.')],
   [T('Dry snow shows well on radar.','Tørr snø synes godt på radar.'),T('It reflects <b>poorly</b>.','Den reflekterer <b>dårlig</b>.')]]},
 teach:{h:T('Radar: who sees whom','Radar: hvem ser hvem'),lvl:LVL,need:NEED,
  obj:T('explain primary and secondary radar, the transponder modes and codes, and how to use the weather radar safely.','forklare primær- og sekundærradar, transpondermoder og -koder, og hvordan bruke værradaren trygt.'),
  flow:[
   {h:T('Hook: the controller sees you without a transponder','Åpning: flygelederen ser deg uten transponder'),min:4,ask:T('How, and what can they not see?','Hvordan, og hva kan de ikke se?'),go:S(0)},
   {h:T('Primary radar','Primærradar'),min:9,go:S(0)},
   {h:T('SSR and the transponder','SSR og transponderen'),min:11,ask:T('Radio failure: which code?','Radiosvikt: hvilken kode?'),go:S(1)},
   {h:T('Airborne weather radar','Værradar om bord'),min:10,go:S(2)},
   TRY,QUIZ],
  myth:[
   [T('If ATC sees me, they see the weather too.','Ser flygeleder meg, ser de været også.'),T('Many ATC radars filter weather out; your own radar is your eye.','Mange ATC-radarer filtrerer bort vær; din egen radar er øyet ditt.')],
   [T('Green on the radar is safe.','Grønt på radaren er trygt.'),T('Turbulence and hail can lie in or near light returns, especially with dry hail.','Turbulens og hagl kan ligge i eller nær svake ekko, særlig med tørt hagl.')],
   [T('Mode C shows my altimeter reading.','Mode C viser høydemåleren min.'),T('It sends pressure altitude, whatever you set.','Den sender trykkhøyde, uansett hva du har stilt inn.')]],
  q:[
   [T('Reply frequency of a transponder?','Svarfrekvensen til en transponder?'),T('1090 MHz.','1090 MHz.')],
   [T('Emergency squawk?','Nødkode?'),T('7700.','7700.')],
   [T('Tilt up 2° at 40 nm: beam moves how far?','Tilt opp 2° ved 40 nm: hvor mye flytter strålen seg?'),T('≈ 8000 ft.','≈ 8000 ft.')],
   [T('Why can a cell behind a strong one be invisible?','Hvorfor kan en celle bak en sterk være usynlig?'),T('Attenuation: the rain in front absorbs the beam.','Demping: regnet foran tar opp strålen.')]]}},

/* =============================== GNSS AND RNAV =============================== */
gnss:{model:'#gnVp',
 deep:{lo:[['062 06',T('GNSS','GNSS')],['062 07',T('PBN: RNAV and RNP specifications','PBN: RNAV- og RNP-spesifikasjoner')],['062 05',T('Area navigation systems, FMS','Områdenavigasjon, FMS')]],
  f:[
   {h:T('Ranging','Avstandsmåling'),eq:T('4 satellites for 3D + clock · RAIM: 5 detect, 6 exclude','4 satellitter for 3D + klokke · RAIM: 5 oppdager, 6 utelukker'),d:T('Each satellite gives a pseudorange (c × time); the receiver clock error is the fourth unknown.','Hver satellitt gir en pseudoavstand (c × tid); klokkefeilen i mottakeren er den fjerde ukjente.')},
   {h:T('Constellations','Konstellasjoner'),eq:'GPS ≈ 20 200 km, 55° · GLONASS ≈ 19 100 km, 64.8° · Galileo ≈ 23 200 km, 56°',d:T('Higher inclination (GLONASS) helps at high latitude, like northern Norway.','Høyere inklinasjon (GLONASS) hjelper på høye bredder, som i Nord-Norge.')},
   {h:T('Errors and DOP','Feil og DOP'),eq:T('ionosphere (largest) · troposphere · multipath · clock/ephemeris · geometry (DOP)','ionosfæren (størst) · troposfæren · flerveis · klokke/efemeride · geometri (DOP)'),d:T('Spread satellites give a low DOP and good accuracy; bunched ones a high DOP.','Spredte satellitter gir lav DOP og god nøyaktighet; samlede gir høy DOP.')},
   {h:T('Augmentation','Forbedring'),eq:'ABAS (RAIM) · SBAS (EGNOS) · GBAS (GLS)',d:T('SBAS corrects and adds integrity, enabling LPV with ILS-like vertical guidance.','SBAS korrigerer og gir integritet, og muliggjør LPV med ILS-lignende vertikal veiledning.')},
   {h:T('RNAV and RNP','RNAV og RNP'),eq:T('RNAV 5 en route · RNAV/RNP 1 terminal · RNP APCH 0.3 final','RNAV 5 underveis · RNAV/RNP 1 terminal · RNP APCH 0,3 final'),d:T('The number is the lateral accuracy (nm) for 95 % of the flight time. RNP adds on-board monitoring and alerting.','Tallet er sidenøyaktigheten (nm) i 95 % av flytiden. RNP legger til overvåking og varsling om bord.')},
   {h:T('Approach minima','Innflygingsminima'),eq:T('LNAV: MDA, 2D · LNAV/VNAV: DA, baro or SBAS · LPV: DA, SBAS','LNAV: MDA, 2D · LNAV/VNAV: DA, baro eller SBAS · LPV: DA, SBAS'),d:T('Baro-VNAV needs temperature correction in the cold; LPV does not.','Baro-VNAV krever temperaturkorreksjon i kulde; LPV gjør ikke det.')},
   {h:T('Jamming and spoofing','Jamming og spoofing'),eq:T('frequent in Finnmark and the Baltic','hyppig i Finnmark og Østersjøen'),d:T('Know the conventional backup and watch for position jumps or lost integrity.','Kjenn den konvensjonelle reserven og følg med på posisjonshopp eller tapt integritet.')}],
  trap:[
   [T('Three satellites give a 3D fix.','Tre satellitter gir en 3D-posisjon.'),T('<b>Four</b>: the clock is the fourth unknown.','<b>Fire</b>: klokken er den fjerde ukjente.')],
   [T('RAIM needs four satellites.','RAIM trenger fire satellitter.'),T('<b>Five</b> to detect, six to exclude.','<b>Fem</b> for å oppdage, seks for å utelukke.')],
   [T('LPV is an ILS.','LPV er en ILS.'),T('A GNSS + SBAS approach with ILS-like vertical guidance.','En GNSS + SBAS-innflyging med ILS-lignende vertikal veiledning.')],
   [T('GNSS altitude can replace the altimeter.','GNSS-høyde kan erstatte høydemåleren.'),T('It is height above the ellipsoid; vertical separation uses barometric altitude.','Det er høyde over ellipsoiden; vertikal separasjon bruker barometrisk høyde.')],
   [T('RNAV and RNP are the same.','RNAV og RNP er det samme.'),T('RNP adds <b>on-board monitoring and alerting</b>.','RNP legger til <b>overvåking og varsling om bord</b>.')],
   [T('Bunched satellites give the best fix.','Samlede satellitter gir best posisjon.'),T('<b>Spread</b> ones (low DOP).','<b>Spredte</b> (lav DOP).')],
   [T('Fly-by and fly-over waypoints are flown the same.','Fly-by- og fly-over-punkter flys likt.'),T('Fly-by turns early; fly-over passes overhead first.','Fly-by svinger tidlig; fly-over passerer over punktet først.')]]},
 teach:{h:T('GNSS and PBN: navigation without beacons','GNSS og PBN: navigasjon uten fyr'),lvl:LVL,need:NEED,
  obj:T('explain how GNSS finds a position, what limits its accuracy and integrity, and how RNAV and RNP specifications and approach minima differ.','forklare hvordan GNSS finner en posisjon, hva som begrenser nøyaktighet og integritet, og hvordan RNAV- og RNP-spesifikasjoner og innflygingsminima skiller seg.'),
  flow:[
   {h:T('Hook: jamming over Finnmark','Åpning: jamming over Finnmark'),min:4,ask:T('Your GNSS position jumps 20 nm. What do you do?','GNSS-posisjonen hopper 20 nm. Hva gjør du?'),go:['#gnTabs [data-t="enroute"]','#gnJam']},
   {h:T('Constellations from space','Konstellasjoner sett fra rommet'),min:7,go:['#ogTabs [data-v="orb"]'],to:'#orbits'},
   {h:T('Satellite geometry','Satellittgeometri'),min:7,ask:T('Spread or bunched: which is better?','Spredt eller samlet: hva er best?'),go:['#gnTabs [data-t="sky"]','#cPre [data-v="bunch"]']},
   {h:T('Only five satellites','Bare fem satellitter'),min:4,go:['#gnTabs [data-t="sky"]','#cPre [data-v="few"]']},
   {h:T('En route and terminal','Underveis og terminal'),min:6,go:['#gnTabs [data-t="terminal"]']},
   {h:T('Fly-by and fly-over','Fly-by og fly-over'),min:4,go:['#gnTabs [data-t="route"]','#cWp [data-v="over"]']},
   {h:T('Approach: LNAV, LNAV/VNAV, LPV','Innflyging: LNAV, LNAV/VNAV, LPV'),min:7,go:['#gnTabs [data-t="approach"]','#cMin [data-v="lpv"]']},
   TRY,QUIZ],
  myth:[
   [T('GNSS is always right.','GNSS har alltid rett.'),T('Integrity monitoring (RAIM, SBAS) is what tells you when it is not.','Integritetsovervåking (RAIM, SBAS) er det som forteller deg når den ikke har det.')],
   [T('RNP 1 means you are within 1 nm all the time.','RNP 1 betyr at du alltid er innen 1 nm.'),T('95 % of the flight time, with an alert if it cannot be met.','95 % av flytiden, med varsel hvis det ikke kan oppfylles.')],
   [T('An LPV is less precise than an ILS.','En LPV er mindre presis enn en ILS.'),T('LPV can go down to 200 ft, like CAT I.','LPV kan gå ned til 200 ft, som CAT I.')]],
  q:[
   [T('How many satellites for RAIM fault exclusion?','Hvor mange satellitter for RAIM-utelukkelse?'),T('Six.','Seks.')],
   [T('What does SBAS add?','Hva legger SBAS til?'),T('Corrections and integrity; LPV approaches.','Korreksjoner og integritet; LPV-innflyginger.')],
   [T('RNP APCH final: lateral accuracy?','RNP APCH final: sidenøyaktighet?'),T('0.3 nm.','0,3 nm.')],
   [T('Which approach needs cold-temperature correction?','Hvilken innflyging krever kuldekorreksjon?'),T('LNAV/VNAV with baro-VNAV.','LNAV/VNAV med baro-VNAV.')]]}},

/* =============================== RADIO NAVIGATION SIMULATOR =============================== */
radionav:{model:'#nsvp',
 deep:{lo:[['062 02',T('Radio aids in use: VOR, DME, ADF/RMI, HSI, ILS','Radiohjelpemidler i bruk: VOR, DME, ADF/RMI, HSI, ILS')],['ICAO Doc 8168',T('Holding and approach flying','Venteprosedyrer og innflyging')]],
  f:[
   {h:T('Intercepting','Avskjæring'),eq:T('30–45° intercept · turn in as the needle comes alive','30–45° avskjæringsvinkel · sving inn når nålen begynner å bevege seg'),d:T('Close to the station the needle moves faster: use a smaller angle and lead the turn.','Nær stasjonen beveger nålen seg raskere: bruk mindre vinkel og led svingen.')},
   {h:T('Tracking with wind','Tracking med vind'),eq:T('bracket: correct, watch, halve','bracketing: korriger, se, halver'),d:T('Find the heading that holds the needle still, then fine-tune by halving each correction.','Finn kursen som holder nålen i ro, finjuster så ved å halvere hver korreksjon.')},
   {h:T('Time and distance to the station','Tid og distanse til stasjonen'),eq:'t (min) = D / GS × 60',d:T('DME gives D; GS only valid flying straight to the station.','DME gir D; GS gjelder bare rett mot stasjonen.'),ex:T('24 nm at 160 kt: 9 min.','24 nm i 160 kt: 9 min.')},
   {h:T('The HSI','HSI-en'),eq:T('course arrow + deviation bar on a heading card','kurspil + avviksstang på en kursskala'),d:T('A picture of your position relative to the course: no reverse sensing.','Et bilde av posisjonen din i forhold til kursen: ingen omvendt visning.')},
   {h:T('Wind triangle in the cockpit','Vindtrekanten i cockpit'),eq:T('WCA ≈ crosswind / TAS × 60','VKV ≈ sidevind / TAS × 60'),d:T('Use it as a first guess, then bracket.','Bruk den som første gjetning, bracket så.')}],
  trap:[
   [T('CDI needle right: turn left.','CDI-nålen til høyre: sving til venstre.'),T('Fly <b>towards</b> the needle.','Fly <b>mot</b> nålen.')],
   [T('The HSI can show reverse sensing.','HSI-en kan vise omvendt.'),T('It never does: it rotates with the heading.','Den gjør aldri det: den roterer med kursen.')],
   [T('The RMI tail shows the bearing to the station.','RMI-halen viser peilingen til stasjonen.'),T('<b>From</b> the station (QDR).','<b>Fra</b> stasjonen (QDR).')],
   [T('A bigger intercept angle is always better.','Større avskjæringsvinkel er alltid bedre.'),T('Near the station it means overshooting.','Nær stasjonen betyr det å skyte over.')]]},
 teach:{h:T('Fly it: from radial to ILS','Fly det: fra radial til ILS'),lvl:LVL,need:T('projector, the simulator open','projektor, simulatoren åpen'),
  obj:T('fly radials, intercepts, DME and ADF tracking, a hold and an ILS, step by step in the simulator.','fly radialer, avskjæringer, DME- og ADF-tracking, en venteprosedyre og en ILS, steg for steg i simulatoren.'),
  flow:[
   {h:T('Position and radials','Posisjon og radialer'),min:5,go:['#nsModes [data-m="learn"]','#explore [data-l="0"]']},
   {h:T('OBS, CDI and TO/FROM','OBS, CDI og TO/FROM'),min:5,go:['#nsModes [data-m="learn"]','#explore [data-l="1"]']},
   {h:T('Intercept and track','Avskjær og track'),min:6,ask:T('Which way and how much do you turn to intercept?','Hvilken vei og hvor mye svinger du for å avskjære?'),go:['#nsModes [data-m="learn"]','#explore [data-l="2"]']},
   {h:T('The wind triangle','Vindtrekanten'),min:5,go:['#nsModes [data-m="learn"]','#explore [data-l="3"]']},
   {h:T('DME and ADF/RMI','DME og ADF/RMI'),min:6,go:['#nsModes [data-m="learn"]','#explore [data-l="5"]']},
   {h:T('The HSI','HSI-en'),min:4,go:['#nsModes [data-m="learn"]','#explore [data-l="6"]']},
   {h:T('Holding','Venteprosedyre'),min:6,go:['#nsModes [data-m="learn"]','#explore [data-l="7"]']},
   {h:T('ILS and putting it together','ILS og alt samlet'),min:6,go:['#nsModes [data-m="learn"]','#explore [data-l="9"]']},
   Object.assign({},QUIZ,{min:2})],
  myth:[
   [T('You steer by the needle alone.','Du styrer bare etter nålen.'),T('Pick a heading, watch the needle, then correct: needle chasing gives an S-track.','Velg en kurs, se på nålen, korriger så: å jage nålen gir en S-bane.')],
   [T('Over the station the instruments fail.','Over stasjonen svikter instrumentene.'),T('That is the cone of confusion: hold heading and wait.','Det er forvirringskjeglen: hold kursen og vent.')],
   [T('The HSI and CDI show the same thing.','HSI og CDI viser det samme.'),T('The HSI adds heading, so it shows the picture the right way round.','HSI-en legger til kurs, så den viser bildet riktig vei.')]],
  q:[
   [T('18 nm to the VOR at 120 kt GS: time?','18 nm til VOR-en i 120 kt GS: tid?'),T('9 min.','9 min.')],
   [T('Needle drifts left on an inbound track: which way is the wind?','Nålen driver til venstre på inngående track: hvor kommer vinden fra?'),T('From the left: it is blowing you right of the course, so correct left (towards the needle).','Fra venstre: den blåser deg til høyre for kursen, så korriger til venstre (mot nålen).')],
   [T('Why lead the turn near the station?','Hvorfor lede svingen nær stasjonen?'),T('The radials are close together, so the needle moves fast.','Radialene ligger tett, så nålen beveger seg fort.')]]}},

/* =============================== HOLDING AND APPROACH =============================== */
holding:{model:'#hlVp',
 deep:{lo:[['ICAO Doc 8168',T('PANS-OPS: holding, approach, missed approach','PANS-OPS: venteprosedyre, innflyging, avbrutt innflyging')],['062 02',T('ILS in use','ILS i bruk')]],
  f:[
   {h:T('Hold timing','Tid i venteprosedyren'),eq:T('inbound 1 min ≤ FL140 · 1.5 min above','inngående 1 min ≤ FL140 · 1,5 min over'),d:T('Standard turns are to the right; bank 25° or rate one, whichever is less.','Standardsvinger er høyresvinger; krengning 25° eller rate one, det som er minst.')},
   {h:T('Holding speeds (ICAO)','Ventefarter (ICAO)'),eq:T('≤ 14 000 ft 230 kt (170 kt Cat A/B) · 14 001–20 000 ft 240 kt · 20 001–34 000 ft 265 kt · above M 0.83','≤ 14 000 ft 230 kt (170 kt kat. A/B) · 14 001–20 000 ft 240 kt · 20 001–34 000 ft 265 kt · over M 0,83'),d:T('In turbulence up to 280 kt or M 0.8 with ATC approval. National limits may differ.','I turbulens opptil 280 kt eller M 0,8 med klarering. Nasjonale grenser kan avvike.')},
   {h:T('Entries','Innganger'),eq:T('Sector 1 parallel (110°) · Sector 2 offset (70°) · Sector 3 direct (180°) · ±5°','Sektor 1 parallell (110°) · Sektor 2 offset (70°) · Sektor 3 direkte (180°) · ±5°'),d:T('Sectors are drawn on the inbound track through the fix.','Sektorene tegnes ut fra inngående track gjennom fixet.')},
   {h:T('Wind in the hold','Vind i venteprosedyren'),eq:T('outbound: ≈ 3 × inbound drift · adjust outbound time for a 1-min inbound leg','utgående: ≈ 3 × inngående avdrift · juster utgående tid for 1 min inngående'),d:T('Rule of thumb: ≈ 1 s per kt of head or tailwind on the outbound timing.','Tommelfingerregel: ≈ 1 s per kt mot- eller medvind på utgående tid.')},
   {h:'CDFA',eq:T('continuous descent · go around at DA/MDA without levelling','kontinuerlig nedstigning · go around ved DA/MDA uten å flate ut'),d:T('Fly the non-precision approach like an ILS: a constant angle, no dive and drive.','Fly ikke-presisjonsinnflygingen som en ILS: fast vinkel, ikke dykk og flat ut.')},
   {h:T('Missed approach','Avbrutt innflyging'),eq:T('2.5 % climb gradient unless published','2,5 % stigegradient om ikke annet er publisert'),d:T('A higher published gradient raises your minima if you cannot meet it.','En høyere publisert gradient gir høyere minima hvis du ikke klarer den.'),ex:T('2.5 % ≈ 152 ft/nm: at 140 kt GS ≈ 350 ft/min.','2,5 % ≈ 152 ft/nm: ved 140 kt GS ≈ 350 ft/min.')}],
  trap:[
   [T('Standard holds turn left.','Standard venteprosedyrer svinger til venstre.'),T('<b>Right</b>.','<b>Høyre</b>.')],
   [T('Above FL140 the inbound leg is 1 minute.','Over FL140 er inngående legg 1 minutt.'),T('<b>1.5 minutes</b>.','<b>1,5 minutter</b>.')],
   [T('The parallel entry is sector 3.','Parallell inngang er sektor 3.'),T('Sector <b>1</b>; sector 3 is direct.','Sektor <b>1</b>; sektor 3 er direkte.')],
   [T('Outbound, use the same drift as inbound.','Utgående, bruk samme avdrift som inngående.'),T('About <b>three times</b> the inbound drift.','Omtrent <b>tre ganger</b> inngående avdrift.')],
   [T('CDFA: level at MDA and look.','CDFA: flat ut på MDA og se.'),T('No level-off: go around at DA/MDA.','Ingen utflating: go around ved DA/MDA.')],
   [T('The standard missed-approach gradient is 3.3 %.','Standard stigegradient ved avbrutt innflyging er 3,3 %.'),T('<b>2.5 %</b> (3.3 % is the departure PDG).','<b>2,5 %</b> (3,3 % er avgangens PDG).')],
   [T('Max holding speed below FL140 is 250 kt.','Maks ventefart under FL140 er 250 kt.'),T('<b>230 kt</b> (ICAO).','<b>230 kt</b> (ICAO).')]]},
 teach:{h:T('Hold, approach, go around','Vent, fly inn, go around'),lvl:LVL,need:NEED,
  obj:T('pick the hold entry, correct for wind in the hold, fly an ILS and a CDFA, and fly the missed approach.','velge inngang til venteprosedyren, korrigere for vind i den, fly en ILS og en CDFA, og fly avbrutt innflyging.'),
  flow:[
   {h:T('Hook: cleared to hold','Åpning: klarert til å vente'),min:4,ask:T('Inbound 360, arriving on 090: which entry?','Inngående 360, du kommer på 090: hvilken inngang?'),go:['#hlTabs [data-s="entry"]']},
   {h:T('Entries','Innganger'),min:9,go:['#hlTabs [data-s="entry"]','#hlPlay']},
   {h:T('Wind in the hold','Vind i venteprosedyren'),min:8,ask:T('5° drift inbound: what outbound?','5° avdrift inngående: hva utgående?'),go:['#hlTabs [data-s="wind"]','#hlPlay']},
   {h:T('The ILS approach','ILS-innflygingen'),min:8,go:['#hlTabs [data-s="ils"]','#hlPlay']},
   {h:T('Non-precision: CDFA','Ikke-presisjon: CDFA'),min:7,go:['#hlTabs [data-s="npa"]','#hlPlay']},
   {h:T('Missed approach','Avbrutt innflyging'),min:6,go:['#hlTabs [data-s="missed"]','#hlPlay']},
   QUIZ],
  myth:[
   [T('Dive and drive gets you in.','Dykk og flat ut får deg inn.'),T('It adds risk near the ground; CDFA is the standard.','Det øker risikoen nær bakken; CDFA er standarden.')],
   [T('The hold is always 1 minute each way.','Venteprosedyren er alltid 1 minutt hver vei.'),T('1 min inbound (1.5 above FL140); adjust the outbound time for wind.','1 min inngående (1,5 over FL140); juster utgående tid for vind.')],
   [T('A missed approach is a failure.','En avbrutt innflyging er et nederlag.'),T('It is a normal, briefed manoeuvre: brief it every time.','Det er en normal, brifet manøver: brif den hver gang.')]],
  q:[
   [T('Hold at FL160: inbound time?','Vent i FL160: inngående tid?'),T('1.5 minutes.','1,5 minutter.')],
   [T('Max holding speed at FL180 (ICAO)?','Maks ventefart i FL180 (ICAO)?'),T('240 kt.','240 kt.')],
   [T('Inbound drift 4° right: outbound correction?','Inngående avdrift 4° høyre: utgående korreksjon?'),T('About 12°, into wind.','Rundt 12°, mot vinden.')],
   [T('Standard missed-approach gradient?','Standard stigegradient ved avbrutt innflyging?'),T('2.5 %.','2,5 %.')]]}}
});
})();
