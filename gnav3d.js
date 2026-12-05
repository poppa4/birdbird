/* NORDAP – gnav3d.js: the navigation globe, the flagship model of the General navigation labs (EASA 061). three.js r128, no build step.
   One live Earth, four views that share it:
   - route : great circle against rhumb line between two aerodromes; distance, initial and final track, convergency, departure; fly it.
   - mag   : magnetic variation from the World Magnetic Model 2025 (wmm.js), drawn as isogonals on the globe; the magnetic poles; T → M.
   - sun   : the real Sun for any date and time (NOAA solar equations); terminator, civil/nautical/astronomical twilight, sunrise and
             sunset in UTC and LMT for any place.
   - proj  : the globe unrolls into a Mercator, Lambert conformal or polar stereographic chart in front of you. Tissot circles show the
             scale, and "the straight line on this chart" is carried back onto the globe so you can see what it really is.
   How it is built: one Earth mesh (1° grid) carries two shapes, the sphere and the chart, and the vertex shader blends between them
   (uniform morph). Lines are ribbons with the same two shapes. Grid, isogonals and twilight are drawn per pixel in the shader, so
   they stay sharp at any zoom and unroll with the chart. The Earth group is turned by the view quaternion; the camera stays on +z.
   Mount: a page with #ngVp (see gnav-earth.html). GNAV3D.show(view, opts) lets the Key concepts cards and tasks set it up.
   Teaching model, not for navigation. */
(function(){
'use strict';
let U_HF=0;
const root=document.getElementById('ngVp'); if(!root||!window.LAB) return;
{ const st=document.createElement('style'); st.textContent=`.ng-vp .vtools{display:flex;gap:6px;align-items:center}
.ng-vp .vtools button[data-t]{font-family:var(--f-body);font-size:12.5px;font-weight:600;color:#E9EEF3;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.22);border-radius:var(--radius);padding:5px 11px;cursor:pointer;min-height:30px;white-space:nowrap}
.ng-vp .vtools button[data-t]:hover{background:rgba(255,255,255,.14)}
.ng-vp .vtools button.ng-un{background:#2F6FDB;border-color:#2F6FDB;color:#fff}
.ng-vp .vtools button.ng-un[aria-pressed=true]{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.22)}
.ng-stage{position:relative;height:clamp(460px,66vh,700px);background:radial-gradient(ellipse at 50% 40%,#0E1A2C 0%,#070C15 70%)}
#ngCv{display:block;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}
#ngCv.drag{cursor:grabbing}
#ngCv:focus-visible{box-shadow:inset 0 0 0 2px var(--focus-dark)}
.ng-lbl{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.ng-pill{position:absolute;left:0;top:0;white-space:nowrap;font-family:var(--f-body);font-size:12.5px;font-weight:650;color:#F3F6F9;padding:3px 10px;border-radius:999px;background:rgba(8,13,22,.78);border:1.5px solid rgba(255,255,255,.5);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);will-change:transform;transition:opacity .15s;opacity:0}
.ng-pill small{font-weight:500;color:#AEB8C1;font-size:11px}
.ng-pill.p-end{border-color:#F06BB4;box-shadow:0 0 12px rgba(240,107,180,.45);font-family:var(--f-mono);font-weight:600;font-size:12px}
.ng-pill.p-end i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#F06BB4;margin-right:6px;vertical-align:1px;box-shadow:0 0 6px #F06BB4}
.ng-pill.p-gc{border-color:#fff}
.ng-pill.p-rh{border-color:#F2B84B;color:#FFE3A8}
.ng-pill.p-cl{border-color:#F06BB4;color:#FFD0EA;border-style:dashed}
.ng-pill.p-trk{font-family:var(--f-mono);font-size:11.5px;font-weight:600;padding:2px 8px;border-color:rgba(255,255,255,.75)}
.ng-pill.p-tn{border-color:#E9EEF3;font-size:11.5px}
.ng-pill.p-mn{border-color:#58E39A;color:#BDF5D5;font-size:11.5px}
.ng-pill.p-mp{border-color:#58E39A;font-size:11.5px;box-shadow:0 0 10px rgba(88,227,154,.4)}
.ng-pill.p-tp{border-color:#E9EEF3;font-size:11px}
.ng-pill.p-ag{border-color:#6BFFA0;color:#C9FFDC;font-size:11px;padding:1px 8px}
.ng-pill.p-ive{border-color:#FF7A66;color:#FFD3CC;font-size:11px;padding:1px 8px;font-family:var(--f-mono)}
.ng-pill.p-ivw{border-color:#6BAEFF;color:#D2E6FF;font-size:11px;padding:1px 8px;font-family:var(--f-mono)}
.ng-pill.p-sun{border-color:#FFD36B;color:#FFF0C8;box-shadow:0 0 16px rgba(255,211,107,.55)}
.ng-pill.p-g{background:none;border:0;padding:0;font-family:var(--f-mono);font-size:10.5px;font-weight:500;color:rgba(220,232,245,.72);text-shadow:0 1px 3px #000;backdrop-filter:none;-webkit-backdrop-filter:none}
.ng-zoom{position:absolute;right:12px;top:10px;z-index:2;display:flex;align-items:center;gap:8px}
.ng-zoom button{width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,255,255,.7);background:rgba(8,13,22,.55);color:#fff;font-size:20px;line-height:1;cursor:pointer;padding:0}
.ng-zoom button:hover{background:rgba(255,255,255,.14)}
.ng-zoom button:focus-visible{outline:2px solid var(--focus-dark);outline-offset:2px}
.ng-hint{font-family:var(--f-mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:rgba(230,236,242,.7);margin-right:4px}
.ng-load{position:absolute;inset:auto 0 46%;text-align:center;font-family:var(--f-mono);font-size:12px;color:#AEB8C1}
.ng-load[hidden]{display:none}
.ng-attr{display:block;margin-top:4px;font-size:11.5px;color:var(--ink-3)}
.ng-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:8px;padding:10px 12px 12px;border-top:1px solid rgba(255,255,255,.07)}
.ng-card{background:rgba(5,9,15,.7);border:1px solid rgba(255,255,255,.1);border-top:2px solid var(--c);border-radius:8px;padding:8px 11px;display:flex;flex-direction:column;gap:3px;min-width:0;--c:#E6EBEF}
.ng-card.c-gc{--c:#FFFFFF}.ng-card.c-rh{--c:#F2B84B}.ng-card.c-trk{--c:#8FD3FF}.ng-card.c-cv{--c:#F06BB4}.ng-card.c-dl{--c:#A8B8FF}
.ng-card.c-mn{--c:#58E39A}.ng-card.c-tk{--c:#F2B84B}.ng-card.c-ag{--c:#6BFFA0}.ng-card.c-mp{--c:#FF7A66}
.ng-card.c-ss{--c:#FFD36B}.ng-card.c-lmt{--c:#8FD3FF}.ng-card.c-dec{--c:#FFB86B}
.ng-card.c-pj{--c:#8FD3FF}.ng-card.c-sc{--c:#F06BB4}.ng-card.c-cl{--c:#F06BB4}
.ng-card .k{font-family:var(--f-mono);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#9AA6B2}
.ng-card>b{font-family:var(--f-mono);font-weight:600;font-size:14.5px;color:var(--c);font-variant-numeric:tabular-nums;line-height:1.3}
.ng-card>b small{font-size:11px;color:#9AA6B2;font-weight:500}
.ng-card .s{font-size:12px;color:#A6B1BB;line-height:1.4}
.ng-sel{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--ink-2);margin:0 0 8px}
.ng-sel select{font-family:var(--f-body);font-size:14px;padding:7px 8px;border:1px solid var(--rule);border-radius:var(--radius);background:var(--sheet);color:var(--ink);min-height:36px;width:100%}
.ng-pre{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
#ngCtl .xtogs{display:flex;flex-wrap:wrap;gap:6px}
#ngCtl .seg{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}
.ng-guide{margin:0;padding:14px 16px 14px;background:linear-gradient(180deg,#0E1828,#0A111D);border-top:1px solid rgba(255,255,255,.08);color:#DDE5EC}
.ng-guide[hidden]{display:none}
.ng-guide .g-top{display:flex;align-items:center;gap:12px;margin-bottom:4px}
.ng-guide .g-n{font-family:var(--f-mono);font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:#8FD3FF}
.ng-guide .g-dots{display:flex;gap:5px;flex:1}
.ng-guide .g-dots button{width:9px;height:9px;border-radius:50%;border:1.5px solid rgba(255,255,255,.45);background:transparent;padding:0;cursor:pointer;min-height:0}
.ng-guide .g-dots button.on{background:#8FD3FF;border-color:#8FD3FF}
.ng-guide .g-x{background:none;border:0;color:#9AA6B2;font-size:22px;line-height:1;cursor:pointer;padding:0 4px}
.ng-guide h3{font-family:var(--f-display);font-stretch:92%;font-weight:680;font-size:20px;line-height:1.25;margin:2px 0 6px;color:#fff}
.ng-guide p{margin:0 0 10px;font-size:15px;line-height:1.55;color:#C9D3DB;max-width:78ch}
.ng-guide .g-m{border-left:3px solid #FFD36B;background:rgba(255,211,107,.08);border-radius:0 8px 8px 0;padding:9px 13px;margin:0 0 10px;font-size:14.5px;line-height:1.5;color:#FFF3D6;max-width:78ch}
.ng-guide .g-m b{display:block;font-family:var(--f-mono);font-size:10.5px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:#FFD36B;margin-bottom:2px}
.ng-guide .g-dd{margin:0 0 10px;max-width:78ch}
.ng-guide .g-dd summary{cursor:pointer;font-size:13.5px;font-weight:600;color:#8FD3FF;list-style:none}
.ng-guide .g-dd summary::-webkit-details-marker{display:none}
.ng-guide .g-dd summary::before{content:"+ "}.ng-guide .g-dd[open] summary::before{content:"− "}
.ng-guide .g-dd p{margin-top:6px;font-size:14px;color:#AEB9C3}
.ng-guide .g-nav{display:flex;gap:8px;justify-content:flex-end}
.ng-guide.g-inv{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.ng-guide .g-inv-t{flex:1;min-width:240px;display:flex;flex-direction:column;gap:2px}
.ng-guide .g-inv-t b{font-family:var(--f-display);font-stretch:92%;font-size:16.5px;color:#fff}
.ng-guide .g-inv-t span{font-size:13px;color:#A6B1BB;line-height:1.45}
.ng-vp .vtools button.ng-gb{background:#2F6FDB;border-color:#2F6FDB;color:#fff}
.ng-vp .vtools button.ng-gb[aria-pressed=true]{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.22)}
.ng-pill.p-hi{border-color:#F06BB4;color:#FFD0EA;box-shadow:0 0 12px rgba(240,107,180,.45)}
.ng-pill.p-hy{border-color:#FFD36B;color:#FFF0C8;font-size:11.5px}
.ng-pill.p-hrs{font-family:var(--f-mono);font-size:11px;padding:1px 7px;border-color:#8FD3FF;color:#D8F0FF}
.kc .kglobe{display:block;margin-top:4px;color:var(--ink-2);font-weight:500}
.ng-pill.p-focus{animation:ngPulse 1.6s ease-in-out infinite;z-index:3}
@keyframes ngPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,211,107,.85),0 0 14px rgba(255,211,107,.5)}50%{box-shadow:0 0 0 7px rgba(255,211,107,0),0 0 22px rgba(255,211,107,.8)}}
@media (prefers-reduced-motion:reduce){.ng-pill.p-focus{animation:none;outline:2px solid #FFD36B;outline-offset:2px}}

body.depth-instructor .ng-guide p{font-size:17px}body.depth-instructor .ng-guide h3{font-size:23px}
@media (max-width:640px){ .ng-guide{padding:12px}.ng-guide h3{font-size:18px}.ng-guide p{font-size:14.5px} }
@media (max-width:640px){
  .ng-stage{height:min(118vw,540px)}
  .ng-pill{font-size:11px;padding:2px 8px}
  .ng-hint{display:none}
  .ng-zoom button{width:44px;height:44px}
  #ngVp .vchip{max-width:calc(100% - 120px);font-size:9.5px;gap:2px 10px}
  .ng-cards{grid-template-columns:minmax(0,1fr);gap:6px;padding:8px}
  .ng-vp .vtools button[data-t]{font-size:11.5px;padding:4px 8px}
}
`; document.head.appendChild(st); }
const {L}=LAB; const t2=(en,no)=>({en,no}); const el=id=>document.getElementById(id);
const nf=(v,d)=>LAB.nf?LAB.nf(v,d):(+v).toFixed(d);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const D2R=Math.PI/180, R2D=180/Math.PI, RNM=3440.065, RKM=6371.0;
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const wrap180=x=>((x+540)%360+360)%360-180, wrap360=x=>((x%360)+360)%360;
const no=()=>LAB.lang==='no';

/* ---------------------------------------------------------------- aerodromes (teaching positions, rounded) */
const AD={
 ENGM:{n:'Oslo',lat:60.194,lon:11.100}, ENBR:{n:'Bergen',lat:60.294,lon:5.218}, ENTC:{n:'Tromsø',lat:69.683,lon:18.919},
 ENSB:{n:'Svalbard',lat:78.246,lon:15.466}, BIKF:{n:'Keflavík',lat:63.985,lon:-22.605}, EGLL:{n:'London',lat:51.470,lon:-0.454},
 LEMD:{n:'Madrid',lat:40.472,lon:-3.561}, OMDB:{n:'Dubai',lat:25.253,lon:55.365}, FAOR:{n:'Johannesburg',lat:-26.139,lon:28.246},
 KJFK:{n:'New York',lat:40.640,lon:-73.779}, KLAX:{n:'Los Angeles',lat:33.942,lon:-118.408}, CYVR:{n:'Vancouver',lat:49.195,lon:-123.184},
 PANC:{n:'Anchorage',lat:61.174,lon:-149.996}, RJTT:{n:'Tokyo',lat:35.552,lon:139.780}, WSSS:{n:'Singapore',lat:1.359,lon:103.989},
 YSSY:{n:'Sydney',lat:-33.946,lon:151.177}, SBGR:{n:'São Paulo',lat:-23.435,lon:-46.473}, SCEL:{n:'Santiago',lat:-33.393,lon:-70.786}};
const ADK=Object.keys(AD);
const ROUTES=[['ENGM','KJFK',t2('Oslo – New York','Oslo – New York')],['ENGM','RJTT',t2('Oslo – Tokyo','Oslo – Tokyo')],
 ['EGLL','CYVR',t2('London – Vancouver','London – Vancouver')],['ENGM','ENSB',t2('Along a meridian','Langs en meridian')],
 ['WSSS','SBGR',t2('Across the equator','Over ekvator')],['ENBR','PANC',t2('Over the pole','Over polen')]];
/* magnetic dip poles, WMM2025 at 2025.0 (NOAA). They move about 35 km a year. */
const MPOLE_N={lat:85.76,lon:139.30}, MPOLE_S={lat:-63.85,lon:135.87};

/* ---------------------------------------------------------------- spherical navigation (sphere, R = 3440 NM) */
const V3=(lat,lon,r)=>{ const a=lat*D2R, b=lon*D2R; r=r||1; return [r*Math.cos(a)*Math.cos(b), r*Math.sin(a), -r*Math.cos(a)*Math.sin(b)]; };
const toLL=v=>{ const n=Math.hypot(v[0],v[1],v[2]); return {lat:Math.asin(Math.max(-1,Math.min(1,v[1]/n)))*R2D, lon:Math.atan2(-v[2],v[0])*R2D}; };
function gcDist(a,b){ const p1=a.lat*D2R,p2=b.lat*D2R,dp=p2-p1,dl=(b.lon-a.lon)*D2R; const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2; return 2*Math.asin(Math.min(1,Math.sqrt(h))); }
function gcTrack(a,b){ const p1=a.lat*D2R,p2=b.lat*D2R,dl=(b.lon-a.lon)*D2R; return wrap360(Math.atan2(Math.sin(dl)*Math.cos(p2),Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl))*R2D); }
function gcPts(a,b,n){ const A=V3(a.lat,a.lon),B=V3(b.lat,b.lon),w=gcDist(a,b),s=Math.sin(w),out=[];
  for(let i=0;i<=n;i++){ const f=i/n; let p; if(s<1e-9) p=A; else { const k1=Math.sin((1-f)*w)/s,k2=Math.sin(f*w)/s; p=[A[0]*k1+B[0]*k2,A[1]*k1+B[1]*k2,A[2]*k1+B[2]*k2]; } out.push(toLL(p)); } return out; }
function gcAt(a,b,f){ const A=V3(a.lat,a.lon),B=V3(b.lat,b.lon),w=gcDist(a,b),s=Math.sin(w); if(s<1e-9) return {lat:a.lat,lon:a.lon};
  const k1=Math.sin((1-f)*w)/s,k2=Math.sin(f*w)/s; return toLL([A[0]*k1+B[0]*k2,A[1]*k1+B[1]*k2,A[2]*k1+B[2]*k2]); }
/* along a track from a point for an angular distance d (rad) */
function dest(p,trk,d){ const p1=p.lat*D2R,l1=p.lon*D2R,t=trk*D2R; const p2=Math.asin(Math.sin(p1)*Math.cos(d)+Math.cos(p1)*Math.sin(d)*Math.cos(t));
  const l2=l1+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(p1),Math.cos(d)-Math.sin(p1)*Math.sin(p2)); return {lat:p2*R2D,lon:wrap180(l2*R2D)}; }
const psi=lat=>Math.log(Math.tan(Math.PI/4+Math.max(-89.9,Math.min(89.9,lat))*D2R/2));
function rhumb(a,b){ const dphi=(b.lat-a.lat)*D2R, dl=wrap180(b.lon-a.lon)*D2R, dpsi=psi(b.lat)-psi(a.lat);
  const q=Math.abs(dpsi)>1e-10?dphi/dpsi:Math.cos(a.lat*D2R); return {d:Math.sqrt(dphi*dphi+q*q*dl*dl), trk:wrap360(Math.atan2(dl,dpsi)*R2D), dl, dpsi}; }
function rhumbPts(a,b,n){ const r=rhumb(a,b), out=[]; for(let i=0;i<=n;i++){ const f=i/n, lat=a.lat+(b.lat-a.lat)*f;
  const lon=Math.abs(r.dpsi)>1e-10? a.lon+(psi(lat)-psi(a.lat))/r.dpsi*r.dl*R2D : a.lon+r.dl*R2D*f; out.push({lat,lon:wrap180(lon)}); } return out; }
function circlePts(c,radRad,n){ const out=[]; for(let i=0;i<=n;i++) out.push(dest(c,i/n*360,radRad)); return out; }
const fmtLat=v=>{ const a=Math.abs(v), d=Math.floor(a), m=(a-d)*60; return `${String(d).padStart(2,'0')}°${nf(m,1).padStart(4,'0')}′${v>=0?'N':'S'}`; };
const fmtLon=v=>{ const a=Math.abs(v), d=Math.floor(a), m=(a-d)*60; return `${String(d).padStart(3,'0')}°${nf(m,1).padStart(4,'0')}′${v>=0?(no()?'Ø':'E'):(no()?'V':'W')}`; };
const fmtTrk=v=>String(Math.round(wrap360(v))%360).padStart(3,'0')+'°';
const nm=v=>nf(Math.round(v),0)+' NM';

/* ---------------------------------------------------------------- the Sun (NOAA solar position) */
function sunAt(ms){ const jd=ms/86400000+2440587.5, T=(jd-2451545)/36525;
  const L0=wrap360(280.46646+T*(36000.76983+T*0.0003032)), M=357.52911+T*(35999.05029-0.0001537*T), e=0.016708634-T*(0.000042037+0.0000001267*T);
  const Mr=M*D2R, C=Math.sin(Mr)*(1.914602-T*(0.004817+0.000014*T))+Math.sin(2*Mr)*(0.019993-0.000101*T)+Math.sin(3*Mr)*0.000289;
  const om=(125.04-1934.136*T)*D2R, lam=(L0+C-0.00569-0.00478*Math.sin(om))*D2R;
  const eps0=23+(26+(21.448-T*(46.815+T*(0.00059-T*0.001813)))/60)/60, eps=(eps0+0.00256*Math.cos(om))*D2R;
  const dec=Math.asin(Math.sin(eps)*Math.sin(lam)), y=Math.tan(eps/2)**2, l0=L0*D2R;
  const eot=4*R2D*(y*Math.sin(2*l0)-2*e*Math.sin(Mr)+4*e*y*Math.sin(Mr)*Math.cos(2*l0)-0.5*y*y*Math.sin(4*l0)-1.25*e*e*Math.sin(2*Mr));
  const d=new Date(ms), utcMin=d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;
  return {dec:dec*R2D, eot, lat:dec*R2D, lon:wrap180((720-utcMin-eot)/4)}; }
/* the UTC minute of an event (Sun at h0 degrees) on the day that starts at dayMs (00:00 UTC); null = never that day */
function sunEvents(dayMs,lat,lon,h0){ const s=sunAt(dayMs+(720-4*lon)*60000), p=lat*D2R, dl=s.dec*D2R;
  const c=(Math.sin(h0*D2R)-Math.sin(p)*Math.sin(dl))/(Math.cos(p)*Math.cos(dl)); const noon=720-4*lon-s.eot;
  if(c>1) return {never:true,noon}; if(c<-1) return {always:true,noon}; const H=Math.acos(c)*R2D; return {rise:noon-4*H,set:noon+4*H,noon}; }
