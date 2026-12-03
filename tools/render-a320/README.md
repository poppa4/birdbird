# The A320 flight deck picture

`img/cockpits/a320-deck-3000.webp` and `a320-deck-1500.webp` are rendered from the 3D flight deck of the
**FlightGear A320-family** aircraft: https://github.com/legoboyvdlp/A320-family
Copyright (c) 2025 Josh Davidson, Jonathan Redpath, merspieler, Matthew Maring, Thorsten Herrmann, Semir Gebran.
Licensed under the GNU General Public License, version 2 (see `COPYING` in that repository,
https://www.gnu.org/licenses/old-licenses/gpl-2.0.html).

The two pictures are derived works of that model and are distributed under GPL-2.0 as well, without warranty.
The model is the source; these scripts are everything else needed to make the pictures again. What the displays
(PFD, ND, ECAM, MCDU, ISIS) show is NORDAP's own drawing (`screens.py`), as the model's screens are painted by the
simulator at run time and are blank in the files.

Configuration rendered: A320neo, CFM engines, no head-up display.

## Steps

Needs Python 3 with `bpy` (Blender as a module), `numpy`, `Pillow`, `playwright` and Chrome. Paths in the scripts point at
`/home/claude/fg/A320-family` (a checkout of the model, `Models/FlightDeck`) and `/home/claude/rend` (work folder).

1. `python3 build.py` reads `Models/FlightDeck/res/fd_complete.ac` (`ac3d.py`) and writes `fd.blend`.
2. Render each view square-on with an orthographic camera at 3000 px per metre (`tile.py`, which calls `render.py`):
   - overhead: `tile.py ovh 0.385 1.10 0 -0.362 0.932 0 0.932 0.362 0 0.66 1.30 3000 24 0.4 0.6 1 3 0 R` for R = 0, 1, 2
   - glareshield and main panel: `tile.py front -0.478 0.229 0 -0.955 -0.297 0 0 1 0 1.64 0.54 3000 24 0.4 0.6 3 1 C 0` for C = 0, 1, 2
   - pedestal: `tile.py ped -0.02289 -0.07831 0 -0.13 -0.99 0 -1 0 0 0.58 0.886 3000 24 0.30 0.5 1 2 0 R` for R = 0, 1
   - side consoles: `render.py -- sideL -0.22 0.08 0.95 0 -0.62 0.78 -1 0 0 0.44 0.40 1320 24 0.22 0.6`, and `sideR` with z negated
3. `python3 screens.py && python3 shots.py` draws the display contents.
4. `python3 compose.py` puts the views on one sheet and writes the two webp files.
5. `python3 snap.py` computes the rectangle of every named control from the model's geometry (`map.py` projects model
   points to sheet pixels) and writes `a320_targets.json`, which becomes `A320_T` in `flowsac.js` (sheet pixels / 4.92).

## The 3D cockpit shell (a320-3d.html)

`python3 shell.py <A320-family>/Models/FlightDeck/res ../../models` writes `models/a320-shell.bin` and the
`models/a320-shell-*.jpg` textures from the same model: everything that is not on one of the rendered panel planes (glareshield,
windshield and window frames, walls, consoles, sidesticks, tillers, seats, floor), without glass, sun blinds, HUD, EFBs and
details under about 6 cm². A derived work of the model, GPL-2.0 as well.

## Front page picture

`img/front/a320-day-*.webp` (front page laptop, Training hub) is a Cycles render of the same `fd.blend` from the centre of the
flight deck, with NORDAP's display drawings (`scr/*.png`) as emissive screens, the DCDUs and MCDUs lit, glass hidden, a clear blue sky and warm panel flood:
`python dcdu.py` (DCDU display), then `python dusk.py -- 2000 32 out.png 1.05 0.60 0 -0.55 0.30 0 32` (camera x y z, target x y z, lens mm), then cropped to 16:10.
A derived work of the model, GPL-2.0 as well.

## Proud parts and steps (2026-11-24)

