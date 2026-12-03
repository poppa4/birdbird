import numpy as np, sys
from PIL import Image
from regrade import grade, panel_mean, TGT, Q
R={'ovh':[298.8,0,402.4,792.7],'front':[0,800.8,1000,329.3],'ped':[323.2,1138.2,353.7,540.2],'side':[24.4,1243.9,118.1,107.3],'side2':[857.5,1243.9,118.1,107.3]}
f,out=sys.argv[1:3]
im=Image.open(f).convert('RGB'); a=np.asarray(im).copy(); s=im.size[0]/1000
for k,r in R.items():
    x0,y0,x1,y1=int(r[0]*s),int(r[1]*s),int(round((r[0]+r[2])*s)),int(round((r[1]+r[3])*s)); sub=a[y0:y1,x0:x1]
    src=panel_mean(sub); key='side' if k.startswith('side') else k
    o,w=grade(sub,src,TGT[key]); a[y0:y1,x0:x1]=o; print(k,src)
Image.fromarray(a).save(out,'WEBP',quality=Q,method=6)
