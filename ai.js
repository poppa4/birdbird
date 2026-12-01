/* NORDAP – felles AI og tale.
   AI: /api/atc (Flight Intelligence) når siden ligger på eget domene.
   Tale: talesyntese for ATC og eksaminator, push-to-talk / diktering med nettleserens talegjenkjenning. */
(function(G){
'use strict';
let mode=null; // null | 'api'
let why=''; // hvorfor /api/atc ikke er tilgjengelig: 'signed_out' | 'not_configured' | ''
const PK='bb-ai-api', HTTP=location.protocol.startsWith('http');
const seen=()=>{ try{ return sessionStorage.getItem(PK); }catch(e){ return null; } };
const modeFns=[];
const boot=(async()=>{
  if(!mode && location.protocol.startsWith('http')){
    try{ const r=await fetch('/api/atc',{method:'GET'}); if(r.ok){ const j=await r.json(); if(j&&j.ok) mode='api'; else why=String(j&&j.reason||''); } }catch(e){}
  }
  return mode;
})();
/* the service answers 200 whether or not it is switched on, so asking once when the page loads is quiet */
function probe(){ return boot; }
function onMode(f){ modeFns.push(f); boot.then(f,()=>f(null)); }
/* NAI.ready: waiting for it counts as using the AI, so it settles after the look-up (pages that only label their
   controls on load use onMode instead) */
const ready={ then:(a,b)=>probe().then(a,b), catch:b=>probe().catch(b) };
{ const first=e=>{ const t=e.target; if(!(t&&t.closest&&t.closest('[data-ai]'))) return; document.removeEventListener('pointerdown',first,true); document.removeEventListener('focusin',first,true); probe(); };
  document.addEventListener('pointerdown',first,true); document.addEventListener('focusin',first,true); }

function lang(){ return document.documentElement.lang==='nb'?'no':'en'; }
function langName(){ return lang()==='no'?'Norwegian (bokmål)':'English'; }

async function apiCall(messages,signal){
  const res=await fetch('/api/atc',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages}),signal})
    .catch(()=>{ throw {code:signal&&signal.aborted?'cancelled':'upstream_error'}; });
  if(!res.ok){ let c=''; try{ c=String((await res.json()).error||''); }catch(e){}
    if(c==='signed_out'){ why='signed_out'; throw {code:'signed_out'}; }
    if(MSG[c]) throw {code:c}; if(res.status===429) throw {code:'rate_limited'}; if(res.status===413) throw {code:'prompt_too_large'}; throw {code:'upstream_error'}; }
  const j=await res.json(); return String(j.text||'').replace(/[\u200B-\u200D\u2060\uFEFF]/g,''); // zero-width characters would break [E1]/[S1] citation markers
}
function parseJson(t){
  try{ return JSON.parse(t); }catch(e){}
  const f=t.match(/```(?:json)?\s*([\s\S]*?)```/); if(f){ try{ return JSON.parse(f[1]); }catch(e){} }
  const a=Math.min(...['{','['].map(c=>{ const i=t.indexOf(c); return i<0?1e9:i; })), b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));
  if(a<1e9&&b>a){ try{ return JSON.parse(t.slice(a,b+1)); }catch(e){} }
  throw {code:'invalid_json',text:t};
}
/* input: string eller [{role,content}] som starter og slutter på user */
async function text(input,o){ o=o||{}; await probe();
  if(mode==='api'){ const t=await apiCall(typeof input==='string'?[{role:'user',content:input}]:input,o.signal); o.onText&&o.onText({text:t,delta:t}); return t; }
  throw {code:'not_available'};
}
async function json(input,o){ o=o||{}; await probe();
  if(mode==='api') return parseJson(await apiCall(typeof input==='string'?[{role:'user',content:input}]:input,o.signal));
  throw {code:'not_available'};
}
const MSG={
  not_available:{en:'The AI is not available right now. Everything else on the page still works.',no:'AI-en er ikke tilgjengelig akkurat nå. Resten av siden virker som vanlig.'},
  not_granted:{en:'Claude was not allowed for this page.',no:'Claude ble ikke tillatt for denne siden.'},
  sampling_disabled:{en:'Claude is not available for this account.',no:'Claude er ikke tilgjengelig for denne kontoen.'},
  rate_limited:{en:'Too many requests right now. Wait a moment and try again.',no:'For mange forespørsler akkurat nå. Vent litt og prøv igjen.'},
  invalid_json:{en:'The answer came back garbled. Try again.',no:'Svaret kom tilbake uleselig. Prøv igjen.'},
  prompt_too_large:{en:'Too much text at once. Pick fewer documents or a shorter answer.',no:'For mye tekst på en gang. Velg færre dokumenter eller et kortere svar.'},
  refused:{en:'The AI declined that request. Rephrase it.',no:'AI-en avslo den forespørselen. Formuler den annerledes.'},
  session_expired:{en:'Sign in to Claude again.',no:'Logg inn i Claude på nytt.'},
  signed_out:{en:'Sign in to use Flight Intelligence. It is free: create an account under Profile.',no:'Logg inn for å bruke Flight Intelligence. Det er gratis: opprett en konto under Profil.'},
  signup_required:{en:'You have used the free questions without an account. Create a free account under Profile to keep going: it takes a few seconds with a passkey.',no:'Du har brukt opp gratisspørsmålene uten konto. Opprett en gratis konto under Profil for å fortsette: det tar noen sekunder med passnøkkel.'},
  daily_limit:{en:'You have used today’s Flight Intelligence questions. They are back tomorrow.',no:'Du har brukt dagens spørsmål i Flight Intelligence. De er tilbake i morgen.'},
  service_limit:{en:'Flight Intelligence has reached its free limit for today. It is back tomorrow.',no:'Flight Intelligence har nådd dagens gratisgrense. Den er tilbake i morgen.'},
  busy:{en:'The AI service is busy right now. Wait a moment and try again.',no:'AI-tjenesten er opptatt akkurat nå. Vent litt og prøv igjen.'},
  timeout:{en:'The answer took too long. Try again, or ask a shorter question.',no:'Svaret tok for lang tid. Prøv igjen, eller still et kortere spørsmål.'},
  other:{en:'No answer. Try again.',no:'Ikke noe svar. Prøv igjen.'}
};
function errText(e){ let c=e&&e.code; if(c==='not_available'&&why==='signed_out') c='signed_out'; const m=MSG[c]||MSG.other; return m[lang()]; }
function fatal(e){ if(e&&(e.code==='not_granted'||e.code==='sampling_disabled'||e.code==='not_declared'||e.code==='capability_disabled')){ mode=null; return true; } return false; }