`depth.py` now leaves the small parts that stand proud of a panel face (rotary knobs, selectors, toggle switches, guards; listed in
`proud.json`) out of the height fields: a height field turned each into a cone with the panel picture smeared down its sides. The
face under them stays flat with the part's picture on it, and the page draws its own knob and switch geometry there. Rays that
miss the model take the nearest hit's height, so the picture's own outline cuts the top of the glareshield. In `a320-3d.js` a
grid cell that spans a step of more than 16 mm is drawn flat with walls to its neighbours instead of as a slanted face.
`shell.py` keeps the sidesticks and tillers whole, keeps faces that the panel pictures see edge-on, and paints out a white mask
picture in `fd_other.png` that the pedestal's side wall is mapped to.

## Panels as real geometry (2026-11-24)

The height-field surface (`depth.py`, `models/a320-relief.bin`) is gone: a grid of heights cannot hold an edge, so every corner,
lip and joint came out as steps. `panels.py` writes the model's own faces instead, with the panel pictures projected back onto
them (`models/a320-panels.bin`, about 25 000 triangles for the three panels where the grid needed 460 000), and `taken.json`,
the list of faces it took. `shell.py` leaves out exactly those faces, so each face of the model is drawn once: by the panels
(picture) or by the shell (the model's texture). Order: `python3 panels.py <res> ../../models`, then
`python3 shell.py <res> ../../models`. The heights in the same file are only for placing the screens and levers and for clicks.
The page keeps a plain dark tub below the window sills and a lining-coloured roof behind everything, so a gap in the model
never shows the ground or the sky.

## Clean materials for the structure (2026-11-24)

The FlightGear textures (2048 px atlases with painted wear, marks, lettering and grain) looked blurred, chipped and blotchy at
cockpit distance. `shell.py` no longer ships them: each face gets the median colour of its texture area, those colours fall
into a few materials (five paints, seat fabric, carpet, glareshield leather), small islands of a second material are removed,
and the material colour times the baked light is written per vertex (`models/a320-shell.bin`, one draw call, no textures).
The sun patches are gone from the bake (per-vertex shadows read as dents); a soft key from the windshield gives the form.

## Structure from the owner's licensed model (2026-11-25)

The structure comes from a 3D model the owner bought: “Airbus A320neo cockpit” by visvakrt, CGTrader Royalty Free License (A320neo-cockpit.blend, no materials). It is not open source and not GPL: the source file is kept by the owner and must never be added to this repository, and the structure made from it may not be copied or taken out of NORDAP. It is the same size as
the FlightGear deck, so it is used unscaled for everything around the panels: window frames and posts, roof and sun visors,
side consoles, seats, floor, back wall. The panels, the glareshield hood, the pedestal and the beam over the windshield stay
FlightGear's (they are what the panel pictures were rendered from).
    SUBD=0 DISS=0.05 blender-python neo_exp.py -- A320neo-cockpit.blend neo.npz     # modifiers applied, flat areas dissolved
    python3 panels.py <res> ../../models
    NEO=neo.npz python3 shell.py <res> ../../models
`shell.py` keeps each model on its side of the "panel zones", keeps only the faces of the new model that can be seen from the
page's eye points, turns them towards the eye, bakes the light and gives them four clean materials by where the part lies
(lining, seat cover, carpet, console slate; hand controls dark).

## The licensed structure becomes the standard (2026-11-25)

`a320-3d.html` now loads `models/a320-shell-test.bin` (the structure above) by default; `?old=1` still shows the FlightGear
structure (`models/a320-shell.bin`). The file is cleaned after `shell.py` by `neo_clean.py` (with `shellbin.py`, which reads
and writes the format): the overhead's side cheeks no longer hang below its front edge as a blade, the broken fitting at
each windshield corner of the roof is one clean block, the console side plates that stood in front of the ECAM-side
buttons and the MCDU line keys are gone, nothing of the structure stands more than 12 mm above the pedestal face, and the
baked light is even on flat plates and smoothed on curved parts (no streaks from long triangles).
    NEO=neo.npz python3 shell.py <res> ../../models    # writes a320-shell.bin; rename to a320-shell-test.bin
    python3 neo_clean.py ../../models/a320-shell-test.bin ../../models/a320-shell-test.bin
In `a320-3d.js` the page's own backstop lining is kept outside this structure: no strip along the beams over the side
windows (it cut through the model's recesses there and showed as torn patches), and the rear wall and the walls behind
the seats stand further out, where this structure is wider.

## Materials, colours and window seals (2026-11-25)

The structure was one blue-grey paint everywhere. `classify.py` sorts its faces into parts from geometry (lining, sun visors,
seat covers, seat frames and rails, console slate, carpet, glareshield leather, rear-wall lining, painted panels: the
circuit-breaker panels and the tops of the side consoles); `neo_look.py` gives each part the colour it has on the aircraft
(light neutral grey lining, smoked visors, dark blue-grey seats, dark grey consoles and carpet, Airbus blue-grey panels) and
keeps the baked light (more contrast, smoothed on the rear wall); `seals.py` finds every window opening by casting rays
from the seats and stores a 22 mm dark rubber band along its edge in the file's header (`seals`), which the page draws.
    python3 neo_look.py ../../models/a320-shell-test.bin look.bin
    python3 seals.py look.bin seals.json mask.png ../../models/a320-shell-test.bin

## Baked daylight (2026-11-25, evening)

The flat colours and black outlines made the structure look drawn. `bake2.py` now bakes the light: triangles are split to
at most 17 cm, every point gathers sky light from 320 fixed sample points laid in the window openings (cosine at the
surface and at the window, distance, blocked by the structure, the panels, levers and the page's lining from
`export_occ.py`) and ambient occlusion from short rays (hits under 1.5 mm ignored: duplicate surfaces); the light is
shared between points at the same place and smoothed, and multiplies the part colours from `neo_look.py`. The page's
outlines on this structure are now faint (50 degrees, 18 %): the light shows the form. `classify.py` also gives the seats
one material, the windshield header grey, lower walls and footwells dark grey, console sides console grey, black breakers,
and one colour per flat region (no zig-zag where two classes met on one plate).
    python3 export_occ.py occ.npy          # page running on localhost:8765
    SPLIT=0.17 NWIN=320 python3 bake2.py <after neo_clean.py>.bin occ.npy baked.bin
    python3 seals.py baked.bin seals.json mask.png ../../models/a320-shell-test.bin

## Shards, loose strips, materials (2026-11-25, afternoon)

`neo_clean.py` now also leaves out the fan of slivers where each glareshield end meets the side wall (dark shards in the
corner; the page's dark lining shows there instead) and loose strips (parts of at most 30 faces, under 12 mm wide and over
10 cm long: rods and stray lines), except strips that close a slit (seen from a seat through the strip, nothing behind for
25 cm). Seal runs shorter than 8 cm are dropped (black squares on the posts) and the seals lie 5 mm off the frame. The page
gives each surface kind its own grain and its own sheen towards the windshield light (lining stipple paint, satin panels
and console paint, matt black frames and breakers, glossy smoked visors, seat fabric, carpet, leather); `neo_look.MATID`.
Order: neo_clean.py -> bake2.py -> seals.py.

## Standard cockpit: FlightGear below, the owner's upper shell above (2026-11-25, evening)

The standard cockpit is the FlightGear structure again (`models/a320-shell.bin`; the full owner structure stays on `?test=1`).
Its weak part was everything above the windows (loose rails, dark slabs under the overhead, a hand-built lining). That part
now comes from the owner's Blender flight deck: ceiling lining with its panel joints, the header ring on the window tops,
ceiling lights, the visor knobs with their arms and stowed visors, the handle recesses. Tools in `hybrid/`:

- `export_full.py` (run with Blender's Python): the Blender model as `full.npz` (vertices, triangles, object of each triangle).
  The exported frame is mirrored left-right; `hyb.py` flips x, so the circuit-breaker wall is on the right as in the aircraft.
- `warp.py`: the two models differ by centimetres (the Blender deck is wider and shorter, its window tops lower), so the upper
  shell is carried over by a smooth map between two plan curves seen from a vertical axis between the seats: the border of
  the overhead panel and the line of the window tops (measured in both models); heights are shifted so the lining meets the
  page's overhead plane and the ring sits 15 mm into the window tops.
- `hyb.py`: which Blender parts go in, which FlightGear parts go out (header pieces, the ceiling up to the rear wall, loose bits
  that hung on the old windshield beam, the pale strips of the old breaker wall), trim panels behind the overhead's cut front
  corners, one clean band closing the wall above the side-window tops.
- `build.py`: straight cuts (faces are clipped, not dropped whole: level under the ring round the side windows, and the slanted
  wall pieces beyond the aft window), crease-split normals, light per vertex (`light.py`: daylight through the windows, the room's
  bounce where a surface is open to the room, contact shade), lining paint taken from the FlightGear window posts.
- `rc.py`: quick ray-cast preview from either seat without a browser (`rc.py out.png L|R yaw pitch fov files...`).
- `export_occ.py` (Playwright, local server): the page's other meshes (panels, backstop) as light blockers.

    FG_SHELL=<models/a320-shell.bin of commit 41aa815> NEO_NPZ=full.npz OCC=occ.npy python3 hybrid/build.py ../../models/a320-shell.bin occ.npy

The rear right circuit-breaker panels (120VU: 121VU above, 122VU below) are a picture on two flat polygons:
`cbscan.py full.npz cb_layout.json` reads the two panel outlines and every breaker (two kinds) from the Blender model,
`cbwall.py cb_layout.json ../../models/a320-cb-wall.jpg cb.json <shell> occ.npy` draws them (blue-grey plates, black breakers,
green collars on the second kind, row letters, column numbers, name plates, fasteners) and bakes the wall's light;
the polygons in `cb.json` are pasted into `a320-3d.js` (CBP).

## Reveal between the header ring and the windows (2026-11-25, late evening)

The ring's side beams are straight boxes (as in the owner's model); the page's window line bows out, so between beam and
window tops there was a gap up to 14 cm wide. Through it, and through the top of the side windows, the page's backstop
wall showed as a grey plate hanging under the ring. In the owner's model the outer shell closes that gap with a level strip.

- `hyb.py` now builds that strip (`reveal`): from 1 cm inside each beam's bottom face out to the window line, exactly at the
  level the FlightGear structure is cut off at (window tops minus 12 mm), so post tops and wall tops end in it without a joint.
  Behind the aft window it runs out to the side wall (the farthest wall within reach; the left side has a stowage recess).
  It joins the windshield's own reveal (`aeroplane shell.011`) on the corner post, where the joint is hidden.
- The window line the strip and the closing wall follow is a smoothed copy of the measured polyline (`warp.OUT_S`).
- The closing wall on the window line (`closing`) now stands from the window tops up to the page's roof backstop, painted as
  shadow. It replaces the page's backstop walls beside the side windows: a wall on the window line cannot be seen through a
  window, a wall further out can. `a320-3d.js` (A320 only): no side backstop beside the windows, the roof backstop's outboard
  part ends on the window line, a side wall only behind the rear side walls (z > 1.30).
- The level cut takes everything outboard of the ring, also the outer halves of the post tops (they showed bright above the
  window top when seen through the window).
- The beams' aft ends ran 2-6 cm short of the rear wall with a slanted end: they are run on into the wall (`ring_fit`).
- The aft windows keep the FlightGear model's own rear frames again (chamfered corners). The earlier cut-out, the flat
  panel and the frame band drawn by the page in their place are gone.

Checks without a browser (`DUMP=tag.npz` on `build.py` writes the shell with the source of every face):

    TAG=tag.npz OCC=occ.npy python3 hybrid/pano.py out.png L|R|J     # what each direction sees: structure, sky, backstop by quad
    TAG=tag.npz OCC=occ.npy python3 hybrid/holes.py L|R|J            # small patches of sky or backstop, by direction

## One panel paint (2026-12-03)

The renders gave the three panel areas different shades of the same paint (main panel and glareshield pale blue, overhead dark,
pedestal in between), while the real flight deck is one Airbus blue-grey. `regrade.py <in> <ovh|front|ped> <out>` (the 3D
textures `img/cockpits/a320-3d-*.webp`) and `regrade_sheet.py <in> <out>` (the sheets `a320-deck-1500/3000.webp`) move only the
painted surface to one target colour per area (a small lighting difference is kept); legends, lights, screens, black knobs and
white text are left alone (weight by the paint's chroma signature). Run them on the output of `compose.py`. `a320-3d.js` also
makes the structure's lining a neutral light grey and the seat fabric and carpet a dark blue-grey (material 0 and 1 colours).
`armrests.py ../../models/a320-shell.bin` then darkens the two seat armrests (they came out in the lining colour), and the
panel pictures get a mild unsharp mask (radius 1.4 px, 45 %, threshold 3) after `regrade.py` so the legends read crisply.
