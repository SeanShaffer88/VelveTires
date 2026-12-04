import * as THREE from 'three';
export const WEATHER_CAPACITY=Object.freeze({high:Object.freeze({rain:1024,snow:512}),low:Object.freeze({rain:256,snow:128})});
export function normalizeWeather(value){
  const result={clear:0,rain:0,fog:0,snow:0};let sum=0;
  for(const key of Object.keys(result)){const n=value?.[key];result[key]=Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;sum+=result[key];}
  if(sum<=0)return{clear:1,rain:0,fog:0,snow:0};for(const key of Object.keys(result))result[key]/=sum;return result;
}
export function weatherCounts(profile,quality,reducedMotion){const cap=WEATHER_CAPACITY[quality==='low'?'low':'high'];return reducedMotion?{rain:0,snow:0}:{rain:profile.rain>0.0001?cap.rain:0,snow:profile.snow>0.0001?cap.snow:0};}
const hash=(i)=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const rainVertex=`uniform float clock;attribute float tip;varying float alpha;
void main(){vec3 p=position;p.y=mod(p.y-clock*7.,23.)-2.4-tip*.46;p.x+=sin(position.z)*.1;alpha=.28+fract(position.x*2.37)*.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const rainFragment=`uniform float amount;varying float alpha;void main(){gl_FragColor=vec4(.57,.73,.84,amount*alpha*.3);}`;
const snowVertex=`uniform float clock;uniform float pixelRatio;varying float alpha;
void main(){vec3 p=position;p.y=mod(p.y-clock*.65,23.)-2.4;p.x+=sin(clock*.2+position.z)*.55;vec4 mv=modelViewMatrix*vec4(p,1.);alpha=.3+fract(position.x*2.37)*.5;gl_PointSize=clamp(24./max(2.,-mv.z),1.,3.)*pixelRatio;gl_Position=projectionMatrix*mv;}`;
const snowFragment=`uniform float amount;varying float alpha;void main(){float r=length(gl_PointCoord-.5);float soft=1.-smoothstep(.1,.5,r);gl_FragColor=vec4(.78,.85,.92,soft*amount*alpha*.52);}`;
export class GentleWeather {
  constructor(scene){
    this.scene=scene;this.group=new THREE.Group();scene.add(this.group);this.profile={clear:1,rain:0,fog:0,snow:0};this.counts={rain:0,snow:0};this.reduced=false;this.disposed=false;
    const rainPositions=new Float32Array(1024*6),tips=new Float32Array(1024*2);
    for(let i=0;i<1024;i++)for(let end=0;end<2;end++){const offset=i*6+end*3;rainPositions[offset]=(hash(i*3+1)-.5)*44;rainPositions[offset+1]=hash(i*3+2)*23;rainPositions[offset+2]=-hash(i*3+3)*48+5;tips[i*2+end]=end;}
    this.rainGeometry=new THREE.BufferGeometry();this.rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));this.rainGeometry.setAttribute('tip',new THREE.BufferAttribute(tips,1));
    this.rainMaterial=new THREE.ShaderMaterial({vertexShader:rainVertex,fragmentShader:rainFragment,uniforms:{clock:{value:0},amount:{value:0}},transparent:true,depthWrite:false});
    this.rain=new THREE.LineSegments(this.rainGeometry,this.rainMaterial);this.rain.frustumCulled=false;this.group.add(this.rain);
    const snowPositions=new Float32Array(512*3);for(let i=0;i<512;i++){snowPositions[i*3]=(hash(i*3+9)-.5)*44;snowPositions[i*3+1]=hash(i*3+10)*23;snowPositions[i*3+2]=-hash(i*3+11)*48+5;}
    this.snowGeometry=new THREE.BufferGeometry();this.snowGeometry.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
    this.snowMaterial=new THREE.ShaderMaterial({vertexShader:snowVertex,fragmentShader:snowFragment,uniforms:{clock:{value:0},amount:{value:0},pixelRatio:{value:1}},transparent:true,depthWrite:false});
    this.snow=new THREE.Points(this.snowGeometry,this.snowMaterial);this.snow.frustumCulled=false;this.group.add(this.snow);this.rain.visible=this.snow.visible=false;
  }
  update(profile,elapsed,camera,settings,pixelRatio){
    this.profile=normalizeWeather(profile);this.reduced=!!settings.reducedMotion;this.quality=settings.quality==='low'?'low':'high';this.counts=weatherCounts(this.profile,settings.quality,this.reduced);this.group.position.copy(camera.position);
    this.rainGeometry.setDrawRange(0,this.counts.rain*2);this.snowGeometry.setDrawRange(0,this.counts.snow);this.rain.visible=this.counts.rain>0;this.snow.visible=this.counts.snow>0;
    this.rainMaterial.uniforms.clock.value=elapsed;this.snowMaterial.uniforms.clock.value=elapsed;this.rainMaterial.uniforms.amount.value=this.profile.rain;this.snowMaterial.uniforms.amount.value=this.profile.snow;this.snowMaterial.uniforms.pixelRatio.value=pixelRatio;
  }
  diagnostics(){return{profile:{...this.profile},capacity:{rain:1024,snow:512},qualityCapacity:{...WEATHER_CAPACITY[this.quality??'high']},rainSegments:this.counts.rain,snowFlakes:this.counts.snow,reducedMotion:this.reduced,moving:!this.reduced&&(this.counts.rain>0||this.counts.snow>0)};}
  dispose(){if(this.disposed)return;this.disposed=true;this.scene.remove(this.group);this.rainGeometry.dispose();this.snowGeometry.dispose();this.rainMaterial.dispose();this.snowMaterial.dispose();}
}
