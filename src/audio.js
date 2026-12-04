const VOICINGS = [[130.81,196,261.63,311.13],[146.83,220,293.66,349.23],[155.56,233.08,311.13,392],[116.54,174.61,233.08,293.66]];
const bound=(v,a,b,f=a)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;
export class RideAudio {
  constructor(){this.context=null;this.nodes=[];this.noise=null;this.pad=[];this.shimmer=[];this.bells=[];this.wanted=false;this.nextBell=0;this.note=0;this.lastUpdate=-Infinity;this.phase='Quiet';}
  tone(frequency,gain,type='sine'){
    const oscillator=this.context.createOscillator(),level=this.context.createGain();oscillator.type=type;oscillator.frequency.value=frequency;level.gain.value=gain;
    oscillator.connect(level).connect(this.master);this.nodes.push(oscillator);oscillator.start();return{oscillator,level};
  }
  async start(){
    this.wanted=true;
    try{
      if(!this.context){
        const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){this.wanted=false;return false;}
        this.context=new Audio();this.master=this.context.createGain();this.master.gain.value=0;this.master.connect(this.context.destination);
        this.engine=this.tone(44,.09).oscillator;
        const buffer=this.context.createBuffer(1,Math.floor(this.context.sampleRate*2),this.context.sampleRate),data=buffer.getChannelData(0);let last=0;
        for(let i=0;i<data.length;i++){last=(last+(Math.random()*2-1)*.035)/1.035;data[i]=last*3;}
        this.noise=this.context.createBufferSource();this.nodes.push(this.noise);this.noise.buffer=buffer;this.noise.loop=true;
        this.wind=this.context.createGain();this.wind.gain.value=.03;const filter=this.context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=900;this.weatherFilter=filter;
        this.noise.connect(filter).connect(this.wind).connect(this.master);this.noise.start();
        this.pad=VOICINGS[0].map(f=>this.tone(f,0));this.shimmer=[523.25,783.99].map(f=>this.tone(f,0));this.bells=[523.25,659.25,783.99].map(f=>this.tone(f,0));
        this.nextBell=this.context.currentTime+4;this.lastUpdate=-Infinity;
      }
      const context=this.context;await context.resume();if(context!==this.context)return false;
      if(!this.wanted){await context.suspend().catch(()=>{});return false;}return true;
    }catch{this.dispose();return false;}
  }
  target(parameter,value,now,seconds){
    // Replace pending automation instead of accumulating a per-frame event queue.
    if(typeof parameter.cancelAndHoldAtTime==='function')parameter.cancelAndHoldAtTime(now);
    else{const previous=parameter.value;parameter.cancelScheduledValues(now);parameter.setValueAtTime(previous,now);}
    parameter.setTargetAtTime(value,now,seconds);
  }
  update(speed,settings,active,journey){
    this.wanted=!!(active&&settings.sound);if(!this.context||!this.master||!this.engine)return;
    if(!this.wanted){this.suspend();return;}const now=this.context.currentTime;if(now-this.lastUpdate<.1)return;this.lastUpdate=now;
    const travel=bound(speed,0,25),volume=bound(settings.volume,0,1,.35),music=journey?.music??{pad:.27,shimmer:.04,bells:.03,harmony:0,district:0};this.phase=journey?.phase??'Quiet';
    const chord=VOICINGS[Math.floor(bound(music.harmony,0,3))];
    const weather=journey?.weather??{clear:1,rain:0,fog:0,snow:0};const rain=bound(weather.rain,0,1),fog=bound(weather.fog,0,1),snow=bound(weather.snow,0,1);
    this.target(this.master.gain,volume*.45,now,.3);this.target(this.engine.frequency,38+travel*2,now,.2);this.target(this.wind.gain,(.025+travel*.011)*(1-fog*.2)+rain*.06+snow*.012,now,1.2);if(this.weatherFilter)this.target(this.weatherFilter.frequency,900+rain*700-fog*260-snow*350,now,1.5);
    this.pad.forEach((voice,i)=>{this.target(voice.oscillator.frequency,chord[i],now,6);this.target(voice.level.gain,bound(music.pad,0,1)*(i===0?.055:.033),now,3.2);});
    this.shimmer.forEach((voice,i)=>{this.target(voice.oscillator.frequency,chord[i+1]*2,now,6);this.target(voice.level.gain,bound(music.shimmer,0,1)*.017,now,4);});
    if(now>=this.nextBell){
      const voice=this.bells[this.note%this.bells.length],tone=chord[(this.note+Math.floor(bound(music.district,0,7)))%chord.length]*2;
      voice.oscillator.frequency.setValueAtTime(tone,now);voice.level.gain.cancelScheduledValues(now);voice.level.gain.setValueAtTime(0,now);
      voice.level.gain.linearRampToValueAtTime(bound(music.bells,0,1)*.085,now+.18);voice.level.gain.exponentialRampToValueAtTime(.0001,now+5);voice.level.gain.setValueAtTime(0,now+6);
      this.note++;this.nextBell=now+(journey?.resting?17:11+(this.note%3)*2);
    }
  }
  async suspend(){this.wanted=false;const context=this.context;if(!context)return;if(this.master){this.master.gain.cancelScheduledValues(context.currentTime);this.master.gain.value=0;}if(context.state==='running')await context.suspend().catch(()=>{});}
  diagnostics(){return{voices:this.nodes.length,phase:this.phase,state:this.context?.state??'uninitialized',noteCount:this.note,wanted:this.wanted};}
  dispose(){this.wanted=false;for(const node of this.nodes){try{node.stop();node.disconnect();}catch{}}this.nodes=[];this.pad=[];this.shimmer=[];this.bells=[];this.context?.close().catch(()=>{});this.context=null;this.master=null;this.engine=null;this.wind=null;this.noise=null;this.weatherFilter=null;this.lastUpdate=-Infinity;}
}
