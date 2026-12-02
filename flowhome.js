/* NORDAP – flowhome.js: the start page of the flow trainer (flows.html).
   You arrive on a calm overview in the same style as the Training hub, not in a cockpit full of numbers:
   continue (or start) with one aircraft, be guided, put a flow on your own cockpit or manual, browse other pilots' flows,
   or pick any aircraft. The trainer opens clean; the flow appears when you play or practise it (flows.js).
   Links that point into the trainer (#ac=, #f=, #flow=, #lib, room=, #app) skip this page. Back returns here. */
(function(){
'use strict';
const $=id=>document.getElementById(id), L=o=>LAB.L(o), T=(en,no)=>({en,no}), esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const home=$('fhome'), A=window.BBFLOWAC; if(!home||!A) return;
const DEEP=/#(ac=|f=|flow=|lib|app|how)|room=/;
const lastAc=()=>{ let v=''; try{ v=localStorage.getItem('bb-flows-ac')||''; }catch(e){} return A.get(v)?v:'a320'; };
const been=()=>{ try{ return !!localStorage.getItem('bb-flows-last'); }catch(e){ return false; } };
const imgOf=a=>a&&a.img&&a.img.lo?a.img.lo:'';

function show(on){ document.body.classList.toggle('fh-home',on); home.hidden=!on; }
function go(fn){ show(false); if(location.hash!=='#app') history.pushState(null,'','#app'); const run=()=>{ const B=window.BBFLOWS; if(!B) return setTimeout(run,80); fn(B); }; run();
  const app=$('app'); if(app) app.scrollIntoView({block:'start'}); }

function render(){ const ac=A.get(lastAc()), back=been();
  const grp=A.groups.filter(g=>g.list.length);
  home.innerHTML=`
  <div class="fhm-grid">
    <div class="fhm-feat">
      <img src="img/front/flow-a320-1400.webp" srcset="img/front/flow-a320-800.webp 800w, img/front/flow-a320-1400.webp 1400w" sizes="(max-width:900px) 100vw, 66vw" alt="" decoding="async">
      <div class="fhm-tx">
        <small>${esc(L(back?T('Continue','Fortsett'):T('Start here','Start her')))} · ${esc(ac.name)}</small>
        <h2>${esc(L(back?T('Pick up where you left off','Fortsett der du slapp'):T('Learn your first flow','Lær din første flow')))}</h2>
        <p>${esc(L(T('The cockpit opens clean. Press Play flow to watch it, then practise it and do it from memory.','Cockpiten åpner seg ren. Trykk Play flow for å se den, så øver du og gjør den etter hukommelsen.')))}</p>
        <div class="fhm-act"><button type="button" class="fhm-btn" data-go="open">${esc(L(T('Open the trainer','Åpne treneren')))}</button><button type="button" class="fhm-lnk" data-go="guide">${esc(L(T('Guide me step by step','Guide meg steg for steg')))} →</button></div>
      </div>
    </div>
    <aside class="fhm-side">
      <div class="fhm-how"><b>${esc(L(T('How it works','Slik fungerer det')))}</b>
        <ol><li><i>1</i><span><b>Play flow</b><small>${esc(L(T('Watch the path on the panel','Se veien over panelet')))}</small></span></li>
        <li><i>2</i><span><b>${esc(L(T('Practise','Øv')))}</b><small>${esc(L(T('Tap each step, with hints','Trykk hvert steg, med hint')))}</small></span></li>
        <li><i>3</i><span><b>${esc(L(T('From memory','Etter hukommelsen')))}</b><small>${esc(L(T('Alone, or as PF and PM with a partner','Alene, eller som PF og PM med en partner')))}</small></span></li></ol></div>
      <button type="button" class="fhm-own" data-go="own"><b>${esc(L(T('Your own cockpit','Din egen cockpit')))}</b><span>${esc(L(T('A photo of your panel, or flows read from your manual (PDF)','Et bilde av panelet ditt, eller flows lest fra manualen din (PDF)')))}</span><em aria-hidden="true">+</em></button>
      <button type="button" class="fhm-lib" data-go="lib"><b>${esc(L(T('Flow library','Flow-bibliotek')))}</b><span>${esc(L(T('Flows other pilots have shared','Flows andre piloter har delt')))}</span><em aria-hidden="true">→</em></button>
    </aside>
  </div>
  <div class="fhm-h"><h2>${esc(L(T('Pick your aircraft','Velg flytype')))}</h2><span>${esc(L(T('Every cockpit has the same buttons and the same three steps.','Alle cockpitene har de samme knappene og de samme tre stegene.')))}</span></div>
  <div class="fhm-acs">${grp.map(g=>g.list.map(a=>`<button type="button" class="fhm-ac${a.id===ac.id?' on':''}" data-ac="${esc(a.id)}">${imgOf(a)?`<img src="${esc(imgOf(a))}" alt="" loading="lazy" decoding="async">`:'<span class="ph"></span>'}<span class="nm"><b>${esc(a.name)}</b><small>${esc(L(g))}</small></span></button>`).join('')).join('')}
    <button type="button" class="fhm-ac fhm-req" data-reqplane="flows" data-reqplane-keep><span class="nm"><b>${esc(L(T('Request your aircraft','Be om din flytype')))}</b><small>${esc(L(T('Send pictures and documents, and we build it','Send bilder og dokumenter, så bygger vi den')))}</small></span><em aria-hidden="true">+</em></button>
  </div>`;
}
home.addEventListener('click',e=>{ const b=e.target.closest('[data-go],[data-ac]'); if(!b) return;
  if(b.dataset.ac) return go(B=>B.openAc(b.dataset.ac));
  const k=b.dataset.go;
  if(k==='open') go(B=>B.openAc(lastAc()));
  else if(k==='guide') go(B=>B.openAc(lastAc()).then(()=>B.guide()));
  else if(k==='own') go(B=>B.ownDialog());
  else if(k==='lib') go(()=>window.BBFLOWLIB&&window.BBFLOWLIB.browse()); });
/* back to this page from the trainer */
{ const top=document.querySelector('#app .ftop'); if(top&&!$('fhback')){ const b=document.createElement('button'); b.type='button'; b.id='fhback'; b.className='fhback'; top.prepend(b);
  const lab=()=>{ b.textContent='← '+L(T('All aircraft','Alle fly')); }; lab(); new MutationObserver(lab).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  b.onclick=()=>{ history.pushState(null,'',location.pathname); show(true); render(); scrollTo({top:0}); }; } }
addEventListener('popstate',()=>{ const h=!location.hash; show(h); if(h) render(); });
new MutationObserver(()=>{ if(!home.hidden) render(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const start=!DEEP.test(location.hash); show(start); if(start) render();
})();
