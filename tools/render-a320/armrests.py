#!/usr/bin/env python3
"""Darkens the two seat armrests in models/a320-shell.bin (they came out in the light lining colour; the real seats have
dark grey armrests). Finds the parts as connected pieces of the structure whose box is an armrest's (about 0.19 x 0.14 x
0.52 m, beside a seat) and scales the colour of their lining-material vertices. Run after shell.py / the hybrid build:
python3 armrests.py ../../models/a320-shell.bin"""
import json, struct, sys
import numpy as np
f = sys.argv[1]; b = bytearray(open(f, 'rb').read()); hl = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + hl]); base = 4 + hl
for g in h['groups']:
    o = base + g['off']; sp, su, sn, si = g['sizes']
    P = np.frombuffer(b, np.int16, g['nv'] * 3, o).reshape(-1, 3).astype(float) / h['S']
    N = np.frombuffer(b, np.uint8, g['nv'] * 4, o + sp + su).reshape(-1, 4)
    I = np.frombuffer(b, np.uint32 if g.get('i32') else np.uint16, g['ni'], o + sp + su + sn).reshape(-1, 3).astype(np.int64)
    _, vid = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True); vid = vid.ravel(); T = vid[I]
    par = np.arange(vid.max() + 1)
    def find(x):
        r = x
        while par[r] != r: r = par[r]
        while par[x] != r: par[x], x = r, par[x]
        return r
    for a, c, d in T:
        ra = find(a); par[find(c)] = ra; par[find(d)] = ra
    root = np.array([find(x) for x in range(len(par))]); tr = root[T[:, 0]]; n = 0
    for r in np.unique(tr):
        vs = np.unique(I[tr == r]); p = P[vs]; d = p.max(0) - p.min(0)
        if abs(d[0] - 0.194) < 0.03 and abs(d[1] - 0.139) < 0.03 and abs(d[2] - 0.517) < 0.05 and 0.6 < abs(p[:, 0].mean()) < 1.0:
            for v in vs:
                if N[v, 3] == 0:
                    c = N[v, :3].astype(float); y = c.mean(); N[v, :3] = np.clip((y + (c - y) * 0.5) * 0.36, 0, 255).astype(np.uint8); n += 1
    print(g['tex'], 'armrest vertices darkened:', n)
open(f, 'wb').write(bytes(b))
