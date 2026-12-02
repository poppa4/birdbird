/* NORDAP – mbmap.js: "The subject on one page" for massbalance.html.
   A map of the whole subject: on the left how heavy (the mass chain BEM → DOM → ZFM / OM → TOM → LM, with the taxi mass),
   on the right where the weight sits (mass × arm = moment → Σ ÷ Σ = CG → % MAC), joined at the bottom by the envelope,
   where the three masses that carry a CG check (ZFM, TOM, LM) become three points.
   ★ marks a mass with a structural limit. Every box shows the live number from the lab's current load; tap a box for one
   line on what it is and a link to the view of the lab that shows it. NORDAP's own drawing; the definitions are EASA 031. */
(function(){
'use strict';
const host=document.getElementById('mbMap'); if(!host||!window.MBC) return;
const M=MBC, A=M.A, L=o=>LAB.L(o), nf=(v,d)=>LAB.nf(v,d||0), T=(en,no)=>({en,no});
const t1=v=>nf(v/1000,1)+' t';
const CSS=`
.mbmap{margin:4px 0 22px}.mbmap h3{margin:0 0 4px}.mbmap .sub{margin:0 0 12px;color:var(--muted,#5b6875);font-size:14px;max-width:70ch}
.mbmap .fig{background:radial-gradient(130% 100% at 50% 0%,#1d2832 0%,#121a21 55%,#0c1217 100%);border-radius:14px;padding:10px 8px 6px;color:#EEF2F5}
.mbmap svg{display:block;width:100%;height:auto;font-family:"Public Sans",system-ui,sans-serif}
.mbmap svg .bx{cursor:pointer}.mbmap svg .bx rect{transition:stroke .15s,fill .15s}.mbmap svg .bx:hover rect,.mbmap svg .bx.on rect{stroke:#ffce40}
.mbmap svg .bx:focus{outline:none}.mbmap svg .bx:focus-visible rect{stroke:#ffce40;stroke-width:2.5}
.mbmap .info{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;margin:8px 4px 4px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.05);font-size:13.5px;line-height:1.45;min-height:44px}
.mbmap .info b{color:#ffce40}@media (max-width:620px){.mbmap .info{flex-direction:column}.mbmap .sv svg+svg{margin-top:8px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}}.mbmap .info button{flex:0 0 auto;font:600 12.5px "Public Sans",system-ui,sans-serif;padding:6px 11px;border-radius:8px;border:1px solid #3a4652;background:#1b232b;color:#e6edf2;cursor:pointer;white-space:nowrap}
.mbmap .info button:hover{border-color:#ffce40}
`;
if(!document.getElementById('mbmapcss')){ const s=document.createElement('style'); s.id='mbmapcss'; s.textContent=CSS; document.head.appendChild(s); }

/* the boxes: id, label, value(S), definition, the lab view that shows it, limit (★) */
const BOX={
 bem:{l:'BEM',v:S=>t1(A.BEM),n:T('Basic empty mass','Grunnleggende tommasse'),d:T('The aircraft itself: structure, engines, fixed equipment, unusable fuel and full oil.','Selve flyet: struktur, motorer, fast utstyr, ikke-brukbart drivstoff og full olje.'),v2:'mass'},
 dom:{l:'DOM',v:S=>t1(A.DOM),n:T('Dry operating mass','Tørr operativ masse'),d:T('Ready to fly but with no usable fuel and no traffic load: BEM plus crew, their bags, catering and water.','Klart til å fly, men uten brukbart drivstoff og trafikklast: BEM pluss besetning, bagasjen deres, catering og vann.'),v2:'mass'},
 om:{l:'OM',v:S=>t1(A.DOM+S.tof),n:T('Operating mass','Operativ masse'),d:T('DOM plus the take-off fuel. Add the traffic load and you have the take-off mass.','DOM pluss avgangsdrivstoffet. Legg til trafikklasten, så har du avgangsmassen.'),v2:'mass'},
 zfm:{l:'ZFM',v:S=>t1(M.masses(S).zfm),n:T('Zero fuel mass','Masse uten drivstoff'),d:T('DOM plus the traffic load. Limited by the MZFM: fuel in the wings relieves the wing root, load in the fuselage does not.','DOM pluss trafikklasten. Begrenset av MZFM: drivstoff i vingene avlaster vingeroten, last i flykroppen gjør ikke det.'),v2:'mass',lim:'MZFM',lv:A.MZFM},
 tom:{l:'TOM',v:S=>t1(M.masses(S).tom),n:T('Take-off mass','Avgangsmasse'),d:T('The mass at the start of the take-off run: ZFM plus take-off fuel (or OM plus traffic load). Limited by the MTOM, or less on a short runway or hot day.','Massen idet avgangsrullet starter: ZFM pluss avgangsdrivstoff (eller OM pluss trafikklast). Begrenset av MTOM, eller mindre på kort bane eller varm dag.'),v2:'mass',lim:'MTOM',lv:A.MTOM},
 taxi:{l:'Taxi',v:S=>t1(M.masses(S).ramp),n:T('Taxi (ramp) mass','Taksemasse'),d:T('TOM plus the fuel burnt on start-up and taxi. Limited by the MTM: the heaviest the aircraft may be on the ground.','TOM pluss drivstoffet som brukes til oppstart og taksing. Begrenset av MTM: det tyngste flyet kan være på bakken.'),v2:'mass',lim:'MTM',lv:A.MTM},
 lm:{l:'LM',v:S=>t1(M.masses(S).lm),n:T('Landing mass','Landingsmasse'),d:T('TOM minus the trip fuel. Limited by the MLM: the landing gear and structure must take the touchdown.','TOM minus turdrivstoffet. Begrenset av MLM: understellet og strukturen må tåle landingen.'),v2:'mass',lim:'MLM',lv:A.MLM},
 tl:{l:T('Traffic load','Trafikklast'),v:S=>t1(M.traffic(S)),n:T('Traffic load','Trafikklast'),d:T('What the flight is paid for: passengers, their bags and cargo.','Det flyet får betalt for: passasjerer, bagasjen deres og frakt.'),v2:'mass'},
 mass:{l:T('Mass','Masse'),v:()=>'kg',n:T('Mass of each load','Massen til hver last'),d:T('Every item on the load sheet: the aircraft, each cabin zone, each hold, the fuel.','Hver post på lastearket: flyet, hver kabinsone, hvert lasterom, drivstoffet.'),v2:'link'},
 arm:{l:T('Arm','Arm'),v:()=>'m',n:T('Arm','Arm'),d:T('The distance of a load from the datum, a fixed reference line ahead of the nose.','Avstanden fra lasten til datum, en fast referanselinje foran nesen.'),v2:'link'},
 mom:{l:T('Moment','Moment'),v:()=>'kg·m',n:T('Moment','Moment'),d:T('Mass × arm: how hard a load turns the aircraft about the datum. Moments simply add up.','Masse × arm: hvor hardt en last vrir flyet rundt datum. Momenter kan rett og slett legges sammen.'),v2:'link'},
 cg:{l:'CG',v:S=>nf(M.cg(S).to.arm,2)+' m',n:T('Centre of gravity','Tyngdepunkt'),d:T('Σ moments ÷ Σ masses: the one point where the loaded aircraft balances.','Σ momenter ÷ Σ masser: det ene punktet der det lastede flyet balanserer.'),v2:'link'},
 mac:{l:'% MAC',v:S=>nf(M.cg(S).to.pct,1)+' %',n:T('CG in % MAC','CG i % MAC'),d:T('The same CG measured along the mean aerodynamic chord: 0 % at its leading edge, 100 % at its trailing edge. Limits are given this way.','Den samme CG-en målt langs middelkorden: 0 % ved forkanten, 100 % ved bakkanten. Grensene oppgis slik.'),v2:'bal'},
 env:{l:T('CG envelope','CG-konvolutt'),v:S=>{ const R=M.cg(S), ok=M.inEnv(R.zf)&&M.inEnv(R.to)&&M.inEnv(R.ld); return L(ok?T('all inside','alle innenfor'):T('outside!','utenfor!')); },n:T('The CG envelope','CG-konvolutten'),d:T('Mass against CG. The zero fuel, take-off and landing points must all be inside: forward and aft limits on the sides, the mass limits on top.','Masse mot CG. Punktene uten drivstoff, ved avgang og ved landing må alle ligge innenfor: fremre og bakre grense på sidene, massegrensene på toppen.'),v2:'env'}
};

const W=980, H=614;
function svg(S){ const lab=k=>{ const b=BOX[k]; return typeof b.l==='string'?b.l:L(b.l); };
  const R=M.masses(S), over={zfm:R.over.zfm,tom:R.over.tom,lm:R.over.lm,taxi:R.over.ramp};
  const bx=(k,x,y,w,h,col)=>{ const b=BOX[k], bad=over[k], lim=b.lim?`<text x="${x+w-8}" y="${y+16}" text-anchor="end" font-size="14" fill="${bad?'#EC5A47':'#F0B440'}">★</text>`:'';
    return `<g class="bx" data-k="${k}" tabindex="0" role="button" aria-label="${lab(k)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${col||'rgba(127,203,232,.10)'}" stroke="${bad?'#EC5A47':'rgba(127,203,232,.55)'}" stroke-width="1.6"/>
      <text x="${x+w/2}" y="${y+h/2-2}" text-anchor="middle" font-size="16" font-weight="750" fill="#fff">${lab(k)}</text>
      <text x="${x+w/2}" y="${y+h/2+16}" text-anchor="middle" font-size="12.5" fill="${bad?'#FF8A78':'#9fd8ee'}" font-family="IBM Plex Mono,monospace">${b.v(S)}</text>${lim}</g>`; };
  const ar=(x1,y1,x2,y2,lab,lx,ly,anc,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'rgba(214,226,236,.55)'}" stroke-width="1.6" marker-end="url(#mbah)"/>${lab?`<text x="${lx}" y="${ly}" text-anchor="${anc||'start'}" font-size="12.5" fill="#c9d3dc">${lab}</text>`:''}`;
  const head=(x,y,t,s)=>`<text x="${x}" y="${y}" font-size="13" font-weight="800" letter-spacing=".08em" fill="#7FCBE8">${t}</text><text x="${x}" y="${y+18}" font-size="12.5" fill="#8E99A4">${s}</text>`;
  const bw=104, bh=50;
  let o=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L(T('Map of mass and balance','Kart over masse og balanse'))}"><defs><marker id="mbah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="rgba(214,226,236,.75)"/></marker></defs>`;
  /* left: MASS — how heavy */
  o+=head(20,26,L(T('MASS · HOW HEAVY','MASSE · HVOR TUNGT')),L(T('add up, step by step','legg sammen, steg for steg')));
  const cx=290; // centre of the mass chain
  o+=bx('bem',cx-bw/2,52,bw,bh);
  o+=ar(cx,102,cx,140,'+ '+L(T('crew, catering, water','besetning, catering, vann')),cx+10,125);
  o+=bx('dom',cx-bw/2,142,bw,bh,'rgba(154,168,181,.16)');
  o+=ar(cx-30,192,cx-150,248,'+ '+L(T('take-off fuel','avgangsdrivstoff')),cx-100,214,'end');
  o+=ar(cx+30,192,cx+150,248,'+ '+L(T('traffic load','trafikklast')),cx+100,214);
  o+=bx('om',cx-150-bw/2,250,bw,bh);
  o+=bx('zfm',cx+150-bw/2,250,bw,bh);
  o+=bx('tl',cx-bw/2-6,250,bw+12,bh,'rgba(127,198,238,.07)');
  o+=ar(cx-150,300,cx-34,356,'+ '+L(T('traffic load','trafikklast')),cx-110,338,'end');
  o+=ar(cx+150,300,cx+34,356,'+ '+L(T('take-off fuel','avgangsdrivstoff')),cx+110,338);
  o+=bx('tom',cx-bw/2,358,bw,bh,'rgba(240,180,64,.12)');
  o+=ar(cx-bw/2,383,cx-190+bw/2+2,383,'+ '+L(T('taxi fuel','taksedrivstoff')),cx-bw/2-34,375,'middle');
  o+=bx('taxi',cx-190-bw/2,358,bw,bh);
  o+=ar(cx,408,cx,456,'− '+L(T('trip fuel (burnt)','turdrivstoff (brent)')),cx+10,437);
  o+=bx('lm',cx-bw/2,458,bw,bh);
  /* the allowed take-off mass: the three limits */
  const g=R.gov.k, gl=x=>x===g?'#ffce40':'#c9d3dc';
  o+=`<g font-size="12" fill="#c9d3dc"><text x="20" y="452" font-weight="700" fill="#F0B440">★ ${L(T('Allowed TOM = the lowest of','Tillatt TOM = den laveste av'))}</text>
    <text x="32" y="470" fill="${gl('tom')}">MTOM</text><text x="32" y="486" fill="${gl('zfm')}">MZFM + ${L(T('take-off fuel','avgangsdrivstoff'))}</text><text x="32" y="502" fill="${gl('lm')}">MLM + ${L(T('trip fuel','turdrivstoff'))}</text>
    <text x="32" y="522" fill="#ffce40">→ ${t1(R.allowedTom)} ${L(T('today','i dag'))} (${{zfm:'MZFM',tom:'MTOM',lm:'MLM'}[g]})</text></g>`;
  /* right: BALANCE — where the weight sits */
  const rx=700;
  o+=head(rx-150,26,L(T('BALANCE · WHERE IT SITS','BALANSE · HVOR DET LIGGER')),L(T('multiply, add, divide','gang, legg sammen, del')));
  o+=bx('mass',rx-150,64,bw-14,bh); o+=`<text x="${rx-41}" y="96" text-anchor="middle" font-size="20" fill="#c9d3dc">×</text>`; o+=bx('arm',rx-30,64,bw-14,bh);
  o+=ar(rx+15,114,rx+15,148,'= '+L(T('for every load','for hver last')),rx+25,136);
  o+=bx('mom',rx+15-bw/2,150,bw,bh);
  o+=ar(rx+15,200,rx+15,240,'Σ '+L(T('moments','momenter'))+' ÷ Σ '+L(T('masses','masser')),rx+25,226);
  o+=bx('cg',rx+15-bw/2,242,bw,bh,'rgba(113,204,147,.12)');
  o+=ar(rx+15,292,rx+15,330,L(T('measured along the MAC','målt langs MAC')),rx+25,316);
  o+=bx('mac',rx+15-bw/2,332,bw,bh,'rgba(113,204,147,.12)');
  /* bottom: the envelope joins the two sides */
  const ey=520, ew=300, ex=rx+15-ew/2;
  o+=ar(rx+15,382,rx+15,ey-2,'',0,0,'','rgba(113,204,147,.7)');
  o+=bx('env',ex,ey,ew,56,'rgba(113,204,147,.14)');
  const dl=(k,x,y)=>`<path d="M${x} ${y} C ${x+90} ${y+10}, ${ex-60} ${ey+28}, ${ex} ${ey+28}" fill="none" stroke="rgba(113,204,147,.55)" stroke-width="1.4" stroke-dasharray="4 4" marker-end="url(#mbah)"/>`;
  o+=dl('zfm',cx+150+bw/2,275)+dl('tom',cx+bw/2,393)+dl('lm',cx+bw/2,483);
  o+=`<text x="${ex+ew/2}" y="${ey+74}" text-anchor="middle" font-size="12" fill="#8EDDB0">${L(T('ZFM, TOM and LM each get a CG: three points','ZFM, TOM og LM får hver sin CG: tre punkter'))}</text>`;
  o+=`<text x="20" y="${H-10}" font-size="12" fill="#8E99A4">★ ${L(T('a mass with a structural limit (red when it is exceeded). Numbers: the lab’s current load.','en masse med en strukturell grense (rød når den overskrides). Tall: lastingen i laben nå.'))}</text>`;
  return o+'</svg>'; }

let S=Object.assign({},M.DEF), cur=null;
host.className='mbmap';
host.innerHTML=`<h3></h3><p class="sub"></p><div class="fig"><div class="sv"></div><div class="info" aria-live="polite"></div></div>`;
const sv=host.querySelector('.sv'), info=host.querySelector('.info');
function render(){ host.querySelector('h3').textContent=L(T('The subject on one page','Hele faget på én side'));
  host.querySelector('.sub').textContent=L(T('Mass and balance asks two questions: how heavy is the aircraft, and where does the weight sit? The left side answers the first, the right side the second, and the envelope at the bottom checks both at once. Tap a box.','Masse og balanse stiller to spørsmål: hvor tungt er flyet, og hvor ligger vekten? Venstre side svarer på det første, høyre side på det andre, og konvolutten nederst sjekker begge på én gang. Trykk på en boks.'));
  const full=svg(S); if(host.clientWidth<620){ // phones: the two halves one above the other
    sv.innerHTML=full.replace(`viewBox="0 0 ${W} ${H}"`,'viewBox="6 6 516 540"')+full.replace(`viewBox="0 0 ${W} ${H}"`,`viewBox="540 6 440 ${H-6}"`).replace(/id="mbah"/,'id="mbah2"').replace(/url\(#mbah\)/g,'url(#mbah2)'); }
  else sv.innerHTML=full; if(cur){ const g=sv.querySelector(`[data-k="${cur}"]`); if(g) g.classList.add('on'); } showInfo(); }
function showInfo(){ if(!cur){ info.innerHTML=`<span>${L(T('Tap any box to see what it is.','Trykk på en boks for å se hva den er.'))}</span>`; return; }
  const b=BOX[cur]; const lim=b.lim?` <b>★ ${b.lim} ${t1(b.lv)}</b>`:'';
  info.innerHTML=`<span><b>${L(b.n)}.</b> ${L(b.d)}${lim}</span><button type="button" data-go="${b.v2}">${L(T('See it in the lab','Se det i laben'))} →</button>`; }
sv.addEventListener('click',e=>{ const g=e.target.closest('.bx'); if(!g) return; cur=g.dataset.k; render(); });
sv.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.closest('.bx')){ e.preventDefault(); cur=e.target.closest('.bx').dataset.k; render(); const g=sv.querySelector(`[data-k="${cur}"]`); if(g) g.focus(); } });
info.addEventListener('click',e=>{ const b=e.target.closest('[data-go]'); if(b&&window.MBLAB) MBLAB.view(b.dataset.go); });
/* follow the lab's load */
new ResizeObserver(()=>{ const n=host.clientWidth<620; if(n!==render.n){ render.n=n; render(); } }).observe(host);
window.addEventListener('mb:upd',e=>{ S=Object.assign({},e.detail); clearTimeout(render.t); render.t=setTimeout(render,120); });
if(window.MBLAB&&MBLAB.S) S=Object.assign({},MBLAB.S);
LAB.onLang(render); render();
})();
