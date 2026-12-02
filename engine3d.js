/* NORDAP – engine3d.js: the Engines lab in 3D (three.js r128, no external assets).
   Core: renderer, studio lighting, materials, quarter cutaway, orbit camera, gas-path particles coloured by temperature,
   labels, a guided walk along the gas path, and "Take it apart" in 3D.
   The engines themselves are built in engine3d-models.js (window.E3M); their modules carry the same part ids as
   engparts.js, so the 2D parts list and its texts work unchanged.
   API: ENG3D.ok · ENG3D.mount(host,o) · ENG3D.active(on) · ENG3D.refresh() · ENG3D.step(i) · ENG3D.view() */
(function(){
'use strict';
const THREE=window.THREE;
const canGL=(()=>{ try{ const c=document.createElement('canvas'); return !!(c.getContext('webgl2')||c.getContext('webgl')); }catch(e){ return false; } })();
if(!THREE||!canGL||!window.E3M){ window.ENG3D={ok:false}; return; }

const t2=(en,no)=>({en,no}), TAU=Math.PI*2, D2R=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const SC=['#9fb0bd','#7EC8F2','#6FD3C0','#F5B85C','#F2A08C','#C9B6F2'];
const SN=[t2('',''),t2('Intake','Innsug'),t2('Compression','Kompresjon'),t2('Combustion','Forbrenning'),t2('Exhaust','Eksos'),t2('Drive','Drivverk')];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V3=(x,y,z)=>new THREE.Vector3(x||0,y||0,z||0);

/* ---------- temperature colour (kelvin), the same scale as the 2D lab ---------- */
const TST=[[230,[61,127,208]],[330,[94,192,216]],[560,[232,212,106]],[850,[240,154,62]],[1250,[232,80,58]],[1900,[255,236,214]]];
function tcol(K,o){ let i=0; while(i<TST.length-2&&K>TST[i+1][0]) i++; const [k0,c0]=TST[i],[k1,c1]=TST[i+1], f=clamp((K-k0)/(k1-k0),0,1);
  o[0]=(c0[0]+(c1[0]-c0[0])*f)/255; o[1]=(c0[1]+(c1[1]-c0[1])*f)/255; o[2]=(c0[2]+(c1[2]-c0[2])*f)/255; return o; }

/* ---------- materials ---------- */
const MP={ screen:{color:0xb9c0c6,metalness:0.9,roughness:0.35},
  paint:{color:0xdfe3e7,metalness:0.04,roughness:0.38}, liner:{color:0x59616a,metalness:0.25,roughness:0.75},
  alu:{color:0xa9b1b9,metalness:0.78,roughness:0.36}, case:{color:0x828b94,metalness:0.82,roughness:0.4},
  dark:{color:0x394047,metalness:0.6,roughness:0.55}, ti:{color:0xb6bdc4,metalness:0.94,roughness:0.22},
  steel:{color:0xc6ccd2,metalness:0.96,roughness:0.2}, blade:{color:0xc2c9cf,metalness:0.95,roughness:0.21},
  hot:{color:0xa98d70,metalness:0.86,roughness:0.34}, tbc:{color:0xc9c0ae,metalness:0.12,roughness:0.62}, flame:{color:0x9c8f7f,metalness:0.7,roughness:0.45},
  exh:{color:0x7d7066,metalness:0.8,roughness:0.44}, cast:{color:0x949ca3,metalness:0.5,roughness:0.62},
  iron:{color:0x4b5157,metalness:0.72,roughness:0.48}, black:{color:0x1d2125,metalness:0.25,roughness:0.5},
  white:{color:0xeef0f2,metalness:0.08,roughness:0.32}, copper:{color:0xb87a45,metalness:0.92,roughness:0.34},
  rubber:{color:0x22262a,metalness:0.0,roughness:0.85}, brass:{color:0xc4a466,metalness:0.9,roughness:0.3},
  blue:{color:0x3d6fa8,metalness:0.3,roughness:0.45}
};
const CUTCOL=0x8a3322;
const ADD={blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
/* how strongly a material glows when the engine is lit (liner, coated vanes, turbine blades, jet pipe) */
const HEAT={flame:1,tbc:0.8,hot:0.5,exh:0.2};

/* ---------- geometry helpers (engine axis = +x) ---------- */
function latheGeo(loop,segs,phi0,phiLen,cols){
  const pts=loop.map(p=>new THREE.Vector2(Math.max(0,p[1]),p[0]));
  const g=new THREE.LatheGeometry(pts,segs||96,phi0||0,phiLen||TAU); g.rotateZ(-Math.PI/2);
  if(cols){ const n=pts.length, cnt=g.attributes.position.count, a=new Float32Array(cnt*3), c=new THREE.Color();
    for(let v=0;v<cnt;v++){ c.set(cols[v%n]).convertSRGBToLinear(); a[v*3]=c.r; a[v*3+1]=c.g; a[v*3+2]=c.b; }
    g.setAttribute('color',new THREE.BufferAttribute(a,3)); }
  return g; }
/* closed wall section from an outer and an inner line, both listed front to back; corners kept sharp */
function ringLoop(outer,inner){ const o=outer.slice(), i=inner.slice().reverse();
  return [o[0],...o,o[o.length-1],i[0],...i,i[i.length-1],o[0]]; }
function wallLoop(line,t){ return ringLoop(line.map(p=>[p[0],p[1]+t/2]),line.map(p=>[p[0],Math.max(0,p[1]-t/2)])); }
/* NACA-like aerofoil blade; local frame: x axial, y radial (span), z tangential */
function bladeGeo(o){ const nc=o.nc||8, ns=o.ns||5, rings=[];
  const thick=x=>5*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x*x*x-0.1036*x*x*x*x);
  for(let j=0;j<=ns;j++){ const f=j/ns, r=lerp(o.r0,o.r1,f), c=lerp(o.c0,o.c1??o.c0,f), st=lerp(o.s0,o.s1??o.s0,f)*D2R, th=lerp(o.t0??0.08,o.t1??o.t0??0.08,f), cm=lerp(o.m0??0.05,o.m1??o.m0??0.05,f);
    const cs=Math.cos(st), sn=Math.sin(st), sw=(o.sw||0)*f*f, ln=(o.ln||0)*f*f, sec=[];
    const P=(xc,yv)=>{ const u=(xc-0.5)*c, v=yv*c; sec.push([u*cs-v*sn+sw, r, u*sn+v*cs+ln]); };
    for(let i=0;i<=nc;i++){ const xc=(1-Math.cos(Math.PI*i/nc))/2; P(xc,cm*4*xc*(1-xc)+thick(xc)*th); }
    for(let i=nc-1;i>=1;i--){ const xc=(1-Math.cos(Math.PI*i/nc))/2; P(xc,cm*4*xc*(1-xc)-thick(xc)*th); }
    rings.push(sec); }
  const m=rings[0].length, pos=[], idx=[];
  rings.forEach(s=>s.forEach(p=>pos.push(p[0],p[1],p[2])));
  for(let j=0;j<ns;j++) for(let i=0;i<m;i++){ const a=j*m+i, b=j*m+(i+1)%m, c=(j+1)*m+i, d=(j+1)*m+(i+1)%m; idx.push(a,b,d,a,d,c); }
  for(const j of [0,ns]){ const s=rings[j]; let cx=0,cy=0,cz=0; s.forEach(p=>{ cx+=p[0]; cy+=p[1]; cz+=p[2]; }); const ci=pos.length/3; pos.push(cx/m,cy/m,cz/m);
    for(let i=0;i<m;i++){ const a=j*m+i, b=j*m+(i+1)%m; j?idx.push(ci,a,b):idx.push(ci,b,a); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  if(o.tip){ const cnt=g.attributes.position.count, a=new Float32Array(cnt*3), c0=new THREE.Color(o.col||0x1d2125).convertSRGBToLinear(), c1=new THREE.Color(o.tip).convertSRGBToLinear();
    for(let v=0;v<cnt;v++){ const y=g.attributes.position.getY(v), tf=(y-o.r0)/(o.r1-o.r0), c=tf>o.tipAt?c1:c0; a[v*3]=c.r; a[v*3+1]=c.g; a[v*3+2]=c.b; }
    g.setAttribute('color',new THREE.BufferAttribute(a,3)); }
  return g; }
function gearGeo(r,z,w,hole){ const s=new THREE.Shape(), h=Math.min(r*0.16,0.022), rr=r-h;
  for(let k=0;k<z;k++){ const a=k*TAU/z, d=TAU/z;
    const pts=[[rr,a],[rr,a+d*0.18],[r,a+d*0.32],[r,a+d*0.58],[rr,a+d*0.72]];
    pts.forEach(([R,A],i)=>{ const x=R*Math.cos(A), y=R*Math.sin(A); (k===0&&i===0)?s.moveTo(x,y):s.lineTo(x,y); }); }
  s.closePath(); if(hole){ const p=new THREE.Path(); p.absarc(0,0,hole,0,TAU,true); s.holes.push(p); }
  const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false,curveSegments:6}); g.translate(0,0,-w/2); g.rotateY(Math.PI/2); return g; }

/* ---------- studio environment (reflections only) ---------- */
function envMap(renderer){
  const sc=new THREE.Scene();
  const sg=new THREE.SphereGeometry(40,48,24), pc=sg.attributes.position, col=new Float32Array(pc.count*3), top=new THREE.Color(0.78,0.83,0.88), hor=new THREE.Color(0.42,0.47,0.53), bot=new THREE.Color(0.1,0.12,0.14), c=new THREE.Color();
  for(let i=0;i<pc.count;i++){ const y=pc.getY(i)/40; if(y>0) c.copy(hor).lerp(top,Math.pow(y,0.6)); else c.copy(hor).lerp(bot,Math.pow(-y,0.45)); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; }
  sg.setAttribute('color',new THREE.BufferAttribute(col,3));
  const sky=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false}));
  sc.add(sky);
  const box=(w,h,x,y,z,i)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); sc.add(m); };
  box(28,9,0,30,10,4.2); box(10,30,-34,6,-8,2.1); box(10,24,32,4,14,2.4); box(30,4,0,-6,-36,1.0); box(18,6,10,14,-30,1.5); box(6,22,-18,8,30,2.6); box(40,1.2,0,3,36,1.3);
  const pm=new THREE.PMREMGenerator(renderer); const rt=pm.fromScene(sc,0.02); pm.dispose(); return rt.texture; }
let GRID=null; function gridTex(){ if(GRID) return GRID; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); g.fillStyle='#000'; g.fillRect(0,0,64,64); g.fillStyle='#fff'; for(let i=0;i<64;i+=8){ g.fillRect(i,0,2,64); g.fillRect(0,i,64,2); }
  GRID=new THREE.CanvasTexture(c); GRID.wrapS=GRID.wrapT=THREE.RepeatWrapping; GRID.repeat.set(28,6); return GRID; }
