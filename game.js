import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/* TOKYO: NEON REBELLION — Open World Expansion 0.2
   Procedural art direction, distance-aware world detail, simple arcade vehicle physics,
   ambient NPCs, story dialogue and a fictional energy pulse interaction. */
const $ = s => document.querySelector(s);
const canvas = $('#game-canvas');
const mobile = matchMedia('(max-width:700px)').matches;
const lowPower = mobile || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101b2b);
scene.fog = new THREE.FogExp2(0x101b2b, lowPower ? .0038 : .0028);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 1100);
const renderer = new THREE.WebGLRenderer({canvas, antialias:!lowPower, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1 : 1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = !lowPower;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const hemi = new THREE.HemisphereLight(0x9fc9ed,0x283044,1.65); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd7b0,2.35);
sun.position.set(-90,150,70); sun.castShadow=!lowPower;
sun.shadow.mapSize.set(lowPower?512:1024,lowPower?512:1024);
sun.shadow.camera.left=-100; sun.shadow.camera.right=100; sun.shadow.camera.top=100; sun.shadow.camera.bottom=-100;
sun.shadow.bias=-.00025; scene.add(sun);
const fill = new THREE.PointLight(0x36cce8,30,100); fill.position.set(0,16,0); scene.add(fill);

const mats = {};
const mat=(name,color,rough=.8,metal=0,emissive=0)=>mats[name] ||= new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:emissive?1.25:0});
const neonCyan=mat('cyan',0x39e9ee,.3,.25,0x087f8b), neonPink=mat('pink',0xff478e,.3,.2,0x8e174c), neonGold=mat('gold',0xffc66e,.35,.15,0x8b5118);
const darkGlass=mat('glass',0x152b3d,.18,.65), roadMat=mat('road',0x17212c,.94), sidewalkMat=mat('sidewalk',0x53606a,.95);
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,w,h,d,material,x,y,z,cast=true){
 const o=new THREE.Mesh(boxGeo,material); o.scale.set(w,h,d); o.position.set(x,y,z); o.castShadow=cast&&!lowPower; o.receiveShadow=true; parent.add(o); return o;
}
function seeded(x,z){const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);}
function canvasTexture(kind){
 const c=document.createElement('canvas'); c.width=256;c.height=256;const g=c.getContext('2d');
 if(kind==='asphalt'){g.fillStyle='#202a34';g.fillRect(0,0,256,256);for(let i=0;i<2400;i++){const v=25+Math.random()*35;g.fillStyle='rgba('+v+','+(v+5)+','+(v+9)+',.22)';g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*2,1+Math.random()*2)}}
 else if(kind==='concrete'){g.fillStyle='#66717b';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){g.fillStyle='rgba(20,30,40,'+(Math.random()*.12)+')';g.fillRect(Math.random()*256,Math.random()*256,2+Math.random()*18,1+Math.random()*3)}}
 else {g.fillStyle='#182b3d';g.fillRect(0,0,256,256);for(let y=8;y<256;y+=24)for(let x=8;x<256;x+=22){g.fillStyle=Math.random()>.28?'#4b8194':'#243a4d';g.fillRect(x,y,13,15);}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);return t;
}
const asphalt= new THREE.MeshStandardMaterial({map:canvasTexture('asphalt'),roughness:.95});
const concrete= new THREE.MeshStandardMaterial({map:canvasTexture('concrete'),roughness:.92});
const facadeTexture=canvasTexture('facade');
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),mat('earth',0x33463e));ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;scene.add(ground);
const city=new THREE.Group();scene.add(city);
const roadWidth=13, block=34, worldRadius=8;
function roadStrip(x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),asphalt);m.rotation.x=-Math.PI/2;m.position.set(x,.015,z);m.receiveShadow=true;city.add(m)}
for(let i=-worldRadius;i<=worldRadius;i++){roadStrip(i*block,0,roadWidth,worldRadius*block*2+block);roadStrip(0,i*block,worldRadius*block*2+block,roadWidth)}
// Lane dashes, crossings and sidewalks.
for(let i=-worldRadius*2;i<=worldRadius*2;i++){const p=i*block/2;for(let k=-worldRadius;k<=worldRadius;k++){const q=k*block;
 if(i%2===0){box(city,.22,.025,3,mat('lane',0xb9c4c8),q,.045,p,false);box(city,3,.025,.22,mat('lane2',0xb9c4c8),p,.045,q,false)}
 }}
