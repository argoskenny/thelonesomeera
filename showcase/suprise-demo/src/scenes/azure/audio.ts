// Vary the intervals and overtones of a glass wind chime over filtered surf.
export class AzureAudio {
  private ctx?: AudioContext;
  private bus?: GainNode;
  private timer?: number;
  private enabled=false;
  private chime=()=>{
    const ctx=this.ctx!,now=ctx.currentTime;
    const pitch=[440,554.37,659.26,739.99,880][Math.floor(Math.random()*5)];
    for(const [ratio,amplitude,tail] of [[1,.024,4.4],[2.01,.006,2.3],[3.97,.003,1.3],[6.1,.001,.36]]){
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.frequency.value=pitch*ratio;
      g.gain.setValueAtTime(0,now);
      g.gain.linearRampToValueAtTime(amplitude,now+.014);
      g.gain.exponentialRampToValueAtTime(.00001,now+tail);
      osc.connect(g).connect(this.bus!);
      osc.start(now);osc.stop(now+tail+.03);
    }
    this.timer=window.setTimeout(this.chime,Math.random()<.48?340+Math.random()*490:4100+Math.random()*8900);
  };
  async toggle(){
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext();
      this.bus=ctx.createGain();this.bus.gain.value=0;this.bus.connect(ctx.destination);
      const buffer=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate);
      for(let ch=0;ch<2;ch++){
        const a=buffer.getChannelData(ch);
        for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*.164;
      }
      const surf=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=970;
      const swell=ctx.createOscillator(),gain=ctx.createGain();
      swell.frequency.value=.119;gain.gain.value=438;
      swell.connect(gain).connect(filter.frequency);swell.start();
      surf.buffer=buffer;surf.loop=true;surf.connect(filter).connect(this.bus);surf.start();
    }
    await this.ctx.resume();
    this.enabled=!this.enabled;this.visibility();
    return this.enabled;
  }
  visibility(){
    if(!this.ctx)return;
    const play=this.enabled&&!document.hidden;
    clearTimeout(this.timer);
    this.bus!.gain.setTargetAtTime(play?.72:0,this.ctx.currentTime,.15);
    if(play)this.chime();
  }
}
