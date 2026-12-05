/* NORDAP CFD wind tunnel – application: data loading, WebGL field rendering, overlays, plots, outline/properties,
   finite-wing model and the EASA 081 key concepts. Numbers come from cfd-core.js and the precomputed SU2 data. */
(function () {
  'use strict';
  const C = window.CFDCORE, $ = id => document.getElementById(id);
  const LANG = () => (window.LAB && LAB.lang) || 'en';
  const t = (en, no) => LANG() === 'no' ? no : en;
  const BASE = 'data/cfd/';
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
  const fmt = (v, d) => Number.isFinite(v) ? v.toFixed(d) : '–';
  const fsig = (v, s) => Number.isFinite(v) ? (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(s - 1) : v.toPrecision(s)) : '–';

  /* ---------------- geometry / dataset catalogue ---------------- */
  const GEO = {
    n0012: { name: 'NACA 0012', en: 'Symmetric section, 12 % thick. The standard reference aerofoil (tail surfaces, helicopter blades).', no: 'Symmetrisk profil, 12 % tykk. Standard referanseprofil (haleflater, helikopterblader).' },
    n4412: { name: 'NACA 4412', en: 'Cambered section, 4 % camber at 40 % chord, 12 % thick. Typical of light-aircraft wings.', no: 'Krummet profil, 4 % krumning ved 40 % korde, 12 % tykk. Typisk for småflyvinger.' },
    rae2822: { name: 'RAE 2822', en: 'Supercritical section, 12 % thick: flat upper surface and aft camber to weaken the shock. Transonic airliner wings use the same idea.', no: 'Superkritisk profil, 12 % tykk: flat overside og krumning bak for å svekke sjokket. Transoniske trafikkflyvinger bygger på samme idé.' },
    hl30p30n: { name: '30P30N', en: 'Three-element high-lift section: slat 30°, main element, flap 30° (McDonnell Douglas/NASA). Shows what slats and flaps do to the flow.', no: 'Høyløftprofil med tre elementer: slat 30°, hovedelement, klaff 30° (McDonnell Douglas/NASA). Viser hva slats og klaffer gjør med strømningen.' }
  };
  const DATASETS = [
    { id: 'n0012@6', geo: 'n0012', re: 6e6, sweeps: ['n0012', 'n0012_mach'], symmetric: true, exp: 'n0012' },
    { id: 'n0012@2', geo: 'n0012', re: 2e6, sweeps: ['n0012_re2'], symmetric: true },
    { id: 'n0012@9', geo: 'n0012', re: 9e6, sweeps: ['n0012_re9'], symmetric: true },
    { id: 'n4412@1.52', geo: 'n4412', re: 1.52e6, sweeps: ['n4412'], exp: 'n4412' },
    { id: 'rae2822@6.5', geo: 'rae2822', re: 6.5e6, sweeps: ['rae2822'], exp: 'rae2822' },
    { id: 'hl30p30n@1.71', geo: 'hl30p30n', re: 1.71e6, sweeps: ['hl30p30n'] }
  ];

  /* ---------------- quantities ---------------- */
  const Q = [
    { k: 'vel', i: 0, en: 'Velocity magnitude', no: 'Hastighet', u: 'V/V∞', si: 'm/s', map: 0 },
    { k: 'cp', i: 3, en: 'Pressure coefficient Cp', no: 'Trykkoeffisient Cp', u: '–', map: 0 },
    { k: 'p', i: 4, en: 'Static pressure', no: 'Statisk trykk', u: 'p/p∞', si: 'kPa', map: 0 },
    { k: 'mach', i: 5, en: 'Mach number', no: 'Machtall', u: '–', map: 0, sonic: 1 },
    { k: 'u', i: 1, en: 'Velocity along the free stream', no: 'Hastighet langs friststrømmen', u: 'u/V∞', si: 'm/s', map: 2 },
    { k: 'v', i: 2, en: 'Velocity across the free stream', no: 'Hastighet på tvers av friststrømmen', u: 'v/V∞', si: 'm/s', map: 2, sym: 1 },
    { k: 'ptl', i: 6, en: 'Total-pressure loss', no: 'Totaltrykktap', u: '1 − p₀/p₀∞', map: 1 },
    { k: 'vort', i: 7, en: 'Vorticity (signed log scale)', no: 'Virvling (logaritmisk med fortegn)', u: 'ωc/V∞', map: 2, sym: 1 },
    { k: 'tke', i: 8, en: 'Turbulent kinetic energy', no: 'Turbulent kinetisk energi', u: 'k/V∞²', map: 1 },
    { k: 'sep', i: 9, en: 'Flow separation (backflow)', no: 'Strømningsavløsning (tilbakestrømning)', u: 'u/V∞', map: 2 },
    { k: 'sch', i: 10, en: 'Numerical schlieren |∇ρ|', no: 'Numerisk schlieren |∇ρ|', u: 'log₁₀ |∇ρ| c/ρ∞', map: 3 }
  ];
  const QK = Object.fromEntries(Q.map(q => [q.k, q]));
  const CMAPS = [
    { k: 'turbo', en: 'Turbo (rainbow)', no: 'Turbo (regnbue)' },
    { k: 'viridis', en: 'Viridis (perceptual)', no: 'Viridis (perseptuell)' },
    { k: 'coolwarm', en: 'Cool–warm (diverging)', no: 'Kald–varm (divergerende)' },
    { k: 'gray', en: 'Greyscale', no: 'Gråtoner' },
    { k: 'jet', en: 'Rainbow (classic CFD)', no: 'Regnbue (klassisk CFD)' }
  ];
  function cmapTable() {
    const N = 256, out = new Uint8Array(N * 4 * CMAPS.length);
    const turbo = x => [0.13572138 + x * (4.6153926 + x * (-42.66032258 + x * (132.13108234 + x * (-152.94239396 + x * 59.28637943)))),
      0.09140261 + x * (2.19418839 + x * (4.84296658 + x * (-14.18503333 + x * (4.27729857 + x * 2.82956604)))),
      0.1066733 + x * (12.64194608 + x * (-60.58204836 + x * (110.36276771 + x * (-89.90310912 + x * 27.34824973))))];
    const vc = [[0.2777273272234177, 0.005407344544966578, 0.3340998053353061], [0.1050930431085774, 1.404613529898575, 1.384590162594685], [-0.3308618287255563, 0.214847559468213, 0.09509516302823659], [-4.634230498983486, -5.799100973351585, -19.33244095627987], [6.228269936347081, 14.17993336680509, 56.69055260068105], [4.776384997670288, -13.74514537774601, -65.35303263337234], [-5.435455855934631, 4.645852612178535, 26.3124352495832]];
    const viridis = x => [0, 1, 2].map(c => vc[0][c] + x * (vc[1][c] + x * (vc[2][c] + x * (vc[3][c] + x * (vc[4][c] + x * (vc[5][c] + x * vc[6][c]))))));
    const cw = [[0.230, 0.299, 0.754], [0.348, 0.466, 0.888], [0.484, 0.622, 0.975], [0.619, 0.744, 0.999], [0.865, 0.865, 0.865], [0.958, 0.769, 0.678], [0.968, 0.657, 0.537], [0.887, 0.413, 0.324], [0.706, 0.016, 0.150]];
    const coolwarm = x => { const f = x * 8, i = Math.min(7, Math.floor(f)), w = f - i; return [0, 1, 2].map(c => cw[i][c] * (1 - w) + cw[i + 1][c] * w); };
    const gray = x => [x * 0.92 + 0.04, x * 0.92 + 0.04, x * 0.92 + 0.04];
    const jet = x => { const h = (1 - x) * 240 / 60, c = 1, xx = c * (1 - Math.abs(h % 2 - 1)); const [r, g, b] = h < 1 ? [c, xx, 0] : h < 2 ? [xx, c, 0] : h < 3 ? [0, c, xx] : [0, xx, c]; return [r, g, b]; };
    const F = [turbo, viridis, coolwarm, gray, jet];
    F.forEach((f, m) => { for (let i = 0; i < N; i++) { const c = f(i / (N - 1)); for (let k = 0; k < 3; k++) out[(m * N + i) * 4 + k] = Math.max(0, Math.min(255, Math.round(c[k] * 255))); out[(m * N + i) * 4 + 3] = 255; } });
    return out;
  }
  const CMT = cmapTable();
  const cmapRGB = (m, x) => { const i = Math.max(0, Math.min(255, Math.round(x * 255))), o = (m * 256 + i) * 4; return [CMT[o], CMT[o + 1], CMT[o + 2]]; };

  /* ---------------- state ---------------- */
  const S = {
    ds: null, dsDef: null, M: 0.15, alpha: 4, node: 'results', qty: 'cp', cmap: null, auto: true, vmin: -2, vmax: 1, bands: 0, lines: 1, nlev: 16,
    frame: 'wind', show: { basics: 0, stream: 1, vec: 0, part: 0, mesh: 0, body: 1, cparrow: 0, forces: 1, sep: 1, sonic: 1 }, sdens: 22, swall: 0, si: 0,
    dock: '', blSide: 'u', blSt: 0.5, wakeX: 1.5, polar: 'cla',
    wing: { AR: 9.4, taper: 0.24, washout: 3, h: 0.2, ground: 0, alpha: 4 }, probe: null, view: null
  };
  const sweeps = {}; let INDEX = null, EXP = {};

  /* ---------------- loading ---------------- */
  async function getJSON(u) { const r = await fetch(u, { cache: 'force-cache' }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
  async function loadSweep(id) {
    if (sweeps[id]) return sweeps[id];
    const sw = await getJSON(BASE + id + '/sweep.json?v=' + (INDEX.v || 1));
    sw.base = BASE + id + '/'; sweeps[id] = sw; return sw;
  }
  async function openDataset(def) {
    const list = [];
    for (const id of def.sweeps) if (INDEX.sweeps.includes(id)) list.push(await loadSweep(id));
    const ds = new C.Dataset(def, list);
    ds.def = def;
    return ds;
  }
  /* decoded snapshots: LRU cache of the integer planes */
  const DEC = new Map(), PEND = new Map(); const LRU_MAX = 48;
  let decCanvas = null;
  function decodeBitmap(bmp) {
    if (!decCanvas) { decCanvas = document.createElement('canvas'); }
    decCanvas.width = bmp.width; decCanvas.height = bmp.height;
    const cx = decCanvas.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0);
    const d = cx.getImageData(0, 0, bmp.width, bmp.height).data, n = bmp.width * bmp.height, g = new Uint8Array(n);
    for (let i = 0; i < n; i++) g[i] = d[i * 4];
    return g;
  }
  function fetchSnap(s) {
    if (DEC.has(s.key)) { const v = DEC.get(s.key); DEC.delete(s.key); DEC.set(s.key, v); return Promise.resolve(v); }
    if (PEND.has(s.key)) return PEND.get(s.key);
    const p = (async () => {
      const r = await fetch(s.sw.base + s.f + '.webp?v=' + (INDEX.v || 1), { cache: 'force-cache' });
      const blob = await r.blob();
      let bmp;
      try { bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
      catch (e) { bmp = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(blob); }); }
      const g = decodeBitmap(bmp);
      const dec = C.decodeImage(g, bmp.width, s.sw);
      DEC.set(s.key, dec); PEND.delete(s.key);
      while (DEC.size > LRU_MAX) DEC.delete(DEC.keys().next().value);
      return dec;
    })();
    PEND.set(s.key, p); return p;
  }
  function prefetchAround(W) {
    // neighbours in alpha at the same Mach groups, so that slider moves stay instant
    const ds = S.ds; if (!ds) return;
    const aa = Math.abs(S.alpha);
    for (const g of ds.groups) {
      if (Math.abs(g.m - S.M) > 0.12) continue;
      for (const s of g.snaps) if (Math.abs(s.a - aa) <= 3.1) fetchSnap(s);
    }
  }

  /* ---------------- current state ---------------- */
  let W = null, F = null, SURF = null, COEF = null, sample = null, needField = true, fieldReady = false;
  function update(reason) {
    const ds = S.ds; if (!ds) return;
    W = ds.weights(S.M, S.alpha);
    COEF = ds.coeffs(W);
    SURF = ds.surface(W);
    const missing = W.list.filter(o => !DEC.has(o.s.key));
    if (missing.length) {
      $('load').hidden = false; $('load').firstChild.textContent = t('Loading CFD solution…', 'Laster CFD-løsning …');
      Promise.all(missing.map(o => fetchSnap(o.s))).then(() => { $('load').hidden = true; update('loaded'); }).catch(e => { $('load').firstChild.textContent = t('Could not load the solution data.', 'Kunne ikke laste løsningsdataene.'); console.error(e); });
      if (!fieldReady) { renderTexts(); return; }
    } else {
      F = C.blendFields(W, s => DEC.get(s.key), W.list[0].s.sw, F);
      sample = C.sampler(F, W.list[0].s.sw);
      fieldReady = true; needField = true;
      if (S.auto) { autoRange(); const a1 = $('pMin'), a2 = $('pMax'); if (a1) a1.value = +S.vmin.toPrecision(4); if (a2) a2.value = +S.vmax.toPrecision(4); }
      streams = null;
    }
    renderTexts();
    prefetchAround(W);
    dirty(); dockDirty();
  }

  /* ---------------- WebGL ---------------- */
  let gl = null, prog = null, mprog = null, tex = {}, meshBuf = null, meshSw = null;
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D tN,tN2,tF,tF2,tC;
uniform vec4 bN,bF; uniform vec2 res; uniform float dpr; uniform vec3 view;
uniform vec2 rot; uniform vec2 fsa; uniform vec2 piv;
uniform int qty; uniform float vmin,vmax,cmrow,bands,lines,nlev,sonic,M,vdec;
out vec4 o;
vec4 S(vec2 b,out float vo){
  vec2 tn=(b-bN.xy)/(bN.zw-bN.xy);
  if(tn.x>=0.&&tn.y>=0.&&tn.x<=1.&&tn.y<=1.){ vo=texture(tN2,tn).r; return texture(tN,tn); }
  vec2 tf=(b-bF.xy)/(bF.zw-bF.xy);
  if(tf.x>=0.&&tf.y>=0.&&tf.x<=1.&&tf.y<=1.){ vo=texture(tF2,tf).r; return texture(tF,tf); }
  vo=0.; return vec4(fsa.x,fsa.y,0.,0.);
}
float mach(float q){ float d=1.+.2*M*M*(1.-q*q); return d>0.? q*M/sqrt(d):9.; }
void main(){
  vec2 fc=gl_FragCoord.xy/dpr;
  vec2 w=view.xy+(fc-.5*res)*view.z;
  vec2 r=w-piv; vec2 b=piv+vec2(rot.x*r.x-rot.y*r.y, rot.y*r.x+rot.x*r.y);
  float vo; vec4 f=S(b,vo);
  float u=f.x,v=f.y,cp=f.z,tu=f.w,q=length(f.xy);
  float uw=u*fsa.x+v*fsa.y, vw=-u*fsa.y+v*fsa.x;
  float val=0.;
  float p=1.+cp*.7*M*M, m=mach(q), T=1.+.2*M*M*(1.-q*q);
  if(qty==0) val=q; else if(qty==1) val=uw; else if(qty==2) val=vw; else if(qty==3) val=cp; else if(qty==4) val=p;
  else if(qty==5) val=m; else if(qty==6) val=1.-p*pow((1.+.2*m*m)/(1.+.2*M*M),3.5); else if(qty==7) val=vo;
  else if(qty==8) val=tu*tu; else if(qty==9) val=uw;
  else if(qty==10){ float rho=p/T; float g=length(vec2(dFdx(rho),dFdy(rho)))/(view.z/dpr); val=log(max(g,1e-6))/log(10.); }
  float tt=clamp((val-vmin)/(vmax-vmin),0.,1.);
  if(bands>0.) tt=(floor(min(tt,.9999)*bands)+.5)/bands;
  vec3 col=texture(tC,vec2(tt,cmrow)).rgb;
  if(qty==9){ float g=clamp(q/1.6,0.,1.); col=vec3(.16+.5*g,.19+.5*g,.24+.5*g); if(uw<0.) col=mix(col,vec3(.93,.22,.18),clamp(.35-uw*4.,0.,1.)); }
  if(lines>0.&&qty!=9){ float fl=(val-vmin)/(vmax-vmin)*nlev; float d=abs(fract(fl-.5)-.5)/max(fwidth(fl),1e-5); col*=mix(.5,1.,smoothstep(.3,1.3,d)); }
  if(sonic>0.){ float d=abs(m-1.)/max(fwidth(m),1e-5); col=mix(vec3(1.),col,smoothstep(.6,1.6,d)); }
  o=vec4(col,1.);
}`;
  const MVS = `#version 300 es
in vec2 p; uniform vec4 win; uniform vec3 view; uniform vec2 res; uniform vec2 rot; uniform vec2 piv;
void main(){ vec2 b=win.xy+p*(win.zw-win.xy); vec2 r=b-piv; vec2 w=piv+vec2(rot.x*r.x+rot.y*r.y,-rot.y*r.x+rot.x*r.y);
  vec2 s=(w-view.xy)/view.z/(.5*res); gl_Position=vec4(s,0.,1.); }`;
  const MFS = `#version 300 es
precision mediump float; out vec4 o; void main(){ o=vec4(.86,.92,1.,.42); }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function mk(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
  function initGL() {
    const cv = $('gl');
    gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) { $('vp').insertAdjacentHTML('beforeend', '<div class="cx-load">' + t('This browser does not support WebGL 2.', 'Denne nettleseren støtter ikke WebGL 2.') + '</div>'); return false; }
    prog = mk(VS, FS); mprog = mk(MVS, MFS);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    prog.vb = vb; prog.vao = gl.createVertexArray(); gl.bindVertexArray(prog.vao);
    const lp = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    for (const k of ['tN', 'tN2', 'tF', 'tF2', 'tC']) { tex[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.bindTexture(gl.TEXTURE_2D, tex.tC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, CMAPS.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, CMT);
    prog.u = {}; for (const n of ['tN', 'tN2', 'tF', 'tF2', 'tC', 'bN', 'bF', 'res', 'dpr', 'view', 'rot', 'fsa', 'piv', 'qty', 'vmin', 'vmax', 'cmrow', 'bands', 'lines', 'nlev', 'sonic', 'M', 'vdec']) prog.u[n] = gl.getUniformLocation(prog, n);
    mprog.u = {}; for (const n of ['win', 'view', 'res', 'rot', 'piv']) mprog.u[n] = gl.getUniformLocation(mprog, n);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }, false);
    cv.addEventListener('webglcontextrestored', () => { initGL(); needField = true; meshSw = null; dirty(); }, false);
    return true;
  }
  /* float32 -> float16 (round to nearest) */
  const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  function toHalf(v) {
    f32[0] = v; const x = u32[0], s = (x >>> 16) & 0x8000; let e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
    if (e <= 0) { if (e < -10) return s; m |= 0x800000; const sh = 14 - e; return s | ((m + (1 << (sh - 1))) >> sh); }
    if (e >= 31) return s | 0x7c00;
    const r = s | (e << 10) | ((m + 0x1000) >> 13); return r;
  }
  function uploadField() {
    const sw = W.list[0].s.sw;
    for (const [part, A, B] of [['near', 'tN', 'tN2'], ['far', 'tF', 'tF2']]) {
      const g = sw[part], n = g.nx * g.ny, T = F[part];
      const a = new Uint16Array(n * 4), b = new Uint16Array(n);
      for (let i = 0; i < n; i++) { a[i * 4] = toHalf(T.u[i]); a[i * 4 + 1] = toHalf(T.v[i]); a[i * 4 + 2] = toHalf(T.cp[i]); a[i * 4 + 3] = toHalf(T.tu[i]); b[i] = toHalf(T.vo[i]); }
      gl.bindTexture(gl.TEXTURE_2D, tex[A]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, g.nx, g.ny, 0, gl.RGBA, gl.HALF_FLOAT, a);
      gl.bindTexture(gl.TEXTURE_2D, tex[B]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, g.nx, g.ny, 0, gl.RED, gl.HALF_FLOAT, b);
    }
    needField = false;
  }
  async function ensureMesh(sw) {
    if (meshSw === sw || !sw.medges) return;
    if (!sw.meshData) { const r = await fetch(sw.base + 'mesh.bin?v=' + (INDEX.v || 1)); sw.meshData = new Int16Array(await r.arrayBuffer()); }
    if (!gl) return;
    if (!meshBuf) meshBuf = gl.createBuffer();
    if (!mprog.vao) mprog.vao = gl.createVertexArray();
    gl.bindVertexArray(mprog.vao); gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf); gl.bufferData(gl.ARRAY_BUFFER, sw.meshData, gl.STATIC_DRAW);
    const lp = gl.getAttribLocation(mprog, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.SHORT, true, 0, 0);
    gl.bindVertexArray(null);
    meshSw = sw; meshSw.nverts = sw.meshData.length / 2; dirty();
  }

  /* ---------------- view transform ---------------- */
  const PIV = [0.25, 0];
  function frameAngle() { return S.frame === 'wind' ? S.alpha * Math.PI / 180 : 0; }
  function vpSize() { const r = $('vp').getBoundingClientRect(); return [Math.max(10, r.width), Math.max(10, r.height)]; }
  function fit(kind) {
    const [w, h] = vpSize();
    const geo = S.ds ? S.ds.sweeps[0].loops : null;
    let x0 = -0.35, x1 = 1.45, cy = 0;
    if (geo) { const xs = geo.map(g => [g.xmin, g.xmax]).flat(); x0 = Math.min(...xs) - 0.35; x1 = Math.max(...xs) + 0.45; }
    if (kind === 'le') { x0 = -0.06; x1 = 0.22; }
    if (kind === 'te') { x0 = 0.8; x1 = 1.2; }
    if (kind === 'aoa') { x0 -= 0.4; x1 -= 0.1; }
    const sc = Math.max((x1 - x0) / w, 0.9 / h);
    S.view = { cx: 0.5 * (x0 + x1), cy: kind === 'le' ? 0.02 : cy, s: sc }; if (!kind || kind === 'aoa') S.fitS = sc;
    if (kind === 'le' || kind === 'te') { const a = frameAngle(); const bx = kind === 'le' ? 0.02 : 1.0; const r = [bx - PIV[0], 0]; S.view.cx = PIV[0] + Math.cos(a) * r[0]; S.view.cy = -Math.sin(a) * r[0]; }
    streams = null; dirty();
  }
  const w2s = (x, y) => { const [w, h] = vpSize(); return [(x - S.view.cx) / S.view.s + w / 2, h / 2 - (y - S.view.cy) / S.view.s]; };
  const s2w = (px, py) => { const [w, h] = vpSize(); return [S.view.cx + (px - w / 2) * S.view.s, S.view.cy - (py - h / 2) * S.view.s]; };
  function w2b(x, y) { const a = frameAngle(), c = Math.cos(a), s = Math.sin(a), rx = x - PIV[0], ry = y - PIV[1]; return [PIV[0] + c * rx - s * ry, PIV[1] + s * rx + c * ry]; }
  function b2w(x, y) { const a = frameAngle(), c = Math.cos(a), s = Math.sin(a), rx = x - PIV[0], ry = y - PIV[1]; return [PIV[0] + c * rx + s * ry, PIV[1] - s * rx + c * ry]; }
  const b2s = (x, y) => { const w = b2w(x, y); return w2s(w[0], w[1]); };

  /* ---------------- rendering ---------------- */
  let isDirty = true, raf = 0;
  function dirty() { isDirty = true; if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    if (S.node === 'wing') { drawWing(); isDirty = false; return; }
    if (isDirty || S.show.part) { draw(); isDirty = false; }
    if (S.show.part) raf = requestAnimationFrame(frame);
  }
  function resize() {
    const dpr = DPR(), [w, h] = vpSize();
    for (const id of ['gl', 'ov']) { const c = $(id); const W2 = Math.round(w * dpr), H2 = Math.round(h * dpr); if (c.width !== W2 || c.height !== H2) { c.width = W2; c.height = H2; } }
    if (!S.view) fit(); streams = null; dirty();
  }
  function qtyRange() {
    const q = QK[S.qty];
    if (q.k === 'sep') return [-0.3, 1.6];
    return [S.vmin, S.vmax];
  }
  function draw() {
    if (!gl || !fieldReady || !W) { drawOverlay(); return; }
    if (needField) uploadField();
    const [w, h] = vpSize(), dpr = DPR(), sw = W.list[0].s.sw;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.useProgram(prog); gl.bindVertexArray(prog.vao);
    const U = prog.u; let unit = 0;
    for (const k of ['tN', 'tN2', 'tF', 'tF2', 'tC']) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(U[k], unit++); }
    gl.uniform4f(U.bN, sw.near.x0, sw.near.y0, sw.near.x1, sw.near.y1);
    gl.uniform4f(U.bF, sw.far.x0, sw.far.y0, sw.far.x1, sw.far.y1);
    gl.uniform2f(U.res, w, h); gl.uniform1f(U.dpr, dpr);
    gl.uniform3f(U.view, S.view.cx, S.view.cy, S.view.s);
    const a = frameAngle(); gl.uniform2f(U.rot, Math.cos(a), Math.sin(a));
    const al = S.alpha * Math.PI / 180; gl.uniform2f(U.fsa, Math.cos(al), Math.sin(al));
    gl.uniform2f(U.piv, PIV[0], PIV[1]);
    const q = QK[S.qty]; gl.uniform1i(U.qty, q.i);
    const [vmin, vmax] = qtyRange(); gl.uniform1f(U.vmin, q.rev ? vmax : vmin); gl.uniform1f(U.vmax, q.rev ? vmin : vmax);
    gl.uniform1f(U.cmrow, (cmapIndex() + 0.5) / CMAPS.length);
    gl.uniform1f(U.bands, S.bands); gl.uniform1f(U.lines, S.lines && !['vort', 'tke', 'sch'].includes(S.qty) ? 1 : 0); gl.uniform1f(U.nlev, S.nlev);
    gl.uniform1f(U.sonic, S.show.sonic && S.M > 0.35 ? 1 : 0); gl.uniform1f(U.M, S.M); gl.uniform1f(U.vdec, sw.vortdec);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (S.show.mesh && meshSw === sw && meshSw.nverts) {
      gl.useProgram(mprog); gl.bindVertexArray(mprog.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const mw = sw.meshwin; gl.uniform4f(mprog.u.win, mw[0], mw[2], mw[1], mw[3]);
      gl.uniform3f(mprog.u.view, S.view.cx, S.view.cy, S.view.s); gl.uniform2f(mprog.u.res, w, h); gl.uniform2f(mprog.u.rot, Math.cos(a), Math.sin(a)); gl.uniform2f(mprog.u.piv, PIV[0], PIV[1]);
      gl.drawArrays(gl.LINES, 0, meshSw.nverts); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    drawOverlay();
  }
  function cmapIndex() { const q = QK[S.qty]; const k = S.cmap || (q.map === 0 ? 'turbo' : q.map === 1 ? 'viridis' : q.map === 3 ? 'gray' : 'coolwarm'); return CMAPS.findIndex(c => c.k === k); }

  /* ---------------- overlay ---------------- */
  let streams = null, parts = null;
  function inBody(x, y) {
    for (const g of W.list[0].s.sw.loops) {
      if (x < g.xmin || x > g.xmax) continue;
      if (W.mirror ? (-y < g.ymin || -y > g.ymax) : (y < g.ymin || y > g.ymax)) continue;
      let ins = false; const X = g.x, Y = g.y, n = g.n;
      for (let i = 0, j = n - 1; i < n; j = i++) if (((Y[i] > y) !== (Y[j] > y)) && (x < (X[j] - X[i]) * (y - Y[i]) / (Y[j] - Y[i]) + X[i])) ins = !ins;
      if (W.mirror ? false : ins) return true;
      if (W.mirror) { let i2 = false; for (let i = 0, j = n - 1; i < n; j = i++) if (((-Y[i] > y) !== (-Y[j] > y)) && (x < (X[j] - X[i]) * (y + Y[i]) / (-Y[j] + Y[i]) + X[i])) i2 = !i2; if (i2) return true; }
    }
    return false;
  }
  const tmp = [0, 0];
  function vel(x, y) { const r = sample(x, y, ['u', 'v'], tmp); return r ? [r[0], r[1]] : null; }
  function traceLine(x, y, dir, h, maxN) {
    const pts = [x, y], spd = [];
    for (let n = 0; n < maxN; n++) {
      const v1 = vel(x, y); if (!v1) break;
      const q1 = Math.hypot(v1[0], v1[1]); if (q1 < 2e-3) break;
      const xm = x + 0.5 * dir * h * v1[0] / q1, ym = y + 0.5 * dir * h * v1[1] / q1;
      const v2 = vel(xm, ym); if (!v2) break;
      const q2 = Math.hypot(v2[0], v2[1]); if (q2 < 2e-3) break;
      x += dir * h * v2[0] / q2; y += dir * h * v2[1] / q2;
      if (inBody(x, y)) break;
      pts.push(x, y); spd.push(q2);
    }
    return { pts, spd };
  }
  function computeStreams() {
    const [w, h] = vpSize(), out = [];
    const step = S.view.s * 2.2, sp = Math.max(8, 600 / S.sdens);
    for (let py = sp / 2; py < h; py += sp) {
      const wp = s2w(4, py); const b = w2b(wp[0], wp[1]);
      if (inBody(b[0], b[1])) continue;
      out.push(traceLine(b[0], b[1], 1, step, 2600));
    }
    if (S.swall) {   // seeds just off the wall, traced both ways: shows separation bubbles and recirculation
      for (const L of SURF.loops) for (let k = 0; k < 2; k++) {
        const sx = L.sx[k], sy = L.sy[k];
        for (let i = 6; i < C.NS - 2; i += 9) {
          const tx = sx[i + 1] - sx[i - 1], ty = sy[i + 1] - sy[i - 1], m = Math.hypot(tx, ty) || 1;
          let nx = -ty / m, ny = tx / m; if (k === 1) { nx = -nx; ny = -ny; }
          if (W.mirror) { nx = -nx; ny = -ny; }
          const px = sx[i] + nx * 0.006, py = sy[i] + ny * 0.006;
          const a = traceLine(px, py, 1, step, 900), bb = traceLine(px, py, -1, step, 900);
          out.push(a, bb);
        }
      }
    }
    streams = out;
  }
  function drawOverlay() {
    const c = $('ov'), x = c.getContext('2d'), dpr = DPR(), [w, h] = vpSize();
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    if (!W || !SURF) return;
    const sw = W.list[0].s.sw;
    if (fieldReady && S.show.stream) {
      if (!streams) computeStreams();
      x.lineWidth = 1.1;
      for (const L of streams) {
        const p = L.pts; if (p.length < 4) continue;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const q = L.spd[i >> 1] || 1; const col = cmapRGB(0, Math.min(1, q / 1.8));
          const a = b2s(p[i], p[i + 1]), b = b2s(p[i + 2], p[i + 3]);
          x.strokeStyle = S.qty === 'vel' || S.qty === 'mach' ? 'rgba(255,255,255,.78)' : `rgba(${col[0]},${col[1]},${col[2]},.0)`;
          if (i === 0) { x.beginPath(); x.moveTo(a[0], a[1]); }
          x.lineTo(b[0], b[1]);
        }
        x.strokeStyle = S.qty === 'vel' || S.qty === 'mach' || S.qty === 'sep' ? 'rgba(255,255,255,.75)' : 'rgba(10,14,20,.72)';
        x.stroke();
      }
    }
    if (fieldReady && S.show.vec) {
      const sp = 28; x.lineWidth = 1.2;
      for (let py = sp / 2; py < h; py += sp) for (let px = sp / 2; px < w; px += sp) {
        const wp = s2w(px, py), b = w2b(wp[0], wp[1]); if (inBody(b[0], b[1])) continue;
        const v = vel(b[0], b[1]); if (!v) continue;
        const a = frameAngle(), vx = Math.cos(a) * v[0] + Math.sin(a) * v[1], vy = -Math.sin(a) * v[0] + Math.cos(a) * v[1];
        const q = Math.hypot(vx, vy), L = Math.min(1, q / 1.6) * sp * 0.9; if (L < 1.5) continue;
        const ux = vx / q, uy = -vy / q, ex = px + ux * L, ey = py + uy * L;
        x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.85)';
        x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
        x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - ux * 5 - uy * 2.5, ey - uy * 5 + ux * 2.5); x.lineTo(ex - ux * 5 + uy * 2.5, ey - uy * 5 - ux * 2.5); x.fill();
      }
    }
    if (fieldReady && S.show.part) drawParticles(x, w, h);
    // focus: when the basics (chord, airflow, α) are drawn, dim the field so the lines read clearly
    if (S.show.geo && fieldReady) { x.fillStyle = 'rgba(8,12,18,.5)'; x.fillRect(0, 0, w, h); }
    // body
    if (S.show.body) for (const g of sw.loops) {
      x.beginPath();
      for (let i = 0; i < g.n; i++) { const p = b2s(g.x[i], W.mirror ? -g.y[i] : g.y[i]); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }
      x.closePath(); x.fillStyle = '#353E48'; x.fill(); x.strokeStyle = '#C9D3DC'; x.lineWidth = 1; x.stroke();
    }
    // the basics drawn on the section: chord line, relative airflow and the angle of attack between them (Key concepts → Show in the model)
    if (S.show.geo && fieldReady) {
      const g0 = sw.loops[0]; let iL = 0, iT = 0; for (let i = 0; i < g0.n; i++) { if (g0.x[i] < g0.x[iL]) iL = i; if (g0.x[i] > g0.x[iT]) iT = i; }
      const yy = i => W.mirror ? -g0.y[i] : g0.y[i], LE = [g0.x[iL], yy(iL)], TE = [g0.x[iT], yy(iT)];
      const cdx = TE[0] - LE[0], cdy = TE[1] - LE[1], cl = Math.hypot(cdx, cdy), cu = [cdx / cl, cdy / cl];
      const up = vel(LE[0] - 3, LE[1]) || vel(LE[0] - 1.2, LE[1]) || [1, 0], ar = S.alpha * Math.PI / 180, rot = sg => [cu[0] * Math.cos(sg * ar) - cu[1] * Math.sin(sg * ar), cu[0] * Math.sin(sg * ar) + cu[1] * Math.cos(sg * ar)];
      const fA = rot(1), fB = rot(-1), fd = (fA[0] * up[0] + fA[1] * up[1]) >= (fB[0] * up[0] + fB[1] * up[1]) ? fA : fB;
      const sL = b2s(LE[0], LE[1]), sT = b2s(TE[0], TE[1]), sCe = b2s(LE[0] - cu[0] * cl * .55, LE[1] - cu[1] * cl * .55), sCt = b2s(TE[0] + cu[0] * cl * .2, TE[1] + cu[1] * cl * .2);
      const sF0 = b2s(LE[0] - fd[0] * cl * 2, LE[1] - fd[1] * cl * 2), sF1 = b2s(LE[0] + fd[0] * cl * 1.15, LE[1] + fd[1] * cl * 1.15);
      const ln = (a, b, col, w, dash) => { x.save(); x.setLineDash(dash || []); x.lineCap = 'round'; x.strokeStyle = 'rgba(8,12,16,.6)'; x.lineWidth = w + 3; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.strokeStyle = col; x.lineWidth = w; x.stroke(); x.restore(); };
      const pill = (t, px, py, col, al) => { x.save(); x.font = '700 13px "Public Sans",system-ui,sans-serif'; const tw = x.measureText(t).width + 14, th = 22, x0 = al === 'right' ? px - tw : al === 'left' ? px : px - tw / 2; x.fillStyle = 'rgba(13,20,27,.92)'; x.strokeStyle = col; x.lineWidth = 1.2; x.beginPath(); x.roundRect ? x.roundRect(x0, py - th / 2, tw, th, 11) : x.rect(x0, py - th / 2, tw, th); x.fill(); x.stroke(); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, x0 + tw / 2, py + 1); x.restore(); };
      const AMB = '#F0B440', BLU = '#7FC6EE';
      ln(sF0, sF1, BLU, 2.6, [8, 5]);
      { const ux = sF1[0] - sF0[0], uy = sF1[1] - sF0[1], mm = Math.hypot(ux, uy), ex = sF0[0] + ux * .3, ey = sF0[1] + uy * .3, nx = ux / mm, ny = uy / mm; x.fillStyle = BLU; x.beginPath(); x.moveTo(ex + nx * 14, ey + ny * 14); x.lineTo(ex - ny * 7, ey + nx * 7); x.lineTo(ex + ny * 7, ey - nx * 7); x.closePath(); x.fill(); }
      ln(sCe, sCt, AMB, 3);
      const aC = Math.atan2(sT[1] - sL[1], sT[0] - sL[0]), aF = Math.atan2(sF1[1] - sL[1], sF1[0] - sL[0]), R = Math.hypot(sT[0] - sL[0], sT[1] - sL[1]) * .34;
      { const Rf = Math.hypot(sT[0] - sL[0], sT[1] - sL[1]) * .5, a1 = Math.atan2(sF0[1] - sL[1], sF0[0] - sL[0]), a2 = Math.atan2(sCe[1] - sL[1], sCe[0] - sL[0]);
        let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        x.save(); x.fillStyle = 'rgba(240,180,64,.42)'; x.beginPath(); x.moveTo(sL[0], sL[1]); x.arc(sL[0], sL[1], Rf, a1, a1 + d, d < 0); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(8,12,16,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(sL[0], sL[1], Rf, a1, a1 + d, d < 0); x.stroke(); x.strokeStyle = AMB; x.lineWidth = 3.2; x.stroke(); x.restore();
        const am = a1 + d / 2, px = sL[0] + Math.cos(am) * Rf, py = sL[1] + Math.sin(am) * Rf, side = Math.sin(am) <= 0 ? -1 : 1, bx = Math.max(16, px - 70), by = py + side * 92;
        x.save(); x.strokeStyle = 'rgba(8,12,16,.6)'; x.lineWidth = 5; x.beginPath(); x.moveTo(px, py); x.lineTo(bx + 60, by); x.stroke(); x.strokeStyle = AMB; x.lineWidth = 2.2; x.stroke(); x.fillStyle = AMB; x.beginPath(); x.arc(px, py, 4.5, 0, 7); x.fill(); x.restore();
        const t1 = 'α = ' + S.alpha.toFixed(1).replace('.', t('.', ',')) + '°  ' + t('angle of attack', 'angrepsvinkel'), t2 = t('the angle between the chord line and the relative airflow', 'vinkelen mellom kordelinjen og den relative luftstrømmen');
        x.save(); x.font = '700 14px "Public Sans",system-ui,sans-serif'; const w1 = x.measureText(t1).width; x.font = '500 12px "Public Sans",system-ui,sans-serif'; const bw = Math.max(w1, x.measureText(t2).width) + 22, bh = 44, x0 = Math.max(8, Math.min(w - bw - 8, bx)), y0 = Math.max(8, Math.min(h - bh - 8, by - bh / 2));
        x.fillStyle = 'rgba(255,255,255,.97)'; x.strokeStyle = AMB; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(x0, y0, bw, bh, 5) : x.rect(x0, y0, bw, bh); x.fill(); x.stroke();
        x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#0E151C'; x.font = '700 14px "Public Sans",system-ui,sans-serif'; x.fillText(t1, x0 + 11, y0 + 14); x.fillStyle = '#3A4650'; x.font = '500 12px "Public Sans",system-ui,sans-serif'; x.fillText(t2, x0 + 11, y0 + 32); x.restore(); }
      // pitch attitude is not angle of attack: a horizon below a climbing flight path (relative airflow along the path)
      if (S.show.att) { const g = 5 * Math.PI / 180, ah = Math.atan2(fd[1], fd[0]) + g, hd = [Math.cos(ah), Math.sin(ah)], GRN = '#7FD39B', WH = '#E9EEF2';
        const sH0 = b2s(LE[0] - hd[0] * cl * 1.4, LE[1] - hd[1] * cl * 1.4), sH1 = b2s(LE[0] + hd[0] * cl * 1.3, LE[1] + hd[1] * cl * 1.3); ln(sH0, sH1, WH, 2.2, [10, 6]);
        const arc = (r, a1, a2, col) => { let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; x.save(); x.strokeStyle = 'rgba(8,12,16,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(sL[0], sL[1], r, a1, a1 + d, d < 0); x.stroke(); x.strokeStyle = col; x.lineWidth = 3; x.stroke(); x.restore(); const m = a1 + d / 2; return [sL[0] + Math.cos(m) * (r + 14), sL[1] + Math.sin(m) * (r + 14)]; };
        const aH = Math.atan2(sH1[1] - sL[1], sH1[0] - sL[0]), aP = Math.atan2(sF1[1] - sL[1], sF1[0] - sL[0]), cl0 = Math.hypot(sT[0] - sL[0], sT[1] - sL[1]);
        const qT = arc(cl0 * .78, aH, aC, GRN), qG = arc(cl0 * 1.12, aH, aP, BLU);
        const lab = (q, s0, col) => { x.save(); x.font = '700 14px "Public Sans",system-ui,sans-serif'; x.fillStyle = col; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineWidth = 4; x.strokeStyle = 'rgba(8,12,16,.85)'; x.strokeText(s0, q[0] + 4, q[1]); x.fillText(s0, q[0] + 4, q[1]); x.restore(); };
        lab(qT, 'θ', GRN); lab(qG, 'γ', BLU);
        const rows = [[GRN, t('pitch θ = ', 'pitch θ = ') + (5 + S.alpha).toFixed(0) + '°', t('nose (chord) to the horizon', 'nesa (korden) mot horisonten')], [BLU, t('flight path γ = 5°', 'banevinkel γ = 5°'), t('path (relative airflow) to the horizon', 'banen (relativ luftstrøm) mot horisonten')], [AMB, 'α = ' + S.alpha.toFixed(0) + '°', t('chord to the relative airflow:  θ = γ + α', 'korden mot relativ luftstrøm:  θ = γ + α')], [WH, t('horizon', 'horisont'), t('dashed white line', 'stiplet hvit linje')]];
        x.save(); x.font = '500 12px "Public Sans",system-ui,sans-serif'; const bw = Math.max(...rows.map(r => x.measureText(r[2]).width)) + 190, bh = rows.length * 24 + 14, x0 = w - bw - 12, y0 = h - bh - 12;
        x.fillStyle = 'rgba(13,20,27,.92)'; x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.beginPath(); x.roundRect ? x.roundRect(x0, y0, bw, bh, 6) : x.rect(x0, y0, bw, bh); x.fill(); x.stroke();
        rows.forEach((r, i) => { const yy = y0 + 19 + i * 24; x.fillStyle = r[0]; x.fillRect(x0 + 10, yy - 2, 14, 4); x.font = '700 13px "Public Sans",system-ui,sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(r[1], x0 + 32, yy); x.fillStyle = '#AEB9C3'; x.font = '500 12px "Public Sans",system-ui,sans-serif'; x.fillText(r[2], x0 + 178, yy); }); x.restore(); }
      pill(t('chord line', 'kordelinje'), sCt[0], sCt[1] - 18, AMB, 'right');
      { const lx = Math.max(14, sL[0] - 260), ly = sF0[1] + (sL[1] - sF0[1]) * ((lx - sF0[0]) / ((sL[0] - sF0[0]) || 1)); pill(t('relative airflow →', 'relativ luftstrøm →'), lx, ly + 22, BLU, 'left'); }
      if (!S.show.att) { pill(t('leading edge', 'forkant'), sL[0] + 6, sL[1] + 30, '#E9EEF2', 'left'); pill(t('trailing edge', 'bakkant'), sT[0] + 10, sT[1] + 26, '#E9EEF2', 'left'); }
    }
    // "where to look": a callout for the concept that set up this view (Key concepts → Show in the model)
    if ((S.show.hl || S.show.basics) && fieldReady && SURF) {
      const L0 = SURF.loops[0], NS = C.NS, mean = k => { let a = 0; for (let i = 0; i < NS; i++) a += L0.sy[k][i]; return a / NS; }, up = mean(0) > mean(1) ? 0 : 1, lo = 1 - up;
      const SP = (k, i) => b2s(L0.sx[k][i], L0.sy[k][i]);
      const pill2 = (px, py, t1, t2, col, al) => { x.save(); x.font = '700 13px "Public Sans",system-ui,sans-serif'; const w1 = x.measureText(t1).width; x.font = '500 12px "Public Sans",system-ui,sans-serif'; const w2 = t2 ? x.measureText(t2).width : 0, bw = Math.max(w1, w2) + 20, bh = t2 ? 42 : 24;
        let x0 = al === 'right' ? px - bw : al === 'left' ? px : px - bw / 2; x0 = Math.max(6, Math.min(w - bw - 6, x0)); const y0 = Math.max(6, Math.min(h - bh - 6, py - bh / 2));
        x.fillStyle = 'rgba(255,255,255,.96)'; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(x0, y0, bw, bh, 4) : x.rect(x0, y0, bw, bh); x.fill(); x.stroke();
        x.fillStyle = '#0E151C'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 13px "Public Sans",system-ui,sans-serif'; x.fillText(t1, x0 + 10, y0 + (t2 ? 13 : 12)); if (t2) { x.font = '500 12px "Public Sans",system-ui,sans-serif'; x.fillStyle = '#3A4650'; x.fillText(t2, x0 + 10, y0 + 30); } x.restore(); return [x0, y0, bw, bh]; };
      const callout = (p, dx, dy, t1, t2, col) => { const bx = p[0] + dx, by = p[1] + dy; x.save(); x.strokeStyle = 'rgba(8,12,16,.6)'; x.lineWidth = 5; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(bx, by); x.stroke(); x.strokeStyle = col; x.lineWidth = 2.4; x.stroke();
        x.lineWidth = 3; x.beginPath(); x.arc(p[0], p[1], 11, 0, 7); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], 4, 0, 7); x.fill(); x.restore(); pill2(bx, by, t1, t2, col, dx < 0 ? 'right' : 'left'); };
      const minI = k => { let b = 9, bi = 0; for (let i = 1; i < NS - 1; i++) if (L0.cp[k][i] < b) { b = L0.cp[k][i]; bi = i; } return bi; };
      const near = (k, f) => { const x0 = L0.sx[k][0], x1 = L0.sx[k][NS - 1]; let bi = 0, bd = 9; for (let i = 0; i < NS; i++) { const d = Math.abs((L0.sx[k][i] - x0) / ((x1 - x0) || 1) - f); if (d < bd) { bd = d; bi = i; } } return bi; };
      const mloc = cp => { const M = S.M, r = 1 + 0.7 * M * M * cp; if (r <= 0) return 2; return Math.sqrt(Math.max(0, 5 * ((1 + 0.2 * M * M) * Math.pow(r, -2 / 7) - 1))); };
      const T = (en, no) => t(en, no), RED = '#E0533F', BLU = '#3E8ED0', AMB = '#E09A1E', GRN = '#2E9E5B';
      if (!S.show.hl && S.show.basics && SURF.loops.length === 1) {
        const nar = w < 560, T2 = (en, no) => nar ? '' : T(en, no);   // phones: names only, so the labels do not overlap
        // the stagnation point: the highest pressure near the nose
        let best = -9, bk = 0, bi = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < NS * 0.3; i++) if (L0.cp[k][i] > best) { best = L0.cp[k][i]; bk = k; bi = i; }
        callout(SP(bk, bi), nar ? -20 : -70, 64, T('Stagnation point', 'Stagnasjonspunkt'), T2('the air splits and stops: highest pressure', 'luften deler seg og stopper: høyest trykk'), RED);
        const iu = minI(up); callout(SP(up, iu), -40, -86, T('Suction peak', 'Sugtopp'), T2('fastest air, lowest pressure', 'raskest luft, lavest trykk'), BLU);
        const sp = (L0.sep || []).find(q => q.side === up) || (L0.sep || [])[0];
        if (sp) callout(SP(sp.side, sp.i0), 70, -40, T('Separation', 'Avløsning'), T2('the flow leaves the surface (red)', 'strømmen slipper overflaten (rødt)'), RED);
        const te = SP(up, NS - 1); callout(te, 34, nar ? 70 : 58, T(sp ? 'Wake (separated)' : 'Wake', sp ? 'Kjølvann (avløst)' : 'Kjølvann'), T2(sp ? 'a wide, slow wake: high drag' : 'the flow leaves the trailing edge smoothly', sp ? 'et bredt, langsomt kjølvann: stor motstand' : 'strømmen forlater bakkanten jevnt'), AMB);
      }
      switch (S.show.hl) {
        case 'stag': { let best = -9, bk = 0, bi = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < NS * 0.3; i++) if (L0.cp[k][i] > best) { best = L0.cp[k][i]; bk = k; bi = i; }
          callout(SP(bk, bi), -80, 70, T('Stagnation point', 'Stagnasjonspunkt'), T('the air stops here: Cp = 1, the highest pressure', 'luften stopper her: Cp = 1, høyest trykk'), RED); break; }
        case 'suction': { const i = minI(up); callout(SP(up, i), -40, -90, T('Suction peak', 'Sugtopp'), T('fastest air, lowest pressure: most of the lift', 'raskest luft, lavest trykk: mesteparten av løftet'), BLU); break; }
        case 'sepp': { const sp = (L0.sep || []).find(q => q.side === up) || (L0.sep || [])[0];
          if (sp) callout(SP(sp.side, sp.i0), 40, -90, T('Separation point', 'Avløsningspunkt'), T('the flow leaves the surface; behind it, backflow (red)', 'strømmen slipper overflaten; bak det, tilbakestrømning (rødt)'), RED);
          else callout(SP(up, near(up, .95)), 30, -80, T('No separation yet', 'Ingen avløsning ennå'), T('raise α: it starts here, at the trailing edge', 'øk α: den starter her, ved bakkanten'), RED); break; }
        case 'wake': { const te = SP(up, NS - 1), sp = (L0.sep || []).length; callout(te, 60, sp ? 80 : 70, T(sp ? 'Wide wake (separated)' : 'Wake', sp ? 'Bredt kjølvann (avløst)' : 'Kjølvann'), T(sp ? 'slow, swirling air: high drag' : 'slower air behind the wing; thin = low drag', sp ? 'langsom, virvlende luft: stor motstand' : 'langsommere luft bak vingen; tynt = lav motstand'), AMB); break; }
        case 'ld': { const lp = SP(up, near(up, .3)); callout(lp, 70, -80, T('Lift: at right angles to the airflow', 'Løft: vinkelrett på luftstrømmen'), T('not straight up — it tilts with the airflow', 'ikke rett opp – det følger luftstrømmen'), AMB);
          callout(SP(up, near(up, .85)), 30, 70, T('Drag: along the airflow, backwards', 'Motstand: langs luftstrømmen, bakover'), T('drawn ten times longer so you can see it', 'tegnet ti ganger lengre så den synes'), RED); break; }
        case 'eq': case 'clpt': { const cl = COEF ? COEF.cl : 0; callout(SP(up, near(up, .3)), 70, -80, T('CL ', 'CL ') + cl.toFixed(2).replace('.', t('.', ',')) + T(' at α ', ' ved α ') + S.alpha.toFixed(1).replace('.', t('.', ',')) + '°', S.show.hl === 'eq' ? T('Lift = ½ρV²·S·CL: the angle of attack sets CL', 'Løft = ½ρV²·S·CL: angrepsvinkelen bestemmer CL') : T('this point is marked on the lift curve below (Polars)', 'dette punktet er merket på løftekurven under (Polarer)'), AMB); break; }
        case 'pressure': { const i = minI(up); callout(SP(up, i), 60, -70, T('Suction peak', 'Sugtoppen'), T('lowest pressure: most of the lift comes from here', 'lavest trykk: mesteparten av løftet kommer herfra'), BLU);
          callout(SP(lo, near(lo, .35)), 40, 70, T('Lower surface', 'Undersiden'), T('only a little above ambient pressure', 'bare litt over omgivelsestrykket'), RED); break; }
        case 'stall': { const sp = (L0.sep || []).find(q => q.side === up) || (L0.sep || [])[0]; if (sp) callout(SP(sp.side, sp.i0), 30, -80, T('Flow separates here', 'Strømmen løsner her'), T('behind this point the wing has lost its lift', 'bak dette punktet har vingen mistet løftet'), RED);
          else callout(SP(up, near(up, .9)), 30, -80, T('Trailing edge, upper surface', 'Bakkant, overside'), T('separation starts here first; raise α to see it', 'avløsningen starter her først; øk α for å se den'), RED); break; }
        case 'bl': callout(SP(up, near(up, .92)), -40, -90, T('Boundary layer', 'Grensesjiktet'), T('the thin slow layer hugging the surface', 'det tynne, langsomme laget langs overflaten'), AMB); break;
        case 'lamturb': callout(SP(up, near(up, .9)), -40, -90, T('Turbulent boundary layer', 'Turbulent grensesjikt'), T('bright = turbulence; fuller near the wall, sticks on longer', 'lyst = turbulens; fyldigere ved veggen, sitter lenger på'), AMB); break;
        case 're': callout(SP(up, near(up, .9)), -40, -90, T('Boundary-layer thickness', 'Grensesjiktets tykkelse'), T('higher Re → thinner layer → later stall', 'høyere Re → tynnere lag → senere stall'), AMB); break;
        case 'camber': { x.save(); x.lineWidth = 3; x.strokeStyle = GRN; x.beginPath(); for (let i = 0; i < NS; i++) { const f = i / (NS - 1), iu = near(up, f), il = near(lo, f), q = b2s((L0.sx[up][iu] + L0.sx[lo][il]) / 2, (L0.sy[up][iu] + L0.sy[lo][il]) / 2); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.stroke();
          const a = SP(up, 0), b = SP(up, NS - 1); x.strokeStyle = AMB; x.setLineDash([7, 5]); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore();
          const im = near(up, .4), il2 = near(lo, .4), mid = b2s((L0.sx[up][im] + L0.sx[lo][il2]) / 2, (L0.sy[up][im] + L0.sy[lo][il2]) / 2);
          callout(mid, -30, -90, T('Camber line (green)', 'Krumningslinjen (grønn)'), T('how far it bulges above the chord line (amber) is the camber', 'hvor mye den buer over kordelinjen (gul) er krumningen'), GRN); break; }
        case 'mach': { const i = minI(up), ml = mloc(L0.cp[up][i]); callout(SP(up, i), 50, -80, T('Local Mach ', 'Lokalt mach ') + ml.toFixed(2).replace('.', t('.', ',')), T('the air here is faster than the aircraft (M ', 'luften her går fortere enn flyet (M ') + S.M.toFixed(2).replace('.', t('.', ',')) + ')', ml >= 1 ? RED : BLU); break; }
        case 'shock': { let si = -1; for (let i = minI(up); i < NS - 2; i++) if (mloc(L0.cp[up][i]) >= 1 && mloc(L0.cp[up][i + 1]) < 1) { si = i; break; }
          if (si >= 0) callout(SP(up, si), 40, -90, T('Shock wave', 'Sjokkbølge'), T('supersonic ahead, subsonic behind: the pressure jumps', 'supersonisk foran, subsonisk bak: trykket hopper'), RED);
          else callout(SP(up, minI(up)), 40, -90, T('No shock yet', 'Intet sjokk ennå'), T('raise the Mach number until the flow here passes Mach 1', 'øk machtallet til strømmen her passerer mach 1'), AMB); break; }
        case 'highlift': { const ls = SURF.loops.map((Lp, j) => ({ j, x: Lp.sx[0][0] })).sort((a, b) => a.x - b.x), names = ls.length >= 3 ? [T('Slat', 'Slat'), T('Main wing', 'Hovedvinge'), T('Flap', 'Klaff')] : ls.length === 2 ? [T('Main wing', 'Hovedvinge'), T('Flap', 'Klaff')] : [T('Wing', 'Vinge')];
          ls.forEach((o, n) => { const Lp = SURF.loops[o.j], k = (Lp.sy[0].reduce((a, b) => a + b, 0) > Lp.sy[1].reduce((a, b) => a + b, 0)) ? 0 : 1, q = b2s(Lp.sx[k][Math.floor(NS * .4)], Lp.sy[k][Math.floor(NS * .4)]); callout(q, n === 0 ? -50 : 30 + n * 10, -70 - n * 18, names[n] || '', n === 0 && ls.length >= 3 ? T('re-energises the flow over the main wing', 'gir ny energi til strømmen over hovedvingen') : n === ls.length - 1 && ls.length > 1 ? T('adds camber and area: more lift, more drag', 'gir mer krumning og areal: mer løft, mer motstand') : '', n === 0 ? BLU : n === 1 ? GRN : AMB); }); break; }
      }
    }
    // surface pressure arrows
    if (S.show.cparrow) {
      const Ls = 0.06 / S.view.s * 0.5;
      for (const L of SURF.loops) for (let k = 0; k < 2; k++) for (let i = 2; i < C.NS - 1; i += 3) {
        const sx = L.sx[k], sy = L.sy[k], cp = L.cp[k][i];
        const tx = sx[i + 1] - sx[i - 1], ty = sy[i + 1] - sy[i - 1], m = Math.hypot(tx, ty) || 1;
        let nx = -ty / m, ny = tx / m; if (k === 1) { nx = -nx; ny = -ny; } if (W.mirror) { nx = -nx; ny = -ny; }
        const len = Math.min(Math.abs(cp), 6) * 0.06;
        const p0 = b2s(sx[i], sy[i]), p1 = b2s(sx[i] + nx * len, sy[i] + ny * len);
        x.strokeStyle = x.fillStyle = cp < 0 ? '#7FB4E8' : '#F08A6C'; x.lineWidth = 1.2;
        const [ax, ay, bx, by] = cp < 0 ? [p0[0], p0[1], p1[0], p1[1]] : [p1[0], p1[1], p0[0], p0[1]];
        x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
        const ux = bx - ax, uy = by - ay, um = Math.hypot(ux, uy); if (um > 6) { const e = [ux / um, uy / um]; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx - e[0] * 5 - e[1] * 2.5, by - e[1] * 5 + e[0] * 2.5); x.lineTo(bx - e[0] * 5 + e[1] * 2.5, by - e[1] * 5 - e[0] * 2.5); x.fill(); }
      }
    }
    // stagnation and separation markers
    if (S.show.sep) {
      x.font = '600 11px system-ui, sans-serif';
      for (const L of SURF.loops) {
        let best = -9, bk = 0, bi = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < C.NS * 0.3; i++) if (L.cp[k][i] > best) { best = L.cp[k][i]; bk = k; bi = i; }
        const p = b2s(L.sx[bk][bi], L.sy[bk][bi]);
        x.fillStyle = '#FFFFFF'; x.strokeStyle = '#0E151C'; x.lineWidth = 2; x.beginPath(); x.arc(p[0], p[1], 4, 0, 7); x.fill(); x.stroke();
        for (const s of L.sep) {
          x.strokeStyle = '#FF5A47'; x.lineWidth = 4; x.beginPath();
          for (let i = s.i0; i <= s.i1; i++) { const q = b2s(L.sx[s.side][i], L.sy[s.side][i]); i === s.i0 ? x.moveTo(q[0], q[1]) : x.lineTo(q[0], q[1]); }
          x.stroke();
          const q0 = b2s(L.sx[s.side][s.i0], L.sy[s.side][s.i0]);
          x.fillStyle = '#FF5A47'; x.beginPath(); x.moveTo(q0[0], q0[1] - 4); x.lineTo(q0[0] - 5, q0[1] - 13); x.lineTo(q0[0] + 5, q0[1] - 13); x.fill();
        }
      }
    }
    // forces through the centre of pressure
    if (S.show.forces && COEF) {
      const al = S.alpha * Math.PI / 180, CN = COEF.cl * Math.cos(al) + COEF.cd * Math.sin(al);
      const xcp = Math.abs(CN) > 0.05 ? Math.max(-0.2, Math.min(1.2, 0.25 - COEF.cm / CN)) : null;
      if (xcp != null) {
        const base = b2s(xcp, 0); const sc = Math.min(140, 0.18 / S.view.s, 0.3 * vpSize()[1] / Math.max(1, Math.abs(COEF.cl)));
        const a = frameAngle() - al;   // direction of the free stream on screen
        const fx = Math.cos(a), fy = -Math.sin(a);
        const arrow = (dx, dy, len, col, lbl) => {
          const ex = base[0] + dx * len, ey = base[1] + dy * len; x.strokeStyle = x.fillStyle = col; x.lineWidth = 2.6;
          x.beginPath(); x.moveTo(base[0], base[1]); x.lineTo(ex, ey); x.stroke();
          const m = Math.hypot(dx, dy) || 1, ux = dx / m * Math.sign(len), uy = dy / m * Math.sign(len);
          x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - ux * 9 - uy * 4.5, ey - uy * 9 + ux * 4.5); x.lineTo(ex - ux * 9 + uy * 4.5, ey - uy * 9 - ux * 4.5); x.fill();
          x.font = '700 12px system-ui, sans-serif'; x.fillText(lbl, ex + 6, ey - 4);
        };
        arrow(fy, -fx, COEF.cl * sc, '#FFD166', t('Lift', 'Løft'));
        arrow(fx, fy, COEF.cd * 10 * sc, '#FF8FA3', t('Drag ×10', 'Motstand ×10'));
        x.fillStyle = '#FFD166'; x.beginPath(); x.arc(base[0], base[1], 3.5, 0, 7); x.fill();
      }
    }
    // free-stream arrow
    {
      const a = frameAngle() - S.alpha * Math.PI / 180, cx = 26, cy = 26, L = 36;
      x.strokeStyle = x.fillStyle = 'rgba(220,228,236,.9)'; x.lineWidth = 2;
      const ex = cx + Math.cos(a) * L, ey = cy - Math.sin(a) * L;
      x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();
      x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - Math.cos(a) * 8 + Math.sin(a) * 4, ey + Math.sin(a) * 8 + Math.cos(a) * 4); x.lineTo(ex - Math.cos(a) * 8 - Math.sin(a) * 4, ey + Math.sin(a) * 8 - Math.cos(a) * 4); x.fill();
      x.font = '600 11px system-ui, sans-serif'; x.fillText('V∞', ex + 6, ey + 4);
    }
    if (S.probe) { const p = b2s(S.probe[0], S.probe[1]); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(p[0] - 8, p[1]); x.lineTo(p[0] + 8, p[1]); x.moveTo(p[0], p[1] - 8); x.lineTo(p[0], p[1] + 8); x.stroke(); }
  }
  /* particles move with the computed velocity (equal time steps): spacing shows the real speed, not an effect */
  function drawParticles(x, w, h) {
    const N = Math.round(Math.min(1400, w * h / 520));
    if (!parts || parts.length !== N) { parts = []; for (let i = 0; i < N; i++) parts.push(spawn(w, h, true)); }
    const dt = S.view.s * 1.6;
    x.fillStyle = 'rgba(255,255,255,.9)';
    for (const p of parts) {
      const v = vel(p.x, p.y);
      if (!v || p.age > 900) { Object.assign(p, spawn(w, h, false)); continue; }
      const vm = vel(p.x + 0.5 * dt * v[0], p.y + 0.5 * dt * v[1]) || v;
      p.x += dt * vm[0]; p.y += dt * vm[1]; p.age++;
      if (inBody(p.x, p.y)) { Object.assign(p, spawn(w, h, false)); continue; }
      const s = b2s(p.x, p.y); if (s[0] > w + 5 || s[1] < -5 || s[1] > h + 5) { Object.assign(p, spawn(w, h, false)); continue; }
      x.fillRect(s[0] - 1, s[1] - 1, 2.2, 2.2);
    }
  }
  function spawn(w, h, anywhere) {
    for (let k = 0; k < 20; k++) {
      const px = anywhere ? Math.random() * w : Math.random() * 6, py = Math.random() * h;
      const wp = s2w(px, py), b = w2b(wp[0], wp[1]);
      if (!inBody(b[0], b[1])) return { x: b[0], y: b[1], age: 0 };
    }
    return { x: -1, y: 0, age: 0 };
  }

  /* ---------------- probe ---------------- */
  function probeAt(px, py, pin) {
    if (!fieldReady || S.node === 'wing') return;
    const wp = s2w(px, py), b = w2b(wp[0], wp[1]);
    const el = $('probe');
    if (inBody(b[0], b[1])) { el.hidden = true; return; }
    const r = sample(b[0], b[1], ['u', 'v', 'cp', 'tu', 'vo'], [0, 0, 0, 0, 0]);
    if (!r) { el.hidden = true; return; }
    const M = S.M, q = Math.hypot(r[0], r[1]), al = S.alpha * Math.PI / 180;
    const uw = r[0] * Math.cos(al) + r[1] * Math.sin(al);
    const sw = W.list[0].s.sw, Vinf = M * C.isa(sw.tinf);
    const lines = [
      `x/c ${fmt(b[0], 3)}  y/c ${fmt(b[1], 3)}`,
      `|V|/V∞ ${fmt(q, 3)}  (${fmt(q * Vinf, 1)} m/s)`,
      `u/V∞ ${fmt(uw, 3)}${uw < 0 ? '  ← ' + t('backflow', 'tilbakestrømning') : ''}`,
      `Cp ${fmt(r[2], 3)}   p/p∞ ${fmt(C.pOverPinf(r[2], M), 4)}`,
      `${t('Mach', 'Mach')} ${fmt(C.localMach(q, M), 3)}   1−p₀/p₀∞ ${fmt(C.ptLoss(r[2], q, M), 4)}`,
      `k/V∞² ${fsig(r[3] * r[3], 3)}   ωc/V∞ ${fsig(C.vortDecode(r[4], sw.vortdec), 3)}`
    ];
    const simple = document.body.classList.contains('depth-short') || !/depth-/.test(document.body.className);
    if (simple) {
      const pct = Math.round((q - 1) * 100), cp = r[2];
      const sp = `${t('Speed', 'Fart')} <b>${fmt(q * Vinf, 0)} m/s</b> · ${Math.abs(pct) < 2 ? t('the same as the free stream', 'samme som friststrømmen') : pct > 0 ? t(`${pct} % faster than the free stream`, `${pct} % raskere enn friststrømmen`) : t(`${-pct} % slower than the free stream`, `${-pct} % saktere enn friststrømmen`)}`;
      const pr = cp > 0.85 ? t('<b>Stagnation:</b> the air almost stops, pressure is highest', '<b>Stagnasjon:</b> luften står nesten stille, trykket er høyest')
        : cp < -0.05 ? t('Pressure <b>below</b> ambient (suction)', 'Trykk <b>under</b> omgivelsene (sug)') : cp > 0.05 ? t('Pressure <b>above</b> ambient', 'Trykk <b>over</b> omgivelsene') : t('About ambient pressure', 'Omtrent omgivelsestrykk');
      el.innerHTML = [sp, pr].concat(uw < 0 ? [t('<b>Backflow:</b> the flow has separated here', '<b>Tilbakestrømning:</b> strømmen har løsnet her')] : []).join('<br>');
      el.classList.add('simple');
    } else { el.innerHTML = lines.join('<br>'); el.classList.remove('simple'); }
    el.hidden = false;
    const [w, h] = vpSize();
    el.style.left = Math.min(px + 14, w - 250) + 'px'; el.style.top = Math.min(py + 14, h - 120) + 'px';
    if (pin) { S.probe = b; dirty(); }
  }

  /* ---------------- legend & read-outs ---------------- */
  function autoRange() {
    const q = QK[S.qty]; if (!F) return;
    if (q.k === 'sep') { S.vmin = -0.3; S.vmax = 1.6; return; }
    if (q.k === 'vort') { S.vmin = -0.75; S.vmax = 0.75; return; }
    if (q.k === 'sch') { S.vmin = -1; S.vmax = 2.5; return; }
    const T = F.near, n = T.u.length, vals = [], M = S.M, al = S.alpha * Math.PI / 180, ca = Math.cos(al), sa = Math.sin(al);
    for (let i = 0; i < n; i += 3) {
      const u = T.u[i], v = T.v[i], cp = T.cp[i], qq = Math.hypot(u, v);
      let val = 0;
      switch (q.k) {
        case 'vel': val = qq; break; case 'u': val = u * ca + v * sa; break; case 'v': val = -u * sa + v * ca; break;
        case 'cp': val = cp; break; case 'p': val = C.pOverPinf(cp, M); break; case 'mach': val = C.localMach(qq, M); break;
        case 'ptl': val = C.ptLoss(cp, qq, M); break; case 'tke': val = T.tu[i] * T.tu[i]; break;
      }
      vals.push(val);
    }
    vals.sort((a, b) => a - b);
    let lo = vals[Math.floor(vals.length * 0.004)], hi = vals[Math.floor(vals.length * 0.996)];
    if (q.k === 'cp') { lo = Math.max(lo, vals[Math.floor(vals.length * 0.0015)]); hi = 1.0; }
    if (q.k === 'p') hi = C.pOverPinf(1, M);
    if (q.k === 'ptl' || q.k === 'tke') lo = 0;
    if (q.sym) { const m = Math.max(Math.abs(lo), Math.abs(hi)); lo = -m; hi = m; }
    const nice = v => { const e = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1)) - 1); return Math.round(v / e) * e; };
    S.vmin = nice(lo); S.vmax = nice(hi); if (S.vmax - S.vmin < 1e-6) S.vmax = S.vmin + 1;
  }
  function renderLegend() {
    const q = QK[S.qty], el = $('legend');
    if (S.node === 'wing') { el.hidden = true; return; } el.hidden = false;
    const [lo, hi] = qtyRange();
    if (q.k === 'sep') {
      el.innerHTML = `<b>${t(q.en, q.no)}</b><div style="display:flex;gap:10px;align-items:center;font-size:11.5px"><span style="width:14px;height:10px;background:#EE3B2E;display:inline-block"></span>${t('flow running against the free stream', 'strøm mot friststrømmen')}<span style="width:14px;height:10px;background:#7d8590;display:inline-block;margin-left:8px"></span>${t('attached flow (grey = speed)', 'tilliggende strøm (grått = fart)')}</div>`;
      return;
    }
    const unit = q.u;
    el.innerHTML = `<b>${t(q.en, q.no)} <span style="color:#8C9AA8;font-weight:500">[${unit}]</span></b><canvas width="240" height="12"></canvas><div class="tk"></div>`;
    const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), mi = cmapIndex();
    for (let i = 0; i < 240; i++) { let tt = i / 239; if (S.bands) tt = (Math.floor(Math.min(tt, .9999) * S.bands) + .5) / S.bands; const c = cmapRGB(mi, q.rev ? 1 - tt : tt); cx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; cx.fillRect(i, 0, 1, 12); }
    const tk = el.querySelector('.tk'), n = 5, lab = [];
    for (let i = 0; i < n; i++) {
      let v = lo + (hi - lo) * i / (n - 1);
      if (q.k === 'vort') v = C.vortDecode(v, W ? W.list[0].s.sw.vortdec : 5);
      lab.push(`<span>${q.k === 'vort' ? fsig(v, 2) : fsig(v, 3)}</span>`);
    }
    tk.innerHTML = lab.join('');
  }
  function renderTexts() {
    if (!S.ds || !W) return;
    const pv = $('prov'), list = W.list;
    const desc = list.map(o => `M ${o.s.m.toFixed(3)}, α ${(W.mirror ? -o.s.a : o.s.a).toFixed(2)}° (${Math.round(o.w * 100)} %)`).join(' · ');
    pv.className = 'cx-prov ' + W.prov;
    pv.innerHTML = W.prov === 'cfd' ? `<b>CFD</b>${t('Converged SU2 RANS solution', 'Konvergert SU2 RANS-løsning')}: ${desc.replace(/ \(100 %\)/, '')}`
      : W.prov === 'mirror' ? `<b>${t('CFD, mirrored', 'CFD, speilet')}</b>${t('Exact mirror image of the solution at', 'Eksakt speilbilde av løsningen ved')} α ${(-S.alpha).toFixed(2)}° (${t('symmetric section', 'symmetrisk profil')})`
        : `<b>${t('Interpolated', 'Interpolert')}</b>${t('Linear blend of converged solutions', 'Lineær blanding av konvergerte løsninger')}: ${desc}`;
    const c = COEF, sw = list[0].s.sw;
    const allcv = list.every(o => o.s.cv !== 0);
    const conv = allcv ? `<b class="cx-ok">${t('converged', 'konvergert')}</b>` : c.band > 0.01 ? `<b class="cx-bad">${t('unsteady', 'ustasjonær')}</b>` : `<b class="cx-mid">${t('not fully converged', 'ikke helt konvergert')}</b>`;
    $('coef').innerHTML = [
      ['CL', fmt(c.cl, 4)], ['CD', fmt(c.cd, 5)], ['CM ¼c', fmt(c.cm, 4)], ['L/D', fmt(c.ld, 1)],
      ['CDp · CDf', fmt(c.cdp, 4) + ' · ' + fmt(c.cdf, 4)],
      ['Re · M∞', (S.ds.def.re / 1e6).toFixed(2) + 'M · ' + S.M.toFixed(3)], [t('Solution', 'Løsning'), conv]
    ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('read').innerHTML = `SU2 8.6 · RANS SST<br>${sw.points ? sw.points.toLocaleString('en') + ' ' + t('mesh points', 'nettpunkter') : ''}<br>y+ max ${fmt(c.yp, 2)}`;
    $('oA').textContent = S.alpha.toFixed(2) + '°'; $('oM').textContent = S.M.toFixed(3);
    renderLegend();
  }

  /* ---------------- plotting ---------------- */
  function plot(cv, o) {
    const dpr = DPR(), r = cv.getBoundingClientRect(), w = Math.max(200, r.width), h = Math.max(150, r.height);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = '#0E151C'; x.fillRect(0, 0, w, h);
    const L = 52, R = 14, T = 30, B = 38, pw = w - L - R, ph = h - T - B;
    let [x0, x1] = o.xr, [y0, y1] = o.yr;
    const X = v => L + (v - x0) / (x1 - x0) * pw, Y = v => o.invY ? T + (v - y0) / (y1 - y0) * ph : T + ph - (v - y0) / (y1 - y0) * ph;
    const ticks = (a, b, n) => { const st = Math.pow(10, Math.floor(Math.log10((b - a) / n))); const m = [1, 2, 2.5, 5, 10].find(k => (b - a) / (st * k) <= n) * st; const out = []; for (let v = Math.ceil(a / m) * m; v <= b + 1e-9; v += m) out.push(+v.toFixed(10)); return out; };
    x.font = '11px "IBM Plex Mono", ui-monospace, monospace'; x.lineWidth = 1;
    for (const v of ticks(x0, x1, 7)) { x.strokeStyle = '#1E2A36'; x.beginPath(); x.moveTo(X(v), T); x.lineTo(X(v), T + ph); x.stroke(); x.fillStyle = '#8C9AA8'; x.textAlign = 'center'; x.fillText(+v.toPrecision(4) + '', X(v), T + ph + 15); }
    for (const v of ticks(y0, y1, 6)) { x.strokeStyle = '#1E2A36'; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(L + pw, Y(v)); x.stroke(); x.fillStyle = '#8C9AA8'; x.textAlign = 'right'; x.fillText(+v.toPrecision(4) + '', L - 6, Y(v) + 4); }
    x.strokeStyle = '#3A4A5C'; x.strokeRect(L, T, pw, ph);
    x.fillStyle = '#B9C5D1'; x.textAlign = 'center'; x.font = '12px system-ui, sans-serif'; x.fillText(o.xl, L + pw / 2, h - 6);
    x.save(); x.translate(13, T + ph / 2); x.rotate(-Math.PI / 2); x.fillText(o.yl, 0, 0); x.restore();
    if (o.zero) { x.strokeStyle = '#56677A'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(L, Y(0)); x.lineTo(L + pw, Y(0)); x.stroke(); x.setLineDash([]); }
    for (const hl of o.hl || []) { x.strokeStyle = hl.c; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(L, Y(hl.v)); x.lineTo(L + pw, Y(hl.v)); x.stroke(); x.setLineDash([]); x.fillStyle = hl.c; x.textAlign = 'left'; x.font = '11px system-ui'; x.fillText(hl.l, L + 6, Y(hl.v) - 4); }
    x.save(); x.beginPath(); x.rect(L, T, pw, ph); x.clip();
    for (const s of o.series) {
      x.strokeStyle = x.fillStyle = s.c; x.lineWidth = s.w || 1.8; x.setLineDash(s.dash || []);
      if (s.line !== false) { x.beginPath(); s.p.forEach((p, i) => { const a = X(p[0]), b = Y(p[1]); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }
      x.setLineDash([]);
      if (s.mk) for (const p of s.p) {
        const a = X(p[0]), b = Y(p[1]); x.beginPath();
        if (s.mk === 's') x.rect(a - 3.2, b - 3.2, 6.4, 6.4); else if (s.mk === 't') { x.moveTo(a, b - 4); x.lineTo(a - 4, b + 3); x.lineTo(a + 4, b + 3); x.closePath(); } else x.arc(a, b, 3.2, 0, 7);
        if (p[2] === 'hollow') { x.fillStyle = '#0E151C'; x.fill(); x.lineWidth = 1.5; x.stroke(); x.fillStyle = s.c; } else x.fill();
      }
    }
    for (const m of o.marks || []) { x.strokeStyle = '#fff'; x.fillStyle = m.c || '#FFD166'; x.lineWidth = 2; x.beginPath(); x.arc(X(m.x), Y(m.y), 6, 0, 7); x.fill(); x.stroke(); }
    for (const v of o.vl || []) { x.strokeStyle = v.c; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(X(v.v), T); x.lineTo(X(v.v), T + ph); x.stroke(); x.setLineDash([]); }
    x.restore();
    // legend
    const lg = o.series.filter(s => s.l); let ly = T + 8; x.font = '11.5px system-ui, sans-serif'; x.textAlign = 'left';
    const lw = Math.max(...lg.map(s => x.measureText(s.l).width), 0) + 34, lx = o.legLeft ? L + 8 : L + pw - lw - 6;
    if (lg.length) { x.fillStyle = 'rgba(14,21,28,.82)'; x.fillRect(lx - 4, ly - 4, lw + 4, lg.length * 16 + 6); }
    for (const s of lg) { x.strokeStyle = x.fillStyle = s.c; x.lineWidth = 2; x.setLineDash(s.dash || []); if (s.line !== false) { x.beginPath(); x.moveTo(lx + 2, ly + 6); x.lineTo(lx + 22, ly + 6); x.stroke(); } x.setLineDash([]); if (s.mk) { x.beginPath(); x.arc(lx + 12, ly + 6, 3, 0, 7); x.fill(); } x.fillStyle = '#DCE4EC'; x.fillText(s.l, lx + 28, ly + 10); ly += 16; }
    cv._map = { X, Y, x0, x1, y0, y1, L, T, pw, ph, o };
  }
  function plotBox(title, src) { return `<div class="cx-plot"><div class="pt">${title}</div><canvas></canvas>${src ? `<div class="src">${src}</div>` : ''}</div>`; }
  function plotHover(cv) {
    cv.addEventListener('pointermove', e => {
      const m = cv._map; if (!m) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      let best = null, bd = 18;
      for (const s of m.o.series) for (const p of s.p) { const d = Math.hypot(m.X(p[0]) - px, m.Y(p[1]) - py); if (d < bd) { bd = d; best = [p, s]; } }
      let tip = cv.parentElement.querySelector('.tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.style.cssText = 'position:absolute;pointer-events:none;background:rgba(14,21,28,.95);border:1px solid #2A3746;color:#DCE4EC;font:11px "IBM Plex Mono",monospace;padding:4px 7px;border-radius:3px;white-space:nowrap'; cv.parentElement.appendChild(tip); }
      if (!best) { tip.hidden = true; return; }
      tip.hidden = false; tip.textContent = `${best[1].l || ''} ${fsig(best[0][0], 4)}, ${fsig(best[0][1], 4)}`;
      tip.style.left = Math.min(px + 10, r.width - 180) + 'px'; tip.style.top = (py - 26) + 'px';
    });
    cv.addEventListener('pointerleave', () => { const tip = cv.parentElement.querySelector('.tip'); if (tip) tip.hidden = true; });
  }

  /* ---------------- dock ---------------- */
  const DOCK = [
    ['surface', 'Surface', 'Overflate'], ['polar', 'Polars', 'Polarer'], ['bl', 'Boundary layer', 'Grensesjikt'], ['wake', 'Wake survey', 'Kjølvannsmåling'],
    ['conv', 'Convergence', 'Konvergens'], ['report', 'Report and export', 'Rapport og eksport'], ['valid', 'Validation', 'Validering']
  ];
  let dockTimer = 0;
  function dockDirty() { clearTimeout(dockTimer); dockTimer = setTimeout(renderDock, 60); }
  function renderTabs() {
    const tabs = S.node === 'wing' ? [['wing', 'Finite wing', 'Endelig vinge']] : DOCK;
    /* the graphs stay closed until a tab is opened; the open tab closes again on a second tap */
    if (S.node === 'wing') { if (S.dock) S.dock = 'wing'; } else if (S.dock === 'wing') S.dock = 'surface';
    $('dtabs').innerHTML = tabs.map(([k, en, no]) => `<button type="button" role="tab" data-k="${k}" aria-selected="${S.dock === k}" class="${S.dock === k ? 'on' : ''}">${t(en, no)}</button>`).join('');
  }
  const COLS = ['#7FB4E8', '#F2A65A', '#9BD17F', '#E58FD6', '#F25F5C', '#C5B3FF'];
  function expCp() {
    const e = EXP[S.ds.def.exp]; if (!e || !e.cp) return null;
    for (const z of e.cp.zones) {
      const a = z.a != null ? z.a : parseFloat((z.name.match(/[-\d.]+/) || [])[0]);
      const m = z.m != null ? z.m : S.ds.machs[0];
      if (Math.abs(a - S.alpha) < 0.06 && Math.abs(m - S.M) < 0.002) return { z, src: e.cp.src };
    }
    return null;
  }
  function renderDock() {
    if (!S.ds || !W) return;
    renderTabs();
    const B = $('dbody'), k = S.dock;
    B.hidden = !k; if (!k) { B.innerHTML = ''; return; }
    if (k === 'wing') return renderWingDock(B);
    if (k === 'surface') {
      const ex = expCp(), e = EXP[S.ds.def.exp];
      let hint = '';
      if (!ex && e && e.cp) hint = `<span>${t('Measured Cp available at', 'Målt Cp finnes ved')} ${e.cp.zones.map(z => `<button type="button" class="cx-sb" data-goto="${z.m || S.ds.machs[0]},${z.a != null ? z.a : parseFloat(z.name.match(/[-\d.]+/)[0])}">α ${z.a != null ? z.a : z.name.match(/[-\d.]+/)[0]}°${z.m ? ', M ' + z.m : ''}</button>`).join(' ')}</span>`;
      B.innerHTML = `<div class="cx-ptools">${hint}</div><div class="cx-plots">${plotBox(t('Pressure coefficient on the surface', 'Trykkoeffisient på overflaten'), ex ? t('Symbols: ', 'Symboler: ') + ex.src : t('Upper and lower surface. Cp* (dashed) marks local Mach 1.', 'Over- og underside. Cp* (stiplet) markerer lokal Mach 1.'))}${plotBox(t('Skin friction (streamwise)', 'Friksjon (i strømretningen)'), t('Below zero the flow next to the wall runs backwards: the boundary layer has separated.', 'Under null går strømmen ved veggen baklengs: grensesjiktet har løsnet.'))}</div>`;
      const [c1, c2] = B.querySelectorAll('canvas');
      const ser = [], ser2 = []; let ymin = 1.2, ymax = -1;
      SURF.loops.forEach((L, li) => {
        for (let k2 = 0; k2 < 2; k2++) {
          const p = [], q = []; for (let i = 0; i < C.NS; i++) { p.push([L.sx[k2][i], L.cp[k2][i]]); q.push([L.sx[k2][i], L.cf[k2][i] * 1000]); ymin = Math.min(ymin, L.cp[k2][i]); }
          const col = SURF.loops.length > 1 ? COLS[li] : (k2 ? '#F2A65A' : '#7FB4E8');
          const nm = SURF.loops.length > 1 ? ['Slat', t('Main', 'Hoved'), t('Flap', 'Klaff')][li] || '' : (k2 ? t('Lower', 'Underside') : t('Upper', 'Overside'));
          ser.push({ p, c: col, l: k2 === 0 || SURF.loops.length === 1 ? nm : null, dash: k2 && SURF.loops.length > 1 ? [5, 3] : null });
          ser2.push({ p: q, c: col, l: k2 === 0 || SURF.loops.length === 1 ? nm : null, dash: k2 && SURF.loops.length > 1 ? [5, 3] : null });
        }
      });
      const hl = [];
      if (S.M > 0.3) { const cs = C.cpStar(S.M); hl.push({ v: cs, c: '#FFFFFF', l: 'Cp* (M=1)' }); ymin = Math.min(ymin, cs); }
      if (ex) ser.push({ p: ex.z.d.map(d => [d[0], d[1]]), c: '#FFD166', mk: 'o', line: false, l: t('Experiment', 'Eksperiment') });
      if (S.ds.def.exp === 'n0012' && EXP.n0012.ref_cp) {
        const z = EXP.n0012.ref_cp.zones.find(z => Math.abs(parseFloat(z.name.split('=')[1]) - Math.abs(S.alpha)) < 0.06);
        if (z && Math.abs(S.M - 0.15) < 0.002) ser.push({ p: z.d.map(d => [d[0], d[1]]), c: '#C5B3FF', dash: [3, 3], w: 1.2, l: 'NASA CFL3D SST' });
      }
      const xs = SURF.loops.map(L => [L.g.xmin, L.g.xmax]).flat();
      plot(c1, { xl: 'x/c', yl: 'Cp', xr: [Math.min(...xs) - 0.02, Math.max(...xs) + 0.02], yr: [Math.max(-14, Math.floor(ymin * 2) / 2 - 0.2), 1.25], invY: true, series: ser, zero: 1, hl });
      let fmax = 0; ser2.forEach(s => s.p.forEach(p => { if (p[0] > 0.02 + Math.min(...xs)) fmax = Math.max(fmax, Math.abs(p[1])); }));
      plot(c2, { xl: 'x/c', yl: 'Cf × 1000', xr: [Math.min(...xs) - 0.02, Math.max(...xs) + 0.02], yr: [-Math.min(3, fmax * 0.6) - 0.5, Math.min(fmax * 1.1, 16)], series: ser2, zero: 1 });
      B.querySelectorAll('canvas').forEach(plotHover);
      B.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { const [m, a] = b.dataset.goto.split(',').map(Number); setState({ M: m, alpha: a }); });
      return;
    }
    if (k === 'polar') return renderPolars(B);
    if (k === 'bl') return renderBL(B);
    if (k === 'wake') return renderWake(B);
    if (k === 'conv') return renderConv(B);
    if (k === 'report') return renderReport(B);
    if (k === 'valid') return renderValid(B);
  }
  function renderPolars(B) {
    const ds = S.ds, P = ds.polar(nearestMach());
    const hasMach = ds.machs.length > 1;
    B.innerHTML = `<div class="cx-ptools"><span>${t('CFD polar at', 'CFD-polar ved')} M ${nearestMach().toFixed(3)}, Re ${(ds.def.re / 1e6).toFixed(2)} ${t('million', 'millioner')}. ${t('Filled symbols: converged; hollow: not fully converged or unsteady (stall, buffet), shown as the average of the last iterations.', 'Fylte symboler: konvergert; åpne: ikke helt konvergert eller ustasjonær (stall, buffeting), vist som snittet av de siste iterasjonene.')}</span></div><div class="cx-plots">${plotBox(t('Lift curve CL–α', 'Løftekurve CL–α'), polarSrc())}${plotBox(t('Drag polar CL–CD', 'Motstandspolar CL–CD'))}${plotBox(t('Pitching moment about ¼ chord', 'Stampemoment om ¼ korde'))}${plotBox(t('Lift-to-drag ratio', 'Løft/motstand'))}${hasMach ? plotBox(t('Compressibility: coefficients against Mach at this α', 'Kompressibilitet: koeffisienter mot Mach ved denne α'), t('Drag divergence: the Mach number where drag starts to rise steeply because a shock forms.', 'Motstandsdivergens: machtallet der motstanden begynner å stige bratt fordi et sjokk dannes.')) : ''}${otherRePlot() ? plotBox(t('Reynolds number effect on CL–α (NACA 0012)', 'Reynoldstallets effekt på CL–α (NACA 0012)')) : ''}</div>`;
    const cvs = B.querySelectorAll('canvas');
    if (!P) { B.querySelector('.cx-ptools').textContent = t('No polar at this Mach number.', 'Ingen polar ved dette machtallet.'); return; }
    const cfd = P.map(p => [p.a, p.cl, p.band > 0.01 ? 'hollow' : '']);
    const s1 = [{ p: cfd, c: '#7FB4E8', mk: 'o', l: 'SU2 SST (' + t('this program', 'dette programmet') + ')' }];
    const e = EXP[ds.def.exp];
    if (e && e.clcd && Math.abs(nearestMach() - 0.15) < 0.002) {
      const z = e.clcd.zones.find(z => /180/.test(z.name)) || e.clcd.zones[0];
      s1.push({ p: z.d.map(d => [d[0], d[1]]), c: '#FFD166', mk: 's', line: false, l: 'Ladson ' + z.name });
      if (e.ref_clcd) s1.push({ p: e.ref_clcd.zones[0].d.map(d => [d[0], d[1]]), c: '#C5B3FF', mk: 't', line: false, l: 'NASA CFL3D SST' });
      if (e.cl_abbott) s1.push({ p: e.cl_abbott.zones[0].d.map(d => [d[0], d[1]]), c: '#9BD17F', mk: 'o', line: false, l: 'Abbott & von Doenhoff' });
    }
    const amin = Math.min(...P.map(p => p.a)) - 1, amax = Math.max(...P.map(p => p.a)) + 1;
    const clmin = Math.min(...P.map(p => p.cl), 0), clmax = Math.max(...P.map(p => p.cl));
    plot(cvs[0], { xl: 'α [°]', yl: 'CL', xr: [amin, amax], yr: [clmin - 0.15, clmax + 0.25], series: s1, marks: [{ x: S.alpha, y: COEF.cl }], zero: 1, legLeft: 1 });
    const s2 = [{ p: P.map(p => [p.cd, p.cl, p.band > 0.01 ? 'hollow' : '']), c: '#7FB4E8', mk: 'o', l: 'SU2 SST' }];
    if (e && e.clcd && Math.abs(nearestMach() - 0.15) < 0.002) { const z = e.clcd.zones.find(z => /180/.test(z.name)) || e.clcd.zones[0]; s2.push({ p: z.d.map(d => [d[2], d[1]]), c: '#FFD166', mk: 's', line: false, l: 'Ladson' }); }
    const cdmax = Math.min(0.2, Math.max(...P.map(p => p.cd)) * 1.1);
    plot(cvs[1], { xl: 'CD', yl: 'CL', xr: [0, cdmax], yr: [clmin - 0.15, clmax + 0.25], series: s2, marks: [{ x: COEF.cd, y: COEF.cl }], legLeft: 0 });
    const cms = P.map(p => p.cm);
    plot(cvs[2], { xl: 'α [°]', yl: 'CM ¼c', xr: [amin, amax], yr: [Math.min(...cms) - 0.03, Math.max(...cms) + 0.03], series: [{ p: P.map(p => [p.a, p.cm, p.band > 0.01 ? 'hollow' : '']), c: '#7FB4E8', mk: 'o' }], marks: [{ x: S.alpha, y: COEF.cm }], zero: 1 });
    const ld = P.map(p => [p.a, p.cl / p.cd]);
    plot(cvs[3], { xl: 'α [°]', yl: 'L/D', xr: [amin, amax], yr: [Math.min(0, ...ld.map(p => p[1])) - 5, Math.max(...ld.map(p => p[1])) + 10], series: [{ p: ld, c: '#9BD17F', mk: 'o' }], marks: [{ x: S.alpha, y: COEF.ld }], zero: 1 });
    let ci = 4;
    if (hasMach) {
      const aa = Math.abs(S.alpha), pts = [];
      for (const g of ds.groups) { if (aa < g.alphas[0] - 1e-6 || aa > g.alphas[g.alphas.length - 1] + 1e-6) continue; const W2 = ds.weights(g.m, aa), c2 = ds.coeffs(W2); pts.push([g.m, c2.cd, Math.abs(c2.cl)]); }
      plot(cvs[ci++], { xl: 'M∞', yl: 'CD (×100 for clarity: CD·100), CL', xr: [ds.machs[0] - 0.02, ds.machs[ds.machs.length - 1] + 0.02], yr: [0, Math.max(...pts.map(p => Math.max(p[1] * 100, p[2]))) * 1.15 + 0.05], series: [{ p: pts.map(p => [p[0], p[1] * 100]), c: '#F25F5C', mk: 'o', l: 'CD × 100' }, { p: pts.map(p => [p[0], p[2]]), c: '#7FB4E8', mk: 's', l: '|CL|' }], vl: [{ v: S.M, c: '#FFD166' }], legLeft: 1 });
    }
    const other = otherRePlot();
    if (other) {
      const ser = other.map((o, i) => ({ p: o.P.map(p => [p.a, p.cl]), c: ['#9BD17F', '#7FB4E8', '#F2A65A'][i], mk: 'o', l: 'Re ' + (o.re / 1e6) + 'M' }));
      plot(cvs[ci++], { xl: 'α [°]', yl: 'CL', xr: [-1, 20], yr: [-0.1, 2.0], series: ser, legLeft: 1 });
    }
    B.querySelectorAll('canvas').forEach(plotHover);
  }
  function polarSrc() {
    const e = EXP[S.ds.def.exp];
    if (e && e.clcd && Math.abs(nearestMach() - 0.15) < 0.002) return [e.clcd.src, e.ref_clcd && e.ref_clcd.src, e.cl_abbott && e.cl_abbott.src].filter(Boolean).join('. ') + '.';
    return S.ds.def.geo === 'n0012' ? '' : t('No measured polar is included for this section and condition.', 'Ingen målt polar er tatt med for denne profilen og tilstanden.');
  }
  const RE_CACHE = {};
  function otherRePlot() {
    if (S.ds.def.geo !== 'n0012') return null;
    const out = [];
    for (const d of DATASETS.filter(d => d.geo === 'n0012')) {
      if (!INDEX.sweeps.includes(d.sweeps[0])) continue;
      const sw = sweeps[d.sweeps[0]]; if (!sw) { loadSweep(d.sweeps[0]).then(dockDirty); continue; }
      const snaps = sw.snaps.filter(s => Math.abs(s.m - 0.15) < 0.002).sort((a, b) => a.a - b.a);
      out.push({ re: d.re, P: snaps.map(s => ({ a: s.a, cl: s.cl })) });
    }
    return out.length > 1 ? out.sort((a, b) => a.re - b.re) : null;
  }
  function nearestMach() { const ds = S.ds; let b = ds.machs[0]; for (const m of ds.machs) if (Math.abs(m - S.M) < Math.abs(b - S.M)) b = m; return b; }
  function renderBL(B) {
    const prof = S.ds.profiles(W);
    const sts = [...new Set(prof.map(p => p.st))];
    if (!sts.includes(S.blSt)) S.blSt = sts[Math.floor(sts.length / 2)];
    const P = prof.find(p => p.side === S.blSide && p.st === S.blSt) || prof[0];
    B.innerHTML = `<div class="cx-ptools"><span class="seg">${['u', 'l'].map(s => `<button type="button" data-side="${s}" class="${S.blSide === s ? 'on' : ''}">${s === 'u' ? t('Upper surface', 'Overside') : t('Lower surface', 'Underside')}</button>`).join('')}</span><span class="seg">${sts.map(s => `<button type="button" data-st="${s}" class="${S.blSt === s ? 'on' : ''}">${Math.round(s * 100)} %</button>`).join('')}</span><span>${t('main element', 'hovedelement')}, x/c</span></div>
      <div class="cx-plots">${plotBox(t('Velocity profile through the boundary layer', 'Hastighetsprofil gjennom grensesjiktet'), t('CFD profile (blue) against flat-plate theory with the same thickness δ: laminar (Blasius) and turbulent (1/7 power law). The CFD model is fully turbulent from the leading edge.', 'CFD-profil (blå) mot flatplate-teori med samme tykkelse δ: laminær (Blasius) og turbulent (1/7-potensloven). CFD-modellen er fullt turbulent fra forkanten.'))}${plotBox(t('Boundary-layer growth along the chord', 'Grensesjiktets vekst langs korden'), t('δ* displacement thickness, θ momentum thickness, H = δ*/θ shape factor (about 1.3–1.4 attached turbulent, 2.6 laminar Blasius, above about 2.5–3 near turbulent separation).', 'δ* fortrengningstykkelse, θ impulstykkelse, H = δ*/θ formfaktor (ca. 1,3–1,4 tilliggende turbulent, 2,6 laminær Blasius, over ca. 2,5–3 nær turbulent avløsning).'))}</div>`;
    B.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { S.blSide = b.dataset.side; renderDock(); });
    B.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { S.blSt = +b.dataset.st; renderDock(); });
    const [c1, c2] = B.querySelectorAll('canvas');
    const de = Math.max(P.de, 1e-5), ue = P.ue || 1;
    const lim = de * 1.6, pts = [];
    for (let i = 0; i < P.d.length; i++) if (P.d[i] <= lim) pts.push([P.u[i] / ue, P.d[i] / de]);
    const bl = [], tb = []; for (let i = 0; i <= 60; i++) { const y = i / 60 * 1.6; bl.push([C.blasiusU(y), y]); tb.push([C.powerLawU(y, 7), y]); }
    plot(c1, { xl: 'u / Ue', yl: 'y / δ  (δ = ' + fsig(de, 3) + ' c)', xr: [Math.min(-0.2, ...pts.map(p => p[0])) , 1.15], yr: [0, 1.6], series: [{ p: pts, c: '#7FB4E8', w: 2.4, l: 'CFD (SST)', mk: null }, { p: bl, c: '#9BD17F', dash: [5, 3], l: t('Laminar (Blasius)', 'Laminær (Blasius)') }, { p: tb, c: '#F2A65A', dash: [2, 3], l: t('Turbulent (1/7 power)', 'Turbulent (1/7-potens)') }], legLeft: 1 });
    const side = prof.filter(p => p.side === S.blSide).sort((a, b) => a.st - b.st);
    const H = side.map(p => [p.st, p.H]);
    const dmax = Math.max(...side.map(p => p.ds)) * 1000;
    plot(c2, { xl: 'x/c', yl: 'δ*, θ [×1000 c]   ·   H', xr: [0, 1], yr: [0, Math.max(dmax * 1.15, Math.max(...H.map(h => h[1])) * 1.1, 3)], series: [{ p: side.map(p => [p.st, p.ds * 1000]), c: '#7FB4E8', mk: 'o', l: 'δ* ×1000' }, { p: side.map(p => [p.st, p.th * 1000]), c: '#9BD17F', mk: 's', l: 'θ ×1000' }, { p: H, c: '#F25F5C', mk: 't', l: 'H' }], legLeft: 1, vl: [{ v: S.blSt, c: '#FFD166' }] });
    B.querySelectorAll('canvas').forEach(plotHover);
  }
  function renderWake(B) {
    B.innerHTML = `<div class="cx-ptools"><label>${t('Rake position x/c (wind axes, from the leading edge)', 'Rivens posisjon x/c (vindakser, fra forkanten)')} <input type="range" id="wx" min="1.05" max="3.5" step="0.05" value="${S.wakeX}"> <output>${S.wakeX.toFixed(2)}</output></label></div><div class="cx-plots">${plotBox(t('Velocity and total-pressure loss across the wake', 'Hastighet og totaltrykktap gjennom kjølvannet'), t('A wake rake measures the momentum lost in the boundary layers. Integrated, it gives the profile drag – the classic wind-tunnel method.', 'En kjølvannsrive måler impulsen som er tapt i grensesjiktene. Integrert gir den profilmotstanden – den klassiske vindtunnelmetoden.'))}</div><div id="wres" class="cx-note"></div>`;
    const cv = B.querySelector('canvas');
    const drawW = () => {
      const al = S.alpha * Math.PI / 180, xw = S.wakeX, pts = [], pl = [];
      // wake rake in wind axes: a line normal to the free stream at distance xw behind the leading edge
      let mom = 0;
      const yc = Math.sin(-al) * 0 , n = 400, H = 0.6;
      for (let i = 0; i <= n; i++) {
        const yw = -H + 2 * H * i / n;
        const bx = Math.cos(al) * xw - Math.sin(al) * yw, by = Math.sin(al) * xw + Math.cos(al) * yw;   // wind -> body about the leading edge
        const r = sample(bx, by, ['u', 'v', 'cp'], [0, 0, 0]); if (!r) continue;
        const uw = r[0] * Math.cos(al) + r[1] * Math.sin(al), q = Math.hypot(r[0], r[1]);
        pts.push([uw, yw]); pl.push([C.ptLoss(r[2], q, S.M) * 10, yw]);
        const rho = C.pOverPinf(r[2], S.M) / (1 + 0.2 * S.M * S.M * (1 - q * q));
        mom += rho * uw * (1 - uw) * (2 * H / n);
      }
      plot(cv, { xl: 'u/V∞   ·   (1 − p₀/p₀∞) × 10', yl: t('y/c across the wake', 'y/c på tvers av kjølvannet'), xr: [-0.1, 1.15], yr: [-H, H], series: [{ p: pts, c: '#7FB4E8', l: 'u/V∞' }, { p: pl, c: '#F25F5C', l: '(1 − p₀/p₀∞) × 10' }], legLeft: 1 });
      $('wres').innerHTML = `${t('Momentum deficit 2∫ρu(1−u)dy at this rake', 'Impulsunderskudd 2∫ρu(1−u)dy ved denne riven')}: <b>${fmt(2 * mom, 5)}</b> · ${t('CFD drag from the surface', 'CFD-motstand fra overflaten')}: <b>${fmt(COEF.cd, 5)}</b>. ${t('Close behind the trailing edge the static pressure has not yet recovered, so the rake estimate improves further downstream (Betz/Jones corrections are not applied).', 'Like bak bakkanten har det statiske trykket ennå ikke tatt seg inn, så rivens estimat blir bedre lenger bak (Betz/Jones-korreksjoner er ikke brukt).')}`;
    };
    drawW(); plotHover(cv);
    const r = $('wx'); r.oninput = () => { S.wakeX = +r.value; r.nextElementSibling.textContent = S.wakeX.toFixed(2); drawW(); };
  }
  function renderConv(B) {
    const boxes = W.list.map(o => plotBox(`${t('Residuals and lift', 'Residualer og løft')} · M ${o.s.m.toFixed(3)}, α ${o.s.a}°`, `${o.s.it} ${t('iterations', 'iterasjoner')} · ${t('density residual fell', 'tetthetsresidualen falt')} ${fmt(o.s.drop, 1)} ${t('orders of magnitude', 'størrelsesordener')} · ${t('CL varied by', 'CL varierte med')} ${fsig(o.s.band[0], 2)} ${t('over the last 300 iterations', 'over de siste 300 iterasjonene')}${o.s.band[0] > 0.01 ? ' – ' + t('the flow is unsteady here (stall): the steady solver cannot settle, and the coefficients shown are averages.', 'strømningen er ustasjonær her (stall): den stasjonære løseren finner ikke ro, og koeffisientene er gjennomsnitt.') : ''}`)).join('');
    B.innerHTML = `<div class="cx-plots">${boxes}</div>`;
    B.querySelectorAll('canvas').forEach((cv, i) => {
      const s = W.list[i].s, h = s.h; if (!h) return;
      const cl0 = Math.min(...h.cl.slice(5)), cl1 = Math.max(...h.cl.slice(5));
      const r0 = Math.min(...h.rho, ...(h.turb.length ? h.turb : [0])), r1 = Math.max(...h.rho);
      // two axes in one plot: residuals (log10) and CL rescaled onto the same axis
      const sc = v => r0 + (v - cl0) / ((cl1 - cl0) || 1) * (r1 - r0);
      plot(cv, { xl: t('Iteration', 'Iterasjon'), yl: 'log₁₀ RMS', xr: [0, h.i[h.i.length - 1]], yr: [Math.floor(r0) - 0.5, Math.ceil(r1) + 0.5], series: [{ p: h.i.map((v, k) => [v, h.rho[k]]), c: '#7FB4E8', l: 'ρ' }, ...(h.turb.length ? [{ p: h.i.map((v, k) => [v, h.turb[k]]), c: '#9BD17F', l: 'k (SST)' }] : []), { p: h.i.map((v, k) => [v, sc(h.cl[k])]), c: '#FFD166', dash: [4, 3], l: `CL (${fmt(cl0, 3)}–${fmt(cl1, 3)})` }], legLeft: 0 });
      plotHover(cv);
    });
  }
  function renderReport(B) {
    const c = COEF, sw = W.list[0].s.sw, al = S.alpha * Math.PI / 180, CN = c.cl * Math.cos(al) + c.cd * Math.sin(al);
    const xcp = Math.abs(CN) > 0.02 ? 0.25 - c.cm / CN : NaN;
    const Vinf = S.M * C.isa(sw.tinf);
    const rows = [
      [t('Geometry', 'Geometri'), GEO[S.ds.def.geo].name], [t('Angle of attack', 'Angrepsvinkel'), S.alpha.toFixed(2) + '°'], [t('Free-stream Mach', 'Friststrøm-Mach'), S.M.toFixed(3)],
      [t('Reynolds number (chord)', 'Reynoldstall (korde)'), S.ds.def.re.toExponential(2)], [t('Free-stream temperature', 'Friststrømtemperatur'), sw.tinf + ' K  (V∞ ' + Vinf.toFixed(1) + ' m/s)'],
      ['CL', fmt(c.cl, 5)], ['CD', fmt(c.cd, 6)], [t('CD pressure', 'CD trykk'), fmt(c.cdp, 6)], [t('CD friction', 'CD friksjon'), fmt(c.cdf, 6)],
      ['CM ¼c (' + t('nose up +', 'nese opp +') + ')', fmt(c.cm, 5)], ['L/D', fmt(c.ld, 2)], [t('Centre of pressure x/c', 'Trykksenter x/c'), fmt(xcp, 3)],
      [t('Provenance', 'Opphav'), W.prov === 'cfd' ? t('converged CFD solution', 'konvergert CFD-løsning') : W.prov === 'mirror' ? t('mirrored CFD solution', 'speilet CFD-løsning') : t('interpolated between CFD solutions', 'interpolert mellom CFD-løsninger')],
      [t('Solver', 'Løser'), `${sw.solver}, ${sw.turb}, ${sw.scheme}`], [t('Mesh', 'Beregningsnett'), sw.mesh]
    ];
    B.innerHTML = `<div class="cx-plots"><div><table class="cx-tbl"><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div>
      <div><h4 style="margin:0 0 6px">${t('Export', 'Eksport')}</h4><div class="cx-btns"><button type="button" id="xSurf">${t('Surface data (CSV)', 'Overflatedata (CSV)')}</button><button type="button" id="xPol">${t('Polar (CSV)', 'Polar (CSV)')}</button><button type="button" id="xImg">${t('Picture of the view (PNG)', 'Bilde av visningen (PNG)')}</button><button type="button" id="xJson">${t('Case report (JSON)', 'Rapport (JSON)')}</button></div>
      <p class="cx-note">${t('The surface file holds x/c, y/c, Cp and Cf for every element and side, resampled to 161 points per side.', 'Overflatefilen har x/c, y/c, Cp og Cf for hvert element og hver side, samplet på nytt til 161 punkter per side.')}</p></div></div>`;
    const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    const tag = `${S.ds.def.geo}_M${S.M.toFixed(3)}_a${S.alpha.toFixed(2)}`;
    $('xSurf').onclick = () => { let s = 'element,side,x/c,y/c,Cp,Cf\n'; SURF.loops.forEach((L, li) => { for (let k = 0; k < 2; k++) for (let i = 0; i < C.NS; i++) s += `${li},${k ? 'lower' : 'upper'},${L.sx[k][i].toFixed(6)},${L.sy[k][i].toFixed(6)},${L.cp[k][i].toFixed(5)},${L.cf[k][i].toExponential(5)}\n`; }); dl(`nordap_cfd_surface_${tag}.csv`, s, 'text/csv'); };
    $('xPol').onclick = () => { const P = S.ds.polar(nearestMach()); let s = 'alpha_deg,CL,CD,CM_quarter_chord,CL_oscillation\n'; P.forEach(p => s += `${p.a},${p.cl},${p.cd},${p.cm},${p.band}\n`); dl(`nordap_cfd_polar_${S.ds.def.geo}_M${nearestMach().toFixed(3)}.csv`, s, 'text/csv'); };
    $('xJson').onclick = () => dl(`nordap_cfd_${tag}.json`, JSON.stringify({ geometry: GEO[S.ds.def.geo].name, mach: S.M, alpha: S.alpha, reynolds: S.ds.def.re, provenance: W.prov, weights: W.list.map(o => ({ mach: o.s.m, alpha: o.s.a, w: o.w })), CL: c.cl, CD: c.cd, CDp: c.cdp, CDf: c.cdf, CM: c.cm, solver: sw.solver, turbulence: sw.turb, scheme: sw.scheme, mesh: sw.mesh }, null, 1), 'application/json');
    $('xImg').onclick = () => { draw(); const a = $('gl'), b = $('ov'), cv = document.createElement('canvas'); cv.width = a.width; cv.height = a.height; const x = cv.getContext('2d'); x.drawImage(a, 0, 0); x.drawImage(b, 0, 0); cv.toBlob(bl => { const u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = `nordap_cfd_${tag}_${S.qty}.png`; l.click(); }); };
  }
  function renderValid(B) {
    const V = INDEX.valid || {};
    const parts = [];
    const pct = (a, b) => b ? ((a - b) / Math.abs(b) * 100) : NaN;
    const cls = (v, lim) => Math.abs(v) <= lim ? 'cx-ok' : Math.abs(v) <= 2 * lim ? 'cx-mid' : 'cx-bad';
    if (V.n0012) {
      const r = V.n0012;
      parts.push(`<div><h4>NACA 0012 · M 0.15 · Re 6 ${t('million', 'mill.')} (NASA TMR 2DN00)</h4><table class="cx-tbl"><thead><tr><th>α</th><th>CL SU2</th><th>CL CFL3D</th><th>CL Ladson</th><th>CD SU2</th><th>CD CFL3D</th><th>CD Ladson</th></tr></thead><tbody>${r.table.map(q => `<tr><td>${q.a}°</td><td>${fmt(q.cl, 4)}</td><td>${fmt(q.cl_ref, 4)}</td><td>${fmt(q.cl_exp, 4)}</td><td>${fmt(q.cd, 5)}</td><td>${fmt(q.cd_ref, 5)}</td><td>${fmt(q.cd_exp, 5)}</td></tr>`).join('')}</tbody></table>
      <p class="cx-note">${t('CFL3D: NASA reference SST solution on the 897×257 grid. Ladson: NASA TM-4074, transition fixed with 180-grit. Experimental values at the listed α are interpolated in the measured polar.', 'CFL3D: NASAs referanseløsning med SST på 897×257-nettet. Ladson: NASA TM-4074, omslag fiksert med 180-korn. Målte verdier ved oppgitt α er interpolert i den målte polaren.')}</p></div>`);
    }
    if (V.mesh) {
      const m = V.mesh;
      parts.push(`<div><h4>${t('Mesh convergence', 'Nettkonvergens')} · NACA 0012 α 10° (${t('NASA grid family', 'NASAs nettfamilie')})</h4><table class="cx-tbl"><thead><tr><th>${t('Grid', 'Nett')}</th><th>${t('Cells', 'Celler')}</th><th>CL</th><th>CD</th></tr></thead><tbody>${m.rows.map(q => `<tr><td>${q.g}</td><td>${q.cells.toLocaleString('en')}</td><td>${fmt(q.cl, 4)}</td><td>${fmt(q.cd, 5)}</td></tr>`).join('')}${m.rich ? `<tr><td>${t('Richardson extrapolation', 'Richardson-ekstrapolasjon')}</td><td>∞</td><td>${fmt(m.rich.cl, 4)}</td><td>${fmt(m.rich.cd, 5)}</td></tr>` : ''}</tbody></table>
      <p class="cx-note">${m.note ? t(m.note.en, m.note.no) : ''}</p></div>`);
    }
    if (V.cp) {
      parts.push(`<div><h4>${t('Surface pressure against measurements', 'Overflatetrykk mot målinger')}</h4><table class="cx-tbl"><thead><tr><th>${t('Case', 'Tilfelle')}</th><th>${t('Points', 'Punkter')}</th><th>${t('RMS ΔCp', 'RMS ΔCp')}</th><th>${t('Check', 'Sjekk')}</th></tr></thead><tbody>${V.cp.map(q => `<tr><td>${q.name}</td><td>${q.n}</td><td>${fmt(q.rms, 3)}</td><td class="${q.rms <= q.lim ? 'cx-ok' : 'cx-bad'}">${q.rms <= q.lim ? t('pass', 'bestått') : t('fail', 'ikke bestått')} (≤ ${q.lim})</td></tr>`).join('')}</tbody></table><p class="cx-note">${t('RMS difference between the CFD surface pressure and each reference point (interpolated at the same x/c on the same side). Against NASA’s CFL3D solution with the same turbulence model the difference shows whether the solver and grid are right; against the experiment it shows how well the model matches reality. The Gregory & O’Reilly data were digitised from a photocopy, and the suction peak in front of x/c 0.02 is left out of that check because it is too steep to digitise reliably.', 'RMS-avvik mellom CFD-overflatetrykket og hvert referansepunkt (interpolert ved samme x/c på samme side). Mot NASAs CFL3D-løsning med samme turbulensmodell viser avviket om løser og nett er riktige; mot eksperimentet viser det hvor godt modellen treffer virkeligheten. Gregory & O’Reilly-dataene er digitalisert fra en fotokopi, og sugtoppen foran x/c 0,02 er utelatt fra den sjekken fordi den er for bratt til å digitaliseres pålitelig.')}</p></div>`);
    }
    if (V.checks) {
      parts.push(`<div><h4>${t('Automated aerodynamic regression checks', 'Automatiske aerodynamiske regresjonstester')}</h4><table class="cx-tbl"><thead><tr><th>${t('Check', 'Test')}</th><th>${t('Value', 'Verdi')}</th><th>${t('Limit', 'Grense')}</th><th></th></tr></thead><tbody>${V.checks.map(q => `<tr><td style="white-space:normal;text-align:left;font-family:var(--f-body)">${t(q.en, q.no)}</td><td>${q.v}</td><td>${q.lim}</td><td class="${q.ok ? 'cx-ok' : 'cx-bad'}">${q.ok ? '✓' : '✗'}</td></tr>`).join('')}</tbody></table><p class="cx-note">${t('The same checks run in the site test suite every time the data is rebuilt.', 'De samme testene kjøres i nettstedets testsamling hver gang dataene bygges på nytt.')}</p></div>`);
    }
    B.innerHTML = `<div class="cx-valid">${parts.join('') || t('Validation data is not available.', 'Valideringsdata er ikke tilgjengelig.')}</div>`;
  }

  /* ---------------- finite wing (lifting-line model) ---------------- */
  let LLres = null;
  function wingCalc() {
    const ld = S.ds.liftData(nearestMach()); if (!ld) return null;
    const o = S.wing, h = o.ground ? o.h : 0;
    const base = { AR: o.AR, taper: o.taper, washout: o.washout, a0: ld.a0, aL0: ld.aL0, h, n: 48 };
    const r = C.liftingLine(Object.assign({ alpha: o.alpha }, base));
    const r2 = C.liftingLine(Object.assign({ alpha: o.alpha + 1 }, base));
    // critical section method: each section is linear in the wing angle; the first section to reach the CFD CLmax stalls first
    let first = null;
    for (let i = 0; i < r.N; i++) { const d = r2.cl[i] - r.cl[i]; if (d <= 0) continue; const as = o.alpha + (ld.clmax - r.cl[i]) / d; if (!first || as < first.a) first = { a: as, y: r.yc[i] }; }
    const free = o.ground ? C.liftingLine(Object.assign({ alpha: o.alpha }, base, { h: 0 })) : null;
    const cd0 = (() => { const P = ld.P; return C.interp1(P.map(p => p.cl), P.map(p => p.cd), Math.max(P[0].cl, Math.min(r.CL, ld.clmax))); })();
    LLres = { r, ld, first, free, cd0 };
    return LLres;
  }
  function drawWing() {
    const R = wingCalc(); if (!R) return;
    const { r, ld, first } = R;
    // planform with section loading
    const a = $('wplan'), dpr = DPR(); let rr = a.getBoundingClientRect(); a.width = rr.width * dpr; a.height = rr.height * dpr;
    let x = a.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); const w = rr.width, h = rr.height;
    x.fillStyle = '#0E151C'; x.fillRect(0, 0, w, h);
    const span = w * 0.8, cx = w / 2, top = 46, cs = Math.min((h * 0.42) / r.cr, span / 2.2);
    x.font = '600 12px system-ui, sans-serif'; x.fillStyle = '#DCE4EC'; x.textAlign = 'left';
    x.fillText(t('Wing seen from above: colour = section lift as a fraction of the CFD CLmax (red = about to stall)', 'Vingen sett ovenfra: farge = seksjonsløft som andel av CFD CLmax (rødt = nær stall)'), 14, 20);
    for (let i = 0; i < r.N; i++) {
      const y0 = r.edges[i], y1 = r.edges[i + 1], c0 = r.c[i];
      const f = r.cl[i] / ld.clmax, col = cmapRGB(0, Math.max(0, Math.min(1, f)));
      const le = top + (r.cr - c0) * 0.25 * cs;
      x.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      x.fillRect(cx + y0 * span, le, (y1 - y0) * span + 0.6, c0 * cs);
    }
    x.strokeStyle = '#C9D3DC'; x.lineWidth = 1; x.beginPath();
    for (let i = 0; i <= r.N; i++) { const y = r.edges[i], c0 = r.cr * (1 - (1 - S.wing.taper) * Math.abs(2 * y)); const le = top + (r.cr - c0) * 0.25 * cs; i ? x.lineTo(cx + y * span, le) : x.moveTo(cx + y * span, le); }
    for (let i = r.N; i >= 0; i--) { const y = r.edges[i], c0 = r.cr * (1 - (1 - S.wing.taper) * Math.abs(2 * y)); const le = top + (r.cr - c0) * 0.25 * cs; x.lineTo(cx + y * span, le + c0 * cs); }
    x.closePath(); x.stroke();
    // spanwise cl curve
    const g0 = top + r.cr * cs + 22, gh = Math.max(40, h - g0 - 14), gb = g0 + gh;
    x.strokeStyle = '#2A3746'; x.lineWidth = 1; x.strokeRect(cx - span / 2, g0, span, gh);
    const ymax = Math.max(ld.clmax * 1.1, ...r.cl) || 1, Yc = c => gb - Math.max(0, c) / ymax * gh;
    x.strokeStyle = '#F25F5C'; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(cx - span / 2, Yc(ld.clmax)); x.lineTo(cx + span / 2, Yc(ld.clmax)); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#F25F5C'; x.fillText('CFD CLmax ' + ld.clmax.toFixed(2), cx - span / 2 + 6, Yc(ld.clmax) - 5);
    x.strokeStyle = '#7FB4E8'; x.lineWidth = 2; x.beginPath(); r.cl.forEach((c, i) => { const px = cx + r.yc[i] * span, py = Yc(c); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
    x.fillStyle = '#7FB4E8'; x.textAlign = 'right'; x.fillText(t('section cl along the span', 'seksjons-cl langs spennet'), cx + span / 2 - 6, g0 + 16); x.textAlign = 'left';
    if (first) { const px = cx + Math.abs(first.y) * span; x.fillStyle = '#FFD166'; x.beginPath(); x.moveTo(px, top - 6); x.lineTo(px - 6, top - 16); x.lineTo(px + 6, top - 16); x.fill(); x.beginPath(); x.moveTo(cx - (px - cx), top - 6); x.lineTo(cx - (px - cx) - 6, top - 16); x.lineTo(cx - (px - cx) + 6, top - 16); x.fill(); }
    // Trefftz plane
    const b = $('wtref'); rr = b.getBoundingClientRect(); b.width = rr.width * dpr; b.height = rr.height * dpr;
    x = b.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); const W2 = rr.width, H2 = rr.height;
    x.fillStyle = '#0E151C'; x.fillRect(0, 0, W2, H2);
    x.fillStyle = '#DCE4EC'; x.font = '600 12px system-ui, sans-serif';
    x.fillText(t('Behind the wing, looking forward: crossflow from the trailing vortex sheet (wingtip vortices)', 'Bak vingen, sett forover: tverrstrøm fra den bakre virvelflaten (vingetippvirvler)'), 14, 20);
    const hh = S.wing.ground ? S.wing.h : 0, f = C.trefftz(r, hh, 0.03);
    const sc = W2 * 0.8, oy = H2 * 0.5, ox = W2 / 2;
    const P2 = (y, z) => [ox + y * sc, oy - z * sc];
    if (hh) { const gyy = P2(0, -hh)[1]; x.fillStyle = '#26303A'; x.fillRect(0, gyy, W2, H2 - gyy); x.fillStyle = '#8C9AA8'; x.fillText(t('ground', 'bakken'), 14, gyy + 16); }
    // crossflow vectors on a grid
    const step = 18; x.lineWidth = 1.1;
    let vm = 0; const grid = [];
    for (let py = 30; py < H2 - 6; py += step) for (let px = 6; px < W2 - 6; px += step) {
      const y = (px - ox) / sc, z = (oy - py) / sc; if (hh && z < -hh) continue;
      const v = f(y, z); const m = Math.hypot(v[0], v[1]); vm = Math.max(vm, m); grid.push([px, py, v, m]);
    }
    for (const [px, py, v, m] of grid) {
      const L = Math.min(1, m / (vm * 0.35)) * step * 0.9; if (L < 1) continue;
      const ux = v[0] / m, uy = -v[1] / m, col = cmapRGB(1, Math.min(1, m / (vm * 0.35)));
      x.strokeStyle = x.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + ux * L, py + uy * L); x.stroke();
      x.beginPath(); x.moveTo(px + ux * L, py + uy * L); x.lineTo(px + ux * L - ux * 4 - uy * 2, py + uy * L - uy * 4 + ux * 2); x.lineTo(px + ux * L - ux * 4 + uy * 2, py + uy * L - uy * 4 - ux * 2); x.fill();
    }
    x.strokeStyle = '#C9D3DC'; x.lineWidth = 3; x.beginPath(); x.moveTo(...P2(-0.5, 0)); x.lineTo(...P2(0.5, 0)); x.stroke();
    x.fillStyle = '#8C9AA8'; x.font = '11px system-ui'; x.fillText(t('Model: lifting line + vortex sheet (potential flow), not CFD. Section data from the CFD polar.', 'Modell: bærelinje + virvelflate (potensialstrøm), ikke CFD. Seksjonsdata fra CFD-polaren.'), 14, H2 - 10);
  }
  function renderWingDock(B) {
    const R = LLres || wingCalc(); if (!R) { B.textContent = ''; return; }
    const { r, ld, first, free, cd0 } = R;
    const o = S.wing;
    B.innerHTML = `<div class="cx-plots"><div><table class="cx-tbl"><tbody>
      <tr><td>${t('Wing CL', 'Vingens CL')}</td><td>${fmt(r.CL, 3)}</td></tr>
      <tr><td>${t('Induced drag CDi', 'Indusert motstand CDi')}</td><td>${fmt(r.CDi, 5)}</td></tr>
      <tr><td>${t('Span efficiency e', 'Spennvirkningsgrad e')}</td><td>${fmt(r.e, 3)}</td></tr>
      <tr><td>${t('Profile drag (CFD section polar)', 'Profilmotstand (CFD-polar)')}</td><td>${fmt(cd0, 5)}</td></tr>
      <tr><td>${t('Total CD and L/D', 'Total CD og L/D')}</td><td>${fmt(cd0 + r.CDi, 5)} · ${fmt(r.CL / (cd0 + r.CDi), 1)}</td></tr>
      <tr><td>${t('Section data from CFD', 'Seksjonsdata fra CFD')}</td><td>a₀ ${fmt(ld.a0, 4)}/°, α₀L ${fmt(ld.aL0, 2)}°, CLmax ${fmt(ld.clmax, 3)}</td></tr>
      <tr><td>${t('First section to stall', 'Første seksjon som staller')}</td><td>${first ? `2y/b ${fmt(Math.abs(first.y) * 2, 2)} ${t('at wing α', 'ved vingens α')} ${fmt(first.a, 1)}°` : '–'}</td></tr>
      ${free ? `<tr><td>${t('Ground effect: CDi / CDi out of ground effect', 'Bakkeeffekt: CDi / CDi utenfor bakkeeffekt')}</td><td>${fmt(r.CDi / free.CDi, 3)} (${t('same α', 'samme α')})</td></tr><tr><td>${t('Ground effect: CL / CL out of ground effect', 'Bakkeeffekt: CL / CL utenfor bakkeeffekt')}</td><td>${fmt(r.CL / free.CL, 3)}</td></tr>` : ''}
      </tbody></table><p class="cx-note model">${t('Model, not CFD: Prandtl lifting line with discrete horseshoe vortices; ground effect by a mirror-image vortex system. Valid for attached flow at low Mach; the stall estimate is the critical-section method (first section to reach the CFD CLmax), which is approximate.', 'Modell, ikke CFD: Prandtls bærelinje med diskrete hesteskovirvler; bakkeeffekt med speilvirvelsystem. Gjelder tilliggende strømning ved lav Mach; stallanslaget bruker kritisk-seksjon-metoden (første seksjon som når CFD CLmax), som er omtrentlig.')}</p></div>
      ${plotBox(t('Ground effect on induced drag', 'Bakkeeffekt på indusert motstand'), t('Lifting-line result at constant CL against the empirical formula of Wieselsberger (dashed).', 'Bærelinjeresultat ved konstant CL mot Wieselsbergers empiriske formel (stiplet).'))}</div>`;
    const cv = B.querySelector('canvas');
    const hs = [0.04, 0.06, 0.08, 0.1, 0.13, 0.16, 0.2, 0.25, 0.3, 0.4, 0.5, 0.7, 1.0], pts = [], wies = [];
    const base = { AR: o.AR, taper: o.taper, washout: o.washout, a0: ld.a0, aL0: ld.aL0, n: 40 };
    const f0 = C.liftingLine(Object.assign({ alpha: 5 }, base)); const k0 = f0.CDi / (f0.CL * f0.CL);
    for (const hb of hs) { const g = C.liftingLine(Object.assign({ alpha: 5, h: hb }, base)); pts.push([hb, g.CDi / (g.CL * g.CL) / k0]); wies.push([hb, 1 - (1 - 1.32 * hb) / (1.05 + 7.4 * hb)]); }
    plot(cv, { xl: t('height of the wing above the ground h / b', 'vingens høyde over bakken h / b'), yl: 'CDi / CDi∞ (CL ' + t('constant', 'konstant') + ')', xr: [0, 1], yr: [0, 1.05], series: [{ p: pts, c: '#7FB4E8', mk: 'o', l: t('Lifting line', 'Bærelinje') }, { p: wies.filter(p => p[0] <= 0.5), c: '#FFD166', dash: [5, 3], l: 'Wieselsberger' }], vl: o.ground ? [{ v: o.h, c: '#F25F5C' }] : [], legLeft: 0 });
    plotHover(cv);
  }

  /* ---------------- outline & properties ---------------- */
  const TREE = [
    ['g6', 'Learn', 'Lær'], ['learn', '081 Key concepts', '081 Nøkkelbegreper', '◆'],
    ['g1', 'Pre-processing', 'Forbehandling'], ['geometry', 'Geometry', 'Geometri', '1'], ['mesh', 'Mesh', 'Beregningsnett', '2'],
    ['g2', 'Setup', 'Oppsett'], ['models', 'Physics and models', 'Fysikk og modeller', '3'], ['bc', 'Boundary conditions', 'Randbetingelser', '4'],
    ['g3', 'Solution', 'Løsning'], ['solver', 'Solver and convergence', 'Løser og konvergens', '5'],
    ['g4', 'Results', 'Resultater'], ['results', 'Contours and flow', 'Konturer og strømning', '6'], ['surfaceN', 'Surface and forces', 'Overflate og krefter', '7'],
    ['g5', 'Beyond 2D', 'Utover 2D'], ['wing', 'Finite wing and ground effect', 'Endelig vinge og bakkeeffekt', '8', 'MODEL']
  ];
  function renderTree() {
    $('tree').innerHTML = TREE.map(([k, en, no, n, tag]) => n ? `<button type="button" data-n="${k}" class="${S.node === k ? 'on' : ''}"><i>${n}</i>${t(en, no)}${tag ? `<em>${t('MODEL', 'MODELL')}</em>` : ''}</button>` : `<div class="tg">${t(en, no)}</div>`).join('');
  }
  function setNode(k) {
    const was = S.node; S.node = k; renderTree(); renderProp();
    const wingOn = k === 'wing'; $('wingview').hidden = !wingOn;
    if (k === 'mesh') { S.show.mesh = 1; ensureMesh(W.list[0].s.sw); } else if (was === 'mesh') S.show.mesh = 0;
    if (k === 'surfaceN') { S.dock = 'surface'; }
    if (k === 'solver') S.dock = 'conv';
    renderToggles(); renderTabs(); renderLegend(); dirty(); dockDirty();
  }
  const kv = rows => `<dl class="cx-kv">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`;
  function renderProp() {
    const P = $('prop'), ds = S.ds; if (!ds || !W) return;
    const sw = W.list[0].s.sw, g = GEO[ds.def.geo];
    let h = '';
    if (S.node === 'geometry') {
      const L = sw.loops;
      const th = L.map(geomStats);
      h = `<h3>${t('Geometry', 'Geometri')} · ${g.name}</h3><p>${t(g.en, g.no)}</p>${kv([
        [t('Elements', 'Elementer'), L.length], [t('Reference chord', 'Referansekorde'), '1 c'],
        ...th.map((s, i) => [L.length > 1 ? (['Slat', t('Main', 'Hoved'), t('Flap', 'Klaff')][i] || '') + ' ' + t('thickness', 'tykkelse') : t('Max thickness', 'Maks tykkelse'), `${(s.t * 100).toFixed(1)} % @ x/c ${s.xt.toFixed(2)}`]),
        ...(L.length === 1 ? [[t('Max camber', 'Maks krumning'), `${(th[0].c * 100).toFixed(2)} % @ x/c ${th[0].xc.toFixed(2)}`], [t('Leading-edge radius (approx.)', 'Forkantradius (omtrent)'), (th[0].rle * 100).toFixed(2) + ' % c']] : [])
      ])}<h4>${t('Compare sections', 'Sammenlign profiler')}</h4><canvas id="geoCmp" style="width:100%;height:150px;background:#0E151C;border-radius:3px"></canvas>`;
    } else if (S.node === 'mesh') {
      h = `<h3>${t('Mesh', 'Beregningsnett')}</h3><p>${t('The computational grid is drawn over the field. Zoom in to the trailing edge and the wall to see the stretched cells that resolve the boundary layer.', 'Beregningsnettet er tegnet over feltet. Zoom inn mot bakkanten og veggen for å se de strukne cellene som løser opp grensesjiktet.')}</p>${kv([
        [t('Mesh', 'Nett'), sw.mesh], [t('Points', 'Punkter'), (sw.points || 0).toLocaleString('en')], [t('Largest y+ on the wall', 'Største y+ på veggen'), fmt(COEF.yp, 2)],
        [t('Edges drawn', 'Kanter tegnet'), sw.medges ? sw.medges.toLocaleString('en') + ' ' + t('(near field)', '(nærfelt)') : t('not shown for this grid (no licence to redistribute it)', 'vises ikke for dette nettet (ingen lisens til å dele det videre)')]
      ])}<p class="cx-note">${t('y+ below about 1 means the first cell lies inside the viscous sublayer, which the SST model needs when it is integrated to the wall (no wall functions).', 'y+ under omtrent 1 betyr at første celle ligger i det viskøse underlaget, som SST-modellen trenger når den integreres helt til veggen (ingen veggfunksjoner).')}</p>${INDEX.valid && INDEX.valid.mesh && ds.def.geo === 'n0012' ? `<h4>${t('Mesh convergence study', 'Nettkonvergensstudie')}</h4><canvas id="meshCmp" style="width:100%;height:170px"></canvas>` : ''}`;
    } else if (S.node === 'models') {
      h = `<h3>${t('Physics and models', 'Fysikk og modeller')}</h3>${kv([
        [t('Equations', 'Likninger'), t('Compressible Reynolds-averaged Navier–Stokes', 'Kompressible Reynolds-midlede Navier–Stokes')], [t('Turbulence', 'Turbulens'), sw.turb + t(', fully turbulent', ', fullt turbulent')],
        [t('Fluid', 'Fluid'), t('Air, ideal gas γ 1.4, Sutherland viscosity, Pr 0.72', 'Luft, ideell gass γ 1,4, Sutherland-viskositet, Pr 0,72')], [t('Flow', 'Strømning'), t('Steady, two-dimensional', 'Stasjonær, todimensjonal')],
        ['Re', ds.def.re.toExponential(2)], ['T∞', sw.tinf + ' K']
      ])}<p class="cx-note warn">${t('Fully turbulent means transition is not modelled: the boundary layer is turbulent from the leading edge, as in a wind tunnel with transition strips. Real wings have laminar flow near the leading edge, which lowers drag at small α.', 'Fullt turbulent betyr at omslaget ikke er modellert: grensesjiktet er turbulent fra forkanten, som i en vindtunnel med omslagsstriper. Ekte vinger har laminær strømning nær forkanten, som gir lavere motstand ved små α.')}</p>`;
    } else if (S.node === 'bc') {
      h = `<h3>${t('Boundary conditions', 'Randbetingelser')}</h3>${kv([
        [t('Aerofoil', 'Profil'), t('No-slip, adiabatic wall', 'Heftbetingelse, adiabatisk vegg')], [t('Far field', 'Fjernfelt'), t('Characteristic (Riemann) far field', 'Karakteristisk (Riemann) fjernfelt')],
        [t('Free stream', 'Friststrøm'), `M ${S.M.toFixed(3)}, α ${S.alpha.toFixed(2)}°`], [t('Reference values', 'Referanseverdier'), t('chord 1, span 1, moments about ¼ chord', 'korde 1, spenn 1, momenter om ¼ korde')]
      ])}`;
    } else if (S.node === 'solver') {
      h = `<h3>${t('Solver and convergence', 'Løser og konvergens')}</h3>${kv([
        [t('Code', 'Kode'), sw.solver + ' (open source)'], [t('Spatial scheme', 'Romlig skjema'), sw.scheme], [t('Time integration', 'Tidsintegrasjon'), t('Implicit Euler to steady state, local time stepping', 'Implisitt Euler til stasjonær tilstand, lokale tidssteg')],
        [t('Stopping rule', 'Stoppregel'), t('CL and CD steady to 1e-6 over 100 iterations, or iteration limit', 'CL og CD stabile til 1e-6 over 100 iterasjoner, eller iterasjonsgrense')],
        [t('Solutions in this dataset', 'Løsninger i dette datasettet'), ds.snaps.length]
      ])}<p class="cx-note">${t('Solutions were computed once, offline, on a Linux machine, and are served as compressed data. The browser does not run the solver; it shows and interpolates the converged results. The Convergence tab shows the solver history of the solutions behind the current view.', 'Løsningene ble beregnet én gang, offline, på en Linux-maskin, og lastes som komprimerte data. Nettleseren kjører ikke løseren; den viser og interpolerer de konvergerte resultatene. Fanen Konvergens viser løserhistorikken for løsningene bak visningen.')}</p>`;
    } else if (S.node === 'results') {
      const q = QK[S.qty];
      h = `<h3>${t('Contours and flow', 'Konturer og strømning')}</h3>
      <label class="row">${t('Colour map', 'Fargeskala')} <select id="pMap">${CMAPS.map((c, i) => `<option value="${c.k}" ${cmapIndex() === i ? 'selected' : ''}>${t(c.en, c.no)}</option>`).join('')}</select></label>
      <label class="cx-chk"><input type="checkbox" id="pAuto" ${S.auto ? 'checked' : ''}>${t('Automatic range', 'Automatisk område')}</label>
      <label class="row">${t('Minimum', 'Minimum')} <input type="number" id="pMin" step="any" value="${+S.vmin.toPrecision(4)}" ${S.auto ? 'disabled' : ''}></label>
      <label class="row">${t('Maximum', 'Maksimum')} <input type="number" id="pMax" step="any" value="${+S.vmax.toPrecision(4)}" ${S.auto ? 'disabled' : ''}></label>
      <label class="row">${t('Contour lines', 'Konturlinjer')} <input type="range" id="pLev" min="0" max="40" step="1" value="${S.lines ? S.nlev : 0}"><output>${S.lines ? S.nlev : t('off', 'av')}</output></label>
      <label class="cx-chk"><input type="checkbox" id="pBand" ${S.bands ? 'checked' : ''}>${t('Banded colours (discrete levels)', 'Fargebånd (diskrete nivåer)')}</label>
      <h4>${t('Streamlines', 'Strømlinjer')}</h4>
      <label class="row">${t('Density', 'Tetthet')} <input type="range" id="pDen" min="8" max="60" step="1" value="${S.sdens}"><output>${S.sdens}</output></label>
      <label class="cx-chk"><input type="checkbox" id="pWall" ${S.swall ? 'checked' : ''}>${t('Seed next to the wall too (shows recirculation)', 'Frø også ved veggen (viser resirkulasjon)')}</label>
      <h4>${t('Probe', 'Sonde')}</h4><p>${t('Point at the field to read the speed and pressure there (Deep dive shows every quantity). Click or tap to pin the probe.', 'Pek i feltet for å lese alle størrelser i punktet. Klikk eller trykk for å feste sonden.')}</p>
      <p class="cx-note">${quantityNote(q)}</p>`;
    } else if (S.node === 'surfaceN') {
      h = `<h3>${t('Surface and forces', 'Overflate og krefter')}</h3><p>${t('The force arrows act at the centre of pressure. Pressure arrows: blue pulls away from the surface (suction, Cp < 0), red pushes on it (Cp > 0).', 'Kraftpilene virker i trykksenteret. Trykkpiler: blå trekker ut fra overflaten (sug, Cp < 0), rød trykker på den (Cp > 0).')}</p>
      ${kv([['CL', fmt(COEF.cl, 4)], ['CD', fmt(COEF.cd, 5)], ['CM ¼c', fmt(COEF.cm, 4)], [t('Separated regions', 'Avløste områder'), SURF.loops.reduce((n, L) => n + L.sep.length, 0) ? SURF.loops.map((L, li) => L.sep.map(s => `${s.side ? t('lower', 'under') : t('upper', 'over')} x/c ${s.x0.toFixed(2)}–${s.x1.toFixed(2)}`).join(', ')).filter(Boolean).join('; ') : t('none', 'ingen')]])}`;
    } else if (S.node === 'wing') {
      const o = S.wing;
      h = `<h3>${t('Finite wing and ground effect', 'Endelig vinge og bakkeeffekt')}</h3><p class="cx-note model">${t('A lifting-line model (potential flow) built on the CFD section data. It explains wingtip vortices, induced drag and ground effect; it is not a 3D CFD solution.', 'En bærelinjemodell (potensialstrøm) bygget på CFD-seksjonsdataene. Den forklarer vingetippvirvler, indusert motstand og bakkeeffekt; den er ikke en 3D CFD-løsning.')}</p>
      <label class="row">${t('Wing angle of attack', 'Vingens angrepsvinkel')} <input type="range" id="wA" min="-2" max="16" step="0.1" value="${o.alpha}"><output>${o.alpha.toFixed(1)}°</output></label>
      <label class="row">${t('Aspect ratio', 'Sideforhold')} <input type="range" id="wAR" min="3" max="16" step="0.1" value="${o.AR}"><output>${o.AR.toFixed(1)}</output></label>
      <label class="row">${t('Taper ratio', 'Avsmalning')} <input type="range" id="wT" min="0.15" max="1" step="0.01" value="${o.taper}"><output>${o.taper.toFixed(2)}</output></label>
      <label class="row">${t('Washout (tip)', 'Vridning (tipp)')} <input type="range" id="wW" min="0" max="6" step="0.1" value="${o.washout}"><output>${o.washout.toFixed(1)}°</output></label>
      <label class="cx-chk"><input type="checkbox" id="wG" ${o.ground ? 'checked' : ''}>${t('Ground effect', 'Bakkeeffekt')}</label>
      <label class="row">h / b <input type="range" id="wH" min="0.04" max="1" step="0.01" value="${o.h}" ${o.ground ? '' : 'disabled'}><output>${o.h.toFixed(2)}</output></label>
      <div class="cx-btns"><button type="button" data-wp="a320">${t('A320-like wing', 'A320-lignende vinge')}</button><button type="button" data-wp="glider">${t('Glider', 'Seilfly')}</button><button type="button" data-wp="rect">${t('Rectangular trainer', 'Rektangulær skolefly')}</button></div>
      <p>${t('Section data come from the selected CFD dataset (lift slope, zero-lift angle, CLmax).', 'Seksjonsdata hentes fra valgt CFD-datasett (løftegradient, nulløftvinkel, CLmax).')}</p>`;
    } else if (S.node === 'learn') {
      h = `<h3>${t('EASA 081 Principles of Flight', 'EASA 081 Flygningens prinsipper')}</h3><p>${t('Each concept sets up the program so you can see it in the CFD. Change one thing at a time and watch what follows.', 'Hvert begrep setter opp programmet slik at du ser det i CFD-en. Endre én ting om gangen og se hva som følger.')}</p>` + `<h4>${t('The basics', 'Det grunnleggende')}</h4>` + BASICS.map((c, i) => (window.__kcAvail && !__kcAvail(c)) ? '' : `<div class="cx-kc"><b><i>B${i + 1}</i>${t(c.en, c.no)}</b><p>${t(c.why[0], c.why[1])}</p><div class="op">${t('On the flight deck: ', 'I cockpit: ')}${t(c.op[0], c.op[1])}</div><button type="button" data-kb="${i}">${t('Show it in the CFD', 'Vis det i CFD-en')}</button></div>`).join('') + `<h4>${t('In the wind tunnel', 'I vindtunnelen')}</h4>` + KC.map((c, i) => (window.__kcAvail && !__kcAvail(c)) ? '' : `<div class="cx-kc"><b><i>${String(i + 1).padStart(2, '0')}</i>${t(c.en, c.no)}</b><p>${t(c.why[0], c.why[1])}</p><div class="op">${t('On the flight deck: ', 'I cockpit: ')}${t(c.op[0], c.op[1])}</div><button type="button" data-kc="${i}">${t('Show it in the CFD', 'Vis det i CFD-en')}</button></div>`).join('');
    }
    P.innerHTML = h;
    bindProp();
  }
  function quantityNote(q) {
    const n = {
      vel: ['Speed relative to the free stream. Faster flow over the upper surface means lower pressure there (Bernoulli, outside the boundary layer).', 'Fart i forhold til friststrømmen. Raskere strøm over oversiden betyr lavere trykk der (Bernoulli, utenfor grensesjiktet).'],
      cp: ['Cp = (p − p∞)/q∞. Cp = 1 at the stagnation point; negative Cp is suction. Lift is the area between the upper and lower Cp curves.', 'Cp = (p − p∞)/q∞. Cp = 1 i stagnasjonspunktet; negativ Cp er sug. Løftet er arealet mellom Cp-kurvene for over- og underside.'],
      p: ['Static pressure divided by the free-stream pressure.', 'Statisk trykk delt på friststrømtrykket.'],
      mach: ['Local Mach number. The white line is the sonic line (M = 1): inside it the flow is supersonic and usually ends in a shock.', 'Lokalt machtall. Den hvite linjen er lydlinjen (M = 1): innenfor er strømmen overlyd og ender vanligvis i et sjokk.'],
      u: ['Velocity component along the free stream. Negative values mean backflow.', 'Hastighetskomponent langs friststrømmen. Negative verdier betyr tilbakestrømning.'],
      v: ['Velocity across the free stream: upwash ahead of the wing, downwash behind it.', 'Hastighet på tvers av friststrømmen: oppvask foran vingen, nedvask bak den.'],
      ptl: ['Loss of total pressure: zero in loss-free flow, non-zero in the boundary layer, the wake and behind a shock. It shows where drag is created.', 'Tap av totaltrykk: null i tapsfri strøm, ulik null i grensesjiktet, kjølvannet og bak et sjokk. Det viser hvor motstanden lages.'],
      vort: ['Vorticity is concentrated in the boundary layer and the wake; the outer flow is free of it.', 'Virvlingen er samlet i grensesjiktet og kjølvannet; den ytre strømmen er virvelfri.'],
      tke: ['Turbulent kinetic energy from the SST model: high in the turbulent boundary layer and the wake.', 'Turbulent kinetisk energi fra SST-modellen: høy i det turbulente grensesjiktet og kjølvannet.'],
      sep: ['Red marks flow that runs against the free stream: the separated region behind a stalled wing, or a separation bubble.', 'Rødt viser strøm som går mot friststrømmen: det avløste området bak en stallet vinge, eller en avløsningsboble.'],
      sch: ['Density gradient, the quantity a schlieren photograph shows: shocks appear as sharp lines.', 'Tetthetsgradient, det et schlierenfoto viser: sjokk vises som skarpe linjer.']
    }[q.k];
    return t(n[0], n[1]);
  }
  function geomStats(g) {
    const up = g.sides[0], lo = g.sides[1];
    const yu = x => C.interp1(up.idx.map(i => g.x[i]).sort((a, b) => a - b), up.idx.map(i => g.x[i]).map((xx, k) => [xx, g.y[up.idx[k]]]).sort((a, b) => a[0] - b[0]).map(p => p[1]), x);
    const yl = x => C.interp1(lo.idx.map(i => g.x[i]).sort((a, b) => a - b), lo.idx.map(i => g.x[i]).map((xx, k) => [xx, g.y[lo.idx[k]]]).sort((a, b) => a[0] - b[0]).map(p => p[1]), x);
    let tm = 0, xt = 0, cm = 0, xc = 0;
    for (let i = 1; i < 200; i++) { const x = g.xmin + g.chord * i / 200, a = yu(x), b = yl(x); if (a - b > tm) { tm = a - b; xt = (x - g.xmin) / g.chord; } const c = 0.5 * (a + b); if (Math.abs(c) > Math.abs(cm)) { cm = c; xc = (x - g.xmin) / g.chord; } }
    const x5 = g.xmin + 0.005 * g.chord, h = 0.5 * (yu(x5) - yl(x5));
    return { t: tm / g.chord, xt, c: cm / g.chord, xc, rle: h * h / (2 * 0.005 * g.chord) / g.chord };
  }
  function bindProp() {
    const on = (id, ev, f) => { const e = $(id); if (e) e.addEventListener(ev, f); };
    on('pMap', 'change', e => { S.cmap = e.target.value; dirty(); renderLegend(); });
    on('pAuto', 'change', e => { S.auto = e.target.checked; if (S.auto) autoRange(); renderProp(); dirty(); renderLegend(); });
    on('pMin', 'change', e => { S.vmin = +e.target.value; dirty(); renderLegend(); });
    on('pMax', 'change', e => { S.vmax = +e.target.value; dirty(); renderLegend(); });
    on('pLev', 'input', e => { const v = +e.target.value; S.lines = v ? 1 : 0; if (v) S.nlev = v; e.target.nextElementSibling.textContent = v || t('off', 'av'); dirty(); });
    on('pBand', 'change', e => { S.bands = e.target.checked ? 16 : 0; dirty(); renderLegend(); });
    on('pDen', 'input', e => { S.sdens = +e.target.value; e.target.nextElementSibling.textContent = S.sdens; streams = null; dirty(); });
    on('pWall', 'change', e => { S.swall = e.target.checked ? 1 : 0; streams = null; dirty(); });
    const wset = (id, k, fmtf) => on(id, 'input', e => { S.wing[k] = +e.target.value; e.target.nextElementSibling.textContent = fmtf(S.wing[k]); dirty(); dockDirty(); });
    wset('wA', 'alpha', v => v.toFixed(1) + '°'); wset('wAR', 'AR', v => v.toFixed(1)); wset('wT', 'taper', v => v.toFixed(2)); wset('wW', 'washout', v => v.toFixed(1) + '°'); wset('wH', 'h', v => v.toFixed(2));
    on('wG', 'change', e => { S.wing.ground = e.target.checked ? 1 : 0; renderProp(); dirty(); dockDirty(); });
    document.querySelectorAll('[data-wp]').forEach(b => b.onclick = () => { Object.assign(S.wing, { a320: { AR: 9.4, taper: 0.24, washout: 3 }, glider: { AR: 15, taper: 0.45, washout: 1.5 }, rect: { AR: 7.3, taper: 1, washout: 0 } }[b.dataset.wp]); renderProp(); dirty(); dockDirty(); });
    document.querySelectorAll('[data-kc]').forEach(b => b.onclick = () => (window.__kcShow ? __kcShow(KC[+b.dataset.kc], KCKEYS[+b.dataset.kc]) : KC[+b.dataset.kc].go()));
    document.querySelectorAll('[data-kb]').forEach(b => b.onclick = () => { const c = BASICS[+b.dataset.kb]; window.__kcShow ? __kcShow(c, c.k) : c.go(); });
    const gc = $('geoCmp'); if (gc) drawGeoCmp(gc);
    const mc = $('meshCmp'); if (mc) { const m = INDEX.valid.mesh; plot(mc, { xl: '1 / √cells', yl: 'CD', xr: [0, Math.max(...m.rows.map(r => 1 / Math.sqrt(r.cells))) * 1.1], yr: [Math.min(...m.rows.map(r => r.cd)) * 0.9, Math.max(...m.rows.map(r => r.cd)) * 1.05], series: [{ p: m.rows.map(r => [1 / Math.sqrt(r.cells), r.cd]), c: '#7FB4E8', mk: 'o', l: 'SU2' }, ...(m.rich ? [{ p: [[0, m.rich.cd]], c: '#FFD166', mk: 's', line: false, l: 'Richardson' }] : [])] }); }
  }
  function drawGeoCmp(cv) {
    const dpr = DPR(), r = cv.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr;
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#0E151C'; x.fillRect(0, 0, r.width, r.height);
    const sc = r.width * 0.75, ox = r.width * 0.12; let row = 0;
    const list = DATASETS.filter((d, i, a) => a.findIndex(e => e.geo === d.geo) === i && INDEX.sweeps.includes(d.sweeps[0]) && sweeps[d.sweeps[0]]);
    list.forEach((d, i) => {
      const sw = sweeps[d.sweeps[0]], oy = 22 + i * (r.height - 24) / Math.max(1, list.length);
      for (const g of sw.loops) { x.beginPath(); for (let k = 0; k < g.n; k++) { const px = ox + g.x[k] * sc * 0.8, py = oy + 10 - g.y[k] * sc * 0.8; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.fillStyle = d.geo === S.ds.def.geo ? '#7FB4E8' : '#4A5868'; x.fill(); }
      x.fillStyle = '#DCE4EC'; x.font = '11px system-ui'; x.fillText(GEO[d.geo].name, 6, oy + 4);
    });
    DATASETS.forEach(d => { if (INDEX.sweeps.includes(d.sweeps[0]) && !sweeps[d.sweeps[0]]) loadSweep(d.sweeps[0]).then(() => { if (S.node === 'geometry') drawGeoCmp(cv); }); });
  }

  /* ---------------- EASA 081 key concepts ---------------- */

  /* The basics (owner, Dec 2026): the plain definitions come first, before any CFD idea uses them */
  const KCKEYS = ['pressure', 'aoa', 'stall', 'bl', 'lamturb', 're', 'camber', 'mach', 'shock', 'highlift', 'vortex', 'ground', 'shape'];
  const BASICS = [
    { k: 'b-foil', en: 'The aerofoil and its parts', no: 'Vingeprofilen og delene', why: ['An aerofoil is the cross-section of a wing: rounded leading edge at the front, sharp trailing edge at the back. The chord line is the straight line from leading edge to trailing edge; the camber line runs midway between the upper and lower surface, and camber is how far it bulges above the chord line.', 'En vingeprofil er tverrsnittet av en vinge: avrundet forkant foran, skarp bakkant bak. Kordelinjen er den rette linjen fra forkant til bakkant; krumningslinjen går midt mellom over- og undersiden, og krumning er hvor mye den buer over kordelinjen.'], op: ['Every angle in aerodynamics, including the angle of attack, is measured from the chord line.', 'Alle vinkler i aerodynamikken, også angrepsvinkelen, måles fra kordelinjen.'], go: () => preset('n0012@6', 0.15, 0, 'vel', { stream: 1, geo: 1 }, 'surface') },
    { k: 'b-rel', en: 'Relative airflow', no: 'Relativ luftstrøm', why: ['The relative airflow is the air the wing meets, coming from straight ahead along the flight path. It is set by where the aircraft is going, not by where the nose points.', 'Den relative luftstrømmen er luften vingen møter, rett forfra langs flygebanen. Den bestemmes av hvor flyet beveger seg, ikke av hvor nesa peker.'], op: ['In a descent the relative airflow comes from slightly below the horizon, in a climb from slightly above.', 'I en nedstigning kommer den relative luftstrømmen litt nedenfra, i en stigning litt ovenfra.'], go: () => preset('n0012@6', 0.15, 4, 'vel', { stream: 1, geo: 1 }, 'surface') },
    { k: 'b-aoa', en: 'Angle of attack (α)', no: 'Angrepsvinkel (α)', why: ['The angle of attack is the angle between the chord line and the relative airflow. It is what the wing actually feels, and it decides how much lift each knot of airspeed gives.', 'Angrepsvinkelen er vinkelen mellom kordelinjen og den relative luftstrømmen. Det er den vingen faktisk merker, og den bestemmer hvor mye løft hver knop fart gir.'], op: ['The pilot controls α with the elevator: stick back raises it, stick forward lowers it.', 'Flygeren styrer α med høyderoret: stikka bakover øker den, stikka fram minsker den.'], go: () => preset('n0012@6', 0.15, 8, 'vel', { stream: 1, geo: 1, forces: 0 }, 'surface', { zoom: 'aoa' }) },
    { k: 'b-att', en: 'Angle of attack is not pitch attitude', no: 'Angrepsvinkel er ikke stigningsvinkel (pitch)', why: ['Pitch attitude is the angle of the nose to the horizon, flight path angle is the angle of the path to the horizon, and the angle of attack is the difference: pitch = flight path + α.', 'Pitch er nesas vinkel mot horisonten, banevinkelen er banens vinkel mot horisonten, og angrepsvinkelen er forskjellen: pitch = banevinkel + α.'], op: ['A wing can stall with the nose below the horizon, for example in a steep turn or a pull-out from a dive.', 'En vinge kan stalle med nesa under horisonten, for eksempel i en bratt sving eller en utretting fra et stup.'], go: () => preset('n0012@6', 0.15, 10, 'vel', { stream: 1, forces: 0, geo: 1 }, 'surface') },
    { k: 'b-stag', hl: 'stag', en: 'Stagnation point', no: 'Stagnasjonspunkt', why: ['Near the leading edge one streamline hits the surface head-on and the air there stops completely: the stagnation point. It has the highest pressure on the aerofoil (Cp = 1), and the flow splits there, some over the top and some underneath.', 'Ved forkanten treffer én strømlinje overflaten rett forfra, og luften der stopper helt: stagnasjonspunktet. Det har det høyeste trykket på profilet (Cp = 1), og strømmen deler seg der, noe over og noe under.'], op: ['As α rises the stagnation point moves down and back under the nose; the stall-warning vane and the AoA probes sense exactly this.', 'Når α øker, flytter stagnasjonspunktet seg ned og bakover under nesa; stallvarselet og AoA-sensorene merker nettopp dette.'], go: () => preset('n0012@6', 0.15, 6, 'cp', { stream: 1, geo: 0, forces: 0 }, 'surface', { zoom: 'le' }) },
    { k: 'b-suc', hl: 'suction', en: 'Suction peak', no: 'Sugtopp', why: ['Just behind the leading edge on the upper surface the air is fastest and the pressure lowest: the suction peak. Most of the lift comes from this low pressure on the front of the upper surface, not from pressure underneath.', 'Like bak forkanten på oversiden er luften raskest og trykket lavest: sugtoppen. Det meste av løftet kommer fra dette lave trykket foran på oversiden, ikke fra trykket under.'], op: ['Ice, frost or dirt on the front of the upper surface spoils the suction peak first, which is why a small contamination costs so much lift.', 'Is, rim eller skitt foran på oversiden ødelegger sugtoppen først, derfor koster litt forurensning så mye løft.'], go: () => preset('n0012@6', 0.15, 8, 'cp', { stream: 1, geo: 0, forces: 0 }, 'surface') },
    { k: 'b-sepp', hl: 'sepp', en: 'Separation point', no: 'Avløsningspunkt', why: ['Towards the trailing edge the pressure rises again and the slow air close to the surface cannot climb it. Where it stops and turns back, the flow leaves the surface: the separation point. Behind it the air is a slow, swirling region (red).', 'Mot bakkanten stiger trykket igjen, og den langsomme luften nær overflaten klarer ikke å klatre opp. Der den stopper og snur, slipper strømmen overflaten: avløsningspunktet. Bak det er luften et langsomt, virvlende område (rødt).'], op: ['As α rises the separation point creeps forward from the trailing edge; when it races forward the wing has stalled.', 'Når α øker, kryper avløsningspunktet framover fra bakkanten; når det farer framover, har vingen stallet.'], go: () => preset('n0012@6', 0.15, 16, 'sep', { stream: 1, geo: 0, forces: 0 }, 'surface') },
    { k: 'b-wake', hl: 'wake', en: 'Wake', no: 'Kjølvann', why: ['Behind the trailing edge the slowed air from both surfaces joins into a wake: a strip of air that is moving slower than the rest. Its width shows the drag: thin when the flow is attached, wide and slow when it has separated.', 'Bak bakkanten møtes den bremsede luften fra begge sider i et kjølvann: en stripe luft som går saktere enn resten. Bredden viser motstanden: tynt når strømmen ligger an, bredt og langsomt når den har løsnet.'], op: ['A stalled wing leaves a wide, turbulent wake: that is the buffet you feel on the tail before the stall.', 'En stallet vinge lager et bredt, turbulent kjølvann: det er buffeten du kjenner i halen før stall.'], go: () => preset('n0012@6', 0.15, 4, 'vel', { stream: 1, geo: 0, forces: 0 }, 'surface') },
    { k: 'b-ld', en: 'Lift and drag', no: 'Løft og motstand', why: ['Lift is the part of the aerodynamic force at right angles to the relative airflow; drag is the part along it, pulling backwards. Neither is defined by up or down.', 'Løft er delen av den aerodynamiske kraften vinkelrett på den relative luftstrømmen; motstand er delen langs den, bakover. Ingen av dem er definert som opp eller ned.'], op: ['In a bank the lift tilts with the wings, so less of it holds the aircraft up.', 'I en krengning tipper løftet med vingene, så mindre av det holder flyet oppe.'], go: () => preset('n0012@6', 0.15, 6, 'cp', { stream: 1, forces: 1, cparrow: 1, geo: 1 }, 'surface') },
    { k: 'b-eq', en: 'The lift equation', no: 'Løfteligningen', why: ['Lift = ½ ρ V² S CL: air density ρ, true airspeed V, wing area S and the lift coefficient CL, which the angle of attack sets. ½ ρ V² is the dynamic pressure, the quantity the airspeed indicator measures.', 'Løft = ½ ρ V² S CL: lufttetthet ρ, sann fart V, vingeareal S og løftekoeffisienten CL, som angrepsvinkelen bestemmer. ½ ρ V² er det dynamiske trykket, størrelsen fartsmåleren måler.'], op: ['Speed counts squared: half the speed needs four times the CL, so slow flight means a high angle of attack.', 'Farten teller i annen: halv fart krever fire ganger så stor CL, så langsom flyging betyr høy angrepsvinkel.'], go: () => preset('n0012@6', 0.15, 8, 'vel', { stream: 1, forces: 1, geo: 1 }, 'polar') }
  ];
  /* line drawings for the basics, same frame as the CFD thumbnails */
  function basicPic(k) {
    const L = o => (window.LAB && LAB.L ? LAB.L(o) : o.en);
    const W = 200, H = 64, rad = a => a * Math.PI / 180;
    const foil = (cx, cy, c, a, cam) => { const pts = [], lo = []; for (let i = 0; i <= 24; i++) { const x = (1 - Math.cos(Math.PI * i / 24)) / 2, t = 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), m = cam ? (x < 0.4 ? 0.04 / 0.16 * (0.8 * x - x * x) : 0.04 / 0.36 * (0.2 + 0.8 * x - x * x)) : 0; pts.push([x, m + t]); lo.push([x, m - t]); }
      const tf = ([x, y]) => { const X = (x - 0.25) * c, Y = -y * c, ca = Math.cos(rad(a)), sa = Math.sin(rad(a)); return (cx + X * ca + Y * sa).toFixed(1) + ',' + (cy - X * sa + Y * ca).toFixed(1); };
      return 'M' + pts.map(tf).join(' L') + ' L' + lo.reverse().map(tf).join(' L') + 'Z'; };
    const end = (cx, cy, c, a, f) => { const X = (f - 0.25) * c; return [cx + X * Math.cos(rad(a)), cy - X * Math.sin(rad(a))]; };
    const arw = (x1, y1, x2, y2, col) => { const an = Math.atan2(y2 - y1, x2 - x1), h = 5; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="1.5"/><path d="M${x2},${y2} L${x2 - h * Math.cos(an - .45)},${y2 - h * Math.sin(an - .45)} L${x2 - h * Math.cos(an + .45)},${y2 - h * Math.sin(an + .45)}Z" fill="${col}"/>`; };
    const T = (x, y, s, col, anc) => `<text x="${x}" y="${y}" fill="${col || TX}" font-size="8" font-family="IBM Plex Mono,monospace" text-anchor="${anc || 'start'}">${s}</text>`;
    const tn = document.body.classList.contains('tn'), F = tn ? '#111' : '#E8EEF2', A = tn ? '#0B3D91' : '#7FB6E6', Y = tn ? '#B86E00' : '#FFD666', G = tn ? '#1E7A45' : '#8FD19E', FILL = tn ? '#FFFFFF' : '#2A3B4A', BG = tn ? '#FFFFFF' : '#14212C', TX = tn ? '#222' : '#C9D4DD';
    let b = '';
    if (k === 'b-foil') { b = `<path d="${foil(92, 34, 120, 0, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/><line x1="62" y1="34" x2="182" y2="34" stroke="${A}" stroke-dasharray="3 2"/>` + T(30, 14, L({ en: 'leading edge', no: 'forkant' }), Y) + T(186, 30, L({ en: 'trailing', no: 'bakkant' }), Y, 'end') + T(122, 47, L({ en: 'chord line', no: 'kordelinje' }), A, 'middle') + `<circle cx="62" cy="34" r="2" fill="${Y}"/><circle cx="182" cy="34" r="2" fill="${Y}"/>`; }
    else if (k === 'b-rel') { b = `<path d="${foil(120, 34, 100, 0, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/>` + [18, 32, 46].map(y => arw(8, y, 58, y, A)).join('') + T(8, 60, L({ en: 'relative airflow', no: 'relativ luftstrøm' }), A); }
    else if (k === 'b-aoa') { const [lx, ly] = end(112, 36, 110, 10, 0), [tx, ty] = end(112, 36, 110, 10, 1); b = `<line x1="${lx - 38}" y1="${ly}" x2="${tx + 6}" y2="${ly}" stroke="${A}" stroke-dasharray="3 2"/><path d="${foil(112, 36, 110, 10, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/><line x1="${lx}" y1="${ly}" x2="${tx}" y2="${ty}" stroke="${Y}" stroke-width="1.2"/><path d="M${lx + 40},${ly} A40,40 0 0,1 ${lx + 40 * Math.cos(rad(10))},${ly - 40 * Math.sin(rad(10))}" fill="none" stroke="${G}" stroke-width="1.5"/>` + T(lx + 44, ly + 4, 'α', G) + arw(6, ly, 40, ly, A) + T(6, ly + 12, L({ en: 'airflow', no: 'luftstrøm' }), A) + T(tx + 4, ty + 10, L({ en: 'chord', no: 'korde' }), Y, 'end'); }
    else if (k === 'b-att') { const cx = 100, cy = 40; b = `<line x1="4" y1="${cy}" x2="196" y2="${cy}" stroke="#5D6F7E"/>` + T(194, cy + 10, L({ en: 'horizon', no: 'horisont' }), (tn ? '#555' : '#8C9BA7'), 'end') + `<line x1="${cx - 80}" y1="${cy + 80 * Math.tan(rad(8))}" x2="${cx + 80}" y2="${cy - 80 * Math.tan(rad(8))}" stroke="${A}" stroke-dasharray="3 2"/><path d="${foil(cx, cy - 2, 90, 18, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/>` + T(8, 12, L({ en: 'pitch 18° = path 8° + α 10°', no: 'pitch 18° = bane 8° + α 10°' }), G) + T(cx + 82, cy - 15, L({ en: 'path', no: 'bane' }), A, 'end'); }
    else if (k === 'b-ld') { const cx = 92, cy = 40; b = `<path d="${foil(cx, cy, 100, 8, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/>` + arw(10, cy, 46, cy, A) + arw(cx, cy - 4, cx, 6, G) + arw(cx, cy - 4, cx + 34, cy - 4, (tn ? '#B3261E' : '#F09A8A')) + T(cx + 4, 12, L({ en: 'lift ⟂ airflow', no: 'løft ⟂ luftstrøm' }), G) + T(cx + 38, cy, L({ en: 'drag', no: 'motstand' }), (tn ? '#B3261E' : '#F09A8A')); }
    else if (k === 'b-stag') { b = `<path d="${foil(110, 34, 110, 4, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/>` + arw(8, 36, 50, 36, A) + `<path d="M50,36 Q54,26 70,22 L120,20" fill="none" stroke="${A}" stroke-width="1.2"/><path d="M50,36 Q54,44 70,46 L120,46" fill="none" stroke="${A}" stroke-width="1.2"/><circle cx="56" cy="37" r="4" fill="#E0533F"/>` + T(64, 60, L({ en: 'stagnation point', no: 'stagnasjonspunkt' }), '#E0533F'); }
    else if (k === 'b-suc') { b = `<path d="${foil(110, 38, 110, 6, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/><path d="M62,30 Q74,8 96,14 Q130,20 166,36" fill="none" stroke="#3E8ED0" stroke-width="2"/><circle cx="76" cy="13" r="4" fill="#3E8ED0"/>` + T(84, 10, L({ en: 'suction peak', no: 'sugtopp' }), A); }
    else if (k === 'b-sepp') { const [tx, ty] = end(96, 40, 110, 16, 1); b = `<path d="M118,${ty - 14} Q150,${ty - 18} 196,${ty - 6} L196,${ty + 14} Q150,${ty + 10} ${tx},${ty}Z" fill="rgba(224,83,63,.35)"/><path d="${foil(96, 40, 110, 16, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/><circle cx="116" cy="${ty - 13}" r="4" fill="#E0533F"/>` + T(124, 12, L({ en: 'separation point', no: 'avløsningspunkt' }), '#E0533F'); }
    else if (k === 'b-wake') { b = `<path d="${foil(80, 34, 100, 2, 1)}" fill="${FILL}" stroke="${F}" stroke-width="1.2"/><path d="M130,34 Q150,30 196,26 L196,42 Q150,38 130,35Z" fill="rgba(224,154,30,.45)"/>` + T(150, 56, L({ en: 'wake', no: 'kjølvann' }), Y, 'middle'); }
    else if (k === 'b-eq') { b = T(100, 30, 'L = ½ ρ V² S C<tspan baseline-shift="sub" font-size="6">L</tspan>', F, 'middle').replace('font-size="8"', 'font-size="15"') + T(100, 50, L({ en: 'density · speed² · area · coefficient', no: 'tetthet · fart² · areal · koeffisient' }), A, 'middle'); }
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="${BG}"/>${b}</svg>`;
  }
  const KC = [
    { en: 'Pressure distribution makes lift', no: 'Trykkfordelingen lager løftet', why: ['Air speeds up over the upper surface and the pressure there falls below ambient. Most of the lift comes from this suction on the front part of the upper surface, not from pressure underneath.', 'Luften akselererer over oversiden, og trykket der faller under omgivelsestrykket. Mesteparten av løftet kommer fra dette suget på fremre del av oversiden, ikke fra trykk under.'], op: ['Contamination on the forward upper surface (ice, frost) destroys the suction peak first – that is where the lift is.', 'Forurensning på fremre del av oversiden (is, rim) ødelegger sugtoppen først – det er der løftet er.'], go: () => preset('n0012@6', 0.15, 6, 'cp', { stream: 1, cparrow: 1, forces: 1 }, 'surface') },
    { en: 'The lift curve: CL against α', no: 'Løftekurven: CL mot α', why: ['CL rises almost linearly with α (about 0.11 per degree for a thin section) until the flow starts to separate.', 'CL øker nesten lineært med α (omtrent 0,11 per grad for en tynn profil) til strømmen begynner å løsne.'], op: ['At a given weight, a lower speed needs a higher α: the speed is your angle-of-attack indicator in steady flight.', 'Ved gitt vekt krever lavere fart høyere α: farten er din angrepsvinkelindikator i stabil flyging.'], go: () => preset('n0012@6', 0.15, 8, 'vel', { stream: 1, forces: 1, geo: 1 }, 'polar') },
    { en: 'Critical angle of attack and stall', no: 'Kritisk angrepsvinkel og stall', why: ['Past the critical angle the boundary layer can no longer climb the pressure rise on the upper surface; it separates from the trailing edge forward, and lift falls.', 'Forbi kritisk angrepsvinkel klarer ikke grensesjiktet lenger å klatre mot trykkøkningen på oversiden; det løsner fra bakkanten og fremover, og løftet faller.'], op: ['A wing stalls at the critical angle of attack at any speed and in any attitude. Recovery: reduce the angle of attack.', 'En vinge staller ved kritisk angrepsvinkel ved enhver fart og i enhver attitude. Gjenoppretting: reduser angrepsvinkelen.'], go: () => preset('n0012@6', 0.15, 17, 'sep', { stream: 1, sep: 1 }, 'polar', { swall: 1 }) },
    { en: 'Boundary layer', no: 'Grensesjiktet', why: ['Next to the wall the air sticks to the surface (no-slip). The thin layer where the speed rises to the outer value grows along the chord and thickens quickly in a pressure rise.', 'Ved veggen står luften stille (heftbetingelsen). Det tynne laget der farten øker til ytre verdi vokser langs korden og blir raskt tykkere i en trykkøkning.'], op: ['Surface roughness, rain and bugs thicken the boundary layer: more drag and an earlier stall.', 'Ruhet, regn og insekter gjør grensesjiktet tykkere: mer motstand og tidligere stall.'], go: () => preset('n0012@6', 0.15, 4, 'vort', { stream: 0 }, 'bl', { zoom: 'te' }) },
    { en: 'Laminar and turbulent flow', no: 'Laminær og turbulent strømning', why: ['A laminar boundary layer is thin with low friction but separates easily; a turbulent one is fuller near the wall, rubs harder, and resists separation better.', 'Et laminært grensesjikt er tynt med lav friksjon, men løsner lett; et turbulent er fyldigere ved veggen, gir mer friksjon og står bedre imot avløsning.'], op: ['Vortex generators deliberately energise the boundary layer to delay separation.', 'Virvelgeneratorer tilfører bevisst energi til grensesjiktet for å utsette avløsning.'], go: () => preset('n0012@6', 0.15, 4, 'tke', { stream: 0 }, 'bl', { zoom: 'te' }) },
    { en: 'Reynolds number', no: 'Reynoldstallet', why: ['Re = ρVc/μ compares inertia with viscosity. A higher Re gives a relatively thinner boundary layer that stays attached longer: higher CLmax and lower drag coefficient.', 'Re = ρVc/μ sammenligner treghet med viskositet. Høyere Re gir et relativt tynnere grensesjikt som holder seg tilliggende lenger: høyere CLmax og lavere motstandskoeffisient.'], op: ['Small, slow aircraft fly at a lower Re than airliners, so the same section stalls earlier on them.', 'Små, langsomme fly flyr ved lavere Re enn trafikkfly, så samme profil staller tidligere på dem.'], go: () => preset('n0012@6', 0.15, 14, 'sep', { stream: 1 }, 'polar') },
    { en: 'Camber', no: 'Krumning', why: ['A cambered section makes lift at zero angle of attack (negative zero-lift angle) and reaches a higher CLmax, at the cost of a nose-down pitching moment.', 'En krummet profil gir løft ved null angrepsvinkel (negativ nulløftvinkel) og når høyere CLmax, mot et nesetungt stampemoment.'], op: ['Flaps add camber: more lift at the same α, and the nose pitches down when they extend.', 'Klaffer øker krumningen: mer løft ved samme α, og nesen går ned når de kjøres ut.'], go: () => preset('n4412@1.52', 0.09, 4, 'cp', { stream: 1, forces: 1 }, 'polar') },
    { en: 'Mach number and compressibility', no: 'Machtall og kompressibilitet', why: ['As Mach rises the pressure changes grow (Prandtl–Glauert: about 1/√(1−M²)), and the flow over the upper surface reaches M = 1 before the aircraft does (critical Mach number).', 'Når Mach øker, blir trykkendringene større (Prandtl–Glauert: omtrent 1/√(1−M²)), og strømmen over oversiden når M = 1 før flyet gjør det (kritisk machtall).'], op: ['Above the critical Mach number buffet and Mach tuck can start: respect MMO.', 'Over kritisk machtall kan buffeting og Mach tuck begynne: respekter MMO.'], go: () => preset('rae2822@6.5', 0.66, 2, 'mach', { stream: 1, sonic: 1 }, 'surface') },
    { en: 'Transonic flow and the shock wave', no: 'Transonisk strømning og sjokkbølgen', why: ['A pocket of supersonic flow forms on the upper surface and ends in a shock. The shock costs total pressure (wave drag) and can make the boundary layer separate behind it.', 'En lomme med overlydsstrøm dannes på oversiden og ender i et sjokk. Sjokket koster totaltrykk (bølgemotstand) og kan få grensesjiktet til å løsne bak seg.'], op: ['Drag rises steeply past the drag-divergence Mach number; that is why airliners cruise just below it.', 'Motstanden stiger bratt forbi motstandsdivergens-machtallet; derfor cruiser trafikkfly like under det.'], go: () => preset('rae2822@6.5', 0.75, 3, 'sch', { stream: 0, sonic: 1 }, 'polar') },
    { en: 'Slats and flaps', no: 'Slats og klaffer', why: ['The slat feeds high-energy air through the gap onto the main element and delays leading-edge separation; the flap adds camber and area. Together they raise CLmax a lot.', 'Slaten leder energirik luft gjennom spalten inn på hovedelementet og utsetter avløsning ved forkanten; klaffen øker krumning og areal. Sammen øker de CLmax kraftig.'], op: ['With slats and flaps out, the stall speed falls and the critical angle of attack changes – the pitch attitude at the stall is different.', 'Med slats og klaffer ute faller stallfarten, og kritisk angrepsvinkel endres – nesestillingen ved stall er annerledes.'], go: () => preset('hl30p30n@1.71', 0.17, 8, 'vel', { stream: 1 }, 'surface') },
    { en: 'Wingtip vortices and induced drag', no: 'Vingetippvirvler og indusert motstand', why: ['On a finite wing the high pressure below spills round the tips. The trailing vortices tilt the lift backwards: induced drag, proportional to CL² / (π·AR·e).', 'På en endelig vinge strømmer høytrykket under rundt tippene. De bakre virvlene vipper løftet bakover: indusert motstand, proporsjonal med CL² / (π·AR·e).'], op: ['Induced drag is largest when slow and heavy – take-off, landing and holding – and so are the wake vortices.', 'Indusert motstand er størst når du er sakte og tung – avgang, landing og venting – og det er vakevirvlene også.'], go: async () => { await preset('n0012@6', 0.15, 4, 'cp', {}, null); Object.assign(S.wing, { ground: 0, alpha: 6 }); setNode('wing'); } },
    { en: 'Ground effect', no: 'Bakkeeffekt', why: ['Close to the ground the vortex system cannot develop fully, so downwash and induced drag fall: within about one wingspan of the ground, and strongly below a tenth of it.', 'Nær bakken kan ikke virvelsystemet utvikle seg fullt, så nedvask og indusert motstand avtar: innenfor omtrent ett vingespenn fra bakken, og sterkt under en tidel av det.'], op: ['Floating in the flare and an aircraft that lifts off below the normal speed, then sinks as it climbs out of ground effect.', 'Flyting i utflatingen, og et fly som løfter av under normal fart og så synker når det stiger ut av bakkeeffekten.'], go: async () => { await preset('n0012@6', 0.15, 4, 'cp', {}, null); Object.assign(S.wing, { ground: 1, h: 0.1, alpha: 6 }); setNode('wing'); } },
    { en: 'Aerofoil shape matters', no: 'Profilformen betyr noe', why: ['Symmetric, cambered, supercritical and multi-element sections give different zero-lift angles, CLmax, stall behaviour and high-speed drag.', 'Symmetriske, krummede, superkritiske og flerelementprofiler gir ulike nulløftvinkler, CLmax, stalloppførsel og høyfartsmotstand.'], op: ['The wing is designed for its job: thick and cambered for low speed, supercritical for high cruise Mach, slats and flaps for approach.', 'Vingen er laget for jobben sin: tykk og krummet for lav fart, superkritisk for høyt cruise-Mach, slats og klaffer for innflyging.'], go: () => { preset('rae2822@6.5', 0.30, 2, 'cp', { stream: 1 }, 'surface'); setNode('geometry'); } }
  ];
  async function preset(dsId, M, a, qty, show, dock, extra) {
    const def = DATASETS.find(d => d.id === dsId);
    if (!def || !INDEX.sweeps.includes(def.sweeps[0])) return;
    if (!S.ds || S.ds.def.id !== dsId) await selectDataset(def);
    S.qty = qty; S.cmap = null; S.auto = true; $('sQty').value = qty;
    Object.assign(S.show, { stream: 1, vec: 0, part: 0, cparrow: 0, forces: 1, sep: 1, sonic: 1, geo: 0, hl: '', att: 0 }, show || {});
    S.swall = extra && extra.swall ? 1 : 0;
    if (dock && S.dock) S.dock = dock;   // switch tab only if the graphs are already open: they never open by themselves
    if (S.node === 'wing' || S.node === 'learn' || S.node === 'mesh') { S.node = 'results'; }
    setState({ M, alpha: a });
    renderTree(); renderProp(); renderToggles(); $('wingview').hidden = true;
    fit((extra && extra.zoom) || (S.show.geo ? 'aoa' : undefined));
    $('app').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- controls ---------------- */
  function setState(o) {
    const ds = S.ds; if (!ds) return;
    if (o.M != null) { const [m0, m1] = ds.machRange(); S.M = Math.max(m0, Math.min(m1, o.M)); }
    const [a0, a1] = ds.alphaRange(S.M);
    if (o.alpha != null) S.alpha = o.alpha;
    S.alpha = Math.max(a0, Math.min(a1, S.alpha));
    syncSliders(); update();
  }
  let aDrag = false;
  function syncSliders() {
    const ds = S.ds, [m0, m1] = ds.machRange(), [a0, a1] = ds.alphaRange(S.M);
    const rA = $('rA'), rM = $('rM');
    rA.min = a0; rA.max = a1; if (!aDrag) rA.value = S.alpha; { const r2 = $('rA2'); if (r2) { r2.min = a0; r2.max = a1; if (!aDrag) r2.value = S.alpha; $('oA2').textContent = S.alpha.toFixed(1).replace('.', t('.', ',')) + '°'; } }
    rM.min = m0; rM.max = m1; rM.value = S.M; rM.disabled = m0 === m1; rM.closest('.cx-f').style.opacity = m0 === m1 ? 0.55 : 1;
    // snap points: hold Shift / use the arrow keys to land on computed angles
    rA.step = 0.01;
  }
  function snapAlpha(v) {
    // within 0.15 deg of a computed angle the slider snaps to it, so exact CFD solutions are easy to land on
    const ds = S.ds, [i0] = C.bracket(ds.machs, S.M), g = ds.groups[i0];
    const list = ds.sym ? [...g.alphas, ...g.alphas.map(a => -a)] : g.alphas;
    for (const a of list) if (Math.abs(a - v) < 0.15) return a;
    return Math.round(v * 20) / 20;
  }
  function snapMach(v) { for (const m of S.ds.machs) if (Math.abs(m - v) < 0.008) return m; return Math.round(v * 1000) / 1000; }
  function renderToggles() {
    const T = [['basics', 'Labels', 'Navn'], ['stream', 'Streamlines', 'Strømlinjer'], ['part', 'Particles', 'Partikler'], ['vec', 'Vectors', 'Vektorer'], ['cparrow', 'Pressure arrows', 'Trykkpiler'], ['forces', 'Forces', 'Krefter'], ['sep', 'Separation', 'Avløsning'], ['mesh', 'Mesh', 'Nett']];
    $('togs').innerHTML = T.map(([k, en, no]) => `<button type="button" data-t="${k}" aria-pressed="${!!S.show[k]}" class="${S.show[k] ? 'on' : ''}">${t(en, no)}</button>`).join('');
  }
  function fillQty() { $('sQty').innerHTML = Q.map(q => `<option value="${q.k}">${t(q.en, q.no)}</option>`).join(''); $('sQty').value = S.qty; }
  function fillGeo() {
    const avail = DATASETS.filter(d => INDEX.sweeps.includes(d.sweeps[0]));
    const geos = [...new Set(avail.map(d => d.geo))];
    $('sGeo').innerHTML = geos.map(g => `<option value="${g}">${GEO[g].name}</option>`).join('');
    if (S.ds) $('sGeo').value = S.ds.def.geo;
    fillRe();
  }
  function fillRe() {
    const g = $('sGeo').value, list = DATASETS.filter(d => d.geo === g && INDEX.sweeps.includes(d.sweeps[0]));
    $('sRe').innerHTML = list.map(d => `<option value="${d.id}">${(d.re / 1e6).toFixed(2).replace(/\.?0+$/, '')} ${t('million', 'millioner')}</option>`).join('');
    if (S.ds && S.ds.def.geo === g) $('sRe').value = S.ds.def.id;
    $('sRe').disabled = list.length < 2;
  }
  async function selectDataset(def) {
    $('load').hidden = false; $('load').firstChild.textContent = t('Loading dataset…', 'Laster datasett …');
    const prevA = S.alpha, prevM = S.M, sameGeo = S.ds && S.ds.def.geo === def.geo;
    S.ds = await openDataset(def);
    F = null; fieldReady = false; streams = null; parts = null; S.probe = null;
    $('sGeo').value = def.geo; fillRe(); $('sRe').value = def.id;
    const [m0, m1] = S.ds.machRange();
    S.M = sameGeo ? Math.max(m0, Math.min(m1, prevM)) : m0;
    S.alpha = sameGeo ? prevA : 4;
    if (S.ds.def.geo === 'hl30p30n' && !sameGeo) S.alpha = 8;
    if (S.show.mesh) ensureMesh(S.ds.sweeps[0]);
    S.view = null; fit();
    setState({});
    renderProp();
  }

  /* ---------------- about ---------------- */
  function renderAbout() {
    const V = INDEX && INDEX.about;
    $('aboutBody').innerHTML = `
      <h3>${t('What is computed', 'Hva som er beregnet')}</h3>
      <p>${t('Each solution is a steady, compressible Reynolds-averaged Navier–Stokes (RANS) computation with the open-source solver SU2 8.6 and the Menter SST turbulence model, run to convergence on validation grids from NASA’s Turbulence Modeling Resource and the SU2 verification and validation suite. The aerofoils are: NACA 0012 (M 0.15, Re 2, 6 and 9 million), NACA 4412 (M 0.09, Re 1.52 million, NASA case 2DN44 conditions), RAE 2822 (Mach 0.3–0.78, Re 6.5 million, AGARD AR-138) and the 30P30N three-element high-lift section (M 0.17, Re 1.71 million, the JAXA/APC-IV conditions).', 'Hver løsning er en stasjonær, kompressibel Reynolds-midlet Navier–Stokes-beregning (RANS) med den åpne løseren SU2 8.6 og Menters SST-turbulensmodell, kjørt til konvergens på valideringsnett fra NASAs Turbulence Modeling Resource og SU2s verifiserings- og valideringssamling. Profilene er: NACA 0012 (M 0,15, Re 2, 6 og 9 millioner), NACA 4412 (M 0,09, Re 1,52 millioner, betingelsene i NASA-tilfelle 2DN44), RAE 2822 (Mach 0,3–0,78, Re 6,5 millioner, AGARD AR-138) og høyløftprofilen 30P30N med tre elementer (M 0,17, Re 1,71 millioner, JAXA/APC-IV-betingelsene).')}</p>
      <h3>${t('How the browser shows it', 'Hvordan nettleseren viser det')}</h3>
      <p>${t('Velocity, pressure, turbulence and vorticity are sampled from each mesh onto two fixed grids (a fine one around the aerofoil and a coarse one for the far field) by exact linear interpolation inside the mesh elements, stored with 12-bit precision in lossless images, and decoded on the GPU. Surface pressure, skin friction, boundary-layer profiles and forces come straight from the solver output. Between computed angles of attack and Mach numbers the program blends neighbouring solutions linearly and labels the view “Interpolated”, with the weights. Negative angles on the symmetric NACA 0012 are exact mirror images.', 'Hastighet, trykk, turbulens og virvling er samplet fra hvert beregningsnett over på to faste gitter (et fint rundt profilet og et grovt for fjernfeltet) med eksakt lineær interpolasjon inne i nettelementene, lagret med 12-bits presisjon i tapsfrie bilder og dekodet på grafikkortet. Overflatetrykk, friksjon, grensesjiktprofiler og krefter kommer rett fra løseren. Mellom beregnede angrepsvinkler og machtall blander programmet nabololøsningene lineært og merker visningen «Interpolert», med vektene. Negative vinkler på den symmetriske NACA 0012 er eksakte speilbilder.')}</p>
      <h3>${t('Limitations', 'Begrensninger')}</h3><ul>
      <li>${t('Two-dimensional sections only. The finite-wing view (wingtip vortices, induced drag, ground effect) is a lifting-line model built on the CFD section data and is marked MODEL.', 'Bare todimensjonale profiler. Visningen for endelig vinge (vingetippvirvler, indusert motstand, bakkeeffekt) er en bærelinjemodell bygget på CFD-seksjonsdataene og er merket MODELL.')}</li>
      <li>${t('Fully turbulent: laminar flow and transition are not computed. The boundary-layer view compares the CFD profile with laminar and turbulent flat-plate theory, marked as theory.', 'Fullt turbulent: laminær strømning og omslag er ikke beregnet. Grensesjiktvisningen sammenligner CFD-profilen med laminær og turbulent flatplate-teori, merket som teori.')}</li>
      <li>${t('Steady RANS. Beyond the stall the real flow is unsteady; the steady solver then oscillates, and the program shows the average and marks the solution “unsteady”. CLmax and the post-stall drop from RANS are known to be uncertain (NASA notes this for every turbulence model).', 'Stasjonær RANS. Forbi stall er den virkelige strømmen ustasjonær; den stasjonære løseren svinger da, og programmet viser gjennomsnittet og merker løsningen «ustasjonær». CLmax og løftfallet etter stall fra RANS er kjent for å være usikre (NASA påpeker dette for alle turbulensmodeller).')}</li>
      <li>${t('The 30P30N high-lift case uses the coarse SU2 grid (level 1) and one slat/flap setting; flap angle cannot be changed.', 'Høyløfttilfellet 30P30N bruker det grove SU2-nettet (nivå 1) og én slat/klaff-innstilling; klaffvinkelen kan ikke endres.')}</li>
      <li>${t('Wind-tunnel data carry their own corrections and uncertainty; the RAE 2822 comparison uses the corrected conditions of the SU2 validation case.', 'Vindtunneldata har egne korreksjoner og usikkerhet; RAE 2822-sammenligningen bruker de korrigerte betingelsene i SU2s valideringstilfelle.')}</li>
      <li>${t('Teaching tool. Use it to understand aerodynamics, not for operational decisions or aircraft design.', 'Læringsverktøy. Bruk det til å forstå aerodynamikk, ikke til operative beslutninger eller flykonstruksjon.')}</li></ul>
      <h3>${t('Sources', 'Kilder')}</h3><ul>
      <li>NASA Langley Turbulence Modeling Resource (turbmodels.larc.nasa.gov): NACA 0012 and NACA 4412 validation cases, grids and CFL3D reference results.</li>
      <li>Ladson, C. L. (1988) NASA TM-4074; Gregory, N. &amp; O’Reilly, C. L. (1970) ARC R&amp;M 3726; Abbott, I. H. &amp; von Doenhoff, A. E., Theory of Wing Sections.</li>
      <li>Coles, D. &amp; Wadcock, A. J. (1979), NACA 4412 at maximum lift; Cook, P. H., McDonald, M. A. &amp; Firmin, M. C. P. (1979) AGARD AR-138 (RAE 2822).</li>
      <li>SU2 (su2code.github.io): solver, RAE 2822 test case and the 30P30N verification and validation study.</li></ul>
      <h3>${t('Licences', 'Lisenser')}</h3><ul>
      <li>${t('NASA Turbulence Modeling Resource grids, measurements and CFL3D results: CC0 (public domain).', 'NASA Turbulence Modeling Resource sine nett, målinger og CFL3D-resultater: CC0 (fritt tilgjengelig).')}</li>
      <li>${t('SU2 software and the SU2 RAE 2822 test-case mesh and measured pressures: GNU LGPL 2.1. The solver was only used to compute the data; it is not part of this page.', 'SU2-programvaren og SU2s RAE 2822-nett og målte trykk: GNU LGPL 2.1. Løseren er bare brukt til å beregne dataene; den er ikke en del av denne siden.')}</li>
      <li>${t('The 30P30N grid (JAXA / SU2 V&V) carries no stated licence, so it is used only to compute the solutions and is not redistributed (no mesh view for that case).', '30P30N-nettet (JAXA / SU2 V&V) har ingen oppgitt lisens, så det er bare brukt til å beregne løsningene og deles ikke videre (ingen nettvisning for det tilfellet).')}</li>
      <li>${t('The flow solutions, pictures and program are NORDAP’s own work.', 'Strømningsløsningene, bildene og programmet er NORDAPs eget arbeid.')}</li></ul>`;
  }

  /* ---------------- events ---------------- */
  function bind() {
    $('sGeo').onchange = () => { fillRe(); const def = DATASETS.find(d => d.id === $('sRe').value); selectDataset(def); };
    $('sRe').onchange = () => selectDataset(DATASETS.find(d => d.id === $('sRe').value));
    let pend = 0;
    // while dragging the thumb follows the finger freely (no snapping, and the slider is never written back), so α moves smoothly; on release it snaps to a computed angle if one is very close
    $('rA').addEventListener('input', e => { aDrag = true; const v = Math.round(+e.target.value * 20) / 20; S.alpha = v; $('oA').textContent = v.toFixed(2) + '°'; if (!pend) pend = requestAnimationFrame(() => { pend = 0; setState({}); }); });
    $('rA').addEventListener('change', e => { aDrag = false; S.alpha = snapAlpha(+e.target.value); setState({}); });
    // the same control on the picture: it drives the main slider, so both stay in step
    if ($('rA2')) { const fw = ev => e => { const r = $('rA'); r.value = e.target.value; $('oA2').textContent = (Math.round(+e.target.value * 20) / 20).toFixed(1).replace('.', t('.', ',')) + '°'; r.dispatchEvent(new Event(ev)); };
      $('rA2').addEventListener('input', fw('input')); $('rA2').addEventListener('change', fw('change'));
      ['pointerdown', 'touchstart', 'wheel'].forEach(k => $('aq').addEventListener(k, e => e.stopPropagation(), { passive: true })); }
    $('rM').addEventListener('input', e => { const v = snapMach(+e.target.value); S.M = v; $('oM').textContent = v.toFixed(3); if (!pend) pend = requestAnimationFrame(() => { pend = 0; setState({ M: v }); }); });
    $('sQty').onchange = e => { S.qty = e.target.value; S.cmap = null; if (S.auto) autoRange(); else { S.auto = true; autoRange(); } renderLegend(); if (S.node === 'results') renderProp(); dirty(); };
    $('segFrame').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.frame = b.dataset.v; $('segFrame').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); streams = null; fit(); };
    $('togs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.t; S.show[k] = S.show[k] ? 0 : 1; if (k === 'mesh' && S.show.mesh) ensureMesh(W.list[0].s.sw); if (k === 'part') parts = null; renderToggles(); dirty(); };
    $('tree').onclick = e => { const b = e.target.closest('button'); if (b) setNode(b.dataset.n); };
    $('dtabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.dock = S.dock === b.dataset.k ? '' : b.dataset.k; renderDock(); };
    $('bFit').onclick = () => fit(); $('bZoomLE').onclick = () => fit('le'); $('bZoomTE').onclick = () => fit('te');
    $('bFull').onclick = () => { const a = $('app'); if (document.fullscreenElement) document.exitFullscreen(); else if (a.requestFullscreen) a.requestFullscreen(); };
    document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
    // zoom out no further than about twice the fitted view, and keep the section in sight (owner, Dec 2026)
    const maxS = () => (S.fitS || 0.003) * 2.2;
    const clampView = () => { const [w, h] = vpSize(), hw = w * S.view.s / 2, hh = h * S.view.s / 2, mx = Math.max(.4, 1.6 - hw), my = Math.max(.3, 1.0 - hh);
      S.view.cx = Math.max(.5 - mx - .3, Math.min(.5 + mx + .3, S.view.cx)); S.view.cy = Math.max(-my, Math.min(my, S.view.cy)); };
    // viewport navigation: drag to pan, wheel/pinch to zoom, hover/tap to probe
    const vp = $('vp'), ptr = new Map(); let pinch = null, moved = false;
    vp.addEventListener('pointerdown', e => { vp.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = false; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: S.view.s }; } });
    vp.addEventListener('pointermove', e => {
      const r = vp.getBoundingClientRect();
      if (!ptr.has(e.pointerId)) { if (e.pointerType === 'mouse') probeAt(e.clientX - r.left, e.clientY - r.top); return; }
      const p = ptr.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 2 && pinch) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); S.view.s = Math.max(2e-5, Math.min(maxS(), pinch.s * pinch.d / d)); clampView(); streams = null; dirty(); return; }
      if (S.node === 'wing') return;
      S.view.cx -= dx * S.view.s; S.view.cy += dy * S.view.s; clampView(); streams = null; $('probe').hidden = true; dirty();
    });
    const up = e => { const r = vp.getBoundingClientRect(); if (ptr.size === 1 && !moved && S.node !== 'wing') probeAt(e.clientX - r.left, e.clientY - r.top, true); ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; };
    vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); pinch = null; });
    vp.addEventListener('pointerleave', () => { if (!ptr.size) $('probe').hidden = true; });
    vp.addEventListener('wheel', e => {
      if (S.node === 'wing') return; e.preventDefault();
      const r = vp.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, before = s2w(px, py);
      S.view.s = Math.max(2e-5, Math.min(maxS(), S.view.s * Math.exp(e.deltaY * 0.0015)));
      const after = s2w(px, py); S.view.cx += before[0] - after[0]; S.view.cy += before[1] - after[1]; clampView(); streams = null; dirty();
    }, { passive: false });
    vp.addEventListener('dblclick', () => fit());
    window.addEventListener('resize', () => { resize(); dockDirty(); });
    if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(vp);
    document.addEventListener('keydown', e => {
      if (e.target.closest('input,select,textarea')) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const ds = S.ds, g = ds.groups[C.bracket(ds.machs, S.M)[0]]; const list = (ds.sym ? [...g.alphas.map(a => -a), ...g.alphas] : g.alphas).sort((a, b) => a - b); const i = list.findIndex(a => a > S.alpha + 1e-6); const j = list.findIndex(a => a >= S.alpha - 1e-6); const next = e.key === 'ArrowUp' ? list[i] : list[(j < 0 ? list.length : j) - 1]; if (next != null) { e.preventDefault(); setState({ alpha: next }); } }
    });
  }


  /* ---------------- quiz (081) ---------------- */
  function quiz() {
    if (!window.LAB || !LAB.quiz || !$('qbox')) return;
    const Q = [
      { q: { en: 'Where does most of the lift of a wing section at a moderate angle of attack come from?', no: 'Hvor kommer mesteparten av løftet på en vingeprofil ved moderat angrepsvinkel fra?' }, a: [{ en: 'Suction (negative Cp) on the forward part of the upper surface', no: 'Sug (negativ Cp) på fremre del av oversiden' }, { en: 'Overpressure on the whole lower surface', no: 'Overtrykk på hele undersiden' }, { en: 'The pressure at the trailing edge', no: 'Trykket ved bakkanten' }, { en: 'Air deflected by the lower surface only', no: 'Luft som bare avbøyes av undersiden' }], c: 0, e: { en: 'The Cp plot shows the largest area between the curves near the leading edge on the upper side: that suction peak carries most of the lift.', no: 'Cp-plottet viser størst areal mellom kurvene nær forkanten på oversiden: den sugtoppen bærer mesteparten av løftet.' } },
      { q: { en: 'What is the value of Cp at the stagnation point in low-speed flow?', no: 'Hva er Cp i stagnasjonspunktet ved lav fart?' }, a: [{ en: '+1', no: '+1' }, { en: '0', no: '0' }, { en: '−1', no: '−1' }, { en: 'It depends on the angle of attack', no: 'Det avhenger av angrepsvinkelen' }], c: 0, e: { en: 'At the stagnation point the air is brought to rest and the full dynamic pressure is recovered: p − p∞ = q∞, so Cp = 1 (slightly above 1 when compressibility matters).', no: 'I stagnasjonspunktet stopper luften, og hele dynamisk trykk tas igjen: p − p∞ = q∞, så Cp = 1 (litt over 1 når kompressibilitet betyr noe).' } },
      { q: { en: 'Why does the wing stall at the critical angle of attack?', no: 'Hvorfor staller vingen ved kritisk angrepsvinkel?' }, a: [{ en: 'The boundary layer can no longer overcome the pressure rise on the upper surface and separates', no: 'Grensesjiktet klarer ikke lenger trykkøkningen på oversiden og løsner' }, { en: 'The air speed over the wing falls below the stall speed', no: 'Luftfarten over vingen faller under stallfarten' }, { en: 'The engine can no longer produce enough thrust', no: 'Motoren kan ikke lenger gi nok skyvekraft' }, { en: 'The air becomes too dense to flow round the leading edge', no: 'Luften blir for tett til å strømme rundt forkanten' }], c: 0, e: { en: 'In the CFD the skin friction on the upper surface turns negative from the trailing edge forward as α rises: the flow has separated and the lift curve rolls over.', no: 'I CFD-en blir friksjonen på oversiden negativ fra bakkanten og fremover når α øker: strømmen har løsnet, og løftekurven bøyer av.' } },
      { q: { en: 'Raising the Reynolds number (same section, same α) generally…', no: 'Å øke reynoldstallet (samme profil, samme α) gir vanligvis …' }, a: [{ en: 'raises CLmax and lowers the drag coefficient', no: 'høyere CLmax og lavere motstandskoeffisient' }, { en: 'lowers CLmax', no: 'lavere CLmax' }, { en: 'has no effect at all', no: 'ingen effekt i det hele tatt' }, { en: 'makes the boundary layer relatively thicker', no: 'et relativt tykkere grensesjikt' }], c: 0, e: { en: 'Compare the NACA 0012 at Re 2, 6 and 9 million in Polars: the relatively thinner boundary layer stays attached to a higher angle.', no: 'Sammenlign NACA 0012 ved Re 2, 6 og 9 millioner under Polarer: det relativt tynnere grensesjiktet holder seg tilliggende til høyere vinkel.' } },
      { q: { en: 'What is the critical Mach number?', no: 'Hva er kritisk machtall?' }, a: [{ en: 'The free-stream Mach number at which the local flow somewhere first reaches M 1', no: 'Friststrøm-machtallet der den lokale strømmen et sted først når M 1' }, { en: 'MMO', no: 'MMO' }, { en: 'The Mach number at which the whole flow is supersonic', no: 'Machtallet der hele strømmen er overlyd' }, { en: 'Mach 1', no: 'Mach 1' }], c: 0, e: { en: 'On the RAE 2822 the white sonic line appears on the upper surface well below M∞ 1, where Cp first falls below Cp*.', no: 'På RAE 2822 dukker den hvite lydlinjen opp på oversiden godt under M∞ 1, der Cp først faller under Cp*.' } },
      { q: { en: 'What causes the steep drag rise above the drag-divergence Mach number?', no: 'Hva gir den bratte motstandsøkningen over motstandsdivergens-machtallet?' }, a: [{ en: 'A shock wave on the wing: total-pressure loss (wave drag) and shock-induced separation', no: 'Et sjokk på vingen: totaltrykktap (bølgemotstand) og sjokkindusert avløsning' }, { en: 'Higher skin friction because the air is faster', no: 'Høyere friksjon fordi luften går fortere' }, { en: 'More induced drag', no: 'Mer indusert motstand' }, { en: 'Icing at high altitude', no: 'Ising i stor høyde' }], c: 0, e: { en: 'The total-pressure-loss view shows the loss behind the shock; CD against Mach in Polars shows the rise.', no: 'Visningen for totaltrykktap viser tapet bak sjokket; CD mot Mach under Polarer viser økningen.' } },
      { q: { en: 'How does a leading-edge slat increase CLmax?', no: 'Hvordan øker en slat CLmax?' }, a: [{ en: 'It lets high-energy air through the slot onto the main element and delays leading-edge separation', no: 'Den slipper energirik luft gjennom spalten inn på hovedelementet og utsetter avløsning ved forkanten' }, { en: 'It increases the wing area only', no: 'Den øker bare vingearealet' }, { en: 'It reduces the angle of attack of the wing', no: 'Den reduserer vingens angrepsvinkel' }, { en: 'It makes the boundary layer laminar', no: 'Den gjør grensesjiktet laminært' }], c: 0, e: { en: 'In the 30P30N case the velocity field shows the fast jet through the slat gap feeding the main element’s boundary layer.', no: 'I 30P30N-tilfellet viser hastighetsfeltet den raske strålen gjennom slatspalten som mater hovedelementets grensesjikt.' } },
      { q: { en: 'Induced drag is largest when the aircraft is…', no: 'Indusert motstand er størst når flyet er …' }, a: [{ en: 'slow and heavy (high CL)', no: 'sakte og tungt (høy CL)' }, { en: 'fast and light', no: 'raskt og lett' }, { en: 'at high altitude only', no: 'bare i stor høyde' }, { en: 'in a descent', no: 'i nedstigning' }], c: 0, e: { en: 'CDi = CL²/(π·AR·e): it grows with the square of CL, so it dominates at low speed – take-off, approach and holding.', no: 'CDi = CL²/(π·AR·e): den øker med kvadratet av CL, så den dominerer ved lav fart – avgang, innflyging og venting.' } },
      { q: { en: 'In ground effect, at the same angle of attack…', no: 'I bakkeeffekt, ved samme angrepsvinkel …' }, a: [{ en: 'induced drag falls and lift rises slightly', no: 'avtar indusert motstand og løftet øker litt' }, { en: 'induced drag rises', no: 'øker indusert motstand' }, { en: 'the stall speed rises sharply', no: 'øker stallfarten kraftig' }, { en: 'nothing changes below one wingspan', no: 'endres ingenting under ett vingespenn' }], c: 0, e: { en: 'The ground limits the downwash of the trailing vortices. The lifting-line model shows CDi falling to about half at h/b 0.1.', no: 'Bakken begrenser nedvasken fra de bakre virvlene. Bærelinjemodellen viser CDi som faller til omtrent halvparten ved h/b 0,1.' } },
      { q: { en: 'Compared with the NACA 0012, the cambered NACA 4412 at α = 0°…', no: 'Sammenlignet med NACA 0012 gir den krummede NACA 4412 ved α = 0° …' }, a: [{ en: 'produces positive lift and a nose-down pitching moment', no: 'positivt løft og et nesetungt stampemoment' }, { en: 'produces no lift', no: 'ikke noe løft' }, { en: 'produces negative lift', no: 'negativt løft' }, { en: 'has no pitching moment', no: 'ikke noe stampemoment' }], c: 0, e: { en: 'Camber shifts the zero-lift angle negative (about −4° for the 4412) and gives a nose-down moment about the quarter chord.', no: 'Krumning flytter nulløftvinkelen til negativ (omtrent −4° for 4412) og gir et nesetungt moment om kvartkorden.' } },
      { q: { en: 'In this program, what does the label “Interpolated” mean?', no: 'Hva betyr merket «Interpolert» i dette programmet?' }, a: [{ en: 'The view is a linear blend of the nearest converged CFD solutions, with the weights shown', no: 'Visningen er en lineær blanding av de nærmeste konvergerte CFD-løsningene, med vektene vist' }, { en: 'A new CFD solution was computed in the browser', no: 'En ny CFD-løsning ble beregnet i nettleseren' }, { en: 'The picture is an artist’s impression', no: 'Bildet er en tegners tolkning' }, { en: 'The solution did not converge', no: 'Løsningen konvergerte ikke' }], c: 0, e: { en: 'Only the computed angles and Mach numbers are full CFD solutions; between them the program blends neighbours and says so.', no: 'Bare de beregnede vinklene og machtallene er fulle CFD-løsninger; mellom dem blander programmet naboene og sier det.' } }
    ];
    LAB.quiz($('qbox'), 'cfd', () => LAB.shuffle(Q.slice()), 8);
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    try { INDEX = await getJSON(BASE + 'index.json?v=' + Date.now().toString().slice(0, -5)); } catch (e) { $('prov').textContent = t('The CFD data could not be loaded.', 'CFD-dataene kunne ikke lastes.'); return; }
    try { EXP = await getJSON(BASE + 'exp.json?v=' + (INDEX.v || 1)); } catch (e) { EXP = {}; }
    initGL(); fillQty(); renderTree(); renderToggles(); bind(); renderAbout();
    const first = DATASETS.find(d => INDEX.sweeps.includes(d.sweeps[0]));
    fillGeo();
    const q = new URLSearchParams(location.search);
    const want = DATASETS.find(d => d.id === q.get('case')) || first;
    await selectDataset(want);
    if (q.get('a')) setState({ alpha: +q.get('a') }); if (q.get('m')) setState({ M: +q.get('m') });
    if (q.get('q') && QK[q.get('q')]) { S.qty = q.get('q'); $('sQty').value = S.qty; autoRange(); }
    if (q.get('node')) setNode(q.get('node')); else setNode('results');
    resize(); quiz();
    if (window.KCS && $('kcGrid')) {
      const keys = KCKEYS;
      const pic = k => () => `<svg viewBox="0 0 200 64" aria-hidden="true"><image href="img/cfd/kc-${k}.webp?v=3" width="200" height="64" preserveAspectRatio="xMidYMid slice"/></svg>`;
      const avail = c => { const m = c.go.toString().match(/preset\('([^']+)'/); const d = m && DATASETS.find(x => x.id === m[1]); return !d || INDEX.sweeps.includes(d.sweeps[0]); };
      const card = (c, k, ill) => ({ k, ill, t: { en: c.en, no: c.no }, d: { en: c.why[0], no: c.why[1] }, dd: { en: 'On the flight deck: ' + c.op[0], no: 'I cockpit: ' + c.op[1] }, click: () => Promise.resolve(c.go()).then(() => { const HL = { 'b-ld': 'ld', 'b-eq': 'eq', aoa: 'clpt' }; const h = c.hl || HL[k] || k; if (['pressure', 'stall', 'bl', 'lamturb', 're', 'camber', 'mach', 'shock', 'highlift', 'ld', 'eq', 'clpt', 'stag', 'suction', 'sepp', 'wake'].includes(h)) { S.show.hl = h; if (k === 'stall' || k === 'aoa') S.show.geo = 1; } if (k === 'b-att') S.show.att = 1; dirty(); }), to: '#app' });
      window.__kcShow = (c, k) => card(c, k, null).click();
      KCS.render($('kcGrid'), [
        { grp: { en: 'The basics', no: 'Det grunnleggende' }, sub: { en: 'the words every later idea uses', no: 'ordene alt det andre bygger på' } },
        ...BASICS.filter(avail).map(c => card(c, c.k, () => basicPic(c.k))),
        { grp: { en: 'In the wind tunnel', no: 'I vindtunnelen' }, sub: { en: 'what the flow does, shown with real CFD', no: 'hva strømmen gjør, vist med ekte CFD' } },
        ...KC.map((c, i) => [c, i]).filter(([c]) => avail(c)).map(([c, i]) => card(c, keys[i], (INDEX.kcimg || []).includes(keys[i]) ? pic(keys[i]) : null))]);
      window.__kcAvail = avail;
    }
    if (window.LAB && LAB.onLang) LAB.onLang(() => { fillQty(); fillGeo(); renderTree(); renderToggles(); renderProp(); renderTexts(); renderDock(); renderAbout(); dirty(); });
    window.__cfd = { S, get W() { return W; }, get COEF() { return COEF; }, get F() { return F; }, sample: (x, y) => sample && sample(x, y, ['u', 'v', 'cp', 'tu'], [0, 0, 0, 0]), setState, preset, KC, selectDataset, DATASETS, setNode, get fieldReady() { return fieldReady; } };
  }
    if (window.LAB && LAB.tx) LAB.tx({
    h1: 'CFD-vindtunnel', mH: 'CFD-vindtunnel',
    lede: 'Ekte strømningsløsninger, ikke animasjoner: hvert felt er en konvergert Reynolds-midlet Navier–Stokes-beregning (SU2, SST-turbulensmodell) på NASAs og SU2s valideringsnett, kontrollert mot vindtunneldata. Endre profil, angrepsvinkel, reynoldstall og machtall og se trykk, hastighet, grensesjiktet, stall og sjokkbølger.',
    kcH: 'Nøkkelbegreper', kcL: 'EASA 081 Flygningens prinsipper, det grunnleggende først. Hvert kort setter opp CFD-en slik at du ser det i en ekte strømningsløsning.',
    fGeo: 'Geometri', fRe: 'Reynoldstall', fA: 'Angrepsvinkel α', fM: 'Machtall', fWind: 'Vindakser', fBody: 'Kroppsakser',
    qzH: 'Test deg selv', abH: 'Metode og begrensninger',
    foot: 'Læringsverktøy bygget på forhåndsberegnet CFD. Todimensjonale profiler, stasjonær og fullt turbulent RANS; visningen for endelig vinge er en bærelinjemodell. Ikke for operative beslutninger eller konstruksjon.'
  });
  if (window.LAB && LAB.start) { try { LAB.start('tunnel'); } catch (e) { console.error(e); } }
  boot();
})();