const sunElev=(ms,lat,lon)=>{ const s=sunAt(ms), A=V3(lat,lon), B=V3(s.lat,s.lon); return Math.asin(Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])))*R2D; };
const hhmm=m=>{ if(m==null||!isFinite(m)) return '—'; m=((Math.round(m)%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'); };
const MON={en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],no:['jan','feb','mar','apr','mai','jun','jul','aug','sep','okt','nov','des']};
const dayLabel=doy=>{ const d=new Date(Date.UTC(YEAR,0,1)+(doy-1)*864e5); return d.getUTCDate()+' '+MON[no()?'no':'en'][d.getUTCMonth()]; };
const YEAR=new Date().getUTCFullYear();

/* ---------------------------------------------------------------- the charts (sphere of radius 1, lon relative to the central meridian) */
/* every projection returns [x,y] or null outside its useful area; inverse returns {lat,lon} */
const PROJ={
 merc:{f:(lat,dl)=>Math.abs(lat)>82?null:[dl*D2R, psi(lat)], inv:(x,y)=>({lat:(2*Math.atan(Math.exp(y))-Math.PI/2)*R2D, dlon:x*R2D}),
   k:lat=>1/Math.cos(lat*D2R)},
 lamb:{set(p1,p2){ const a=p1*D2R,b=p2*D2R; this.s=p1+p2<0?-1:1; const A=this.s*a,B=this.s*b; const t=x=>Math.tan(Math.PI/4+x/2);
     this.n=Math.abs(A-B)<1e-6?Math.sin(A):Math.log(Math.cos(A)/Math.cos(B))/Math.log(t(B)/t(A)); this.F=Math.cos(A)*Math.pow(t(A),this.n)/this.n; },
   rho(lat){ const x=this.s*lat*D2R; return this.F/Math.pow(Math.tan(Math.PI/4+x/2),this.n); },
   f(lat,dl){ if(this.s*lat< -4) return null; const r=this.rho(lat), th=this.n*dl*D2R; return [r*Math.sin(th), this.s*(-r*Math.cos(th))]; },
   inv(x,y){ const yy=-this.s*y, r=Math.hypot(x,yy), th=Math.atan2(x,yy); return {lat:this.s*(2*Math.atan(Math.pow(this.F/r,1/this.n))-Math.PI/2)*R2D, dlon:th/this.n*R2D}; },
   k(lat){ return this.n*this.rho(lat)/Math.cos(lat*D2R); }},
 polar:{s:1, f(lat,dl){ if(this.s*lat<0) return null; const r=2*Math.tan(Math.PI/4-this.s*lat*D2R/2), th=dl*D2R; return [r*Math.sin(th), -this.s*r*Math.cos(th)]; },
   inv(x,y){ const r=Math.hypot(x,y), th=Math.atan2(x,-this.s*y); return {lat:this.s*(90-2*Math.atan(r/2)*R2D), dlon:th*R2D}; },
   k(lat){ return 2/(1+Math.sin(this.s*lat*D2R)); }}};
PROJ.lamb.set(50,70);

/* ---------------------------------------------------------------- state */
const S={view:root.dataset.view||'route', a:'ENGM', b:'KJFK', fly:false, f:0,
  show:{gc:true,rh:true,conv:true,flat:false,grid:true,iso:true,poles:true,twi:true,tis:true,chartline:true,ss:true},
  place:'ENGM', pick:null, trk:90, doy:0, utc:0, speed:0, proj:'merc', sp1:50, sp2:70, flatOn:false};
{ const n=new Date(); S.doy=Math.floor((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(YEAR,0,1))/864e5)+1; S.utc=n.getUTCHours()*60+Math.round(n.getUTCMinutes()/5)*5; }
const S0=JSON.parse(JSON.stringify(S));
const timeMs=()=>Date.UTC(YEAR,0,1)+(S.doy-1)*864e5+S.utc*60000;
const curPlace=()=>S.pick||Object.assign({k:S.place},AD[S.place]);
const PA=()=>AD[S.a], PB=()=>AD[S.b];

/* ---------------------------------------------------------------- DOM */
const stage=el('ngStage'), cv=el('ngCv'), lbl=el('ngLbl'), chipE=el('ngChip'), loadE=el('ngLoad');
function fail(m){ loadE.hidden=false; loadE.textContent=L(m); }
if(!window.THREE){ fail(t2('The 3D view could not load.','3D-visningen kunne ikke lastes.')); return; }
let renderer; try{ renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'}); }
catch(e){ fail(t2('This browser cannot show the 3D view (WebGL is off).','Denne nettleseren kan ikke vise 3D-visningen (WebGL er av).')); return; }
renderer.setClearColor(0x000000,0); renderer.outputEncoding=THREE.sRGBEncoding;
const gl=renderer.getContext(), maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(32,1,0.01,500);

/* textures */
const TL=new THREE.TextureLoader();
const big=maxTex>=4096&&Math.min(screen.width,screen.height)*(devicePixelRatio||1)>=1000;
let pending=3; const ready=()=>{ if(--pending<=0){ loadE.hidden=true; dirty=true; kick(); } };
const tex=src=>{ const t=TL.load(src,ready,undefined,ready); t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); t.wrapS=THREE.RepeatWrapping; return t; };
const dayT=tex(big?'img/globe/earth-day-4k.webp':'img/globe/earth-day-2k.webp'), nightT=tex('img/globe/earth-night-2k.webp'), maskT=tex('img/globe/earth-mask-2k.webp');
[dayT,nightT].forEach(t=>{ t.encoding=THREE.sRGBEncoding; });
/* declination texture (sin, cos of the variation), filled from the WMM when the magnetic view first opens */
const MW=180, MH=91, HF=!!(renderer.capabilities.isWebGL2&&THREE.DataUtils&&THREE.DataUtils.toHalfFloat);
const magData=HF?new Uint16Array(MW*MH*4):new Uint8Array(MW*MH*4);
const enc=HF?(x=>THREE.DataUtils.toHalfFloat(x)):(x=>Math.round((x*.5+.5)*255));
for(let i=0;i<MW*MH;i++){ magData[i*4]=enc(0); magData[i*4+1]=enc(1); magData[i*4+2]=enc(0); magData[i*4+3]=enc(1); }
const magT=new THREE.DataTexture(magData,MW,MH,THREE.RGBAFormat,HF?THREE.HalfFloatType:THREE.UnsignedByteType); magT.magFilter=magT.minFilter=THREE.LinearFilter; magT.wrapS=THREE.RepeatWrapping; magT.needsUpdate=true;
U_HF=HF?1:0;
let magState=0; /* 0 not built, 1 building, 2 ready */
function buildMag(){ if(magState||!window.WMM) return; magState=1; const yr=WMM.decYear(); let j=0;
  const step=()=>{ const t0=performance.now(); for(;j<MH&&performance.now()-t0<14;j++){ const lat=-90+j*2; for(let i=0;i<MW;i++){ const lon=-180+i*2;
      let d=0; try{ d=WMM.declination(Math.max(-89.5,Math.min(89.5,lat)),lon,0,yr)||0; }catch(e){}
      const o=(j*MW+i)*4; magData[o]=enc(Math.sin(d*D2R)); magData[o+1]=enc(Math.cos(d*D2R)); } }
    magT.needsUpdate=true; dirty=true; kick(); if(j<MH) setTimeout(step,0); else { magState=2; ui(); } };
  step(); }

/* ---------------------------------------------------------------- the Earth: sphere and chart in one mesh */
const earthG=new THREE.Group(); scene.add(earthG);
const U={dayT:{value:dayT},nightT:{value:nightT},maskT:{value:maskT},magT:{value:magT},morph:{value:0},nF:{value:new THREE.Vector3(0,0,1)},
  sunL:{value:new THREE.Vector3(1,0,0)},useSun:{value:0},twi:{value:0},grid:{value:1},iso:{value:0},flatK:{value:0},lonC:{value:0},hiLat:{value:-999},hiK:{value:0},hf:{value:U_HF},xray:{value:0},patchT:{value:null},patchK:{value:0},pB:{value:new THREE.Vector4(0,1,0,1)}};
const earthMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,extensions:{derivatives:true},
 vertexShader:`attribute vec3 posF; attribute float okF; uniform float morph; uniform vec3 nF;
  varying vec2 vUv; varying vec3 vG; varying float vOk; varying vec3 vWP; varying vec3 vWN;
  void main(){ vUv=uv; vG=normalize(position); vOk=okF; vec3 p=mix(position,posF,morph); vec4 w=modelMatrix*vec4(p,1.); vWP=w.xyz;
   vWN=normalize(mat3(modelMatrix)*normalize(mix(vG,nF,smoothstep(0.,.6,morph)))); gl_Position=projectionMatrix*viewMatrix*w; }`,
 fragmentShader:`uniform sampler2D dayT,nightT,maskT,magT,patchT; uniform float patchK; uniform vec4 pB; uniform vec3 sunL; uniform float useSun,twi,grid,iso,morph,flatK,hiLat,hiK,hf,xray;
  varying vec2 vUv; varying vec3 vG; varying float vOk; varying vec3 vWP; varying vec3 vWN;
  vec3 toLin(vec3 c){ return pow(c,vec3(2.2)); }
  float lineAt(float v,float w){ float f=fwidth(v); return 1.-smoothstep(f*w*.5,f*w*.5+f*1.2,abs(v)); }
  float lineD(float d,float f,float w){ f=max(f,1e-5); return 1.-smoothstep(f*w*.5,f*w*.5+f*1.2,d); }
  void main(){ if(morph>.02&&vOk<.5) discard;
   float lat=asin(clamp(vG.y,-1.,1.))*57.29578; float lon=atan(-vG.z,vG.x)*57.29578;
   vec3 N=normalize(vWN), V=normalize(cameraPosition-vWP);
   vec3 dc=toLin(texture2D(dayT,vUv).rgb), nc=toLin(texture2D(nightT,vUv).rgb); float water=texture2D(maskT,vUv).r;
   if(patchK>0.){ float dl=lon-pB.x; if(dl>180.) dl-=360.; if(dl<-180.) dl+=360.; float u=dl/pB.y+.5; float my=log(tan(.785398+clamp(lat,-85.,85.)*.00872665)); float v=(my-pB.z)/pB.w+.5;
     if(u>0.&&u<1.&&v>0.&&v<1.){ vec4 pc=texture2D(patchT,vec2(u,v)); float e=min(min(u,1.-u),min(v,1.-v)); dc=mix(dc,toLin(pc.rgb)*1.08,pc.a*patchK*smoothstep(0.,.04,e)); } }
   float sd=dot(vG,sunL); float el=asin(clamp(sd,-1.,1.))*57.29578;
   /* lighting: the real Sun, or soft light from the viewer */
   float day=mix(1.,smoothstep(-.10,.16,sd),useSun);
   float lam=mix(.30+.85*max(dot(N,V),0.),.05+1.05*max(sd,0.),useSun);
   vec3 col=dc*lam*mix(1.,.92,flatK);
   vec3 night=nc*vec3(1.,.78,.5)*1.7+dc*.018; col=mix(night,col,day);
   float sp=pow(max(dot(N,V),0.),80.)*water*.05*(1.-flatK)*(1.-useSun)*(1.-patchK);
   col+=sp;
   if(twi>.5&&useSun>.5){ /* the bands: day | civil | nautical | astronomical | night */
     vec3 tc=el>0.?vec3(0.):el>-6.?vec3(1.,.62,.25):el>-12.?vec3(.45,.5,1.):el>-18.?vec3(.32,.28,.75):vec3(0.);
     float tw=el>0.||el<-18.?0.:.16; col=mix(col,tc*.55+col*.6,tw);
     col=mix(col,vec3(1.,.82,.45),lineAt(el,1.6)*.95);
     col=mix(col,vec3(1.,.62,.3),lineAt(el+6.,1.1)*.75); col=mix(col,vec3(.55,.62,1.),lineAt(el+12.,1.)*.6); col=mix(col,vec3(.5,.45,.95),lineAt(el+18.,1.)*.5); }
   if(grid>.5){ float la10=lat/10.; float fl=fwidth(la10); float g=lineD(abs(la10-floor(la10+.5)),fl,1.)*.42;
     float lo1=lon/10., lo2=(lon<0.?lon+360.:lon)/10.; float f1=fwidth(lo1), f2=fwidth(lo2); float lo=f1<f2?lo1:lo2; float fo=min(f1,f2);
     g=max(g,lineD(abs(lo-floor(lo+.5)),fo,1.)*.42*smoothstep(89.5,84.,abs(lat)));
     float gk=mix(1.,.45+.55*day,useSun); col=mix(col,vec3(.86,.93,1.),(g*.30*smoothstep(88.,70.,abs(lat))+g*.10)*gk); col=mix(col,vec3(1.,.86,.42),lineD(abs(lat),fwidth(lat),2.)*.6*gk);
     col=mix(col,vec3(.86,.93,1.),lineD(abs(lon),fwidth(lon),1.6)*step(abs(lon),90.)*.28*gk); }
   if(hiK>0.){ col=mix(col,vec3(.98,.42,.72),lineD(abs(lat-hiLat),fwidth(lat),4.)*hiK); }
   if(iso>.5){ vec2 m=texture2D(magT,vec2(vUv.x+.5/180.,(lat+90.)/182.+.5/91.)).rg; m=hf>.5?m:m*2.-1.; float d=atan(m.x,m.y)*57.29578;
     float v=d/10.; float fw=fwidth(v); float ok=1.-smoothstep(1.2,2.5,fw);
     float ln=lineD(abs(v-floor(v+.5)),fw,1.4)*ok;
     float ag=lineD(abs(v),fw,3.)*ok;
     vec3 ic=d>0.?vec3(1.,.45,.35):vec3(.42,.68,1.);
     col=mix(col,col*.78+ic*.10*smoothstep(0.,40.,abs(d))*ok,1.);
     col=mix(col,ic,ln*.85); col=mix(col,vec3(.42,1.,.62),ag); }
   float fr=pow(1.-max(dot(N,V),0.),2.6)*(1.-flatK); col+=vec3(.22,.5,1.)*fr*.35;
   gl_FragColor=vec4(pow(col,vec3(1./2.2)),mix(1.,.34,xray)); }`});
const earthGeo=new THREE.BufferGeometry(); const NLAT=180, NLON=360;
{ const nv=(NLAT+1)*(NLON+1), pos=new Float32Array(nv*3), uv=new Float32Array(nv*2), pf=new Float32Array(nv*3), ok=new Float32Array(nv), idx=[];
  for(let i=0;i<=NLAT;i++) for(let j=0;j<=NLON;j++){ const k=i*(NLON+1)+j; ok[k]=1; }
  for(let i=0;i<NLAT;i++) for(let j=0;j<NLON;j++){ const a=i*(NLON+1)+j, b=a+1, c=a+NLON+1, d=c+1; idx.push(a,b,c,b,d,c); }
  earthGeo.setAttribute('position',new THREE.BufferAttribute(pos,3)); earthGeo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  earthGeo.setAttribute('posF',new THREE.BufferAttribute(pf,3)); earthGeo.setAttribute('okF',new THREE.BufferAttribute(ok,1)); earthGeo.setIndex(idx); }
const earth=new THREE.Mesh(earthGeo,earthMat); earth.frustumCulled=false; earthG.add(earth);
let gridLonC=null;
function buildEarthGrid(lonC){ if(gridLonC===lonC) return; gridLonC=lonC; const P=earthGeo.attributes.position.array, UV=earthGeo.attributes.uv.array;
  for(let i=0;i<=NLAT;i++){ const lat=-90+i*180/NLAT; for(let j=0;j<=NLON;j++){ const lon=lonC-180+j*360/NLON, k=i*(NLON+1)+j, v=V3(lat,lon);
    P[k*3]=v[0]; P[k*3+1]=v[1]; P[k*3+2]=v[2]; UV[k*2]=(lon+180)/360; UV[k*2+1]=(lat+90)/180; } }
  earthGeo.attributes.position.needsUpdate=true; earthGeo.attributes.uv.needsUpdate=true; earthGeo.computeBoundingSphere(); }
buildEarthGrid(0);

/* ---------------------------------------------------------------- close-up imagery: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0) tiles
   streamed into one 2048 px canvas around the view centre when you zoom in; the shader draws it over the global image. */
const PT={cv:document.createElement('canvas'),tex:null,key:'',z:0,cx:0,cy:0,n:8,busy:0,t:0,fail:0,hiFail:0,hi:false};
PT.cv.width=PT.cv.height=2048; PT.g=PT.cv.getContext('2d');
PT.tex=new THREE.CanvasTexture(PT.cv); PT.tex.encoding=THREE.sRGBEncoding; PT.tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); PT.tex.minFilter=THREE.LinearMipmapLinearFilter; U.patchT.value=PT.tex;
const TILE_URL=(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`;
/* Esri World Imagery (0.3–1 m) for the close zooms: same ArcGIS Location Platform key as VFR Route Explorer (rxmap.js), referrer-locked
   to nordap.eu; free tier 2 000 000 tiles a month; 'Powered by Esri' and the sources are shown under the model. */
const ESRI_KEY='AAPTamOqJahdiG5hx-LJJrV14bQ..4H3SjfgIkqyiqOSI7WakYUlx7B9U_aoigNyEnMl9rIokPOuZPPCWtQCQHpo4TvX3j02yGqOWd-4JOfjLK-cf5DsCew2UXuurD6sNfc_B4EvHVTVBV8k3RoyI7cXn259EDvoDXOewsHHRZlGD5T4NDHJNJZ42ZJq46UzUj49tgn-sdbJFVEzl0Sb_hDBHmqKaP8oR_EBvBNnB4WlftqK24U6_4pz-iPLV58vGeOlPXyuqHgw2bK4MAT1_BviSZTam';
const esriKey=()=>{ let k=ESRI_KEY; try{ const s=localStorage.getItem('bb-imagery-key'); if(s) k=s==='off'?'':s; }catch(e){} return k; };
const TILE_HI=(z,x,y)=>`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?token=${encodeURIComponent(esriKey())}`;
const TILE_LO=(z,x,y)=>`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/${z}/${y}/${x}.jpeg`;
let ptTimer=0, ptUpT=0;
function patchWanted(){ if(morph>.01||S.view==='proj'&&S.flatOn) return null; const h=camera.position.z-1; if(h>1.35) return null;
  const half=h*Math.tan(camera.fov*D2R/2)*Math.max(1,camera.aspect); const lat=VIEW.lat, cl=Math.max(.2,Math.cos(lat*D2R));
  let z=Math.round(Math.log2(2*Math.PI*cl*Math.max(W,600)/(256*2*half*1.5))); z=Math.max(3,Math.min(18,z)); if(PT.hiFail>4) z=Math.min(z,13); if(PT.fail>6) z=Math.min(z,8);
  const n=2**z, x=(wrap180(VIEW.lon)+180)/360*n, y=(1-psi(lat)/Math.PI)/2*n; return {z,x,y,lat}; }
function patchUpdate(){ const w=patchWanted(); if(!w){ U.patchK.value=0; return; }
  const span=PT.n, cx=Math.floor(w.x-span/2+.5), cy=Math.max(0,Math.min(2**w.z-span,Math.floor(w.y-span/2+.5)));
  const key=w.z+'/'+cx+'/'+cy; U.patchK.value=Math.min(1,(1.35-(camera.position.z-1))/.25); const hi=w.z>=12&&!!esriKey()&&PT.hiFail<=4; PT.hi=hi;
  if(key===PT.key) return; PT.key=key; PT.z=w.z; PT.cx=cx; PT.cy=cy; const n=2**w.z, ts=2048/span, my=k=>Math.PI*(1-2*k/n);
  const tmp=document.createElement('canvas'); tmp.width=tmp.height=2048; const tg=tmp.getContext('2d'); let done=0, token=key;
  const lon0=cx/n*360-180, dlon=span/n*360; U.pB.value.set(wrap180(lon0+dlon/2),dlon,(my(cy)+my(cy+span))/2,my(cy)-my(cy+span));
  PT.g.clearRect(0,0,2048,2048); PT.tex.needsUpdate=true;
  for(let j=0;j<span;j++) for(let i=0;i<span;i++){ const tx=((cx+i)%n+n)%n, ty=cy+j; const im=new Image(); im.crossOrigin='anonymous'; im.decoding='async';
    const put=()=>{ if(PT.key!==token) return; PT.g.drawImage(im,i*ts,j*ts,ts,ts); done++; clearTimeout(PT.up); PT.up=setTimeout(()=>{ PT.tex.needsUpdate=true; dirty=true; kick(); },60); const t=performance.now(); if(t-ptUpT>250){ ptUpT=t; PT.tex.needsUpdate=true; dirty=true; kick(); } };
    im.onload=put; im.onerror=()=>{ if(im._hi){ PT.hiFail=(PT.hiFail||0)+1; im._hi=0; if(w.z<=13){ im.src=TILE_URL(w.z,tx,ty); } else { PT.key=''; } return; }
      PT.fail++; if(w.z<=8&&!im._lo){ im._lo=1; im.src=TILE_LO(w.z,tx,ty); } };
    if(hi){ im._hi=1; im.src=TILE_HI(w.z,tx,ty); } else im.src=TILE_URL(w.z,tx,ty); } }
function patchTick(){ clearTimeout(ptTimer); ptTimer=setTimeout(()=>{ patchUpdate(); dirty=true; kick(); },180); }

/* atmosphere glow (globe only) */
const atm=new THREE.Mesh(new THREE.SphereGeometry(1.055,64,32),new THREE.ShaderMaterial({uniforms:{k:{value:1}},transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,
 vertexShader:`varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
 fragmentShader:`uniform float k; varying vec3 vN; varying vec3 vP; void main(){ vec3 V=normalize(cameraPosition-vP); float r=dot(vN,V); float g=pow(clamp(1.+r*1.05,0.,1.),5.);
  gl_FragColor=vec4(vec3(.32,.62,1.)*g*.9*k,g*.8*k); }`})); scene.add(atm);
/* stars */
{ const n=1600, p=new Float32Array(n*3); let s=11; const rnd=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
  for(let i=0;i<n;i++){ const u=rnd()*2-1, th=rnd()*Math.PI*2, r=150+rnd()*80, q=Math.sqrt(1-u*u); p[i*3]=r*q*Math.cos(th); p[i*3+1]=r*u; p[i*3+2]=r*q*Math.sin(th)-60; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3));
  var stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xC8D4E2,size:1.1,sizeAttenuation:false,transparent:true,opacity:.7,depthWrite:false})); scene.add(stars); }

