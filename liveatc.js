/* NORDAP – Live ATC (radio-drills.html): free spoken radio work with an AI controller.
   Engine: an ElevenLabs Agent ("NORDAP Live ATC") – speech recognition, a Claude model that plays ATC and instructor,
   and a natural voice, in one real-time voice session. The scenario, callsign, level and UI language go in as
   dynamic variables; the agent's prompt holds the ATC rules. The SDK (vendor/elevenlabs-client.js, 1.1 MB) is loaded
   only when a session starts. The agent only accepts sessions from nordap.eu (allowlist set on the agent), so on a
   local copy the start fails with a clear note.
   Mic modes: open mic (talk like a phone call) or hold to talk (button or space bar), as on a real radio.
   Ending: "Debrief" asks the instructor for a spoken debrief; "End" closes the session. Sessions stop after 12 min. */
(function(){
'use strict';
const AGENT_ID='agent_9201m8tn9hgne7hs57g45q8sgh9g';
const SDK='vendor/elevenlabs-client.js?v=1';
const MAX_MIN=12;
const {L,el}=window.LAB;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tr=(en,no)=>({en,no:no||en});
const PREF='naeroson-radio-prefs', LKEY='nordap-live-atc';
const jget=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
const jset=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };

/* ---------------- scenarios ---------------- */
const SC=[
 {k:'vfrdep',ac:'DA42',t:tr('VFR departure','VFR-avgang'),
  brief:tr('You are at the NORDAP apron, engines running, VFR to Torp via Sierra. Start on NORDAP Ground 121.700.','Du står på apron på NORDAP med motorene i gang, VFR til Torp via Sierra. Start på NORDAP Ground 121.700.'),
  first:'NORDAP Ground, LN-NAE, DA42 at the apron, information …, VFR to Torp, request taxi.',
  s:'VFR departure from NORDAP. The pilot is at the apron with engines running, VFR to Torp via reporting point Sierra. The pilot starts on NORDAP Ground 121.700: taxi, then Tower for departure, leaving the control zone via Sierra, then NORDAP Information.'},
 {k:'vfrarr',ac:'DA42',t:tr('VFR arrival and circuit','VFR-ankomst og landingsrunde'),
  brief:tr('You are 10 NM south of NORDAP at 2000 ft, inbound for landing. Call NORDAP Tower 118.300.','Du er 10 NM sør for NORDAP i 2000 ft på vei inn for landing. Kall NORDAP Tower 118.300.'),
  first:'NORDAP Tower, LN-NAE, DA42, 10 miles south, 2000 feet, information …, request joining for landing.',
  s:'VFR arrival at NORDAP. The pilot is 10 NM south at 2000 ft, inbound for a full-stop landing, first call to NORDAP Tower 118.300. Give a zone entry via Sierra with an altitude restriction, circuit joining, traffic information and a landing clearance. Other VFR traffic is in the circuit.'},
 {k:'ifrclr',ac:'DA42',t:tr('IFR clearance and departure','IFR-klarering og avgang'),
  brief:tr('IFR to Bergen, filed at FL80. Ask NORDAP Delivery 121.875 for your clearance, then fly the departure.','IFR til Bergen, innsendt FL80. Be NORDAP Delivery 121.875 om klarering, og fly avgangen.'),
  first:'NORDAP Delivery, LN-NAE, DA42 at the apron, IFR to Bergen, information …, request clearance.',
  s:'IFR departure from NORDAP to Bergen, filed at FL80. The pilot first asks NORDAP Delivery 121.875 for the IFR clearance (clearance limit, SID, initial climb altitude, departure frequency, squawk), then Ground for taxi, Tower for departure, then NORDAP Approach with climb and a direct routing.'},
 {k:'ils',ac:'DA42',t:tr('IFR arrival and ILS','IFR-ankomst og ILS'),
  brief:tr('Inbound from the south at FL70, heading 360. Check in with NORDAP Approach 119.250.','Inn fra sør i FL70, kurs 360. Sjekk inn med NORDAP Approach 119.250.'),
  first:'NORDAP Approach, LN-NAE, flight level 70, information ….',
  s:'IFR arrival at NORDAP. The pilot checks in with NORDAP Approach 119.250 at FL70 heading 360. Give descent below the transition level with QNH, radar vectors, an ILS clearance for runway 36, then a handover to Tower and a landing clearance.'},
 {k:'fis',ac:'DA42',t:tr('Flight information (FIS)','Flygeinformasjon (FIS)'),
  brief:tr('En route VFR at 3500 ft, 20 NM west of NORDAP. Call NORDAP Information 125.350 for a basic service.','På vei VFR i 3500 ft, 20 NM vest for NORDAP. Kall NORDAP Information 125.350.'),
  first:'NORDAP Information, LN-NAE.',
  s:'VFR en route in uncontrolled airspace, 20 NM west of NORDAP at 3500 ft, heading east towards Torp. The pilot calls NORDAP Information 125.350 (FIS). As FIS, give traffic and weather information but no clearances; later the pilot must be sent to the next unit before entering controlled airspace.'},
 {k:'mayday',ac:'DA42',t:tr('Emergency: engine failure','Nød: motorstans'),
  brief:tr('Right engine failed, 15 NM south of NORDAP, 3000 ft, heading 360, 2 on board. You are on NORDAP Approach 119.250.','Høyre motor har stoppet, 15 NM sør for NORDAP, 3000 ft, kurs 360, 2 om bord. Du er på NORDAP Approach 119.250.'),
  first:'MAYDAY MAYDAY MAYDAY, NORDAP Approach, LN-NAE, DA42, right engine failure, …',
  s:'Emergency. The DA42 has a right engine failure 15 NM south of NORDAP at 3000 ft, heading 360, 2 persons on board, already on NORDAP Approach 119.250. Expect a MAYDAY call. Handle it as real ATC: acknowledge the MAYDAY, give vectors and the runway, squawk 7700 if needed, ask for missing information (fuel endurance, persons on board), and impose radio silence on other traffic if relevant.'},
 {k:'airline',ac:'A320',cs:'NDP123',t:tr('Airline: A320 start-up, pushback and taxi','Flyselskap: A320 oppstart, pushback og taksing'),
  brief:tr('A320 at stand 12, NORDAP, IFR to Oslo. Clearance received. Call NORDAP Ground 121.700 for start-up and pushback, then taxi.','A320 på stand 12, NORDAP, IFR til Oslo. Klarering mottatt. Kall NORDAP Ground 121.700 for oppstart og pushback, så taksing.'),
  first:'NORDAP Ground, Nordap 123, stand 12, information …, request start-up and pushback.',
  s:'Airline operation. The pilot flies an A320 with callsign "Nordap 123" (spoken "Nordap one two tree"), at stand 12 at NORDAP, IFR to Oslo, IFR clearance already received. The pilot calls NORDAP Ground 121.700 for start-up and pushback (give pushback direction, e.g. face south), then later requests taxi; give a taxi route with a hold short, then hand over to Tower for line-up and take-off.'},
 {k:'free',ac:'',t:tr('Your own situation','Din egen situasjon'),
  brief:tr('Describe the flight and where you are. The controller plays along.','Beskriv flyturen og hvor du er. Flygelederen spiller med.'),first:'',s:''}
];
const LV={beginner:tr('Beginner','Nybegynner'),intermediate:tr('Intermediate','Middels'),check:tr('Check-ready','Klar for sjekk')};

/* ---------------- state ---------------- */
const st=Object.assign({k:'vfrdep',lvl:'',mic:'open',free:''},jget(LKEY,{}));
let conv=null, status='idle', mode='listening', timer=null, t0=0, pttDown=false, lastAgent=null, ending=false;
const lang=()=>LAB.lang==='no'?'no':'en';
const prefs=()=>jget(PREF,{});
const level=()=>st.lvl||prefs().level||'beginner';
const callsignFor=sc=>sc.cs?sc.cs:(prefs().callsign||'LN-NAE');

/* ---------------- markup ---------------- */
function mount(){
  const home=el('home'); if(!home||el('live')) return;
  const s=document.createElement('section'); s.className='sec live'; s.id='live'; s.setAttribute('aria-labelledby','liveH');
  home.insertBefore(s,home.firstChild); draw();
}
function draw(){
  const s=el('live'); if(!s) return; const sc=SC.find(x=>x.k===st.k)||SC[0]; const on=!!conv||status==='connecting';
  s.innerHTML=`
  <div class="sech"><h2 id="liveH">${esc(L(tr('Live ATC','Live ATC')))} <span class="lv-new">${esc(L(tr('New','Ny')))}</span></h2>
    <p>${esc(L(tr('Talk to the controller like on a real frequency. It understands what you mean, answers with a natural voice, corrects your readbacks and gives you an instructor debrief. Say “instructor” or ask in Norwegian to step out of the radio and ask a question.','Snakk med flygelederen som på en ekte frekvens. Den forstår hva du mener, svarer med naturlig stemme, retter tilbakelesingene dine og gir deg en debrief som instruktør. Si «instructor» eller spør på norsk for å gå ut av radioen og stille et spørsmål.')))}</p></div>
  <div class="lv-box${on?' on':''}">
    <div class="lv-set"${on?' hidden':''}>
      <div class="lv-sc" role="radiogroup" aria-label="${esc(L(tr('Situation','Situasjon')))}">${SC.map(x=>`<button type="button" role="radio" aria-checked="${x.k===st.k}" data-k="${x.k}" class="${x.k===st.k?'on':''}">${esc(L(x.t))}</button>`).join('')}</div>
      <p class="lv-brief">${esc(L(sc.brief))}</p>
      ${sc.k==='free'?`<label class="lv-free"><span>${esc(L(tr('Your situation','Din situasjon')))}</span><textarea id="lvFree" rows="2" maxlength="400" placeholder="${esc(L(tr('e.g. VFR from Torp to Notodden at 2500 ft, 10 NM north of Torp, want to cross the Farris TMA','f.eks. VFR fra Torp til Notodden i 2500 ft, 10 NM nord for Torp, vil krysse Farris TMA')))}">${esc(st.free)}</textarea></label>`:''}
      <div class="lv-row">
        <label>${esc(L(tr('Level','Nivå')))}<select id="lvLvl">${Object.keys(LV).map(k=>`<option value="${k}"${k===level()?' selected':''}>${esc(L(LV[k]))}</option>`).join('')}</select></label>
        <label>${esc(L(tr('Microphone','Mikrofon')))}<select id="lvMic"><option value="open"${st.mic==='open'?' selected':''}>${esc(L(tr('Open mic (like a phone call)','Åpen mikrofon (som en telefonsamtale)')))}</option><option value="ptt"${st.mic==='ptt'?' selected':''}>${esc(L(tr('Hold to talk (like the radio)','Hold for å snakke (som radioen)')))}</option></select></label>
        <span class="lv-cs">${esc(L(tr('Callsign','Kallesignal')))} <b>${esc(sc.k==='airline'?'Nordap 123':callsignFor(sc))}</b></span>
      </div>
      <div class="lv-go"><button class="btn pri" id="lvStart" type="button">${esc(L(tr('Start live ATC','Start live ATC')))}</button><span class="note" id="lvNote"></span></div>
    </div>
    <div class="lv-ses"${on?'':' hidden'}>
      <div class="lv-top"><span class="lv-dot ${status==='connecting'?'wait':mode==='speaking'?'rx':'tx'}"></span><b id="lvStat">${esc(statText())}</b><span class="lv-sc1">${esc(L(sc.t))}</span><span class="lv-time" id="lvTime"></span></div>
      ${sc.first?`<details class="lv-hint"><summary>${esc(L(tr('Not sure how to start?','Usikker på hvordan du starter?')))}</summary><p>${esc(L(sc.brief))}</p><p class="mono">${esc(sc.first)}</p></details>`:''}
      <div class="lv-log" id="lvLog" aria-live="polite"></div>
      <div class="lv-ctl">
        ${st.mic==='ptt'?`<button class="lv-ptt" id="lvPtt" type="button" aria-label="${esc(L(tr('Hold to talk','Hold for å snakke')))}">${esc(L(tr('Hold to talk','Hold for å snakke')))}<small>${esc(L(tr('or the space bar','eller mellomromstasten')))}</small></button>`:`<button class="btn" id="lvMute" type="button">${esc(L(tr('Mute mic','Slå av mikrofon')))}</button>`}
        <button class="btn" id="lvDeb" type="button">${esc(L(tr('Debrief','Debrief')))}</button>
        <button class="btn" id="lvEnd" type="button">${esc(L(tr('End','Avslutt')))}</button>
      </div>
      <p class="note">${esc(L(tr('Fictional values for training, not for navigation. The controller is an AI. Your voice is sent to ElevenLabs while the session runs; the sound is not saved, and a written transcript is kept for 30 days. Do not give personal details.','Oppdiktede verdier for trening, ikke for navigasjon. Flygelederen er en AI. Stemmen din sendes til ElevenLabs mens økten pågår; lyden lagres ikke, og en skriftlig utskrift oppbevares i 30 dager. Ikke oppgi personlige opplysninger.')))}</p>
    </div>
  </div>`;
  wire();
}
function statText(){
  if(status==='connecting') return L(tr('Connecting…','Kobler til…'));
  if(mode==='speaking') return L(tr('Controller speaking','Flygelederen snakker'));
  if(st.mic==='ptt') return pttDown?L(tr('Transmitting','Sender')):L(tr('Hold to talk','Hold for å snakke'));
  return L(tr('Your turn – just talk','Din tur – bare snakk'));
}
function setStat(){ const b=el('lvStat'); if(b) b.textContent=statText(); const d=document.querySelector('#live .lv-dot'); if(d) d.className='lv-dot '+(status==='connecting'?'wait':mode==='speaking'?'rx':(st.mic==='ptt'&&!pttDown?'idle':'tx')); }
function note(t){ const n=el('lvNote'); if(n) n.textContent=t||''; }

/* ---------------- log ---------------- */
function add(role,text){
  const log=el('lvLog'); if(!log) return; text=String(text||'').trim(); if(!text) return;
  const instr=role==='ai'&&/^(instructor:|instruktør:)/i.test(text);
  if(role==='ai'&&lastAgent&&lastAgent.isConnected&&lastAgent.dataset.open==='1'){ lastAgent.querySelector('span.t').textContent=text; return; }
  const d=document.createElement('div'); d.className='lv-msg '+(role==='ai'?(instr?'ins':'atc'):'me');
  d.innerHTML=`<span class="who">${esc(role==='ai'?(instr?L(tr('Instructor','Instruktør')):'ATC'):L(tr('You','Du')))}</span><span class="t"></span>`;
  d.querySelector('span.t').textContent=instr?text.replace(/^(instructor:|instruktør:)\s*/i,''):text; log.appendChild(d); log.scrollTop=log.scrollHeight;
  if(role==='ai'){ lastAgent=d; d.dataset.open='1'; } else if(lastAgent){ lastAgent.dataset.open='0'; }
}

/* ---------------- session ---------------- */
let sdkP=null;
function loadSdk(){ if(window.ElevenLabsClient) return Promise.resolve(window.ElevenLabsClient); if(sdkP) return sdkP;
  sdkP=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=SDK; s.async=true; s.onload=()=>window.ElevenLabsClient?res(window.ElevenLabsClient):rej(new Error('sdk')); s.onerror=()=>{ sdkP=null; rej(new Error('sdk')); }; document.head.appendChild(s); });
  return sdkP; }

