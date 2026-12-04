import { GentleWeather, normalizeWeather } from './visuals/weather.js';
import { LandmarkReveals } from './visuals/landmark-reveals.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { roadCenter, roadSlope, originFor, localPoint, districtInfo, chunkFeatures, DEFAULT_SEED } from './world.js';
import { GothicScenery, SCENERY_CHUNKS } from './visuals/scenery.js';
import { WetRoad } from './visuals/wet-road.js';
import { CrimsonSky } from './visuals/sky.js';
const CHUNK=40,COUNT=SCENERY_CHUNKS;
const hash=(n)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
export function normalizeLook(value){return {yaw:Number.isFinite(value?.yaw)?THREE.MathUtils.clamp(value.yaw,-Math.PI/3,Math.PI/3):0,pitch:Number.isFinite(value?.pitch)?THREE.MathUtils.clamp(value.pitch,-Math.PI/9,Math.PI/9):0};}
export function photoSize(width,height){if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new Error('The game view is unavailable for a photo.');const scale=Math.min(1,1920/width,1080/height);return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};}
export class CityScene {
  constructor(container,settings,onFailure){
    this.container=container;this.settings={...settings};this.onFailure=onFailure;this.frameCount=0;this.chunk=null;this.routeSeed=DEFAULT_SEED;this.origin=originFor(0,DEFAULT_SEED);this.worldKey=null;this.lost=false;this.resources=[];this.materials=[];this.disposed=false;this.residentLandmarks=Object.freeze([]);this.look={yaw:0,pitch:0};
    this.renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});this.renderer.setClearColor(0x08101e);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.0;this.renderer.domElement.setAttribute('aria-label','Midnight gothic city road');container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();this.scene.fog=new THREE.FogExp2(0x302039,.0025);this.baseFogColor=new THREE.Color(0x302039);this.mistFogColor=new THREE.Color(0x71869b);this.camera=new THREE.PerspectiveCamera(65,1,.1,2000);
    this.scene.add(new THREE.HemisphereLight(0x91bdeb,0x28273a,1.9));const moon=new THREE.DirectionalLight(0x8cbef2,1.65);moon.position.set(-100,100,-100);this.scene.add(moon);const dusk=new THREE.DirectionalLight(0xc84254,.7);dusk.position.set(100,20,-300);this.scene.add(dusk);
    this.sky=new CrimsonSky(this.scene);this.scenery=new GothicScenery(this.scene);this.wetRoad=new WetRoad(this.scene);this.reveals=new LandmarkReveals(this.scene);this.weather=new GentleWeather(this.scene);
    const geo=(g)=>{this.resources.push(g);return g;},mat=(m)=>{this.materials.push(m);return m;};
    this.roadGeometry=geo(new THREE.BufferGeometry());this.road=this.mesh(this.roadGeometry,mat(new THREE.MeshLambertMaterial({color:0x111c2a,side:THREE.DoubleSide})));
    this.edgeGeometry=geo(new THREE.BufferGeometry());this.edges=this.mesh(this.edgeGeometry,mat(new THREE.MeshBasicMaterial({color:0x27b6d7})));
    this.ribbonGeometry=geo(new THREE.BufferGeometry());this.ribbons=this.mesh(this.ribbonGeometry,mat(new THREE.MeshBasicMaterial({color:0xe52f55,transparent:true,opacity:.72})));
    const box=geo(new THREE.BoxGeometry(1,1,1));this.dash=new THREE.InstancedMesh(box,mat(new THREE.MeshBasicMaterial({color:0xc8b28a})),COUNT*3);this.dash.frustumCulled=false;this.scene.add(this.dash);
    this.puddles=new THREE.InstancedMesh(box,mat(new THREE.MeshBasicMaterial({color:0x3b7c9b,transparent:true,opacity:.10,depthWrite:false})),COUNT*12);this.puddles.frustumCulled=false;this.scene.add(this.puddles);
    const floor=geo(new THREE.PlaneGeometry(3000,3000));floor.rotateX(-Math.PI/2);this.ground=this.mesh(floor,mat(new THREE.MeshLambertMaterial({color:0x111d2c})));this.ground.position.y=-.05;this.water=this.mesh(floor,mat(new THREE.MeshBasicMaterial({color:0x17334e,transparent:true,opacity:.28})));this.water.position.y=-.03;
    this.dummy=new THREE.Object3D();this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));this.bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.4,.6,.9);this.composer.addPass(this.bloom);this.composer.addPass(new OutputPass());
    this.contextLost=(event)=>{event.preventDefault();this.lost=true;onFailure('Graphics paused because the browser lost its WebGL context. Reload the page to restore your ride.');};this.renderer.domElement.addEventListener('webglcontextlost',this.contextLost);
    this.resize=()=>{this.setSize();if(this.lastState)this.render(this.lastState);};window.addEventListener('resize',this.resize);this.setSize();this.wetRoad.configure(this.settings);
  }
  mesh(geometry,material){const mesh=new THREE.Mesh(geometry,material);this.scene.add(mesh);return mesh;}
  put(mesh,i,x,y,z,sx,sy,sz,yaw=0){this.dummy.position.set(x,y,z);this.dummy.scale.set(sx,sy,sz);this.dummy.rotation.set(0,yaw,0);this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);}
  setSize(){const w=Math.max(1,this.container.clientWidth),h=Math.max(1,this.container.clientHeight),ratio=Math.min(window.devicePixelRatio||1,this.settings.quality==='low'?1:1.5);this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h);this.composer.setPixelRatio(ratio);this.composer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.wetRoad.resize(w,h);}
  configure(settings){const changed=settings.quality!==this.settings.quality;this.settings={...settings};this.wetRoad.configure(settings);if(changed)this.setSize();}
  rebuild(distance,routeSeed){
    this.routeSeed=routeSeed;this.origin=originFor(distance,routeSeed);this.chunk=this.origin.chunk;this.worldKey=`${routeSeed}:${this.chunk}`;const nextLandmarks=this.scenery.rebuild(distance,routeSeed,this.origin);this.wetRoad.rebuild(distance,routeSeed,this.origin);let dash=0,puddle=0;const positions=[],edges=[],ribbons=[];
    const quad=(out,x1,x2,s1,s2,y)=>{const c1=roadCenter(s1,routeSeed)-this.origin.x,c2=roadCenter(s2,routeSeed)-this.origin.x,z1=this.origin.distance-s1,z2=this.origin.distance-s2;out.push(c1+x1,y,z1,c1+x2,y,z1,c2+x1,y,z2,c1+x2,y,z1,c2+x2,y,z2,c2+x1,y,z2);};
    for(let k=-2;k<COUNT-2;k++){const segment=this.chunk+k,s=segment*CHUNK,seed=chunkFeatures(segment,routeSeed).seed;
      for(let j=0;j<10;j++){const a=s+j*4,b=a+4;quad(positions,-8.7,8.7,a,b,.01);for(const edge of[-8.2,8.2])quad(edges,edge-.045,edge+.045,a,b,.04);for(const line of[-6.1,-5.9,5.9,6.1])quad(ribbons,line-.035,line+.035,a,b,.045);}
      for(let j=0;j<3;j++){const at=s+j*13;this.put(this.dash,dash++,roadCenter(at,routeSeed)-this.origin.x,.045,this.origin.distance-at,.085,.03,5,-Math.atan(roadSlope(at,routeSeed)));}
      for(let j=0;j<12;j++){const at=s+j*3.3,x=(hash(seed*23+j)*2-1)*7.5;this.put(this.puddles,puddle++,roadCenter(at,routeSeed)-this.origin.x+x,.04,this.origin.distance-at,.1+hash(seed*31+j)*.2,.006,2+hash(j*71)*7);}
    }
    this.dash.count=dash;this.dash.instanceMatrix.needsUpdate=true;this.puddles.count=puddle;this.puddles.instanceMatrix.needsUpdate=true;
    for(const[geometry,data]of[[this.roadGeometry,positions],[this.edgeGeometry,edges],[this.ribbonGeometry,ribbons]]){const attr=geometry.getAttribute('position');if(attr&&attr.array.length===data.length){attr.array.set(data);attr.needsUpdate=true;}else geometry.setAttribute('position',new THREE.Float32BufferAttribute(data,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();}
    this.residentLandmarks=nextLandmarks;
  }
  render(state){
    this.lastState=state;if(this.lost||this.disposed)return;const seed=state.routeSeed??DEFAULT_SEED;if(this.worldKey!==`${seed}:${Math.floor(state.distance/CHUNK)}`)this.rebuild(state.distance,seed);
    const at=state.distance,reduced=this.settings.reducedMotion,sway=reduced?0:Math.sin(state.elapsed*.9)*.035*Math.min(1,state.speed/8);
    const here=localPoint(at,state.lateral,this.origin,seed),ahead=localPoint(at+35,state.lateral*.75,this.origin,seed);this.camera.position.set(here.x,2.5+sway,here.z);this.camera.up.set(reduced?0:-state.steer*.045,1,0);this.camera.lookAt(ahead.x,2.4,ahead.z);this.look=normalizeLook(state.look);this.camera.rotateY(-this.look.yaw);this.camera.rotateX(this.look.pitch);
    this.scenery.update(at,this.settings.quality);this.ground.position.set(here.x,-.05,here.z-300);this.water.visible=false;const district=districtInfo(at,seed),fog=[.0030,.0034,.0028,.0032,.0031,.0035,.0028,.0036];this.scene.fog.density=fog[district.previousIndex]+(fog[district.index]-fog[district.previousIndex])*district.blend;this.districtTransition=district;const passage=state.journey;this.scene.fog.density*=passage?.fogMultiplier??1;this.renderer.toneMappingExposure=passage?.exposure??1;const weather=normalizeWeather(state.weather);this.scene.fog.density=this.scene.fog.density*(1+weather.fog*1.15+weather.rain*.1+weather.snow*.12)+weather.fog*.0013;this.scene.fog.color.copy(this.baseFogColor).lerp(this.mistFogColor,Math.min(1,weather.fog*.9+weather.snow*.06));this.sky.update(this.camera,state.elapsed,reduced,weather.fog,this.scene.fog.color);this.weather.update(weather,state.elapsed,this.camera,this.settings,this.renderer.getPixelRatio());this.reveals.update(passage,this.residentLandmarks,this.camera,this.settings.quality==='low');
    this.ribbons.visible=!reduced;this.bloom.strength=this.settings.glow*.62;this.bloom.enabled=this.settings.quality!=='low'&&this.settings.glow>.02;this.wetRoad.beginFrame(state.elapsed);
    this.renderer.info.autoReset=false;this.renderer.info.reset();this.composer.render();this.frameCount++;
  }
  getLandmarks(){return this.residentLandmarks;}
  async capturePhoto(snapshot=this.lastState){
    if(this.disposed||this.lost||!snapshot)throw new Error('The game view is unavailable for a photo.');
    this.render(snapshot);
    const size=photoSize(this.renderer.domElement.width,this.renderer.domElement.height),canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height;
    const context=canvas.getContext('2d');if(!context)throw new Error('This browser could not prepare the photo.');
    // Copy during the same synchronous task: WebGL's default drawing buffer may clear after compositing.
    context.drawImage(this.renderer.domElement,0,0,size.width,size.height);
    return new Promise((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('This browser could not encode the photo.')),'image/png');}catch(error){reject(new Error(`Photo export failed: ${error.message}`));}});
  }
  diagnostics(){const scenic=this.scenery.diagnostics();return{frames:this.frameCount,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,windows:scenic.windows,buildings:scenic.buildings,instances:scenic.instances,chunks:COUNT,origin:{...this.origin},cameraLocal:{x:this.camera.position.x,y:this.camera.position.y,z:this.camera.position.z},maxInstanceCoordinate:scenic.maxInstanceCoordinate,routeSeed:this.routeSeed,districtTransition:this.districtTransition,landmarks:scenic.landmarks,districtChunks:scenic.districtChunks,lost:this.lost,dpr:this.renderer.getPixelRatio(),reflection:this.wetRoad.diagnostics(),reveals:this.reveals.diagnostics(),weather:this.weather.diagnostics(),look:{...this.look},residentLandmarks:this.residentLandmarks};}
  dispose(){if(this.disposed)return;this.disposed=true;window.removeEventListener('resize',this.resize);this.renderer.domElement.removeEventListener('webglcontextlost',this.contextLost);this.weather.dispose();this.reveals.dispose();this.sky.dispose();this.scenery.dispose();this.wetRoad.dispose();this.dash.dispose();this.puddles.dispose();for(const geometry of this.resources)geometry.dispose();for(const material of this.materials)material.dispose();this.composer.passes.forEach(pass=>pass.dispose?.());this.composer.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
