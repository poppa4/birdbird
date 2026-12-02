/* NORDAP – ifd3d.js: the three-dimensional view of the Integrated Flight Dynamics Lab (flightdynamics.html).
   Draws what ifdcore.js computes: the aeroplane in its attitude over a moving ground, the control surfaces where the actuators put them,
   the forces as arrows to scale, the relative wind as streaks, the chordwise pressure on the wing from NORDAP's panel method (section.js),
   ice on the leading edges, and an x-ray with the tanks, the centre of gravity and the three hydraulic systems.
   The geometry is the A320-size aeroplane of the wind tunnel lab (VLab.AIRCRAFT.a320 in physics.js). Needs three.min.js r128.
   Model axes: +X forward, +Y up, +Z right; the origin is the centre of gravity. */
(function(root){
'use strict';
const D2R=Math.PI/180, KX=8;   // thrust, drag and side force are drawn eight times longer than lift and weight
const COL={body:0xDDE4EA,surf:0xAFC0CF,dark:0x27323C,eng:0xC9D2DA,lift:0x7FCBE8,weight:0xEEF3F7,thrust:0x71CC93,drag:0xEC5A47,tail:0xB9A6F0,side:0xF0B440,vel:0xF0B440,wind:0x8FD0F0,G:0x4FB37A,B:0x5AA2E6,Y:0xE4C04A,off:0x6B7783};
const CSS={lift:'#7FCBE8',weight:'#EEF3F7',thrust:'#71CC93',drag:'#EC5A47',tail:'#B9A6F0',side:'#F0B440',vel:'#F0B440'};

function create(host,opt){ const T=root.THREE; if(!T) return null; opt=opt||{};
  const AC=root.VLab&&root.VLab.AIRCRAFT.a320, G=AC.model, XREF=16.31, ZREF=-0.4, MAC=4.19, HALF=AC.b/2;
  let renderer; try{ renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'}); }catch(e){ return null; }
  renderer.setPixelRatio(Math.min(root.devicePixelRatio||1,2)); renderer.autoClear=false;
  const cv=renderer.domElement; cv.className='ifd3d'; cv.setAttribute('role','img'); host.appendChild(cv);
  const lab=document.createElement('div'); lab.className='ifd3d-lab'; lab.setAttribute('aria-hidden','true'); host.appendChild(lab);
  const P=(xn,y,zu)=>new T.Vector3(-(xn-XREF),zu-ZREF,y);

  /* ---------- background: sky dome and a ground that slides under the aeroplane ---------- */
  const bg=new T.Scene(), bgCam=new T.PerspectiveCamera(38,1,10,9e5);
  const skyGeo=new T.SphereGeometry(8e5,32,16), skyCol=new Float32Array(skyGeo.attributes.position.count*3); skyGeo.setAttribute('color',new T.BufferAttribute(skyCol,3));
  const sky=new T.Mesh(skyGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false,fog:false})); bg.add(sky);
  const gt=document.createElement('canvas'); gt.width=gt.height=512; { const g=gt.getContext('2d'); g.fillStyle='#55665B'; g.fillRect(0,0,512,512); let s=7;
    const rnd=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
    for(let i=0;i<260;i++){ const x=rnd()*512, y=rnd()*512, w=20+rnd()*90, h=14+rnd()*70, c=['#4D5E55','#5E6F60','#657562','#4A5A58','#6C7867','#566B5A'][Math.floor(rnd()*6)]; g.fillStyle=c; g.globalAlpha=0.55; g.fillRect(x,y,w,h); g.fillRect(x-512,y,w,h); g.fillRect(x,y-512,w,h); }
    g.globalAlpha=0.5; g.strokeStyle='#8E9C92'; g.lineWidth=1; for(let i=0;i<=8;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,512); g.moveTo(0,i*64); g.lineTo(512,i*64); g.stroke(); } g.globalAlpha=1; }
  const gtex=new T.CanvasTexture(gt); gtex.wrapS=gtex.wrapT=T.RepeatWrapping; gtex.repeat.set(60,60); gtex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const ground=new T.Mesh(new T.PlaneGeometry(9.6e5,9.6e5),new T.MeshBasicMaterial({map:gtex})); ground.rotation.x=-Math.PI/2; bg.add(ground);   // one texture tile = 16 km, the grid lines 2 km apart
  bg.fog=new T.Fog(0xAFC3D4,2e4,2.4e5);

  /* ---------- the aeroplane ---------- */
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(38,1,0.5,4000);
  scene.add(new T.HemisphereLight(0xDCEBFA,0x4B5560,0.85)); const sun=new T.DirectionalLight(0xFFF6E8,0.95); sun.position.set(30,60,25); scene.add(sun); const fill=new T.DirectionalLight(0xBFD4E8,0.25); fill.position.set(-20,10,-40); scene.add(fill);
  const world=new T.Group(); scene.add(world);          // world axes: X north, Y up, Z east, turned so that the camera follows the heading
  const ac=new T.Group(); world.add(ac);                 // attitude
  const mdl=new T.Group(); ac.add(mdl);                  // shifted so that the origin is the actual CG
  const mBody=new T.MeshStandardMaterial({color:COL.body,roughness:0.62,metalness:0.08,vertexColors:true,side:T.DoubleSide});
  const mWing=new T.MeshStandardMaterial({color:0xFFFFFF,roughness:0.6,metalness:0.08,vertexColors:true,side:T.DoubleSide});
  const mSurf=new T.MeshStandardMaterial({color:COL.surf,roughness:0.6,metalness:0.08,side:T.DoubleSide});
  const mEng=new T.MeshStandardMaterial({color:COL.eng,roughness:0.5,metalness:0.2,side:T.DoubleSide}), mDark=new T.MeshStandardMaterial({color:COL.dark,roughness:0.8,metalness:0.1,side:T.DoubleSide});
  const mSpl=new T.MeshStandardMaterial({color:0x93A5B5,roughness:0.6,metalness:0.1,side:T.DoubleSide});
  const mIce=new T.MeshStandardMaterial({color:0xEAFBFF,roughness:0.95,metalness:0,transparent:true,opacity:0,emissive:0x4FC3F0,emissiveIntensity:0.55});   // a cold tint, so that ice reads against a pale wing
  const mIce2=mIce.clone(); const solid=[mBody,mWing,mSurf,mEng,mSpl];

  /* fuselage: stations [x from the nose, half width, top z, bottom z], elliptical sections */
  { const st=G.st, n=28, pos=[], col=[], idx=[];
    st.forEach((s,i)=>{ const zc=(s[2]+s[3])/2, h=(s[2]-s[3])/2; for(let k=0;k<n;k++){ const a=k/n*2*Math.PI, y=s[1]*Math.cos(a), z=zc+h*Math.sin(a), p=P(s[0],y,z); pos.push(p.x,p.y,p.z);
      const glass=s[0]>=G.cockpit.x0-0.2&&s[0]<=G.cockpit.x1+0.1&&Math.sin(a)>0.42&&Math.sin(a)<0.9; col.push(...(glass?[0.16,0.2,0.25]:[1,1,1])); } });
    for(let i=0;i<st.length-1;i++) for(let k=0;k<n;k++){ const a=i*n+k, b=i*n+(k+1)%n, c=a+n, d=b+n; idx.push(a,c,b,b,c,d); }
    const nose=pos.length/3; { const p=P(st[0][0]-0.05,0,(st[0][2]+st[0][3])/2); pos.push(p.x,p.y,p.z); col.push(1,1,1); for(let k=0;k<n;k++) idx.push(nose,k,(k+1)%n); }
    const tail=pos.length/3; { const s=st[st.length-1], p=P(s[0]+0.25,0,(s[2]+s[3])/2); pos.push(p.x,p.y,p.z); col.push(1,1,1); const o=(st.length-1)*n; for(let k=0;k<n;k++) idx.push(tail,o+(k+1)%n,o+k); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); mdl.add(new T.Mesh(g,mBody)); }

  /* lifting surfaces: a loft between two stations over a chord range; sec(eta) gives {le: Vector3 leading edge, c: chord, t: thickness ratio, up: unit normal} */
  const yt=(x,t)=>5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x*x*x-0.1015*x*x*x*x), yc=x=>0.02*(x<0.4?(0.8*x-x*x)/0.16:(0.2+0.8*x-x*x)/0.36);
  function loft(sec,e0,e1,f0,f1,o){ o=o||{}; const nc=o.nc||10, ns=o.ns||2, pos=[], idx=[], uv=[], fs=[]; for(let i=0;i<=nc;i++){ const u=i/nc; fs.push(f0+(f1-f0)*(o.lin?u:0.5-0.5*Math.cos(Math.PI*u))); }
    const W=nc+1;
    for(let j=0;j<=ns;j++){ const s=sec(e0+(e1-e0)*j/ns); for(const sg of [1,-1]) for(const f of fs){ const z=s.c*((o.camber===false?0:yc(f))+sg*yt(f,s.t)), p=s.le.clone().addScaledVector(s.ch,f*s.c).addScaledVector(s.up,z); pos.push(p.x,p.y,p.z); uv.push(f,sg>0?1:0); } }
    const at=(j,sg,i)=>j*2*W+(sg>0?0:W)+i;
    for(let j=0;j<ns;j++) for(let i=0;i<nc;i++){ idx.push(at(j,1,i),at(j+1,1,i),at(j,1,i+1),at(j,1,i+1),at(j+1,1,i),at(j+1,1,i+1)); idx.push(at(j,-1,i),at(j,-1,i+1),at(j+1,-1,i),at(j,-1,i+1),at(j+1,-1,i+1),at(j+1,-1,i)); }
    for(let j=0;j<ns;j++) for(const i of [0,nc]){ const a=at(j,1,i), b=at(j+1,1,i), c=at(j,-1,i), d=at(j+1,-1,i); if(i===0) idx.push(a,c,b,b,c,d); else idx.push(a,b,c,b,d,c); }      // front and rear faces
    for(const j of [0,ns]) for(let i=0;i<nc;i++){ const a=at(j,1,i), b=at(j,1,i+1), c=at(j,-1,i), d=at(j,-1,i+1); if(j===0) idx.push(a,b,c,b,d,c); else idx.push(a,c,b,b,c,d); }   // end ribs
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  /* a movable surface: the same loft, hung on its hinge line so that a positive angle puts the trailing edge down (or to the right for the rudder) */
  function hinged(sec,e0,e1,f0,f1,mat,o){ o=o||{}; const g=loft(sec,e0,e1,f0,f1,Object.assign({nc:5,ns:1},o)), s0=sec(e0), s1=sec(e1), hf=o.hf==null?f0:o.hf;
    const mid=(s,f)=>s.le.clone().addScaledVector(s.ch,f*s.c).addScaledVector(s.up,s.c*((o.camber===false?0:yc(f))+(o.top?yt(f,s.t):0)));
    let A=mid(s0,hf), B=mid(s1,hf); if(o.axisUp?B.y<A.y:B.z<A.z){ const t=A; A=B; B=t; }
    const grp=new T.Group(), piv=new T.Group(), dir=B.clone().sub(A).normalize(), q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),dir), qi=q.clone().invert();
    const p=g.attributes.position, v=new T.Vector3(); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).sub(A).applyQuaternion(qi); p.setXYZ(i,v.x,v.y,v.z); } g.computeVertexNormals();
    grp.position.copy(A); grp.quaternion.copy(q); grp.add(piv); piv.add(new T.Mesh(g,mat)); grp.userData={piv,dir,A,B}; return grp; }

  const tanS=Math.tan(AC.sweep*D2R), tanD=Math.tan(AC.dih*D2R), YK=AC.yk*HALF;
  const chord=y=>y<=YK?AC.cr+(AC.ck-AC.cr)*y/YK:AC.ck+(AC.ct-AC.ck)*(y-YK)/(HALF-YK);
  const wingSec=sy=>y=>({le:P(G.xle+tanS*y,sy*y,G.zw+tanD*y),c:chord(y),t:0.15-0.045*y/HALF,ch:new T.Vector3(-1,0,0),up:new T.Vector3(0,1,0)});
  const ht=G.ht, htS=Math.tan(ht.sweep*D2R), htD=Math.tan(ht.dih*D2R), htH=ht.span/2;
  const htSec=sy=>y=>({le:P(ht.x+htS*y,sy*y,ht.z+htD*y),c:ht.c0+(ht.c1-ht.c0)*y/htH,t:ht.t,ch:new T.Vector3(-1,0,0),up:new T.Vector3(0,1,0)});
  const vt=G.vt, vtS=Math.tan(vt.sweep*D2R), vtSec=z=>({le:P(vt.x+vtS*z,0,vt.z+z),c:vt.c0+(vt.c1-vt.c0)*z/vt.h,t:vt.t,ch:new T.Vector3(-1,0,0),up:new T.Vector3(0,0,1)});

  const mov={ail:[],flap:[],slat:[],spl:[],elev:[],rud:null,ths:null}, wingMesh=[], iceMesh=[];
  for(const sy of [-1,1]){ const sec=wingSec(sy), k=sy>0?1:0;
    /* fixed wing: full chord at the root and tip, between the slat and the flap or aileron elsewhere */
    for(const [a,b,f0,f1] of [[0,2.05,0,1],[2.05,YK,0.13,0.74],[YK,13.4,0.13,0.74],[13.4,16.9,0.13,0.74],[16.9,HALF,0,1]]){ const g=loft(sec,a,b,f0,f1,{nc:f0?10:14,ns:3}); const m=new T.Mesh(g,mWing); mdl.add(m); wingMesh.push({m,f0,f1}); }
    for(const [a,b] of [[2.05,YK],[YK,13.4],[13.4,16.9]]){ const s=hinged(sec,a,b,0,0.13,mSurf,{nc:6,hf:0.13}); mdl.add(s); mov.slat.push(s); wingMesh.push({m:s.userData.piv.children[0],f0:0,f1:0.13,surf:1}); }
    for(const [a,b] of [[2.05,YK],[YK,13.4]]){ const s=hinged(sec,a,b,0.74,1,mSurf); mdl.add(s); mov.flap.push(s); }
    { const s=hinged(sec,13.4,16.9,0.74,1,mSurf); s.userData.side=sy; mdl.add(s); mov.ail.push(s); }
    for(let i=0;i<5;i++){ const a=i<1?4.4:YK+0.15+(i-1)*1.72, b=i<1?YK-0.15:a+1.6; const s=hinged(sec,a,b,0.60,0.735,mSpl,{nc:2,top:true,camber:true,thin:true}); s.userData.side=sy; s.userData.n=i;
      /* a spoiler is a thin plate on the upper skin: flatten it onto its hinge plane and lift it clear of the wing */
      const p=s.userData.piv.children[0].geometry.attributes.position; for(let j=0;j<p.count;j++) p.setY(j,0.035+Math.max(-0.02,Math.min(0.02,p.getY(j)*0.08))); s.userData.piv.children[0].geometry.computeVertexNormals(); mdl.add(s); mov.spl.push(s); }
    /* sharklet */
    { const w=G.winglet, tip=sec(HALF), base=tip.le.clone().addScaledVector(tip.ch,0.25*tip.c), cant=w.cant*D2R, up=new T.Vector3(0,Math.sin(cant),sy*Math.cos(cant)), sw=Math.tan(w.sweep*D2R);
      const ws=z=>({le:base.clone().addScaledVector(up,z).add(new T.Vector3(-sw*z,0,0)),c:tip.c*0.75*(1-(1-w.tc)*z/w.h),t:0.09,ch:new T.Vector3(-1,0,0),up:new T.Vector3(0,-sy*Math.cos(cant),Math.sin(cant))}); mdl.add(new T.Mesh(loft(ws,0,w.h,0,1,{nc:6,ns:2,camber:false}),mSurf)); }
    /* ice on the leading edge: a shell just ahead of the slat, scaled up as it grows */
    { const g=loft(sec,2.05,HALF-0.4,0,0.05,{nc:5,ns:6}); const m=new T.Mesh(g,mIce); mdl.add(m); iceMesh.push({m,wing:true,base:new T.Vector3()}); }
    /* engine: nacelle, intake ring, fan, pylon */
    { const n=G.nac[0], s=sec(n.y), c=P(G.xle+tanS*n.y+n.x0+n.L/2,sy*n.y,G.zw+tanD*n.y+n.dz), pr=[[n.r*0.78,n.L/2],[n.r*0.9,n.L/2-0.12],[n.r*0.97,n.L/2-0.5],[n.r,n.L/2-1.5],[n.r*0.96,0],[n.r*0.82,-n.L/2+0.9],[n.r*0.62,-n.L/2]].map(a=>new T.Vector2(a[0],a[1]));
      const eg=new T.Group(); eg.position.copy(c); eg.rotation.z=-Math.PI/2; const nac=new T.Mesh(new T.LatheGeometry(pr,28),mEng); eg.add(nac);
      const lip=new T.Mesh(new T.TorusGeometry(n.r*0.84,0.06,8,28),mDark); lip.rotation.x=Math.PI/2; lip.position.y=n.L/2-0.02; eg.add(lip);
      const fan=new T.Group(); fan.position.y=n.L/2-0.55; const hub=new T.Mesh(new T.ConeGeometry(0.3,0.6,14),new T.MeshStandardMaterial({color:0x8E99A4,roughness:0.5})); hub.position.y=0.15; fan.add(hub);
      const disc=new T.Mesh(new T.CircleGeometry(n.r*0.8,28),mDark); disc.rotation.x=-Math.PI/2; fan.add(disc);
      for(let i=0;i<18;i++){ const bl=new T.Mesh(new T.BoxGeometry(0.035,0.02,n.r*0.74),new T.MeshStandardMaterial({color:0x9AA6B2,roughness:0.5})); bl.position.set(Math.cos(i/18*2*Math.PI)*n.r*0.4,0.03,Math.sin(i/18*2*Math.PI)*n.r*0.4); bl.rotation.y=-i/18*2*Math.PI; fan.add(bl); } eg.add(fan);
      const plume=new T.Mesh(new T.CylinderGeometry(n.r*0.5,n.r*0.2,5,16,1,true),new T.MeshBasicMaterial({color:0xFFE3B8,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})); plume.position.y=-n.L/2-2.5; eg.add(plume);
      mdl.add(eg); (mov.eng=mov.eng||[])[k]={grp:eg,fan,plume,c};
      const py=new T.Mesh(new T.BoxGeometry(2.6,Math.abs(n.dz)-n.r+0.5,0.28),mEng); py.position.set(c.x+0.3,c.y+n.r+(Math.abs(n.dz)-n.r)/2-0.2,c.z); mdl.add(py); }
    /* tailplane halves go into the stabiliser group below */
  }
  { const grp=new T.Group(), piv=P(ht.x+0.6*ht.c0,0,ht.z); grp.position.copy(piv); mdl.add(grp); mov.ths=grp;
    for(const sy of [-1,1]){ const sec=htSec(sy), fx=loft(sec,0,htH,0,0.68,{nc:8,ns:2,camber:false}); const m=new T.Mesh(fx,mWing); m.position.copy(piv).negate(); grp.add(m); wingMesh.push({m,f0:0,f1:0.68,tail:1});
      const e=hinged(sec,0.7,htH-0.25,0.68,1,mSurf,{camber:false}); e.position.sub(piv); grp.add(e); mov.elev.push(e);
      const ig=loft(sec,0.9,htH-0.2,0,0.06,{nc:4,ns:3,camber:false}), im=new T.Mesh(ig,mIce2); im.position.copy(piv).negate(); grp.add(im); iceMesh.push({m:im,wing:false,base:piv.clone().negate()}); } }
  { mdl.add(new T.Mesh(loft(vtSec,0,vt.h,0,0.68,{nc:8,ns:2,camber:false}),mBody)); const r=hinged(vtSec,0.25,vt.h-0.2,0.68,1,mSurf,{camber:false,axisUp:true}); mdl.add(r); mov.rud=r;
    const g0=mdl.children[mdl.children.length-2].geometry, n=g0.attributes.position.count, c=new Float32Array(n*3).fill(1); g0.setAttribute('color',new T.BufferAttribute(c,3)); }
  /* landing gear: three legs that swing down */
  const gear=[]; for(const [x,y,len] of [[5.1,0,2.2],[17.7,3.8,2.6],[17.7,-3.8,2.6]]){ const g=new T.Group(); g.position.copy(P(x,y,-1.75)); const leg=new T.Mesh(new T.CylinderGeometry(0.11,0.11,len,10),mEng); leg.position.y=-len/2; g.add(leg);
    for(const dz of [-0.32,0.32]){ const w=new T.Mesh(new T.CylinderGeometry(0.55,0.55,0.3,18),mDark); w.rotation.x=Math.PI/2; w.position.set(0,-len,dz); g.add(w); } mdl.add(g); gear.push(g); }

  /* ---------- x-ray: tanks, CG, neutral point, the three hydraulic systems ---------- */
  const xr=new T.Group(); xr.visible=false; mdl.add(xr);
  const tank={}, mFuel=new T.MeshBasicMaterial({color:0xE0A93A,transparent:true,opacity:0.75,depthTest:false}), mTank=new T.LineBasicMaterial({color:0xE0A93A,transparent:true,opacity:0.7,depthTest:false});
  for(const [k,a,b] of [['L',2.2,11.5],['R',2.2,11.5],['C',-1.9,1.9]]){ const sy=k==='L'?-1:1, g=new T.Group();
    if(k==='C'){ const c=P(G.xle+2.6,0,G.zw+0.1); g.position.copy(c); const box=new T.BoxGeometry(3.4,0.7,3.8); g.add(new T.LineSegments(new T.EdgesGeometry(box),mTank)); const f=new T.Mesh(box,mFuel); g.add(f); g.userData.f=f; }
    else { const sec=wingSec(sy), s0=sec(a), s1=sec(b), pA=s0.le.clone().addScaledVector(s0.ch,0.42*s0.c), pB=s1.le.clone().addScaledVector(s1.ch,0.42*s1.c), len=pA.distanceTo(pB); g.position.copy(pA.clone().add(pB).multiplyScalar(0.5));
      g.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),pB.clone().sub(pA).normalize()); const box=new T.BoxGeometry(1.9,0.34,len); g.add(new T.LineSegments(new T.EdgesGeometry(box),mTank)); const f=new T.Mesh(box,mFuel); g.add(f); g.userData.f=f; g.userData.len=len; }
    g.renderOrder=5; xr.add(g); tank[k]=g; }
  const cgBall=new T.Mesh(new T.SphereGeometry(0.42,20,14),new T.MeshBasicMaterial({color:0xF0B440,depthTest:false})); cgBall.renderOrder=6; xr.add(cgBall);
  const npBall=new T.Mesh(new T.SphereGeometry(0.3,16,12),new T.MeshBasicMaterial({color:0x7FCBE8,depthTest:false})); npBall.renderOrder=6; xr.add(npBall);
  const hyd={}; { const mk=(k,pts)=>{ const g=new T.BufferGeometry().setFromPoints(pts), l=new T.Line(g,new T.LineBasicMaterial({color:COL[k],depthTest:false,transparent:true,opacity:0.95})); l.renderOrder=6; xr.add(l); hyd[k]=l; };
    const w=(sy,y,f)=>{ const s=wingSec(sy)(y); return s.le.clone().addScaledVector(s.ch,f*s.c).add(new T.Vector3(0,0.05,0)); }, tl=(sy,y,f)=>{ const s=htSec(sy)(y); return s.le.clone().addScaledVector(s.ch,f*s.c); };
    mk('G',[w(-1,15,0.7),w(-1,5.75,0.55),P(16.5,-0.5,-1.5),P(30,-0.4,-0.6),tl(-1,3,0.62),P(32.5,-0.2,0.5),P(34.2,0,3.2)]);
    mk('Y',[w(1,9,0.7),w(1,5.75,0.55),P(16.5,0.5,-1.5),P(30,0.4,-0.6),tl(1,3,0.62),P(32.5,0.2,0.5),P(34.5,0,3.4)]);
    mk('B',[w(-1,15.3,0.68),w(-1,3,0.5),P(15.2,0,-1.2),w(1,3,0.5),w(1,15.3,0.68)]); const bt=new T.Line(new T.BufferGeometry().setFromPoints([P(15.2,0,-1.2),P(29.5,0,-0.4),tl(-1,2,0.62),tl(1,2,0.62),P(34.4,0,3.0)]),hyd.B.material); bt.renderOrder=6; xr.add(bt); }

  /* ---------- arrows, flight path, relative wind, streaks ---------- */
  function arrow(color){ const g=new T.Group(), m=new T.MeshBasicMaterial({color,depthTest:false,transparent:true,opacity:0.96}), sh=new T.Mesh(new T.CylinderGeometry(0.11,0.11,1,10),m), hd=new T.Mesh(new T.ConeGeometry(0.34,0.95,14),m); sh.renderOrder=hd.renderOrder=8; g.add(sh,hd); g.userData={sh,hd};
    g.set=(from,vec)=>{ const L=vec.length(); if(L<0.25){ g.visible=false; return; } g.visible=true; g.position.copy(from); g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec.clone().normalize()); const s=Math.max(0.01,L-0.95); sh.scale.y=s; sh.position.y=s/2; hd.position.y=s+0.475; }; world.add(g); return g; }
  const ar={lift:arrow(COL.lift),tail:arrow(COL.tail),weight:arrow(COL.weight),drag:arrow(COL.drag),t1:arrow(COL.thrust),t2:arrow(COL.thrust),side:arrow(COL.side)};
  const velLine=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(1,0,0)]),new T.LineDashedMaterial({color:COL.vel,dashSize:1.2,gapSize:0.8,depthTest:false})); velLine.renderOrder=7; world.add(velLine);
  const axLine=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(1,0,0)]),new T.LineBasicMaterial({color:0xDDE4EA,transparent:true,opacity:0.55,depthTest:false})); axLine.renderOrder=7; world.add(axLine);
  const NS=opt.streaks||240, sPos=new Float32Array(NS*6), sCol=new Float32Array(NS*6), sP=[]; for(let i=0;i<NS;i++) sP.push({x:0,y:0,z:0,born:false});
  const sGeo=new T.BufferGeometry(); sGeo.setAttribute('position',new T.BufferAttribute(sPos,3)); sGeo.setAttribute('color',new T.BufferAttribute(sCol,3));
  const streaks=new T.LineSegments(sGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.75,depthWrite:false})); streaks.frustumCulled=false; world.add(streaks);
  const trailN=400, trPos=new Float32Array(trailN*3), trGeo=new T.BufferGeometry(); trGeo.setAttribute('position',new T.BufferAttribute(trPos,3)); const trail=new T.Line(trGeo,new T.LineBasicMaterial({color:COL.vel,transparent:true,opacity:0.55,depthWrite:false})); trail.frustumCulled=false; world.add(trail); let trK=0, trLast=null; const trPts=[];

  /* labels drawn as HTML over the canvas */
  const tags={}; function tag(k,color){ const d=document.createElement('span'); d.className='t t-'+k; d.style.color=color; lab.appendChild(d); tags[k]=d; return d; }
  for(const k of ['lift','tail','weight','drag','t1','t2','side','vel','cg','np']) tag(k,CSS[k==='t1'||k==='t2'?'thrust':k]||(k==='cg'?'#F0B440':'#7FCBE8'));
  const v3=new T.Vector3(); function place(k,p,text){ const d=tags[k]; if(!p||!text){ d.style.display='none'; return; } v3.copy(p).project(cam); if(v3.z>1||Math.abs(v3.x)>1.05||Math.abs(v3.y)>1.05){ d.style.display='none'; return; }
    d.style.display=''; d.textContent=text; d.style.transform=`translate(${((v3.x+1)/2*W).toFixed(1)}px,${((1-v3.y)/2*H).toFixed(1)}px)`; }

  /* ---------- camera ---------- */
  const C={az:-128*D2R,el:14*D2R,dist:62,tx:0,ty:0}; let W=10, H=10, drag=null, pinch=0, dirty=true;
  const PRE={chase:[-128,14,62],side:[-90,3,58],rear:[180,10,60],front:[0,6,60],top:[-90,82,70],wing:[-62,18,34]};
  function setCam(k){ const p=PRE[k]||PRE.chase; C.az=p[0]*D2R; C.el=p[1]*D2R; C.dist=p[2]; dirty=true; }
  cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture(e.pointerId); drag={x:e.clientX,y:e.clientY,id:e.pointerId}; });
  cv.addEventListener('pointermove',e=>{ if(!drag||drag.id!==e.pointerId||pinch) return; C.az-=(e.clientX-drag.x)*0.008; C.el=Math.max(-1.2,Math.min(1.45,C.el+(e.clientY-drag.y)*0.006)); drag.x=e.clientX; drag.y=e.clientY; dirty=true; });
  const end=e=>{ if(drag&&drag.id===e.pointerId) drag=null; }; cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',e=>{ if(!e.ctrlKey&&!e.shiftKey&&Math.abs(e.deltaY)<Math.abs(e.deltaX)) return; e.preventDefault(); C.dist=Math.max(18,Math.min(160,C.dist*Math.exp(e.deltaY*0.0012))); dirty=true; },{passive:false});
  cv.addEventListener('touchstart',e=>{ if(e.touches.length===2){ pinch=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); } },{passive:true});
  cv.addEventListener('touchmove',e=>{ if(e.touches.length===2&&pinch){ const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); C.dist=Math.max(18,Math.min(160,C.dist*pinch/d)); pinch=d; dirty=true; } },{passive:true});
  cv.addEventListener('touchend',e=>{ if(e.touches.length<2) pinch=0; },{passive:true});
  function resize(){ const r=host.getBoundingClientRect(); W=Math.max(50,Math.round(r.width)); H=Math.max(50,Math.round(r.height)); renderer.setSize(W,H,false); cam.aspect=bgCam.aspect=W/H; cam.updateProjectionMatrix(); bgCam.updateProjectionMatrix(); dirty=true; }

  /* ---------- pressure colours ---------- */
  const cmap=cp=>{ const t=Math.max(-1,Math.min(1,-cp/1.6)); return t>=0?[1-0.72*t,1-0.42*t,1-0.05*t]:[1+0.0*t,1+0.55*t,1+0.62*t]; };   // suction blue, zero white, pressure red
  const WB=[0.84,0.872,0.9];   // the bare wing is a shade darker than white, so that ice shows against it
  function paintCp(cpf){ for(const w of wingMesh){ const g=w.m.geometry, uv=g.attributes.uv, n=uv.count; let c=g.attributes.color; if(!c){ c=new T.BufferAttribute(new Float32Array(n*3).fill(1),3); g.setAttribute('color',c); }
      for(let i=0;i<n;i++){ let r=WB; if(cpf&&!w.tail){ r=cmap(cpf(uv.getX(i),uv.getY(i)>0.5)); } c.setXYZ(i,r[0],r[1],r[2]); } c.needsUpdate=true; }
    for(const s of [...mov.flap,...mov.ail]){ const m=s.userData.piv.children[0], g=m.geometry, uv=g.attributes.uv; if(!m.userData.own){ m.material=new T.MeshStandardMaterial({color:0xFFFFFF,roughness:0.6,metalness:0.08,vertexColors:true,side:T.DoubleSide}); m.userData.own=1; solid.push(m.material); g.setAttribute('color',new T.BufferAttribute(new Float32Array(uv.count*3).fill(1),3)); }
      const c=g.attributes.color, base=[0.686,0.753,0.812]; for(let i=0;i<uv.count;i++){ const r=cpf?cmap(cpf(uv.getX(i),uv.getY(i)>0.5)):base; c.setXYZ(i,r[0],r[1],r[2]); } c.needsUpdate=true; } }
  paintCp(null); let cpOn=false;

  /* ---------- per-frame update ---------- */
  const qA=new T.Quaternion(), vA=new T.Vector3(), vB=new T.Vector3(), up=new T.Vector3(0,1,0), b2w=v=>v.applyQuaternion(qA);
  let xray=false, fanA=0;
  function update(v,L,dt){ L=L||{}; dt=dt||0;
    /* attitude: body → north-east-down quaternion [w,x,y,z] mapped to (x fwd, y up, z right); the world group turns with the heading so the camera follows */
    qA.set(v.q[1],-v.q[3],v.q[2],v.q[0]); ac.quaternion.copy(qA); world.rotation.y=v.hdg*D2R;
    mdl.position.set((v.cg/100-0.25)*MAC,0,0);
    /* surfaces */
    const S=v.surf, da=S.ail*D2R; mov.ail.forEach(a=>{ a.userData.piv.rotation.x=(a.userData.side>0?-1:1)*da; });
    mov.elev.forEach(e=>{ e.userData.piv.rotation.x=S.elev*D2R; }); mov.ths.rotation.z=S.it*D2R; mov.rud.userData.piv.rotation.x=S.rud*D2R;
    const fl=S.flap*D2R; mov.flap.forEach(f=>{ f.userData.piv.rotation.x=fl; f.userData.piv.position.set(0,-0.012*S.flap,0); f.position.copy(f.userData.A).add(new T.Vector3(-0.022*S.flap,0,0)); });
    mov.slat.forEach(s=>{ s.userData.piv.rotation.x=-S.slat*0.5*D2R; s.position.copy(s.userData.A).add(new T.Vector3(0.014*S.slat,-0.012*S.slat,0)); });
    mov.spl.forEach(s=>{ const side=s.userData.side, n=s.userData.n, roll=Math.max(0,side*S.rsp)*(n>=1?1:0), brake=S.sb*(n>=1&&n<=3?1:0); s.userData.piv.rotation.x=-Math.max(roll*35,brake*40)*D2R; });
    gear.forEach((g,i)=>{ g.visible=S.gear>0.02; g.rotation.z=(i===0?1:0)*(1-S.gear)*1.5; g.rotation.x=(i===1?-1:i===2?1:0)*(1-S.gear)*1.45; });
    /* engines */
    fanA+=dt; (mov.eng||[]).forEach((e,i)=>{ e.fan.rotation.y+=dt*(v.n1[i]||0)*0.35; e.plume.material.opacity=v.run[i]?0.03+0.10*Math.max(0,(v.n1[i]-25)/75):0; e.grp.children[1].material=v.run[i]?mDark:mFail; });
    /* ice */
    for(const m of iceMesh){ const mm=m.wing?v.ice.wing:v.ice.tail; m.m.visible=mm>0.05; if(m.m.visible){ m.m.material.opacity=Math.min(0.97,0.3+mm/6); const d=0.02+0.011*Math.min(mm,28); m.m.position.copy(m.base); m.m.position.x+=d+(m.wing?0.014*S.slat:0); if(m.wing) m.m.position.y-=0.012*S.slat; } }
    /* x-ray */
    if(!!L.xray!==xray){ xray=!!L.xray; for(const m of solid){ m.transparent=xray; m.opacity=xray?0.2:1; m.depthWrite=!xray; m.needsUpdate=true; } mDark.transparent=xray; mDark.opacity=xray?0.35:1; mDark.needsUpdate=true; xr.visible=xray; }
    if(xray){ const f=v.fuel, cap=v.cap; for(const k of ['L','R','C']){ const g=tank[k], fr=Math.max(0.001,Math.min(1,f[k]/(k==='C'?cap.C:cap.W))); g.userData.f.scale.set(1,fr,1); g.userData.f.position.y=-(1-fr)*(k==='C'?0.35:0.17); g.userData.f.visible=fr>0.004; }
      cgBall.position.set(-(v.cg/100-0.25)*MAC,0,0); npBall.position.set(-(v.hn/100-0.25)*MAC,0,0); for(const k of ['G','B','Y']){ hyd[k].material.color.setHex(v.hyd[k]?COL[k]:COL.off); hyd[k].material.opacity=v.hyd[k]?0.95:0.45; } }
    /* pressure */
    if(!!L.cp!==cpOn||(L.cp&&v.cp&&v.cp!==update.lastCp)){ cpOn=!!L.cp; update.lastCp=v.cp; paintCp(cpOn?v.cp:null); }
    /* forces: 1 g of weight is drawn 9 m long */
    const k=9/Math.max(1,v.W), kx=k*KX, ca=Math.cos(v.alpha), sa=Math.sin(v.alpha), cb=Math.cos(v.beta), sb=Math.sin(v.beta);
    const vh=b2w(vA.set(ca*cb,-sa*cb,sb).clone()), lh=b2w(vB.set(sa,ca,0).clone()), fw=b2w(new T.Vector3(1,0,0)), rt=b2w(new T.Vector3(0,0,1));
    const cgW=new T.Vector3(0,0,0), xw=(v.cg/100-0.11)*MAC, wingP=b2w(new T.Vector3(xw,0.3,0)), tailP=b2w(new T.Vector3(xw-16.5,1.2,0));
    const show=!!L.forces; for(const a in ar) ar[a].visible=false;
    if(show){ ar.lift.set(wingP,lh.clone().multiplyScalar((v.L-v.Lt)*k)); ar.tail.set(tailP,lh.clone().multiplyScalar(v.Lt*k)); ar.weight.set(cgW,new T.Vector3(0,-v.W*k,0).applyAxisAngle(up,-world.rotation.y));
      ar.drag.set(b2w(new T.Vector3(-19,1.2,0)),vh.clone().multiplyScalar(-v.D*kx)); (mov.eng||[]).forEach((e,i)=>{ const t=i?v.T2:v.T1, p=b2w(e.c.clone().add(mdl.position).add(new T.Vector3(t>=0?2.4:-2.4,0,0))); ar['t'+(i+1)].set(p,fw.clone().multiplyScalar(t*kx)); });
      ar.side.set(b2w(new T.Vector3(-17,6.5,0)),rt.clone().multiplyScalar(v.Y*kx)); }
    const kn=x=>(Math.abs(x)/1000).toFixed(Math.abs(x)<9500?1:0)+' kN';
    place('lift',show&&ar.lift.visible?tipOf(ar.lift):null,(L.names?L.names.lift+' ':'')+kn(v.L-v.Lt)); place('tail',show&&ar.tail.visible?tipOf(ar.tail):null,(L.names?L.names.tail+' ':'')+(v.Lt<0?'−':'')+kn(v.Lt));
    place('weight',show?tipOf(ar.weight):null,(L.names?L.names.weight+' ':'')+kn(v.W)); place('drag',show&&ar.drag.visible?tipOf(ar.drag):null,(L.names?L.names.drag+' ':'')+kn(v.D));
    place('t1',show&&ar.t1.visible?tipOf(ar.t1):null,(v.T1<0?'−':'')+kn(v.T1)); place('t2',show&&ar.t2.visible?tipOf(ar.t2):null,(v.T2<0?'−':'')+kn(v.T2)); place('side',show&&ar.side.visible?tipOf(ar.side):null,kn(v.Y));
    /* flight path and the fuselage axis */
    const len=22; velLine.visible=axLine.visible=!!L.path; if(L.path){ velLine.geometry.setFromPoints([cgW,vh.clone().multiplyScalar(len)]); velLine.computeLineDistances(); axLine.geometry.setFromPoints([cgW,fw.clone().multiplyScalar(len)]); }
    place('vel',L.path?vh.clone().multiplyScalar(len).applyMatrix4(world.matrixWorld):null,L.names?L.names.vel:'');
    place('cg',xray?cgBall.getWorldPosition(new T.Vector3()):null,'CG '+v.cg.toFixed(1)+' %'); place('np',xray?npBall.getWorldPosition(new T.Vector3()):null,(L.names?L.names.np:'NP')+' '+v.hn.toFixed(0)+' %');
    /* streaks: air parcels carried past by the relative wind, pushed down behind the wing by the downwash and stirred where the flow has separated */
    streaks.visible=!!L.flow; if(L.flow){ const sp=Math.max(0.25,Math.min(1,v.V/130))*52, eps=v.eps||0, cloud=v.cloud?1:0, sepv=v.sep||0, X0=46;
      for(let i=0;i<NS;i++){ const p=sP[i]; let s=p.born?p.x*vh.x+p.y*vh.y+p.z*vh.z:0;
        if(!p.born||s<-X0){ const a=p.born?X0:(Math.random()*2-1)*X0, u=(Math.random()*2-1)*27, w=(Math.random()*2-1)*13; p.x=vh.x*a+rt.x*u+lh.x*w; p.y=vh.y*a+rt.y*u+lh.y*w; p.z=vh.z*a+rt.z*u+lh.z*w; p.j=Math.random(); p.born=true; s=a; }
        /* where the parcel is relative to the wing: height above the wing plane, distance out along the span, distance behind the leading edge */
        const hgt=p.x*lh.x+p.y*lh.y+p.z*lh.z, out=Math.abs(p.x*rt.x+p.y*rt.y+p.z*rt.z), near=Math.exp(-Math.abs(hgt)/3)*(out<17.5?1:0), dwn=near*(s<3?Math.min(1,(3-s)/6):0)*eps*1.5, st=sepv*near*(s<2&&s>-16&&hgt>-0.5?1:0);
        const ux=(-vh.x-lh.x*dwn)*sp+(Math.random()-0.5)*st*30, uy=(-vh.y-lh.y*dwn)*sp+(Math.random()-0.5)*st*36, uz=(-vh.z-lh.z*dwn)*sp+(Math.random()-0.5)*st*18; p.x+=ux*dt; p.y+=uy*dt; p.z+=uz*dt;
        const o=i*6, l=0.07+0.035*p.j; sPos[o]=p.x; sPos[o+1]=p.y; sPos[o+2]=p.z; sPos[o+3]=p.x-ux*l; sPos[o+4]=p.y-uy*l; sPos[o+5]=p.z-uz*l;
        const c0=cloud?0.96:0.62+0.25*near, c1=cloud?0.97:0.84+0.1*near, c2=cloud?1:0.96, f=st>0.05?0.9:0.35; sCol[o]=c0; sCol[o+1]=c1; sCol[o+2]=c2; sCol[o+3]=c0*f; sCol[o+4]=c1*f; sCol[o+5]=c2*f; }
      sGeo.attributes.position.needsUpdate=true; sGeo.attributes.color.needsUpdate=true; }
    /* background */
    const alt=Math.max(30,v.alt*0.3048), cl=v.cloud?1:0, hz=Math.min(1,alt/12000); bgCam.position.set(0,alt,0);
    gtex.offset.set((v.pE/16000)%1,(v.pN/16000)%1); ground.material.color.setScalar(cl?0.8:1);
    const fogC=cl?[0.80,0.83,0.86]:[0.69-0.1*hz,0.77-0.07*hz,0.84-0.02*hz]; bg.fog.color.setRGB(fogC[0],fogC[1],fogC[2]); bg.fog.near=cl?40:2e4+alt*2; bg.fog.far=cl?900:1.6e5+alt*14;
    if(update.sk!==cl+':'+Math.round(hz*20)){ update.sk=cl+':'+Math.round(hz*20); const p=skyGeo.attributes.position, zen=cl?[0.74,0.78,0.82]:[0.16-0.1*hz,0.36-0.2*hz,0.62-0.22*hz];
      for(let i=0;i<p.count;i++){ const e=Math.max(0,p.getY(i)/8e5), t=Math.pow(e,0.5); skyCol[i*3]=fogC[0]+(zen[0]-fogC[0])*t; skyCol[i*3+1]=fogC[1]+(zen[1]-fogC[1])*t; skyCol[i*3+2]=fogC[2]+(zen[2]-fogC[2])*t; } skyGeo.attributes.color.needsUpdate=true; }
    /* camera: orbits the aeroplane in a frame that turns with the heading */
    const ce=Math.cos(C.el), cx=Math.cos(C.az)*ce*C.dist, cz=-Math.sin(C.az)*ce*C.dist, cy=Math.sin(C.el)*C.dist; cam.position.set(cx,cy,cz); cam.lookAt(0,0,0); cam.updateMatrixWorld();
    bgCam.quaternion.copy(cam.quaternion); bgCam.rotateOnWorldAxis(up,0); bgCam.position.y=alt+cy; sun.position.set(30,60,25);
    /* the ground is drawn in a frame that does not turn with the camera's heading follow: undo it for the background */
    bg.rotation.y=world.rotation.y;
    renderer.clear(); renderer.render(bg,bgCam); renderer.clearDepth(); renderer.render(scene,cam); dirty=false; }
  const mFail=new T.MeshStandardMaterial({color:0xB8862B,roughness:0.7,emissive:0x6B4A10,emissiveIntensity:0.6});
  function tipOf(a){ const p=new T.Vector3(0,a.userData.sh.scale.y+1.4,0); return a.localToWorld(p); }
  resize(); setCam('chase');
  return {update,resize,setCam,canvas:cv,cam:C,dispose(){ renderer.dispose(); host.removeChild(cv); host.removeChild(lab); }};
}
root.IFD3D={create,COL,CSS,KX};
})(typeof window!=='undefined'?window:globalThis);
