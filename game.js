import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {EffectComposer} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/OutputPass.js';

/* VICE LEGACY — Open World Systems Update 0.5
   Distance-based district streaming, collision volumes, instanced facade detail and adaptive quality. */
const $ = s => document.querySelector(s);
addEventListener('error',e=>{const s=document.querySelector('#loading'),l=s?.querySelector('p');if(s&&l&&!s.classList.contains('hidden'))l.textContent='ERROR: '+(e.message||'failed to load')+' — RELOAD TO RETRY'});
const canvas = $('#game-canvas');
const mobile = matchMedia('(max-width:700px)').matches;
const lowPower = mobile || (navigator.deviceMemory && navigator.deviceMemory <= 4);
if(lowPower)document.body.classList.add('low-power');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101b2b);
scene.fog = new THREE.FogExp2(0x101b2b, lowPower ? .0038 : .0028);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 1100);
const renderer = new THREE.WebGLRenderer({canvas, antialias:!lowPower, powerPreference:lowPower?'low-power':'high-performance'});
const maxRenderScale=Math.min(devicePixelRatio,lowPower ? 0.82 : 1.25);
let renderScale=maxRenderScale;
renderer.setPixelRatio(renderScale);
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = !lowPower;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
let composer=null,bloomPass=null;
renderer.toneMappingExposure = 1.32;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset=false;

const hemi = new THREE.HemisphereLight(0x9fc9ed,0x283044,1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd7b0,2.0);
sun.position.set(-90,150,70); sun.castShadow=!lowPower;
sun.shadow.mapSize.set(lowPower?512:1024,lowPower?512:1024);
sun.shadow.camera.left=-100; sun.shadow.camera.right=100; sun.shadow.camera.top=100; sun.shadow.camera.bottom=-100;
sun.shadow.bias=-.00025; scene.add(sun);
const fill = new THREE.PointLight(0x36cce8,30,100); fill.position.set(0,16,0); scene.add(fill);

