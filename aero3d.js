/* NORDAP – aero3d.js: one shared 3D stage for the Aerodynamics step-by-step labs (three.js r128 + simac3d.js models).
   A real scene behind every step: sky, fields, a runway, obstacles, the aircraft at its true size, 3D force arrows and
   vortex tubes. It renders into its own WebGL canvas and is drawn into the step's 2D canvas, so labels, speed tapes and
   read-outs stay crisp on top (A3D.P projects a world point to the 2D canvas).
   World frame: x = forward (to the right in a side view), y = up, z = right wing (towards the side-view camera). Metres. */
(function(){
'use strict';
if(window.A3D) return;
const D2R=Math.PI/180;
let THREE=null, R=null, scene=null, cam=null, ok=false, cvW=0, cvH=0, last=null;
const pool={}, active=new Set();

/* ---------- textures made in code ---------- */
function canvasTex(w,h,draw,rep){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; if(rep){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep,rep); } t.anisotropy=8; return t; }
function rnd(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return ((s>>>0)%100000)/100000; }; }
function fields(g,w,h){ const r=rnd(7), cols=['#5b7a3e','#6d8a46','#8a9a52','#4f6b38','#9aa86a','#7b8f4e','#a39b62','#5f7f45'];
  g.fillStyle='#5f7b42'; g.fillRect(0,0,w,h);
  for(let i=0;i<90;i++){ const x=r()*w, y=r()*h, ww=40+r()*140, hh=30+r()*110; g.save(); g.translate(x,y); g.rotate((r()-.5)*.5); g.fillStyle=cols[Math.floor(r()*cols.length)]; g.fillRect(-ww/2,-hh/2,ww,hh);
    g.strokeStyle='rgba(40,50,30,.35)'; g.lineWidth=1; for(let k=-ww/2;k<ww/2;k+=5){ g.beginPath(); g.moveTo(k,-hh/2); g.lineTo(k,hh/2); g.stroke(); } g.restore(); }
  g.strokeStyle='rgba(200,190,160,.5)'; g.lineWidth=2; for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(r()*w,0); g.bezierCurveTo(r()*w,h*.3,r()*w,h*.7,r()*w,h); g.stroke(); }
  for(let i=0;i<40;i++){ g.fillStyle='rgba(40,70,40,.7)'; g.beginPath(); g.arc(r()*w,r()*h,6+r()*16,0,7); g.fill(); } }
function skyTex(g,w,h){ const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#3d6f9e'); gr.addColorStop(.55,'#8fb5d6'); gr.addColorStop(.75,'#c9dbe8'); gr.addColorStop(1,'#dfe8ee'); g.fillStyle=gr; g.fillRect(0,0,w,h); }

function init(){ if(ok) return true; THREE=window.THREE; if(!THREE||!window.SIMAC) return false;
  const c=document.createElement('canvas');
  try{ R=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:false,preserveDrawingBuffer:true}); }catch(e){ return false; }
  R.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); R.outputEncoding=THREE.sRGBEncoding;
  scene=new THREE.Scene(); scene.background=canvasTex(8,256,skyTex); scene.fog=new THREE.Fog(0xc9dbe8,7000,40000);
  cam=new THREE.PerspectiveCamera(35,1.6,1,60000);
  scene.add(new THREE.HemisphereLight(0xdfeefc,0x5a6a48,.85));
  const sun=new THREE.DirectionalLight(0xfff4e0,.95); sun.position.set(-3000,5000,4000); scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(400000,400000),new THREE.MeshLambertMaterial({map:canvasTex(1024,1024,fields,160)}));
  ground.rotation.x=-Math.PI/2; scene.add(ground); pool.ground=ground; ground.userData.keep=true;
  ok=true; return true; }

