import * as THREE from 'three';
import { roadCenter, roadSlope, districtInfo, chunkFeatures, indexHash, DEFAULT_SEED } from '../world.js';
export const SCENERY_CHUNKS = 20;
const LENGTH=40, CAP=300, WINDOW_CAP=5000;
const noise=(n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
function surfaceTexture(kind) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');
  ctx.fillStyle=kind==='roof'?'#39475d':'#65717e';ctx.fillRect(0,0,128,128);
  for(let y=0;y<128;y+=kind==='roof'?16:12)for(let x=-24;x<128;x+=kind==='roof'?32:24){const xx=x+(Math.floor(y/12)%2)*12,v=45+noise(x+y*311)*35;
    ctx.fillStyle=kind==='roof'?`rgb(${v*.65},${v*.85},${v+12})`:`rgb(${v+12},${v+16},${v+23})`;
    ctx.fillRect(xx+1,y+1,kind==='roof'?30:22,kind==='roof'?14:10);
    ctx.fillStyle='#c5bfac18';ctx.fillRect(xx+1,y+1,kind==='roof'?29:21,1);
  }
  for(let i=0;i<1800;i++){const v=noise(i*7);ctx.fillStyle=v>.5?'#e0e4e012':'#050e2018';ctx.fillRect(noise(i*5)*128,noise(i*11)*128,1,1);}
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(kind==='roof'?2:2,kind==='roof'?2:5);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function archGeometry(frame=false){
  const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(-.5,.65);s.quadraticCurveTo(-.46,.88,0,1.18);s.quadraticCurveTo(.46,.88,.5,.65);s.lineTo(.5,0);s.closePath();
  if(frame){const hole=new THREE.Path();hole.moveTo(-.36,.1);hole.lineTo(.36,.1);hole.lineTo(.36,.64);hole.quadraticCurveTo(.31,.81,0,1.0);hole.quadraticCurveTo(-.31,.81,-.36,.64);hole.closePath();s.holes.push(hole);}
  return new THREE.ShapeGeometry(s,3);
}
export function residentLandmark(metadata,geometry,origin){
  if(!geometry||!Number.isFinite(geometry.radius)||geometry.radius<=0||!['x','y','z'].every(key=>Number.isFinite(geometry.anchor?.[key])))throw new Error('A resident landmark needs a finite geometry anchor and positive radius.');
  const anchor=Object.freeze({x:geometry.anchor.x-origin.x,y:geometry.anchor.y,z:geometry.anchor.z+origin.distance});
  return Object.freeze({id:metadata.id,routeSeed:metadata.routeSeed,chunk:metadata.chunk,kind:metadata.kind,districtIndex:metadata.districtIndex,variant:metadata.variant,distance:metadata.distance,anchor,radius:geometry.radius});
}
export class GothicScenery {
  constructor(scene){
    this.scene=scene;this.geometries=[];this.materials=[];this.textures=[];this.meshes=[];this.matrix=new THREE.Object3D();this.color=new THREE.Color();this.counts={};
    const geo=(g)=>{this.geometries.push(g);return g;};const mat=(m)=>{this.materials.push(m);return m;};
    const brick=surfaceTexture('stone'),slate=surfaceTexture('roof');this.textures.push(brick,slate);
    const stone=mat(new THREE.MeshStandardMaterial({color:0xa6b0bf,map:brick,roughness:.94,metalness:.03}));
    const darkroof=mat(new THREE.MeshStandardMaterial({color:0x4b6883,map:slate,roughness:.7,metalness:.12}));
    const trim=mat(new THREE.MeshLambertMaterial({color:0x4f667b}));
    const amber=mat(new THREE.MeshBasicMaterial({color:new THREE.Color(0xffb05b).multiplyScalar(1.45),side:THREE.DoubleSide}));
    const surround=mat(new THREE.MeshLambertMaterial({color:0x7c7e80,side:THREE.DoubleSide}));
    const mullion=mat(new THREE.MeshBasicMaterial({color:0x463542,side:THREE.DoubleSide}));
    const metal=mat(new THREE.MeshStandardMaterial({color:0x3e5266,metalness:.65,roughness:.5}));
    const box=geo(new THREE.BoxGeometry(1,1,1)),roof=geo(new THREE.ConeGeometry(1,1,4));roof.rotateY(Math.PI/4);
    const spike=geo(new THREE.ConeGeometry(1,1,8)),cylinder=geo(new THREE.CylinderGeometry(1,1,1,8)),plane=geo(new THREE.PlaneGeometry(1,1));
    const instantiate=(name,g,m,capacity)=>{const mesh=new THREE.InstancedMesh(g,m,capacity);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;this.scene.add(mesh);this.meshes.push(mesh);this[name]=mesh;this.counts[name]=0;return mesh;};
    instantiate('bodies',box,stone,CAP);instantiate('roofs',roof,darkroof,CAP);instantiate('cornices',box,trim,900);
    instantiate('buttresses',box,trim,850);instantiate('towers',cylinder,stone,180);instantiate('spires',spike,darkroof,180);
    instantiate('windows',geo(archGeometry()),amber,WINDOW_CAP);instantiate('frames',geo(archGeometry(true)),surround,WINDOW_CAP);
    instantiate('mullions',plane,mullion,WINDOW_CAP*2);instantiate('dormers',box,stone,300);instantiate('dormerRoofs',roof,darkroof,300);
    instantiate('chimneys',box,trim,240);instantiate('finials',spike,metal,500);
    instantiate('lampposts',cylinder,metal,100);instantiate('lanterns',geo(new THREE.SphereGeometry(1,8,6)),amber,520);
    instantiate('lanternCaps',spike,metal,100);instantiate('railings',box,trim,100);
    instantiate('roses',geo(new THREE.RingGeometry(.68,1,24)),amber,32);
    instantiate('roseCenters',geo(new THREE.CircleGeometry(1,24)),amber,32);
    instantiate('roseSpokes',plane,mullion,350);
    instantiate('ironwork',box,metal,1600);
    instantiate('treeTrunks',cylinder,mat(new THREE.MeshLambertMaterial({color:0x58616c})),100);
    instantiate('branches',box,mat(new THREE.MeshLambertMaterial({color:0x6a7581})),700);
    instantiate('foliage',geo(new THREE.IcosahedronGeometry(1,0)),mat(new THREE.MeshLambertMaterial({color:0x253b46})),180);
    instantiate('canals',box,mat(new THREE.MeshStandardMaterial({color:0x103b55,metalness:.35,roughness:.34})),48);
    instantiate('domes',geo(new THREE.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2)),mat(new THREE.MeshStandardMaterial({color:0x538285,metalness:.65,roughness:.48})),32);
    instantiate('glassDomes',geo(new THREE.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2)),mat(new THREE.MeshStandardMaterial({color:0x76b2bc,transparent:true,opacity:.35,depthWrite:false,metalness:.15,roughness:.18})),12);
    instantiate('orbits',geo(new THREE.TorusGeometry(1,.025,4,32)),metal,40);
    instantiate('archRibs',geo(new THREE.TorusGeometry(1,.075,4,16,Math.PI)),trim,240);
    instantiate('planets',geo(new THREE.SphereGeometry(1,12,8)),mat(new THREE.MeshBasicMaterial({color:0x74c4dc})),10);
    instantiate('memorials',box,trim,200);
    this.origin={x:0,distance:0,chunk:0};this.routeSeed=DEFAULT_SEED;this.landmarkCounts={};this.districtCounts={};this.maxInstanceCoordinate=0;
    const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;const hc=haloCanvas.getContext('2d');const gradient=hc.createRadialGradient(32,32,1,32,32,32);gradient.addColorStop(0,'#ffbe6fcc');gradient.addColorStop(.15,'#ff9c4655');gradient.addColorStop(1,'#ff8b2700');hc.fillStyle=gradient;hc.fillRect(0,0,64,64);
    const halo=new THREE.CanvasTexture(haloCanvas);halo.colorSpace=THREE.SRGBColorSpace;this.textures.push(halo);
    instantiate('halos',plane,mat(new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,opacity:.65})),520);
    const wireGeo=geo(new THREE.BufferGeometry());wireGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(20*16*6),3));wireGeo.setDrawRange(0,0);
    this.wires=new THREE.LineSegments(wireGeo,mat(new THREE.LineBasicMaterial({color:0x526073,transparent:true,opacity:.7})));this.wires.frustumCulled=false;scene.add(this.wires);
    this.warmLights=[];for(let i=0;i<2;i++){const light=new THREE.PointLight(0xff9b54,32,25,2);scene.add(light);this.warmLights.push(light);}
  }
  center(at){return roadCenter(at,this.routeSeed);}
  add(name,x,y,z,sx,sy,sz,yaw=0,roll=0,pitch=0){const i=this.counts[name]++,mesh=this[name];if(i>=mesh.instanceMatrix.count)throw new Error(`Scenery capacity exceeded: ${name}`);this.maxInstanceCoordinate=Math.max(this.maxInstanceCoordinate,Math.abs(x-this.origin.x),Math.abs(y),Math.abs(z+this.origin.distance));this.matrix.position.set(x-this.origin.x,y,z+this.origin.distance);this.matrix.scale.set(sx,sy,sz);this.matrix.rotation.set(pitch,yaw,roll);this.matrix.updateMatrix();mesh.setMatrixAt(i,this.matrix.matrix);if(name==='bodies')mesh.setColorAt(i,this.color.setHex(0x85929e));return i;}
  facade(x,y,z,yaw,width,height,seed){
    this.add('windows',x,y,z,width,height,1,yaw);this.add('frames',x+Math.sin(yaw)*.015,y,z+Math.cos(yaw)*.015,width*1.22,height*1.07,1,yaw);
    const alongX=Math.cos(yaw),alongZ=-Math.sin(yaw),normalX=Math.sin(yaw)*.025,normalZ=Math.cos(yaw)*.025;
    this.add('mullions',x+normalX,y+height*.55,z+normalZ,width*.055,height*1.08,1,yaw);
    this.add('mullions',x+normalX,y+height*.57,z+normalZ,width*.77,.055,1,yaw);
  }
  rose(x,y,z,radius,seed=0){
    this.add('roseCenters',x,y,z,radius*.72,radius*.72,1);
    this.add('roses',x,y,z+.025,radius,radius,1);
    for(let j=0;j<8;j++){const a=j*Math.PI/4;this.add('roseSpokes',x+Math.sin(a)*radius*.4,y+Math.cos(a)*radius*.4,z+.04,.065,radius*.85,1,0,-a);}
  }
  inPlaza(at,side){return this.plazas?.some(plaza=>(plaza.side===0||plaza.side===side)&&Math.abs(at-plaza.at)<=60)||false;}
  rebuild(distance,routeSeed,origin){
    this.routeSeed=routeSeed;this.origin=origin;this.landmarkCounts={};this.districtCounts={};this.maxInstanceCoordinate=0;
    const resident=[];for(const name in this.counts)this.counts[name]=0;const chunk=Math.floor(distance/LENGTH);
    // Scan beyond the visible window so a landmark's plaza also clears neighboring chunks.
    // Plaza membership depends only on absolute seeded world placement, never on the camera.
    this.plazas=[];
    for(let candidate=chunk-5;candidate<=chunk+SCENERY_CHUNKS+2;candidate++){
      const feature=chunkFeatures(candidate,routeSeed);
      if(feature.landmark!=='none')this.plazas.push({at:candidate*LENGTH+23,side:feature.landmark==='viaduct'?0:feature.seed%2?1:-1});
    }
    let wireCount=0;const wireData=this.wires.geometry.attributes.position.array;
    for(let k=-2;k<SCENERY_CHUNKS-2;k++){
      const segment=chunk+k,s=segment*LENGTH,feature=chunkFeatures(segment,routeSeed),seedSegment=feature.seed;
      const transition=districtInfo(s+20,routeSeed),district=indexHash(segment,routeSeed,0x92e1)/0x100000000<transition.blend?transition.index:transition.previousIndex;
      this.districtCounts[district]=(this.districtCounts[district]||0)+1;
      for(const side of [-1,1])for(let j=0;j<4;j++){
        const at=s+j*10+4,seed=indexHash(segment,routeSeed,0x5000+j*13+(side+1)*93);
        if(this.inPlaza(at,side)||([3,6,7].includes(district)&&j%2===1))continue;
        const width=6+noise(seed)*3.8,depth=8.8,height=([3,6,7].includes(district)?7:district===2?18:10)+noise(seed+1)*([3,6,7].includes(district)?8:district===2?24:19);
        const x=this.center(at)+side*((district===1?21:13.4)+width*.5),z=-at;
        const index=this.add('bodies',x,height*.5,z,width,height,depth);
        this.bodies.setColorAt(index,this.color.setHSL(.57+noise(seed+5)*.08,.16,.25+noise(seed+6)*.23));
        this.add('roofs',x,height+3.5,z,width*.79,7,depth*.79);
        for(const yy of [2.4,height-.25,height*.52])this.add('cornices',x,yy,z,width+.5,.26,depth+.45);
        const streetFace=x-side*(width*.5+.04),nearFace=z+depth*.5+.04;
        for(const offset of [-depth*.4,depth*.4]){this.add('buttresses',streetFace-side*.2,height*.48,z+offset,.4,height*.96,.5);this.add('finials',streetFace-side*.2,height+1.1,z+offset,.35,2.3,.35);}
        const rows=Math.min(4,Math.floor((height-2)/4.3));
        for(let row=0;row<rows;row++)for(let col=0;col<2;col++){
          const wy=3.3+row*4.2;
          if(noise(seed+row*31+col*7)>.12)this.facade(streetFace,wy,z-2.6+col*4.7,-side*Math.PI/2,.9,2.0,seed);
          if(noise(seed+row*23+col*17)>.15)this.facade(x-width*.24+col*width*.48,wy,nearFace,0,.9,1.9,seed);
        }
        if(noise(seed+12)>.58){const tx=x-side*width*.38;this.add('towers',tx,(height+4)*.5,z+3,1.1,height+4,1.1);this.add('spires',tx,height+8,z+3,1.8,8,1.8);}
        if(noise(seed+18)>.35){const dx=x+width*.2;this.add('dormers',dx,height+2.2,z+depth*.24,1.6,2.4,1.9);this.add('dormerRoofs',dx,height+4,z+depth*.24,1.5,2,1.5);this.facade(dx,height+1.6,z+depth*.24+1,0,.65,1,seed);}
        if(noise(seed+22)>.4)this.add('chimneys',x-width*.2,height+4.7,z-depth*.22,.7,3.1,.8);
      }
      for(const side of [-1,1])for(let j=0;j<2;j++){
        const at=s+j*20+6,x=this.center(at)+side*9.8,z=-at;
        this.add('lampposts',x,3.2,z,.07,6.4,.07);this.add('lanterns',x,6.4,z,.2,.37,.2);this.add('lanternCaps',x,6.95,z,.4,.6,.4);this.add('halos',x,6.4,z,2.8,2.8,1);this.add('railings',this.center(at)+side*11.1,.5,z,.3,1,18,-Math.atan(roadSlope(at,this.routeSeed)));
      }
      if([0,4].includes(district)&&seedSegment%2===0){
        const at=s+12,center=this.center(at),height=12+(district===2?5:0);
        let previous=null;
        for(let j=0;j<=16;j++){const t=j/16,x=center-13+t*26,y=height-Math.sin(t*Math.PI)*2.5,z=-at;
          if(previous){wireData[wireCount++]=previous[0]-origin.x;wireData[wireCount++]=previous[1];wireData[wireCount++]=z+origin.distance;wireData[wireCount++]=x-origin.x;wireData[wireCount++]=y;wireData[wireCount++]=z+origin.distance;}
          previous=[x,y];if(j>0&&j<16){this.add('lanterns',x,y,z,.095,.14,.095);this.add('halos',x,y,z,1.45,1.45,1);}
        }
      }
      this.districtProps(s,district,seedSegment);
      if(feature.landmark!=='none'){
        const geometry=this.landmarkVariant(s+23,feature.landmark,seedSegment,district);
        resident.push(residentLandmark({id:`${routeSeed}:${segment}`,routeSeed,chunk:segment,kind:feature.landmark,districtIndex:district,variant:feature.variant,distance:s+23},geometry,origin));
        this.landmarkCounts[feature.landmark]=(this.landmarkCounts[feature.landmark]||0)+1;
      }
    }
    for(const name in this.counts){const mesh=this[name];mesh.count=this.counts[name];mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
    this.wires.geometry.attributes.position.needsUpdate=true;this.wires.geometry.setDrawRange(0,wireCount/3);this.windowCount=this.counts.windows;return Object.freeze(resident);
  }
  tree(at,side,seed){
    if(this.inPlaza(at,side))return;
    const x=this.center(at)+side*(12+noise(seed)*3),z=-at,h=5+noise(seed+1)*4;
    this.add('treeTrunks',x,h*.5,z,.13,h,.13);
    for(let j=0;j<5;j++){const sign=j%2?1:-1,yy=h*(.4+j*.1);this.add('branches',x+sign*.8,yy,z,.10,2.3,.10,noise(seed+j)*2,sign*.7);}
    if(seed%3!==0){this.add('foliage',x,h-.2,z,2.3,1.5,2.3);this.add('foliage',x+.7,h-1.1,z+.8,2,1.3,2);}
  }
  districtProps(s,district,seed){
    if(district===1){
      for(const side of[-1,1]){
        const at=s+20,x=this.center(at)+side*16.6,z=-at,yaw=-Math.atan(roadSlope(at,this.routeSeed));
        this.add('canals',x,-.015,z,7.7,.025,40.5,yaw);
        for(const yy of[.62,1.2])this.add('ironwork',this.center(at)+side*11.6,yy,z,.08,.075,40,yaw);
        for(let j=0;j<8;j++){const a=s+j*5;this.add('ironwork',this.center(a)+side*11.6,.65,-a,.07,1.3,.07);}
        if(seed%3===0){this.add('cornices',x,.28,z,9,.55,3);this.add('archRibs',x,-.45,z+1.7,4.5,1.9,.7,0,0);}
      }
    }
    if(district===3||district===7){for(const side of[-1,1]){this.tree(s+12,side,seed+(side+1)*13);if(district===7)for(let j=0;j<3;j++){const at=s+4+j*11,x=this.center(at)+side*(16+j%2*3);this.add('memorials',x,.8,-at,.8,1.6,.5);this.add('cornices',x,1.7,-at,1.05,.18,.7);}}}
    if(district===4&&seed%3===0&&!this.inPlaza(s+17,seed%2?1:-1))this.clocktower(s+17,seed,18);
    if(district===5){for(const side of[-1,1])for(let j=0;j<3;j++){const at=s+4+j*13,x=this.center(at)+side*15.5,z=-at;this.add('archRibs',x,1.1,z,3.8,6,1,-side*Math.PI/2);this.add('ironwork',x,8.3,z,.5,1,13);this.add('buttresses',x,2.5,z-5,.8,5,1.1);}}
    if(district===6&&seed%4===0&&!this.inPlaza(s+20,1)){const at=s+20,x=this.center(at)+23,z=-at;this.add('bodies',x,7,z,9,14,10);this.add('domes',x,14,z,6,5,6);this.add('finials',x,20,z,.2,3,.2);}
    if(district===7){for(const side of[-1,1])for(let j=0;j<3;j++){const at=s+j*13+4;this.add('archRibs',this.center(at)+side*19,1,-at,3.8,4.5,.6,-side*Math.PI/2);}}
  }
  clocktower(at,seed,height=46){
    const side=seed%2?1:-1,x=this.center(at)+side*25,z=-at;
    this.add('bodies',x,height*.5,z,6,height,6);this.add('roofs',x,height+5.5,z,5.3,11,5.3);
    this.add('cornices',x,height-5,z,6.6,.55,6.6);this.add('cornices',x,height-12,z,6.4,.4,6.4);
    this.rose(x,height-8,z+3.06,2.05,seed);this.add('roseSpokes',x,height-7.5,z+3.12,.13,1.3,1);this.add('roseSpokes',x+.48,height-8.15,z+3.13,1,.13,1);
    this.facade(x,height*.2,z+3.04,0,1.3,4,seed);
    return {anchor:{x,y:height-8,z:z+3.06},radius:2.05};
  }
  landmarkVariant(at,type,seed,district){
    const side=seed%2?1:-1,x=this.center(at)+side*29,z=-at;
    if(type==='cathedral')return this.landmark(at,seed);
    if(type==='clocktower')return this.clocktower(at,seed);
    if(type==='conservatory'){
      this.add('bodies',x,2.5,z,18,5,16);this.add('glassDomes',x,5,z,11,10,9);
      for(const offset of[-5,0,5])this.add('archRibs',x+offset,5,z,Math.sqrt(121-offset*offset),10,.35,Math.PI/2);
      this.add('ironwork',x,5,z,22,.2,18);this.facade(x,1,z+8.06,0,3,4,seed);
      for(const sign of[-1,1])this.tree(at+sign*17,side,seed+sign+5);return {anchor:{x,y:10,z},radius:11};
    }
    if(type==='observatory'){
      this.add('bodies',x,10,z,18,20,18);this.add('domes',x,20,z,11,10,11);this.add('cornices',x,20,z,22,.6,22);
      this.add('orbits',x,38,z,7,7,7,.3,.2,.9);this.add('orbits',x,38,z,7,7,7,-.4,.1,-.8);this.add('planets',x,38,z,1.9,1.9,1.9);this.add('finials',x,30,z,.4,9,.4);
      for(const sign of[-1,1])this.facade(x+sign*5,8,z+9.05,0,2,5,seed);return {anchor:{x,y:38,z},radius:7};
    }
    if(type==='viaduct'){
      if(district===1){for(const sign of[-1,1]){const bx=this.center(at)+sign*16.6;this.add('cornices',bx,.6,z,9.8,.5,4.2);this.add('archRibs',bx,-.8,z+2.2,4.7,2.1,.6);for(const zz of[-1.8,1.8]){this.add('ironwork',bx,1.45,z+zz,9.7,.08,.08);for(let j=0;j<7;j++)this.add('ironwork',bx-4.4+j*1.45,1,z+zz,.055,1.1,.055);}}return {anchor:{x:this.center(at)+side*16.6,y:1.0,z},radius:4.9};}
      for(const sign of[-1,1])for(let j=0;j<3;j++){const a=at+(j-1)*12,xx=this.center(a)+sign*20;this.add('archRibs',xx,3,-a,5.1,10,1.5,-sign*Math.PI/2);this.add('buttresses',xx,4,-a+6,.9,8,1.4);this.add('cornices',xx,14,-a,2,1.1,13);}
      return {anchor:{x:this.center(at)+side*20,y:8,z},radius:15};
    }
    if(type==='memorial'){
      this.add('bodies',x,5,z,12,10,14);this.add('roofs',x,14,z,10,8,11);this.facade(x,1,z+7.05,0,3,7,seed);this.add('towers',x+side*7,13,z-4,1.8,26,1.8);this.add('spires',x+side*7,30,z-4,2.5,8,2.5);
      for(let j=0;j<6;j++){this.add('memorials',x-7+j*2.5,1,z+11,.8,2,.5);}return {anchor:{x,y:4.5,z:z+7.05},radius:6};
    }
    if(type==='fountain'){
      this.add('towers',x,.35,z,4,.7,4);this.add('domes',x,.7,z,3.2,1.0,3.2);this.add('ironwork',x,3,z,.3,5,.3);this.add('planets',x,5.6,z,.55,.55,.55);
      for(const sign of[-1,1])this.add('orbits',x,3,z,2.1,2.1,2.1,sign*.4,.3,sign*.7);return {anchor:{x,y:5.6,z},radius:2.1};
    }
    // Quiet open arcade stays entirely outside the riding corridor.
    for(let j=0;j<4;j++){const a=at+(j-1.5)*8,xx=this.center(a)+side*23;this.add('archRibs',xx,1,-a,3.6,7,.7,-side*Math.PI/2);this.add('buttresses',xx,3,-a+4,.6,6,1);this.add('cornices',xx,9,-a,3,.6,8.5);}
    return {anchor:{x:this.center(at)+side*23,y:5,z},radius:15};
  }
  landmark(at,seed){
    const side=seed%2?1:-1,x=this.center(at)+side*29,z=-at,height=36;
    this.add('bodies',x,height*.5,z,22,height,18);this.add('roofs',x,height+6,z,17,12,15);
    for(const sign of [-1,1]){const tx=x+sign*8.3;this.add('towers',tx,25,z+6,3.3,50,3.3);this.add('spires',tx,62,z+6,4.3,26,4.3);this.add('cornices',tx,42,z+6,7.1,.7,7.1);this.facade(tx,35,z+9.35,0,2.0,6,seed);this.add('finials',tx,77,z+6,.35,5,.35);}
    this.rose(x,29,z+9.1,3.6,seed);this.facade(x,4,z+9.1,0,5,13,seed);
    for(const sideOffset of [-10,-5,5,10]){this.add('buttresses',x+sideOffset,14,z+9.1,.7,28,2);this.add('finials',x+sideOffset,31,z+9.1,.7,6,.7);}
    // Clocktower face uses the same luminous dial geometry, with dark hands.
    const clockX=x+side*17;this.add('bodies',clockX,24,z-6,6,48,6);this.add('roofs',clockX,55,z-6,5,14,5);this.rose(clockX,41,z-2.94,2.0,seed);this.add('roseSpokes',clockX,41.45,z-2.89,.12,1.1,1);this.add('roseSpokes',clockX+.5,40.8,z-2.88,1.0,.13,1);
    return {anchor:{x,y:29,z:z+9.1},radius:3.6};
  }
  update(distance,quality){for(let i=0;i<2;i++){const side=i?1:-1,at=distance+8;this.warmLights[i].position.set(this.center(at)+side*9.8-this.origin.x,5.6,this.origin.distance-at);this.warmLights[i].intensity=quality==='low'?15:32;}}
  diagnostics(){return{windows:this.windowCount,buildings:this.counts.bodies,instances:Object.values(this.counts).reduce((a,b)=>a+b,0),landmarks:{...this.landmarkCounts},districtChunks:{...this.districtCounts},originChunk:this.origin.chunk,maxInstanceCoordinate:this.maxInstanceCoordinate};}
  dispose(){for(const mesh of this.meshes){this.scene.remove(mesh);mesh.dispose();}this.scene.remove(this.wires);for(const light of this.warmLights)this.scene.remove(light);for(const geometry of this.geometries)geometry.dispose();for(const material of this.materials)material.dispose();for(const texture of this.textures)texture.dispose();}
}