const mats = {};
const mat=(name,color,rough=.8,metal=0,emissive=0)=>mats[name] ||= new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:emissive?1.25:0});
const neonCyan=mat('cyan',0x39e9ee,.3,.25,0x087f8b), neonPink=mat('pink',0xff478e,.3,.2,0x8e174c), neonGold=mat('gold',0xffc66e,.35,.15,0x8b5118);
const darkGlass=mat('glass',0x152b3d,.18,.65), roadMat=mat('road',0x17212c,.94), sidewalkMat=mat('sidewalk',0x53606a,.95);
const lampGlowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(64,64,2,64,64,64);gr.addColorStop(0,'rgba(255,214,140,.9)');gr.addColorStop(.35,'rgba(255,190,90,.35)');gr.addColorStop(1,'rgba(255,180,80,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,w,h,d,material,x,y,z,cast=true){
 const o=new THREE.Mesh(boxGeo,material); o.scale.set(w,h,d); o.position.set(x,y,z); o.castShadow=cast&&!lowPower; o.receiveShadow=true; parent.add(o); return o;
}
function seeded(x,z){const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);}
function canvasTexture(kind){
 const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
 const n=document.createElement('canvas');n.width=n.height=S;const ng=n.getContext('2d');ng.fillStyle='#8080ff';ng.fillRect(0,0,S,S);
 if(kind==='asphalt'){g.fillStyle='#232d36';g.fillRect(0,0,S,S);
  for(let i=0;i<9000;i++){const v=22+Math.random()*42;g.fillStyle='rgba('+v+','+(v+6)+','+(v+11)+',.3)';g.fillRect(Math.random()*S,Math.random()*S,1+Math.random()*2.5,1+Math.random()*2.5)}
  for(let i=0;i<26;i++){const x=Math.random()*S,y=Math.random()*S,r=14+Math.random()*54;const gr=g.createRadialGradient(x,y,2,x,y,r);gr.addColorStop(0,'rgba(10,14,18,.5)');gr.addColorStop(1,'rgba(10,14,18,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  g.strokeStyle='rgba(12,16,20,.55)';g.lineWidth=2;for(let i=0;i<8;i++){g.beginPath();let x=Math.random()*S,y=Math.random()*S;g.moveTo(x,y);for(let k=0;k<6;k++){x+=(Math.random()-.5)*90;y+=(Math.random()-.5)*90;g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<2400;i++){const x=Math.random()*S,y=Math.random()*S;ng.fillStyle=Math.random()>.5?'rgba(255,255,255,.16)':'rgba(0,0,0,.16)';ng.fillRect(x,y,2,2)}}
 else if(kind==='concrete'){g.fillStyle='#6d777f';g.fillRect(0,0,S,S);
  for(let i=0;i<2600;i++){g.fillStyle='rgba(18,26,34,'+(Math.random()*.14)+')';g.fillRect(Math.random()*S,Math.random()*S,2+Math.random()*26,1+Math.random()*4)}
  g.strokeStyle='rgba(28,36,44,.5)';g.lineWidth=3;g.strokeRect(0,0,S,S);g.beginPath();g.moveTo(S/2,0);g.lineTo(S/2,S);g.moveTo(0,S/2);g.lineTo(S,S/2);g.stroke();
  for(let i=0;i<1600;i++){const x=Math.random()*S,y=Math.random()*S;ng.fillStyle=Math.random()>.5?'rgba(255,255,255,.12)':'rgba(0,0,0,.12)';ng.fillRect(x,y,3,2)}}
 else {g.fillStyle='#182b3d';g.fillRect(0,0,S,S);
  for(let y=10;y<S;y+=30)for(let x=10;x<S;x+=28){const lit=Math.random()>.3;g.fillStyle=lit?(Math.random()>.25?'#5d97a8':'#ffcf8a'):'#22384a';g.fillRect(x,y,17,19);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x,y+16,17,3);ng.fillStyle=lit?'#9090ff':'#6060c8';ng.fillRect(x,y,17,19)}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);t.anisotropy=4;
 // Convert the procedural colour texture into a lightweight height map for real surface relief.
 const bump=document.createElement('canvas');bump.width=bump.height=S;const bg=bump.getContext('2d');bg.drawImage(c,0,0);const pixels=bg.getImageData(0,0,S,S),data=pixels.data;
 for(let i=0;i<data.length;i+=4){const lum=data[i]*.299+data[i+1]*.587+data[i+2]*.114;data[i]=data[i+1]=data[i+2]=lum}
 bg.putImageData(pixels,0,0);const bt=new THREE.CanvasTexture(bump);bt.wrapS=bt.wrapT=THREE.RepeatWrapping;bt.repeat.set(5,5);t.userData.bumpMap=bt;
 return t;
}
const asphaltTexture=canvasTexture('asphalt'),concreteTexture=canvasTexture('concrete');
const asphalt=new THREE.MeshStandardMaterial({map:asphaltTexture,bumpMap:asphaltTexture.userData.bumpMap,bumpScale:.055,roughness:.82,metalness:.06,envMapIntensity:.65});
const concrete=new THREE.MeshStandardMaterial({map:concreteTexture,bumpMap:concreteTexture.userData.bumpMap,bumpScale:.085,roughness:.78,metalness:.03,envMapIntensity:.55});
const facadeTexture=canvasTexture('facade');
facadeTexture.repeat.set(3,3);
facadeTexture.bumpMap=facadeTexture.userData.bumpMap;
facadeTexture.repeat.set(3,3);
const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x1a2c3e);
{const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(envScene,.04).texture;pmrem.dispose()}
scene.environmentIntensity=.55;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({color:0x18232d,roughness:.72,metalness:.12,envMapIntensity:.45}));ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;scene.add(ground);
// Procedural sky dome gives the skyline a deliberate dusk gradient without downloading heavy sky assets.
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x071322)},horizon:{value:new THREE.Color(0x526579)},bottom:{value:new THREE.Color(0x172533)}},vertexShader:'varying vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.0);vWorld=normalize(p.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform vec3 top;uniform vec3 horizon;uniform vec3 bottom;varying vec3 vWorld;void main(){float h=clamp(vWorld.y*.5+.5,0.0,1.0);vec3 c=mix(bottom,horizon,smoothstep(0.0,.48,h));c=mix(c,top,smoothstep(.38,1.0,h));gl_FragColor=vec4(c,1.0);}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(850,24,16),skyMat);sky.frustumCulled=false;scene.add(sky);
const city=new THREE.Group();scene.add(city);
const roadWidth=13, block=34, worldRadius=8;
const buildingColliders=[],streamedDistricts=[];
const windowMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.32,metalness:.18,emissive:0x172c38,emissiveIntensity:.35});
function roadStrip(x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),asphalt);m.rotation.x=-Math.PI/2;m.position.set(x,.015,z);m.receiveShadow=true;city.add(m)}
for(let i=-worldRadius;i<=worldRadius;i++){
 const p=i*block,len=worldRadius*block*2+block;
 roadStrip(p,0,roadWidth,len);roadStrip(0,p,len,roadWidth);
 // Sidewalk slabs and raised curbs run along both sides of each road corridor.
 for(const side of[-1,1]){
  const offset=roadWidth/2+2.15;
  const walkH=box(city,len,.22,3.8,concrete,0,0,0,false);
  walkH.position.set(0,.02,p+side*offset);
  const walkV=box(city,3.8,.22,len,concrete,0,0,0,false);walkV.position.set(p+side*offset,.02,0);
  box(city,len,.32,.24,mat('curbSteel',0x405563,.58,.48),0,.12,p+side*(roadWidth/2+.18),false);
  box(city,.24,.32,len,mat('curbSteel',0x405563,.58,.48),p+side*(roadWidth/2+.18),.12,0,false);
 }
}
{const wet=new THREE.Mesh(new THREE.PlaneGeometry(560,560),new THREE.MeshStandardMaterial({color:0x0a1016,roughness:.12,metalness:.65,transparent:true,opacity:.32,envMapIntensity:1.4}));wet.rotation.x=-Math.PI/2;wet.position.y=.03;wet.receiveShadow=true;city.add(wet)}
// Lane dashes, crossings and sidewalks.
const lanePlacements=[];
for(let i=-worldRadius*2;i<=worldRadius*2;i++){const p=i*block/2;for(let k=-worldRadius;k<=worldRadius;k++){const q=k*block;
 if(i%2===0){lanePlacements.push({x:q,z:p,rot:0});lanePlacements.push({x:p,z:q,rot:Math.PI/2})}
 }}
{const laneMesh=new THREE.InstancedMesh(boxGeo,mat('lane',0xb9c4c8),lanePlacements.length),dummy=new THREE.Object3D();
lanePlacements.forEach((pl,idx)=>{dummy.position.set(pl.x,.045,pl.z);dummy.rotation.set(0,pl.rot,0);dummy.scale.set(.22,.025,3);dummy.updateMatrix();laneMesh.setMatrixAt(idx,dummy.matrix)});
laneMesh.instanceMatrix.needsUpdate=true;laneMesh.receiveShadow=true;city.add(laneMesh)}
// Zebra crossings at every major junction, rendered in one instanced batch.
{
 const stripes=[],crossMat=new THREE.MeshStandardMaterial({color:0xd8e1e2,roughness:.78,metalness:0});
 for(let ix=-worldRadius;ix<=worldRadius;ix++)for(let iz=-worldRadius;iz<=worldRadius;iz++){
  const x=ix*block,z=iz*block,offset=roadWidth/2-1.05;
  for(let side of[-1,1])for(let k=0;k<8;k++){
   const lane=-4.9+k*1.4;
   stripes.push({x:x+lane,z:z+side*offset,rot:Math.PI/2});
   stripes.push({x:x+side*offset,z:z+lane,rot:0});
  }
 }
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.035,.72),crossMat,stripes.length),dummy=new THREE.Object3D();
 stripes.forEach((p,i)=>{dummy.position.set(p.x,.065,p.z);dummy.rotation.y=p.rot;dummy.scale.set(1.05,1,.82);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});
 mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;city.add(mesh);
}
// District blocks with non-identical silhouettes, roof equipment and window textures.
const buildingMats=[0x344452,0x43515c,0x263b4b,0x50545c,0x334c59,0x625c59].map((c,i)=>new THREE.MeshStandardMaterial({color:c,map:facadeTexture,bumpMap:facadeTexture.userData.bumpMap,bumpScale:.035,roughness:.86,metalness:.06}));
for(let gx=-worldRadius;gx<worldRadius;gx++)for(let gz=-worldRadius;gz<worldRadius;gz++){
 const cx=(gx+.5)*block,cz=(gz+.5)*block;
 if(Math.abs(gx)<1&&Math.abs(gz)<1)continue;
 const r=seeded(gx,gz),w=14+r*13,d=14+seeded(gz,gx)*13,h=10+Math.pow(seeded(gx+5,gz-4),1.4)*(lowPower?34:58);
 const b=new THREE.Group();b.position.set(cx,0,cz);b.userData.streamCenter=new THREE.Vector3(cx,0,cz);city.add(b);streamedDistricts.push(b);
 buildingColliders.push({minX:cx-w/2,maxX:cx+w/2,minZ:cz-d/2,maxZ:cz+d/2});
 const base=box(b,w,h,d,buildingMats[Math.floor(r*buildingMats.length)],0,h/2,0);
 // Layered setbacks break the repetitive block silhouette.
 if(r>.38){box(b,w*.78,4,d*.78,buildingMats[(Math.floor(r*6)+2)%6],0,h+2,0);box(b,w*.48,3,d*.48,darkGlass,0,h+5,0)}
 if(r>.68){box(b,2,2,2,mat('roofunit',0x71808b,.7,.25),w*.2,h+4,d*.12);box(b,1,3,1,neonCyan,-w*.2,h+5,-d*.2)}
 // Window facade details are instanced: one draw call per building instead of dozens.
 const rows=Math.min(14,Math.floor(h/3.25)),cols=Math.max(2,Math.floor(w/3.1)),placements=[];
 // Four-sided facade windows: one instanced batch keeps the extra detail inexpensive.
 for(let side=0;side<4;side++)for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const seed=seeded(gx*31+row*7+col,gz*29+side*13);
  if(seed>.69)continue;
  const u=-.5+(col+.5)/cols;
  let x=u*w,y=2.15+row*3.05,z=0,rot=0;
  if(side===0){z=d/2+.035;x=u*w}
  if(side===1){z=-d/2-.035;x=-u*w;rot=Math.PI}
  if(side===2){x=w/2+.035;z=u*d;rot=Math.PI/2}
  if(side===3){x=-w/2-.035;z=-u*d;rot=-Math.PI/2}
  placements.push({x,y,z,rot,color:seed>.48?0x65b4c4:(seed>.22?0xffca83:0x365365)});
 }
 if(placements.length){
  const windows=new THREE.InstancedMesh(boxGeo,windowMaterial,placements.length),dummy=new THREE.Object3D();
  placements.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.rot;dummy.scale.set(.92,1.22,.055);dummy.updateMatrix();windows.setMatrixAt(i,dummy.matrix);windows.setColorAt(i,new THREE.Color(p.color))});
  windows.instanceMatrix.needsUpdate=true;if(windows.instanceColor)windows.instanceColor.needsUpdate=true;windows.frustumCulled=true;b.add(windows);
 }
 // Architectural floor bands and corner pilasters make each facade read as a building, not a coloured box.
 const bandMat=mat('facadeBand',0x172a38,.58,.42),edgeMat=mat('facadeEdge',0x78909c,.48,.38);
 for(let floor=1;floor<rows;floor+=3){
  const y=1.1+floor*3.05;
  box(b,w+.16,.12,.13,bandMat,0,y,d/2+.04,false);
  box(b,w+.16,.12,.13,bandMat,0,y,-d/2-.04,false);
  box(b,.13,.12,d+.16,bandMat,w/2+.04,y,0,false);
  box(b,.13,.12,d+.16,bandMat,-w/2-.04,y,0,false);
 }
 for(const sx of[-1,1])for(const sz of[-1,1])box(b,.22,h,.22,edgeMat,sx*(w/2-.12),h/2,sz*(d/2-.12),false);
 // Ground-floor retail frontage: dark shop glazing, lit sign fascia and a restrained awning.
 if(r>.24){
  const shopY=2.05,front=d/2+.12;
  box(b,w*.72,1.45,.12,darkGlass,0,shopY,front,false);
  box(b,w*.78,.34,.2,r>.72?neonPink:neonCyan,0,3.05,front+.035,false);
  box(b,w*.82,.1,.72,bandMat,0,2.78,front+.28,false);
  for(let sx of[-1,1])box(b,.1,1.7,.14,edgeMat,sx*w*.39,2.0,front+.06,false);
  if(r>.62)box(b,w*.58,.08,.8,mat('awning'+gx+','+gz,0x354b5b,.7),0,2.72,front+.38,false);
 }
 // Rooftop parapets and service equipment create a layered skyline.
 if(r>.38){
  box(b,w*.92,.55,.3,bandMat,0,h+.25,d/2-.15,false);
  box(b,.3,.55,d*.92,bandMat,w/2-.15,h+.25,0,false);
  box(b,w*.25,.18,d*.22,edgeMat,-w*.22,h+.65,-d*.2,false);
 }
 // Signage remains selective; emissive panels are not point lights, avoiding a mobile GPU light explosion.
 if(r>.48){const sign=r>.78?neonPink:neonCyan;box(b,w*.42,1.05,.12,sign,0,h*.55,d/2+.12,false)}
}
// Shinjuku identity landmarks: station gate, layered signage and a compact neon alley.
const landmarks = new THREE.Group(); city.add(landmarks);
const stationSteel=mat('stationSteel',0x263c4a,.42,.72), stationLight=mat('stationLight',0xffd68b,.32,.25,0x8d5c22);
function addBillboard(x,y,z,w,h,material,rotation=0){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rotation;
 box(g,w,h,.42,stationSteel,0,0,0);box(g,w*.9,h*.82,.08,material,0,0,.24,false);
 landmarks.add(g);return g;
}
// Distinctive station portal and illuminated overhead canopy.
box(landmarks,15,.8,2,stationSteel,72,7,-76);
for(const x of [65,79])box(landmarks,.75,14,.8,stationSteel,x,7,-76);
box(landmarks,13,.22,1.1,stationLight,72,13,-76,false);
addBillboard(72,17,-77,12,4,neonPink);
addBillboard(61,9,-62,5,8,neonCyan,.22);
addBillboard(84,8,-88,5,7,neonGold,-.18);
// Narrow side-street portal with lanterns and repeating shop fronts.
box(landmarks,1,8,1,stationSteel,96,4,-48);
box(landmarks,1,8,1,stationSteel,110,4,-48);
box(landmarks,15,.65,1.2,stationSteel,103,8,-48);
for(let i=0;i<4;i++){
 const x=98+i*3.3;
 box(landmarks,2.4,3.4,.35,stationSteel,x,2.1,-48.8);
 box(landmarks,1.9,1.2,.12,i%2?neonCyan:neonPink,x,3.1,-48.55,false);
 box(landmarks,.22,1.1,.22,stationLight,x,5.2,-48.6,false);
}
// Elevated transit line gives the skyline a recognizable layered silhouette.
box(landmarks,42,.8,3.2,stationSteel,126,12,-102);
for(let i=0;i<7;i++)box(landmarks,.35,11,.35,stationSteel,108+i*6,5.5,-102);
for(let i=0;i<5;i++)box(landmarks,7,.25,.35,stationLight,111+i*7,12.55,-102,false);

