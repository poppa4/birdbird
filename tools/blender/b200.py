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
ZWB, ZWT, ZB, ZR = -1.38, -0.77, 0.18, 0.80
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
UPPER = SubPlane([814, 0, 366, 242], 0.0008, [0, 0.215, -0.66], pitch=50)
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
WS_YB, ZA = -0.16, -1.06                     # outboard lower corners of the windshield (height, station)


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


# the roof comes down toward the windshield header (fig. 1-23 side elevation): the upper section is lowered ahead of
# station ZD1, fully at ZD0; walls below eye level are untouched
ZD0, ZD1, DROOP = -0.78, -0.30, 0.09


def droop(y, z):
    t = min(1.0, max(0.0, (ZD1 - z) / (ZD1 - ZD0)))
    return DROOP * t * t * (3 - 2 * t) * (max(0.0, y) / YR) ** 3


def roof_y(x, z):
    """inner roof height above |x| at station z"""
    y = y_roof(x); return y - droop(y, z)


def wall_x(y, z):
    """|x| of the sidewall at height y (up to the windshield corners) and station z"""
    return x_of_y(y) * ktaper(z)


def cyl(sd, s, z, o=0.0):
    """shell point on side sd (−1 left, +1 right) at arc length s, station z; o = offset outward (+) / inward (−)"""
    x, y = sec(s); tx, ty = sec_t(s)
    return v3(sd * (x + ty * o) * ktaper(z), y - tx * o - droop(y, z), z)


def ws(a, t):
    """two-piece windshield: a across (−1 … 1), t base (0) → top (1). Its whole outline lies on the cabin section, so the
    posts, header and headliner close onto it without gaps"""
    by = -0.09 + (WS_YB + 0.09) * a * a; bz = ZWB + (ZA - ZWB) * a * a
    ty = y_roof(abs(a) * X1); tz = ZWT + 0.155 * a * a
    ys = WS_YB + (Y_CORNER - WS_YB) * t
    z = bz + (tz - bz) * t - (0.03 - 0.024 * a * a) * math.sin(math.pi * t)     # panes bow forward; the side edges (A posts) run nearly straight
    y = by + (ty - by) * t
    return v3(a * x_of_y(ys) * ktaper(z), y - droop(y, z), z)


MATS = {
    'trim':      dict(color=(0.66, 0.65, 0.62), rough=0.7, tex='plastic', tile=0.15, nstr=0.6),
    'trim_dark': dict(color=(0.46, 0.46, 0.45), rough=0.72, tex='plastic', tile=0.15, nstr=0.6),
    'headliner': dict(color=(0.80, 0.79, 0.76), rough=0.85, tex='headliner', tile=0.10, nstr=0.5),
    'frame':     dict(color=(0.62, 0.62, 0.60), rough=0.6, tex='plastic', tile=0.15, nstr=0.4),
    'glareshield': dict(color=(0.05, 0.05, 0.052), rough=0.85, tex='leather', tile=0.18, nstr=0.8),
    'panel_body': dict(color=(0.09, 0.09, 0.095), rough=0.55, tex='plastic', tile=0.15, nstr=0.35),
    'console':   dict(color=(0.13, 0.13, 0.14), rough=0.6, tex='plastic', tile=0.15, nstr=0.4),
    'pedestal':  dict(color=(0.050, 0.050, 0.055), rough=0.5, tex='plastic', tile=0.12, nstr=0.35),
    'pedestal_trim': dict(color=(0.11, 0.11, 0.12), rough=0.45, tex='plastic', tile=0.12, nstr=0.3),
    'boot':      dict(color=(0.06, 0.06, 0.065), rough=0.7, ao=False),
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
    'exhaust':   dict(color=(0.30, 0.27, 0.24), rough=0.55, metal=0.4, ao=False),
    'exhaust_in': dict(color=(0.04, 0.035, 0.03), rough=0.9, ao=False),
    'skin_line': dict(color=(0.62, 0.62, 0.61), rough=0.4, ao=False),
    'panel_face': dict(color=(1, 1, 1), rough=0.6, ao=False, tex='panelph', nstr=0),
    'glass':     dict(color=(0.80, 0.86, 0.90), rough=0.05, alpha=0.10, double=True, ao=False),
    'seat_cream': dict(color=(0.80, 0.75, 0.64), rough=0.55, tex='leather', tile=0.12, nstr=0.6),
    'seat_cream_dark': dict(color=(0.62, 0.57, 0.48), rough=0.6, tex='leather', tile=0.12, nstr=0.5),
    'bezel':     dict(color=(0.045, 0.045, 0.05), rough=0.45),
    'nut':       dict(color=(0.56, 0.57, 0.59), rough=0.35, metal=0.6),
    'guard_red': dict(color=(0.64, 0.08, 0.06), rough=0.4),
    'rocker_white': dict(color=(0.90, 0.90, 0.88), rough=0.35),
    'ball_white': dict(color=(0.90, 0.90, 0.88), rough=0.25),
    'btn_orange': dict(color=(0.95, 0.46, 0.26), rough=0.35),
}
SEATM = dict(cover='seat_cream', side='seat_cream_dark', shell='console', metal='steel_dark')   # light leather (training manual fig. 1-26)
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


# ---- cockpit side glazing, each side (FlightSafety B200 PTM fig. 1-23, side elevation, scaled from the wheelbase):
# windshield, A post, a small triangular quarter window, a vertical post, then the D-shaped crew side window with its
# rounded aft end; solid wall from there to the divider. Outlines as (z, y) corners with a fillet radius each.
WINDOWS = [
    [((-0.875, -0.120), 0.030), ((-0.585, -0.120), 0.030), ((-0.605, 0.158), 0.022)],                         # quarter window
    [((-0.515, -0.170), 0.035), ((-0.045, -0.170), 0.165), ((-0.045, 0.212), 0.165), ((-0.515, 0.212), 0.035)],  # side window
]
Z_SPLIT = -0.550                 # middle of the post between them: the two window blocks meet here
ZC = 0.10                        # aft end of the side-window block
BLOCK_Y0 = -0.235                # bottom of the window blocks