function shadowTex(){ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'), gr=g.createRadialGradient(128,128,8,128,128,128);
  gr.addColorStop(0,'rgba(0,0,0,.55)'); gr.addColorStop(0.55,'rgba(0,0,0,.22)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,256,256); return new THREE.CanvasTexture(c); }
function dotTex(){ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'), gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.35,'rgba(255,240,210,.85)'); gr.addColorStop(1,'rgba(255,170,80,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); }

/* ======================================================================= */
const R={host:null,o:null,on:false,type:null,lay:null,built:{},cur:null,need:true,last:0,t:0,slow:false,cut:true,flow:true,labels:true,step:-1,play:false,playT:0,dirtyUI:true};

function init(){
  const host=R.host;
  const cv=document.createElement('canvas'); cv.className='e3cv'; cv.tabIndex=0; cv.setAttribute('role','img'); host.appendChild(cv); R.cv=cv;
  const rd=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
  rd.outputEncoding=THREE.sRGBEncoding; rd.toneMapping=THREE.ACESFilmicToneMapping; rd.toneMappingExposure=1.08;
  rd.shadowMap.enabled=true; rd.shadowMap.type=THREE.PCFSoftShadowMap; rd.shadowMap.autoUpdate=false;
  rd.localClippingEnabled=true; rd.setClearColor(0x000000,0); R.rd=rd;
  const sc=new THREE.Scene(); sc.environment=envMap(rd); R.sc=sc;
  R.cam=new THREE.PerspectiveCamera(32,1.6,0.05,200);
  sc.add(new THREE.HemisphereLight(0xdde6ee,0x1a2026,0.42));
  const k=new THREE.DirectionalLight(0xffffff,1.55); k.position.set(-4,7,6); k.castShadow=true; { const sm=matchMedia('(max-width:820px)').matches?1024:2048; k.shadow.mapSize.set(sm,sm); } k.shadow.bias=-0.0006; k.shadow.normalBias=0.012; k.shadow.radius=3; sc.add(k); sc.add(k.target); R.key=k;
  const f=new THREE.DirectionalLight(0xbfd6ec,0.45); f.position.set(6,2,-5); sc.add(f);
  const rim=new THREE.DirectionalLight(0xffffff,0.35); rim.position.set(2,-3,8); sc.add(rim);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowTex(),transparent:true,depthWrite:false,opacity:0.7}));
  sh.rotation.x=-Math.PI/2; sc.add(sh); R.shadow=sh;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:0.42})); fl.rotation.x=-Math.PI/2; fl.receiveShadow=true; fl.raycast=()=>{}; sc.add(fl); R.floor=fl;
  /* clipping: a quarter (y>0 and z>0) or the top half, switched by moving the planes */
  R.clip=[new THREE.Plane(V3(0,-1,0),0),new THREE.Plane(V3(0,0,-1),0)];
  R.capMat=new THREE.MeshBasicMaterial({color:new THREE.Color(CUTCOL).convertSRGBToLinear(),side:THREE.BackSide,clippingPlanes:R.clip,clipIntersection:true,toneMapped:false});
  R.capU={hp:{value:7},ho:{value:0}}; R.capMat.onBeforeCompile=sh=>{ sh.uniforms.hp=R.capU.hp; sh.uniforms.ho=R.capU.ho; sh.fragmentShader='uniform float hp; uniform float ho;\n'+sh.fragmentShader.replace('#include <tonemapping_fragment>','{ float hb=fract((gl_FragCoord.x+gl_FragCoord.y+ho)/hp); gl_FragColor.rgb*=mix(0.72,1.06,smoothstep(0.38,0.5,hb)*(1.0-smoothstep(0.88,1.0,hb))); }\n#include <tonemapping_fragment>'); };
  /* particles */
  R.flowPts=mkPoints(4200); sc.add(R.flowPts.obj);
  R.flowLn=mkLines(4200); sc.add(R.flowLn.obj);
  R.firePts=mkPoints(520); Object.assign(R.firePts.mat,ADD); R.firePts.mat.fragmentShader='varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d); if(r>.5) discard; float a=smoothstep(.5,.0,r); gl_FragColor=vec4(vC*a*a*vA,1.); }'; R.firePts.obj.renderOrder=4; sc.add(R.firePts.obj);
  R.fireL=new THREE.PointLight(0xff9a48,0,4,2); sc.add(R.fireL);
  R.tracer=mkPoints(90); R.tracer.obj.renderOrder=5; R.tracer.mat.depthTest=false; R.tracer.mat.uniforms.mx.value=26; sc.add(R.tracer.obj);
  /* flame/spark sprites */
  R.dot=dotTex();
  /* overlay */
  const tags=document.createElement('div'); tags.className='e3tags'; host.appendChild(tags); R.tags=tags;
  const tools=document.createElement('div'); tools.className='e3tools'; host.appendChild(tools); R.tools=tools;
  const hint=document.createElement('div'); hint.className='e3hint'; host.appendChild(hint); R.hint=hint;
  const walk=document.createElement('div'); walk.className='e3walk'; host.parentNode.insertBefore(walk,host.nextSibling); R.walk=walk;
  tools.addEventListener('click',onTool); walk.addEventListener('click',onWalk);
  orbitInit(cv);
  new ResizeObserver(()=>{ resize(); }).observe(host);
  document.addEventListener('visibilitychange',()=>{ R.last=0; });
  resize(); requestAnimationFrame(loop); }

function resize(){ if(!R.rd) return; const w=R.host.clientWidth, h=R.host.clientHeight; if(!w||!h) return;
  const dpr=window.devicePixelRatio||1, want=clamp(Math.max(dpr,1.5),1,3), cap=Math.sqrt(3840*2160/(w*h)); R.prMax=Math.min(want,cap); R.rd.setPixelRatio(Math.max(Math.min(1,dpr),R.prMax*(R.prK||1))); R.capU.hp.value=4.5*R.rd.getPixelRatio();
  R.rd.setSize(w,h,false); R.cam.aspect=w/h; R.cam.updateProjectionMatrix(); R.W=w; R.H=h; { const q=R.rd.getPixelRatio(); R.flowPts.mat.uniforms.px.value=h*q; R.tracer.mat.uniforms.px.value=h*q; R.firePts.mat.uniforms.px.value=h*q; R.flowPts.mat.uniforms.mx.value=5.5*q; R.tracer.mat.uniforms.mx.value=20*q; R.firePts.mat.uniforms.mx.value=34*q; } R.need=true; }

/* ---------- points (particles) ---------- */
function mkPoints(n){ const g=new THREE.BufferGeometry();
  const P=new Float32Array(n*3), C=new Float32Array(n*3), S=new Float32Array(n), A=new Float32Array(n);
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setAttribute('size',new THREE.BufferAttribute(S,1)); g.setAttribute('alpha',new THREE.BufferAttribute(A,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:{value:600},mx:{value:9}},
    vertexShader:'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float px; uniform float mx; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(size*px/(-mv.z),1.5,mx); vC=color; vA=alpha; }',
    fragmentShader:'varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d); if(r>.5) discard; float a=smoothstep(.5,.08,r); gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.22,.0,r)*.35),a*vA); }'});
  const obj=new THREE.Points(g,mat); obj.frustumCulled=false; g.setDrawRange(0,0);
  return {obj,g,mat,P,C,S,A,n}; }

function mkLines(n){ const g=new THREE.BufferGeometry(), P=new Float32Array(n*6), C=new Float32Array(n*6), A=new Float32Array(n*2);
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setAttribute('alpha',new THREE.BufferAttribute(A,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vC=color; vA=alpha; }',
    fragmentShader:'varying vec3 vC; varying float vA; void main(){ gl_FragColor=vec4(vC,vA); }'});
  const obj=new THREE.LineSegments(g,mat); obj.frustumCulled=false; g.setDrawRange(0,0); return {obj,g,mat,P,C,A,n}; }

/* ---------- the gas in section: on the two faces of the quarter cut the gas path is filled with the gas temperature,
   and bands move along it at the speed of the flow ---------- */
function mkSection(E){ const list=[]; if(E.def.cut==='top') return list;
  E.streams.forEach((S,si)=>{ if(!S.axi||S.nosec||(S.alpha!=null&&S.alpha<0.5)) return;
    const last=S.stacks?Math.min(S.from,S.pts.length-1):S.pts.length-1, M=6, smp=[];
    const xa=E.box.min.x-0.02*E.size.x, xb=E.box.max.x+0.05*E.size.x;
    for(let i=0;i<last;i++) for(let m=0;m<(i===last-1?M+1:M);m++){ const f=m/M, a=S.pts[i], b=S.pts[i+1], xx=lerp(a.x,b.x,f); if(xx<xa||xx>xb) continue; smp.push({i,f,x:lerp(a.x,b.x,f),r:lerp(a.r,b.r,f),w:lerp(a.w,b.w,f)*0.5,u:lerp(S.len[i],S.len[i+1],f)}); }
    const n=smp.length; if(n<2) return; const P=new Float32Array(n*12), U=new Float32Array(n*4), Ed=new Float32Array(n*4), C=new Float32Array(n*12), idx=[];
    smp.forEach((q,k)=>{ const r0=Math.max(0.004,q.r-q.w), r1=q.r+q.w;
      P.set([q.x,r0,0.003, q.x,r1,0.003, q.x,0.003,r0, q.x,0.003,r1],k*12); U.set([q.u,q.u,q.u,q.u],k*4); Ed.set([-1,1,-1,1],k*4);
      if(k<n-1){ const a=k*4, b=a+4; idx.push(a,a+1,b+1,a,b+1,b, a+2,b+3,a+3,a+2,b+2,b+3); } });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('u',new THREE.BufferAttribute(U,1)); g.setAttribute('e',new THREE.BufferAttribute(Ed,1)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); const Hh=new Float32Array(n*4); g.setAttribute('hh',new THREE.BufferAttribute(Hh,1)); g.setIndex(idx);
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{t:{value:0},op:{value:0.82*Math.pow(S.alpha||1,1.6)},k:{value:9/(E.size.x/4)}},
      vertexShader:'attribute float u; attribute float e; attribute float hh; attribute vec3 color; varying vec3 vC; varying float vU; varying float vE; varying float vH; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vC=color; vU=u; vE=e; vH=hh; }',
      fragmentShader:'uniform float t; uniform float op; uniform float k; varying vec3 vC; varying float vU; varying float vE; varying float vH; void main(){ float b=fract(vU*k-t+abs(vE)*0.16); float band=smoothstep(0.,.2,b)*(1.-smoothstep(.45,.95,b)); float edge=1.-smoothstep(.55,1.,abs(vE)); gl_FragColor=vec4(vC*(.9+.28*band),op*vH*edge*(.5+.3*band)); }'});
    const mesh=new THREE.Mesh(g,mat); mesh.frustumCulled=false; mesh.raycast=()=>{}; mesh.renderOrder=2; E.root.add(mesh); list.push({S,smp,mesh,C,Hh,g,mat}); });
  return list; }
/* ---------- streamlines: thin tubes along the gas path, drawn in the part of the engine the cutaway has opened.
   Bright pulses run along them at the speed of the flow; the colour is the gas temperature at that point ---------- */
function mkTubes(E){ const out=[], tp=top(E), rad=(E.def.psize||0.028)*(tp?0.5:0.27), RS=6, t=V3(), ref=V3(), n1=V3(), n2=V3(), a=V3(), b=V3();
  E.streams.forEach((S,si)=>{ if(S.alpha!=null&&S.alpha<0.5) return; const lines=[], wavg=S.pts.reduce((q,p)=>q+p.w,0)/S.pts.length;
    if(S.axi){ const TH=[0.2,0.6,0.98,1.37], JS=wavg>0.15?[-0.38,0,0.38]:wavg>0.075?[-0.3,0.3]:[-0.24,0.24]; TH.forEach((th,i)=>JS.forEach((j,k)=>lines.push([th,j,0,(i*0.37+k*0.23)%1]))); }
    else [[0,0],[-0.32,0.32],[0.32,-0.32]].forEach(([j,k],i)=>lines.push([0,j,k,i*0.31]));
    const M=5, n=S.pts.length, us=[]; for(let i=0;i<n-1;i++) for(let m=0;m<M;m++) us.push((S.len[i]+(S.len[i+1]-S.len[i])*m/M)/S.tot); us.push(1);
    const NP=us.length, NV=lines.length*NP*RS, P=new Float32Array(NV*3), U=new Float32Array(NV), UN=new Float32Array(NV), PH=new Float32Array(NV), C=new Float32Array(NV*3), idx=[], pts=[];
    lines.forEach(([th,j,k,ph],li)=>{ pts.length=0; us.forEach(u=>{ place(S,u,th,j,k,_p); pts.push(_p.clone()); });
      for(let q=0;q<NP;q++){ a.copy(pts[Math.max(0,q-1)]); b.copy(pts[Math.min(NP-1,q+1)]); t.subVectors(b,a); if(t.lengthSq()<1e-10) t.set(1,0,0); t.normalize();
        if(S.axi) ref.set(0,-Math.sin(th),Math.cos(th)); else ref.set(0,Math.abs(t.y)>0.9?0:1,Math.abs(t.y)>0.9?1:0);
        n1.crossVectors(t,ref).normalize(); n2.crossVectors(n1,t).normalize();
        for(let r=0;r<RS;r++){ const an=r/RS*TAU, v=(li*NP+q)*RS+r, cs=Math.cos(an)*rad, sn=Math.sin(an)*rad;
          P[v*3]=pts[q].x+n1.x*cs+n2.x*sn; P[v*3+1]=pts[q].y+n1.y*cs+n2.y*sn; P[v*3+2]=pts[q].z+n1.z*cs+n2.z*sn; U[v]=us[q]*S.tot; UN[v]=us[q]; PH[v]=ph; }
        if(q<NP-1) for(let r=0;r<RS;r++){ const v0=(li*NP+q)*RS+r, v1=(li*NP+q)*RS+(r+1)%RS, w0=v0+RS, w1=v1+RS; idx.push(v0,v1,w1,v0,w1,w0); } } });
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('u',new THREE.BufferAttribute(U,1)); g.setAttribute('un',new THREE.BufferAttribute(UN,1)); g.setAttribute('ph',new THREE.BufferAttribute(PH,1)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setIndex(idx);
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},op:{value:1},k:{value:(tp?5:2.6)/(E.size.x/4)}},
      vertexShader:'attribute float u; attribute float un; attribute float ph; attribute vec3 color; varying vec3 vC; varying float vU; varying float vN; varying float vP; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vC=color; vU=u; vN=un; vP=ph; }',
      fragmentShader:'uniform float t; uniform float op; uniform float k; varying vec3 vC; varying float vU; varying float vN; varying float vP; void main(){ float f=fract(vU*k-t+vP); float head=pow(f,2.6)*smoothstep(1.,.94,f); float ends=min(1.,min(vN*14.,(1.-vN)*9.)); gl_FragColor=vec4(mix(vC*1.05,vec3(1.),.55*pow(f,7.)),op*ends*(.2+.8*head)); }'});
    const mesh=new THREE.Mesh(g,mat); mesh.frustumCulled=false; mesh.raycast=()=>{}; mesh.renderOrder=4; E.root.add(mesh); let xr=null;
    /* where the pipes run out of sight (under a piston engine) the flow is also drawn through the metal, fainter */
    if(E.def.xray){ const m2=mat.clone(); m2.uniforms.t=mat.uniforms.t; m2.uniforms.k=mat.uniforms.k; m2.depthTest=false; xr=new THREE.Mesh(g,m2); xr.frustumCulled=false; xr.raycast=()=>{}; xr.renderOrder=5; E.root.add(xr); }
    out.push({S,si,us,lines:lines.length,NP,RS,C,g,mat,mesh,xr}); });
  return out; }
