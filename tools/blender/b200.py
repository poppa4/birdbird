"""King Air B200-class two-crew flight deck → models/b200-cockpit.glb

Run:  python3 tools/blender/b200.py [outdir] [--no-render]
Cockpit frame (same as b200-3d.js / cockpit3d.js): metres, x right, y up, z aft; origin on the centre line at the cabin
reference height, 12 cm below the left-seat design eye. Proportions: see SOURCES.md.
Live panel drawing: b200panel.js (2000 × 1780 units). The main panel and the four sub-planes (upper panel, pedestal, fuel
panel on the left console, circuit breakers on the right console) are placed exactly where b200-3d.js puts them.
"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import cocklib as C
import parts as Pt
from cocklib import Geo, grid, rbox, box, tube, lathe, prism, T, RX, RY, RZ, M, basis, xf, v3, nrm, D2R
from parts import SubPlane, sstep

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(os.path.dirname(__file__), '../../models')
RENDER = '--no-render' not in sys.argv
TEX = os.environ.get('COCKPIT_TEX', '/tmp/blender3d/tex')
SHOTS = os.environ.get('COCKPIT_SHOTS', '/tmp/gltfshots')
PANEL_IMG = os.environ.get('PANEL_IMG_B200', '/tmp/blender3d/b200_full.png')

YF, YR, YS, XW = -1.12, 0.376, -0.20, 0.69
ZWB, ZWT, ZB, ZR = -1.24, -0.80, 0.18, 0.80
EYE_L, EYE_R = (-0.37, 0.12, 0.0), (0.37, 0.12, 0.0)
PS, TILT, PV = 0.00058, 10, 1266
YK = [(323, 1047), (1657, 1026)]
# glareshield top edge of the panel drawing (path.glare in b200panel.js, sampled from the live page)
GL = [(20, 371.8), (69, 357.1), (118, 344.8), (167, 333.4), (216, 323.6), (265, 314.8), (314, 307.1), (363, 300), (412, 293.4), (461, 287.5), (510, 282.1),
      (559, 277.2), (608, 272.9), (657, 238.1), (706, 218.1), (1294, 218.1), (1343, 264.6), (1392, 268.9), (1441, 273.4), (1490, 278.3), (1539, 282.5),
      (1588, 286.4), (1637, 292.3), (1686, 298.8), (1735, 306.7), (1784, 315.1), (1833, 324.1), (1882, 336), (1931, 349), (1980, 364.9)]
GLu = np.array([p[0] for p in GL]); GLv = np.array([p[1] for p in GL])


def topv(u):
    return float(np.interp(u, GLu, GLv))


# main panel as a plane: v down the panel leans aft by the tilt
_EX = v3(PS, 0, 0); _EY = v3(0, -PS * math.cos(TILT * D2R), PS * math.sin(TILT * D2R))
_PO = v3(0, -0.27, -0.93) - _EX * 1000 - _EY * 600
MAIN = SubPlane([0, 218, 2000, PV - 218], PS, list(_PO + _EX * 1000 + _EY * (218 + (PV - 218) / 2)), pitch=-TILT)
UPPER = SubPlane([814, 0, 366, 242], 0.0008, [0, 0.27, -0.74], pitch=35)
PED = SubPlane([664, 1246, 660, 534], 0.0005, [0, -0.7125, -0.7435], pitch=-60)
FUEL = SubPlane([4, 1246, 520, 374], 0.0005, [-0.632, -0.50, -0.66], yaw=90, pitch=-30)
CB = SubPlane([1522, 1246, 476, 534], 0.0005, [0.632, -0.50, -0.62], yaw=-90, pitch=-30)


def pp(u, v, o=0.0):
    return MAIN.p(u, v, o)


# ---- cabin cross-section: one section for floor, walls and roof (half, x ≥ 0, floor → roof centre), corner-cut smooth.
# 54 in wide, 57 in high (SOURCES.md); vertical sidewall up to the sill, then the roof curve. Every shell surface lies on it,
# so walls, posts, window frames and headliner are one continuous skin.
def _chaikin(P, k):
    P = np.asarray(P, float)
    for _ in range(k):
        Q = [P[0]]
        for a, b in zip(P[:-1], P[1:]):
            Q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        Q.append(P[-1]); P = np.array(Q)
    return P


_HP = _chaikin([(XW, YF), (XW, -0.16), (0.684, 0.02), (0.655, 0.15), (0.60, 0.25), (0.50, 0.325), (0.34, 0.364), (0.15, YR), (0.0, YR)], 5)
_HS = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(_HP, axis=0), axis=1))])
SROOF = float(_HS[-1])                       # arc length floor → roof centre
Y_CORNER = 0.275                             # top corners of the windshield sit on the section here


def sec(s):
    """section point (x ≥ 0, y) at arc length s from the floor"""
    return float(np.interp(s, _HS, _HP[:, 0])), float(np.interp(s, _HS, _HP[:, 1]))


def sec_t(s):
    """unit tangent (dx, dy) of the half section at s (toward the roof centre)"""
    a, b = np.array(sec(max(0, s - 0.004))), np.array(sec(min(SROOF, s + 0.004)))
    d = b - a; return d / np.linalg.norm(d)


def s_of_y(y):
    k = int(np.searchsorted(_HP[:, 1], 0.33))
    return float(np.interp(y, _HP[:k, 1], _HS[:k]))


def x_of_y(y):
    return sec(s_of_y(y))[0]


def y_roof(x):
    """roof height above |x| (only for |x| at or inside the windshield corners)"""
    k = int(np.searchsorted(_HP[:, 1], Y_CORNER - 0.02))
    return float(np.interp(abs(x), _HP[k:, 0][::-1], _HP[k:, 1][::-1]))


def x_roof(y):
    """|x| of the roof at height y (above the windshield corners)"""
    k = int(np.searchsorted(_HP[:, 1], Y_CORNER - 0.02))
    return float(np.interp(y, _HP[k:, 1], _HP[k:, 0]))


X1 = x_of_y(Y_CORNER)


# the fuselage narrows toward the nose ahead of the side consoles: the walls close in on the panel ends
KT_Z0, KT_Z1, KT = -0.80, -1.02, 0.85


def ktaper(z):
    t = min(1.0, max(0.0, (KT_Z0 - z) / (KT_Z0 - KT_Z1)))
    return 1.0 - (1.0 - KT) * t * t * (3 - 2 * t)


def wall_x(y, z):
    """|x| of the sidewall at height y (up to the windshield corners) and station z"""
    return x_of_y(y) * ktaper(z)


def cyl(sd, s, z, o=0.0):
    """shell point on side sd (−1 left, +1 right) at arc length s, station z; o = offset outward (+) / inward (−)"""
    x, y = sec(s); tx, ty = sec_t(s)
    return v3(sd * (x + ty * o) * ktaper(z), y - tx * o, z)


def ws(a, t):
    """two-piece windshield: a across (−1 … 1), t base (0) → top (1). Its whole outline lies on the cabin section, so the
    posts, header and headliner close onto it without gaps"""
    by = -0.035 + 0.02 * a * a; bz = ZWB + 0.16 * a * a
    ty = y_roof(abs(a) * X1); tz = ZWT + 0.07 * a * a
    ys = -0.015 + (Y_CORNER + 0.015) * t
    z = bz + (tz - bz) * t - 0.03 * math.sin(math.pi * t)
    return v3(a * x_of_y(ys) * ktaper(z), by + (ty - by) * t, z)


MATS = {
    'trim':      dict(color=(0.66, 0.65, 0.62), rough=0.7, tex='plastic', tile=0.15, nstr=0.6),
    'trim_dark': dict(color=(0.46, 0.46, 0.45), rough=0.72, tex='plastic', tile=0.15, nstr=0.6),
    'headliner': dict(color=(0.80, 0.79, 0.76), rough=0.85, tex='headliner', tile=0.10, nstr=0.5),
    'frame':     dict(color=(0.62, 0.62, 0.60), rough=0.6, tex='plastic', tile=0.15, nstr=0.4),
    'glareshield': dict(color=(0.05, 0.05, 0.052), rough=0.85, tex='leather', tile=0.18, nstr=0.8),
    'panel_body': dict(color=(0.09, 0.09, 0.095), rough=0.55, tex='plastic', tile=0.15, nstr=0.35),
    'console':   dict(color=(0.13, 0.13, 0.14), rough=0.6, tex='plastic', tile=0.15, nstr=0.4),
    'carpet':    dict(color=(0.055, 0.075, 0.16), rough=0.97, tex='carpet', tile=0.25, nstr=1.0),
    'firewall':  dict(color=(0.05, 0.06, 0.11), rough=0.9, tex='carpet', tile=0.25, nstr=0.6),
    'leather':   dict(color=(0.30, 0.29, 0.28), rough=0.5, tex='leather', tile=0.12, nstr=0.55),
    'leather_dark': dict(color=(0.14, 0.14, 0.14), rough=0.55, tex='leather', tile=0.12, nstr=0.5),
    'alu':       dict(color=(0.62, 0.63, 0.65), rough=0.42, metal=0.55, tex='metal', tile=0.2, nstr=0),
    'chrome':    dict(color=(0.78, 0.78, 0.80), rough=0.22, metal=0.6),
    'steel_dark': dict(color=(0.22, 0.23, 0.24), rough=0.5, metal=0.5),
    'black':     dict(color=(0.035, 0.035, 0.04), rough=0.42),
    'black_matte': dict(color=(0.045, 0.045, 0.05), rough=0.8, tex='plastic', tile=0.1, nstr=0.4),
    'rubber':    dict(color=(0.03, 0.03, 0.03), rough=0.92),
    'knob_black': dict(color=(0.03, 0.03, 0.033), rough=0.35),
    'knob_blue': dict(color=(0.08, 0.24, 0.62), rough=0.35),
    'knob_red':  dict(color=(0.66, 0.07, 0.05), rough=0.35),
    'white':     dict(color=(0.88, 0.88, 0.86), rough=0.35),
    'gear_knob': dict(color=(0.90, 0.90, 0.88), rough=0.3),
    'pedal':     dict(color=(0.16, 0.17, 0.18), rough=0.5, metal=0.4),
    'yoke':      dict(color=(0.05, 0.05, 0.055), rough=0.4),
    'yoke_hub':  dict(color=(0.16, 0.16, 0.17), rough=0.45),
    'strap':     dict(color=(0.20, 0.21, 0.23), rough=0.9, tex='fabric', tile=0.12, nstr=0.8),
    'curtain':   dict(color=(0.16, 0.17, 0.20), rough=0.95, tex='fabric', tile=0.2, nstr=0.9),
    'skin':      dict(color=(0.93, 0.93, 0.91), rough=0.32, ao=False),
    'skin_under': dict(color=(0.82, 0.82, 0.80), rough=0.45, ao=False),
    'stripe':    dict(color=(0.55, 0.12, 0.10), rough=0.35, ao=False),
    'prop':      dict(color=(0.04, 0.04, 0.045), rough=0.5, ao=False),
    'prop_tip':  dict(color=(0.85, 0.80, 0.20), rough=0.4, ao=False),
    'spinner':   dict(color=(0.75, 0.76, 0.78), rough=0.25, metal=0.6, ao=False),
    'exhaust':   dict(color=(0.20, 0.18, 0.17), rough=0.6, ao=False),
    'panel_face': dict(color=(1, 1, 1), rough=0.6, ao=False, tex='panelph', nstr=0),
    'glass':     dict(color=(0.80, 0.86, 0.90), rough=0.05, alpha=0.10, double=True, ao=False),
}
SEATM = dict(cover='leather', side='leather_dark', shell='console', metal='steel_dark')
SEAT_Z = -0.02


def _patch(g, P, mat, wrap=False):
    """quad sheet from a (rows × cols × 3) point array; normals toward the cabin axis"""
    P = np.asarray(P, float); nr, nc = P.shape[:2]
    V = P.reshape(-1, 3); F = []
    cols = nc if wrap else nc - 1
    for j in range(nr - 1):
        for i in range(cols):
            i1 = (i + 1) % nc
            F.append([j * nc + i, j * nc + i1, (j + 1) * nc + i1, (j + 1) * nc + i])
    mid = P[nr // 2, nc // 2]
    g.add(V, F, mat, toward=v3(0, -0.30, mid[2]))


# ---- side windows: one large crew window each side, front edge parallel to the A post, rounded corners
WIN_Y0, WIN_Y1, WIN_ZR, WIN_GAP, WIN_R = -0.06, 0.25, 0.12, 0.07, 0.07
ZA = ZWB + 0.16                  # windshield base corner station
ZC = 0.34                        # aft end of the window block


def zf_side(s):
    """front edge of the shell along the side: the windshield side edge above its base corner, else the corner station"""
    y = sec(s)[1]
    if y <= -0.015:
        return ZA
    t = min(1.0, (y + 0.015) / (Y_CORNER + 0.015))
    return float(ws(1, t)[2])


def win_contour(n=480):
    """the window outline in (s, z), dense, counter-clockwise: a convex quad with its corners rounded (inset, then out)"""
    sb, st = s_of_y(WIN_Y0), s_of_y(WIN_Y1)
    s_ws, s_wt = s_of_y(-0.015), s_of_y(Y_CORNER)
    za, zb = zf_side(s_ws), zf_side(s_wt)
    zl = lambda q: za + (zb - za) * (q - s_ws) / (s_wt - s_ws) + WIN_GAP     # straight line parallel to the post
    Q = [np.array(c) for c in ((sb, zl(sb)), (sb, WIN_ZR), (st, WIN_ZR), (st, zl(st)))]
    n4 = len(Q); E = [(Q[i], Q[(i + 1) % n4]) for i in range(n4)]
    area = sum(a[0] * b[1] - a[1] * b[0] for a, b in E)
    def onrm(a, b):
        d = (b - a) / np.linalg.norm(b - a); nn = np.array([d[1], -d[0]])
        return nn if area > 0 else -nn
    N = [onrm(a, b) for a, b in E]
    def isect(p1, d1, p2, d2):
        A = np.array([d1, -d2]).T; t = np.linalg.solve(A, p2 - p1); return p1 + d1 * t[0]
    pts = []
    for i in range(n4):
        a, b = E[i - 1]; c, d = E[i]
        qi = isect(a - N[i - 1] * WIN_R, b - a, c - N[i] * WIN_R, d - c)
        a0 = math.atan2(N[i - 1][1], N[i - 1][0]); a1 = math.atan2(N[i][1], N[i][0])
        da = (a1 - a0) % (2 * math.pi)
        if da > math.pi: da -= 2 * math.pi
        for k in range(24):
            th = a0 + da * k / 23; pts.append(qi + WIN_R * np.array([math.cos(th), math.sin(th)]))
    # resample evenly along the outline
    P = np.array(pts + [pts[0]]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    tt = np.linspace(0, L[-1], n, endpoint=False)
    return np.stack([np.interp(tt, L, P[:, 0]), np.interp(tt, L, P[:, 1])], 1)


def _side(g, sd, cab):
    s_bb, s_ws, s_wt = s_of_y(-0.10), s_of_y(-0.015), s_of_y(Y_CORNER)
    Cd = win_contour()
    cen = Cd.mean(0); hs = (Cd[:, 0].max() - Cd[:, 0].min()) / 2; hz = (Cd[:, 1].max() - Cd[:, 1].min()) / 2
    ang = lambda q: math.atan2((q[0] - cen[0]) / hs, (q[1] - cen[1]) / hz)
    # outer boundary of the window block, sampled once and shared with the neighbouring sheets
    Zb = list(np.linspace(ZA, ZC, 30))                                            # bottom edge (s = s_bb), fore → aft
    Sa = list(np.linspace(s_bb, s_wt, 12))                                        # aft edge (z = ZC), bottom → top
    Zt = list(np.linspace(ZC, zf_side(s_wt), 28))                                 # top edge (s = s_wt), aft → fore
    Sf = list(np.linspace(s_wt, s_ws, 12)) + list(np.linspace(s_ws, s_bb, 4))[1:]  # front edge, top → bottom
    B = [(s_bb, z) for z in Zb[:-1]] + [(q, ZC) for q in Sa[:-1]] + [(s_wt, z) for z in Zt[:-1]] + [(q, zf_side(q)) for q in Sf[:-1]]
    B = np.array(B)
    # matching outline points: same direction from the window centre (scaled so the window reads as a square)
    ca = np.array([ang(q) for q in Cd]); order = np.argsort(ca); ca = ca[order]; Cs = Cd[order]
    ca = np.concatenate([ca - 2 * math.pi, ca, ca + 2 * math.pi]); Cs = np.concatenate([Cs, Cs, Cs])
    Cm = np.array([[np.interp(ang(q), ca, Cs[:, 0]), np.interp(ang(q), ca, Cs[:, 1])] for q in B])
    lv = (0, 0.18, 0.45, 1.0)
    ring = [[cyl(sd, *(Cm[k] + (B[k] - Cm[k]) * f)) for k in range(len(B))] for f in lv]
    _patch(g, ring, 'trim', wrap=True)
    # aft of the window: plain wall to the cockpit divider
    Za = list(np.linspace(ZC, ZR, 10))
    _patch(g, [[cyl(sd, q, z) for z in Za] for q in Sa], 'trim')
    # cheek ahead of the window block, beside the glareshield
    Zk = list(np.linspace(-1.26, ZA, 5))
    Sk = [q for q in Sf if q <= s_ws + 1e-9][::-1]
    _patch(g, [[cyl(sd, q, z) for z in Zk] for q in Sk], 'trim')
    # lower wall: floor → just under the window block, firewall → divider (columns include every z above it)
    Zl = sorted(set([round(z, 6) for z in Zk + Zb + Za]))
    Sl = list(np.linspace(0, s_bb, 9))
    _patch(g, [[cyl(sd, q, z) for z in Zl] for q in Sl], 'trim')
    # window: trim lip on the wall, the reveal through the skin, and the pane at the outer end of the reveal
    Cw = Cd[::3]; n = len(Cw); T3 = []
    prof = [(0.045, 0.0), (0.040, 0.004), (0.028, 0.008), (0.010, 0.009), (0.0, 0.005), (-0.003, -0.004), (-0.004, -0.030), (-0.002, -0.062)]
    for k in range(n):
        q = Cw[k]; dq = Cw[(k + 1) % n] - Cw[k - 1]; dq = dq / np.linalg.norm(dq)
        nq = np.array([dq[1], -dq[0]])
        if np.dot(nq, q - cen) < 0: nq = -nq                                     # in-surface, away from the opening
        tx, ty = sec_t(q[0]); ts = v3(sd * tx, ty, 0)
        d3 = nrm(ts * nq[0] + v3(0, 0, 1) * nq[1])
        base = cyl(sd, q[0], q[1]); nin = cyl(sd, q[0], q[1], -1.0) - base
        T3.append([base + d3 * d + nin * h for d, h in prof])
    _patch(g, np.array(T3).transpose(1, 0, 2), 'frame', wrap=True)
    return Cd, cen


def win_glass(sd):
    g = Geo(); Cd = win_contour(); cen = Cd.mean(0)
    rings = [[cyl(sd, *(cen + (q - cen) * f), 0.058) for q in Cd[::6]] for f in (1.0, 0.7, 0.4, 0.02)]
    _patch(g, rings, 'glass', wrap=True)
    return g


def shell():
    g = Geo(); cab = v3(0, -0.3, 0.1)
    def floor(u, v):
        z = -1.24 + v * (ZR + 1.24)
        return (-XW - 0.02 + u * 2 * (XW + 0.02), YF + 0.12 * min(1, max(0, (-1.0 - z) / 0.2)), z)
    grid(g, 12, 24, floor, 'carpet', toward=cab)
    grid(g, 12, 6, lambda u, v: (-XW - 0.02 + u * 2 * (XW + 0.02), YF + 0.12 + v * (-0.62 - YF - 0.12), -1.24 - 0.03 * v), 'firewall', toward=cab)
    for sd in (-1, 1):
        _side(g, sd, cab)
    # headliner: the section over the roof, from the windshield header to the divider (columns match the side block)
    s_wt = s_of_y(Y_CORNER)
    zf0 = zf_side(s_wt)
    Zr = sorted(set([round(z, 6) for z in list(np.linspace(ZC, zf0, 28)) + list(np.linspace(ZC, ZR, 10))]))
    vr = [(z - zf0) / (ZR - zf0) for z in Zr]
    rows = []
    for sg in np.linspace(-(SROOF - s_wt), SROOF - s_wt, 33):
        sd = -1 if sg < 0 else 1; q = SROOF - abs(sg)
        x = sec(q)[0]; zf = float(ws(sd * min(1, x / X1), 1)[2])
        rows.append([cyl(sd, q, zf + v * (ZR - zf)) for v in vr])
    _patch(g, rows, 'headliner')
    for sd in (-1, 1):
        rbox(g, (0.07, 0.05, 0.44), (0.02, 0.02, 0.03), 'leather_dark', m=T(sd * (XW - 0.05), -0.36, 0.14), seg=3, flat=(2, 1, 4))  # armrest
        # sill rail under the window: a padded ledge along the wall from the side console back to the divider
        sr = [cyl(sd, s_of_y(-0.135), z, -0.012) for z in np.linspace(-0.78, ZR - 0.01, 12)]
        tube(g, sr, 0.022, 'trim_dark', sides=10, ry=0.012, up=v3(0, 1, 0))
        # side console (left: fuel panel; right: circuit breakers) – the live sub-panel sits on its sloped top
        P = [(-0.70, YF), (-0.70, -0.387), (-0.574, -0.604), (-0.574, YF)]
        if sd > 0:
            P = [(-x, y) for x, y in P][::-1]
        prism(g, P, 0.50, 'console', m=T(0, 0, -0.65))
        tube(g, [v3(sd * 0.70, -0.387, -0.90), v3(sd * 0.70, -0.387, -0.40)], 0.008, 'trim_dark', sides=6)
        rbox(g, (0.03, 0.22, 0.34), 0.01, 'trim_dark', m=T(sd * (XW - 0.012), -0.68, -0.12), seg=2, flat=1)   # chart pocket
        # A post: a padded trim strip along the windshield edge, flush with the shell
        ap = [ws(sd, i / 14) + (cyl(sd, s_of_y(ws(sd, i / 14)[1]), 0, -1.0) - cyl(sd, s_of_y(ws(sd, i / 14)[1]), 0)) * 0.006 for i in range(15)]
        tube(g, ap, 0.026, 'frame', sides=10, ry=0.012, up=v3(sd, 0.25, 0.3))
        # fresh-air eyeball outlet on the cheek, map light aft of the window
        pe = cyl(sd, s_of_y(-0.05), -1.16, -0.002)
        lathe(g, [(0, 0), (0.03, 0), (0.03, 0.01), (0.022, 0.018), (0, 0.018)], 'black', seg=16, m=M(T(*pe), RZ(sd * math.pi / 2)))
        pm = cyl(sd, s_of_y(0.20), 0.27, -0.002)
        lathe(g, [(0, 0), (0.016, 0), (0.016, 0.03), (0, 0.03)], 'black', seg=12, m=M(T(*pm), RZ(sd * 1.1)))
        # sun visor folded up under the headliner, behind the header
        vc = v3(sd * 0.33, y_roof(0.33) - 0.026, ZWT + 0.13)
        rbox(g, (0.34, 0.012, 0.15), (0.02, 0.005, 0.02), 'trim', m=M(T(*vc), RX(0.12)), seg=2, flat=(4, 1, 2))
        tube(g, [vc + v3(sd * 0.17, 0.004, -0.07), vc + v3(-sd * 0.17, 0.004, -0.07)], 0.005, 'alu', sides=8)
        x0 = sd * 0.37
        Pt.harness(g, v3(x0 + sd * 0.11, -0.18 + 0.62, SEAT_Z + 0.44), v3(x0 + sd * 0.11, 0.05, SEAT_Z + 0.32), v3(x0 + sd * 0.02, -0.40, SEAT_Z + 0.16),
                   v3(x0 - sd * 0.10, -0.66, SEAT_Z + 0.05), 'strap', 'alu')
    # windshield header and centre post (trim over the glass edges)
    hdr = [ws(-1 + i / 12, 1) + v3(0, -0.010, 0.012) for i in range(25)]
    tube(g, hdr, 0.03, 'frame', sides=8, ry=0.014, up=v3(0, 0.5, 1))
    cp = [ws(0, i / 10) + v3(0, 0, 0.010) for i in range(11)]
    tube(g, cp, 0.028, 'frame', sides=8, ry=0.016, up=v3(0, 0, 1))
    # upper panel pod: from the windshield header back to the roof; the live upper panel is its lower face
    hw = (UPPER.rect[2] / 2 + 16) * UPPER.ps
    pb = UPPER.p(997, 242 + 16, 0.002); pt = UPPER.p(997, -12, 0.002)
    pod = [(pb[2], pb[1]), (pt[2], pt[1]), (pt[2], YR + 0.03), (pb[2] - 0.01, YR + 0.03)]
    prism(g, pod, 2 * hw, 'console', m=basis(v3(0, 0, 0), v3(0, 0, 1), v3(0, 1, 0), v3(1, 0, 0)))
    # magnetic compass hanging from the header on the centre post
    cpos = ws(0, 0.80) + v3(0, -0.02, 0.07)
    tube(g, [ws(0, 0.95) + v3(0, -0.01, 0.03), cpos + v3(0, 0.03, 0)], 0.008, 'black', sides=8)
    rbox(g, (0.062, 0.05, 0.05), 0.012, 'black', m=T(*cpos), seg=3, flat=1)
    lathe(g, [(0, 0), (0.019, 0), (0.019, 0.004), (0, 0.004)], 'white', seg=20, m=M(T(*(cpos + v3(0, 0.002, 0.025))), RX(math.pi / 2)))
    # cockpit divider behind the seats, cut to the section, with a curtain in the doorway
    for sd in (-1, 1):
        def div(u, v, sd=sd):
            y = YF + v * (y_roof(0.26) - YF); xw = x_of_y(y) if y <= Y_CORNER else max(0.26, x_roof(y))
            return (sd * (0.26 + u * (xw - 0.26 + 0.004)), y, ZR)
        grid(g, 4, 14, div, 'trim_dark', toward=cab)
    grid(g, 8, 3, lambda u, v: (-0.26 + u * 0.52, 0.10 + v * (y_roof(-0.26 + u * 0.52) + 0.004 - 0.10), ZR), 'trim_dark', toward=cab)
    tube(g, [v3(-0.26, YF, ZR - 0.01), v3(-0.26, 0.1, ZR - 0.01), v3(0.26, 0.1, ZR - 0.01), v3(0.26, YF, ZR - 0.01)], 0.012, 'trim', sides=6)
    grid(g, 24, 6, lambda u, v: (-0.25 + u * 0.50, YF + v * (0.09 - YF), ZR + 0.03 + 0.012 * math.sin(u * 2 * math.pi * 6)), 'curtain', toward=cab)
    panel_body(g)
    pedestal(g)
    for xc in (-0.37, 0.37):
        Pt.seat(g, xc, SEAT_Z, YF, SEATM, cush_y=-0.75, w=0.50, back_h=0.68, recline=13, armrests=True)
    return g


def panel_body(g):
    cab = v3(0, -0.3, 0.1)
    for sd in (-1, 1):
        u0 = 20 if sd < 0 else 1980; v0 = topv(u0)
        def cap(a, b):
            p = pp(u0, v0 + b * (PV - v0), 0.002)
            w = wall_x(p[1], p[2]) + 0.004
            return (sd * (abs(p[0]) + a * (w - abs(p[0]))), p[1], p[2])
        grid(g, 1, 8, cap, 'panel_body', toward=cab)
    grid(g, 30, 1, lambda a, b: pp(20 + a * 1960, topv(20 + a * 1960) + b * (PV - topv(20 + a * 1960)), 0.008), 'panel_body', toward=cab)
    # lower lip & knee area
    tube(g, [pp(u, PV + 6, -0.012) for u in np.linspace(20, 1980, 21)], 0.02, 'leather_dark', sides=10, ry=0.015, up=-MAIN.pn)
    # short lip under the subpanels only: the footwells stay open so the rudder pedals are in view (as in the aircraft)
    grid(g, 16, 2, lambda a, b: pp(20 + a * 1960, PV + 14, 0.0) + v3(0, 0.012 * b, -0.05 * b), 'black_matte', toward=v3(0, -1.0, 0.2))
    # glareshield: padded lip along the top edge, then the shroud to the windshield base
    us = np.linspace(20, 1980, 41)
    tube(g, [pp(u, topv(u) - 3, -0.007) for u in us], 0.024, 'glareshield', sides=12, ry=0.017, up=v3(0, 1, 0.2))
    L3 = [pp(u, topv(u) - 14, 0.004) + v3(0, 0.014, 0) for u in us]
    F3 = [ws(max(-1, min(1, (u - 1000) / 980)), 0) + v3(0, -0.004, 0) for u in us]
    n = len(us) - 1
    def shroud(a, b):
        f = a * n; i = min(n - 1, int(f)); t = f - i
        A = L3[i] + (L3[i + 1] - L3[i]) * t; Bq = F3[i] + (F3[i + 1] - F3[i]) * t
        p = A + (Bq - A) * b; p[1] += math.sin(b * math.pi) * 0.012; return p
    grid(g, n, 7, shroud, 'glareshield', toward=v3(-0.37, 0.6, 0))
    # glareshield wings: carry the shroud out to the sidewalls so no panel edge or end cap shows beside it
    for sd, i0 in ((-1, 0), (1, n)):
        def wing(a, b, i0=i0, sd=sd):
            p = L3[i0] + (F3[i0] - L3[i0]) * b; p[1] += math.sin(b * math.pi) * 0.012
            q = p.copy(); q[0] = sd * (wall_x(p[1], p[2]) + 0.002); q[1] -= 0.01 * a
            return p + (q - p) * a
        grid(g, 3, 6, wing, 'glareshield', toward=v3(0, 1, 0.1))
    # column boots
    for (u, v) in YK:
        p = pp(u, v, -0.002); out = -MAIN.pn
        lathe(g, [(0, 0), (0.04, 0), (0.038, 0.012), (0.019, 0.026), (0.016, 0.034), (0, 0.034)], 'rubber', seg=20, m=basis(p, v3(1, 0, 0), out, np.cross(v3(1, 0, 0), out)))
    # gear handle gate
    gm = MAIN.frame(706, 952, -0.001)
    rbox(g, (0.016, 0.004, 0.045), 0.005, 'black', m=gm, seg=2, flat=1)


def pedestal(g):
    P = [(-0.90, -0.64), (-0.862, -0.648), (-0.628, -0.783), (-0.30, -0.80), (-0.30, YF), (-0.90, YF)]
    prism(g, P, 0.36, 'console', m=basis(v3(0, 0, 0), v3(0, 0, 1), v3(0, 1, 0), v3(1, 0, 0)))
    for sd in (-1, 1):
        tube(g, [v3(sd * 0.181, y, z) for (z, y) in P[:4]], 0.005, 'trim_dark', sides=6)
    # lever slots on the quadrant face
    for u in (798, 838, 912, 946, 1022, 1056):
        rbox(g, (0.010, 0.003, 0.058), 0.003, 'rubber', m=PED.frame(u, 1330, -0.0005), seg=1, flat=1)
    rbox(g, (0.012, 0.003, 0.040), 0.003, 'rubber', m=PED.frame(1162, 1320, -0.0005), seg=1, flat=1)
    rbox(g, (0.018, 0.003, 0.064), 0.004, 'rubber', m=PED.frame(722, 1336, -0.0005), seg=1, flat=1)
    # friction knobs on the quadrant sides
    for sd in (-1, 1):
        lathe(g, [(0, 0), (0.014, 0), (0.014, 0.016), (0, 0.016)], 'knob_black', seg=14, m=M(T(sd * 0.18, -0.70, -0.74), RZ(-sd * math.pi / 2)))


def rudder_pedal(name, hp, parent):
    """King Air style pedal: floor hinge with a cast base, a tall arm leaning aft and a large ribbed aluminium pad
    (horizontal ribs, toe-brake top edge), as in the reference flight-deck photo"""
    g = Geo()
    top = hp + v3(0, 0.27, 0.10)
    rbox(g, (0.075, 0.03, 0.06), 0.008, 'steel_dark', m=T(*(hp + v3(0, 0.005, 0))), seg=2, flat=1)          # floor bracket
    tube(g, [hp + v3(-0.03, 0.012, 0), hp + v3(0.03, 0.012, 0)], 0.011, 'steel_dark', sides=10)           # hinge pin
    for dx in (-0.026, 0.026):                                                                              # twin arms
        tube(g, [hp + v3(dx, 0.012, 0), hp + v3(dx * 0.9, 0.14, 0.04), top + v3(dx * 0.8, -0.07, -0.02)], 0.0075, 'alu', sides=8)
    pm = M(T(*top), RX(-0.36))
    rbox(g, (0.095, 0.20, 0.022), (0.012, 0.012, 0.006), 'alu', m=pm, seg=2, flat=(2, 6, 1))                  # pad
    for k in range(9):                                                                                      # ribs on the face
        rbox(g, (0.084, 0.0065, 0.007), 0.002, 'alu', m=M(pm, T(0, -0.08 + k * 0.02, -0.012)), seg=1, flat=1)
    rbox(g, (0.10, 0.026, 0.03), (0.01, 0.008, 0.008), 'alu', m=M(pm, T(0, 0.108, -0.008)), seg=2, flat=1)  # toe-brake lip
    return C.to_object(name, g, pivot=hp, parent=parent)


def exterior():
    g = Geo()
    def nose(u, v):
        a = -1 + 2 * u; z = ZWB - 0.02 - v * 2.1; w = 0.62 * (1 - 0.55 * v * v)
        return (a * w, -0.05 - 0.10 * v - 0.16 * a * a * (1 + v) - 0.25 * v * v, z)
    grid(g, 14, 10, nose, 'skin', toward=v3(0, 2, 0))
    for sd in (-1, 1):
        nx, ny = sd * 2.45, -0.95
        lathe(g, [(0.0, -2.35), (0.17, -2.30), (0.30, -2.1), (0.40, -1.7), (0.43, -1.0), (0.42, 0.4), (0.30, 1.4), (0.0, 1.7)], 'skin', seg=20,
              m=M(T(nx, ny, -0.2), RX(-math.pi / 2)))
        lathe(g, [(0.0, -2.75), (0.08, -2.70), (0.15, -2.55), (0.17, -2.40), (0.0, -2.40)], 'spinner', seg=16, m=M(T(nx, ny, -0.2), RX(-math.pi / 2)))
        for k in range(4):   # four-blade propeller (static, feathered look)
            a = k * math.pi / 2 + 0.4
            d = v3(math.cos(a), math.sin(a), 0)
            path = [v3(nx, ny, -2.62) + d * r for r in np.linspace(0.12, 1.20, 6)]
            tube(g, path, [0.11, 0.12, 0.11, 0.10, 0.08, 0.05], 'prop', sides=6, ry=0.015, up=np.cross(d, v3(0, 0, 1)) * 0.95 + v3(0, 0, 0.3))
        # wing
        def wing(u, v, top):
            x = sd * (0.75 + u * 7.6); ch = 2.3 - 1.2 * u; le = 0.35 + 0.5 * u
            t = v * v * (3 - 2 * v)
            th = 0.12 * ch * 0.6 * (0.2969 * math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) * 5
            return (x, -1.28 + u * 7.6 * 0.05 + (th if top else -th * 0.4), le + t * ch)
        grid(g, 16, 10, lambda u, v: wing(u, v, True), 'skin', toward=v3(sd * 2, 3, 0))
        grid(g, 16, 10, lambda u, v: wing(u, v, False), 'skin_under', toward=v3(sd * 2, -3, 0))
        grid(g, 10, 4, lambda u, v: tuple(cyl(sd, s_of_y(WIN_Y0 - 0.005) * (1 - v) + s_of_y(-0.95) * v, -1.3 + u * 2.4, 0.07)), 'skin', toward=v3(sd * 2, 0, 0))
        grid(g, 10, 1, lambda u, v: tuple(cyl(sd, s_of_y(-0.20 - 0.05 * v), -1.3 + u * 2.4, 0.072)), 'stripe', toward=v3(sd * 2, 0, 0))
        # exhaust stack
        tube(g, [v3(nx + sd * 0.40, ny + 0.05, -1.2), v3(nx + sd * 0.48, ny + 0.08, -0.85)], 0.09, 'exhaust', sides=10)
    grid(g, 8, 6, lambda u, v: (-0.72 + u * 1.44, YR + 0.06, ZWT - 0.05 + v * 1.7), 'skin_under', toward=v3(0, -1, 0))
    return g


def lever(name, u, kind, parent, depth=0.10, height=0.095, vc=1330):
    """power-quadrant lever: pivot under the pedestal face at the slot centre, rotates about +x"""
    piv = PED.p(u, vc, depth)                # 'depth' into the pedestal
    out = -PED.pn
    m = basis(piv, v3(1, 0, 0), out, np.cross(v3(1, 0, 0), out))
    g = Geo()
    L = depth + height
    tube(g, [piv, piv + out * (L - 0.012)], 0.0045, 'chrome', sides=8)
    top = M(m, T(0, L, 0))
    if kind == 'power':      # wide paddle knob, slightly hooked aft
        def hook(q, n):
            x, y, z = q; return (x, y, z + 0.25 * y * y * 20)
        rbox(g, (0.044, 0.032, 0.060), (0.01, 0.012, 0.014), 'knob_black', m=M(top, T(0, 0.004, 0.004)), seg=3, flat=(2, 1, 2), deform=hook)
    elif kind == 'prop':     # ribbed blue knob
        gear = [((0.016 if k % 2 == 0 else 0.014) * math.cos(2 * math.pi * k / 28), (0.0135 if k % 2 == 0 else 0.0118) * math.sin(2 * math.pi * k / 28)) for k in range(28)]
        prism(g, gear, 0.03, 'knob_blue', m=M(top, T(0, 0.004, 0), RY(math.pi / 2)))
    else:                    # condition: round red disc knob
        lathe(g, [(0, -0.002), (0.014, -0.002), (0.02, 0.005), (0.02, 0.015), (0.014, 0.022), (0, 0.022)], 'knob_red', seg=20, m=M(top, T(0, -0.002, 0), RZ(math.pi / 2)))
    return C.to_object(name, g, pivot=piv, parent=parent), piv


def build():
    C.reset(); C.material_specs(MATS, TEX)
    root = C.empty('b200_cockpit'); objs = {}; ctrl = {}
    objs['shell'] = C.to_object('shell', shell(), parent=root)
    objs['exterior'] = C.to_object('exterior', exterior(), parent=root, ao=False)
    objs['panel_face'] = MAIN.face('panel_face', root, nu=30, nv=8, outline=topv)
    objs['pedestal_face'] = PED.face('pedestal_face', root, nu=6, nv=6)
    objs['upper_panel_face'] = UPPER.face('upper_panel_face', root, nu=4, nv=4)
    objs['fuel_panel_face'] = FUEL.face('fuel_panel_face', root, nu=6, nv=4)
    objs['cb_panel_face'] = CB.face('cb_panel_face', root, nu=6, nv=6)
    g = Geo()
    for sd in (-1, 1):
        grid(g, 12, 12, lambda a, b: ws(sd * (0.012 + a * 0.988), 0.01 + b * 0.98), 'glass', toward=v3(0, 0, 0))
    objs['glass'] = C.to_object('glass', g, parent=root, ao=False)
    g = Geo()
    for sd in (-1, 1):
        g.merge(win_glass(sd))
    objs['glass_side'] = C.to_object('glass_side', g, parent=root, ao=False)
    ym = dict(column='chrome', hub='yoke_hub', plate='trim_dark', grip='yoke', red='knob_red', switch='black')
    for nm, (u, v) in zip(('yoke_L', 'yoke_R'), YK):
        hub = pp(u, v, -0.004) + v3(0, 0, 0.20)
        objs[nm] = Pt.yoke(nm, hub, root, ym, width=0.36, horn_r=0.05, col_len=0.48, col_r=0.014, grip=0.019)
        ctrl[nm] = dict(pivot=hub, translate=dict(axis=[0, 0, 1], min=-0.08, max=0.08, note='+ = pull (aft); 0 = neutral'),
                        rotate=dict(axis=[0, 0, 1], min=-45, max=45, unit='deg', note='angle = −roll command × 45° (right roll turns the wheel clockwise as seen by the pilot)'))
    def ang(v, vc=1330, depth=0.10, ps=0.0005):
        return round(-math.degrees(math.atan((vc - v) * ps / depth)), 2)
    def slot_v(val, lo, hi, y0=1280, L=100):
        return y0 + (hi - val) / (hi - lo) * L
    lev = {'power': ('power', [('MAX', 1), ('IDLE', 0), ('BETA', -0.12), ('REV', -0.4)], (-0.4, 1)),
           'prop': ('prop', [('2000', 1), ('1600', 0.12), ('FTHR', 0)], (0, 1)),
           'condition': ('cond', [('HI IDLE', 1), ('LO IDLE', 0.5), ('CUTOFF', 0)], (0, 1))}
    for base, us in (('power', (798, 838)), ('prop', (912, 946)), ('condition', (1022, 1056))):
        kind, marks, (lo, hi) = lev[base]
        for side, u in zip('LR', us):
            nm = f'{base}_{side}'
            o, piv = lever(nm, u, kind, root); objs[nm] = o
            ctrl[nm] = dict(pivot=piv, rotate=dict(axis=[1, 0, 0], unit='deg', positions={k: ang(slot_v(v, lo, hi)) for k, v in marks},
                            value_to_angle=f'angle = −atan((1330 − v)·0.0005 / 0.10) with v = 1280 + ({hi} − value)/({hi} − {lo})·100 (panel slot units); − = knob forward',
                            note='modelled at the slot centre (0°)'))
    # flap lever: airfoil-shaped white knob, slot UP/APPROACH/DOWN
    piv = PED.p(1162, 1320, 0.06); out = -PED.pn
    m = basis(piv, v3(1, 0, 0), out, np.cross(v3(1, 0, 0), out))
    g = Geo(); tube(g, [piv, piv + out * 0.10], 0.004, 'chrome', sides=8)
    def foil(q, n):
        x, y, z = q; t = (z + 0.02) / 0.04
        return (x, y * (1.0 - 0.6 * t), z)
    rbox(g, (0.05, 0.016, 0.04), (0.006, 0.006, 0.01), 'white', m=M(m, T(0, 0.105, 0)), seg=3, flat=(3, 1, 3), deform=foil)
    objs['flap_lever'] = C.to_object('flap_lever', g, pivot=piv, parent=root)
    ctrl['flap_lever'] = dict(pivot=piv, rotate=dict(axis=[1, 0, 0], unit='deg', positions={'UP': ang(1290, 1320, 0.06), 'APPROACH': 0.0, 'DOWN': ang(1350, 1320, 0.06)}))
    # gear handle: wheel-shaped knob on an arm out of the panel; UP/DOWN swing in the gate
    gp = pp(706, 952, 0.01); out = -MAIN.pn
    m = basis(gp, v3(1, 0, 0), out, np.cross(v3(1, 0, 0), out))
    g = Geo(); tube(g, [gp, gp + out * 0.075], 0.005, 'chrome', sides=10)
    lathe(g, [(0.0, -0.009), (0.012, -0.009), (0.018, -0.008), (0.021, -0.004), (0.021, 0.004), (0.018, 0.008), (0.012, 0.009), (0, 0.009)], 'gear_knob', seg=24,
          m=M(m, T(0, 0.085, 0), RZ(math.pi / 2)))
    for k in range(8):   # tread ribs
        a = k * math.pi / 4
        rbox(g, (0.020, 0.003, 0.004), 0.001, 'gear_knob', m=M(m, T(0, 0.085, 0), RX(a), T(0, 0.021, 0)), seg=1, flat=1)
    objs['gear_handle'] = C.to_object('gear_handle', g, pivot=gp, parent=root)
    ctrl['gear_handle'] = dict(pivot=gp, rotate=dict(axis=[1, 0, 0], unit='deg', positions={'UP': -14, 'DOWN': 14}, note='+ = knob down; modelled mid-gate'))
    # elevator trim wheel on the left of the quadrant
    wc = PED.p(722, 1336, 0.032)
    g = Geo()
    gear = [((0.052 if k % 2 == 0 else 0.049) * math.cos(2 * math.pi * k / 72), (0.052 if k % 2 == 0 else 0.049) * math.sin(2 * math.pi * k / 72)) for k in range(72)]
    prism(g, gear, 0.016, 'black', m=M(T(*wc), RY(math.pi / 2)))
    rbox(g, (0.018, 0.006, 0.01), 0.002, 'white', m=M(T(*wc), RX(0.3), T(0, 0.05, 0)), seg=1, flat=1)
    objs['trim_wheel'] = C.to_object('trim_wheel', g, pivot=wc, parent=root)
    ctrl['trim_wheel'] = dict(pivot=wc, rotate=dict(axis=[1, 0, 0], unit='deg', min=-540, max=540, note='+ = top of wheel moves aft (nose up)'))
    # rudder pedals: one node, four pedals hinged at the floor
    pv = v3(0, -1.06, -1.13)
    parent = C.empty('rudder_pedals', pivot=pv, parent=root); objs['rudder_pedals'] = parent
    pm = dict(arm='steel_dark', pad='pedal', rubber='rubber')
    kids = {}
    for side, xc in (('L', -0.37), ('R', 0.37)):
        for lr, dx in (('l', -0.09), ('r', 0.09)):
            hp = v3(xc + dx, -1.045, -1.12)
            nm = f'pedal_{side}_{lr}'
            objs[nm] = rudder_pedal(nm, hp, parent); kids[nm] = dict(pivot=list(hp), axis=[1, 0, 0])
    ctrl['rudder_pedals'] = dict(pivot=pv, children=kids, rotate=dict(axis=[1, 0, 0], unit='deg', min=-16, max=16, note='per pedal; left rudder: pedal_*_l −θ (top forward), pedal_*_r +θ'))
    return root, objs, ctrl


def main():
    root, objs, ctrl = build()
    meshes = [o for o in objs.values() if o.type == 'MESH']
    tris = C.tri_count(meshes)
    print('triangles', tris, {o.name: C.tri_count([o]) for o in meshes})
    os.makedirs(OUT, exist_ok=True); os.makedirs(SHOTS, exist_ok=True)
    C.bake_ao([o for o in meshes if o.get('ao')], [objs['glass'], objs['glass_side']], '/tmp/blender3d/b200_ao.jpg', size=1024, samples=int(os.environ.get('AO_SAMPLES', 48)))
    raw = '/tmp/blender3d/b200-raw.glb'
    C.export_glb(raw, [root] + list(objs.values()))
    print(C.gltfpack(raw, os.path.join(OUT, 'b200-cockpit.glb')))
    faces = {'panel_face': MAIN, 'pedestal_face': PED, 'upper_panel_face': UPPER, 'fuel_panel_face': FUEL, 'cb_panel_face': CB}
    side = dict(
        aircraft='B200', file='b200-cockpit.glb', units='metres', frame='x right, y up, z aft (forward = −z); same frame as b200-3d.js/cockpit3d.js',
        origin='aircraft centre line at the cabin reference height (12 cm below the left-seat design eye)',
        eye=dict(left=list(EYE_L), right=list(EYE_R)), triangles=tris,
        nodes=sorted([o.name for o in objs.values()] + ['b200_cockpit']),
        faces={k: dict(p.json(), drawing='b200panel.js 2000×1780', drawing_size=[2000, 1780], uv='u = (x − rect.x)/rect.w, v = (y − rect.y)/rect.h (glTF UV, v down: texture.flipY = false)',
                       **({'top_edge': 'follows path.glare of the drawing; UV still spans the whole rect'} if k == 'panel_face' else {})) for k, p in faces.items()},
        controls={k: {kk: (list(np.round(vv, 5)) if isinstance(vv, np.ndarray) else vv) for kk, vv in d.items()} for k, d in ctrl.items()},
        materials_note='PBR (metal/rough) with tiling detail maps on TEXCOORD_0 and a baked AO atlas as occlusionTexture on TEXCOORD_1 (three r128: aoMap via uv2).',
        compression='EXT_meshopt_compression + KHR_mesh_quantization (gltfpack -c); needs GLTFLoader.setMeshoptDecoder(MeshoptDecoder)')
    with open(os.path.join(OUT, 'b200-cockpit.json'), 'w') as f:
        json.dump(side, f, indent=1, default=lambda x: x.tolist() if hasattr(x, 'tolist') else float(x))
    if RENDER:
        from PIL import Image
        im = Image.open(PANEL_IMG)
        crops = {}
        for k, p in faces.items():
            r = p.rect; path = f'/tmp/blender3d/b200_{k}.png'; im.crop((r[0], r[1], r[0] + r[2], r[1] + r[3])).save(path); crops[k] = path
        C.set_panel_preview(crops)
        C.preview(os.path.join(SHOTS, 'b200-left-seat.png'), EYE_L, 13, -19, hfov=84, samples=int(os.environ.get('PREVIEW_SAMPLES', 40)))


if __name__ == '__main__':
    main()
