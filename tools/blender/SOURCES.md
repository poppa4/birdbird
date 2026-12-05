# 3D cockpit models: build scripts and sources

Generic training cockpits drawn from scratch by script. No manufacturer drawings, images, logos, brand names or
registrations are used or shown. Shapes are approximations from the public overall dimensions below and from the
panel drawings already on the site.

## Build

```
pip install --break-system-packages bpy          # Blender 5.x as a Python module
npm i --prefix /tmp/dl/gp gltfpack@0.21          # meshopt compression (or set GLTFPACK=/path/to/gltfpack)
python3 tools/blender/textures.py /tmp/blender3d/tex 512          # tiling detail maps (fabric, leather, carpet, plastic, metal, headliner)
python3 tools/blender/c172.py  models  [--no-render]              # → models/c172-cockpit.glb + .json, /tmp/gltfshots/c172-left-seat.png
python3 tools/blender/b200.py  models  [--no-render]
python3 tools/blender/da42.py  models  [--no-render]
python3 tools/blender/check_glb.py c172 b200 da42                  # loads each .glb in models/test.html (three r128), headless
```

Environment: `COCKPIT_TEX` (texture dir, default /tmp/blender3d/tex), `COCKPIT_SHOTS` (preview dir, default
/tmp/gltfshots), `AO_SAMPLES` (AO bake samples, default 48; the DA42 in the repo was baked with 64), `AO_SIZE` (DA42 AO atlas, default 2048), `PREVIEW_SAMPLES` (Cycles preview, default 40),
`PANEL_IMG_C172|B200|DA42` (a picture of the whole panel drawing, only used to dress the preview render).

- `cocklib.py`: modelling kit (parametric sheets, rounded boxes with deformers, swept tubes, lathes, prisms),
  PBR materials, box-projected UV0 for the detail maps, shared UV1 atlas + Cycles AO bake, glTF export, gltfpack, preview.
- `parts.py`: crew seats, control wheels, rudder pedals, sub-panel planes (identical maths to cockpit3d.js `subs`).
- `c172.py`, `b200.py`, `da42.py`: one cockpit each. `textures.py`: procedural tiling maps (numpy).

## Frame and placement

Same frame as `cockpit3d.js`: metres, x right, y up, z aft (forward −z), origin on the centre line at the cabin
reference height. glTF is +Y up, so the file loads straight into that frame. The eye points, the panel plane and every
sub-panel plane are copied from `c172-3d.js`, `b200-3d.js` and `da42-3d.js` (so the live DOM panel can still be overlaid
exactly, or the `*_face` meshes can carry the panel as a texture).

## Public dimensions used