/* ---------------------------------------------------------------- ribbons: lines with a globe shape and a chart shape */
const LIFT={value:.004};
const ribMat=(color,opacity,dash)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
 uniforms:{morph:U.morph,lift:LIFT,w:{value:.006},col:{value:new THREE.Color(color)},op:{value:opacity==null?1:opacity},dash:{value:dash||0},prog:{value:2}},
 vertexShader:`attribute vec3 cS,oS,cF,oF; attribute float okF,len,side; uniform float morph,w,lift; varying float vOk,vLen,vSide;
  void main(){ vOk=okF; vLen=len; vSide=side; vec3 p=mix(cS*(1.+lift)+oS*w,cF+oF*w,morph); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
 fragmentShader:`uniform vec3 col; uniform float op,dash,morph,prog; varying float vOk,vLen,vSide;
  void main(){ if(morph>.02&&vOk<.5) discard; if(vLen>prog) discard; if(dash>0.&&fract(vLen/dash)>.55) discard;
   float e=1.-smoothstep(.55,1.,abs(vSide)); gl_FragColor=vec4(col,op*(.35+.65*e)); }`});
const ribbons=[];
function Ribbon(color,o){ o=o||{}; const m=new THREE.Mesh(new THREE.BufferGeometry(),ribMat(color,o.op,o.dash)); m.frustumCulled=false; m.renderOrder=o.order||5;
  m.userData={pts:[],wpx:o.w||2.4,lift:o.lift||.004}; earthG.add(m); ribbons.push(m); return m; }
function setPts(m,pts){ m.userData.pts=pts||[]; ribGeo(m); }
let FL={on:false}; /* current chart: projection function, central meridian, offsets, inverse view rotation */
function flatOf(lat,lon){ if(!FL.on) return null; const p=FL.P.f(lat,wrap180(lon-FL.lonC)); if(!p) return null;
  const v=new THREE.Vector3(p[0]-FL.x0,p[1]-FL.y0,1+FL.z).applyQuaternion(FL.qi); return v; }
function ribGeo(m){ const pts=m.userData.pts, n=pts.length, g=m.geometry; if(n<2){ g.setDrawRange(0,0); return; }
  const lift=1, nv=(n-1)*6; const A={cS:new Float32Array(nv*3),oS:new Float32Array(nv*3),cF:new Float32Array(nv*3),oF:new Float32Array(nv*3),okF:new Float32Array(nv),len:new Float32Array(nv),side:new Float32Array(nv)};
  const S3=pts.map(p=>p?new THREE.Vector3(...V3(p.lat,p.lon,lift)):null), F3=pts.map(p=>p?flatOf(p.lat,p.lon):null);
  const nF=U.nF.value, t=new THREE.Vector3(), o=new THREE.Vector3(), of=new THREE.Vector3(); let len=0, k=0;
  const lim=FL.on?FL.jump:1e9;
  for(let i=0;i<n-1;i++){ const a=S3[i], b=S3[i+1]; if(!a||!b) continue; t.subVectors(b,a); const sl=t.length(); if(sl>0) t.divideScalar(sl); o.crossVectors(t,a).normalize();
    const fa=F3[i], fb=F3[i+1]; let okS=1, ofn=of.set(0,0,0);
    if(fa&&fb){ const d=new THREE.Vector3().subVectors(fb,fa); if(d.length()>lim) okS=0; else { d.normalize(); ofn=of.crossVectors(d,nF).normalize(); } } else okS=0;
    const lift2=nF.clone().multiplyScalar(.003);
    const put=(P,side,fp,l)=>{ A.cS.set([P.x,P.y,P.z],k*3); A.oS.set([o.x*side,o.y*side,o.z*side],k*3);
      const q=fp?fp.clone().add(lift2):P; A.cF.set([q.x,q.y,q.z],k*3); A.oF.set([ofn.x*side,ofn.y*side,ofn.z*side],k*3); A.okF[k]=okS; A.len[k]=l; A.side[k]=side; k++; };
    const l0=len, l1=len+sl; put(a,1,fa,l0); put(a,-1,fa,l0); put(b,1,fb,l1); put(b,1,fb,l1); put(a,-1,fa,l0); put(b,-1,fb,l1); len=l1; }
  Object.keys(A).forEach(key=>g.setAttribute(key,new THREE.BufferAttribute(A[key],key==='okF'||key==='len'||key==='side'?1:3)));
  g.setAttribute('position',g.attributes.cS); g.setDrawRange(0,k); m.userData.total=len; }

/* the lines */
const rGC=Ribbon('#FFFFFF',{w:3,order:8}), rRH=Ribbon('#F2B84B',{w:3,order:7}), rCL=Ribbon('#F06BB4',{w:2.6,dash:.018,order:9});
const rMerA=Ribbon('#8FD3FF',{w:2,order:6}), rMerB=Ribbon('#8FD3FF',{w:2,order:6}), rTrA=Ribbon('#FFFFFF',{w:2.4,order:6}), rTrB=Ribbon('#FFFFFF',{w:2.4,order:6});
const rTN=Ribbon('#E9EEF3',{w:2.6,order:8}), rMN=Ribbon('#58E39A',{w:2.6,order:8}), rTrk=Ribbon('#F2B84B',{w:2.4,dash:.02,order:8});
const rSS=Ribbon('#FFD36B',{w:1.6,dash:.02,order:6,op:.8});
const rTis=[]; /* Tissot circles */
const TIS=[]; [-60,-30,0,30,60,75].forEach(la=>{ for(let k=-150;k<=150;k+=30) TIS.push({lat:la,dl:k}); });
TIS.forEach(()=>rTis.push(Ribbon('#F06BB4',{w:1.8,order:6,op:.85})));

/* aircraft */
const acG=new THREE.Group(); earthG.add(acG);
{ const sh=new THREE.Shape(); const P=[[0,1],[.12,.55],[.14,.2],[.95,-.12],[.95,-.26],[.14,-.12],[.1,-.62],[.36,-.82],[.36,-.95],[0,-.86],[-.36,-.95],[-.36,-.82],[-.1,-.62],[-.14,-.12],[-.95,-.26],[-.95,-.12],[-.14,.2],[-.12,.55]];
  sh.moveTo(...P[0]); P.slice(1).forEach(p=>sh.lineTo(...p)); const g=new THREE.ShapeGeometry(sh);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xFFFFFF,side:THREE.DoubleSide,depthTest:false,transparent:true})); m.renderOrder=20; acG.add(m);
  const halo=new THREE.Mesh(new THREE.CircleGeometry(1.5,40),new THREE.MeshBasicMaterial({color:0x0A1220,transparent:true,opacity:.45,depthTest:false})); halo.position.z=-.01; halo.renderOrder=19; acG.add(halo); }
acG.visible=false;

/* ---------------------------------------------------------------- view: the Earth group is turned so (vLat, vLon) faces the camera */
const VIEW={lat:48,lon:-25,tLat:48,tLon:-25,dist:4.2,tDist:4.2,vx:0,vy:0,panX:0,panY:0,tPanX:0,tPanY:0};
/* rotate about y so lon faces +z, then about x so lat comes to the equator (north stays up) */
const qView=(lat,lon)=>{
  const qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),(-lon-90)*D2R);
  const qx=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),lat*D2R); return qx.multiply(qy); };
function face(lat,lon,dist){ VIEW.tLat=Math.max(-80,Math.min(80,lat)); let d=wrap180(lon-VIEW.lon); VIEW.tLon=VIEW.lon+d; if(dist) VIEW.tDist=dist; dirty=true; kick(); }
function routeMid(){ const m=gcAt(PA(),PB(),.5); return m; }
function routeDist(){ const d=gcDist(PA(),PB()); return Math.max(3.7,Math.min(5,3.6+d*.7)); }

/* ---------------------------------------------------------------- the chart: unroll and roll up */
let morph=0, morphT=0, morphCB=null;
function chartSetup(){ const c={lat:VIEW.lat,lon:VIEW.lon}; const P=PROJ[S.proj];
  if(S.proj==='lamb'){ P.set(S.sp1*(c.lat<0?-1:1),S.sp2*(c.lat<0?-1:1)); }
  if(S.proj==='polar'){ P.s=c.lat<0?-1:1; }
  const lonC=Math.round(c.lon); buildEarthGrid(lonC);
  const q=qView(c.lat,c.lon), qi=q.clone().invert();
  const p0=P.f(c.lat,wrap180(c.lon-lonC))||[0,0];
  FL={on:true,P,lonC,x0:p0[0],y0:p0[1],z:0,qi,q,jump:S.proj==='merc'?1.2:.9};
  U.nF.value.set(0,0,1).applyQuaternion(qi); U.lonC.value=lonC;
  const PF=earthGeo.attributes.posF.array, OK=earthGeo.attributes.okF.array, v=new THREE.Vector3();
  for(let i=0;i<=NLAT;i++){ const lat=-90+i*180/NLAT; for(let j=0;j<=NLON;j++){ const dl=-180+j*360/NLON, k=i*(NLON+1)+j; const p=P.f(lat,dl);
    if(p&&isFinite(p[0])&&isFinite(p[1])){ v.set(p[0]-FL.x0,p[1]-FL.y0,1).applyQuaternion(qi); OK[k]=1; } else { v.set(...V3(lat,lonC+dl)); OK[k]=0; }
    PF[k*3]=v.x; PF[k*3+1]=v.y; PF[k*3+2]=v.z; } }
  earthGeo.attributes.posF.needsUpdate=true; earthGeo.attributes.okF.needsUpdate=true;
  VIEW.qLock={lat:c.lat,lon:c.lon}; ribbons.forEach(ribGeo); sync(); }
function chartOff(){ FL={on:false}; VIEW.qLock=null; ribbons.forEach(ribGeo); sync(); ui(); }
function unroll(on){ if(on===S.flatOn&&!morphCB) return; S.flatOn=on;
  if(on){ face(VIEW.tLat,VIEW.tLon); VIEW.lat=VIEW.tLat; VIEW.lon=VIEW.tLon; chartSetup(); morphT=1; VIEW.tDist=Math.max(VIEW.tDist,S.proj==='merc'?6.6:5.2); }
  else { morphT=0; morphCB=()=>{ chartOff(); }; VIEW.tPanX=VIEW.tPanY=0; VIEW.tDist=4.3; }
  ui(); dirty=true; kick(); }
function reproject(){ if(!S.flatOn){ ui(); return; } /* roll up, change the chart, unroll again */
  morphT=0; morphCB=()=>{ chartSetup(); morphT=1; VIEW.tDist=S.proj==='merc'?6.6:5.0; VIEW.tPanX=VIEW.tPanY=0; ui(); }; ui(); dirty=true; kick(); }

/* ---------------------------------------------------------------- what each view draws */
function routeLines(){ const a=PA(), b=PB(); setPts(rGC,gcPts(a,b,160)); setPts(rRH,rhumbPts(a,b,200));
  /* meridians through both ends and the track arrows */
  const mer=p=>{ const o=[]; for(let i=0;i<=40;i++) o.push({lat:Math.max(-89.5,Math.min(89.5,p.lat-14+i*28/40)),lon:p.lon}); return o; };
  const seg=(p,trk)=>{ const o=[]; for(let i=0;i<=20;i++) o.push(dest(p,trk,i/20*.13)); return o; };
  setPts(rMerA,mer(a)); setPts(rMerB,mer(b)); setPts(rTrA,seg(a,gcTrack(a,b))); setPts(rTrB,seg(b,wrap360(gcTrack(b,a)+180)));
  if(FL.on&&S.show.chartline){ const pa=FL.P.f(a.lat,wrap180(a.lon-FL.lonC)), pb=FL.P.f(b.lat,wrap180(b.lon-FL.lonC));
    if(pa&&pb&&Math.hypot(pb[0]-pa[0],pb[1]-pa[1])<FL.jump*6){ const o=[]; for(let i=0;i<=160;i++){ const f=i/160, x=pa[0]+(pb[0]-pa[0])*f, y=pa[1]+(pb[1]-pa[1])*f; const ll=FL.P.inv(x,y); o.push({lat:ll.lat,lon:wrap180(FL.lonC+ll.dlon)}); } setPts(rCL,o); CHART.line=o; CHART.key=S.a+S.b+S.proj; }
    else { setPts(rCL,[]); CHART.line=null; } } else if(CHART.line&&CHART.key===S.a+S.b+S.proj&&S.view==='proj'&&S.show.chartline) setPts(rCL,CHART.line); else { setPts(rCL,[]); CHART.line=null; } }
const CHART={line:null};
function magLines(){ const p=curPlace(); let v=0; try{ v=WMM.declination(p.lat,p.lon,0,WMM.decYear()); }catch(e){}
  const seg=(trk,d)=>{ const o=[]; for(let i=0;i<=40;i++) o.push(dest(p,trk,i/40*d)); return o; };
  setPts(rTN,seg(0,.26)); setPts(rMN,seg(v,.26)); setPts(rTrk,seg(S.trk,.3)); return v; }
function sunLines(){ const s=sunAt(timeMs()); const o=[]; for(let i=0;i<=180;i++) o.push({lat:s.lat,lon:-180+i*2}); setPts(rSS,o); return s; }
function tisLines(){ TIS.forEach((t,i)=>{ const c={lat:t.lat,lon:(FL.on?FL.lonC:Math.round(VIEW.lon))+t.dl}; setPts(rTis[i],circlePts(c,500/RKM,48)); }); }

function sync(){ const v=S.view, fl=v==='proj';
  const hr=typeof G!=='undefined'&&G.on&&G.hideRoute; rGC.visible=(v==='route'||fl)&&S.show.gc&&!hr; rRH.visible=(v==='route'||fl)&&S.show.rh&&!hr; rCL.visible=fl&&S.show.chartline&&!!CHART.line;
  [rMerA,rMerB,rTrA,rTrB].forEach(r=>r.visible=v==='route'&&S.show.conv&&!hr);
  [rTN,rMN,rTrk].forEach(r=>r.visible=v==='mag'&&!(typeof G!=='undefined'&&G.on&&G.hideMag)); rSS.visible=v==='sun'&&S.show.ss; rTis.forEach(r=>r.visible=fl&&S.show.tis);
  acG.visible=(v==='route'||fl)&&(S.fly||S.f>0);
  U.useSun.value=v==='sun'?1:0; U.twi.value=v==='sun'&&S.show.twi?1:0; U.iso.value=v==='mag'&&S.show.iso?1:0; U.grid.value=S.show.grid?1:0;
  if(v==='mag') buildMag();
  if(v==='route'||fl) routeLines(); if(v==='mag') magLines(); if(v==='sun'){ const s=sunLines(); U.sunL.value.set(...V3(s.lat,s.lon)); } if(fl) tisLines();
  rCL.visible=fl&&S.show.chartline&&!!CHART.line; if(typeof hoursLines==='function') hoursLines(); dirty=true; kick(); }

/* ---------------------------------------------------------------- input: drag to turn (globe) or pan (chart), pinch and wheel to zoom */
const ptrs=new Map(); let drag=null, pinch=0, moved=0;
cv.addEventListener('pointerdown',e=>{ ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(ptrs.size===2){ const [p,q]=[...ptrs.values()]; pinch=Math.hypot(p.x-q.x,p.y-q.y); }
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,hit:hitEnd(e)}; moved=0; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); VIEW.vx=VIEW.vy=0; });
cv.addEventListener('pointermove',e=>{ if(!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2){ const [p,q]=[...ptrs.values()], d=Math.hypot(p.x-q.x,p.y-q.y); if(pinch) zoomBy(pinch/d); pinch=d; return; }
  if(!drag||drag.id!==e.pointerId) return; const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY; moved+=Math.abs(dx)+Math.abs(dy);
  if(drag.hit){ const ll=pickLL(e); if(ll){ moveEnd(drag.hit,ll); } return; }
  if(morph>.5){ const k=VIEW.dist*2*Math.tan(camera.fov*D2R/2)/Math.max(200,stage.clientHeight); VIEW.tPanX-=dx*k; VIEW.tPanY+=dy*k; VIEW.panX=VIEW.tPanX; VIEW.panY=VIEW.tPanY; dirty=true; kick(); return; }
  if(S.flatOn) return;
  const k=95/Math.max(300,stage.clientHeight)*Math.max(.0004,VIEW.dist-1)/3.1; VIEW.vx=-dx*k; VIEW.vy=dy*k; VIEW.tLon+=VIEW.vx; VIEW.tLat=Math.max(-80,Math.min(80,VIEW.tLat+VIEW.vy)); dirty=true; kick(); });
const up=e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=0; if(!drag||drag.id!==e.pointerId) return; cv.classList.remove('drag');
  const wasHit=drag.hit; drag=null; if(wasHit){ ui(); return; } if(moved<6&&e.type==='pointerup') tap(e); };
cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{ if(!e.ctrlKey&&!stage.matches(':hover')) return; e.preventDefault(); zoomBy(Math.exp(e.deltaY*.0012)); },{passive:false});
cv.addEventListener('keydown',e=>{ const k=e.key, s=6; let h=1;
  if(morph>.5){ const p=.08*VIEW.dist/4; if(k==='ArrowLeft') VIEW.tPanX-=p; else if(k==='ArrowRight') VIEW.tPanX+=p; else if(k==='ArrowUp') VIEW.tPanY+=p; else if(k==='ArrowDown') VIEW.tPanY-=p; else h=0; }
  else if(k==='ArrowLeft') VIEW.tLon-=s; else if(k==='ArrowRight') VIEW.tLon+=s; else if(k==='ArrowUp') VIEW.tLat=Math.min(80,VIEW.tLat+s); else if(k==='ArrowDown') VIEW.tLat=Math.max(-80,VIEW.tLat-s); else h=0;
  if(k==='+'||k==='='){ zoomBy(.85); h=1; } else if(k==='-'){ zoomBy(1/.85); h=1; } if(h){ e.preventDefault(); dirty=true; kick(); } });
function zoomBy(f){ VIEW.tDist=morph>.5?Math.max(1.3,Math.min(14,VIEW.tDist*f)):1+Math.max(.0016,Math.min(8,(VIEW.tDist-1)*f)); dirty=true; kick(); }
el('ngZin').addEventListener('click',()=>zoomBy(.8)); el('ngZout').addEventListener('click',()=>zoomBy(1.25));
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), sph=new THREE.Sphere(new THREE.Vector3(),1);
function pickLL(e){ if(morph>.05) return null; const r=cv.getBoundingClientRect(); ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(ndc,camera);
  const hit=ray.ray.intersectSphere(sph,new THREE.Vector3()); if(!hit) return null; const loc=hit.applyQuaternion(earthG.quaternion.clone().invert()); return toLL([loc.x,loc.y,loc.z]); }
function screenOf(lat,lon){ const v=worldOf(lat,lon,1.004)||new THREE.Vector3(0,0,-9); const p=v.clone().project(camera); return {x:(p.x*.5+.5)*W,y:(-p.y*.5+.5)*H,v}; }
function hitEnd(e){ if(S.view!=='route'||morph>.05) return null; const r=cv.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  for(const k of ['b','a']){ const p=k==='a'?PA():PB(), s=screenOf(p.lat,p.lon); if(visibleW(s.v)&&Math.hypot(s.x-x,s.y-y)<22) return k; } return null; }
let custom={a:null,b:null};
function moveEnd(k,ll){ const key=k==='a'?'_A':'_B'; AD[key]={n:L(k==='a'?t2('Point A','Punkt A'):t2('Point B','Punkt B')),lat:ll.lat,lon:ll.lon,custom:true}; S[k]=key; S.fly=false; S.f=0; sync(); }
function tap(e){ const ll=pickLL(e); if(!ll) return; if(S.view==='mag'||S.view==='sun'){ S.pick={k:'',n:L(t2('Your point','Ditt punkt')),lat:ll.lat,lon:ll.lon}; sync(); ui(); } }

/* ---------------------------------------------------------------- size */
let W=0,H=0;
function resize(){ const w=stage.clientWidth, h=stage.clientHeight; if(!w||!h) return; W=w; H=h; renderer.setPixelRatio(Math.min(devicePixelRatio||1,2)); renderer.setSize(w,h,false);
  camera.aspect=w/h; camera.fov=w/h<1?Math.min(60,32/(w/h)**.8):32; camera.updateProjectionMatrix(); dirty=true; kick(); }
new ResizeObserver(resize).observe(stage);

/* ---------------------------------------------------------------- labels (HTML pills over the canvas) */
const pills=new Map();
function pill(key,cls,html){ let p=pills.get(key); if(!p){ p=document.createElement('div'); p.className='ng-pill '+cls; lbl.appendChild(p); pills.set(key,p); p._h=''; }
  p.classList.toggle('p-focus',typeof G!=='undefined'&&G.on&&G.focus.includes(key));
  if(p._h!==html){ p.innerHTML=html; p._h=html; } p._used=true; return p; }
const tmpQ=new THREE.Quaternion();
function worldOf(lat,lon,r){ r=r||1; if(r>1&&r<1.01) r=1+Math.min(r-1,LIFT.value*1.2); const s=new THREE.Vector3(...V3(lat,lon,r)); if(morph>0&&FL.on){ const f=flatOf(lat,lon); if(f) s.lerp(f,U.morph.value); else if(morph>.05) return null; } s.y*=earthG.scale.y; return s.applyQuaternion(earthG.quaternion); }
function visibleW(v){ if(morph>.5) return true; const c=camera.position; return v.dot(c)>1.0005; }
function place(p,v,dx,dy,inner){ if(!v){ p.style.opacity='0'; return; } const s=v.clone().project(camera); if(s.z>1||(!inner&&!visibleW(v))){ p.style.opacity='0'; return; }
  const x=(s.x*.5+.5)*W, y=(-s.y*.5+.5)*H; p.style.opacity=(x<-40||x>W+40||y<-20||y>H+20)?'0':'1'; p.style.transform=`translate(${Math.round(x+(dx||0))}px,${Math.round(y+(dy||0))}px) translate(-50%,-50%)`; }
function labels(){ pills.forEach(p=>p._used=false); const v=S.view;
  if((v==='route'||v==='proj')&&!(G.on&&G.hideRoute)){ const a=PA(), b=PB();
    place(pill('A','p-end',`<i></i>${esc(S.a[0]==='_'?a.n:S.a)} <small>${esc(S.a[0]==='_'?'':a.n)}</small>`),worldOf(a.lat,a.lon,1.004),0,-18);
    place(pill('B','p-end',`<i></i>${esc(S.b[0]==='_'?b.n:S.b)} <small>${esc(S.b[0]==='_'?'':b.n)}</small>`),worldOf(b.lat,b.lon,1.004),0,-18);
    const pr=PA()&&PB()&&gcDist(a,b)>.02;
    if(pr&&S.show.gc){ const m=gcAt(a,b,.42); place(pill('gc','p-gc',L(t2('Great circle','Storsirkel'))),worldOf(m.lat,m.lon,1.004),0,14); }
    if(pr&&S.show.rh){ const rp=rhumbPts(a,b,10)[6]; place(pill('rh','p-rh',L(t2('Rhumb line','Loksodrom'))),worldOf(rp.lat,rp.lon,1.004),0,14); }
    if(v==='proj'&&S.show.chartline&&CHART.line){ const m=CHART.line[Math.round(CHART.line.length*.25)]; place(pill('cl','p-cl',L(S.flatOn?t2('Straight line on this chart','Rett linje på dette kartet'):t2('The chart’s straight line, on the Earth','Kartets rette linje, på jorden'))),worldOf(m.lat,m.lon,1.004),0,-16); }
    if(v==='route'&&S.show.conv&&pr){ const ta=gcTrack(a,b), tb=wrap360(gcTrack(b,a)+180);
      const pa=dest(a,ta,.15), pb=dest(b,tb,.15); place(pill('ta','p-trk',fmtTrk(ta)+'T'),worldOf(pa.lat,pa.lon,1.004)); place(pill('tb','p-trk',fmtTrk(tb)+'T'),worldOf(pb.lat,pb.lon,1.004)); } }
  if(v==='mag'&&!(G.on&&G.hideMag)){ const p=curPlace(); place(pill('pl','p-end',`<i></i>${esc(p.k||'')} <small>${esc(p.n)}</small>`),worldOf(p.lat,p.lon,1.004),0,-18);
    const tn=dest(p,0,.27), mv=magV(p), mn=dest(p,mv,.27), tk=dest(p,S.trk,.31);
    place(pill('tn','p-tn',L(t2('True north','Sann nord'))),worldOf(tn.lat,tn.lon,1.004)); place(pill('mn','p-mn',L(t2('Magnetic north','Magnetisk nord'))),worldOf(mn.lat,mn.lon,1.004));
    place(pill('tk','p-trk',`${fmtTrk(S.trk)}T · ${fmtTrk(S.trk-mv)}M`),worldOf(tk.lat,tk.lon,1.004));
    if(S.show.poles){ place(pill('mpn','p-mp',L(t2('Magnetic pole','Magnetisk pol'))+' 2025'),worldOf(MPOLE_N.lat,MPOLE_N.lon,1.004),0,-14); place(pill('mps','p-mp',L(t2('Magnetic pole','Magnetisk pol'))),worldOf(MPOLE_S.lat,MPOLE_S.lon,1.004));
      place(pill('tpn','p-tp',L(t2('North Pole','Nordpolen'))),worldOf(90,0,1.004),0,16); }
    if(S.show.iso&&magState===2){ /* labels on a few isogonals along the view's latitude */
      const lat=Math.max(-55,Math.min(70,VIEW.lat-12)); for(let k=-4;k<=4;k++){ const lon=VIEW.lon+k*9; const d=magV({lat,lon}); const r=Math.round(d/10)*10; if(Math.abs(d-r)<1.4&&Math.abs(r)<=40)
        place(pill('iv'+k,r===0?'p-ag':(r>0?'p-ive':'p-ivw'),r===0?L(t2('Agonic line 0°','Agonisk linje 0°')):`${Math.abs(r)}° ${r>0?(no()?'Ø':'E'):(no()?'V':'W')}`),worldOf(lat,lon,1.004)); } } }
  if(v==='sun'){ const p=curPlace(); place(pill('pl','p-end',`<i></i>${esc(p.k||'')} <small>${esc(p.n)}</small>`),worldOf(p.lat,p.lon,1.004),0,-18);
    const s=sunAt(timeMs()); if(S.show.ss) place(pill('ss','p-sun',`☀ ${L(t2('Sun overhead','Sola i senit'))}`),worldOf(s.lat,s.lon,1.004)); }
  /* graticule numbers along the view's centre */
  if(S.show.grid){ const cl=Math.round(VIEW.lon/30)*30, la0=Math.round(VIEW.lat/10)*10;
    for(let la=-80;la<=80;la+=20) place(pill('la'+la,'p-g',(la===0?L(t2('Equator','Ekvator')):Math.abs(la)+'°'+(la>0?'N':'S'))),worldOf(la,cl+15,1.002));
    for(let k=-3;k<=3;k++){ const lo=wrap180(cl+k*30); place(pill('lo'+k,'p-g',Math.abs(lo)+'°'+(lo===0||lo===180||lo===-180?'':(lo>0?(no()?'Ø':'E'):(no()?'V':'W')))),worldOf(Math.max(-70,Math.min(70,la0-5)),lo,1.002)); } }
  if(G.on) G.pills.forEach(q=>{ const v=worldOf(q.lat,q.lon,q.r); place(pill('g_'+q.k,q.cls,q.html),v&&q.r<1?v:v,0,0,q.r<1); });
  pills.forEach(p=>{ if(!p._used) p.style.opacity='0'; }); }
const magV=p=>{ try{ return WMM.declination(p.lat,p.lon,0,WMM.decYear())||0; }catch(e){ return 0; } };

/* ---------------------------------------------------------------- loop */
let raf=0, last=0, vis=false, dirty=true, uiT=0;
LAB.visible(root,v=>{ vis=v; if(v){ dirty=true; kick(); } });
function kick(){ if(!raf&&vis) raf=requestAnimationFrame(frame); }
function frame(t){ raf=0; const dt=Math.min(.1,last?(t-last)/1000:.016); last=t; if(!vis){ last=0; return; } let more=false;
  if(!drag&&(Math.abs(VIEW.vx)>.01||Math.abs(VIEW.vy)>.01)&&!S.flatOn){ VIEW.tLon+=VIEW.vx; VIEW.tLat=Math.max(-80,Math.min(80,VIEW.tLat+VIEW.vy)); VIEW.vx*=.9; VIEW.vy*=.9; more=true; }
  const f=reduced()?1:1-Math.exp(-dt*7);
  VIEW.lat+=(VIEW.tLat-VIEW.lat)*f; VIEW.lon+=(VIEW.tLon-VIEW.lon)*f; VIEW.dist=1+Math.exp(Math.log(VIEW.dist-1)+(Math.log(VIEW.tDist-1)-Math.log(VIEW.dist-1))*f);
  VIEW.panX+=(VIEW.tPanX-VIEW.panX)*f; VIEW.panY+=(VIEW.tPanY-VIEW.panY)*f;
  if(Math.abs(VIEW.tLat-VIEW.lat)>.01||Math.abs(VIEW.tLon-VIEW.lon)>.01||Math.abs((VIEW.tDist-1)/(VIEW.dist-1)-1)>1e-3||Math.abs(VIEW.tPanX-VIEW.panX)>1e-4||Math.abs(VIEW.tPanY-VIEW.panY)>1e-4) more=true;
  /* unroll */
  if(morph!==morphT){ const sp=reduced()?10:.55; morph+=Math.sign(morphT-morph)*Math.min(Math.abs(morphT-morph),dt*sp); if(morph===morphT&&morphCB){ const cb=morphCB; morphCB=null; cb(); } more=true; }
  const e=morph<.5?2*morph*morph:1-Math.pow(-2*morph+2,2)/2; U.morph.value=e; U.flatK.value=e;
  /* fly */
  if(S.fly){ const d=gcDist(PA(),PB())*RNM; S.f=Math.min(1,S.f+dt*Math.max(.06,Math.min(.25,900/d))); if(S.f>=1){ S.fly=false; tools(); } more=true; }
  if(S.view==='sun'&&S.speed>0&&!document.hidden){ S.utc+=dt*S.speed/60; if(S.utc>=1440){ S.utc-=1440; S.doy=S.doy%365+1; } if(utcSl) utcSl.set(Math.round(S.utc/5)*5); if(doySl) doySl.set(S.doy); sunTick(); more=true; }
  if(typeof fieldG!=='undefined'&&fieldG.visible&&!reduced()){ fieldU.t.value+=dt; more=true; }
  if(more||dirty){ const q=VIEW.qLock?qView(VIEW.qLock.lat,VIEW.qLock.lon):qView(VIEW.lat,VIEW.lon); earthG.quaternion.copy(q);
    const za=camera.aspect<1?Math.pow(camera.aspect,-.75):1; camera.position.set(VIEW.panX,VIEW.panY,VIEW.dist*za); camera.lookAt(VIEW.panX,VIEW.panY,0); camera.updateMatrixWorld();
    const hgt=Math.max(1e-4,camera.position.z-1); LIFT.value=Math.max(.000012,Math.min(.004,hgt*.0012));
    const nr=Math.max(2e-5,Math.min(.01,hgt*.25)), fr=hgt<.6?hgt+4:500; if(Math.abs(camera.near-nr)>nr*.05||camera.far!==fr){ camera.near=nr; camera.far=fr; camera.updateProjectionMatrix(); }
    atm.visible=e<.35&&hgt>.09; atm.material.uniforms.k.value=1-e/.35; stars.material.opacity=.7*(1-e*.7); stars.visible=hgt>.6;
    const wk=Math.max(.02,camera.position.z-1)*1.3*Math.tan(camera.fov*D2R/2)*2/Math.max(300,H); ribbons.forEach(r=>{ r.material.uniforms.w.value=r.userData.wpx*.5*wk; r.material.uniforms.dash.value=r.material.uniforms.dash.value&&(r===rCL?.024:.02)*VIEW.dist/4; });
    aircraft(wk); patchTick(); if(!patchWanted()) U.patchK.value=0; renderer.render(scene,camera); labels(); dirty=false; uiT+=dt; if(uiT>.2){ uiT=0; chip(); if(S.fly) cards(); const pa=(U.patchK.value>0)+':'+PT.hi; if(pa!==PT.shown){ PT.shown=pa; see(); } } }
  if(more) kick(); else last=0; }
document.addEventListener('visibilitychange',()=>{ last=0; kick(); });
function aircraft(wk){ if(G.on&&G.ac){ const g=G.ac, n=new THREE.Vector3(...V3(g.lat,g.lon)).normalize(), q=dest(g,g.hdg,.002);
    const fwd=new THREE.Vector3(...V3(q.lat,q.lon)).sub(n); fwd.sub(n.clone().multiplyScalar(fwd.dot(n))).normalize(); const x=new THREE.Vector3().crossVectors(fwd,n).normalize();
    acG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,fwd,n)); acG.position.copy(n.multiplyScalar(1+LIFT.value*1.5)); acG.scale.setScalar(wk*(g.sz||22)); acG.visible=true; return; }
  const on=(S.view==='route'||S.view==='proj')&&(S.fly||S.f>0); acG.visible=on; if(!on) return;
  const a=PA(), b=PB(), p=gcAt(a,b,S.f), q=gcAt(a,b,Math.min(1,S.f+.002)), p0=gcAt(a,b,Math.max(0,S.f-.002));
  const lp=new THREE.Vector3(...V3(p.lat,p.lon,1+LIFT.value*1.5)), fl=FL.on?flatOf(p.lat,p.lon):null; if(fl&&morph>0) lp.lerp(fl.clone().add(U.nF.value.clone().multiplyScalar(.006)),U.morph.value);
  const n=morph>.5&&fl?U.nF.value.clone():new THREE.Vector3(...V3(p.lat,p.lon)).normalize();
  const f1=FL.on&&morph>.5?flatOf(q.lat,q.lon):null, f0=FL.on&&morph>.5?flatOf(p0.lat,p0.lon):null;
  const fwd=f1&&f0?f1.clone().sub(f0):new THREE.Vector3(...V3(q.lat,q.lon)).sub(new THREE.Vector3(...V3(p0.lat,p0.lon))); fwd.sub(n.clone().multiplyScalar(fwd.dot(n))).normalize();
  const x=new THREE.Vector3().crossVectors(fwd,n).normalize(); const m=new THREE.Matrix4().makeBasis(x,fwd,n); acG.quaternion.setFromRotationMatrix(m);
  acG.position.copy(lp); acG.scale.setScalar(wk*13); }

/* ---------------------------------------------------------------- controls */
const tabsE=el('ngTabs'), toolsE=el('ngTools'), panel=el('ngCtl');
const VIEWS=[['route',t2('Great circles','Storsirkler')],['mag',t2('Magnetic variation','Misvisning')],['sun',t2('Sun and time','Sol og tid')],['proj',t2('Charts','Kart')]];
function tabs(){ tabsE.innerHTML=VIEWS.map(([k,n])=>`<button type="button" role="tab" data-v="${k}" class="${S.view===k?'on':''}" aria-selected="${S.view===k}">${esc(L(n))}</button>`).join(''); }
tabsE.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b&&b.dataset.v!==S.view) setView(b.dataset.v); });
function tools(){ let h=`<button type="button" data-t="guide" class="ng-gb" aria-pressed="${G.on}">${G.on?L(t2('Close the tour','Lukk gjennomgangen')):L(t2('▶ Guided tour','▶ Guidet gjennomgang'))}</button>`;
  if(S.view==='route'||S.view==='proj') h+=`<button type="button" data-t="fly" aria-pressed="${S.fly}">${S.fly?L(t2('❚❚ Pause','❚❚ Pause')):L(t2('▶ Fly it','▶ Fly den'))}</button>`;
  if(S.view==='proj') h+=`<button type="button" data-t="unroll" class="ng-un" aria-pressed="${S.flatOn}">${S.flatOn?L(t2('Roll it up','Rull den sammen')):L(t2('Unroll the chart','Rull ut kartet'))}</button>`;
  if(S.view==='sun') h+=`<button type="button" data-t="play" aria-pressed="${S.speed>0}">${S.speed>0?L(t2('❚❚ Pause','❚❚ Pause')):L(t2('▶ Run time','▶ Kjør tiden'))}</button><button type="button" data-t="now">${L(t2('Now','Nå'))}</button>`;
  toolsE.querySelectorAll('[data-t]').forEach(b=>b.remove()); toolsE.insertAdjacentHTML('afterbegin',h); }
toolsE.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b) return; const t=b.dataset.t;
  if(t==='guide'){ if(G.on) gClose(); else gGo(0); }
  if(t==='fly'){ if(S.f>=1) S.f=0; S.fly=!S.fly; sync(); }
  if(t==='unroll') unroll(!S.flatOn);
  if(t==='play'){ S.speed=S.speed>0?0:(lastSpd||3600); if(spdSeg) spdSeg.set(String(S.speed)); }
  if(t==='now'){ const n=new Date(); S.doy=Math.floor((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(YEAR,0,1))/864e5)+1; S.utc=n.getUTCHours()*60+n.getUTCMinutes(); doySl&&doySl.set(S.doy); utcSl&&utcSl.set(Math.round(S.utc/5)*5); sunTick(); }
  tools(); kick(); });
let lastSpd=3600, spdSeg=null, doySl=null, utcSl=null;
function sunTick(){ sunLines(); const s=sunAt(timeMs()); U.sunL.value.set(...V3(s.lat,s.lon)); dirty=true; kick(); }
const opt=(k,sel)=>`<option value="${k}"${k===sel?' selected':''}>${k} · ${esc(AD[k].n)}</option>`;
function adSel(id,lab,val){ return `<label class="ng-sel"><span>${esc(L(lab))}</span><select id="${id}">${(val[0]==='_'?`<option value="${val}" selected>${esc(AD[val].n)}</option>`:'')+ADK.map(k=>opt(k,val)).join('')}</select></label>`; }
function togs(list){ return `<div class="xtogs">${list.map(([k,n])=>`<button type="button" class="xtog" data-k="${k}" aria-pressed="${!!S.show[k]}">${esc(L(n))}</button>`).join('')}</div>`; }
function sec(title,body,hint){ return `<details class="xsec" open><summary>${esc(L(title))}</summary>${body}${hint?`<p class="hint">${L(hint)}</p>`:''}</details>`; }
function controls(){ const v=S.view; let h='';
  if(v==='route'||v==='proj'){ h+=sec(t2('Route','Rute'),adSel('ngA',t2('From','Fra'),S.a)+adSel('ngB',t2('To','Til'),S.b)+`<div class="ng-pre" id="ngPre">${ROUTES.map((r,i)=>`<button type="button" class="xtog" data-r="${i}" aria-pressed="${S.a===r[0]&&S.b===r[1]}">${esc(L(r[2]))}</button>`).join('')}</div>`,
      v==='route'?t2('Or drag either end on the globe.','Eller dra i en av endene på kloden.'):null); }
  if(v==='route') h+=sec(t2('Show','Vis'),togs([['gc',t2('Great circle','Storsirkel')],['rh',t2('Rhumb line','Loksodrom')],['conv',t2('Meridians and tracks','Meridianer og kurser')],['grid',t2('Latitude and longitude','Bredde og lengde')],['flat',t2('Flattening ×40','Flattrykking ×40')]]));
  if(v==='proj'){ h+=sec(t2('Chart','Kart'),'<div id="ngProj"></div><div id="ngSp"></div>',t2('Turn the globe to where you want the chart, then press <b>Unroll the chart</b>.','Snu kloden dit du vil ha kartet, og trykk <b>Rull ut kartet</b>.'));
    h+=sec(t2('Show','Vis'),togs([['tis',t2('Scale circles (500 km)','Målestokksirkler (500 km)')],['chartline',t2('Straight line on the chart','Rett linje på kartet')],['gc',t2('Great circle','Storsirkel')],['rh',t2('Rhumb line','Loksodrom')],['grid',t2('Latitude and longitude','Bredde og lengde')]])); }
  if(v==='mag'){ h+=sec(t2('Place','Sted'),adSel('ngP',t2('Aerodrome','Flyplass'),S.pick?'':S.place),t2('Or tap anywhere on the globe.','Eller trykk hvor som helst på kloden.'));
    h+=sec(t2('Your track','Din kurs'),'<div id="ngTrk"></div>');
    h+=sec(t2('Show','Vis'),togs([['iso',t2('Isogonals (10° apart)','Isogoner (10° mellom)')],['poles',t2('The poles','Polene')],['grid',t2('Latitude and longitude','Bredde og lengde')]])); }
  if(v==='sun'){ h+=sec(t2('Date and time','Dato og tid'),'<div id="ngDoy"></div><div id="ngUtc"></div><div id="ngSpd"></div>');
    h+=sec(t2('Place','Sted'),adSel('ngP',t2('Aerodrome','Flyplass'),S.pick?'':S.place),t2('Or tap anywhere on the globe.','Eller trykk hvor som helst på kloden.'));
    h+=sec(t2('Show','Vis'),togs([['twi',t2('Twilight bands','Skumringsbelter')],['ss',t2('Where the Sun is overhead','Der sola står i senit')],['grid',t2('Latitude and longitude','Bredde og lengde')]])); }
  panel.innerHTML=h;
  if(v==='proj'){ LAB.seg(el('ngProj'),[['merc','Mercator'],['lamb','Lambert'],['polar',L(t2('Polar stereographic','Polarstereografisk'))]],S.proj,x=>{ S.proj=x; controls(); reproject(); ui(); });
    if(S.proj==='lamb'){ LAB.slider(el('ngSp'),{label:L(t2('Standard parallels','Standardparalleller')),min:20,max:76,step:1,v:S.sp1,f:x=>x+'° / '+Math.min(84,x+20)+'°',on:x=>{ S.sp1=x; S.sp2=Math.min(84,x+20); clearTimeout(spT); spT=setTimeout(()=>{ if(S.flatOn){ chartSetup(); dirty=true; kick(); } cards(); see(); },120); }}); } }
  if(v==='mag') LAB.slider(el('ngTrk'),{label:L(t2('True track','Rettvisende kurs')),min:0,max:355,step:5,v:S.trk,f:x=>fmtTrk(x)+'T',on:x=>{ S.trk=x; magLines(); cards(); chip(); see(); dirty=true; kick(); }});
  if(v==='sun'){ doySl=LAB.slider(el('ngDoy'),{label:L(t2('Date','Dato')),min:1,max:365,step:1,v:S.doy,f:x=>dayLabel(x),on:x=>{ S.doy=x; sunTick(); cards(); chip(); see(); }});
    utcSl=LAB.slider(el('ngUtc'),{label:L(t2('Time (UTC)','Tid (UTC)')),min:0,max:1435,step:5,v:Math.round(S.utc/5)*5,f:x=>hhmm(x)+' UTC',on:x=>{ S.utc=x; sunTick(); cards(); chip(); see(); }});
    spdSeg=LAB.seg(el('ngSpd'),[['0',L(t2('Stop','Stopp'))],['600','×600'],['3600','×3600'],['21600','×21600']],String(S.speed),x=>{ S.speed=+x; if(S.speed) lastSpd=S.speed; tools(); kick(); }); }
  else { doySl=utcSl=spdSeg=null; } }
let spT=0;
panel.addEventListener('click',e=>{ const b=e.target.closest('.xtog'); if(!b) return;
  if(b.dataset.r!=null){ const r=ROUTES[+b.dataset.r]; S.a=r[0]; S.b=r[1]; S.f=0; S.fly=false; afterRoute(); return; }
  const k=b.dataset.k; if(!k) return; S.show[k]=!S.show[k]; b.setAttribute('aria-pressed',S.show[k]);
  if(k==='flat'){ earthG.scale.set(1,S.show.flat?1-1/298.257*40:1,1); atm.scale.set(1,earthG.scale.y,1); if(S.show.flat) face(0,VIEW.tLon,4.3); }
  sync(); ui(); });
panel.addEventListener('change',e=>{ const s=e.target; if(s.id==='ngA'||s.id==='ngB'){ S[s.id==='ngA'?'a':'b']=s.value; S.f=0; S.fly=false; afterRoute(); }
  if(s.id==='ngP'){ S.place=s.value; S.pick=null; const p=curPlace(); face(p.lat-(S.view==='sun'?8:12),p.lon); sync(); ui(); } });
function afterRoute(){ if(S.flatOn){ morphT=0; S.flatOn=false; morphCB=()=>{ chartOff(); const m=routeMid(); VIEW.lat=VIEW.tLat=Math.max(-70,Math.min(70,m.lat)); VIEW.lon=VIEW.tLon=m.lon; unroll(true); }; }
  else { const m=routeMid(); face(m.lat-6,m.lon,routeDist()); } sync(); ui(); }

/* ---------------------------------------------------------------- read-outs */
function routeNums(){ const a=PA(), b=PB(), d=gcDist(a,b), r=rhumb(a,b), ta=gcTrack(a,b), tb=wrap360(gcTrack(b,a)+180);
  const dl=wrap180(b.lon-a.lon), ml=(a.lat+b.lat)/2; let conv=wrap180(tb-ta);
  return {a,b,gc:d*RNM,rh:r.d*RNM,rt:r.trk,ta,tb,conv,dl,ml,approx:dl*Math.sin(ml*D2R),dlat:b.lat-a.lat,dep:Math.abs(dl)*60*Math.cos(ml*D2R)}; }
const sgn=v=>(v>=0?'+':'−')+nf(Math.abs(v),1);
function chip(){ const v=S.view; let h='';
  if(v==='route'||v==='proj'){ const n=routeNums(); h=`<span><i>${L(t2('GREAT CIRCLE','STORSIRKEL'))}</i><b>${nm(n.gc)}</b></span><span><i>${L(t2('RHUMB LINE','LOKSODROM'))}</i><b>${nm(n.rh)}</b></span>`;
    if(S.fly||S.f>0){ const p=gcAt(n.a,n.b,S.f), q=gcAt(n.a,n.b,Math.min(1,S.f+.001)); h+=`<span><i>${L(t2('POSITION','POSISJON'))}</i><b>${fmtLat(p.lat)} ${fmtLon(p.lon)}</b></span><span><i>${L(t2('TRACK NOW','KURS NÅ'))}</i><b>${fmtTrk(S.f<1?gcTrack(p,q):n.tb)}T</b></span><span><i>${L(t2('FLOWN','FLØYET'))}</i><b>${nm(n.gc*S.f)}</b></span>`; } }
  if(v==='mag'){ const p=curPlace(), mv=magV(p); h=`<span><i>${L(t2('POSITION','POSISJON'))}</i><b>${fmtLat(p.lat)} ${fmtLon(p.lon)}</b></span><span><i>${L(t2('VARIATION','MISVISNING'))}</i><b>${nf(Math.abs(mv),1)}° ${mv>=0?(no()?'Ø':'E'):(no()?'V':'W')}</b></span><span><i>${L(t2('TRACK','KURS'))}</i><b>${fmtTrk(S.trk)}T → ${fmtTrk(S.trk-mv)}M</b></span>`; }
  if(v==='sun'){ const p=curPlace(), ms=timeMs(), e=sunElev(ms,p.lat,p.lon), lmt=S.utc+p.lon*4;
    h=`<span><i>UTC</i><b>${dayLabel(S.doy)} ${hhmm(S.utc)}</b></span><span><i>LMT ${esc(p.k||'')}</i><b>${hhmm(lmt)}</b></span><span><i>${L(t2('SUN ELEVATION','SOLHØYDE'))}</i><b>${sgn(e)}°</b></span><span><i>${L(t2('LIGHT','LYS'))}</i><b>${esc(L(phase(e)))}</b></span>`; }
  if(v==='proj'&&S.flatOn){ const k=PROJ[S.proj].k(FL.on?VIEW.qLock.lat:VIEW.lat); h+=`<span><i>${L(t2('SCALE AT CENTRE','MÅLESTOKK I MIDTEN'))}</i><b>×${nf(k,2)}</b></span>`; }
  chipE.innerHTML=h; }
const phase=e=>e>0?t2('Day','Dag'):e>-6?t2('Civil twilight','Borgerlig skumring'):e>-12?t2('Nautical twilight','Nautisk skumring'):e>-18?t2('Astronomical twilight','Astronomisk skumring'):t2('Night','Natt');
function card(cls,k,b,s){ return `<div class="ng-card ${cls}"><span class="k">${k}</span><b>${b}</b>${s?`<span class="s">${s}</span>`:''}</div>`; }
function cards(){ const v=S.view, box=el('ngCards'); let h='';
  if(v==='route'){ const n=routeNums(), save=n.rh-n.gc;
    h+=card('c-gc',L(t2('Great circle','Storsirkel')),nm(n.gc),L(t2(`The shortest way. ${nm(save)} shorter than the rhumb line (${nf(save/n.rh*100,1)} %).`,`Den korteste veien. ${nm(save)} kortere enn loksodromen (${nf(save/n.rh*100,1)} %).`)));
    h+=card('c-rh',L(t2('Rhumb line','Loksodrom')),`${nm(n.rh)} · ${fmtTrk(n.rt)}T`,L(t2('One constant track all the way: it cuts every meridian at the same angle.','Én fast kurs hele veien: den skjærer hver meridian med samme vinkel.')));
    h+=card('c-trk',L(t2('Great-circle track','Storsirkelkurs')),`${fmtTrk(n.ta)}T → ${fmtTrk(n.tb)}T`,L(t2('Initial and final track. The track changes along the way because the meridians are not parallel.','Første og siste kurs. Kursen endrer seg underveis fordi meridianene ikke er parallelle.')));
    h+=card('c-cv',L(t2('Convergency','Konvergens')),`${nf(Math.abs(n.conv),1)}°`,L(t2(`Change of track on the globe. Formula: Δlong × sin(mean lat) = ${nf(Math.abs(n.dl),1)}° × sin ${nf(n.ml,1)}° = ${nf(Math.abs(n.approx),1)}°. Conversion angle ½ = ${nf(Math.abs(n.approx)/2,1)}°.`,`Kursendring på kloden. Formel: Δlengde × sin(middelbredde) = ${nf(Math.abs(n.dl),1)}° × sin ${nf(n.ml,1)}° = ${nf(Math.abs(n.approx),1)}°. Konverteringsvinkel ½ = ${nf(Math.abs(n.approx)/2,1)}°.`)));
    h+=card('c-dl',L(t2('Change of latitude and departure','Breddeforskjell og departure')),`Δlat ${nf(Math.abs(n.dlat)*60,0)} NM · dep ${nm(n.dep)}`,L(t2(`1′ of latitude = 1 NM. Departure = Δlong in minutes × cos(mean lat): ${nf(Math.abs(n.dl)*60,0)}′ × cos ${nf(n.ml,1)}°.`,`1′ bredde = 1 NM. Departure = Δlengde i minutter × cos(middelbredde): ${nf(Math.abs(n.dl)*60,0)}′ × cos ${nf(n.ml,1)}°.`))); }
  if(v==='mag'){ const p=curPlace(), mv=magV(p); let mv1=mv; try{ mv1=WMM.declination(p.lat,p.lon,0,WMM.decYear()+1); }catch(e){}
    const E=mv>=0, dir=E?(no()?'Ø':'E'):(no()?'V':'W'), ch=mv1-mv;
    h+=card('c-mn',L(t2('Variation here','Misvisning her')),`${nf(Math.abs(mv),1)}° ${dir}`,L(t2(`The angle from true north to magnetic north. World Magnetic Model 2025; it changes about ${nf(Math.abs(ch)*60,0)}′ ${ch>=0?'east':'west'} a year here.`,`Vinkelen fra sann nord til magnetisk nord. World Magnetic Model 2025; den endrer seg omtrent ${nf(Math.abs(ch)*60,0)}′ ${ch>=0?'østover':'vestover'} i året her.`)));
    h+=card('c-tk',L(t2('True to magnetic','Rettvisende til magnetisk')),`${fmtTrk(S.trk)}T ${E?'−':'+'} ${nf(Math.abs(mv),0)}° = ${fmtTrk(S.trk-mv)}M`,L(t2('Variation east, magnetic least. Variation west, magnetic best.','Misvisning øst, magnetisk minst. Misvisning vest, magnetisk størst.')));
    h+=card('c-ag',L(t2('Isogonals','Isogoner')),L(t2('Lines of equal variation','Linjer med lik misvisning')),L(t2('Red: east. Blue: west. Green: the agonic line, where variation is zero and true and magnetic north line up.','Rød: øst. Blå: vest. Grønn: den agoniske linjen, der misvisningen er null og sann og magnetisk nord peker likt.')));
    h+=card('c-mp',L(t2('Near the magnetic pole','Nær den magnetiske polen')),L(t2('The compass gives up','Kompasset gir opp')),L(t2('The isogonals all meet at the poles, the variation can be anything, and the horizontal pull on the compass is too weak. That is why polar routes fly true or grid.','Isogonene møtes ved polene, misvisningen kan være hva som helst, og den vannrette kraften på kompasset er for svak. Derfor flys polarruter rettvisende eller med gitter.'))); }
  if(v==='sun'){ const p=curPlace(), day0=Date.UTC(YEAR,0,1)+(S.doy-1)*864e5, rs=sunEvents(day0,p.lat,p.lon,-0.833), cv_=sunEvents(day0,p.lat,p.lon,-6), arc=p.lon*4, s=sunAt(timeMs());
    const T=m=>`${hhmm(m)} UTC <small>(${hhmm(m+arc)} LMT)</small>`;
    h+=card('c-ss',L(t2('Sunrise · sunset','Soloppgang · solnedgang')),rs.never?L(t2('Polar night: no sunrise','Mørketid: ingen soloppgang')):rs.always?L(t2('Midnight sun: no sunset','Midnattssol: ingen solnedgang')):`${hhmm(rs.rise)} · ${hhmm(rs.set)} UTC`,
      rs.rise!=null?L(t2(`In LMT: ${hhmm(rs.rise+arc)} · ${hhmm(rs.set+arc)}. Day length ${hhmm(rs.set-rs.rise).replace(/(\d\d)(\d\d)/,'$1 h $2 min')}.`,`I LMT: ${hhmm(rs.rise+arc)} · ${hhmm(rs.set+arc)}. Daglengde ${hhmm(rs.set-rs.rise).replace(/(\d\d)(\d\d)/,'$1 t $2 min')}.`)):'');
    h+=card('c-cv',L(t2('Civil twilight','Borgerlig skumring')),cv_.never?L(t2('Not even civil twilight','Ikke engang borgerlig skumring')):cv_.always?L(t2('Light all night','Lyst hele natten')):`${hhmm(cv_.rise)} · ${hhmm(cv_.set)} UTC`,L(t2('Begins in the morning and ends in the evening when the centre of the Sun is 6° below the horizon. Night (VFR) is the time between.','Begynner om morgenen og slutter om kvelden når solas sentrum er 6° under horisonten. Natt (VFR) er tiden mellom.')));
    h+=card('c-lmt',L(t2('Arc to time','Bue til tid')),`${nf(Math.abs(p.lon),2)}° ${p.lon>=0?(no()?'Ø':'E'):(no()?'V':'W')} = ${p.lon>=0?'+':'−'}${hhmm(Math.abs(arc)).replace(/(\d\d)(\d\d)/,'$1 h $2 min')}`,L(t2('360° in 24 h: 15° = 1 h, 1° = 4 min. LMT = UTC + longitude east (− west).','360° på 24 t: 15° = 1 t, 1° = 4 min. LMT = UTC + lengde øst (− vest).')));
    h+=card('c-dec',L(t2('Declination of the Sun','Solas deklinasjon')),`${nf(Math.abs(s.dec),1)}° ${s.dec>=0?'N':'S'}`,L(t2(`The latitude where the Sun is overhead. Equation of time today: ${sgn(s.eot)} min (the real Sun against the mean Sun).`,`Breddegraden der sola står i senit. Tidsjevningen i dag: ${sgn(s.eot)} min (den virkelige sola mot middelsola).`))); }
  if(v==='proj'){ const P=PROJ[S.proj], n=routeNums(), c=S.flatOn&&VIEW.qLock?VIEW.qLock.lat:VIEW.lat; let line='';
    if(CHART.line){ let d=0; for(let i=1;i<CHART.line.length;i++) d+=gcDist(CHART.line[i-1],CHART.line[i]); line=`${nm(d*RNM)} (+${nm(d*RNM-n.gc)})`; }
    const nm_=S.proj==='merc'?t2('Mercator','Mercator'):S.proj==='lamb'?t2('Lambert conformal','Lambert konform'):t2('Polar stereographic','Polarstereografisk');
    const chartConv=S.proj==='merc'?0:S.proj==='lamb'?Math.abs(n.dl)*P.n:Math.abs(n.dl);
    h+=card('c-pj',L(nm_),S.proj==='merc'?L(t2('Cylinder, touching the equator','Sylinder som berører ekvator')):S.proj==='lamb'?L(t2(`Cone, n = ${nf(P.n,3)}`,`Kjegle, n = ${nf(P.n,3)}`)):L(t2('Flat plane on the pole','Flat plate på polen')),
      L(S.proj==='merc'?t2('Conformal. Meridians parallel, so a straight line is a rhumb line. Scale grows as sec(lat).','Konform. Meridianene er parallelle, så en rett linje er en loksodrom. Målestokken vokser med sec(bredde).')
       :S.proj==='lamb'?t2('Conformal. Meridians meet at the apex, so a straight line is very close to a great circle. Scale correct on the two standard parallels.','Konform. Meridianene møtes i toppunktet, så en rett linje ligger svært nær en storsirkel. Målestokken er riktig på de to standardparallellene.')
       :t2('Conformal. Near the pole a straight line is very close to a great circle; ideal for polar routes and grid navigation.','Konform. Nær polen ligger en rett linje svært nær en storsirkel; ideelt for polarruter og gitternavigasjon.')));
    h+=card('c-sc',L(t2('Scale','Målestokk')),[0,30,60,75].map(la=>{ const k=P.f(la*(S.proj!=='merc'&&c<0?-1:1),0)?P.k(la*(S.proj!=='merc'&&c<0?-1:1)):null; return k?`${la}°: ×${nf(k,2)}`:''; }).filter(Boolean).join(' · '),L(t2('Compared with the globe. Watch the pink circles: all 500 km across on the Earth.','Sammenlignet med kloden. Se på de rosa sirklene: alle er 500 km på jorden.')));
    h+=card('c-cv',L(t2('Convergency','Konvergens')),`${L(t2('chart','kart'))} ${nf(chartConv,1)}° · ${L(t2('Earth','jord'))} ${nf(Math.abs(n.approx),1)}°`,L(t2(`Angle between the meridians at ${S.a} and ${S.b}. ${S.proj==='merc'?'Mercator: 0, the meridians are parallel.':S.proj==='lamb'?'Lambert: Δlong × n (n = sin of the parallel of origin).':'Polar stereographic: Δlong × 1.'}`,`Vinkelen mellom meridianene ved ${S.a} og ${S.b}. ${S.proj==='merc'?'Mercator: 0, meridianene er parallelle.':S.proj==='lamb'?'Lambert: Δlengde × n (n = sin av opprinnelsesparallellen).':'Polarstereografisk: Δlengde × 1.'}`)));
    h+=card('c-cl',L(t2('The straight line on this chart','Den rette linjen på dette kartet')),line||(S.flatOn?L(t2('Off the chart','Utenfor kartet')):L(t2('Unroll the chart first','Rull ut kartet først'))),L(t2(`Pink dashed: drawn with a ruler on the chart, then carried back to the Earth. Great circle: ${nm(n.gc)}.`,`Rosa stiplet: tegnet med linjal på kartet, så ført tilbake til jorden. Storsirkel: ${nm(n.gc)}.`))); }
  box.innerHTML=h; }
function see(){ const v=S.view; let s;
  if(v==='route'){ const n=routeNums(); s=t2(`<b>What you're seeing:</b> the white line is the great circle from ${S.a} to ${S.b}, the amber line the rhumb line. The blue lines are the meridians at each end; the white arrows show the great-circle track leaving at ${fmtTrk(n.ta)} and arriving at ${fmtTrk(n.tb)}. The difference, ${nf(Math.abs(n.conv),1)}°, is the convergency of the meridians between them.`,
    `<b>Dette ser du:</b> den hvite linjen er storsirkelen fra ${S.a} til ${S.b}, den gule loksodromen. De blå linjene er meridianene i hver ende; de hvite pilene viser storsirkelkursen ut på ${fmtTrk(n.ta)} og inn på ${fmtTrk(n.tb)}. Forskjellen, ${nf(Math.abs(n.conv),1)}°, er konvergensen mellom meridianene.`); }
  if(v==='mag') s=magState===2?t2('<b>What you\'re seeing:</b> the real magnetic field of 2025, drawn as isogonals every 10°: red where the compass points east of true north, blue where it points west, green along the agonic line. At the place, white points to true north, green to magnetic north, amber is your track.','<b>Dette ser du:</b> det virkelige magnetfeltet i 2025, tegnet som isogoner for hver 10°: rødt der kompasset peker øst for sann nord, blått der det peker vest, grønt langs den agoniske linjen. På stedet peker hvitt mot sann nord, grønt mot magnetisk nord, og gult er kursen din.')
    :t2('<b>What you\'re seeing:</b> working out the magnetic field over the whole Earth…','<b>Dette ser du:</b> regner ut magnetfeltet over hele jorden …');
  if(v==='sun'){ const s_=sunAt(timeMs()); s=t2(`<b>What you're seeing:</b> the Earth lit by the real Sun on ${dayLabel(S.doy)} at ${hhmm(S.utc)} UTC. The Sun is overhead at ${nf(Math.abs(s_.lat),1)}°${s_.lat>=0?'N':'S'}. The gold line is sunrise and sunset; orange, blue and violet bands are civil, nautical and astronomical twilight (Sun 0–6°, 6–12°, 12–18° below the horizon).`,
    `<b>Dette ser du:</b> jorden belyst av den virkelige sola ${dayLabel(S.doy)} kl. ${hhmm(S.utc)} UTC. Sola står i senit på ${nf(Math.abs(s_.lat),1)}°${s_.lat>=0?'N':'S'}. Den gylne linjen er soloppgang og solnedgang; oransje, blå og fiolette belter er borgerlig, nautisk og astronomisk skumring (sola 0–6°, 6–12°, 12–18° under horisonten).`); }
  if(v==='proj') s=S.flatOn?t2(`<b>What you're seeing:</b> the globe unrolled into a ${S.proj==='merc'?'Mercator':S.proj==='lamb'?'Lambert conformal':'polar stereographic'} chart. Every pink circle is 500 km across on the Earth; how big it looks is the scale. The pink dashed line is a straight line drawn on the chart; roll the chart up to see where it really goes.`,
    `<b>Dette ser du:</b> kloden rullet ut til et ${S.proj==='merc'?'Mercator':S.proj==='lamb'?'Lambert konformt':'polarstereografisk'} kart. Hver rosa sirkel er 500 km på jorden; hvor stor den ser ut, er målestokken. Den rosa stiplede linjen er en rett linje tegnet på kartet; rull kartet sammen for å se hvor den egentlig går.`)
    :t2('<b>What you\'re seeing:</b> the globe, with circles 500 km across. Choose a chart and press <b>Unroll the chart</b> to watch the surface peel onto a cylinder, a cone or a flat plate.','<b>Dette ser du:</b> kloden, med sirkler som er 500 km. Velg et kart og trykk <b>Rull ut kartet</b> for å se overflaten legge seg på en sylinder, en kjegle eller en flat plate.');
  el('ngSee').innerHTML=L(s)+(U.patchK.value>0?` <span class="ng-attr">${PT.hi?'Powered by Esri. Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community. ':''}${esc(L(t2('Close-up imagery: Sentinel-2 cloudless 2016 by EOX (contains modified Copernicus Sentinel data 2016, CC BY 4.0).','Nærbilder: Sentinel-2 cloudless 2016 fra EOX (inneholder bearbeidede Copernicus Sentinel-data 2016, CC BY 4.0).')))}</span>`:''); }
