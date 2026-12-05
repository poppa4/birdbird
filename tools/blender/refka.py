"""Cockpit structure and airframe from the FlightGear Beechcraft Super King Air by Emmanuel Baranger (helijah), GPL
(see ref/README.md). Reference frame: x aft (nose −), y right, z up, metres. Cockpit frame (b200.py): x right, y up, z aft.
The cabin is narrowed to the 54 in interior (SX); height and length as modelled; the panel's top edge lands on b200.py's
main panel."""
import os
import numpy as np

R = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'kingair_helijah.npz'))
SX, DY, DZ = 0.89, -0.035, 3.62


def ck(P, sx=SX, dy=DY, dz=DZ):
    P = np.asarray(P, float)
    return np.stack([P[:, 1] * sx, P[:, 2] + dy, P[:, 0] + dz], 1)


def polys(key, tf=ck):
    """[(points (n×3) in the cockpit frame, face colour)] for one reference part"""
    V = tf(R[key + '_V']); FL = R[key + '_FL']; F = R[key + '_F']; C = R[key + '_C'] if key + '_C' in R.files else None
    out = []; i = 0
    for fi, n in enumerate(FL):
        out.append((V[F[i:i + n]], None if C is None else C[fi])); i += n
    return out


def clip(P, zc):
    """part of polygon P with z ≤ zc"""
    out = []; n = len(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; ia, ib = a[2] <= zc, b[2] <= zc
        if ia:
            out.append(a)
        if ia != ib:
            t = (zc - a[2]) / (b[2] - a[2]); out.append(a + (b - a) * t)
    return np.array(out)


def normal(P):
    n = np.zeros(3)
    for i in range(len(P)):
        n += np.cross(P[i], P[(i + 1) % len(P)])
    L = np.linalg.norm(n); return n / L if L > 1e-12 else n


def add(g, key, mat, zmax=None, keep=None, tf=ck):
    """reference part into Geo g; mat: name or fn(points, colour, normal) → name/None (None drops the face)"""
    for P, c in polys(key, tf):
        if keep is not None and not keep(P):
            continue
        if zmax is not None:
            P = clip(P, zmax)
            if len(P) < 3:
                continue
        m = mat(P, c, normal(P)) if callable(mat) else mat
        if m:
            g.add(P, [list(range(len(P)))], m)
    return g


def add_uv(g, key, mat, tf=ck):
    """reference part with its own texture coordinates (g.LUV, one list of (u, v) per face): the airframe livery"""
    V = tf(R[key + '_V']); FL = R[key + '_FL']; F = R[key + '_F']; UV = R[key + '_UV']
    if not hasattr(g, 'LUV'):
        g.LUV = []
    g.LUV += [None] * (len(g.F) - len(g.LUV))
    i = 0
    for n in FL:
        g.add(V[F[i:i + n]], [list(range(n))], mat); g.LUV.append(UV[i:i + n].tolist()); i += n
    return g


def triangles(keys, tf=ck, keep=None):
    """all faces of the parts as triangles (n×3×3), for ray casts"""
    T = []
    for k in keys:
        for P, c in polys(k, tf):
            if keep is not None and not keep(P):
                continue
            for j in range(1, len(P) - 1):
                T.append((P[0], P[j], P[j + 1]))
    return np.array(T, float)


def ray(T, o, d):
    """nearest hit of the ray o + t·d (t > 0) on triangles T: (point, unit normal facing the ray) or None"""
    o = np.asarray(o, float); d = np.asarray(d, float); d = d / np.linalg.norm(d)
    e1 = T[:, 1] - T[:, 0]; e2 = T[:, 2] - T[:, 0]
    p = np.cross(d, e2); det = np.einsum('ij,ij->i', e1, p)
    ok = np.abs(det) > 1e-12; inv = np.where(ok, 1.0 / np.where(ok, det, 1), 0)
    s = o - T[:, 0]; u = np.einsum('ij,ij->i', s, p) * inv
    q = np.cross(s, e1); v = np.einsum('j,ij->i', d, q) * inv; t = np.einsum('ij,ij->i', e2, q) * inv
    hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6)
    if not hit.any():
        return None
    i = int(np.argmin(np.where(hit, t, np.inf)))
    n = np.cross(e1[i], e2[i]); n = n / np.linalg.norm(n)
    if np.dot(n, d) > 0:
        n = -n
    return o + d * t[i], n


