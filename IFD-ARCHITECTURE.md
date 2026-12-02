# Integrated Flight Dynamics Lab — architecture

`flightdynamics.html` · `ifdcore.js` (simulation, no DOM) · `ifd3d.js` (three.js view) · `ifd.js` (page) · `tests/ifd.test.mjs` (372 checks).

## What it is
One A320-size aeroplane as one connected physical system. A single shared state (position, velocity, attitude quaternion, rates, mass and fuel, surfaces, engines, ice, three probe sets and air data, electrics, hydraulics, control laws, autopilot/autothrust, environment) is stepped with RK4 at 120 Hz in the browser (≈51 µs per step in Node). Nothing runs on a server; it is static files on Cloudflare Pages.

## Subsystems (ifdcore.js)
Atmosphere (ISA ± dT, QNH, through airdatacore.js) · winds, Dryden turbulence (MIL-F-8785C), stationary lee wave λ = 2πU/N · icing (Finstad et al. collection efficiency; aero penalties precomputed from section.js) · aerodynamics (wing-body + tail with downwash, Helmbold–Diederich + Prandtl–Glauert, Korn/Lock drag rise, stall curve, lateral derivatives from stab.js) · turbofans (enginecore.js, climb rating fitted to OpenAP) · mass and balance (mbcore.js) · simplified A320-type electrical and hydraulic architecture · three ADRs with voting and monitors · normal/alternate/direct laws, protections, AP (ALT, V/S, OP CLB/DES, HDG), A/THR with alpha floor and thrust lock · performance probes (trim points, stall speed, VMCA, buffet envelope, linearised modes).
A dependency graph (`IFD.NODES`, `IFD.EDGES`) carries the signal on each link; the page lights a link when it has moved from the reference state, so cause and effect is read off the model.

## Determinism and replay
Seeded random numbers; every user input goes through one function and is logged with its time. The recorder stores 20 Hz frames and a full snapshot every 5 s. Any earlier moment is rebuilt exactly (snapshot + logged inputs) and can be flown on from; tests and a browser check confirm bit-identical hashes.

## Technology evaluation
| Technology | Decision | Why |
|---|---|---|
| JSBSim | Reference only | Excellent FDM, but needs an aircraft XML we cannot source at manufacturer fidelity and a WASM build; an own JS 6-DOF core reuses NORDAP's existing models and runs at 160× real time. |
| SU2 / OpenFOAM | Not used | CFD cannot run in the browser or on Cloudflare Pages. Pressure colours use NORDAP's 2D panel method and are labelled illustrative. |
| OpenModelica | Not used | System models are simple enough to write directly; no runtime available in the browser. |
| Cantera / pyCycle | Not used | Engine cycle detail beyond teaching need; enginecore.js + OpenAP fit used. |
| WRF / ERA5 / MetPy | Not used | Scenario atmospheres are idealised; real weather is not needed for cause and effect. |
| OpenAP | Adopted as reference | Drag, climb thrust and fuel flow of the model are compared with OpenAP 2.6.2 (fixture in tests/fixtures). |
| Orekit / RTKLIB / GeographicLib | Not used | Flat, non-rotating Earth is adequate for minutes-long scenarios. |
| CalculiX | Not used | Rigid aeroplane; no structural model. |
| three.js | Adopted | Already in NORDAP (r128); procedural aircraft from physics.js geometry. |
| WASM / WebGPU / Web Worker | Not needed now | Physics costs < 1 ms per frame; WebGL suffices. |
| Reduced-order models | Adopted in effect | The ice penalty table is a precomputed ROM of section.js. |

## Validation (tests/ifd.test.mjs)
Validated: ICAO ISA table, compressible air-data relations, energy and angular-momentum conservation, step-size convergence, trim vs stab.js, phugoid vs linearised model, determinism. Approximate (compared, not certified): drag (±6 % vs OpenAP), climb thrust (RMS 3.8 %), cruise fuel flow (RMS 7.6 %), lift/stall, stability derivatives, turbulence RMS, ice accretion. Illustrative: buffet boundary, freezing/probe blockage, control laws, systems, mountain wave, bleed/intake penalties, wing pressure colours. The full register is `IFD.MODELS` and is shown in the page (Advanced).

## Validity range
0–41,000 ft, Mach 0.12–0.86, α −6° to 26°, β ±16°, 40–79 t, CG 8–46 % MAC. Outside it the page shows a warning. Not a certified simulator and not manufacturer data.

## Roadmap
1. Take-off and landing (ground model, gear forces). 2. Navigation display and FMS-style lateral modes. 3. Pressurisation and fuel system detail. 4. A worker-based fast-time mode for long sweeps. 5. More reference comparisons (published flight-test style data where licensable).
