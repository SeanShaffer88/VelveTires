import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { roadCenter } from '../world.js';
import { SCENERY_CHUNKS } from './scenery.js';
const SAMPLE=4, LENGTH=40, SAMPLES=SCENERY_CHUNKS*LENGTH/SAMPLE;
const vertexShader=`uniform mat4 textureMatrix;varying vec4 reflectionUv;varying vec3 world;varying vec3 toEye;
void main(){vec4 wp=modelMatrix*vec4(position,1.);world=wp.xyz;toEye=cameraPosition-wp.xyz;reflectionUv=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragmentShader=`uniform vec3 color;uniform sampler2D tDiffuse;uniform float clock;uniform vec2 texel;uniform vec4 ripplePhase;uniform vec2 surfaceOrigin;varying vec4 reflectionUv;varying vec3 world;varying vec3 toEye;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 uv=reflectionUv.xy/reflectionUv.w;float absoluteX=world.x+surfaceOrigin.x;float ripple=sin(world.z*14.+ripplePhase.x+sin(absoluteX*8.))*sin(world.z*3.7+ripplePhase.y+absoluteX*18.);
vec2 warp=vec2(ripple*.0005,sin(absoluteX*27.+world.z*2.+ripplePhase.z)*.00015);uv+=warp;
vec3 mirrored=texture2D(tDiffuse,uv).rgb*.52;
mirrored+=texture2D(tDiffuse,uv+vec2(texel.x*1.3,0.)).rgb*.16;
mirrored+=texture2D(tDiffuse,uv-vec2(texel.x*1.3,0.)).rgb*.16;
mirrored+=texture2D(tDiffuse,uv+vec2(0.,texel.y*.7)).rgb*.16;
float grain=hash(mod(floor(vec2(absoluteX*135.,world.z*135.+surfaceOrigin.y)),4096.));float puddle=.5+.5*sin(absoluteX*1.3+sin(world.z*.7+ripplePhase.w)*2.);
float fresnel=pow(1.-max(0.,dot(normalize(toEye),vec3(0.,1.,0.))),2.5);
float wet=.24+fresnel*.42+puddle*.12;
vec3 asphalt=color*(.7+grain*.45);vec3 result=mix(asphalt,mirrored,wet);
// Fine reflected-light smears retain the reflected architecture instead of replacing it.
result+=vec3(.004,.012,.022)*(ripple*.5+.5)*puddle;
gl_FragColor=vec4(result,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class WetRoad {
  constructor(scene){
    this.scene=scene;this.geometry=new THREE.BufferGeometry();this.array=new Float32Array(SAMPLES*18);this.geometry.setAttribute('position',new THREE.BufferAttribute(this.array,3));
    const shader={name:'VelveTiresWetAsphalt',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},clock:{value:0},texel:{value:new THREE.Vector2(1/512,1/384)},ripplePhase:{value:new THREE.Vector4()},surfaceOrigin:{value:new THREE.Vector2()}},vertexShader,fragmentShader};
    this.mirror=new Reflector(this.geometry,{color:0x081323,clipBias:.003,textureWidth:512,textureHeight:384,multisample:0,shader});
    this.mirror.rotation.x=-Math.PI/2;this.mirror.position.y=.025;this.mirror.frustumCulled=false;scene.add(this.mirror);
    this.reflectionPasses=0;this.lastFramePasses=0;
    const original=this.mirror.onBeforeRender;this.mirror.onBeforeRender=(renderer,scene,camera,...rest)=>{const shouldRender=this.mirror.forceUpdate||camera.position.y>=this.mirror.position.y;original.call(this.mirror,renderer,scene,camera,...rest);if(shouldRender){this.reflectionPasses++;this.lastFramePasses++;}};
    this.enabled=true;this.width=512;this.height=384;
  }
  rebuild(distance,routeSeed,origin){const phase=this.mirror.material.uniforms.ripplePhase.value,twopi=Math.PI*2;phase.set((-origin.distance*14)%twopi,(-origin.distance*3.7)%twopi,(-origin.distance*2)%twopi,(-origin.distance*.7)%twopi);this.mirror.material.uniforms.surfaceOrigin.value.set(origin.x,((-origin.distance*135)%4096+4096)%4096);let offset=0,start=(Math.floor(distance/40)-2)*40;
    for(let i=0;i<SAMPLES;i++){const s1=start+i*SAMPLE,s2=s1+SAMPLE,c1=roadCenter(s1,routeSeed)-origin.x,c2=roadCenter(s2,routeSeed)-origin.x,y1=s1-origin.distance,y2=s2-origin.distance;for(const point of [[c1-8.7,y1,0],[c1+8.7,y1,0],[c2-8.7,y2,0],[c1+8.7,y1,0],[c2+8.7,y2,0],[c2-8.7,y2,0]]){this.array[offset++]=point[0];this.array[offset++]=point[1];this.array[offset++]=0;}}
    this.geometry.attributes.position.needsUpdate=true;this.geometry.computeBoundingSphere();
  }
  resize(width,height){const w=Math.max(128,Math.min(768,Math.round(width*.55))),h=Math.max(128,Math.min(512,Math.round(height*.55)));if(w===this.width&&h===this.height)return;this.width=w;this.height=h;this.mirror.getRenderTarget().setSize(w,h);this.mirror.material.uniforms.texel.value.set(1/w,1/h);}
  configure(settings){this.enabled=settings.quality!=='low';this.mirror.visible=this.enabled;}
  beginFrame(elapsed){this.lastFramePasses=0;this.mirror.material.uniforms.clock.value=elapsed;}
  diagnostics(){return{enabled:this.enabled,width:this.width,height:this.height,samples:this.mirror.getRenderTarget().samples,passes:this.lastFramePasses,totalPasses:this.reflectionPasses};}
  dispose(){this.scene.remove(this.mirror);this.mirror.dispose();this.geometry.dispose();}
}