/* ---------- aircraft ---------- */
const BASIS=()=>new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0));
function plane(key,type){ const k='ac:'+key; if(!pool[k]){ const m=SIMAC.build(THREE,type||'a320'), inner=new THREE.Group(); inner.add(m.root); inner.matrixAutoUpdate=false; inner.matrix.copy(BASIS());
    const outer=new THREE.Group(); outer.add(inner); outer.rotation.order='YZX'; outer.userData.props=m.props; outer.userData.A=m.A; scene.add(outer); pool[k]=outer; }
  active.add(k); const o=pool[k]; o.visible=true; o.userData.sc=1; return o; }
/* attitude in degrees: pitch nose-up +, bank right-wing-down +, heading: yaw left of the x axis + */
function pose(o,x,y,z,pitch,bank,yaw){ o.position.set(x,y,z); o.rotation.set((bank||0)*D2R,(yaw||0)*D2R,(pitch||0)*D2R); o.scale.setScalar(o.userData.sc||1); o.updateMatrixWorld(true); }
/* a point in the aircraft's own frame (fwd, up, right) to world */
/* turn the propellers: rate in turns per second for each, null = stopped */
function spin(o,t,rates){ (o.userData.props||[]).forEach((p,i)=>{ const r=rates?rates[i]:30; if(r==null) return; p.g.rotation.y=t*r*Math.PI*2*p.dir; }); }
function local(o,f,u,r){ return new THREE.Vector3(f,u,r).applyMatrix4(o.matrixWorld); }

/* ---------- arrows ---------- */
function arrow(key,col){ const k='ar:'+key; if(!pool[k]){ const m=new THREE.MeshPhongMaterial({color:col,emissive:col,emissiveIntensity:.45,shininess:30});
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,14),m), head=new THREE.Mesh(new THREE.ConeGeometry(1,1,18),m), g=new THREE.Group(); g.add(shaft); g.add(head); g.userData={shaft,head}; scene.add(g); pool[k]=g; }
  active.add(k); const g=pool[k]; g.visible=true; g.userData.shaft.material.color.set(col); g.userData.shaft.material.emissive.set(col); return g; }
/* draw an arrow from p along dir (world vector) with length len and shaft radius rad */
function vec(key,col,p,dir,len,rad){ const g=arrow(key,col); if(len<.5){ g.visible=false; return null; } rad=rad||Math.max(.35,len*.025); const hl=Math.min(len*.35,rad*7), d=dir.clone().normalize();
  const {shaft,head}=g.userData; shaft.scale.set(rad,len-hl,rad); shaft.position.set(0,(len-hl)/2,0); head.scale.set(rad*2.6,hl,rad*2.6); head.position.set(0,len-hl/2,0);
  g.position.copy(p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d); return p.clone().add(d.multiplyScalar(len)); }

/* ---------- other pieces ---------- */
function runway(x,z,len,wid){ const k='rwy'; if(!pool[k]){ const t=canvasTex(64,1024,(g,w,h)=>{ g.fillStyle='#3b4046'; g.fillRect(0,0,w,h); g.fillStyle='#e8e8e8'; for(let y=60;y<h-60;y+=48) g.fillRect(w/2-1.5,y,3,24); g.fillRect(4,0,3,h); g.fillRect(w-7,0,3,h); for(let i=0;i<8;i++){ g.fillRect(8+i*6,8,3,40); g.fillRect(8+i*6,h-48,3,40); } });
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshLambertMaterial({map:t})); m.rotation.x=-Math.PI/2; m.rotation.z=Math.PI/2; scene.add(m); pool[k]=m; }
  active.add(k); const m=pool[k]; m.visible=true; m.scale.set(wid||45,len||2500,1); m.position.set(x+(len||2500)/2,.3,z||0); return m; }
