#!/usr/bin/env python3
"""Packs tools/render-a320 and tools/render-cockpits into nordap-cockpit-render-scripts.zip in the site root.

The cockpit pictures and 3D structures made from FlightGear aircraft models are under the GNU GPL (sources.html). These
scripts are how they are made, so they are offered to everyone from the site itself; the repository is private.
Run this after changing any script in the two folders:  python3 tools/pack-render-scripts.py
tests/renderzip.test.mjs fails when the zip no longer matches the folders."""
import subprocess, zipfile, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
NOTE = """NORDAP cockpit render scripts
=============================

These are the scripts that make the cockpit pictures (img/cockpits/*-deck-*.webp) and 3D cockpit structures
(models/*-shell.bin, models/a320-panels.bin and related files) on https://nordap.eu from FlightGear aircraft models.

The FlightGear models are free software under the GNU General Public License (version 2; the ATR 72-500 is version 3).
The pictures and structures made from them are derived works under the same licences; https://nordap.eu/sources lists
each model, its authors and its licence. The models themselves are not in this archive: get them from the FlightGear
projects linked there. The README in each folder says how the scripts are run.

You may use, change and share these scripts under the GNU General Public License, version 2 or (at your option) any later
version. They come with no warranty.

Not included, and not free software: the bought 3D model that the structure of the A320 3D cockpit is built from
("Airbus A320neo cockpit" by visvakrt, CGTrader Royalty Free License). The scripts neo_*.py read that model if you have
bought it yourself.

Copyright (c) 2026 Daniel Nilsson, NORDAP.
"""
files = sorted(subprocess.check_output(['git', 'ls-files', 'tools/render-a320', 'tools/render-cockpits'], text=True).split())
out = 'nordap-cockpit-render-scripts.zip'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    def put(name, data):
        zi = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0)); zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
        z.writestr(zi, data)
    put('README.txt', NOTE.encode())
    for f in files: put(f, open(f, 'rb').read())
print(out, os.path.getsize(out), 'bytes,', len(files), 'files')
