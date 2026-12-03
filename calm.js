/* NORDAP – calm.js: the calm lab layout (trial, Dec 2026, Aerodynamics labs first).
   Loaded by lab.js for the labs of the areas in LAB.CALM. Turns the same content into a quieter page:
   - no area menu row, no eyebrows, tags or depth banner: title, one sentence, one Start button
   - the sidebar becomes a "Contents" drawer opened from the step bar
   - Key concepts one at a time (Previous / Next), with a larger picture
   - in an Explore section with a control panel: only the first group of controls is open, and the secondary
     graphs and number cards sit under "More graphs and numbers" (opening it re-fits the canvases)
   Nothing is removed from the page; everything is one tap away. Switch off: remove the area from LAB.CALM in lab.js. */
(function(){
'use strict';
if(window.CALM) return;
const L=o=>document.documentElement.lang==='nb'?o.no:o.en;
const css=`
body.calm nav.trnav{display:none}
body.calm .lhead .vl-eb,body.calm .lhead .lmeta,body.calm .lhead .goal,body.calm #dkMode{display:none!important}
body.calm .atl-main section[data-step]>.eyebrow{display:none}
body.calm .lhead h1{font-size:clamp(34px,4.4vw,52px);margin-bottom:10px}
body.calm .lhead .brand>p:not(.goal){font-size:18px;line-height:1.55;max-width:62ch;color:var(--ink-2)}
body.calm .calm-start{display:inline-flex;align-items:center;gap:8px;margin-top:18px;background:var(--ink,#13202A);color:#fff;border:0;border-radius:6px;padding:12px 22px;font:600 15px/1 var(--f-body);cursor:pointer;text-decoration:none}
body.calm .calm-start:hover{filter:brightness(1.15)}
/* sidebar → drawer */
@media (min-width:1200px){
 html.vlab body.calm .page.atlas{grid-template-columns:minmax(0,1fr)!important;display:block!important}
 html body.calm .page>.atl-side{position:fixed!important;left:0;top:0!important;bottom:0;width:320px;max-width:86vw;max-height:none!important;z-index:60;background:var(--sheet,#fff);box-shadow:0 0 40px rgba(10,20,30,.25);padding:22px 20px!important;overflow:auto;transform:translateX(-110%);visibility:hidden;transition:transform .22s ease,visibility 0s .22s;margin:0}
 html body.calm.calm-open .page>.atl-side{transform:none;visibility:visible;transition:transform .22s ease}
 body.calm .atl-side .atl-tog{display:none}
 body.calm .atl-side .atl-panel{display:block!important}
}
body.calm:not(.calm-ready) .page>.atl-side{transition:none!important}
body.calm .calm-scrim{position:fixed;inset:0;background:rgba(10,20,30,.28);z-index:59;display:none}
body.calm.calm-open .calm-scrim{display:block}
body.calm .calm-toc{display:inline-flex;align-items:center;gap:6px;background:none;border:1px solid var(--rule,#C6D0D3);border-radius:6px;padding:6px 12px;font:500 13.5px/1.2 var(--f-body);color:var(--ink);cursor:pointer;margin-right:12px;white-space:nowrap}
body.calm .calm-toc svg{width:14px;height:14px}
@media (max-width:1199px){body.calm .calm-toc{display:none}}
body.calm .atl-bar{border-bottom:1px solid var(--rule-2,#DCE3E6)}
body.calm .atl-bar .atl-steps i{display:none}
/* calmer cards */
body.calm .atl-main section.card{border:0;box-shadow:none;background:transparent;padding-left:0;padding-right:0}
body.calm .atl-main section.card>h2{font-size:clamp(26px,2.6vw,34px);margin-bottom:8px}
body.calm .atl-main section.card>.lead{font-size:16.5px;line-height:1.6;max-width:68ch}
/* key concepts one at a time */
body.calm .kcgrid.calm-one{display:block}
body.calm .kcgrid.calm-one>.kc,body.calm .kcgrid.calm-one>.kgrp{display:none}
body.calm .kcgrid.calm-one>.kc.calm-cur{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:22px 28px;align-items:center;padding:22px 24px;background:var(--sheet,#fff);border:1px solid var(--rule-2,#DCE3E6);border-radius:10px}
body.calm .kcgrid.calm-one>.kc.calm-cur svg{grid-row:1/span 6;border-radius:6px}
body.calm .kcgrid.calm-one>.kc.calm-cur h3{font-size:22px;line-height:1.2}
body.calm .kcgrid.calm-one>.kc.calm-cur p{font-size:15.5px;line-height:1.6;color:var(--ink-2)}
body.calm .kcgrid.calm-one>.kc.calm-cur .kgo{font-size:14.5px;padding:8px 0}
body.calm .kcgrid.calm-one>.kc.calm-cur .kmore p{font-size:14.5px}
@media (max-width:760px){body.calm .kcgrid.calm-one>.kc.calm-cur{grid-template-columns:minmax(0,1fr);padding:16px}body.calm .kcgrid.calm-one>.kc.calm-cur svg{grid-row:auto}}
body.calm .calm-pager{display:flex;align-items:center;gap:12px;margin-top:14px}
body.calm .calm-pager button{border:1px solid var(--rule,#C6D0D3);background:var(--sheet,#fff);border-radius:6px;padding:9px 16px;font:600 14px/1 var(--f-body);color:var(--ink);cursor:pointer}
body.calm .calm-pager button.pri{background:var(--ink,#13202A);color:#fff;border-color:var(--ink,#13202A)}
body.calm .calm-pager button:disabled{opacity:.35;cursor:default}
body.calm .calm-pager .n{font:500 13.5px/1 var(--f-body);color:var(--ink-3,#6A7884);min-width:4.5em}
body.calm .calm-pager .dots{display:flex;gap:5px;flex-wrap:wrap}
body.calm .calm-pager .dots i{width:7px;height:7px;border-radius:50%;background:var(--rule,#C6D0D3)}
body.calm .calm-pager .dots i.on{background:var(--ink,#13202A)}
/* explore: secondary graphs under one fold */
body.calm .calm-more{grid-column:2;margin-top:6px;border-top:1px solid var(--rule-2,#DCE3E6)}
@media (max-width:980px){body.calm .calm-more{grid-column:1}}
body.calm .calm-more>summary{cursor:pointer;list-style:none;padding:14px 0;font:600 15px/1.2 var(--f-body);color:var(--ink)}
body.calm .calm-more>summary::-webkit-details-marker{display:none}
body.calm .calm-more>summary::before{content:"+";display:inline-block;width:1.2em;color:var(--accent,#1F5A8F)}
body.calm .calm-more[open]>summary::before{content:"–"}
body.calm .calm-more>summary small{font-weight:400;color:var(--ink-3,#6A7884);margin-left:6px}
body.calm .calm-more>*:not(summary){margin-bottom:14px}
body.calm .xsee{font-size:15.5px;line-height:1.55;color:var(--ink)}

/* the whole lab at a glance, under the title */
body.calm .calm-map{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:22px 0 4px;max-width:900px}
body.calm .calm-map a{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border:1px solid var(--rule-2,#DCE3E6);border-radius:8px;background:var(--sheet,#fff);text-decoration:none;color:var(--ink)}
body.calm .calm-map a:hover{border-color:var(--ink)}
body.calm .calm-map b{font:650 16px/1.2 var(--f-display,inherit)}
body.calm .calm-map span{font-size:13.5px;line-height:1.4;color:var(--ink-2)}
body.calm .calm-map i{font-style:normal;font-size:12.5px;color:var(--ink-3,#6A7884)}
@media (max-width:640px){body.calm .calm-map{grid-template-columns:minmax(0,1fr);gap:8px}body.calm .calm-map a{flex-direction:row;align-items:baseline;gap:10px;padding:11px 14px}body.calm .calm-map span{margin-left:auto;text-align:right}}
body.calm .calm-start{display:none}
/* quieter end of the lab */
body.calm .vlprac .ph,body.calm .vlpath .ph{font-family:var(--f-body);text-transform:none;letter-spacing:0;font-size:15px;font-weight:600;color:var(--ink)}
body.calm .vlprac .ph span+span,body.calm .vlpath .ph span+span{font-weight:400;font-size:13px;color:var(--ink-3,#6A7884)}
body.calm .vlprac .pl small{font-family:var(--f-body);text-transform:none;letter-spacing:0;font-size:12.5px}

/* key concepts: all of them, as one tidy numbered list (two columns on wide screens) */
body.calm .atl-main .kcgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px;margin-top:18px;border-top:1px solid var(--ink,#13202A)}
@media (max-width:900px){body.calm .atl-main .kcgrid{grid-template-columns:minmax(0,1fr)}}
body.calm .atl-main .kcgrid>.kc{display:grid;grid-template-columns:150px minmax(0,1fr);grid-template-rows:auto auto 1fr;column-gap:16px;row-gap:3px;align-items:start;background:none;border:0;border-bottom:1px solid var(--rule-2,#DCE3E6);border-radius:0;padding:14px 0}
body.calm .atl-main .kcgrid>.kc>svg{grid-column:1;grid-row:1/span 4;width:150px;border-radius:4px;margin-top:2px}
body.calm .atl-main .kcgrid>.kc>:not(svg){grid-column:2}
body.calm .atl-main .kcgrid>.kc .kh h3{font-size:16px;line-height:1.3}
body.calm .atl-main .kcgrid>.kc .kn{font-size:12px}
body.calm .atl-main .kcgrid>.kc p{font-size:14px;line-height:1.5;color:var(--ink-2,#4C5B66)}
body.calm .atl-main .kcgrid>.kc .kgo{margin-top:2px;font-size:13px;padding:0;justify-self:start;align-self:start;text-align:left}
body.calm .atl-main .kcgrid>.kgrp{grid-column:1/-1;border-top:0;margin:18px 0 0;padding:0 0 6px;border-bottom:1px solid var(--rule,#C6D0D3);font-size:11.5px}
body.calm .atl-main .kcgrid>.kgrp:first-child{margin-top:12px}
@media (max-width:520px){body.calm .atl-main .kcgrid>.kc{grid-template-columns:104px minmax(0,1fr);column-gap:12px}body.calm .atl-main .kcgrid>.kc>svg{width:104px}}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

function startBtn(){
  const hd=document.querySelector('.atl-main header.lhead .brand')||document.querySelector('header.lhead'); if(!hd||hd.querySelector('.calm-start')) return;
  const first=document.querySelector('.atl-main section[data-step="understand"]')||document.querySelector('.atl-main section.card'); if(!first) return;
  const a=document.createElement('a'); a.className='calm-start'; a.href='#'+first.id;
  const draw=()=>{ a.textContent=L({en:'Start',no:'Start'})+' →'; }; draw(); hd.appendChild(a); CALM.hooks.push(draw);
  a.addEventListener('click',e=>{ e.preventDefault(); first.scrollIntoView({behavior:'smooth',block:'start'}); });
}

function drawer(){
  const side=document.querySelector('.atl-side'), bar=document.querySelector('.atl-bar'); if(!side||!bar||bar.querySelector('.calm-toc')) return;
  const b=document.createElement('button'); b.type='button'; b.className='calm-toc'; b.setAttribute('aria-expanded','false');
  const draw=()=>{ b.innerHTML=`<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 3h12M1 7h12M1 11h12" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>${L({en:'Contents',no:'Innhold'})}`; };
  draw(); CALM.hooks.push(draw); bar.insertBefore(b,bar.firstChild);
  const scrim=document.createElement('div'); scrim.className='calm-scrim'; document.body.appendChild(scrim);
  const set=o=>{ document.body.classList.toggle('calm-open',o); b.setAttribute('aria-expanded',String(o)); if(o){ const f=side.querySelector('a'); if(f) f.focus(); } };
  b.addEventListener('click',()=>set(!document.body.classList.contains('calm-open')));
  scrim.addEventListener('click',()=>set(false));
  side.addEventListener('click',e=>{ if(e.target.closest('a')) set(false); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') set(false); });
}

/* key concepts: one card at a time; the grid is re-rendered on language change, so this re-applies */
function oneAtATime(grid){
  const cards=()=>[...grid.children].filter(c=>c.classList.contains('kc')&&getComputedStyle(c).display!=='none'||c.classList.contains('calm-cur'));
  let i=+(grid.dataset.calmI||0);
  let pager=grid._calmPager;
  if(!pager){ pager=grid._calmPager=document.createElement('div'); pager.className='calm-pager';
    pager.addEventListener('click',e=>{ const bt=e.target.closest('button'); if(!bt||bt.disabled) return; i+=bt.dataset.d==='n'?1:-1; show(); }); }
  if(grid.nextElementSibling!==pager) grid.after(pager);
  grid.classList.add('calm-one');
  function show(){
    grid.querySelectorAll('.kc').forEach(c=>c.classList.remove('calm-cur'));
    const list=[...grid.querySelectorAll(':scope>.kc')].filter(c=>!(c.classList.contains('deep')&&!document.body.classList.contains('depth-deep')));
    if(!list.length){ pager.hidden=true; return; }
    i=Math.max(0,Math.min(list.length-1,i)); grid.dataset.calmI=i; list[i].classList.add('calm-cur'); pager.hidden=list.length<2;
    pager.innerHTML=`<button type="button" data-d="p"${i?'':' disabled'}>← ${L({en:'Previous',no:'Forrige'})}</button>`+
      `<button type="button" class="pri" data-d="n"${i<list.length-1?'':' disabled'}>${L({en:'Next',no:'Neste'})} →</button>`+
      `<span class="n">${i+1} / ${list.length}</span><span class="dots" aria-hidden="true">${list.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</span>`;
  }
  show(); grid._calmShow=show;
}
function concepts(){
  document.querySelectorAll('.atl-main .kcgrid').forEach(g=>{ if(g.closest('#quiz')) return; oneAtATime(g);
    if(!g._calmObs){ g._calmObs=new MutationObserver(()=>{ g._calmObs.disconnect(); oneAtATime(g); g._calmObs.observe(g,{childList:true}); }); g._calmObs.observe(g,{childList:true}); } });
}

/* explore: keep the model, the controls and the one-line "what to see"; fold the rest of the bench */
function explore(){
  document.querySelectorAll('.atl-main .xapp').forEach(app=>{
    if(app.querySelector(':scope>.calm-more')) return;
    const keep=el=>el.matches('.xpanel,[data-lab-model],.atl-model,.xsee,.tryblk,#try,[data-step]')||el.querySelector('[data-lab-model],.atl-model');
    const rest=[...app.children].filter(el=>!keep(el));
    if(!rest.length) return;
    const d=document.createElement('details'); d.className='calm-more';
    const n=rest.length;
    const draw=()=>{ const s=d.querySelector('summary')||document.createElement('summary'); s.innerHTML=`${L({en:'More graphs and numbers',no:'Flere grafer og tall'})}<small>(${n})</small>`; if(!s.parentNode) d.prepend(s); };
    draw(); CALM.hooks.push(draw);
    const tryEl=app.querySelector(':scope>.tryblk,:scope>#try');
    if(tryEl) app.insertBefore(d,tryEl); else app.appendChild(d);
    rest.forEach(el=>d.appendChild(el));
    d.addEventListener('toggle',()=>{ if(d.open) requestAnimationFrame(()=>window.dispatchEvent(new Event('resize'))); });
    /* only the first control group open */
    const secs=[...app.querySelectorAll('.xpanel .xsec')]; secs.forEach((s,k)=>{ if(k>0) s.open=false; });
  });
}

/* the whole lab at a glance: Understand · Explore · Test yourself, with what each holds */
function labMap(){
  const hd=document.querySelector('.atl-main header.lhead .brand')||document.querySelector('header.lhead'); if(!hd) return;
  let box=hd.querySelector('.calm-map'); if(!box){ box=document.createElement('nav'); box.className='calm-map'; hd.appendChild(box); }
  const sec=k=>document.querySelector(`.atl-main section[data-step="${k}"]`)||(k==='check'?document.getElementById('quiz'):null);
  const u=sec('understand'), x=sec('explore'), q=sec('check')||document.getElementById('quiz');
  const nKc=u?[...u.querySelectorAll('.kcgrid>.kc')].filter(c=>!c.classList.contains('deep')).length:0;
  const xt=x&&x.querySelector('h2')?x.querySelector('h2').textContent.trim():'';
  const qm=q?/(?:question|spørsmål)\s+(\d+)\s+(?:of|av)\s+(\d+)/i.exec(q.innerText||''):null;
  const items=[
    u&&[u.id,L({en:'1 Understand',no:'1 Forstå'}),nKc?`${nKc} ${L({en:'key concepts',no:'nøkkelbegreper'})}`:L({en:'The basics',no:'Det grunnleggende'}),L({en:'about 5 min',no:'ca. 5 min'})],
    x&&[x.id,L({en:'2 Explore',no:'2 Utforsk'}),xt||L({en:'The model',no:'Modellen'}),L({en:'try it yourself',no:'prøv selv'})],
    q&&[q.id,L({en:'3 Test yourself',no:'3 Test deg selv'}),qm?`${qm[2]} ${L({en:'questions',no:'spørsmål'})}`:L({en:'Quiz',no:'Quiz'}),L({en:'about 5 min',no:'ca. 5 min'})]
  ].filter(Boolean);
  box.innerHTML=items.map(([id,h,d,t])=>`<a href="#${id}"><b>${h}</b><span>${d}</span><i>${t}</i></a>`).join('');
  if(!box.dataset.w){ box.dataset.w='1'; box.addEventListener('click',e=>{ const a=e.target.closest('a'); if(!a) return; const t=document.getElementById(a.getAttribute('href').slice(1)); if(t){ e.preventDefault(); t.scrollIntoView({behavior:'smooth',block:'start'}); } }); }
}

window.CALM={hooks:[],run(){
  document.body.classList.add('calm');
  startBtn(); drawer(); explore(); labMap();
  if(!CALM._mapHook){ CALM._mapHook=1; CALM.hooks.push(labMap); }
  setTimeout(()=>document.body.classList.add('calm-ready'),400);
}};
document.addEventListener('labdepth',()=>document.querySelectorAll('.kcgrid.calm-one').forEach(g=>g._calmShow&&g._calmShow()));
new MutationObserver(()=>CALM.hooks.forEach(f=>{ try{ f(); }catch(e){} })).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
