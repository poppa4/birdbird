"""King Air B200-class two-crew flight deck → models/b200-cockpit.glb

Run:  python3 tools/blender/b200.py [outdir] [--no-render]
Cockpit frame (same as b200-3d.js / cockpit3d.js): metres, x right, y up, z aft; origin on the centre line at the cabin
reference height, 12 cm below the left-seat design eye. Proportions: see SOURCES.md.
Cabin structure (lining, posts, window reveals, glazing, glareshield hood, panel backing, overhead box, bulkhead, floor,
crew seats) and the airframe seen from the seat: the FlightGear Super King Air by Emmanuel Baranger (helijah), GPL — refka.py
and ref/README.md. Panel drawing, switches, knobs, levers, yokes and pedals: NORDAP's own.
Live panel drawing: b200panel.js (2000 × 1780 units). The main panel and the four sub-planes (upper panel, pedestal, fuel
panel on the left console, circuit breakers on the right console) are placed exactly where b200-3d.js puts them.
"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import cocklib as C
import parts as Pt
import refka as RK
from cocklib import Geo, grid, rbox, box, tube, lathe, prism, T, RX, RY, RZ, M, basis, xf, v3, nrm, D2R
from parts import SubPlane, sstep

OUT = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.join(os.path.dirname(__file__), '../../models')
RENDER = '--no-render' not in sys.argv
TEX = os.environ.get('COCKPIT_TEX', '/tmp/blender3d/tex')
SHOTS = os.environ.get('COCKPIT_SHOTS', '/tmp/gltfshots')
PANEL_IMG = os.environ.get('PANEL_IMG_B200', '/tmp/blender3d/b200_full.png')

YF, YR, ZR = -1.044, 0.387, 0.041       # floor, roof, cockpit bulkhead behind the seats (reference model)
EYE_L, EYE_R = (-0.39, 0.12, -0.10), (0.39, 0.12, -0.10)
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
UPPER = SubPlane([814, 0, 366, 242], 0.00116, [0, 0.2617, -0.5111], pitch=63.4)   # on the lower face of the overhead box
PED = SubPlane([664, 1246, 660, 534], 0.0005, [0, -0.7125, -0.7435], pitch=-60)
FUEL = SubPlane([4, 1246, 520, 374], 0.0005, [-0.632, -0.50, -0.66], yaw=90, pitch=-30)
CB = SubPlane([1522, 1246, 476, 534], 0.0005, [0.632, -0.50, -0.62], yaw=-90, pitch=-30)


def pp(u, v, o=0.0):
    return MAIN.p(u, v, o)


MATS = {
    'trim':      dict(color=(0.76, 0.74, 0.69), rough=0.7, tex='nappa', tile=0.15, nstr=0.6),
    'trim_dark': dict(color=(0.52, 0.51, 0.49), rough=0.72, tex='plastic', tile=0.15, nstr=0.6),
    'headliner': dict(color=(0.83, 0.82, 0.79), rough=0.85, tex='nappa', tile=0.22, nstr=0.5),
    'gap':       dict(color=(0.16, 0.155, 0.15), rough=0.9),
    'stitch':    dict(color=(0.47, 0.42, 0.34), rough=0.8),
    'frame':     dict(color=(0.66, 0.66, 0.64), rough=0.6, tex='plastic', tile=0.15, nstr=0.4),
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
    'visor':     dict(color=(0.05, 0.07, 0.065), rough=0.1, alpha=0.6, double=True, ao=False),
    'livery':    dict(color=(1, 1, 1), rough=0.35, tex='livery', nstr=0, ao=False),
    'seal':      dict(color=(0.03, 0.03, 0.035), rough=0.8),
    'lens':      dict(color=(0.85, 0.85, 0.80), rough=0.1),
    'extinguisher': dict(color=(0.62, 0.06, 0.05), rough=0.35),
    'seat_cream': dict(color=(0.80, 0.75, 0.64), rough=0.55, tex='nappa', tile=0.12, nstr=0.6),
    'seat_cream_dark': dict(color=(0.62, 0.57, 0.48), rough=0.6, tex='nappa', tile=0.12, nstr=0.5),
    'bezel':     dict(color=(0.045, 0.045, 0.05), rough=0.45),
    'nut':       dict(color=(0.56, 0.57, 0.59), rough=0.35, metal=0.6),
    'guard_red': dict(color=(0.64, 0.08, 0.06), rough=0.4),
    'rocker_white': dict(color=(0.90, 0.90, 0.88), rough=0.35),
    'ball_white': dict(color=(0.90, 0.90, 0.88), rough=0.25),
    'btn_orange': dict(color=(0.95, 0.46, 0.26), rough=0.35),
}



# ---- cabin structure: the reference model's cockpit (refka.py), our consoles, pedestal and panel surround -----------------
SEAT_MAT = None


def _lining(P, c, n):
    cy, cz = P[:, 1].mean(), P[:, 2].mean()
    if cy < -0.88:
        return 'carpet'
    if cz < -1.10 and cy < -0.25:
        return 'firewall'
    if n[1] < -0.6:
        return 'headliner'
    return 'trim'


def _seat(P, c, n):
    """the reference seats in light leather (PTM fig. 1-26) over a dark seat pan and base"""
    return 'console' if P[:, 1].mean() < -0.72 else 'seat_cream'


def shell():
    g = Geo()
    RK.add(g, 'interieur', _lining, zmax=ZR + 0.034)
    RK.add_reveals(g, 'frame', 'seal', ZR)
    RK.add(g, 'planchet', 'carpet', zmax=ZR + 0.034)
    RK.add(g, 'cloisons', 'trim_dark', keep=lambda P: P[:, 2].mean() < ZR + 0.2)
    RK.add(g, 'panel', 'panel_body')
    RK.add(g, 'overhead', 'trim')
    for k in ('bigseat.000', 'bigseat.002'):
        RK.add(g, k, _seat)
    # the bulkhead's doorway (|x| < 0.22): a header over it and the cockpit curtain behind
    grid(g, 2, 1, lambda u, v: (-0.235 + u * 0.47, 0.30 + v * 0.11, ZR - 0.001), 'trim_dark', toward=v3(0, 0, -1))
    grid(g, 24, 6, lambda u, v: (-0.225 + u * 0.45, YF + v * (0.31 - YF), ZR + 0.035 + 0.012 * math.sin(u * 2 * math.pi * 6)), 'curtain', toward=v3(0, 0, -1))
    for sd in (-1, 1):
        # side console (left: fuel panel; right: circuit breakers) – the live sub-panel sits on its sloped top
        P = [(-0.70, YF), (-0.70, -0.387), (-0.574, -0.604), (-0.574, YF)]
        if sd > 0:
            P = [(-x, y) for x, y in P][::-1]
        prism(g, P, 0.50, 'console', m=T(0, 0, -0.65))
        tube(g, [v3(sd * 0.70, -0.387, -0.90), v3(sd * 0.70, -0.387, -0.40)], 0.008, 'trim_dark', sides=6)
    # standby compass under the front edge of the overhead box
    cb = UPPER.p(997, 242 + 16, 0.03)
    cpos = cb + v3(0, -0.035, 0.0)
    rbox(g, (0.075, 0.05, 0.055), 0.012, 'black', m=T(*cpos), seg=3, flat=1)
    rbox(g, (0.05, 0.03, 0.03), 0.006, 'black', m=T(*(cb + v3(0, -0.004, 0))), seg=2, flat=1)
    lathe(g, [(0, 0), (0.021, 0), (0.021, 0.004), (0, 0.004)], 'white', seg=20, m=M(T(*(cpos + v3(0, 0.0, 0.026))), RX(math.pi / 2)))
    trim_gaps(g)
    panel_body(g)
    pedestal(g)
    fittings(g)
    return g


# where two lining parts of different material meet (sidewall and headliner, sidewall and window surround, floor and wall,
# bulkhead): a dark parting line instead of a bare change of colour; and the rubber gasket round each pane
GAP_PAIRS = [('trim', 'headliner'), ('trim', 'frame'), ('headliner', 'frame'), ('trim', 'carpet'), ('trim', 'firewall'),
             ('trim', 'trim_dark'), ('headliner', 'trim_dark'), ('carpet', 'firewall'), ('carpet', 'trim_dark')]


def trim_gaps(g):
    for line in RK.material_seams(g, GAP_PAIRS):
        if len(line) >= 2:
            tube(g, line, 0.0022, 'gap', sides=6, caps=False)
    for line in RK.chains([(a, b) for a, b, _ in getattr(g, 'GASKET', [])]):
        if len(line) >= 2:
            tube(g, line, 0.0032, "seal", sides=6, caps=False)


def _at(p, n):
    """local frame on a surface: y along the normal n (into the cockpit), x level, z the third axis"""
    n = nrm(np.asarray(n, float)); up = v3(0, 1, 0) if abs(n[1]) < 0.9 else v3(0, 0, -1)
    ex = nrm(np.cross(up, n)); ez = np.cross(ex, n)
    return basis(np.asarray(p, float), ex, n, ez)


def fittings(g):
    """the small things on the walls, roof and floor of a King Air flight deck, placed on the reference lining by ray casts"""
    L = RK.triangles(['interieur'], keep=lambda P: P[:, 2].mean() < ZR + 0.03)
    def hit(o, d):
        return RK.ray(L, o, d)
    for sd in (-1, 1):
        xc = sd * 0.39
        # fresh-air eyeball outlets: on the sidewall ahead of the side console, and in the headliner over each seat
        for o, d in (((sd * 0.30, -0.30, -0.86), (sd, 0, 0)), ((sd * 0.36, 0.0, -0.32), (sd * 0.35, 1, 0))):
            h = hit(o, d)
            if h:
                F = _at(*h)
                lathe(g, [(0, 0), (0.034, 0), (0.034, 0.005), (0.028, 0.010), (0, 0.010)], 'trim_dark', seg=20, m=F)
                lathe(g, [(0.0, 0.004), (0.016, 0.006), (0.021, 0.014), (0.016, 0.022), (0.009, 0.026), (0.009, 0.034), (0, 0.034)], 'black', seg=16, m=M(F, RX(0.25)))
        # map light and speaker grille in the headliner
        h = hit((sd * 0.24, 0.0, -0.12), (0, 1, 0))
        if h:
            F = _at(*h)
            lathe(g, [(0, 0), (0.026, 0), (0.026, 0.010), (0.020, 0.022), (0, 0.022)], 'black', seg=18, m=F)
            lathe(g, [(0, 0.022), (0.011, 0.022), (0.011, 0.024), (0, 0.024)], 'lens', seg=14, m=F)
        h = hit((sd * 0.42, 0.0, 0.0), (sd * 0.5, 1, 0))
        if h:
            F = _at(*h)
            lathe(g, [(0, 0), (0.058, 0), (0.058, 0.004), (0.052, 0.006), (0, 0.006)], 'trim_dark', seg=28, m=F)
            for r in np.linspace(0.010, 0.046, 6):
                lathe(g, [(r, 0.006), (r + 0.003, 0.006), (r + 0.003, 0.007), (r, 0.007), (r, 0.006)], 'black', seg=28, m=F)
        # hand microphone on its hook, the coiled cord down to the console
        h = hit((sd * 0.40, -0.22, -0.97), (sd, 0, 0))
        if h:
            p, n = h; F = _at(p, n)
            rbox(g, (0.030, 0.012, 0.012), 0.003, 'steel_dark', m=M(F, T(0, 0.006, 0.0)), seg=1, flat=1)
            mm = M(F, T(0, 0.024, 0.045))
            rbox(g, (0.050, 0.030, 0.090), (0.012, 0.010, 0.016), 'black', m=mm, seg=3, flat=(1, 1, 2))
            rbox(g, (0.016, 0.006, 0.024), 0.002, 'trim_dark', m=M(mm, T(-0.026, 0, -0.01)), seg=1, flat=1)
            c0 = xf(mm, [v3(0, 0, 0.045)])[0]
            pts = [c0 + nrm(n) * (0.012 + 0.010 * math.sin(t)) + v3(0, -0.022 * t / (2 * math.pi), 0) + np.cross(nrm(n), v3(0, 1, 0)) * 0.010 * math.cos(t) for t in np.linspace(0, 2 * math.pi * 9, 160)]
            tube(g, pts, 0.0022, 'black', sides=5, caps=False)
        # headset and microphone jacks on the sidewall beside the seat
        h = hit((sd * 0.40, -0.38, -0.18), (sd, 0, 0))
        if h:
            F = _at(*h)
            rbox(g, (0.080, 0.006, 0.040), 0.003, 'trim_dark', m=M(F, T(0, 0.003, 0)), seg=1, flat=1)
            for dx in (-0.02, 0.02):
                lathe(g, [(0, 0.004), (0.007, 0.004), (0.007, 0.011), (0.0045, 0.012), (0, 0.012)], 'chrome', seg=12, m=M(F, T(dx, 0, 0)))
        # seat rails on the floor
        for dx in (-0.16, 0.16):
            rbox(g, (0.032, 0.016, 0.78), 0.004, 'alu', m=T(xc + dx, YF + 0.008, -0.36), seg=1, flat=(1, 1, 6))
        # shoulder harness over the seat back to the lap-belt buckle
        Pt.harness(g, v3(xc + sd * 0.10, -0.06, 0.05), v3(xc + sd * 0.09, -0.20, -0.06), v3(xc + sd * 0.03, -0.42, -0.16), v3(xc - sd * 0.02, -0.58, -0.24), 'strap', 'alu')
    # fire extinguisher beside the copilot seat
    h = hit((0.45, -0.86, -0.10), (1, 0, 0))
    if h:
        p, n = h; b = p + nrm(n) * 0.055; b[1] = YF
        lathe(g, [(0, 0), (0.040, 0), (0.042, 0.02), (0.042, 0.26), (0.030, 0.30), (0.012, 0.31), (0, 0.31)], 'extinguisher', seg=20, m=T(*b))
        rbox(g, (0.035, 0.05, 0.03), 0.006, 'black', m=T(*(b + v3(0, 0.33, 0))), seg=2, flat=1)
        tube(g, [b + v3(0.0, 0.34, 0.012), b + v3(0.0, 0.36, 0.05), b + v3(0.0, 0.30, 0.07)], 0.006, 'black', sides=6)
        for y in (0.07, 0.21):
            tube(g, [b + v3(-0.044 * nrm(n)[0], y, -0.045), b + v3(-0.044 * nrm(n)[0], y, 0.045)], 0.006, 'steel_dark', sides=6)
    # defrost outlets along the glareshield top next to the windshield, and the wipers outside it
    C2 = RK.triangles(['cover'])
    for xv in (-0.40, -0.13, 0.13, 0.40):
        h = RK.ray(C2, (xv, 0.4, -1.10), (0, -1, 0.15))
        if h:
            F = _at(*h)
            rbox(g, (0.20, 0.004, 0.026), 0.002, 'black', m=M(F, T(0, 0.001, 0)), seg=1, flat=1)
            for k in range(7):
                rbox(g, (0.18, 0.003, 0.0022), 0.0006, 'steel_dark', m=M(F, T(0, 0.0035, -0.010 + k * 0.0033)), seg=1, flat=1)
    seat_seams(g)
    visors(g, rails=True)
    W = RK.triangles(['vitres'], keep=lambda P: P[:, 2].mean() < -0.75)
    for sd in (-1, 1):
        pts = []
        for y in np.linspace(-0.07, 0.34, 15):
            h = RK.ray(W, (sd * 0.12, y, -0.6), (0, 0, -1))
            if h:
                pts.append(h[0] - h[1] * 0.014)
        if len(pts) > 5:
            P = np.array(pts); base = P[0] + (P[0] - P[1]) * 2.0
            tube(g, [base, P[0], P[-2]], 0.0045, 'black', sides=6, ry=0.003)
            tube(g, list(P[1:-1]), 0.006, 'black', sides=6, ry=0.0025)
            lathe(g, [(0, 0), (0.016, 0), (0.016, 0.012), (0, 0.012)], 'black', seg=10, m=_at(base, -(P[1] - P[0])))


def _runs(hs):
    """contiguous runs (≥ 3) of ray hits with misses (None)"""
    out, cur = [], []
    for h in list(hs) + [None]:
        if h is None:
            if len(cur) >= 3:
                out.append(cur)
            cur = []
        else:
            cur.append(h)
    return out


def stitches(g, hits, offs, pitch=0.0050, ln=0.0032, wd=0.0012, lift=0.0008, mat='stitch'):
    """lock stitches beside a seam: hits = [(point, normal)] along it; offs = sideways offsets of the stitch rows (m)"""
    P = np.array([h[0] for h in hits]); N = np.array([nrm(h[1]) for h in hits])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    if d[-1] < pitch * 2:
        return
    for s in np.arange(pitch * 0.5, d[-1] - pitch * 0.4, pitch):
        k = min(int(np.searchsorted(d, s)) - 1, len(P) - 2); k = max(k, 0)
        f = (s - d[k]) / max(d[k + 1] - d[k], 1e-9)
        p = P[k] + (P[k + 1] - P[k]) * f; n = nrm(N[k] + (N[k + 1] - N[k]) * f); t = nrm(P[k + 1] - P[k])
        b = nrm(np.cross(n, t))
        for o in offs:
            c = p + b * o + n * lift
            q = np.array([c - t * ln / 2 - b * wd / 2, c + t * ln / 2 - b * wd / 2, c + t * ln / 2 + b * wd / 2, c - t * ln / 2 + b * wd / 2])
            g.add(q, [[0, 1, 2, 3]], mat, toward=c + n)


def seat_seams(g):
    """the leather seats: piped seams (two fore-aft welts and one across, on cushion and back) with a row of stitches on
    each side, and stitched pleat channels across the inserts between the welts"""
    S = RK.triangles(['bigseat.000', 'bigseat.002'])
    piped, pleats = [], []
    for xc in (-0.39, 0.39):
        for dx in (-0.105, 0.105):
            piped.append([RK.ray(S, (xc + dx, -0.58, z), (0, -1, 0)) for z in np.linspace(-0.66, -0.27, 27)])
            piped.append([RK.ray(S, (xc + dx, y, -0.7), (0, 0, 1)) for y in np.linspace(-0.52, -0.11, 27)])
        piped.append([RK.ray(S, (x, -0.58, -0.47), (0, -1, 0)) for x in np.linspace(xc - 0.105, xc + 0.105, 15)])
        piped.append([RK.ray(S, (x, -0.33, -0.7), (0, 0, 1)) for x in np.linspace(xc - 0.105, xc + 0.105, 15)])
        for z in (-0.38, -0.56):
            pleats.append([RK.ray(S, (x, -0.58, z), (0, -1, 0)) for x in np.linspace(xc - 0.100, xc + 0.100, 15)])
        for y in (-0.43, -0.23, -0.16):
            pleats.append([RK.ray(S, (x, y, -0.7), (0, 0, 1)) for x in np.linspace(xc - 0.100, xc + 0.100, 15)])
    for hs in piped:
        for run in _runs(hs):
            tube(g, [h[0] + nrm(h[1]) * 0.0015 for h in run], 0.0028, 'seat_cream_dark', sides=6)
            stitches(g, run, (-0.0068, 0.0068))
    for hs in pleats:
        for run in _runs(hs):
            tube(g, [h[0] - nrm(h[1]) * 0.0004 for h in run], 0.0016, 'seat_cream_dark', sides=5)
            stitches(g, run, (-0.0042, 0.0042))


def visors(g, rails=False):
    """tinted sun visors stowed along the top of each windshield, 30 mm inside the glass (rails=True: their black rails
    and pivots, which go into the opaque shell). They follow the windshield's top edge, found by bisection per column"""
    W = RK.triangles(['vitres'], keep=lambda P: P[:, 2].mean() < -0.75)
    def on(x, y, off):
        h = RK.ray(W, (x, y, -0.6), (0, 0, -1))
        return None if h is None else h[0] + nrm(h[1]) * off
    def top(x):
        lo, hi = 0.10, 0.32
        if on(x, lo, 0) is None:
            return None
        for _ in range(18):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if on(x, mid, 0) is not None else (lo, mid)
        return lo
    for sd in (-1, 1):
        xs = [sd * (0.075 + 0.315 * u) for u in np.linspace(0, 1, 9)]
        tops = [top(x) for x in xs]
        if any(t is None for t in tops):
            continue
        if rails:
            P = [on(x, t - 0.006, 0.026) for x, t in zip(xs, tops)]
            if all(q is not None for q in P):
                tube(g, P, 0.0045, 'black', sides=6)
                for q in (P[0], P[-1]):
                    rbox(g, (0.022, 0.022, 0.022), 0.004, 'black', m=T(*q), seg=1, flat=1)
            continue
        Q = [[on(x, t - 0.014 - 0.085 * v, 0.030) for x, t in zip(xs, tops)] for v in np.linspace(0, 1, 4)]
        if any(q is None for row in Q for q in row):
            continue
        grid(g, 8, 3, lambda u, v: tuple(Q[int(round(v * 3))][int(round(u * 8))]), 'visor', toward=v3(0, 0.12, -0.10))


