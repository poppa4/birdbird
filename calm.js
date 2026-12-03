/* NORDAP – calm.js: the one lab standard, loaded by lab.js for every Virtual Lab (Dec 2026 review).
   It started as a trial for the Aerodynamics labs; the parts that worked are now the standard for every lab, and the
   parts that broke the shared structure are gone (owner, 3 Dec 2026: "same structure, same text sizes, all labs"):
   - the Atlas sidebar stays (area number, subject, labs and their sections), with the same header on every lab
   - Key concepts: all cards visible as one tidy numbered list (picture, title, one line, Show in the model)
   - one set of text sizes for headings, card text and explanations
   - only real graphs (a canvas with a numbered axis) start closed under their title; illustrations, scenes and
     step-by-step pictures always stay visible (owner: "you have hidden lots of illustrations that are not graphs")
   - every stage ends with a clear hand-off to the next one: Understand → Explore → Test yourself → Next lab
   Nothing is removed from the page; a closed graph opens on a click, or when a key concept points into it. */
(function(){
'use strict';
if(window.CALM) return;
const L=o=>document.documentElement.lang==='nb'?o.no:o.en;
const css=`
/* one set of text sizes in every lab */
body.calm .lhead h1{font-size:clamp(34px,4.2vw,48px)}
body.calm .lhead .brand>p:not(.goal){font-size:17px;line-height:1.55;max-width:64ch}
body.calm .atl-main section.card{border:0;box-shadow:none;background:transparent;padding-left:0;padding-right:0}
body.calm .atl-main section.card>h2,body.calm .atl-main section[data-step]>h2{font-size:clamp(26px,2.6vw,34px);margin-bottom:8px}
body.calm .atl-main section.card>.lead,body.calm .atl-main section[data-step]>.lead{font-size:16.5px;line-height:1.6;max-width:68ch}
body.calm .xsee{font-size:15px;line-height:1.55;color:var(--ink)}
body.calm .kintro,body.calm .kladder{font-size:14.5px;line-height:1.5}

/* key concepts: all of them, as one tidy numbered list (two columns on wide screens) */
body.calm .atl-main .kcgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px;margin-top:18px;border-top:1px solid var(--ink,#13202A)}
@media (max-width:900px){body.calm .atl-main .kcgrid{grid-template-columns:minmax(0,1fr)}}
body.calm .atl-main .kcgrid>.kc{display:grid;grid-template-columns:150px minmax(0,1fr);grid-template-rows:auto auto 1fr;column-gap:16px;row-gap:3px;align-items:start;background:none;border:0;border-bottom:1px solid var(--rule-2,#DCE3E6);border-radius:0;padding:14px 0}
body.calm .atl-main .kcgrid>.kc>svg{grid-column:1;grid-row:1/span 4;width:150px;border-radius:4px;margin-top:2px}
body.calm .atl-main .kcgrid>.kc>:not(svg){grid-column:2}
body.calm .atl-main .kcgrid>.kc .kh h3{font-size:16px;line-height:1.3}
body.calm .atl-main .kcgrid>.kc .kn{font-size:12px}
body.calm .atl-main .kcgrid>.kc p{font-size:14px;line-height:1.5;color:var(--ink-2,#4C5B66)}
body.calm .atl-main .kcgrid>.kc .kmore summary,body.calm .atl-main .kcgrid>.kc .kmore p{font-size:13.5px}
body.calm .atl-main .kcgrid>.kc .kgo{margin-top:2px;font-size:13.5px;padding:0;justify-self:start;align-self:start;text-align:left}
body.calm .atl-main .kcgrid>.kgrp{grid-column:1/-1;border-top:0;margin:18px 0 0;padding:0 0 6px;border-bottom:1px solid var(--rule,#C6D0D3);font-size:11.5px}
body.calm .atl-main .kcgrid>.kgrp:first-child{margin-top:12px}
@media (max-width:520px){body.calm .atl-main .kcgrid>.kc{grid-template-columns:104px minmax(0,1fr);column-gap:12px}body.calm .atl-main .kcgrid>.kc>svg{width:104px}}

/* Key points and the memory aid: the same in every lab (some labs carried these styles in their own script) */
body.calm ul.take{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:0 36px;max-width:1100px}
body.calm ul.take li{padding:12px 0 12px 28px;border-bottom:1px solid var(--rule-2);position:relative;font-size:15px;line-height:1.55}
body.calm ul.take li::before{content:"";position:absolute;left:4px;top:19px;width:10px;height:10px;border-radius:50%;border:2px solid var(--accent)}
body.calm ul.take li b{font-weight:600}
body.calm .maid{border:1px solid var(--rule);border-left:3px solid var(--accent);border-radius:0 var(--radius-lg) var(--radius-lg) 0;background:var(--sheet);padding:14px 18px;max-width:80ch;margin-top:16px}
body.calm .maid .k{display:block;font-family:var(--f-mono);font-size:11px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:4px}
body.calm .maid b{display:block;font-family:var(--f-display);font-stretch:92%;font-weight:700;font-size:20px;color:var(--ink);line-height:1.25}
body.calm .maid p{margin:6px 0 0;color:var(--ink-2);font-size:14.5px;line-height:1.55}

/* closed graph panels */
body.calm details.calm-g{margin:10px 0;border:1px solid var(--rule-2,#DCE3E6);border-radius:6px;background:var(--sheet,#fff)}
body.calm details.calm-g>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;padding:12px 16px;font:600 14.5px/1.3 var(--f-body,inherit);color:var(--ink,#13202A)}
body.calm details.calm-g>summary::-webkit-details-marker{display:none}
body.calm details.calm-g>summary::before{content:"";width:14px;height:10px;flex:none;background:linear-gradient(var(--accent,#1F5A8F),var(--accent,#1F5A8F)) 0 100%/3px 40% no-repeat,linear-gradient(var(--accent,#1F5A8F),var(--accent,#1F5A8F)) 50% 100%/3px 100% no-repeat,linear-gradient(var(--accent,#1F5A8F),var(--accent,#1F5A8F)) 100% 100%/3px 65% no-repeat}
body.calm details.calm-g>summary i{margin-left:auto;font-style:normal;font-weight:500;font-size:13px;color:var(--accent,#1F5A8F)}
body.calm details.calm-g[open]>summary{border-bottom:1px solid var(--rule-2,#DCE3E6)}
body.calm details.calm-g>:not(summary){margin:12px 14px 14px}

/* the hand-off at the end of each stage */
body.calm .calm-next{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:34px 0 4px;padding:14px 18px;border:1px solid var(--rule-2,#DCE3E6);border-left:3px solid var(--accent,#1F5A8F);border-radius:6px;background:var(--sheet,#fff);text-decoration:none;color:var(--ink,#13202A)}
body.calm .calm-next:hover{border-color:var(--ink,#13202A);border-left-color:var(--accent,#1F5A8F)}
body.calm .calm-next span{font:500 13px/1.3 var(--f-body);color:var(--ink-3,#6A7884)}
body.calm .calm-next b{display:block;font:650 17px/1.25 var(--f-display,inherit);font-stretch:92%;color:var(--ink,#13202A);margin-top:2px}
body.calm .calm-next i{font-style:normal;font-size:20px;color:var(--accent,#1F5A8F)}
body.depth-instructor.calm .calm-next{display:none}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

/* ---- which canvases are graphs: a numbered axis (several plain numbers drawn as labels) or a chart name ---- */
const NUM=/^[−\-+]?\d[\d\s,.]*\s?(%|°|k|kt|ft|m|km|s|NM|hPa|°C|min|t|kg|g)?$/;
function isGraph(c){
  const lab=(c.getAttribute('aria-label')||'')+' '+(c.title||'');
  if(/\b(chart|graph|curve|plot|polar|diagram of .* against|diagramm?|kurve|graf)\b/i.test(lab)) return true;
  if(c.closest('.cn')) return true;                                  /* framed by chartnote.js: a chart by definition */
  let ls=[]; try{ ls=window.KCS&&KCS.labels?KCS.labels(c):[]; }catch(e){}
  const nums=new Set(ls.filter(l=>NUM.test(String(l.t).trim())).map(l=>String(l.t).trim()));
  const words=ls.filter(l=>/[A-Za-zÆØÅæøå]{3}/.test(l.t)).length;
  if(c.parentElement&&c.parentElement.querySelector('img')) return false;   /* a photo with a scale drawn over it is an illustration */
  return nums.size>=5&&nums.size>=words;
}
const SKIP='[data-lab-model],.atl-model,.ac,.th-list,#quiz,.cx-app,.cx-dock,.wk-vp,.kc,.calm-g,.atl-side,.atl-bar,.xvp,.tstep,.cpic,.fl-app';
function title(block,c){
  const clean=x=>x.replace(/\s+/g,' ').trim();
  for(let e=block.previousElementSibling,n=0;e&&n<2;e=e.previousElementSibling,n++){ if(/^H[2-5]$/.test(e.tagName)) return clean(e.textContent); if(e.matches('.xsee,.lede,p')) break; }
  const h=block.querySelector('h3,h4,.h,.cx-ph'); if(h&&clean(h.textContent)) return clean(h.textContent);
  let lab=c.getAttribute('aria-label')||'';
  if(lab){ lab=clean(lab).replace(/^(Animated|Animert|Live)\s+/i,'').split(/[.:;(]|,\s(?:with|med|where|der)\b/)[0].trim(); if(lab.length>64) lab=lab.slice(0,62).replace(/\s\S*$/,'')+'…'; return lab.charAt(0).toUpperCase()+lab.slice(1); }
  return L({en:'Graph',no:'Graf'}); }
function foldGraphs(){
  const main=document.querySelector('.atl-main'); if(!main) return;
  const blocks=new Set();
  main.querySelectorAll('canvas').forEach(c=>{ if(c.closest(SKIP)||c.dataset.calmSeen) return;
    if(!c.offsetParent||c.getBoundingClientRect().height<40) return;          /* not on screen (another tab, deep block): look again later */
    c.dataset.calmSeen='1'; if(!isGraph(c)) return;
    let b=c.closest('.cn')||c.closest('.cpic-g')||c.closest('.xcard,.wk-meter,figure,.pview,.dk-f')||c.parentElement;
    if(b.querySelector('[data-lab-model],.atl-model')||b.querySelectorAll('canvas').length>1&&![...b.querySelectorAll('canvas')].every(isGraph)) b=c.parentElement;
    if(b.closest(SKIP)||b===main||b.tagName==='SECTION') b=c.parentElement;
    if(b.closest(SKIP)) return;
    blocks.add(b); });
  const list=[...blocks].filter(b=>![...blocks].some(o=>o!==b&&o.contains(b)));
  list.forEach(b=>{ if(b.closest('details.calm-g')) return; const c=b.querySelector('canvas'), d=document.createElement('details'); d.className='calm-g';
    const sm=document.createElement('summary'); const t=title(b,c);
    const draw=()=>{ sm.innerHTML=`<span>${t.replace(/[<>&]/g,'')}</span><i>${d.open?L({en:'Hide graph',no:'Skjul graf'}):L({en:'Show graph',no:'Vis graf'})}</i>`; }; draw(); d.appendChild(sm);
    b.before(d); d.appendChild(b); CALM.hooks.push(draw);
    d.addEventListener('toggle',()=>{ if(d.open){ requestAnimationFrame(()=>{ window.dispatchEvent(new Event('resize')); }); } draw(); }); });
}
/* open closed panels on the way to anything the page scrolls to or links to */
const openTo=el=>{ for(let e=el&&el.parentElement;e;e=e.parentElement) if(e.tagName==='DETAILS'&&!e.open&&e.classList.contains('calm-g')) e.open=true; };
const sIV=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(){ if(document.body.classList.contains('calm')) openTo(this); return sIV.apply(this,arguments); };
addEventListener('hashchange',()=>{ try{ const t=document.querySelector(location.hash); if(t) openTo(t); }catch(e){} });

/* ---- the hand-off at the end of each stage ---- */
function handoffs(){
  const main=document.querySelector('.atl-main'); if(!main) return;
  main.querySelectorAll('a.calm-next').forEach(a=>a.remove());
  const secs=[...main.querySelectorAll('section[data-step],section#quiz')].filter(s=>s.id&&!s.closest('.deep')||s.id==='quiz');
  const stage=s=>({understand:1,explore:2,try:2,debrief:3,check:3}[s.dataset.step]||(s.id==='quiz'?3:0));
  const firstOf=n=>secs.find(s=>stage(s)===n), lastOf=n=>{ const l=secs.filter(s=>stage(s)===n&&s.offsetParent!==null); return l[l.length-1]; };
  const name=s=>{ const h=s&&s.querySelector(':scope>h2'); return h?h.textContent.trim():''; };
  const add=(after,to,k,step)=>{ if(!after||!to) return; const a=document.createElement('a'); a.className='calm-next'; a.href='#'+to.id;
    a.innerHTML=`<div><span>${L({en:'Next',no:'Neste'})} · ${step}</span><b>${name(to)||step}</b></div><i aria-hidden="true">→</i>`; after.appendChild(a);
    a.addEventListener('click',e=>{ e.preventDefault(); to.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'}); }); };
  add(lastOf(1),firstOf(2),2,L({en:'2 Explore',no:'2 Utforsk'}));
  add(lastOf(2),firstOf(3),3,L({en:'3 Test yourself',no:'3 Test deg selv'}));
}

window.CALM={hooks:[],run(){
  document.body.classList.add('calm');
  handoffs();
  [400,1500,3500].forEach(ms=>setTimeout(foldGraphs,ms));
  if(!CALM._h){ CALM._h=1; CALM.hooks.push(handoffs);
    document.addEventListener('labdepth',()=>setTimeout(()=>{ handoffs(); foldGraphs(); },300));
    document.addEventListener('click',e=>{ if(e.target.closest('.vtabs button,[role=tab]')) setTimeout(foldGraphs,600); }); }
}};
new MutationObserver(()=>CALM.hooks.forEach(f=>{ try{ f(); }catch(e){} })).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
