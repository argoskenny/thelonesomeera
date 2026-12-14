// Optional conversion of a new 2:1 Radiance environment to the bundled sky format.
// Run from the project directory with sharp installed and the HDR path as argument.
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FloatType } from 'three'

if (!process.argv[2]) throw new Error('Usage: node tools/pack-sky.mjs sky.hdr')
const raw=readFileSync(process.argv[2])
const {data,width,height}=new HDRLoader().setDataType(FloatType)
  .parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
const image=Buffer.alloc(width*height*1.5)
for(let i=0;i<width*height/2;i++) for(let c=0;c<3;c++){
  const code=Math.round((Math.log2(data[4*i+c]+.0001)+10)*18)
  image[3*i+c]=Math.min(255,Math.max(0,code))
}
await sharp(image,{raw:{width,height:height/2,channels:3}})
  .webp({quality:96,smartSubsample:true})
  .toFile('assets/stratus.webp')