def zf_side(s):
    """front edge of the shell along the side: the windshield side edge above its base corner, else the corner station"""
    y = sec(s)[1]
    if y <= WS_YB:
        return ZA
    t = min(1.0, (y - WS_YB) / (Y_CORNER - WS_YB))
    return float(ws(1, t)[2])


def win_contour(k, n=360):
    """outline k in (s, z), evenly resampled, counter-clockwise: a convex polygon with each corner filleted"""
    P = [np.array([s_of_y(y), z]) for (z, y), r in WINDOWS[k]]; R = [r for c, r in WINDOWS[k]]
    m = len(P); area = sum(P[i][0] * P[(i + 1) % m][1] - P[i][1] * P[(i + 1) % m][0] for i in range(m))
    if area < 0:
        P = P[::-1]; R = R[::-1]
    pts = []
    for i in range(m):
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]
        u1 = (a - b) / np.linalg.norm(a - b); u2 = (c - b) / np.linalg.norm(c - b)
        th = math.acos(max(-1, min(1, float(np.dot(u1, u2)))))
        tl = R[i] / math.tan(th / 2); cen = b + (u1 + u2) / np.linalg.norm(u1 + u2) * (R[i] / math.sin(th / 2))
        p0 = b + u1 * tl; p1 = b + u2 * tl
        a0 = math.atan2(*(p0 - cen)[::-1]); a1 = math.atan2(*(p1 - cen)[::-1])
        da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for j in range(25):
            th_ = a0 + da * j / 24; pts.append(cen + R[i] * np.array([math.cos(th_), math.sin(th_)]))
    P2 = np.array(pts + [pts[0]]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P2, axis=0), axis=1))])
    tt = np.linspace(0, L[-1], n, endpoint=False)
    return np.stack([np.interp(tt, L, P2[:, 0]), np.interp(tt, L, P2[:, 1])], 1)


def _ring(g, sd, Cd, B, mat='trim'):
    """sheet between a window outline Cd and the closed block boundary B (both in (s, z)), matched by direction"""
    cen = Cd.mean(0); hs = np.ptp(Cd[:, 0]) / 2; hz = np.ptp(Cd[:, 1]) / 2
    ang = lambda q: math.atan2((q[0] - cen[0]) / hs, (q[1] - cen[1]) / hz)
    ca = np.array([ang(q) for q in Cd]); order = np.argsort(ca); ca = ca[order]; Cs = Cd[order]
    ca = np.concatenate([ca - 2 * math.pi, ca, ca + 2 * math.pi]); Cs = np.concatenate([Cs, Cs, Cs])
    Cm = np.array([[np.interp(ang(q), ca, Cs[:, 0]), np.interp(ang(q), ca, Cs[:, 1])] for q in B])
    _patch(g, [[cyl(sd, *(Cm[k] + (B[k] - Cm[k]) * f)) for k in range(len(B))] for f in (0, 0.2, 0.5, 1.0)], mat, wrap=True)


def _trim(g, sd, Cd):
    """window trim lip on the wall, the reveal through the skin"""
    Cw = Cd[::3]; n = len(Cw); cen = Cd.mean(0); T3 = []
    # the foot stands just off the wall: a clean edge with its contact shadow, no flicker against the darker wall under it
    prof = [(0.030, 0.0012), (0.025, 0.003), (0.017, 0.0055), (0.007, 0.006), (0.0, 0.0035), (-0.003, -0.004), (-0.004, -0.030), (-0.002, -0.062)]
    for k in range(n):
        q = Cw[k]; dq = Cw[(k + 1) % n] - Cw[k - 1]; dq = dq / np.linalg.norm(dq)
        nq = np.array([dq[1], -dq[0]])
        if np.dot(nq, q - cen) < 0: nq = -nq                                     # in-surface, away from the opening
        tx, ty = sec_t(q[0]); ts = v3(sd * tx, ty, 0)
        d3 = nrm(ts * nq[0] + v3(0, 0, 1) * nq[1])
        base = cyl(sd, q[0], q[1]); nin = cyl(sd, q[0], q[1], -1.0) - base
        T3.append([base + d3 * d + nin * h for d, h in prof])
    _patch(g, np.array(T3).transpose(1, 0, 2), 'frame', wrap=True)