function ui(){ tabs(); tools(); chip(); cards(); see(); }

/* ================================================================ the guided tour: one idea per step, shown on the globe
   Each step: title, the idea in plain words, a memory aid, a deep dive (Deep dive only) and a set-up of the globe.
   The Key concepts cards get "On the 3D globe" for the steps that share their key. */
const G={on:false,track:null,i:0,pills:[],hideRoute:false,hideMag:false,ac:null,focus:[]};
/* --- extra illustrations used by the tour --- */
const rH=[0,1,2,3,4,5,6,7].map(i=>Ribbon('#FFFFFF',{w:3.4,order:12}));
const rHrs=[]; for(let k=-6;k<=6;k++) rHrs.push(Ribbon(k===0?'#FFD36B':'#8FD3FF',{w:k===0?3:1.8,order:10,op:k===0?1:.75}));
const discMat=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false});
const discGC=new THREE.Mesh(new THREE.CircleGeometry(1.0,96),discMat(0xFFFFFF)), discSC=new THREE.Mesh(new THREE.CircleGeometry(1,96),discMat(0xF06BB4));
[discGC,discSC].forEach(d=>{ d.visible=false; d.renderOrder=11; earthG.add(d); });
const cLineMat=c=>new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.95,depthTest:false});
const cLines=new THREE.Group(); cLines.renderOrder=30; earthG.add(cLines);
function lineLL(pts,c){ const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>p instanceof THREE.Vector3?p:new THREE.Vector3(...V3(p.lat,p.lon,p.r||1)))); const l=new THREE.Line(g,cLineMat(c)); l.renderOrder=30; cLines.add(l); return l; }
function clearC(){ while(cLines.children.length){ const c=cLines.children.pop(); c.geometry.dispose(); c.material.dispose(); } }
/* the Earth's field: a tilted dipole (geomagnetic pole 2025 ≈ 80.8°N 72.7°W), flowing field lines */
const GEOM={lat:80.8,lon:-72.7};
const fieldG=new THREE.Group(); fieldG.visible=false; earthG.add(fieldG);
const fieldU={t:{value:0}};
{ const D=new THREE.Vector3(...V3(GEOM.lat,GEOM.lon)), e1=new THREE.Vector3().crossVectors(D,new THREE.Vector3(0,1,0)).normalize(), e2=new THREE.Vector3().crossVectors(D,e1).normalize();
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:fieldU,
    vertexShader:`varying float vU; void main(){ vU=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float t; varying float vU; void main(){ float f=fract(vU*7.-t*.35); float g=.42+1.1*pow(f,5.); gl_FragColor=vec4(vec3(.35,1.,.62)*g,min(1.,g)); }`});
  [1.55,2.3,3.4].forEach(L_=>{ const l0=Math.acos(Math.sqrt(1/L_)); for(let k=0;k<10;k++){ const ph=k/10*Math.PI*2, pts=[];
      for(let i=0;i<=80;i++){ const la=-l0+2*l0*i/80, r=L_*Math.cos(la)**2; pts.push(new THREE.Vector3().addScaledVector(e1,r*Math.cos(la)*Math.cos(ph)).addScaledVector(e2,r*Math.cos(la)*Math.sin(ph)).addScaledVector(D,r*Math.sin(la))); }
      fieldG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.0095,6,false),mat)); } });
  /* the dipole axis */
  const ax=lineLL([D.clone().multiplyScalar(-1.6),D.clone().multiplyScalar(1.6)],0x58E39A); cLines.remove(ax); ax.material.depthTest=true; ax.material.opacity=.6; fieldG.add(ax); }
