// Air and a bronze bell. A quiet strike decays into its inharmonic partials.
export class VesperAudio {
  private ctx?: AudioContext;
  private gain?: GainNode;
  private timer?: number;
  private enabled=false;
  private bell(){
    const c=this.ctx!, now=c.currentTime;
    for(const [partial,amplitude,decay] of [[.5,.018,7],[1,.036,9],[1.19,.014,7],[1.505,.016,5],[2.001,.01,4],[2.76,.009,3],[4.07,.006,1.6]]){
      const osc=c.createOscillator(),g=c.createGain();
      osc.frequency.value=partial*293.66;
      g.gain.setValueAtTime(0,now);
      g.gain.linearRampToValueAtTime(amplitude,now+.022);
      g.gain.exponentialRampToValueAtTime(.00001,now+decay);
      osc.connect(g).connect(this.gain!);
      osc.start(now);osc.stop(now+decay+.03);
    }
  }
  async toggle(){
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext();
      this.gain=ctx.createGain();
      this.gain.gain.value=0;
      this.gain.connect(ctx.destination);
      const buffer=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=(Math.random()-.5)*.23;
      const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=510;
      const swell=ctx.createOscillator(),amount=ctx.createGain();
      swell.frequency.value=.079;amount.gain.value=206;
      swell.connect(amount).connect(filter.frequency);swell.start();
      air.buffer=buffer;air.loop=true;air.connect(filter).connect(this.gain);air.start();
    }
    await this.ctx.resume();
    this.enabled=!this.enabled;
    this.visibility();
    return this.enabled;
  }
  visibility(){
    if(!this.ctx)return;
    const play=this.enabled&&!document.hidden;
    clearInterval(this.timer);
    this.gain!.gain.setTargetAtTime(play?.8:0,this.ctx.currentTime,.22);
    if(play){
      this.bell();
      this.timer=window.setInterval(()=>this.bell(),18500);
    }
  }
}
