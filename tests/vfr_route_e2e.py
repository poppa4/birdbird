"""VFR Route Explorer after the commercial-data cleanup (Dec 2026): the page loads without script errors, is called
VFR Route Explorer, shows no openAIP or AIP IFR-point layers, and never asks openAIP, Open-Meteo or the removed AIP files.
Serves the site itself on a free port.
    python3 tests/vfr_route_e2e.py [shot.png]"""
import sys, threading, functools, http.server, socketserver, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/vfr-route.png'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = functools.partial(Quiet, directory=ROOT)
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
res = []
def check(n, c, info=''):
    res.append(bool(c)); print(('ok   ' if c else 'FAIL ') + n + (('  ' + str(info)[:300]) if not c else ''))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1300, 'height': 850})
    errs, bad = [], []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('request', lambda r: bad.append(r.url) if any(k in r.url for k in ('openaip', 'open-meteo', 'fixes-nordic', 'airways-nordic')) else None)
    pg.goto(f'http://127.0.0.1:{port}/route.html', wait_until='domcontentloaded'); pg.wait_for_timeout(7000)
    check('title says VFR Route Explorer', 'VFR Route Explorer' in pg.title(), pg.title())
    pg.click('#lybtn'); pg.wait_for_timeout(500)
    pg.eval_on_selector_all('#layers details', 'ds => ds.forEach(d => d.open = true)')
    txt = pg.inner_text('#layers')
    check('no openAIP in the layers', 'openAIP' not in txt)
    check('no IFR points layer', 'IFR points' not in txt)
    check('no airspace layer', not pg.query_selector('#lyas'))
    pg.screenshot(path=SHOT)
    check('no requests to openAIP, Open-Meteo or AIP files', not bad, bad[:3])
    check('no script errors', not errs, errs[:3])
    pg.goto(f'http://127.0.0.1:{port}/sources.html', wait_until='domcontentloaded'); pg.wait_for_timeout(1500)
    s = pg.inner_text('body')
    check('sources: no non-commercial licence in use', 'CC BY-NC' not in s and 'Non-commercial use' not in s)
    b.close()
srv.shutdown()
print(f'{sum(res)}/{len(res)} passed'); sys.exit(0 if all(res) else 1)