// Mountain ridge and tree-covered foothills on the edge of the playable city.
const ridge=new THREE.Group();scene.add(ridge);
{const mGeo=new THREE.ConeGeometry(1,1,7),mMat=mat('mountain',0x344a51,.98),mountains=new THREE.InstancedMesh(mGeo,mMat,72),dummy=new THREE.Object3D();
for(let i=0;i<72;i++){const a=i/72*Math.PI*2,dist=440+(seeded(i,8)-.5)*30,h=55+seeded(i,2)*95,rad=30+seeded(i,5)*22;
 dummy.position.set(Math.cos(a)*dist,h/2-4,Math.sin(a)*dist);dummy.rotation.set(0,seeded(i,1)*2,0);dummy.scale.set(rad,h,rad);dummy.updateMatrix();mountains.setMatrixAt(i,dummy.matrix)}
mountains.instanceMatrix.needsUpdate=true;ridge.add(mountains)}
{const skyGeo=new THREE.SphereGeometry(900,20,12),skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color(0x0a1626)},mid:{value:new THREE.Color(0x274b63)},bot:{value:new THREE.Color(0xff9a5c)}},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vP;uniform vec3 top;uniform vec3 mid;uniform vec3 bot;void main(){float h=normalize(vP).y;vec3 c=h>.12?mix(mid,top,smoothstep(.12,.65,h)):mix(bot,mid,smoothstep(-.05,.12,h));gl_FragColor=vec4(c,1.);}'});const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-10;scene.add(sky)}
{const starGeo=new THREE.BufferGeometry(),sp=[];for(let i=0;i<500;i++){const a=seeded(i,41)*Math.PI*2,e=.15+seeded(i,43)*1.2,r=850;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r)}starGeo.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfe6ff,size:1.6,sizeAttenuation:false,transparent:true,opacity:.8,fog:false}));scene.add(stars)}
{const moon=new THREE.Mesh(new THREE.SphereGeometry(18,16,12),new THREE.MeshBasicMaterial({color:0xf4f7ff,fog:false}));moon.position.set(-420,330,-560);scene.add(moon);const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:lampGlowTex,color:0xbfd4ff,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));halo.position.copy(moon.position);halo.scale.set(180,180,1);scene.add(halo)}
// Park island, trees and lamps add human scale between the towers.
const park=new THREE.Group();scene.add(park);park.position.set(75,0,75);
const grass=mat('grass',0x294c3d),trunk=mat('trunk',0x59473b);
{const trunkGeo=new THREE.CylinderGeometry(.25,.4,3,6),crownGeo=new THREE.IcosahedronGeometry(1,1),trunks=new THREE.InstancedMesh(trunkGeo,trunk,32),crowns=new THREE.InstancedMesh(crownGeo,grass,32),dummy=new THREE.Object3D();
for(let i=0;i<32;i++){const x=(seeded(i,3)-.5)*68,z=(seeded(i,7)-.5)*68;
 dummy.position.set(x,1.5,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
 const cs=2.1+seeded(i,9)*1.3;dummy.position.set(x,4,z);dummy.scale.set(cs,cs,cs);dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix)}
trunks.instanceMatrix.needsUpdate=true;crowns.instanceMatrix.needsUpdate=true;park.add(trunks,crowns)}
function streetLamp(x,z){const g=new THREE.Group();g.position.set(x,0,z);box(g,.16,5,.16,mat('lampmetal',0x475a66,.4,.7),0,2.5,0);box(g,1.2,.12,.3,neonGold,.5,5,0);addLampGlow(g,.9,5,0);scene.add(g)}
const lampGlowMat=new THREE.SpriteMaterial({map:lampGlowTex,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false});
const lampPoolMat=new THREE.MeshBasicMaterial({color:0xffca7a,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false});
const lampPoolGeo=new THREE.CircleGeometry(3.4,20);lampPoolGeo.rotateX(-Math.PI/2);
function addLampGlow(parent,x,y,z){const s=new THREE.Sprite(lampGlowMat);s.position.set(x,y,z);s.scale.set(4.2,4.2,1);parent.add(s);const p=new THREE.Mesh(lampPoolGeo,lampPoolMat);p.position.set(x,.06,z);parent.add(p)}
for(let i=-7;i<=7;i+=2){streetLamp(i*block+10,9);streetLamp(9,i*block+10)}
// Character model: compact stylized human silhouette with layered streetwear and a readable face.
const personGeos={torso:new THREE.CapsuleGeometry(.43,.78,4,9),head:new THREE.SphereGeometry(.29,14,12),hair:new THREE.SphereGeometry(.3,12,9),leg:new THREE.CapsuleGeometry(.145,.5,3,7),arm:new THREE.CapsuleGeometry(.13,.48,3,7),hand:new THREE.SphereGeometry(.115,9,7)};
function makePerson(coat,skin=0xb98368){
 const g=new THREE.Group(),cloth=mat('coat'+coat,coat,.72,.04),skinMat=mat('skin'+skin,skin,.8),pants=mat('pants'+coat,0x172431,.82),trim=mat('trim'+coat,0x263744,.62,.12),hairMat=mat('hair'+coat,0x171b24,.9),shoeMat=mat('shoe'+coat,0x101820,.65,.12);
 const add=(geo,material,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
 // Neck, fitted jacket, inner shirt and waist layers.
 add(new THREE.CylinderGeometry(.105,.13,.2,10),skinMat,0,1.83,0);
 const torso=add(personGeos.torso,cloth,0,1.29,0,1.06,1.04,.88);
 add(new THREE.BoxGeometry(.24,.72,.045),mat('shirt'+coat,0x25313a,.9),0,1.34,.386);
 add(new THREE.BoxGeometry(.055,.7,.035),trim,0,1.34,.414);
 for(const side of[-1,1]){
  const lapel=add(new THREE.BoxGeometry(.17,.42,.055),trim,side*.14,1.64,.36,.8,1,.7);lapel.rotation.z=side*-.25;
  add(new THREE.BoxGeometry(.28,.18,.12),cloth,side*.34,1.68,0,1,.8,1);
  add(new THREE.BoxGeometry(.28,.22,.09),trim,side*.31,1.12,.34);
  add(new THREE.BoxGeometry(.16,.23,.035),trim,side*.31,1.3,.397);
 }
 add(new THREE.CylinderGeometry(.445,.46,.12,12),trim,0,.91,0);
 add(new THREE.BoxGeometry(.16,.1,.035),neonGold,0,.91,.46);
 // Head shape, hair cap, side locks, ears, eyes and nose face forward along +Z.
 add(personGeos.head,skinMat,0,2.08,0,1,1.08,.94);
 const cap=add(personGeos.hair,hairMat,0,2.25,-.015,1.04,.58,1.02);
 add(new THREE.BoxGeometry(.44,.09,.28),hairMat,0,2.29,.13);
 for(const side of[-1,1]){
  add(new THREE.BoxGeometry(.09,.25,.19),hairMat,side*.245,2.12,.02);
  add(new THREE.SphereGeometry(.065,8,7),skinMat,side*.285,2.06,0);
  add(new THREE.SphereGeometry(.035,8,6),mat('eyes'+coat,0x18212a,.35),side*.105,2.1,.267);
  add(new THREE.BoxGeometry(.095,.025,.035),hairMat,side*.105,2.16,.27);
 }
 add(new THREE.ConeGeometry(.055,.13,7),skinMat,0,2.035,.29).rotation.x=Math.PI/2;
 // Articulated limbs keep the existing procedural walk animation.
 const limbs={legs:[],arms:[]};
 for(const x of[-.205,.205]){
  const leg=new THREE.Group();leg.position.set(x,.88,0);g.add(leg);
  const upper=new THREE.Mesh(personGeos.leg,pants);upper.position.y=-.32;leg.add(upper);
  const knee=new THREE.Mesh(new THREE.SphereGeometry(.15,9,7),trim);knee.position.y=-.55;leg.add(knee);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(.23,.14,.43),shoeMat);shoe.position.set(0,-.73,.08);leg.add(shoe);
  const sole=new THREE.Mesh(new THREE.BoxGeometry(.235,.035,.44),mat('sole'+coat,0x080d12,.9));sole.position.set(0,-.8,.08);leg.add(sole);
  g.add(leg);limbs.legs.push(leg);
  const arm=new THREE.Group();arm.position.set(x<0?-.46:.46,1.66,0);g.add(arm);
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.19,9,7),cloth);shoulder.position.y=-.06;arm.add(shoulder);
  const sleeve=new THREE.Mesh(personGeos.arm,cloth);sleeve.position.y=-.31;arm.add(sleeve);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.125,.13,.1,9),trim);cuff.position.y=-.53;arm.add(cuff);
  const hand=new THREE.Mesh(personGeos.hand,skinMat);hand.position.y=-.64;arm.add(hand);
  limbs.arms.push(arm);
 }
 // Small shoulder strap and back panel add depth without expensive geometry.
 const strap=add(new THREE.BoxGeometry(.09,.9,.07),trim,.34,1.36,-.39);strap.rotation.z=-.16;
 const back=add(new THREE.BoxGeometry(.38,.48,.16),mat('backpack'+coat,0x202b34,.9),0,1.34,-.45);
 g.userData.rig=limbs;g.userData.animPhase=Math.random()*Math.PI*2;return g;
}
const player=makePerson(0x1c3e56,0xd5a27e);scene.add(player);player.position.set(0,0,18);