def _side(g, sd, cab):
    s_bb, s_ws, s_wt = s_of_y(BLOCK_Y0), s_of_y(WS_YB), s_of_y(Y_CORNER)
    # shared edge samples
    Sx = list(np.linspace(s_bb, s_wt, 14))                                        # rows on the split line and the aft edge, bottom → top
    Sf = list(np.linspace(s_wt, s_ws, 12)) + list(np.linspace(s_ws, s_bb, 4))[1:]  # front edge (windshield side edge, then the corner station), top → bottom
    Zb0 = list(np.linspace(ZA, Z_SPLIT, 14)); Zb1 = list(np.linspace(Z_SPLIT, ZC, 18))
    Zt1 = list(np.linspace(ZC, Z_SPLIT, 18)); Zt0 = list(np.linspace(Z_SPLIT, zf_side(s_wt), 8))
    # front block (quarter window): bottom fore → aft, split line up, top aft → fore, front edge down
    B0 = [(s_bb, z) for z in Zb0[:-1]] + [(q, Z_SPLIT) for q in Sx[:-1]] + [(s_wt, z) for z in Zt0[:-1]] + [(q, zf_side(q)) for q in Sf[:-1]]
    # aft block (side window): bottom fore → aft, aft edge up, top aft → fore, split line down
    B1 = [(s_bb, z) for z in Zb1[:-1]] + [(q, ZC) for q in Sx[:-1]] + [(s_wt, z) for z in Zt1[:-1]] + [(q, Z_SPLIT) for q in Sx[::-1][:-1]]
    for k, B in ((0, B0), (1, B1)):
        Cd = win_contour(k); _ring(g, sd, Cd, np.array(B)); _trim(g, sd, Cd)
    # aft of the window: plain wall to the cockpit divider
    Za = list(np.linspace(ZC, ZR, 10))
    _patch(g, [[cyl(sd, q, z) for z in Za] for q in Sx], 'trim')
    # cheek ahead of the window block, beside the glareshield
    Zk = list(np.linspace(-1.26, ZA, 5))
    Sk = [q for q in Sf if q <= s_ws + 1e-9][::-1]
    _patch(g, [[cyl(sd, q, z) for z in Zk] for q in Sk], 'trim')
    # lower wall: floor → just under the window block, firewall → divider (columns include every z above it)
    Zl = sorted(set([round(z, 6) for z in Zk + Zb0 + Zb1 + Za]))
    Sl = list(np.linspace(0, s_bb, 9))
    _patch(g, [[cyl(sd, q, z) for z in Zl] for q in Sl], 'trim')


def win_glass(sd):
    g = Geo()
    for k in range(len(WINDOWS)):
        Cd = win_contour(k); cen = Cd.mean(0)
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
    Zr = sorted(set([round(z, 6) for z in list(np.linspace(Z_SPLIT, zf0, 8)) + list(np.linspace(ZC, Z_SPLIT, 18)) + list(np.linspace(ZC, ZR, 10))]))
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
        sr = [cyl(sd, s_of_y(-0.255), z, -0.012) for z in np.linspace(-0.93, ZR - 0.01, 14)]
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
        tube(g, ap, 0.022, 'frame', sides=10, ry=0.010, up=v3(sd, 0.25, 0.3))
        # fresh-air eyeball outlet on the cheek, map light aft of the window
        pe = cyl(sd, s_of_y(-0.33), -0.62, -0.002)
        lathe(g, [(0, 0), (0.03, 0), (0.03, 0.01), (0.022, 0.018), (0, 0.018)], 'black', seg=16, m=M(T(*pe), RZ(sd * math.pi / 2)))
        pm = cyl(sd, s_of_y(0.20), 0.27, -0.002)
        lathe(g, [(0, 0), (0.016, 0), (0.016, 0.03), (0, 0.03)], 'black', seg=12, m=M(T(*pm), RZ(sd * 1.1)))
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
    prism(g, pod, 2 * hw, 'trim', m=basis(v3(0, 0, 0), v3(0, 0, 1), v3(0, 1, 0), v3(1, 0, 0)))
    # standby compass under the overhead panel, centred (PTM fig. 1-4)
    cb = UPPER.p(997, 242 + 16, 0.03)
    cpos = cb + v3(0, -0.035, 0.0)
    rbox(g, (0.075, 0.05, 0.055), 0.012, 'black', m=T(*cpos), seg=3, flat=1)
    rbox(g, (0.05, 0.03, 0.03), 0.006, 'black', m=T(*(cb + v3(0, -0.004, 0))), seg=2, flat=1)
    lathe(g, [(0, 0), (0.021, 0), (0.021, 0.004), (0, 0.004)], 'white', seg=20, m=M(T(*(cpos + v3(0, 0.0, 0.026))), RX(math.pi / 2)))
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
    prism(g, P, 0.36, 'pedestal', m=basis(v3(0, 0, 0), v3(0, 0, 1), v3(0, 1, 0), v3(1, 0, 0)))
    for sd in (-1, 1):   # rounded top edges
        tube(g, [v3(sd * 0.171, y - 0.009, z) for (z, y) in P[:4]], 0.011, 'pedestal', sides=10)
    # aft section: rubber-lined stowage tray and two cup holders
    za, zb = -0.60, -0.42
    ya = lambda z: -0.783 + (z + 0.628) * (-0.017 / 0.328)
    tm = basis(v3(0, ya((za + zb) / 2) + 0.004, (za + zb) / 2), v3(1, 0, 0), v3(0, 1, 0.05), v3(0, -0.05, 1))
    rbox(g, (0.27, 0.008, zb - za), 0.004, 'pedestal_trim', m=tm, seg=2, flat=(3, 1, 3))
    rbox(g, (0.25, 0.004, zb - za - 0.02), 0.002, 'rubber', m=M(tm, T(0, 0.003, 0)), seg=1, flat=(3, 1, 3))
    for xc in (-0.075, 0.075):
        cc = v3(xc, ya(-0.36) + 0.002, -0.36)
        lathe(g, [(0.030, -0.002), (0.040, -0.002), (0.040, 0.010), (0.036, 0.012), (0.030, 0.010), (0.030, -0.002)], 'pedestal_trim', seg=28, m=T(*cc))
        lathe(g, [(0, 0.0), (0.0305, 0.0), (0.0305, 0.002), (0, 0.002)], 'rubber', seg=24, m=T(*cc))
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


NAC_X = 2.65
NAC_Z = -1.98     # propeller plane
NAC_PROF = [(0.0, -2.03), (0.20, -2.02), (0.30, -1.85), (0.38, -1.55), (0.43, -1.10), (0.44, -0.40), (0.42, 0.50), (0.34, 1.25), (0.18, 1.75), (0.0, 1.95)]


