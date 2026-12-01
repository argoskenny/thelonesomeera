// Filtered noise from two independent loops keeps the wind distinct from the stream.
export class WinterSound {
  private audio?: AudioContext;
  private level?: GainNode;
  private enabled=false;
  async toggle(){
    if(!this.audio){
      const ctx=new AudioContext();this.audio=ctx;this.level=ctx.createGain();this.level.gain.value=0;this.level.connect(ctx.destination);
      for(const [cutoff,gain,pan] of [[570,.25,-.42],[2400,.13,.54]]){
        const buf=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate),data=buf.getChannelData(0);
        let prev=0;
        for(let i=0;i<data.length;i++){prev=(prev+(Math.random()*2-1)*.12)/1.09;data[i]=prev*(1+.18*Math.sin(2*Math.PI*i/data.length));}
        const wave=ctx.createBufferSource();wave.buffer=buf;wave.loop=true;
        const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;
        const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
        const volume=ctx.createGain();volume.gain.value=gain;
        wave.connect(filter).connect(stereo).connect(volume).connect(this.level);wave.start();
      }
    }
    await this.audio.resume();this.enabled=!this.enabled;this.update();return this.enabled;
  }
  update(){if(this.audio&&this.level)this.level.gain.setTargetAtTime(this.enabled && !document.hidden ? .7 : 0,this.audio.currentTime,.27);}
}
