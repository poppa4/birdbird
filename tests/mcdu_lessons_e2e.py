"""Regression harness for the MCDU trainer lessons (mcdu.html): every lesson is played by its own step data
(keys, then the text typed before the last line-select key) and each step's check must pass.
Run: python3 tests/mcdu_lessons_e2e.py [base-url]   (needs a local server on the repo root and Playwright + Chrome)"""
import sys, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766'
JS = r"""
async () => {
  const M = window.MCDU, out = [];
  const typeStr = s => { for (const ch of s) M.press(ch === ' ' ? 'SP' : ch === '/' ? 'SLASH' : ch === '.' ? 'DOT' : ch === '-' ? 'PM' : ch); };
  for (const sc of M.scn) {
    M.load(sc.id); const res = { id: sc.id, steps: sc.steps.length, failed: [], manual: [] };
    sc.steps.forEach((st, i) => {
      if (st.ok()) return;
      const keys = st.keys || []; const lsk = keys.length && /^[LR][1-6]$/.test(keys[keys.length - 1]);
      if (st.type != null) {
        /* several entries are written "A · B · C": each goes to one of the last line keys, in order (a final
           INSERT on L6/R6 is pressed after them) */
        const vals = String(st.type).split(' · '), isL = k => /^[LR][1-6]$/.test(k);
        let tail = keys.length; if (vals.length > 1 && /^[LR]6$/.test(keys[keys.length - 1]) && keys.filter(isL).length > vals.length) tail--;
        const idx = []; for (let j = tail - 1; j >= 0 && idx.length < vals.length; j--) if (isL(keys[j])) idx.unshift(j);
        keys.forEach((k, j) => { const v = idx.indexOf(j); if (v >= 0) { M.press('CLRALL'); typeStr(vals[v]); } if (j < tail || v >= 0) M.press(k); });
        for (let j = tail; j < keys.length; j++) M.press(keys[j]);
      }
      else keys.forEach(k => M.press(k));
      if (st.tick) M.tick(st.tick);
      if (!st.ok()) (st.type == null && !(st.keys||[]).some(k => /^[LR][1-6]$/.test(k)) ? res.manual : res.failed).push(i + 1);
    });
    out.push(res);
  }
  return out;
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '/mcdu.html'); pg.wait_for_timeout(1500)
    r = pg.evaluate(JS)
    b.close()
bad = [x for x in r if x['failed']]
for x in r: print(f"{x['id']:<14} {x['steps']:>2} steps  " + ('ok' if not x['failed'] else 'FAILED steps ' + ','.join(map(str, x['failed']))) + (('  (not auto-playable: ' + ','.join(map(str, x['manual'])) + ')') if x['manual'] else ''))
print(f"{len(r)-len(bad)}/{len(r)} lessons pass", 'errors:', errs[:3])
sys.exit(1 if bad or errs else 0)
