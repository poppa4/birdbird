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
  sunL:{value:new THREE.Vector3(1,0,0)},useSun:{value:0},twi:{value:0},grid:{value:1},iso:{value:0},flatK:{value:0},lonC:{value:0},hiLat:{value:-999},hiK:{value:0},hf:{value:U_HF}};
const earthMat=new THREE.ShaderMaterial({uniforms:U,extensions:{derivatives:true},
 vertexShader:`attribute vec3 posF; attribute float okF; uniform float morph; uniform vec3 nF;
  varying vec2 vUv; varying vec3 vG; varying float vOk; varying vec3 vWP; varying vec3 vWN;
  void main(){ vUv=uv; vG=normalize(position); vOk=okF; vec3 p=mix(position,posF,morph); vec4 w=modelMatrix*vec4(p,1.); vWP=w.xyz;
   vWN=normalize(mat3(modelMatrix)*normalize(mix(vG,nF,smoothstep(0.,.6,morph)))); gl_Position=projectionMatrix*viewMatrix*w; }`,
 fragmentShader:`uniform sampler2D dayT,nightT,maskT,magT; uniform vec3 sunL; uniform float useSun,twi,grid,iso,morph,flatK,hiLat,hiK,hf;
  varying vec2 vUv; varying vec3 vG; varying float vOk; varying vec3 vWP; varying vec3 vWN;
  vec3 toLin(vec3 c){ return pow(c,vec3(2.2)); }
  float lineAt(float v,float w){ float f=fwidth(v); return 1.-smoothstep(f*w*.5,f*w*.5+f*1.2,abs(v)); }
  float lineD(float d,float f,float w){ f=max(f,1e-5); return 1.-smoothstep(f*w*.5,f*w*.5+f*1.2,d); }
  void main(){ if(morph>.02&&vOk<.5) discard;
   float lat=asin(clamp(vG.y,-1.,1.))*57.29578; float lon=atan(-vG.z,vG.x)*57.29578;
   vec3 N=normalize(vWN), V=normalize(cameraPosition-vWP);
   vec3 dc=toLin(texture2D(dayT,vUv).rgb), nc=toLin(texture2D(nightT,vUv).rgb); float water=texture2D(maskT,vUv).r;
   float sd=dot(vG,sunL); float el=asin(clamp(sd,-1.,1.))*57.29578;
   /* lighting: the real Sun, or soft light from the viewer */
   float day=mix(1.,smoothstep(-.10,.16,sd),useSun);
   float lam=mix(.30+.85*max(dot(N,V),0.),.05+1.05*max(sd,0.),useSun);
   vec3 col=dc*lam*mix(1.,.92,flatK);
   vec3 night=nc*vec3(1.,.78,.5)*1.7+dc*.018; col=mix(night,col,day);
   float sp=pow(max(dot(N,V),0.),80.)*water*.10*(1.-flatK)*(1.-useSun);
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
   if(hiK>0.){ col=mix(col,vec3(.98,.42,.72),lineAt(lat-hiLat,2.6)*hiK); }
   if(iso>.5){ vec2 m=texture2D(magT,vec2(vUv.x+.5/180.,(lat+90.)/182.+.5/91.)).rg; m=hf>.5?m:m*2.-1.; float d=atan(m.x,m.y)*57.29578;
     float v=d/10.; float fw=fwidth(v); float ok=1.-smoothstep(1.2,2.5,fw);
     float ln=lineD(abs(v-floor(v+.5)),fw,1.4)*ok;
     float ag=lineD(abs(v),fw,3.)*ok;
     vec3 ic=d>0.?vec3(1.,.45,.35):vec3(.42,.68,1.);
     col=mix(col,col*.78+ic*.10*smoothstep(0.,40.,abs(d))*ok,1.);
     col=mix(col,ic,ln*.85); col=mix(col,vec3(.42,1.,.62),ag); }
   float fr=pow(1.-max(dot(N,V),0.),2.6)*(1.-flatK); col+=vec3(.22,.5,1.)*fr*.35;
   gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.); }`});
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
const ribMat=(color,opacity,dash)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
 uniforms:{morph:U.morph,w:{value:.006},col:{value:new THREE.Color(color)},op:{value:opacity==null?1:opacity},dash:{value:dash||0},prog:{value:2}},
 vertexShader:`attribute vec3 cS,oS,cF,oF; attribute float okF,len,side; uniform float morph,w; varying float vOk,vLen,vSide;
  void main(){ vOk=okF; vLen=len; vSide=side; vec3 p=mix(cS+oS*w,cF+oF*w,morph); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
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
  const lift=1+m.userData.lift, nv=(n-1)*6; const A={cS:new Float32Array(nv*3),oS:new Float32Array(nv*3),cF:new Float32Array(nv*3),oF:new Float32Array(nv*3),okF:new Float32Array(nv),len:new Float32Array(nv),side:new Float32Array(nv)};
  const S3=pts.map(p=>new THREE.Vector3(...V3(p.lat,p.lon,lift))), F3=pts.map(p=>flatOf(p.lat,p.lon));
  const nF=U.nF.value, t=new THREE.Vector3(), o=new THREE.Vector3(), of=new THREE.Vector3(); let len=0, k=0;
  const lim=FL.on?FL.jump:1e9;
  for(let i=0;i<n-1;i++){ const a=S3[i], b=S3[i+1]; t.subVectors(b,a); const sl=t.length(); if(sl>0) t.divideScalar(sl); o.crossVectors(t,a).normalize();
    const fa=F3[i], fb=F3[i+1]; let okS=1, ofn=of.set(0,0,0);
    if(fa&&fb){ const d=new THREE.Vector3().subVectors(fb,fa); if(d.length()>lim) okS=0; else { d.normalize(); ofn=of.crossVectors(d,nF).normalize(); } } else okS=0;
    const lift2=nF.clone().multiplyScalar(.003);
    const put=(P,side,fp,l)=>{ A.cS.set([P.x,P.y,P.z],k*3); A.oS.set([o.x*side,o.y*side,o.z*side],k*3);
      const q=fp?fp.clone().add(lift2):P; A.cF.set([q.x,q.y,q.z],k*3); A.oF.set([ofn.x*side,ofn.y*side,ofn.z*side],k*3); A.okF[k]=okS; A.len[k]=l; A.side[k]=side; k++; };
    const l0=len, l1=len+sl; put(a,1,fa,l0); put(a,-1,fa,l0); put(b,1,fb,l1); put(b,1,fb,l1); put(a,-1,fa,l0); put(b,-1,fb,l1); len=l1; }
  Object.keys(A).forEach(key=>g.setAttribute(key,new THREE.BufferAttribute(A[key],key==='okF'||key==='len'||key==='side'?1:3)));
  g.setAttribute('position',g.attributes.cS); g.setDrawRange(0,nv); m.userData.total=len; }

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
  rGC.visible=(v==='route'||fl)&&S.show.gc; rRH.visible=(v==='route'||fl)&&S.show.rh; rCL.visible=fl&&S.show.chartline&&!!CHART.line;
  [rMerA,rMerB,rTrA,rTrB].forEach(r=>r.visible=v==='route'&&S.show.conv);
  [rTN,rMN,rTrk].forEach(r=>r.visible=v==='mag'); rSS.visible=v==='sun'&&S.show.ss; rTis.forEach(r=>r.visible=fl&&S.show.tis);
  acG.visible=(v==='route'||fl)&&(S.fly||S.f>0);
  U.useSun.value=v==='sun'?1:0; U.twi.value=v==='sun'&&S.show.twi?1:0; U.iso.value=v==='mag'&&S.show.iso?1:0; U.grid.value=S.show.grid?1:0;
  if(v==='mag') buildMag();
  if(v==='route'||fl) routeLines(); if(v==='mag') magLines(); if(v==='sun'){ const s=sunLines(); U.sunL.value.set(...V3(s.lat,s.lon)); } if(fl) tisLines();
  rCL.visible=fl&&S.show.chartline&&!!CHART.line; dirty=true; kick(); }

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
  const k=95/Math.max(300,stage.clientHeight)*VIEW.dist/4; VIEW.vx=-dx*k; VIEW.vy=dy*k; VIEW.tLon+=VIEW.vx; VIEW.tLat=Math.max(-80,Math.min(80,VIEW.tLat+VIEW.vy)); dirty=true; kick(); });
const up=e=>{ ptrs.delete(e.pointerId); if(ptrs.size<2) pinch=0; if(!drag||drag.id!==e.pointerId) return; cv.classList.remove('drag');
  const wasHit=drag.hit; drag=null; if(wasHit){ ui(); return; } if(moved<6&&e.type==='pointerup') tap(e); };
cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{ if(!e.ctrlKey&&!stage.matches(':hover')) return; e.preventDefault(); zoomBy(Math.exp(e.deltaY*.0012)); },{passive:false});
cv.addEventListener('keydown',e=>{ const k=e.key, s=6; let h=1;
  if(morph>.5){ const p=.08*VIEW.dist/4; if(k==='ArrowLeft') VIEW.tPanX-=p; else if(k==='ArrowRight') VIEW.tPanX+=p; else if(k==='ArrowUp') VIEW.tPanY+=p; else if(k==='ArrowDown') VIEW.tPanY-=p; else h=0; }
  else if(k==='ArrowLeft') VIEW.tLon-=s; else if(k==='ArrowRight') VIEW.tLon+=s; else if(k==='ArrowUp') VIEW.tLat=Math.min(80,VIEW.tLat+s); else if(k==='ArrowDown') VIEW.tLat=Math.max(-80,VIEW.tLat-s); else h=0;
  if(k==='+'||k==='='){ zoomBy(.85); h=1; } else if(k==='-'){ zoomBy(1/.85); h=1; } if(h){ e.preventDefault(); dirty=true; kick(); } });
function zoomBy(f){ VIEW.tDist=Math.max(1.35,Math.min(morph>.5?14:9,VIEW.tDist*f)); dirty=true; kick(); }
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
  if(p._h!==html){ p.innerHTML=html; p._h=html; } p._used=true; return p; }
const tmpQ=new THREE.Quaternion();
function worldOf(lat,lon,r){ const s=new THREE.Vector3(...V3(lat,lon,r||1)); if(morph>0&&FL.on){ const f=flatOf(lat,lon); if(f) s.lerp(f,U.morph.value); else if(morph>.05) return null; } s.y*=earthG.scale.y; return s.applyQuaternion(earthG.quaternion); }
function visibleW(v){ if(morph>.5) return true; const c=camera.position; return v.dot(c)>1.0005; }
function place(p,v,dx,dy){ if(!v){ p.style.opacity='0'; return; } const s=v.clone().project(camera); if(s.z>1||!visibleW(v)){ p.style.opacity='0'; return; }
  const x=(s.x*.5+.5)*W, y=(-s.y*.5+.5)*H; p.style.opacity=(x<-40||x>W+40||y<-20||y>H+20)?'0':'1'; p.style.transform=`translate(${Math.round(x+(dx||0))}px,${Math.round(y+(dy||0))}px) translate(-50%,-50%)`; }
function labels(){ pills.forEach(p=>p._used=false); const v=S.view;
  if(v==='route'||v==='proj'){ const a=PA(), b=PB();
    place(pill('A','p-end',`<i></i>${esc(S.a[0]==='_'?a.n:S.a)} <small>${esc(S.a[0]==='_'?'':a.n)}</small>`),worldOf(a.lat,a.lon,1.004),0,-18);
    place(pill('B','p-end',`<i></i>${esc(S.b[0]==='_'?b.n:S.b)} <small>${esc(S.b[0]==='_'?'':b.n)}</small>`),worldOf(b.lat,b.lon,1.004),0,-18);
    const pr=PA()&&PB()&&gcDist(a,b)>.02;
    if(pr&&S.show.gc){ const m=gcAt(a,b,.42); place(pill('gc','p-gc',L(t2('Great circle','Storsirkel'))),worldOf(m.lat,m.lon,1.004),0,14); }
    if(pr&&S.show.rh){ const rp=rhumbPts(a,b,10)[6]; place(pill('rh','p-rh',L(t2('Rhumb line','Loksodrom'))),worldOf(rp.lat,rp.lon,1.004),0,14); }
    if(v==='proj'&&S.show.chartline&&CHART.line){ const m=CHART.line[Math.round(CHART.line.length*.25)]; place(pill('cl','p-cl',L(S.flatOn?t2('Straight line on this chart','Rett linje på dette kartet'):t2('The chart’s straight line, on the Earth','Kartets rette linje, på jorden'))),worldOf(m.lat,m.lon,1.004),0,-16); }
    if(v==='route'&&S.show.conv&&pr){ const ta=gcTrack(a,b), tb=wrap360(gcTrack(b,a)+180);
      const pa=dest(a,ta,.15), pb=dest(b,tb,.15); place(pill('ta','p-trk',fmtTrk(ta)+'T'),worldOf(pa.lat,pa.lon,1.004)); place(pill('tb','p-trk',fmtTrk(tb)+'T'),worldOf(pb.lat,pb.lon,1.004)); } }
  if(v==='mag'){ const p=curPlace(); place(pill('pl','p-end',`<i></i>${esc(p.k||'')} <small>${esc(p.n)}</small>`),worldOf(p.lat,p.lon,1.004),0,-18);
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
  pills.forEach(p=>{ if(!p._used) p.style.opacity='0'; }); }
const magV=p=>{ try{ return WMM.declination(p.lat,p.lon,0,WMM.decYear())||0; }catch(e){ return 0; } };

/* ---------------------------------------------------------------- loop */
let raf=0, last=0, vis=false, dirty=true, uiT=0;
LAB.visible(root,v=>{ vis=v; if(v){ dirty=true; kick(); } });
function kick(){ if(!raf&&vis) raf=requestAnimationFrame(frame); }
function frame(t){ raf=0; const dt=Math.min(.1,last?(t-last)/1000:.016); last=t; if(!vis){ last=0; return; } let more=false;
  if(!drag&&(Math.abs(VIEW.vx)>.01||Math.abs(VIEW.vy)>.01)&&!S.flatOn){ VIEW.tLon+=VIEW.vx; VIEW.tLat=Math.max(-80,Math.min(80,VIEW.tLat+VIEW.vy)); VIEW.vx*=.9; VIEW.vy*=.9; more=true; }
  const f=reduced()?1:1-Math.exp(-dt*7);
  VIEW.lat+=(VIEW.tLat-VIEW.lat)*f; VIEW.lon+=(VIEW.tLon-VIEW.lon)*f; VIEW.dist=Math.exp(Math.log(VIEW.dist)+(Math.log(VIEW.tDist)-Math.log(VIEW.dist))*f);
  VIEW.panX+=(VIEW.tPanX-VIEW.panX)*f; VIEW.panY+=(VIEW.tPanY-VIEW.panY)*f;
  if(Math.abs(VIEW.tLat-VIEW.lat)>.01||Math.abs(VIEW.tLon-VIEW.lon)>.01||Math.abs(VIEW.tDist/VIEW.dist-1)>1e-3||Math.abs(VIEW.tPanX-VIEW.panX)>1e-4||Math.abs(VIEW.tPanY-VIEW.panY)>1e-4) more=true;
  /* unroll */
  if(morph!==morphT){ const sp=reduced()?10:.55; morph+=Math.sign(morphT-morph)*Math.min(Math.abs(morphT-morph),dt*sp); if(morph===morphT&&morphCB){ const cb=morphCB; morphCB=null; cb(); } more=true; }
  const e=morph<.5?2*morph*morph:1-Math.pow(-2*morph+2,2)/2; U.morph.value=e; U.flatK.value=e;
  /* fly */
  if(S.fly){ const d=gcDist(PA(),PB())*RNM; S.f=Math.min(1,S.f+dt*Math.max(.06,Math.min(.25,900/d))); if(S.f>=1){ S.fly=false; tools(); } more=true; }
  if(S.view==='sun'&&S.speed>0&&!document.hidden){ S.utc+=dt*S.speed/60; if(S.utc>=1440){ S.utc-=1440; S.doy=S.doy%365+1; } if(utcSl) utcSl.set(Math.round(S.utc/5)*5); if(doySl) doySl.set(S.doy); sunTick(); more=true; }
  if(more||dirty){ const q=VIEW.qLock?qView(VIEW.qLock.lat,VIEW.qLock.lon):qView(VIEW.lat,VIEW.lon); earthG.quaternion.copy(q);
    const za=camera.aspect<1?Math.pow(camera.aspect,-.75):1; camera.position.set(VIEW.panX,VIEW.panY,VIEW.dist*za); camera.lookAt(VIEW.panX,VIEW.panY,0); camera.updateMatrixWorld();
    atm.visible=e<.35; atm.material.uniforms.k.value=1-e/.35; stars.material.opacity=.7*(1-e*.7);
    const wk=VIEW.dist*Math.tan(camera.fov*D2R/2)*2/Math.max(300,H); ribbons.forEach(r=>{ r.material.uniforms.w.value=r.userData.wpx*.5*wk; r.material.uniforms.dash.value=r.material.uniforms.dash.value&&(r===rCL?.024:.02)*VIEW.dist/4; });
    aircraft(wk); renderer.render(scene,camera); labels(); dirty=false; uiT+=dt; if(uiT>.2){ uiT=0; chip(); if(S.fly) cards(); } }
  if(more) kick(); else last=0; }
document.addEventListener('visibilitychange',()=>{ last=0; kick(); });
function aircraft(wk){ const on=(S.view==='route'||S.view==='proj')&&(S.fly||S.f>0); acG.visible=on; if(!on) return;
  const a=PA(), b=PB(), p=gcAt(a,b,S.f), q=gcAt(a,b,Math.min(1,S.f+.002)), p0=gcAt(a,b,Math.max(0,S.f-.002));
  const lp=new THREE.Vector3(...V3(p.lat,p.lon,1.006)), fl=FL.on?flatOf(p.lat,p.lon):null; if(fl&&morph>0) lp.lerp(fl.clone().add(U.nF.value.clone().multiplyScalar(.006)),U.morph.value);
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
function tools(){ let h='';
  if(S.view==='route'||S.view==='proj') h+=`<button type="button" data-t="fly" aria-pressed="${S.fly}">${S.fly?L(t2('❚❚ Pause','❚❚ Pause')):L(t2('▶ Fly it','▶ Fly den'))}</button>`;
  if(S.view==='proj') h+=`<button type="button" data-t="unroll" class="ng-un" aria-pressed="${S.flatOn}">${S.flatOn?L(t2('Roll it up','Rull den sammen')):L(t2('Unroll the chart','Rull ut kartet'))}</button>`;
  if(S.view==='sun') h+=`<button type="button" data-t="play" aria-pressed="${S.speed>0}">${S.speed>0?L(t2('❚❚ Pause','❚❚ Pause')):L(t2('▶ Run time','▶ Kjør tiden'))}</button><button type="button" data-t="now">${L(t2('Now','Nå'))}</button>`;
  toolsE.querySelectorAll('[data-t]').forEach(b=>b.remove()); toolsE.insertAdjacentHTML('afterbegin',h); }
toolsE.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b) return; const t=b.dataset.t;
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
  el('ngSee').innerHTML=L(s); }
function ui(){ tabs(); tools(); chip(); cards(); see(); }

/* ---------------------------------------------------------------- views */
function setView(v,keepCam){ if(S.view==='proj'&&v!=='proj'&&S.flatOn){ S.flatOn=false; morph=morphT=0; U.morph.value=0; chartOff(); VIEW.tPanX=VIEW.tPanY=VIEW.panX=VIEW.panY=0; }
  S.view=v; root.dataset.view=v; S.fly=false; controls();
  if(!keepCam){ if(v==='route'||v==='proj'){ const m=routeMid(); face(m.lat-(v==='proj'?0:6),m.lon,v==='proj'?4.3:routeDist()); }
    else { const p=curPlace(); face(p.lat-(v==='sun'?8:12),p.lon,4.3); } }
  sync(); ui(); }

function txt(){ el('ngHint').textContent=L(t2('Drag to turn it','Dra for å snu'));
  el('ngZin').setAttribute('aria-label',L(t2('Zoom in','Zoom inn'))); el('ngZout').setAttribute('aria-label',L(t2('Zoom out','Zoom ut')));
  cv.setAttribute('aria-label',L(t2('3D navigation globe. Drag to turn it, + and − to zoom; on a chart, drag to move it.','3D-navigasjonsglobus. Dra for å snu den, + og − for å zoome; på et kart drar du for å flytte det.')));
  loadE.textContent=L(t2('Loading the Earth…','Laster jorden …'));
  [['ngH',t2('The navigation globe','Navigasjonsglobusen')],['ngCtlS',t2('Controls','Kontroller')],
   ['ngLead',t2('One live Earth for the whole of general navigation. <b>Great circles</b>: drag the ends of a route and fly it. <b>Magnetic variation</b>: the real field of 2025. <b>Sun and time</b>: the real Sun, twilight and sunrise for any day. <b>Charts</b>: watch the globe unroll into the charts you fly with.','Én levende jord for hele generell navigasjon. <b>Storsirkler</b>: dra i endene av en rute og fly den. <b>Misvisning</b>: det virkelige feltet i 2025. <b>Sol og tid</b>: den virkelige sola, skumring og soloppgang for hvilken som helst dag. <b>Kart</b>: se kloden rulles ut til kartene du flyr med.')]]
   .forEach(([id,o])=>{ const e=el(id); if(e) e.innerHTML=L(o); }); }
LAB.onLang(()=>{ txt(); controls(); ui(); dirty=true; kick(); });
txt();
const v0=S.view; S.view=''; setView(v0);
{ const m=routeMid(); if(v0==='route'||v0==='proj'){ VIEW.lat=VIEW.tLat; VIEW.lon=VIEW.tLon; VIEW.dist=VIEW.tDist; } else { VIEW.lat=VIEW.tLat; VIEW.lon=VIEW.tLon; VIEW.dist=VIEW.tDist; } }

LAB.reset(()=>{ const v=S.view; if(S.flatOn){ S.flatOn=false; morph=morphT=0; U.morph.value=0; chartOff(); }
  Object.assign(S,JSON.parse(JSON.stringify(S0))); S.view=v; earthG.scale.set(1,1,1); atm.scale.set(1,1,1); VIEW.tPanX=VIEW.tPanY=0; setView(v); },root);

window.GNAV3D={ show(v,o){ o=o||{}; if(o.a) S.a=o.a; if(o.b) S.b=o.b; if(o.place){ S.place=o.place; S.pick=null; } if(o.proj) S.proj=o.proj;
  if(o.doy) S.doy=o.doy; if(o.utc!=null) S.utc=o.utc; if(o.trk!=null) S.trk=o.trk; if(o.show) Object.assign(S.show,o.show);
  setView(v||S.view); if(o.unroll) setTimeout(()=>unroll(true),700); if(o.fly){ S.f=0; S.fly=true; sync(); tools(); }
  root.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'center'}); } };
})();
