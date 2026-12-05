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
