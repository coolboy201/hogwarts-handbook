export function createAmbience(listener) {
  const context = listener.context;
  const nodes = [];
  function source(x,y,z,type,gain) {
    const samples = context.createBuffer(1,context.sampleRate*5,context.sampleRate);
    const data = samples.getChannelData(0);
    let prev=0;
    for (let i=0;i<data.length;i++) {
      const noise=(Math.random()*2-1);
      prev=prev*.94+noise*.06;
      const time=i/context.sampleRate;
      if (type==='bell') {
        const decay=Math.exp(-time*1.45)*Math.min(1,time*50);
        data[i]=decay*(.42*Math.sin(2*Math.PI*217*time)+.15*Math.sin(2*Math.PI*513*time));
      } else {
        data[i]=type==='fire' ? prev*.7+noise*(Math.random()>.998?.7:.025) : noise*.12+prev*.44;
      }
    }
    const panner=context.createPanner();
    panner.panningModel='HRTF';
    panner.refDistance=2;
    panner.rolloffFactor=1.2;
    panner.positionX.value=x;
    panner.positionY.value=y;
    panner.positionZ.value=z;
    const volume=context.createGain();
    volume.gain.value=gain;
    const node=context.createBufferSource();
    node.buffer=samples;
    node.loop=true;
    node.connect(panner).connect(volume).connect(listener.getInput());
    node.start();
    nodes.push({node,panner,volume});
  }
  function step(stone) {
    const length=Math.floor(context.sampleRate*.15);
    const buffer=context.createBuffer(1,length,context.sampleRate);
    const data=buffer.getChannelData(0);
    let prev=0;
    for(let i=0;i<length;i++){
      const noise=Math.random()*2-1;
      prev=.91*prev+.09*noise;
      const t=i/context.sampleRate;
      data[i]=(stone?noise*.41+prev*.55:prev*1.08+noise*.08)*Math.exp(-t*(stone?37:26))*.35;
    }
    const node=context.createBufferSource();
    node.buffer=buffer;
    const gain=context.createGain();
    gain.gain.value=.29;
    node.connect(gain).connect(listener.getInput());
    node.onended=()=>{node.disconnect();gain.disconnect();};
    node.start();
  }
  return {source,step,dispose(){
    for(const {node,panner,volume} of nodes){node.stop();node.disconnect();panner.disconnect();volume.disconnect();}
    nodes.length=0;
  }};
}