const dipAt=p=>{ const P=new THREE.Vector3(...V3(p.lat,p.lon)), D=new THREE.Vector3(...V3(GEOM.lat,GEOM.lon)); const lm=Math.asin(P.dot(D)); return Math.atan(2*Math.tan(lm))*R2D; };

const Gx={en:'', no:''};
const T2=t2;
/* --- the tracks --- */
const TR={
route:[
 {k:'shape',t:T2('A spinning, slightly flattened ball','En roterende, litt flattrykt kule'),
  d:T2('The Earth turns west to east once a day about the axis through the poles. It is flattened by about 1/298, far too little to see, so here it is shown 40 times too flat.','Jorden roterer fra vest mot øst én gang i døgnet om aksen gjennom polene. Den er flattrykt med omtrent 1/298, altfor lite til å se, så her er den vist 40 ganger for flat.'),
  m:T2('For navigation it is a sphere: 360° × 60′ = 21 600 NM round.','I navigasjon er den en kule: 360° × 60′ = 21 600 NM rundt.'),
  dd:T2('WGS-84: equator radius 6 378 km, polar radius 6 357 km, 21 km less. GNSS works on that ellipsoid; your plotting, chart work and the 1 in 60 rule use a sphere, and the difference is far below what a pilot can plot.','WGS-84: ekvatorradius 6 378 km, polradius 6 357 km, 21 km mindre. GNSS regner på den ellipsoiden; plotting, kartarbeid og 1:60-regelen bruker en kule, og forskjellen er langt under det en pilot kan plotte.'),
  set(){ G.hideRoute=true;  S.show.flat=true; earthG.scale.set(1,1-40/298.257,1); atm.scale.set(1,earthG.scale.y,1); hiAxis(); face(5,-20,4.4); }},
 {k:'latlon',t:T2('Latitude and longitude','Bredde og lengde'),
  d:T2('Both are angles measured at the centre of the Earth. Latitude: north or south of the equator, 0–90°. Longitude: east or west of the Greenwich meridian, 0–180°. Look through the globe: the two lines from the centre make the angles.','Begge er vinkler målt i jordens sentrum. Bredde: nord eller sør for ekvator, 0–90°. Lengde: øst eller vest for Greenwich-meridianen, 0–180°. Se gjennom kloden: de to linjene fra sentrum lager vinklene.'),
  m:T2('LATitude = the rungs of a LADDER, they run across. LONGitude = the LONG lines from pole to pole. Always latitude first: 60°11′N 011°06′E.','Bredde = trinnene i en stige, de går på tvers. Lengde = de lange linjene fra pol til pol. Alltid bredde først: 60°11′N 011°06′Ø.'),
  dd:T2('A degree is split into 60 minutes and a minute into 60 seconds (or tenths). Longitude is written with three figures (011°), latitude with two (60°). Every meridian is half a great circle; every parallel except the equator is a small circle.','En grad deles i 60 minutter og et minutt i 60 sekunder (eller tideler). Lengde skrives med tre sifre (011°), bredde med to (60°). Hver meridian er en halv storsirkel; hver parallell unntatt ekvator er en småsirkel.'),
  set(){ G.hideRoute=true;  const p=AD.ENGM; xray(true); hiLat(p.lat,'#F06BB4'); hiMer(0,0,'#FFD36B',1); hiMer(1,p.lon,'#F06BB4');
    lineLL([new THREE.Vector3(),new THREE.Vector3(...V3(p.lat,p.lon,1))],0xF06BB4); lineLL([new THREE.Vector3(),new THREE.Vector3(...V3(0,p.lon,1))],0xFFFFFF); lineLL([new THREE.Vector3(),new THREE.Vector3(...V3(0,0,1))],0xFFD36B);
    arc(0,p.lon,p.lat,p.lon,.42,0xF06BB4); arc(0,0,0,p.lon,.32,0xFFD36B);
    gp('a',L(T2('latitude 60°N','bredde 60°N')),'p-hi',30,p.lon,.45); gp('b',L(T2('longitude 11°E','lengde 11°Ø')),'p-hy',0,5.5,.36); gp('c','ENGM','p-end',p.lat,p.lon);
    gp('d',L(T2('Greenwich 0°','Greenwich 0°')),'p-hy',40,0); face(24,62,4.4); }},
 {k:'gc',t:T2('Great circles and small circles','Storsirkler og småsirkler'),
  d:T2('Cut the Earth with a plane through its centre and the edge is a great circle, the biggest circle that fits (white). Cut anywhere else and it is a small circle (pink). The equator and every meridian are great circles; the other parallels are small circles.','Skjær jorden med et plan gjennom sentrum, og kanten er en storsirkel, den største sirkelen som får plass (hvit). Skjær et annet sted, og det blir en småsirkel (rosa). Ekvator og alle meridianer er storsirkler; de andre parallellene er småsirkler.'),
  m:T2('Through the centre = great. Not through the centre = small. The shortest way between two places is along a great circle.','Gjennom sentrum = stor. Ikke gjennom sentrum = liten. Den korteste veien mellom to steder går langs en storsirkel.'),
  dd:T2('Two places that are not exactly opposite each other have exactly one great circle through them. The 60°N parallel is a small circle with radius cos 60° = half the Earth’s, so it is 10 800 NM round, not 21 600.','To steder som ikke ligger rett overfor hverandre, har nøyaktig én storsirkel gjennom seg. Parallellen 60°N er en småsirkel med radius cos 60° = halve jordens, så den er 10 800 NM rundt, ikke 21 600.'),
  set(){ G.hideRoute=true;  xray(true); const a=AD.ENGM,b=AD.KJFK; const A=new THREE.Vector3(...V3(a.lat,a.lon)),B=new THREE.Vector3(...V3(b.lat,b.lon)); const n=new THREE.Vector3().crossVectors(A,B).normalize();
    discGC.visible=true; discGC.scale.setScalar(1.001); discGC.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n); discGC.position.set(0,0,0);
    discSC.visible=true; discSC.scale.setScalar(Math.cos(60*D2R)); discSC.position.set(0,Math.sin(60*D2R),0); discSC.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0));
    const full=[]; for(let i=0;i<=200;i++){ const t=i/200*Math.PI*2; const v=A.clone().multiplyScalar(Math.cos(t)).add(new THREE.Vector3().crossVectors(n,A).multiplyScalar(Math.sin(t))); full.push(toLL([v.x,v.y,v.z])); } setPts(rH[0],full); rH[0].visible=true;
    hiLat(60,'#F06BB4'); { const m=gcAt(a,b,.5); gp('a',L(T2('Great circle: plane through the centre','Storsirkel: plan gjennom sentrum')),'p-gc',m.lat,m.lon); } gp('b',L(T2('Small circle: 60°N','Småsirkel: 60°N')),'p-hi',60,-60);
    gp('c','ENGM','p-end',a.lat,a.lon); gp('d','KJFK','p-end',b.lat,b.lon); face(35,-30,4.3); }},
 {k:'rhumb',t:T2('Great circle or rhumb line','Storsirkel eller loksodrom'),
  d:T2('The great circle (white) is the shortest way, but its track changes all the way. The rhumb line (amber) keeps one track, cutting every meridian at the same angle, so it is easy to fly but longer. Press Fly it and watch the track change.','Storsirkelen (hvit) er den korteste veien, men kursen endrer seg hele veien. Loksodromen (gul) holder én kurs og skjærer hver meridian med samme vinkel, så den er lett å fly, men lengre. Trykk Fly den og se kursen endre seg.'),
  m:T2('The great circle always lies on the POLAR side of the rhumb line.','Storsirkelen ligger alltid på POLSIDEN av loksodromen.'),
  dd:T2('A rhumb line that is neither a meridian nor a parallel spirals towards the pole and never reaches it (a loxodrome). On the equator and along a meridian the two lines are the same. The longer and the further from the equator the route, the more you save on the great circle: Oslo–New York 6 %, Bergen–Anchorage over the pole 25 %.','En loksodrom som verken er en meridian eller en parallell, spiraler mot polen uten å nå den. På ekvator og langs en meridian er de to linjene like. Jo lengre ruten er og jo lenger fra ekvator, jo mer sparer storsirkelen: Oslo–New York 6 %, Bergen–Anchorage over polen 25 %.'),
  set(){ G.focus=['gc','rh'];  S.a='ENGM'; S.b='KJFK'; S.show.gc=S.show.rh=true; S.show.conv=false; const m=routeMid(); face(m.lat-6,m.lon,routeDist()); }},
 {k:'nm',t:T2('The nautical mile','Den nautiske milen'),
  d:T2('One minute of latitude, measured along a meridian, is one nautical mile (1 852 m). The highlighted piece of the meridian is 1° of latitude: 60 NM. So the change of latitude in minutes is the north–south distance in NM.','Ett bueminutt bredde, målt langs en meridian, er én nautisk mil (1 852 m). Den markerte biten av meridianen er 1° bredde: 60 NM. Breddeforskjellen i minutter er altså avstanden nord–sør i NM.'),
  m:T2('1′ = 1 NM · 1° = 60 NM · equator to pole 90° = 5 400 NM.','1′ = 1 NM · 1° = 60 NM · ekvator til pol 90° = 5 400 NM.'),
  dd:T2('This only works along a meridian (or any great circle): a minute of longitude is 1 NM only on the equator and shrinks with cos(latitude). 1 NM = 1.852 km = 1.15 statute miles; 1 kt = 1 NM per hour.','Dette gjelder bare langs en meridian (eller en annen storsirkel): et minutt lengde er 1 NM bare på ekvator og krymper med cos(bredde). 1 NM = 1,852 km = 1,15 statute miles; 1 kt = 1 NM i timen.'),
  set(){ G.hideRoute=true;  const lo=11.1; setPts(rH[0],[0,1,2,3,4,5,6,7,8,9,10].map(i=>({lat:59+i/10,lon:lo}))); rH[0].visible=true; colH(0,'#F06BB4',6);
    const sc=[]; for(let i=0;i<=40;i++) sc.push({lat:55+i/4,lon:lo}); setPts(rH[1],sc); rH[1].visible=true; colH(1,'#8FD3FF',2);
    [55,56,57,58,59,60,61,62,63,64,65].forEach((la,i)=>gp('t'+i,la+'°','p-g',la,lo+.9));
    gp('a',L(T2('1° = 60 NM','1° = 60 NM')),'p-hi',59.5,lo-2.6); gp('b',L(T2('meridian 011°E','meridian 011°Ø')),'p-hy',56.5,lo-2.2); face(59.5,lo,1.6); }},
 {k:'dep',t:T2('Departure: east–west distance','Departure: avstand øst–vest'),
  d:T2('Both pink lines span the same 10° of longitude. On the equator that is 600 NM; at 60°N only 300 NM, because the meridians close in towards the pole. That east–west distance along a parallel is the departure.','Begge de rosa linjene spenner over de samme 10° lengde. På ekvator er det 600 NM; på 60°N bare 300 NM, fordi meridianene trekker seg sammen mot polen. Denne avstanden øst–vest langs en parallell er departure.'),
  m:T2('Departure = Δlong (minutes) × cos(lat). cos 60° = 0.5, so at 60°N it is half. Remember: DEPARTURE uses COS, CONVERGENCY uses SIN.','Departure = Δlengde (minutter) × cos(bredde). cos 60° = 0,5, så på 60°N er det halvparten. Husk: DEPARTURE bruker COS, KONVERGENS bruker SIN.'),
  dd:T2('Between two places at different latitudes, use the mean latitude: Oslo (011°E) to Bergen (005°E) at about 60°N is Δlong 354′ × cos 60.2° ≈ 176 NM east–west. Departure and change of latitude together give distance and rhumb-line track: tan(track) = departure ÷ Δlat.','Mellom to steder på ulik bredde bruker du middelbredden: Oslo (011°Ø) til Bergen (005°Ø) på omtrent 60°N gir Δlengde 354′ × cos 60,2° ≈ 176 NM øst–vest. Departure og breddeforskjell gir sammen avstand og loksodromkurs: tan(kurs) = departure ÷ Δbredde.'),
  set(){ G.hideRoute=true;  const seg=(la)=>{ const o=[]; for(let i=0;i<=30;i++) o.push({lat:la,lon:i/3}); return o; };
    setPts(rH[0],seg(60)); setPts(rH[1],seg(0)); rH[0].visible=rH[1].visible=true; colH(0,'#F06BB4',8); colH(1,'#F06BB4',8);
    hiMer(2,0,'#8FD3FF'); hiMer(3,10,'#8FD3FF');
    gp('a','10° · 300 NM','p-hi',62,5); gp('b','10° · 600 NM','p-hi',2.5,5); gp('c','000°','p-hy',30,0); gp('d','010°E','p-hy',30,10); face(30,5,3.6); }},
 {k:'conv',t:T2('Convergency and conversion angle','Konvergens og konverteringsvinkel'),
  d:T2('Meridians are not parallel: they meet at the poles. The blue lines are the meridians at Oslo and New York; the white arrows are the great-circle track leaving at 289° and arriving at 218°. The difference is the convergency of the meridians between them.','Meridianene er ikke parallelle: de møtes ved polene. De blå linjene er meridianene i Oslo og New York; de hvite pilene er storsirkelkursen ut på 289° og inn på 218°. Forskjellen er konvergensen mellom meridianene.'),
  m:T2('Convergency = Δlong × sin(mean lat). Conversion angle = ½ convergency, between the great circle and the rhumb line at each end. 0 at the equator, Δlong at the pole.','Konvergens = Δlengde × sin(middelbredde). Konverteringsvinkel = ½ konvergens, mellom storsirkel og loksodrom i hver ende. 0 på ekvator, Δlengde på polen.'),
  dd:T2('The formula is exact for two places on the same parallel and a good approximation otherwise; on long routes the cards show the exact figure beside it. The rhumb line sits between the two great-circle tracks: 289° − ½ conv ≈ rhumb track.','Formelen er eksakt for to steder på samme parallell og en god tilnærming ellers; på lange ruter viser kortene det eksakte tallet ved siden av. Loksodromen ligger mellom de to storsirkelkursene: 289° − ½ konv ≈ loksodromkurs.'),
  set(){ G.focus=['ta','tb'];  S.a='ENGM'; S.b='KJFK'; S.show.conv=true; S.show.gc=S.show.rh=true; const m=routeMid(); face(m.lat-4,m.lon,routeDist()); }}],
