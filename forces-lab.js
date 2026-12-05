/* NORDAP — Forces in flight. Same shell as the storm lab: controls on the left, one large picture on the right with
   labels on leader lines, the readout chip in its corner, "What you are seeing" under it, then Try it, Key points and the quiz.
   Five views, each a small story told by one steady-flight model of an A320-class jet (teaching numbers, not AFM data):
   the four forces · drag and speed stability · Vx and Vy over a mountain ridge · gliding to the runway · turning in a valley. */
(function () {
  'use strict';
  const el = id => document.getElementById(id);
  const t2 = (en, no) => ({ en, no });
  const L = o => (o && typeof o === 'object' && 'en' in o) ? ((window.LAB && LAB.lang === 'no') ? o.no : o.en) : o;
  const nf = (v, d = 0) => { const s = d < 0 ? (Math.round(v / 10 ** -d) * 10 ** -d).toFixed(0) : (Math.round(v * 10 ** d) / 10 ** d).toFixed(d); const r = (window.LAB && LAB.lang === 'no') ? s.replace('.', ',') : s; return r.replace(/^-/, '−').replace(/\B(?=(\d{3})+(?!\d))/g, (window.LAB && LAB.lang === 'no') ? ' ' : ','); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, G = 9.80665, KT = 0.514444, FT = 0.3048, NM = 1852, FPM = 196.85;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ================= the aircraft ================= */
  const AC = { S: 122.6, T0: 95e3, n: 2, CLa: 0.094 };
  const CFG = { clean: { cd0: 0.024, k: 0.043, clmax: 1.45, a0: -1.5 }, conf2: { cd0: 0.048, k: 0.046, clmax: 2.1, a0: -6.5 }, full: { cd0: 0.095, k: 0.049, clmax: 2.65, a0: -10.5 } };
  function isa(hft) { const h = hft * FT, T = h < 11000 ? 288.15 - 0.0065 * h : 216.65; const p = h < 11000 ? 101325 * Math.pow(T / 288.15, 5.25588) : 22632.1 * Math.exp(-(h - 11000) / 6341.6); return { T, p, rho: p / (287.05 * T), a: Math.sqrt(401.87 * T) }; }
  const tmax = (A, M) => AC.n * AC.T0 * Math.pow(A.rho / 1.225, 0.8) * (1 - 0.42 * M);
  /* steady flight at a given indicated speed: thrust (lev % of max climb, or thr in N, or level) sets the flight path */
  function solve(o) {
    const c = CFG[o.cfg || 'clean'], A = isa(o.alt), W = o.m * 1000 * G, V = o.ias * KT * Math.sqrt(1.225 / A.rho), M = V / A.a, q = 0.5 * A.rho * V * V;
    const n = 1 / Math.cos((o.bank || 0) * D2R), Tav = tmax(A, M); let T = o.thr != null ? o.thr : Tav * (o.lev == null ? 100 : o.lev) / 100, g = 0, CL = 0, D = 0;
    for (let i = 0; i < 6; i++) { CL = n * W * Math.cos(g) / (q * AC.S); D = q * AC.S * (c.cd0 + c.k * CL * CL + (M > .74 ? 14 * (M - .74) ** 3 : 0)); if (o.level) { T = D; g = 0; continue; } g = Math.asin(clamp((T - D) / W, -.6, .6)); }
    const vs = Math.sqrt(2 * W / (1.225 * AC.S * c.clmax)) / KT, al = CL / AC.CLa + c.a0;
    return { W, V, M, T, Tav, D, L: CL * q * AC.S, CL, n, g, gd: g * R2D, al, th: g * R2D + al, roc: V * Math.sin(g) * FPM, ld: CL * q * AC.S / D, vs, vsn: vs * Math.sqrt(n), stall: CL > c.clmax, tas: V / KT, gs: V * Math.cos(g) };
  }
  const vmdOf = (m, cfg) => { const c = CFG[cfg || 'clean']; return Math.sqrt(2 * m * 1000 * G / (1.225 * AC.S * Math.sqrt(c.cd0 / c.k))) / KT; };
  function vxvy(o) { let vx = 0, vy = 0, gx = -9, ry = -9e9; const vs = solve(Object.assign({}, o, { ias: 200 })).vs; for (let v = Math.ceil(vs * 1.15); v <= 340; v++) { const r = solve(Object.assign({}, o, { ias: v, lev: 100 })); if (r.g > gx) { gx = r.g; vx = v; } if (r.roc > ry) { ry = r.roc; vy = v; } } return { vx, vy }; }

  /* ================= state ================= */
  const S = { view: 'forces', play: true, m: 64, cfg: 'clean',
    f: { alt: 8000, ias: 250, lev: 0, ph: 'level', mag: 1, ang: 1 },
    d: { ias: 250, gust: -1, va: 250, vb: 140, gt: 0 },
    x: { mode: 'ridge', dR: 4, alt: 0, you: 230, t: 0 },
    g: { h: 10000, dist: 0, wind: 0, you: 0, t: 0 },
    t: { ias: 250, bank: 30, width: 3, alt: 5000, t: 0 },
    hl: '', hlT: 0 };
  const VIEWS = [['forces', t2('The four forces', 'De fire kreftene')], ['drag', t2('Drag and speed', 'Motstand og fart')], ['vxvy', t2('Vx and Vy', 'Vx og Vy')], ['glide', t2('Glide', 'Glid')], ['turn', t2('The turn', 'Svingen')]];

  /* ================= canvas + labels ================= */
  const cv = el('flCv'), labBox = el('flLabels');
  let g, W = 0, H = 0, dpr = 1;
  function resize() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const LBL = new Map(); let FR = [];
  /* a label at (lx,ly) (its left edge, vertical middle) joined to the point (ax,ay); cls colours its edge */
  const lab = (k, ax, ay, lx, ly, html, cls) => FR.push({ k, ax, ay, lx, ly, html, cls: cls || '' });
  function flushLabels() {
    let svg = labBox.querySelector('svg'); if (!svg) { labBox.innerHTML = '<svg aria-hidden="true"></svg>'; svg = labBox.querySelector('svg'); }
    const seen = new Set(); let lines = '';
    FR.forEach(f => { seen.add(f.k); let e = LBL.get(f.k); if (!e) { e = document.createElement('span'); labBox.appendChild(e); LBL.set(f.k, e); }
      const cls = 'lbl ' + f.cls + (S.hl && f.k.split(':')[0] === S.hl ? ' hl' : ''); if (e.className !== cls) e.className = cls; if (e._h !== f.html) { e.innerHTML = f.html; e._h = f.html; }
      const w = e.offsetWidth, h = e.offsetHeight, x0 = clamp(f.lx, 4, W - w - 4), y0 = clamp(f.ly - h / 2, 4, H - h - 4);
      e.style.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`;
      if (f.ax != null) { const bx = clamp(f.ax, x0, x0 + w), by = clamp(f.ay, y0, y0 + h); if (Math.hypot(bx - f.ax, by - f.ay) > 6) lines += `<line x1="${f.ax.toFixed(1)}" y1="${f.ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/><circle cx="${f.ax.toFixed(1)}" cy="${f.ay.toFixed(1)}" r="2.6"/>`; } });
    LBL.forEach((e, k) => { if (!seen.has(k)) { e.remove(); LBL.delete(k); } });
    svg.innerHTML = lines; FR = [];
  }

  /* ================= painting: sky, mountains, clouds, aircraft ================= */
  const PAL = { L: '#71CC93', W: '#EEF2F5', T: '#7FB2E5', D: '#EC5A47', amb: '#F0B440', cyan: '#6FD0D8', vio: '#B49CF0' };
  function sky(y0) { const gr = g.createLinearGradient(0, 0, 0, y0); gr.addColorStop(0, '#3E6E9E'); gr.addColorStop(.55, '#7FA6C9'); gr.addColorStop(1, '#D6E2EA'); g.fillStyle = gr; g.fillRect(0, 0, W, y0 + 1);
    const sg = g.createRadialGradient(W * .82, y0 * .25, 0, W * .82, y0 * .25, W * .35); sg.addColorStop(0, 'rgba(255,246,220,.45)'); sg.addColorStop(1, 'rgba(255,246,220,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, y0); }
  const ridgeN = (x, s) => Math.sin(x * .9 + s) * .5 + Math.sin(x * 2.3 + s * 1.7) * .25 + Math.sin(x * 5.1 + s * 2.3) * .12 + Math.sin(x * 11 + s) * .05;
  /* a band of mountains along the horizon; off = scroll (px), amp/base in px, col1/col2 = top/bottom colour */
  function range(base, amp, off, sc, seed, c1, c2, snow) {
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, base - amp * (0.55 + ridgeN((x + off) / sc, seed))); g.lineTo(W, H); g.closePath();
    const gr = g.createLinearGradient(0, base - amp * 1.4, 0, base + 40); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
    if (snow) { g.save(); g.clip(); g.fillStyle = 'rgba(240,245,250,.55)'; g.beginPath(); g.moveTo(0, base - amp * .95); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, base - amp * (0.55 + ridgeN((x + off) / sc, seed)) + amp * .22 + 4 * Math.sin(x * .3)); g.lineTo(W, 0); g.lineTo(0, 0); g.closePath(); g.fill(); g.restore(); }
  }
  function cloud(x, y, s, a) { g.save(); g.globalAlpha = a == null ? 1 : a; [[0, 0, 1], [-.9, .15, .7], [.9, .18, .75], [-.4, -.35, .7], [.45, -.3, .65], [1.6, .3, .45], [-1.6, .32, .45]].forEach(([dx, dy, r]) => { const R = s * r, cx = x + dx * s, cy = y + dy * s, gr = g.createRadialGradient(cx, cy - R * .3, R * .1, cx, cy, R); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.7, 'rgba(240,245,250,.75)'); gr.addColorStop(1, 'rgba(225,233,242,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }); g.restore(); }
  function ground(y0, c1, c2) { const gr = g.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, c1 || '#5E6E66'); gr.addColorStop(1, c2 || '#2F3A36'); g.fillStyle = gr; g.fillRect(0, y0, W, H - y0); }
  /* the airliner from the side, nose right; s = length (px), pitch (rad, nose up +) */
  const BODY = [[.5, 0], [.485, .03], [.44, .056], [.36, .068], [-.28, .068], [-.4, .062], [-.455, .085], [-.5, .215], [-.535, .215], [-.52, .06], [-.505, .02], [-.44, -.03], [-.3, -.058], [.32, -.058], [.43, -.044], [.485, -.02]];
  function plane(cx, cy, s, pitch, o) {
    o = o || {}; g.save(); g.translate(cx, cy); g.rotate(-pitch); g.scale(o.flip ? -1 : 1, 1);
    const P = (a, b) => [a * s, -b * s];
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); BODY.forEach((p, i) => { const q = P(p[0], p[1] - .012); i ? g.lineTo(q[0], q[1] + 3) : g.moveTo(q[0], q[1] + 3); }); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, -.07 * s, 0, .07 * s); gr.addColorStop(0, '#FBFCFD'); gr.addColorStop(.55, '#E4E9EE'); gr.addColorStop(1, '#AEB8C2');
    g.fillStyle = gr; g.strokeStyle = 'rgba(40,52,64,.55)'; g.lineWidth = Math.max(.8, s * .004); g.beginPath(); BODY.forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = o.tail || '#1F5A8F'; g.beginPath(); [[-.4, .062], [-.455, .085], [-.5, .215], [-.535, .215], [-.52, .06]].forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
    g.fillStyle = '#1E2A36'; for (let i = 0; i < 22; i++) { const q = P(.3 - i * .029, .028); g.fillRect(q[0], q[1], s * .011, s * .012); }
    g.beginPath(); const c1 = P(.43, .042); g.moveTo(c1[0], c1[1]); [[.47, .03], [.46, .02], [.41, .035]].forEach(p => { const q = P(p[0], p[1]); g.lineTo(q[0], q[1]); }); g.closePath(); g.fill();
    g.fillStyle = '#8D99A4'; g.beginPath(); [[.12, -.015], [-.14, -.015], [-.22, -.04], [.02, -.04]].forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
    const eg = g.createLinearGradient(0, .05 * s, 0, .11 * s); eg.addColorStop(0, '#C9D1D8'); eg.addColorStop(1, '#7E8A95'); g.fillStyle = eg; g.beginPath(); g.roundRect ? g.roundRect(.03 * s, .052 * s, .17 * s, .058 * s, .025 * s) : g.rect(.03 * s, .052 * s, .17 * s, .058 * s); g.fill(); g.strokeStyle = 'rgba(40,52,64,.5)'; g.stroke();
    g.fillStyle = '#2A3440'; g.fillRect(.188 * s, .057 * s, .012 * s, .048 * s);
    g.fillStyle = '#AEB8C2'; g.beginPath(); [[-.39, -.02], [-.52, -.02], [-.545, -.04], [-.44, -.04]].forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
    if (o.gear) { g.strokeStyle = '#3A4650'; g.lineWidth = s * .008; [[.38, .09], [-.04, .1]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a * s, .05 * s); g.lineTo(a * s, b * s); g.stroke(); g.fillStyle = '#20282F'; g.beginPath(); g.arc(a * s, b * s + s * .012, s * .014, 0, 7); g.fill(); }); }
    g.restore();
  }
  /* the airliner seen from above, nose along ang (rad, screen) */
  function planeTop(cx, cy, s, ang, col) {
    g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = col || '#F4F7FA'; g.strokeStyle = 'rgba(20,28,36,.6)'; g.lineWidth = 1;
    g.beginPath(); [[.5, 0], [.44, .04], [.1, .045], [-.05, .5], [-.14, .5], [-.08, .045], [-.38, .04], [-.48, .19], [-.53, .19], [-.5, .03], [-.52, 0]].forEach((p, i) => i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s));
    [[-.52, 0], [-.5, -.03], [-.53, -.19], [-.48, -.19], [-.38, -.04], [-.08, -.045], [-.14, -.5], [-.05, -.5], [.1, -.045], [.44, -.04]].forEach(p => g.lineTo(p[0] * s, p[1] * s)); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  /* the airliner from behind, bank (rad, right wing down +) */
  function planeRear(cx, cy, s, bank) {
    g.save(); g.translate(cx, cy); g.rotate(bank); g.lineJoin = 'round';
    const out = (f, c) => { g.fillStyle = c || '#E4E9EE'; g.strokeStyle = 'rgba(20,28,36,.75)'; g.lineWidth = 1.4; g.beginPath(); f(); g.fill(); g.stroke(); };
    out(() => { g.rect(-s * .2, -s * .072, s * .4, s * .018); }, '#C9D1D8');
    [-1, 1].forEach(d => out(() => { g.moveTo(0, 0); g.lineTo(d * s * .5, -s * .045); g.lineTo(d * s * .5, -s * .026); g.lineTo(0, s * .06); g.closePath(); }));
    [-1, 1].forEach(d => { out(() => { g.arc(d * s * .19, s * .095, s * .045, 0, 7); }, '#C9D1D8'); g.fillStyle = '#2A3440'; g.beginPath(); g.arc(d * s * .19, s * .095, s * .026, 0, 7); g.fill(); });
    out(() => { g.moveTo(-s * .02, -s * .07); g.lineTo(-s * .009, -s * .3); g.lineTo(s * .009, -s * .3); g.lineTo(s * .02, -s * .07); g.closePath(); }, '#1F5A8F');
    out(() => { g.arc(0, 0, s * .085, 0, 7); }); g.restore();
  }
  function arrow(x0, y0, x1, y1, col, w, k) {
    const on = k && S.hl === k, lw = (w || 3) * (on ? 1.45 : 1), dx = x1 - x0, dy = y1 - y0, m = Math.hypot(dx, dy); if (m < 3) return;
    const ux = dx / m, uy = dy / m, hd = Math.min(12 + lw * 1.6, m * .5);
    if (on) { g.save(); g.globalAlpha = .28 + .22 * Math.sin(performance.now() / 220); g.strokeStyle = col; g.lineWidth = lw * 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); }
    g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(8,12,16,.65)'; g.lineWidth = lw + 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * hd * .7, y1 - uy * hd * .7); g.stroke(); g.strokeStyle = col; g.lineWidth = lw; g.stroke();
    g.fillStyle = col; g.strokeStyle = 'rgba(8,12,16,.65)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * hd - uy * hd * .46, y1 - uy * hd + ux * hd * .46); g.lineTo(x1 - ux * hd + uy * hd * .46, y1 - uy * hd - ux * hd * .46); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  function line(x0, y0, x1, y1, col, w, dash) { g.save(); g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w || 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); }
  function wedge(cx, cy, r, a1, a2, col, k) { let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const on = k && S.hl === k;
    g.save(); g.fillStyle = col; g.globalAlpha = on ? .3 + .15 * Math.sin(performance.now() / 220) : .22; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a1, a1 + d, d < 0); g.closePath(); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(8,12,16,.6)'; g.lineWidth = on ? 6 : 4.5; g.beginPath(); g.arc(cx, cy, r, a1, a1 + d, d < 0); g.stroke(); g.strokeStyle = col; g.lineWidth = on ? 3.2 : 2.2; g.stroke(); g.restore(); const m = a1 + d / 2; return [cx + Math.cos(m) * r, cy + Math.sin(m) * r]; }
  function badge(x, y, txt, ok) { g.save(); g.font = '700 12.5px "Public Sans",system-ui,sans-serif'; const w = g.measureText(txt).width + 16; g.fillStyle = ok ? 'rgba(46,140,84,.92)' : 'rgba(190,52,38,.94)'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 11, w, 22, 11) : g.rect(x - w / 2, y - 11, w, 22); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1); g.restore(); }
  function ttxt(s, x, y, o) { o = o || {}; g.save(); g.font = `${o.w || 600} ${o.size || 11.5}px ${o.mono ? 'ui-monospace,Menlo,monospace' : '"Public Sans",system-ui,sans-serif'}`; g.textAlign = o.al || 'left'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = o.halo || 'rgba(12,16,20,.7)'; g.strokeText(s, x, y); g.fillStyle = o.col || '#EEF2F5'; g.fillText(s, x, y); g.restore(); }
  const narrow = () => W < 600;

  /* ================= view 1: the four forces ================= */
  let scroll = 0, climbY = 0;
  function drawForces(dt) {
    const F = S.f, r = solve({ cfg: S.cfg, m: S.m, alt: F.alt, ias: F.ias, lev: F.lev }); STATE = r;
    // the world moves past at the aircraft's speed; a climb makes it sink
    scroll += r.gs * dt * 0.35; climbY = clamp(climbY + r.roc / 60 * dt * 0.05, -60, 60) * 0.995;
    const hz = H * (narrow() ? .7 : .74) + climbY;
    sky(hz); for (let i = 0; i < 6; i++) { const x = ((i * 260 - scroll * (.15 + (i % 3) * .05)) % (W + 400) + W + 400) % (W + 400) - 200; cloud(x, H * (.16 + (i % 3) * .1) + climbY * .5, 26 + (i % 3) * 10, .9); }
    range(hz, H * .1, scroll * .04, 120, 1.3, '#9DB2C6', '#B8C8D6'); range(hz + 8, H * .07, scroll * .08, 80, 2.1, '#7E94A8', '#8FA3B5'); ground(hz + 6, '#6A7B73', '#3A4741');
    const cx = narrow() ? W * .5 : W * .46, cy = H * (narrow() ? .44 : .45), s = Math.min(W * (narrow() ? .7 : .48), H * 1.05), gam = r.g, th = r.th * D2R;
    const pd = [Math.cos(gam), -Math.sin(gam)];
    // flight path and horizon reference through the CG
    line(cx - pd[0] * W, cy - pd[1] * W, cx + pd[0] * W, cy + pd[1] * W, 'rgba(111,208,216,.85)', 2, [9, 7]);
    if (F.ang) line(0, cy, W, cy, 'rgba(238,242,245,.55)', 1.2, [3, 6]);
    plane(cx, cy, s, th);
    // angles at the CG: γ (horizon → path), α (path → chord), θ (horizon → nose)
    let pα = null, pγ = null, pθ = null;
    if (F.ang) { const ch = [Math.cos(th), -Math.sin(th)]; line(cx, cy, cx + ch[0] * s * .56, cy + ch[1] * s * .56, 'rgba(240,180,64,.9)', 1.6, [4, 4]);
      pα = wedge(cx, cy, s * .52, -gam, -th, PAL.amb, 'alpha'); if (Math.abs(r.gd) > .3) pγ = wedge(cx, cy, s * .38, 0, -gam, PAL.cyan, 'gamma'); if (S.hl === 'theta' || S.hl === 'alpha') pθ = wedge(cx, cy, s * .64, 0, -th, PAL.vio, 'theta'); }
    // the forces, to scale from the CG
    const k = Math.min(H * .34, 220) / r.W, mg = F.mag ? 4 : 1, ln = [-Math.sin(gam), -Math.cos(gam)];
    const Lp = [cx + ln[0] * r.L * k, cy + ln[1] * r.L * k], Wp = [cx, cy + r.W * k], Tp = [cx + pd[0] * r.T * k * mg, cy + pd[1] * r.T * k * mg], Dp = [cx - pd[0] * r.D * k * mg, cy - pd[1] * r.D * k * mg];
    arrow(cx, cy, Lp[0], Lp[1], PAL.L, 4, 'lift'); arrow(cx, cy, Wp[0], Wp[1], PAL.W, 4, 'weight'); arrow(cx, cy, Tp[0], Tp[1], PAL.T, 3.6, 'thrust'); arrow(cx, cy, Dp[0], Dp[1], PAL.D, 3.6, 'drag');
    g.fillStyle = '#fff'; g.strokeStyle = '#1A2129'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); g.stroke();
    // labels out in the sky, on leader lines
    const nw = narrow();
    lab('lift', Lp[0], Lp[1] + 6, Lp[0] + 14, Lp[1] + 4, `<b>${L(t2('Lift', 'Løft'))}</b> ${nf(r.L / 1000)} kN`, 'gr');
    lab('weight', Wp[0], Wp[1] - 6, Wp[0] + 14, Wp[1] - 8, `<b>${L(t2('Weight', 'Vekt'))}</b> ${nf(r.W / 1000)} kN`, '');
    lab('thrust', Tp[0], Tp[1], nw ? W - 150 : cx + s * .52, cy + (nw ? 74 : 92), `<b>${L(t2('Thrust', 'Skyvekraft'))}</b> ${nf(r.T / 1000)} kN`, 'av');
    lab('drag', Dp[0], Dp[1], nw ? 8 : cx - s * .6, cy + (nw ? 74 : 92), `<b>${L(t2('Drag', 'Motstand'))}</b> ${nf(r.D / 1000)} kN`, 'hz');
    lab('gamma', cx + pd[0] * s * .62, cy + pd[1] * s * .62, cx + pd[0] * s * .62 + 18, cy + pd[1] * s * .62 - (nw ? 26 : 30), `${L(t2('Flight path', 'Flygebane'))}${Math.abs(r.gd) > .05 ? ' γ ' + nf(r.gd, 1) + '°' : ''}`, 'tb2');
    if (pα) lab('alpha', pα[0], pα[1], pα[0] + 22, pα[1] - (nw ? 40 : 56), `<b>α ${nf(r.al, 1)}°</b> ${L(t2('angle of attack: chord to flight path', 'angrepsvinkel: korde mot flygebane'))}`, 'tb');
    if (pθ) lab('theta', pθ[0], pθ[1], pθ[0] + 22, pθ[1] - (nw ? 70 : 96), `<b>${L(t2('Pitch', 'Pitch'))} θ ${nf(r.th, 1)}°</b> = γ + α`, 'vi');
    if (pγ && !nw) lab('gamma:a', pγ[0], pγ[1], pγ[0] + 18, pγ[1] + 20, `γ ${nf(r.gd, 1)}°`, 'tb2');
    // the balance, in the corner
    const st = Math.abs(r.gd) < .15 ? t2('Level: L = W, T = D', 'Vannrett: L = W, T = D') : r.g > 0 ? t2('Climbing: L < W, T > D', 'Stiger: L < W, T > D') : t2('Descending: L < W, T < D', 'Synker: L < W, T < D');
    chip([[t2('IAS', 'IAS'), nf(F.ias) + ' kt'], [t2('THRUST', 'SKYVEKRAFT'), nf(F.lev) + ' %'], [t2('FLIGHT PATH γ', 'FLYGEBANE γ'), nf(r.gd, 1) + '°', r.g > .003 ? 'g' : r.g < -.003 ? 'a' : ''], [t2('VERTICAL SPEED', 'VERTIKALFART'), (r.roc > 0 ? '+' : '') + nf(r.roc, -1) + ' ft/min'], [t2('BALANCE', 'BALANSE'), L(st)]]);
    if (S.hl === 'steady') lab('steady', cx, cy, nw ? 10 : cx - s * .62, cy - s * .28, `<b>${L(t2('All four forces balance', 'Alle fire kreftene er i balanse'))}</b><br>${L(t2('no net force: steady speed and a straight path', 'ingen netto kraft: jevn fart og rett bane'))}`, 'tb big');
    if (S.hl === 'lw') lab('lw', Lp[0], Lp[1], nw ? 10 : Lp[0] - s * .5, Lp[1] - 10, `<b>${L(t2('Lift is less than weight', 'Løftet er mindre enn vekten'))}</b><br>L = W·cos γ = ${nf(r.L / 1000)} kN (W ${nf(r.W / 1000)} kN)`, 'gr big');
    if (S.hl === 'tclimb') lab('tclimb', Tp[0], Tp[1], nw ? W - 230 : Tp[0] + 20, Tp[1] - 70, `<b>${L(t2('Thrust carries part of the weight', 'Skyvekraften bærer en del av vekten'))}</b><br>T = D + W·sin γ`, 'av big');
    see(t2(`the aircraft with its four forces drawn to scale from the centre of gravity (thrust and drag ${F.mag ? 'four times longer, they are small' : 'to the same scale'}). The cyan line is the flight path, the dotted line the horizon. More thrust than drag tilts the path up into a climb; less, and it tilts down. The speed is held with pitch.`,
      `flyet med de fire kreftene tegnet i skala fra tyngdepunktet (skyvekraft og motstand ${F.mag ? 'fire ganger lengre, de er små' : 'i samme skala'}). Den cyan linjen er flygebanen, den prikkete horisonten. Mer skyvekraft enn motstand vipper banen opp i stigning; mindre, så vipper den ned. Farten holdes med pitch.`));
    legend([[PAL.L, t2('lift', 'løft')], [PAL.W, t2('weight', 'vekt')], [PAL.T, t2('thrust', 'skyvekraft')], [PAL.D, t2('drag', 'motstand')], [PAL.cyan, t2('flight path', 'flygebane'), 'd'], [PAL.amb, t2('angle of attack', 'angrepsvinkel'), 'a']]);
    return true;
  }

  /* ================= view 2: drag and speed stability ================= */
  /* two aircraft at fixed thrust, one above VMD, one below; "Gust" knocks 10 kt off both and they are left alone */
  function dragAt(v, m, cfg) { const c = CFG[cfg], q = .5 * 1.225 * (v * KT) ** 2, W0 = m * 1000 * G; return { p: q * AC.S * c.cd0, i: c.k * W0 * W0 / (q * AC.S) }; }
  function drawDrag(dt) {
    const D = S.d, m = S.m, cfg = S.cfg, vmd = vmdOf(m, cfg), vs = solve({ cfg, m, alt: 0, ias: 200 }).vs;
    if (D.va < vmd * 1.05) D.va = Math.round(vmd * 1.25); if (D.vb > vmd * .97 || D.vb < vs * 1.05) D.vb = Math.round(Math.max(vs * 1.12, vmd * .82));
    const Ta = (() => { const d = dragAt(D.va, m, cfg); return d.p + d.i; })(), Tb = (() => { const d = dragAt(D.vb, m, cfg); return d.p + d.i; })();
    if (D.gust >= 0) { D.gt += dt; const step = (v0, T) => { let v = v0; const d = dragAt(v, m, cfg); return v + (T - d.p - d.i) / (m * 1000) * dt * 6 / KT; }; D.sa = step(D.sa, Ta); D.sb = clamp(step(D.sb, Tb), vs * .9, 400); if (D.gt > 14) { D.gust = -1; } }
    const va = D.gust >= 0 ? D.sa : D.va, vb = D.gust >= 0 ? D.sb : D.vb;
    // top: two aircraft in the sky with their speed tapes
    const top = narrow() ? H * .44 : H * .46; sky(top); cloud(W * .2 - (performance.now() / 60 % (W + 200)) + W, top * .3, 22, .8); cloud(W * .7 - (performance.now() / 90 % (W + 200)) + W * .5, top * .22, 18, .7); range(top, top * .18, 0, 110, 3.1, '#9DB2C6', '#B8C8D6');
    const col = (i, v, v0, name, cls) => { const x0 = i ? W * .5 : 0, cx = x0 + W * .25, cy = top * .55, s = Math.min(W * .3, top * 1.25);
      plane(cx - s * .05, cy, s, (CFG[cfg].a0 + (m * 1000 * G / (.5 * 1.225 * (v * KT) ** 2 * AC.S)) / AC.CLa) * D2R * .6);
      // speed tape
      const tx = x0 + W * .46, th = top * .78, ty = top * .1, sc = th / 80, tv = y => ty + th / 2 - (y - v) * sc; g.save(); g.fillStyle = 'rgba(12,16,20,.72)'; g.fillRect(tx - 34, ty, 40, th); g.beginPath(); g.rect(tx - 34, ty, 40, th); g.clip();
      for (let k = Math.floor((v - 40) / 10) * 10; k <= v + 40; k += 10) { const y = tv(k); g.strokeStyle = '#C9D2DA'; g.lineWidth = 1; g.beginPath(); g.moveTo(tx - 6, y); g.lineTo(tx + 6, y); g.stroke(); if (k % 20 === 0) ttxt(nf(k), tx - 10, y, { al: 'right', size: 10, mono: true, halo: 'transparent' }); }
      g.fillStyle = 'rgba(113,204,147,.8)'; g.fillRect(tx + 2, tv(v0) - 2, 4, 4); g.restore();
      g.fillStyle = '#0E151C'; g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.fillRect(tx - 40, ty + th / 2 - 11, 50, 22); g.strokeRect(tx - 40, ty + th / 2 - 11, 50, 22); ttxt(nf(v), tx - 15, ty + th / 2, { al: 'center', size: 12.5, mono: true, w: 700 });
      const dv = v - v0; lab('ac' + i, cx, cy + s * .02, x0 + 12, top * .9, `<b>${L(name)}</b> · ${L(t2('trimmed at', 'trimmet på'))} ${nf(v0)} kt${D.gust >= 0 ? ' · <b>' + (dv >= 0 ? '+' : '−') + nf(Math.abs(dv), 0) + ' kt</b>' : ''}`, cls); };
    col(0, va, D.va, t2('Front side', 'Forsiden'), 'gr'); col(1, vb, D.vb, t2('Back side', 'Baksiden'), 'hz'); line(W * .5, 0, W * .5, top, 'rgba(255,255,255,.25)', 1);
    // bottom: the drag curve with both aircraft on it
    const nw = narrow(), cr = [nw ? 40 : 64, top + 30, W - (nw ? 54 : 90), H - top - (nw ? 56 : 62)], v0 = Math.floor(vs * .95), v1 = 340;
    g.fillStyle = '#121A22'; g.fillRect(0, top, W, H - top);
    const dP = v => dragAt(v, m, cfg).p / 1000, dI = v => dragAt(v, m, cfg).i / 1000, dT = v => dP(v) + dI(v), ymax = Math.max(dT(v0), dT(v1)) * 1.15;
    const X = v => cr[0] + (v - v0) / (v1 - v0) * cr[2], Y = y => cr[1] + cr[3] - y / ymax * cr[3];
    g.fillStyle = 'rgba(236,90,71,.1)'; g.fillRect(X(v0), cr[1], X(vmd) - X(v0), cr[3]);
    g.strokeStyle = 'rgba(200,215,225,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cr[0], cr[1]); g.lineTo(cr[0], cr[1] + cr[3]); g.lineTo(cr[0] + cr[2], cr[1] + cr[3]); g.stroke();
    for (let v = Math.ceil(v0 / 50) * 50; v <= v1; v += 50) ttxt(nf(v), X(v), cr[1] + cr[3] + 12, { al: 'center', size: 10, mono: true, col: '#8E99A4', halo: 'transparent' });
    ttxt(L(t2('indicated airspeed (kt)', 'indikert fart (kt)')), cr[0] + cr[2], cr[1] + cr[3] + 28, { al: 'right', size: 10.5, col: '#8E99A4', halo: 'transparent' });
    ttxt(L(t2('drag', 'motstand')), cr[0], cr[1] - 12, { size: 10.5, col: '#8E99A4', halo: 'transparent' });
    const cur = (f, c, w, dash) => { g.save(); g.setLineDash(dash || []); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 100; i++) { const v = v0 + (v1 - v0) * i / 100; i ? g.lineTo(X(v), Y(f(v))) : g.moveTo(X(v), Y(f(v))); } g.stroke(); g.restore(); };
    cur(dP, PAL.T, S.hl === 'parasite' ? 3.4 : 2, [6, 4]); cur(dI, PAL.vio, S.hl === 'induced' ? 3.4 : 2, [6, 4]); cur(dT, '#fff', 3);
    line(X(vmd), cr[1], X(vmd), cr[1] + cr[3], PAL.amb, S.hl === 'vmd' ? 2.6 : 1.4, [4, 4]);
    const dot = (v, c) => { g.fillStyle = c; g.strokeStyle = '#0E151C'; g.lineWidth = 2; g.beginPath(); g.arc(X(v), Y(dT(v)), 7, 0, 7); g.fill(); g.stroke(); };
    dot(va, PAL.L); dot(vb, PAL.D);
    lab('parasite', X(v1 - 25), Y(dP(v1 - 25)), X(v1 - 25) - 120, Y(dP(v1 - 25)) + 22, L(t2('parasite drag ∝ V²', 'parasittmotstand ∝ V²')), 'av');
    lab('induced', X(v0 + 18), Y(dI(v0 + 18)), X(v0 + 18) + 24, Y(dI(v0 + 18)) + 26, L(t2('induced drag ∝ 1/V²', 'indusert motstand ∝ 1/V²')), 'vi');
    lab('vmd', X(vmd), Y(dT(vmd)), X(vmd) + 12, Y(dT(vmd)) - 38, `<b>VMD ${nf(vmd)} kt</b> ${L(t2('least drag', 'minst motstand'))}`, 'tb');
    if (!nw) lab('backside', X((v0 + vmd) / 2), cr[1] + 10, X(v0) + 6, cr[1] + 10, L(t2('back side: speed unstable', 'baksiden: ustabil fart')), 'hz');
    if (S.hl === 'speedstab' || S.hl === 'speedstab2') lab('speedstab', X(vb), Y(dT(vb)), X(vb) + 40, Y(dT(vb)) - 60, `<b>${L(t2('Slower here means MORE drag', 'Saktere her betyr MER motstand'))}</b><br>${L(t2('so the speed keeps falling unless you add thrust', 'så farten fortsetter å falle uten mer skyvekraft'))}`, 'hz big');
    chip([[t2('MASS', 'MASSE'), nf(m, 1) + ' t'], [t2('CONFIG', 'KONFIG'), L(CFGN[cfg])], ['VMD', nf(vmd) + ' kt'], [t2('FRONT SIDE', 'FORSIDEN'), nf(va) + ' kt', 'g'], [t2('BACK SIDE', 'BAKSIDEN'), nf(vb) + ' kt', vb < D.vb - 3 ? 'r' : '']]);
    see(t2('two aircraft with fixed thrust, one faster than VMD (left), one slower (right); the drag curve under them. Press Gust: both lose 10 kt. On the front side the lower speed means less drag, so the thrust brings the speed back. On the back side it means more drag, and the speed keeps falling.',
      'to fly med fast skyvekraft, ett raskere enn VMD (venstre), ett saktere (høyre); motstandskurven under dem. Trykk Vindkast: begge mister 10 kt. På forsiden betyr lavere fart mindre motstand, så skyvekraften henter farten tilbake. På baksiden betyr den mer motstand, og farten fortsetter å falle.'));
    legend([['#fff', t2('total drag', 'total motstand')], [PAL.T, t2('parasite', 'parasitt'), 'd'], [PAL.vio, t2('induced', 'indusert'), 'd'], [PAL.D, t2('back side (below VMD)', 'baksiden (under VMD)'), 'a']]);
    return D.gust >= 0 || !!S.hl;
  }
  const CFGN = { clean: t2('clean', 'rent'), conf2: t2('CONF 2', 'CONF 2'), full: t2('CONF FULL', 'CONF FULL') };

  /* ================= view 3: Vx and Vy ================= */
  function climbs() {
    const X = S.x, o = { cfg: S.cfg, m: S.m, alt: 1500 + X.alt }, sp = vxvy(o), mk = v => { const r = solve(Object.assign({}, o, { ias: v, lev: 100 })); return { v, g: r.g, tan: Math.tan(r.g), gs: r.gs, roc: r.roc }; };
    return { vx: mk(sp.vx), vy: mk(sp.vy), you: mk(clamp(X.you, Math.ceil(solve(Object.assign({}, o, { ias: 200 })).vs * 1.15), 340)) };
  }
  function drawVx(dt) {
    const X = S.x, C = climbs(), A = [['vx', C.vx, PAL.L, 'Vx'], ['vy', C.vy, PAL.cyan, 'Vy']]; if (Math.abs(C.you.v - C.vx.v) > 3 && Math.abs(C.you.v - C.vy.v) > 3) A.push(['you', C.you, PAL.amb, L(t2('You', 'Du'))]);
    const ridge = X.mode === 'ridge', dR = X.dR, hx = dR * NM / FT * C.vx.tan, hy = dR * NM / FT * C.vy.tan, hR = hx - .38 * (hx - hy);
    const tgt = 3000, dEnd = ridge ? dR * 1.6 : Math.max(...A.map(a => tgt / (a[1].tan * NM / FT))) * 1.12, hMax = ridge ? Math.max(hx * 1.55, 1500) : tgt * 1.35;
    const nw = narrow(), gx0 = nw ? 18 : 40, gy0 = H - (nw ? 54 : 64), gw = W - gx0 - (nw ? 14 : 30), gh = gy0 - (nw ? 70 : 64);
    const PX = d => gx0 + d / dEnd * gw, PY = h => gy0 - h / hMax * gh;
    const exag = (dEnd * NM / gw) / (hMax * FT / gh);
    // scenery
    sky(gy0); cloud(W * .3, H * .18, 24, .85); cloud(W * .75, H * .12, 18, .75); range(gy0, gh * .16, 0, 140, 4.2, '#A5B8CA', '#BCCBD8');
    if (ridge) { // the mountain: peak exactly hR at dR, rocky with snow
      const wR = dEnd * .18, mt = d => { const u = (d - dR) / wR; return hR * Math.exp(-u * u * 1.6) * (1 + .05 * Math.sin(d * 9)); };
      g.beginPath(); g.moveTo(PX(dR - wR * 2.6), gy0); for (let d = dR - wR * 2.6; d <= Math.min(dEnd, dR + wR * 2.6); d += dEnd / 300) g.lineTo(PX(d), PY(mt(d))); g.lineTo(PX(Math.min(dEnd, dR + wR * 2.6)), gy0); g.closePath();
      const rg = g.createLinearGradient(0, PY(hR), 0, gy0); rg.addColorStop(0, '#6E7C88'); rg.addColorStop(.5, '#55626D'); rg.addColorStop(1, '#3A4540'); g.fillStyle = rg; g.fill();
      g.save(); g.clip(); g.fillStyle = 'rgba(245,248,251,.92)'; g.beginPath(); g.moveTo(PX(dR - wR * 2.6), PY(hR * .72)); for (let d = dR - wR * 2.6; d <= dR + wR * 2.6; d += dEnd / 300) g.lineTo(PX(d), PY(hR * .72 + 40 * Math.sin(d * 23))); g.lineTo(PX(dR + wR * 2.6), 0); g.lineTo(PX(dR - wR * 2.6), 0); g.closePath(); g.fill(); g.restore();
      g.strokeStyle = 'rgba(30,40,50,.35)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { const d0 = dR - wR * (1.6 - i * .5); g.beginPath(); g.moveTo(PX(d0), PY(mt(d0))); g.lineTo(PX(d0 + wR * .2), PY(mt(d0) * .55)); g.stroke(); }
      line(PX(dR) - 30, PY(hR), PX(dR) + 30, PY(hR), 'rgba(255,255,255,.7)', 1, [3, 3]);
      lab('peak', PX(dR), PY(hR), PX(dR) + 34, PY(hR) - 4, `${L(t2('Ridge', 'Fjellrygg'))} ${nf(hR, -2)} ft · ${nf(dR, 1)} NM`, '');
    } else { line(gx0, PY(tgt), gx0 + gw, PY(tgt), 'rgba(255,255,255,.75)', 1.4, [8, 6]); lab('tgt', gx0 + gw - 8, PY(tgt), gx0 + gw - 170, PY(tgt) - 18, `${nf(tgt)} ft ${L(t2('above the runway', 'over banen'))}`, ''); }
    ground(gy0, '#55645C', '#2C3632');
    g.fillStyle = '#3C444B'; g.fillRect(gx0 - 30, gy0 - 3, 70, 6); g.fillStyle = '#E6EBEF'; for (let i = 0; i < 5; i++) g.fillRect(gx0 - 26 + i * 13, gy0 - 1, 7, 2);
    // the climbs: path so far + aircraft; animation clock
    if (S.play) X.t += dt * 4; const tMax = Math.max(...A.map(a => (ridge ? dEnd : tgt / (a[1].tan * NM / FT)) * NM / a[1].gs)) * (ridge ? 1 : 1.08); if (X.t > tMax + 3) X.t = 0;
    const rows = [];
    A.forEach(([k, c, col, name], i) => {
      let d = Math.min(c.gs * X.t / NM, dEnd), h = d * NM / FT * c.tan, hit = false;
      if (ridge && d >= dR && dR * NM / FT * c.tan < hR) { d = dR - .02 * dEnd * .2; h = d * NM / FT * c.tan; hit = true; }
      const tr = ridge ? null : tgt / (c.tan * NM / FT) * NM / c.gs; if (!ridge && h > tgt) { h = tgt; d = tgt / (c.tan * NM / FT); }
      const on = S.hl === k; g.save(); g.strokeStyle = col; g.lineWidth = on ? 4 : 2.6; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 3; g.beginPath(); g.moveTo(PX(0), PY(0)); g.lineTo(PX(d), PY(h)); g.stroke(); g.restore();
      // future path, faint
      line(PX(d), PY(h), PX(dEnd), PY(dEnd * NM / FT * c.tan), col.replace(')', ',.35)').replace('#', '#'), 1.2, [4, 6]);
      for (let tt = 30; tt * c.gs / NM <= d; tt += 30) { const dd = tt * c.gs / NM; g.fillStyle = col; g.beginPath(); g.arc(PX(dd), PY(dd * NM / FT * c.tan), 3.2, 0, 7); g.fill(); }
      const ang = Math.atan2(PY(0) - PY(dEnd * NM / FT * c.tan), PX(dEnd) - PX(0)); plane(PX(d), PY(h), nw ? 40 : 54, ang, { tail: col === PAL.amb ? '#B07A10' : col === PAL.cyan ? '#2E8C96' : '#2E8C54' });
      let res = ''; if (hit) res = ' · <b style="color:#ff9c8c">✗ ' + L(t2('hits the ridge', 'treffer fjellet')) + '</b>'; else if (ridge && d >= dR) res = ' · <b style="color:#9be3b4">✓ ' + L(t2('clears by ', 'klarer med ')) + nf(dR * NM / FT * c.tan - hR, -1) + ' ft</b>';
      if (hit) { g.save(); g.strokeStyle = '#EC5A47'; g.lineWidth = 3; const bx = PX(d), by = PY(h); g.beginPath(); g.moveTo(bx - 9, by - 9); g.lineTo(bx + 9, by + 9); g.moveTo(bx + 9, by - 9); g.lineTo(bx - 9, by + 9); g.stroke(); g.restore(); }
      if (!ridge && h >= tgt - 1) badge(PX(d), PY(tgt) - 26 - i * 26, name + ' ' + Math.floor(tr / 60) + ':' + String(Math.round(tr % 60)).padStart(2, '0'), true);
      lab(k, PX(d), PY(h), nw ? 8 : gx0 + 10, (nw ? 70 : 74) + i * (nw ? 26 : 30), `<b>${name} ${nf(c.v)} kt</b> · ${nf(c.g * R2D, 1)}° · ${nf(c.roc, -1)} ft/min${res}`, k === 'vx' ? 'gr' : k === 'vy' ? 'tb2' : 'tb');
      rows.push(c);
    });
    const mm = Math.floor(X.t / 60), ss = Math.floor(X.t % 60);
    chip([[t2('CLOCK', 'KLOKKE'), mm + ':' + String(ss).padStart(2, '0')], ['Vx', nf(C.vx.v) + ' kt · ' + nf(C.vx.g * R2D, 1) + '°', 'g'], ['Vy', nf(C.vy.v) + ' kt · ' + nf(C.vy.roc, -1) + ' ft/min'], [t2('HEIGHTS DRAWN', 'HØYDER TEGNET'), nf(exag, 0) + '× ' + L(t2('taller', 'høyere'))]]);
    if (S.hl === 'vx') lab('vxnote', PX(dR * .6), PY(dR * .6 * NM / FT * C.vx.tan), PX(dR * .1), PY(hMax * .82), `<b>${L(t2('Vx: most height per mile', 'Vx: mest høyde per nautisk mil'))}</b><br>${L(t2('the steepest climb gets over the ridge', 'den bratteste stigningen kommer over fjellet'))}`, 'gr big');
    if (S.hl === 'vy') lab('vynote', PX(dEnd * .5), PY(dEnd * .5 * NM / FT * C.vy.tan), PX(dEnd * .05), PY(hMax * .82), `<b>${L(t2('Vy: most height per minute', 'Vy: mest høyde per minutt'))}</b><br>${L(t2('first to the altitude, but further from the start', 'først til høyden, men lenger fra start'))}`, 'tb2 big');
    see(ridge ? t2(`three aircraft leave the runway together at full climb thrust and hold their speeds. The dots mark every 30 seconds. Vx climbs the steepest and clears the ridge; Vy climbs faster per minute but flies further for the same height, and does not make it. Heights drawn ${nf(exag, 0)}× taller.`, `tre fly forlater banen samtidig med full stigeskyv og holder farten. Prikkene viser hvert 30. sekund. Vx stiger brattest og klarer fjellet; Vy stiger raskere per minutt, men flyr lenger for samme høyde og klarer det ikke. Høyder tegnet ${nf(exag, 0)}× høyere.`)
      : t2(`the same three climbs, now a race to ${nf(tgt)} ft. The dots mark every 30 seconds: Vy gets there first (most height per minute), Vx gets there closest to the runway (most height per mile). Heights drawn ${nf(exag, 0)}× taller.`, `de samme tre stigningene, nå et kappløp til ${nf(tgt)} ft. Prikkene viser hvert 30. sekund: Vy kommer først (mest høyde per minutt), Vx kommer dit nærmest banen (mest høyde per nautisk mil). Høyder tegnet ${nf(exag, 0)}× høyere.`));
    legend([[PAL.L, t2('Vx: best angle', 'Vx: beste vinkel')], [PAL.cyan, t2('Vy: best rate', 'Vy: beste rate')], [PAL.amb, t2('your speed', 'din fart')], ['#EEF2F5', t2('every 30 s', 'hvert 30. s'), 'dot']]);
    return S.play || !!S.hl;
  }

  /* ================= view 4: glide to the runway ================= */
  function glideD(v, w) { const r = solve({ cfg: S.cfg, m: S.m, alt: S.g.h * .5, ias: v, thr: 0 }), gam = -r.g, tdes = S.g.h * FT / (r.V * Math.sin(gam)); return { d: Math.max(0, (r.V * Math.cos(gam) - w * KT) * tdes / NM), ld: r.ld, t: tdes, r }; }
  function drawGlide(dt) {
    const G0 = S.g, best = Math.round(vmdOf(S.m, S.cfg) * Math.sqrt(1)), fast = Math.round(best * 1.4), slow = Math.round(best * .8);
    if (!G0.you) G0.you = best; if (!G0.dist) G0.dist = Math.round(glideD(best, 0).d * .94 * 10) / 10;
    const P = [['best', best, PAL.L, t2('Best glide', 'Beste glid')], ['fast', fast, PAL.D, t2('Too fast', 'For fort')], ['slow', slow, PAL.vio, t2('Too slow', 'For sakte')]];
    if (Math.abs(G0.you - best) > 3) P.push(['you', G0.you, PAL.amb, t2('You', 'Du')]);
    const R = P.map(p => Object.assign({ p }, glideD(p[1], G0.wind))), dEnd = Math.max(G0.dist * 1.18, ...R.map(r => r.d)) * 1.03;
    const nw = narrow(), gx0 = nw ? 14 : 30, gy0 = H - (nw ? 52 : 60), gw = W - gx0 - (nw ? 10 : 24), gh = gy0 - (nw ? 74 : 70), hMax = G0.h * 1.12;
    const PX = d => gx0 + d / dEnd * gw, PY = h => gy0 - h / hMax * gh, exag = (dEnd * NM / gw) / (hMax * FT / gh);
    sky(gy0); [.15, .45, .8].forEach((f, i) => cloud(((W * f - (G0.wind ? performance.now() / 1000 * G0.wind * .6 : 0)) % (W + 160) + W + 160) % (W + 160) - 80, H * (.14 + i * .06), 20 + i * 4, .8));
    range(gy0, gh * .12, 0, 130, 5.3, '#A5B8CA', '#BCCBD8'); range(gy0 + 4, gh * .07, 0, 70, 6.1, '#7F93A6', '#8FA3B5'); ground(gy0, '#5D6C64', '#2E3934');
    // the airport
    const rx = PX(G0.dist); g.fillStyle = '#3C444B'; g.fillRect(rx - 6, gy0 - 3, 60, 6); g.fillStyle = '#E6EBEF'; for (let i = 0; i < 4; i++) g.fillRect(rx - 2 + i * 13, gy0 - 1, 7, 2);
    g.fillStyle = '#C9D2DA'; g.fillRect(rx + 62, gy0 - 14, 6, 14); g.fillStyle = '#9AA6B0'; g.fillRect(rx + 72, gy0 - 8, 22, 8);
    lab('rwy', rx + 20, gy0 - 4, rx - (nw ? 60 : 40), gy0 - 34, `${L(t2('Runway', 'Rullebane'))} ${nf(G0.dist, 1)} NM`, '');
    if (S.play) G0.t += dt; const T0 = Math.max(...R.map(r => r.t)) / 40; if (G0.t > T0 + 2.5) G0.t = 0; const f = clamp(G0.t / T0, 0, 1);
    R.forEach((r, i) => { const [k, v, col, name] = r.p, on = S.hl === k || (k === 'best' && S.hl === 'ld'); const tf = clamp(f * (R[0].t / r.t) * (r.t / R[0].t) , 0, 1), dd = r.d * clamp(G0.t / (r.t / 40), 0, 1), hh = G0.h * (1 - dd / r.d);
      g.save(); g.strokeStyle = col; g.lineWidth = on ? 4 : k === 'best' ? 3 : 2.2; g.beginPath(); g.moveTo(PX(0), PY(G0.h)); g.lineTo(PX(dd), PY(hh)); g.stroke(); g.restore();
      line(PX(dd), PY(hh), PX(r.d), PY(0), col, 1.1, [4, 6]);
      plane(PX(dd), PY(hh), nw ? 38 : 50, -Math.atan2(PY(0) - PY(G0.h), PX(r.d) - PX(0)) * 0 - Math.atan(gh / gw * (G0.h / hMax) / (r.d / dEnd)) * .9 * 0 - .06, { tail: col === PAL.D ? '#A33B2C' : col === PAL.vio ? '#6A55B0' : col === PAL.amb ? '#B07A10' : '#2E8C54' });
      const ok = r.d >= G0.dist, done = dd >= r.d - .001, res = done ? (ok ? ' · <b style="color:#9be3b4">✓ ' + L(t2('makes it', 'når fram')) + '</b>' : ' · <b style="color:#ff9c8c">✗ ' + L(t2('short by ', 'kort med ')) + nf(G0.dist - r.d, 1) + ' NM</b>') : '';
      if (done) { g.fillStyle = col; g.strokeStyle = '#0E151C'; g.lineWidth = 2; g.beginPath(); g.arc(PX(r.d), gy0, 6, 0, 7); g.fill(); g.stroke(); }
      lab(k, PX(dd), PY(hh), nw ? W - 230 : gx0 + gw - 330, (nw ? 70 : 76) + i * (nw ? 26 : 30), `<b>${L(name)} ${nf(v)} kt</b> · ${nf(r.d, 1)} NM · L/D ${nf(r.ld, 1)}${res}`, k === 'best' ? 'gr' : k === 'fast' ? 'hz' : k === 'slow' ? 'vi' : 'tb'); });
    if (G0.wind) { const y = PY(G0.h * .62), x0 = PX(dEnd * .3), dir = G0.wind > 0 ? -1 : 1; arrow(x0 - dir * 40, y, x0 + dir * 40, y, PAL.cyan, 3, 'wind'); lab('wind', x0, y, x0 - 60, y + 28, `${G0.wind > 0 ? L(t2('Headwind', 'Motvind')) : L(t2('Tailwind', 'Medvind'))} ${nf(Math.abs(G0.wind))} kt`, 'tb2'); }
    const b = R[0];
    chip([[t2('FROM', 'FRA'), nf(G0.h) + ' ft'], [t2('BEST GLIDE', 'BESTE GLID'), nf(best) + ' kt', 'g'], ['L/D', nf(b.ld, 1)], [t2('IN STILL AIR', 'I STILLE LUFT'), nf(glideD(best, 0).d, 1) + ' NM'], [t2('WIND', 'VIND'), G0.wind ? (G0.wind > 0 ? '−' : '+') + nf(Math.abs(G0.wind)) + ' kt' : L(t2('calm', 'stille'))], [t2('HEIGHTS DRAWN', 'HØYDER TEGNET'), nf(exag, 0) + '×']]);
    if (S.hl === 'ld') lab('ldnote', PX(b.d * .3), PY(G0.h * .7), nw ? 8 : PX(b.d * .3) + 30, PY(G0.h * .9) - 10, `<b>${L(t2('Glide ratio = L/D = ', 'Glidetall = L/D = '))}${nf(b.ld, 1)}</b><br>${L(t2('every 1,000 ft of height gives', 'hver 1000 ft høyde gir'))} ${nf(b.ld * 1000 / 6076, 1)} NM`, 'gr big');
    if (S.hl === 'mass') lab('massnote', PX(b.d * .3), PY(G0.h * .7), nw ? 8 : PX(b.d * .3) + 30, PY(G0.h * .9) - 10, `<b>${L(t2('Heavier: same path, faster', 'Tyngre: samme bane, fortere'))}</b><br>${L(t2('best glide speed rises with √mass; the distance stays', 'beste glidefart øker med √masse; distansen er den samme'))}`, 'tb big');
    see(t2(`both engines stop at ${nf(G0.h)} ft. Three aircraft glide at different speeds: only the best glide speed (VMD, the best L/D) reaches the runway. Add wind: a headwind shortens every glide over the ground, a tailwind stretches it. Heights drawn ${nf(exag, 0)}× taller.`, `begge motorene stopper på ${nf(G0.h)} ft. Tre fly glir med forskjellig fart: bare beste glidefart (VMD, beste L/D) når rullebanen. Legg på vind: motvind gjør hvert glid kortere over bakken, medvind gjør det lengre. Høyder tegnet ${nf(exag, 0)}× høyere.`));
    legend([[PAL.L, t2('best glide', 'beste glid')], [PAL.D, t2('too fast', 'for fort')], [PAL.vio, t2('too slow', 'for sakte')], [PAL.amb, t2('your speed', 'din fart')]]);
    return S.play || !!S.hl || !!G0.wind;
  }

  /* ================= view 5: the turn in a valley ================= */
  let VAL = null;
  function drawTurn(dt) {
    const T = S.t, r = solve({ cfg: S.cfg, m: S.m, alt: T.alt, ias: T.ias, bank: T.bank, level: true }), ph = T.bank * D2R;
    const rad = T.bank > .5 ? (r.V * r.V) / (G * Math.tan(ph)) / NM : 99, rate = T.bank > .5 ? r.V / (rad * NM) * R2D : 0;
    const nw = narrow(), Wv = T.width, view = Math.max(Wv * 1.7, rad * 2.8, 2.5), sc = Math.min(W / view, H * .4 / Math.max(rad * 1.2, Wv * .4, .8)), cx = W * .5, cy = H * .56;
    const PX = x => cx + x * sc, PY = y => cy - y * sc;
    // the valley from above: floor, river, two rock walls with snow on the ridgelines
    g.fillStyle = '#4E5B52'; g.fillRect(0, 0, W, H);
    const wall = (sgn) => { const x0 = sgn * Wv / 2; g.beginPath(); for (let i = 0; i <= 60; i++) { const y = -view + i * view * 2 / 60, x = x0 + sgn * .06 * Math.sin(y * 3.1 + sgn) ; i ? g.lineTo(PX(x), PY(y)) : g.moveTo(PX(x), PY(y)); } g.lineTo(sgn > 0 ? W + 10 : -10, PY(view)); g.lineTo(sgn > 0 ? W + 10 : -10, PY(-view)); g.closePath();
      const gr = g.createLinearGradient(PX(x0), 0, sgn > 0 ? W : 0, 0); gr.addColorStop(0, '#6B7782'); gr.addColorStop(.25, '#8C98A2'); gr.addColorStop(.55, '#E8EEF3'); gr.addColorStop(1, '#C9D3DC'); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(30,38,46,.5)'; g.lineWidth = 2; g.stroke();
      g.save(); g.clip(); for (let i = 0; i < 70; i++) { const y = -view + i * view * 2 / 70, j = Math.sin(i * 7.3 + sgn) * .5 + .5, len = (.12 + .25 * j) * Wv; g.strokeStyle = `rgba(${40 + j * 30},${50 + j * 30},${60 + j * 30},.35)`; g.lineWidth = 1 + j * 2; g.beginPath(); g.moveTo(PX(x0), PY(y)); g.quadraticCurveTo(PX(x0 + sgn * len * .5), PY(y + .04 * view * (j - .5)), PX(x0 + sgn * len), PY(y + .03 * view)); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 60; i++) { const y = -view + i * view * 2 / 60, x = x0 + sgn * (.55 * Wv + .08 * Math.sin(y * 4.3 + sgn * 2)); i ? g.lineTo(PX(x), PY(y)) : g.moveTo(PX(x), PY(y)); } g.stroke(); g.restore(); };
    // forest texture on the floor
    g.fillStyle = 'rgba(40,55,45,.35)'; for (let i = 0; i < 160; i++) { const xx = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, yy = (Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1; g.beginPath(); g.arc(PX((xx - .5) * Wv), PY((yy - .5) * view * 2), 2.4, 0, 7); g.fill(); }
    g.strokeStyle = '#6FA6C8'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 50; i++) { const y = -view + i * view * 2 / 50, x = .12 * Wv * Math.sin(y * 1.7); i ? g.lineTo(PX(x), PY(y)) : g.moveTo(PX(x), PY(y)); } g.stroke();
    wall(-1); wall(1);
    lab('valley', PX(-Wv / 2), H - 30, PX(-Wv / 2) + 8, H - 30, `${L(t2('Valley', 'Dal'))} ${nf(Wv, 1)} NM ${L(t2('wide', 'bred'))}`, '');
    // the aircraft keeps right and turns left through 180°: circle centre at x = start − r
    const x0 = Wv / 2 * .7, ccx = x0 - rad, hit = ccx - rad < -Wv / 2, yIn = -(H - cy) / sc;
    g.save(); g.setLineDash([7, 6]); g.strokeStyle = hit ? 'rgba(236,90,71,.95)' : 'rgba(111,208,216,.95)'; g.lineWidth = S.hl === 'radius' ? 3.4 : 2.4; g.beginPath(); g.moveTo(PX(x0), PY(yIn)); g.lineTo(PX(x0), PY(0)); g.arc(PX(ccx), PY(0), rad * sc, 0, Math.PI, true); g.lineTo(PX(ccx - rad), PY(yIn)); g.stroke(); g.restore();
    line(PX(ccx), PY(0), PX(x0), PY(0), PAL.cyan, 1.4); g.fillStyle = PAL.cyan; g.beginPath(); g.arc(PX(ccx), PY(0), 3.5, 0, 7); g.fill();
    lab('radius', PX(ccx + rad / 2), PY(0), PX(ccx + rad / 2) - 40, PY(0) + 26, `r ${nf(rad, 2)} NM`, 'tb2');
    if (hit) { const xw = -Wv / 2; badge(PX(xw) + 70, PY(rad * .2), L(t2('hits the valley wall', 'treffer dalsiden')), false); } else badge(PX(ccx), PY(rad) - 22 - 6, L(t2('fits in the valley', 'får plass i dalen')), true);
    // animate along the path: in, half circle, out
    if (S.play) T.t += dt * 3.2; const Lin = -yIn, Larc = Math.PI * rad, tot = Lin * 2 + Larc, s0 = ((T.t * r.V / NM) % tot);
    let px, py, hd; if (s0 < Lin) { px = x0; py = yIn + s0; hd = -Math.PI / 2; } else if (s0 < Lin + Larc) { const a = (s0 - Lin) / rad; px = ccx + Math.cos(a) * rad; py = Math.sin(a) * rad; hd = -Math.PI / 2 - a; } else { px = ccx - rad; py = -(s0 - Lin - Larc); hd = Math.PI / 2; }
    if (hit) { const lim = -Wv / 2 + .05; if (px < lim) { px = lim; } }
    planeTop(PX(px), PY(py), Math.max(26, Math.min(44, sc * .05)), hd, '#F4F7FA');
    // inset: the aircraft from behind, lift tilted with the bank
    const ib = nw ? [W - 150, H - 170, 140, 160] : [W - 236, H - 230, 220, 214]; g.fillStyle = 'rgba(12,16,20,.78)'; g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.roundRect ? g.roundRect(ib[0], ib[1], ib[2], ib[3], 8) : g.rect(ib[0], ib[1], ib[2], ib[3]); g.fill(); g.stroke();
    ttxt(L(t2('From behind', 'Bakfra')), ib[0] + 10, ib[1] + 14, { size: 10.5, col: '#8E99A4', halo: 'transparent' });
    const icx = ib[0] + ib[2] / 2, icy = ib[1] + ib[3] * .52, is = ib[2] * .78; line(ib[0] + 8, icy, ib[0] + ib[2] - 8, icy, 'rgba(238,242,245,.3)', 1, [3, 4]);
    planeRear(icx, icy, is, ph); const kk = ib[3] * .3 / r.W, lv = [icx + Math.sin(ph) * r.L * kk, icy - Math.cos(ph) * r.L * kk];
    arrow(icx, icy, icx, icy + r.W * kk, PAL.W, 2.6, 'weight'); arrow(icx, icy, lv[0], lv[1], PAL.L, 3, 'n');
    if (T.bank > 2) { line(lv[0], lv[1], icx, lv[1], PAL.L, 1, [3, 3]); arrow(icx, icy, lv[0], icy, PAL.cyan, 2, 'horiz'); }
    ttxt('n = ' + nf(r.n, 2), lv[0] + (T.bank > 0 ? 6 : 8), lv[1] - 6, { size: 12, col: PAL.L, w: 700 });
    if (!nw && T.bank > 2) ttxt(L(t2('turning force', 'svingkraft')), icx + 6, icy + 16, { size: 10.5, col: PAL.cyan });
    chip([[t2('BANK', 'KRENGNING'), nf(T.bank) + '°'], [t2('LOAD FACTOR', 'LASTFAKTOR'), nf(r.n, 2) + ' g', r.n > 1.5 ? 'a' : ''], [t2('RADIUS', 'RADIUS'), nf(rad, 2) + ' NM', hit ? 'r' : 'g'], [t2('RATE', 'RATE'), nf(rate, 1) + ' °/s'], [t2('STALL SPEED', 'STALLFART'), nf(r.vsn) + ' kt (1 g ' + nf(r.vs) + ')', r.vsn > T.ias * .9 ? 'r' : '']]);
    if (S.hl === 'n') lab('nnote', lv[0], lv[1], nw ? 8 : ib[0] - 300, ib[1] + 20, `<b>${L(t2('Load factor n = 1 / cos φ = ', 'Lastfaktor n = 1 / cos φ = '))}${nf(r.n, 2)}</b><br>${L(t2('the vertical part of the lift must still carry the weight', 'den loddrette delen av løftet må fortsatt bære vekten'))}`, 'gr big');
    if (S.hl === 'vsturn') lab('vsnote', null, null, nw ? 8 : ib[0] - 300, ib[1] + 20, `<b>${L(t2('Stall speed in this turn: ', 'Stallfart i denne svingen: '))}${nf(r.vsn)} kt</b><br>VS ${nf(r.vs)} × √${nf(r.n, 2)}`, 'hz big');
    if (S.hl === 'radius') lab('rnote', PX(ccx + rad / 2), PY(0), nw ? 8 : PX(ccx) - 120, PY(0) + 70, `<b>${L(t2('Radius grows with V²', 'Radien øker med V²'))}</b><br>${L(t2('slow down and bank more to turn tighter', 'sakk av og krengn mer for å svinge trangere'))}`, 'tb2 big');
    see(t2('a valley from above. The aircraft keeps right and turns back through 180° at your speed and bank: the dashed line is its path. Too fast or too shallow and the circle does not fit. The box shows it from behind: the lift tilts with the wings, so it must grow (load factor) and the stall speed rises with it.',
      'en dal ovenfra. Flyet holder til høyre og snur 180° med din fart og krengning: den stiplede linjen er banen. For fort eller for slakt, og sirkelen får ikke plass. Boksen viser flyet bakfra: løftet vippes med vingene, så det må bli større (lastfaktor), og stallfarten øker med det.'));
    legend([[PAL.cyan, t2('turn path', 'svingbane'), 'd'], [PAL.L, t2('lift', 'løft')], [PAL.W, t2('weight', 'vekt')], [PAL.cyan, t2('turning force', 'svingkraft')]]);
    return true;
  }

  /* ================= chrome: chip, legend, caption ================= */
  function chip(items) { el('flChip').innerHTML = items.map(([i, b, c]) => `<span><i>${L(i)}</i><b class="${c || ''}">${b}</b></span>`).join(''); }
  function legend(items) { el('flLeg').innerHTML = items.map(([c, t, cls]) => `<span><i class="${cls || ''}" style="--c:${c}"></i>${L(t)}</span>`).join(''); }
  let lastSee = ''; function see(s) { const h = '<b>' + L(t2('What you are seeing:', 'Dette ser du:')) + '</b> ' + L(s); if (h !== lastSee) { el('flSee').innerHTML = h; lastSee = h; } }
  let STATE = null;

  /* ================= loop ================= */
  let raf = 0, tLast = 0, onScreen = true, dirtyF = true;
  const dirty = () => { dirtyF = true; if (!raf) raf = requestAnimationFrame(frame); };
  function frame(ts) { raf = 0; const dt = tLast ? Math.min(.05, (ts - tLast) / 1000) : 0; tLast = ts; if (!W) resize(); if (!W) return;
    g.clearRect(0, 0, W, H); FR = [];
    const more = ({ forces: drawForces, drag: drawDrag, vxvy: drawVx, glide: drawGlide, turn: drawTurn })[S.view](reduce ? 0 : dt);
    flushLabels(); dirtyF = false;
    if (S.hl && performance.now() - S.hlT > 14000) { S.hl = ''; }
    if ((more || S.hl) && onScreen && !reduce) raf = requestAnimationFrame(frame); else tLast = 0; }

  /* ================= panel ================= */
  function tabs() { el('flTabs').innerHTML = VIEWS.map(([k, t]) => `<button type="button" role="tab" data-v="${k}" class="${k === S.view ? 'on' : ''}" aria-selected="${k === S.view}">${L(t)}</button>`).join('');
    const play = S.view === 'vxvy' || S.view === 'glide' || S.view === 'turn', gust = S.view === 'drag';
    el('flTools').innerHTML = (play ? `<button type="button" id="flPlay" class="${S.play ? 'on' : 'go'}" aria-pressed="${S.play}">${S.play ? L(t2('❚❚ Pause', '❚❚ Pause')) : L(t2('▶ Play', '▶ Spill'))}</button><button type="button" id="flAgain">${L(t2('↺ Again', '↺ På nytt'))}</button>` : '')
      + (gust ? `<button type="button" id="flGust" class="go">${L(t2('Gust: −10 kt', 'Vindkast: −10 kt'))}</button>` : ''); }
  function panel() {
    const box = el('flCtl'); box.innerHTML = ''; const sec = (title, open) => { const d = document.createElement('details'); d.className = 'xsec'; if (open !== false) d.open = true; d.innerHTML = `<summary>${L(title)}</summary>`; box.appendChild(d); return d; };
    const sl = (p, label, min, max, step, get, set, f) => LAB.slider(p, { label: L(label), min, max, step, v: get(), f, on: v => { set(v); dirty(); } });
    const segc = (p, items, get, set) => { const d = document.createElement('div'); p.appendChild(d); return LAB.seg(d, items.map(([k, t]) => [k, L(t)]), get(), v => { set(v); panel(); dirty(); }); };
    const ac = sec(t2('Aircraft', 'Flyet'));
    sl(ac, t2('Mass', 'Masse'), 45, 78, .5, () => S.m, v => { S.m = v; }, v => nf(v, 1) + ' t');
    if (S.view !== 'turn') { const g2 = document.createElement('div'); g2.className = 'grp'; g2.textContent = L(t2('Configuration', 'Konfigurasjon')); ac.appendChild(g2); segc(ac, [['clean', t2('Clean', 'Rent')], ['conf2', 'CONF 2'], ['full', 'FULL']], () => S.cfg, v => { S.cfg = v; if (S.view === 'glide') { S.g.you = 0; S.g.dist = 0; } }); }
    const c = sec(t2('Flight', 'Flyging'));
    if (S.view === 'forces') { const F = S.f;
      const g3 = document.createElement('div'); g3.className = 'grp'; g3.textContent = L(t2('Thrust', 'Skyvekraft')); c.appendChild(g3);
      segc(c, [['level', t2('Level', 'Vannrett')], ['climb', t2('Climb', 'Stig')], ['idle', t2('Idle', 'Tomgang')]], () => F.ph, v => { F.ph = v; F.lev = v === 'level' ? levelLev() : v === 'climb' ? 100 : 0; });
      sl(c, t2('Thrust lever (% of max climb)', 'Skyvhendel (% av maks stige)'), 0, 100, 1, () => Math.round(F.lev), v => { F.lev = v; F.ph = ''; }, v => nf(v) + ' %');
      sl(c, t2('Indicated airspeed (held with pitch)', 'Indikert fart (holdes med pitch)'), 160, 330, 1, () => F.ias, v => { F.ias = v; if (F.ph === 'level') F.lev = levelLev(); }, v => nf(v) + ' kt');
      sl(c, t2('Altitude', 'Høyde'), 0, 35000, 500, () => F.alt, v => { F.alt = v; if (F.ph === 'level') F.lev = levelLev(); }, v => nf(v) + ' ft');
      const sh = sec(t2('Show', 'Vis')); sh.insertAdjacentHTML('beforeend', `<div class="xtogs"><button type="button" class="xtog${F.ang ? ' on' : ''}" data-t="ang">${L(t2('Angles α, γ', 'Vinkler α, γ'))}</button><button type="button" class="xtog${F.mag ? ' on' : ''}" data-t="mag">${L(t2('Thrust and drag ×4', 'Skyv og motstand ×4'))}</button></div>`);
      sh.addEventListener('click', e => { const b = e.target.closest('.xtog'); if (!b) return; F[b.dataset.t] = F[b.dataset.t] ? 0 : 1; b.classList.toggle('on'); dirty(); }); }
    if (S.view === 'drag') { const D = S.d; sl(c, t2('Front-side speed', 'Fart på forsiden'), 180, 330, 1, () => D.va, v => { D.va = v; D.gust = -1; }, v => nf(v) + ' kt'); sl(c, t2('Back-side speed', 'Fart på baksiden'), 110, 230, 1, () => D.vb, v => { D.vb = v; D.gust = -1; }, v => nf(v) + ' kt');
      c.insertAdjacentHTML('beforeend', `<p class="hint">${L(t2('Both are trimmed with fixed thrust. Press Gust in the picture.', 'Begge er trimmet med fast skyvekraft. Trykk Vindkast i bildet.'))}</p>`); }
    if (S.view === 'vxvy') { const X = S.x; segc(c, [['ridge', t2('Ridge ahead', 'Fjell foran')], ['race', t2('Race to 3,000 ft', 'Kappløp til 3000 ft')]], () => X.mode, v => { X.mode = v; X.t = 0; });
      if (X.mode === 'ridge') sl(c, t2('Ridge distance', 'Avstand til fjellet'), 2, 8, .5, () => X.dR, v => { X.dR = v; X.t = 0; }, v => nf(v, 1) + ' NM');
      sl(c, t2('Your speed', 'Din fart'), 170, 330, 1, () => X.you, v => { X.you = v; X.t = 0; }, v => nf(v) + ' kt');
      sl(c, t2('Airfield elevation', 'Flyplasshøyde'), 0, 8000, 500, () => X.alt, v => { X.alt = v; X.t = 0; }, v => nf(v) + ' ft'); }
    if (S.view === 'glide') { const G0 = S.g; sl(c, t2('Height at engine failure', 'Høyde ved motorstans'), 3000, 35000, 1000, () => G0.h, v => { G0.h = v; G0.dist = 0; G0.t = 0; }, v => nf(v) + ' ft');
      sl(c, t2('Wind (+ head, − tail)', 'Vind (+ mot, − med)'), -80, 80, 5, () => G0.wind, v => { G0.wind = v; G0.t = 0; }, v => (v > 0 ? '+' : '') + nf(v) + ' kt');
      sl(c, t2('Your speed', 'Din fart'), 150, 320, 1, () => G0.you || Math.round(vmdOf(S.m, S.cfg)), v => { G0.you = v; G0.t = 0; }, v => nf(v) + ' kt'); }
    if (S.view === 'turn') { const T = S.t; sl(c, t2('Bank φ', 'Krengning φ'), 0, 60, 1, () => T.bank, v => { T.bank = v; }, v => nf(v) + '°'); sl(c, t2('Indicated airspeed', 'Indikert fart'), 150, 300, 1, () => T.ias, v => { T.ias = v; }, v => nf(v) + ' kt'); sl(c, t2('Valley width', 'Dalens bredde'), 1, 6, .1, () => T.width, v => { T.width = v; }, v => nf(v, 1) + ' NM'); }
    const sc = sec(t2('Scenarios', 'Scenarioer')); sc.insertAdjacentHTML('beforeend', `<div class="pre">${(SCN[S.view] || []).map((s, i) => `<button type="button" class="btn sm" data-i="${i}">${L(s[0])}</button>`).join('')}</div>`);
    sc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.hl = ''; SCN[S.view][+b.dataset.i][1](); panel(); dirty(); });
    el('xsv').textContent = L(VIEWS.find(v => v[0] === S.view)[1]);
  }
  const levelLev = () => { const F = S.f, r = solve({ cfg: S.cfg, m: S.m, alt: F.alt, ias: F.ias, level: true }); return clamp(r.T / r.Tav * 100, 0, 100); };
  const SCN = {
    forces: [[t2('Level, 250 kt', 'Vannrett, 250 kt'), () => { Object.assign(S.f, { ias: 250, alt: 8000, ph: 'level' }); S.cfg = 'clean'; S.f.lev = levelLev(); }], [t2('Same speed, more thrust', 'Samme fart, mer skyv'), () => { Object.assign(S.f, { ias: 250, alt: 8000, ph: 'climb', lev: 100 }); S.cfg = 'clean'; }], [t2('Idle descent', 'Tomgang nedstigning'), () => { Object.assign(S.f, { ias: 280, alt: 20000, ph: 'idle', lev: 0 }); S.cfg = 'clean'; }], [t2('Slow, high angle of attack', 'Sakte, høy angrepsvinkel'), () => { Object.assign(S.f, { ias: 170, alt: 5000, ph: 'level' }); S.cfg = 'clean'; S.f.lev = levelLev(); }]],
    drag: [[t2('Cruise mass, clean', 'Marsjmasse, rent'), () => { S.m = 64; S.cfg = 'clean'; Object.assign(S.d, { va: 260, vb: 170, gust: -1 }); }], [t2('Approach: CONF FULL', 'Innflyging: CONF FULL'), () => { S.m = 60; S.cfg = 'full'; Object.assign(S.d, { va: 200, vb: 130, gust: -1 }); }], [t2('Heavy, 77 t', 'Tung, 77 t'), () => { S.m = 77; S.cfg = 'clean'; Object.assign(S.d, { va: 280, vb: 185, gust: -1 }); }]],
    vxvy: [[t2('Ridge 4 NM ahead', 'Fjell 4 NM foran'), () => { Object.assign(S.x, { mode: 'ridge', dR: 4, alt: 0, t: 0 }); }], [t2('Race to 3,000 ft', 'Kappløp til 3000 ft'), () => { Object.assign(S.x, { mode: 'race', t: 0 }); }], [t2('High airfield, 6,000 ft', 'Høy flyplass, 6000 ft'), () => { Object.assign(S.x, { alt: 6000, t: 0 }); }], [t2('Heavy, 77 t', 'Tung, 77 t'), () => { S.m = 77; S.x.t = 0; }]],
    glide: [[t2('10,000 ft, calm', '10 000 ft, stille'), () => { Object.assign(S.g, { h: 10000, wind: 0, you: 0, dist: 0, t: 0 }); }], [t2('Same, 40 kt headwind', 'Samme, 40 kt motvind'), () => { Object.assign(S.g, { h: 10000, wind: 40, t: 0 }); }], [t2('Same, 40 kt tailwind', 'Samme, 40 kt medvind'), () => { Object.assign(S.g, { h: 10000, wind: -40, t: 0 }); }], [t2('Heavy, 77 t', 'Tung, 77 t'), () => { S.m = 77; Object.assign(S.g, { you: 0, t: 0 }); }]],
    turn: [[t2('250 kt, 30°: too wide', '250 kt, 30°: for vid'), () => { Object.assign(S.t, { ias: 250, bank: 30, width: 3 }); }], [t2('180 kt, 45°: fits', '180 kt, 45°: får plass'), () => { Object.assign(S.t, { ias: 180, bank: 45, width: 3 }); }], [t2('60°: 2 g', '60°: 2 g'), () => { Object.assign(S.t, { ias: 220, bank: 60 }); }], [t2('Slow and steep: near the stall', 'Sakte og bratt: nær stall'), () => { Object.assign(S.t, { ias: 175, bank: 55 }); }]]
  };
  function setView(v) { if (S.view === v) return; S.view = v; S.hl = ''; if (v !== 'drag') S.d.gust = -1; tabs(); panel(); lastSee = ''; dirty(); }
  function bind() {
    el('flTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setView(b.dataset.v); });
    el('flTools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'flPlay') { S.play = !S.play; tabs(); dirty(); }
      if (b.id === 'flAgain') { S.x.t = 0; S.g.t = 0; S.t.t = 0; S.play = true; tabs(); dirty(); }
      if (b.id === 'flGust') { const D = S.d; D.sa = D.va - 10; D.sb = D.vb - 10; D.gt = 0; D.gust = 1; dirty(); } });
    new ResizeObserver(() => { resize(); dirty(); }).observe(cv);
    new IntersectionObserver(es => { onScreen = es[0].isIntersecting; if (onScreen) dirty(); }).observe(cv);
  }

  /* ================= key concepts ================= */
  const sv = b => `<svg viewBox="0 0 200 64" aria-hidden="true">${b}</svg>`;
  const ar = (x1, y1, x2, y2, c, w) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w || 2}"/><path d="M${x2},${y2} L${x2 - h * Math.cos(a - .45)},${y2 - h * Math.sin(a - .45)} L${x2 - h * Math.cos(a + .45)},${y2 - h * Math.sin(a + .45)}Z" fill="${c}"/>`; };
  const tx = (x0, y0, s, c, a) => `<text x="${x0}" y="${y0}" fill="${c}" font-size="9.5" font-family="Public Sans,system-ui" font-weight="600" text-anchor="${a || 'start'}">${s}</text>`;
  const ACs = `<path d="M70,32 L132,32 Q140,32 138,29 L128,26 L80,26 L70,18 L66,18 L68,28 Z" fill="#AEB9C3"/>`;
  const KC = [
    { grp: t2('The forces', 'Kreftene'), sub: t2('what holds an aircraft up and moves it along', 'det som holder flyet oppe og driver det framover') },
    { k: 'lift', see: t2('Find the green <b>Lift</b> arrow: it stands at right angles to the cyan flight path, not straight up.', 'Finn den grønne pilen <b>Løft</b>: den står vinkelrett på den cyan flygebanen, ikke rett opp.'), v: 'forces', set: () => SCN.forces[0][1](), hl: 'lift', t: t2('Lift', 'Løft'), d: t2('The part of the aerodynamic force <b>at right angles to the flight path</b>. In level flight it equals the weight.', 'Delen av den aerodynamiske kraften <b>vinkelrett på flygebanen</b>. I vannrett flyging er den lik vekten.'), dd: t2('L = ½ρV²·S·CL. At a given speed the pilot sets CL with the angle of attack.', 'L = ½ρV²·S·CL. Ved en gitt fart stiller flygeren CL med angrepsvinkelen.'), ill: () => sv(ACs + ar(100, 29, 100, 4, '#71CC93', 2.4) + tx(106, 12, 'L', '#71CC93')) },
    { k: 'weight', see: t2('Find the white <b>Weight</b> arrow: straight down from the centre of gravity, whatever the aircraft does.', 'Finn den hvite pilen <b>Vekt</b>: rett ned fra tyngdepunktet, uansett hva flyet gjør.'), v: 'forces', set: () => SCN.forces[0][1](), hl: 'weight', t: t2('Weight', 'Vekt'), d: t2('Mass × g, acting <b>straight down</b> through the centre of gravity, whatever the attitude.', 'Masse × g, virker <b>rett ned</b> gjennom tyngdepunktet, uansett fluktstilling.'), dd: t2('More weight needs more lift: a higher angle of attack at the same speed, or more speed at the same angle.', 'Mer vekt krever mer løft: høyere angrepsvinkel ved samme fart, eller mer fart ved samme vinkel.'), ill: () => sv(ACs + ar(100, 29, 100, 60, '#E9EEF2', 2.4) + tx(106, 56, 'W', '#E9EEF2')) },
    { k: 'td', see: t2('Find <b>Thrust</b> (blue, forwards) and <b>Drag</b> (red, backwards) along the flight path: in level flight they are the same length.', 'Finn <b>Skyvekraft</b> (blå, framover) og <b>Motstand</b> (rød, bakover) langs flygebanen: i vannrett flyging er de like lange.'), v: 'forces', set: () => SCN.forces[0][1](), hl: 'thrust', t: t2('Thrust and drag', 'Skyvekraft og motstand'), d: t2('Thrust pulls <b>along the path</b>, drag holds back along it. In level flight at constant speed they are equal.', 'Skyvekraften drar <b>langs banen</b>, motstanden holder igjen langs den. I vannrett flyging med jevn fart er de like.'), dd: t2('For an airliner both are about a sixteenth of the weight, so they are drawn four times longer.', 'For et trafikkfly er begge rundt en sekstendedel av vekten, så de er tegnet fire ganger lengre.'), ill: () => sv(ACs + ar(100, 29, 170, 29, '#7FB4E8', 2.4) + ar(100, 29, 30, 29, '#EC6A57', 2.4) + tx(160, 22, 'T', '#7FB4E8') + tx(34, 22, 'D', '#EC6A57')) },
    { k: 'steady', see: t2('Lift equals weight and thrust equals drag: read <b>Balance</b> in the readout at the top left.', 'Løft er lik vekt og skyvekraft lik motstand: les <b>Balanse</b> i avlesningen øverst til venstre.'), v: 'forces', set: () => SCN.forces[0][1](), hl: 'steady', t: t2('Steady flight: the forces balance', 'Jevn flyging: kreftene i balanse'), d: t2('Constant speed and a straight path mean <b>no net force</b>: L = W and T = D in level flight.', 'Jevn fart og rett bane betyr <b>ingen netto kraft</b>: L = W og T = D i vannrett flyging.'), dd: t2('Any imbalance accelerates the aircraft: along the path (the speed changes) or across it (the path curves).', 'Enhver ubalanse akselererer flyet: langs banen (farten endres) eller på tvers (banen krummer).'), ill: () => sv(ACs + ar(100, 29, 100, 6, '#71CC93') + ar(100, 29, 100, 58, '#E9EEF2') + ar(100, 29, 150, 29, '#7FB4E8') + ar(100, 29, 50, 29, '#EC6A57') + tx(150, 50, 'ΣF = 0', '#F0B440')) },
    { k: 'aoa', see: t2('The amber wedge at the nose is <b>α</b>, between the chord and the cyan flight path. Violet is the pitch θ, from the horizon to the nose.', 'Den gule kilen ved nesa er <b>α</b>, mellom korden og den cyan flygebanen. Fiolett er pitch θ, fra horisonten til nesa.'), v: 'forces', set: () => { SCN.forces[1][1](); S.f.ang = 1; }, hl: 'alpha', t: t2('Angle of attack, pitch and flight path', 'Angrepsvinkel, pitch og flygebane'), d: t2('<b>Pitch θ = flight path γ + angle of attack α.</b> The nose can point up while the aircraft descends.', '<b>Pitch θ = flygebane γ + angrepsvinkel α.</b> Nesa kan peke opp mens flyet synker.'), dd: t2('The wind tunnel shows α on the wing section. Here you see it on the whole aircraft against its path.', 'Vindtunnelen viser α på vingeprofilet. Her ser du den på hele flyet mot banen.'), ill: () => sv(`<line x1="20" y1="44" x2="180" y2="44" stroke="#8C9AA8" stroke-dasharray="4 3"/><line x1="40" y1="50" x2="180" y2="30" stroke="#6FD0D8" stroke-width="1.6"/><line x1="40" y1="56" x2="180" y2="16" stroke="#F0B440" stroke-width="1.6"/>` + tx(150, 14, 'θ', '#F0B440') + tx(160, 40, 'γ', '#6FD0D8')) },
    { k: 'lw', see: t2('Same speed, full thrust: the path tilts up, and the green lift arrow is now <b>shorter than the weight</b>.', 'Samme fart, full skyvekraft: banen vipper opp, og den grønne løftpilen er nå <b>kortere enn vekten</b>.'), v: 'forces', set: () => SCN.forces[1][1](), hl: 'lw', t: t2('In a climb, lift is less than weight', 'I stigning er løftet mindre enn vekten'), d: t2('Across the path only <b>W·cos γ</b> needs lifting; thrust carries the rest along the path.', 'På tvers av banen må bare <b>W·cos γ</b> løftes; skyvekraften bærer resten langs banen.'), dd: t2('The same holds in a straight descent: L = W·cos γ there too.', 'Det samme gjelder i rett nedstigning: også der er L = W·cos γ.'), ill: () => sv(`<g transform="rotate(-12 100 32)">${ACs}</g>` + ar(100, 30, 106, 6, '#71CC93') + ar(100, 30, 100, 60, '#E9EEF2') + tx(112, 12, 'L < W', '#71CC93')) },
    { grp: t2('Drag and speed', 'Motstand og fart'), sub: t2('two kinds of drag, one curve', 'to slag motstand, én kurve') },
    { k: 'parasite', see: t2('The dashed <b>blue</b> curve under the two aircraft: it rises steeply with speed.', 'Den stiplede <b>blå</b> kurven under de to flyene: den stiger bratt med farten.'), v: 'drag', set: () => SCN.drag[0][1](), hl: 'parasite', t: t2('Parasite drag', 'Parasittmotstand'), d: t2('Skin friction, form and interference drag. It grows with the <b>square of the speed</b>.', 'Friksjon, formmotstand og interferens. Den øker med <b>farten i annen</b>.'), dd: t2('Gear and flaps add a lot of it: try CONF FULL.', 'Hjul og flaps legger til mye av den: prøv CONF FULL.'), ill: () => sv(`<path d="M20,58 Q110,56 180,10" stroke="#7FB4E8" stroke-width="2.2" fill="none"/>` + tx(150, 32, 'Dp ∝ V²', '#7FB4E8')) },
    { k: 'induced', see: t2('The dashed <b>violet</b> curve: highest at low speed, falling as you go faster.', 'Den stiplede <b>fiolette</b> kurven: høyest ved lav fart, faller når du går fortere.'), v: 'drag', set: () => SCN.drag[0][1](), hl: 'induced', t: t2('Induced drag', 'Indusert motstand'), d: t2('The price of lift, from the wingtip vortices. It <b>falls with speed</b> and grows with weight squared.', 'Prisen for løft, fra vingetippvirvlene. Den <b>faller med farten</b> og øker med vekten i annen.'), dd: t2('Biggest slow and heavy: take-off, approach and holding.', 'Størst sakte og tungt: avgang, innflyging og venting.'), ill: () => sv(`<path d="M20,6 Q60,52 180,58" stroke="#B49CF0" stroke-width="2.2" fill="none"/>` + tx(110, 30, 'Di ∝ 1/V²', '#B49CF0')) },
    { k: 'vmd', see: t2('The amber line where the two dashed curves cross: the bottom of the white total drag curve, <b>VMD</b>.', 'Den gule linjen der de to stiplede kurvene krysser: bunnen av den hvite totalkurven, <b>VMD</b>.'), v: 'drag', set: () => SCN.drag[0][1](), hl: 'vmd', t: t2('Minimum drag speed VMD', 'Minste motstandsfart VMD'), d: t2('Where parasite and induced drag are equal the total is least: <b>VMD</b>, the speed of the best L/D.', 'Der parasitt- og indusert motstand er like, er summen minst: <b>VMD</b>, farten for beste L/D.'), dd: t2('It rises with mass (√m) and with flaps. On the Airbus, green dot is close to it.', 'Den øker med masse (√m) og med flaps. På Airbus ligger green dot nær den.'), ill: () => sv(`<path d="M20,8 Q60,62 100,46 T180,8" stroke="#fff" stroke-width="2.2" fill="none"/><line x1="86" y1="10" x2="86" y2="60" stroke="#F0B440" stroke-dasharray="3 3"/>` + tx(90, 16, 'VMD', '#F0B440')) },
    { k: 'speedstab', see: t2('A gust takes 10 kt off both. Watch the <b>speed tapes</b>: the left one comes back, the right one keeps falling.', 'Et vindkast tar 10 kt av begge. Følg <b>fartsbåndene</b>: det venstre kommer tilbake, det høyre fortsetter å falle.'), v: 'drag', set: () => { SCN.drag[1][1](); setTimeout(() => { const D = S.d; D.sa = D.va - 10; D.sb = D.vb - 10; D.gt = 0; D.gust = 1; dirty(); }, 900); }, hl: 'speedstab', t: t2('Speed stability: front and back side', 'Fartsstabilitet: forside og bakside'), d: t2('Above VMD a speed loss lowers drag and the speed returns. <b>Below VMD</b> it raises drag and the speed keeps falling.', 'Over VMD gir et fartstap mindre motstand, og farten kommer tilbake. <b>Under VMD</b> øker motstanden, og farten fortsetter å falle.'), dd: t2('The final approach is flown on the back side: autothrust or an active hand on the thrust levers.', 'Siste innflyging flys på baksiden: autothrust eller aktiv hånd på skyvhendlene.'), ill: () => sv(`<rect x="20" y="4" width="66" height="56" fill="rgba(236,106,87,.15)"/><path d="M20,8 Q60,62 100,46 T180,8" stroke="#fff" stroke-width="2" fill="none"/>` + tx(24, 14, L(t2('unstable', 'ustabil')), '#EC6A57') + tx(120, 56, L(t2('stable', 'stabil')), '#71CC93')) },
    { grp: t2('Climb and glide', 'Stigning og glid'), sub: t2('what the excess (or missing) thrust does', 'hva overskuddet (eller mangelen) på skyvekraft gjør') },
    { k: 'vx', see: t2('Watch the green <b>Vx</b> aircraft: the steepest climb, the only one that clears the ridge.', 'Følg det grønne <b>Vx</b>-flyet: den bratteste stigningen, det eneste som klarer fjellet.'), v: 'vxvy', set: () => SCN.vxvy[0][1](), hl: 'vx', t: t2('Vx: best angle', 'Vx: beste vinkel'), d: t2('The speed of the <b>most height per distance</b>: the largest excess thrust. It gets you over an obstacle close ahead.', 'Farten med <b>mest høyde per distanse</b>: størst overskuddsskyv. Den får deg over en hindring like foran.'), dd: t2('For a jet, whose thrust hardly changes with speed, Vx is close to VMD.', 'For et jetfly, der skyvekraften nesten ikke endres med farten, ligger Vx nær VMD.'), ill: () => sv(`<path d="M120,60 L150,18 L180,60Z" fill="#6E7C88"/><path d="M143,28 L150,18 L157,28Z" fill="#fff"/>` + ar(14, 60, 140, 8, '#71CC93', 2.4) + ar(14, 60, 140, 34, '#6FD0D8', 1.6) + tx(60, 22, 'Vx', '#71CC93') + tx(70, 52, 'Vy', '#6FD0D8')) },
    { k: 'vy', see: t2('Race to 3,000 ft: the cyan <b>Vy</b> aircraft gets there first, further from the runway.', 'Kappløp til 3000 ft: det cyan <b>Vy</b>-flyet kommer først, lenger fra banen.'), v: 'vxvy', set: () => SCN.vxvy[1][1](), hl: 'vy', t: t2('Vy: best rate', 'Vy: beste rate'), d: t2('The speed of the <b>most height per minute</b>: the largest excess power. Faster than Vx.', 'Farten med <b>mest høyde per minutt</b>: størst overskuddseffekt. Raskere enn Vx.'), dd: t2('Higher up both fall and come closer; at the absolute ceiling they meet and the climb is zero.', 'Høyere opp faller begge og nærmer seg hverandre; ved absolutt tak møtes de, og stigningen er null.'), ill: () => sv(`<line x1="10" y1="14" x2="190" y2="14" stroke="#fff" stroke-dasharray="4 3"/>` + ar(14, 60, 120, 16, '#71CC93', 1.6) + ar(14, 60, 186, 16, '#6FD0D8', 2.4) + tx(150, 32, 'Vy 1st', '#6FD0D8')) },
    { k: 'ld', see: t2('The green line at best glide speed reaches the runway; read <b>L/D</b> in its label.', 'Den grønne linjen med beste glidefart når banen; les <b>L/D</b> i etiketten.'), v: 'glide', set: () => SCN.glide[0][1](), hl: 'ld', t: t2('Glide ratio = L/D', 'Glidetall = L/D'), d: t2('Without thrust the distance per height is the <b>lift-to-drag ratio</b>, best at VMD.', 'Uten skyvekraft er distanse per høyde lik <b>løft-til-motstand-forholdet</b>, best ved VMD.'), dd: t2('An airliner glides about 16 to 1: roughly 2.6 NM per 1,000 ft.', 'Et trafikkfly glir rundt 16 til 1: omtrent 2,6 NM per 1000 ft.'), ill: () => sv(ar(20, 8, 172, 54, '#71CC93', 2.2) + `<rect x="170" y="54" width="24" height="4" fill="#9AA6B0"/>` + tx(90, 24, 'L/D ≈ 16', '#71CC93')) },
    { k: 'gwind', see: t2('A 40 kt headwind: every glide ends shorter over the ground. Read the distances in the labels.', '40 kt motvind: hvert glid ender kortere over bakken. Les distansene i etikettene.'), v: 'glide', set: () => SCN.glide[1][1](), hl: 'wind', t: t2('Wind and mass in the glide', 'Vind og masse i glidet'), d: t2('Wind changes the <b>ground</b> distance, not the glide through the air. Mass changes the speed, not the angle.', 'Vinden endrer distansen <b>over bakken</b>, ikke glidet gjennom luften. Massen endrer farten, ikke vinkelen.'), dd: t2('In a headwind fly a little faster than best glide; in a tailwind a little slower.', 'I motvind fly litt fortere enn beste glid; i medvind litt saktere.'), ill: () => sv(ar(20, 8, 150, 58, '#71CC93', 2) + ar(190, 16, 150, 16, '#6FD0D8', 2) + tx(150, 32, L(t2('headwind', 'motvind')), '#6FD0D8')) },
    { grp: t2('The turn', 'Svingen'), sub: t2('the lift tilts, so it must grow', 'løftet vippes, så det må bli større') },
    { k: 'n', see: t2('The box at the bottom right shows the aircraft from behind: the tilted <b>lift</b> must be longer than the weight.', 'Boksen nede til høyre viser flyet bakfra: det vippede <b>løftet</b> må være lengre enn vekten.'), v: 'turn', set: () => { Object.assign(S.t, { ias: 220, bank: 45, width: 3 }); }, hl: 'n', t: t2('Load factor in a turn', 'Lastfaktor i sving'), d: t2('The vertical part of the tilted lift must still carry the weight: <b>n = 1 / cos φ</b>.', 'Den loddrette delen av det vippede løftet må fortsatt bære vekten: <b>n = 1 / cos φ</b>.'), dd: t2('30°: 1.15 g · 45°: 1.41 g · 60°: 2 g.', '30°: 1,15 g · 45°: 1,41 g · 60°: 2 g.'), ill: () => sv(`<g transform="rotate(25 100 40)"><line x1="40" y1="40" x2="160" y2="40" stroke="#AEB9C3" stroke-width="4"/></g>` + ar(100, 40, 124, 4, '#71CC93', 2.4) + ar(100, 40, 100, 62, '#E9EEF2', 2)) },
    { k: 'vsturn', see: t2('Read <b>Stall speed</b> in the readout at the top: steep and slow, it is close to your speed.', 'Les <b>Stallfart</b> i avlesningen øverst: bratt og sakte ligger den nær farten din.'), v: 'turn', set: () => { Object.assign(S.t, { ias: 180, bank: 55, width: 3 }); }, hl: 'vsturn', t: t2('Stall speed in a turn', 'Stallfart i sving'), d: t2('More lift needed means a higher stall speed: <b>VS · √n</b>. At 60° of bank, 41 % higher.', 'Mer løft betyr høyere stallfart: <b>VS · √n</b>. Ved 60° krengning, 41 % høyere.'), dd: t2('A steep turn close to the ground at low speed is a classic loss-of-control trap.', 'En bratt sving nær bakken på lav fart er en klassisk felle for tap av kontroll.'), ill: () => sv(`<rect x="20" y="28" width="160" height="8" fill="#1B2633"/><rect x="20" y="28" width="96" height="8" fill="rgba(236,106,87,.6)"/><rect x="20" y="28" width="68" height="8" fill="rgba(236,106,87,.9)"/>` + tx(20, 22, 'VS 1 g', '#EC6A57') + tx(118, 52, 'VS 60°', '#EC6A57')) },
    { k: 'radius', see: t2('The dashed circle is the turn: at 250 kt and 30° it is too wide for the valley. Slow down or bank more.', 'Den stiplede sirkelen er svingen: ved 250 kt og 30° er den for vid for dalen. Sakk av eller krengn mer.'), v: 'turn', set: () => SCN.turn[0][1](), hl: 'radius', t: t2('Turn radius and rate', 'Svingradius og svingrate'), d: t2('At a given bank the <b>radius grows with V²</b>: slow down and bank more to turn in less space.', 'Ved en gitt krengning <b>øker radien med V²</b>: sakk av og krengn mer for å svinge på mindre plass.'), dd: t2('Rate 1 is 3 °/s, a full circle in 2 minutes: bank about TAS/10 + 7.', 'Rate 1 er 3 °/s, en full runde på 2 minutter: krengning omtrent TAS/10 + 7.'), ill: () => sv(`<rect x="0" y="0" width="40" height="64" fill="#8C98A2"/><rect x="160" y="0" width="40" height="64" fill="#8C98A2"/><path d="M130,64 L130,40 A30,30 0 0 0 70,40 L70,64" fill="none" stroke="#6FD0D8" stroke-dasharray="4 3" stroke-width="1.8"/>`) }
  ];
  function go(c) { setView(c.v); c.set(); S.hl = c.hl; S.hlT = performance.now(); S.play = true; S.x.t = 0; S.g.t = 0; tabs(); panel(); dirty(); }
  function renderKC() { if (!window.KCS || !el('kcGrid')) return; const RG = { lift: t2('Lift', 'Løft'), weight: t2('Weight', 'Vekt'), td: [t2('Thrust', 'Skyvekraft'), t2('Drag', 'Motstand')], steady: t2('All four forces balance', 'Alle fire kreftene er i balanse'), aoa: 'α', lw: t2('Lift is less than weight', 'Løftet er mindre enn vekten'),
      parasite: t2('parasite drag', 'parasittmotstand'), induced: t2('induced drag', 'indusert motstand'), vmd: 'VMD', speedstab: t2('Slower here means MORE drag', 'Saktere her betyr MER motstand'), vx: 'Vx', vy: 'Vy', ld: t2('Glide ratio', 'Glidetall'), gwind: t2('Headwind', 'Motvind'),
      n: t2('Load factor n', 'Lastfaktor n'), vsturn: t2('Stall speed in this turn', 'Stallfart i denne svingen'), radius: t2('Radius grows', 'Radien øker') };
    const rg = k => { const r = RG[k]; return Array.isArray(r) ? r.map(L) : L(r); };
    KCS.render(el('kcGrid'), KC.map(c => c.grp ? { grp: c.grp, sub: c.sub } : { k: c.k, t: c.t, d: c.d, dd: c.dd, ill: c.ill, click: () => go(c), to: '#flVp', get ring() { return rg(c.k); }, see: c.see })); }

  /* ================= try it ================= */
  const TASKS = [
    { q: t2('Hold 250 kt and push the thrust lever to 100 %. What happens?', 'Hold 250 kt og skyv skyvhendelen til 100 %. Hva skjer?'), a: [t2('The aircraft climbs at the same speed', 'Flyet stiger med samme fart'), t2('The aircraft accelerates in level flight', 'Flyet akselererer i vannrett flyging')], c: 0, e: t2('With the speed held by pitch, the extra thrust tilts the path up: sin γ = (T − D) / W.', 'Med farten holdt med pitch vipper ekstra skyvekraft banen opp: sin γ = (T − D) / W.'), set: () => go(KC.find(k => k.k === 'lw')) },
    { q: t2('In the drag view press Gust. Which aircraft gets its speed back by itself?', 'Trykk Vindkast i motstandsvisningen. Hvilket fly får farten tilbake av seg selv?'), a: [t2('The one on the front side (faster than VMD)', 'Det på forsiden (raskere enn VMD)'), t2('The one on the back side (slower than VMD)', 'Det på baksiden (saktere enn VMD)')], c: 0, e: t2('Slower on the front side means less drag, so the same thrust accelerates it back.', 'Saktere på forsiden betyr mindre motstand, så den samme skyvekraften akselererer det tilbake.'), set: () => go(KC.find(k => k.k === 'speedstab')) },
    { q: t2('A ridge is 4 NM ahead. Which speed gets you over it?', 'Et fjell ligger 4 NM foran. Hvilken fart får deg over det?'), a: [t2('Vx', 'Vx'), t2('Vy', 'Vy')], c: 0, e: t2('Vx gives the most height per mile. Vy gives more height per minute, but covers more ground doing it.', 'Vx gir mest høyde per nautisk mil. Vy gir mer høyde per minutt, men flyr lenger mens den gjør det.'), set: () => go(KC.find(k => k.k === 'vx')) },
    { q: t2('Gliding to the runway with a 40 kt headwind: should you fly faster or slower than best glide?', 'Glid mot banen med 40 kt motvind: bør du fly fortere eller saktere enn beste glid?'), a: [t2('A little faster', 'Litt fortere'), t2('A little slower', 'Litt saktere')], c: 0, e: t2('Try it with Your speed: a few knots faster spends less time in the headwind and stretches the ground distance.', 'Prøv med Din fart: noen knop fortere gir mindre tid i motvinden og lengre distanse over bakken.'), set: () => go(KC.find(k => k.k === 'gwind')) },
    { q: t2('At 250 kt and 30° the turn does not fit in the valley. Which helps most?', 'Ved 250 kt og 30° får ikke svingen plass i dalen. Hva hjelper mest?'), a: [t2('Slow down and bank more', 'Sakk av og krengn mer'), t2('Speed up so the turn is quicker', 'Øk farten så svingen går raskere')], c: 0, e: t2('The radius is V² / (g·tan φ): less speed and more bank both shrink it. Watch the stall speed as you do.', 'Radien er V² / (g·tan φ): mindre fart og mer krengning gjør den mindre. Følg med på stallfarten mens du gjør det.'), set: () => go(KC.find(k => k.k === 'radius')) }];
  let ti = 0; const tAns = {};
  function tryIt() { const b = el('tstep'); if (!b) return; const q = TASKS[ti], an = tAns[ti];
    b.innerHTML = `<div class="th"><span class="n">${L(t2('Task', 'Oppgave'))} ${ti + 1} ${L(t2('of', 'av'))} ${TASKS.length}</span><span class="dots">${TASKS.map((_, i) => `<button type="button" data-j="${i}" class="${i === ti ? 'on' : ''}" aria-label="${i + 1}"></button>`).join('')}</span></div>
      <p class="q">${L(q.q)}</p><div class="opts">${q.a.map((a, i) => `<button type="button" data-a="${i}" class="${an != null ? (i === q.c ? 'right' : i === an ? 'wrong' : '') : ''}">${L(a)}</button>`).join('')}</div>
      <span class="fb${an === q.c ? ' ok' : ''}">${an != null ? L(q.e) : ''}</span>
      <div class="nav"><button type="button" class="btn sm" data-s="1">${L(t2('Set it up in the model ↑', 'Still det inn i modellen ↑'))}</button><span class="sp"></span><button type="button" class="btn sm ghost" data-p="1" ${ti ? '' : 'disabled'}>← ${L(t2('Previous', 'Forrige'))}</button><button type="button" class="btn sm ghost" data-n="1" ${ti < TASKS.length - 1 ? '' : 'disabled'}>${L(t2('Next', 'Neste'))} →</button></div>`; }
  function bindTry() { const b = el('tstep'); if (!b) return; b.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.j != null) ti = +d.j; if (d.a != null) tAns[ti] = +d.a; if (d.p) ti = Math.max(0, ti - 1); if (d.n) ti = Math.min(TASKS.length - 1, ti + 1); if (d.s) { TASKS[ti].set(); el('flVp').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } tryIt(); }); }

  /* ================= key points + quiz ================= */
  function debrief() { const T = [t2('<b>Steady flight is balance.</b> Level: L = W and T = D. Any leftover force changes the speed or bends the path.', '<b>Jevn flyging er balanse.</b> Vannrett: L = W og T = D. En kraft til overs endrer farten eller krummer banen.'),
      t2('<b>Pitch sets the speed, thrust sets the climb.</b> At a fixed speed, excess thrust is a climb: sin γ = (T − D)/W.', '<b>Pitch bestemmer farten, skyvekraften stigningen.</b> Ved fast fart er overskuddsskyv stigning: sin γ = (T − D)/W.'),
      t2('<b>Drag is least at VMD.</b> Below it, on the back side, a speed loss raises drag: the speed is unstable.', '<b>Motstanden er minst ved VMD.</b> Under den, på baksiden, øker et fartstap motstanden: farten er ustabil.'),
      t2('<b>Vx clears the obstacle, Vy wins the race to altitude.</b> Vx < Vy; both fall with height, mass and flaps.', '<b>Vx klarer hindringen, Vy vinner kappløpet til høyden.</b> Vx < Vy; begge faller med høyde, masse og flaps.'),
      t2('<b>Glide at VMD: distance = height × L/D.</b> Wind changes the ground distance, mass only the speed.', '<b>Glid på VMD: distanse = høyde × L/D.</b> Vinden endrer distansen over bakken, massen bare farten.'),
      t2('<b>In a turn the lift tilts and must grow:</b> n = 1/cos φ, the stall speed rises with √n, the radius with V².', '<b>I en sving vippes løftet og må bli større:</b> n = 1/cos φ, stallfarten øker med √n, radien med V².')];
    if (el('take')) el('take').innerHTML = T.map(s => `<li>${L(s)}</li>`).join('');
    const m = el('maid'); if (m) m.innerHTML = `<span class="k">${L(t2('The one thing to remember', 'Det ene å huske'))}</span><b>${L(t2('Pitch for speed, thrust for climb, and never let the speed fall onto the back side unwatched.', 'Pitch for fart, skyvekraft for stigning, og la aldri farten falle ned på baksiden uten at du følger med.'))}</b>`; }
  function quiz() { if (!window.LAB || !LAB.quiz || !el('qbox')) return;
    const Q = [
      { q: t2('In a steady straight climb at constant speed, lift is…', 'I en jevn, rett stigning med konstant fart er løftet …'), a: [t2('less than the weight: L = W·cos γ', 'mindre enn vekten: L = W·cos γ'), t2('more than the weight', 'større enn vekten'), t2('equal to the weight', 'lik vekten'), t2('equal to the thrust', 'lik skyvekraften')], c: 0, e: t2('Across the path only W·cos γ needs lifting. Along it, thrust balances drag plus W·sin γ.', 'På tvers av banen må bare W·cos γ løftes. Langs den balanserer skyvekraften motstand pluss W·sin γ.') },
      { q: t2('At a fixed speed, the pilot adds thrust. The aircraft…', 'Ved fast fart legger flygeren på skyvekraft. Flyet …'), a: [t2('climbs', 'stiger'), t2('accelerates in level flight', 'akselererer i vannrett flyging'), t2('descends', 'synker'), t2('turns', 'svinger')], c: 0, e: t2('With the speed held by pitch, the excess thrust tilts the path up.', 'Med farten holdt med pitch vipper overskuddsskyvet banen opp.') },
      { q: t2('Which drag falls as the speed increases?', 'Hvilken motstand faller når farten øker?'), a: [t2('Induced drag', 'Indusert motstand'), t2('Parasite drag', 'Parasittmotstand'), t2('Wave drag', 'Bølgemotstand'), t2('Interference drag', 'Interferensmotstand')], c: 0, e: t2('Induced drag ∝ W²/V²: at higher speed less CL is needed.', 'Indusert motstand ∝ W²/V²: ved høyere fart trengs mindre CL.') },
      { q: t2('At VMD…', 'Ved VMD …'), a: [t2('parasite and induced drag are equal and L/D is at its best', 'er parasitt- og indusert motstand like og L/D best'), t2('the rate of climb is greatest', 'er stigehastigheten størst'), t2('induced drag is zero', 'er indusert motstand null'), t2('the aircraft is on the back side', 'er flyet på baksiden')], c: 0, e: t2('Total drag is least where the falling and rising parts are equal.', 'Total motstand er minst der den fallende og den stigende delen er like.') },
      { q: t2('Which speed gives the most height over the shortest distance?', 'Hvilken fart gir mest høyde over kortest distanse?'), a: [t2('Vx', 'Vx'), t2('Vy', 'Vy'), t2('VMO', 'VMO'), t2('VS', 'VS')], c: 0, e: t2('Vx: steepest angle (max excess thrust). Vy: highest rate (max excess power).', 'Vx: brattest vinkel (maks overskuddsskyv). Vy: høyest rate (maks overskuddseffekt).') },
      { q: t2('Two identical aircraft glide at best glide speed from the same height; one is heavier. In still air the heavier one…', 'To like fly glir med beste glidefart fra samme høyde; det ene er tyngre. I stille luft vil det tyngre …'), a: [t2('glides the same distance, faster', 'gli like langt, men fortere'), t2('glides further', 'gli lenger'), t2('glides less far', 'gli kortere'), t2('glides the same distance at the same speed', 'gli like langt med samme fart')], c: 0, e: t2('L/D does not depend on mass; the best glide speed rises with √mass.', 'L/D avhenger ikke av massen; beste glidefart øker med √masse.') },
      { q: t2('In a level turn at 60° of bank, the load factor is…', 'I en vannrett sving med 60° krengning er lastfaktoren …'), a: [t2('2', '2'), t2('1.41', '1,41'), t2('1.15', '1,15'), t2('3', '3')], c: 0, e: t2('n = 1/cos 60° = 2, and the stall speed rises by √2: about 41 %.', 'n = 1/cos 60° = 2, og stallfarten øker med √2: omtrent 41 %.') },
      { q: t2('Below VMD, a small loss of speed with the thrust unchanged…', 'Under VMD vil et lite fartstap med uendret skyvekraft …'), a: [t2('raises drag, so the speed keeps falling', 'øke motstanden, så farten fortsetter å falle'), t2('lowers drag, so the speed comes back', 'minske motstanden, så farten kommer tilbake'), t2('has no effect on drag', 'ikke påvirke motstanden'), t2('makes the aircraft climb', 'få flyet til å stige')], c: 0, e: t2('On the back side induced drag dominates and rises as you slow down.', 'På baksiden dominerer indusert motstand og øker når du sakker av.') }];
    LAB.quiz(el('qbox'), 'forces', () => LAB.shuffle(Q.map(q => ({ q: q.q, a: q.a, c: q.c, e: q.e }))), 8); }

  /* ================= boot ================= */
  function boot() {
    S.f.lev = levelLev(); resize(); tabs(); panel(); bind(); renderKC(); tryIt(); bindTry(); debrief(); quiz();
    if (el('kin')) el('kin').innerHTML = L(t2('Four forces act on every aircraft: lift, weight, thrust and drag. Each card sets the lab up and points at the thing it names.', 'Fire krefter virker på hvert fly: løft, vekt, skyvekraft og motstand. Hvert kort stiller labben inn og peker på det det handler om.'));
    if (el('xLead')) el('xLead').innerHTML = L(t2('One aircraft, five views. <b>The four forces</b>: what holds it up. <b>Drag and speed</b>: why the approach speed needs watching. <b>Vx and Vy</b>: the climb that clears the ridge and the one that wins the race. <b>Glide</b>: reaching the runway with no engines. <b>The turn</b>: turning back in a valley.', 'Ett fly, fem visninger. <b>De fire kreftene</b>: det som holder det oppe. <b>Motstand og fart</b>: hvorfor innflygingsfarten må følges. <b>Vx og Vy</b>: stigningen som klarer fjellet og den som vinner kappløpet. <b>Glid</b>: nå banen uten motorer. <b>Svingen</b>: snu i en dal.'));
    if (el('tryLead')) el('tryLead').textContent = L(t2('Five short tasks, one at a time. Set each up in the model and see for yourself.', 'Fem korte oppgaver, én om gangen. Still hver av dem inn i modellen og se selv.'));
    if (el('foot')) el('foot').textContent = L(t2('Teaching model of an A320-class jet: S 122.6 m², CD0 0.024, k 0.043, CLmax 1.45 clean; max climb thrust 2 × 95 kN at sea level, ISA; IAS treated as EAS. Heights in the side views are exaggerated (shown in the readout). Not AFM, FCOM or performance data.', 'Opplæringsmodell av en jet i A320-klassen: S 122,6 m², CD0 0,024, k 0,043, CLmax 1,45 rent; maks stigeskyv 2 × 95 kN ved havnivå, ISA; IAS behandlet som EAS. Høydene i sidevisningene er overdrevet (vist i avlesningen). Ikke AFM-, FCOM- eller ytelsesdata.'));
    if (window.LAB && LAB.reset) LAB.reset(() => { Object.assign(S, { m: 64, cfg: 'clean', hl: '' }); Object.assign(S.f, { alt: 8000, ias: 250, ph: 'level', mag: 1, ang: 1 }); S.f.lev = levelLev(); Object.assign(S.d, { va: 250, vb: 140, gust: -1 }); Object.assign(S.x, { mode: 'ridge', dR: 4, alt: 0, you: 230, t: 0 }); Object.assign(S.g, { h: 10000, dist: 0, wind: 0, you: 0, t: 0 }); Object.assign(S.t, { ias: 250, bank: 30, width: 3, t: 0 }); panel(); dirty(); }, 'flVp');
    if (window.LAB && LAB.onLang) LAB.onLang(() => { tabs(); panel(); renderKC(); tryIt(); debrief(); lastSee = ''; dirty(); });
    dirty(); window.__fl = { S, go, KC, setView, solve, dirty };
  }
  if (window.LAB && LAB.start) { try { LAB.start('forces'); } catch (e) { console.error(e); } }
  boot();
})();