const npcs=[];
const npcActiveRadius=92,npcVisibleRadius=138;
const npcProfiles=[
 {name:'Mika Tanaka',role:'STREET VENDOR',line:'The station has been closed for years. Still, I hear trains after midnight.'},
 {name:'Daichi Sato',role:'DELIVERY RIDER',line:'A black car has been circling this block. No plates, no passengers.'},
 {name:'Yuna Kato',role:'MUSICIAN',line:'Your father used to come here. He always watched the rooftops.'},
 {name:'Kenji Mori',role:'NIGHT SHIFT WORKER',line:'Security cameras near the old terminal went dark last week.'},
 {name:'Hana Watanabe',role:'LOCAL RESIDENT',line:'If you are following that signal, stay away from the eastern underpass.'},
 {name:'Riku Arai',role:'ARCADE TECH',line:'People keep asking about a data shard. I pretend not to know what that means.'}
];
const npcColors=[0x9b465a,0x456c68,0x9a8255,0x43577d,0x69517c,0x7b654f];
for(let i=0;i<(lowPower?10:22);i++){
 const p=makePerson(npcColors[i%npcColors.length],i%2?0xc18e70:0xd7ae91);
 let sx=(seeded(i,21)-.5)*190,sz=(seeded(i,31)-.5)*190,tries=0;
 while(collidesAt(sx,sz,.8)&&tries++<24){sx=(seeded(i,21+tries*7)-.5)*190;sz=(seeded(i,31+tries*13)-.5)*190}
 p.position.set(sx,0,sz);
 Object.assign(p.userData,{phase:seeded(i,4)*6.28,speed:.4+seeded(i,8)*.55,origin:p.position.clone(),profile:npcProfiles[i%npcProfiles.length],state:'WANDER'});
 scene.add(p);npcs.push(p);
}
// Drivable vehicles: arcade handling, simple suspension bob and world-boundary checks.
function makeCar(x,z,color,angle=0){
 const g=new THREE.Group();const bodyMat=mat('carbody'+color,color,.34,.62);
 box(g,2.45,.72,4.8,bodyMat,0,.72,0);box(g,1.8,.8,2.35,darkGlass,0,1.38,-.18);
 box(g,2.2,.12,.12,neonCyan,0,.9,2.42,false);
 const wheelMat=mat('rubber',0x0a1017,.96);
 const hubGeo=new THREE.CylinderGeometry(.2,.2,.26,10),hubMat=mat('hub',0xb8c4cc,.35,.85);
 for(const xw of [-1.25,1.25])for(const zw of [-1.55,1.55]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.24,12),wheelMat);wh.rotation.z=Math.PI/2;wh.position.set(xw,.4,zw);g.add(wh);const rim=new THREE.Mesh(new THREE.TorusGeometry(.42,.05,6,14),hubMat);rim.rotation.y=Math.PI/2;rim.position.set(xw<0?-1.36:1.36,.4,zw);g.add(rim);const hub=new THREE.Mesh(hubGeo,hubMat);hub.rotation.z=Math.PI/2;hub.position.set(xw,.4,zw);g.add(hub)}
 const hlMat=mat('headlight',0xfff6d8,.2,.1,0xffedb5),tlMat=mat('taillight',0xff2244,.3,.1,0xcc0022);
 box(g,.5,.16,.08,hlMat,-.75,.78,2.42,false);box(g,.5,.16,.08,hlMat,.75,.78,2.42,false);
 box(g,.55,.14,.08,tlMat,-.8,.82,-2.42,false);box(g,.55,.14,.08,tlMat,.8,.82,-2.42,false);
 box(g,2.5,.3,.25,darkGlass,0,.42,2.35,false);box(g,2.5,.35,.3,darkGlass,0,.45,-2.35,false);
 box(g,1.9,.1,1.6,bodyMat,0,1.82,-.18,false);
 g.position.set(x,0,z);g.rotation.y=angle;scene.add(g);g.userData={speed:0,angle,occupied:false};return g;
}
const cars=[makeCar(9,4,0x9c345e),makeCar(-12,-13,0x1c8990,1.4),makeCar(27,-31,0xb58b48,-.8),makeCar(-38,24,0x536e9c,2.4)];
const _hlMat=new THREE.MeshBasicMaterial({color:0xfff2c4,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false});
const _hlGeo=new THREE.ConeGeometry(1.5,9,12,1,true);_hlGeo.rotateX(Math.PI/2);_hlGeo.translate(0,0,4.5);
for(const car of cars){for(const hx of[-.75,.75]){const cone=new THREE.Mesh(_hlGeo,_hlMat);cone.position.set(hx,.72,2.4);car.add(cone)}}
let activeCar=null;
const marker=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,.075,8,36),neonPink);ring.rotation.x=Math.PI/2;marker.add(ring);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,5,8),new THREE.MeshBasicMaterial({color:0xff478e,transparent:true,opacity:.4}));beam.position.y=2.5;marker.add(beam);marker.position.set(-18,0,-18);scene.add(marker);
const keys={};let started=false,done=false,sprint=false,heading=0,pitch=0,joy={x:0,y:0},elapsed=0;
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3(),_v4=new THREE.Vector3(),_target=new THREE.Vector3(),_offset=new THREE.Vector3();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key==='Shift')sprint=true;if(e.key===' '){e.preventDefault();pulse()}});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key==='Shift')sprint=false});
function bindJoystick(){const base=$('#joystick'),stick=$('#stick');if(!base)return;let on=false;const move=e=>{const r=base.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),m=37,x=l>m?dx/l*m:dx,y=l>m?dy/l*m:dy;joy={x:x/m,y:y/m};stick.style.transform=`translate(${x}px,${y}px)`};base.addEventListener('pointerdown',e=>{on=true;base.setPointerCapture(e.pointerId);move(e)});base.addEventListener('pointermove',e=>on&&move(e));const stop=()=>{on=false;joy={x:0,y:0};stick.style.transform='translate(0,0)'};base.addEventListener('pointerup',stop);base.addEventListener('pointercancel',stop)}
bindJoystick();
const look=$('#look-pad');if(look){let id=null,last={x:0,y:0};look.addEventListener('pointerdown',e=>{id=e.pointerId;last={x:e.clientX,y:e.clientY};look.setPointerCapture(id)});look.addEventListener('pointermove',e=>{if(id!==e.pointerId)return;heading+=(e.clientX-last.x)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-last.y)*.003,-.3,.4);last={x:e.clientX,y:e.clientY}});look.addEventListener('pointerup',()=>id=null);look.addEventListener('pointercancel',()=>id=null)}
const dragLook={id:null,x:0,y:0};
canvas.addEventListener('pointerdown',e=>{dragLook.id=e.pointerId;dragLook.x=e.clientX;dragLook.y=e.clientY;try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(dragLook.id!==e.pointerId)return;heading+=(e.clientX-dragLook.x)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-dragLook.y)*.003,-.3,.4);dragLook.x=e.clientX;dragLook.y=e.clientY});
['pointerup','pointercancel'].forEach(ev=>canvas.addEventListener(ev,e=>{if(dragLook.id===e.pointerId)dragLook.id=null}));
$('#sprint')?.addEventListener('pointerdown',()=>sprint=true);['pointerup','pointerleave','pointercancel'].forEach(ev=>$('#sprint')?.addEventListener(ev,()=>sprint=false));
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
const dialogue=$('#dialogue');
function speak(name,line){if(!dialogue)return;dialogue.innerHTML='<b>'+name+'</b><span>'+line+'</span>';dialogue.classList.add('show');clearTimeout(speak.timer);speak.timer=setTimeout(()=>dialogue.classList.remove('show'),5200)}
const story=[
 ['AKIRA MORI','Ren. You found the first shard. Your father left more than a message.'],
 ['REN TAKAHASHI','Then tell me where to look.'],
 ['AKIRA MORI','The old metro terminal. And Ren... someone else is tracking the signal.']
];
function nearestNPC(maxDistance=4.8){
 let found=null,best=maxDistance;
 for(const npc of npcs){if(!npc.visible)continue;const d=player.position.distanceTo(npc.position);if(d<best){best=d;found=npc}}
 return found;
}
function collidesAt(x,z,radius=.72){
 for(const c of buildingColliders){
  const px=THREE.MathUtils.clamp(x,c.minX,c.maxX),pz=THREE.MathUtils.clamp(z,c.minZ,c.maxZ);
  const dx=x-px,dz=z-pz;if(dx*dx+dz*dz<radius*radius)return true;
 }
 return false;
}
let streamClock=0;
function updateWorldStreaming(dt){
 streamClock+=dt;if(streamClock<.25)return;streamClock=0;
 const focus=activeCar?activeCar.position:player.position;
 for(const district of streamedDistricts){
  const c=district.userData.streamCenter;
  district.visible=(c.x-focus.x)**2+(c.z-focus.z)**2<185*185;
 }
 for(const npc of npcs){
  const d2=npc.position.distanceToSquared(focus);
  npc.visible=d2<npcVisibleRadius*npcVisibleRadius;
  npc.userData.simActive=d2<npcActiveRadius*npcActiveRadius;
 }
}
let qualityClock=0,fpsFrames=0,fpsTime=0;
function updateAdaptiveQuality(dt){
 fpsFrames++;fpsTime+=dt;qualityClock+=dt;
 if(qualityClock<2)return;
 const fps=fpsFrames/Math.max(.001,fpsTime);
 const target=fps<27?Math.max(.62,renderScale-.12):(fps>52?Math.min(maxRenderScale,renderScale+.04):renderScale);
 if(Math.abs(target-renderScale)>.015){renderScale=target;renderer.setPixelRatio(renderScale);renderer.setSize(innerWidth,innerHeight,false)}
 const badge=$('#fps');if(badge)badge.textContent=Math.round(fps)+' FPS • '+Math.round(renderScale*100)+'%'+(location.search.includes('debug')?' • '+renderer.info.render.calls+' CALLS':'');
 qualityClock=0;fpsFrames=0;fpsTime=0;
}
function interact(){
 if(activeCar){activeCar.userData.occupied=false;activeCar=null;toast('EXITED VEHICLE');return}
 let nearest=null,dist=4.2;
 for(const c of cars){const d=player.position.distanceTo(c.position);if(d<dist){nearest=c;dist=d}}
 const nearbyNPC=nearestNPC();
 if(nearbyNPC){
  nearbyNPC.userData.state='TALKING';nearbyNPC.userData.talkStart=elapsed;
  const profile=nearbyNPC.userData.profile;
  speak(profile.name+' // '+profile.role,profile.line);
  toast('LOCAL CONTACT // '+profile.name.toUpperCase());
  return;
 }
 if(nearest){activeCar=nearest;activeCar.userData.occupied=true;toast('VEHICLE ENTERED // WASD TO DRIVE');return}
 if(!done&&player.position.distanceTo(marker.position)<4.5){done=true;$('#objective-title').textContent='THE FIRST MEMORY';$('#objective-copy').textContent='Akira has traced the signal to the abandoned metro terminal.';$('#progress-fill').style.width='42%';$('#interaction').textContent='NEW OBJECTIVE // FIND AKIRA';speak(story[0][0],story[0][1]);setTimeout(()=>speak(story[1][0],story[1][1]),2100);setTimeout(()=>speak(story[2][0],story[2][1]),4200);toast('STORY UPDATE // MEMORY SHARD 01');return}
 toast('NO INTERACTION IN RANGE');
}
$('#interact')?.addEventListener('click',interact);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e'&&started)interact()});
const pulseWave=new THREE.Mesh(new THREE.SphereGeometry(.6,12,8),new THREE.MeshBasicMaterial({color:0x55eaff,wireframe:true,transparent:true,opacity:0}));
pulseWave.visible=false;scene.add(pulseWave);
let pulseStart=-99;
function pulse(){
 if(!started)return;
 pulseWave.position.copy(player.position);pulseWave.position.y+=1;pulseWave.visible=true;pulseStart=elapsed;
 toast('CITY SCAN // SIGNAL PING');
}
function updatePulse(){
 if(!pulseWave.visible)return;
 const t=elapsed-pulseStart,scale=.6+t*3.4;
 if(t>2.8||scale>=10){pulseWave.visible=false;return}
 pulseWave.scale.setScalar(scale);pulseWave.material.opacity=Math.max(0,.85-t*.3);
}
$('#pulse')?.addEventListener('pointerdown',pulse);