dr:[
 {k:'tri',t:T2('The wind triangle','Vindtrekanten'),
  d:T2('In one hour the aircraft flies 120 NM through the air on heading 090° (white), while the air itself moves 25 NM towards 150° (blue: wind from 330°). Add them and you get where you actually go: track 099° at 134 kt (amber). The angle between heading and track is the drift.','På én time flyr flyet 120 NM gjennom luften på kurs 090° (hvit), mens selve luften flytter seg 25 NM mot 150° (blå: vind fra 330°). Legger du dem sammen, får du hvor du faktisk havner: track 099° med 134 kt (gul). Vinkelen mellom heading og track er avdriften.'),
  m:T2('Wind is given FROM, drift goes WITH it. Point the nose INTO the wind to hold your track. Three vectors: heading/TAS, W/V, track/GS — know any two sides, the triangle gives the third.','Vind oppgis FRA, avdrift går MED den. Pek nesen MOT vinden for å holde tracken. Tre vektorer: heading/TAS, W/V, track/GS — kjenner du to sider, gir trekanten den tredje.'),
  dd:T2('On the flight computer the wind dot is plotted from the centre, the TAS arc sets the scale, and the drift lines give the angle. Wind correction angle: sin WCA = crosswind ÷ TAS. With the wind from the left, drift is to the right and you steer left of the track.','På navigasjonskalkulatoren plottes vindprikken fra sentrum, TAS-buen gir skalaen, og avdriftslinjene gir vinkelen. Vindkorreksjonsvinkel: sin WCA = sidevind ÷ TAS. Med vind fra venstre er avdriften til høyre, og du styrer til venstre for tracken.'),
  set(){ G.hideRoute=true; const p=P0(); const h=dest(p,90,120/RNM); vec(0,p,90,120,'#FFFFFF',1); vec(1,h,150,25,'#8FD3FF',1); vec(2,p,99.3,134.3,'#F2B84B',1);
    gp('h','HDG 090° · TAS 120 kt','p-gc',dest(p,90,60/RNM).lat+.22,dest(p,90,60/RNM).lon); gp('w','W/V 330/25','p-hrs',dest(h,150,13/RNM).lat,dest(h,150,13/RNM).lon+.55);
    gp('t','TR 099° · GS 134 kt','p-rh',dest(p,99.3,70/RNM).lat-.22,dest(p,99.3,70/RNM).lon); gp('d',L(T2('drift 9° R','avdrift 9° H')),'p-hi',dest(p,95,32/RNM).lat,dest(p,95,32/RNM).lon); G.ac={lat:p.lat,lon:p.lon,hdg:90,sz:24}; G.focus=['g_d']; face(p.lat-.3,p.lon+2.0,1.12); }},
 {k:'comp',t:T2('Headwind, crosswind and maximum drift','Motvind, sidevind og største avdrift'),
  d:T2('Split the wind into two parts: along your track (here a tailwind, amber dashes) and across it (crosswind, pink). The crosswind causes the drift; the along-track part changes the groundspeed.','Del vinden i to: langs tracken din (her medvind, gul stiplet) og på tvers av den (sidevind, rosa). Sidevinden gir avdriften; delen langs tracken endrer bakkefarten.'),
  m:T2('Clock code for the crosswind: 15° off = ¼ of the wind, 30° = ½, 45° = ¾, 60° or more = all of it. Maximum drift ≈ 60 × wind ÷ TAS = 60 × 25 ÷ 120 ≈ 12°.','Klokkeregelen for sidevind: 15° = ¼ av vinden, 30° = ½, 45° = ¾, 60° eller mer = hele. Største avdrift ≈ 60 × vind ÷ TAS = 60 × 25 ÷ 120 ≈ 12°.'),
  dd:T2('Exactly: crosswind = W × sin(angle), head/tailwind = W × cos(angle). The clock code is sin rounded: sin 30° = 0.5, sin 45° ≈ 0.7, sin 60° ≈ 0.87. For runways the same split gives the crosswind you compare with the aircraft limit.','Eksakt: sidevind = W × sin(vinkel), mot-/medvind = W × cos(vinkel). Klokkeregelen er sin avrundet: sin 30° = 0,5, sin 45° ≈ 0,7, sin 60° ≈ 0,87. For rullebaner gir samme oppdeling sidevinden du sammenligner med flyets grense.'),
  set(){ G.hideRoute=true; const p=P0(); const h=dest(p,90,120/RNM), w=dest(h,150,25/RNM); vec(0,p,90,120,'#FFFFFF',0); vec(1,h,150,25,'#8FD3FF',1); vec(2,p,99.3,134.3,'#F2B84B',0);
    const a=dest(h,99.3,15.7/RNM); vec(3,h,99.3,15.7,'#F2B84B',1); rH[3].material.uniforms.dash.value=.004; vec(4,a,189.3,19.4,'#F06BB4',1);
    gp('x',L(T2('crosswind 19 kt','sidevind 19 kt')),'p-hi',dest(a,189.3,10/RNM).lat,dest(a,189.3,10/RNM).lon+.6); gp('y',L(T2('tailwind 16 kt','medvind 16 kt')),'p-hy',dest(h,99.3,8/RNM).lat+.18,dest(h,99.3,8/RNM).lon);
    gp('w','W/V 330/25','p-hrs',dest(h,150,13/RNM).lat,dest(h,150,13/RNM).lon-.7); G.focus=['g_x']; face(p.lat-.25,p.lon+2.4,1.12); }},
 {k:'tsd',t:T2('Time, speed, distance and fuel','Tid, fart, distanse og drivstoff'),
  d:T2('At 134 kt groundspeed every 10 minutes moves you 22 NM along the track: the dots are where you will be. Distance = speed × time, and fuel = burn per hour × time.','Med 134 kt bakkefart flytter hver 10. minutt deg 22 NM langs tracken: prikkene viser hvor du vil være. Distanse = fart × tid, og drivstoff = forbruk i timen × tid.'),
  m:T2('GS ÷ 60 = NM per minute. 120 kt = 2 NM a minute, 180 kt = 3, 240 kt = 4. Time (min) = distance ÷ NM per minute.','GS ÷ 60 = NM i minuttet. 120 kt = 2 NM i minuttet, 180 kt = 3, 240 kt = 4. Tid (min) = distanse ÷ NM i minuttet.'),
  dd:T2('Always use groundspeed for time and distance over the ground, and TAS only through the air. Fuel: 42 min at 30 l/h = 30 × 42 ÷ 60 = 21 l. Keep units together: NM with kt, minutes with ÷60.','Bruk alltid bakkefart for tid og distanse over bakken, og TAS bare gjennom luften. Drivstoff: 42 min med 30 l/t = 30 × 42 ÷ 60 = 21 l. Hold enhetene sammen: NM med kt, minutter med ÷60.'),
  set(){ G.hideRoute=true; const p=P0(); const o=[]; for(let i=0;i<=60;i++) o.push(dest(p,99.3,i/60*134.3/RNM)); setPts(rH[0],o); rH[0].visible=true; colH(0,'#F2B84B',3.4);
    const dots=[]; for(let k=1;k<=6;k++){ const q=dest(p,99.3,k*22.4/RNM); dots.push(...circlePts(q,1.6/RNM,10),null); gp('m'+k,`+${k*10} min · ${Math.round(k*22.4)} NM`,'p-hrs',q.lat+(k%2?.2:-.2),q.lon); }
    setPts(rH[1],dots); rH[1].visible=true; colH(1,'#FFFFFF',4); G.ac={lat:p.lat,lon:p.lon,hdg:99.3,sz:24}; G.focus=['g_m3']; face(p.lat-.35,p.lon+2.2,1.12); }},
 {k:'sixty',t:T2('The 1 in 60 rule','1:60-regelen'),
  d:T2('You planned 090° (white) but have been flying 095° (amber). After 60 NM you are 5 NM off track: 1° off for every 1 NM over 60 NM. The same rule tells you how much to turn to get back.','Du planla 090° (hvit), men har fløyet 095° (gul). Etter 60 NM er du 5 NM utenfor tracken: 1° feil for hver 1 NM over 60 NM. Den samme regelen forteller hvor mye du skal svinge for å komme tilbake.'),
  m:T2('Track error = 60 × off ÷ distance gone. Closing angle = 60 × off ÷ distance to go. To reach the destination: turn track error + closing angle.','Trackfeil = 60 × avvik ÷ distanse fløyet. Lukkevinkel = 60 × avvik ÷ distanse igjen. For å nå målet: sving trackfeil + lukkevinkel.'),
  dd:T2('Here 5 NM off after 60 NM: TE = 5°. With 60 NM to go, CA = 5°, so turn 10° left onto 085° to reach the destination, then turn back on to the corrected heading. The rule works for small angles (up to about 20°); it comes from sin x ≈ x/57.3.','Her 5 NM utenfor etter 60 NM: TE = 5°. Med 60 NM igjen er CA = 5°, så sving 10° til venstre til 085° for å nå målet, og sving så tilbake til korrigert kurs. Regelen gjelder små vinkler (opp til ca. 20°); den kommer av sin x ≈ x/57,3.'),
  set(){ G.hideRoute=true; const p=P0(); vec(0,p,90,120,'#FFFFFF',1); vec(1,p,95,60,'#F2B84B',1); const x=dest(p,95,60/RNM), dst=dest(p,90,120/RNM); const c=gcTrack(x,dst);
    vec(2,x,c,gcDist(x,dst)*RNM,'#58E39A',1); const on=dest(p,90,60/RNM); setPts(rH[3],[on,x]); rH[3].visible=true; colH(3,'#F06BB4',3); rH[3].material.uniforms.dash.value=.003;
    gp('a','60 NM','p-gc',dest(p,90,30/RNM).lat+.15,dest(p,90,30/RNM).lon); gp('o',L(T2('5 NM off = 5°','5 NM ute = 5°')),'p-hi',(on.lat+x.lat)/2,on.lon+.5);
    gp('c',L(T2('turn 10°: TE 5° + CA 5°','sving 10°: TE 5° + CA 5°')),'p-mn',dest(x,c,30/RNM).lat-.15,dest(x,c,30/RNM).lon); gp('d',L(T2('destination','mål')),'p-end',dst.lat,dst.lon); G.focus=['g_o']; face(p.lat-.3,p.lon+2.0,1.12); }},
 {k:'desc',t:T2('Climb and descent: when to start down','Stigning og nedstigning: når du skal begynne ned'),
  d:T2('From 10 000 ft above the runway a 3° path needs about 33 NM. The pink mark on the route from Oslo to Bergen is the top of descent.','Fra 10 000 ft over rullebanen trenger en 3°-bane omtrent 33 NM. Det rosa merket på ruten fra Oslo til Bergen er toppen av nedstigningen.'),
  m:T2('3° = about 300 ft per NM. Distance (NM) = 3 × height to lose in thousands of ft. Rate of descent (ft/min) = 5 × groundspeed.','3° = omtrent 300 ft per NM. Distanse (NM) = 3 × høyden du skal ned, i tusen fot. Synkehastighet (ft/min) = 5 × bakkefart.'),
  dd:T2('The 1 in 60 rule again: a 1° path is 1 ft in 60 ft, about 100 ft per NM; 3° ≈ 300 ft/NM (318 exactly). At 140 kt: 700 ft/min. Add a few miles for slowing down and a tailwind; a headwind lets you start later.','1:60-regelen igjen: en 1°-bane er 1 fot på 60 fot, omtrent 100 ft per NM; 3° ≈ 300 ft/NM (318 eksakt). Med 140 kt: 700 ft/min. Legg til noen mil for å redusere farten og for medvind; motvind lar deg begynne senere.'),
  set(){ G.hideRoute=true; const a=AD.ENGM, b=AD.ENBR, D=gcDist(a,b)*RNM; setPts(rH[0],gcPts(a,b,60)); rH[0].visible=true; colH(0,'#FFFFFF',3);
    const tod=gcAt(a,b,1-33/D); setPts(rH[1],gcPts(tod,b,30)); rH[1].visible=true; colH(1,'#F06BB4',5); setPts(rH[2],circlePts(tod,3/RNM,24)); rH[2].visible=true; colH(2,'#F06BB4',3);
    gp('t',L(T2('TOD · 33 NM to go · FL100','TOD · 33 NM igjen · FL100')),'p-hi',tod.lat+.35,tod.lon); gp('b','ENBR','p-end',b.lat,b.lon); gp('a','ENGM','p-end',a.lat,a.lon);
    gp('r',L(T2('3° · about 300 ft per NM','3° · omtrent 300 ft per NM')),'p-hy',gcAt(tod,b,.5).lat-.3,gcAt(tod,b,.5).lon); G.focus=['g_t']; face(60.0,7.6,1.17); }},
 {k:'pet',t:T2('PET and PNR','PET og PNR'),
  d:T2('Oslo to Keflavík, groundspeed 450 kt on, 410 kt home. The point of equal time (PET) is where going on and turning back take the same time: past half way, because the way home is slower. The point of no return (PNR) is as far as you can go and still get back with the fuel you have.','Oslo til Keflavík, bakkefart 450 kt videre, 410 kt hjem. Likeverdig tidspunkt (PET) er der det tar like lang tid å fortsette som å snu: forbi halvveis, fordi hjemveien går saktere. Punktet uten retur (PNR) er så langt du kan fly og fortsatt komme hjem med drivstoffet du har.'),
  m:T2('PET distance = D × H ÷ (O + H). PNR time = E × H ÷ (O + H). PET moves INTO the wind (towards the headwind side).','PET-distanse = D × H ÷ (O + H). PNR-tid = E × H ÷ (O + H). PET flytter seg MOT vinden.'),
  dd:T2('D = total distance, O = groundspeed on, H = groundspeed home, E = safe endurance in hours. Here D ≈ 940 NM: PET ≈ 940 × 410 ÷ 860 ≈ 448 NM. With 3.5 h endurance PNR time ≈ 3.5 × 410 ÷ 860 = 1.67 h, ≈ 751 NM out. With an engine failed, use the lower one-engine speeds for the PET.','D = total distanse, O = bakkefart videre, H = bakkefart hjem, E = sikker utholdenhet i timer. Her D ≈ 940 NM: PET ≈ 940 × 410 ÷ 860 ≈ 448 NM. Med 3,5 t utholdenhet er PNR-tid ≈ 3,5 × 410 ÷ 860 = 1,67 t, ≈ 751 NM ut. Med motorstans bruker du de lavere enmotorsfartene for PET.'),
  set(){ G.hideRoute=true; const a=AD.ENGM, b=AD.BIKF, D=gcDist(a,b)*RNM, O=450, H=410; setPts(rH[0],gcPts(a,b,80)); rH[0].visible=true; colH(0,'#FFFFFF',3);
    const pet=gcAt(a,b,(D*H/(O+H))/D), pnrD=3.5*O*H/(O+H), pnr=gcAt(a,b,Math.min(1,pnrD/D)); const half=gcAt(a,b,.5);
    setPts(rH[1],circlePts(pet,14/RNM,24)); rH[1].visible=true; colH(1,'#58E39A',3.4); setPts(rH[2],circlePts(pnr,14/RNM,24)); rH[2].visible=true; colH(2,'#F06BB4',3.4); setPts(rH[3],circlePts(half,8/RNM,18)); rH[3].visible=true; colH(3,'#8FD3FF',2);
    gp('p',`PET · ${nf(D*H/(O+H),0)} NM`,'p-mn',pet.lat+1.6,pet.lon+1); gp('n',`PNR · ${nf(pnrD,0)} NM`,'p-hi',pnr.lat-1.6,pnr.lon-1); gp('h',L(T2('half way','halvveis')),'p-hrs',half.lat-1.7,half.lon+2);
    gp('a','ENGM','p-end',a.lat,a.lon); gp('b','BIKF','p-end',b.lat,b.lon); G.focus=['g_p','g_n']; face(62,-4,1.9); }},
 {k:'fix',t:T2('Fixing your position','Å finne posisjonen'),
  d:T2('A bearing or radial puts you somewhere on one line. A second line from another station crosses it: you are at the crossing, the fix. Here radials from Bergen and Oslo cross over the mountains.','En peiling eller radial plasserer deg et sted på én linje. En linje til fra en annen stasjon krysser den: du er i krysset, fixet. Her krysser radialer fra Bergen og Oslo hverandre over fjellet.'),
  m:T2('Two position lines crossing near 90° give the best fix; a narrow angle smears it out. A running fix: move the first line along your track and groundspeed until the second one is taken.','To posisjonslinjer som krysser nær 90° gir det beste fixet; en spiss vinkel smører det ut. Et løpende fix: flytt den første linjen langs track og bakkefart til den andre er tatt.'),
  dd:T2('A VOR radial is measured at the station (magnetic, from the station); an NDB bearing is measured in the aircraft. DME gives a circle instead of a line: one radial plus one DME is a fix from a single station. Over long distances the lines are great circles, so on a Lambert chart they plot straight.','En VOR-radial måles ved stasjonen (magnetisk, fra stasjonen); en NDB-peiling måles i flyet. DME gir en sirkel i stedet for en linje: én radial pluss én DME er et fix fra én stasjon. Over lange avstander er linjene storsirkler, så på et Lambert-kart plottes de rett.'),
  set(){ G.hideRoute=true; const fx={lat:61.0,lon:8.2}, a=AD.ENBR, b=AD.ENGM; const ta=gcTrack(a,fx), tb=gcTrack(b,fx);
    vec(0,a,ta,gcDist(a,fx)*RNM+40,'#8FD3FF',0); vec(1,b,tb,gcDist(b,fx)*RNM+40,'#F2B84B',0); setPts(rH[2],circlePts(fx,4/RNM,24)); rH[2].visible=true; colH(2,'#F06BB4',4);
    gp('a',`BERGEN · R-${fmtTrk(ta-magV(a)).replace('°','')}`,'p-hrs',dest(a,ta,40/RNM).lat-.12,dest(a,ta,40/RNM).lon); gp('b',`OSLO · R-${fmtTrk(tb-magV(b)).replace('°','')}`,'p-hy',dest(b,tb,40/RNM).lat-.12,dest(b,tb,40/RNM).lon);
    gp('f','FIX','p-hi',fx.lat+.22,fx.lon); gp('A','ENBR','p-end',a.lat,a.lon); gp('B','ENGM','p-end',b.lat,b.lon); G.focus=['g_f']; face(60.4,8.0,1.15); }}],