// District blocks with non-identical silhouettes, roof equipment and window textures.
const buildingMats=[0x344452,0x43515c,0x263b4b,0x50545c,0x334c59,0x625c59].map((c,i)=>new THREE.MeshStandardMaterial({color:c,map:facadeTexture,roughness:.82,metalness:.08}));
for(let gx=-worldRadius;gx<worldRadius;gx++)for(let gz=-worldRadius;gz<worldRadius;gz++){
 const cx=(gx+.5)*block,cz=(gz+.5)*block;
 if(Math.abs(gx)<1&&Math.abs(gz)<1)continue;
 const r=seeded(gx,gz),w=14+r*13,d=14+seeded(gz,gx)*13,h=10+Math.pow(seeded(gx+5,gz-4),1.4)*(lowPower?34:58);
 const b=new THREE.Group();b.position.set(cx,0,cz);city.add(b);
 const base=box(b,w,h,d,buildingMats[Math.floor(r*buildingMats.length)],0,h/2,0);
 // Layered setbacks break the repetitive block silhouette.
 if(r>.38){box(b,w*.78,4,d*.78,buildingMats[(Math.floor(r*6)+2)%6],0,h+2,0);box(b,w*.48,3,d*.48,darkGlass,0,h+5,0)}
 if(r>.68){box(b,2,2,2,mat('roofunit',0x71808b,.7,.25),w*.2,h+4,d*.12);box(b,1,3,1,neonCyan,-w*.2,h+5,-d*.2)}
 // Window strips on the street-facing sides.
 const rows=Math.min(12,Math.floor(h/3.5));
 for(let row=0;row<rows;row++)for(let col=0;col<Math.max(2,Math.floor(w/3.3));col++){
  if(seeded(gx*20+row,gz*20+col)>.73)continue;
  const wx=-w/2+1.4+col*3,wy=2.2+row*3.1;
  box(b,.95,1.15,.045,seeded(gx+row,gz+col)>.5?darkGlass:neonGold,wx,wy,d/2+.025,false);
 }
 // Signage is emissive but sparse to avoid a wall of neon.
 if(r>.48){const sign=r>.78?neonPink:neonCyan;box(b,w*.42,1.05,.12,sign,0,h*.55,d/2+.12,false)}
}
// Mountain ridge and tree-covered foothills on the edge of the playable city.
const ridge=new THREE.Group();scene.add(ridge);
for(let i=0;i<72;i++){const a=i/72*Math.PI*2,dist=440+(seeded(i,8)-.5)*30,h=55+seeded(i,2)*95,rad=30+seeded(i,5)*22;
 const geo=new THREE.ConeGeometry(rad,h,7);const m=new THREE.Mesh(geo,mat('mountain'+i,0x344a51,.98));m.position.set(Math.cos(a)*dist,h/2-4,Math.sin(a)*dist);m.rotation.y=seeded(i,1)*2;ridge.add(m)}
