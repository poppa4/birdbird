/* NORDAP – radnavcore.js: the numbers behind the Radio navigation ATPL course (EASA 062). Pure functions, no DOM.
   Tested in tests/radnav.test.mjs. Teaching values; not for navigation. */
(function(root){
'use strict';
const C=299792458, NM=1852, D2R=Math.PI/180, R2D=180/Math.PI;
const norm=a=>((a%360)+360)%360;
const diff=(a,b)=>{ let d=((a-b)%360+540)%360-180; return d===-180?180:d; };
/* wavelength (m) from frequency (Hz), and back */
const lambda=f=>C/f, freqOf=l=>C/l;
/* ITU bands with the radio aids that use them (Hz) */
const BANDS=[['VLF',3e3,30e3],['LF',30e3,300e3],['MF',300e3,3e6],['HF',3e6,30e6],['VHF',30e6,300e6],['UHF',300e6,3e9],['SHF',3e9,30e9],['EHF',30e9,300e9]];
const band=f=>{ const b=BANDS.find(x=>f>=x[1]&&f<x[2]); return b?b[0]:(f<3e3?'ELF':'THF'); };
/* the aids and their frequencies (Hz): [key, low, high] */
const AIDS=[['NDB',190e3,1750e3],['HF comms',2.85e6,22e6],['ILS LOC',108.1e6,111.95e6],['VOR',108e6,117.95e6],['VHF comms',118e6,136.975e6],['ILS GP',328.6e6,335.4e6],['DME',960e6,1215e6],['SSR',1030e6,1090e6],['GNSS',1164e6,1610e6],['Weather radar',9.3e9,9.4e9],['Radio altimeter',4.2e9,4.4e9]];
/* line-of-sight range (NM) for heights in feet: 1.23 × (√h1 + √h2) */
const los=(h1,h2)=>1.23*(Math.sqrt(Math.max(0,h1))+Math.sqrt(Math.max(0,h2||0)));
/* radar and DME timing: µs for the radio wave to go out and back over d NM, and back again */
const usPerNM=2*NM/C*1e6;                       // ≈ 12.36 µs per NM of range
const echoUs=d=>d*usPerNM, rangeNM=us=>us/usPerNM;
const DME_DELAY=50;                              // µs fixed reply delay at the ground station
const dmeUs=d=>d*usPerNM+DME_DELAY;
/* maximum unambiguous range (NM) of a pulse radar from its PRF (pulses per second) */
const maxRange=prf=>C/(2*prf)/NM;
/* minimum range (NM) set by the pulse length (µs) */
const minRange=pw=>C*pw*1e-6/2/NM;
/* DME: slant range (NM) and height (ft) → ground range (NM) */
const ground=(slant,hft)=>{ const h=hft/6076.12; return slant>h?Math.sqrt(slant*slant-h*h):0; };
/* ADF: QDM = magnetic heading + relative bearing; QDR = QDM ± 180 */
const qdm=(mh,rb)=>norm(mh+rb), qdr=(mh,rb)=>norm(mh+rb+180);
/* VOR: CDI deflection in degrees (+ needle right, − left), and the TO/FROM flag, for an OBS course and the radial you are on.
   Full scale is 10° (5 dots of 2°). Flag OFF within about 1° of abeam. */
function cdi(course,radial){ const f=diff(radial,course); const from=Math.abs(f)<90; const off=Math.abs(Math.abs(f)-90)<1.5;
  const dev=from?diff(course,radial):diff(radial,course+180); return {dev,from,off,dots:Math.max(-5,Math.min(5,dev/2)),flag:off?'OFF':from?'FROM':'TO'}; }
/* VOR phase: the variable signal lags the reference by the radial (degrees) */
const vorPhase=radial=>norm(radial);
/* VOR cone of confusion: radius (NM) at height h ft for a half-angle a (deg, about 40–50° from the vertical) */
const cone=(hft,a)=>hft/6076.12*Math.tan((a==null?45:a)*D2R);
/* ILS localiser: DDM at an angle off the centreline, for a course sector half-width hw (deg) where DDM = 0.155 */
const locDDM=(ang,hw)=>0.155*ang/(hw||2.5);
/* ILS glide path: DDM against angle above the horizontal; full scale 0.175 DDM at 0.12 × θ … (taken as ±0.7° for 3°) */
const gpDDM=(elev,theta)=>0.175*(elev-(theta||3))/(0.24*(theta||3));
/* height on a glide path (ft) at d NM from the touchdown point; 3° ≈ 318 ft/NM */
const gpHeight=(d,theta)=>d*6076.12*Math.tan((theta||3)*D2R);
/* GNSS: pseudo-range error from a receiver clock error (s): every 1 µs is about 300 m */
const clockRangeError=s=>C*s;
/* SSR: 12-bit Mode A codes */
const MODEA_CODES=4096;
root.RADNAV={C,NM,norm,diff,lambda,freqOf,BANDS,band,AIDS,los,usPerNM,echoUs,rangeNM,DME_DELAY,dmeUs,maxRange,minRange,ground,qdm,qdr,cdi,vorPhase,cone,locDDM,gpDDM,gpHeight,clockRangeError,MODEA_CODES};
})(typeof window!=='undefined'?window:globalThis);