/* ---------- tale ut ---------- */
let voice=null;
function pickVoice(){ try{ const vs=speechSynthesis.getVoices(); voice=vs.find(v=>/en-GB/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null; }catch(e){} }
try{ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; }catch(e){}
const DIG={'0':'zero','1':'one','2':'two','3':'tree','4':'four','5':'fife','6':'six','7':'seven','8':'eight','9':'niner'};
const PH={A:'Alfa',B:'Bravo',C:'Charlie',D:'Delta',E:'Echo',F:'Foxtrot',G:'Golf',H:'Hotel',I:'India',J:'Juliett',K:'Kilo',L:'Lima',M:'Mike',N:'November',O:'Oscar',P:'Papa',Q:'Quebec',R:'Romeo',S:'Sierra',T:'Tango',U:'Uniform',V:'Victor',W:'Whiskey',X:'X-ray',Y:'Yankee',Z:'Zulu'};
const spell=w=>w.split('').map(c=>PH[c]||c).join(' ');
function radioSpeak(t){ // tall leses siffer for siffer, slik ATC gjør; kallesignal og taksebaner med det fonetiske alfabetet
  return String(t).replace(/\b([A-Z]{1,2})-([A-Z]{2,3})\b/g,(m,a,b)=>spell(a)+' '+spell(b)).replace(/\b([A-Z])(\d{1,2})\b/g,(m,a,n)=>PH[a]+' '+n).replace(/\bFL\s?(\d{2,3})/g,(m,n)=>'flight level '+n.split('').map(d=>DIG[d]).join(' '))
    .replace(/(\d+)\.(\d+)/g,(m,a,b)=>a.split('').map(d=>DIG[d]).join(' ')+' decimal '+b.split('').map(d=>DIG[d]).join(' '))
    .replace(/\b(\d{1,2})000\b/g,(m,a)=>a.split('').map(d=>DIG[d]).join(' ')+' thousand')
    .replace(/\b(\d)(\d)00\b/g,(m,a,b)=>DIG[a]+' thousand '+DIG[b]+' hundred')
    .replace(/\d/g,d=>' '+DIG[d]+' ').replace(/\s+/g,' ');
}
/* the natural voice from the server (cloudvoice.js, where the page loads it): English only, through a VHF filter
   for the controller; the browser's voice when it is not there or fails */
let AC=null, cur=null;
function cloudOK(o){ return G.NCLOUD&&NCLOUD.ok&&o.lang!=='no'; }
function speak(t,o){ o=o||{};
  if(cloudOK(o)){ try{ const A=G.AudioContext||G.webkitAudioContext; if(!AC&&A) AC=new A(); if(AC&&AC.state==='suspended') AC.resume(); }catch(e){}
    if(AC){ hush(); const text=o.radio===false?t:radioSpeak(t);
      const h=NCLOUD.say(AC,text,{voice:o.voice||(o.radio===false?'arcas':NCLOUD.voiceFor(o.unit||t)),radio:o.radio!==false}); cur=h;
      return h.done.then(()=>{ if(cur===h) cur=null; },()=>{ if(cur!==h) return; cur=null; return browserSpeak(t,o); }); } }
  return browserSpeak(t,o); }
function browserSpeak(t,o){ return new Promise(res=>{
  if(!('speechSynthesis' in G)){ res(); return; }
  try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(o.radio===false?t:radioSpeak(t));
    if(o.lang==='no'){ u.lang='nb-NO'; } else { if(voice) u.voice=voice; u.lang='en-GB'; }
    u.rate=o.rate||1.05; u.pitch=o.pitch||0.95; u.onend=u.onerror=()=>res(); speechSynthesis.speak(u); }catch(e){ res(); } }); }