function colourTubes(E){ (E.tubes||[]).forEach(q=>{ const S=q.S; for(let k=0;k<q.NP;k++){ const [i,f]=seg(S,q.us[k]); tcol(lerp(S.T[i],S.T[i+1]??S.T[i],f),_c); for(let l=0;l<q.lines;l++) for(let r=0;r<q.RS;r++){ const v=((l*q.NP+k)*q.RS+r)*3; q.C[v]=_c[0]; q.C[v+1]=_c[1]; q.C[v+2]=_c[2]; } } q.g.attributes.color.needsUpdate=true; }); }

/* ---------- the flame: where the core stream burns. Drawn as a flame on both cut faces, as fire in the opened quarter,
   and as a light that falls on the metal round it ---------- */
const FLAME_FS='uniform float t; uniform float fire; uniform float seed; varying float vS; varying float vE;\n'+
  'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\n'+
  'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }\n'+
  'float fbm(vec2 p){ return .5*n(p)+.3*n(p*2.13)+.2*n(p*4.31); }\n'+
  'void main(){ float s=vS, e=vE; float nz=fbm(vec2(s*5.5-t*4.5,e*2.4+seed)); float nz2=fbm(vec2(s*11.-t*8.,e*5.+seed*3.));\n'+
  '  float wd=.12+.8*pow(max(0.,sin(3.14159*pow(s,.58))),.75);\n'+
  '  float ee=abs(e+(nz-.5)*.55*s)+(nz2-.5)*.34*(.3+s);\n'+
  '  float body=1.-smoothstep(wd*.25,wd,ee);\n'+
  '  float I=body*(1.-pow(s,2.2))*smoothstep(0.,.04,s)*(.45+1.1*nz)*(1.-smoothstep(.82,1.,s));\n'+
  '  vec3 c=mix(vec3(1.,.2,.02),vec3(1.,.68,.16),smoothstep(.12,.5,I)); c=mix(c,vec3(1.,.96,.84),smoothstep(.55,.95,I)); c=mix(c,vec3(.7,.85,1.),smoothstep(0.,.04,.06-s)*.6);\n'+
  '  gl_FragColor=vec4(c*I*fire*1.55,1.); }';
function mkFlame(E){ if(top(E)) return null; const S=E.streams[E.core]; if(!S) return null; let i0=-1, i1=-1; S.pts.forEach((p,i)=>{ if(p.k==='burn'&&S.pts[i+1]&&S.pts[i+1].k==='burn'){ if(i0<0) i0=i; i1=i+1; } }); if(i0<0) return null;
  const a=S.pts[i0], b=S.pts[i1], F=E.def.flame||{}, wr=Math.max(a.w,b.w)*(F.wide||0.66), ex=F.len||1.0, dx=(b.x-a.x)*ex, dr=(b.r-a.r)*ex;
  const P=[], Sv=[], Ev=[], idx=[]; [[0,-1],[0,1],[1,-1],[1,1]].forEach(([s,e])=>{ P.push(a.x+dx*s,a.r+dr*s+e*wr,0.006); Sv.push(s); Ev.push(e); }); [[0,-1],[0,1],[1,-1],[1,1]].forEach(([s,e])=>{ P.push(a.x+dx*s,0.006,a.r+dr*s+e*wr); Sv.push(s); Ev.push(e); });
  idx.push(0,1,3,0,3,2,4,7,5,4,6,7);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('s',new THREE.Float32BufferAttribute(Sv,1)); g.setAttribute('e',new THREE.Float32BufferAttribute(Ev,1)); g.setIndex(idx);
  const mat=new THREE.ShaderMaterial(Object.assign({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{t:{value:0},fire:{value:0},seed:{value:1.7}}},ADD,{
    vertexShader:'attribute float s; attribute float e; varying float vS; varying float vE; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vS=s; vE=e; }',fragmentShader:FLAME_FS}));
  const mesh=new THREE.Mesh(g,mat); mesh.frustumCulled=false; mesh.raycast=()=>{}; mesh.renderOrder=3; E.root.add(mesh);
  /* where the fire is in the opened quarter: all round an annular combustor, or in the cans that sit there */
  const cans=[]; if(F.cans){ for(let i=0;i<F.cans;i++){ const th=((((F.th0||0)+i*TAU/F.cans)%TAU)+TAU)%TAU; if(th<0.02||TAU-th<0.02) cans.push([0,1]); else if(Math.abs(th-Math.PI/2)<0.02) cans.push([Math.PI/2,-1]); } }
  return {a,b,dx,dr,wr,mesh,mat,cans,can:!!F.cans,mid:V3(a.x+dx*0.4,(a.r+dr*0.4)*0.7071,(a.r+dr*0.4)*0.7071)}; }
let FIRE=[];
function seedFire(E){ FIRE=[]; const F=E.flame, n=F?(F.can&&!F.cans.length?0:R.firePts.n):0; for(let i=0;i<n;i++) FIRE.push({l:Math.random(),v:1.5+Math.random()*1.9,th:0,j:0,c:0,ph:Math.random()*TAU,sz:0.6+Math.random()*0.8,new:1}); R.firePts.g.setDrawRange(0,n); }
function stepFire(E,dt,run,on){ const F=E.flame, FP=R.firePts, fire=on?(run.fire||0):0; FP.obj.visible=!!F&&fire>0.01&&R.cut&&FIRE.length>0; R.fireL.intensity=F&&on?2.6*fire:0; if(!F){ const fl=on&&E.def.flash?E.def.flash(run):null; if(fl){ R.fireL.position.set(fl[0],fl[1],fl[2]).add(E.root.position); R.fireL.intensity=fl[3]; } return; }
  F.mesh.visible=on&&R.cut&&fire>0.01; F.mat.uniforms.fire.value=fire; F.mat.uniforms.t.value=R.t*(R.slow?0.3:1);
  if(!FP.obj.visible) return; const ps=(E.def.psize||0.028), sl=R.slow?0.28:1;
  for(let n=0;n<FIRE.length;n++){ const q=FIRE[n]; q.l+=dt*q.v*sl; if(q.l>=1||q.new){ q.l=q.new?q.l:q.l-1; q.new=0;
      if(F.can){ const c=F.cans[Math.floor(Math.random()*F.cans.length)], rr=Math.sqrt(Math.random())*F.wr*0.8, an=Math.random()*TAU; q.th=c[0]; q.j=rr*Math.cos(an); q.c=Math.abs(rr*Math.sin(an))*c[1]; } else { q.th=0.03+Math.random()*(Math.PI/2-0.06); q.j=(Math.random()-0.5)*F.wr*1.5; q.c=0; } }
    const s=q.l, gr=0.55+0.6*s, r=F.a.r+F.dr*s+q.j*gr+Math.sin(R.t*11+q.ph)*0.006, x=F.a.x+F.dx*s, cs=Math.cos(q.th), sn=Math.sin(q.th), tg=q.c*gr;
    FP.P[n*3]=x; FP.P[n*3+1]=r*cs-tg*sn; FP.P[n*3+2]=r*sn+tg*cs;
    let cr=1, cg, cb; if(s<0.25){ cg=0.95-0.25*s/0.25; cb=0.8-0.6*s/0.25; } else if(s<0.65){ const k=(s-0.25)/0.4; cg=0.7-0.4*k; cb=0.2-0.15*k; } else { const k=(s-0.65)/0.35; cg=0.3-0.2*k; cb=0.05; cr=1-0.3*k; }
    FP.C[n*3]=cr; FP.C[n*3+1]=cg; FP.C[n*3+2]=cb; FP.S[n]=ps*(3.4-1.9*s)*q.sz; FP.A[n]=Math.min(1,s*14)*Math.pow(1-s,1.1)*fire*0.34; }
  FP.obj.position.copy(E.root.position);
  FP.g.attributes.position.needsUpdate=true; FP.g.attributes.color.needsUpdate=true; FP.g.attributes.size.needsUpdate=true; FP.g.attributes.alpha.needsUpdate=true; }

/* ---------- the jet behind the nozzle: a soft glow in the colour of the gas that leaves ---------- */
function mkPlume(E){ const out=[]; if(top(E)) return out;
  E.streams.forEach(S=>{ if(!S.axi||S.stacks||(S.alpha!=null&&S.alpha<0.5)) return; const n=S.pts.length, xe=E.box.max.x, xs=xe-0.1*E.size.x; if(S.pts[n-1].x<xe+0.06*E.size.x) return;
    const prof=[]; for(let i=0;i<n-1;i++){ const a=S.pts[i], b=S.pts[i+1]; if(b.x<=xs) continue; const N=6; for(let m=(prof.length?1:0);m<=N;m++){ const f=m/N, x=lerp(a.x,b.x,f); if(x<xs) continue; prof.push([x,lerp(a.r,b.r,f)+lerp(a.w,b.w,f)*0.5]); } }
    if(prof.length<3) return; const g=latheGeo(prof,48);
    const mat=new THREE.ShaderMaterial(Object.assign({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0},op:{value:0},col:{value:new THREE.Color(1,0.6,0.3)}}},ADD,{
      vertexShader:'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vN=normalMatrix*normal; vV=-mv.xyz; vUv=uv; }',
      fragmentShader:'uniform float t; uniform float op; uniform vec3 col; varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6); float s=vUv.y; float st=.72+.28*sin(s*34.-t*9.+sin(vUv.x*50.)*1.5); gl_FragColor=vec4(col*f*op*st*smoothstep(0.,.1,s)*pow(1.-s,1.3),1.); }'}));
    const mesh=new THREE.Mesh(g,mat); mesh.frustumCulled=false; mesh.raycast=()=>{}; mesh.renderOrder=1; E.root.add(mesh); out.push({S,mesh,mat,iT:n-2}); });
  return out; }

function colourSection(E){ (E.sec||[]).forEach(q=>{ const S=q.S; q.smp.forEach((m,k)=>{ const T=lerp(S.T[m.i],S.T[m.i+1],m.f), hv=0.16+0.84*clamp((T-310)/420,0,1); tcol(T,_c); for(let v=0;v<4;v++){ q.Hh[k*4+v]=hv; q.C[k*12+v*3]=_c[0]; q.C[k*12+v*3+1]=_c[1]; q.C[k*12+v*3+2]=_c[2]; } }); q.g.attributes.color.needsUpdate=true; q.g.attributes.hh.needsUpdate=true; }); }

