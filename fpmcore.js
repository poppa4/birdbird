/* NORDAP – fpmcore.js: the pure maths behind the Flight planning labs (fp-vfr, fp-ifr, fp-fuel, fp-brief; EASA 033).
   No DOM, no state. Loaded in the page as window.FPM and in Node (tests/fpm.test.mjs) through vm.
   Uses GNAV (gennavcore.js) for the wind triangle when present. Directions in degrees, distances NM, speeds kt,
   times minutes, fuel kg unless stated. Variation east-positive: magnetic = true − variation. Teaching values only. */
(function(root){
'use strict';
const norm=a=>((a%360)+360)%360;
const D2R=Math.PI/180;
function tri(tas,trk,wdir,wspd){
  const G=root.GNAV; if(G&&G.headingFor) return G.headingFor(tas,trk,wdir,wspd);
  const a=(wdir-trk)*D2R, cross=wspd*Math.sin(a), head=wspd*Math.cos(a); const wca=Math.asin(Math.max(-1,Math.min(1,cross/tas)))/D2R;
  return {ok:true,hdg:norm(trk+wca),trk:norm(trk),gs:tas*Math.cos(wca*D2R)-head,wca,drift:-wca,head,cross}; }
/* one leg of a navigation log: true track, distance, TAS, wind (true), variation (E +), fuel flow kg/h */
function leg(o){ const w=tri(o.tas,o.tt,o.wdir,o.wspd), mh=norm(w.hdg-(o.vari||0)), mt=norm(o.tt-(o.vari||0)), t=o.dist/w.gs*60;
  return {tt:norm(o.tt),th:w.hdg,wca:w.wca,mt,mh,gs:w.gs,min:t,fuel:o.ff*t/60,dist:o.dist}; }
/* a whole log: legs [{tt,dist,wdir,wspd,vari}], common tas and ff; cumulative time and fuel remaining from a start fuel */
function navlog(legs,tas,ff,start){ let tmin=0,fuel=start||0,dist=0; return legs.map(l=>{ const r=leg(Object.assign({tas,ff},l)); tmin+=r.min; fuel-=r.fuel; dist+=r.dist; return Object.assign(r,{cumMin:tmin,cumDist:dist,rem:fuel}); }); }
/* fuel units */
const L_PER_USG=3.785411784, L_PER_IG=4.54609, LB_PER_KG=2.20462262;
const kgFromL=(l,sg)=>l*sg, lFromKg=(kg,sg)=>kg/sg, lbFromKg=kg=>kg*LB_PER_KG, kgFromLb=lb=>lb/LB_PER_KG, lFromUsg=g=>g*L_PER_USG, lFromIg=g=>g*L_PER_IG;
/* the fuel stack (EASA, turbine aeroplane, simplified): contingency 5 % of trip but not less than 5 min holding; final reserve 30 min holding */
function stack(o){ const cont=Math.max((o.contPct??5)/100*o.trip,(o.hold||0)*5/60), fr=(o.hold||0)*(o.frMin??30)/60;
  const min=(o.taxi||0)+o.trip+cont+(o.altn||0)+fr+(o.add||0); return {taxi:o.taxi||0,trip:o.trip,cont,altn:o.altn||0,fr,add:o.add||0,extra:o.extra||0,min,total:min+(o.extra||0)}; }
/* decision-point procedure: the larger of fuel to destination 1 with contingency only on the part from the DP,
   and fuel to destination 2 (via the DP) with the normal contingency on its whole trip. Trips are kg from departure. */
function decisionPoint(o){
  const a=(o.taxi||0)+o.trip1+0.05*(o.trip1-o.tripDP)+(o.altn1||0)+o.fr+(o.add||0);
  const b=(o.taxi||0)+o.trip2+0.05*o.trip2+(o.altn2||0)+o.fr+(o.add||0);
  const std=(o.taxi||0)+o.trip1+0.05*o.trip1+(o.altn1||0)+o.fr+(o.add||0);
  return {a,b,req:Math.max(a,b),std,saved:std-Math.max(a,b)}; }
/* isolated aerodrome (turbine): instead of alternate + final reserve, two hours at normal cruise consumption above destination */
const isolated=(cruiseFF)=>2*cruiseFF;
/* descent: distance for a height loss on a 3° path (≈ 318 ft/NM), or with the rule of thumb 3 NM per 1000 ft */
const todDist=(h,ftPerNm)=>h/(ftPerNm||318.4);
const todRule=h=>3*h/1000;
const rod=(gs,ftPerNm)=>gs*(ftPerNm||318.4)/60;
/* in-flight fuel check: planned remaining vs actual at a checkpoint, and the projected remaining at destination
   if the extra burn so far continues at the same rate per minute flown */
function fuelCheck(o){ const diff=o.actual-o.planned, rate=o.elapsed>0?diff/o.elapsed:0, atDest=o.plannedDest+diff+rate*o.toGo;
  return {diff,atDest,belowFR:atDest<o.fr,belowMin:atDest<o.fr+(o.altn||0)}; }
/* planning minima window: from one hour before to one hour after the ETA */
const window1h=eta=>[eta-60,eta+60];
/* fuel uplift: what must go in, in litres, from the required and the remaining mass and the density */
const uplift=(reqKg,remKg,sg)=>{ const kg=Math.max(0,reqKg-remKg); return {kg,l:kg/sg,usg:kg/sg/L_PER_USG,ig:kg/sg/L_PER_IG,lb:kg*LB_PER_KG}; };
root.FPM={norm,tri,leg,navlog,L_PER_USG,L_PER_IG,LB_PER_KG,kgFromL,lFromKg,lbFromKg,kgFromLb,lFromUsg,lFromIg,stack,decisionPoint,isolated,todDist,todRule,rod,fuelCheck,window1h,uplift};
})(typeof window!=='undefined'?window:globalThis);