def glareshield():
    """the reference model's glareshield hood: in front of the live panel, so its own foreground unit"""
    return RK.add(Geo(), 'cover', 'glareshield')


def glazing():
    g = RK.add(Geo(), 'vitres', 'glass', keep=lambda P: P[:, 2].mean() < ZR)
    visors(g)
    return g


def panel_body(g):
    # lower lip & knee area
    tube(g, [pp(u, PV + 6, -0.012) for u in np.linspace(20, 1980, 21)], 0.02, 'leather_dark', sides=10, ry=0.015, up=-MAIN.pn)
    grid(g, 16, 2, lambda a, b: pp(20 + a * 1960, PV + 14, 0.0) + v3(0, 0.012 * b, -0.05 * b), 'black_matte', toward=v3(0, -1.0, 0.2))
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



# ---- the airframe seen from the seat (reference model, at its real span: nacelle track 17 ft 2 in) ----------------------
def _ext_tf(P):
    return RK.ck(P, sx=0.94)


def _skin(P, c, n):
    r, gg, b = (c if c is not None else (0.8, 0.8, 0.8))
    if r - gg > 0.25:
        return 'stripe'
    if b - r > 0.15:
        return 'exhaust'
    l = 0.3 * r + 0.55 * gg + 0.15 * b
    return 'skin' if l > 0.6 else 'skin_under' if l > 0.3 else 'boot'


