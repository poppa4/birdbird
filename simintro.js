/* NORDAP – the way into a simulator (shared by the 3D cockpit trainers).
   A start screen over the cockpit while the 3D model loads: the aircraft, where you are, a progress line, and four ways to
   start (cold and dark, engines running, on the runway, in the air). The pick is remembered. Choosing one fades the screen
   and settles the view from a look out of the side window to the panel, as if you just sat down.
   SIMINTRO.mount({stage, title, sub, place, starts:[{k,t:{en,no},d:{en,no},icon}], def, L, progress:()=>0..1|null,
     onPick:k=>{}, pause:on=>{}, sound:on=>{}, view:{set:(y,p,z)=>{}, from:[y,p,z], to:[y,p,z]}, store:'bb-sim-…'})
   Deep links (a scenario in the address) skip the screen: the page simply does not mount it. */
(function(G){
'use strict';
const ICON={
  cold:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 6.5v5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  taxi:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M4 12h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 7l2 2M17 7l-2 2M7 17l2-2M17 17l-2-2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  runway:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21 10 3M16 21 14 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 6v2.5M12 11v2.5M12 16v2.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  air:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5 13.5 11V5a1.5 1.5 0 0 0-3 0v6L3 15.5V17l7.5-2.3V19l-2 1.4V22l3.5-1 3.5 1v-1.6l-2-1.4v-4.3L21 17z" fill="currentColor"/></svg>'
};
const CSS=`
.si{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:clamp(14px,3vw,40px);color:#E8EEF3;
  background:radial-gradient(120% 90% at 20% 10%,rgba(38,74,112,.5) 0,rgba(10,20,32,0) 60%),linear-gradient(160deg,rgba(12,24,38,.9) 0,rgba(8,17,27,.94) 70%);-webkit-backdrop-filter:blur(10px) saturate(.8);backdrop-filter:blur(10px) saturate(.8);
  transition:opacity .6s ease,visibility .6s;font-family:var(--f-body,system-ui,sans-serif)}
.si.out{opacity:0;visibility:hidden;pointer-events:none}
.si::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.35;
  background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:48px 48px;
  -webkit-mask-image:radial-gradient(80% 70% at 50% 40%,#000 0,transparent 100%);mask-image:radial-gradient(80% 70% at 50% 40%,#000 0,transparent 100%)}
.si .in{position:relative;width:min(1040px,100%);display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(18px,4vw,56px);align-items:center}
.si .k{font-size:12px;font-weight:650;letter-spacing:.14em;text-transform:uppercase;color:#8FB3D6}
.si h2{margin:10px 0 0;font-family:var(--f-display,inherit);font-stretch:86%;font-weight:760;font-size:clamp(30px,4.4vw,54px);line-height:1.02;letter-spacing:-.01em;color:#fff}
.si .sub{margin:12px 0 0;font-size:clamp(14px,1.3vw,16.5px);line-height:1.5;color:#B6C4D0;max-width:38ch}
.si .pl{margin-top:22px;display:flex;flex-wrap:wrap;gap:8px 18px;font-family:var(--f-mono,ui-monospace,monospace);font-size:12.5px;color:#9FB1C1}
.si .pl b{color:#E8EEF3;font-weight:500}
.si .ld{margin-top:26px;max-width:340px}
.si .ld span{display:flex;justify-content:space-between;font-size:12.5px;color:#8FA2B3}
.si .ld i{display:block;height:2px;margin-top:8px;background:rgba(255,255,255,.12);border-radius:2px;overflow:hidden}
.si .ld i b{display:block;height:100%;width:0;background:linear-gradient(90deg,#5FA8E8,#BFE0FF);transition:width .3s ease}
.si.ready .ld span em{color:#7FD39B;font-style:normal}
.si .cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.si .ch{font-size:13px;color:#8FA2B3;margin:0 0 10px 2px}
.si button.c{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:flex;flex-direction:column;gap:6px;min-height:128px;padding:16px 16px 15px;border-radius:10px;
  background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.12);transition:background .15s,border-color .15s,transform .15s}
.si button.c:hover{background:rgba(255,255,255,.08);border-color:rgba(191,224,255,.45);transform:translateY(-1px)}
.si button.c:focus-visible{outline:2px solid #BFE0FF;outline-offset:2px}
.si button.c.def{background:rgba(95,168,232,.14);border-color:rgba(127,190,245,.65)}
.si button.c svg{width:22px;height:22px;color:#BFE0FF}
.si button.c b{font-family:var(--f-display,inherit);font-stretch:92%;font-size:18px;font-weight:680;color:#fff;line-height:1.15;margin-top:4px}
.si button.c span{font-size:13px;line-height:1.4;color:#AEBDCA}
.si button.c em{position:absolute;right:12px;top:12px;font-style:normal;font-size:11px;font-weight:650;letter-spacing:.04em;color:#0C1826;background:#BFE0FF;border-radius:3px;padding:2px 6px}
.si button.c kbd{position:absolute;right:12px;bottom:10px;font-family:var(--f-mono,monospace);font-size:11px;color:#6F8395}
.si .snd{display:flex;align-items:center;gap:10px;margin:14px 2px 0;font-size:14px;color:#DCE5EC;cursor:pointer;flex-wrap:wrap}
.si .snd input{appearance:none;-webkit-appearance:none;width:36px;height:20px;border-radius:10px;background:rgba(255,255,255,.18);position:relative;cursor:pointer;margin:0;transition:background .15s;flex:0 0 auto}
.si .snd input::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
.si .snd input:checked{background:#5FA8E8}.si .snd input:checked::after{left:18px}
.si .snd input:focus-visible{outline:2px solid #BFE0FF;outline-offset:2px}
.si .snd small{font-size:12.5px;color:#8FA2B3}
.si button.c.wait{cursor:progress}
.si button.c.wait::after{content:"";position:absolute;inset:-1px;border-radius:10px;border:2px solid transparent;border-top-color:#BFE0FF;animation:sispin 1s linear infinite}
@keyframes sispin{to{transform:rotate(360deg)}}
@media (max-width:760px){.si{align-items:flex-start;overflow:auto}.si .in{grid-template-columns:minmax(0,1fr);gap:18px}.si .ld{margin-top:16px}.si .pl{margin-top:14px}
  .si button.c{min-height:0;padding:12px 13px}.si button.c b{font-size:16px}.si button.c kbd{display:none}}
@media (max-width:380px){.si .cards{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.si,.si *{transition:none!important;animation:none!important}}`;
let css=false;
function mount(o){
  if(!css){ const s=document.createElement('style'); s.textContent=CSS; document.head.appendChild(s); css=true; }
  const L=o.L||(x=>x.en), T=(en,no)=>L({en,no});
  let last=null; try{ last=localStorage.getItem(o.store); }catch(e){}
  const def=o.starts.some(s=>s.k===last)?last:o.def; let sndOn=true;
  const el=document.createElement('div'); el.className='si'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label',L(o.title));
  const render=()=>{
    el.innerHTML=`<div class="in"><div><div class="k">${T('NORDAP simulator','NORDAP simulator')}</div><h2>${L(o.title)}</h2><p class="sub">${L(o.sub)}</p>
      <div class="pl">${(o.place||[]).map(p=>`<span>${L(p.k)} <b>${L(p.v)}</b></span>`).join('')}</div>
      <div class="ld"><span><span class="lt">${T('Preparing the cockpit','Gjør klar cockpiten')}</span><em class="pc"></em></span><i><b></b></i></div></div>
      <div><p class="ch">${T('How do you want to start?','Hvordan vil du starte?')}</p><div class="cards">${o.starts.map((s,i)=>`<button type="button" class="c${s.k===def?' def':''}" data-k="${s.k}">${ICON[s.icon]||''}<b>${L(s.t)}</b><span>${L(s.d)}</span>${s.k===def?`<em>${s.k===last?T('Last time','Sist'):T('Recommended','Anbefalt')}</em>`:''}<kbd>${i+1}</kbd></button>`).join('')}</div>${o.sound?`<label class="snd"><input type="checkbox" ${sndOn?'checked':''}><span>${T('Cockpit sound','Lyd i cockpiten')}</span><small>${T('engines, airflow and switches','motorer, luftstrøm og brytere')}</small></label>`:''}</div></div>`;
    const cb=el.querySelector('.snd input'); if(cb) cb.onchange=()=>{ sndOn=cb.checked; };
    el.querySelectorAll('button.c').forEach(b=>b.onclick=()=>pick(b.dataset.k,b));
  };
  render(); o.stage.appendChild(el); if(o.pause) o.pause(true);
  const bar=()=>el.querySelector('.ld i b'), pc=()=>el.querySelector('.pc'), lt=()=>el.querySelector('.lt');
  let ready=false, want=null, done=false;
  const poll=()=>{ if(done) return; const p=o.progress?o.progress():null; const v=p==null?1:Math.max(0,Math.min(1,p));
    if(bar()) bar().style.width=Math.round(v*100)+'%'; if(pc()) pc().textContent=v>=1?T('Ready','Klar'):Math.round(v*100)+' %';
    if(v>=1&&!ready){ ready=true; el.classList.add('ready'); if(lt()) lt().textContent=T('Cockpit ready','Cockpiten er klar'); if(want) go(want); }
    requestAnimationFrame(poll); };
  requestAnimationFrame(poll);
  const key=e=>{ if(done) return; const n=+e.key; if(n>=1&&n<=o.starts.length){ const b=el.querySelectorAll('button.c')[n-1]; pick(b.dataset.k,b); e.preventDefault(); }
    if(e.key==='Enter'&&document.activeElement&&!document.activeElement.closest('.si')){ const b=el.querySelector('button.c.def'); if(b){ pick(b.dataset.k,b); e.preventDefault(); } } };
  document.addEventListener('keydown',key,true);
  function pick(k,b){ if(done) return; want=k; try{ localStorage.setItem(o.store,k); }catch(e){}
    if(!ready){ el.querySelectorAll('button.c').forEach(x=>x.classList.toggle('wait',x===b)); return; } go(k); }
  function go(k){ if(done) return; done=true; document.removeEventListener('keydown',key,true);
    o.onPick(k); if(o.sound) o.sound(sndOn);
    const V=typeof o.view==='function'?o.view():o.view; if(V&&V.set&&V.from&&V.to){ settle(V); }
    if(o.pause) o.pause(false);
    el.classList.add('out'); setTimeout(()=>el.remove(),700); }
  /* the view settles from the side window to the panel: eased, about 2.6 s, any touch or drag takes over at once */
  function settle(V){ const t0=performance.now(), D=2600, [y0,p0,z0]=V.from, [y1,p1,z1]=V.to; let stop=false;
    const halt=()=>{ stop=true; }; o.stage.addEventListener('pointerdown',halt,{once:true,capture:true}); addEventListener('wheel',halt,{once:true,capture:true});
    V.set(y0,p0,z0);
    const f=t=>{ if(stop) return; const u=Math.min(1,(t-t0)/D), e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
      V.set(y0+(y1-y0)*e,p0+(p1-p0)*e,z0+(z1-z0)*e); if(u<1) requestAnimationFrame(f); else if(V.end) V.end(); };
    setTimeout(()=>requestAnimationFrame(f),250); }
  return {el,relabel:()=>{ if(!done) render(); }};
}
G.SIMINTRO={mount};
})(window);
