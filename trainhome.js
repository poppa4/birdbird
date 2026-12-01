/* NORDAP – shared home for the trainers (IFR trainer, Radio). Styles: trainhome.css.
   TRAINHOME.track(box, current, onPick)       the two tracks: Learn the basics / Refresher for pilots
   TRAINHOME.promise(box, items)               the three numbered steps under the lead
   TRAINHOME.guideBtn()                        markup for the "Guide me" button
   TRAINHOME.route(box, cfg)                   the trainer's front: picture + title on the left, the route on the right.
     The route is the whole course as legs (units) and waypoints (exercises), drawn like a flight plan:
     all legs in one strip, the chosen leg as a list of waypoints, the next one marked. Same on every trainer.
     cfg = {key, eyebrow, title:{en,no}, lead:{en,no}, img:{src,srcset,alt}, mode?:Element (moved in, e.g. the track switch),
            units:[{k, name, levels:[{id, name, done, d?}]}], next?:id, start(id), unitOf?(id),
            tabs:[{k, label, run?()}]  (first tab is the route), acts:[{label, run(), pri?}], note?:{en,no}}
   TRAINHOME.guide(cfg)                        a short dialog: two or three questions, then one place to start
     cfg = {title, steps:[{id, q:{en,no}, sub?, opts:[{v, t:{en,no}, d:{en,no}}], when?(answers)}],
            result(answers) -> {t:{en,no}, why:{en,no}, plan?:[{en,no}], go:{label:{en,no}, run()}, alt?:{label, run()}}} */
(function(){
'use strict';
const L=o=>LAB.L(o);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TRACKS=[['basics',{en:'Learn the basics',no:'Lær det grunnleggende'}],['refresh',{en:'Refresher for pilots',no:'Oppfriskning for piloter'}]];

function track(box,cur,subs,onPick){ if(!box) return;
  box.setAttribute('role','tablist');
  box.innerHTML=TRACKS.map(([k,t])=>`<button type="button" role="tab" data-m="${k}" aria-selected="${cur===k}"><b>${esc(L(t))}</b><span>${esc(L(subs[k]))}</span></button>`).join('');
  box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{ if(b.dataset.m!==cur) onPick(b.dataset.m); }); }

function promise(box,items){ if(!box) return;
  box.innerHTML=items.map(([a,b],i)=>`<li><i>${i+1}</i><b>${esc(L(a))}</b><span>${esc(L(b))}</span></li>`).join(''); }

const ICON='<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.6 5.4 9.1 9.1 5.4 10.6 6.9 6.9z" fill="currentColor"/></svg>';
function guideBtn(id){ return `<button class="btn2 thgbtn lg" type="button" id="${id||'thGuide'}" aria-haspopup="dialog">${ICON}${esc(L({en:'Guide me',no:'Guide meg'}))}</button>`; }

let dlg=null;
function guide(cfg){
  if(!dlg){ dlg=document.createElement('dialog'); dlg.className='thg'; dlg.setAttribute('aria-labelledby','thgH'); document.body.appendChild(dlg);
    dlg.addEventListener('click',e=>{ if(e.target===dlg) dlg.close(); }); }
  const ans={}; let hist=[];
  const steps=()=>cfg.steps.filter(s=>!s.when||s.when(ans));
  const head=(i,n)=>`<div class="top"><span class="k">${esc(L(cfg.title))}</span><span class="bar" aria-hidden="true">${Array.from({length:n},(_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</span><button class="x" type="button" data-x aria-label="${esc(L({en:'Close',no:'Lukk'}))}">×</button></div>`;
  const wire=()=>{ dlg.querySelector('[data-x]').onclick=()=>dlg.close(); const bk=dlg.querySelector('[data-back]'); if(bk) bk.onclick=()=>{ const id=hist.pop(); delete ans[id]; draw(); }; };
  function draw(){
    const ss=steps(), s=ss.find(x=>ans[x.id]==null), n=ss.length+1;
    if(s){ const i=ss.indexOf(s);
      dlg.innerHTML=`<div class="in">${head(i,n)}<h2 id="thgH">${esc(L(s.q))}</h2>${s.sub?`<p class="sub">${esc(L(s.sub))}</p>`:''}
        <div class="opts">${s.opts.map(o=>`<button class="opt" type="button" data-v="${esc(o.v)}"><b>${esc(L(o.t))}</b>${o.d?`<span>${esc(L(o.d))}</span>`:''}</button>`).join('')}</div>
        ${hist.length?`<button class="back" type="button" data-back>← ${esc(L({en:'Back',no:'Tilbake'}))}</button>`:''}</div>`;
      dlg.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{ ans[s.id]=b.dataset.v; hist.push(s.id); draw(); });
      wire(); const f=dlg.querySelector('.opt'); if(f) f.focus(); return; }
    const r=cfg.result(ans);
    dlg.innerHTML=`<div class="in">${head(n-1,n)}<h2 id="thgH">${esc(L({en:'Start here',no:'Start her'}))}</h2>
      <div class="res"><b>${esc(L(r.t))}</b><p>${esc(L(r.why))}</p>${r.plan&&r.plan.length?`<ol>${r.plan.map(p=>`<li>${esc(L(p))}</li>`).join('')}</ol>`:''}</div>
      <div class="acts"><button class="btn2 pri" type="button" data-go>${esc(L(r.go.label))}</button>${r.alt?`<button class="btn2" type="button" data-alt>${esc(L(r.alt.label))}</button>`:''}</div>
      <button class="back" type="button" data-back>← ${esc(L({en:'Change my answers',no:'Endre svarene'}))}</button></div>`;
    dlg.querySelector('[data-go]').onclick=()=>{ dlg.close(); r.go.run(); };
    if(r.alt) dlg.querySelector('[data-alt]').onclick=()=>{ dlg.close(); r.alt.run(); };
    wire(); dlg.querySelector('[data-go]').focus();
    if(cfg.done) cfg.done(ans,r);
  }
  draw(); if(!dlg.open) dlg.showModal();
}