function mast(key,x,z,h){ const k='mast:'+key; if(!pool[k]){ const g=new THREE.Group(), m=new THREE.MeshPhongMaterial({color:0xd04a3a}), w=new THREE.MeshPhongMaterial({color:0xf2f2f2});
    for(let i=0;i<6;i++){ const s=new THREE.Mesh(new THREE.CylinderGeometry(1,1.2,1,8),i%2?w:m); s.userData.i=i; g.add(s); } const l=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:0xff3b30})); g.add(l); g.userData.l=l; scene.add(g); pool[k]=g; }
  active.add(k); const g=pool[k]; g.visible=true; const n=6, seg=h/n, r=Math.max(2,h*.03); g.children.forEach(c=>{ if(c.userData.i!=null){ c.scale.set(r,seg,r); c.position.set(0,seg*(c.userData.i+.5),0); } }); g.userData.l.scale.setScalar(r*1.6); g.userData.l.position.set(0,h,0); g.position.set(x,0,z||0); return g; }
/* a trailing vortex: a helix tube behind a point */
function vortex(key,p,len,r,turns,ph,col,op){ const k='vx:'+key; if(!pool[k]){ const m=new THREE.MeshBasicMaterial({color:col||0xb9a3f2,transparent:true,opacity:.75,depthWrite:false}); const mesh=new THREE.Mesh(new THREE.BufferGeometry(),m); scene.add(mesh); pool[k]=mesh; }
  active.add(k); const mesh=pool[k]; mesh.visible=true; mesh.material.opacity=op==null?.55:op;
  const pts=[]; const n=Math.max(40,Math.round(turns*24)); for(let i=0;i<=n;i++){ const f=i/n, a=ph+f*turns*Math.PI*2, rr=r*(0.35+0.65*Math.min(1,f*4)); pts.push(new THREE.Vector3(p.x-f*len,p.y+Math.sin(a)*rr,p.z+Math.cos(a)*rr)); }
  mesh.geometry.dispose(); mesh.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,Math.max(.45,r*.16),6,false); return mesh; }
/* a flat disc on the ground (turn circles, glide targets) */
function ring(key,x,z,r,col,y){ const k='ring:'+key; if(!pool[k]){ const m=new THREE.Mesh(new THREE.RingGeometry(.985,1,128),new THREE.MeshBasicMaterial({color:col||0xF0B440,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false})); m.rotation.x=-Math.PI/2; scene.add(m); pool[k]=m; }
  active.add(k); const m=pool[k]; m.visible=true; m.scale.setScalar(r); m.position.set(x,y||1.5,z||0); return m; }

/* ---------- a frame ---------- */
/* begin(): hide everything from the last frame. Then build the frame with the functions above, set the camera, and draw(). */
function begin(){ if(!init()) return false; fogReset(); Object.keys(pool).forEach(k=>{ if(!pool[k].userData||!pool[k].userData.keep) pool[k].visible=false; }); active.clear(); return true; }
function camera(pos,look,fov){ cam.position.copy(pos); cam.fov=fov||35; cam.lookAt(look); cam.updateProjectionMatrix(); }
/* render and copy into the 2D context g (W×H CSS px) */
function draw(g,W,H){ const pr=R.getPixelRatio(); if(Math.round(W)!==cvW||Math.round(H)!==cvH){ cvW=Math.round(W); cvH=Math.round(H); R.setSize(cvW,cvH,false); cam.aspect=W/H; cam.updateProjectionMatrix(); }
  R.render(scene,cam); g.drawImage(R.domElement,0,0,W,H); last={W,H}; }
/* project a world point to 2D canvas coordinates; null if behind the camera */
function P(v){ const p=v.clone().project(cam); if(p.z>1) return null; return [(p.x+1)/2*last.W,(1-p.y)/2*last.H]; }
function ground(on,y){ pool.ground.visible=on!==false; pool.ground.position.y=y||0; }
function fog(near,far){ scene.fog.near=near; scene.fog.far=far; }
function fogReset(){ scene.fog.near=7000; scene.fog.far=40000; }

window.A3D={_pool:pool,init,begin,plane,pose,spin,local,vec,runway,mast,vortex,ring,camera,draw,P,ground,fog,fogReset,get THREE(){ return THREE; },V:(x,y,z)=>new window.THREE.Vector3(x,y,z),D2R};
})();