$('#start-button').addEventListener('click',()=>{started=true;$('#intro-card').style.display='none';toast('WELCOME TO VICE CITY, REN.')});
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);const frameDt=clock.getDelta(),dt=Math.min(frameDt,.04);elapsed+=dt;
 marker.position.y=Math.sin(elapsed*2)*.16;ring.rotation.z=elapsed*.55;updatePulse();
 updateWorldStreaming(dt);
 for(const p of npcs){
  const u=p.userData;if(!u.simActive)continue;
  const moving=u.state!=='TALKING';
  if(moving){const a=elapsed*.22*u.speed+u.phase;
  p.position.x=u.origin.x+Math.sin(a)*2.5;p.position.z=u.origin.z+Math.cos(a*.8)*2.5;
  p.rotation.y=Math.atan2(Math.cos(a)*u.speed,-Math.sin(a*.8)*u.speed);}
  const swing=moving?Math.sin(elapsed*4.2*u.speed+u.phase)*.42:0;
  p.userData.rig.legs[0].rotation.x=swing;p.userData.rig.legs[1].rotation.x=-swing;
  p.userData.rig.arms[0].rotation.x=-swing*.75;p.userData.rig.arms[1].rotation.x=swing*.75;
  if(u.state==='TALKING'&&elapsed-u.talkStart>4)u.state='WANDER';
 }
 const movingPlayer=started&&!activeCar&&((keys.w||keys.a||keys.s||keys.d||joy.x||joy.y||keys.arrowup||keys.arrowdown||keys.arrowleft||keys.arrowright));
 const playerSwing=movingPlayer?Math.sin(elapsed*(sprint?10:7))*0.58:Math.sin(elapsed*2)*.025;
 player.userData.rig.legs[0].rotation.x=playerSwing;player.userData.rig.legs[1].rotation.x=-playerSwing;
 player.userData.rig.arms[0].rotation.x=-playerSwing*.8;player.userData.rig.arms[1].rotation.x=playerSwing*.8;
 if(started){
  const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y;
  const r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
  if(activeCar){
   const v=activeCar.userData;v.speed=THREE.MathUtils.damp(v.speed,f*23,1.9,dt);v.angle+=(r*1.45*dt)*(Math.abs(v.speed)>.5?Math.sign(v.speed):1);activeCar.rotation.y=v.angle;
   const next=_v1.set(Math.sin(v.angle),0,Math.cos(v.angle)).multiplyScalar(v.speed*dt).add(activeCar.position);
   if(Math.abs(next.x)<worldRadius*block-10&&Math.abs(next.z)<worldRadius*block-10&&!collidesAt(next.x,next.z,1.85)){activeCar.position.copy(next)}
   else v.speed=0;
   player.position.copy(activeCar.position);player.position.y=0;
   $('#interaction').textContent='DRIVING // TAP ACT TO EXIT';
  }else{
   const v=_v2.set(r,0,f);if(v.lengthSq()>1)v.normalize();
   const fw=_v3.set(Math.sin(heading),0,Math.cos(heading)),rt=_v4.set(Math.cos(heading),0,-Math.sin(heading));
   const dir=rt.multiplyScalar(v.x).add(fw.multiplyScalar(v.z));
   const step=_v1.copy(dir).multiplyScalar((sprint?10:5.8)*dt),nextX=THREE.MathUtils.clamp(player.position.x+step.x,-worldRadius*block+8,worldRadius*block-8),nextZ=THREE.MathUtils.clamp(player.position.z+step.z,-worldRadius*block+8,worldRadius*block-8);
   if(!collidesAt(nextX,player.position.z,.72))player.position.x=nextX;
   if(!collidesAt(player.position.x,nextZ,.72))player.position.z=nextZ;
   if(dir.lengthSq()>.01)player.rotation.y=Math.atan2(dir.x,dir.z);
   const closeCar=cars.some(c=>player.position.distanceTo(c.position)<4.2);
   const contact=nearestNPC();
   $('#interaction').textContent=contact?'TAP ACT TO TALK // '+contact.userData.profile.name.toUpperCase():(closeCar?'TAP ACT TO ENTER VEHICLE':(!done&&player.position.distanceTo(marker.position)<4.5?'TAP ACT TO INVESTIGATE':'EXPLORE VICE CITY // FIND THE SIGNAL'));
  }
 }
 const focus=activeCar?activeCar.position:player.position;
 const target=_target.set(focus.x,2.25,focus.z);
 const offset=_offset.set(Math.sin(heading)*9,5.3,Math.cos(heading)*9);
 camera.position.lerp(_v1.copy(target).add(offset),1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+pitch*2,target.z-2);
 updateAdaptiveQuality(frameDt);
 renderer.info.reset();
 if(composer)composer.render();else renderer.render(scene,camera);
 if(!animate._ready){animate._ready=true;document.querySelector('#loading')?.classList.add('hidden')}
}
if(!lowPower){try{const rt=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{samples:2});composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));bloomPass=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.55,.65,.82);composer.addPass(bloomPass);composer.addPass(new OutputPass())}catch(e){composer=null;console.warn('Bloom disabled:',e.message)}}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(composer)composer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(renderScale);renderer.setSize(innerWidth,innerHeight,false)});
// Loading screen hides on the first rendered frame (see animate).
updateWorldStreaming(1);

window.__VL={renderer,scene,camera,player,cars,npcs,buildingColliders,laneCount:lanePlacements.length,getHeading:()=>heading,getStarted:()=>started,composer};