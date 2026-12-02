// Node tests for radnavcore.js (run: node tests/radnav.test.mjs). Expected values are hand-computed.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const ctx={}; ctx.globalThis=ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(here,'..','radnavcore.js'),'utf8'),ctx);
const R=ctx.RADNAV;
let pass=0, fail=0; const fails=[];
const near=(a,b,t)=>a===b||Math.abs(a-b)<=(t??1e-6);
function eq(name,got,exp,tol){ const ok= typeof exp==='number'? near(got,exp,tol) : got===exp; if(ok) pass++; else { fail++; fails.push(`${name}: got ${got}, expected ${exp}`); } }

/* wavelength: λ (m) = 300 / f (MHz) */
eq('VOR 113 MHz: λ ≈ 2.65 m',R.lambda(113e6),2.653,0.002); eq('NDB 300 kHz: λ ≈ 1000 m',R.lambda(300e3),999.3,0.5); eq('DME 1 GHz: 0.3 m',R.lambda(1e9),0.2998,1e-4);
eq('band of 350 kHz = MF',R.band(350e3),'MF'); eq('band of 200 kHz = LF',R.band(200e3),'LF'); eq('VOR = VHF',R.band(113e6),'VHF'); eq('GP 333 MHz = UHF',R.band(333e6),'UHF'); eq('DME = UHF',R.band(1e9),'UHF'); eq('weather radar 9.3 GHz = SHF',R.band(9.3e9),'SHF'); eq('HF 10 MHz',R.band(10e6),'HF');
/* line of sight */
eq('LOS 10 000 ft, station at sea level ≈ 123 NM',R.los(10000,0),123,1e-9); eq('LOS FL360 & 400 ft ≈ 258 NM',R.los(36000,400),1.23*(Math.sqrt(36000)+20),1e-9); eq('LOS 2500 ft = 61.5 NM',R.los(2500),61.5,1e-9);
/* timing */
eq('12.36 µs per NM',R.usPerNM,12.36,0.01); eq('echo from 100 NM ≈ 1236 µs',R.echoUs(100),1235.5,1); eq('back to range',R.rangeNM(R.echoUs(57)),57,1e-9);
eq('DME 10 NM: 50 + 123.6 µs',R.dmeUs(10),173.55,0.1);
eq('PRF 1000 → max range ≈ 80.9 NM',R.maxRange(1000),80.94,0.05); eq('PRF 250 → 323.7 NM',R.maxRange(250),323.7,0.2);
eq('1 µs pulse → min range ≈ 0.08 NM (150 m)',R.minRange(1)*1852,149.9,0.2);
/* DME slant */
eq('overhead at 6076 ft: ground 0',R.ground(1,6076.12),0,1e-6); eq('slant 10 NM at 36 456 ft (6 NM) → ground 8 NM',R.ground(10,6*6076.12),8,1e-9);
/* ADF */
eq('MH 090 + RB 045 = QDM 135',R.qdm(90,45),135); eq('MH 300 + RB 100 → QDM 040',R.qdm(300,100),40); eq('QDR = QDM + 180',R.qdr(300,100),220);
/* VOR CDI */
let c=R.cdi(90,95); eq('course 090 FROM, on radial 095: FROM',c.flag,'FROM'); eq('needle left 5°',c.dev,-5);
c=R.cdi(270,95); eq('course 270 TO, on radial 095: TO',c.flag,'TO'); eq('needle right 5°',c.dev,5);
c=R.cdi(90,180); eq('abeam: OFF',c.flag,'OFF');
c=R.cdi(360,20); eq('20° off: full scale (5 dots)',c.dots,-5);
eq('cone at 6076 ft, 45°: 1 NM',R.cone(6076.12,45),1,1e-9);
/* ILS */
eq('LOC full scale 0.155 DDM at 2.5°',R.locDDM(2.5,2.5),0.155,1e-12); eq('GP on the path: 0 DDM',R.gpDDM(3,3),0,1e-12); eq('3° ≈ 318 ft/NM',R.gpHeight(1,3),318.4,0.2);
eq('1 µs clock error ≈ 300 m',R.clockRangeError(1e-6),299.8,0.1); eq('Mode A codes',R.MODEA_CODES,4096);

console.log(`radnav: ${pass} passed, ${fail} failed`); if(fail){ console.log(fails.join('\n')); process.exit(1); }
