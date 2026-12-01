/* NORDAP – the radio trainer's voice from the server (functions/api/voice.js): a natural controller voice and
   accurate recognition of the pilot's call, with nothing to download. Falls back, page by page, to the on-device
   models (neural.js, whisper.js) or the browser's own voice and recogniser when the service is not there.
   API: NCLOUD.check() -> Promise<bool>, .ok, .say(ctx, text, {voice, radio, speed}) -> {done, stop},
        .prefetch(text, voice), .voiceFor(unitName, atis), .stt(pcm16k, prompt) -> Promise<text> */
(function(G){
'use strict';
let ok=null, checking=null, failures=0;
function check(){
  if(ok!==null) return Promise.resolve(ok); if(checking) return checking;
  if(!G.fetch||!/^https?:/.test(location.protocol)){ ok=false; return Promise.resolve(false); }
  checking=fetch('/api/voice',{method:'GET',credentials:'same-origin'}).then(r=>r.ok?r.json():{ok:false}).then(j=>(ok=!!(j&&j.ok))).catch(()=>(ok=false));
  return checking;
}
/* a voice per unit, so Ground, Tower and Approach sound like different people */
const V={tower:'orion',ground:'thalia',delivery:'helena',approach:'zeus',radar:'zeus',control:'atlas',centre:'atlas',center:'atlas',info:'athena',afis:'athena',atis:'hermes'};
function voiceFor(name,atis){ if(atis) return V.atis; const t=' '+String(name||'').toLowerCase()+' ';
  for(const k of Object.keys(V)) if(t.includes(' '+k+' ')||t.includes(k)) return V[k];
  if(/information|radio|traffic/.test(t)) return V.info; return 'arcas'; }

/* the same controller line is fetched once (and cached at the edge by its text) */
const memo=new Map();
function fetchTts(text,voice){
  const k=voice+'|'+text; if(memo.has(k)) return memo.get(k);
  const p=fetch('/api/voice',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify({op:'tts',text,voice})})
    .then(r=>{ if(!r.ok) throw new Error('tts '+r.status); return r.arrayBuffer(); });
  memo.set(k,p); p.catch(()=>memo.delete(k)); if(memo.size>60) memo.delete(memo.keys().next().value);
  return p;
}
function prefetch(text,voice){ if(ok) fetchTts(String(text).trim(),voice||'orion').catch(()=>{}); }

/* VHF radio: 300–3000 Hz, a little drive and compression, so it sounds like a headset, not a podcast */
function radioChain(ctx,on){
  const inp=ctx.createGain();
  if(!on){ inp.connect(ctx.destination); return inp; }
  const hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=330; hp.Q.value=0.7;
  const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2900; lp.Q.value=0.8;
  const pk=ctx.createBiquadFilter(); pk.type='peaking'; pk.frequency.value=1800; pk.gain.value=4; pk.Q.value=1;
  const sh=ctx.createWaveShaper(); const n=1024, c=new Float32Array(n); for(let i=0;i<n;i++){ const x=i/(n-1)*2-1; c[i]=Math.tanh(2.4*x)/Math.tanh(2.4); } sh.curve=c;
  const cmp=ctx.createDynamicsCompressor(); cmp.threshold.value=-26; cmp.ratio.value=6; cmp.attack.value=0.003; cmp.release.value=0.15;
  const out=ctx.createGain(); out.gain.value=0.95;
  inp.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(sh); sh.connect(cmp); cmp.connect(out); out.connect(ctx.destination);
  return inp;
}
/* the model's silence before and after is trimmed, so the reply starts right after the squelch */
function trim(buf,ctx){
  const a=buf.getChannelData(0), sr=buf.sampleRate, th=0.01; let i=0, j=a.length-1;
  while(i<a.length&&Math.abs(a[i])<th) i++; while(j>i&&Math.abs(a[j])<th) j--;
  i=Math.max(0,i-Math.round(sr*0.02)); j=Math.min(a.length-1,j+Math.round(sr*0.06));
  const o=ctx.createBuffer(1,j-i+1,sr); o.copyToChannel(a.subarray(i,j+1),0); return o;
}
function say(ctx,text,o){
  o=o||{}; let stopped=false, src=null, chain=null;
  const done=(async()=>{
    const ab=await fetchTts(String(text).trim(),o.voice||'orion');
    if(stopped) return false;
    const buf=trim(await new Promise((res,rej)=>ctx.decodeAudioData(ab.slice(0),res,rej)),ctx);
    if(stopped) return false;
    chain=radioChain(ctx,o.radio!==false);
    await new Promise(res=>{ src=ctx.createBufferSource(); src.buffer=buf;
      /* speed: a small change only, so the voice keeps its pitch close to natural */
      src.playbackRate.value=Math.max(0.9,Math.min(1.12,o.speed||1));
      src.connect(chain); src.onended=res; src.start(); });
    try{ chain.disconnect(); }catch(e){}
    failures=0; return !stopped;
  })().catch(e=>{ if(++failures>=2) ok=false; throw e; });
  return {done, stop(){ stopped=true; try{ src&&src.stop(); }catch(e){} }};
}

/* 16 kHz mono float -> base64 WAV (16-bit), what /api/voice expects */
function wav64(pcm){
  const n=pcm.length, b=new ArrayBuffer(44+n*2), v=new DataView(b);
  const w=(o,s)=>{ for(let i=0;i<s.length;i++) v.setUint8(o+i,s.charCodeAt(i)); };
  w(0,'RIFF'); v.setUint32(4,36+n*2,true); w(8,'WAVE'); w(12,'fmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,16000,true); v.setUint32(28,32000,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n*2,true);
  /* level: quiet phone microphones are lifted to a steady peak, so Whisper hears every syllable */
  let pk=0; for(let i=0;i<n;i++){ const x=Math.abs(pcm[i]); if(x>pk) pk=x; } const g=pk>0.001?Math.min(8,0.9/pk):1;
  for(let i=0;i<n;i++){ const x=Math.max(-1,Math.min(1,pcm[i]*g)); v.setInt16(44+i*2,x<0?x*0x8000:x*0x7FFF,true); }
  let s=''; const u=new Uint8Array(b); for(let i=0;i<u.length;i+=0x8000) s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
  return btoa(s);
}
async function stt(pcm,prompt){
  if(!pcm||pcm.length<16000*0.25) return '';
  const r=await fetch('/api/voice',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',
    body:JSON.stringify({op:'stt',audio:wav64(pcm.length>16000*30?pcm.subarray(0,16000*30):pcm),prompt:String(prompt||'').slice(0,600)})});
  if(!r.ok){ if(++failures>=2) ok=false; throw new Error('stt '+r.status); }
  failures=0; const j=await r.json(); return clean(j&&j.text||'');
}
/* Whisper writes punctuation and sometimes a bracketed noise tag; and what it says for silence */
function clean(t){ t=String(t).replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/\s+/g,' ').trim();
  return /^(you|thank you|thanks for watching|bye|\.)[.!]?$/i.test(t)? '' : t; }