def propeller(sd):
    """four-blade propeller (static, feathered look), one mesh per side so the sim can hide each when it turns"""
    g = Geo(); nx, ny = sd * NAC_X, -0.95
    for k in range(4):
        a = k * math.pi / 2 + 0.4
        d = v3(math.cos(a), math.sin(a), 0)
        path = [v3(nx, ny, NAC_Z) + d * r for r in np.linspace(0.12, 1.18, 6)]
        tube(g, path, [0.11, 0.12, 0.11, 0.10, 0.08, 0.05], 'prop', sides=6, ry=0.015, up=np.cross(d, v3(0, 0, 1)) * 0.95 + v3(0, 0, 0.3))
    return g


def exterior():
    g = Geo()
    def nose(u, v):
        a = -1 + 2 * u; z = ZWB - 0.02 - v * 2.1; w = 0.62 * (1 - 0.55 * v * v)
        return (a * w, -0.10 - 0.08 * v - 0.16 * a * a * (1 + v) - 0.25 * v * v, z)
    grid(g, 14, 10, nose, 'skin', toward=v3(0, 2, 0))
    for sd in (-1, 1):
        nx, ny = sd * NAC_X, -0.95
        lathe(g, NAC_PROF, 'skin', seg=24, m=M(T(nx, ny, 0), RX(math.pi / 2)))
        lathe(g, [(0.0, -2.44), (0.07, -2.41), (0.13, -2.32), (0.17, -2.18), (0.18, -2.02), (0.0, -2.02)], 'spinner', seg=18, m=M(T(nx, ny, 0), RX(math.pi / 2)))
        # wing
        def wing(u, v, top):
            x = sd * (0.75 + u * 7.6); ch = 2.3 - 1.2 * u; le = 0.35 + 0.5 * u
            t = v * v * (3 - 2 * v)
            th = 0.12 * ch * 0.6 * (0.2969 * math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4) * 5
            return (x, -1.28 + u * 7.6 * 0.05 + (th if top else -th * 0.4), le + t * ch)
        grid(g, 16, 3, lambda u, v: wing(u, v * 0.10, True), 'boot', toward=v3(sd * 2, 3, 0))
        grid(g, 16, 9, lambda u, v: wing(u, 0.10 + v * 0.90, True), 'skin', toward=v3(sd * 2, 3, 0))
        grid(g, 16, 2, lambda u, v: wing(u, v * 0.06, False), 'boot', toward=v3(sd * 2, -3, 0))
        grid(g, 16, 9, lambda u, v: wing(u, 0.06 + v * 0.94, False), 'skin_under', toward=v3(sd * 2, -3, 0))
        # engine inlet under the spinner and cowling joints
        rbox(g, (0.24, 0.08, 0.12), (0.04, 0.03, 0.02), 'exhaust', m=T(nx, ny - 0.27, -1.86), seg=3, flat=1)      # chin inlet
        for zc in (-1.55, -0.70):                                                                                 # cowling joints
            r = float(np.interp(zc, [h for r_, h in NAC_PROF], [r_ for r_, h in NAC_PROF])) + 0.002
            tube(g, [v3(nx + r * math.cos(t), ny + r * math.sin(t), zc) for t in np.linspace(0, 2 * math.pi, 49)], 0.0022, 'skin_line', sides=4, caps=False)
        grid(g, 10, 4, lambda u, v: tuple(cyl(sd, s_of_y(-0.185) * (1 - v) + s_of_y(-0.95) * v, -1.3 + u * 2.4, 0.07)), 'skin', toward=v3(sd * 2, 0, 0))
        grid(g, 10, 1, lambda u, v: tuple(cyl(sd, s_of_y(-0.30 - 0.05 * v), -1.3 + u * 2.4, 0.072)), 'stripe', toward=v3(sd * 2, 0, 0))
        # exhaust stack
        for so in (-1, 1):   # exhaust stacks, one each side of the nacelle: oval ducts sweeping aft and outboard, dark inside
            P = [v3(nx + so * (0.33 + 0.16 * t * t), ny + 0.05 + 0.05 * t, -1.58 + 0.40 * t) for t in np.linspace(0, 1, 7)]
            tube(g, P, [0.075, 0.08, 0.085, 0.09, 0.094, 0.097, 0.10], 'exhaust', sides=18, ry=[0.05, 0.053, 0.056, 0.058, 0.06, 0.062, 0.064], up=v3(0, 1, 0))
            Tn = nrm(P[-1] - P[-2]); Nn = nrm(v3(0, 1, 0) - Tn * Tn[1]); Bn = np.cross(Tn, Nn)
            g.add([P[-1] + Tn * 0.001 + Nn * 0.088 * math.cos(2 * math.pi * k / 18) + Bn * 0.055 * math.sin(2 * math.pi * k / 18) for k in range(18)], [list(range(18))], 'exhaust_in', toward=P[-1] + Tn)
    grid(g, 8, 6, lambda u, v: (-0.72 + u * 1.44, YR + 0.06, ZWT - 0.05 + v * 1.7), 'skin_under', toward=v3(0, -1, 0))
    return g


# ---- panel hardware: switches, knobs and bezels as pieces of the model standing on the live panel ----------------------
# Positions and sizes from the drawing (b200panel.js controls and bezels, exported to b200_controls.json in panel units).
# Static pieces: one unit per plane. Toggles, knobs, guards and pull handles: switch units (sw: moved from a float texture in
# cockpit3d.js, so the vertex-uniform budget of phones is not used up). Each is cut off behind its own plane (plane: id).
HW = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b200_controls.json')))
SUBP = (('upper', UPPER), ('ped', PED), ('fuel', FUEL), ('rside', CB))


