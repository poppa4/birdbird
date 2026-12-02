/* NORDAP – fpkit.js: the shared frame of the Flight planning labs (fp-vfr, fp-ifr, fp-fuel, fp-brief; EASA 033).
   Same parts and the same look as the other labs (massbalance.html is the pattern):
   one dark figure with view tabs, a readout chip, a legend and "what you're seeing"; Controls in groups that follow the view;
   Scenarios; Try it tasks; Key concepts ladder with "Show in the model"; Deep dive folds; Key points with a memory aid;
   the quiz; and a core picture that steps through the lab's own views.
   A lab calls FPK.lab(cfg). Its view drawers get (g, W, top, S, K) and return the y where the drawing ends.
   K holds the drawing helpers (txt, line, poly, dot, tw, tag, arrow, box, pill, rr, C, FS, ph). Own design; teaching values only. */
(function(){
'use strict';
if(!window.LAB) return;
const {L,el,nf}=LAB, t2=(en,no)=>({en,no});
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const MONO='"IBM Plex Mono", ui-monospace, monospace', SANS='"Public Sans", system-ui, sans-serif';
const C={txt:'#EEF2F5',mut:'#8E99A4',dim:'#5E6D7C',grid:'rgba(200,215,225,.10)',axis:'rgba(214,226,236,.35)',red:'#EC5A47',ok:'#71CC93',amb:'#F0B440',blue:'#7FCBE8',vio:'#C9B6F2',
  sea:'#16324A',land:'#24352B',hi:'#3A4A36',paper:'#E9ECE3'};
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,k)=>a+(b-a)*k;
const depth=()=>document.body.classList.contains('depth-short')?'short':document.body.classList.contains('depth-instructor')?'instructor':'deep';
const deepOn=()=>depth()!=='short';
const tr=x=>x==null?'':typeof x==='string'?x:L(x);
/* every {en,no} label that goes through LAB.T must be in the dictionary */
const reg=x=>{ if(x&&typeof x==='object'&&x.en) LAB.add({},{[x.en]:x.no}); return x&&typeof x==='object'?x.en:x; };

/* ---------------- drawing helpers (one set per canvas draw; FS and the width are per draw) ---------------- */
function helpers(){
  const K={C,MONO,SANS,FS:1,W:800,ph:false,clamp,lerp,L,nf,t2,deepOn};
  K.font=(sz,wt,f)=>`${wt||500} ${Math.round(sz*K.FS*10)/10}px ${f||MONO}`;
  K.txt=(g,s,x,y,col,al,sz,wt,f)=>{ g.font=K.font(sz||11,wt,f); g.fillStyle=col||C.txt; g.textAlign=al||'left'; g.textBaseline='alphabetic'; g.fillText(s,x,y); g.textAlign='left'; };
  K.line=(g,x1,y1,x2,y2,col,w,dash)=>{ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.setLineDash([]); };
  K.poly=(g,pts,col,w,dash,close,fill)=>{ g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y)); if(close) g.closePath(); if(fill){ g.fillStyle=fill; g.fill(); } if(col){ g.strokeStyle=col; g.lineWidth=w||1; g.setLineDash(dash||[]); g.stroke(); g.setLineDash([]); } };
  K.dot=(g,x,y,r,fill,stroke,w)=>{ g.beginPath(); g.arc(x,y,r,0,Math.PI*2); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=w||1.5; g.stroke(); } };
  K.tw=(g,s,sz,wt,f)=>{ g.font=K.font(sz,wt,f); return g.measureText(s).width; };
  K.rr=(g,x,y,w,h,r)=>{ g.beginPath(); g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h); };
  K.tag=(g,s,x,y,col,al,sz,bg)=>{ const z=sz||10.5, w=K.tw(g,s,z,600,SANS)+10, h=z*K.FS+7; let bx=al==='right'?x-w:al==='center'?x-w/2:x; bx=clamp(bx,2,K.W-w-2);
    g.fillStyle=bg||'rgba(10,14,18,.86)'; K.rr(g,bx,y-h/2,w,h,3); g.fill(); K.txt(g,s,bx+5,y+z*K.FS*0.36,col,'left',z,600,SANS); return {x:bx,w,h}; };
  K.arrow=(g,x0,y0,x1,y1,col,w)=>{ const a=Math.atan2(y1-y0,x1-x0), hs=Math.max(6,(w||2)*3.2); g.strokeStyle=col; g.fillStyle=col; g.lineWidth=w||2; g.lineCap='round';
    g.beginPath(); g.moveTo(x0,y0); g.lineTo(x1-Math.cos(a)*hs*.6,y1-Math.sin(a)*hs*.6); g.stroke(); g.lineCap='butt';
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x1-hs*Math.cos(a-.42),y1-hs*Math.sin(a-.42)); g.lineTo(x1-hs*Math.cos(a+.42),y1-hs*Math.sin(a+.42)); g.closePath(); g.fill(); };
  K.box=(g,x,y,w,h,fill,stroke,lw)=>{ if(fill){ g.fillStyle=fill; g.fillRect(x,y,w,h); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=lw||1; g.strokeRect(x+.5,y+.5,w-1,h-1); } };
  K.panel=(g,x,y,w,h,bd,bg)=>{ g.fillStyle=bg||'rgba(9,14,19,.78)'; K.rr(g,x,y,w,h,6); g.fill(); g.strokeStyle=bd||'rgba(255,255,255,.14)'; g.lineWidth=1; g.stroke(); };
  /* a table: cols [{h, w (share), al}], rows [[cell | {s, c, b}]]; returns its height */
  K.table=(g,x,y,w,cols,rows,o)=>{ o=o||{}; const rh=(o.rh||24)*K.FS, sz=o.size||10.5; let cx=x; const xs=cols.map(c=>{ const a=cx; cx+=c.w*w; return a; });
    K.panel(g,x,y,w,rh*(rows.length+1)+6,o.bd,o.bg||'rgba(5,9,13,.86)');
    cols.forEach((c,i)=>{ if(o.hl===i){ g.fillStyle='rgba(240,180,64,.10)'; g.fillRect(xs[i],y+2,c.w*w,rh*(rows.length+1)+2); }
      K.txt(g,c.h,xs[i]+(c.al==='right'?c.w*w-7:7),y+rh*.68,C.mut,c.al==='right'?'right':'left',sz-1,600,SANS); });
    K.line(g,x+4,y+rh+2,x+w-4,y+rh+2,'rgba(255,255,255,.18)',1);
    rows.forEach((r,j)=>{ if(o.hr===j){ g.fillStyle='rgba(127,203,232,.10)'; g.fillRect(x+2,y+rh*(j+1)+3,w-4,rh); }
      r.forEach((v,i)=>{ const cell=v&&typeof v==='object'?v:{s:v}; K.txt(g,String(cell.s),xs[i]+(cols[i].al==='right'?cols[i].w*w-7:7),y+rh*(j+1)+rh*.72,cell.c||C.txt,cols[i].al==='right'?'right':'left',sz,cell.b?700:500); }); });
    return rh*(rows.length+1)+6; };
  /* a wrapped text block; returns the y after it */
  K.para=(g,s,x,y,w,col,sz,wt,f,lh)=>{ g.font=K.font(sz||11,wt,f||SANS); const words=String(s).split(' '); let ln='', yy=y; const LH=(lh||1.42)*(sz||11)*K.FS;
    words.forEach(wd=>{ const t=ln?ln+' '+wd:wd; if(g.measureText(t).width>w&&ln){ K.txt(g,ln,x,yy,col,'left',sz,wt,f||SANS); ln=wd; yy+=LH; } else ln=t; }); if(ln){ K.txt(g,ln,x,yy,col,'left',sz,wt,f||SANS); yy+=LH; } return yy; };
  return K; }