/* ======================= building an engine ======================= */
function builder(key){
  const root=new THREE.Group(), parts={}, spin=[], gates={}, fx=[], tick=[]; let cur=null;
  const B={THREE,TAU,D2R,lerp,clamp,V3,latheGeo,ringLoop,wallLoop,bladeGeo,gearGeo,root,parts,spin,fx,tick,gates};
  B.part=(id,st,ex,o)=>{ const g=new THREE.Group(); g.name=id; root.add(g); cur=parts[id]={id,st,ex:V3(...(ex||[0,0,0])),g,mats:{},list:[],anchor:V3(...((o&&o.at)||[0,0,0])),noclip:!!(o&&o.noclip)}; return g; };
  B.use=id=>{ cur=parts[id]; return cur.g; };
  B.at=(x,y,z)=>{ cur.anchor.set(x,y,z); };
  B.mat=(k,o)=>{ o=o||{}; const key=k+(o.vc?':vc':'')+(o.ds?':ds':'')+(o.em?':em':''); if(cur.mats[key]) return cur.mats[key];
    const p=Object.assign({},MP[k]||MP.alu); if(o.vc){ p.vertexColors=true; p.color=0xffffff; }
    const m=(k==='paint'||k==='white')?new THREE.MeshPhysicalMaterial(Object.assign(p,{clearcoat:0.75,clearcoatRoughness:0.2})):new THREE.MeshStandardMaterial(p); m.color.convertSRGBToLinear(); m.envMapIntensity=1.15; if(o.ds) m.side=THREE.DoubleSide;
    if(k==='screen'){ m.alphaMap=gridTex(); m.alphaTest=0.5; m.side=THREE.DoubleSide; }
    if(!cur.noclip){ m.clippingPlanes=R.clip; m.clipIntersection=true; m.clipShadows=true; }
    m.userData.base={color:m.color.clone(),em:m.emissive.clone()}; m.userData.heat=HEAT[k]||0; cur.mats[key]=m; cur.list.push(m); return m; };
  B.add=(obj,par)=>{ (par||cur.g).add(obj); obj.traverse(o=>{ if(o.isMesh){ o.userData.part=cur.id; o.castShadow=true; o.receiveShadow=true; } }); return obj; };
  B.mesh=(geo,k,o,par)=>{ o=o||{}; const m=new THREE.Mesh(geo,B.mat(k,{vc:!!geo.attributes.color,ds:o.ds})); if(o.pos) m.position.set(...o.pos); if(o.rot) m.rotation.set(...o.rot); B.add(m,par);
    if(o.cap!==false&&!cur.noclip&&!o.ds){ const c=new THREE.Mesh(geo,R.capMat); c.userData.cap=1; c.raycast=()=>{}; m.add(c); } return m; };
  B.lathe=(loop,k,o,par)=>{ o=o||{}; return B.mesh(latheGeo(loop,o.segs||96,o.phi0,o.phiLen,o.cols),k,o,par); };
  B.wall=(line,t,k,o,par)=>B.lathe(wallLoop(line,t),k,o,par);
  B.rotor=(spool,par)=>{ const g=new THREE.Group(); g.userData.spool=spool; (par||cur.g).add(g); spin.push(g); return g; };
  /* a blade row: o {x,n,r0,r1,c0,c1,s0,s1,t0,t1,m0,m1,k (material),phase,nc,ns,sw,ln} */
  B.row=(o,par)=>{ const g=bladeGeo(o), m=new THREE.InstancedMesh(g,B.mat(o.k||'blade',{ds:true,vc:!!g.attributes.color}),o.n), M=new THREE.Matrix4();
    for(let i=0;i<o.n;i++){ M.makeRotationX((o.phase||0)+i*TAU/o.n); M.setPosition(o.x,o.y||0,o.z||0); m.setMatrixAt(i,M); }
    m.instanceMatrix.needsUpdate=true; return B.add(m,par); };
  /* repeated objects round the axis */
  B.around=(geo,k,n,place,par,o)=>{ const m=new THREE.InstancedMesh(geo,B.mat(k,o),n), M=new THREE.Matrix4(), q=new THREE.Quaternion(), s=V3(1,1,1), p=V3(), e=new THREE.Euler();
    for(let i=0;i<n;i++){ const r=place(i,p,e,s); q.setFromEuler(e); M.compose(p,q,s); m.setMatrixAt(i,M); void r; } m.instanceMatrix.needsUpdate=true; return B.add(m,par); };
  B.cyl=(r0,r1,len,k,o,par)=>{ o=o||{}; const g=new THREE.CylinderGeometry(r1,r0,len,o.seg||32,1,!!o.open); g.rotateZ(-Math.PI/2); return B.mesh(g,k,o,par); }; // along +x (r0 at -x end)
  B.box=(w,h,d,k,o,par)=>B.mesh(new THREE.BoxGeometry(w,h,d),k,o,par);
  B.sphere=(r,k,o,par)=>B.mesh(new THREE.SphereGeometry(r,24,16),k,o,par);
  B.tube=(pts,r,k,o,par)=>{ o=o||{}; const cu=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p)),false,'catmullrom',0.4); return B.mesh(new THREE.TubeGeometry(cu,o.seg||48,r,o.rs||14,false),k,Object.assign({cap:false},o),par); };
  B.gear=(r,z,w,k,o,par)=>B.mesh(gearGeo(r,z,w,o&&o.hole),k,Object.assign({cap:true},o||{}),par);
  /* glowing volume (flame, charge in a cylinder); additive, clipped like the rest */
  B.glow=(geo,col,par,o)=>{ o=o||{}; const m=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:o.normal?THREE.NormalBlending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
    if(!o.noclip){ m.clippingPlanes=R.clip; m.clipIntersection=true; } const me=new THREE.Mesh(geo,m); me.raycast=()=>{}; me.renderOrder=3; (par||cur.g).add(me); fx.push(me); return me; };
  B.sprite=(col,size,par)=>{ const m=new THREE.SpriteMaterial({map:R.dot,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,opacity:0}); const s=new THREE.Sprite(m); s.scale.set(size,size,size); s.renderOrder=6; (par||cur.g).add(s); return s; };
  return B; }

function build(key){ if(R.built[key]) return R.built[key];
  const def=window.E3M[key], B=builder(key); def.build(B);
  const box=new THREE.Box3().setFromObject(B.root), c=box.getCenter(V3()), sz=box.getSize(V3());
  const exBox=box.clone(); for(const id in B.parts){ const p=B.parts[id]; if(p.exf) p.exf(1); const pb=new THREE.Box3().setFromObject(p.g); if(p.exf) p.exf(0); if(!pb.isEmpty()){ pb.translate(p.ex); exBox.union(pb); } }
  if(def.cut!=='top') for(const id in B.parts){ const p=B.parts[id], pb=new THREE.Box3().setFromObject(p.g); if(pb.isEmpty()) continue; const pc=pb.getCenter(V3()), ps=pb.getSize(V3());
    const r=Math.max(ps.y,ps.z)/2, ax=Math.abs(pc.y)<0.05&&Math.abs(pc.z)<0.05; p.anchor.copy(ax?V3(pc.x,r*0.62,r*0.62):V3(pc.x,pc.y+ps.y*0.3,pc.z+ps.z*0.3)); }
  const E={key,def,root:B.root,parts:B.parts,spin:B.spin,tick:B.tick,center:c,size:sz,box,exBox,streams:compile(def.streams||[])};
  E.core=def.core??E.streams.findIndex(s=>s.axi&&!(s.alpha<0.5)); E.sec=mkSection(E); E.tubes=mkTubes(E); E.flame=mkFlame(E); E.plume=mkPlume(E);
  /* the gas-path station nearest to each stage label, for its live temperature */
  E.markSt=(def.marks||[]).map(m=>{ if(m[3]<1||m[3]>4||def.cut==='top') return null; const r=Math.hypot(m[1],m[2]); let best=null, bd=0.3; const want=m[3]===1?'in':m[3]===2?'comp':m[3]===3?'burn':null;
    if(want){ const S=E.streams[E.core], i=S?S.pts.findIndex(q=>q.k===want):-1; return i>=0?[E.core,i]:null; }
    E.streams.forEach((S,si)=>{ if(!S.axi||(S.alpha<0.5)) return; S.pts.forEach((q,i)=>{ const d=Math.hypot(q.x-m[0],(q.r-r)*0.6); if(d<bd){ bd=d; best=[si,i]; } }); }); return best; });
  B.root.visible=false; R.sc.add(B.root); R.built[key]=E; return E; }

/* ---------- gas-path streams ---------- */
/* stream: {axi:true, p:[[x,r,key,w,v?]...]} round the axis, or {p:[[x,y,z,key,w,v?]...]} along a 3D line.
   optional: n (particles), sp (speed, units/s at full power), swirl, stacks:[angles], from (point index where the stacks pull starts), gate (key) */
function compile(list){ return list.map(s=>{ const pts=s.p.map(q=>s.axi?{x:q[0],r:q[1],k:q[2],w:q[3]||0.04,v:q[4]||1}:{x:q[0],y:q[1],z:q[2],k:q[3],w:q[4]||0.03,v:q[5]||1});
  const len=[0]; for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i]; const d=s.axi?Math.hypot(b.x-a.x,b.r-a.r):Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z); len.push(len[i-1]+d/((a.v+b.v)/2)); }
  return Object.assign({},s,{pts,len,tot:len[len.length-1],T:pts.map(()=>288)}); }); }
function seg(S,u){ const L=u*S.tot; let i=1; while(i<S.len.length-1&&S.len[i]<L) i++; const f=clamp((L-S.len[i-1])/((S.len[i]-S.len[i-1])||1),0,1); return [i-1,f]; }
const _c=[0,0,0];
function place(S,u,th,j,k,out){ const [i,f]=seg(S,u), a=S.pts[i], b=S.pts[i+1]||a;
  if(S.axi){ const x=lerp(a.x,b.x,f), r=Math.max(0,lerp(a.r,b.r,f)+j*lerp(a.w,b.w,f)); let t=th;
    if(S.stacks&&i>=S.from){ const tgt=S.stacks.reduce((best,s)=>Math.abs(angDiff(s,th))<Math.abs(angDiff(best,th))?s:best,S.stacks[0]); const g=clamp((i-S.from+f)/(S.pts.length-1-S.from),0,1); t=th+angDiff(tgt,th)*Math.min(1,g*1.6+0.25); }
    out.set(x,r*Math.cos(t),r*Math.sin(t)); }
  else { const w=lerp(a.w,b.w,f); out.set(lerp(a.x,b.x,f),lerp(a.y,b.y,f)+j*w,lerp(a.z,b.z,f)+k*w); }
  return lerp(S.T[i],S.T[i+1]??S.T[i],f); }
const angDiff=(a,b)=>{ let d=a-b; while(d>Math.PI) d-=TAU; while(d<-Math.PI) d+=TAU; return d; };

let PART=[];
function seedFlow(E){ PART=[]; const tot=E.streams.reduce((s,x)=>s+(x.n||400),0), f=Math.min(1,R.flowPts.n/Math.max(1,tot))*(R.W&&R.W<640?0.7:1);
  E.streams.forEach((S,idx)=>{ const m=Math.round((S.n||400)*f); for(let i=0;i<m;i++) { const sec=!!S.axi&&!top(E)&&!S.stacks&&Math.random()<0.72; PART.push({s:idx,u:Math.random(),sec,th:sec?Math.random()*Math.PI/2:Math.random()*TAU,j:Math.random()-0.5,k:Math.random()-0.5,sz:0.6+Math.random()*0.7}); } });
  R.flowPts.g.setDrawRange(0,PART.length); R.flowLn.g.setDrawRange(0,PART.length*2); seedFire(E); }
const _p=V3(), _q=V3();
function stepFlow(E,dt,run){ const F=R.flowPts, LN=R.flowLn, on=R.flow&&R.o.state().mode==='walk'; F.obj.visible=on&&PART.length>0; LN.obj.visible=F.obj.visible&&!reduce;
  { const son=on&&R.cut, sv=(R.slow?0.16:1)*(0.18+0.82*(run.pwr||0)), tr=R.step>=0&&E.def.tour[R.step].trace, kp=tr?tr[0]:-1; R.secT=(R.secT||0)+dt*sv;
    (E.sec||[]).forEach(q=>{ q.mesh.visible=son; q.mat.uniforms.t.value=R.secT*(q.S.sp||1.2)*q.mat.uniforms.k.value; });
    (E.tubes||[]).forEach(q=>{ const S=q.S, gate=S.gate?(run.gates[S.gate]??0):1; q.mesh.visible=on&&gate>0.02; q.mat.uniforms.t.value=R.secT*(S.sp||1.2)*q.mat.uniforms.k.value; q.mat.uniforms.op.value=(S.alpha||1)*Math.min(1,gate*1.6)*(kp>=0&&q.si!==kp&&!S.gate?0.4:1); if(q.xr){ q.xr.visible=q.mesh.visible; q.xr.material.uniforms.op.value=q.mat.uniforms.op.value*0.42; } });
    (E.plume||[]).forEach(q=>{ const T=q.S.T[q.iT]||288, heat=clamp((T-300)/520,0.1,1); tcol(T,_c); q.mat.uniforms.col.value.setRGB(_c[0],_c[1],_c[2]); q.mat.uniforms.op.value=on?0.5*heat*(0.25+0.75*(run.pwr||0)):0; q.mat.uniforms.t.value=R.secT*3; q.mesh.visible=on; });
    stepFire(E,dt,run,on); }
  if(!F.obj.visible) return;
  const sp=(R.slow?0.16:1)*(0.18+0.82*run.pwr), base=(E.def.psize||0.028)*1.35, qc=R.cut&&!top(E), ts=R.step>=0&&E.def.tour[R.step].trace, keep=ts?ts[0]:-1;
  for(let n=0;n<PART.length;n++){ const q=PART[n], S=E.streams[q.s], gate=S.gate?run.gates[S.gate]??0:1;
    q.u+=dt*sp*(S.sp||1.2)/S.tot*gate; if(q.u>=1){ q.u-=1; q.th=q.sec?Math.random()*Math.PI/2:Math.random()*TAU; q.j=Math.random()-0.5; q.k=Math.random()-0.5; }
    if(S.swirl){ q.th+=dt*sp*S.swirl; if(q.sec&&qc&&q.th>Math.PI/2) q.th-=Math.PI/2; }
    const T=place(S,q.u,q.th,q.j,q.k,_p); F.P[n*3]=_p.x; F.P[n*3+1]=_p.y; F.P[n*3+2]=_p.z;
    tcol(T,_c); F.C[n*3]=_c[0]; F.C[n*3+1]=_c[1]; F.C[n*3+2]=_c[2];
    F.S[n]=base*q.sz*(S.size||1); F.A[n]=(S.alpha||0.9)*Math.min(1,q.u*25)*Math.min(1,(1-q.u)*14)*(keep>=0&&q.s!==keep&&!S.gate?0.3:1);
    if(LN.obj.visible){ const du=0.075*(0.35+0.65*sp/(R.slow?0.16:1))*gate/S.tot, u2=Math.max(0,q.u-du), o=n*6;
      place(S,u2,q.th-(S.swirl?S.swirl*du*S.tot/(S.sp||1.2):0),q.j,q.k,_q);
      LN.P[o]=_p.x; LN.P[o+1]=_p.y; LN.P[o+2]=_p.z; LN.P[o+3]=_q.x; LN.P[o+4]=_q.y; LN.P[o+5]=_q.z;
      LN.C[o]=LN.C[o+3]=_c[0]; LN.C[o+1]=LN.C[o+4]=_c[1]; LN.C[o+2]=LN.C[o+5]=_c[2]; LN.A[n*2]=F.A[n]*0.75; LN.A[n*2+1]=0; } }
  if(LN.obj.visible){ LN.g.attributes.position.needsUpdate=true; LN.g.attributes.color.needsUpdate=true; LN.g.attributes.alpha.needsUpdate=true; }
  F.g.attributes.position.needsUpdate=true; F.g.attributes.color.needsUpdate=true; F.g.attributes.size.needsUpdate=true; F.g.attributes.alpha.needsUpdate=true; }