function hush(){ try{ speechSynthesis.cancel(); }catch(e){} if(cur){ try{ cur.stop(); }catch(e){} cur=null; } }

/* ---------- tale inn ---------- */
const SR=G.SpeechRecognition||G.webkitSpeechRecognition;
/* push-to-talk: hold knappen (eller mellomrom når feltet ikke har fokus). onFinal(text) kalles når du slipper. */
function ptt(btn,ta,onFinal,o){ o=o||{};
  /* the server's Whisper, told which words to expect (o.prompt), where the page loads cloudvoice.js and English is spoken */
  if(G.NCLOUD&&NCLOUD.canRecord&&!/^nb|^no/i.test(o.lang||'')){
    let on=false, busy=false;
    const go=async()=>{ if(on||busy) return; if(!NCLOUD.ok){ return; } hush(); on=true; btn.classList.add('on');
      try{ await NCLOUD.recStart(); }catch(e){ on=false; btn.classList.remove('on'); o.onError&&o.onError('not-allowed'); } };
    const end=async()=>{ if(!on) return; on=false; btn.classList.remove('on'); busy=true; const base=o.append&&ta.value?ta.value.trim()+' ':'';
      const ph=ta.placeholder; ta.placeholder=lang()==='no'?'Hører på det du sa …':'Listening to what you said…';
      try{ const pcm=await NCLOUD.recStop(); const t=pcm?await NCLOUD.stt(pcm,typeof o.prompt==='function'?o.prompt():o.prompt):'';
        if(t){ ta.value=(base+t).trim(); if(o.auto!==false&&!o.toggle) onFinal&&onFinal(ta.value); } }
      catch(e){ o.onError&&o.onError('network'); }
      finally{ busy=false; ta.placeholder=ph; } };
    NCLOUD.check().then(okc=>{ if(!okc&&!SR){ btn.disabled=true; } });
    if(o.toggle) btn.addEventListener('click',()=>{ if(!NCLOUD.ok) return; on?end():go(); });
    else { btn.addEventListener('pointerdown',e=>{ if(!NCLOUD.ok) return; e.preventDefault(); go(); }); btn.addEventListener('pointerup',end); btn.addEventListener('pointerleave',end); btn.addEventListener('pointercancel',end);
      if(o.space!==false){ G.addEventListener('keydown',e=>{ if(NCLOUD.ok&&e.code==='Space'&&!e.repeat&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)&&btn.offsetParent){ e.preventDefault(); go(); } });
        G.addEventListener('keyup',e=>{ if(e.code==='Space'&&on){ e.preventDefault(); end(); } }); } }
    if(SR) legacyPtt(btn,ta,onFinal,o,()=>NCLOUD.ok);
    return {supported:true,stop:end};
  }
  return legacyPtt(btn,ta,onFinal,o,()=>false);
}
function legacyPtt(btn,ta,onFinal,o,skip){
  if(!SR){ btn.disabled=true; btn.title=lang()==='no'?'Taleinndata krever Chrome eller Edge':'Speech input needs Chrome or Edge'; return {supported:false}; }
  let rec=null, active=false, base='', fin='';
  const start=()=>{ if(active) return; hush(); active=true; btn.classList.add('on'); base=o.append?(ta.value?ta.value.trim()+' ':''):''; fin='';
    rec=new SR(); rec.lang=o.lang||'en-GB'; rec.interimResults=true; rec.continuous=true;
    rec.onresult=e=>{ let interim=''; for(let i=e.resultIndex;i<e.results.length;i++){ const r=e.results[i]; if(r.isFinal) fin+=r[0].transcript+' '; else interim+=r[0].transcript; } ta.value=(base+fin+interim).replace(/\s+/g,' ').trim(); };
    rec.onerror=e=>{ o.onError&&o.onError(e.error); };
    rec.onend=()=>{ const was=active; active=false; btn.classList.remove('on'); if(was!==null&&o.auto!==false&&ta.value.trim()&&!o.toggle) onFinal&&onFinal(ta.value.trim()); };
    try{ rec.start(); }catch(e){ active=false; btn.classList.remove('on'); } };
  const stop=()=>{ if(!active||!rec) return; try{ rec.stop(); }catch(e){} };
  if(o.toggle){ btn.addEventListener('click',()=>{ if(skip()) return; if(active){ active=false; try{ rec.stop(); }catch(e){} btn.classList.remove('on'); } else start(); }); }
  else {
    btn.addEventListener('pointerdown',e=>{ if(skip()) return; e.preventDefault(); start(); }); btn.addEventListener('pointerup',stop); btn.addEventListener('pointerleave',stop); btn.addEventListener('pointercancel',stop);
    if(o.space!==false) G.addEventListener('keydown',e=>{ if(skip()) return; if(e.code==='Space'&&!e.repeat&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)&&btn.offsetParent){ e.preventDefault(); start(); } });
    if(o.space!==false) G.addEventListener('keyup',e=>{ if(e.code==='Space'&&active){ e.preventDefault(); stop(); } });
  }
  return {supported:true,stop};
}

const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

G.NAI={ ready, probe, onMode, get mode(){ return mode; }, text, json, errText, fatal, speak, hush, ptt, sr:!!SR, lang, langName, esc, radioSpeak };
})(window);