mag:[
 {k:'true',t:T2('Direction from true north','Retning fra rettvisende nord'),
  d:T2('Directions are angles measured clockwise from north, from 001 to 360. True north (white) is along your own meridian to the geographic North Pole, the end of the Earth’s spin axis.','Retninger er vinkler målt med klokka fra nord, fra 001 til 360. Rettvisende nord (hvit) er langs din egen meridian mot den geografiske nordpolen, enden av jordaksen.'),
  m:T2('Always three figures: 090, not 90. North is 360, not 000.','Alltid tre sifre: 090, ikke 90. Nord er 360, ikke 000.'),
  dd:T2('Track is the direction you move over the ground; heading is where the nose points. Both can be true (T), magnetic (M) or compass (C), and the letter after the figure says which.','Track er retningen du beveger deg over bakken; heading er dit nesen peker. Begge kan være rettvisende (T), magnetisk (M) eller kompass (C), og bokstaven etter tallet sier hvilken.'),
  set(){ G.focus=['tn'];  S.place='ENGM'; S.pick=null; S.show.iso=false; S.trk=90; hiMer(0,AD.ENGM.lon,'#E9EEF3'); face(48,11,3.8); }},
 {k:'field',t:T2('The Earth’s magnetic field','Jordens magnetfelt'),
  d:T2('The Earth behaves like a big bar magnet, tilted about 9° from the spin axis. The field lines leave the southern hemisphere, loop out into space and dive back in near the north. A compass needle lies along them: flat near the magnetic equator, pointing steeply down near the poles.','Jorden oppfører seg som en stor stavmagnet, tiltet omtrent 9° fra jordaksen. Feltlinjene går ut fra den sørlige halvkulen, bøyer seg ut i rommet og dykker inn igjen i nord. En kompassnål legger seg langs dem: flat nær den magnetiske ekvator, bratt nedover nær polene.'),
  m:T2('Steep dip = weak compass. Near the magnetic poles the needle wants to point into the ground and is useless.','Bratt inklinasjon = svakt kompass. Nær de magnetiske polene vil nålen peke ned i bakken og er ubrukelig.'),
  dd:T2('The angle the field makes with the horizontal is the dip (inclination); tan dip ≈ 2 × tan(magnetic latitude). Only the horizontal part, H, turns the compass, so the steeper the dip the weaker H. The magnetic pole where the dip is 90° (about 86°N 139°E in 2025) moves some 35 km a year, which is why charts give the year of the variation.','Vinkelen feltet danner med horisontalen er inklinasjonen; tan inkl. ≈ 2 × tan(magnetisk bredde). Bare den vannrette delen, H, dreier kompasset, så jo brattere inklinasjon, jo svakere H. Den magnetiske polen der inklinasjonen er 90° (omtrent 86°N 139°Ø i 2025) flytter seg rundt 35 km i året, og derfor oppgir kartene årstallet for misvisningen.'),
  set(){ S.place='ENGM'; S.pick=null; S.show.iso=false; fieldG.visible=true; const d=dipAt(AD.ENGM); gp('a',L(T2(`Dip at Oslo ≈ ${nf(d,0)}°`,`Inklinasjon i Oslo ≈ ${nf(d,0)}°`)),'p-mp',AD.ENGM.lat-6,AD.ENGM.lon); face(15,-40,6.2); }},
 {k:'var',t:T2('Variation: true to magnetic','Misvisning: rettvisende til magnetisk'),
  d:T2('The magnetic pole is not at the geographic pole, so magnetic north (green) points a little off true north (white). That angle is the variation. It changes from place to place: the coloured lines join places with the same variation (isogonals); along the green agonic line it is zero.','Den magnetiske polen ligger ikke på den geografiske, så magnetisk nord (grønn) peker litt ved siden av rettvisende nord (hvit). Den vinkelen er misvisningen. Den endrer seg fra sted til sted: de fargede linjene binder sammen steder med lik misvisning (isogoner); langs den grønne agoniske linjen er den null.'),
  m:T2('Variation EAST, magnetic LEAST. Variation WEST, magnetic BEST.','Misvisning ØST, magnetisk MINST. Misvisning VEST, magnetisk STØRST.'),
  dd:T2('In Norway the variation today is east (Oslo about 5°E, Tromsø 11°E, Svalbard over 15°E), so magnetic figures are smaller than true ones. Over the North Atlantic it is west, so they are larger. Variation drifts with the years; on a chart it is given for a year with the annual change.','I Norge er misvisningen i dag østlig (Oslo omtrent 5°Ø, Tromsø 11°Ø, Svalbard over 15°Ø), så magnetiske tall er mindre enn rettvisende. Over Nord-Atlanteren er den vestlig, så de blir større. Misvisningen endrer seg med årene; på kartet oppgis den for et år med årlig endring.'),
  set(){ G.focus=['mn'];  S.place='ENTC'; S.pick=null; S.show.iso=true; S.trk=90; face(52,5,4.4); }},
 {k:'tvm',t:T2('From true to compass, in one chain','Fra rettvisende til kompass, i én kjede'),
  d:T2('Change the true track with the slider and read the magnetic track. Variation turns true into magnetic; deviation, the aircraft’s own error, turns magnetic into compass.','Endre rettvisende kurs med glidebryteren og les av magnetisk kurs. Misvisning gjør rettvisende om til magnetisk; deviasjon, flyets egen feil, gjør magnetisk om til kompass.'),
  m:T2('True Virgins Make Dull Companions: True ± Variation = Magnetic ± Deviation = Compass. East is least, west is best, at every step.','T-V-M-D-C: Rettvisende ± Variasjon = Magnetisk ± Deviasjon = Kompass. Øst er minst, vest er best, i hvert ledd.'),
  dd:T2('Worked example at Tromsø: TT 090°, variation 11°E → MT 079°. Deviation card says +2° on east headings (2°W): compass 081°. Going the other way (C → T) reverse the signs: Compass to True, east add.','Regneeksempel i Tromsø: TT 090°, misvisning 11°Ø → MT 079°. Deviasjonskortet sier +2° på østlige kurser (2°V): kompass 081°. Motsatt vei (K → R) snur du fortegnene: fra kompass til rettvisende legger du til øst.'),
  set(){ G.focus=['tk'];  S.place='ENTC'; S.pick=null; S.show.iso=true; S.trk=90; face(58,19,3.6); }},
 {k:'dev',t:T2('Deviation: magnetic to compass','Deviasjon: magnetisk til kompass'),
  d:T2('The aircraft is a magnet too: steel, motors and wiring pull on the compass. That error, between magnetic north (green) and where the compass says north is (red), is the deviation. It changes with the heading, so it is listed on the deviation card beside the compass.','Flyet er også en magnet: stål, motorer og ledninger drar i kompasset. Den feilen, mellom magnetisk nord (grønn) og der kompasset sier nord er (rød), er deviasjonen. Den endrer seg med kursen, så den står på deviasjonskortet ved siden av kompasset.'),
  m:T2('Going back from the compass: Can Dead Men Vote Twice (C-D-M-V-T): at every step ADD EAST, subtract west.','Tilbake fra kompasset: K-D-M-V-R: i hvert ledd LEGG TIL ØST, trekk fra vest.'),
  dd:T2('Here: heading 090°C, deviation 3°E → 093°M, variation 5°E → 098°T. A compass swing on the ground measures the deviation on each heading and the engineer adjusts it; what is left goes on the card. Keep phones and headsets away from the standby compass.','Her: kurs 090°K, deviasjon 3°Ø → 093°M, misvisning 5°Ø → 098°R. En kompassjustering på bakken måler deviasjonen på hver kurs, og teknikeren justerer den; det som er igjen, står på kortet. Hold telefoner og headset unna reservekompasset.'),
  set(){ G.hideMag=true; const p={lat:60.0,lon:11.1}; G.ac={lat:p.lat,lon:p.lon,hdg:90,sz:30}; rose(0,p,.032);
    vec(1,p,0,140,'#E9EEF3',0); vec(2,p,5,140,'#58E39A',0); vec(3,p,8,140,'#FF6B6B',0);
    const e=(b)=>dest(p,b,140/RNM*1.06); gp('t',L(T2('True N','Rettv. N')),'p-tn',e(-6).lat,e(-6).lon); gp('m',L(T2('Magnetic N · var 5°E','Magnetisk N · misv. 5°Ø')),'p-mn',e(28).lat,e(28).lon,1.004); gp('c',L(T2('Compass N · dev 3°E','Kompass N · dev. 3°Ø')),'p-hi',dest(p,14,90/RNM).lat,dest(p,14,90/RNM).lon);
    gp('h','090°C','p-trk',dest(p,90,95/RNM).lat,dest(p,90,95/RNM).lon); G.focus=['g_c']; face(60.55,11.3,1.17); }},
 {k:'cerr',t:T2('Turning and acceleration errors','Svinge- og akselerasjonsfeil'),
  d:T2('The field does not run flat: at Oslo it dives into the ground at about 74° (green needle). To stay level the magnet hangs with its weight off the pivot, so when the aircraft turns or speeds up, inertia swings the card and the compass reads wrong until things settle.','Feltet ligger ikke flatt: i Oslo dykker det ned i bakken med omtrent 74° (grønn nål). For å holde seg vannrett henger magneten med tyngden utenfor opphenget, så når flyet svinger eller øker farten, svinger treghet kortet, og kompasset viser feil til alt har roet seg.'),
  m:T2('ANDS: Accelerate → North, Decelerate → South (on east/west headings). UNOS: Undershoot North, Overshoot South (when you turn onto them). Northern hemisphere; reversed in the south.','ANDS: Akselerer → Nord, Deselerer → Sør (på øst/vest-kurser). UNOS: Stopp FØR nord, stopp ETTER sør (når du svinger mot dem). Nordlige halvkule; motsatt i sør.'),
  dd:T2('Acceleration errors are largest on east and west headings and zero on north and south; turning errors are largest when turning through north and south and zero through east and west. Both grow with the dip, so they are worst near the magnetic poles and vanish at the magnetic equator. Read the compass only in steady, level, unaccelerated flight.','Akselerasjonsfeil er størst på øst- og vestkurser og null på nord og sør; svingefeil er størst når du svinger gjennom nord og sør og null gjennom øst og vest. Begge vokser med inklinasjonen, så de er verst nær de magnetiske polene og forsvinner ved den magnetiske ekvator. Les av kompasset bare i stabil, vannrett flyging uten akselerasjon.'),
  set(){ G.hideMag=true; const p={lat:60.0,lon:11.1}; G.ac={lat:p.lat,lon:p.lon,hdg:90,sz:30}; const dip=dipAt(p), P=new THREE.Vector3(...V3(p.lat,p.lon)).normalize();
    const north=new THREE.Vector3(...V3(p.lat+1,p.lon)).sub(new THREE.Vector3(...V3(p.lat,p.lon))); north.sub(P.clone().multiplyScalar(north.dot(P))).normalize();
    const dir=north.clone().multiplyScalar(Math.cos(dip*D2R)).add(P.clone().multiplyScalar(-Math.sin(dip*D2R)));
    const top=P.clone().multiplyScalar(1.0).addScaledVector(dir,-.028), bot=P.clone().multiplyScalar(1.0).addScaledVector(dir,.028);
    { const nd=new THREE.Mesh(new THREE.CylinderGeometry(.00035,.00035,.058,8),new THREE.MeshBasicMaterial({color:0x58E39A,depthTest:false,transparent:true}));
      nd.position.copy(P); nd.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir); nd.renderOrder=31; cLines.add(nd);
      const tip=new THREE.Mesh(new THREE.ConeGeometry(.0011,.0035,12),nd.material); tip.position.copy(P.clone().addScaledVector(dir,.031)); tip.quaternion.copy(nd.quaternion); tip.renderOrder=31; cLines.add(tip); }
    lineLL([P.clone(),P.clone().addScaledVector(north,.035)],0xE9EEF3);
    vec(0,p,90,70,'#FFFFFF',1); vec(1,dest(p,90,72/RNM),20,45,'#F2B84B',1);
    gp('d',L(T2(`dip ≈ ${nf(dip,0)}°: the needle points into the ground`,`inklinasjon ≈ ${nf(dip,0)}°: nålen peker ned i bakken`)),'p-mp',59.6,11.6,1.0);
    gp('a',L(T2('accelerate on 090°','akselerer på 090°')),'p-trk',dest(p,90,40/RNM).lat-.15,dest(p,90,40/RNM).lon);
    gp('n',L(T2('compass swings towards NORTH (ANDS)','kompasset svinger mot NORD (ANDS)')),'p-hi',dest(p,72,95/RNM).lat,dest(p,72,95/RNM).lon-.9); G.focus=['g_n','g_d']; face(59.85,12.0,1.11); }},
 {k:'poles',t:T2('Near the magnetic pole','Nær den magnetiske polen'),
  d:T2('Turn the globe to the top. All isogonals meet at the magnetic pole and at the geographic pole, so the variation changes very fast with position, and the compass has almost no horizontal pull. On polar routes pilots fly true tracks or grid.','Snu kloden mot toppen. Alle isogonene møtes ved den magnetiske polen og ved den geografiske, så misvisningen endrer seg svært raskt med posisjonen, og kompasset har nesten ingen vannrett kraft. På polarruter flyr pilotene rettvisende eller gitter.'),
  m:T2('Isogonals crowd = variation changes fast = trust the compass less.','Isogoner tett = misvisningen endrer seg fort = stol mindre på kompasset.'),
  dd:T2('Grid navigation uses a polar stereographic chart with a grid laid parallel to one meridian; grid north does not change along the route. Grid variation (grivation) = variation + convergency and is printed as isogrivs.','Gitternavigasjon bruker et polarstereografisk kart med et rutenett parallelt med én meridian; gitternord endrer seg ikke langs ruten. Gittermisvisning (grivasjon) = misvisning + konvergens og trykkes som isogriver.'),
  set(){ G.focus=['mpn'];  S.place='ENSB'; S.pick=null; S.show.iso=true; S.show.poles=true; face(80,60,3.8); }}],
sun:[
 {k:'arc',t:T2('Arc and time','Bue og tid'),
  d:T2('The Earth turns 360° in 24 hours: 15° every hour. Each blue line is one hour of turning away from Oslo’s meridian (gold). Press Run time and watch the light sweep across them.','Jorden dreier 360° på 24 timer: 15° i timen. Hver blå linje er én times dreining fra Oslos meridian (gull). Trykk Kjør tiden og se lyset feie over dem.'),
  m:T2('15° = 1 h · 1° = 4 min · 15′ = 1 min · 1′ = 4 s.','15° = 1 t · 1° = 4 min · 15′ = 1 min · 1′ = 4 s.'),
  dd:T2('Turning arc into time: divide degrees by 15 for hours, multiply what is left by 4 for minutes. 011°06′E = 44 min 24 s ahead of Greenwich. Places further east see the Sun earlier.','Fra bue til tid: del grader på 15 for timer, gang resten med 4 for minutter. 011°06′Ø = 44 min 24 s foran Greenwich. Steder lenger øst ser sola tidligere.'),
  set(){ S.place='ENGM'; S.pick=null; G.hours=true; S.show.twi=false; S.utc=11*60; S.doy=80; face(30,11,4.3); }},
 {k:'lmt',t:T2('UTC and local mean time','UTC og lokal middeltid'),
  d:T2('Local mean time follows the (mean) Sun at your own meridian: 1200 LMT is when it crosses it. UTC is the local mean time at Greenwich (yellow). The time between them is just your longitude turned into time.','Lokal middeltid følger (middel)sola over din egen meridian: kl. 1200 LMT er når den krysser den. UTC er lokal middeltid i Greenwich (gul). Tiden mellom dem er bare lengden din regnet om til tid.'),
  m:T2('LMT = UTC + longitude EAST (− WEST). Longitude east, Greenwich least; longitude west, Greenwich best.','LMT = UTC + lengde ØST (− VEST). Lengde øst, Greenwich minst; lengde vest, Greenwich størst.'),
  dd:T2('Clocks use standard time for a whole zone (Norway UTC+1, summer UTC+2), not LMT. Sunrise and sunset tables are often given in LMT: add the arc-to-time for your longitude to get UTC. Aviation always works in UTC.','Klokkene bruker standardtid for en hel sone (Norge UTC+1, sommertid UTC+2), ikke LMT. Soloppgangstabeller oppgis ofte i LMT: legg til bue-til-tid for lengden din for å få UTC. Luftfarten bruker alltid UTC.'),
  set(){ S.place='ENGM'; S.pick=null; hiMer(0,0,'#FFD36B'); hiMer(1,AD.ENGM.lon,'#F06BB4'); gp('a','UTC · 000°','p-hy',38,0); gp('b','LMT · 011°E','p-hi',44,AD.ENGM.lon); S.utc=12*60; S.doy=80; face(40,6,3.6); }},
 {k:'dateline',t:T2('The date line','Datolinjen'),
  d:T2('Fly eastbound round the world and you put your watch forward an hour every 15°. After 360° you would be a whole day ahead, so the date changes at the date line, near 180°.','Fly østover jorden rundt, og du stiller klokka en time frem for hver 15°. Etter 360° ville du vært et helt døgn foran, så datoen skifter ved datolinjen, nær 180°.'),
  m:T2('Crossing WESTBOUND: date +1. Crossing EASTBOUND: date −1.','Krysser du VESTOVER: dato +1. Krysser du ØSTOVER: dato −1.'),
  dd:T2('The line bends round island groups so a country keeps one date. LMT at 180°E and 180°W is the same clock time on two different dates.','Linjen bøyer seg rundt øygrupper slik at et land har én dato. LMT på 180°Ø og 180°V er samme klokkeslett på to forskjellige datoer.'),
  set(){ hiMer(0,180,'#F06BB4'); gp('a',L(T2('Date line ≈ 180°','Datolinjen ≈ 180°')),'p-hi',20,180); gp('b',L(T2('westbound: +1 day','vestover: +1 dag')),'p-hy',-18,158); gp('c',L(T2('eastbound: −1 day','østover: −1 dag')),'p-hy',-2,-158); face(15,180,4.3); }},
 {k:'season',t:T2('Seasons and the length of the day','Årstider og dagens lengde'),
  d:T2('The spin axis is tilted 23.4°. Through the year the Sun’s declination, the latitude where it is overhead (gold dashes), swings from 23.4°N in June to 23.4°S in December. Here it is midsummer: everything north of the Arctic Circle (pink) has daylight all 24 hours.','Jordaksen heller 23,4°. Gjennom året svinger solas deklinasjon, breddegraden der den står i senit (gull stiplet), fra 23,4°N i juni til 23,4°S i desember. Her er det midtsommer: alt nord for polarsirkelen (rosa) har dagslys hele døgnet.'),
  m:T2('23.4° + 66.6° = 90°: the Arctic Circle is where the tilt lets the Sun stay up all day. Equinox (March, September): day = night everywhere.','23,4° + 66,6° = 90°: polarsirkelen er der helningen lar sola stå oppe hele døgnet. Jevndøgn (mars, september): dag = natt overalt.'),
  dd:T2('Slide the date to December and the picture flips: Tromsø has polar night. Day length depends on latitude and declination only; that is why the sunrise card changes so much between Oslo and Tromsø.','Flytt datoen til desember, og bildet snur: Tromsø har mørketid. Dagens lengde avhenger bare av bredde og deklinasjon; derfor endrer soloppgangskortet seg så mye mellom Oslo og Tromsø.'),
  set(){ S.place='ENTC'; S.pick=null; S.doy=172; S.utc=0; S.show.twi=true; S.show.ss=true; hiLat(66.56,'#F06BB4'); gp('a',L(T2('Arctic Circle 66.6°N','Polarsirkelen 66,6°N')),'p-hi',66.56,-40); face(45,10,4.5); }},
 {k:'twi',t:T2('Twilight','Skumring'),
  d:T2('After sunset the sky stays light for a while. The bands show how far the Sun is below the horizon: orange civil (0–6°), blue nautical (6–12°), violet astronomical (12–18°).','Etter solnedgang er himmelen lys en stund. Beltene viser hvor langt sola er under horisonten: oransje borgerlig (0–6°), blått nautisk (6–12°), fiolett astronomisk (12–18°).'),
  m:T2('6 – 12 – 18: Civil, Nautical, Astronomical. Night (EASA) = end of evening civil twilight to start of morning civil twilight.','6 – 12 – 18: Borgerlig, Nautisk, Astronomisk. Natt (EASA) = fra slutten av borgerlig kveldsskumring til starten av borgerlig morgenskumring.'),
  dd:T2('Twilight lasts longest at high latitudes, because the Sun sinks at a shallow angle; near the equator it drops almost straight down and twilight is short. In a Norwegian summer the Sun never gets 6° below the horizon at Oslo, so there is no night for VFR at all.','Skumringen varer lengst på høye bredder, fordi sola går ned i en slak vinkel; nær ekvator synker den nesten rett ned, og skumringen er kort. En norsk sommer kommer ikke sola 6° under horisonten i Oslo, så det blir ingen natt for VFR i det hele tatt.'),
  set(){ S.place='ENGM'; S.pick=null; S.doy=300; S.utc=16*60+20; S.show.twi=true; face(45,0,3.9); }}],
