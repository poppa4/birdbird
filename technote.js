/* NORDAP – technote.js: the "Technical Note" look for a lab page (body.tn), after the old NASA Facts sheets.
   White paper, a document masthead with a number and revision, serif reading text, bold sans headings, black rules,
   line drawings, and numbered figures with captions. The labs themselves are unchanged: each sits in the note as a figure.
   Page options on <body>: data-tn-no (document number), data-tn-area (area line). Figures: data-tn-fig="caption en|caption no". */
(function(){
'use strict';
if(window.TECHNOTE) return;
const L=o=>window.LAB?LAB.L(o):o.en;
const css=`
/* blend: the site's own type, colours and page; the technical-document cues on top */
body.tn{--tn-ink:var(--ink,#13202A);--tn-ink2:var(--ink-2,#4C5B66);--tn-nav:var(--accent,#1F5A8F)}
.tn-doc{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:baseline;font-family:var(--f-mono);font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--tn-ink2);margin:0 0 8px}
.tn-doc b{color:var(--tn-ink);font-weight:600}
.tn-rule{border-top:2px solid var(--tn-ink);margin:0 0 14px}
body.tn .lhead .eyebrow{display:none}
/* sections open with a ruled heading, like a report */
body.tn .atl-main>section.card>h2,body.tn .atl-main section.card>h2{border-top:2px solid var(--tn-ink);padding-top:14px}
body.tn .atl-main .card{box-shadow:none}
/* key concepts: numbered entries with framed line drawings */
body.tn .kcgrid>.kc svg,body.tn .kcgrid>.kc img{border:1px solid var(--rule,#C6D0D3);border-radius:3px;background:#fff}

/* figures: numbered, with a caption */
.tn-cap{font-family:var(--f-body)!important;font-size:13px!important;line-height:1.45!important;color:var(--tn-ink2)!important;margin:8px 0 0!important;max-width:none!important;padding-left:10px;border-left:2px solid var(--tn-ink)}
.tn-cap b{color:var(--tn-ink);font-weight:700}
@media (max-width:640px){ .tn-doc{font-size:10.5px;gap:2px 12px} }
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

function mast(){ const b=document.body, brand=document.querySelector('.lhead .brand'); if(!brand) return; let m=brand.querySelector('.tn-doc');
  if(!m){ m=document.createElement('div'); m.className='tn-doc'; const r=document.createElement('div'); r.className='tn-rule'; brand.prepend(r); brand.prepend(m); }
  m.innerHTML=`<b>NORDAP ${L({en:'Technical Note',no:'Teknisk notat'})}</b><span>${b.dataset.tnNo||'TN-081'}</span><span>EASA 081 · ${L({en:'Principles of Flight',no:'Prinsipper for flyging'})}</span><span>${L({en:'Rev. Dec 2026',no:'Rev. des. 2026'})}</span>`; }
let figs=[];
function captions(){ figs.forEach(f=>f.remove()); figs=[]; let n=0;
  document.querySelectorAll('[data-tn-fig]').forEach(el=>{ if(el.closest('[hidden]')) return; n++; const [en,no]=el.dataset.tnFig.split('|'); const p=document.createElement('p'); p.className='tn-cap';
    p.innerHTML=`<b>${L({en:'Figure',no:'Figur'})} ${n}.</b> ${L({en,no:no||en})}`; el.after(p); figs.push(p); }); }
function autotag(){
  const ac=document.querySelector('#course .ac'); if(ac&&!ac.dataset.tnFig) ac.dataset.tnFig='Step-by-step model, in the order of the EASA 081 syllabus: one principle per step. Change the values beside each step; coloured words in the text light up the same thing in the picture.|Steg-for-steg-modell, i rekkefølgen til EASA 081-pensumet: ett prinsipp per steg. Endre verdiene ved hvert steg; fargede ord i teksten lyser opp det samme i bildet.';
  document.querySelectorAll('[data-lab-model]').forEach(m=>{ const box=m.closest('.xapp')||m; if(box.dataset.tnFig||box.closest('.ac')) return; const sec=box.closest('section'), h=sec&&sec.querySelector('h2'), t=h?h.textContent.trim():'Model';
    box.dataset.tnFig=t+'. The free model: change any value and follow every effect.|'+t+'. Den frie modellen: endre hvilken som helst verdi og følg hver virkning.'; });
  const w=document.querySelector('#ground .wk-vp'); if(w&&!w.dataset.tnFig) w.dataset.tnFig='Wingtip vortices behind the generating aircraft, by RECAT-EU wake category: a discrete-vortex simulation of the roll-up, sinking, ground effect and crosswind. Typical values; not for separation planning.|Vingetippvirvler bak flyet som lager dem, etter RECAT-EU-vakekategori: en simulering med diskrete virvler av innrulling, synking, bakkeeffekt og sidevind. Typiske verdier; ikke for separasjonsplanlegging.'; }
function run(){ if(!document.body.classList.contains('tn')) return; mast(); autotag(); captions(); }
addEventListener('load',()=>setTimeout(run,1200));
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run); else run();
if(window.LAB&&LAB.onLang) LAB.onLang(run);
window.TECHNOTE={run};
})();