/* the tracer: one bright parcel of air, with a tail, moving through the part of the path the current step is about */
const TRC={u:0,hist:[]};
function stepTracer(E,dt){ const T=R.tracer, st=R.step>=0&&E.def.tour[R.step], on=st&&st.trace&&R.o.state().mode==='walk'&&!reduce; T.obj.visible=!!on; if(!on){ TRC.hist=[]; return; }
  const [si,i0,i1]=st.trace, S=E.streams[si]; if(!S){ T.obj.visible=false; return; }
  const u0=S.len[i0]/S.tot, u1=S.len[Math.min(i1,S.len.length-1)]/S.tot, dur=Math.max(2.2,(u1-u0)*S.tot*2.2);
  TRC.u+=dt/dur; if(TRC.u>1.35){ TRC.u=0; TRC.hist=[]; }
  const u=lerp(u0,u1,Math.min(1,TRC.u)), th=E.def.traceTh??0.78; const K=place(S,u,th,0,0,_p);
  if(TRC.u<=1){ TRC.hist.unshift([_p.x,_p.y,_p.z,K]); if(TRC.hist.length>60) TRC.hist.pop(); } else if(TRC.hist.length) TRC.hist.pop();
  const n=TRC.hist.length, fade=TRC.u>1?Math.max(0,1-(TRC.u-1)/0.35):1; T.g.setDrawRange(0,n);
  for(let k=0;k<n;k++){ const h=TRC.hist[k]; T.P[k*3]=h[0]; T.P[k*3+1]=h[1]; T.P[k*3+2]=h[2]; tcol(h[3],_c); const w=k?0.25:0; T.C[k*3]=lerp(_c[0],1,w); T.C[k*3+1]=lerp(_c[1],1,w); T.C[k*3+2]=lerp(_c[2],1,w);
    T.S[k]=(E.def.psize||0.028)*(k?2.6*(1-k/n):5.2); T.A[k]=(k?0.75*(1-k/n):1)*fade; }
  T.g.attributes.position.needsUpdate=true; T.g.attributes.color.needsUpdate=true; T.g.attributes.size.needsUpdate=true; T.g.attributes.alpha.needsUpdate=true; }

/* ======================= camera ======================= */
const CAM={tgt:V3(),az:55,el:22,dist:6,goal:null,user:0};
function camPos(){ const a=CAM.az*D2R, e=CAM.el*D2R; R.cam.position.set(CAM.tgt.x-Math.cos(e)*Math.cos(a)*CAM.dist,CAM.tgt.y+Math.sin(e)*CAM.dist,CAM.tgt.z+Math.cos(e)*Math.sin(a)*CAM.dist); R.cam.lookAt(CAM.tgt); }
function camGo(g,inst){ const E=R.cur; const t=V3(g[0],g[1],g[2]).add(E.root.position); const goal={tgt:t,az:g[3],el:g[4],dist:g[5]*(R.W<640?1.35:1)};
  if(inst||reduce){ CAM.tgt.copy(goal.tgt); CAM.az=goal.az; CAM.el=goal.el; CAM.dist=goal.dist; CAM.goal=null; } else CAM.goal=goal; R.need=true; }
function camHome(inst){ const E=R.cur; if(!E) return; const ap=R.o.state().mode==='apart', h=E.def.home||[0,0,0,52,20];
  const b=ap?E.exBox:E.box, c=b.getCenter(V3()), sz=b.getSize(V3()), asp=Math.max(1,(R.W||800)/(R.H||480));
  const span=Math.max(sz.x/Math.min(asp,1.7)*1.25,sz.y,sz.z)*(E.def.fit||1.0);
  camGo([c.x+h[0],c.y+h[1],c.z+h[2],ap?(E.def.apAz??h[3]):h[3],ap?(E.def.apEl??h[4]):h[4],span*(ap?2.2:2.45)],inst); }
function camStep(dt){ if(!CAM.goal) return false; const k=1-Math.exp(-dt*3.4), G=CAM.goal;
  CAM.tgt.lerp(G.tgt,k); CAM.az+=angDiff(G.az*D2R,CAM.az*D2R)/D2R*k; CAM.el=lerp(CAM.el,G.el,k); CAM.dist=lerp(CAM.dist,G.dist,k);
  if(CAM.tgt.distanceTo(G.tgt)<0.002&&Math.abs(G.dist-CAM.dist)<0.004&&Math.abs(angDiff(G.az*D2R,CAM.az*D2R))<0.002&&Math.abs(G.el-CAM.el)<0.05) CAM.goal=null; return true; }

/* ---------- pointer ---------- */
function orbitInit(cv){ const P=new Map(); let down=null, pinch=null, lastHover=0;
  const rel=e=>{ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture(e.pointerId); P.set(e.pointerId,[e.clientX,e.clientY]); CAM.user=performance.now(); CAM.goal=null;
    if(P.size===1) down={x:e.clientX,y:e.clientY,t:performance.now(),b:e.button,sh:e.shiftKey||e.button===2,moved:false};
    if(P.size===2){ const [a,b]=[...P.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}; if(down) down.moved=true; } });
  cv.addEventListener('pointermove',e=>{ if(!P.has(e.pointerId)){ if(e.pointerType==='mouse'&&R.o.state().mode==='apart'){ const now=performance.now(); if(now-lastHover>60){ lastHover=now; const id=pick(...rel(e)); cv.style.cursor=id?'pointer':'grab'; R.o.hover&&R.o.hover(id); } } return; }
    const prev=P.get(e.pointerId); P.set(e.pointerId,[e.clientX,e.clientY]); const dx=e.clientX-prev[0], dy=e.clientY-prev[1];
    if(P.size===2&&pinch){ const [a,b]=[...P.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), m=[(a[0]+b[0])/2,(a[1]+b[1])/2]; zoom(pinch.d/d); pan(m[0]-pinch.m[0],m[1]-pinch.m[1]); pinch={d,m}; }
    else if(down){ if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>4) down.moved=true; if(down.sh) pan(dx,dy); else { CAM.az+=dx*0.35; CAM.el=clamp(CAM.el+dy*0.3,-70,80); } }
    R.need=true; CAM.user=performance.now(); });
  const up=e=>{ P.delete(e.pointerId); if(P.size<2) pinch=null;
    if(down&&!down.moved&&P.size===0&&performance.now()-down.t<450&&e.type==='pointerup'){ const id=pick(...rel(e)); R.o.pick&&R.o.pick(id,R.o.state().mode); }
    if(P.size===0) down=null; };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('dblclick',()=>{ camHome(); });
  cv.addEventListener('pointerleave',()=>{ if(R.o.state().mode==='apart') R.o.hover&&R.o.hover(null); });
  let armed=0; cv.addEventListener('pointerdown',()=>{ armed=performance.now(); });
  cv.addEventListener('wheel',e=>{ const now=performance.now(); if(document.fullscreenElement||now-armed<6000||now-CAM.user<6000){ e.preventDefault(); zoom(Math.exp(e.deltaY*0.0012)); CAM.goal=null; CAM.user=now; R.need=true; }
    else showHint(L(t2('Click the model first, then scroll to zoom','Klikk på modellen først, og rull for å zoome'))); },{passive:false});
  cv.addEventListener('keydown',e=>{ const k=e.key; let h=true; if(k==='ArrowLeft') CAM.az-=6; else if(k==='ArrowRight') CAM.az+=6; else if(k==='ArrowUp') CAM.el=clamp(CAM.el+5,-70,80); else if(k==='ArrowDown') CAM.el=clamp(CAM.el-5,-70,80); else if(k==='+'||k==='=') zoom(0.88); else if(k==='-') zoom(1.13); else if(k==='0') camHome(); else h=false; if(h){ e.preventDefault(); CAM.goal=null; R.need=true; } }); }
function zoom(f){ const E=R.cur; const mx=E?Math.max(E.size.x,E.size.y)*4:20; CAM.dist=clamp(CAM.dist*f,0.25,mx); }
function pan(dx,dy){ const s=CAM.dist*0.0016*(700/Math.max(300,R.H||500)); const right=V3().setFromMatrixColumn(R.cam.matrix,0), upv=V3().setFromMatrixColumn(R.cam.matrix,1); CAM.tgt.addScaledVector(right,-dx*s).addScaledVector(upv,dy*s); }
let hintT=0; function showHint(s,ms){ R.hint.textContent=s; R.hint.classList.add('on'); clearTimeout(hintT); hintT=setTimeout(()=>R.hint.classList.remove('on'),ms||1800); }

/* ---------- picking (ignores what the cutaway has removed) ---------- */
const ray=new THREE.Raycaster();
function clipped(p){ if(!R.cut) return false; return R.clip.every(pl=>pl.distanceToPoint(p)<0); }
function pick(x,y){ const E=R.cur; if(!E) return null; ray.setFromCamera({x:x/R.W*2-1,y:-(y/R.H)*2+1},R.cam);
  const hits=ray.intersectObject(E.root,true); for(const h of hits){ if(h.object.userData.cap) continue; const id=h.object.userData.part; if(!id) continue; const p=E.parts[id]; if(!p.noclip&&clipped(h.point)) continue; if(p.nopick) return null; return id; } return null; }

/* ======================= state per frame ======================= */
function L(o){ return R.o.L(o); }
function setCut(on){ R.cut=on; clipFollow(); R.need=true; }
function show(key){ const E=build(key); if(R.cur&&R.cur!==E) R.cur.root.visible=false; R.cur=E; E.root.visible=true;
  E.root.position.set(-E.center.x,-E.center.y,-E.center.z);
  R.shadow.position.set(0,-E.size.y*0.5-0.081,0); R.shadow.scale.set(E.size.x*1.6,Math.max(E.size.z,E.size.y)*1.6,1); R.shadow.material.opacity=0.38;
  { const d=Math.max(E.exBox.getSize(V3()).length(),E.size.length())*0.62, k=R.key, c=k.shadow.camera; k.position.set(-4,7,6).normalize().multiplyScalar(d*2.4); k.target.position.set(0,0,0);
    c.left=-d; c.right=d; c.top=d; c.bottom=-d; c.near=0.1; c.far=d*5; c.updateProjectionMatrix(); R.floor.position.set(0,-E.size.y*0.5-0.08,0); R.floor.scale.set(d*6,d*6,1); R.shN=0;
    if(E.flame) R.fireL.position.copy(E.flame.mid).add(E.root.position); R.fireL.distance=E.size.x*0.42; R.fireL.intensity=0; }
  /* clip planes live in world space: move them with the root so the cut stays on the engine axis */
  setCut(R.cut); seedFlow(E); temps(E,R.o.state().M); R.slowN=0; R.slowT=0; R.settle=1.2; R.step=-1; TRC.hist=[]; camHome(true); R.dirtyUI=true; }
function clipFollow(){ const E=R.cur; if(!E) return; const o=E.root.position, q=E.def.cut==='top';
  if(!R.cut){ R.clip[0].constant=1e4; R.clip[1].constant=1e4; return; }
  if(q){ R.clip[0].set(V3(0,-1,0),(E.def.cutY||0)+o.y); R.clip[1].set(V3(0,0,-1),-1e4); }
  else { R.clip[0].set(V3(0,-1,0),o.y); R.clip[1].set(V3(0,0,-1),o.z); } }