def add_reveals(g, frame, seal, zmax, part=0.3):
    """window reveals (inttour): each quad split along its depth, the part next to the glass a black rubber seal"""
    G = ck(R['vitres_V']); G = G[G[:, 2] < zmax + 0.2]
    for P, c in polys('inttour'):
        if P[:, 2].mean() >= zmax:
            continue
        if len(P) == 4:
            dist = np.array([np.min(np.linalg.norm(G - p, axis=1)) for p in P])
            near = dist < 0.025
            if near.sum() == 2:
                k = int(np.argmax([near[i] and near[(i + 1) % 4] for i in range(4)]))
                if near[k] and near[(k + 1) % 4]:
                    a, b, c2, d2 = P[k], P[(k + 1) % 4], P[(k + 2) % 4], P[(k + 3) % 4]   # a-b at the glass, c2-d2 on the lining
                    m1 = b + (c2 - b) * part; m0 = a + (d2 - a) * part
                    if not hasattr(g, 'GASKET'):
                        g.GASKET = []
                    g.GASKET.append((a.copy(), b.copy(), -normal(np.array([a, b, c2, d2]))))
                    g.add(np.array([a, b, m1, m0]), [[0, 1, 2, 3]], seal)
                    g.add(np.array([m0, m1, c2, d2]), [[0, 1, 2, 3]], frame)
                    continue
        g.add(P, [list(range(len(P)))], frame)
    return g


def chains(segs, tol=1e-5):
    """join segments [(p, q), …] that share end points into polylines (lists of points); a polyline runs through points
    where exactly two segments meet and stops at ends and junctions"""
    key = lambda p: tuple(np.round(np.asarray(p, float) / tol).astype(np.int64))
    adj = {}
    for i, (p, q) in enumerate(segs):
        adj.setdefault(key(p), []).append((i, 0)); adj.setdefault(key(q), []).append((i, 1))
    used = [False] * len(segs); out = []
    def walk(i, start):                       # start: which end of segment i the line begins at
        used[i] = True
        line = [np.asarray(segs[i][start], float), np.asarray(segs[i][1 - start], float)]
        while True:
            inc = adj[key(line[-1])]
            if len(inc) != 2:
                break
            nxt = [(j, e) for j, e in inc if not used[j]]
            if not nxt:
                break
            j, e = nxt[0]; used[j] = True; line.append(np.asarray(segs[j][1 - e], float))
        return line
    for k, inc in adj.items():                # open lines from their ends and junctions
        if len(inc) != 2:
            for i, e in inc:
                if not used[i]:
                    out.append(walk(i, e))
    for i in range(len(segs)):                # what is left: closed loops
        if not used[i]:
            out.append(walk(i, 0))
    return out


def material_seams(g, pairs, tol=1e-6):
    """edges of Geo g between faces of two different materials {a, b} in pairs, as polylines with the mean normal of the
    two faces at each point (for the gap lines where trim parts meet)"""
    V = np.concatenate(g.V); key = {}
    vid = [key.setdefault(tuple(np.round(v / tol).astype(np.int64)), len(key)) for v in V]
    pos = {}
    for i, v in enumerate(V):
        pos.setdefault(vid[i], v)
    ef = {}
    for fi, f in enumerate(g.F):
        ids = [vid[i] for i in f]
        for a, b in zip(ids, ids[1:] + ids[:1]):
            if a != b:
                ef.setdefault((min(a, b), max(a, b)), []).append(fi)
    want = {frozenset(p) for p in pairs}
    segs = []
    for (a, b), fs in ef.items():
        if len(fs) != 2:
            continue
        m0, m1 = g.Mt[fs[0]], g.Mt[fs[1]]
        if m0 != m1 and frozenset((m0, m1)) in want:
            segs.append((pos[a], pos[b]))
    return chains(segs)
