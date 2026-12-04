/* NORDAP – alltid synlig søk og spørsmål.
   1) Lokalt: sider og seksjoner (EN/NO-nøkkelord) og små utregninger, øyeblikkelig og uten AI.
   2) AI som reserve: svarer kort og peker til riktig side. */
(function(){
'use strict';
const no=()=>document.documentElement.lang==='nb';
const L=o=>no()?o.no:o.en;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ---------- innhold ---------- */
const P=(u,en,nb,k,den,dno)=>({u,t:{en,no:nb},k:(k+' '+en+' '+nb).toLowerCase(),d:{en:den||'',no:dno||''}});
const IDX=[
 P('cfd.html','Wind tunnel (CFD)','Vindtunnel (CFD)','cfd computational fluid dynamics rans su2 wind tunnel vindtunnel aerofoil profil pressure coefficient cp trykkfordeling streamlines strømlinjer lift drag løft motstand stall angle of attack angrepsvinkel boundary layer grensesjikt reynolds mach shock sjokk transonic transonisk flaps slats klaffer','Virtual Labs · Principles of flight','Virtual Labs · Aerodynamikk'),
 P('cfd.html?node=learn','081 key concepts in the CFD wind tunnel','081-nøkkelbegreper i CFD-vindtunnelen','key concepts nøkkelbegreper principles of flight 081','Wind tunnel (CFD)','Vindtunnel (CFD)'),
 P('cfd.html?case=n0012@6&a=17&q=sep','Stall and flow separation','Stall og strømningsavløsning','stall separation avløsning critical angle kritisk angrepsvinkel','Wind tunnel (CFD)','Vindtunnel (CFD)'),
 P('cfd.html?case=rae2822@6.5&m=0.75&a=3&q=mach','Shock wave and transonic flow','Sjokkbølge og transonisk strømning','shock sjokk transonic transonisk mach critical mach drag divergence','Wind tunnel (CFD)','Vindtunnel (CFD)'),
 P('cfd.html?node=wing','Wingtip vortices','Vingetippvirvler','wingtip vortices vingetippvirvler induced drag indusert motstand','Wind tunnel (CFD)','Vindtunnel (CFD)'),
 P('cfd.html?node=wing','Ground effect','Bakkeeffekt','ground effect bakkeeffekt','Wind tunnel (CFD)','Vindtunnel (CFD)'),
 P('stability.html','Stability, controls and load factor','Stabilitet, ror og lastfaktor','cg and balance cg og balanse static stability statisk stabilitet dynamic stability dynamisk stabilitet load factor and v-n lastfaktor og v-n flight controls flykontroller in the aircraft i flyet neutral point nøytralpunkt stick force per g manoeuvre point dutch roll spiral phugoid fugoide short period gust load vindkast buffet coffin corner adverse yaw tabs flutter aileron reversal ths trim','Virtual Labs · Principles of flight','Virtual Labs · Aerodynamikk'),
 P('stability.html#cg','CG and balance','CG og balanse','cg and balance cg og balanse tail download halelast stall speed steilefart static margin statisk margin stick force per g stikkekraft per g cg envelope cg-konvolutt','Stability, controls and load factor','Stabilitet, ror og lastfaktor'),
 P('stability.html#static','Static stability','Statisk stabilitet','static stability statisk stabilitet neutral point nøytralpunkt stick free fri stikke cm alpha','Stability, controls and load factor','Stabilitet, ror og lastfaktor'),
 P('stability.html#dynamic','Dynamic stability','Dynamisk stabilitet','dynamic stability dynamisk stabilitet short period kortperiode phugoid fugoide dutch roll spiral yaw damper girdemper','Stability, controls and load factor','Stabilitet, ror og lastfaktor'),
 P('stability.html#vn','Load factor and V-n','Lastfaktor og V-n','load factor and v-n lastfaktor og v-n va vb gust vindkast turbulence speed turbulensfart buffet coffin corner','Stability, controls and load factor','Stabilitet, ror og lastfaktor'),
 P('stability.html#controls','Flight controls','Flykontroller','flight controls flykontroller adverse yaw negativ giring tabs aerodynamic balance mass balance flutter aileron reversal balanserorreversering ths spoilers','Stability, controls and load factor','Stabilitet, ror og lastfaktor'),
 P('stability.html#ops','In the aircraft','I flyet','in the aircraft i flyet loadsheet lasteark takeoff trim mistrim feiltrim turbulence speed','Stability, controls and load factor','Stabilitet, ror og lastfaktor'),
 P('propeller.html','Engine failure and minimum control speeds','Motorstans og minste kontrollfarter','asymmetric thrust asymmetrisk skyv vmcg and vmca vmcg og vmca failure after v1 motorstans etter v1 in the aircraft i flyet','Virtual Labs · Principles of flight','Virtual Labs · Aerodynamikk'),
 P('propeller.html#single','Asymmetric thrust','Asymmetrisk skyv','asymmetric thrust asymmetrisk skyv','Engine failure and minimum control speeds','Motorstans og minste kontrollfarter'),
 P('propeller.html#lt','Critical engine on a light twin','Kritisk motor på lett tomotors','critical engine kritisk motor p-factor p-faktor past vmca light twin lett tomotors','Engine failure and minimum control speeds','Motorstans og minste kontrollfarter'),
 P('propeller.html#pwing','Propeller as a wing','Propellen som vinge','propeller blade angle bladvinkel constant speed konstant turtall feather fløying fjæring windmilling vindmølling','Engine failure and minimum control speeds','Motorstans og minste kontrollfarter'),
P('outlook.html','Weather forecast','Værvarsel','forecast prognose outlook værutsikter weather vær været cloud base skybase ceiling skydekke tops topper freezing level frysenivå icing ising tomorrow i morgen monday mandag models modeller ecmwf icon harmonie gfs met norway','Cloud base, ceiling, wind and icing up to 14 days ahead','Skybase, ceiling, vind og ising opptil 14 dager fram'),
P('aerodrome.html','Aerodrome and AIP','Flyplass og AIP','aerodrome flyplass airport lufthavn aip ad 2 ad2 charts kart innflygingskart approach chart notam runway rullebane bane frequency frekvens atis twr crosswind sidevind eaip airac','Straight to the AIP and charts by ICAO code, with NOTAM','Rett til AIP og kart på ICAO-kode, med NOTAM'),
P('sun.html','Sun and twilight','Sol og tussmørke','sunrise sunset soloppgang solnedgang civil twilight sivilt tussmørke nautical astronomical night natt easa daylight dagslys mørketid midnattssol polar night midnight sun','Flight planning','Flyplanlegging'),
P('forces.html','Forces in flight','Krefter i flyging','four forces fire krefter lift weight thrust drag løft vekt skyvekraft motstand climb stigning glide glid turn sving load factor lastfaktor vx vy rate one','Aerodynamics','Aerodynamikk'),
P('propeller.html#a320','Failure after V1','Motorstans etter V1','failure after v1 motorstans etter v1','Engine failure and minimum control speeds','Motorstans og minste kontrollfarter'),
 P('highspeed.html','High-speed flight and drag','Høyfart og motstand','drag and speed stability motstand og fartsstabilitet mach and compressibility mach og kompressibilitet buffet boundary buffetgrense the swept wing pilvingen upset recovery upset recovery in the aircraft i flyet','Virtual Labs · Principles of flight','Virtual Labs · Aerodynamikk'),
 P('highspeed.html#drag','Drag and speed stability','Motstand og fartsstabilitet','drag and speed stability motstand og fartsstabilitet','High-speed flight and drag','Høyfart og motstand'),
 P('highspeed.html#mach','Mach and compressibility','Mach og kompressibilitet','mach and compressibility mach og kompressibilitet','High-speed flight and drag','Høyfart og motstand'),
 P('highspeed.html#coffin','Buffet boundary','Buffetgrense','buffet boundary buffetgrense','High-speed flight and drag','Høyfart og motstand'),
 P('highspeed.html#swept','The swept wing','Pilvingen','the swept wing pilvingen','High-speed flight and drag','Høyfart og motstand'),
 P('highspeed.html#upset','Upset recovery','Upset recovery','upset recovery upset recovery','High-speed flight and drag','Høyfart og motstand'),
 P('airdata.html','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart','static total pressure statisk totaltrykk pitot altimeter høydemåler isa qnh qfe 1013 flight level flygenivå transition overgangshøyde high to low cold temperature kulde density altitude tetthetshøyde ias cas eas tas mach vsi blocked pitot static blokkert alternate static unreliable airspeed upålitelig fart','Virtual Labs · Instruments','Virtual Labs · Instrumenter'),
 P('airdata.html#understand','Key concepts','Nøkkelbegreper','static total pressure isa qnh qfe ias tas mach vsi blockages','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#settings','Altimeter settings','Høydemålerinnstillinger','altimeter settings høydemålerinnstillinger qnh qfe 1013 flight level transition','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#errors','Pressure and temperature errors','Trykk- og temperaturfeil','why the altimeter lies high to low cold temperature kulde','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#speeds','Airspeeds','Farter','ias cas eas tas mach compressibility kompressibilitet','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#blockages','Blockages','Blokkeringer','pitot static blocked blokkert drain alternate static icing ising','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#dd-da','Density altitude','Tetthetshøyde','density altitude tetthetshøyde','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#dd-cold','Cold temperature correction','Kuldekorreksjon','cold temperature correction kuldekorreksjon','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#dd-uas','Unreliable airspeed','Upålitelig fart','unreliable airspeed upålitelig fart adr isis','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('airdata.html#quiz','Test yourself','Test deg selv','quiz','Air data: pressure, altitude and airspeed','Luftdata: trykk, høyde og fart'),
 P('clouds.html','Clouds, stability and fog','Skyer, stabilitet og tåke','lift a parcel løft en luftpakke fog overnight tåke gjennom natten in the aircraft i flyet','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('clouds.html#types','Cloud types','Skyslag','cloud types skyslag cirrus cirrocumulus cirrostratus altocumulus altostratus nimbostratus stratocumulus stratus cumulus cumulonimbus ci cc cs ac as ns sc st cu cb tcu','Clouds, stability and fog','Skyer, stabilitet og tåke'),
P('clouds.html#understand','Key concepts','Nøkkelbegreper','lapse rate elr dalr salr stable unstable conditionally unstable dew point cloud base 400 ft advection fog radiation fog visibility br fg hz','Clouds, stability and fog','Skyer, stabilitet og tåke'),
P('clouds.html#lift','Clouds and stability lab','Sky- og stabilitetslabben','lift a parcel løft en luftpakke','Clouds, stability and fog','Skyer, stabilitet og tåke'),
 P('clouds.html#fog','Fog overnight','Tåke gjennom natten','fog overnight tåke gjennom natten','Clouds, stability and fog','Skyer, stabilitet og tåke'),
 P('pressure.html','Pressure and wind','Trykk og vind','pressure highs and lows trykk høytrykk lavtrykk hpa qnh qfe qff isobars isobarer pressure gradient trykkgradient coriolis geostrophic wind geostrofisk vind friction friksjon buys ballot veer back dreier surface wind bakkevind high to low look out below local winds lokale vinder sea breeze sjøbris katabatic katabatisk','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('pressure.html#understand','Pressure, highs and lows','Trykk, høytrykk og lavtrykk','hpa qnh qfe qff station pressure stasjonstrykk 1013.25 isobars isobarer highs lows ridge trough col rygg tråg','Pressure and wind','Trykk og vind'),
 P('pressure.html#explore','Build the wind','Bygg vinden','pressure gradient force trykkgradientkraft coriolis geostrophic wind geostrofisk vind friction friksjon why the wind blows hvorfor vinden blåser highs and lows høytrykk og lavtrykk','Pressure and wind','Trykk og vind'),
 P('pressure.html#try','Try it','Prøv selv','buys ballot back to the wind ryggen mot vinden surface wind estimate bakkevind','Pressure and wind','Trykk og vind'),
 P('pressure.html#debrief','Key points','Det viktigste','buys ballot veer back veerer backer wind with height vind med høyden gradient wind gradientvind diurnal variation døgnvariasjon','Pressure and wind','Trykk og vind'),
 P('pressure.html#altimeter','High to low, look out below','Fra høyt til lavt trykk','high to low look out below qnh altimeter error høydemålerfeil','Pressure and wind','Trykk og vind'),
 P('pressure.html#local','Local winds','Lokale vinder','local winds lokale vinder sea breeze sjøbris land breeze landbris katabatic katabatisk anabatic anabatisk valley wind dalvind','Pressure and wind','Trykk og vind'),
 P('fronts.html','Fronts and air masses','Fronter og luftmasser','air mass source region luftmasse kildeområde warm front varmfront cold front kaldfront occlusion okklusjon frontal slope fronthelning polar front polarfront warm sector varm sektor jet stream jetstrøm frontal passage frontpassering freezing rain underkjølt regn','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('fronts.html#understand','Key concepts: air masses and fronts','Nøkkelbegreper: luftmasser og fronter','air masses mp mt cp ct ma maritime continental polar tropical maritim kontinental the fronts side by side frontene side om side jet streams tropopause sigwx global circulation global sirkulasjon','Fronts and air masses','Fronter og luftmasser'),
 P('fronts.html#explore','Fly through a front','Fly gjennom en front','cross-section vertikalsnitt cloud sequence ci cs as ns skyrekkefølge freezing level frysenivå icing ising qnh wind veers vinden dreier plan view life cycle livssyklus frontal depression frontlavtrykk isobars isobarer','Fronts and air masses','Fronter og luftmasser'),
 P('fronts.html#debrief','Key points: fronts','Det viktigste: fronter','key points det viktigste memory aid huskeregel the sky lowers and thickens himmelen senkes og tykner','Fronts and air masses','Fronter og luftmasser'),
 P('storms.html','Thunderstorms and wind shear','Tordenvær og vindskjær','cu tcu towering cumulus congestus calvus incus anvil ambolt mammatus shelf cloud hyllesky supercell supercelle 3d fly aircraft avoidance night natt cumulonimbus cb thunderstorm tordenvær life cycle livssyklus microburst mikroburst wind shear vindskjær weather radar værradar hail hagl lightning lyn gust front vindkastfront squall line bygelinje embedded cb innleiret','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('storms.html#understand','Key concepts: thunderstorms','Nøkkelbegreper: tordenvær','conditions for a cb vilkår moisture instability lift fuktighet ustabilitet løft updraft downdraft oppvind nedvind storm types stormtyper sigmet embd ts avoidance distances avstand','Thunderstorms and wind shear','Tordenvær og vindskjær'),
 P('storms.html#explore','The storm lab','Stormlabben','life of a cb livet til en cb microburst on final mikroburst på finalen weather radar værradar tilt gain attenuation demping overscan','Thunderstorms and wind shear','Tordenvær og vindskjær'),
 P('storms.html#debrief','Key points: thunderstorms','Det viktigste: tordenvær','key points det viktigste memory aid huskeregel a gain on final is a warning fartsøkning på finalen','Thunderstorms and wind shear','Tordenvær og vindskjær'),
 P('hazards.html','Icing and turbulence','Ising og turbulens','icing ising rime rimis clear ice klaris freezing rain underkjølt regn sld supercooled de-icing avising anti-icing holdover turbulence turbulens mountain wave fjellbølge rotor lenticular cat clear air turbulence jet stream jetstrøm carburettor icing forgasserising','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('hazards.html#concepts','Icing and turbulence: key concepts','Ising og turbulens: nøkkelbegreper','ice types istyper intensity intensitet holdover time','Icing and turbulence','Ising og turbulens'),
 P('hazards.html#explore','Hazards lab: icing, mountain waves, CAT','Farelab: ising, fjellbølger, CAT','cross-section tverrsnitt ice on the wing is på vingen stall steiling','Icing and turbulence','Ising og turbulens'),
 P('hazards.html#quiz','Icing and turbulence test','Test: ising og turbulens','quiz test','Icing and turbulence','Ising og turbulens'),
 P('wxreports.html','Reading the weather','Les værmeldingen','metar speci taf decode avkode becmg tempo prob30 prob40 fm cavok ceiling skydekke rvr nosig trend sigmet airmet sig wx significant weather chart wind temperature chart vfr svfr ifr','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('wxreports.html#explore','METAR/TAF decoder and TAF timeline','METAR/TAF-dekoder og TAF-tidslinje','decoder timeline tidslinje sig wx symbols symboler','Reading the weather','Les værmeldingen'),
 P('wx-brief.html','Weather briefing for a flight','Værbriefing for en flyging','050 wind chart vindkart upper wind høydevind wind barb vindpil temperature chart wafs jet stream jetstrøm tropopause satellite satellitt infrared infrarødt visible synlig ir vis fog tåke cirrus sigmet sigwx airmet gamet cat mountain waves fjellbølger rotor freezing rain underkjølt regn fzra embd cb briefing','Virtual Labs · Meteorology','Virtual Labs · Meteorologi'),
 P('wx-brief.html#explore','Upper wind chart, satellite pictures and the route','Høydevindkart, satellittbilder og ruten','wind barb satellite ir vis cross-section snitt','Weather briefing for a flight','Værbriefing for en flyging'),
 P('wx-brief.html#quiz','Weather briefing test','Test: værbriefing','quiz test','Weather briefing for a flight','Værbriefing for en flyging'),
 P('wxreports.html#quiz','Reading the weather test','Test: les værmeldingen','quiz test','Reading the weather','Les værmeldingen'),
 P('engines.html','Powerplant: piston, turboprop and jet','Motorer: stempel, turboprop og jet','piston stempel four-stroke firetakt mixture blanding carburettor icing forgasserising magneto turboprop free turbine fri turbin torque moment itt ng np beta feather fløying fjæring turbojet turbofan bypass omløp n1 n2 egt thrust lapse flat rating flex hot start varm start hung start hengende start wet start våt start','Virtual Labs · Aircraft and engines','Virtual Labs · Fly og motorer'),
 P('engines.html#understand','Key concepts','Nøkkelbegreper','suck squeeze bang blow sug klem smell blås brayton otto','Powerplant','Motorer'),
 P('engines.html#explore','The engine lab','Motorlabben','compare sammenlign start the engine start motoren ratings and limits rating og grenser','Powerplant','Motorer'),
 P('engines.html#try','Try it','Prøv selv','lean to peak egt len til topp-egt torque limit momentgrense','Powerplant','Motorer'),
 P('engines.html#quiz','Test yourself','Test deg selv','engine quiz motorquiz','Powerplant','Motorer'),
 P('jetsystems.html','Aircraft systems: hydraulics, electrics, fuel, flight controls and landing gear','Flysystemer: hydraulikk, elektrisk, drivstoff, flykontroller og understell','electrics elektrisk alternator generator IDG TR inverter APU RAT bus tie hydraulics hydraulikk PTU accumulator fuel drivstoff crossfeed kryssmating boost pump jettison flight controls flykontroller fly-by-wire trim tab servo tab normal alternate direct law landing gear understell emergency extension brakes anti-skid autobrake piston turboprop jet','Virtual Labs · Aircraft and engines','Virtual Labs · Fly og motorer'),
 P('jetsystems.html#understand','Key concepts','Nøkkelbegreper','key concepts three classes at a glance nøkkelbegreper','Aircraft systems','Flysystemer'),
 P('jetsystems.html#explore','The systems lab','Systemlabben','systems lab failures generator pump leak bus fault imbalance crossfeed gear extension systemlabben feil','Aircraft systems','Flysystemer'),
 P('jetsystems.html#try','Try it','Prøv selv','try it prøv selv','Aircraft systems','Flysystemer'),
 P('jetsystems.html#debrief','Key points','Det viktigste','key points det viktigste','Aircraft systems','Flysystemer'),
 P('jetsystems.html#quiz','Test yourself','Test deg selv','quiz test yourself test deg selv','Aircraft systems','Flysystemer'),
 P('pressurisation.html','Pressurisation and oxygen','Trykkabin og oksygen','cabin altitude kabinhøyde differential pressure differansetrykk outflow valve utløpsventil safety valve sikkerhetsventil negative relief cabin controller landing elevation decompression dekompresjon rapid slow leak fog tåke emergency descent nødnedstigning hypoxia hypoksi time of useful consciousness tuc oxygen oksygen mask maske chemical generator diluter easa 10000 13000','Virtual Labs · Aircraft and engines','Virtual Labs · Fly og motorer'),
 P('pressurisation.html#understand','Key concepts','Nøkkelbegreper','cabin altitude differential pressure outflow valve decompression hypoxia oxygen','Pressurisation and oxygen','Trykkabin og oksygen'),
 P('pressurisation.html#explore','The pressurisation lab','Trykkabinlabben','normal climb descent rapid decompression slow leak oxygen piston turboprop jet','Pressurisation and oxygen','Trykkabin og oksygen'),
 P('pressurisation.html#dd-hyp','Hypoxia and TUC','Hypoksi og TUC','hypoxia hypoksi tuc trapped gas decompression sickness trykkfallssyke','Pressurisation and oxygen','Trykkabin og oksygen'),
 P('pressurisation.html#dd-easa','EASA oxygen requirements','EASAs oksygenkrav','cat.ide.a.235 cat.ide.a.240 nco.op.190 supplemental oxygen','Pressurisation and oxygen','Trykkabin og oksygen'),
 P('pressurisation.html#quiz','Test yourself','Test deg selv','quiz','Pressurisation and oxygen','Trykkabin og oksygen'),
 P('gyros.html','Attitude and heading: compass, gyros and inertial systems','Holdning og kurs: kompass, gyroer og treghetssystemer','magnetic compass magnetkompass variation deviation dip ands unos turning acceleration errors gyroscope rigidity precession heading indicator attitude indicator turn coordinator vacuum ahrs irs adirs ring laser alignment','Virtual Labs · Instruments','Virtual Labs · Instrumenter'),
 P('gyros.html#compass','Magnetic compass: dip, turning and acceleration errors','Magnetkompass: inklinasjon, sving- og akselerasjonsfeil','magnetic compass magnetkompass ands unos dip inklinasjon variation deviation','Attitude and heading','Holdning og kurs'),
 P('gyros.html#gyro','Gyroscopes: rigidity, precession and drift','Gyroskoper: stivhet, presesjon og drift','gyroscopes gyroskoper rigidity precession earth rate transport wander latitude nut','Attitude and heading','Holdning og kurs'),
 P('gyros.html#ops','Attitude, heading and turn instruments','Holdnings-, kurs- og svinginstrumenter','attitude indicator heading indicator turn coordinator vacuum failure glass ahrs','Attitude and heading','Holdning og kurs'),
 P('gyros.html#irs','Inertial reference and AHRS','Treghetsreferanse og AHRS','irs adirs ahrs ring laser mems alignment schuler gnss','Attitude and heading','Holdning og kurs'),
 P('autoflight.html','Automation and warnings: autopilot, TCAS and EGPWS','Automatikk og varsling: autopilot, TCAS og EGPWS','autopilot flight director fd autothrust autothrottle fma flight mode annunciator armed active alt* capture reversion mode traps modusfeller two-axis tokanals hdg nav apr loc g/s v/s level change thrust levers skyvehendler toga tcas ta ra tau resolution advisory unnvikelsesråd egpws gpws pull up terrain sink rate glideslope bank angle radio altimeter radiohøydemåler','Virtual Labs · Instruments','Virtual Labs · Instrumenter'),
 P('autoflight.html#fma','Autopilot and FMA','Autopilot og FMA','fma armed active capture alt* loc g/s light single jet','Automation and warnings','Automatikk og varsling'),
 P('autoflight.html#traps','Mode traps','Modusfeller','mode traps modusfeller reversion v/s altitude behind','Automation and warnings','Automatikk og varsling'),
 P('autoflight.html#autothrust','Autothrust and thrust levers','Autothrust og skyvehendler','autothrust speed thr clb thr idle levers detent toga','Automation and warnings','Automatikk og varsling'),
 P('autoflight.html#tcas','TCAS','TCAS','tcas ta ra tau climb descend follow the ra','Automation and warnings','Automatikk og varsling'),
 P('autoflight.html#gpws','EGPWS','EGPWS','egpws gpws modes pull up terrain look-ahead','Automation and warnings','Automatikk og varsling'),
 P('autoflight.html#radalt','Radio altimeter','Radiohøydemåler','radio altimeter radiohøydemåler','Automation and warnings','Automatikk og varsling'),
 P('avionics.html','Flight deck systems: EFIS, FMS, engine instruments and how it connects','Cockpitsystemer: EFIS, FMS, motorinstrumenter og hvordan alt henger sammen','avionics system map adiru adc irs ahrs redundancy failure sensor cockpitsystemer','Instrumentation','Instrumentering'),
 P('avionics.html#explore','System map and failures','Systemkart og feil','system map failure unreliable airspeed blocked pitot static port gnss jamming radio altimeter false adr disagree','Flight deck systems','Cockpitsystemer'),
 P('avionics.html#understand','EFIS: PFD, ND and EICAS/ECAM','EFIS: PFD, ND og EICAS/ECAM','efis pfd nd eicas ecam display reversion arc rose plan','Flight deck systems','Cockpitsystemer'),
 P('avionics.html#understand','FMS: position, database and predictions','FMS: posisjon, database og prognoser','fms flight management position anp epu rnp database airac lnav vnav','Flight deck systems','Cockpitsystemer'),
 P('avionics.html#understand','Engine instruments','Motorinstrumenter','engine instruments n1 n2 egt itt torque fuel flow oil vibration motorinstrumenter','Flight deck systems','Cockpitsystemer'),
 P('performance.html','Take-off and landing performance','Start- og landingsytelse','tora toda asda clearway klarflate stopway stoppflate v1 vr v2 vmcg vmbe balanced field balansert bane accelerate-stop accelerate-go startdistanse wind factoring 50 % 150 % slope helning wet våt contaminated kontaminert flap klaff net flight path nettobane second segment obstacle hinder assumed temperature flex derate flat rating landing distance landingsdistanse 60 % 70 % vref class a class b klasse','Virtual Labs · Performance','Virtual Labs · Ytelse'),
 P('performance.html#understand','Key concepts','Nøkkelbegreper','tora toda asda v1 stop go wind slope wet net path landing margins class a b','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#takeoff','Take-off and V1','Start og V1','take-off v1 go stop balanced field accelerate-stop vmcg vmbe clearway stopway','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#climbout','Climb-out and obstacles','Utflyging og hindre','second segment 2.4 % gross net 0.8 % obstacle 35 ft segments vx vy','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#landing','Landing distance','Landingsdistanse','landing distance landingsdistanse 60 % 70 % 1.67 wet 15 % contaminated vref go-around 2.1 % 3.2 %','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#dd-limits','Take-off mass limits','Begrensninger for startvekt','field climb obstacle tyre speed brake energy structural wat','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#dd-flex','Flat rating and reduced thrust','Flat rating og redusert skyvekraft','flex assumed temperature antatt temperatur derate 25 % toga','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#dd-classes','Performance classes A, B and C','Ytelsesklasse A, B og C','class a b c grass gress 1.25 1.2 1.3 1.43 part-cat','Take-off and landing performance','Start- og landingsytelse'),
 P('performance.html#quiz','Test yourself','Test deg selv','quiz','Take-off and landing performance','Start- og landingsytelse'),
 P('fp-vfr.html','VFR navigation plan','VFR-navigasjonsplan','033 vfr nav log navigasjonslogg plog chart kart mef maximum elevation figure true track rettvisende magnetic variation misvisning deviation wind triangle vindtrekant wca heading kurs groundspeed time fuel reserve 30 min 45 min vfr cruising level marsjhøyde semicircular 3500 4500 vmc minimum height minstehøyde tma base','Flight planning','Flygeplanlegging'),
 P('fp-ifr.html','IFR flight plan','IFR-planlegging','033 ifr route rute sid star airway luftvei mea moca grid mora msa minimum altitude minstehøyde semicircular halvsirkel flight level flygenivå rvsm odd even ofp computer flight plan flygelogg top of descent tod rate of descent 3 to 1','Flight planning','Flygeplanlegging'),
 P('fp-fuel.html','Fuel planning','Drivstoffplanlegging','033 fuel drivstoff fuel scheme drivstoffordning taxi trip contingency uforutsett 5 % 3 % fuel era alternate alternativ final reserve endelig reserve 30 min additional extra discretionary skjønn block blokk uplift påfylling litres kg specific gravity density tetthet us gallon imperial gallon lb decision point beslutningspunkt isolated aerodrome isolert 2 hours','Flight planning','Flygeplanlegging'),
 P('fp-brief.html','Briefing, flight plan and monitoring','Briefing, flightplan og overvåking','033 notam q-code q-kode qmrlc aip pib taf becmg tempo prob30 planning minima planleggingsminima eta window pet psr point of equal time point of safe return icao flight plan flightplan item 15 item 18 item 19 eobt dla ifps fuel check drivstoffkontroll minimum fuel mayday fuel','Flight planning','Flygeplanlegging'),
 P('flightplanning.html','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging','vx vy best angle best rate stigning best range best endurance rekkevidde flytid vmd wind headwind motvind optimum altitude step climb ceiling tak cost index kostindeks fuel drivstoff taxi trip contingency uforutsett alternate alternativ final reserve endelig reserve additional extra discretionary minimum fuel mayday fuel pnr etp tankering atc flight plan','Virtual Labs · Performance','Virtual Labs · Ytelse'),
 P('flightplanning.html#understand','Key concepts','Nøkkelbegreper','vx vy range endurance wind jets fly high fuel stack final reserve','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#climb','Climb: Vx and Vy','Stigning: Vx og Vy','vx vy excess thrust power ceiling','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#cruise','Cruise: range and endurance','Marsj: rekkevidde og flytid','best range 1.32 vmd endurance 0.76 vmd headwind tangent lrc cost index','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#fuel','Fuel planning','Drivstoffplanlegging','fuel scheme taxi trip contingency 5 % alternate final reserve 30 45 min additional extra discretionary','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#dd-alt','Altitude, ceilings and step climbs','Høyde, tak og trinnvis stigning','optimum altitude step climb maximum altitude service ceiling buffet','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#dd-enroute','Engine failure en route','Motorstans underveis','drift-down net path 1.1 % 1000 ft 2000 ft escape route','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#alternates','Alternates and planning minima','Alternativer og planleggingsminima','alternates alternativer planning minima two alternates','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#inflight','In-flight fuel','Drivstoff under flyging','minimum fuel mayday fuel fuel check leak','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#dd-pnr','PNR and critical point','PNR og kritisk punkt','pnr point of no return etp critical point','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#tanker','Tankering','Tankering','tankering','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#atc','ATC flight plan','ATC-flygeplan','atc flight plan fpl item 10 item 15 item 18','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('flightplanning.html#quiz','Test yourself','Test deg selv','quiz','Climb, cruise and fuel planning','Stigning, marsj og drivstoffplanlegging'),
 P('gennav.html','Dead reckoning and the flight computer','Dødregning og navigasjonskalkulatoren','wind triangle vindtrekanten heading track drift wca groundspeed variation deviation misvisning 1 in 60 great circle storsirkel rhumb line loksodrom convergency konvergens lambert mercator utc pet pnr atpl 061 latitude longitude bredde lengde nautical mile departure conversion angle polar stereographic grid lmt standard time date line sunrise sunset twilight skumring declination dip isogonal agonic cas tas mach descent gradient fix','Virtual Labs · Navigation','Virtual Labs · Navigasjon'),
 P('gnav-earth.html','The Earth and position','Jorden og posisjon','earth jorden latitude longitude bredde lengde great circle storsirkel rhumb line loksodrom nautical mile nautisk mil departure convergency konvergens conversion angle wgs-84 atpl 061','General navigation','Generell navigasjon'),
 P('gnav-direction.html','Direction and the compass','Retning og kompass','true magnetic compass rettvisende magnetisk kompass variation misvisning deviation deviasjon isogonal dip inklinasjon turning error svingfeil acceleration error akselerasjonsfeil unos ands atpl 061','General navigation','Generell navigasjon'),
 P('gnav-time.html','Time and daylight','Tid og dagslys','time tid utc lmt local mean time standard time date line datolinje arc to time season årstid declination deklinasjon sunrise sunset soloppgang solnedgang twilight skumring night natt atpl 061','General navigation','Generell navigasjon'),
 P('gnav-charts.html','Charts and projections','Kart og projeksjoner','chart kart scale målestokk projection projeksjon conformal konform mercator lambert polar stereographic grid navigation atpl 061','General navigation','Generell navigasjon'),
 P('gennav.html#understand','Key concepts','Nøkkelbegreper','true magnetic compass variation deviation heading track drift 1 in 60 great circle convergency utc pet pnr','General navigation','Generell navigasjon'),
 P('gennav.html#triangle','Wind triangle','Vindtrekanten','wind triangle vindtrekanten heading groundspeed drift crp-5 e6b','General navigation','Generell navigasjon'),
 P('gennav.html#sixty','1 in 60','1 av 60','1 in 60 1 av 60 track error closing angle','General navigation','Generell navigasjon'),
 P('gennav.html#earth','Earth and charts','Jorden og kart','great circle rhumb line convergency mercator lambert polar stereographic','General navigation','Generell navigasjon'),
 P('gennav.html#pet','PET and PNR','PET og PNR','pet pnr point of equal time point of safe return','General navigation','Generell navigasjon'),
 P('gennav.html#quiz','Test yourself','Test deg selv','quiz','General navigation','Generell navigasjon'),
 P('radionav.html','Radio navigation simulator','Radionavigasjonssimulator','vor ndb adf rmi hsi cdi obs to from dme slant range ils localiser glide slope holding entry wind triangle radial qdm relative bearing simulator radar transponder ads-b atpl 062 radio waves wavelength frequency band propagation sky wave ground wave line of sight vdf qte quj night effect coastal refraction phase cone of confusion pulse prf weather radar tilt gnss raim pbn rnp markers','Virtual Labs · Navigation','Virtual Labs · Navigasjon'),
 P('rnav-waves.html','Radio waves and propagation','Radiobølger og utbredelse','radio wave radiobølge frequency frekvens wavelength bølgelengde band bånd lf mf hf vhf uhf shf surface wave sky wave skip distance hopplengde line of sight siktlinje ionosphere atpl 062','Radio navigation','Radionavigasjon'),
 P('rnav-ndb.html','NDB, ADF and VDF','NDB, ADF og VDF','ndb adf vdf qdm qdr qte quj relative bearing relativ peiling rmi night effect natteffekt coastal refraction kystrefraksjon quadrantal atpl 062','Radio navigation','Radionavigasjon'),
 P('rnav-vor.html','VOR and DME','VOR og DME','vor dme radial obs cdi to from cone of confusion doppler vor slant range skrå avstand pairing paring atpl 062','Radio navigation','Radionavigasjon'),
 P('rnav-ils.html','ILS','ILS','ils localiser lokaliser glide path glidebane 90 hz 150 hz ddm false glide path falsk glidebane marker markør outer marker cat i cat ii cat iii dh rvr atpl 062','Radio navigation','Radionavigasjon'),
 P('rnav-radar.html','Radar and the transponder','Radar og transponderen','radar primary primær secondary sekundær ssr transponder mode a mode c mode s squawk 7500 7600 7700 prf pulse weather radar værradar atpl 062','Radio navigation','Radionavigasjon'),
 P('radionav.html#understand','Key concepts','Nøkkelbegreper','radial qdm qdr bearing peiling to from cdi obs rmi adf hsi dme','Radio navigation','Radionavigasjon'),
 P('radionav.html#explore','The navigation simulator','Navigasjonssimulatoren','lessons leksjoner practice øving instructor instruktør intercept avskjære tracking holding ils','Radio navigation','Radionavigasjon'),
 P('radionav.html#try','Try it','Prøv selv','try oppgave','Radio navigation','Radionavigasjon'),
 P('radionav.html#radar','Radar and ADS-B','Radar og ADS-B','radar transponder ssr mode s ads-b squawk','Radio navigation','Radionavigasjon'),
 P('radionav.html#debrief','Key points','Det viktigste','key points det viktigste','Radio navigation','Radionavigasjon'),
 P('gnss.html','GNSS and RNAV','GNSS og RNAV','gnss gps satellites satellitter dop hdop raim fde sbas egnos lpv lnav vnav rnp apch rnav pbn fly-by fly-over cdi scaling containment jamming spoofing','Virtual Labs · Navigation','Virtual Labs · Navigasjon'),
 P('gnss.html#understand','Key concepts: GNSS and PBN','Nøkkelbegreper: GNSS og PBN','pseudorange dop raim fde sbas egnos rnav rnp pbn specifications path terminators','GNSS and RNAV','GNSS og RNAV'),
 P('gnss.html#explore','GNSS and RNP lab','GNSS- og RNP-labben','sky plot dop raim fde egnos lpv lnav vnav fly-by fly-over cdi scaling containment jamming','GNSS and RNAV','GNSS og RNAV'),
 P('gnss.html#try','Try it','Prøv selv','tasks oppgaver','GNSS and RNAV','GNSS og RNAV'),
 P('gnss.html#quiz','Test yourself','Test deg selv','quiz','GNSS and RNAV','GNSS og RNAV'),
 P('holding.html','Holding and instrument approach','Holding og instrumentinnflyging','holding entry sectors teardrop parallel direct wind correction ils localiser glide slope rate of descent cdfa missed approach da mda type a b innflygingssektorer dråpe parallell direkte vindkorreksjon glidebane sinkrate avbrutt innflyging','Virtual Labs · Navigation','Virtual Labs · Navigasjon'),
 P('holding.html#understand','Key concepts: holds and approaches','Nøkkelbegreper: holding og innflyging','anatomy segments minima cat i ii iii','Holding and instrument approach','Holding og instrumentinnflyging'),
 P('holding.html#explore','Hold and approach lab','Holding- og innflygingslab','entry trainer wind ils cdfa missed approach rate of descent','Holding and instrument approach','Holding og instrumentinnflyging'),
 P('holding.html#try','Try it','Prøv selv','tasks oppgaver','Holding and instrument approach','Holding og instrumentinnflyging'),
 P('holding.html#quiz','Test yourself','Test deg selv','quiz','Holding and instrument approach','Holding og instrumentinnflyging'),
 P('orientation.html','Spatial orientation and illusions','Romlig orientering og illusjoner','spatial disorientation desorientering vestibular inner ear indre øre leans graveyard spiral dødsspiral somatogravic false climb go-around coriolis black hole svart hull runway slope width illusion papi','Virtual Labs · Human factors','Virtual Labs · Menneskelige faktorer'),
 P('orientation.html#understand','Key concepts','Nøkkelbegreper','vision semicircular canals otoliths leans spiral somatogravic coriolis runway illusions','Spatial orientation and illusions','Romlig orientering og illusjoner'),
 P('orientation.html#ear','The leans','The leans','leans threshold 2 deg/s canal','Spatial orientation and illusions','Romlig orientering og illusjoner'),
 P('orientation.html#trainer','Graveyard spiral','Dødsspiral','graveyard spiral spin roll-out','Spatial orientation and illusions','Romlig orientering og illusjoner'),
 P('orientation.html#approach','Approach illusions','Illusjoner på innflyging','runway slope width upslope narrow black hole featureless papi','Spatial orientation and illusions','Romlig orientering og illusjoner'),
 P('orientation.html#dd-vest','Vestibular illusions','Vestibulære illusjoner','somatogravic inversion elevator coriolis','Spatial orientation and illusions','Romlig orientering og illusjoner'),
 P('orientation.html#quiz','Test yourself','Test deg selv','quiz','Spatial orientation and illusions','Romlig orientering og illusjoner'),
 P('airspace.html','Airspace and VMC minima','Luftrom og VMC-minima','airspace luftrom class klasse a b c d e f g ctr tma cta controlled kontrollert uncontrolled ukontrollert sera air law luftfartsrett vmc rmz tmz restricted restriksjon special vfr spesiell vfr','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('airspace.html#understand','Airspace classes A to G','Luftromsklasser A til G','class a b c d e f g separation separasjon clearance klarering appendix 4 tillegg 4 250 kt','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('airspace.html#tCls','VMC minima table','VMC-minima tabell','vmc minima table s5-1 8 km 5 km 1500 m 1000 ft clear of cloud fri av skyer','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('airspace.html#explore','The airspace lab','Luftromslabben','ctr tma control zone kontrollsone lower limit nedre grense fl195 transition altitude overgangshøyde','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('airspace.html#kc-svfr','Special VFR','Spesiell VFR','special vfr svfr spesiell vfr 1500 ft 5 km 600 ft 1500 m 140 kt ctr','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('airspace.html#kc-rmz','RMZ and TMZ','RMZ og TMZ','rmz tmz radio mandatory zone transponder mandatory zone radiopliktig transponderpliktig','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('airspace.html#quiz','Test yourself','Test deg selv','quiz','Airspace and VMC minima','Luftrom og VMC-minima'),
 P('law-rules.html','Rules of the air','Lufttrafikkregler','rules of the air lufttrafikkregler sera right of way vikeplikt give way converging head-on overtaking cruising levels marsjnivå semicircular odd even light signals lyssignal green red flashing minimum heights minstehøyde interception avskjæring 121.5','Air law','Luftfartsrett'),
 P('law-ats.html','Air traffic services','Lufttrafikktjenester','ats atc tower approach area control fis alerting flight plan flightplan clearance klarering readback tilbakelesing separation atskillelse rvsm radar 5 nm wake turbulence virvelturbulens category heavy medium light super transition altitude level overgangshøyde overgangsnivå','Air law','Luftfartsrett'),
 P('law-aerodromes.html','Aerodromes: markings, signs and lights','Flyplasser: merking, skilt og lys','aerodrome flyplass runway designator rullebanenummer markings merking threshold terskel displaced holding position venteposisjon signs skilt mandatory location direction runway lights rullebanelys edge centreline papi approach lights taxiway lights stop bar stopplys','Air law','Luftfartsrett'),
 P('flightdynamics.html','Integrated Flight Dynamics Lab','Integrert flydynamikklab','integrated integrert flight dynamics flydynamikk six degrees of freedom 6-dof seks frihetsgrader simulation simulering coupled koblet cause effect årsak virkning scenario a320 icing ising high altitude stor høyde coffin corner buffet pitot static statisk unreliable airspeed upålitelig fart engine failure motorsvikt motorstans sideslip rudder sideror centre of gravity tyngdepunkt cg mountain wave fjellbølge lebølge turbulence turbulens alternate law alternativ lov direct law protections beskyttelser alpha floor thrust lock autothrust autopilot pfd dependency map','Virtual Labs','Virtual Labs'),
 P('flightdynamics.html#explore','The integrated lab: one aeroplane, all subjects','Den integrerte labben: ett fly, alle fagene','3d forces krefter airflow luftstrøm pressure trykk x-ray røntgen flight deck cockpit instruments instrumenter timeline tidslinje replay performance ytelse systems systemer electrics elektrisk hydraulics hydraulikk validated validert','Integrated Flight Dynamics Lab','Integrert flydynamikklab'),
 P('flightdynamics.html#try','Try it: fly the scenarios','Prøv selv: fly scenariene','tasks oppgaver icing engine failure pitot','Integrated Flight Dynamics Lab','Integrert flydynamikklab'),
 P('flightdynamics.html#quiz','Test yourself','Test deg selv','quiz','Integrated Flight Dynamics Lab','Integrert flydynamikklab'),
 P('massbalance.html','Mass and balance','Masse og balanse','031 mass masse balance balanse weight vekt loading lasting bem dom zfm tom lm mzfm mtom mlm traffic load trafikklast payload nyttelast underload underlast overload regulated take-off mass allowed tillatt centre of gravity center tyngdepunkt cg moment arm datum mac lemac index indeks doi load sheet lasteark trim sheet trimark lmc last-minute change envelope konvolutt standard masses standardmasser weighing veiing floor load gulvbelastning running load cargo last ballast','Masses, limits, centre of gravity, trim sheet and cargo','Masser, grenser, tyngdepunkt, trimark og last'),
 P('massbalance.html#understand','Key concepts','Nøkkelbegreper','mass ladder limits moment cg mac forward aft index envelope trim lmc floor load','Mass and balance','Masse og balanse'),
 P('massbalance.html#masses','Masses and limits','Masser og grenser','dom zfm tom lm mzfm mtom mlm allowed take-off mass traffic load underload performance limited regulated','Mass and balance','Masse og balanse'),
 P('massbalance.html#cg','Centre of gravity and the tail force','Tyngdepunkt og kraften på halen','cg mac datum arm moment forward aft limit stability stall speed tail down-force neutral point','Mass and balance','Masse og balanse'),
 P('massbalance.html#loadsheet','Trim sheet and envelope','Trimark og konvolutt','index doi load sheet trim sheet envelope operational limits stabiliser trim fuel index lmc','Mass and balance','Masse og balanse'),
 P('massbalance.html#dd-std','Standard masses and fuel density','Standardmasser og drivstofftetthet','84 kg 88 70 35 baggage 11 13 15 crew 85 75 density 0.79 jet a-1 litres kg','Mass and balance','Masse og balanse'),
 P('massbalance.html#dd-weigh','Weighing and the mass and balance report','Veiing og masse- og balanserapporten','weighing 4 years 9 years fleet mass 0.5 % mlm mac basic empty mass','Mass and balance','Masse og balanse'),
 P('massbalance.html#dd-cargo','Cargo: floor load, running load and securing','Last: gulvbelastning, løpende last og sikring','floor load running load kg/m2 kg/m uld container pallet bulk tie-down securing reverse loading','Mass and balance','Masse og balanse'),
 P('ops-winter.html','Winter operations','Vinteroperasjoner','winter vinter clean aircraft rent fly frost rim de-icing avising anti-icing type i ii iv holdover time hot rwycc runway condition code grf braking action bremsevirkning aquaplaning vannplaning hydroplaning','Performance','Ytelse'),
 P('humanperf.html','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet','attention oppmerksomhet workload arbeidsbelastning startle skvettreaksjon automation mode confusion tem threat error crm assertiveness for-dec dodar fatigue tretthet wocl alcohol alkohol medication hypoxia hypoksi imsafe','Virtual Labs · Human factors','Virtual Labs · Menneskelige faktorer'),
 P('humanperf.html#workload','Workload and attention','Arbeidsbelastning og oppmerksomhet','workload capacity startle underload inverted u','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('humanperf.html#fatigue','Fatigue and the body clock','Tretthet og døgnrytme','fatigue sleep debt circadian wocl frm alcohol equivalent','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('humanperf.html#tem','Threat and error','Trussel og feil','tem threat error undesired aircraft state crm speak up sop','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('humanperf.html#dd-dec','Decision making','Beslutninger','for-dec dodar plan continuation bias hazardous attitudes','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('humanperf.html#dd-hyp','Hypoxia','Hypoksi','hypoxia time of useful consciousness tuc hyperventilation','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('humanperf.html#vision','Vision and see-and-avoid','Syn og se-og-unngå','vision scanning night vision dark adaptation','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('humanperf.html#quiz','Test yourself','Test deg selv','quiz','Human performance: attention, workload, error and fatigue','Menneskelig ytelse: oppmerksomhet, arbeidsbelastning, feil og tretthet'),
 P('simcheck.html','A320 simulator assessment','A320 simulatortest','sim assessment simulator test recruitment airline a320 raw data pf pm callouts steep turns slow flight go-around','Preparing for an airline simulator assessment','Forberedelse til simulatortest hos flyselskap'),
 P('typerating.html','Type rating trainer: King Air B200','Typeratingtrener: King Air B200','type rating typerating b200 king air be20 pt6a systems questions oral exam flashcards','Study plan, cockpit simulators, 320 questions and an oral exam','Studieplan, cockpitsimulatorer, 320 spørsmål og muntlig eksamen'),
 P('preflight.html','Preflight','Preflight','preflight pre-flight forberedelse planning planlegging briefing pack route explorer weather navlog kneeboard','The briefing pack and VFR Route Explorer in one place','Briefingpakken og VFR Route Explorer på ett sted'),
 P('prep.html','Briefing pack','Briefingpakke','prep preparation forberedelse pc skill test proficiency check checkride book hefte print','Your whole flight preparation in one booklet','Hele flyforberedelsen i ett hefte'),
 P('prep.html#s-minima','Planning minima and alternates','Planleggingsminima og alternativer','minima alternate alternativ alternates destination nco ncc cat 0 1 2 planning planlegging dh mda','How many destination alternates, and their minima','Hvor mange destinasjonsalternativer, og minima'),
 P('prep.html#s-mb','Mass and balance','Masse og balanse','mass balance weight cg envelope tyngdepunkt vekt da42 w&b loading','Moments, CG and the envelope','Moment, tyngdepunkt og konvolutt'),
 P('prep.html#s-rwy','Runway performance','Baneytelse','runway performance takeoff landing distance tora lda toda asda crosswind sidevind pressure altitude density','Distances, factors, wind components','Distanser, faktorer, vindkomponenter'),
 P('prep.html#s-fuel','Fuel planning','Drivstoffplanlegging','fuel drivstoff reserve contingency taxi trip final reserve endurance','Trip, contingency, alternate and reserve','Trip, contingency, alternativ og reserve'),
 P('prep.html#s-grad','Climb gradients','Stigegradienter','climb gradient stigegradient sid missed approach % ft/nm oei','Required gradient vs what you can do','Krevd gradient mot det flyet klarer'),
 P('prep.html#s-risk','Risk assessment','Risikovurdering','risk risiko assessment pave imsafe','A quick risk check before you go','En rask risikosjekk før du drar'),
 P('prep.html#s-rcf','Radio failure','Radiosvikt','radio failure rcf comm loss 7600 lost communication','What to do if the radio fails','Hva du gjør ved radiosvikt'),
 P('route.html','VFR Route Explorer','VFR Route Explorer','route explorer route profile ruteprofil route string rutestreng foreflight import metar taf cross-section tverrsnitt sideprofil terrain terreng map kart fix waypoint toc tod vertical profile','Build the route and see it from the side','Bygg ruten og se den fra siden'),
 P('route.html','Draw the profile yourself','Tegn profilen selv','draw tegn goodnotes sketch blank sheet ark','A blank profile sheet to draw on','Et tomt profilark å tegne på'),
 P('planning.html','Navigation log','Navigasjonslogg','nav log navlog wind triangle vindtrekant heading groundspeed wca eta','Headings, times and fuel per leg','Kurser, tider og drivstoff per etappe'),
 P('weather.html','Weather now: METAR, TAF and SIGMET','Vær nå: METAR, TAF og SIGMET','metar taf sigmet radar weather vær været now nå decode avkode dekod ceiling skybase cavok','The latest reports at an aerodrome, and decoding','Siste meldinger på en flyplass, og dekoding'),
 P('sheets.html','Kneeboard sheets','Kneeboard-ark','kneeboard ofp sheet ark print skriv ut vfr ifr','Blank A5 sheets for paper or GoodNotes','Tomme A5-ark for papir eller GoodNotes'),
 P('essentials.html','VFR and IFR essentials','Det viktigste i VFR og IFR','vfr ifr vmc minimum height minstehøyde levels flygenivå semicircular sera essentials airspace luftrom klasse class','The numbers you use on every flight','Tallene du bruker på hver tur'),
 P('essentials.html','VMC minima','VMC-minima','vmc sikt visibility cloud distance avstand skyer klasse g class g 5 km 1500 m sera.5001','Visibility and distance from cloud by airspace','Sikt og avstand til skyer etter luftrom'),
 P('lab.html','Virtual Labs (all labs)','Virtual Labs (alle labber)','lab labs virtual oversikt overview theory teori','Every interactive model, grouped by subject','Alle interaktive modeller, sortert etter fag'),
 P('workspace.html','Flight Intelligence','Flight Intelligence','flight intelligence ai ask spør workspace arbeidsområde my aircraft mine fly documents dokumenter afm poh sop checklist sjekkliste manual notes notater backup sikkerhetskopi','Your aircraft, documents, notes and briefing packs','Fly, dokumenter, notater og briefingpakker'),
 P('workspace.html#/documents','My documents','Mine dokumenter','afm poh sop checklist sjekkliste company manual charts kart pdf','Flight Intelligence','Flight Intelligence'),
 P('workspace.html#/notes','My notes','Mine notater','notes notater notebook','Flight Intelligence','Flight Intelligence'),
 P('workspace.html#/storage','Storage and backup','Lagring og sikkerhetskopi','backup export import sikkerhetskopi eksport','Flight Intelligence','Flight Intelligence'),
 P('training.html','Training: overview','Trening: oversikt','training trening overview oversikt simulators simulatorer simulator cessna 172 c172 da42 king air b200 ifr trainer ifr-trener briefing radio type rating typerating checkride sim check','Simulators, briefings, radio and check preparation','Simulatorer, briefinger, radio og kontrollforberedelse'),
 P('radio.html','Gate to gate','Gate to gate','gate to gate radio atc phraseology fraseologi checklist sjekkliste flow startup taxi clearance klarering da42','A whole trip in order, with ATC answering each call','En hel tur i rekkefølge, der flygelederen svarer på hvert oppkall'),
 P('briefing.html','Briefings (TSADMM)','Briefinger (TSADMM)','briefing departure brief approach brief tsadmm avgangsbrief innflygingsbrief plate','Brief a departure or approach and get a score','Brief en avgang eller innflyging og få poeng'),
 P('radio-drills.html','Radio drills','Radiodriller','radio drill readback tilbakelesing atc calls','Short radio exercises','Korte radioøvelser'),
 P('flows.html','Flow trainer','Flow-trener','flow flows cockpit flow scan pf pm cm1 cm2 sop before start checklist memorise memorize huske a320 king air b200 seneca pa-34 da42 c172 flowdeck','Draw cockpit flows on your cockpit and practise them from memory','Tegn cockpit-flows på cockpiten din og øv på dem fra hukommelsen'),
 P('mcdu.html','MCDU trainer','MCDU-trener','mcdu fms fmgs fmgc fmc a320 airbus cockpit preparation difrip d-i-f-r-i-p init a init b f-pln flight plan flyplan discontinuity diskontinuitet tmpy dir to direct centreline senterlinje sec f-pln runway change rad nav perf take off v1 vr v2 flex approach arrival star holding enable altn diversion data crosscheck aps mcc','Learn the A320 MCDU: cockpit preparation and the functions you use on every flight','Lær A320-MCDU-en: cockpit preparation og funksjonene du bruker på hver flyging'),
 P('ifr.html','IFR trainer','IFR-trener','ifr instrument trainer instrumenttrener radio navigation radionavigasjon vor ndb adf rmi rbi cdi hsi pfd dme radial intercept tracking holding procedure turn base turn approach innflyging','Learn each procedure: understand, think, fly, debrief','Lær hver prosedyre: forstå, tenk, fly, debrief'),
 P('ifr.html#orient','Radial orientation','Radialorientering','which radial am i on hvilken radial obs from to rmi tail hale','IFR trainer','IFR-trener'),
 P('ifr.html#trackIn','Track inbound to a VOR','Følge kurs inn til VOR','tracking inbound wind correction vindkorreksjon cdi needle nål','IFR trainer','IFR-trener'),
 P('ifr.html#intIn','Intercept a course','Fange en kurs','intercept interception 30 45 lead ledning overshoot','IFR trainer','IFR-trener'),
 P('ifr.html#ndb','NDB homing and tracking','NDB homing og tracking','ndb adf rbi homing tracking drift avdrift qdm qdr','IFR trainer','IFR-trener'),
 P('ifr.html#dme','DME arc','DME-bue','dme arc bue lead radial ledende radial wingtip','IFR trainer','IFR-trener'),
 P('ifr.html#holdEntry','Holding entry','Inngang til holding','holding entry inngang direct direkte parallel parallell teardrop offset 70','IFR trainer','IFR-trener'),
 P('ifr.html#hold','Holding pattern','Holdingmønster','holding pattern timing wind correction triple tre ganger outbound','IFR trainer','IFR-trener'),
 P('ifr.html#pt','Procedure turn 45/180','Prosedyresving 45/180','procedure turn prosedyresving 45 180 protected side','IFR trainer','IFR-trener'),
 P('ifr.html#base','Base turn','Base turn','base turn reversal','IFR trainer','IFR-trener'),
 P('ifr.html#vordme','VOR/DME approach','VOR/DME-innflyging','vor dme approach cdfa mda profile profil faf','IFR trainer','IFR-trener'),
 P('ifr.html#ils','ILS approach','ILS-innflyging','ils localiser localizer glide slope glidebane da decision altitude','IFR trainer','IFR-trener'),
 P('fi.html','Flight Intelligence','Flight Intelligence','flight intelligence instructor instruktør afm poh fcom qrh sop aircraft systems systemer limitations begrensninger oral exam muntlig scenario revision repetisjon documents dokumenter','Your own instructor that answers from your documents','Din egen instruktør som svarer fra dokumentene dine'),
 P('checkride.html','Check preparation','Kontrollforberedelse','checkride pc skill test oral muntlig examiner eksaminator easa questions spørsmål','The instructor questions you like an examiner, from your documents','Instruktøren spør deg ut som en eksaminator, fra dokumentene dine'),
 P('da42-3d.html','Glass cockpit simulator','Glass cockpit-simulator','glass cockpit simulator pfd mfd autopilot da42 ils vor take-off avgang procedures prosedyrer','Fly the DA42 with a glass-cockpit panel','Fly DA42 med et glass cockpit-panel'),
 P('da42-3d.html','DA42 3D cockpit (beta)','DA42 3D-cockpit (beta)','3d cockpit look around se deg rundt da42 beta webgl canopy','Simulators','Simulatorer'),
 P('b200.html','King Air B200 cockpit trainer','King Air B200 cockpittrener','king air b200 turboprop autofeather engine start motorstart emergency descent nøddescent pressurisation trykkabin beta reverse procedures prosedyrer','Classic analog panel, procedures and emergencies','Klassisk analogt panel, prosedyrer og nødprosedyrer'),
 P('b200-3d.html','King Air B200 cockpit trainer','King Air B200 cockpittrener','3d cockpit flight deck look around se deg rundt king air b200 be20 turboprop pt6a autofeather engine start motorstart pedestal power quadrant effekthendler side console','Simulators','Simulatorer'),
 P('profile.html','Your progress','Din progresjon','profile profil progress progresjon rank rang xp','Rank, points and what to do next','Rang, poeng og hva du bør gjøre nå')
];
/* Air law is hidden for now (owner, Dec 2026) */
for(let i=IDX.length-1;i>=0;i--) if(/^(airspace|law-rules|law-ats|law-aerodromes)\.html/.test(IDX[i].u)) IDX.splice(i,1);
/* ---------- utregninger ---------- */
const num=s=>parseFloat(String(s).replace(',','.'));
const r0=v=>Math.round(v), r1=v=>Math.round(v*10)/10;
function calc(q){ const t=' '+q.toLowerCase().replace(/,/g,'.')+' '; let m;
  // sidevind: 270/15(G25) rwy 24
  if((m=t.match(/(\d{3})\s*[\/@]\s*(\d{1,3})(?:g(\d{1,3}))?(?:\s*kt)?[^\d]*(?:rwy|runway|bane|rw)?\s*(\d{1,2})[lrc]?\b/))||(m=t.match(/(\d{3})(\d{2,3})(?:g(\d{2,3}))?kt[^\d]*(\d{1,2})[lrc]?\b/))){ const wd=+m[1], ws=+m[2], gs=m[3]?+m[3]:null, rw=+m[4]*10; if(wd<=360&&rw<=360){ const a=(wd-rw)*Math.PI/180, hw=ws*Math.cos(a), xw=ws*Math.sin(a), xg=gs?Math.abs(gs*Math.sin(a)):null;
    return {h:L({en:'Wind components',no:'Vindkomponenter'}),v:`${hw>=0?L({en:'Headwind',no:'Motvind'}):L({en:'Tailwind',no:'Medvind'})} ${r0(Math.abs(hw))} kt · ${L({en:'crosswind',no:'sidevind'})} ${r0(Math.abs(xw))} kt ${xw>0?L({en:'from the right',no:'fra høyre'}):xw<0?L({en:'from the left',no:'fra venstre'}):''}${xg?` (${L({en:'gusts',no:'kast'})} ${r0(xg)})`:''}`,u:'prep.html#s-rwy'}; } }
  // sinkrate: 3° 120 kt
  if((m=t.match(/(\d(?:\.\d)?)\s*(?:°|deg|grader|degree)\D{0,12}?(\d{2,3})\s*(?:kt|knop)/))||(m=t.match(/(?:rod|sinkrate|rate of descent|descent)\D{0,8}(\d{2,3})\s*(?:kt)?/))&&!t.match(/%/)){ const ang=m[2]?num(m[1]):3, gs=m[2]?+m[2]:+m[1]; if(gs>=40&&gs<=400&&ang>0&&ang<10){ const f=Math.tan(ang*Math.PI/180)*6076/60;
    return {h:L({en:`Rate of descent on ${ang}°`,no:`Sinkrate på ${ang}°`}),v:`${r0(gs*f/10)*10} ft/min · ${r0(Math.tan(ang*Math.PI/180)*6076)} ft/NM`,u:'holding.html#explore'}; } }
  // gradient: 3.3 % 120 kt
  if((m=t.match(/(\d{1,2}(?:\.\d+)?)\s*%\D{0,10}(\d{2,3})\s*kt/))){ const g=num(m[1]), gs=+m[2]; return {h:L({en:`Climb gradient ${g} %`,no:`Stigegradient ${g} %`}),v:`${r0(g*60.76)} ft/NM · ${r0(g*gs*1.013/10)*10} ft/min ${L({en:'at',no:'ved'})} ${gs} kt`,u:'prep.html#s-grad'}; }
  // trykkhøyde / tetthetshøyde: elev 1500 qnh 1003 (t 25)
  if((m=t.match(/(?:elev|elevation|høyde|pa|alt)\D{0,4}(-?\d{1,5})\D{0,12}qnh\D{0,3}(\d{3,4})(?:\D{1,10}(?:t|temp|oat)\D{0,3}(-?\d{1,2}))?/))||(m=t.match(/qnh\D{0,3}(\d{3,4})\D{0,12}(?:elev|elevation|høyde|alt)\D{0,4}(-?\d{1,5})(?:\D{1,10}(?:t|temp|oat)\D{0,3}(-?\d{1,2}))?/))){ let el=+m[1], q=+m[2]; if(q<900){ [el,q]=[q,el]; } if(q>900&&q<1100){ const pa=el+(1013-q)*30; let v=`${L({en:'Pressure altitude',no:'Trykkhøyde'})} ${r0(pa)} ft`; if(m[3]!=null){ const isa=15-2*pa/1000, da=pa+120*(+m[3]-isa); v+=` · ${L({en:'density altitude',no:'tetthetshøyde'})} ≈ ${r0(da/10)*10} ft (ISA ${r1(isa)} °C)`; } return {h:L({en:'Pressure altitude',no:'Trykkhøyde'}),v,u:'airdata.html#settings'}; } }
  // skybase: temp 16 dew 11 / 16/11
  if((m=t.match(/(?:cloud base|skybase|spread|spredning)\D{0,6}(-?\d{1,2})\D{1,8}(-?\d{1,2})/))){ const a=+m[1], b=+m[2]; return {h:L({en:'Cumulus cloud base',no:'Cumulus-skybase'}),v:`(${a} − ${b}) × 400 ≈ ${r0(Math.max(0,a-b)*400/100)*100} ft AGL`,u:'clouds.html#lift'}; }
  // tid: 60 nm 120 kt
  if((m=t.match(/(\d{1,4}(?:\.\d)?)\s*nm\D{0,8}(\d{2,3})\s*kt/))){ const d=num(m[1]), gs=+m[2], mn=d/gs*60; return {h:L({en:'Time',no:'Tid'}),v:`${Math.floor(mn/60)}:${String(r0(mn%60)).padStart(2,'0')} (${r0(mn)} min)`,u:'planning.html'}; }
  // enheter
  const cv=[[/(-?\d+(?:\.\d+)?)\s*(?:ft|fot|feet)\b/, v=>`${r0(v*0.3048)} m`,'ft → m'],[/(-?\d+(?:\.\d+)?)\s*(?:m|meter)\b(?!\w)/, v=>`${r0(v/0.3048)} ft`,'m → ft'],[/(\d+(?:\.\d+)?)\s*(?:kt|knop|knots)\b/, v=>`${r0(v*1.852)} km/h · ${r0(v*0.5144)} m/s`,'kt'],
   [/(\d+(?:\.\d+)?)\s*km\/h/, v=>`${r0(v/1.852)} kt`,'km/h → kt'],[/(\d{3,4}(?:\.\d+)?)\s*hpa/, v=>`${(v*0.02953).toFixed(2)} inHg`,'hPa → inHg'],[/(\d{2}\.\d{1,2})\s*(?:inhg|in)\b/, v=>`${r0(v/0.02953)} hPa`,'inHg → hPa'],
   [/(\d+(?:\.\d+)?)\s*(?:nm|nautical)\b/, v=>`${r1(v*1.852)} km`,'NM → km'],[/(\d+(?:\.\d+)?)\s*km\b/, v=>`${r1(v/1.852)} NM`,'km → NM'],[/(\d+(?:\.\d+)?)\s*(?:usg|us gal|gal)\b/, v=>`${r1(v*3.785)} L`,'USG → L'],[/(\d+(?:\.\d+)?)\s*(?:l|liter|litre)\b/, v=>`${r1(v/3.785)} USG`,'L → USG'],
   [/(\d+(?:\.\d+)?)\s*(?:kg)\b/, v=>`${r0(v*2.2046)} lb`,'kg → lb'],[/(\d+(?:\.\d+)?)\s*(?:lb|lbs)\b/, v=>`${r0(v/2.2046)} kg`,'lb → kg'],[/(-?\d+(?:\.\d+)?)\s*°?\s*f\b/, v=>`${r1((v-32)/1.8)} °C`,'°F → °C']];
  for(const [re,f,lab] of cv){ const mm=t.match(re); if(mm&&t.trim().split(/\s+/).length<=5) return {h:lab,v:f(num(mm[1])),u:null}; }
  return null; }
/* ---------- søk ---------- */
const STOP=new Set(['kt','nm','ft','m','qnh','elev','elevation','rwy','runway','bane','t','temp','oat','deg','the','a','an','is','what','how','why','hva','hvordan','hvorfor','er','en','et','og','and','of','to','i','på','in','for','med','with','min','hpa','kg','lb','usg','l']);
const WORDS=IDX.map(e=>new Set(e.k.split(/[^\p{L}\p{N}]+/u).filter(Boolean)));
function score(q){ const w=q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>1&&!STOP.has(x)&&!/^\d+$/.test(x));
  if(!w.length) return []; return IDX.map((e,i)=>{ let s=0; w.forEach(x=>{ if(WORDS[i].has(x)) s+=3; else if([...WORDS[i]].some(v=>v.startsWith(x))) s+=x.length>=4?2:1; else if(x.length>=4&&e.k.includes(x)) s+=1; }); return {e,s}; }).filter(x=>x.s>=2).sort((a,b)=>b.s-a.s).slice(0,5); }
/* ---------- one search over everything: pages, every Virtual Labs Key concepts card, the theory library, the glossary ----------
   Sources: IDX above (pages and sections), data/labindex.json (every card's title, first sentence and "More" text, built by
   tools/lab-index.py), theory.js (the Flight Intelligence theory library, each entry tied to its lab) and glossary.js (terms,
   each tied to the lab that explains it). The last three arrive with the first focus on the box.
   Matching is forgiving, so anything close to what you typed is listed: whole words, word starts both ways, the same word
   stem (stall/stalling, vinge/vingen), one typo in words of five letters or more (and in four-letter words that are not words
   of the site, such as "elms" for "elmo"), and the abbreviations pilots type (SYN). The deep-dive folds are searched too.
   Ranking: the title counts most, then keywords, then the body text; all query words found ranks above some. */
const SYN={aoa:['angle of attack','angrepsvinkel'],'αi':['induced angle'],alpha:['angle of attack'],cl:['lift coefficient','clmax'],cd:['drag coefficient'],cp:['centre of pressure','trykksenter'],
 cg:['centre of gravity','tyngdepunkt'],mac:['mean aerodynamic chord'],vmd:['minimum drag'],vmp:['minimum power'],vs:['stall speed','stallfart'],mcrit:['critical mach','kritisk machtall'],mdd:['drag divergence'],
 vortex:['vortices','virvel','virvler'],vortices:['vortex','virvler'],airfoil:['aerofoil','profil'],aerofoil:['airfoil','profil'],isa:['standard atmosphere','standardatmosfære'],cb:['cumulonimbus'],
 cat:['clear air turbulence'],ws:['wind shear','vindskjær'],llws:['wind shear'],rvr:['runway visual range'],ins:['inertial'],irs:['inertial'],ap:['autopilot'],ra:['resolution advisory','radio altimeter'],
 tod:['top of descent'],pnr:['point of no return'],pet:['equal time'],sid:['departure'],star:['arrival'],tuc:['useful consciousness'],sd:['spatial disorientation','desorientering'],
 parasitt:['parasite'],parasite:['parasitt'],indusert:['induced'],induced:['indusert'],motstand:['drag'],drag:['motstand'],løft:['lift'],lift:['løft'],stall:['steiling'],
 vind:['wind'],wind:['vind'],ice:['ising'],icing:['ising'],ising:['icing'],tåke:['fog'],fog:['tåke'],sky:['cloud'],skyer:['clouds'],cloud:['sky'],motor:['engine'],engine:['motor'],
 fart:['speed'],speed:['fart'],høyde:['altitude','height'],altitude:['høyde'],trykk:['pressure'],pressure:['trykk'],vinge:['wing'],wing:['vinge'],stabilitet:['stability'],stability:['stabilitet'],
 turbulens:['turbulence'],turbulence:['turbulens'],front:['fronts'],tordenvær:['thunderstorm'],thunderstorm:['tordenvær','cumulonimbus'],hypoksi:['hypoxia'],hypoxia:['hypoksi'],
 kompass:['compass'],compass:['kompass'],propell:['propeller'],propeller:['propell'],navigasjon:['navigation'],navigation:['navigasjon'],luftrom:['airspace'],airspace:['luftrom'],
 innflyging:['approach'],approach:['innflyging'],venting:['holding'],holding:['venting'],ytelse:['performance'],performance:['ytelse'],drivstoff:['fuel'],fuel:['drivstoff']};
const QSTOP=new Set(['the','a','an','is','are','was','what','whats','how','why','does','do','explain','define','meaning','mean','show','me','hva','hvordan','hvorfor','er','betyr','forklar','vis','meg','en','et','ei','og','and','of','to','i','på','in','for','med','with','om','about','av','vs','versus','mellom','between','det','den','dem','de','that','this','it','on','at','by','or','eller','som','når','when','kt','kts','knots','knop','ft','feet','fot','nm','km','hpa','inhg','kg','lb','lbs','usg','rwy','bane','deg','til','fra','from','into','a320','da42']);
const lw=s=>String(s||'').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/* a light stem, English and Norwegian, so plurals and inflections meet */
const stem=w=>{ if(w.length<5) return w; let s=w;
  for(const [a,b] of [['ies','y'],['sses','ss'],['ing',''],['ene',''],['ane',''],['ers','er'],['ed',''],['es',''],['en',''],['et',''],['er',''],['s',''],['e',''],['a','']]) if(s.length-a.length>=4&&s.endsWith(a)&&!(a==='s'&&s.endsWith('ss'))){ s=s.slice(0,s.length-a.length)+b; break; }
  return s; };
/* at most one edit (insert, delete, change, swap of two letters) between a and b */
function near1(a,b){ const la=a.length, lb=b.length; if(Math.abs(la-lb)>1||a===b) return a===b; let i=0; while(i<la&&i<lb&&a[i]===b[i]) i++;
  if(la===lb){ if(a.slice(i+1)===b.slice(i+1)) return true; return a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2); }
  return la>lb? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1); }
const DOCS=[], VOCAB=new Set();
function addDoc(o){ const T=new Set(lw((o.t.en||'')+' '+(o.t.no||''))), K=new Set(lw(o.k||'')), B=new Set(lw(o.b||''));
  const S=w=>new Set([...w].map(stem)); [T,K,B].forEach(s=>s.forEach(w=>VOCAB.add(w)));
  DOCS.push(Object.assign(o,{T,K,B,TA:[...T],KA:[...K],BA:[...B],TS:S(T),KS:S(K),BS:S(B),tt:((o.t.en||'')+' '+(o.t.no||'')).toLowerCase()})); }
IDX.forEach(e=>{ addDoc({u:e.u,t:e.t,d:e.d,k:e.k,b:'',kind:'page',tag:e.u.split(/[?#]/)[0].replace('.html',''),boost:e.u.includes('#')?0.2:0.4}); });
let LX=false, lxP=null;
const loadLX=()=>lxP||(lxP=Promise.all([
  fetch('data/labindex.json').then(r=>r.json()).then(d=>{ (d.labs||[]).forEach(lab=>{ (lab.c||[]).forEach((c,i)=>{ const n=String(i+1).padStart(2,'0');
    addDoc({u:c.href||(lab.f+(c.k?'#kc-'+c.k:'')),t:c.t,d:{en:'Key concept '+n+' · '+lab.t.en,no:'Nøkkelbegrep '+n+' · '+lab.t.no},k:c.d.en+' '+c.d.no,b:(c.m?c.m.en+' '+c.m.no:''),kind:'card',tag:lab.f.replace('.html',''),boost:0.5}); });
    /* the deep-dive folds under Key concepts: found by their title and their text, and opened by the link (concepts.js) */
    (lab.x||[]).forEach(x=>{ addDoc({u:lab.f+(x.id?'#'+x.id:'#understand'),t:x.t,d:{en:'Deep dive · '+lab.t.en,no:'Dypdykk · '+lab.t.no},k:(x.s?x.s.en+' '+x.s.no:''),b:(x.b?x.b.en+' '+x.b.no:''),kind:'card',tag:lab.f.replace('.html',''),boost:0.3}); }); }); }).catch(()=>{}),
  (window.THEORY?Promise.resolve():new Promise(ok=>{ const sc=document.createElement('script'); sc.src='theory.js?v=6'; sc.onload=ok; sc.onerror=ok; document.head.appendChild(sc); })).then(()=>{ const T=window.THEORY; if(!T||!T.items) return;
    T.items.forEach(x=>{ if(!x.lab) return; const sj=T.subjects&&T.subjects[x.subj]; addDoc({u:x.lab,t:x.title,d:{en:'Theory'+(sj?' · '+sj.en:''),no:'Teori'+(sj?' · '+sj.no:'')},k:x.kw,b:(x.en||'')+' '+(x.no||''),kind:'theory',tag:{en:'theory',no:'teori'},boost:0}); }); }),
  (window.GLOSS?Promise.resolve():new Promise(ok=>{ const sc=document.createElement('script'); sc.src='glossary.js?v=4'; sc.onload=ok; sc.onerror=ok; document.head.appendChild(sc); })).then(()=>{ const G=window.GLOSS&&window.GLOSS.G; if(!G) return;
    Object.values(G).forEach(v=>{ if(!v||!v[3]) return; const term=typeof v[0]==='string'?{en:v[0],no:v[0]}:v[0];
      addDoc({u:v[3],t:{en:term.en+' · '+v[1].en,no:term.no+' · '+v[1].no},d:{en:'Glossary · '+v[2].en,no:'Ordliste · '+v[2].no},k:'',b:v[2].en+' '+v[2].no,kind:'gloss',tag:{en:'glossary',no:'ordliste'},boost:0.1}); }); })
]).then(()=>{ LX=true; }));
function hits(q,max){ const toks=lw(q).filter(x=>!QSTOP.has(x)&&!/^\d+$/.test(x)&&(x.length>1||/[α-ω]/.test(x))); if(!toks.length) return {list:[],n:0};
  /* each query word becomes a group: the word, its synonyms (some are phrases) and the words of the site one typo away */
  const groups=toks.map(x=>{ const fz=x.length>=5||(x.length===4&&!VOCAB.has(x))?[...VOCAB].filter(v=>v!==x&&v.length>=4&&near1(x,v)&&(x.length>=5||v[0]===x[0])):[]; return {x,st:stem(x),syn:SYN[x]||[],fz}; });
  const part=(set,arr,sset,w,st)=>set.has(w)?2:sset.has(st)?1.5:(w.length>=4&&arr.some(v=>v.startsWith(w)||(v.length>=4&&w.startsWith(v))))?1.2:0;
  const one=(d,g)=>{ let b=0; const pt=(w,st)=>{ const t=part(d.T,d.TA,d.TS,w,st), k=part(d.K,d.KA,d.KS,w,st), y=part(d.B,d.BA,d.BS,w,st); return Math.max(t?3*t:0,k?2*k:0,y?y:0); };
    b=pt(g.x,g.st);
    g.syn.forEach(a=>{ const ws=lw(a).filter(w=>!QSTOP.has(w)); if(!ws.length) return; const sc=ws.map(w=>pt(w,stem(w))); if(sc.every(v=>v>0)) b=Math.max(b,Math.min(...sc)*0.95); });
    if(b<2) g.fz.forEach(w=>{ b=Math.max(b,(d.T.has(w)?6:d.K.has(w)?4:d.B.has(w)?2:0)*0.6); }); /* a typo counts only as the whole word, never stemmed or cut again */
    return b; };
  const need=groups.length<=2?groups.length:Math.ceil(groups.length*0.6), ql=toks.join(' ');
  const out=[]; DOCS.forEach((d,i)=>{ let s=0,m=0; groups.forEach(g=>{ const b=one(d,g); if(b>0){ s+=b; m++; } }); if(m<need) return;
    if(m===groups.length) s+=1.5; if(groups.length>1&&d.tt.includes(ql)) s+=3; s+=d.boost; if(s>=1.1) out.push({d,s,i}); });
  out.sort((a,b)=>b.s-a.s||a.i-b.i);
  const seen=new Set(), list=[]; for(const h of out){ const key=h.d.u+'|'+h.d.t.en; if(seen.has(key)) continue; seen.add(key); list.push(h); }
  return {list:list.slice(0,max||40),n:list.length}; }
/* ---------- UI ---------- */
/* the bar itself (.nsearch, .in, input) is styled in site.css, so it is in place before this file loads */
const css=`.nsearch .res{position:absolute;left:var(--gl);right:var(--gr);max-width:var(--shell);margin:6px auto 0;background:var(--sheet);border:1px solid var(--rule);border-radius:var(--radius-lg);box-shadow:var(--shadow-pop);overflow:hidden}
.nsearch .res[hidden]{display:none}
.nsearch .it{display:flex;justify-content:space-between;gap:12px;padding:10px 14px;text-decoration:none;color:var(--ink);border-top:1px solid var(--rule-2);cursor:pointer}
.nsearch .it:first-child{border-top:0}.nsearch .it.on,.nsearch .it:hover{background:var(--accent-wash)}
.nsearch .it b{font-weight:600}.nsearch .it small{color:var(--ink-2);font-size:13px}
.nsearch .wxl{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:6px;font-size:13.5px;font-weight:600}.nsearch .wxl a{color:var(--accent);text-decoration:none}.nsearch .wxl a:hover{text-decoration:underline}.nsearch .wxl a:after{content:' →'}.nsearch .calc{background:var(--wash)}.nsearch .wx code{display:block;font-family:var(--f-mono);font-size:12.5px;line-height:1.4;white-space:pre-wrap;margin:3px 0 0;color:var(--ink)}.nsearch .wx .ag{color:var(--ink-2);font-weight:400}.nsearch .calc .v{font-family:var(--f-mono);font-size:14.5px}
.nsearch .ai{padding:12px 14px;font-size:14.5px;line-height:1.5;color:var(--ink);border-top:1px solid var(--rule-2)}
.nsearch .ai{max-height:min(70vh,640px);overflow:auto}.nsearch .ai .aq{color:var(--ink-2);font-size:13.5px;margin-bottom:6px}.nsearch .ai .aa p{margin:0 0 8px}.nsearch .ai .aa ul{margin:0 0 8px;padding-left:20px}.nsearch .ai .gk{font-size:11px;color:var(--ink-3);border:1px solid var(--rule);border-radius:3px;padding:0 4px;margin-left:3px;white-space:nowrap}.nsearch .ai .er{color:var(--warning)}.nsearch .ai .ft{font-size:12px;color:var(--ink-3);margin:8px 0 0;background:none;padding:0}
.nsearch .ai .lk{margin-top:8px;display:flex;gap:8px;flex-wrap:wrap}.nsearch .ai .lk a{font-size:13.5px;border:1px solid var(--rule);border-radius:var(--radius);padding:3px 10px;text-decoration:none;color:var(--accent)}
.nsearch .sm{font-size:12px;color:var(--ink-3)}.nsearch .res{max-height:min(74vh,720px);overflow:auto;overscroll-behavior:contain}.nsearch .cnt{padding:7px 14px 6px;font-family:var(--f-mono);font-size:11px;letter-spacing:.04em;color:var(--ink-3);border-bottom:1px solid var(--rule-2);background:var(--wash)}.nsearch .it small.tg{flex:none;white-space:nowrap}.nsearch .it small.tg.k-theory,.nsearch .it small.tg.k-gloss{color:var(--accent)}.nsearch .ai .lk.lab{align-items:center}.nsearch .ai .lk.lab .sm{margin-right:2px}
.nsearch .ol>span{min-width:0}.nsearch .ol .ln{display:block;font-size:13.5px;line-height:1.45;color:var(--ink);margin-top:2px}.nsearch .ol .ln.mu{color:var(--ink-2);font-size:12px}
.nsearch .olb{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:3px;font:600 11.5px/1.6 var(--f-mono,ui-monospace,monospace);color:#fff;vertical-align:1px}
.nsearch .olb.vfr{background:#1e8e3e}.nsearch .olb.near{background:#b77800}.nsearch .olb.svfr{background:#c2410c}.nsearch .olb.ifr{background:#d93025}`;
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
const EX={en:['crosswind 270/15 rwy 24','ENTO','alternates NCO','3° 120 kt','holding entry','elev 1500 qnh 1003 t 25','what is an occlusion?'],no:['sidevind 270/15 bane 24','ENTO','alternativer NCO','3° 120 kt','holding entry','elev 1500 qnh 1003 t 25','hva er en okklusjon?']};
/* NOTAM: the official source per state lives in icaobrief.js (ICB.notam), shared with VFR Route Explorer */
/* ICAO code of a European aerodrome → AIP link (the server finds the AD 2 page in force, or the state's portal) */
const icaoOf=q=>{ const m=String(q).trim().toUpperCase().match(/^([A-Z]{2}[A-Z0-9]{2})$/); return m&&/^(E|L|B[GIK]|GC|U[BDGKM])/.test(m[1])?m[1]:null; };
let APN=null, apP=null;
const loadAp=()=>apP||(apP=fetch('data/nav-eu.json').then(r=>r.json()).then(d=>{ APN={}; (d.ap||[]).forEach(a=>{ APN[a[0]]={n:a[1],lat:a[2],lon:a[3],el:a[4]}; }); }).catch(()=>{ APN={}; }));
/* sun and twilight (sun.js, computed here) for the aerodrome; loaded the first time an ICAO code is typed */
/* "now at the aerodrome" (icaobrief.js): SERA status from the METAR, SIGMETs, freezing level and a radar picture */
let icbP=null; const loadIcb=()=>icbP||(icbP=new Promise(ok=>{ if(window.ICB) return ok(); const sc=document.createElement('script'); sc.src='icaobrief.js?v=10'; sc.onload=ok; sc.onerror=ok; document.head.appendChild(sc); }));
let olP=null; const loadOl=()=>olP||(olP=new Promise(ok=>{ if(window.OUT) return ok(); const sc=document.createElement('script'); sc.src='outlook.js?v=2'; sc.onload=ok; sc.onerror=ok; document.head.appendChild(sc); }));
let sunP=null; const loadSun=()=>sunP||(sunP=new Promise(ok=>{ if(window.SUN) return ok(); const sc=document.createElement('script'); sc.src='sun.js?v=1'; sc.onload=ok; sc.onerror=ok; document.head.appendChild(sc); }));
function mount(){ let box=document.querySelector('.nsearch'); if(box&&box.dataset.w) return; const head=document.querySelector('header.site'); if(!head){ setTimeout(mount,50); return; }
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  /* site.js places the box before first paint (no jump); this only builds it when it is missing */
  if(!box){ box=document.createElement('div'); box.className='nsearch noprint'; box.setAttribute('role','search');
    box.innerHTML=`<div class="in">${ICON}<input type="search" autocomplete="off" spellcheck="false" aria-label="Search or ask"><span class="hint"></span></div><div class="res" hidden></div>`;
    const sub=document.querySelector('nav.trnav'); (sub&&sub.previousElementSibling===head?sub:head).insertAdjacentElement('afterend',box); }
  box.dataset.w='1';
  const inp=box.querySelector('input'), res=box.querySelector('.res'), hint=box.querySelector('.hint');
  /* combobox semantics: the input owns the list of results, the marked row is announced */
  res.id='nsres'; res.setAttribute('role','listbox'); inp.setAttribute('role','combobox'); inp.setAttribute('aria-autocomplete','list'); inp.setAttribute('aria-controls','nsres'); inp.setAttribute('aria-expanded','false');
  new MutationObserver(()=>{ inp.setAttribute('aria-expanded',String(!res.hidden)); if(res.hidden) inp.removeAttribute('aria-activedescendant'); }).observe(res,{attributes:true,attributeFilter:['hidden']});
  let exi=0; const ph=()=>{ const ex=EX[no()?'no':'en']; inp.setAttribute('aria-label',L({en:'Search or ask',no:'Søk eller spør'})); res.setAttribute('aria-label',L({en:'Search results',no:'Søkeresultater'})); inp.placeholder= innerWidth<=640? L({en:'Ask or search…',no:'Spør eller søk …'}) : L({en:'Ask or search anything, e.g. ',no:'Spør eller søk etter hva som helst, f.eks. '})+ex[exi%ex.length]; hint.textContent=L({en:'answers right here',no:'svar rett her'}); };
  ph(); setInterval(()=>{ if(!inp.value&&document.activeElement!==inp){ exi++; ph(); } },4000);
  new MutationObserver(ph).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  let sel=0, items=[], aiCtl=null;
  /* live METAR and TAF: an ICAO code (or 'metar engm', 'taf engm enbr') answers right here, from /api/wx */
  const WXQ=q=>{ const m=q.trim().toUpperCase().match(/^(?:(METAR|TAF)\s+)?([A-Z]{4}(?:[\s,]+[A-Z]{4}){0,3})$/); if(!m) return null; const ids=m[2].split(/[\s,]+/); return {ids,kind:m[1]||'',forced:!!m[1]}; };
  const WXC={}; let wxT=null;
  function wxRow(w){ const quiet=!w.forced&&w.ids.length===1; const parts=w.ids.map(id=>{ const c=WXC[id]; if(quiet&&(!c||c.busy||c.err)) return ''; if(!c||c.busy) return `<b>${id}</b> <span class="ag">${L({en:'fetching…',no:'henter …'})}</span>`; if(c.err) return `<b>${id}</b> <span class="ag">${L({en:'the weather service did not answer',no:'værtjenesten svarte ikke'})}</span>`;
      if(!c.m&&!c.t) return w.forced||w.ids.length>1?`<b>${id}</b> <span class="ag">${L({en:'no METAR or TAF',no:'ingen METAR eller TAF'})}</span>`:'';
      const age=c.mt?Math.round((Date.now()-new Date(c.mt))/60e3):null, ag=age==null?'':age<120?age+' min':Math.round(age/60)+' h';
      const sb=w.kind!=='TAF'&&c.m&&window.ICB?ICB.badge(c.m,L)+(ICB.ifrBadge?ICB.ifrBadge(c.m,L):''):'';
      return `<b>${id}</b>${c.n?' <span class="ag">'+esc(c.n)+'</span>':''}${sb}${w.kind!=='TAF'&&c.m?`<code>${esc(c.m)}${ag?` <span class="ag">(${ag} ${L({en:'ago',no:'siden'})})</span>`:''}</code>`:''}${w.kind!=='METAR'&&c.t?`<code>${esc(c.t)}</code>`:''}`; }).filter(Boolean);
    return parts.length?`<div class="it calc wx" data-i="0"><span>${parts.join('<br>')}</span><small>${L({en:'Decode',no:'Dekod'})} →</small></div>`:''; }
  /* one weather block for a single aerodrome: METAR, TAF, SERA status, SIGMETs, freezing level and radar together,
     with the Weather page's tabs (Now, Forecast, Decode) as links inside it */
  function wxOne(ic,ap,i){ const c=WXC[ic]; let pre='', bd='';
    if(!c||c.busy) pre=`<span class="icb-l"><small>METAR / TAF: ${L({en:'fetching…',no:'henter …'})}</small></span>`;
    else if(c.err) pre=`<span class="icb-l"><small>METAR / TAF: ${L({en:'the weather service did not answer',no:'værtjenesten svarte ikke'})}</small></span>`;
    else if(!c.m&&!c.t) pre=`<span class="icb-l"><small>${L({en:'No METAR or TAF from this aerodrome',no:'Ingen METAR eller TAF fra denne flyplassen'})}</small></span>`;
    else { const age=c.mt?Math.round((Date.now()-new Date(c.mt))/60e3):null, ag=age==null?'':age<120?age+' min':Math.round(age/60)+' h';
      if(c.m&&window.ICB) bd=ICB.badge(c.m,L)+(ICB.ifrBadge?ICB.ifrBadge(c.m,L):'');
      pre=(c.m?`<code>${esc(c.m)}${ag?` <span class="ag">(${ag} ${L({en:'ago',no:'siden'})})</span>`:''}</code>`:'')+(c.t?`<code>${esc(c.t)}</code>`:''); }
    const h=`<b>${L({en:'Weather at ',no:'Vær på '})}${esc(ic)}</b>${bd}`;
    const post=`<span class="wxl"><a href="weather.html?ids=${ic}">${L({en:'Now',no:'Nå'})}</a><a href="outlook.html?icao=${ic}">${L({en:'Forecast, 14 days',no:'Varsel, 14 dager'})}</a><a href="weather.html?ids=${ic}#decode">${L({en:'Decode',no:'Dekod'})}</a></span>`;
    const met=c&&!c.busy&&!c.err?(c.m||''):c&&c.err?'':undefined;
    const inner=window.ICB&&ap?ICB.html(ic,met,L,ap,{h,pre,post}):`<span class="icb"><span class="icb-ls"><span class="icb-h">${h}</span>${pre}${post}</span></span>`;
    return `<div class="it wx icbrow wxone" data-i="${i}">${inner}</div>`; }
  async function wxGet(ids){ const need=ids.filter(id=>!WXC[id]||(!WXC[id].busy&&Date.now()-WXC[id].at>120e3)); if(!need.length) return; need.forEach(id=>WXC[id]={busy:1,at:Date.now()});
    try{ const r=await fetch('/api/wx?ids='+need.join(','),{headers:{accept:'application/json'}}); const j=await r.json(); if(!j||!j.ok) throw 0;
      need.forEach(id=>{ const st=j.stations&&j.stations[id]||{}; WXC[id]={at:Date.now(),m:st.metar&&st.metar.raw||'',mt:st.metar&&st.metar.obsTime,t:st.taf&&st.taf.raw||'',n:st.name||''}; }); }
    catch(e){ need.forEach(id=>WXC[id]={at:Date.now(),err:1}); }
    if(!res.hidden) draw(); }
  /* forecast outlook: an aerodrome and a time ("ENTO mandag kl 10", "ENGM tomorrow 14z") answers here from /api/outlook (outlook.js) */
  const OLHINT=/\d|vær|weather|forecast|prognose|morgen|morra|tomorrow|today|i ?dag|mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i;
  const OLC={};
  function olGet(q){ if(q.length<6||!OLHINT.test(q)||!/^https?:/.test(location.protocol)) return null;
    if(!window.OUT||!window.SUN||!APN){ Promise.all([loadOl(),loadSun(),loadAp()]).then(()=>{ if(inp.value.trim()===q&&!res.hidden) draw(); }); return null; }
    const r=OUT.query(q,c=>!!APN[c],Date.now(),SUN.tzOf); if(!r) return null;
    let ic=r.icao, last=false; if(!ic){ if(!r.intent) return null; try{ ic=localStorage.getItem('bb-ol-icao')||localStorage.getItem('bb-sun-icao'); }catch(e){} last=true; }
    if(!ic||!APN[ic]) return {hint:1};
    const tz=SUN.tzOf(ic), w=r.icao?r.when:OUT.parseWhen(q,Date.now(),tz); if(!w) return null;
    return {ic,ap:APN[ic],ms:w.ms,tz,last}; }
  function olRow(o,i){ if(o.hint) return `<div class="it ol" data-i="${i}"><span><b>${L({en:'Weather forecast',no:'Værvarsel'})}</b><span class="ln mu">${L({en:"Add the aerodrome's ICAO code, e.g. “ENTO monday 10”.",no:'Legg til ICAO-koden til flyplassen, f.eks. «ENTO mandag kl 10».'})}</span></span></div>`;
    const t=new Date(o.ms).toISOString().slice(0,13)+':00Z', u=`outlook.html?icao=${o.ic}&t=${t}`, k=o.ic+'|'+t;
    const loc=no()?'nb-NO':'en-GB', when=new Intl.DateTimeFormat(loc,{weekday:'short',day:'numeric',month:'short',timeZone:o.tz||'UTC'}).format(new Date(o.ms))+' '+SUN.hm(new Date(o.ms),o.tz)+(o.tz?' '+L({en:'local',no:'lokal'})+' ('+SUN.hm(new Date(o.ms),'UTC')+'Z)':'Z');
    let body='', badge='';
    const far=o.ms>Date.now()+14*864e5, past=o.ms<Date.now()-2*36e5;
    if(far) body=`<span class="ln mu">${L({en:'More than 14 days ahead: no weather model reaches that far.',no:'Mer enn 14 dager fram: ingen værmodell rekker så langt.'})}</span>`;
    else if(past) body=`<span class="ln mu">${L({en:'That hour has passed: see the METAR.',no:'Den timen er passert: se METAR-en.'})}</span>`;
    else { const c=OLC[k];
      if(!c){ OLC[k]={busy:1}; OUT.get(o.ap,o.ic,o.ms).then(j=>{ OLC[k]={j}; if(!res.hidden) draw(); }); }
      if(!c||c.busy) body=`<span class="ln mu">${L({en:'Reading the weather models…',no:'Leser værmodellene …'})}</span>`;
      else if(!c.j||!c.j.ok) body=`<span class="ln mu">${esc((c.j&&c.j.message)||L({en:'The weather models could not be read right now.',no:'Værmodellene kunne ikke leses akkurat nå.'}))}</span>`;
      else { const cs=c.j.hours[c.j.tIdx].cons, wd=OUT.words(cs,L,{elevFt:o.ap.el});
        badge=`<span class="olb ${cs.sera==='vfr'&&cs.near?'near':cs.sera}">${esc(wd.status)}</span>`;
        let tw=''; try{ const D=SUN.day(SUN.localDate(new Date(o.ms),o.tz),o.ap.lat,o.ap.lon), c0=D.civil[0], c1=D.civil[1];
          tw= c0&&c1 ? L({en:'Civil twilight ',no:'Sivilt tussmørke '})+SUN.hm(c0,o.tz)+'–'+SUN.hm(c1,o.tz)+' · '+(o.ms<c0.getTime()||o.ms>=c1.getTime()?L({en:'night (EASA) at this hour',no:'natt (EASA) denne timen'}):L({en:'day at this hour',no:'dag denne timen'}))
            : D.allDayLight&&D.allDayLight.civil ? L({en:'No night this day: civil twilight or sun all night',no:'Ingen natt denne dagen: sivilt tussmørke eller sol hele natta'}) : L({en:'Night all day (polar night)',no:'Natt hele døgnet (mørketid)'}); }catch(e){}
        body=wd.lines.slice(0,4).map(x=>`<span class="ln">${esc(x)}</span>`).join('')+(tw?`<span class="ln">${esc(tw)}</span>`:'')+`<span class="ln mu">${L({en:'Model estimate, not an official forecast',no:'Modellestimat, ikke en offisiell prognose'})} · ${L({en:'confidence',no:'sikkerhet'})} ${esc(wd.conf)}${c.j.taf&&c.j.taf.covers?' · '+L({en:'the TAF covers this hour: plan with the TAF',no:'TAF-en dekker denne timen: planlegg etter TAF-en'}):''}</span>`; } }
    return `<a class="it ol" data-i="${i}" href="${u}"><span><b>${esc(o.ic)} · ${esc(when)}</b>${badge}${o.last?` <small>(${L({en:'last aerodrome',no:'sist brukte flyplass'})})</small>`:''}${body}</span><small>${L({en:'Full analysis',no:'Full analyse'})} →</small></a>`; }
  function draw(){ const q=inp.value.trim(); if(!q){ res.hidden=true; return; }
    const w=/^https?:/.test(location.protocol)?WXQ(q):null, wr=w?wxRow(w):'';
    if(w){ clearTimeout(wxT); wxT=setTimeout(()=>wxGet(w.ids),250); if(!window.ICB) loadIcb().then(()=>{ if(!res.hidden) draw(); }); }
    const ol=olGet(q);
    const c=wr||ol?null:calc(q), quiet=!!(c||wr||ol); if(!LX) loadLX().then(()=>{ if(inp.value.trim()===q&&!res.hidden&&!(turns.length&&turns[turns.length-1].q===q)) draw(); });
    const all=hits(q,40), hl=quiet?all.list.filter(x=>x.s>=7).slice(0,3):all.list; items=[]; let h='';
    if(ol){ items.push(ol.hint?{hint:1}:{u:'outlook.html?icao='+ol.ic+'&t='+new Date(ol.ms).toISOString().slice(0,13)+':00Z',ol:1}); h+=olRow(ol,0); }
    const ic=w&&w.forced?null:icaoOf(q), one=!!(ic&&w&&w.ids.length===1&&w.ids[0]===ic);
    if(wr&&!one){ items.push({u:'weather.html?ids='+w.ids.join(',')+(w.kind==='TAF'?'&k=T':'')}); h+=wr; }
    if(ic){ const ap=APN&&APN[ic], nm=ap&&ap.n;
      if(one&&!ol){ items.push({u:'weather.html?ids='+ic}); h+=wxOne(ic,ap,items.length-1); } if(!APN) loadAp().then(()=>{ if(icaoOf(inp.value.trim())===ic) draw(); }); if(!window.SUN) loadSun().then(()=>{ if(icaoOf(inp.value.trim())===ic) draw(); });
      const again=()=>{ if(icaoOf(inp.value.trim())===ic&&!res.hidden) draw(); }; if(!window.ICB) loadIcb().then(again); else if(ap) ICB.ensure(ic,ap,again);
      const u='/api/aip?icao='+ic+'&go=1'; items.push({u,ext:1});
      h+=`<a class="it" data-i="${items.length-1}" href="${u}" target="_blank" rel="noopener"><span><b>${esc(ic)}${nm?' · '+esc(nm):''}</b><br><small>${L({en:'AIP and charts (AD 2), the edition in force today',no:'AIP og kart (AD 2), utgaven som gjelder i dag'})}</small></span><small>AIP ↗</small></a>`;
      if(window.ICB){ const ns=ICB.notam(ic); items.push({u:ns.url,ext:1});
        h+=`<a class="it" data-i="${items.length-1}" href="${ns.url}" target="_blank" rel="noopener"><span><b>NOTAM</b><br><small>${L({en:'Official source: ',no:'Offisiell kilde: '})}${esc(ns.name)}${ns.direct?'':L({en:' (type '+ic+')',no:' (skriv '+ic+')'})}</small></span><small>NOTAM ↗</small></a>`; }  if(ap&&window.SUN){ const tz=SUN.tzOf(ic), D=SUN.day(SUN.localDate(new Date(),tz),ap.lat,ap.lon), t=d=>SUN.hm(d,tz), su='sun.html?icao='+ic; items.push({u:su});
        const body= D.civil[0]&&D.civil[1] ? `${L({en:'Civil twilight from',no:'Sivilt tussmørke fra'})} ${t(D.civil[0])} · ${L({en:'sunrise',no:'soloppgang'})} ${t(D.rise)} · ${L({en:'sunset',no:'solnedgang'})} ${t(D.set)} · ${L({en:'night (EASA) from',no:'natt (EASA) fra'})} <b>${t(D.civil[1])}</b>`
          : D.allDayLight.civil ? L({en:'No night today: civil twilight or sun all night',no:'Ingen natt i dag: sivilt tussmørke eller sol hele natta'}) : L({en:'Night all day (polar night)',no:'Natt hele døgnet (mørketid)'});
        h+=`<a class="it" data-i="${items.length-1}" href="${su}"><span><b>${L({en:'Sun and twilight today',no:'Sol og tussmørke i dag'})}</b> <small>${tz?L({en:'local time ',no:'lokal tid '})+SUN.offset(D.noon,tz):'UTC'}</small><br><small>${body}</small></span><small>sun</small></a>`; }
    }
    if(c){ items.push({u:c.u}); h+=`<div class="it calc" data-i="0"><span><b>${esc(c.h)}</b><br><span class="v">${esc(c.v)}</span></span>${c.u?`<small>${L({en:'Open the tool',no:'Åpne verktøyet'})} →</small>`:''}</div>`; }
    if(hl.length&&!quiet) h+=`<div class="cnt">${all.n} ${L(all.n===1?{en:'match',no:'treff'}:{en:'matches',no:'treff'})}${all.n>hl.length?L({en:` · the ${hl.length} closest`,no:` · de ${hl.length} nærmeste`}):''}${LX?'':' · '+L({en:'loading more…',no:'henter mer …'})}</div>`;
    hl.forEach(({d:e})=>{ items.push({u:e.u}); const sub=L(e.d), sb=sub.length>120?sub.slice(0,117).replace(/\s+\S*$/,'')+' …':sub; h+=`<a class="it" data-i="${items.length-1}" href="${esc(e.u)}"><span><b>${esc(L(e.t))}</b><br><small>${esc(sb)}</small></span><small class="tg k-${e.kind}">${esc(typeof e.tag==="object"?L(e.tag):e.tag)}</small></a>`; });
    items.push({ai:1}); h+=`<div class="it" data-i="${items.length-1}"><span><b>${L({en:'Ask the instructor',no:'Spør instruktøren'})}:</b> ${esc(q)}</span><small>Enter${hl.length||c?' ↵':''}</small></div>`;
    res.innerHTML=h+`<div class="aiw"></div>`; res.hidden=false; sel=0; mark(); }
  function mark(){ res.querySelectorAll('.it').forEach(e=>{ const on=+e.dataset.i===sel; e.classList.toggle('on',on); e.id='nsres-'+e.dataset.i; e.setAttribute('role','option'); e.setAttribute('aria-selected',String(on)); if(on){ inp.setAttribute('aria-activedescendant',e.id); if(res.scrollHeight>res.clientHeight) e.scrollIntoView({block:'nearest'}); } }); }
  function go(i){ const it=items[i]; if(!it) return; if(it.ai) return ask(); if(it.ext){ window.open(it.u,'_blank','noopener'); return; } if(it.u) location.href=it.u; }
  inp.addEventListener('input',draw); inp.addEventListener('focus',()=>{ const t=turns[turns.length-1]; if(t&&t.q===inp.value.trim()) aiPaint(); else if(inp.value.trim()) draw(); });
  inp.addEventListener('keydown',e=>{ if(e.key==='ArrowDown'){ e.preventDefault(); sel=Math.min(items.length-1,sel+1); mark(); } else if(e.key==='ArrowUp'){ e.preventDefault(); sel=Math.max(0,sel-1); mark(); }
    else if(e.key==='Enter'){ e.preventDefault(); const q=inp.value.trim(); if(!q) return; if(items[0]&&items[0].ol) return go(sel); if(/\?$/.test(q)||/^(hva|hvorfor|hvordan|når|what|why|how|when|can|kan|is|er) /i.test(q)) return ask(); go(sel); } else if(e.key==='Escape'){ res.hidden=true; inp.blur(); } });
  res.addEventListener('click',e=>{ const it=e.target.closest('.it'); if(!it) return; if(it.tagName!=='A'&&e.target.closest('a')) return; const i=+it.dataset.i; if(items[i]&&items[i].ai){ e.preventDefault(); ask(); } else if(it.tagName!=='A'&&items[i]&&items[i].u){ location.href=items[i].u; } });
  document.addEventListener('pointerdown',e=>{ if(!box.contains(e.target)) res.hidden=true; });
  document.addEventListener('keydown',e=>{ if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); inp.focus(); } });
  /* Flight Intelligence answers right here in the box (fiq.js: the same prompt as the front-page box, /api/atc);
     on fi.html the question goes into the page's own conversation */
  const ld=src=>new Promise((ok,ko)=>{ if(document.querySelector(`script[src="${src}"]`)) return ok(); const sc=document.createElement('script'); sc.src=src; sc.onload=ok; sc.onerror=ko; document.head.appendChild(sc); });
  let fiP=null; const loadFi=()=>fiP||(fiP=Promise.all([window.NAI?0:ld('ai.js?v=9'),window.EASA?0:ld('easa.js?v=11'),window.THEORY?0:ld('theory.js?v=6'),window.FIQ?0:ld('fiq.js?v=2')]).catch(()=>{}));
  const turns=[]; let aiBusy=false;
  function aiPaint(){ const t=turns[turns.length-1]; if(!t) return; items=[{u:'fi.html?q='+encodeURIComponent(t.q.slice(0,600))}];
    const body=t.err?`<p class="er">${esc(t.err)}</p>`:t.a==null?`<p class="ft">${L({en:'Flight Intelligence is thinking…',no:'Flight Intelligence tenker …'})}</p>`:FIQ.md(t.a,t.list,t.th,L({en:'general knowledge',no:'generell kunnskap'}));
    res.innerHTML=`<div class="ai" aria-live="polite"><div class="aq"><b>${esc(t.q)}</b></div><div class="aa">${body}</div>${t.a!=null||t.err?`${(()=>{ const lh=hits(t.q,4).list.filter(x=>x.d.kind==='card'||/Virtual Labs/.test(x.d.d.en)).slice(0,3); return lh.length?`<div class="lk lab"><span class="sm">${L({en:'See it in Virtual Labs:',no:'Se det i Virtual Labs:'})}</span>${lh.map(x=>`<a href="${esc(x.d.u)}">${esc(L(x.d.t))}</a>`).join('')}</div>`:''; })()}<div class="lk"><a href="fi.html?q=${encodeURIComponent(t.q.slice(0,600))}">${L({en:'Continue in Flight Intelligence →',no:'Fortsett i Flight Intelligence →'})}</a><a href="fi.html#docs">${L({en:'Answer from my own AFM and SOP →',no:'Svar fra min egen AFM og SOP →'})}</a></div><p class="ft">${L({en:'Ask a follow-up in the search box. AI can be wrong: check rules in the current EASA texts.',no:'Still oppfølgingsspørsmål i søkefeltet. KI kan ta feil: sjekk regler i gjeldende EASA-tekster.'})}</p>`:''}</div>`;
    res.hidden=false; sel=0; }
  async function ask(){ const q=inp.value.trim(); if(!q) return;
    if(window.FI_ASK&&/fi\.html$/.test(location.pathname)){ res.hidden=true; inp.value=''; window.FI_ASK(q); return; }
    if(aiBusy) return; aiBusy=true;
    const t={q:q.slice(0,1500),a:null,list:[],th:[]}; turns.push(t); if(turns.length>6) turns.shift(); aiPaint();
    try{ await loadFi();
      if(!window.FIQ||!window.NAI||!(await NAI.ready)) t.err=L({en:'Flight Intelligence is not available right now.',no:'Flight Intelligence er ikke tilgjengelig akkurat nå.'});
      else { const pt=turns.slice(0,-1).reverse().find(x=>x.a), ctx=pt&&q.length<160?q+' '+pt.q:q;
        const own=EASA.isRules(q)?EASA.search(q,4):[], more=ctx!==q&&EASA.isRules(ctx)?EASA.search(ctx,4):[];
        t.list=[...own,...more.filter(x=>!own.includes(x))].slice(0,5); t.th=window.THEORY?THEORY.search(ctx,3):[];
        t.a=String(await NAI.text(FIQ.prompt(q,t.list,false,t.th,turns,'search bar'),{tier:'default'})||'').split(/\n-{3,}\s*\n?/)[0];
        if(!t.a.trim()){ t.a=null; t.err=NAI.errText({code:'other'}); } } }
    catch(e){ t.err=window.NAI?NAI.errText(e):L({en:'Flight Intelligence is not available right now.',no:'Flight Intelligence er ikke tilgjengelig akkurat nå.'}); }
    aiBusy=false; if(turns[turns.length-1]===t&&inp.value.trim()===q) aiPaint(); }
  inp.addEventListener('focus',()=>{ loadLX(); if(location.protocol.startsWith('http')) loadFi(); },{once:true});
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
window.NSEARCH={calc,score,hits,loadLX};
})();