function apply(st,dt){ const E=R.cur; if(!E) return;
  /* explode */
  const e=st.mode==='apart'?st.e:0; for(const id in E.parts){ const p=E.parts[id]; p.g.position.copy(p.ex).multiplyScalar(e); if(p.exf) p.exf(e); if(p.exa) p.exa(e); }
  /* highlight: selection dims the rest; hover glows */
  const heat=st.mode==='walk'&&st.run?(st.run.fire||0)*(0.4+0.6*(st.run.pwr||0))*0.55:0;
  const sel=st.mode==='apart'?st.sel:null, hov=st.mode==='apart'?st.hov:null, tourIds=st.mode==='walk'&&R.step>=0?(E.def.tour[R.step].p||[]):null, pulse=0.5+0.5*Math.sin(R.t*3.2);
  for(const id in E.parts){ const p=E.parts[id], dim=(sel&&sel!==id)||(tourIds&&tourIds.length&&!tourIds.includes(id)&&E.def.dimTour!==false), hl=sel===id||hov===id||(tourIds&&tourIds.includes(id));
    const col=new THREE.Color(SC[p.st]);
    p.list.forEach(m=>{ const b=m.userData.base; const want=dim?(sel?0.16:0.42):1;
      if(sel){ if(m.transparent!==(want<1)){ m.transparent=want<1; m.depthWrite=want>=1; m.needsUpdate=true; } m.opacity=want; m.color.copy(b.color); }
      else { if(m.transparent){ m.transparent=false; m.depthWrite=true; m.opacity=1; m.needsUpdate=true; } m.color.copy(b.color).multiplyScalar(dim?0.5:1); }
      m.emissive.copy(b.em); if(heat&&m.userData.heat) m.emissive.setRGB(0.95,0.2,0.025).multiplyScalar(m.userData.heat*heat); if(hl) m.emissive.copy(col).multiplyScalar(sel===id?0.2:tourIds?0.1+0.12*pulse:0.16); }); }
  /* spin */
  const run=st.run||{};
  const sf=(R.slow?0.12:1)*(st.mode==='walk'&&!reduce?1:0);
  E.spin.forEach(g=>{ const w=run[g.userData.spool]||0; if(w) g.rotation.x-=dt*w*sf*TAU; });
  E.tick.forEach(f=>f(dt*sf,run,st,R.t));
  clipFollow(); }

/* ======================= labels ======================= */
const _v=V3();
/* the callouts of the open step: def.fine rows [x,y,z,stage,name,text,part] whose part belongs to the step */
function fineOf(E){ const s=R.step>=0?E.def.tour[R.step]:null; if(!s||!E.def.fine) return []; const out=[]; E.def.fine.forEach((f,i)=>{ const at=f[7]!=null?f[7]:E.def.tour.findIndex(t=>(t.p||[]).includes(f[6])); if(at===R.step) out.push({f,i,ch:String.fromCharCode(97+out.length)}); }); return out; }
function tagsUI(){ const E=R.cur, st=R.o.state(); if(!E) return;
  let h=''; const fine=st.mode==='walk'?fineOf(E):[];
  if(st.mode==='apart'){ (E.def.order||Object.keys(E.parts)).forEach(id=>{ const p=E.parts[id], q=R.o.partInfo(id); if(!p||!q) return; h+=`<button type="button" class="e3tag ap${st.sel===id?' on':''}" data-p="${id}" style="--c:${SC[p.st]}"><b>${q.letter||''}</b><span>${L(q.s||q.n)}</span></button>`; }); }
  else if(R.labels&&fine.length){ fine.forEach(q=>{ h+=`<button type="button" class="e3tag fn" data-f="${q.i}" style="--c:${SC[q.f[3]]}"><b>${q.ch}</b><span>${L(q.f[4])}</span></button>`; });
    (E.def.live||[]).forEach((m,i)=>{ h+=`<span class="e3tag lv" data-l="${i}" style="--c:${SC[m[3]||3]}"><span></span></span>`; }); }
  else if(R.labels){ (E.def.marks||[]).forEach((m,i)=>{ h+=`<button type="button" class="e3tag mk" data-m="${i}" style="--c:${SC[m[3]]}"><b>${m[3]}</b><span>${L(m[4])}</span><em></em></button>`; });
    (E.def.live||[]).forEach((m,i)=>{ h+=`<span class="e3tag lv" data-l="${i}" style="--c:${SC[m[3]||3]}"><span></span></span>`; }); }
  R.tags.innerHTML=h; R.dirtyUI=false; }
function tagsPos(){ const E=R.cur, st=R.o.state(); if(!E) return; const W=R.W, H=R.H;
  R.tags.querySelectorAll('.e3tag').forEach(el=>{ let p;
    if(el.dataset.p){ const P=E.parts[el.dataset.p]; p=_v.copy(P.anchor).add(P.g.position).add(E.root.position); if(P.aoff) p.add(P.aoff); }
    else if(el.dataset.m){ const m=E.def.marks[+el.dataset.m]; p=_v.set(m[0],m[1],m[2]).add(E.root.position); }
    else if(el.dataset.f){ const m=E.def.fine[+el.dataset.f]; p=_v.set(m[0],m[1],m[2]).add(E.root.position); }
    else { const m=E.def.live[+el.dataset.l]; p=_v.set(m[0],m[1],m[2]).add(E.root.position); const s=m[4](st.run||{},st,R.t); el.firstChild.textContent=s?L(s):''; el.style.display=s&&st.mode==='walk'?'':'none'; if(s&&s.c!=null) el.style.setProperty('--c',SC[s.c]); }
    p.project(R.cam); const x=(p.x+1)/2*W, y=(1-p.y)/2*H, vis=p.z<1&&x>-40&&x<W+40&&y>-20&&y<H+20; el._x=Math.round(x); el._y=Math.round(y); el.style.transform=`translate(${el._x}px,${el._y}px)`; el.style.visibility=vis?'':'hidden'; });
  /* spread apart labels vertically so they do not sit on top of each other */
  { const els=[...R.tags.querySelectorAll('.e3tag')].filter(el=>el.style.display!=='none'&&el.style.visibility!=='hidden').map(el=>({el,x:el._x,y:el._y,h:24,w:el.offsetWidth||90})).sort((a,b)=>a.y-b.y);
    for(let i=0;i<els.length;i++) for(let j=0;j<i;j++){ const a=els[j], b=els[i]; if(b.x<a.x+a.w+6&&a.x<b.x+b.w+6&&b.y-a.y<a.h) b.y=a.y+a.h; }
    els.forEach(o=>{ o.el.style.transform=`translate(${o.x}px,${o.y}px)`; }); } }

/* ======================= tools and the walk panel ======================= */
function toolsUI(){ const st=R.o.state(), w=st.mode==='walk', E=R.cur;
  const B=(k,on,t,title)=>`<button type="button" data-k="${k}" class="${on?'on':''}" aria-pressed="${!!on}" title="${L(title||t)}">${L(t)}</button>`;
  R.tools.innerHTML=B('cut',R.cut,t2('Cutaway','Snitt'),t2('Cut a quarter away to see inside','Skjær bort en firedel for å se inn'))
    +(w?B('flow',R.flow,t2('Airflow','Luftstrøm'))+B('slow',R.slow,t2('Slow motion','Sakte film'))+B('lab',R.labels,t2('Labels','Merker')):'')
    +B('home',false,t2('Reset view','Tilbakestill visning'))+B('shot',false,t2('4K image','4K-bilde'),t2('Save the view as a 3840-pixel image','Lagre visningen som et bilde på 3840 piksler'))+B('fs',!!document.fullscreenElement,t2('Full screen','Fullskjerm'));
  R.cv.setAttribute('aria-label',L(t2('3D model of the ','3D-modell av '))+L(E?E.def.title:t2('engine','motoren'))+'. '+L(t2('Drag to turn, pinch or scroll to zoom, double-click to reset.','Dra for å snu, klyp eller rull for å zoome, dobbeltklikk for å tilbakestille.'))); }
function onTool(e){ const b=e.target.closest('button'); if(!b) return; const k=b.dataset.k;
  if(k==='cut') setCut(!R.cut); else if(k==='flow') R.flow=!R.flow; else if(k==='slow') R.slow=!R.slow; else if(k==='lab'){ R.labels=!R.labels; R.dirtyUI=true; }
  else if(k==='home') camHome(); else if(k==='shot') snap(); else if(k==='fs'){ const t=R.o.fsEl||R.host; if(document.fullscreenElement) document.exitFullscreen(); else if(t.requestFullscreen) t.requestFullscreen().catch(()=>{}); setTimeout(()=>{ resize(); toolsUI(); },250); }
  toolsUI(); R.need=true; }
/* the 4K image. The model is drawn as tiles no larger than the canvas already is and put together on a 2D canvas,
   so the graphics memory in use never grows (one 3840-pixel WebGL surface is more than a phone will give a page) */
function snap(){ const rd=R.rd, E=R.cur; if(!rd||!E||R.snapBusy) return; R.snapBusy=true; closeSave(); showHint(L(t2('Making the 4K image …','Lager 4K-bildet …')),30000);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ const cam=R.cam, cv=R.cv, cw=cv.width, ch=cv.height; let W=3840, H=Math.round(W*ch/cw/2)*2; if(H>W){ H=3840; W=Math.round(H*cw/ch/2)*2; }
    const k=H/Math.max(1,R.H), name='nordap-'+E.key+'-4k.png';
    let out=null, ok=false;
    try{ out=document.createElement('canvas'); out.width=W; out.height=H; const g=out.getContext('2d'); if(!g) throw new Error('2d');
      R.flowPts.mat.uniforms.px.value=H; R.tracer.mat.uniforms.px.value=H; R.firePts.mat.uniforms.px.value=H; R.flowPts.mat.uniforms.mx.value=5.5*k; R.tracer.mat.uniforms.mx.value=20*k; R.firePts.mat.uniforms.mx.value=34*k; R.capU.hp.value=4.5*k;
      rd.setClearColor(0x141d26,1); rd.shadowMap.needsUpdate=true;
      for(let y=0;y<H;y+=ch) for(let x=0;x<W;x+=cw){ cam.setViewOffset(W,H,x,y,cw,ch); R.capU.ho.value=x+(H-y-ch); rd.render(R.sc,cam); g.drawImage(cv,x,y); }
      ok=true; }catch(e){ ok=false; }
    cam.clearViewOffset(); R.capU.ho.value=0; rd.setClearColor(0x000000,0); resize(); R.need=true;
    const fail=()=>{ R.snapBusy=false; if(out){ out.width=out.height=0; } showHint(L(t2('Could not make the image on this device','Kunne ikke lage bildet på denne enheten')),4000); };
    if(!ok) return fail();
    try{ out.toBlob(b=>{ out.width=out.height=0; R.snapBusy=false; if(!b) return fail(); deliver(b,name,W,H); },'image/png'); }catch(e){ fail(); } })); }
function closeSave(){ if(R.saveBox){ R.saveBox.remove(); R.saveBox=null; document.documentElement.style.overflow=R.saveOv||''; } if(R.saveUrl){ const u=R.saveUrl; R.saveUrl=null; setTimeout(()=>URL.revokeObjectURL(u),4000); } }
/* the finished image opens in a viewer over the page: look at it, zoom in, then save, share or download it */
function deliver(blob,name,W,H){ closeSave(); const url=URL.createObjectURL(blob); R.saveUrl=url; let file=null; try{ file=new File([blob],name,{type:'image/png'}); }catch(e){}
  const touch=matchMedia('(pointer:coarse)').matches, share=!!(file&&navigator.canShare&&navigator.canShare({files:[file]})), ttl=L(t2('4K image','4K-bilde'));
  R.hint.classList.remove('on');
  const box=document.createElement('div'); box.className='e3view'; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label',ttl);
  box.innerHTML=`<div class="e3view-bar"><div class="e3view-t"><b>${ttl}</b><span>${W} × ${H}</span></div>
      ${share?`<button type="button" class="btn sm pri" data-a="share">${L(t2('Save or share','Lagre eller del'))}</button>`:''}
      <a class="btn sm${share?'':' pri'}" href="${url}" download="${name}">${L(t2('Download','Last ned'))}</a>
      ${touch?'':`<a class="btn sm" href="${url}" target="_blank" rel="noopener">${L(t2('Open in new tab','Åpne i ny fane'))}</a>`}
      <button type="button" class="btn sm" data-a="x">${L(t2('Close','Lukk'))}</button></div>
    <div class="e3view-im" data-a="bg"><img src="${url}" alt="${L(t2('The 3D model of the engine as a still image','3D-modellen av motoren som stillbilde'))}" data-a="zoom"></div>
    <p class="e3view-tip">${L(touch?t2('Tap the image for full size. Hold a finger on it to save it to Photos.','Trykk på bildet for full størrelse. Hold fingeren på det for å lagre det i Bilder.'):t2('Click the image to see it at full size.','Klikk på bildet for å se det i full størrelse.'))}</p>`;
  box.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a;
    if(a==='x') closeSave(); else if(a==='share') navigator.share({files:[file]}).catch(()=>{});
    else if(a==='zoom'){ const im=box.querySelector('.e3view-im'), on=im.classList.toggle('z'); if(on){ const r=e.target.getBoundingClientRect(), fx=(e.clientX-r.left)/Math.max(1,r.width), fy=(e.clientY-r.top)/Math.max(1,r.height); requestAnimationFrame(()=>{ im.scrollLeft=fx*im.scrollWidth-im.clientWidth/2; im.scrollTop=fy*im.scrollHeight-im.clientHeight/2; }); } } });
  R.saveOv=document.documentElement.style.overflow; document.documentElement.style.overflow='hidden';
  (document.fullscreenElement||document.body).appendChild(box); R.saveBox=box; const x=box.querySelector('[data-a="x"]'); if(x) x.focus({preventScroll:true}); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&R.saveBox){ e.preventDefault(); closeSave(); } });