async function start(){
  const sc=SC.find(x=>x.k===st.k)||SC[0];
  if(sc.k==='free'){ st.free=(el('lvFree')&&el('lvFree').value.trim())||''; jset(LKEY,st); if(st.free.length<10){ note(L(tr('Describe your situation first (where you are and what you want to do).','Beskriv situasjonen først (hvor du er og hva du vil gjøre).'))); return; } }
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ note(L(tr('This browser cannot use the microphone. Try Chrome, Edge or Safari.','Denne nettleseren kan ikke bruke mikrofonen. Prøv Chrome, Edge eller Safari.'))); return; }
  status='connecting'; mode='listening'; ending=false; lastAgent=null; draw(); setStat();
  try{ window.NRADIO_HUSH&&NRADIO_HUSH(); }catch(e){}
  try{
    const C=await loadSdk();
    const cs=callsignFor(sc);
    conv=await C.Conversation.startSession({
      agentId:AGENT_ID, connectionType:'webrtc',
      dynamicVariables:{ callsign: sc.k==='airline'?'Nordap 123 (spoken Nordap one two tree)':cs, aircraft: sc.ac||'as described by the pilot',
        scenario: sc.k==='free'?('Situation given by the pilot: '+st.free):sc.s, level: level(), ui_lang: lang()==='no'?'Norwegian':'English' },
      onConnect:()=>{ status='live'; t0=Date.now(); tick(); setStat(); if(st.mic==='ptt') mute(true); },
      onDisconnect:()=>{ cleanup(); },
      onError:(m)=>{ console.warn('live atc',m); },
      onModeChange:(p)=>{ mode=p.mode; if(mode==='listening'&&lastAgent) lastAgent.dataset.open='0'; setStat(); },
      onMessage:(p)=>{ add(p.role==='agent'||p.source==='ai'?'ai':'user',p.message); }
    });
  }catch(e){
    console.warn('live atc start',e); const msg=String(e&&e.message||e);
    conv=null; status='idle'; draw();
    note(/permission|notallowed|denied/i.test(msg)?L(tr('The microphone is blocked. Allow it for this site in the browser and try again.','Mikrofonen er blokkert. Tillat den for dette nettstedet i nettleseren og prøv igjen.'))
      : /sdk/.test(msg)?L(tr('Could not load the voice service. Check your connection and try again.','Kunne ikke laste taletjenesten. Sjekk nettforbindelsen og prøv igjen.'))
      : L(tr('Live ATC is busy or has reached today’s limit. Try again later – the lessons below always work.','Live ATC er opptatt eller har nådd dagens grense. Prøv igjen senere – leksjonene under virker alltid.')));
  }
}
function tick(){ clearInterval(timer); timer=setInterval(()=>{ const s=Math.floor((Date.now()-t0)/1000), left=MAX_MIN*60-s; const e=el('lvTime'); if(e) e.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
  if(left===60&&conv) add('ai',L(tr('Instructor: one minute left of this session. Press Debrief when you are done.','Instruktør: ett minutt igjen av økten. Trykk Debrief når du er ferdig.')));
  if(left<=0) stop(); },1000); }
