import * as T from 'three'

// Foundry relief in metre scale. Channels xy encode a gradient, z the
// worn iron, and w the height of raised text and slip-resistant treads.
export function castIron(random){
  const size=768,c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d');g.translate(size*.5,size*.5)
  g.fillStyle='#111';g.fillRect(-384,-384,768,768)
  function circle(r,col){
    g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fillStyle=col;g.fill()
  }
  for(const [r,col] of [[379,'#333'],[370,'#888'],[360,'#a0a0a0'],[350,'#222'],[343,'#080808'],[335,'#919191'],[320,'#777'],[307,'#b0b0b0'],[302,'#666']])circle(r,col)
  g.save()
  g.rotate(.78)
  for(let i=-11;i<12;i++)for(let j=-11;j<12;j++){
    let x=i*23,y=j*23,r=Math.hypot(x,y)
    if(r<149||r>284)continue
    g.fillStyle=random()>.72?'#c0c0c0':'#ccc'
    g.fillRect(x-7,y-7,14,14)
    g.fillStyle='#909090';g.fillRect(x-5,y-5,10,10)
  }
  g.restore()
  circle(134,'#b4b4b4');circle(125,'#606060');circle(113,'#999');circle(107,'#6a6a6a')
  g.fillStyle='#e2e2e2';g.font='bold 42px "PingFang TC",sans-serif';g.textAlign='center'
  g.fillText('臺北市',0,-8);g.font='bold 31px "PingFang TC",sans-serif'
  g.fillText('雨　水',0,48)
  for(let i=0;i<2;i++){
    g.rotate(Math.PI)
    g.fillStyle='#999';g.fillRect(-55,236,110,43)
    g.fillStyle='#222';g.fillRect(-39,245,78,22)
    g.fillStyle='#777';g.fillRect(-7,245,14,22)
  }
  const h=g.getImageData(0,0,size,size).data,data=new Uint8Array(h.length)
  for(let i=0;i<size*size;i++){
    const px=i*4,spread=size*4
    const delta=(n)=>Math.min(254,Math.max(1,127+.47*((h[px-n]||0)-(h[px+n]||0))+12*(random()-.5)))
    data[px]=delta(4);data[px+1]=delta(spread)
    data[px+2]=Math.min(255,h[px]*(.72+.54*random()))
    data[px+3]=h[px]
  }
  const t=new T.DataTexture(data,size,size)
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true
  return t
}