document.addEventListener('fullscreenchange',()=>{ if(R.rd){ setTimeout(resize,60); toolsUI(); } });

function walkUI(){ const st=R.o.state(), E=R.cur; if(!E) return; const w=st.mode==='walk'; R.walk.hidden=!w; if(!w) return;
  const T=E.def.tour, i=R.step, s=i>=0?T[i]:null, n=T.length;
  const rail=T.map((x,k)=>`<button type="button" data-s="${k}" class="${k===i?'on':''}${k<i?' past':''}" style="--c:${SC[x.st]}" aria-label="${L(t2('Step','Steg'))} ${k+1}: ${L(x.t)}"><b>${x.st}</b></button>`).join('');
  let body;
  if(!s) body=`<div class="e3w-h"><span class="e3w-k">${L(t2('Follow the air','Følg luften'))} · ${L(E.def.title)}</span></div><p class="e3w-t">${L(E.def.intro)}</p><div class="e3w-v" id="e3wv"></div>`;
  else body=`<div class="e3w-h"><span class="e3w-k">${L(t2('Step','Steg'))} ${i+1} ${L(t2('of','av'))} ${n}</span><span class="e3w-st" style="--c:${SC[s.st]}"><b>${s.st}</b>${L(SN[s.st])}</span></div><h4>${L(s.t)}</h4><p class="e3w-t">${L(s.d)}</p>${s.x?`<p class="e3w-x">${L(s.x)}</p>`:''}<div class="e3w-v" id="e3wv"></div>${(q=>q.length?`<dl class="e3w-f" aria-label="${L(t2('Parts in this step','Deler i dette steget'))}">${q.map(o=>`<div data-f="${o.i}" style="--c:${SC[o.f[3]]}"><dt><b>${o.ch}</b>${L(o.f[4])}</dt><dd>${L(o.f[5])}</dd></div>`).join('')}</dl>`:'')(fineOf(E))}`;
  const top=E.def.cut==='top', ck=top?t2('Cylinder 1: pressure through the four strokes','Sylinder 1: trykket gjennom de fire taktene'):t2('Temperature and pressure along the gas path','Temperatur og trykk langs gasstrømmen');
  R.walk.innerHTML=`<div class="e3w-rail" role="tablist" aria-label="${L(t2('Steps along the gas path','Steg langs gasstrømmen'))}">${rail}</div><div class="e3w-g"><div class="e3w-b">${body}</div><figure class="e3w-cw"><figcaption>${L(ck)}</figcaption><canvas id="e3wc" class="e3w-c" role="img" aria-label="${L(ck)}"></canvas><p class="e3w-cn">${L(top?t2('Simplified Otto cycle from the lab model (compression ratio 8.5). The dot is cylinder 1 right now.','Forenklet Otto-syklus fra labmodellen (kompresjonsforhold 8,5). Prikken er sylinder 1 akkurat nå.'):t2('From the lab’s simplified cycle model: it shows the trend, not data for one engine type. Pressure is relative to the inlet.','Fra labens forenklede syklusmodell: den viser trenden, ikke data for én motortype. Trykket er relativt til innløpet.'))}</p></figure></div>
    <div class="e3w-n"><button type="button" class="btn sm" data-a="prev" ${i<0?'disabled':''}>← ${L(t2('Back','Tilbake'))}</button>
    <button type="button" class="btn sm pri" data-a="${i<0?'start':'next'}" ${i>=n-1?'disabled':''}>${L(i<0?t2('Start the walk-through','Start gjennomgangen'):t2('Next','Neste'))} →</button>
    <button type="button" class="btn sm" data-a="play" aria-pressed="${R.play}">${L(R.play?t2('Pause','Pause'):t2('Play all','Spill av alt'))}</button>
    ${i>=0?`<button type="button" class="btn sm" data-a="end">${L(t2('Whole engine','Hele motoren'))}</button>`:''}</div>`;
  vals(); chart(); }
function vals(){ const v=R.walk.querySelector('#e3wv'); if(!v) return; const E=R.cur, s=R.step>=0?E.def.tour[R.step]:{v:E.def.v}; if(!s||!s.v){ v.innerHTML=''; return; }
  const st=R.o.state(), rows=s.v(st.M||{},st.run||{},L); v.innerHTML=rows.map(([k,x,c])=>`<span><i>${L(k)}</i><b${c?` style="color:${c}"`:''}>${x}</b></span>`).join(''); }
function onWalk(e){ const b=e.target.closest('button'); if(!b) return; const E=R.cur, n=E.def.tour.length;
  if(b.dataset.s!=null){ go(+b.dataset.s); return; }
  const a=b.dataset.a; if(a==='prev') go(R.step-1); else if(a==='next'||a==='start') go(R.step+1); else if(a==='end'){ R.play=false; go(-1); }
  else if(a==='play'){ R.play=!R.play; R.playT=0; if(R.play&&(R.step<0||R.step>=n-1)) go(0); else walkUI(); } }
function go(i){ const E=R.cur; if(!E) return; const n=E.def.tour.length; i=clamp(i,-1,n-1); R.step=i; TRC.u=0; TRC.hist=[]; R.playT=0;
  if(i<0){ camHome(); R.slow=false; } else { const s=E.def.tour[i]; if(s.cam){ const c=s.cam.slice(); c[5]*=E.def.camK||1.85; if(E.def.cut!=='top') c[3]=clamp(c[3],22,66); camGo(c); } if(s.slow!=null) R.slow=s.slow; if(R.o.onStep) R.o.onStep(s); }
  if(i>=n-1&&R.play){ R.play=false; } R.dirtyUI=true; walkUI(); toolsUI(); R.need=true; }

/* ======================= loop ======================= */
let uiT=0;
function loop(ts){ requestAnimationFrame(loop); if(!R.on||document.hidden) { R.last=ts; return; }
  R.rawMs=R.last?ts-R.last:16; const dt=Math.min(0.05,(ts-R.last)/1000||0.016); R.last=ts; R.t+=dt;
  const st=R.o.state(); if(st.vis===false) return; const key=st.type==='tp'&&st.lay==='dir'?'tpd':st.type;
  if(!R.cur||R.cur.key!==key){ R.mode=st.mode; show(key); toolsUI(); walkUI(); }
  if(R.mode!==st.mode){ R.mode=st.mode; R.dirtyUI=true; R.play=false; if(st.mode!=='walk') R.step=-1; toolsUI(); camHome(); walkUI(); }
  if(R.dirtyUI) { tagsUI(); }
  const E=R.cur;
  /* play: advance after the step's time */
  if(R.play&&R.step>=0){ R.playT+=dt; if(R.playT>(E.def.tour[R.step].dur||7)) go(R.step+1); }
  apply(st,dt); camStep(dt); camPos();
  const run=st.run||{}; run.gates=run.gates||{};
  stepFlow(E,dt,run); stepTracer(E,dt);
  /* shadows: every frame while it is cheap, otherwise now and then */
  R.shN=(R.shN||0)+1; if(R.shN<3||(R.frameMs||16)<15||R.shN%10===0) R.rd.shadowMap.needsUpdate=true;
  R.rd.render(R.sc,R.cam); tagsPos();
  /* keep it smooth: if frames stay slow, give up resolution rather than frame rate */
  { const ms=R.rawMs||16; R.frameMs=lerp(R.frameMs||16,ms,0.08); if(R.settle>0) R.settle-=dt; else { R.slowT+=dt; if(ms>25) R.slowN++; if(R.slowT>1.6){ if(R.slowN>R.slowT*24&&(R.prK||1)>0.42){ R.prK=(R.prK||1)*0.8; resize(); R.settle=0.8; } R.slowN=0; R.slowT=0; } } }
  if(top(E)) chart();
  uiT+=dt; if(uiT>0.3){ uiT=0; vals(); temps(E,st.M); markVals(E); if(!top(E)) chart(); } }
const top=E=>E.def.cut==='top';
function temps(E,M){ const s={}; ((M&&M.stations)||[]).forEach(([k,v])=>{ s[k]=v; }); if(s.fan==null) s.fan=s.in; if(s.hpt==null) s.hpt=s.itt??s.burn; if(s.egt==null) s.egt=s.itt??s.exh; if(s.itt==null) s.itt=s.egt??s.burn;
  E.streams.forEach(S=>S.pts.forEach((p,i)=>{ S.T[i]=s[p.k]??288; })); E.st=s; colourSection(E); colourTubes(E); }
const degC=K=>Math.round(K-273.15).toLocaleString(document.documentElement.lang==='no'?'nb-NO':'en-GB')+' °C';
function markVals(E){ if(!E.markSt||R.o.state().mode!=='walk') return; R.tags.querySelectorAll('.e3tag.mk').forEach(el=>{ const q=E.markSt[+el.dataset.m], em=el.lastChild; if(!em||em.tagName!=='EM') return; const t=q?degC(E.streams[q[0]].T[q[1]]):''; if(em.textContent!==t) em.textContent=t; }); }

/* ======================= the process chart ======================= */
/* pressure at each station, relative to the inlet: the compressor ratio follows from the model's own temperature rise,
   the burner loses about 5 %, the turbines take it down to the exhaust pressure ratio and the nozzle to ambient */
function pressures(E,M){ const s=E.st||{}, tp=E.key==='tp'||E.key==='tpd', opr=Math.max(1,Math.pow(Math.max(1,(s.comp||288)/(s.in||288)),1/(tp?0.32:0.31))), pb=opr*0.95, pe=tp?Math.min(pb,1.08):Math.min(pb,Math.max(1,M.epr||1.2)), mid=Math.sqrt(pb*pe);
  return {in:1,fan:null,comp:opr,burn:pb,hpt:mid,itt:mid,egt:pe,exh:1}; }
