/* NORDAP CFD – core (no DOM): dataset model, snapshot decoding, interpolation between CFD solutions,
   surface resampling, derived flow quantities and the lifting-line model for finite wings.

   Provenance rules used everywhere in the program:
     'cfd'    the shown state is one converged SU2 RANS solution (exact snapshot)
     'interp' linear interpolation between neighbouring converged solutions (weights are reported)
     'mirror' an exact mirror image of a converged solution (symmetric section, negative angle of attack)
     'model'  a simplified model (lifting line, analytic boundary-layer references) – never presented as CFD   */
(function (G) {
  'use strict';
  const GAMMA = 1.4;

  /* ---------- small numerics ---------- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function bracket(list, v) {            // list sorted ascending; returns [i0,i1,w1]
    const n = list.length;
    if (n === 1 || v <= list[0]) return [0, 0, 0];
    if (v >= list[n - 1]) return [n - 1, n - 1, 0];
    let i = 1; while (list[i] < v) i++;
    const a = list[i - 1], b = list[i];
    const w = (v - a) / (b - a);
    if (w < 1e-9) return [i - 1, i - 1, 0];
    if (w > 1 - 1e-9) return [i, i, 0];
    return [i - 1, i, w];
  }
  function linfit(x, y) {
    const n = x.length; let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxx += x[i] * x[i]; sxy += x[i] * y[i]; }
    const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    return { slope: b, icpt: (sy - b * sx) / n };
  }
  function interp1(xs, ys, x) {          // xs ascending
    const [i0, i1, w] = bracket(xs, x);
    return ys[i0] * (1 - w) + ys[i1] * w;
  }

  /* ---------- freestream & derived quantities ---------- */
  function isa(T) { return Math.sqrt(GAMMA * 287.053 * T); }
  /* local Mach from |V|/Vinf assuming constant total enthalpy (exact outside the boundary layer; Pr effects inside are small) */
  function localMach(q, M) { const d = 1 + 0.2 * M * M * (1 - q * q); return d > 0 ? q * M / Math.sqrt(d) : 9; }
  function pOverPinf(cp, M) { return 1 + cp * 0.5 * GAMMA * M * M; }
  /* total-pressure loss 1 - pt/pt_inf from local static pressure and local Mach */
  function ptLoss(cp, q, M) {
    const p = pOverPinf(cp, M), m = localMach(q, M);
    return 1 - p * Math.pow((1 + 0.2 * m * m) / (1 + 0.2 * M * M), 3.5);
  }
  /* critical pressure coefficient (local Mach 1) */
  function cpStar(M) { return (2 / (GAMMA * M * M)) * (Math.pow((2 + 0.4 * M * M) / 2.4, 3.5) - 1); }

  /* ---------- dataset ---------- */
  /* A dataset = one geometry at one Reynolds number; it may combine several sweeps (for example a low-speed alpha
     sweep and a Mach sweep). Each snapshot keeps a reference to its sweep (mesh, surface geometry, rasters). */
  function Dataset(def, sweeps) {
    this.def = def; this.sweeps = sweeps; this.snaps = [];
    this.sym = !!def.symmetric;
    for (const sw of sweeps) {
      sw.loops = sw.geom.map(g => surfModel(g[0], g[1]));
      for (const s of sw.snaps) { s.sw = sw; s.key = sw.id + '/' + s.f; s.CM = -s.cm; s.cmz = s.cm; this.snaps.push(s); }
    }
    // Mach groups
    const byM = new Map();
    for (const s of this.snaps) { const k = s.m.toFixed(3); if (!byM.has(k)) byM.set(k, []); byM.get(k).push(s); }
    this.groups = [...byM.values()].map(list => {
      list.sort((a, b) => a.a - b.a);
      // if two sweeps give the same (M, alpha), keep the finer one (listed first in the dataset definition)
      const out = []; for (const s of list) { if (out.length && Math.abs(out[out.length - 1].a - s.a) < 1e-6) continue; out.push(s); }
      return { m: out[0].m, snaps: out, alphas: out.map(s => s.a) };
    }).sort((a, b) => a.m - b.m);
    this.machs = this.groups.map(g => g.m);
  }
  Dataset.prototype.alphaRange = function (M) {
    const [i0, i1] = bracket(this.machs, M);
    const g0 = this.groups[i0], g1 = this.groups[i1];
    let lo = Math.max(g0.alphas[0], g1.alphas[0]), hi = Math.min(g0.alphas[g0.alphas.length - 1], g1.alphas[g1.alphas.length - 1]);
    if (this.sym) lo = -hi;
    return [lo, hi];
  };
  Dataset.prototype.machRange = function () { return [this.machs[0], this.machs[this.machs.length - 1]]; };
  /* weights of the converged solutions that make up the state (M, alpha) */
  Dataset.prototype.weights = function (M, alpha) {
    M = clamp(M, this.machs[0], this.machs[this.machs.length - 1]);
    const mirror = this.sym && alpha < 0;
    const aa = mirror ? -alpha : alpha;
    const [i0, i1, wm] = bracket(this.machs, M);
    const out = [];
    const add = (g, wg) => {
      if (wg <= 0) return;
      const [j0, j1, wa] = bracket(g.alphas, aa);
      const push = (s, w) => { if (w <= 1e-9) return; const e = out.find(o => o.s === s); if (e) e.w += w; else out.push({ s, w }); };
      push(g.snaps[j0], wg * (1 - wa)); if (j1 !== j0) push(g.snaps[j1], wg * wa);
    };
    add(this.groups[i0], 1 - wm); if (i1 !== i0) add(this.groups[i1], wm);
    const exact = out.length === 1;
    return { list: out, mirror, prov: exact ? (mirror ? 'mirror' : 'cfd') : 'interp', M, alpha };
  };
  /* scalar coefficients of a state */
  Dataset.prototype.coeffs = function (W) {
    let cl = 0, cd = 0, cm = 0, cdp = 0, cdf = 0, band = 0, drop = 1e9, yp = 0;
    for (const { s, w } of W.list) {
      cl += w * s.cl; cd += w * s.cd; cm += w * s.CM; cdp += w * s.cdp; cdf += w * s.cdf;
      band = Math.max(band, s.band[0]); drop = Math.min(drop, s.drop); yp = Math.max(yp, s.yp);
    }
    if (W.mirror) { cl = -cl; cm = -cm; }
    return { cl, cd, cm, cdp, cdf, ld: cd > 0 ? cl / cd : 0, band, drop, yp };
  };
  /* polar of the dataset at one Mach (converged points only) */
  Dataset.prototype.polar = function (M) {
    const g = this.groups[bracket(this.machs, M)[0]];
    if (Math.abs(g.m - M) > 1e-6) return null;
    const pts = g.snaps.map(s => ({ a: s.a, cl: s.cl, cd: s.cd, cm: s.CM, band: s.cv === 0 ? 1 : 0, s }));
    if (this.sym) for (const s of g.snaps) if (s.a > 0) pts.push({ a: -s.a, cl: -s.cl, cd: s.cd, cm: -s.CM, band: s.cv === 0 ? 1 : 0, s, mir: 1 });
    return pts.sort((a, b) => a.a - b.a);
  };
  /* lift-curve slope (per degree), zero-lift angle and CLmax/critical angle from the converged polar at Mach M */
  Dataset.prototype.liftData = function (M) {
    const P = this.polar(M); if (!P) return null;
    const lin = P.filter(p => p.a >= -4.01 && p.a <= 6.01);
    const f = linfit(lin.map(p => p.a), lin.map(p => p.cl));
    let best = P[0]; for (const p of P) if (p.cl > best.cl) best = p;
    return { a0: f.slope, aL0: -f.icpt / f.slope, clmax: best.cl, acrit: best.a, P };
  };

  /* ---------- surface ---------- */
  /* split a closed loop (starts at the trailing edge, runs over the upper side) into two sides parameterised
     by normalised arc length, so that solutions on different meshes of the same geometry can be blended */
  const NS = 161;
  function surfModel(x, y) {
    const n = x.length; let ile = 0; for (let i = 1; i < n; i++) if (x[i] < x[ile]) ile = i;
    const s = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) { const j = i % n, k = i - 1; s[i] = s[k] + Math.hypot(x[j] - x[k], y[j] - y[k]); }
    const sides = [];
    for (const [a, b, rev] of [[0, ile, true], [ile, n, false]]) {
      // upper side: from the leading edge back to the trailing edge (reverse), lower: leading edge to trailing edge
      const idx = []; for (let i = a; i <= b; i++) idx.push(i % n);
      const ss = []; for (let i = a; i <= b; i++) ss.push(s[i]);
      if (rev) { idx.reverse(); ss.reverse(); }
      const s0 = ss[0], L = Math.abs(ss[ss.length - 1] - s0);
      const t = ss.map(v => Math.abs(v - s0) / L);
      sides.push({ idx, t, L });
    }
    // sample positions: cosine clustering at both ends of each side
    const T = new Float64Array(NS); for (let k = 0; k < NS; k++) T[k] = 0.5 - 0.5 * Math.cos(Math.PI * k / (NS - 1));
    const sample = (side, arr) => { const out = new Float64Array(NS); for (let k = 0; k < NS; k++) out[k] = interp1(side.t, side.idx.map(i => arr[i]), T[k]); return out; };
    const g = { x, y, n, ile, sides, T };
    g.sx = sides.map(sd => sample(sd, x)); g.sy = sides.map(sd => sample(sd, y));
    g.sample = sample;
    g.xmin = Math.min(...x); g.xmax = Math.max(...x); g.chord = g.xmax - g.xmin; g.ymin = Math.min(...y); g.ymax = Math.max(...y);
    return g;
  }
  /* resampled Cp and streamwise skin friction for one snapshot (cached) */
  function snapSurface(s) {
    if (s._surf) return s._surf;
    s._surf = s.sw.loops.map((g, li) => {
      const cp = s.cp[li].map(v => v / 1000), cf = s.cf[li].map(v => v / 1e5);
      return { cp: g.sides.map(sd => g.sample(sd, cp)), cf: g.sides.map(sd => g.sample(sd, cf)) };
    });
    return s._surf;
  }
  /* blended surface state; with a mirrored state the sides swap and y changes sign */
  Dataset.prototype.surface = function (W) {
    const sw = W.list[0].s.sw;
    const loops = sw.loops.map((g, li) => {
      const cp = [new Float64Array(NS), new Float64Array(NS)], cf = [new Float64Array(NS), new Float64Array(NS)];
      for (const { s, w } of W.list) {
        const S = snapSurface(s)[li];
        if (!S) continue;
        for (let k = 0; k < 2; k++) for (let i = 0; i < NS; i++) { cp[k][i] += w * S.cp[k][i]; cf[k][i] += w * S.cf[k][i]; }
      }
      let sx = g.sx, sy = g.sy;
      if (W.mirror) { cp.reverse(); cf.reverse(); sx = [g.sx[1], g.sx[0]]; sy = [g.sy[1].map(v => -v), g.sy[0].map(v => -v)]; }
      // separation and reattachment: streamwise wall shear changes sign (direction measured from the leading edge)
      const sep = [];
      for (let k = 0; k < 2; k++) {
        const c = cf[k]; let inRev = false, start = 0;
        for (let i = 3; i < NS - 1; i++) {
          if (!inRev && c[i] < 0 && c[i - 1] >= 0) { inRev = true; start = i; }
          else if (inRev && c[i] >= 0) { sep.push({ side: k, i0: start, i1: i, x0: sx[k][start], x1: sx[k][i] }); inRev = false; }
        }
        if (inRev) sep.push({ side: k, i0: start, i1: NS - 1, x0: sx[k][start], x1: sx[k][NS - 1], te: 1 });
      }
      return { cp, cf, sx, sy, sep, g };
    });
    return { loops, T: sw.loops[0].T };
  };

  /* boundary-layer profiles (sweep of the first snapshot defines the stations) */
  Dataset.prototype.profiles = function (W) {
    const s0 = W.list[0].s, pd = s0.sw.pd;
    return s0.bl.map((b, k) => {
      const out = { side: b.s, st: b.st, u: new Float64Array(pd.length), tu: new Float64Array(pd.length), ue: 0, de: 0, ds: 0, th: 0, H: 0 };
      for (const { s, w } of W.list) {
        let bb = s.bl[k];
        if (W.mirror) bb = s.bl.find(o => o.st === b.st && o.s !== b.s) || bb;
        for (let i = 0; i < pd.length; i++) { out.u[i] += w * bb.u[i] / 1000; out.tu[i] += w * bb.tu[i] / 1000; }
        out.ue += w * bb.ue; out.de += w * bb.de; out.ds += w * bb.ds; out.th += w * bb.th; out.H += w * bb.H;
      }
      return out;
    }).map(p => Object.assign(p, { d: pd }));
  };

  /* ---------- field rasters ---------- */
  /* one decoded snapshot: Uint16 (12 bit) u, v, cp and Uint8 turbulence and vorticity for the near and far rasters */
  function decodeImage(gray, W, sw) {
    const N = sw.near, F = sw.far;
    const out = { near: {}, far: {} };
    const take = (row0, rows, col0, cols) => { const a = new Uint8Array(rows * cols); for (let r = 0; r < rows; r++) { const src = (row0 + r) * W + col0; for (let c = 0; c < cols; c++) a[(rows - 1 - r) * cols + c] = gray[src + c]; } return a; };
    const planesN = []; for (let k = 0; k < 8; k++) planesN.push(take(k * N.ny, N.ny, 0, N.nx));
    const base = 8 * N.ny, planesF = [];
    for (let k = 0; k < 4; k++) { planesF.push(take(base + k * F.ny, F.ny, 0, F.nx)); planesF.push(take(base + k * F.ny, F.ny, F.nx, F.nx)); }
    for (const [P, o] of [[planesN, out.near], [planesF, out.far]]) {
      const n = P[0].length;
      for (const [name, k] of [['u', 0], ['v', 2], ['cp', 4]]) { const a = new Uint16Array(n), hi = P[k], lo = P[k + 1]; for (let i = 0; i < n; i++) a[i] = hi[i] * 256 + lo[i]; o[name] = a; }
      o.tu = P[6]; o.vo = P[7];
    }
    return out;
  }
  /* blend the rasters of a state into Float32 arrays (u, v in the body frame, divided by Vinf) */
  function blendFields(W, dec, sw, tgt) {
    const res = {};
    for (const part of ['near', 'far']) {
      const g = sw[part], n = g.nx * g.ny;
      const T = tgt && tgt[part] && tgt[part].u.length === n ? tgt[part] : { u: new Float32Array(n), v: new Float32Array(n), cp: new Float32Array(n), tu: new Float32Array(n), vo: new Float32Array(n) };
      T.u.fill(0); T.v.fill(0); T.cp.fill(0); T.tu.fill(0); T.vo.fill(0);
      for (const { s, w } of W.list) {
        const D = dec(s); if (!D) continue; const d = D[part], r = s.rng;
        const su = w * (r[1] - r[0]) / 4095, ou = w * r[0], sv = w * (r[3] - r[2]) / 4095, ov = w * r[2], sc = w * (r[5] - r[4]) / 4095, oc = w * r[4];
        const st = w * sw.tumax / 255;
        for (let i = 0; i < n; i++) {
          T.u[i] += ou + su * d.u[i]; T.v[i] += ov + sv * d.v[i]; T.cp[i] += oc + sc * d.cp[i];
          T.tu[i] += st * d.tu[i]; T.vo[i] += w * (d.vo[i] / 127.5 - 1);
        }
      }
      if (W.mirror) {           // exact mirror image about y = 0 (rasters are symmetric in y)
        const nx = g.nx, ny = g.ny;
        for (let j = 0; j < ny >> 1; j++) for (let i = 0; i < nx; i++) {
          const a = j * nx + i, b = (ny - 1 - j) * nx + i;
          for (const k of ['u', 'cp', 'tu']) { const t = T[k][a]; T[k][a] = T[k][b]; T[k][b] = t; }
          for (const k of ['v', 'vo']) { const t = T[k][a]; T[k][a] = -T[k][b]; T[k][b] = -t; }
        }
        if (ny & 1) { const j = ny >> 1; for (let i = 0; i < nx; i++) { T.v[j * nx + i] *= -1; T.vo[j * nx + i] *= -1; } }
      }
      res[part] = T;
    }
    return res;
  }
  function vortDecode(s, dec) { return Math.sign(s) * (Math.pow(10, Math.abs(s) * dec) - 1); }

  /* bilinear sample of the blended field at body-frame (x, y); returns null outside both rasters */
  function sampler(F, sw) {
    const parts = [['near', sw.near], ['far', sw.far]];
    return function (x, y, keys, out) {
      for (const [p, g] of parts) {
        const fx = (x - g.x0) / (g.x1 - g.x0) * g.nx - 0.5, fy = (y - g.y0) / (g.y1 - g.y0) * g.ny - 0.5;
        if (fx < 0 || fy < 0 || fx > g.nx - 1 || fy > g.ny - 1) continue;
        const i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, i1 = Math.min(i + 1, g.nx - 1), j1 = Math.min(j + 1, g.ny - 1);
        const k00 = j * g.nx + i, k10 = j * g.nx + i1, k01 = j1 * g.nx + i, k11 = j1 * g.nx + i1;
        const T = F[p];
        for (let q = 0; q < keys.length; q++) { const A = T[keys[q]]; out[q] = (A[k00] * (1 - a) + A[k10] * a) * (1 - b) + (A[k01] * (1 - a) + A[k11] * a) * b; }
        out.part = p; return out;
      }
      return null;
    };
  }

  /* ---------- lifting-line model (finite wing) ----------
     Prandtl lifting line solved numerically with discrete horseshoe vortices (N spanwise panels, cosine spacing).
     Section lift slope and zero-lift angle come from the CFD polar. Ground effect: mirror image of the trailing
     vortex system below the ground plane (Wieselsberger). Induced drag from the Trefftz plane (Kutta–Joukowski). */
  function liftingLine(o) {
    const N = o.n || 48, AR = o.AR, lam = o.taper, b = 1, S = b * b / AR, cr = 2 * S / (b * (1 + lam));
    const a0 = o.a0 * 180 / Math.PI;           // per radian
    const edges = []; for (let k = 0; k <= N; k++) edges.push(-0.5 * b * Math.cos(Math.PI * k / N));
    const yc = [], c = [], tw = [], dy = [];
    for (let k = 0; k < N; k++) { const m = 0.5 * (edges[k] + edges[k + 1]); yc.push(m); dy.push(edges[k + 1] - edges[k]); const e = Math.abs(2 * m / b); c.push(cr * (1 - (1 - lam) * e)); tw.push(-(o.washout || 0) * e); }
    const h = o.h > 0 ? o.h * b : 0;
    // influence of trailing vortex at spanwise position ye (unit strength, from the edge to +infinity) on the downwash at yc
    const wTrail = (ye, y) => { const d = y - ye; let w = 1 / (4 * Math.PI * d); if (h > 0) { const r2 = d * d + 4 * h * h; w -= d / (4 * Math.PI * r2); } return w; };
    // A Γ = rhs: (α_geo - αL0 - αi) a0 c / 2 = Γ / V  (V = 1)
    const A = []; const rhs = [];
    for (let i = 0; i < N; i++) {
      const row = new Float64Array(N);
      for (let k = 0; k < N; k++) {
        // horseshoe k: trailing legs at edges[k] (strength -Γ) and edges[k+1] (+Γ)
        const wi = wTrail(edges[k + 1], yc[i]) - wTrail(edges[k], yc[i]);
        row[k] = -wi * a0 * c[i] / 2;
      }
      row[i] += 1;
      A.push(row);
      rhs.push(a0 * c[i] / 2 * ((o.alpha + tw[i] - o.aL0) * Math.PI / 180));
    }
    const G = solve(A, rhs);
    let L = 0, Di = 0; const cl = [], ai = [];
    for (let i = 0; i < N; i++) {
      let w = 0; for (let k = 0; k < N; k++) w += G[k] * (wTrail(edges[k + 1], yc[i]) - wTrail(edges[k], yc[i]));
      ai.push(-w * 180 / Math.PI); cl.push(2 * G[i] / c[i]);
      L += G[i] * dy[i]; Di += -w * G[i] * dy[i];
    }
    const CL = 2 * L / S, CDi = 2 * Di / S, e = CL * CL / (Math.PI * AR * CDi);
    return { N, yc, edges, c, cl, ai, G, CL, CDi, e: isFinite(e) ? e : 1, S, cr, tw };
  }
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      [M[i], M[p]] = [M[p], M[i]];
      for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
    }
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  /* crossflow velocity in the Trefftz plane (far behind the wing) from the trailing vortex sheet, Lamb–Oseen cores */
  function trefftz(LL, h, core) {
    const pts = [];
    for (let k = 0; k <= LL.N; k++) {
      const gL = k > 0 ? LL.G[k - 1] : 0, gR = k < LL.N ? LL.G[k] : 0;
      const s = gL - gR;                       // strength of the trailing filament at edge k (positive = counter-clockwise seen from behind)
      if (Math.abs(s) > 1e-12) pts.push({ y: LL.edges[k], z: 0, s });
    }
    if (h > 0) { const n = pts.length; for (let i = 0; i < n; i++) pts.push({ y: pts[i].y, z: -2 * h, s: -pts[i].s }); }
    const rc2 = core * core;
    return function (y, z) {
      let vy = 0, vz = 0;
      for (const p of pts) {
        const dy = y - p.y, dz = z - p.z, r2 = dy * dy + dz * dz;
        const f = p.s / (2 * Math.PI) * (1 - Math.exp(-r2 / rc2)) / Math.max(r2, 1e-12);
        vy += -f * dz; vz += f * dy;
      }
      return [vy, vz];
    };
  }

  /* analytic boundary-layer references (theory, flat plate) for comparison in the boundary-layer view */
  const BLASIUS = [[0, 0], [0.4, 0.1328], [0.8, 0.2647], [1.2, 0.3938], [1.6, 0.5168], [2, 0.6298], [2.4, 0.7290], [2.8, 0.8115], [3.2, 0.8761], [3.6, 0.9233], [4, 0.9555], [4.4, 0.9759], [4.8, 0.9878], [5.2, 0.9943], [5.6, 0.9975], [6, 0.9990], [7, 1]];
  function blasiusU(etaRatio) { const eta = etaRatio * 4.91; const xs = BLASIUS.map(p => p[0]), ys = BLASIUS.map(p => p[1]); return eta >= 7 ? 1 : interp1(xs, ys, eta); }
  function powerLawU(yd, n) { return yd >= 1 ? 1 : Math.pow(Math.max(yd, 0), 1 / (n || 7)); }

  const API = { GAMMA, clamp, bracket, linfit, interp1, isa, localMach, pOverPinf, ptLoss, cpStar, Dataset, surfModel, snapSurface,
                decodeImage, blendFields, vortDecode, sampler, liftingLine, trefftz, blasiusU, powerLawU, NS };
  G.CFDCORE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
