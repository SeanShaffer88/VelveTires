export class RideAudio {
  constructor() { this.context = null; this.nodes = []; this.noise = null; }
  async start() {
    try {
    if (!this.context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      this.context = new Audio();
      this.master = this.context.createGain(); this.master.gain.value = 0; this.master.connect(this.context.destination);
      this.engine = this.context.createOscillator(); this.engine.type = 'sine'; this.engine.frequency.value = 44;
      this.engineGain = this.context.createGain(); this.engineGain.gain.value = .1; this.engine.connect(this.engineGain).connect(this.master); this.engine.start();
      const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
      const data = buffer.getChannelData(0); let last = 0;
      for (let i = 0; i < data.length; i++) { last = (last + (Math.random() * 2 - 1) * .035) / 1.035; data[i] = last * 3; }
      this.noise = this.context.createBufferSource(); this.noise.buffer = buffer; this.noise.loop = true;
      this.wind = this.context.createGain(); this.wind.gain.value = .1;
      const filter = this.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
      this.noise.connect(filter).connect(this.wind).connect(this.master); this.noise.start();
      this.nodes.push(this.engine, this.noise);
      for (const frequency of [130.81, 196, 261.63, 293.66]) {
        const osc = this.context.createOscillator(); osc.type = 'sine'; osc.frequency.value = frequency;
        const gain = this.context.createGain(); gain.gain.value = .018;
        osc.connect(gain).connect(this.master); osc.start(); this.nodes.push(osc);
      }
    }
    await this.context.resume(); return true;
    } catch { this.dispose(); return false; }
  }
  update(speed, settings, active) {
    if (!this.context) return;
    const t = this.context.currentTime;
    this.master.gain.setTargetAtTime(active && settings.sound ? settings.volume * .45 : 0, t, .12);
    this.engine.frequency.setTargetAtTime(38 + speed * 2, t, .15);
    this.wind.gain.setTargetAtTime(.03 + speed * .012, t, .2);
  }
  async suspend() { if (this.context?.state === 'running') { this.master.gain.cancelScheduledValues(this.context.currentTime); this.master.gain.value = 0; await this.context.suspend().catch(() => {}); } }
  dispose() { for (const node of this.nodes) { try { node.stop(); node.disconnect(); } catch {} } this.nodes = []; this.context?.close().catch(() => {}); this.context = null; }
}
