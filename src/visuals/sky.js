import * as THREE from 'three';
const vertex=`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment=`varying vec3 direction;uniform float clock;uniform float haze;uniform vec3 hazeColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float clouds(vec2 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=a*noise(p);p=p*2.08+vec2(3.1,1.7);a*=.5;}return n;}
void main(){vec3 d=normalize(direction);float h=d.y;
vec3 color=mix(vec3(.64,.002,.018),vec3(.003,.009,.037),smoothstep(-.03,.7,h));
vec2 p=vec2(atan(d.x,-d.z)*2.8,h*9.);float c=clouds(p+vec2(clock*.0007,0.));
float cloudMask=smoothstep(.3,.68,c+sin(h*21.)*.12)*(1.-smoothstep(.3,.78,h));
color=mix(color,vec3(.20,.002,.012),cloudMask*.75);color+=vec3(.42,.002,.018)*pow(max(0.,1.-abs(c-.51)*9.),3.)*(1.-smoothstep(.15,.62,h))*.48;
float moon=dot(d,normalize(vec3(.10,.50,-1.)));float disk=smoothstep(.9971,.9975,moon);
float crater=clouds(d.xy*190.)*.22;vec3 lunar=vec3(.14,.51,.86)+vec3(.05,.13,.17)*crater;
color+=vec3(.015,.13,.25)*pow(max(0.,moon),100.)*.35;color=mix(color,lunar,disk);
vec2 starGrid=floor(d.xz/(abs(h)+.15)*350.);float star=step(.998,hash(starGrid))*smoothstep(.05,.5,h);color+=vec3(.34,.5,.7)*star;
color+=vec3(.12,.005,.012)*exp(-abs(h+.01)*25.);float horizonMist=1.-smoothstep(.015,.27,max(0.,h));color=mix(color,hazeColor,horizonMist*haze*.92);gl_FragColor=vec4(color,1.);}`;
export class CrimsonSky {
  constructor(scene){this.scene=scene;this.geometry=new THREE.SphereGeometry(1500,32,20);this.material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{clock:{value:0},haze:{value:0},hazeColor:{value:new THREE.Color(0x71869b)}},side:THREE.BackSide,depthWrite:false,fog:false});this.mesh=new THREE.Mesh(this.geometry,this.material);scene.add(this.mesh);}
  update(camera,elapsed,reduced,haze=0,hazeColor){this.mesh.position.copy(camera.position);this.material.uniforms.clock.value=reduced?0:elapsed;this.material.uniforms.haze.value=Number.isFinite(haze)?Math.max(0,Math.min(1,haze)):0;if(hazeColor)this.material.uniforms.hazeColor.value.copy(hazeColor);}
  dispose(){this.scene.remove(this.mesh);this.geometry.dispose();this.material.dispose();}
}