proj:[
 {k:'scale',t:T2('Scale, and the circles that show it','Målestokk, og sirklene som viser den'),
  d:T2('Every pink circle is exactly 500 km across on the Earth. A chart cannot keep them all the same size: watch them in each chart. Chart scale is chart distance against real distance: at 1:500 000, 1 cm on the chart is 5 km.','Hver rosa sirkel er nøyaktig 500 km på jorden. Et kart kan ikke holde dem like store: se på dem i hvert kart. Målestokk er avstand på kartet mot virkelig avstand: i 1:500 000 er 1 cm på kartet 5 km.'),
  m:T2('BIG number, SMALL scale: 1:1 000 000 shows more ground with less detail than 1:250 000.','STORT tall, LITEN målestokk: 1:1 000 000 viser mer terreng med mindre detaljer enn 1:250 000.'),
  dd:T2('Ground distance = chart distance × scale number. 7.3 cm on a 1:500 000 chart = 3 650 000 cm = 36.5 km = 19.7 NM. Scale factor on a projection = chart scale at a point ÷ nominal scale; the cards show it for each latitude.','Bakkeavstand = kartavstand × målestokktall. 7,3 cm på et 1:500 000-kart = 3 650 000 cm = 36,5 km = 19,7 NM. Målestokkfaktoren på en projeksjon = målestokken i et punkt ÷ nominell målestokk; kortene viser den for hver bredde.'),
  set(){ S.show.tis=true; S.a='ENGM'; S.b='KJFK'; if(S.flatOn) unroll(false); face(45,-20,4.3); }},
 {k:'props',t:T2('What a chart keeps and what it loses','Hva et kart beholder og mister'),
  d:T2('Press Unroll: the curved surface has to stretch to lie flat. Aviation charts are conformal: angles are right everywhere and small shapes keep their shape (the circles stay circles), but the scale changes across the chart.','Trykk Rull ut: den krumme overflaten må strekkes for å bli flat. Flykart er konforme: vinkler er riktige overalt, og små former beholder formen (sirklene forblir sirkler), men målestokken endrer seg over kartet.'),
  m:T2('CONFORMAL = COrrect angles: you can measure a track with a protractor anywhere on the chart.','KONFORM = riktige vinkler: du kan måle en kurs med gradskive hvor som helst på kartet.'),
  dd:T2('No chart can be both conformal and equal-area; aviation picks conformal because a pilot measures directions. Each projection then decides which line comes out straight: Mercator the rhumb line, Lambert (almost) the great circle.','Ingen kart kan være både konformt og arealriktig; luftfarten velger konform fordi en pilot måler retninger. Hver projeksjon bestemmer så hvilken linje som blir rett: Mercator loksodromen, Lambert (nesten) storsirkelen.'),
  set(){ S.proj='merc'; S.show.tis=true; face(45,-20,4.3); setTimeout(()=>unroll(true),600); }},
 {k:'merc',t:T2('Mercator','Mercator'),
  d:T2('A cylinder touching the equator. Meridians come out parallel, so the rhumb line (amber) is a straight line and the great circle (white) bends towards the pole. The circles grow fast towards the poles: twice as big at 60°.','En sylinder som berører ekvator. Meridianene blir parallelle, så loksodromen (gul) blir en rett linje, og storsirkelen (hvit) bøyer seg mot polen. Sirklene vokser raskt mot polene: dobbelt så store på 60°.'),
  m:T2('Mercator: Meridians parallel → rhumb straight → scale × sec(lat). Great circles bend towards the POLE.','Mercator: meridianer parallelle → loksodrom rett → målestokk × sec(bredde). Storsirkler bøyer mot POLEN.'),
  dd:T2('sec 60° = 2, sec 70° ≈ 2.9, sec 80° ≈ 5.8, so Mercator is useless near the poles. Measure distance with the latitude scale beside the place you measure, never the scale at the bottom. Chart convergency is zero.','sec 60° = 2, sec 70° ≈ 2,9, sec 80° ≈ 5,8, så Mercator er ubrukelig nær polene. Mål avstand med breddeskalaen ved siden av stedet du måler, aldri skalaen nederst. Kartkonvergensen er null.'),
  set(){ S.proj='merc'; S.a='ENGM'; S.b='KJFK'; S.show.chartline=true; S.show.tis=true; if(S.flatOn) reproject(); else { face(45,-20,4.3); setTimeout(()=>unroll(true),600); } }},
 {k:'lambert',t:T2('Lambert conformal conic','Lambert konform kjegle'),
  d:T2('A cone cutting the globe along two standard parallels. Meridians meet at the apex, and a straight line (pink dashes) lies almost on the great circle. Between the standard parallels the scale is very nearly right.','En kjegle som skjærer kloden langs to standardparalleller. Meridianene møtes i toppunktet, og en rett linje (rosa stiplet) ligger nesten oppå storsirkelen. Mellom standardparallellene er målestokken nesten riktig.'),
  m:T2('Lambert: Line straight ≈ great circle. n = sin(parallel of origin). Chart convergency = Δlong × n.','Lambert: rett linje ≈ storsirkel. n = sin(opprinnelsesparallellen). Kartkonvergens = Δlengde × n.'),
  dd:T2('The parallel of origin lies about midway between the standard parallels; n is the constant of the cone. Chart convergency equals Earth convergency only at the parallel of origin. Most en-route and VFR charts in Europe (ICAO 1:500 000) are Lambert.','Opprinnelsesparallellen ligger omtrent midt mellom standardparallellene; n er kjeglekonstanten. Kartkonvergensen er lik jordkonvergensen bare på opprinnelsesparallellen. De fleste strekningskart og VFR-kart i Europa (ICAO 1:500 000) er Lambert.'),
  set(){ S.proj='lamb'; S.sp1=50; S.sp2=70; S.a='ENGM'; S.b='KJFK'; S.show.chartline=true; S.show.tis=true; if(S.flatOn) reproject(); else { face(50,-20,4.3); setTimeout(()=>unroll(true),600); } }},
 {k:'polar',t:T2('Polar stereographic and grid','Polarstereografisk og gitter'),
  d:T2('A flat plate touching the pole. Meridians are straight lines from the pole, and near the pole a straight line is almost a great circle, so it is the chart for polar routes. Here Bergen to Anchorage, right over the top.','En flat plate som berører polen. Meridianene er rette linjer ut fra polen, og nær polen er en rett linje nesten en storsirkel, så dette er kartet for polarruter. Her Bergen til Anchorage, rett over toppen.'),
  m:T2('Polar: n = 1, chart convergency = Δlong. Scale correct at the pole, ×1.07 at 60°.','Polar: n = 1, kartkonvergens = Δlengde. Målestokken er riktig på polen, ×1,07 på 60°.'),
  dd:T2('Near the pole true tracks change very fast, so pilots fly grid: a square grid printed parallel to one meridian. Grid north stays the same along the whole route. Grid track = true track ± convergency to the grid meridian.','Nær polen endrer rettvisende kurser seg svært raskt, så pilotene flyr gitter: et kvadratisk rutenett trykket parallelt med én meridian. Gitternord er det samme langs hele ruten. Gitterkurs = rettvisende kurs ± konvergens til gittermeridianen.'),
  set(){ S.proj='polar'; S.a='ENBR'; S.b='PANC'; S.show.chartline=true; S.show.tis=true; if(S.flatOn) reproject(); else { face(85,-60,4.3); setTimeout(()=>unroll(true),600); } }},
 {k:'plot',t:T2('Plotting a bearing','Å plotte en peiling'),
  d:T2('Radio bearings travel along great circles. On a Lambert chart the great circle is already (nearly) straight, so draw it straight, measured from the meridian where it was taken. On Mercator the straight line is the rhumb line, so first correct the bearing by the conversion angle.','Radiopeilinger går langs storsirkler. På et Lambert-kart er storsirkelen allerede (nesten) rett, så tegn den rett, målt fra meridianen der den ble tatt. På Mercator er den rette linjen loksodromen, så korriger først peilingen med konverteringsvinkelen.'),
  m:T2('Lambert: measure at the right MERIDIAN (use convergency to move it). Mercator: add or subtract the CONVERSION ANGLE (½ convergency), always towards the equator.','Lambert: mål ved riktig MERIDIAN (bruk konvergens for å flytte den). Mercator: legg til eller trekk fra KONVERTERINGSVINKELEN (½ konvergens), alltid mot ekvator.'),
  dd:T2('An NDB bearing is measured at the aircraft; a VOR radial or QTE at the station. On Lambert, plot it from the meridian where it was measured, or move it to the other meridian with chart convergency. On Mercator the great-circle bearing lies on the polar side, so the rhumb line you draw is turned towards the equator by the conversion angle.','En NDB-peiling måles i flyet; en VOR-radial eller QTE ved stasjonen. På Lambert plotter du den fra meridianen der den ble målt, eller flytter den til den andre meridianen med kartkonvergensen. På Mercator ligger storsirkelpeilingen på polsiden, så loksodromen du tegner, dreies mot ekvator med konverteringsvinkelen.'),
  set(){ S.proj='lamb'; S.a='ENGM'; S.b='KJFK'; S.show.chartline=true; S.show.tis=false; if(S.flatOn) reproject(); else { face(50,-20,4.3); setTimeout(()=>unroll(true),600); } }}]};
const CARDMAP={shape:['route',0],latlon:['route',1],gc:['route',2],rhumb:['route',3],nm:['route',4],dep:['route',5],conv:['route',6],
  true:['mag',0],field:['mag',1],var:['mag',2],dev:['mag',4],cerr:['mag',5],poles:['mag',6],tri:['dr',0],comp:['dr',1],tsd:['dr',2],sixty:['dr',3],desc:['dr',4],pet:['dr',5],fix:['dr',6],arc:['sun',0],lmt:['sun',1],season:['sun',3],twi:['sun',4],
  scale:['proj',0],props:['proj',1],merc:['proj',2],lambert:['proj',3],polar:['proj',4],plot:['proj',5]};

/* --- helpers the steps use --- */
let hiK=0;
function hiLat(lat,c){ U.hiLat.value=lat; U.hiK.value=1; }
function hiMer(i,lon,c,w){ const o=[]; for(let k=0;k<=60;k++) o.push({lat:-88+k*176/60,lon}); setPts(rH[i],o); rH[i].visible=true; colH(i,c||'#FFFFFF',w||3.4); }
const P0=()=>({lat:60.3,lon:3.2});
function vec(i,p,trk,distNM,c,arrow){ const d=distNM/RNM, o=[]; for(let k=0;k<=24;k++) o.push(dest(p,trk,k/24*d)); const tip=o[o.length-1];
  if(arrow){ const back=wrap360(gcTrack(tip,p)), al=Math.min(d*.22,7/RNM); o.push(null,dest(tip,back+24,al),tip,dest(tip,back-24,al)); }
  setPts(rH[i],o); rH[i].visible=true; colH(i,c,3.6); return tip; }
function rose(i,p,r){ const o=circlePts(p,r,72); o.push(null); for(let b=0;b<360;b+=30){ o.push(dest(p,b,r*.82),dest(p,b,r),null); } setPts(rH[i],o); rH[i].visible=true; colH(i,'#C8D4E2',2); }
function hiAxis(){ lineLL([new THREE.Vector3(0,-1.45,0),new THREE.Vector3(0,1.45,0)],0x8FD3FF); gp('ax',L(T2('spin axis','jordakse')),'p-hy',89,0); }
function colH(i,c,w){ rH[i].material.uniforms.col.value.set(c); rH[i].userData.wpx=w||3.4; }
function arc(la1,lo1,la2,lo2,r,c){ const A=new THREE.Vector3(...V3(la1,lo1)),B=new THREE.Vector3(...V3(la2,lo2)),pts=[]; const w=A.angleTo(B), s=Math.sin(w)||1;
  for(let i=0;i<=30;i++){ const f=i/30; pts.push(A.clone().multiplyScalar(Math.sin((1-f)*w)/s).add(B.clone().multiplyScalar(Math.sin(f*w)/s)).multiplyScalar(r)); } lineLL(pts,c); }
function gp(k,html,cls,lat,lon,r){ G.pills.push({k,html,cls,lat,lon,r:r||1.004}); }
function xray(on){ U.xray.value=on?1:0; earthMat.depthWrite=!on; atm.visible=!on; }
function clearHi(){ rH.forEach(r=>{ r.visible=false; setPts(r,[]); }); rHrs.forEach(r=>r.visible=false); discGC.visible=discSC.visible=false; fieldG.visible=false; clearC(); xray(false);
  U.hiK.value=0; G.pills=[]; G.hours=false; G.hideRoute=false; G.hideMag=false; G.ac=null; G.focus=[]; rH.forEach(r=>{ r.material.uniforms.dash.value=0; }); if(S.show.flat){ S.show.flat=false; earthG.scale.set(1,1,1); atm.scale.set(1,1,1); } }
function hoursLines(){ G.pills=G.pills.filter(x=>!String(x.k).startsWith('hr')); const p=curPlace(); rHrs.forEach((r,i)=>{ const k=i-6, lon=wrap180(p.lon+k*15), o=[]; for(let j=0;j<=50;j++) o.push({lat:-80+j*160/50,lon}); setPts(r,o); r.visible=G.on&&G.hours&&S.view==='sun';
  if(r.visible) gp('hr'+k,k===0?(p.k||'LMT'):(k>0?'+':'−')+Math.abs(k)+' h','p-hrs',Math.max(-60,Math.min(60,p.lat-28)),lon); }); }

/* --- the panel --- */
const gBox=document.createElement('div'); gBox.className='ng-guide'; gBox.id='ngGuide'; el('ngStage').after(gBox);
const PTRACK=root.dataset.track||'';
function track(){ return (S.view==='route'&&PTRACK==='dr')?TR.dr:(TR[S.view]||[]); }
function gRender(){ const tr=track(); if(!tr.length){ gBox.hidden=true; gBox.innerHTML=''; return; } gBox.hidden=false;
  if(!G.on){ gBox.className='ng-guide g-inv'; gBox.innerHTML=`<div class="g-inv-t"><b>${esc(L(T2('Learn it step by step','Lær det steg for steg')))}</b><span>${esc(L(T2(`${tr.length} short steps on the globe, each with a memory aid: `,`${tr.length} korte steg på globusen, hvert med en huskeregel: `)))}${tr.map(x=>esc(L(x.t))).join(' · ')}</span></div><button type="button" class="btn pri sm" data-gs="1">▶ ${esc(L(T2('Start the guided tour','Start gjennomgangen')))}</button>`; return; }
  gBox.className='ng-guide'; const s=tr[G.i];
  gBox.innerHTML=`<div class="g-top"><span class="g-n">${esc(L(T2('Guided tour','Guidet gjennomgang')))} · ${G.i+1}/${tr.length}</span><span class="g-dots">${tr.map((x,i)=>`<button type="button" data-g="${i}" class="${i===G.i?'on':''}" aria-label="${esc(L(x.t))}"></button>`).join('')}</span><button type="button" class="g-x" data-gx="1" aria-label="${esc(L(T2('Close the tour','Lukk gjennomgangen')))}">×</button></div>
   <h3>${esc(L(s.t))}</h3><p>${L(s.d)}</p>${s.m?`<div class="g-m"><b>${esc(L(T2('Remember','Husk')))}</b>${L(s.m)}</div>`:''}${s.dd?`<details class="g-dd"><summary>${esc(L(T2('Deep dive','Fordypning')))}</summary><p>${L(s.dd)}</p></details>`:''}
   <div class="g-nav"><button type="button" class="btn sm" data-gp="1" ${G.i===0?'disabled':''}>← ${esc(L(T2('Previous','Forrige')))}</button><button type="button" class="btn pri sm" data-gn="1">${G.i===tr.length-1?esc(L(T2('Done','Ferdig'))):esc(L(T2('Next','Neste')))+' →'}</button></div>`;
  if(document.body.classList.contains('depth-deep')){ const d=gBox.querySelector('.g-dd'); if(d) d.open=true; } }
gBox.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.gs) gGo(0); else if(b.dataset.g!=null) gGo(+b.dataset.g); else if(b.dataset.gp) gGo(G.i-1); else if(b.dataset.gn){ if(G.i>=track().length-1) gClose(); else gGo(G.i+1); } else if(b.dataset.gx) gClose(); });
function gGo(i){ const tr=track(); if(!tr.length) return; G.on=true; G.i=Math.max(0,Math.min(tr.length-1,i)); clearHi(); S.fly=false;
  tr[G.i].set(); if(!G.focus.length&&G.pills.length) G.focus=['g_'+G.pills[0].k]; controls(); sync(); ui(); gRender(); dirty=true; kick(); }
function gClose(){ G.on=false; clearHi(); sync(); ui(); gRender(); }
document.addEventListener('labdepth',()=>gRender());
/* the Key concepts cards: a second way in, straight to the globe */
const PRIMARY=root.hasAttribute('data-lab-model');   /* on the four GNAV pages the globe is the main model */
let passKgo=false;
function toGlobe(k){ const mm=CARDMAP[k]; if(!mm) return false; const vw=mm[0]==='dr'?'route':mm[0]; if(mm[0]==='dr'&&PTRACK!=='dr') return false; if(mm[0]!=='dr'&&PTRACK==='dr') return false;
  if(S.view!==vw) setView(vw,true); gGo(mm[1]); root.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'}); return true; }
document.addEventListener('click',e=>{ if(!PRIMARY||passKgo) return; const b=e.target.closest('.kcgrid .kgo'); if(!b||b.classList.contains('kglobe')) return;
  const k=b.dataset&&b.dataset.k; if(k&&CARDMAP[k]&&toGlobe(k)){ e.preventDefault(); e.stopPropagation(); if(window.KCS&&KCS.spot) KCS.spot(b.closest('.kc'),root,'',null); } },true);
function cardLinks(){ document.querySelectorAll('.kcgrid .kc').forEach(c=>{ const b=c.querySelector('.kgo:not(.kglobe)'), k=b&&b.dataset?b.dataset.k:null, m=k&&CARDMAP[k];
  const ok=m&&((m[0]==='dr')===(PTRACK==='dr'));
  let a=c.querySelector('.kglobe'); if(!ok){ if(a) a.remove(); return; }
  if(!a){ a=document.createElement('button'); a.type='button'; a.className='kgo kglobe'; b.after(a);
    a.addEventListener('click',()=>{ if(PRIMARY){ passKgo=true; try{ b.click(); } finally{ passKgo=false; } } else toGlobe(k); }); }
  if(PRIMARY){ b.textContent=L(T2('Show it on the globe →','Vis på globusen →')); a.textContent=L(T2('Step-by-step model →','Steg-for-steg-modellen →')); }
  else a.textContent=L(T2('On the 3D globe →','På 3D-globusen →')); }); }

/* ---------------------------------------------------------------- views */
function setView(v,keepCam){ if(S.view==='proj'&&v!=='proj'&&S.flatOn){ S.flatOn=false; morph=morphT=0; U.morph.value=0; chartOff(); VIEW.tPanX=VIEW.tPanY=VIEW.panX=VIEW.panY=0; }
  S.view=v; root.dataset.view=v; S.fly=false; if(typeof clearHi==='function'&&G.on){ clearHi(); G.i=0; } controls();
  if(!keepCam){ if(v==='route'||v==='proj'){ const m=routeMid(); face(m.lat-(v==='proj'?0:6),m.lon,v==='proj'?4.3:routeDist()); }
    else { const p=curPlace(); face(p.lat-(v==='sun'?8:12),p.lon,4.3); } }
  sync(); ui(); if(typeof gRender==='function') gRender(); }

function txt(){ el('ngHint').textContent=L(t2('Drag to turn it','Dra for å snu'));
  el('ngZin').setAttribute('aria-label',L(t2('Zoom in','Zoom inn'))); el('ngZout').setAttribute('aria-label',L(t2('Zoom out','Zoom ut')));
  cv.setAttribute('aria-label',L(t2('3D navigation globe. Drag to turn it, + and − to zoom; on a chart, drag to move it.','3D-navigasjonsglobus. Dra for å snu den, + og − for å zoome; på et kart drar du for å flytte det.')));
  loadE.textContent=L(t2('Loading the Earth…','Laster jorden …'));
  [['ngH',t2('The navigation globe','Navigasjonsglobusen')],['ngCtlS',t2('Controls','Kontroller')],
   ['ngLead',t2('One live Earth for the whole of general navigation. <b>Great circles</b>: drag the ends of a route and fly it. <b>Magnetic variation</b>: the real field of 2025. <b>Sun and time</b>: the real Sun, twilight and sunrise for any day. <b>Charts</b>: watch the globe unroll into the charts you fly with.','Én levende jord for hele generell navigasjon. <b>Storsirkler</b>: dra i endene av en rute og fly den. <b>Misvisning</b>: det virkelige feltet i 2025. <b>Sol og tid</b>: den virkelige sola, skumring og soloppgang for hvilken som helst dag. <b>Kart</b>: se kloden rulles ut til kartene du flyr med.')]]
   .forEach(([id,o])=>{ const e=el(id); if(e) e.innerHTML=L(o); }); }
LAB.onLang(()=>{ txt(); controls(); ui(); if(typeof gRender==='function'){ gRender(); setTimeout(cardLinks,0); } dirty=true; kick(); });
txt();
const v0=S.view; S.view=''; setView(v0); setTimeout(cardLinks,0); document.addEventListener('labdepth',()=>setTimeout(cardLinks,0));
{ const m=routeMid(); if(v0==='route'||v0==='proj'){ VIEW.lat=VIEW.tLat; VIEW.lon=VIEW.tLon; VIEW.dist=VIEW.tDist; } else { VIEW.lat=VIEW.tLat; VIEW.lon=VIEW.tLon; VIEW.dist=VIEW.tDist; } }

LAB.reset(()=>{ const v=S.view; if(S.flatOn){ S.flatOn=false; morph=morphT=0; U.morph.value=0; chartOff(); }
  Object.assign(S,JSON.parse(JSON.stringify(S0))); S.view=v; earthG.scale.set(1,1,1); atm.scale.set(1,1,1); VIEW.tPanX=VIEW.tPanY=0; setView(v); },root);


window.GNAV3D={ look(lat,lon,d){ face(lat,lon,d); }, guide(i,v){ if(v&&v!==S.view) setView(v,true); gGo(i||0); }, show(v,o){ o=o||{}; if(o.a) S.a=o.a; if(o.b) S.b=o.b; if(o.place){ S.place=o.place; S.pick=null; } if(o.proj) S.proj=o.proj;
  if(o.doy) S.doy=o.doy; if(o.utc!=null) S.utc=o.utc; if(o.trk!=null) S.trk=o.trk; if(o.show) Object.assign(S.show,o.show);
  setView(v||S.view); if(o.unroll) setTimeout(()=>unroll(true),700); if(o.fly){ S.f=0; S.fly=true; sync(); tools(); }
  root.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'center'}); } };
})();