/* ---------------- the lab ---------------- */
function lab(cfg){
  const K=helpers(), S=Object.assign({mode:cfg.views[0][0]},cfg.S);
  const vp=el('xvp'), cv=el('xcv'); const ST=LAB.fit(cv,()=>draw(),2);
  const prep=(W)=>{ K.W=W; K.ph=W<760; K.FS=depth()==='instructor'?1.12:W<520?0.88:1; };
  function draw(){ if(!ST.w) return; const g=ST.ctx, W=ST.w, H=ST.h; g.setTransform(ST.dpr,0,0,ST.dpr,0,0); g.clearRect(0,0,W,H); prep(W);
    const chip=el('chip'); let top=12; if(chip&&getComputedStyle(chip).position==='absolute'&&chip.offsetHeight) top=chip.offsetTop+chip.offsetHeight+14;
    const end=(cfg.draw[S.mode]||cfg.draw[cfg.views[0][0]])(g,W,top,S,K);
    const want=Math.round(end+12); if(Math.abs(want-H)>3) cv.style.height=want+'px'; }

  /* readout, legend, what you're seeing */
  function readout(){ el('chip').innerHTML=(cfg.chip(S,K)||[]).map(([i,b,c])=>`<span><i>${tr(i)}</i><b${c?` class="${c}"`:''}>${b}</b></span>`).join('');
    const v=cfg.views.find(v=>v[0]===S.mode); el('xsv').textContent=v?L(v[1]):''; }
  function legend(){ el('vleg').innerHTML=(cfg.legend(S,K)||[]).map(([c,t,k])=>`<span><i class="${k||''}" style="--c:${c}"></i>${tr(t)}</span>`).join(''); }
  function see(){ el('xsee').innerHTML=tr(cfg.see(S,K)); }
  function adv(){ if(!cfg.adv) return; cfg.adv.forEach((a,i)=>{ const b=el('xadv'+i); if(b) b.innerHTML=a.ro(S,K).map(([k,v])=>`<div class="rrow"><span>${tr(k)}</span><b>${v}</b></div>`).join(''); }); }

  /* views */
  const tabs=el('vtabs');
  function drawTabs(){ tabs.innerHTML=cfg.views.map(([k,t])=>`<button type="button" role="tab" data-v="${k}" class="${k===S.mode?'on':''}" aria-selected="${k===S.mode}">${L(t)}</button>`).join(''); }
  tabs.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setMode(b.dataset.v); });
  function setMode(m){ if(!cfg.views.some(v=>v[0]===m)) m=cfg.views[0][0]; S.mode=m; buildCtl(); drawTabs(); upd(); }

  /* controls: groups in the panel, each shown for the views it lists */
  const panel=el('xpanel'), sum=panel.querySelector('summary'); const sl={};
  reg(t2('Controls','Kontroller')); reg(t2('Scenarios','Scenarier')); reg(t2('Advanced','Avansert'));
  function buildCtl(){ panel.querySelectorAll('.xsec').forEach(d=>d.remove()); let after=sum;
    const sec=(h,pv,deep)=>{ const d=document.createElement('details'); d.className='xsec'+(deep?' deep':''); d.open=!deep; if(pv) d.dataset.pv=pv; d.innerHTML=`<summary>${L(h)}</summary><div></div>`; after.after(d); after=d; return d.lastElementChild; };
    cfg.ctl.forEach(grp=>{ const box=sec(grp.h,grp.pv,grp.deep);
      grp.items.forEach(it=>{ if(it.when&&!it.when(S)) return;
        if(it.seg){ const lb=document.createElement('div'); lb.className='ctl'; lb.innerHTML=`<label><span>${L(it.label)}</span></label><div class="segbox"></div>`; box.appendChild(lb);
          sl[it.k]=LAB.seg(lb.querySelector('.segbox'),it.seg.map(([v,t])=>[v,reg(t)]),S[it.k],v=>{ const n=it.num?parseFloat(v):v; S[it.k]=n; if(it.on) it.on(n,S); upd(); if(it.rebuild) buildCtl(); }); return; }
        sl[it.k]=LAB.slider(box,{label:reg(it.label),min:it.min,max:it.max,step:it.step,v:S[it.k],f:v=>it.f(v,S),on:v=>{ S[it.k]=v; if(it.on) it.on(v,S,sync); upd(); }}); }); });
    const pre=sec(t2('Scenarios','Scenarier')); pre.className='pre'; pre.id='pre';
    pre.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setS(cfg.scn[S.mode][+b.dataset.s][1]); });
    (cfg.adv||[]).forEach((a,i)=>{ const b=sec(t2('Advanced','Avansert'),a.pv,true); b.className='ro2'; b.id='xadv'+i; });
    panel.querySelectorAll('[data-pv]').forEach(d=>{ d.hidden=!d.dataset.pv.split(' ').includes(S.mode); });
    drawPre(); }
  function sync(){ Object.keys(sl).forEach(k=>{ if(sl[k]&&S[k]!=null) sl[k].set(S[k]); }); }
  function drawPre(){ const p=el('pre'); if(p) p.innerHTML=((cfg.scn||{})[S.mode]||[]).map(([t],i)=>`<button type="button" class="btn" data-s="${i}">${L(t)}</button>`).join(''); }
  function setS(o){ if(!o) return; o=Object.assign({},o); const m=o.mode; delete o.mode; Object.assign(S,o); if(cfg.fix) cfg.fix(S); buildCtl(); if(m&&m!==S.mode) setMode(m); else upd(); }

  let raf=0, ddT=0;
  function upd(){ if(cfg.fix) cfg.fix(S); readout(); legend(); adv(); if(cfg.after) cfg.after(S,K); if(!raf) raf=requestAnimationFrame(()=>{ raf=0; draw(); see(); readout(); });
    clearTimeout(ddT); ddT=setTimeout(()=>{ if(deepOn()) drawDD(); },300); }

  /* Try it */
  let ti=0; const ansv={}, done={};
  const goModel=()=>{ vp.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); };
  const tasks=()=>cfg.tasks.filter(t=>!t.dp||deepOn());
  const num=v=>parseFloat(String(v).replace(',','.').replace(/[\s ]/g,''));
  function drawTask(){ const TS=tasks(); ti=clamp(ti,0,TS.length-1); const t=TS[ti], n=TS.length, a=ansv[t.k];
    let h=`<div class="th"><span class="n">${L(t2('Task','Oppgave'))} ${ti+1} ${L(t2('of','av'))} ${n}</span><span class="dots">${TS.map((x,i)=>`<button type="button" data-i="${i}" class="${i===ti?'on':''}" aria-label="${L(t2('Task','Oppgave'))} ${i+1}"></button>`).join('')}</span></div><p class="q">${L(t.q)}</p>`;
    if(t.ins){ h+=`<div class="ins">${t.ins.map((x,j)=>{ const v=a&&a[j]; const okk=v!=null&&v!==''&&Math.abs(num(v)-x.v)<=x.tol; return `<label>${tr(x.lab)}<input type="text" inputmode="decimal" data-j="${j}" value="${v??''}" class="${done[t.k]?(okk?'right':'wrong'):''}" autocomplete="off"></label>`; }).join('')}<button type="button" class="btn pri sm" data-chk="1">${L(t2('Check','Sjekk'))}</button></div>`;
      h+=`<span class="fb${done[t.k]===1?' ok':''}">${done[t.k]?'<b>'+L(done[t.k]===1?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
    else { h+=`<div class="opts">${t.opts.map((o,j)=>`<button type="button" data-o="${j}" class="${a!=null&&j===t.c?'right':''}${a===j&&j!==t.c?' wrong':''}">${L(o)}</button>`).join('')}</div><span class="fb${a===t.c?' ok':''}">${a!=null?'<b>'+L(a===t.c?t2('Right.','Riktig.'):t2('Not quite.','Ikke helt.'))+'</b> '+L(t.e):''}</span>`; }
    h+=`<div class="nav"><button type="button" class="btn sm" data-go="1">${L(t2('Check it in the model','Sjekk i modellen'))} ↑</button><span class="sp"></span><button type="button" class="btn sm" data-p="1" ${ti===0?'disabled':''}>← ${L(t2('Previous','Forrige'))}</button><button type="button" class="btn sm" data-n="1" ${ti===n-1?'disabled':''}>${L(t2('Next','Neste'))} →</button></div>`;
    el('tstep').innerHTML=h; }
  const ts=el('tstep');
  ts.addEventListener('input',e=>{ const i=e.target.closest('input'); if(!i) return; const t=tasks()[ti]; (ansv[t.k]=ansv[t.k]||[])[+i.dataset.j]=i.value; });
  ts.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.closest('input')){ const b=ts.querySelector('[data-chk]'); if(b) b.click(); } });
  ts.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const t=tasks()[ti];
    if(b.dataset.i!=null){ ti=+b.dataset.i; drawTask(); return; } if(b.dataset.p){ ti--; drawTask(); return; } if(b.dataset.n){ ti++; drawTask(); return; }
    if(b.dataset.go){ setS(t.pre); goModel(); return; }
    if(b.dataset.o!=null){ ansv[t.k]=+b.dataset.o; drawTask(); return; }
    if(b.dataset.chk){ const a=ansv[t.k]||[]; done[t.k]=t.ins.every((x,j)=>a[j]!=null&&a[j]!==''&&Math.abs(num(a[j])-x.v)<=x.tol)?1:2; drawTask(); } });

  /* Key concepts */
  const api={S,setS,setMode,upd,K,cfg};
  K.go=o=>({click:()=>setS(o),to:'#xvp'});
  KCS.render(el('kcGrid'),cfg.kc(K));

  /* Deep dive */
  function drawDD(){ const open=[...document.querySelectorAll('#ddList details[open]')].map(d=>d.id);
    el('ddList').innerHTML=cfg.dd(S,K).map(([id,t,s,b])=>`<details class="dfold" id="dd-${id}"><summary>${L(t)} <small>${L(s)}</small></summary><div>${L(b)}</div></details>`).join('');
    open.forEach(i=>{ const d=el(i); if(d) d.open=true; }); }

  /* Key points */
  function drawTake(){ el('take').innerHTML=cfg.take.map(x=>`<li>${L(x)}</li>`).join('');
    const m=el('maid'); m.querySelector('.k').textContent=L(t2('Memory aid','Huskeregel')); m.querySelector('b').textContent=L(cfg.maid[0]); m.querySelector('p').textContent=L(cfg.maid[1]); }

  LAB.quiz(el('qbox'),cfg.quizKey||cfg.key,()=>LAB.shuffle(cfg.quiz()),cfg.qn||10);

  /* text */
  LAB.add({},Object.assign({'1 · Understand':'1 · Forstå','2 · Explore':'2 · Utforsk','3 · Test yourself':'3 · Test deg selv','Key concepts':'Nøkkelbegreper','Deep dive':'Dypdykk','Try it':'Prøv selv','Key points':'Det viktigste','Test yourself':'Test deg selv','View':'Visning','Sections':'Seksjoner','The model':'Modellen','NORDAP Virtual Labs · Flight planning':'NORDAP Virtual Labs · Flygeplanlegging'},cfg.dict||{}));
  if(cfg.leadNo) LAB.tx({lead:cfg.leadNo});
  function texts(){ el('kin').textContent=L(cfg.kin); el('xLead').textContent=L(cfg.xLead);
    el('tryLead').textContent=L(cfg.tryLead||t2('Work it out first, then check. "Check it in the model" shows you why.','Regn det ut først, og sjekk. «Sjekk i modellen» viser deg hvorfor.'));
    el('foot').innerHTML=L(cfg.foot); el('ddH').textContent=L(t2('Deep dive','Dypdykk')); }
  function all(){ texts(); drawTabs(); buildCtl(); drawTask(); drawDD(); drawTake(); upd(); }
  LAB.onLang(all);
  document.addEventListener('labdepth',all);
  LAB.start(cfg.key);
  setMode(S.mode); all();
  const keepS=LAB.keep(S);
  LAB.reset(()=>{ const m=S.mode; keepS(); S.mode=m; setMode(m); all(); });
  /* old anchors and links straight to a view or a fold */
  const hm=(cfg.old||{})[location.hash]||(cfg.views.some(v=>'#'+v[0]===location.hash)?location.hash.slice(1):null);
  if(hm){ setMode(hm); requestAnimationFrame(()=>vp.scrollIntoView({block:'start'})); }
  if(/^#dd-[a-z0-9]+$/.test(location.hash)){ if(depth()==='short') LAB.setDepth('deep'); requestAnimationFrame(()=>{ const d=el(location.hash.slice(1)); if(d){ d.open=true; d.scrollIntoView({block:'center'}); } }); }

  /* the core picture: the lab's own views, stepped through with the state of each step */
  if(cfg.core&&window.CORE){ const c=cfg.core, base=Object.assign({},cfg.S), states=[]; let acc=Object.assign({},base);
    c.steps.forEach(s=>{ acc=Object.assign({},acc,s.s||{}); states.push(acc); });
    const off=document.createElement('canvas'), og=off.getContext('2d'); const hCache={};
    const mix=(a,b,k)=>{ const o=Object.assign({},k<.5?a:b); Object.keys(a).forEach(q=>{ if(typeof a[q]==='number'&&typeof b[q]==='number'&&!(c.snap||[]).includes(q)) o[q]=lerp(a[q],b[q],k); }); return o; };
    const ease=k=>k<0?0:k>1?1:k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    const render=(g,W,H,mode,st,alpha)=>{ const vw=W<520?Math.max(W,360):Math.max(W,c.minW||820), dpr=Math.min(2,window.devicePixelRatio||1), key=mode+':'+Math.round(vw);
      const hh=hCache[key]||Math.round(vw*3); if(off.width!==Math.round(vw*dpr)||off.height!==Math.round(hh*dpr)){ off.width=Math.round(vw*dpr); off.height=Math.round(hh*dpr); }
      og.setTransform(dpr,0,0,dpr,0,0); og.clearRect(0,0,vw,hh); prep(vw); const sv=Object.assign({},st,{mode});
      const end=Math.min(hh,cfg.draw[mode](og,vw,12,sv,K)+10); if(!hCache[key]) hCache[key]=Math.ceil(end+4);
      const sc=Math.min(W/vw,H/end); const dw=vw*sc, dh=end*sc; g.save(); g.globalAlpha=alpha; g.drawImage(off,0,0,vw*dpr,end*dpr,(W-dw)/2,(H-dh)/2,dw,dh); g.restore(); };
    const drawCore=(g,W,H,p)=>{ const n=states.length, i=clamp(Math.floor(p),0,n-1), j=Math.min(n-1,i+1), k=ease(clamp((p-i-.25)/.75,0,1));
      const mi=c.steps[i].mode, mj=c.steps[j].mode;
      if(mi===mj||k<=0.001) render(g,W,H,mi,mix(states[i],states[j],mi===mj?k:0),1);
      else { render(g,W,H,mi,states[i],1-k); render(g,W,H,mj,states[j],k); } };
    const mount=()=>{ const host=el('corePic'); if(!host) return; CORE.mount(host,{id:'essentials',steps:c.steps.map(s=>({t:s.t,d:s.d,go:s.go})),draw:drawCore,aspect:c.aspect||16/9.4,aspectSm:c.aspectSm||1/1.15,dwell:c.dwell||6.5,title:c.title,sub:c.sub,label:c.label,foot:c.foot}); };
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount(); }
  FPK.last=api; return api; }

/* number formats shared by the labs */
const F={kg:v=>nf(Math.round(v),0)+' kg',ft:v=>nf(Math.round(v),0)+' ft',nm:(v,d)=>nf(v,d==null?0:d)+' NM',kt:v=>nf(Math.round(v),0)+' kt',
  d3:v=>String(Math.round(((v%360)+360)%360)||360).padStart(3,'0'),
  mins:m=>{ m=Math.round(m); return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'; },
  hhmm:m=>{ m=((Math.round(m)%1440)+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'); },
  sg:(v,d)=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),d==null?0:d)};
window.FPK={lab,helpers,C,t2,F,clamp,lerp,deepOn,depth};
})();