def plane_of(x, y):
    for sid, pl in SUBP:
        r = pl.rect
        if r[0] <= x <= r[0] + r[2] and r[1] <= y <= r[1] + r[3]:
            return sid, pl
    return 'main', MAIN


def rim(g, pl, pts, prof, mat):
    """a bezel along a closed convex path of drawing points: prof = [(offset outward, drawing units), (height, m)] from the
    outer foot over the top to the inner foot; mitred corners, flat facets (crisp edges)"""
    P = np.asarray(pts, float); n = len(P)
    c = P.mean(0)
    E = np.roll(P, -1, 0) - P
    Nn = np.stack([E[:, 1], -E[:, 0]], 1); Nn /= np.linalg.norm(Nn, axis=1)[:, None] + 1e-12
    if np.dot(Nn[0], (P[0] + P[1]) / 2 - c) < 0:
        Nn = -Nn
    Mi = Nn + np.roll(Nn, 1, 0); Mi /= np.linalg.norm(Mi, axis=1)[:, None] + 1e-12
    sc = 1.0 / np.maximum(0.35, np.sum(Mi * Nn, 1))
    ex, ey, out = nrm(pl.ex), nrm(pl.ey), -pl.pn
    V = np.array([pl.p(*(P[i] + Mi[i] * sc[i] * o), -h) for (o, h) in prof for i in range(n)])
    F = []
    for j in range(len(prof) - 1):
        do, dh = prof[j + 1][0] - prof[j][0], prof[j + 1][1] - prof[j][1]
        for i in range(n):
            i1 = (i + 1) % n
            f = [j * n + i, j * n + i1, (j + 1) * n + i1, (j + 1) * n + i]
            m2 = Mi[i] + Mi[i1]; want = nrm(ex * m2[0] + ey * m2[1]) * dh - out * do * pl.ps
            if np.dot(_fn(V, f), want) < 0:
                f = f[::-1]
            F.append(f)
    g.add(V, F, mat)


def _fn(V, f):
    a, b, c_ = V[f[0]], V[f[1]], V[f[2]]
    return np.cross(b - a, c_ - a)