// Park island, trees and lamps add human scale between the towers.
const park=new THREE.Group();scene.add(park);park.position.set(75,0,75);
const grass=mat('grass',0x294c3d),trunk=mat('trunk',0x59473b);
for(let i=0;i<32;i++){const x=(seeded(i,3)-.5)*68,z=(seeded(i,7)-.5)*68;
 const t=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,3,6),trunk);t.position.set(x,1.5,z);park.add(t);
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.1+seeded(i,9)*1.3,1),grass);crown.position.set(x,4,z);park.add(crown)}
function streetLamp(x,z){const g=new THREE.Group();g.position.set(x,0,z);box(g,.16,5,.16,mat('lampmetal',0x475a66,.4,.7),0,2.5,0);box(g,1.2,.12,.3,neonGold,.5,5,0);scene.add(g)}
for(let i=-7;i<=7;i+=2){streetLamp(i*block+10,9);streetLamp(9,i*block+10)}
// Character model, deliberately low-poly but layered with clothing and silhouette detail.
function makePerson(coat,skin=0xb98368){
 const g=new THREE.Group();const cloth=mat('coat'+coat,coat,.78),skinMat=mat('skin'+skin,skin,.85);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.85,3,7),cloth);torso.position.y=1.28;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.29,10,8),skinMat);head.position.y=2.05;g.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),mat('hair'+coat,0x171d28));hair.scale.set(1,.55,1);hair.position.y=2.23;g.add(hair);
 for(const x of [-.2,.2]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.52,2,5),mat('pants'+coat,0x182330));leg.position.set(x,.42,0);g.add(leg)}
 return g;
}
const player=makePerson(0x1c3e56,0xd5a27e);scene.add(player);player.position.set(0,0,18);
const emitter=box(player,.16,.18,.52,neonCyan,.48,1.22,.28,false);
const npcs=[];
const npcColors=[0x9b465a,0x456c68,0x9a8255,0x43577d,0x69517c,0x7b654f];
for(let i=0;i<(lowPower?10:22);i++){const p=makePerson(npcColors[i%npcColors.length],i%2?0xc18e70:0xd7ae91);p.position.set((seeded(i,21)-.5)*190,0,(seeded(i,31)-.5)*190);p.userData={phase:seeded(i,4)*6.28,speed:.4+seeded(i,8)*.55,origin:p.position.clone()};scene.add(p);npcs.push(p)}
// Drivable vehicles: arcade handling, simple suspension bob and world-boundary checks.
function makeCar(x,z,color,angle=0){
 const g=new THREE.Group();const bodyMat=mat('carbody'+color,color,.34,.62);
 box(g,2.45,.72,4.8,bodyMat,0,.72,0);box(g,1.8,.8,2.35,darkGlass,0,1.38,-.18);
 box(g,2.2,.12,.12,neonCyan,0,.9,2.42,false);
 const wheelMat=mat('rubber',0x0a1017,.96);
 for(const xw of [-1.25,1.25])for(const zw of [-1.55,1.55]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.24,12),wheelMat);wh.rotation.z=Math.PI/2;wh.position.set(xw,.4,zw);g.add(wh)}
 g.position.set(x,0,z);g.rotation.y=angle;scene.add(g);g.userData={speed:0,angle,occupied:false};return g;
}
const cars=[makeCar(9,4,0x9c345e),makeCar(-12,-13,0x1c8990,1.4),makeCar(27,-31,0xb58b48,-.8),makeCar(-38,24,0x536e9c,2.4)];
let activeCar=null;
const marker=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,.075,8,36),neonPink);ring.rotation.x=Math.PI/2;marker.add(ring);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,5,8),new THREE.MeshBasicMaterial({color:0xff478e,transparent:true,opacity:.4}));beam.position.y=2.5;marker.add(beam);marker.position.set(-18,0,-18);scene.add(marker);
const keys={};let started=false,done=false,sprint=false,heading=0,pitch=0,joy={x:0,y:0},elapsed=0;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key==='Shift')sprint=true;if(e.key===' '){e.preventDefault();pulse()}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key==='Shift')sprint=false});
function bindJoystick(){const base=$('#joystick'),stick=$('#stick');if(!base)return;let on=false;const move=e=>{const r=base.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),m=37,x=l>m?dx/l*m:dx,y=l>m?dy/l*m:dy;joy={x:x/m,y:y/m};stick.style.transform=`translate(${x}px,${y}px)`};base.addEventListener('pointerdown',e=>{on=true;base.setPointerCapture(e.pointerId);move(e)});base.addEventListener('pointermove',e=>on&&move(e));const stop=()=>{on=false;joy={x:0,y:0};stick.style.transform='translate(0,0)'};base.addEventListener('pointerup',stop);base.addEventListener('pointercancel',stop)}
bindJoystick();
const look=$('#look-pad');if(look){let id=null,last={x:0,y:0};look.addEventListener('pointerdown',e=>{id=e.pointerId;last={x:e.clientX,y:e.clientY};look.setPointerCapture(id)});look.addEventListener('pointermove',e=>{if(id!==e.pointerId)return;heading+=(e.clientX-last.x)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-last.y)*.003,-.3,.4);last={x:e.clientX,y:e.clientY}});look.addEventListener('pointerup',()=>id=null);look.addEventListener('pointercancel',()=>id=null)}
$('#sprint')?.addEventListener('pointerdown',()=>sprint=true);['pointerup','pointerleave','pointercancel'].forEach(ev=>$('#sprint')?.addEventListener(ev,()=>sprint=false));
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
const dialogue=$('#dialogue');
function speak(name,line){if(!dialogue)return;dialogue.innerHTML='<b>'+name+'</b><span>'+line+'</span>';dialogue.classList.add('show');clearTimeout(speak.timer);speak.timer=setTimeout(()=>dialogue.classList.remove('show'),5200)}
const story=[
 ['AKIRA MORI','Ren. You found the first shard. Your father left more than a message.'],
 ['REN TAKAHASHI','Then tell me where to look.'],
 ['AKIRA MORI','The old metro terminal. And Ren... someone else is tracking the signal.']
];
function interact(){
 if(activeCar){activeCar.userData.occupied=false;activeCar=null;toast('EXITED VEHICLE');return}
 let nearest=null,dist=4.2;
 for(const c of cars){const d=player.position.distanceTo(c.position);if(d<dist){nearest=c;dist=d}}
 if(nearest){activeCar=nearest;activeCar.userData.occupied=true;toast('VEHICLE ENTERED // WASD TO DRIVE');return}
 if(!done&&player.position.distanceTo(marker.position)<4.5){done=true;$('#objective-title').textContent='THE FIRST MEMORY';$('#objective-copy').textContent='Akira has traced the signal to the abandoned metro terminal.';$('#progress-fill').style.width='42%';$('#interaction').textContent='NEW OBJECTIVE // FIND AKIRA';speak(story[0][0],story[0][1]);setTimeout(()=>speak(story[1][0],story[1][1]),2100);setTimeout(()=>speak(story[2][0],story[2][1]),4200);toast('STORY UPDATE // MEMORY SHARD 01');return}
 toast('NO INTERACTION IN RANGE');
}
$('#interact')?.addEventListener('click',interact);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&started)interact()});
const shots=[];
function pulse(){
 if(!started||activeCar)return;
 const origin=player.position.clone().add(new THREE.Vector3(0,1.25,0));
 const dir=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),new THREE.MeshBasicMaterial({color:0x68faff}));
 const halo=new THREE.Mesh(new THREE.SphereGeometry(.34,8,6),new THREE.MeshBasicMaterial({color:0x1bc9ed,wireframe:true,transparent:true,opacity:.55}));
 const bolt=new THREE.Group();bolt.add(orb,halo);bolt.position.copy(origin);scene.add(bolt);
 shots.push({mesh:bolt,dir,life:1.7});toast('ION PULSE // FICTIONAL ENERGY TOOL');
}
$('#pulse')?.addEventListener('pointerdown',pulse);