function mute(m){ try{ conv&&conv.setMicMuted(m); }catch(e){} }
function debrief(){ if(!conv) return; mute(false); try{ conv.sendUserMessage('DEBRIEF'); }catch(e){} add('user',L(tr('[Debrief requested]','[Debrief bedt om]'))); ending=true; }
async function stop(){ const c=conv; conv=null; clearInterval(timer); if(c){ try{ await c.endSession(); }catch(e){} } cleanup(); }
function cleanup(){ const keep=el('lvLog')?el('lvLog').innerHTML:''; conv=null; status='idle'; mode='listening'; clearInterval(timer); pttDown=false; draw();
  if(keep){ const s=el('live'); const w=document.createElement('details'); w.className='lv-last'; w.open=true; w.innerHTML=`<summary>${esc(L(tr('Last session transcript','Utskrift av forrige økt')))}</summary><div class="lv-log">${keep}</div>`; s.querySelector('.lv-box').appendChild(w); } }

/* ---------------- wiring ---------------- */
function wire(){
  const s=el('live'); if(!s) return;
  s.querySelectorAll('.lv-sc button').forEach(b=>b.onclick=()=>{ st.k=b.dataset.k; jset(LKEY,st); draw(); });
  const lv=el('lvLvl'); if(lv) lv.onchange=()=>{ st.lvl=lv.value; jset(LKEY,st); };
  const mc=el('lvMic'); if(mc) mc.onchange=()=>{ st.mic=mc.value; jset(LKEY,st); };
  const fr=el('lvFree'); if(fr) fr.oninput=()=>{ st.free=fr.value; jset(LKEY,st); };
  const go=el('lvStart'); if(go) go.onclick=start;
  const en=el('lvEnd'); if(en) en.onclick=stop;
  const db=el('lvDeb'); if(db) db.onclick=debrief;
  const mu=el('lvMute'); if(mu){ let m=false; mu.onclick=()=>{ m=!m; mute(m); mu.textContent=L(m?tr('Unmute mic','Slå på mikrofon'):tr('Mute mic','Slå av mikrofon')); mu.classList.toggle('pri',m); }; }
  const p=el('lvPtt'); if(p){ const dn=e=>{ e.preventDefault(); try{ p.setPointerCapture(e.pointerId); }catch(x){} pttDown=true; p.classList.add('on'); mute(false); setStat(); };
    const up=()=>{ if(!pttDown) return; pttDown=false; p.classList.remove('on'); setTimeout(()=>{ if(!pttDown) mute(true); },350); setStat(); };
    p.addEventListener('pointerdown',dn); p.addEventListener('pointerup',up); p.addEventListener('pointercancel',up); }
}
window.addEventListener('keydown',e=>{ if(e.code!=='Space'||e.repeat||!conv||st.mic!=='ptt') return; const a=document.activeElement; if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); const p=el('lvPtt'); if(p){ pttDown=true; p.classList.add('on'); mute(false); setStat(); } },true);
window.addEventListener('keyup',e=>{ if(e.code!=='Space'||!conv||st.mic!=='ptt'||!pttDown) return; e.preventDefault(); e.stopImmediatePropagation(); pttDown=false; const p=el('lvPtt'); if(p) p.classList.remove('on'); setTimeout(()=>{ if(!pttDown) mute(true); },350); setStat(); },true);
window.addEventListener('pagehide',()=>{ if(conv) try{ conv.endSession(); }catch(e){} });

mount();
if(LAB.onLang) LAB.onLang(()=>{ if(!conv&&status!=='connecting') draw(); else setStat(); });
window.__liveatc={get conv(){ return conv; },start,stop,SC};
})();