def propeller(sd):
    """four-blade propeller from the reference model, one mesh per side so the sim can hide each when it turns"""
    key = 'heliceG' if sd < 0 else 'heliceD'
    return RK.add(Geo(), key, lambda P, c, n: 'prop_tip' if (c is not None and c[0] - c[1] > 0.3) else 'prop', tf=_ext_tf)


def exterior():
    g = Geo()
    RK.add(g, 'fuselage', lambda P, c, n: 'skin' if _skin(P, c, n) == 'stripe' else _skin(P, c, n), zmax=3.0, tf=_ext_tf)
    RK.add(g, 'winglets', lambda P, c, n: 'skin', tf=_ext_tf)
    # nacelles, wings, flaps, ailerons and intakes with the reference model's own painted texture (panel lines, de-ice
    # boots, shading); the tail and fuselage markings are not used. The exhaust stacks: bare heat-darkened metal
    for k in ('moteurs', 'ailes', 'aileronG', 'aileronD', 'flapG1', 'flapG2', 'flapD1', 'flapD2', 'air'):
        RK.add_uv(g, k, 'livery', tf=_ext_tf)
    RK.add(g, 'echappes', lambda P, c, n: 'exhaust', tf=_ext_tf)
    for k in ('bolG', 'bolD'):
        RK.add(g, k, 'spinner', tf=_ext_tf)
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
    import shutil
    os.makedirs(TEX, exist_ok=True)
    shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref', 'livery_albedo.jpg'), os.path.join(TEX, 'livery_albedo.jpg'))
    C.reset(); C.material_specs(MATS, TEX)
    root = C.empty('b200_cockpit'); objs = {}; ctrl = {}
    objs['shell'] = C.to_object('shell', shell(), parent=root, bevels=[
        ({'trim', 'headliner', 'frame'}, 0.014, 3, 28),
        ({'trim_dark', 'console', 'panel_body', 'carpet', 'firewall'}, 0.006, 2, 28)])
    objs['exterior'] = C.to_object('exterior', exterior(), parent=root, ao=False)
    for sd, nm in ((-1, 'propeller_L'), (1, 'propeller_R')):
        objs[nm] = C.to_object(nm, propeller(sd), parent=root, ao=False)
    # padded glareshield lip: in front of the live panel, so its own unit (foreground pass in the app)
    lp = pp(1000, 230, -0.007)
    objs['glare_lip'] = C.to_object('glare_lip', glareshield(), pivot=lp, parent=root, bevels=[({'glareshield'}, 0.007, 2, 28)])
    ctrl['glare_lip'] = dict(pivot=lp, fg=1, plane='main', translate=dict(axis=[0, 1, 0], positions={'FIXED': 0}), note='does not move')
    hardware(root, objs, ctrl)
    objs['panel_face'] = MAIN.face('panel_face', root, nu=30, nv=8, outline=topv)
    objs['pedestal_face'] = PED.face('pedestal_face', root, nu=6, nv=6)
    objs['upper_panel_face'] = UPPER.face('upper_panel_face', root, nu=4, nv=4)
    objs['fuel_panel_face'] = FUEL.face('fuel_panel_face', root, nu=6, nv=4)
    objs['cb_panel_face'] = CB.face('cb_panel_face', root, nu=6, nv=6)
    objs['glass'] = C.to_object('glass', glazing(), parent=root, ao=False)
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
    C.bake_ao([o for o in meshes if o.get('ao')], [objs['glass']], '/tmp/blender3d/b200_ao.jpg', size=int(os.environ.get('AO_SIZE', 2048)), samples=int(os.environ.get('AO_SAMPLES', 128)), smooth=float(os.environ.get('AO_SMOOTH', 1.4)),
              mode=os.environ.get('BAKE_MODE', 'light'), sun=(-0.35, 1.0, -0.45), sun_strength=float(os.environ.get('BAKE_SUN', 0.6)))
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
