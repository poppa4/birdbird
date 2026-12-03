import numpy as np, sys
from PIL import Image
# Airbus blue-grey: one paint for every panel; lighting difference between areas kept small
TGT={'ovh':(90,105,124),'front':(100,116,136),'ped':(95,111,131),'side':(64,75,88)}
def panel_mean(a):
    r,g,b=a[...,0],a[...,1],a[...,2]; v=a.mean(-1)
    m=(b>r+10)&(g>r)&(b>g)&(v>50)&(v<200)
    q=(a[m]//6).astype(np.int64); key=q[:,0]*10000+q[:,1]*100+q[:,2]; u,cn=np.unique(key,return_counts=True); k=u[cn.argmax()]
    return np.array([k//10000,(k//100)%100,k%100])*6+3
Q=int(__import__('os').environ.get('Q','82'))
def grade(a,src,tgt):
    a=a.astype(np.float32); r,g,b=a[...,0],a[...,1],a[...,2]; v=a.mean(-1)+1e-3
    src=np.array(src,np.float32); tgt=np.array(tgt,np.float32)
    # chroma signature of the paint (independent of shading): (b-r)/v and (g-r)/(b-r)
    c0=(src[2]-src[0])/src.mean(); k0=(src[1]-src[0])/(src[2]-src[0])
    c=(b-r)/v; kk=np.where(b-r>1,(g-r)/np.maximum(b-r,1),0)
    w=np.exp(-((c-c0)/0.13)**2)*np.exp(-((kk-k0)/0.30)**2)
    w*=np.clip((v-12)/25,0,1)*np.clip((235-v)/30,0,1)   # leave black and white alone
    w*=(b>=r)
    gain=tgt/src
    out=a*(1+w[...,None]*(gain-1))
    return np.clip(out,0,255).astype(np.uint8), w
if __name__=='__main__':
    f,key,out=sys.argv[1:4]
    im=Image.open(f); mode=im.mode; a=np.asarray(im.convert('RGBA'))
    rgb=a[...,:3]; src=panel_mean(rgb); print(f,'paint',src)
    o,w=grade(rgb,src,TGT[key]); res=np.dstack([o,a[...,3]])
    Image.fromarray(res,'RGBA').convert(mode if mode in('RGB','RGBA') else 'RGBA').save(out,'WEBP',quality=Q,method=6)
