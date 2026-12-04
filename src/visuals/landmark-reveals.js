import * as THREE from 'three';
export function resolveRevealTargets(profile,registry){
  const selected=[];
  for(const reveal of (Array.isArray(profile?.reveals)?profile.reveals:[]).slice(0,3)){
    const landmark=registry.find(record=>record.id===reveal.id);
    if(!landmark||selected.some(target=>target.landmark.id===landmark.id)||!Number.isFinite(reveal.strength)||reveal.strength<=0)continue;
    selected.push({landmark,strength:Math.min(1,reveal.strength)});
  }
  return selected;
}

export class LandmarkReveals {
  constructor(scene) {
    this.scene = scene;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const glow = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    glow.addColorStop(0, '#ffe4adcc'); glow.addColorStop(.2, '#edbc7655'); glow.addColorStop(1, '#d88b4500');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 64, 64);
    this.texture = new THREE.CanvasTexture(canvas); this.texture.colorSpace = THREE.SRGBColorSpace;
    this.geometry = new THREE.PlaneGeometry(1, 1);
    this.slots = Array.from({ length: 3 }, () => {
      const material = new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const halo = new THREE.Mesh(this.geometry, material); halo.frustumCulled = false;
      const light = new THREE.SpotLight(0xffc98d, 0, 100, .7, 1, 2); light.castShadow = false;
      const target = new THREE.Object3D(); scene.add(halo, light, target); light.target = target;
      return { halo, material, light, target, id: null };
    });
    this.visible = 0; this.disposed = false;
  }
  update(profile, registry, camera, lowQuality) {
    if (this.disposed) return;
    const selected=resolveRevealTargets(profile,registry);
    this.visible = selected.length;
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i], reveal=selected[i];
      slot.halo.visible=!!reveal;slot.light.intensity=0;slot.id=reveal?.landmark.id??null;
      if(!reveal)continue;
      const {anchor,radius}=reveal.landmark;
      slot.halo.position.set(anchor.x,anchor.y,anchor.z);
      slot.halo.quaternion.copy(camera.quaternion);
      const extent=Math.max(4,Math.min(18,radius*1.5));slot.halo.scale.set(extent,extent,1);
      slot.material.opacity=reveal.strength*.19;
      slot.target.position.set(anchor.x,anchor.y,anchor.z);
      slot.light.position.set(anchor.x,anchor.y+Math.max(3,radius*.3),anchor.z+12);
      slot.light.intensity=lowQuality?0:reveal.strength*45;
    }
  }
  diagnostics() { return { slots: this.slots.length, visible: this.visible, ids: this.slots.map(slot => slot.id).filter(Boolean),targets:this.slots.filter(slot=>slot.id).map(slot=>({id:slot.id,halo:{x:slot.halo.position.x,y:slot.halo.position.y,z:slot.halo.position.z},target:{x:slot.target.position.x,y:slot.target.position.y,z:slot.target.position.z}})) }; }
  dispose() {
    if (this.disposed) return; this.disposed = true;
    for (const slot of this.slots) { this.scene.remove(slot.halo, slot.light, slot.target); slot.material.dispose(); }
    this.geometry.dispose(); this.texture.dispose();
  }
}
