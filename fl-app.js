/* NORDAP — Forces in flight: a flight-mechanics bench in the style of the CFD wind tunnel.
   One calculating model of an A320-class jet (teaching numbers, not AFM data) and five views of it:
   the four forces, drag and power, climb (Vx/Vy), descent and glide, and the turn.
   Every number on screen comes from the same steady-flight solution; key cards set the model up and point at the thing they name. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = (en, no) => (window.LAB && LAB.lang === 'no') ? no : en;
  const L = o => (o && typeof o === 'object') ? t(o.en, o.no) : o;
  const nf = (v, d = 0) => { const s = d < 0 ? (Math.round(v / 10 ** -d) * 10 ** -d).toFixed(0) : (Math.round(v * 10 ** d) / 10 ** d).toFixed(d); return t(s, s.replace('.', ',')).replace('-', '−'); };
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, G = 9.80665, KT = 0.514444, FT = 0.3048, FPM = 196.85;

  /* ---------------- the aircraft (A320-class teaching model) ---------------- */
  const AC = { S: 122.6, b: 34.1, T0: 95e3, n: 2, CLa: 0.094 /* per degree, 3D */ };
  const CFG = {
    clean: { cd0: 0.024, k: 0.043, clmax: 1.45, a0: -1.5, en: 'Clean', no: 'Rent' },
    conf2: { cd0: 0.048, k: 0.046, clmax: 2.10, a0: -6.5, en: 'CONF 2', no: 'CONF 2' },
    full: { cd0: 0.095, k: 0.049, clmax: 2.65, a0: -10.5, en: 'CONF FULL, gear down', no: 'CONF FULL, hjul ute' }
  };
  function isa(hft) {
    const h = hft * FT, T = h < 11000 ? 288.15 - 0.0065 * h : 216.65;
    const p = h < 11000 ? 101325 * Math.pow(T / 288.15, 5.25588) : 22632.1 * Math.exp(-(h - 11000) / 6341.6);
    return { T, p, rho: p / (287.05 * T), a: Math.sqrt(1.4 * 287.05 * T) };
  }
  /* max climb thrust, both engines: falls with density and with Mach */
  const tmax = (A, M) => AC.n * AC.T0 * Math.pow(A.rho / 1.225, 0.8) * (1 - 0.42 * M);
  const cdw = M => M > 0.74 ? 14 * Math.pow(M - 0.74, 3) : 0;   // wave drag, transonic
  /* steady flight: given speed, thrust and bank, the flight path that balances the forces */
  function solve(P, o) {
    o = Object.assign({}, P, o || {});
    const c = CFG[o.cfg], A = isa(o.alt), W = o.m * 1000 * G, Ve = o.ias * KT, V = Ve * Math.sqrt(1.225 / A.rho), M = V / A.a, q = 0.5 * A.rho * V * V;
    const n = 1 / Math.cos(o.bank * D2R), Tav = tmax(A, M); let T = o.thr == null ? Tav * o.lev / 100 : o.thr;
    let g = 0, CL = 0, CD = 0, Dp = 0, Di = 0;
    for (let i = 0; i < 6; i++) {
      CL = n * W * Math.cos(g) / (q * AC.S); CD = c.cd0 + cdw(M) + c.k * CL * CL;
      Dp = q * AC.S * (c.cd0 + cdw(M)); Di = q * AC.S * c.k * CL * CL;
      if (o.level) { T = Dp + Di; g = 0; continue; }
      const s = (T - Dp - Di) / W; g = Math.asin(Math.max(-0.6, Math.min(0.6, s)));
    }
    const D = Dp + Di, Lf = CL * q * AC.S, al = CL / AC.CLa + c.a0, vs1 = Math.sqrt(2 * W / (1.225 * AC.S * c.clmax)) / KT;
    return { o, c, A, W, V, Ve, M, q, n, T, Tav, CL, CD, Dp, Di, D, L: Lf, g, gd: g * R2D, al, th: g * R2D + al, roc: V * Math.sin(g) * FPM, ld: Lf / D,
      vs: vs1, vsn: vs1 * Math.sqrt(n), stall: CL > c.clmax, gs: V * Math.cos(g) / KT };
  }
  /* reference speeds at a mass/altitude/config (as IAS, kt) */
  function refs(P) {
    const c = CFG[P.cfg], W = P.m * 1000 * G, ve = cl => Math.sqrt(2 * W / (1.225 * AC.S * cl)) / KT;
    const vmd = ve(Math.sqrt(c.cd0 / c.k)), vmp = ve(Math.sqrt(3 * c.cd0 / c.k)), vs = ve(c.clmax);
    let vx = vmd, vy = vmd, gx = -9, ry = -9e9;
    for (let v = Math.ceil(vs * 1.1); v <= vmo(P); v += 1) { const r = solve(P, { ias: v, bank: 0, lev: 100 }); if (r.g > gx) { gx = r.g; vx = v; } if (r.roc > ry) { ry = r.roc; vy = v; } }
    return { vmd, vmp, vs, vx, vy, gx, ry };
  }
  const vmo = P => { const A = isa(P.alt), ve = 0.82 * A.a * Math.sqrt(A.rho / 1.225) / KT; return Math.min(350, Math.floor(ve)); };

  /* ---------------- state ---------------- */
  const S = { node: 'forces', cfg: 'clean', m: 64, alt: 10000, ias: 250, lev: 75, bank: 0, wind: 0, mag: 1, hl: '', hlT: 0, dmode: 'd', gl: 'best' };
  const P = () => ({ cfg: S.cfg, m: S.m, alt: S.alt, ias: S.ias, lev: S.lev, bank: S.node === 'turn' ? S.bank : 0 });

  /* ---------------- canvas ---------------- */
  let cv, x, W = 0, H = 0, dpr = 1, raf = 0;
  const dirty = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  function resize() { const r = $('flvp').getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); dirty(); }
  const C = { bg: '#0E151C', grid: 'rgba(200,215,225,.07)', ink: '#DCE4EC', dim: '#8C9AA8', L: '#71CC93', W: '#E9EEF2', T: '#7FB4E8', D: '#EC6A57', amb: '#F0B440', cyan: '#6FD0D8', vio: '#B49CF0', body: '#AEB9C3' };
  const pulse = () => 0.55 + 0.45 * Math.sin(performance.now() / 260);
  const lit = k => S.hl === k;
  function line(a, b, col, w, dash) { x.save(); x.setLineDash(dash || []); x.lineCap = 'round'; x.strokeStyle = col; x.lineWidth = w || 1.5; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore(); }
  function arrow(a, b, col, w, k) {
    const on = k && lit(k), lw = (w || 3) * (on ? 1.5 : 1), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy); if (m < 2) return;
    const ux = dx / m, uy = dy / m, hd = Math.min(14 + lw, m * 0.45);
    if (on) { x.save(); x.globalAlpha = 0.3 * pulse(); line(a, b, col, lw * 4); x.restore(); }
    x.save(); x.strokeStyle = 'rgba(6,10,14,.7)'; x.lineWidth = lw + 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] - ux * hd * .6, b[1] - uy * hd * .6); x.stroke();
    x.strokeStyle = col; x.lineWidth = lw; x.stroke();
    x.fillStyle = col; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - ux * hd - uy * hd * .45, b[1] - uy * hd + ux * hd * .45); x.lineTo(b[0] - ux * hd + uy * hd * .45, b[1] - uy * hd - ux * hd * .45); x.closePath(); x.fill(); x.restore();
  }
  function txt(s, px, py, o) { o = o || {}; x.save(); x.font = `${o.w || 600} ${o.size || 12.5}px ${o.mono ? 'ui-monospace,SFMono-Regular,Menlo,monospace' : '"Public Sans",system-ui,sans-serif'}`; x.textAlign = o.al || 'left'; x.textBaseline = o.bl || 'middle'; if (o.halo !== false) { x.lineWidth = 4; x.strokeStyle = 'rgba(14,21,28,.9)'; x.strokeText(s, px, py); } x.fillStyle = o.col || C.ink; x.fillText(s, px, py); x.restore(); }
  function pill(s, px, py, col, k, al) {
    const on = k && lit(k); x.save(); x.font = `700 ${on ? 14.5 : 13}px "Public Sans",system-ui,sans-serif`; const tw = x.measureText(s).width + 16, th = on ? 26 : 23;
    let x0 = al === 'right' ? px - tw : al === 'left' ? px : px - tw / 2; x0 = Math.max(4, Math.min(W - tw - 4, x0));
    x.fillStyle = 'rgba(13,20,27,.94)'; x.strokeStyle = col; x.lineWidth = on ? 2.4 : 1.3; x.beginPath(); x.roundRect ? x.roundRect(x0, py - th / 2, tw, th, th / 2) : x.rect(x0, py - th / 2, tw, th); x.fill(); x.stroke();
    if (on) { x.globalAlpha = .5 * pulse(); x.lineWidth = 6; x.stroke(); x.globalAlpha = 1; }
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, x0 + tw / 2, py + 1); x.restore();
  }
  /* the white "where to look" callout used across the labs: ring on the point, leader, two-line box */
  function callout(p, bx, by, t1, t2, col) {
    x.save(); x.strokeStyle = 'rgba(6,10,14,.7)'; x.lineWidth = 5; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(bx, by); x.stroke(); x.strokeStyle = col; x.lineWidth = 2.2; x.stroke();
    x.lineWidth = 3; x.globalAlpha = .55 + .45 * pulse(); x.beginPath(); x.arc(p[0], p[1], 12, 0, 7); x.stroke(); x.globalAlpha = 1; x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], 4, 0, 7); x.fill();
    x.font = '700 13.5px "Public Sans",system-ui,sans-serif'; const w1 = x.measureText(t1).width; x.font = '500 12px "Public Sans",system-ui,sans-serif'; const w2 = t2 ? x.measureText(t2).width : 0, bw = Math.max(w1, w2) + 22, bh = t2 ? 44 : 26;
    const x0 = Math.max(6, Math.min(W - bw - 6, bx < p[0] ? bx - bw : bx)), y0 = Math.max(6, Math.min(H - bh - 6, by - bh / 2));
    x.fillStyle = 'rgba(255,255,255,.97)'; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(x0, y0, bw, bh, 5) : x.rect(x0, y0, bw, bh); x.fill(); x.stroke();
    x.fillStyle = '#0E151C'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 13.5px "Public Sans",system-ui,sans-serif'; x.fillText(t1, x0 + 11, y0 + (t2 ? 14 : 13));
    if (t2) { x.fillStyle = '#3A4650'; x.font = '500 12px "Public Sans",system-ui,sans-serif'; x.fillText(t2, x0 + 11, y0 + 31); } x.restore();
  }
  function arcAng(c, r, a1, a2, col, k, lab, lp) {
    const on = k && lit(k); let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    x.save(); x.fillStyle = col; x.globalAlpha = on ? .25 + .2 * pulse() : .2; x.beginPath(); x.moveTo(c[0], c[1]); x.arc(c[0], c[1], r, a1, a1 + d, d < 0); x.closePath(); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = col; x.lineWidth = on ? 3.6 : 2.4; x.beginPath(); x.arc(c[0], c[1], r, a1, a1 + d, d < 0); x.stroke(); x.restore();
    if (lab) { const m = a1 + d / 2, ax = c[0] + Math.cos(m) * r, ay = c[1] + Math.sin(m) * r; if (lp) { line([ax, ay], lp, col, 1.3); pill(lab, lp[0], lp[1], col, k, lp[2]); } else pill(lab, ax + Math.cos(m) * 26, ay + Math.sin(m) * 26, col, k); }
  }
  /* the aircraft, side view, nose to the right; s = length in px, ang = pitch (rad, nose up +) */
  const SIDE = [[.5, 0], [.47, .035], [.4, .06], [.28, .068], [-.3, .068], [-.42, .06], [-.47, .2], [-.52, .2], [-.5, .045], [-.5, .0], [-.42, -.035], [-.3, -.06], [.3, -.06], [.42, -.045], [.49, -.02]];
  function plane(c, s, ang, alpha) {
    x.save(); x.translate(c[0], c[1]); x.rotate(-ang); x.globalAlpha = alpha == null ? 1 : alpha;
    x.fillStyle = '#C7D0D8'; x.strokeStyle = '#E9EEF2'; x.lineWidth = 1.2; x.beginPath(); SIDE.forEach((p, i) => i ? x.lineTo(p[0] * s, -p[1] * s) : x.moveTo(p[0] * s, -p[1] * s)); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#7F8C97'; x.beginPath(); x.moveTo(.12 * s, -.0 * s); x.lineTo(-.12 * s, -.0 * s); x.lineTo(-.2 * s, .03 * s); x.lineTo(.02 * s, .03 * s); x.closePath(); x.fill();           // wing root
    x.fillStyle = '#9AA6B0'; x.beginPath(); x.roundRect ? x.roundRect(.04 * s, .05 * s, .16 * s, .055 * s, .02 * s) : x.rect(.04 * s, .05 * s, .16 * s, .055 * s); x.fill();           // engine
    x.fillStyle = '#1E2A36'; for (let i = 0; i < 16; i++) x.fillRect((.3 - i * .042) * s, -.035 * s, .012 * s, .012 * s);
    x.fillStyle = '#9AA6B0'; x.beginPath(); x.moveTo(-.38 * s, -.03 * s); x.lineTo(-.5 * s, -.03 * s); x.lineTo(-.53 * s, -.05 * s); x.lineTo(-.43 * s, -.05 * s); x.closePath(); x.fill();       // tailplane
    x.restore();
  }
  /* rear view: wings span s, bank (rad, right wing down +) */
  function rear(c, s, bank) {
    x.save(); x.translate(c[0], c[1]); x.rotate(bank); x.lineJoin = 'round';
    const out = (f, col) => { x.fillStyle = col || '#C7D0D8'; x.strokeStyle = '#0E151C'; x.lineWidth = 2; f(); x.fill(); x.stroke(); };
    out(() => { x.beginPath(); x.moveTo(-s * .2, -s * .07); x.lineTo(s * .2, -s * .07); x.lineTo(s * .2, -s * .052); x.lineTo(-s * .2, -s * .052); x.closePath(); }, '#AEB9C3');
    [-1, 1].forEach(d => out(() => { x.beginPath(); x.moveTo(0, s * .0); x.lineTo(d * s * .5, -s * .045); x.lineTo(d * s * .5, -s * .025); x.lineTo(0, s * .06); x.closePath(); }));
    [-1, 1].forEach(d => { out(() => { x.beginPath(); x.moveTo(d * s * .19, s * .045); x.lineTo(d * s * .19, s * .06); x.stroke(); x.beginPath(); x.arc(d * s * .19, s * .095, s * .045, 0, 7); }); x.fillStyle = '#3A4650'; x.beginPath(); x.arc(d * s * .19, s * .095, s * .026, 0, 7); x.fill(); });
    out(() => { x.beginPath(); x.moveTo(-s * .02, -s * .07); x.lineTo(-s * .009, -s * .29); x.lineTo(s * .009, -s * .29); x.lineTo(s * .02, -s * .07); x.closePath(); }, '#AEB9C3');
    out(() => { x.beginPath(); x.arc(0, 0, s * .085, 0, 7); });
    x.fillStyle = '#56636E'; x.beginPath(); x.arc(0, 0, s * .03, 0, 7); x.fill();
    x.restore();
  }
  function grid(step) { x.save(); x.strokeStyle = C.grid; x.lineWidth = 1; for (let gx = (W / 2) % step; gx < W; gx += step) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); } for (let gy = (H / 2) % step; gy < H; gy += step) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); } x.restore(); }
  /* a chart frame; returns mapping helpers */
  function chart(r, xr, yr, o) {
    o = o || {}; const [cx0, cy0, cw, ch] = r, X = v => cx0 + (v - xr[0]) / (xr[1] - xr[0]) * cw, Y = v => cy0 + ch - (v - yr[0]) / (yr[1] - yr[0]) * ch;
    x.save(); x.fillStyle = 'rgba(20,29,39,.75)'; x.fillRect(cx0, cy0, cw, ch);
    x.strokeStyle = 'rgba(200,215,225,.08)'; x.lineWidth = 1;
    if (o.xs) for (let v = Math.ceil(xr[0] / o.xs) * o.xs; v <= xr[1]; v += o.xs) { x.beginPath(); x.moveTo(X(v), cy0); x.lineTo(X(v), cy0 + ch); x.stroke(); txt(o.xf ? o.xf(v) : nf(v), X(v), cy0 + ch + 12, { size: 10.5, mono: true, col: C.dim, al: 'center', halo: false }); }
    if (o.ys) for (let v = Math.ceil(yr[0] / o.ys) * o.ys; v <= yr[1] + 1e-9; v += o.ys) { x.beginPath(); x.moveTo(cx0, Y(v)); x.lineTo(cx0 + cw, Y(v)); x.stroke(); txt(o.yf ? o.yf(v) : nf(v), cx0 - 5, Y(v), { size: 10.5, mono: true, col: C.dim, al: 'right', halo: false }); }
    x.strokeStyle = 'rgba(220,230,238,.4)'; x.beginPath(); x.moveTo(cx0, cy0); x.lineTo(cx0, cy0 + ch); x.lineTo(cx0 + cw, cy0 + ch); x.stroke(); x.restore();
    if (o.xl) txt(o.xl, cx0 + cw, cy0 + ch + 26, { size: 11, col: C.dim, al: 'right', halo: false });
    if (o.yl) txt(o.yl, cx0, cy0 - 12, { size: 11, col: C.dim, halo: false });
    return { X, Y, r };
  }
  function curve(ch, f, x0, x1, col, w, dash) { x.save(); x.beginPath(); let on = false; for (let i = 0; i <= 120; i++) { const v = x0 + (x1 - x0) * i / 120, y = f(v); if (!isFinite(y)) { on = false; continue; } const px = ch.X(v), py = Math.max(ch.r[1] - 2, Math.min(ch.r[1] + ch.r[3] + 2, ch.Y(y))); on ? x.lineTo(px, py) : x.moveTo(px, py); on = true; } x.setLineDash(dash || []); x.strokeStyle = col; x.lineWidth = w || 2.4; x.stroke(); x.restore(); }

  /* ---------------- views ---------------- */
  const narrow = () => W < 620;
  function drawForces(r) {
    grid(40);
    const cx = narrow() ? W * .5 : W * .42, cy = H * .5, s = Math.min(W * (narrow() ? .62 : .46), H * .95), g = r.g, th = r.th * D2R, fl = Math.min(H * .3, 170);
    // horizon and flight path through the CG
    line([0, cy], [W, cy], 'rgba(233,238,242,.35)', 1.4, [10, 7]); txt(t('horizon', 'horisont'), 10, cy + 14, { col: C.dim, size: 11.5 });
    const pd = [Math.cos(g), -Math.sin(g)];
    line([cx - pd[0] * W, cy - pd[1] * W], [cx + pd[0] * W, cy + pd[1] * W], 'rgba(111,208,216,.75)', 2, [7, 6]);
    pill(t('flight path', 'flygebane') + (Math.abs(r.gd) > .05 ? ' γ ' + nf(r.gd, 1) + '°' : ''), cx + pd[0] * s * .78, cy + pd[1] * s * .78 - 20, C.cyan, 'gamma');
    plane([cx, cy], s, th);
    // angles at the tail: α (path → chord), γ (horizon → path), θ (horizon → nose)
    const ca = [cx - Math.cos(th) * s * .2, cy + Math.sin(th) * s * .2];
    // chord reference line through the CG
    line([cx - Math.cos(th) * s * .62, cy + Math.sin(th) * s * .62], [cx + Math.cos(th) * s * .62, cy - Math.sin(th) * s * .62], 'rgba(240,180,64,.8)', 1.6, [3, 4]);
    const rA = s * .5;
    arcAng([cx, cy], rA, -g, -th, C.amb, 'alpha', 'α ' + nf(r.al, 1) + '°', [cx + rA * 1.05, cy - rA * .62, 'left']);
    if (Math.abs(r.gd) > .2) arcAng([cx, cy], rA * .72, 0, -g, C.cyan, 'gamma', null);
    if (S.hl === 'theta' || S.hl === 'alpha') arcAng([cx, cy], rA * 1.2, 0, -th, C.vio, 'theta', t('pitch θ ', 'pitch θ ') + nf(r.th, 1) + '° = γ + α', [cx + rA * 1.25, cy - rA * .98, 'left']);
    if (S.hl === 'alpha') { const m = -(g + th) / 2; callout([cx + Math.cos(m) * rA, cy + Math.sin(m) * rA], cx + rA * .3, cy + rA * .75, t('Angle of attack α = ', 'Angrepsvinkel α = ') + nf(r.al, 1) + '°', t('between the chord (amber) and the flight path (cyan)', 'mellom korden (gul) og flygebanen (cyan)'), C.amb); }
    // forces from the CG, to scale (lift and weight: fl per weight; thrust and drag magnified)
    const k = fl / r.W, mg = S.mag ? 4 : 1, ln = [-Math.sin(g), -Math.cos(g)];
    const Lp = [cx + ln[0] * r.L * k, cy + ln[1] * r.L * k], Wp = [cx, cy + r.W * k], Tp = [cx + pd[0] * r.T * k * mg, cy + pd[1] * r.T * k * mg], Dp = [cx - pd[0] * r.D * k * mg, cy - pd[1] * r.D * k * mg];
    arrow([cx, cy], Lp, C.L, 3.4, 'lift'); arrow([cx, cy], Wp, C.W, 3.4, 'weight'); arrow([cx, cy], Tp, C.T, 3.2, 'thrust'); arrow([cx, cy], Dp, C.D, 3.2, 'drag');
    pill(t('lift', 'løft') + ' ' + nf(r.L / 1000) + ' kN', Lp[0], Lp[1] - 16, C.L, 'lift');
    pill(t('weight', 'vekt') + ' ' + nf(r.W / 1000) + ' kN', Wp[0], Wp[1] + 16, C.W, 'weight');
    { const tl = [cx + pd[0] * s * .6, cy + pd[1] * s * .6 + 54], dl = [cx - pd[0] * s * .6, cy - pd[1] * s * .6 + 54];
      line(Tp, [tl[0], tl[1] - 10], 'rgba(127,180,232,.7)', 1.2); line(Dp, [dl[0], dl[1] - 10], 'rgba(236,106,87,.7)', 1.2);
      pill(t('thrust', 'skyvekraft') + ' ' + nf(r.T / 1000) + ' kN', tl[0], tl[1], C.T, 'thrust'); pill(t('drag', 'motstand') + ' ' + nf(r.D / 1000) + ' kN', dl[0], dl[1], C.D, 'drag'); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 4.5, 0, 7); x.fill(); x.strokeStyle = '#0E151C'; x.lineWidth = 1.5; x.stroke();
    if (S.mag) txt(t('thrust and drag drawn ×4', 'skyvekraft og motstand tegnet ×4'), W - 10, 16, { al: 'right', size: 11, col: C.dim });
    // the force balance: weight split along and across the path
    if (!narrow()) {
      const bx = W - 190, by = H - 150, bw = 176, bh = 138; x.save(); x.fillStyle = 'rgba(13,20,27,.92)'; x.strokeStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw, bh, 6) : x.rect(bx, by, bw, bh); x.fill(); x.stroke(); x.restore();
      txt(t('Balance along the path', 'Balanse langs banen'), bx + 10, by + 14, { size: 11.5, w: 700 });
      const row = (i, a, b, col) => { txt(a, bx + 10, by + 36 + i * 22, { size: 12, col }); txt(b, bx + bw - 10, by + 36 + i * 22, { size: 12, mono: true, al: 'right', col }); };
      row(0, 'L', nf(r.L / 1000) + ' kN', C.L); row(1, 'W·cos γ', nf(r.W * Math.cos(g) / 1000) + ' kN', C.W); row(2, 'T', nf(r.T / 1000) + ' kN', C.T); row(3, 'D + W·sin γ', nf((r.D + r.W * Math.sin(g)) / 1000) + ' kN', C.D);
      txt(Math.abs(r.gd) < .15 ? t('level: L = W, T = D', 'vannrett: L = W, T = D') : r.g > 0 ? t('climb: L < W, T > D', 'stigning: L < W, T > D') : t('descent: L < W, T < D', 'nedstigning: L < W, T < D'), bx + 10, by + bh - 12, { size: 11.5, col: C.amb, w: 700 });
    }
    // callouts for the highlighted concept
    if (S.hl === 'steady') callout([cx, cy], cx + 120, cy + 110, t('All four forces balance', 'Alle fire kreftene er i balanse'), t('no net force: steady speed and steady path', 'ingen netto kraft: jevn fart og jevn bane'), C.amb);
    if (S.hl === 'lw') callout(Lp, Lp[0] + 90, Lp[1] + 20, t('Lift < weight in a climb', 'Løft < vekt i stigning'), 'L = W·cos γ = ' + nf(r.W * Math.cos(g) / 1000) + ' kN  (W ' + nf(r.W / 1000) + ' kN)', C.L);
    if (S.hl === 'tclimb') callout(Tp, Tp[0] + 40, Tp[1] - 70, t('Thrust carries part of the weight', 'Skyvekraften bærer en del av vekten'), 'T = D + W·sin γ', C.T);
  }

  function drawDrag(r) {
    const P0 = P(), R = refs(P0), v0 = Math.max(100, Math.floor(R.vs * .9)), v1 = 360, pw = S.dmode === 'p';
    const W0 = r.W, c = r.c, q0 = v => 0.5 * 1.225 * (v * KT) ** 2;
    const fP = v => q0(v) * AC.S * c.cd0 / 1000, fI = v => c.k * W0 * W0 / (q0(v) * AC.S) / 1000, fT = v => fP(v) + fI(v);
    const tav = v => { const A = isa(S.alt), V = v * KT * Math.sqrt(1.225 / A.rho); return tmax(A, V / A.a) / 1000; };
    const tas = v => v * Math.sqrt(1.225 / isa(S.alt).rho) * KT;
    const f = pw ? (g => v => g(v) * tas(v) / 1000) : (g => g);   // power in MW
    const ymax = pw ? Math.max(f(fT)(v0), f(fT)(v1)) * 1.6 : Math.max(fT(v0), fT(v1)) * 1.6;
    const m = narrow() ? [44, 56, 14, 64] : [60, 70, 26, 56], cr = [m[0], m[1], W - m[0] - m[2], H - m[1] - m[3]];
    const ch = chart(cr, [v0, v1], [0, ymax], { xs: 50, ys: pw ? (ymax > 30 ? 10 : 5) : (ymax > 200 ? 50 : 20), xl: t('indicated airspeed (kt)', 'indikert fart (kt)'), yl: pw ? t('power (MW)', 'effekt (MW)') : t('drag and thrust (kN)', 'motstand og skyvekraft (kN)') });
    // the back side shaded
    const vb = pw ? R.vmp : R.vmd; x.save(); x.fillStyle = 'rgba(236,106,87,.08)'; x.fillRect(ch.X(v0), cr[1], ch.X(vb) - ch.X(v0), cr[3]); x.restore();
    txt(t('back side: speed unstable', 'baksiden: ustabil fart'), ch.X(v0) + 8, cr[1] + 14, { size: 11.5, col: C.D, w: 700 });
    txt(t('front side: speed stable', 'forsiden: stabil fart'), ch.X(vb) + 8, cr[1] + 14, { size: 11.5, col: C.L, w: 700 });
    curve(ch, f(fP), v0, v1, C.T, 2, [6, 4]); curve(ch, f(fI), v0, v1, C.vio, 2, [6, 4]); curve(ch, f(fT), v0, v1, '#fff', 3);
    curve(ch, f(tav), v0, v1, C.L, 2.2, [2, 4]);
    const lab = (v, fn, s, col, k, dy) => pill(s, ch.X(v), ch.Y(fn(v)) + (dy || -16), col, k);
    lab(v1 - 30, f(fP), t('parasite', 'parasitt'), C.T, 'parasite'); lab(v0 + 22, f(fI), t('induced', 'indusert'), C.vio, 'induced', -18);
    lab(v1 - 70, f(fT), pw ? t('power required', 'nødvendig effekt') : t('total drag', 'total motstand'), '#fff', 'total', -18);
    if (f(tav)(v1 - 120) < ymax * .95) lab(v1 - 120, f(tav), pw ? t('power available', 'tilgjengelig effekt') : t('max climb thrust', 'maks stigeskyv'), C.L, 'tav', -16); else txt((pw ? t('power available ', 'tilgjengelig effekt ') : t('max climb thrust ', 'maks stigeskyv ')) + nf(f(tav)(S.ias)) + (pw ? ' MW' : ' kN') + ' ↑', cr[0] + cr[2] - 8, cr[1] + 36, { al: 'right', size: 11.5, col: C.L, w: 700 });
    // reference speeds
    const vm = (v, s, col, k, row) => { const X = ch.X(v); line([X, cr[1] + 26], [X, cr[1] + cr[3]], col, 1.4, [4, 4]); pill(s, X, cr[1] + cr[3] - 14 - (row || 0) * 28, col, k); };
    vm(R.vs, 'VS ' + nf(R.vs), C.D, 'vs', 0); vm(R.vmp, 'VMP ' + nf(R.vmp), C.cyan, 'vmp', 1); vm(R.vmd, 'VMD ' + nf(R.vmd), C.amb, 'vmd', 0);
    // you
    const yv = f(fT)(S.ias), px = ch.X(S.ias), py = ch.Y(yv); x.save(); x.fillStyle = C.amb; x.strokeStyle = '#0E151C'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); x.stroke(); x.restore();
    const dd = f(fT)(S.ias - 10) - yv;
    txt(t('you', 'du') + ' ' + nf(S.ias) + ' kt', px + 12, py - 14, { col: C.amb, w: 700 });
    // split bar parasite / induced at your speed
    const pp = fP(S.ias), ii = fI(S.ias), tot = pp + ii, bw = Math.min(260, cr[2] * .45), bx = cr[0] + cr[2] - bw - 8, by = cr[1] + 56;
    x.save(); x.fillStyle = 'rgba(13,20,27,.9)'; x.fillRect(bx - 8, by - 8, bw + 16, 46); x.fillStyle = C.T; x.fillRect(bx, by + 12, bw * pp / tot, 10); x.fillStyle = C.vio; x.fillRect(bx + bw * pp / tot, by + 12, bw * ii / tot, 10); x.restore();
    txt(t('at your speed', 'ved din fart') + ': ' + t('parasite', 'parasitt') + ' ' + nf(pp / tot * 100) + ' % · ' + t('induced', 'indusert') + ' ' + nf(ii / tot * 100) + ' %', bx, by + 2, { size: 11, col: C.ink });
    // callouts
    if (S.hl === 'vmd') callout([ch.X(R.vmd), ch.Y(f(fT)(R.vmd))], ch.X(R.vmd) + 60, ch.Y(f(fT)(R.vmd)) - 80, t('Minimum drag speed VMD', 'Minste motstands fart VMD'), t('parasite = induced here; best L/D, best glide', 'parasitt = indusert her; best L/D, best glid'), C.amb);
    if (S.hl === 'induced') callout([ch.X(v0 + 30), ch.Y(f(fI)(v0 + 30))], ch.X(v0 + 30) + 70, ch.Y(f(fI)(v0 + 30)) - 50, t('Induced drag falls with speed', 'Indusert motstand faller med farten'), t('∝ 1/V²: biggest slow and heavy (high CL)', '∝ 1/V²: størst sakte og tungt (høy CL)'), C.vio);
    if (S.hl === 'parasite') callout([ch.X(v1 - 40), ch.Y(f(fP)(v1 - 40))], ch.X(v1 - 40) - 80, ch.Y(f(fP)(v1 - 40)) - 60, t('Parasite drag grows with speed', 'Parasittmotstand øker med farten'), t('∝ V²: skin friction, form and interference', '∝ V²: friksjon, form og interferens'), C.T);
    if (S.hl === 'speedstab') callout([px, py], px + 70, py - 70, dd > 0 ? t('Back side: a speed loss raises drag', 'Baksiden: fartstap øker motstanden') : t('Front side: a speed loss lowers drag', 'Forsiden: fartstap minsker motstanden'), dd > 0 ? t('the speed keeps falling unless you add thrust', 'farten fortsetter å falle uten mer skyv') : t('the speed comes back by itself', 'farten kommer tilbake av seg selv'), dd > 0 ? C.D : C.L);
    ch.v0 = v0; ch.v1 = v1; LAST.ch = ch;
  }

  /* Climb: two aircraft lift off together from the same runway, one flown at Vx and one at Vy (owner, Dec 2026:
     no graph for Vx/Vy). An obstacle ahead is placed so that only the steeper path clears it; the clock runs, and the
     scene ends with the two comparisons that define the speeds: higher over the obstacle (Vx), higher after the same time (Vy). */
  const CLB = { t0: 0, run: true };
  function drawClimb(r) {
    const P0 = P(), R = refs(P0), at = v => solve(P0, { ias: v }), n = narrow();
    const ax = at(R.vx), ay = at(R.vy), au = at(S.ias), showU = CLB.own && Math.abs(S.ias - R.vx) > 4 && Math.abs(S.ias - R.vy) > 4 && au.g > 0, low = S.alt <= 5000;
    const T = 75, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!CLB.t0) CLB.t0 = performance.now();
    const cyc = (T / 6.5 + 3.2) * 1000, el = (performance.now() - CLB.t0) % cyc, tt = reduce ? T : Math.min(T, el / 1000 * 6.5);
    const pos = (q, s) => [q.V * Math.cos(q.g) * s, q.V * Math.sin(q.g) * s];        // metres along the ground, metres up
    const Dm = Math.max(pos(ay, T)[0], pos(ax, T)[0], showU ? pos(au, T)[0] : 0), Hm = Math.max(pos(ay, T)[1], pos(ax, T)[1], 30);
    const gy = H * (n ? .8 : .78), x0 = W * (n ? .14 : .16), xs = (W * (n ? .8 : .78)) / Dm;
    const k = Math.max(1, Math.min(Math.round(((gy - (n ? 120 : 130)) / Hm) / xs), Math.floor(Math.tan(32 * D2R) / Math.tan(Math.max(ax.g, ay.g, .01)))));   // vertical exaggeration, whole number, paths no steeper than about 32°
    const X = d => x0 + d * xs, Y = h => gy - h * xs * k;
    // sky and ground
    const sky = x.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, '#0E1C2B'); sky.addColorStop(1, '#1D3346'); x.fillStyle = sky; x.fillRect(0, 0, W, gy);
    x.fillStyle = '#17241B'; x.fillRect(0, gy, W, H - gy); x.fillStyle = '#2A3A2E'; x.fillRect(0, gy, W, 3);
    if (low) { x.fillStyle = '#3A444D'; x.fillRect(W * .02, gy - 2, x0 - W * .02, 6); x.fillStyle = '#E9EEF2'; for (let i = W * .03; i < x0 - 10; i += 18) x.fillRect(i, gy, 9, 1.5);
      txt(t('runway', 'rullebane'), (W * .02 + x0) / 2, gy + 18, { size: 11, col: C.dim, al: 'center' }); }
    else txt(t('same start point at ', 'samme startpunkt i ') + nf(S.alt, -2) + ' ft', x0, gy + 18, { size: 11, col: C.dim, al: 'center' });
    // obstacle: between the two paths at its distance, so only the steeper climb clears it
    const dO = Dm * .34, hx = dO * Math.tan(ax.g), hy = dO * Math.tan(ay.g), hO = Math.max(8, hy + (hx - hy) * .5);
    if (low) { x.save(); x.fillStyle = '#2B3A30'; x.beginPath(); x.moveTo(X(dO) - 70, gy); x.quadraticCurveTo(X(dO) - 20, Y(hO * .55), X(dO) - 6, Y(hO * .62)); x.lineTo(X(dO) + 6, Y(hO * .62)); x.quadraticCurveTo(X(dO) + 26, Y(hO * .5), X(dO) + 80, gy); x.closePath(); x.fill();
    x.strokeStyle = '#AEB9C3'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(dO), Y(hO * .62)); x.lineTo(X(dO), Y(hO)); x.stroke();
    x.fillStyle = '#EC6A57'; x.beginPath(); x.arc(X(dO), Y(hO), 3.5, 0, 7); x.fill(); x.restore();
    txt(t('obstacle', 'hindring'), X(dO) - 10, Y(hO) - 4, { size: 12, col: C.ink, al: 'right' }); }
    // the paths (planned, faint) and the flown part (bright)
    const fly = (q, col, k2, lab) => {
      const e = pos(q, T), c = pos(q, tt);
      line([X(0), Y(0)], [X(e[0]), Y(e[1])], col + '55', 1.5, [5, 6]);
      line([X(0), Y(0)], [X(c[0]), Y(c[1])], col, lit(k2) ? 4 : 2.6);
      for (let s = 15; s <= tt; s += 15) { const m = pos(q, s); x.save(); x.fillStyle = col; x.beginPath(); x.arc(X(m[0]), Y(m[1]), 3, 0, 7); x.fill(); x.restore(); }
      const ang = Math.atan2(Y(0) - Y(e[1]), X(e[0]) - X(0));
      plane([X(c[0]), Y(c[1])], n ? 40 : 54, ang + 3 * D2R, 1);
      pill(lab, X(c[0]) + (n ? 0 : 6), Y(c[1]) + (k2 === 'vx' ? 34 : -32), col, k2);
      return c; };
    if (showU) fly(au, C.amb, 'you', t('you ', 'du ') + nf(S.ias) + ' kt');
    const cx = fly(ax, C.L, 'vx', 'Vx ' + nf(R.vx) + ' kt'), cy = fly(ay, C.cyan, 'vy', 'Vy ' + nf(R.vy) + ' kt');
    // clock
    pill((n ? '' : t('time since lift-off ', 'tid siden løft ')) + nf(tt) + ' s', W - 12, n ? 74 : 26, C.ink, null, 'right');
    txt(t('heights drawn ×', 'høyder tegnet ×') + k, W - 14, gy + 18, { size: 11, col: C.dim, al: 'right' });
    // comparison 1: over the obstacle (angle)
    if (low && pos(ax, tt)[0] >= dO) {
      const yX = Y(hx), yY = Y(hy), xo = X(dO) + 12;
      line([xo, yX], [xo, Math.max(yY, Y(hO))], C.L, 2); line([xo - 5, yX], [xo + 5, yX], C.L, 2);
      pill(t('over the obstacle: Vx is higher', 'over hindringen: Vx er høyere'), xo + 14, Math.max(yX, Y(hO)) + 30, C.L, 'vx', 'left');
    }
    // comparison 2: after the same time (rate)
    if (tt >= T - .01) {
      const xr = Math.max(X(pos(ay, T)[0]), X(pos(ax, T)[0])) + 26;
      line([X(pos(ax, T)[0]) + 8, Y(pos(ax, T)[1])], [xr, Y(pos(ax, T)[1])], C.L + '99', 1.2, [3, 4]);
      line([X(pos(ay, T)[0]) + 8, Y(pos(ay, T)[1])], [xr, Y(pos(ay, T)[1])], C.cyan + '99', 1.2, [3, 4]);
      line([xr, Y(pos(ay, T)[1])], [xr, Y(pos(ax, T)[1])], C.cyan, 2.4);
      pill(t('after ', 'etter ') + T + ' s: ' + t('Vy is higher', 'Vy er høyere'), Math.min(W - 8, xr + 8), (Y(pos(ay, T)[1]) + Y(pos(ax, T)[1])) / 2, C.cyan, 'vy', 'right');
    }
    if (S.hl === 'vx') callout([X(dO), Y(hx)], X(dO) + 90, Y(hx) - 70, t('Vx: most height per distance', 'Vx: mest høyde per distanse'), t('steepest path: clears the obstacle', 'brattest bane: klarer hindringen'), C.L);
    if (S.hl === 'vy' && tt >= T - .01) callout([X(pos(ay, T)[0]), Y(pos(ay, T)[1])], X(pos(ay, T)[0]) - 120, Y(pos(ay, T)[1]) + 70, t('Vy: most height per minute', 'Vy: mest høyde per minutt'), t('higher after the same time, further away', 'høyere etter samme tid, lenger unna'), C.cyan);
    LAST.cc = null;
    if (!reduce || S.hl) dirty();
  }

  function drawGlide(r) {
    const P0 = P(), h0 = S.alt, at = v => solve(P0, { ias: v, thr: 0 }), R = refs(P0);
    const sp = { best: R.vmd, fast: Math.min(vmo(P0), R.vmd * 1.45), slow: Math.max(R.vs * 1.15, R.vmd * .78) };
    const gnd = (v, w) => { const q = at(v), tas = q.V, gam = -q.g, tdes = h0 * FT / (tas * Math.sin(gam)); return Math.max(0, (tas * Math.cos(gam) - w * KT) * tdes / 1852); };
    const dists = { best: gnd(sp.best, S.wind), fast: gnd(sp.fast, S.wind), slow: gnd(sp.slow, S.wind), you: gnd(S.ias, S.wind) };
    const dmax = Math.max(...Object.values(dists), 1) * 1.1;
    const ch = chart(narrow() ? [48, 56, W - 62, H - 122] : [70, 66, W - 100, H - 134], [0, dmax], [0, h0 * 1.12], { xs: dmax > 60 ? 20 : dmax > 25 ? 10 : 5, ys: h0 > 20000 ? 10000 : h0 > 8000 ? 2000 : 1000, xl: t('distance over the ground (NM)', 'distanse over bakken (NM)'), yl: t('height (ft)', 'høyde (ft)') });
    const rows = [];
    const gp = (d, col, w, k, s) => { line([ch.X(0), ch.Y(h0)], [ch.X(d), ch.Y(0)], col, lit(k) ? w * 1.8 : w); x.save(); x.fillStyle = col; x.strokeStyle = '#0E151C'; x.lineWidth = 1.5; x.beginPath(); x.arc(ch.X(d), ch.Y(0), 6, 0, 7); x.fill(); x.stroke(); x.restore(); rows.push([col, s, nf(d, 0) + ' NM', k]); };
    gp(dists.fast, C.D, 1.8, 'fast', t('too fast', 'for fort') + ' ' + nf(sp.fast) + ' kt'); gp(dists.slow, C.vio, 1.8, 'slow', t('too slow', 'for sakte') + ' ' + nf(sp.slow) + ' kt');
    if (Math.abs(S.ias - sp.best) > 4) gp(dists.you, C.amb, 2, 'you', t('you', 'du') + ' ' + nf(S.ias) + ' kt');
    gp(dists.best, C.L, 3, 'best', t('best glide', 'beste glid') + ' ' + nf(sp.best) + ' kt');
    rows.reverse(); { const bw = 250, bx = ch.r[0] + ch.r[2] - bw - 6, by = ch.r[1] + 8, bh = rows.length * 24 + 34; x.save(); x.fillStyle = 'rgba(13,20,27,.94)'; x.strokeStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw, bh, 6) : x.rect(bx, by, bw, bh); x.fill(); x.stroke(); x.restore();
      txt(t('Ground distance from ', 'Distanse over bakken fra ') + nf(h0) + ' ft', bx + 10, by + 15, { size: 11.5, w: 700 });
      rows.forEach((r0, i) => { const yy = by + 38 + i * 24; x.fillStyle = r0[0]; x.fillRect(bx + 10, yy - 2, 14, 4); txt(r0[1], bx + 32, yy, { size: 12.5, col: r0[0], w: lit(r0[3]) ? 800 : 600 }); txt(r0[2], bx + bw - 10, yy, { size: 12.5, mono: true, al: 'right', col: r0[0] }); }); }
    plane([ch.X(0) + 30, ch.Y(h0)], narrow() ? 46 : 60, -Math.atan(1 / at(sp.best).ld));
    if (S.wind) { const a = S.wind > 0 ? -1 : 1, y = ch.r[1] + ch.r[3] * .5, x0 = ch.X(dmax * .3); arrow([x0 - a * 50, y], [x0 + a * 50, y], C.cyan, 3, 'wind'); pill((S.wind > 0 ? t('headwind ', 'motvind ') : t('tailwind ', 'medvind ')) + nf(Math.abs(S.wind)) + ' kt', x0, y + 22, C.cyan, 'wind'); }
    const b = at(sp.best);
    if (S.hl === 'ld') callout([ch.X(dists.best * .5), ch.Y(h0 * .5)], ch.X(dists.best * .5) + 60, ch.Y(h0 * .5) - 70, t('Glide ratio = L/D = ', 'Glidetall = L/D = ') + nf(b.ld, 1), t('in still air: distance ÷ height, whatever the mass', 'i stille luft: distanse ÷ høyde, uansett masse'), C.L);
    if (S.hl === 'wind') callout([ch.X(dists.best), ch.Y(0)], ch.X(dists.best) - 40, ch.Y(h0 * .35), S.wind >= 0 ? t('Headwind shortens the glide', 'Motvind gir kortere glid') : t('Tailwind stretches the glide', 'Medvind gir lengre glid'), t('same air path, the ground moves under it', 'samme bane gjennom luften, bakken flytter seg under'), C.cyan);
    if (S.hl === 'mass') callout([ch.X(dists.best * .5), ch.Y(h0 * .5)], ch.X(dists.best * .5) + 60, ch.Y(h0 * .5) - 70, t('Heavier: same angle, faster', 'Tyngre: samme vinkel, fortere'), t('best glide speed rises with √mass; distance stays', 'beste glidefart øker med √masse; distansen er lik'), C.amb);
  }

  function drawTurn(r) {
    const nw = narrow(), half = nw ? W : W * .55, cx = half * .5, cy = nw ? H * .3 : H * .52, s = Math.min(half * (nw ? .66 : .9), H * (nw ? .4 : .9)), ph = S.bank * D2R;
    // rear view: lift tilts with the wings
    line([cx - half * .45, cy], [cx + half * .45, cy], 'rgba(233,238,242,.3)', 1.2, [8, 6]);
    rear([cx, cy], s, ph);
    const k = Math.min(H * (nw ? .17 : .26), 150) / r.W, Lv = r.L * k, lv = [cx + Math.sin(ph) * Lv, cy - Math.cos(ph) * Lv];
    arrow([cx, cy], [cx, cy + r.W * k], C.W, 3.2, 'weight'); pill(t('weight', 'vekt'), cx, cy + r.W * k + 16, C.W, 'weight');
    arrow([cx, cy], lv, C.L, 3.6, 'lift'); pill(t('lift', 'løft') + ' = ' + nf(r.n, 2) + ' × W', lv[0] + (S.bank > 0 ? 10 : 0), lv[1] - 16, C.L, 'lift', S.bank > 0 ? 'left' : undefined);
    if (S.bank > 2) { line(lv, [cx, lv[1]], C.L, 1.4, [4, 4]); line(lv, [lv[0], cy], C.L, 1.4, [4, 4]);
      arrow([cx, cy], [cx, lv[1]], 'rgba(113,204,147,.75)', 2.2, 'vert'); arrow([cx, cy], [lv[0], cy], 'rgba(111,208,216,.9)', 2.2, 'horiz');
      pill(t('turning force', 'svingkraft'), (cx + lv[0]) / 2, cy + 18, C.cyan, 'horiz'); pill(t('holds the weight', 'bærer vekten'), cx, lv[1] - 16, 'rgba(113,204,147,.9)', 'vert');
      arcAng([cx, cy], Math.min(s * .3, 90), -Math.PI / 2, -Math.PI / 2 + ph, C.amb, 'bank', 'φ ' + nf(S.bank) + '°'); }
    // top view: the circle
    const A = isa(S.alt), V = r.V, rad = S.bank > 0.5 ? V * V / (G * Math.tan(ph)) : Infinity, rate = S.bank > .5 ? V / rad * R2D : 0;
    const tx0 = nw ? W * .5 : W * .78, ty0 = nw ? H * .7 : H * .42, tr = Math.min(nw ? W * .24 : W * .17, nw ? H * .11 : H * .3);
    x.save(); x.strokeStyle = 'rgba(111,208,216,.55)'; x.setLineDash([6, 5]); x.lineWidth = 1.8; x.beginPath(); x.arc(tx0, ty0, tr, 0, 7); x.stroke(); x.restore();
    x.save(); x.fillStyle = C.cyan; x.beginPath(); x.arc(tx0, ty0, 3, 0, 7); x.fill(); x.restore();
    line([tx0, ty0], [tx0 + tr, ty0], C.cyan, 1.4); pill('r ' + (isFinite(rad) ? nf(rad / 1852, 2) + ' NM' : '∞'), tx0 + tr / 2, ty0 - 16, C.cyan, 'radius');
    { const a = performance.now() / 1000 * Math.max(.25, rate) * D2R * 6, px = tx0 + Math.cos(a) * tr, py = ty0 + Math.sin(a) * tr; x.save(); x.translate(px, py); x.rotate(a + Math.PI / 2); x.fillStyle = '#E9EEF2'; x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, -7); x.lineTo(-4, 0); x.lineTo(-8, 7); x.closePath(); x.fill(); x.restore(); }
    txt(t('from above', 'ovenfra') + ' · ' + nf(rate, 1) + ' °/s' + (rate > 0 ? ' · 360° ' + t('in', 'på') + ' ' + nf(360 / rate / 60, 1) + ' min' : ''), tx0, ty0 + tr + 20, { al: 'center', size: 12, col: C.ink });
    // stall speed band
    const bx = nw ? 16 : W * .62, by = nw ? H - 22 : H - 70, bw = nw ? W - 32 : W * .34, sc = v => bx + (v - 80) / (320 - 80) * bw;
    x.save(); x.fillStyle = 'rgba(20,29,39,.9)'; x.fillRect(bx, by, bw, 14); x.fillStyle = 'rgba(236,106,87,.55)'; x.fillRect(bx, by, Math.max(0, sc(r.vsn) - bx), 14); x.restore();
    line([sc(S.ias), by - 6], [sc(S.ias), by + 20], C.amb, 3); txt(t('stall speed in this turn', 'stallfart i denne svingen') + ' ' + nf(r.vsn) + ' kt (1 g: ' + nf(r.vs) + ')', bx, by - 12, { size: 11.5, col: C.D, w: 700 });
    if (S.hl === 'n') callout(lv, lv[0] + 70, lv[1] - 30, t('Load factor n = 1 / cos φ = ', 'Lastfaktor n = 1 / cos φ = ') + nf(r.n, 2), t('the wing must lift more than the weight', 'vingen må løfte mer enn vekten'), C.L);
    if (S.hl === 'vsturn') callout([sc(r.vsn), by + 7], sc(r.vsn) + 10, by - 60, t('Stall speed rises with √n', 'Stallfarten øker med √n'), 'VS ' + nf(r.vs) + ' × √' + nf(r.n, 2) + ' = ' + nf(r.vsn) + ' kt', C.D);
    if (S.hl === 'radius') callout([tx0 + tr / 2, ty0], tx0 - tr * .2, ty0 + tr + 50, t('Radius ∝ V² / tan φ', 'Radius ∝ V² / tan φ'), t('twice the speed: four times the radius', 'dobbel fart: fire ganger radius'), C.cyan);
    if (S.hl === 'rate1') callout([tx0, ty0 - tr], tx0 + 30, ty0 - tr - 10, t('Rate 1 = 3 °/s, 2 min per circle', 'Rate 1 = 3 °/s, 2 min per runde'), t('bank ≈ TAS/10 + 7 = ', 'krengning ≈ TAS/10 + 7 = ') + nf(r.V / KT / 10 + 7) + '°', C.cyan);
    if (rate) dirty();
  }
  const LAST = {};

  function draw() {
    x.clearRect(0, 0, W, H); x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
    const r = solve(P(), S.node === 'glide' ? { thr: 0 } : (S.node === 'turn' || S.node === 'drag') ? { level: true } : null); STATE = r;
    ({ forces: drawForces, drag: drawDrag, climb: drawClimb, glide: drawGlide, turn: drawTurn })[S.node](r);
    if (r.stall) { x.save(); x.fillStyle = 'rgba(179,38,30,.92)'; x.font = '700 14px "Public Sans",system-ui,sans-serif'; const s = t('STALL: CL needed ', 'STALL: nødvendig CL ') + nf(r.CL, 2) + ' > CLmax ' + nf(r.c.clmax, 2); const w = x.measureText(s).width + 24; x.fillRect(W / 2 - w / 2, H - 40, w, 28); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, W / 2, H - 26); x.restore(); }
    renderCoef(r);
    if (S.hl && performance.now() - S.hlT < 15000) dirty();
  }
  let STATE = null;

  /* ---------------- panels ---------------- */
  const NODES = [
    { grp: { en: 'The forces', no: 'Kreftene' } },
    { k: 'forces', n: 1, en: 'The four forces', no: 'De fire kreftene', lo: '081.08.01' },
    { k: 'drag', n: 2, en: 'Drag and power', no: 'Motstand og effekt', lo: '081.01.06 · 081.08.01' },
    { grp: { en: 'Performance', no: 'Ytelse' } },
    { k: 'climb', n: 3, en: 'Climb: Vx and Vy', no: 'Stigning: Vx og Vy', lo: '081.08.01 · 032.03' },
    { k: 'glide', n: 4, en: 'Descent and glide', no: 'Nedstigning og glid', lo: '081.08.01' },
    { k: 'turn', n: 5, en: 'The turn', no: 'Svingen', lo: '081.08.01 · 081.03' }
  ];
  function renderTree() { $('fltree').innerHTML = NODES.map(n => n.grp ? `<div class="tg">${L(n.grp)}</div>` : `<button type="button" data-k="${n.k}" class="${S.node === n.k ? 'on' : ''}"><i>${n.n}</i>${L(n)}</button>`).join(''); }
  function setNode(k) { const was = S.node; S.node = k; if (k === 'climb') { CLB.t0 = 0; CLB.own = false; if (was !== 'climb' && S.alt > 5000) S.alt = 1000; } if (k === 'glide' && was !== 'glide') { S.ias = Math.round(refs(P()).vmd); } if (k === 'climb' && was !== 'climb') S.lev = 100; if (k === 'turn' && was !== 'turn' && !S.bank) S.bank = 30; if (k === 'forces' && was === 'climb') S.lev = levelThrust(); renderTree(); renderProp(); syncBar(); dirty(); }

  const TXT = {
    forces: { see: { en: 'The aircraft from the side, at the speed and thrust you set. The forces are drawn from the centre of gravity to scale; the flight path is where the thrust leaves it. Set more thrust than the drag and the path tilts up into a climb; less, and it tilts down.', no: 'Flyet fra siden, med farten og skyvekraften du stiller. Kreftene er tegnet fra tyngdepunktet i skala; flygebanen er der skyvekraften setter den. Mer skyv enn motstand, så vipper banen opp i stigning; mindre, så vipper den ned.' },
      rel: [['L = W · cos γ', { en: 'across the path', no: 'på tvers av banen' }], ['T = D + W · sin γ', { en: 'along the path', no: 'langs banen' }], ['θ = γ + α', { en: 'pitch = path + angle of attack', no: 'pitch = bane + angrepsvinkel' }]],
      op: { en: 'Pitch sets the speed, thrust sets whether you climb or descend. At a fixed speed, more thrust gives a climb, not more speed.', no: 'Pitch bestemmer farten, skyvekraften bestemmer om du stiger eller synker. Ved fast fart gir mer skyv stigning, ikke mer fart.' } },
    drag: { see: { en: 'Drag against indicated airspeed for your mass and configuration. Parasite drag (blue) rises with speed, induced drag (violet) falls with it; the white total has its minimum at VMD. Drag the amber point or the speed slider.', no: 'Motstand mot indikert fart for din masse og konfigurasjon. Parasittmotstanden (blå) øker med farten, den induserte (fiolett) faller; den hvite summen har sitt minimum ved VMD. Dra det gule punktet eller fartsglideren.' },
      rel: [['D = Dp + Di', ''], ['Dp ∝ V²,  Di ∝ W² / V²', ''], ['VMD: Dp = Di, (L/D)max', '']],
      op: { en: 'Against IAS the drag curve does not move with altitude (until Mach effects): it moves with mass and configuration. On the approach you fly on the back side, so thrust must be managed actively.', no: 'Mot IAS flytter ikke motstandskurven seg med høyden (før Mach-effekter): den flytter seg med masse og konfigurasjon. På innflyging er du på baksiden, så skyvekraften må styres aktivt.' } },
    climb: { see: { en: 'Two aircraft lift off together at maximum climb thrust, one at Vx (green) and one at Vy (cyan). Watch the obstacle: only the steeper Vx path clears it. Then wait for the clock: after the same time the Vy aircraft is higher, though further away. Set your own speed with IAS to fly a third (amber).', no: 'To fly letter samtidig med maks stigeskyv, ett med Vx (grønn) og ett med Vy (cyan). Se på hindringen: bare den brattere Vx-banen klarer den. Vent så på klokken: etter samme tid er Vy-flyet høyere, men lenger unna. Velg din egen fart med IAS for å fly et tredje (gult).' },
      rel: [['sin γ = (T − D) / W', { en: 'gradient: excess thrust', no: 'gradient: overskuddsskyv' }], ['ROC = V · (T − D) / W', { en: 'rate: excess power', no: 'rate: overskuddseffekt' }], ['Vx < Vy', '']],
      op: { en: 'Vx clears an obstacle close ahead; Vy gets you to height soonest. Higher, heavier or with flaps out, both climb figures fall; at the absolute ceiling Vx = Vy and the climb is zero.', no: 'Vx klarer en hindring like foran; Vy gir høyde raskest. Høyere, tyngre eller med flaps ute faller begge stigetallene; ved absolutt tak er Vx = Vy og stigningen null.' } },
    glide: { see: { en: 'Engines at zero thrust from the altitude you set. Each line is a glide at a different speed; the green one at best glide speed reaches furthest. Add wind to see the ground distance change.', no: 'Motorene på null skyvekraft fra høyden du stiller. Hver linje er et glid med forskjellig fart; den grønne med beste glidefart kommer lengst. Legg på vind og se distansen over bakken endre seg.' },
      rel: [['tan γ = D / L = 1 / (L/D)', ''], [{ en: 'best glide at VMD', no: 'beste glid ved VMD' }, ''], [{ en: 'mass: same angle, faster', no: 'masse: samme vinkel, fortere' }, '']],
      op: { en: 'Fly the best glide speed (on the Airbus, green dot). In a headwind add a little speed, in a tailwind fly slightly slower: it is the ground distance that counts.', no: 'Fly beste glidefart (på Airbus, green dot). I motvind legger du på litt fart, i medvind flyr du litt saktere: det er distansen over bakken som teller.' } },
    turn: { see: { en: 'Left: the aircraft from behind. The lift tilts with the wings; its vertical part must still carry the weight, its horizontal part turns the aircraft. Right: the turn from above, with the radius and rate at your speed.', no: 'Venstre: flyet bakfra. Løftet vipper med vingene; den loddrette delen må fortsatt bære vekten, den vannrette delen svinger flyet. Høyre: svingen ovenfra, med radius og svingrate ved din fart.' },
      rel: [['n = 1 / cos φ', ''], ['VS turn = VS · √n', ''], ['r = V² / (g · tan φ)', '']],
      op: { en: 'At 60° of bank the load factor is 2 and the stall speed is 41 % higher. Rate 1 (3 °/s) needs about TAS/10 + 7 degrees of bank.', no: 'Ved 60° krengning er lastfaktoren 2 og stallfarten 41 % høyere. Rate 1 (3 °/s) krever omtrent TAS/10 + 7 grader krengning.' } }
  };
  const SCN = {
    forces: [[{ en: 'Level, 250 kt', no: 'Vannrett, 250 kt' }, () => ({ cfg: 'clean', alt: 10000, ias: 250, m: 64, lev: 'level' })], [{ en: 'Climb, CLB thrust', no: 'Stigning, CLB-skyv' }, () => ({ cfg: 'clean', alt: 10000, ias: 250, m: 64, lev: 85 })], [{ en: 'Idle descent', no: 'Tomgang nedstigning' }, () => ({ cfg: 'clean', alt: 20000, ias: 280, m: 64, lev: 0 })], [{ en: 'Approach, CONF FULL', no: 'Innflyging, CONF FULL' }, () => ({ cfg: 'full', alt: 2000, ias: 135, m: 60, lev: 'level' })]],
    drag: [[{ en: 'Cruise mass, clean', no: 'Marsjmasse, rent' }, () => ({ cfg: 'clean', m: 64, ias: 250 })], [{ en: 'Light, 50 t', no: 'Lett, 50 t' }, () => ({ cfg: 'clean', m: 50 })], [{ en: 'Heavy, 77 t', no: 'Tung, 77 t' }, () => ({ cfg: 'clean', m: 77 })], [{ en: 'Approach, back side', no: 'Innflyging, baksiden' }, () => ({ cfg: 'full', m: 60, ias: 135, alt: 2000 })]],
    climb: [[{ en: 'Low, 64 t', no: 'Lavt, 64 t' }, () => ({ cfg: 'clean', alt: 2000, m: 64, lev: 100 })], [{ en: 'FL300', no: 'FL300' }, () => ({ cfg: 'clean', alt: 30000, m: 64, lev: 100 })], [{ en: 'Heavy, 77 t', no: 'Tung, 77 t' }, () => ({ cfg: 'clean', alt: 2000, m: 77, lev: 100 })], [{ en: 'Flaps CONF 2', no: 'Flaps CONF 2' }, () => ({ cfg: 'conf2', alt: 2000, m: 64, lev: 100 })]],
    glide: [[{ en: 'FL350, still air', no: 'FL350, stille luft' }, () => ({ cfg: 'clean', alt: 35000, m: 64, wind: 0 })], [{ en: '10 000 ft, 50 kt headwind', no: '10 000 ft, 50 kt motvind' }, () => ({ cfg: 'clean', alt: 10000, m: 64, wind: 50 })], [{ en: '10 000 ft, 50 kt tailwind', no: '10 000 ft, 50 kt medvind' }, () => ({ cfg: 'clean', alt: 10000, m: 64, wind: -50 })]],
    turn: [[{ en: '30° bank', no: '30° krengning' }, () => ({ bank: 30, ias: 250 })], [{ en: '60° bank: 2 g', no: '60° krengning: 2 g' }, () => ({ bank: 60, ias: 250 })], [{ en: 'Rate 1 at 250 kt', no: 'Rate 1 ved 250 kt' }, () => ({ bank: 25, ias: 210, alt: 2000 })], [{ en: 'Slow and steep: near the stall', no: 'Sakte og bratt: nær stall' }, () => ({ bank: 55, ias: 170, alt: 5000, cfg: 'clean' })]]
  };
  function levelThrust() { const r = solve(P(), { thr: null, lev: 50 }); const target = r.D; const Tav = r.Tav; return Math.max(0, Math.min(100, target / Tav * 100)); }
  function apply(o) { Object.keys(o).forEach(k => { if (k !== 'lev') S[k] = o[k]; }); if (o.lev === 'level') S.lev = levelThrust(); else if (o.lev != null) S.lev = o.lev; clampSpeed(); syncBar(); renderProp(); dirty(); }

  function renderProp() {
    const n = NODES.find(q => q.k === S.node), T = TXT[S.node];
    const slider = (id, lab, min, max, step, v, f) => `<label class="row"><span>${lab}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${f(v)}</output></label>`;
    let ctl = '';
    if (S.node === 'forces' || S.node === 'climb') ctl += slider('pLev', t('Thrust (% of max climb)', 'Skyvekraft (% av maks stige)'), 0, 100, 1, Math.round(S.lev), v => nf(v) + ' %') + (S.node === 'forces' ? `<div class="cx-btns"><button type="button" id="bLvl">${t('Set thrust for level flight', 'Sett skyv for vannrett flyging')}</button></div>` : '');
    if (S.node === 'turn') ctl += slider('pBank', t('Bank φ', 'Krengning φ'), 0, 70, 1, S.bank, v => nf(v) + '°');
    if (S.node === 'glide') ctl += slider('pWind', t('Wind (+ head, − tail)', 'Vind (+ mot, − med)'), -80, 80, 5, S.wind, v => (v > 0 ? '+' : '') + nf(v) + ' kt');
    if (S.node === 'forces') ctl += `<label class="cx-chk"><input type="checkbox" id="pMag" ${S.mag ? 'checked' : ''}>${t('Draw thrust and drag ×4', 'Tegn skyvekraft og motstand ×4')}</label>`;
    if (S.node === 'drag') ctl += `<div class="cx-btns" id="pDm"><button type="button" data-m="d" class="${S.dmode === 'd' ? 'on' : ''}">${t('Drag', 'Motstand')}</button><button type="button" data-m="p" class="${S.dmode === 'p' ? 'on' : ''}">${t('Power', 'Effekt')}</button></div>`;
    $('flprop').innerHTML = `<h3>${L(n)}</h3><p class="cx-lo">EASA ${n.lo}</p><p>${L(T.see)}</p>${ctl}
      <h4>${t('The relations', 'Sammenhengene')}</h4><dl class="cx-kv">${T.rel.map(([a, b]) => `<dt>${L(a)}</dt><dd>${L(b) || ''}</dd>`).join('')}</dl>
      <h4>${t('Scenarios', 'Scenarioer')}</h4><div class="cx-btns" id="pScn">${SCN[S.node].map((s, i) => `<button type="button" data-i="${i}">${L(s[0])}</button>`).join('')}</div>
      <div class="cx-note">${t('On the flight deck: ', 'I cockpit: ')}${L(T.op)}</div>`;
    const on = (id, f) => { const e = $(id); if (e) e.addEventListener('input', ev => { f(+ev.target.value); ev.target.nextElementSibling.textContent = ev.target.nextElementSibling.textContent; renderPropOut(); dirty(); }); };
    on('pLev', v => S.lev = v); on('pBank', v => S.bank = v); on('pWind', v => S.wind = v);
    if ($('pMag')) $('pMag').addEventListener('change', e => { S.mag = e.target.checked ? 1 : 0; dirty(); });
    if ($('bLvl')) $('bLvl').addEventListener('click', () => { S.lev = levelThrust(); renderProp(); dirty(); });
    if ($('pDm')) $('pDm').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.dmode = b.dataset.m; renderProp(); dirty(); });
    $('pScn').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.hl = ''; apply(SCN[S.node][+b.dataset.i][1]()); });
  }
  function renderPropOut() { [['pLev', v => nf(v) + ' %'], ['pBank', v => nf(v) + '°'], ['pWind', v => (v > 0 ? '+' : '') + nf(v) + ' kt']].forEach(([id, f]) => { const e = $(id); if (e) e.nextElementSibling.textContent = f(+e.value); }); }

  function renderCoef(r) {
    const vs = r.roc, cells = [
      ['IAS / TAS', nf(S.ias) + ' / ' + nf(r.V / KT)], ['Mach', nf(r.M, 3)], ['CL', nf(r.CL, 2)], [t('Angle of attack α', 'Angrepsvinkel α'), nf(r.al, 1) + '°'],
      ['L/D', nf(r.ld, 1)], [t('Flight path γ', 'Flygebane γ'), nf(r.gd, 1) + '°'], [t('Vertical speed ft/min', 'Vertikalfart ft/min'), (vs > 0 ? '+' : '') + nf(vs, -1)], [t('Load factor', 'Lastfaktor'), nf(r.n, 2) + ' g']];
    $('flcoef').innerHTML = cells.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  }

  /* ---------------- top bar ---------------- */
  function clampSpeed() { const R = refs(P()); S.ias = Math.max(Math.ceil(R.vs * 1.0), Math.min(vmo(P()), S.ias)); }
  function syncBar() {
    $('flCfg').value = S.cfg; $('flM').value = S.m; $('flMo').textContent = nf(S.m, 1) + ' t'; $('flH').value = S.alt; $('flHo').textContent = S.alt >= 18000 ? 'FL' + String(Math.round(S.alt / 100)).padStart(3, '0') : nf(S.alt) + ' ft';
    const R = refs(P()), lo = Math.floor(R.vs * .95), hi = vmo(P());
    ['flV', 'flV2'].forEach(id => { const e = $(id); if (!e) return; e.min = lo; e.max = hi; e.value = S.ias; });
    $('flVo').textContent = nf(S.ias) + ' kt'; if ($('flV2o')) $('flV2o').textContent = nf(S.ias) + ' kt';
    $('flprov').innerHTML = `<b>${t('Model', 'Modell')}</b>${t('A320-class jet, max climb thrust 2 × 95 kN, ISA. VS ', 'A320-klasse jet, maks stigeskyv 2 × 95 kN, ISA. VS ')}${nf(R.vs)} · VMD ${nf(R.vmd)} · Vx ${nf(R.vx)} · Vy ${nf(R.vy)} kt`;
  }
  function bind() {
    $('fltree').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.hl = ''; setNode(b.dataset.k); } });
    $('flCfg').addEventListener('change', e => { S.cfg = e.target.value; clampSpeed(); syncBar(); dirty(); });
    $('flM').addEventListener('input', e => { S.m = +e.target.value; clampSpeed(); syncBar(); dirty(); });
    $('flH').addEventListener('input', e => { S.alt = +e.target.value; clampSpeed(); syncBar(); dirty(); });
    ['flV', 'flV2'].forEach(id => $(id).addEventListener('input', e => { S.ias = +e.target.value; if (S.node === 'climb') CLB.own = true; syncBar(); dirty(); }));
    $('flaq').addEventListener('pointerdown', e => e.stopPropagation());
    // drag the point on the drag chart (or the speed on the climb chart)
    const pick = e => { const ch = S.node === 'drag' ? LAST.ch : S.node === 'climb' ? LAST.cc : null; if (!ch) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left; const [x0, , w] = ch.r; if (px < x0 || px > x0 + w) return; const v = ch.v0 + (px - x0) / w * (ch.v1 - ch.v0); S.ias = Math.round(v); clampSpeed(); syncBar(); dirty(); };
    let down = false; cv.addEventListener('pointerdown', e => { down = true; pick(e); }); window.addEventListener('pointermove', e => { if (down) pick(e); }); window.addEventListener('pointerup', () => down = false);
    window.addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe($('flvp'));
  }

  /* ---------------- key concepts ---------------- */
  const sv = b => `<svg viewBox="0 0 200 64" aria-hidden="true">${b}</svg>`;
  const ar = (x1, y1, x2, y2, c, w) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w || 2}"/><path d="M${x2},${y2} L${x2 - h * Math.cos(a - .45)},${y2 - h * Math.sin(a - .45)} L${x2 - h * Math.cos(a + .45)},${y2 - h * Math.sin(a + .45)}Z" fill="${c}"/>`; };
  const tx = (x0, y0, s, c, a) => `<text x="${x0}" y="${y0}" fill="${c}" font-size="9.5" font-family="Public Sans,system-ui" font-weight="600" text-anchor="${a || 'start'}">${s}</text>`;
  const ACs = `<path d="M70,32 L132,32 Q140,32 138,29 L128,26 L80,26 L70,18 L66,18 L68,28 Z" fill="#AEB9C3"/>`;
  const KC = [
    { grp: { en: 'The forces', no: 'Kreftene' }, sub: { en: 'what holds an aircraft up and moves it along', no: 'det som holder flyet oppe og driver det framover' } },
    { k: 'lift', node: 'forces', set: { lev: 'level', ias: 250, alt: 10000, cfg: 'clean' }, hl: 'lift', t: { en: 'Lift', no: 'Løft' }, d: { en: 'The part of the aerodynamic force <b>at right angles to the flight path</b>. In level flight it equals the weight.', no: 'Delen av den aerodynamiske kraften <b>vinkelrett på flygebanen</b>. I vannrett flyging er den lik vekten.' }, dd: { en: 'L = ½ρV²·S·CL. At a given speed the pilot sets CL with the angle of attack.', no: 'L = ½ρV²·S·CL. Ved en gitt fart stiller flygeren CL med angrepsvinkelen.' }, ill: () => sv(ACs + ar(100, 29, 100, 4, '#71CC93', 2.4) + tx(106, 12, 'L', '#71CC93')) },
    { k: 'weight', node: 'forces', set: { lev: 'level', ias: 250 }, hl: 'weight', t: { en: 'Weight', no: 'Vekt' }, d: { en: 'Mass × g, acting <b>straight down</b> through the centre of gravity, whatever the attitude.', no: 'Masse × g, virker <b>rett ned</b> gjennom tyngdepunktet, uansett fluktstilling.' }, dd: { en: 'More weight needs more lift: a higher angle of attack at the same speed, or more speed at the same angle.', no: 'Mer vekt krever mer løft: høyere angrepsvinkel ved samme fart, eller mer fart ved samme vinkel.' }, ill: () => sv(ACs + ar(100, 29, 100, 60, '#E9EEF2', 2.4) + tx(106, 56, 'W', '#E9EEF2')) },
    { k: 'thrust', node: 'forces', set: { lev: 'level', ias: 250 }, hl: 'thrust', t: { en: 'Thrust and drag', no: 'Skyvekraft og motstand' }, d: { en: 'Thrust pulls <b>along the path</b>, drag holds back along it. In level flight at constant speed they are equal.', no: 'Skyvekraften drar <b>langs banen</b>, motstanden holder igjen langs den. I vannrett flyging med jevn fart er de like.' }, dd: { en: 'For an airliner both are about a sixteenth of the weight, so they are drawn four times longer here.', no: 'For et trafikkfly er begge rundt en sekstendedel av vekten, så de er tegnet fire ganger lengre her.' }, ill: () => sv(ACs + ar(100, 29, 170, 29, '#7FB4E8', 2.4) + ar(100, 29, 30, 29, '#EC6A57', 2.4) + tx(160, 22, 'T', '#7FB4E8') + tx(34, 22, 'D', '#EC6A57')) },
    { k: 'steady', node: 'forces', set: { lev: 'level', ias: 250 }, hl: 'steady', t: { en: 'Steady flight: the forces balance', no: 'Jevn flyging: kreftene i balanse' }, d: { en: 'Constant speed and a straight path mean <b>no net force</b>: L = W and T = D in level flight.', no: 'Jevn fart og rett bane betyr <b>ingen netto kraft</b>: L = W og T = D i vannrett flyging.' }, dd: { en: 'Any imbalance accelerates the aircraft: along the path (speed changes) or across it (the path curves).', no: 'Enhver ubalanse akselererer flyet: langs banen (farten endres) eller på tvers (banen krummer).' }, ill: () => sv(ACs + ar(100, 29, 100, 6, '#71CC93') + ar(100, 29, 100, 58, '#E9EEF2') + ar(100, 29, 150, 29, '#7FB4E8') + ar(100, 29, 50, 29, '#EC6A57') + tx(150, 50, 'ΣF = 0', '#F0B440')) },
    { k: 'aoa', node: 'forces', set: { lev: 85, ias: 230 }, hl: 'alpha', t: { en: 'Angle of attack, pitch and path', no: 'Angrepsvinkel, pitch og bane' }, d: { en: '<b>Pitch θ = flight path γ + angle of attack α.</b> The nose can point up while the aircraft descends.', no: '<b>Pitch θ = flygebane γ + angrepsvinkel α.</b> Nesa kan peke opp mens flyet synker.' }, dd: { en: 'The wind tunnel shows α on the section itself. Here you see it on the whole aircraft against the path.', no: 'Vindtunnelen viser α på selve profilet. Her ser du den på hele flyet mot banen.' }, ill: () => sv(`<line x1="20" y1="44" x2="180" y2="44" stroke="#8C9AA8" stroke-dasharray="4 3"/><line x1="40" y1="50" x2="180" y2="30" stroke="#6FD0D8" stroke-width="1.6"/><line x1="40" y1="56" x2="180" y2="16" stroke="#F0B440" stroke-width="1.6"/>` + tx(150, 14, 'θ', '#F0B440') + tx(160, 40, 'γ', '#6FD0D8')) },
    { grp: { en: 'Drag', no: 'Motstand' }, sub: { en: 'two kinds, one curve', no: 'to slag, én kurve' } },
    { k: 'parasite', node: 'drag', set: { cfg: 'clean', m: 64, ias: 300 }, hl: 'parasite', t: { en: 'Parasite drag', no: 'Parasittmotstand' }, d: { en: 'Skin friction, form and interference drag. It grows with the <b>square of the speed</b>.', no: 'Friksjon, formmotstand og interferens. Den øker med <b>farten i annen</b>.' }, dd: { en: 'Gear and flaps add a lot of it: the whole curve moves up and left.', no: 'Hjul og flaps legger til mye: hele kurven flytter seg opp og til venstre.' }, ill: () => sv(`<path d="M20,58 Q110,56 180,10" stroke="#7FB4E8" stroke-width="2.2" fill="none"/>` + tx(150, 32, 'Dp ∝ V²', '#7FB4E8')) },
    { k: 'induced', node: 'drag', set: { cfg: 'clean', m: 64, ias: 180 }, hl: 'induced', t: { en: 'Induced drag', no: 'Indusert motstand' }, d: { en: 'The price of lift, from the wingtip vortices. It <b>falls with speed</b> and grows with weight squared.', no: 'Prisen for løft, fra vingetippvirvlene. Den <b>faller med farten</b> og øker med vekten i annen.' }, dd: { en: 'Biggest slow and heavy: take-off, approach and holding. The wind tunnel shows the vortices themselves.', no: 'Størst sakte og tungt: avgang, innflyging og venting. Vindtunnelen viser selve virvlene.' }, ill: () => sv(`<path d="M20,6 Q60,52 180,58" stroke="#B49CF0" stroke-width="2.2" fill="none"/>` + tx(110, 30, 'Di ∝ 1/V²', '#B49CF0')) },
    { k: 'vmd', node: 'drag', set: { cfg: 'clean', m: 64 }, hl: 'vmd', t: { en: 'Minimum drag speed VMD', no: 'Minste motstandsfart VMD' }, d: { en: 'Where parasite and induced drag are equal the total is least: <b>VMD</b>, the speed of the best L/D.', no: 'Der parasitt- og indusert motstand er like, er summen minst: <b>VMD</b>, farten for beste L/D.' }, dd: { en: 'It rises with mass (√m) and with flaps. On the Airbus, green dot is close to it.', no: 'Den øker med masse (√m) og med flaps. På Airbus ligger green dot nær den.' }, ill: () => sv(`<path d="M20,8 Q60,62 100,46 T180,8" stroke="#fff" stroke-width="2.2" fill="none"/><line x1="86" y1="10" x2="86" y2="60" stroke="#F0B440" stroke-dasharray="3 3"/>` + tx(90, 16, 'VMD', '#F0B440')) },
    { k: 'speedstab', node: 'drag', set: { cfg: 'full', m: 60, ias: 130, alt: 2000 }, hl: 'speedstab', t: { en: 'Speed stability: front and back side', no: 'Fartsstabilitet: forside og bakside' }, d: { en: 'Above VMD a speed loss lowers drag and the speed returns. <b>Below VMD</b> it raises drag and the speed keeps falling.', no: 'Over VMD gir et fartstap mindre motstand, og farten kommer tilbake. <b>Under VMD</b> øker motstanden, og farten fortsetter å falle.' }, dd: { en: 'The final approach is flown on the back side: autothrust or an active hand on the thrust levers.', no: 'Siste innflyging flys på baksiden: autothrust eller aktiv hånd på skyvhendlene.' }, ill: () => sv(`<rect x="20" y="4" width="66" height="56" fill="rgba(236,106,87,.15)"/><path d="M20,8 Q60,62 100,46 T180,8" stroke="#fff" stroke-width="2" fill="none"/>` + tx(24, 14, t('unstable', 'ustabil'), '#EC6A57') + tx(120, 56, t('stable', 'stabil'), '#71CC93')) },
    { grp: { en: 'Climb and descent', no: 'Stigning og nedstigning' }, sub: { en: 'what thrust does when the speed is held', no: 'hva skyvekraften gjør når farten holdes' } },
    { k: 'lw', node: 'forces', set: { lev: 100, ias: 250, alt: 5000 }, hl: 'lw', t: { en: 'In a climb, lift is less than weight', no: 'I stigning er løftet mindre enn vekten' }, d: { en: 'Across the path only <b>W·cos γ</b> needs lifting; thrust carries the rest along the path.', no: 'På tvers av banen må bare <b>W·cos γ</b> løftes; skyvekraften bærer resten langs banen.' }, dd: { en: 'The same holds in a straight descent: L = W·cos γ there too.', no: 'Det samme gjelder i rett nedstigning: også der er L = W·cos γ.' }, ill: () => sv(`<g transform="rotate(-12 100 32)">${ACs}</g>` + ar(100, 30, 106, 6, '#71CC93') + ar(100, 30, 100, 60, '#E9EEF2') + tx(112, 12, 'L < W', '#71CC93')) },
    { k: 'vx', node: 'climb', set: { cfg: 'clean', alt: 2000, m: 64, lev: 100 }, hl: 'vx', t: { en: 'Vx: best angle', no: 'Vx: beste vinkel' }, d: { en: 'The speed of the <b>most height per distance</b>: maximum excess thrust. Use it to clear an obstacle.', no: 'Farten med <b>mest høyde per distanse</b>: størst overskuddsskyv. Brukes for å klare en hindring.' }, dd: { en: 'For a jet, whose thrust hardly changes with speed, Vx is close to VMD.', no: 'For et jetfly, der skyvet nesten ikke endres med farten, ligger Vx nær VMD.' }, ill: () => sv(ar(14, 60, 120, 8, '#71CC93', 2.4) + ar(14, 60, 186, 24, '#6FD0D8', 1.6) + tx(70, 26, 'Vx', '#71CC93') + tx(160, 40, 'Vy', '#6FD0D8')) },
    { k: 'vy', node: 'climb', set: { cfg: 'clean', alt: 2000, m: 64, lev: 100 }, hl: 'vy', t: { en: 'Vy: best rate', no: 'Vy: beste rate' }, d: { en: 'The speed of the <b>most height per minute</b>: maximum excess power. Faster than Vx.', no: 'Farten med <b>mest høyde per minutt</b>: størst overskuddseffekt. Raskere enn Vx.' }, dd: { en: 'Higher up both fall and come closer; at the absolute ceiling they meet and the climb is zero.', no: 'Høyere opp faller begge og nærmer seg hverandre; ved absolutt tak møtes de, og stigningen er null.' }, ill: () => sv(ar(14, 60, 120, 8, '#71CC93', 1.6) + ar(14, 60, 186, 24, '#6FD0D8', 2.4) + tx(70, 26, 'Vx', '#71CC93') + tx(160, 40, 'Vy', '#6FD0D8')) },
    { k: 'ld', node: 'glide', set: { cfg: 'clean', alt: 10000, m: 64, wind: 0 }, hl: 'ld', t: { en: 'Glide ratio = L/D', no: 'Glidetall = L/D' }, d: { en: 'Without thrust the distance per height is the <b>lift-to-drag ratio</b>, best at VMD.', no: 'Uten skyvekraft er distanse per høyde lik <b>løft-til-motstand-forholdet</b>, best ved VMD.' }, dd: { en: 'An airliner glides about 17 to 1: roughly 3 NM per 1000 ft.', no: 'Et trafikkfly glir rundt 17 til 1: omtrent 3 NM per 1000 ft.' }, ill: () => sv(ar(20, 8, 180, 58, '#71CC93', 2.2) + tx(110, 26, 'L/D ≈ 17', '#71CC93')) },
    { k: 'gwind', node: 'glide', set: { cfg: 'clean', alt: 10000, m: 64, wind: 50 }, hl: 'wind', t: { en: 'Wind and mass in the glide', no: 'Vind og masse i glidet' }, d: { en: 'Wind changes the <b>ground</b> distance, not the glide through the air. Mass changes the speed, not the angle.', no: 'Vinden endrer distansen <b>over bakken</b>, ikke glidet gjennom luften. Massen endrer farten, ikke vinkelen.' }, dd: { en: 'Headwind: fly a little faster than best glide. Tailwind: a little slower.', no: 'Motvind: fly litt fortere enn beste glid. Medvind: litt saktere.' }, ill: () => sv(ar(20, 8, 150, 58, '#71CC93', 2) + ar(190, 16, 150, 16, '#6FD0D8', 2) + tx(150, 32, t('headwind', 'motvind'), '#6FD0D8')) },
    { grp: { en: 'The turn', no: 'Svingen' }, sub: { en: 'the lift tilts, so it must grow', no: 'løftet vippes, så det må bli større' } },
    { k: 'n', node: 'turn', set: { bank: 45, ias: 250, alt: 10000 }, hl: 'n', t: { en: 'Load factor in a turn', no: 'Lastfaktor i sving' }, d: { en: 'The vertical part of the tilted lift must still carry the weight: <b>n = 1 / cos φ</b>.', no: 'Den loddrette delen av det vippede løftet må fortsatt bære vekten: <b>n = 1 / cos φ</b>.' }, dd: { en: '30°: 1.15 g · 45°: 1.41 g · 60°: 2 g.', no: '30°: 1,15 g · 45°: 1,41 g · 60°: 2 g.' }, ill: () => sv(`<g transform="rotate(25 100 40)"><line x1="40" y1="40" x2="160" y2="40" stroke="#AEB9C3" stroke-width="4"/></g>` + ar(100, 40, 124, 4, '#71CC93', 2.4) + ar(100, 40, 100, 62, '#E9EEF2', 2)) },
    { k: 'vsturn', node: 'turn', set: { bank: 60, ias: 225, alt: 5000 }, hl: 'vsturn', t: { en: 'Stall speed in a turn', no: 'Stallfart i sving' }, d: { en: 'More lift needed means a higher stall speed: <b>VS · √n</b>. 60° of bank: 41 % higher.', no: 'Mer løft betyr høyere stallfart: <b>VS · √n</b>. 60° krengning: 41 % høyere.' }, dd: { en: 'A steep turn close to the ground at low speed is a classic loss-of-control trap.', no: 'En bratt sving nær bakken på lav fart er en klassisk felle for tap av kontroll.' }, ill: () => sv(`<rect x="20" y="28" width="160" height="8" fill="#1B2633"/><rect x="20" y="28" width="96" height="8" fill="rgba(236,106,87,.6)"/><rect x="20" y="28" width="68" height="8" fill="rgba(236,106,87,.9)"/>` + tx(20, 22, 'VS 1 g', '#EC6A57') + tx(118, 52, 'VS 60°', '#EC6A57')) },
    { k: 'radius', node: 'turn', set: { bank: 25, ias: 250, alt: 10000 }, hl: 'radius', t: { en: 'Turn radius and rate', no: 'Svingradius og svingrate' }, d: { en: 'At a given bank the <b>radius grows with V²</b> and the rate falls with V.', no: 'Ved en gitt krengning <b>øker radien med V²</b>, og svingraten faller med V.' }, dd: { en: 'Rate 1 is 3 °/s, a full circle in 2 minutes: bank about TAS/10 + 7.', no: 'Rate 1 er 3 °/s, en full runde på 2 minutter: krengning omtrent TAS/10 + 7.' }, ill: () => sv(`<circle cx="100" cy="32" r="24" fill="none" stroke="#6FD0D8" stroke-dasharray="4 3"/><line x1="100" y1="32" x2="124" y2="32" stroke="#6FD0D8"/>` + tx(108, 28, 'r', '#6FD0D8')) }
  ];
  function go(c) { S.hl = c.hl || ''; S.hlT = performance.now(); setNode(c.node); apply(c.set || {}); if (c.k === 'vx' || c.k === 'vy') { S.ias = Math.round(refs(P())[c.k]); syncBar(); dirty(); } }
  function renderKC() {
    if (!window.KCS || !$('kcGrid')) return;
    KCS.render($('kcGrid'), KC.map(c => c.grp ? c : { k: c.k, t: c.t, d: c.d, dd: c.dd, ill: c.ill, click: () => { go(c); }, to: '#flapp' }));
  }

  /* ---------------- quiz ---------------- */
  function quiz() {
    if (!window.LAB || !LAB.quiz || !$('qbox')) return;
    const Q = [
      { q: { en: 'In a steady straight climb at constant speed, lift is…', no: 'I en jevn, rett stigning med konstant fart er løftet …' }, a: [{ en: 'less than the weight: L = W·cos γ', no: 'mindre enn vekten: L = W·cos γ' }, { en: 'more than the weight', no: 'større enn vekten' }, { en: 'equal to the weight', no: 'lik vekten' }, { en: 'equal to the thrust', no: 'lik skyvekraften' }], c: 0, e: { en: 'Across the path only W·cos γ needs lifting. Along the path thrust balances drag plus W·sin γ.', no: 'På tvers av banen må bare W·cos γ løftes. Langs banen balanserer skyvekraften motstand pluss W·sin γ.' } },
      { q: { en: 'At a fixed speed, the pilot adds thrust. The aircraft…', no: 'Ved fast fart legger flygeren på skyvekraft. Flyet …' }, a: [{ en: 'climbs', no: 'stiger' }, { en: 'accelerates in level flight', no: 'akselererer i vannrett flyging' }, { en: 'descends', no: 'synker' }, { en: 'turns', no: 'svinger' }], c: 0, e: { en: 'With the speed held by pitch, the excess thrust tilts the path up: sin γ = (T − D)/W.', no: 'Med farten holdt med pitch vipper overskuddsskyvet banen opp: sin γ = (T − D)/W.' } },
      { q: { en: 'Which drag falls as the speed increases?', no: 'Hvilken motstand faller når farten øker?' }, a: [{ en: 'Induced drag', no: 'Indusert motstand' }, { en: 'Parasite drag', no: 'Parasittmotstand' }, { en: 'Wave drag', no: 'Bølgemotstand' }, { en: 'Interference drag', no: 'Interferensmotstand' }], c: 0, e: { en: 'Induced drag ∝ W²/V²: at higher speed less CL is needed, so the vortices are weaker.', no: 'Indusert motstand ∝ W²/V²: ved høyere fart trengs mindre CL, så virvlene blir svakere.' } },
      { q: { en: 'At VMD…', no: 'Ved VMD …' }, a: [{ en: 'parasite and induced drag are equal and L/D is at its best', no: 'er parasitt- og indusert motstand like store og L/D best' }, { en: 'the rate of climb is greatest', no: 'er stigehastigheten størst' }, { en: 'induced drag is zero', no: 'er indusert motstand null' }, { en: 'the aircraft is on the back side of the drag curve', no: 'er flyet på baksiden av motstandskurven' }], c: 0, e: { en: 'Total drag is least where the falling and the rising parts are equal.', no: 'Total motstand er minst der den fallende og den stigende delen er like store.' } },
      { q: { en: 'Which speed gives the most height over the shortest distance?', no: 'Hvilken fart gir mest høyde over kortest distanse?' }, a: [{ en: 'Vx', no: 'Vx' }, { en: 'Vy', no: 'Vy' }, { en: 'VMO', no: 'VMO' }, { en: 'VS', no: 'VS' }], c: 0, e: { en: 'Vx gives the steepest angle (maximum excess thrust); Vy the highest rate (maximum excess power).', no: 'Vx gir brattest vinkel (størst overskuddsskyv); Vy høyest rate (størst overskuddseffekt).' } },
      { q: { en: 'Two identical aircraft glide from the same height at their best glide speeds; one is heavier. In still air the heavier one…', no: 'To like fly glir fra samme høyde med beste glidefart; det ene er tyngre. I stille luft vil det tyngre …' }, a: [{ en: 'glides the same distance, faster', no: 'gli like langt, men fortere' }, { en: 'glides further', no: 'gli lenger' }, { en: 'glides less far', no: 'gli kortere' }, { en: 'glides the same distance at the same speed', no: 'gli like langt med samme fart' }], c: 0, e: { en: 'L/D (and so the angle) does not depend on mass; the best glide speed rises with √mass, so it arrives sooner.', no: 'L/D (og dermed vinkelen) avhenger ikke av massen; beste glidefart øker med √masse, så det kommer fram tidligere.' } },
      { q: { en: 'In a level turn at 60° of bank, the load factor is…', no: 'I en vannrett sving med 60° krengning er lastfaktoren …' }, a: [{ en: '2', no: '2' }, { en: '1.41', no: '1,41' }, { en: '1.15', no: '1,15' }, { en: '3', no: '3' }], c: 0, e: { en: 'n = 1/cos 60° = 2, and the stall speed rises by √2: about 41 %.', no: 'n = 1/cos 60° = 2, og stallfarten øker med √2: omtrent 41 %.' } },
      { q: { en: 'Below VMD, a small loss of speed with the thrust unchanged…', no: 'Under VMD vil et lite fartstap med uendret skyvekraft …' }, a: [{ en: 'raises drag, so the speed keeps falling', no: 'øke motstanden, så farten fortsetter å falle' }, { en: 'lowers drag, so the speed comes back', no: 'minske motstanden, så farten kommer tilbake' }, { en: 'has no effect on drag', no: 'ikke påvirke motstanden' }, { en: 'makes the aircraft climb', no: 'få flyet til å stige' }], c: 0, e: { en: 'On the back side induced drag dominates and rises as you slow down: speed unstable.', no: 'På baksiden dominerer indusert motstand og øker når du sakker av: ustabil fart.' } }
    ];
    LAB.quiz($('qbox'), 'forces', () => LAB.shuffle(Q.slice()), 8);
  }

  /* ---------------- boot ---------------- */
  function boot() {
    cv = $('flcv'); x = cv.getContext('2d');
    $('flCfg').innerHTML = Object.keys(CFG).map(k => `<option value="${k}">${L(CFG[k])}</option>`).join('');
    S.lev = levelThrust();
    renderTree(); renderProp(); bind(); syncBar(); resize(); renderKC(); quiz();
    if (window.LAB && LAB.onLang) LAB.onLang(() => { $('flCfg').innerHTML = Object.keys(CFG).map(k => `<option value="${k}">${L(CFG[k])}</option>`).join(''); renderTree(); renderProp(); syncBar(); renderKC(); dirty(); });
    window.__fl = { S, solve, refs, P, go, KC, setNode, apply };
  }
  if (window.LAB && LAB.tx) LAB.tx({ h1: 'Krefter i flyging', lede: 'Ett beregnende fly og fem visninger av det: de fire kreftene, motstand og effekt, stigning (Vx og Vy), nedstigning og glid, og svingen. Alt du ser regnes ut av den samme likevektsløsningen.', kcH: 'Nøkkelbegreper', kcL: 'EASA 081 Flygningens prinsipper. Hvert kort stiller modellen inn og peker på det det handler om.', mH: 'Kraftbenken', fCfg: 'Konfigurasjon', fM: 'Masse', fH: 'Høyde', fV: 'Indikert fart', qzH: 'Test deg selv', abH: 'Modell og begrensninger', foot: 'Opplæringsmodell av en jet i A320-klassen (S 122,6 m², CD0 0,024, k 0,043, CLmax 1,45 rent; 2 × 95 kN max climb thrust, ISA). IAS behandles som EAS. Ikke AFM-, FCOM- eller ytelsesdata.' });
  if (window.LAB && LAB.start) { try { LAB.start('forces'); } catch (e) { console.error(e); } }
  boot();
})();
