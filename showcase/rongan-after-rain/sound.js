import { sharedAsset } from '../_shared/materials.mjs';
const source = name => sharedAsset(import.meta.env.BASE_URL+'audio/'+name+'.mp3');

export function createSound() {
  let context, master, tracks, running=false, volume=.55, zone=.5;
  function apply() {
    if (!context || !tracks) return;
    master.gain.setTargetAtTime(running?volume:0, context.currentTime, .12);
    tracks.forEach((track,i) => track.gain.gain.setTargetAtTime(Math.sqrt(i?zone:1-zone)*.82,context.currentTime,.45));
  }
  async function activate(){
    if(!context){
      const Audio = window.AudioContext || window.webkitAudioContext;
      if(!Audio)return;
      context=new Audio();
      master=context.createGain();master.gain.value=0;master.connect(context.destination);
      tracks=['hulin-market','guangzhou-night-market'].map((name,i)=>{
        const gain=context.createGain();gain.gain.value=0;gain.connect(master);
        const track={gain};
        fetch(source(name)).then(r=>{if(!r.ok)throw Error(r.status); return r.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
          const loop=context.createBufferSource();loop.buffer=buffer;loop.loop=true;loop.loopStart=1;loop.loopEnd=Math.min(buffer.duration-.2,i?125:250);loop.connect(gain);loop.start(0,1);apply();
        }).catch(()=>{});
        return track;
      });
    }
    if(context.state!=='running')await context.resume().catch(()=>{});
    apply();
  }
  return {
    activate,
    setPlaying(value){running=value;apply();if(!running&&context)context.suspend().catch(()=>{});else if(running&&context)context.resume().catch(()=>{});},
    setVolume(value){volume=value;apply();},
    place(x,z){zone=Math.min(.95,Math.max(.06,.5-z/135+x/380));apply();},
  };
}