/* ---------- the route: one front for every trainer ---------- */
const RT={};
function route(box,cfg){ if(!box) return;
  const units=cfg.units.filter(u=>u.levels.length);
  const all=[].concat(...units.map(u=>u.levels));
  const nextId=cfg.next&&all.some(l=>l.id===cfg.next)?cfg.next:((all.find(l=>!l.done)||all[0]||{}).id);
  const uOf=id=>units.findIndex(u=>u.levels.some(l=>l.id===id));
  const st=RT[cfg.key]||(RT[cfg.key]={u:Math.max(0,uOf(nextId))});
  if(st.u>=units.length) st.u=0;
  const done=all.filter(l=>l.done).length, nextL=all.find(l=>l.id===nextId);
  const pad=n=>String(n).padStart(2,'0');
  const dif=d=>d?`<span class="rt-d" aria-label="${esc(L({en:'Difficulty',no:'Vanskelighet'}))} ${d}/3">${[1,2,3].map(i=>`<i class="${i<=d?'on':''}"></i>`).join('')}</span>`:'';
  const u=units[st.u];
  const legs=units.map((x,i)=>{ const n=x.levels.length, dn=x.levels.filter(l=>l.done).length, here=x.levels.some(l=>l.id===nextId);
    return `<button type="button" class="rt-leg${i===st.u?' on':''}${here?' nx':''}" data-u="${i}" aria-pressed="${i===st.u}" title="${esc(x.name)}"><span class="rt-ln">${pad(i+1)}</span><span class="rt-lt">${esc(x.name)}</span><span class="rt-lf" aria-hidden="true"><i style="width:${n?Math.round(dn/n*100):0}%"></i></span></button>`; }).join('');
  const wps=u.levels.map((l,i)=>{ const nx=l.id===nextId;
    return `<li class="rt-wp${l.done?' dn':''}${nx?' nx':''}"><button type="button" data-go="${esc(l.id)}"><span class="rt-nd" aria-hidden="true">${l.done?'<svg viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>':pad(i+1)}</span><span class="rt-wn">${esc(l.name)}</span>${dif(l.d)}<span class="rt-ws">${l.done?esc(L({en:'Done',no:'Ferdig'})):nx?`<em>${esc(L({en:'Next',no:'Neste'}))} →</em>`:''}</span></button></li>`; }).join('');
  const tabs=cfg.tabs.map((t,i)=>`<button type="button" role="tab" class="rt-tab" data-t="${i}" aria-selected="${i===0}">${esc(L(t.label))}</button>`).join('');
  const acts=(cfg.acts||[]).map((a,i)=>`<button type="button" class="rt-act${a.pri?' pri':''}" data-a="${i}">${esc(L(a.label))}</button>`).join('');
  box.innerHTML=`<div class="rt">
    <div class="rt-ph">${cfg.img?`<img src="${esc(cfg.img.src)}"${cfg.img.srcset?` srcset="${esc(cfg.img.srcset)}" sizes="(max-width:900px) 100vw, 42vw"`:''} alt="${esc(L(cfg.img.alt||{en:'',no:''}))}" decoding="async" fetchpriority="high">`:''}
      <div class="rt-hd"><span class="rt-eb">${esc(L(cfg.eyebrow||{en:'NORDAP · Training hub',no:'NORDAP · Treningshub'}))}</span><h1>${esc(L(cfg.title))}</h1>${cfg.lead?`<p>${esc(L(cfg.lead))}</p>`:''}<div class="rt-mode"></div></div></div>
    <div class="rt-main">
      <div class="rt-tabs" role="tablist">${tabs}</div>
      <div class="rt-sum"><span><b>${done}</b> / ${all.length} ${esc(L({en:'done',no:'gjort'}))}</span>${nextL?`<span class="rt-nxt">${esc(L({en:'Next',no:'Neste'}))}: <b>${esc(nextL.name)}</b></span>`:''}</div>
      <div class="rt-legs" role="group" aria-label="${esc(L({en:'Course',no:'Kurs'}))}">${legs}</div>
      <div class="rt-u"><span class="rt-uk">${esc(L({en:'Unit',no:'Del'}))} ${pad(st.u+1)} / ${pad(units.length)}</span><h2>${esc(u.name)}</h2><span class="rt-uc">${u.levels.length} ${esc(L(u.levels.length===1?{en:'exercise',no:'øvelse'}:{en:'exercises',no:'øvelser'}))}</span>
        <span class="rt-nav"><button type="button" data-step="-1" aria-label="${esc(L({en:'Previous unit',no:'Forrige del'}))}" ${st.u?'':'disabled'}>‹</button><button type="button" data-step="1" aria-label="${esc(L({en:'Next unit',no:'Neste del'}))}" ${st.u<units.length-1?'':'disabled'}>›</button></span></div>
      <ol class="rt-wps">${wps}</ol>
      <div class="rt-acts">${nextL?`<button type="button" class="rt-act pri" data-go="${esc(nextL.id)}">${esc(L(done?{en:'Continue',no:'Fortsett'}:{en:'Start',no:'Start'}))}: ${esc(nextL.name)}</button>`:''}${acts}</div>
    </div></div>${cfg.note?`<p class="rt-note">${esc(L(cfg.note))}</p>`:''}`;
  if(cfg.mode) box.querySelector('.rt-mode').appendChild(cfg.mode);
  box.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{ st.u=+b.dataset.u; route(box,cfg); const f=box.querySelector(`[data-u="${st.u}"]`); if(f) f.focus(); });
  box.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{ st.u=Math.max(0,Math.min(units.length-1,st.u+(+b.dataset.step))); route(box,cfg); });
  box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>cfg.start(b.dataset.go));
  box.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>cfg.acts[+b.dataset.a].run());
  box.querySelectorAll('.rt-tab').forEach(b=>b.onclick=()=>{ const t=cfg.tabs[+b.dataset.t]; if(t.run) t.run(); });
  const lw=box.querySelector('.rt-legs'), lg=box.querySelector('.rt-leg.on'); if(lw&&lg&&lw.scrollWidth>lw.clientWidth) lw.scrollLeft=Math.max(0,lg.offsetLeft-lw.offsetLeft-16);
}
window.TRAINHOME={track,promise,guideBtn,guide,route,esc};
})();
