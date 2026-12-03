/* NORDAP – technote.js: the "Technical Note" look for a lab page (body.tn), after the old NASA Facts sheets.
   White paper, a document masthead with a number and revision, serif reading text, bold sans headings, black rules,
   line drawings, and numbered figures with captions. The labs themselves are unchanged: each sits in the note as a figure.
   Page options on <body>: data-tn-no (document number), data-tn-area (area line). Figures: data-tn-fig="caption en|caption no". */
(function(){
'use strict';
if(window.TECHNOTE) return;
const L=o=>window.LAB?LAB.L(o):o.en;
const css=`
body.tn{--tn-ink:#111;--tn-ink2:#333;--tn-rule:#111;--tn-paper:#FFFFFF;--tn-desk:#E9EAE6;--tn-serif:Georgia,"Times New Roman",Times,serif;--tn-sans:"Helvetica Neue",Helvetica,Arial,"Public Sans",sans-serif;background:var(--tn-desk)}
body.tn .atl-main{background:var(--tn-paper);box-shadow:0 1px 3px rgba(0,0,0,.12),0 8px 28px rgba(0,0,0,.08);padding:36px clamp(18px,4.5vw,64px) 48px;margin-top:14px;margin-bottom:28px}
body.tn .atl-main .card{background:transparent;border:0;box-shadow:none;border-radius:0;padding-left:0;padding-right:0}
body.tn .atl-main .card+.card{border-top:1px solid #BBB;margin-top:8px;padding-top:26px}
body.tn .atl-main h2{font-family:var(--tn-sans);font-weight:700;font-stretch:100%;letter-spacing:-.005em;color:var(--tn-ink);font-size:clamp(20px,2.2vw,25px)}
body.tn .atl-main h3{font-family:var(--tn-sans);font-weight:700;color:var(--tn-ink)}
body.tn .atl-main :is(.card>p,.card>ul>li,.kc p,.kladder,.cx-about p,.wk-notes p,.calm-g p){font-family:var(--tn-serif);color:var(--tn-ink2);font-size:16.5px;line-height:1.55}
body.tn .atl-main .kc h3{font-size:16.5px}
/* masthead */
.tn-mast{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 24px;align-items:end;margin:0 0 14px}
.tn-mast .tn-logo{font-family:var(--tn-sans);color:var(--tn-ink);line-height:.9}
.tn-mast .tn-logo b{font-weight:800;font-size:clamp(40px,6vw,64px);letter-spacing:-.02em}
.tn-mast .tn-logo span{font-weight:400;font-size:clamp(40px,6vw,64px);letter-spacing:-.01em;margin-left:.18em}
.tn-mast .tn-org{font-family:var(--tn-sans);font-size:13.5px;line-height:1.35;color:var(--tn-ink);margin-top:6px}
.tn-mast .tn-meta{font-family:var(--tn-sans);font-size:12.5px;line-height:1.45;color:var(--tn-ink);text-align:right}
.tn-mast .tn-meta b{display:block;font-family:var(--tn-serif);font-weight:400;font-size:13px}
.tn-rule{height:0;border-top:2px solid var(--tn-rule);margin:12px 0 16px}
body.tn .lhead h1{font-family:var(--tn-sans);font-weight:800;font-stretch:100%;letter-spacing:-.01em;color:var(--tn-ink);font-size:clamp(28px,3.6vw,40px);margin:0 0 10px}
body.tn .lhead .brand>p:not(.goal),body.tn .lhead .purp{font-family:var(--tn-serif);font-size:17.5px;line-height:1.55;color:var(--tn-ink2);max-width:78ch!important}
body.tn .lhead .eyebrow{display:none}
/* key concepts: numbered paragraphs with a framed drawing */
body.tn .kcgrid>.kc{background:transparent!important;border:0!important;box-shadow:none!important}
body.tn .kcgrid>.kc svg,body.tn .kcgrid>.kc img{border:1px solid #222;background:#fff;filter:none}
body.tn .kcgrid>.kc .kn{font-family:var(--tn-sans);color:var(--tn-ink)!important;background:none!important;border:0!important;font-weight:800}
body.tn .kcgrid>.kgrp{font-family:var(--tn-sans);color:var(--tn-ink);border-top:2px solid var(--tn-rule)!important;letter-spacing:.06em}
body.tn .kcgrid>.kgrp small{font-family:var(--tn-serif);font-style:italic;color:var(--tn-ink2);text-transform:none;letter-spacing:0}
body.tn .kcgrid .kgo{font-family:var(--tn-sans);font-weight:700;color:#0B3D91}
/* theory list */
body.tn .th-it{border-radius:0;border-color:#BBB;box-shadow:none}
body.tn .th-it h3{font-family:var(--tn-sans)}
body.tn .th-it p{font-family:var(--tn-serif);font-size:16px}
body.tn .th-it>i{border-radius:0;background:#111}
body.tn .th-ch{font-family:var(--tn-sans);color:var(--tn-ink);border-top:2px solid #111;padding-top:10px}
/* figures */
.tn-cap{font-family:var(--tn-sans)!important;font-size:13px!important;line-height:1.45!important;color:var(--tn-ink)!important;margin:8px 0 0!important;max-width:none!important}
.tn-cap b{font-weight:700}
.tn-fig{border:1px solid #222;padding:0;background:#fff}
body.tn .calm-map{font-family:var(--tn-sans)}
body.tn .calm-map>*{border-radius:0!important;border-color:#222!important;box-shadow:none!important}
body.tn details.lim-fold,body.tn details.calm-g{border-radius:0;border-color:#999}
body.tn details.calm-g>summary,body.tn details.lim-fold>summary{font-family:var(--tn-sans)}
body.tn .kc-spot{border-radius:0;border-left-color:#0B3D91}
@media (max-width:640px){ body.tn .atl-main{padding:22px 16px 32px;margin-top:6px} .tn-mast{grid-template-columns:1fr} .tn-mast .tn-meta{text-align:left} body.tn .atl-main :is(.card>p,.kc p,.kladder){font-size:16px} }
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

function mast(){ const b=document.body, brand=document.querySelector('.lhead .brand'); if(!brand||brand.querySelector('.tn-mast')) return;
  const no=b.dataset.tnNo||'TN-081', area=b.dataset.tnArea||'Aerodynamics';
  const m=document.createElement('div'); m.className='tn-mast';
  m.innerHTML=`<div><div class="tn-logo"><b>NORDAP</b><span>${L({en:'Facts',no:'Fakta'})}</span></div><div class="tn-org">Nordic Aviation Platform<br>${L({en:'Virtual Labs',no:'Virtuelle laber'})} · ${area}</div></div>
    <div class="tn-meta"><b>${no}</b>EASA 081 · ${L({en:'Principles of Flight',no:'Prinsipper for flyging'})}<br>${L({en:'Rev. Dec 2026',no:'Rev. des. 2026'})}</div>`;
  const r=document.createElement('div'); r.className='tn-rule';
  brand.prepend(r); brand.prepend(m); }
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
if(window.LAB&&LAB.onLang) LAB.onLang(()=>{ const m=document.querySelector('.tn-mast'); if(m){ m.nextSibling&&m.nextSibling.remove(); m.remove(); } run(); });
window.TECHNOTE={run};
})();
