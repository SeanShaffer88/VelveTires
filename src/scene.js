import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { roadCenter, roadSlope, districtAt } from './simulation.js';

const CHUNK = 40, COUNT = 26, BUILDINGS = COUNT * 8;
const random = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const skyVertex = `varying vec3 direction; void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const skyFragment = `varying vec3 direction;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 d=normalize(direction); float h=d.y;
vec3 color=mix(vec3(.48,.015,.035),vec3(.006,.013,.045),smoothstep(-.05,.75,h));
float ribbons=sin(d.x*14.+d.z*9.+sin(h*18.)*2.)*sin(h*28.+d.x*6.);
color+=vec3(.18,.008,.02)*smoothstep(.05,.65,ribbons)*(1.-smoothstep(.2,.65,h));
float moon=dot(d,normalize(vec3(.10,.50,-1.)));float disk=smoothstep(.9971,.9975,moon);
float crater=sin(d.x*210.)*sin(d.y*240.)*.12;
color+=vec3(.16,.47,.62)*pow(max(0.,moon),130.)*.5;
color=mix(color,vec3(.49,.79,.91)+crater,disk);
vec2 grid=floor(d.xz/(abs(d.y)+.15)*420.);float stars=step(.9975,hash(grid))*smoothstep(.15,.55,h);
color+=vec3(.53,.66,.76)*stars;
float horizon=exp(-abs(h+.015)*20.); color+=vec3(.3,.05,.045)*horizon;
gl_FragColor=vec4(color,1.);}`;

export class CityScene {
  constructor(container, settings, onFailure) {
    this.container = container; this.settings = { ...settings }; this.onFailure = onFailure; this.frameCount = 0; this.chunk = null; this.lost = false;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x111725); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.25;
    this.renderer.domElement.setAttribute('aria-label', 'Midnight gothic city road');
    container.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0x352237, .0025);
    this.camera = new THREE.PerspectiveCamera(65, 1, .1, 2000);
    this.scene.add(new THREE.HemisphereLight(0x96bcd7, 0x393449, 2.3));
    const moonlight = new THREE.DirectionalLight(0x97b9e9, 2); moonlight.position.set(-100, 100, -100); this.scene.add(moonlight);
    const warm = new THREE.DirectionalLight(0xea6a52, 1.4); warm.position.set(100, 20, -300); this.scene.add(warm);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, side: THREE.BackSide, depthWrite: false, fog: false })); this.scene.add(this.sky);
    this.resources = []; this.materials = [];
    const box = this.geometry(new THREE.BoxGeometry(1, 1, 1));
    const roof = this.geometry(new THREE.ConeGeometry(1, 1, 4)); roof.rotateY(Math.PI / 4);
    const cone = this.geometry(new THREE.ConeGeometry(1, 1, 8));
    const cylinder = this.geometry(new THREE.CylinderGeometry(1, 1, 1, 8));
    const ball = this.geometry(new THREE.SphereGeometry(1, 8, 6));
    const bodyMat = this.material(new THREE.MeshLambertMaterial({ color: 0x5d7289 }));
    const roofMat = this.material(new THREE.MeshLambertMaterial({ color: 0x17253b }));
    const trimMat = this.material(new THREE.MeshLambertMaterial({ color: 0x35495c }));
    const windowMat = this.material(new THREE.MeshBasicMaterial({ color: 0xffbd78 }));
    const lampMat = this.material(new THREE.MeshBasicMaterial({ color: 0xffc48b }));
    const cyanMat = this.material(new THREE.MeshBasicMaterial({ color: 0x42c7d4 }));
    this.bodies = this.instances(box, bodyMat, BUILDINGS);
    this.roofs = this.instances(roof, roofMat, BUILDINGS);
    this.trims = this.instances(box, trimMat, BUILDINGS * 2);
    this.towers = this.instances(cylinder, bodyMat, BUILDINGS);
    this.spikes = this.instances(cone, roofMat, BUILDINGS);
    this.windows = this.instances(box, windowMat, BUILDINGS * 30);
    this.posts = this.instances(cylinder, trimMat, COUNT * 4);
    this.lamps = this.instances(ball, lampMat, COUNT * 4);
    this.lampCaps = this.instances(cone, roofMat, COUNT * 4);
    this.rails = this.instances(box, trimMat, COUNT * 4);
    this.roadGeometry = this.geometry(new THREE.BufferGeometry());
    this.road = new THREE.Mesh(this.roadGeometry, this.material(new THREE.MeshLambertMaterial({ color: 0x142035, side: THREE.DoubleSide }))); this.scene.add(this.road);
    this.edgeGeometry = this.geometry(new THREE.BufferGeometry());
    this.edges = new THREE.Mesh(this.edgeGeometry, cyanMat); this.scene.add(this.edges);
    this.ribbonGeometry = this.geometry(new THREE.BufferGeometry());
    this.ribbons = new THREE.Mesh(this.ribbonGeometry, this.material(new THREE.MeshBasicMaterial({ color: 0xb74c63, transparent: true, opacity: .65 }))); this.scene.add(this.ribbons);
    this.dash = this.instances(box, this.material(new THREE.MeshBasicMaterial({ color: 0xccab7e })), COUNT * 3);
    this.puddles = this.instances(box, this.material(new THREE.MeshBasicMaterial({ color: 0x3c8ca8, transparent: true, opacity: .14 })), COUNT * 12);
    const groundGeometry = this.geometry(new THREE.PlaneGeometry(3000, 3000)); groundGeometry.rotateX(-Math.PI / 2);
    this.ground = new THREE.Mesh(groundGeometry, this.material(new THREE.MeshLambertMaterial({ color: 0x0f1a2b }))); this.ground.position.y = -.04; this.scene.add(this.ground);
    this.water = new THREE.Mesh(groundGeometry, this.material(new THREE.MeshBasicMaterial({ color: 0x1d4961, transparent: true, opacity: .28 }))); this.water.position.y = -.02; this.scene.add(this.water);
    this.dummy = new THREE.Object3D();
    this.composer = new EffectComposer(this.renderer); this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .65, .65, .7); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.contextLost = (e) => { e.preventDefault(); this.lost = true; onFailure('Graphics paused because the browser lost its WebGL context. Reload the page to restore your ride.'); };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLost);
    this.resize = () => { this.setSize(); if (this.lastState) this.render(this.lastState); }; window.addEventListener('resize', this.resize); this.setSize();
  }
  geometry(g) { this.resources.push(g); return g; }
  material(m) { this.materials.push(m); return m; }
  instances(geometry, material, count) { const mesh = new THREE.InstancedMesh(geometry, material, count); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; this.scene.add(mesh); return mesh; }
  put(mesh, i, x, y, z, sx, sy, sz, yaw = 0) { this.dummy.position.set(x, y, z); this.dummy.scale.set(sx, sy, sz); this.dummy.rotation.set(0, yaw, 0); this.dummy.updateMatrix(); mesh.setMatrixAt(i, this.dummy.matrix); }
  setSize() { const w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight); const ratio = Math.min(window.devicePixelRatio || 1, this.settings.quality === 'low' ? 1 : 1.5); this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h); this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  configure(settings) { const changed = settings.quality !== this.settings.quality; this.settings = settings; if (changed) this.setSize(); }
  rebuild(distance) {
    this.chunk = Math.floor(distance / CHUNK);
    let building = 0, window = 0, tower = 0, lamp = 0, dash = 0, puddle = 0, rail = 0;
    const positions = [], edges = [], ribbons = [];
    const quad = (dest, x1, x2, s1, s2, y) => { const c1 = roadCenter(s1), c2 = roadCenter(s2); dest.push(c1+x1,y,-s1,c1+x2,y,-s1,c2+x1,y,-s2,c1+x2,y,-s1,c2+x2,y,-s2,c2+x1,y,-s2); };
    for (let k = -2; k < COUNT - 2; k++) {
      const segment = this.chunk + k, s = segment * CHUNK;
      for (let j = 0; j < 10; j++) {
        const a=s+j*4,b=a+4;quad(positions,-8.7,8.7,a,b,.01);
        for (const edge of [-8.2,8.2]) quad(edges,edge-.035,edge+.035,a,b,.035);
        for (const ribbon of [-5.9,-5.7,5.7,5.9]) quad(ribbons,ribbon-.025,ribbon+.025,a,b,.04);
      }
      for (let j=0;j<3;j++) { const z=s+j*13;this.put(this.dash,dash++,roadCenter(z),.04,-z,.085,.035,5,-Math.atan(roadSlope(z))); }
      for (let j=0;j<12;j++) { const z=s+j*3.3;const x=(random(segment*23+j)*2-1)*7.5;this.put(this.puddles,puddle++,roadCenter(z)+x,.03,-z,.08+random(j*31+segment)*.2,.008,2+random(j*71)*7); }
      for (const side of [-1,1]) {
        for (let j=0;j<4;j++) {
          const z=s+j*10+4, seed=(((segment%60)+60)%60)*71+j*13+(side+1)*93;
          const width=6+random(seed)*4, height=9+random(seed+1)*22, depth=8;
          const x=roadCenter(z)+side*(13+width*.5);
          this.put(this.bodies,building,x,height*.5,-z,width,height,depth);
          this.bodies.setColorAt(building,new THREE.Color().setHSL(.59+random(seed+5)*.04,.2,.18+random(seed+6)*.18));
          this.put(this.roofs,building,x,height+3.3,-z,width*.78,6.6,depth*.78);
          this.put(this.trims,building*2,x,height-.35,-z,width+.4,.4,depth+.3);
          this.put(this.trims,building*2+1,x,2.4,-z,width+.4,.25,depth+.3);
          if (random(seed+12)>.55) {
            const tx=x-side*width*.38;
            this.put(this.towers,tower,tx,(height+5)*.5,-z+3,1.35,height+5,1.35);
            this.put(this.spikes,tower,tx,height+10,-z+3,1.9,10,1.9);tower++;
          }
          for(let row=0;row<Math.min(6,Math.floor(height/3.7));row++) {
            for(let col=0;col<3;col++) {
              if(random(seed+row*31+col*3)>.28){this.put(this.windows,window++,x-side*(width*.5+.025),3.7+row*3.5,-z-2.6+col*2.6,.045,1.5,.65);}
            }
            for(let col=0;col<2;col++) {
              if(random(seed+row*41+col*7)>.28){this.put(this.windows,window++,x-width*.25+col*width*.5,3.7+row*3.5,-z+depth*.5+.025,.75,1.5,.045);}
            }
          }
          building++;
        }
        for(let j=0;j<2;j++) {
          const z=s+j*20+7,x=roadCenter(z)+side*9.8;
          this.put(this.posts,lamp,x,3.1,-z,.08,6.2,.08);
          this.put(this.lamps,lamp,x,6.2,-z,.22,.35,.22);
          this.put(this.lampCaps,lamp,x,6.7,-z,.45,.6,.45);lamp++;
          this.put(this.rails,rail++,roadCenter(z)+side*10.8,.4,-z,.5,.8,18,-Math.atan(roadSlope(z)));
        }
      }
    }
    for (const [mesh,count] of [[this.bodies,building],[this.roofs,building],[this.trims,building*2],[this.towers,tower],[this.spikes,tower],[this.windows,window],[this.posts,lamp],[this.lamps,lamp],[this.lampCaps,lamp],[this.dash,dash],[this.puddles,puddle],[this.rails,rail]]) {mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
    for(const [geometry,data] of [[this.roadGeometry,positions],[this.edgeGeometry,edges],[this.ribbonGeometry,ribbons]]) { const attr = geometry.getAttribute('position'); if(attr && attr.array.length === data.length) {attr.array.set(data);attr.needsUpdate=true;} else geometry.setAttribute('position',new THREE.Float32BufferAttribute(data,3));geometry.computeVertexNormals();geometry.computeBoundingSphere(); }
    this.windowCount=window;
  }
  render(state) {
    this.lastState = state;
    if(this.lost)return;
    if(this.chunk!==Math.floor(state.distance/CHUNK))this.rebuild(state.distance);
    const z=state.distance, reduced=this.settings.reducedMotion;
    const sway=reduced?0:Math.sin(state.elapsed*.9)*.035*Math.min(1,state.speed/8);
    this.camera.position.set(roadCenter(z)+state.lateral,2.5+sway,-z);
    this.camera.up.set(reduced?0:-state.steer*.045,1,0);
    this.camera.lookAt(roadCenter(z+35)+state.lateral*.75,2.4,-z-35);
    this.sky.position.copy(this.camera.position);this.ground.position.set(roadCenter(z),-.04,-z-300);this.water.position.set(roadCenter(z),-.02,-z-300);
    const district=districtAt(z);this.water.visible=district===1;
    this.scene.fog.density=district===2?.0031:.0024;
    this.ribbons.visible=!reduced;
    this.bloom.strength=this.settings.glow*.8;
    this.bloom.enabled=this.settings.quality!=='low' && this.settings.glow>.02;
    this.renderer.info.autoReset=false;this.renderer.info.reset();
    this.composer.render();this.frameCount++;
  }
  diagnostics() { return { frames: this.frameCount, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures, calls: this.renderer.info.render.calls, windows: this.windowCount, lost: this.lost }; }
  dispose() { window.removeEventListener('resize',this.resize); this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);for(const g of this.resources)g.dispose();for(const m of this.materials)m.dispose();this.sky.geometry.dispose();this.sky.material.dispose();this.composer.passes.forEach(p=>p.dispose?.());this.composer.dispose();this.renderer.dispose();this.renderer.domElement.remove(); }
}
