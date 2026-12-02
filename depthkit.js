/* NORDAP – depthkit.js: makes the three depth modes of a lab real.
   Short       the core: key concepts, the model, key points and quiz. Folds stay closed, .deep is hidden.
   Deep dive   ATPL depth: every "More" fold opens, and a Deep-dive block is added to Understand:
               EASA syllabus references, formulas and numbers with worked examples, and exam traps.
   Instructor  a lesson plan at the top: timing, objective, demo steps whose buttons set up the model,
               misconceptions, class questions with hidden answers, and full-screen presenting.
   Content comes from window.DEPTHDATA[page] (e.g. metdepth.js). A mode strip under the header says
   what the current mode gives. Every string EN/NO. Load after the lab's own script. */
(function(){
'use strict';
if(!window.LAB) return;
const {L}=LAB;
const t2=(en,no)=>({en,no});
const page=(location.pathname.split('/').pop()||'').replace(/\.html$/,'')||'index';
const D=(window.DEPTHDATA||{})[page]; if(!D) return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const X=o=>o==null?'':typeof o==='string'?o:L(o);          // strings in the data may hold simple markup (<b>, <sub>, <sup>)

/* ---------- styles (self-contained, so no site-wide CSS bump) ---------- */
const css=`
body:not(.depth-instructor) .dk-inst{display:none!important}
body:not(.depth-deep) .dk-deep{display:none!important}
.dk-mode{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:14px 0 0;padding:10px 14px;border:1px solid var(--rule);border-left:3px solid var(--accent,#2b6cb0);border-radius:var(--radius);background:var(--sheet);font-size:13.5px;line-height:1.45;color:var(--ink-2)}
.dk-mode b{color:var(--ink);font-weight:650}
.dk-mode .dk-sw{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
.dk-mode .dk-sw button{font:inherit;font-size:12.5px;border:1px solid var(--rule);background:var(--paper,transparent);color:var(--ink-2);border-radius:999px;padding:3px 10px;cursor:pointer;min-height:28px}
.dk-mode .dk-sw button:hover{color:var(--ink);border-color:var(--ink-3)}
.dk-blk{margin-top:30px;padding-top:24px;border-top:1px solid var(--rule)}
.dk-blk>h3{margin:0 0 4px;font-size:20px}
.dk-blk>.dk-sub{margin:0 0 16px;color:var(--ink-2);font-size:14px}
.dk-k{font-family:var(--f-mono,ui-monospace,monospace);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin:22px 0 10px}
.dk-lo{display:flex;flex-wrap:wrap;gap:6px}
.dk-lo span{font-size:12.5px;border:1px solid var(--rule);border-radius:4px;padding:4px 9px;background:var(--sheet)}
.dk-lo code{font-family:var(--f-mono,ui-monospace,monospace);font-size:11.5px;color:var(--ink-3);margin-right:6px}
.dk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
.dk-f{border:1px solid var(--rule);border-radius:var(--radius-lg,10px);background:var(--sheet);padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.dk-f h4{margin:0;font-size:15px}
.dk-f .dk-eq{font-family:var(--f-mono,ui-monospace,monospace);font-size:14px;background:var(--wash,#f2f4f6);border-radius:6px;padding:8px 10px;color:var(--ink);line-height:1.45;overflow-wrap:anywhere}
.dk-f p{margin:0;font-size:13.5px;line-height:1.5;color:var(--ink-2)}
.dk-f .dk-ex{font-size:13px;border-left:2px solid #71CC93;padding:2px 0 2px 10px;color:var(--ink-2)}
.dk-f .dk-ex i{font-style:normal;font-weight:650;color:#2b7a46;margin-right:4px}
.dk-trap{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}
.dk-trap li{border:1px solid var(--rule);border-radius:var(--radius);padding:10px 12px;background:var(--sheet);font-size:13.5px;line-height:1.45}
.dk-trap .w{display:block;color:#a3382a;margin-bottom:4px}.dk-trap .w::before{content:"✕ ";font-weight:700}
.dk-trap .r{display:block;color:var(--ink)}.dk-trap .r::before{content:"✓ ";font-weight:700;color:#2b7a46}
.dk-teach .dk-top{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.dk-teach .dk-top span{font-size:12.5px;border-radius:999px;padding:4px 11px;background:var(--wash,#eef1f4);color:var(--ink-2)}
.dk-teach .dk-top span b{color:var(--ink)}
.dk-note{margin:-2px 0 12px;font-size:13px;line-height:1.5;color:var(--ink-3)}
.dk-obj{font-size:15px;line-height:1.5;margin:8px 0 0;color:var(--ink)}
.dk-flow{list-style:none;margin:0;padding:0;counter-reset:dk;display:flex;flex-direction:column;gap:10px}
.dk-flow>li{counter-increment:dk;display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:4px 14px;align-items:start;border:1px solid var(--rule);border-radius:var(--radius-lg,10px);background:var(--sheet);padding:12px 14px}
.dk-flow>li::before{content:counter(dk);grid-row:1/span 3;width:32px;height:32px;border-radius:50%;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:650;font-size:14px}
.dk-flow h4{margin:0;font-size:15.5px}
.dk-flow .dk-min{font-family:var(--f-mono,ui-monospace,monospace);font-size:12px;color:var(--ink-3);white-space:nowrap;grid-column:3;grid-row:1}
.dk-flow .dk-say,.dk-flow .dk-ask{grid-column:2/span 2;margin:0;font-size:14px;line-height:1.5;color:var(--ink-2)}
.dk-flow .dk-say i,.dk-flow .dk-ask i{font-style:normal;font-family:var(--f-mono,ui-monospace,monospace);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin-right:8px}
.dk-flow .dk-ask{color:var(--ink)}
.dk-flow .dk-go{grid-column:2/span 2;justify-self:start;margin-top:4px}
.dk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
.dk-myth{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.dk-myth li{border:1px solid var(--rule);border-radius:var(--radius);padding:10px 12px;background:var(--sheet);font-size:13.5px;line-height:1.45}
.dk-myth .w{display:block;color:#8a5a00}.dk-myth .w::before{content:"«";}.dk-myth .w::after{content:"»"}
.dk-myth .r{display:block;color:var(--ink);margin-top:3px}
.dk-q{display:flex;flex-direction:column;gap:8px}
.dk-q details{border:1px solid var(--rule);border-radius:var(--radius);background:var(--sheet);padding:10px 12px;font-size:14px}
.dk-q summary{cursor:pointer;color:var(--ink);font-weight:550;line-height:1.45}
.dk-q details p{margin:8px 0 0;color:var(--ink-2);line-height:1.5}
.dk-present{margin-left:auto}
body.depth-instructor .dk-teach{scroll-margin-top:70px}
:fullscreen{background:#0f151b}
@media (max-width:600px){.dk-flow>li{grid-template-columns:34px minmax(0,1fr);padding:11px 12px}.dk-flow>li::before{width:26px;height:26px;font-size:12.5px}.dk-flow .dk-min{grid-column:2;grid-row:auto}.dk-flow .dk-say,.dk-flow .dk-ask,.dk-flow .dk-go{grid-column:2}.dk-mode .dk-sw{margin-left:0}.dk-trap,.dk-grid{grid-template-columns:minmax(0,1fr)}}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

/* ---------- the mode strip ---------- */
const MODES={
 short:{n:t2('Short','Kort'),d:t2('the core in about 15 minutes: key concepts, the model, key points and the quiz.','kjernen på rundt 15 minutter: nøkkelbegreper, modellen, det viktigste og quizen.')},
 deep:{n:t2('Deep dive','Dypdykk'),d:t2('ATPL depth: every explanation open, plus formulas with worked examples, the EASA syllabus and exam traps.','ATPL-nivå: alle forklaringer åpne, pluss formler med regneeksempler, EASA-pensum og eksamensfeller.')},
 instructor:{n:t2('Instructor','Instruktør'),d:t2('a ready lesson: timing, demos that set up the model for you, misconceptions and questions for the class.','en ferdig time: tidsplan, demoer som stiller inn modellen for deg, misforståelser og spørsmål til klassen.')}};
function strip(){ let s=document.getElementById('dkMode');
  if(!s){ s=document.createElement('div'); s.id='dkMode'; s.className='dk-mode'; s.setAttribute('aria-live','polite');
    const hd=document.querySelector('.lhead')||document.querySelector('.atl-main .card'); if(!hd) return; hd.after(s);
    s.addEventListener('click',e=>{ const b=e.target.closest('button[data-d]'); if(b){ LAB.setDepth(b.dataset.d); } }); }
  const d=LAB.depth, m=MODES[d]||MODES.short;
  s.innerHTML=`<span><b>${esc(L(m.n))}:</b> ${esc(L(m.d))}</span><span class="dk-sw">${Object.keys(MODES).filter(k=>k!==d).map(k=>`<button type="button" data-d="${k}">${esc(L(MODES[k].n))} →</button>`).join('')}</span>`; }

/* ---------- Deep dive block (inside Understand) ---------- */
function deepHTML(){ const g=D.deep; if(!g) return '';
  return `<h3>${esc(L(t2('Deep dive: ATPL level','Dypdykk: ATPL-nivå')))}</h3><p class="dk-sub">${esc(X(g.sub)||L(t2('The physics behind the model, the numbers you need, and the traps examiners set.','Fysikken bak modellen, tallene du trenger, og fellene eksaminatorene legger.')))}</p>`+
  (g.lo?`<div class="dk-k">${esc(L(t2('EASA syllabus','EASA-pensum')))}</div><div class="dk-lo">${g.lo.map(([c,t])=>`<span><code>${esc(c)}</code>${esc(X(t))}</span>`).join('')}</div>`:'')+
  (g.f?`<div class="dk-k">${esc(L(t2('Formulas, numbers and rules of thumb','Formler, tall og tommelfingerregler')))}</div><div class="dk-grid">${g.f.map(f=>`<div class="dk-f"><h4>${X(f.h)}</h4>${f.eq?`<div class="dk-eq">${X(f.eq)}</div>`:''}<p>${X(f.d)}</p>${f.ex?`<div class="dk-ex"><i>${esc(L(t2('Example','Eksempel')))}</i>${X(f.ex)}</div>`:''}</div>`).join('')}</div>`:'')+
  (g.trap?`<div class="dk-k">${esc(L(t2('Exam traps','Eksamensfeller')))}</div><ul class="dk-trap">${g.trap.map(([w,r])=>`<li><span class="w">${X(w)}</span><span class="r">${X(r)}</span></li>`).join('')}</ul>`:''); }

/* ---------- Instructor block (top of the lab) ---------- */
function teachHTML(){ const g=D.teach; if(!g) return '';
  const tot=g.flow.reduce((a,f)=>a+(f.min||0),0);
  return `<div class="dk-k" style="margin-top:0">${esc(L(t2('Instructor · lesson plan','Instruktør · undervisningsopplegg')))}</div>
  <h2 style="margin:0">${esc(X(g.h))}</h2>
  <div class="dk-top"><span>${esc(L(t2('Suggested length','Foreslått lengde')))}: <b>≈ ${tot} min</b></span><span>${esc(L(t2('Level','Nivå')))}: <b>${esc(X(g.lvl))}</b></span>${g.need?`<span>${esc(L(t2('You need','Du trenger')))}: <b>${esc(X(g.need))}</b></span>`:''}<button type="button" class="btn sm dk-present" id="dkPres">⛶ ${esc(L(t2('Present the model full screen','Vis modellen i fullskjerm')))}</button></div>
  <div class="dk-obj"><b>${esc(L(t2('By the end the class can','Etter timen kan klassen')))}:</b> ${X(g.obj)}</div>
  <div class="dk-k">${esc(L(t2('Run of the lesson','Gjennomføring')))}</div><div class="dk-note">${esc(L(t2('You teach, the lab shows. "Say" is what you tell the class, "Ask" is the question you put to them, and the minutes are a suggested time for each step, not a timer. The button sets up the model for you.','Du underviser, labben viser. «Si» er det du forteller klassen, «Spør» er spørsmålet du stiller dem, og minuttene er en foreslått tid per steg, ikke en tidtaker. Knappen stiller inn modellen for deg.')))}</div>
  <ol class="dk-flow">${g.flow.map((f,i)=>`<li><h4>${X(f.h)}</h4><span class="dk-min" title="${esc(L(t2('Suggested time for this step','Foreslått tid for dette steget')))}">≈ ${f.min} min</span>${f.say?`<p class="dk-say"><i>${esc(L(t2('Say','Si')))}</i>${X(f.say)}</p>`:''}${f.ask?`<p class="dk-ask"><i>${esc(L(t2('Ask','Spør')))}</i>${X(f.ask)}</p>`:''}${f.go?`<button type="button" class="btn sm dk-go" data-i="${i}">▶ ${esc(L(f.gol||t2('Show it in the model','Vis det i modellen')))}</button>`:''}</li>`).join('')}</ol>
  <div class="dk-two" style="margin-top:22px">
   <div><div class="dk-k" style="margin-top:0">${esc(L(t2('Misconceptions to expect','Misforståelser du vil møte')))}</div><ul class="dk-myth">${g.myth.map(([w,r])=>`<li><span class="w">${X(w)}</span><span class="r">${X(r)}</span></li>`).join('')}</ul></div>
   <div><div class="dk-k" style="margin-top:0">${esc(L(t2('Check questions (tap for the answer)','Kontrollspørsmål (trykk for svaret)')))}</div><div class="dk-q">${g.q.map(([q,a])=>`<details><summary>${X(q)}</summary><p>${X(a)}</p></details>`).join('')}</div></div>
  </div>`; }

/* demo buttons: click the lab's own controls in order, then bring the model into view */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function run(f){ for(const s of [].concat(f.go)){ const b=document.querySelector(s); if(b){ b.click(); await wait(120); } }
  const t=document.querySelector(f.to||D.model||'[data-lab-model]'); if(t) t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'}); }

let teach=null, deep=null;
function build(){
  const und=document.querySelector('[data-step="understand"]');
  if(D.deep&&und){ if(!deep){ deep=document.createElement('div'); deep.className='dk-blk dk-deep'; deep.id='dkDeep'; und.appendChild(deep); } deep.innerHTML=deepHTML(); }
  if(D.teach&&und){ if(!teach){ teach=document.createElement('section'); teach.className='card dk-inst dk-teach'; teach.id='dkTeach'; und.before(teach);
      teach.addEventListener('click',e=>{ const b=e.target.closest('.dk-go'); if(b){ run(D.teach.flow[+b.dataset.i]); return; }
        if(e.target.closest('#dkPres')){ const m=document.querySelector(D.model||'[data-lab-model]'); if(m&&m.requestFullscreen) m.requestFullscreen().catch(()=>{}); else if(m) m.scrollIntoView(); } }); }
    teach.innerHTML=teachHTML(); }
  strip(); }

/* Deep dive opens every fold; leaving it closes the ones it opened */
const opened=new Set();
function folds(){ const d=LAB.depth;
  if(d==='deep'){ document.querySelectorAll('details.kmore, details.deep, .deepbox details').forEach(x=>{ if(!x.open){ x.open=true; opened.add(x); } }); }
  else { opened.forEach(x=>{ x.open=false; }); opened.clear(); } }
function mode(){ strip(); folds(); }

build(); mode();
document.addEventListener('labdepth',()=>{ mode(); if(LAB.depth==='instructor'&&teach) teach.scrollIntoView({block:'start'}); });
LAB.onLang(()=>{ build(); folds(); });
/* concept cards re-render on language change; reopen their folds in Deep dive */
let mq=0; new MutationObserver(()=>{ if(LAB.depth!=='deep'||mq) return; mq=requestAnimationFrame(()=>{ mq=0; folds(); }); }).observe(document.querySelector('.atl-main')||document.body,{childList:true,subtree:true});
})();
