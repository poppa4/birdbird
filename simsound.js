/* NORDAP – cockpit sound for the simulators: engines, airflow and switch clicks, made in the browser (Web Audio, no files).
   Kept quiet and low: a headset-level hum, not a game soundtrack.
   SIMSOUND.attach({on:()=>bool, engines:()=>[{rpm,thr,ng}], ias:()=>kt, blades:3, rpmMax:2300, turbine:bool, stage, pan:0.45})
   Starts on the first touch or key (browsers need a gesture). update() is called from the page loop. */
(function(G){
'use strict';
function noiseBuf(ac,brown){ const n=ac.sampleRate*2, b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0); let l=0;
  for(let i=0;i<n;i++){ const w=Math.random()*2-1; if(brown){ l=(l+0.02*w)/1.02; d[i]=l*3.5; } else d[i]=w; } return b; }
function attach(o){
  let ac=null, master=null, eng=[], wind=null, t=0;
  const blades=o.blades||3, rmax=o.rpmMax||2300;
  function init(){ if(ac||!o.on()) return; const A=G.AudioContext||G.webkitAudioContext; if(!A) return;
    try{ ac=new A(); }catch(e){ return; }
    const comp=ac.createDynamicsCompressor(); comp.threshold.value=-18; comp.ratio.value=4; comp.connect(ac.destination);
    master=ac.createGain(); master.gain.value=0; master.connect(comp);
    const brown=noiseBuf(ac,true), white=noiseBuf(ac,false);
    const n=Math.max(1,(o.engines()||[]).length);
    for(let i=0;i<n;i++){
      const pan=ac.createStereoPanner?ac.createStereoPanner():null; if(pan) pan.pan.value=n>1?(i?1:-1)*(o.pan||0.45):0;
      const out=ac.createGain(); out.gain.value=0; (pan?out.connect(pan).connect(master):out.connect(master));
      const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420; lp.Q.value=0.7; lp.connect(out);
      // propeller blade-pass hum and its second harmonic
      const o1=ac.createOscillator(); o1.type='sawtooth'; const g1=ac.createGain(); g1.gain.value=0.22; o1.connect(g1).connect(lp);
      const o2=ac.createOscillator(); o2.type='triangle'; const g2=ac.createGain(); g2.gain.value=0.12; o2.connect(g2).connect(lp);
      // combustion rumble: brown noise through a band around the firing frequency
      const nz=ac.createBufferSource(); nz.buffer=brown; nz.loop=true; const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=0.9; const gn=ac.createGain(); gn.gain.value=0.5;
      nz.connect(bp).connect(gn).connect(lp);
      o1.start(); o2.start(); nz.start(ac.currentTime+i*0.37);
      // turboprops: the gas generator's whine, above the propeller hum
      let wo=null, wgn=null; if(o.turbine){ wo=ac.createOscillator(); wo.type='sine'; wgn=ac.createGain(); wgn.gain.value=0; const hp=ac.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=500; wo.connect(hp).connect(wgn).connect(pan||master); wo.start(); }
      eng.push({o1,o2,bp,gn,out,lp,wo,wgn});
    }
    // airflow over the canopy
    const ws=ac.createBufferSource(); ws.buffer=white; ws.loop=true; const wl=ac.createBiquadFilter(); wl.type='lowpass'; wl.frequency.value=700; const wh=ac.createBiquadFilter(); wh.type='highpass'; wh.frequency.value=90;
    const wg=ac.createGain(); wg.gain.value=0; ws.connect(wh).connect(wl).connect(wg).connect(master); ws.start(); wind={wl,wg};
    master.gain.setTargetAtTime(0.55,ac.currentTime,0.8);
  }
  function click(){ if(!ac||!o.on()) return; const tt=ac.currentTime, s=ac.createBufferSource(), b=ac.createBuffer(1,Math.round(ac.sampleRate*0.03),ac.sampleRate), d=b.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,6); s.buffer=b; const f=ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=2600; f.Q.value=1.4; const g=ac.createGain(); g.gain.value=0.35;
    s.connect(f).connect(g).connect(ac.destination); s.start(tt); }
  const gest=()=>{ init(); if(ac&&ac.state==='suspended') ac.resume(); };
  addEventListener('pointerdown',gest,{capture:true}); addEventListener('keydown',gest,{capture:true});
  if(o.stage) o.stage.addEventListener('pointerdown',e=>{ if(e.target.closest&&e.target.closest('g.ctl,.ctl,button')) setTimeout(click,40); },{capture:true});
  function update(dt){ if(!ac) return; t+=dt; if(t<0.05) return; t=0; const now=ac.currentTime;
    const on=o.on(); master.gain.setTargetAtTime(on?0.55:0,now,0.15); if(!on) return;
    const E=o.engines()||[];
    eng.forEach((v,i)=>{ const e=E[i]||{rpm:0,thr:0}; const r=Math.max(0,+e.rpm||0), x=Math.min(1,r/rmax), bpf=r/60*blades;
      v.o1.frequency.setTargetAtTime(Math.max(8,bpf),now,0.08); v.o2.frequency.setTargetAtTime(Math.max(16,bpf*2.02),now,0.08);
      v.bp.frequency.setTargetAtTime(Math.max(30,r/60*2),now,0.1); v.lp.frequency.setTargetAtTime(260+520*x+300*(+e.thr||0),now,0.2);
      const lvl=r<60?0:(0.10+0.28*x)*(0.75+0.35*(+e.thr||0)); v.out.gain.setTargetAtTime(lvl,now,0.15);
      if(v.wo){ const ng=Math.max(0,+e.ng||0); v.wo.frequency.setTargetAtTime(700+ng*26,now,0.3); v.wgn.gain.setTargetAtTime(ng>8?0.012+0.028*Math.min(1,ng/100):0,now,0.3); } });
    const ias=Math.max(0,+o.ias()||0), w=Math.min(1,ias/170);
    wind.wg.gain.setTargetAtTime(0.16*w*w,now,0.3); wind.wl.frequency.setTargetAtTime(400+1400*w,now,0.3); }
  return {update,click,init};
}
G.SIMSOUND={attach};
})(window);