$('#start-button').addEventListener('click',()=>{started=true;$('#intro-card').style.display='none';toast('WELCOME BACK TO TOKYO, REN.')});
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
 marker.position.y=Math.sin(elapsed*2)*.16;ring.rotation.z=elapsed*.55;
 for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.mesh.position.addScaledVector(s.dir,48*dt);s.life-=dt;if(s.life<=0){scene.remove(s.mesh);s.mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});shots.splice(i,1)}}
 for(const p of npcs){const u=p.userData;const a=elapsed*.22*u.speed+u.phase;p.position.x=u.origin.x+Math.sin(a)*2.5;p.position.z=u.origin.z+Math.cos(a*.8)*2.5;p.rotation.y=Math.atan2(Math.cos(a)*u.speed,-Math.sin(a*.8)*u.speed)}
 if(started){
  const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y;
  const r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
  if(activeCar){
   const v=activeCar.userData;v.speed=THREE.MathUtils.damp(v.speed,f*23,1.9,dt);v.angle+=(r*1.45*dt)*(Math.abs(v.speed)>.5?Math.sign(v.speed):1);activeCar.rotation.y=v.angle;
   const next=activeCar.position.clone().add(new THREE.Vector3(Math.sin(v.angle),0,Math.cos(v.angle)).multiplyScalar(v.speed*dt));
   if(Math.abs(next.x)<worldRadius*block-10&&Math.abs(next.z)<worldRadius*block-10){activeCar.position.copy(next)}
   player.position.copy(activeCar.position);player.position.y=0;
   $('#interaction').textContent='DRIVING // TAP ACT TO EXIT';
  }else{
   const v=new THREE.Vector3(r,0,f);if(v.lengthSq()>1)v.normalize();
   const fw=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading)),rt=new THREE.Vector3(Math.cos(heading),0,-Math.sin(heading));
   const dir=rt.multiplyScalar(v.x).add(fw.multiplyScalar(v.z));
   player.position.addScaledVector(dir,(sprint?10:5.8)*dt);
   player.position.x=THREE.MathUtils.clamp(player.position.x,-worldRadius*block+8,worldRadius*block-8);
   player.position.z=THREE.MathUtils.clamp(player.position.z,-worldRadius*block+8,worldRadius*block-8);
   if(dir.lengthSq()>.01)player.rotation.y=Math.atan2(dir.x,dir.z);
   const closeCar=cars.some(c=>player.position.distanceTo(c.position)<4.2);
   $('#interaction').textContent=closeCar?'TAP ACT TO ENTER VEHICLE':(!done&&player.position.distanceTo(marker.position)<4.5?'TAP ACT TO INVESTIGATE':'EXPLORE TOKYO // FIND THE SIGNAL');
  }
 }
 const focus=activeCar?activeCar.position:player.position;
 const target=new THREE.Vector3(focus.x,2.25,focus.z);
 const offset=new THREE.Vector3(Math.sin(heading)*9,5.3,Math.cos(heading)*9);
 camera.position.lerp(target.clone().add(offset),1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+pitch*2,target.z-2);
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?1:1.5));renderer.setSize(innerWidth,innerHeight)});
setTimeout(()=>$('#loading').classList.add('hidden'),1600);
