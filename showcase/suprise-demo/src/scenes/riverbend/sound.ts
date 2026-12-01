// A soft traffic wash spreads across the deck while the water laps on the right.
export class RiverSound {
  private audio?: AudioContext;
  private master?: GainNode;
  private enabled=false;

  async toggle(){
    if(!this.audio){
      const ctx=new AudioContext();
      this.audio=ctx;
      this.master=ctx.createGain();
      this.master.gain.value=0;
      this.master.connect(ctx.destination);
      const buffer=ctx.createBuffer(1,ctx.sampleRate*9,ctx.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      for(const [cutoff,pan,rate,depth] of [[360,-.35,.081,.16],[1400,.7,.24,.042]]){
        const source=ctx.createBufferSource();
        source.buffer=buffer;source.loop=true;
        const band=ctx.createBiquadFilter();
        band.type='lowpass';band.frequency.value=cutoff;
        const volume=ctx.createGain();volume.gain.value=depth*1.4;
        const lfo=ctx.createOscillator(),mod=ctx.createGain();
        lfo.frequency.value=rate;mod.gain.value=depth;
        lfo.connect(mod).connect(volume.gain);
        const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
        source.connect(band).connect(volume).connect(stereo).connect(this.master);
        source.start();lfo.start();
      }
    }
    await this.audio.resume();
    this.enabled=!this.enabled;this.update();return this.enabled;
  }
  update(){
    if(this.audio&&this.master)this.master.gain.setTargetAtTime(this.enabled && !document.hidden ? .65 : 0,this.audio.currentTime,.3);
  }
}
