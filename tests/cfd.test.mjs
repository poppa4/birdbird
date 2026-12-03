// CFD wind tunnel: data integrity, validation checks and the numerical core (cfd-core.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const C = createRequire(import.meta.url)(path.join(root, 'cfd-core.js'));
const D = path.join(root, 'data', 'cfd');
const J = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const IX = J('index.json');

test('every sweep in the index has its data, and every snapshot has its field image', () => {
  assert.ok(IX.sweeps.length >= 1);
  for (const id of IX.sweeps) {
    const sw = J(id + '/sweep.json');
    assert.ok(sw.snaps.length > 0, id + ': snapshots');
    assert.equal(fs.existsSync(path.join(D, id, 'mesh.bin')), !!sw.medges, id + ': mesh.bin only where the grid may be redistributed');
    for (const s of sw.snaps) {
      const f = path.join(D, id, s.f + '.webp');
      assert.ok(fs.existsSync(f), `${id}/${s.f}.webp`);
      assert.ok(fs.statSync(f).size < 220000, `${id}/${s.f}.webp is small enough for phones`);
      assert.equal(s.rng.length, 6); assert.ok(s.rng[1] > s.rng[0] && s.rng[5] > s.rng[4]);
      assert.equal(s.cp.length, sw.geom.length, `${id}/${s.f}: one Cp array per element`);
      assert.ok(Number.isFinite(s.cl) && Number.isFinite(s.cd) && s.cd > 0, `${id}/${s.f}: coefficients`);
    }
  }
});

test('automated aerodynamic regression checks all pass (computed from the CFD data by the build)', () => {
  const ch = IX.valid.checks; assert.ok(ch.length >= 3);
  for (const c of ch) assert.ok(c.ok, `${c.en}: ${c.v} (limit ${c.lim})`);
  for (const c of IX.valid.cp || []) assert.ok(c.rms <= c.lim, `${c.name}: RMS ΔCp ${c.rms.toFixed(3)} > ${c.lim}`);
});

test('interpolation: weights sum to one, a computed point is exact, the symmetric section mirrors', () => {
  for (const id of IX.sweeps) {
    const sw = J(id + '/sweep.json');
    const ds = new C.Dataset({ symmetric: id.startsWith('n0012') }, [sw]);
    const s = sw.snaps[Math.floor(sw.snaps.length / 2)];
    const W = ds.weights(s.m, s.a);
    assert.equal(W.prov, 'cfd'); assert.equal(W.list.length, 1);
    assert.ok(Math.abs(ds.coeffs(W).cl - s.cl) < 1e-12);
    const g = ds.groups[0];
    if (g.alphas.length > 1) {
      const a = 0.5 * (g.alphas[0] + g.alphas[1]), W2 = ds.weights(g.m, a);
      assert.equal(W2.prov, 'interp');
      assert.ok(Math.abs(W2.list.reduce((t, o) => t + o.w, 0) - 1) < 1e-12);
      const cl = ds.coeffs(W2).cl; assert.ok(cl >= Math.min(g.snaps[0].cl, g.snaps[1].cl) - 1e-12 && cl <= Math.max(g.snaps[0].cl, g.snaps[1].cl) + 1e-12);
    }
    if (ds.sym) { const s2 = g.snaps.find(q => q.a > 0); const Wm = ds.weights(g.m, -s2.a); assert.equal(Wm.prov, 'mirror'); assert.ok(Math.abs(ds.coeffs(Wm).cl + s2.cl) < 1e-12); }
  }
});

test('lifting line: elliptic loading, rectangular-wing efficiency and ground effect agree with theory', () => {
  const a0 = 0.11, AR = 8, a = a0 * 180 / Math.PI;
  const ell = C.liftingLine({ AR, taper: 0.4, a0, aL0: 0, alpha: 5, n: 60 });
  const th = a * 5 * Math.PI / 180 / (1 + a / (Math.PI * AR));
  assert.ok(Math.abs(ell.CL / th - 1) < 0.01, 'CL against elliptic-wing theory');
  assert.ok(ell.e > 0.97 && ell.e < 1.02, 'taper 0.4 is close to elliptic');
  const rect = C.liftingLine({ AR, taper: 1, a0, aL0: 0, alpha: 5, n: 60 });
  assert.ok(rect.e > 0.92 && rect.e < 0.97, 'rectangular wing e (Glauert about 0.95)');
  const free = C.liftingLine({ AR, taper: 0.4, a0, aL0: 0, alpha: 5, n: 40 }), k0 = free.CDi / free.CL ** 2;
  for (const hb of [0.1, 0.2, 0.3, 0.5]) {
    const g = C.liftingLine({ AR, taper: 0.4, a0, aL0: 0, alpha: 5, n: 40, h: hb });
    const wies = 1 - (1 - 1.32 * hb) / (1.05 + 7.4 * hb);
    assert.ok(Math.abs(g.CDi / g.CL ** 2 / k0 - wies) < 0.06, `ground effect at h/b ${hb}`);
  }
});

test('derived quantities: stagnation, sonic point and total pressure', () => {
  assert.ok(Math.abs(C.localMach(1, 0.7) - 0.7) < 1e-12);
  assert.ok(Math.abs(C.ptLoss(0, 1, 0.5)) < 1e-12, 'free stream has no total-pressure loss');
  const M = 0.729, cs = C.cpStar(M);
  // isentropic: at Cp* the local Mach number is 1
  const p = C.pOverPinf(cs, M), m = Math.sqrt(5 * (Math.pow((1 + 0.2 * M * M) / p ** (1 / 3.5), 1) - 1));
  assert.ok(Math.abs(m - 1) < 1e-9);
});

test('the CFD page loads its data and code with versioned URLs, and the old tunnel is hidden', () => {
  const h = fs.readFileSync(path.join(root, 'cfd.html'), 'utf8');
  for (const s of ['cfd-core.js', 'cfd-app.js', 'cfd.css']) assert.match(h, new RegExp(s.replace('.', '\\.') + '\\?v=\\d+'));
  assert.match(fs.readFileSync(path.join(root, 'tunnel.html'), 'utf8'), /name="robots" content="noindex"/);
  assert.match(fs.readFileSync(path.join(root, '_redirects'), 'utf8'), /^\/tunnel \/cfd 302$/m);
});