| Aircraft | Used | Source |
|---|---|---|
| C172 | cabin width 3 ft 4 in (≈1.0 m) at the front seats; wingspan 36 ft 1 in; length 27 ft 2 in | AOPA aircraft fact sheet, Cessna 172 (aopa.org/go-fly/aircraft-and-ownership/aircraft-fact-sheets/cessna-172) |
| C172 | wing section NACA 2412, dihedral ≈1.7°, strut-braced high wing, one-piece windshield, door + rear side windows | Wikipedia "Cessna 172" (general description) |
| B200 | cabin width 54 in (1.37 m), cabin height 57 in (1.45 m) (same fuselage cross-section across the 200 series) | Textron Aviation King Air 260 specifications page (beechcraft.txtav.com/king-air-260); Epic Flight Academy King Air B200 page (cabin width 54 in, span 54 ft 6 in, length 43 ft 10 in) |
| B200 | two-piece windshield with centre post, power / propeller / condition levers on the pedestal (black / blue / red knobs), wheel-shaped gear handle, fuel panel on the left sidewall console, circuit breakers on the right | Wikipedia "Beechcraft Super King Air" (general description); the site's own b200panel.js layout |
| B200 | cockpit structure — lining, A posts and centre post, windshield, triangular quarter window and D-shaped side window with their reveals, glareshield hood, panel backing, overhead box, bulkhead with doorway, floor, crew seat shape — and the airframe seen from the seat (fuselage, nacelles, exhaust stacks, propellers, spinners, wings): narrowed to the 54 in interior, panel top on the live panel | FlightGear Beechcraft Super King Air by Emmanuel Baranger (helijah), GPL (tools/blender/ref, refka.py), supplied by the site's owner |
| B200 | cockpit glazing per side (windshield, A post, triangular quarter window, vertical post, D-shaped crew side window), the windshield's lower outboard corners, the roof coming down to the windshield header, nacelle track 17 ft 2 in, propeller plane, nacelle and spinner stations, prop tip clearance; overhead light panel with the standby compass under it; flap lever knob, quadrant levers | FlightSafety Super King Air 200/B200 Pilot Training Manual: fig. 1-23 (side, top and front elevations, scaled from the 14 ft 11.5 in wheelbase and the 18 ft 5 in stabiliser), fig. 1-4, 1-8, 1-17, 1-18, 1-26 (supplied by the site's owner) |
| B200 | the painted surfaces of the airframe seen from the seat (nacelles, wings, flaps, ailerons, intakes: panel lines, de-ice boots) from the reference model's own texture (`ref/livery_albedo.jpg`) | FlightGear Beechcraft Super King Air by Emmanuel Baranger (helijah), GPL |
| B200 | cabin fittings placed on the reference lining: fresh-air eyeball outlets, map lights, overhead speaker grilles, hand microphones with coiled cords, headset jacks, seat rails, fire extinguisher, defrost outlets, windshield wipers, window seals, tinted sun visors on rails along the windshield top, piped seams, stitched pleat channels and lock stitching on the seats, rounded moulded edges on the lining, parting gaps where lining parts of different material meet, rubber gaskets round the panes; lighting baked in Cycles (sky through the windows plus a soft sun, denoised with OpenImageDenoise) | general King Air flight deck layout (FlightSafety B200 PTM fig. 1-26 for the seats); placement and sizes are approximations |
| B200 | panel hardware: every toggle (bat, nut, guards), knob, selector, encoder, push button, pull handle and breaker collar, and the bezels of the instruments, displays, lamps and annunciator housings, placed and sized from the live drawing (b200panel.js, exported to `b200_controls.json`); crew seats in light leather | the site's own b200panel.js; FlightSafety B200 PTM fig. 1-26 (seats) |
| DA42 | cabin width ≈1.20 m, cabin height ≈1.20 m, cabin length ≈2.6 m; span 14.55 m, length 9.19 m | aerocorner.com "Diamond DA42 Twin Star"; Diamond Aircraft DA42 tech specs page (diamondaircraft.com) |
| DA42 | one-piece forward-hinged canopy with a roll-over bow, centre sticks, engine-control console below the panel centre | Wikipedia "Diamond DA42" (general description); the site's own da42panel.js layout |
| DA42 | instrument panel arrangement and shape (arched grey panel in a padded black surround; what sits where), the small console under the panel (rudder trim, parking brake, cabin heat, defrost), the large console between the seats (power levers, fuel selectors behind them, elevator trim wheel, auxiliary pump switches behind the wheel), emergency gear lever left and alternate air lever right of the small console | DA 42 NG Airplane Flight Manual, section 7 (instrument panel figure 7.4 and the system descriptions), supplied by the site's owner; his own cockpit photographs |
| DA42 | sizes: the panel drawing is placed at 0.685 mm per unit (face 1.00 m wide, 0.39 m high: scaled from the 3 1/8 in backup instruments and the display units in the AFM figure); span 13.42 m, dihedral 5° (AFM 1.4); padded panel surround (`glare_lip`, drawn over the live panel), stowed three-point belts, nacelles with three-blade propellers (`prop_L`, `prop_R`: one mesh per side, so each turns about its own hub), winglets | AFM section 1.4; the rest are approximations, not manufacturer data. No maker's names or logos are drawn |

Control travels in the JSON sidecars (wheel rotation ±45°, column ±7.5–8 cm, pedals ±16°, sticks)
are generic training-device values, not certified figures; the app may tune them.

- DA42 canopy frame (hoop between windshield and top panes, centre spine) after the owner's cockpit photos and the AFM three-view (fig. 1.7).
  Wing planform, engine spacing (2.95 m), propeller diameter (1.90 m) and propeller plane measured from AFM 1.4 and fig. 1.7.