def circ(x, y, r, n):
    return [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def rrect(cx, cy, w, h, r, rot=0.0, n=4):
    x, y = -w / 2, -h / 2; r = max(0.01, min(r, w / 2 - 0.01, h / 2 - 0.01)); out = []
    for (qx, qy, a0) in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        out += [(qx + r * math.cos((a0 + 90 * i / n) * D2R), qy + r * math.sin((a0 + 90 * i / n) * D2R)) for i in range(n + 1)]
    ca, sa = math.cos(rot * D2R), math.sin(rot * D2R)
    return [(cx + px * ca - py * sa, cy + px * sa + py * ca) for (px, py) in out]


def bezel_prof(W, h, mm):
    """raised bezel W drawing units wide, h metres high: outer wall, chamfered top, inner wall down to the face"""
    return [(0.0, 0.0), (0.0, h * 0.62), (-0.9, h), (-W + 0.7, h), (-W, h * 0.78), (-W, 0.0)]


def hardware(root, objs, ctrl):
    stat = {}
    def st(sid, pl):
        return stat.setdefault(sid, (Geo(), pl))[0]
    def unit(name, g, pivot, plane, **spec):
        objs[name] = C.to_object(name, g, pivot=pivot, parent=root, ao=False); ctrl[name] = dict(pivot=pivot, fg=1, sw=1, plane=plane, **spec)
    # ---- bezels and housings (static)
    for b in HW['geo']:
        k = b['k']
        if b['t'] == 'p':
            x, y = np.mean([q[0] for q in b['pts']]), np.mean([q[1] for q in b['pts']])
        else:
            x, y = b['x'], b['y']
        sid, pl = plane_of(x, y); g = st(sid, pl); mm = 0.001 * pl.ps / PS
        if k == 'sbz':                          # round instrument bezels
            r = b['r']; n = 24 if r < 30 else 32 if r < 50 else 40
            rim(g, pl, circ(x, y, r, n), bezel_prof(min(5.5, r * 0.12), 4.2 * mm, mm), 'bezel')
        elif k == 'obz':                        # octagonal cases (engine and standby instruments)
            P = b['pts'][::2]
            rim(g, pl, P, bezel_prof(3.2, 3.6 * mm, mm), 'bezel')
        elif k in ('ebz', 'mbz'):               # EFIS display and weather radar units: deep bezel, then a step round the screen
            rim(g, pl, rrect(x, y, b['w'], b['h'], b['rx'], b['rot'], 5), bezel_prof(6.0, 6.5 * mm, mm), 'bezel')
        elif k in ('ebz2', 'mbz2', 'nvbz'):
            rim(g, pl, rrect(x, y, b['w'] + 1.0, b['h'] + 1.0, b['rx'], b['rot'], 4), bezel_prof(2.2, 2.2 * mm, mm), 'bezel')
        elif k in ('nvu', 'avu', 'icase', 'gplate', 'auxp', 'avplate'):
            rim(g, pl, rrect(x, y, b['w'], b['h'], b['rx'], b['rot'], 3), bezel_prof(3.0, 3.4 * mm, mm), 'bezel')
        elif k == 'annhous':                    # annunciator housings: a deep hood
            rim(g, pl, rrect(x, y, b['w'], b['h'], b['rx'], b['rot'], 2), bezel_prof(4.0, 9.0 * mm, mm), 'bezel')
        elif k in ('lampb', 'bezel1'):          # lamp and warning-button bezels
            rim(g, pl, rrect(x, y, b['w'], b['h'], b['rx'], b['rot'], 2), bezel_prof(2.0, 2.6 * mm, mm), 'bezel')
        elif k == 'ear':                        # setting knobs at an instrument's corner
            r = b['r']; F = pl.frame(x, y, 0.0)
            gear = [((r if i % 2 == 0 else r * 0.9) * pl.ps * math.cos(2 * math.pi * i / 24), (r if i % 2 == 0 else r * 0.9) * pl.ps * math.sin(2 * math.pi * i / 24)) for i in range(24)]
            prism(g, gear, 7.5 * mm, 'knob_black', m=M(F, T(0, 3.75 * mm, 0), RX(math.pi / 2)))
            lathe(g, [(0, 7.5 * mm), (r * 0.8 * pl.ps, 7.5 * mm), (r * 0.65 * pl.ps, 8.3 * mm), (0, 8.3 * mm)], 'knob_black', seg=16, m=F)
    # ---- controls
    for c in HW['ctl']:
        cid, t, x, y = c['id'], c['t'], c['x'], c['y']
        sid, pl = plane_of(x, y); S_ = st(sid, pl)
        k = pl.ps; sc = c.get('sc', 1.0); mm = 0.001 * k / PS * sc; F = pl.frame(x, y, 0.0)
        exn = [round(float(v), 6) for v in nrm(pl.ex)]; eyn = [round(float(v), 6) for v in nrm(pl.ey)]
        axn = [round(float(v), 6) for v in pl.pn]; outn = [round(float(v), 6) for v in -pl.pn]
        if t in ('tog', 'tog3', 'guard') and not c.get('rk') and not c.get('ball'):
            nr = (7 if t == 'guard' else (5.8 if c.get('sm3') else 7) if t == 'tog3' else 5.5 if c.get('xs') else 7 if c.get('sm') else 8.5) * k * sc
            L = 0.7 if c.get('xs') else 0.85 if c.get('sm') or c.get('sm3') else 1.0
            lathe(S_, [(0, 0), (nr * 1.32, 0), (nr * 1.32, 0.7 * mm), (nr, 0.7 * mm), (nr, 3.0 * mm), (nr * 0.6, 3.4 * mm), (nr * 0.56, 6.0 * L * mm), (0, 6.0 * L * mm)], 'nut', seg=6, m=F)
            g = Geo(); Fb = pl.frame(x, y, -3 * mm)
            mat = 'knob_red' if c.get('red') else 'knob_black' if c.get('blk') else 'chrome'
            lathe(g, [(0, 0), (2.2 * mm, 0), (2.4 * mm, 8 * L * mm), (3.2 * mm, 13.5 * L * mm), (3.1 * mm, 15.3 * L * mm), (2.0 * mm, 16.6 * L * mm), (0, 16.6 * L * mm)], mat, seg=10, m=Fb)
            horiz = bool(c.get('horiz'))
            kind = 'tog3h' if (t == 'tog3' and horiz) else ('tog3' if t == 'tog3' else 'tog')
            unit('sw_' + cid, g, pl.p(x, y, -3 * mm), sid, rotate=dict(axis=eyn if horiz else exn, unit='deg', min=-24, max=24), io=dict(id=cid, k=kind))
            if t == 'guard':                    # red cover over the switch, hinged at its top edge
                g = Geo(); piv = pl.p(x, y - 21 * sc, -1 * mm)
                Fg = pl.frame(x, y - 4.5 * sc, 0.0)
                rbox(g, (24 * k * sc, 2.2 * mm, 34 * k * sc), 1.0 * mm, 'guard_red', m=M(Fg, T(0, 19.5 * mm, 0)), seg=1, flat=1)
                for sx_ in (-1, 1):
                    rbox(g, (2.2 * mm, 19.5 * mm, 34 * k * sc), 0.9 * mm, 'guard_red', m=M(Fg, T(sx_ * (12 * k * sc - 1.1 * mm), 9.75 * mm, 0)), seg=1, flat=1)
                rbox(S_, (26 * k * sc, 2.0 * mm, 4 * mm), 0.6 * mm, 'steel_dark', m=M(pl.frame(x, y - 21 * sc, 0.0), T(0, 1.0 * mm, 0)), seg=1, flat=1)
                unit('gd_' + cid, g, piv, sid, rotate=dict(axis=exn, unit='deg', min=-100, max=0), io=dict(id=cid, k='guard'))
        elif t == 'tog' and c.get('rk'):         # master panel lights rocker
            rbox(S_, (17 * k, 2.4 * mm, 29 * k), 1.0 * mm, 'black', m=M(F, T(0, 1.2 * mm, 0)), seg=2, flat=1)
            g = Geo(); Lr = 25 * k
            def dish(q, n, L=Lr, mm=mm):
                px, py, pz = q; return (px, py + (1.4 * mm * (2 * pz / L) ** 2 if py > 0 else 0), pz)
            rbox(g, (13 * k, 5 * mm, Lr), (1.2 * mm, 1.6 * mm, 1.2 * mm), 'rocker_white', m=M(F, T(0, 3.0 * mm, 0)), seg=3, flat=(1, 1, 6), deform=dish)
            unit('sw_' + cid, g, pl.p(x, y, -1.5 * mm), sid, rotate=dict(axis=exn, unit='deg', min=-11, max=11), io=dict(id=cid, k='rocker'))
        elif t == 'tog3' and c.get('ball'):      # bleed-air valve switches: ball handle
            lathe(S_, [(0, 0), (11 * k, 0), (11 * k, 1.4 * mm), (8 * k, 2.2 * mm), (0, 2.2 * mm)], 'bezel', seg=20, m=F)
            g = Geo(); Fb = pl.frame(x, y, -2 * mm)
            lathe(g, [(0, 0), (1.8 * mm, 0), (1.8 * mm, 9 * mm), (0, 9 * mm)], 'chrome', seg=8, m=Fb)
            rb = 8.5 * k
            lathe(g, [(rb * math.sin(a), 9 * mm + rb + rb * -math.cos(a)) for a in np.linspace(0, math.pi, 9)], 'ball_white', seg=16, m=Fb)
            unit('sw_' + cid, g, pl.p(x, y, -2 * mm), sid, rotate=dict(axis=exn, unit='deg', min=-26, max=26), io=dict(id=cid, k='tog3'))
        elif t in ('rot', 'rotsel'):
            r = (c.get('r') or 12) * k * sc; hh = max(6.0, min(12.5, r / mm * 1.55)) * mm
            prof = [(0, 0), (r + 2.2 * k, 0), (r, 1.6 * mm), (r * 0.95, hh * 0.86), (r * 0.82, hh), (0, hh)]
            lathe(S_, [(0, 0), (r + 3.0 * k, 0), (r + 3.0 * k, 0.8 * mm), (0, 0.8 * mm)], 'bezel', seg=20, m=F)
            g = Geo(); lathe(g, prof, 'knob_black', seg=16, m=F)
            if t == 'rot':
                rbox(g, (max(1.0 * mm, r * 0.16), 0.6 * mm, r * 0.75), 0.25 * mm, 'white', m=M(F, T(0, hh, -r * 0.5)), seg=1, flat=1)
                unit('kn_' + cid, g, pl.p(x, y, 0.0), sid, rotate=dict(axis=axn, unit='deg', min=-135, max=135), io=dict(id=cid, k='rot'))
            else:
                rbox(g, (r * 0.42, 3.2 * mm, r * 2.0), (0.9 * mm, 1.2 * mm, 0.9 * mm), 'knob_black', m=M(F, T(0, hh + 1.2 * mm, 0)), seg=1, flat=1)
                rbox(g, (r * 0.12, 0.5 * mm, r * 0.85), 0.2 * mm, 'white', m=M(F, T(0, hh + 2.8 * mm, -r * 0.5)), seg=1, flat=1)
                a = c.get('ang') or [0]
                unit('kn_' + cid, g, pl.p(x, y, 0.0), sid, rotate=dict(axis=axn, unit='deg', min=min(a), max=max(a)), io=dict(id=cid, k='sel', ang=a))
        elif t == 'enc':                         # knurled encoders: static
            r = (c.get('r') or 12) * k * sc; hh = max(6.0, min(11.0, r / mm * 1.5)) * mm
            lathe(S_, [(0, 0), (r + 2.6 * k, 0), (r + 2.6 * k, 0.8 * mm), (0, 0.8 * mm)], 'bezel', seg=20, m=F)
            gear = [((r if i % 2 == 0 else r * 0.92) * math.cos(2 * math.pi * i / 36), (r if i % 2 == 0 else r * 0.92) * math.sin(2 * math.pi * i / 36)) for i in range(36)]
            prism(S_, gear, hh * 0.85, 'knob_black', m=M(F, T(0, hh * 0.425 + 0.8 * mm, 0), RX(math.pi / 2)))
            lathe(S_, [(0, hh * 0.85 + 0.8 * mm), (r * 0.9, hh * 0.85 + 0.8 * mm), (r * 0.7, hh + 0.8 * mm), (0, hh + 0.8 * mm)], 'knob_black', seg=18, m=F)
        elif t == 'enc2':                        # dual concentric knobs (radios): static
            r = (c.get('r') or 14) * k * sc; ri = r * 0.56
            lathe(S_, [(0, 0), (r + 2.6 * k, 0), (r + 2.6 * k, 0.8 * mm), (0, 0.8 * mm)], 'bezel', seg=20, m=F)
            for (rr, z0, hh) in ((r, 0.8 * mm, 6.5 * mm), (ri, 7.3 * mm, 6.0 * mm)):
                gear = [((rr if i % 2 == 0 else rr * 0.92) * math.cos(2 * math.pi * i / 32), (rr if i % 2 == 0 else rr * 0.92) * math.sin(2 * math.pi * i / 32)) for i in range(32)]
                prism(S_, gear, hh, 'knob_black', m=M(F, T(0, z0 + hh / 2, 0), RX(math.pi / 2)))
            lathe(S_, [(0, 13.3 * mm), (ri * 0.9, 13.3 * mm), (ri * 0.7, 13.9 * mm), (0, 13.9 * mm)], 'knob_black', seg=14, m=F)
        elif t == 'push':
            r = (c.get('r') or 10) * k * sc
            mat = 'knob_red' if c.get('red') else 'btn_orange' if c.get('org') else 'knob_black'
            lathe(S_, [(0, 0), (r + 2.0 * k, 0), (r + 2.0 * k, 1.6 * mm), (r + 0.4 * k, 2.0 * mm), (r + 0.4 * k, 0.6 * mm), (0, 0.6 * mm)], 'bezel', seg=12, m=F)
            lathe(S_, [(0, 0.6 * mm), (r, 0.6 * mm), (r, 3.4 * mm), (r * 0.82, 4.3 * mm), (0, 4.6 * mm)], mat, seg=12, m=F)
        elif t == 'cb':                          # breaker: hex collar round the drawn head
            r = (9 if c.get('big') else 6.2) * k
            lathe(S_, [(r + 1.4 * k, 0), (r + 3.4 * k, 0), (r + 3.4 * k, 1.6 * mm), (r + 1.4 * k, 1.6 * mm), (r + 1.4 * k, 0)], 'nut', seg=6, m=M(F, RY(math.pi / 6)))
        elif t == 'pull':
            r = (c.get('r') or 11) * k * sc
            if c.get('tee'):                     # parking brake: T-handle, pulls straight out
                lathe(S_, [(0, 0), (7 * k, 0), (7 * k, 1.2 * mm), (0, 1.2 * mm)], 'bezel', seg=12, m=F)
                g = Geo(); rbox(g, (4.5 * mm, 14 * mm, 4.5 * mm), 1.2 * mm, 'chrome', m=M(F, T(0, 7 * mm, 0)), seg=1, flat=1)
                rbox(g, (30 * k, 7 * mm, 9 * k), (3 * mm, 2.5 * mm, 2.5 * mm), 'knob_red' if c.get('red') else 'knob_black', m=M(F, T(0, 16 * mm, 0)), seg=3, flat=(3, 1, 1))
                unit('pl_' + cid, g, pl.p(x, y, 0.0), sid, translate=dict(axis=outn, min=0, max=0.045), io=dict(id=cid, k='pull', s=0.045))
            else:                                # cabin air knobs: chrome ring, metal mushroom knob
                lathe(S_, [(r * 0.9, 0), (r + 2 * k, 0), (r + 2 * k, 1.2 * mm), (r * 1.02, 2.4 * mm), (r * 0.9, 2.4 * mm), (r * 0.9, 0)], 'chrome', seg=20, m=F)
                g = Geo(); lathe(g, [(0, 0), (r * 0.3, 0), (r * 0.3, 3 * mm), (r * 0.82, 4 * mm), (r * 0.86, 8 * mm), (r * 0.7, 9.5 * mm), (0, 9.8 * mm)], 'alu', seg=18, m=F)
                unit('pl_' + cid, g, pl.p(x, y, 0.0), sid, translate=dict(axis=outn, min=0, max=0.025), io=dict(id=cid, k='pull', s=0.025))
        elif t == 'abtn':                        # autopilot / mode buttons: raised frame round each
            w = c.get('bw') or (13 if c.get('sm') else 36 if len(str(c.get('l', ''))) > 4 else 30); h = c.get('bh') or (7 if c.get('sm') else 18)
            rim(S_, pl, rrect(x, y, w + 3, h + 3, 2.5, 0, 2), bezel_prof(1.6, 2.2 * mm, mm), 'bezel')
    for sid, (g, pl) in stat.items():
        if g.n:
            r = pl.rect; piv = pl.p(r[0] + r[2] / 2, r[1] + r[3] / 2, -0.004)
            objs['hw_' + sid] = C.to_object('hw_' + sid, g, pivot=piv, parent=root, ao=False)
            ctrl['hw_' + sid] = dict(pivot=piv, fg=1, plane=sid, translate=dict(axis=[0, 1, 0], positions={'FIXED': 0}), note='does not move')



def lever(name, u, kind, parent, depth=0.10, height=0.118, vc=1330):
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
        rbox(g, (0.0185, 0.036, 0.052), (0.005, 0.012, 0.012), 'knob_black', m=M(top, T(0, 0.006, 0.004)), seg=3, flat=(2, 1, 2), deform=hook)
    elif kind == 'prop':     # ribbed blue knob
        gear = [((0.016 if k % 2 == 0 else 0.014) * math.cos(2 * math.pi * k / 28), (0.0135 if k % 2 == 0 else 0.0118) * math.sin(2 * math.pi * k / 28)) for k in range(28)]
        prism(g, gear, 0.0155, 'knob_blue', m=M(top, T(0, 0.006, 0), RY(math.pi / 2)))
    else:                    # condition: round red disc knob
        lathe(g, [(0, -0.0075), (0.012, -0.0075), (0.016, -0.004), (0.016, 0.004), (0.012, 0.0075), (0, 0.0075)], 'knob_red', seg=22, m=M(top, T(0, 0.008, 0), RZ(math.pi / 2)))
    return C.to_object(name, g, pivot=piv, parent=parent), piv


def build():
    C.reset(); C.material_specs(MATS, TEX)
    root = C.empty('b200_cockpit'); objs = {}; ctrl = {}
    objs['shell'] = C.to_object('shell', shell(), parent=root)
    objs['exterior'] = C.to_object('exterior', exterior(), parent=root, ao=False)
    for sd, nm in ((-1, 'propeller_L'), (1, 'propeller_R')):
        objs[nm] = C.to_object(nm, propeller(sd), parent=root, ao=False)
    # padded glareshield lip: in front of the live panel, so its own unit (foreground pass in the app)
    g = Geo(); us = np.linspace(20, 1980, 49)
    tube(g, [pp(u, topv(u) - 3, -0.007) for u in us], 0.024, 'glareshield', sides=14, ry=0.017, up=v3(0, 1, 0.2))
    lp = pp(1000, 230, -0.007)
    objs['glare_lip'] = C.to_object('glare_lip', g, pivot=lp, parent=root)
    ctrl['glare_lip'] = dict(pivot=lp, fg=1, plane='main', translate=dict(axis=[0, 1, 0], positions={'FIXED': 0}), note='does not move')
    hardware(root, objs, ctrl)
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
    rbox(g, (0.046, 0.030, 0.030), (0.005, 0.006, 0.006), 'knob_black', m=M(m, T(0, 0.112, 0)), seg=3, flat=(3, 1, 3))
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
    C.bake_ao([o for o in meshes if o.get('ao')], [objs['glass'], objs['glass_side']], '/tmp/blender3d/b200_ao.jpg', size=int(os.environ.get('AO_SIZE', 2048)), samples=int(os.environ.get('AO_SAMPLES', 128)), smooth=float(os.environ.get('AO_SMOOTH', 1.4)))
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
