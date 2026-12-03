/* NORDAP – atpllab.js: builds an ATPL navigation lab (EASA 061 / 062) in the standard lab structure from course data.
   Used by the General navigation and Radio navigation labs. One call per page:
     ATPLLAB.build({data:GNAVDATA|RNAVDATA, chapters:['earth'], spec:{...}, quizKey:'gnav-earth', parts:{try:true}})
   spec (all text {en,no}):
     kin       the line above the Key concepts cards
     theory    {stepKey:{more:[para,...], tip}}  the reading for each step ("The theory, step by step")
     extra     [{after:stepKey, k, t, d, dd}]  an extra Key concepts card that opens that step
     tasks     [{k, q, ins:[{lab,v,tol,u}] | opts:[...], c, e, go:[chapter, step, {S}]}]
     take      [line,...]   Key points
     maid      {k, b, p}    the memory aid under the key points
     quiz      [{q, a:[...], c, e}]
   The Key concepts cards are one per step, each opening its step in the model. Teaching values; not for navigation. */
(function(){
'use strict';
if(window.ATPLLAB) return;
const css=`
.kc img.kth{display:block;width:100%;aspect-ratio:200/64;object-fit:cover;object-position:50% 45%;background:#0f161d;border-radius:4px}
.atpl-cta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:14px 0 0}.atpl-cta span{font-size:14px;color:var(--ink-2)}
.kintro{margin:0 0 4px;max-width:80ch;font-size:15px;line-height:1.55;color:var(--ink)}
.th-list{margin:6px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr));gap:12px;max-width:1200px}
.th-ch .th-lo{display:inline-block;margin-right:10px;padding:1px 7px;border:1px solid var(--rule-2);border-radius:3px;color:var(--accent);letter-spacing:.04em}
.th-ch{grid-column:1/-1;font-family:var(--f-mono);font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3);margin:12px 0 0}
.th-it{background:var(--sheet);border:1px solid var(--rule-2);border-radius:var(--radius-lg);padding:14px 16px;display:grid;grid-template-columns:30px minmax(0,1fr);gap:0 12px;align-content:start}
.th-it>i{font-style:normal;font-family:var(--f-mono);font-size:12px;width:26px;height:26px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center}
.th-it h3{font-family:var(--f-display);font-stretch:92%;font-weight:650;font-size:17.5px;line-height:1.3;margin:2px 0 6px;color:var(--ink)}
.th-it p{margin:0 0 8px;font-size:15px;line-height:1.55;color:var(--ink);max-width:70ch}
.th-it p.th-lead{color:var(--ink)}
.th-it p em{font-style:normal;font-weight:600}
.th-it .fx{font-family:var(--f-mono);font-size:12.5px;line-height:1.5;color:var(--ink);background:var(--panel-2,#F3F6F8);border-left:3px solid var(--accent);border-radius:0 var(--radius) var(--radius) 0;padding:7px 10px;margin:2px 0 8px}
.th-row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px 18px}
.th-more{flex:1 1 100%;order:2}
.th-more>summary{cursor:pointer;font-size:13.5px;font-weight:600;color:var(--accent);list-style:none;padding:2px 0;display:inline-block}
.th-more>summary::-webkit-details-marker{display:none}
.th-more>summary::before{content:"+ "}.th-more[open]>summary::before{content:"− "}
.th-more[open]{padding-top:4px}
.th-more p{font-size:14.5px;color:var(--ink-2)}
.th-it .tip{border-left:3px solid var(--accent);background:var(--panel-2,#F3F6F8);padding:8px 12px;margin:4px 0 4px;font-size:14px;line-height:1.5;color:var(--ink-2)}
.th-it .tip b{display:block;font-family:var(--f-mono);font-size:10.5px;font-weight:500;letter-spacing:.07em;text-transform:uppercase;color:var(--accent);margin-bottom:2px}
.th-it .sim{font-size:13.5px;font-weight:600;color:var(--accent);background:none;border:0;padding:2px 0;cursor:pointer;order:1}
.th-it .sim:hover{text-decoration:underline}
.th-it .sim:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
body.depth-instructor .th-it p{font-size:17px}body.depth-instructor .th-it h3{font-size:20px}
.tstep{background:var(--sheet);border:1px solid var(--rule);border-radius:var(--radius-lg);padding:14px 16px;max-width:860px}
.tstep .th{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.tstep .n{font-family:var(--f-mono);font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}
.tstep .dots{display:flex;gap:6px;flex-wrap:wrap}
.tstep .dots button{width:10px;height:10px;border-radius:50%;border:1.5px solid var(--ink-3);background:transparent;padding:0;cursor:pointer;min-height:0}
.tstep .dots button.on{background:var(--accent);border-color:var(--accent)}
.tstep .q{font-family:var(--f-display);font-stretch:92%;font-weight:650;font-size:17px;line-height:1.35;color:var(--ink);margin:0 0 10px}
.tstep .ins{display:flex;flex-wrap:wrap;gap:10px 16px;margin:0 0 10px;align-items:flex-end}
.tstep .ins label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--ink-2)}
.tstep .ins input{font-family:var(--f-mono);font-size:15px;width:120px;padding:7px 9px;border:1px solid var(--rule);border-radius:var(--radius);background:var(--sheet);color:var(--ink)}
.tstep .ins input.right{border-color:var(--ok);background:var(--ok-wash)}
.tstep .ins input.wrong{border-color:var(--warning);background:var(--warning-wash)}
.tstep .opts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}
.tstep .opts button{font-size:14px;background:var(--sheet);border:1px solid var(--rule);border-radius:var(--radius);padding:9px 11px;cursor:pointer;color:var(--ink);text-align:left;line-height:1.35}
.tstep .opts button:hover{border-color:var(--ink)}
.tstep .opts button.right{border-color:var(--ok);background:var(--ok-wash)}
.tstep .opts button.wrong{border-color:var(--warning);background:var(--warning-wash)}
.tstep .fb{display:block;font-size:14px;line-height:1.5;color:var(--ink-2);margin:2px 0 8px}
.tstep .fb:empty{display:none}
.tstep .fb.ok{color:var(--ok)}
.tstep .nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--rule-2);padding-top:10px;margin-top:4px}
.tstep .nav .sp{flex:1}
@media (max-width:520px){.tstep .opts{grid-template-columns:minmax(0,1fr)}.tstep .ins input{width:104px}.th-it{grid-template-columns:26px minmax(0,1fr);gap:0 10px;padding:12px}}
.take{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:0 36px;max-width:1100px}
.take li{padding:12px 0 12px 28px;border-bottom:1px solid var(--rule-2);position:relative;font-size:15px;line-height:1.5}
.take li::before{content:"";position:absolute;left:4px;top:19px;width:10px;height:10px;border-radius:50%;border:2px solid var(--accent)}
.take li b{font-weight:600}
.maid{border:1px solid var(--rule);border-left:3px solid var(--accent);border-radius:0 var(--radius-lg) var(--radius-lg) 0;background:var(--sheet);padding:14px 18px;max-width:80ch;margin-top:16px}
.maid .k{display:block;font-family:var(--f-mono);font-size:11px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:4px}
.maid b{display:block;font-family:var(--f-display);font-stretch:92%;font-weight:700;font-size:20px;color:var(--ink);line-height:1.25}
.maid p{margin:6px 0 0;color:var(--ink-2);font-size:14.5px;line-height:1.55}
body.depth-instructor .maid b{font-size:24px}
body.depth-instructor .tstep .q{font-size:20px}
`;
const sty=document.createElement('style'); sty.textContent=css; document.head.appendChild(sty);
const t2=(en,no)=>({en,no});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function build(cfg){
  const {L}=LAB, el=id=>document.getElementById(id), D=cfg.data, spec=cfg.spec||{};
  const CH=cfg.chapters.map(k=>D.CHAPTERS[k]);
  const course=COURSE.mount({chapters:CH}); window.ATPLCOURSE=course;
  const vpSel='#'+(cfg.vp||'acVp');
  const show=(ck,sk)=>{ course.go(ck,sk,{scroll:true}); };
  /* Key concepts: one card per step */
  /* a card picture taken from the step's own drawing, when the data has no hand-drawn illustration */
  const thumbs={}; const thumb=(c,s)=>()=>{ const key=c.k+'.'+s.k+'.'+(LAB.lang||'en'); if(!thumbs[key]){ try{ const cv=document.createElement('canvas'), w=640, h=400; cv.width=w; cv.height=h; const g=cv.getContext('2d'), U=COURSE.U, fs=U.fs; U.fs=1.05;
      const S=JSON.parse(JSON.stringify(c.S)); s.draw(g,w,h,S,{U,L,nf:LAB.nf,t2,EARTH:COURSE.EARTH,ph:false,tm:2.5,a:1,fs:1,W:w,H:h,step:s,chapter:c}); U.fs=fs; thumbs[key]=cv.toDataURL('image/webp',.8); }catch(e){ thumbs[key]=''; } }
    return thumbs[key]?`<img class="kth" src="${thumbs[key]}" alt="" aria-hidden="true">`:''; };
  const plain=h=>String(h||'').replace(/<[^>]+>/g,''), first=h=>{ const p=plain(h), m=p.match(/^.*?[.!?](\s|$)/); return m?m[0].trim():p; };
  const cards=[]; CH.forEach(c=>{ if(CH.length>1) cards.push({grp:c.t,sub:c.d});
    c.steps.forEach(s=>{ const ck=(D.CARDKEY&&D.CARDKEY[s.k])||s.k, cd=D.CARD[s.k]||D.CARD[ck]||[{en:first(s.d.en),no:first(s.d.no)},s.fx], ill=D.ILL[s.k]||D.ILL[ck]||thumb(c,s); cards.push({k:ck,t:s.t,d:cd[0],dd:cd[1],ill,see:s.look,click:()=>course.go(c.k,s.k),to:vpSel});
      (spec.extra||[]).filter(x=>x.after===s.k).forEach(x=>cards.push({k:x.k,t:x.t,d:x.d,dd:x.dd,ill:x.ill||ill,see:s.look,click:()=>course.go(c.k,s.k),to:vpSel})); }); });
  if(el('kcGrid')&&cfg.cards!==false) KCS.render(el('kcGrid'),cards);
  /* The theory, step by step */
  const split2=h=>{ const m=String(h).match(/^([\s\S]+?[.!?:])\s+(?=[A-ZÆØÅ<«"(])/); return m?[m[1],String(h).slice(m[0].length)]:[String(h),'']; };
  function theory(){ const box=el('thList'); if(!box) return; let n=0, h='';
    CH.forEach(c=>{ if(CH.length>1) h+=`<li class="th-ch">${c.lo?`<span class="th-lo">EASA ${esc(c.lo)}</span>`:''}${esc(L(c.t))}</li>`;
      c.steps.forEach(s=>{ n++; const th=(spec.theory||{})[s.k]||{};
        const more=`<p>${L(s.d)}</p>`+(th.more||[]).map(p=>`<p>${L(p)}</p>`).join('')+(th.tip?`<div class="tip"><b>${esc(L(t2('In the exam and in the aircraft','På eksamen og i flyet')))}</b>${L(th.tip)}</div>`:'');
        h+=`<li class="th-it" id="th-${s.k}"><i>${n}</i><div><h3>${esc(L(s.t))}</h3>`+
          (s.fx?`<div class="fx">${L(s.fx)}</div>`:'')+
          `<div class="th-row">`+`<details class="th-more"><summary>${esc(L(t2('Explain','Forklar')))}</summary>${more}</details>`+
          `<button type="button" class="sim" data-c="${c.k}" data-s="${s.k}">${esc(L(t2('Show in the model','Vis i modellen')))} ↑</button></div></div></li>`; }); });
    box.innerHTML=h; }
  if(el('thList')) el('thList').addEventListener('click',e=>{ const b=e.target.closest('button.sim'); if(b) show(b.dataset.c,b.dataset.s); });
  /* Try it */
  const TASKS=spec.tasks||[]; let ti=0; const ansv={}, done={};
  const num=v=>parseFloat(String(v).replace(',','.'));
  function drawTask(){ const box=el('tstep'); if(!box||!TASKS.length) return; ti=Math.max(0,Math.min(TASKS.length-1,ti)); const t=TASKS[ti], n=TASKS.length, a=ansv[t.k];
    let h=`<div class="th"><span class="n">${L(t2('Task','Oppgave'))} ${ti+1} ${L(t2('of','av'))} ${n}</span><span class="dots">${TASKS.map((x,i)=>`<button type="button" data-i="${i}" class="${i===ti?'on':''}" aria-label="${L(t2('Task','Oppgave'))} ${i+1}"></button>`).join('')}</span></div><p class="q">${L(t.q)}</p>`;
    if(t.ins){ h+=`<div class="ins">${t.ins.map((x,j)=>{ const v=a&&a[j]; const ok=v!=null&&v!==''&&Math.abs(num(v)-x.v)<=x.tol; return `<label>${esc(L(x.lab))}<input type="text" inputmode="decimal" data-j="${j}" value="${v??''}" class="${done[t.k]?(ok?'right':'wrong'):''}" autocomplete="off"></label>`; }).join('')}<button type="button" class="btn pri sm" data-chk="1">${L(t2('Check','Sjekk'))}</button></div>`;
      h+=`<span class="fb${done[t.k]===1?' ok':''}">${done[t.k]?'<b>'+L(done[t.k]===1?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
    else { h+=`<div class="opts">${t.opts.map((o,j)=>`<button type="button" data-o="${j}" class="${a!=null&&j===t.c?'right':''}${a===j&&j!==t.c?' wrong':''}">${L(o)}</button>`).join('')}</div><span class="fb${a===t.c?' ok':''}">${a!=null?'<b>'+L(a===t.c?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
    h+=`<div class="nav">${t.go?`<button type="button" class="btn sm" data-go="1">${L(t2('Check it in the model','Sjekk i modellen'))} ↑</button>`:''}<span class="sp"></span><button type="button" class="btn sm" data-p="1" ${ti===0?'disabled':''}>← ${L(t2('Previous','Forrige'))}</button><button type="button" class="btn sm" data-n="1" ${ti===n-1?'disabled':''}>${L(t2('Next','Neste'))} →</button></div>`;
    box.innerHTML=h; }
  const tb=TASKS.length?el('tstep'):null;
  if(tb){ tb.addEventListener('input',e=>{ const i=e.target.closest('input'); if(!i) return; const t=TASKS[ti]; (ansv[t.k]=ansv[t.k]||[])[+i.dataset.j]=i.value; });
    tb.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.closest('input')){ const b=tb.querySelector('[data-chk]'); if(b) b.click(); } });
    tb.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const t=TASKS[ti];
      if(b.dataset.i!=null){ ti=+b.dataset.i; drawTask(); return; } if(b.dataset.p){ ti--; drawTask(); return; } if(b.dataset.n){ ti++; drawTask(); return; }
      if(b.dataset.go&&t.go){ const S=course.S(t.go[0]); if(S&&t.go[2]) Object.assign(S,t.go[2]); show(t.go[0],t.go[1]); return; }
      if(b.dataset.o!=null){ ansv[t.k]=+b.dataset.o; drawTask(); return; }
      if(b.dataset.chk){ const a=ansv[t.k]||[]; done[t.k]=t.ins.every((x,j)=>a[j]!=null&&a[j]!==''&&Math.abs(num(a[j])-x.v)<=x.tol)?1:2; drawTask(); } }); }
  /* text that follows the language */
  function texts(){
    if(el('kin')&&spec.kin) el('kin').innerHTML=L(spec.kin);
    if(el('tryLead')&&TASKS.length) el('tryLead').textContent=L(t2('Work it out first, then check it. Each task can set up the model so you can see why.','Regn det ut først, og sjekk så svaret. Hver oppgave kan sette opp modellen så du ser hvorfor.'));
    if(el('acLead')&&spec.model) el('acLead').innerHTML=L(spec.model);
    if(el('take')&&spec.take) el('take').innerHTML=spec.take.map(x=>`<li>${L(x)}</li>`).join('');
    if(el('maid')&&spec.maid) el('maid').innerHTML=`<span class="k">${esc(L(spec.maid.k))}</span><b>${L(spec.maid.b)}</b><p>${L(spec.maid.p)}</p>`;
    if(el('foot')&&spec.foot) el('foot').innerHTML=L(spec.foot);
    if(spec.cta){ let c=document.getElementById('atplCta'); if(!c){ c=document.createElement('p'); c.id='atplCta'; c.className='atpl-cta'; const lead=document.querySelector('.lhead [data-tx=lead]'); if(lead) lead.after(c); }
      c.innerHTML=`<a class="btn pri" href="${spec.cta.href}">${esc(L(spec.cta.t))} →</a><span>${esc(L(spec.cta.s))}</span>`; }
    theory(); drawTask(); }
  texts(); LAB.onLang(texts); document.addEventListener('labdepth',()=>setTimeout(texts,0));
  if(el('qbox')&&spec.quiz) LAB.quiz(el('qbox'),cfg.quizKey||'atpl',()=>LAB.shuffle(spec.quiz.slice()),Math.min(12,spec.quiz.length));
  return course;
}
/* static words used on every ATPL lab page */
if(window.LAB) LAB.add({},{'1 · Understand':'1 · Forstå','2 · Explore':'2 · Utforsk','3 · Test yourself':'3 · Test deg selv','Key concepts':'Nøkkelbegreper','The theory, step by step':'Teorien steg for steg',
  'The model':'Modellen','Try it':'Prøv selv','Key points':'Det viktigste','Test yourself':'Test deg selv','Applies to':'Gjelder','ALL AIRCRAFT':'ALLE FLY','Model and limitations':'Modell og begrensninger',
  'Each step with its key fact. Open “Explain” for the explanation in plain words.':'Hvert steg med det viktigste faktumet. Åpne «Forklar» for forklaringen med enkle ord.'});
window.ATPLLAB={build};
})();
