# Regenerates tests/fixtures/ifd-openap-a320.json (pip install openap). Run from the repository root: python tools/ifd-openap.py
import json, openap, numpy as np
from openap import prop, Thrust, Drag, FuelFlow, aero
ac = prop.aircraft('A320')
print({k: ac[k] for k in ac if k in ('aircraft','wing','mtow','mlw','oew','mfc','vmo','mmo','ceiling','engine','fuselage','limits','cruise','drag')})
eng = prop.engine(ac['engine']['default'])
print(ac['engine'], {k: eng[k] for k in ('name','max_thrust','bpr','pr','ff_to','ff_co','ff_app','ff_idl','cruise_thrust','cruise_sfc','cruise_mach','cruise_alt') if k in eng})
d = Drag(ac='A320'); t = Thrust(ac='A320'); f = FuelFlow(ac='A320')
print('polar', d.polar if hasattr(d,'polar') else None)
out = {'source':'OpenAP 2.6.2 (Sun, Hoekstra, Ellerbroek 2020), aircraft A320, default engine '+str(ac['engine']['default']), 'drag':[], 'thrust':[], 'fuel':[]}
for mass in (56000, 64000, 72000):
    for (alt, mach) in ((35000,0.78),(31000,0.76),(37000,0.78),(25000,0.70)):
        tas = aero.mach2tas(mach, alt*aero.ft)/aero.kts
        D = float(d.clean(mass=mass, tas=tas, alt=alt, vs=0))
        out['drag'].append({'m':mass,'alt':alt,'mach':mach,'tas':round(tas,2),'D':round(D,1)})
for cas in (180, 220, 250):
    for alt in (5000, 10000):
        tas = aero.cas2tas(cas*aero.kts, alt*aero.ft)/aero.kts
        D = float(d.clean(mass=64000, tas=tas, alt=alt, vs=0))
        out['drag'].append({'m':64000,'alt':alt,'cas':cas,'tas':round(tas,2),'D':round(D,1)})
for alt in (0, 10000, 20000, 30000, 35000, 39000):
    for mach in (0.3, 0.5, 0.7, 0.78):
        tas = aero.mach2tas(mach, alt*aero.ft)/aero.kts
        if alt==0 and mach>0.5: continue
        T = float(t.climb(tas=tas, alt=alt, roc=0))
        out['thrust'].append({'alt':alt,'mach':mach,'tas':round(tas,2),'Tclimb':round(T,1)})
out['thrust_to'] = [{'tas':v,'alt':0,'T':round(float(t.takeoff(tas=v, alt=0)),1)} for v in (0,100,150)]
for mass in (56000, 64000, 72000):
    for (alt, mach) in ((35000,0.78),(31000,0.76)):
        tas = aero.mach2tas(mach, alt*aero.ft)/aero.kts
        ff = float(f.enroute(mass=mass, tas=tas, alt=alt, vs=0))
        out['fuel'].append({'m':mass,'alt':alt,'mach':mach,'ff_kgs':round(ff,4),'ff_kgh':round(ff*3600,1)})
json.dump(out, open('tests/fixtures/ifd-openap-a320.json','w'), indent=1)
print(json.dumps(out)[:3000])