const SECN={fan:t2('Fan','Fan'),comp:t2('Compressor','Kompressor'),burn:t2('Combustor','Brennkammer'),hpt:t2('HP turbine','HP-turbin'),itt:t2('Compressor turbine','Kompressorturbin'),egt:t2('LP turbine','LP-turbin'),exh:t2('Nozzle','Dyse')};
const SECJ={egt:t2('Turbine','Turbin')}, SECT={exh:t2('Power turbine','Kraftturbin')};
function chart(){ const cv=R.walk&&R.walk.querySelector('#e3wc'), E=R.cur; if(!cv||!E||R.walk.hidden) return; const w=cv.clientWidth, h=cv.clientHeight; if(!w||!h) return;
  const pr=Math.min(3,window.devicePixelRatio||1); if(cv.width!==Math.round(w*pr)||cv.height!==Math.round(h*pr)){ cv.width=Math.round(w*pr); cv.height=Math.round(h*pr); }
  const g=cv.getContext('2d'); g.setTransform(pr,0,0,pr,0,0); g.clearRect(0,0,w,h); g.lineJoin='round'; g.lineCap='round';
  const st=R.o.state(), M=st.M||{}, F='"IBM Plex Mono",ui-monospace,monospace', css=c=>'rgb('+c.map(v=>Math.round(v*255)).join(',')+')';
  if(top(E)) return chartPiston(g,w,h,M,st,F);
  const S=E.streams[E.core]; if(!S) return; const P=pressures(E,M), n=S.pts.length, x0=44, x1=w-46, y0=30, y1=h-32; if(!S.cx){ const c=[0]; for(let i=1;i<n;i++){ let d=1; if(S.pts[i].k===S.pts[i-1].k){ let a=i-1, b=i; while(a>0&&S.pts[a-1].k===S.pts[i].k) a--; while(b<n-1&&S.pts[b+1].k===S.pts[i].k) b++; d=((a===0||b===n-1)?0.7:0.3)/(b-a); } c.push(c[i-1]+d); } S.cx=c; }
  const X=i=>x0+(x1-x0)*S.cx[i]/S.cx[n-1];
  let tmax=600; S.T.forEach(T=>{ tmax=Math.max(tmax,T); }); tmax=[700,1100,1500,1900,2300].find(v=>v>=tmax-273.15+40)||2300; const tmin=-100, YT=K=>y1-(y1-y0)*clamp((K-273.15-tmin)/(tmax-tmin),0,1);
  const pmax=Math.max(4,Math.ceil(P.comp*1.04/4)*4), YP=p=>y1-(y1-y0)*clamp(p/pmax,0,1);
  /* the step in view */
  const ts=R.step>=0&&E.def.tour[R.step].trace; if(ts&&ts[0]===E.core){ const a=X(clamp(ts[1],0,n-1)), b=X(clamp(ts[2],0,n-1)); g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(Math.min(a,b)-3,y0-8,Math.abs(b-a)+6,y1-y0+16); g.strokeStyle='rgba(255,255,255,.28)'; g.lineWidth=1; g.strokeRect(Math.min(a,b)-2.5,y0-7.5,Math.abs(b-a)+5,y1-y0+15); }
  /* grid and axes */
  g.font='10px '+F; g.textBaseline='middle'; g.lineWidth=1;
  for(let k=0;k<=4;k++){ const T=tmin+(tmax-tmin)*k/4, y=y1-(y1-y0)*k/4; g.strokeStyle='rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(x0,y+0.5); g.lineTo(x1,y+0.5); g.stroke(); g.fillStyle='#F2A08C'; g.textAlign='right'; g.fillText(Math.round(T)+'°',x0-6,y); g.fillStyle='#8FB8DA'; g.textAlign='left'; g.fillText((pmax*k/4)+'×',x1+6,y); }
  /* sections: where the state of the gas changes */
  const tp=E.key==='tp'||E.key==='tpd', jet=E.key==='jet'; let lastR=[-1e9,-1e9]; g.textAlign='center'; g.font='600 10px '+F;
  for(let i=0;i<n-1;i++){ const a=S.pts[i].k, b=S.pts[i+1].k; if(a===b) continue; const nm=(tp&&SECT[b])||(jet&&SECJ[b])||SECN[b]; if(!nm) continue; const xa=X(i), xb=X(i+1), xm=(xa+xb)/2, tx=L(nm), tw=g.measureText(tx).width/2+5;
    g.fillStyle='rgba(255,255,255,.035)'; g.fillRect(xa,y0,xb-xa,y1-y0); const row=xm-tw>lastR[0]?0:xm-tw>lastR[1]?1:-1; if(row<0) continue; lastR[row]=xm+tw; g.fillStyle='#AEB9C2'; g.fillText(tx,clamp(xm,x0+tw,x1-tw),h-(row?5:18)); }
  /* pressure */
  g.strokeStyle='#8FB8DA'; g.lineWidth=2; g.setLineDash([5,4]); g.beginPath(); let first=true; for(let i=0;i<n;i++){ const p=P[S.pts[i].k]; if(p==null) continue; const x=X(i), y=YP(p); first?g.moveTo(x,y):g.lineTo(x,y); first=false; } g.stroke(); g.setLineDash([]);
  /* temperature, drawn in the colour of the gas */
  g.lineWidth=3.2; for(let i=0;i<n-1;i++){ const gr=g.createLinearGradient(X(i),0,X(i+1),0); gr.addColorStop(0,css(tcol(S.T[i],[0,0,0]))); gr.addColorStop(1,css(tcol(S.T[i+1],[0,0,0]))); g.strokeStyle=gr; g.beginPath(); g.moveTo(X(i),YT(S.T[i])); g.lineTo(X(i+1),YT(S.T[i+1])); g.stroke(); }
  /* numbers at each station */
  g.font='600 10.5px '+F; g.textBaseline='alphabetic'; let seen={}, lx=-1e9; for(let i=0;i<n;i++){ const k=S.pts[i].k; if(seen[k]) continue; seen[k]=1; const x=X(i), y=YT(S.T[i]); g.fillStyle=css(tcol(S.T[i],[0,0,0])); g.beginPath(); g.arc(x,y,3.4,0,TAU); g.fill(); g.strokeStyle='#0d1318'; g.lineWidth=1.2; g.stroke();
    const tx=degC(S.T[i]), tw=g.measureText(tx).width; const xx=clamp(x,x0+tw/2,x1-tw/2); if(xx-tw/2<lx+4) continue; lx=xx+tw/2; g.textAlign='center'; g.fillStyle='#EEF2F5'; g.fillText(tx,xx,Math.max(11,y-8)); }
  { const i=S.pts.findIndex(q=>q.k==='comp'); if(i>=0){ const tx='p '+P.comp.toFixed(P.comp<10?1:0)+'× '+L(t2('inlet','innløp')); g.font='600 10.5px '+F; g.fillStyle='#8FB8DA'; g.textAlign='right'; g.fillText(tx,X(i)-9,Math.max(24,YP(P.comp)-2)); } }
  g.font='10px '+F; g.textAlign='left'; g.fillStyle='#F2A08C'; g.fillText('━ '+L(t2('temperature','temperatur')),x0,10); g.fillStyle='#8FB8DA'; g.fillText('╍ '+L(t2('pressure','trykk')),x0+118,10); }

/* four strokes of cylinder 1: pressure against crank angle, in the order intake, compression, power, exhaust */
function chartPiston(g,w,h,M,st,F){ const RC=0.11, LR=0.38, CRT=8.5, x0=40, x1=w-12, y0=24, y1=h-42, cyc=(R.cur.def.cyc&&R.cur.def.cyc.c[0])||0, fire=(st.run&&st.run.fire>0)&&M.hp>2;
  const pm=Math.max(0.2,(M.map||29.92)*0.033864), pa=Math.max(pm,(M.mapFull||29.92)*0.033864), s=(R.cur.st)||{}, ratio=fire?Math.max(1,(s.burn||1)/(s.comp||1)):1;
  const vol=c=>{ const a=(c%360)*D2R, d=RC+LR-(RC*Math.cos(a)+Math.sqrt(LR*LR-RC*RC*Math.sin(a)*Math.sin(a))); return 1+(CRT-1)*d/(2*RC); };   // V / clearance volume
  const sm=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
  const P=c=>{ c=((c%720)+720)%720; const v=vol(c);
    if(c>=360&&c<540) return lerp(pa*1.04,pm,sm(360,395,c));
    if(c>=540) return pm*Math.pow(CRT/v,1.3)*(1+(ratio-1)*0.3*sm(700,720,c));
    const pw=pm*Math.pow(CRT/v,1.3)*(1+(ratio-1)*(0.3+0.7*sm(0,16,c)));
    if(c<140) return pw; const ex=pa*1.07; return c<215?lerp(pw,ex,sm(140,215,c)):ex; };
  const D=c=>((c-360)%720+720)%720, X=d=>x0+(x1-x0)*d/720; let pk=0; for(let d=0;d<=720;d+=2) pk=Math.max(pk,P(d+360)); const top=Math.max(10,Math.ceil(pk*1.08/10)*10), Y=p=>y1-(y1-y0)*clamp(p/top,0,1);
  const SK=[[1,t2('Intake','Innsug')],[2,t2('Compression','Kompresjon')],[3,t2('Power','Arbeid')],[4,t2('Exhaust','Eksos')]], now=Math.floor(D(cyc)/180);
  g.font='600 10.5px '+F; g.textBaseline='middle';
  SK.forEach(([c,nm],k)=>{ const xa=X(k*180), xb=X(k*180+180); g.fillStyle=SC[c]; g.globalAlpha=k===now?0.2:0.07; g.fillRect(xa+1,y0,xb-xa-2,y1-y0); g.globalAlpha=1; g.textAlign='center'; g.fillStyle=k===now?SC[c]:'#8E9BA6'; const bw=xb-xa-6, lv=SK.every(q=>g.measureText(q[0]+' · '+L(q[1])).width<=bw)?2:SK.every(q=>g.measureText(L(q[1])).width<=bw)?1:0; g.fillText(lv===2?c+' · '+L(nm):lv===1?L(nm):String(c),(xa+xb)/2,h-9); });
  g.font='10px '+F; for(let k=0;k<=2;k++){ const p=top*k/2, y=Y(p); g.strokeStyle='rgba(255,255,255,.08)'; g.lineWidth=1; g.beginPath(); g.moveTo(x0,y+0.5); g.lineTo(x1,y+0.5); g.stroke(); g.fillStyle='#AEB9C2'; g.textAlign='right'; g.fillText(p.toFixed(0),x0-6,y); }
  g.save(); g.translate(10,(y0+y1)/2); g.rotate(-Math.PI/2); g.textAlign='center'; g.fillStyle='#8E9BA6'; g.fillText('bar',0,0); g.restore();
  /* valves and spark */
  const bar=(a,b,y,col,tx)=>{ const xa=X(D(a)), xb=X(D(b)); g.fillStyle=col; const seg=(p,q)=>{ g.globalAlpha=0.75; g.fillRect(p,y,q-p,3); g.globalAlpha=1; }; if(xb>xa) seg(xa,xb); else { seg(xa,x1); seg(x0,xb); } g.textAlign='left'; g.fillStyle=col; g.fillText(tx,(xb>xa?xa:x0)+2,y-7); };
  g.font='9.5px '+F; bar(340,580,y1+5,SC[1],''); bar(140,380,y1+11,SC[4],''); { const wide=w>430, a=L(wide?t2('inlet valve open','innsugsventil åpen'):t2('inlet valve','innsugsventil')), b=L(wide?t2('exhaust valve open','eksosventil åpen'):t2('exhaust valve','eksosventil')); g.textAlign='right'; g.fillStyle=SC[4]; g.fillText('▬ '+b,x1,10); g.fillStyle=SC[1]; g.fillText('▬ '+a,x1-g.measureText('▬ '+b).width-10,10); }
  { const xs=X(D(695)); g.strokeStyle='#F5B85C'; g.setLineDash([3,3]); g.beginPath(); g.moveTo(xs,y0); g.lineTo(xs,y1); g.stroke(); g.setLineDash([]); g.fillStyle='#F5B85C'; g.textAlign='right'; g.fillText(L(t2('spark','gnist')),xs-4,y0+7); }
  /* the curve */
  g.lineWidth=2.6; g.strokeStyle='#EEF2F5'; g.beginPath(); for(let d=0;d<=720;d+=2){ const x=X(d), y=Y(P(d+360)); d?g.lineTo(x,y):g.moveTo(x,y); } g.stroke();
  const d=D(cyc), px=X(d), p=P(cyc), py=Y(p), col=SC[SK[now][0]]; g.strokeStyle='rgba(255,255,255,.35)'; g.lineWidth=1; g.beginPath(); g.moveTo(px,y0); g.lineTo(px,y1); g.stroke(); g.fillStyle=col; g.beginPath(); g.arc(px,py,5,0,TAU); g.fill(); g.strokeStyle='#0d1318'; g.lineWidth=1.5; g.stroke();
  g.font='600 11px '+F; g.fillStyle='#EEF2F5'; g.textAlign=px>w*0.7?'right':'left'; g.fillText(p.toFixed(p<10?1:0)+' bar',px+(px>w*0.7?-9:9),clamp(py-10,y0+8,y1-8));
  g.font='10px '+F; g.textAlign='left'; g.fillStyle='#AEB9C2'; g.fillText(L(t2('peak','topp'))+' '+pk.toFixed(0)+' bar'+(w>520?' · MAP '+(M.map||0).toFixed(1)+' inHg':''),x0,10); }

/* ======================= API ======================= */
window.ENG3D={ok:true,SC,SN,tcol,
  mount(host,o){ R.host=host; R.o=o; init(); toolsUI();
    R.tags.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.p) o.pick&&o.pick(b.dataset.p,'apart',true);
      if(b.dataset.f!=null){ const E=R.cur, f=E.def.fine[+b.dataset.f]; showHint(L(f[4])+': '+L(f[5]),9000); const dl=R.walk.querySelector('.e3w-f'); if(dl) dl.querySelectorAll('div').forEach(d=>d.classList.toggle('on',d.dataset.f===b.dataset.f)); }
      if(b.dataset.m!=null){ const E=R.cur, m=E.def.marks[+b.dataset.m]; const k=E.def.tour.findIndex(s=>s.mk===+b.dataset.m); if(k>=0) go(k); else camGo([m[0],m[1],m[2],CAM.az,CAM.el,Math.max(1.2,CAM.dist*0.6)]); } }); },
  active(on){ R.on=!!on; if(R.host){ R.host.hidden=!on; if(R.walk) R.walk.hidden=!on||R.o.state().mode!=='walk'; } if(on){ R.last=0; requestAnimationFrame(()=>{ resize(); toolsUI(); walkUI(); R.dirtyUI=true; }); } },
  refresh(){ R.dirtyUI=true; toolsUI(); walkUI(); },
  step(i){ go(i); }, view(){ camHome(); }, stats(){ return R.rd?Object.assign({},R.rd.info.render,{geo:R.rd.info.memory.geometries}):null; },
  get stepIndex(){ return R.step; }
};
})();
