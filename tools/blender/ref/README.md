# Reference model: Beechcraft Super King Air by Emmanuel Baranger (helijah)

`kingair_helijah.npz` holds parts of the FlightGear Beechcraft Super King Air model by **Emmanuel Baranger (helijah)**,
http://helijah.free.fr — published on Sketchfab (https://sketchfab.com/3d-models/beechcraft-super-king-air-21fa704d821541c09c552ba6c33b0b0a).
The author's Read-Me states: "This files are GPL." (Blender 2.79b, The Gimp, for FlightGear).

What is kept (vertices, faces, one colour per face sampled from the model's own textures): the cockpit lining (walls, roof,
posts), window reveals, glazing, glareshield hood, panel backing, overhead box, cockpit bulkhead, floor, crew seats and the
airframe seen from the cockpit (fuselage, nacelles, exhausts, propellers, wings). `refka.py` places them in the cockpit frame
of `b200.py`; the instrument panel drawing, its switches and knobs, the levers, yokes and pedals are NORDAP's own.

Licence: GNU General Public License (as stated by the author). The cockpit model built from these parts
(`models/b200-cockpit.glb`) is therefore distributed under the GPL as well, with this attribution.