/* recording for pages without whisper.js: the microphone stays open while the page is in use, so the first word
   is not cut; stopPcm() gives 16 kHz mono */
let stream=null, mr=null, parts=[], t0=0;
const canRecord=!!(G.navigator&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&G.MediaRecorder&&(G.AudioContext||G.webkitAudioContext));
async function recStart(){
  if(mr) return;
  if(!stream||!stream.active) stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  parts=[]; mr=new MediaRecorder(stream); mr.ondataavailable=e=>{ if(e.data&&e.data.size) parts.push(e.data); }; mr.start(); t0=Date.now();
}
async function recStop(){
  if(!mr) return null; const r=mr, held=Date.now()-t0;
  await new Promise(res=>setTimeout(res,250));
  const done=new Promise(res=>{ r.onstop=res; }); try{ r.stop(); }catch(e){} await done; mr=null;
  if(held<300||!parts.length){ parts=[]; return null; }
  const blob=new Blob(parts,{type:r.mimeType}); parts=[];
  const AC=G.AudioContext||G.webkitAudioContext; const ac=new AC();
  try{ const buf=await ac.decodeAudioData(await blob.arrayBuffer()); const len=Math.max(1,Math.ceil(buf.duration*16000));
    const off=new OfflineAudioContext(1,len,16000); const src=off.createBufferSource(); src.buffer=buf; src.connect(off.destination); src.start();
    return (await off.startRendering()).getChannelData(0); }
  finally{ try{ ac.close(); }catch(e){} }
}
function recClose(){ if(stream) stream.getTracks().forEach(t=>t.stop()); stream=null; }

G.NCLOUD={check, get ok(){ return !!ok; }, say, prefetch, voiceFor, stt, radioChain, canRecord, recStart, recStop, recClose};
check();
})(window);
