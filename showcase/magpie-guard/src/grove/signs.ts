import * as T from 'three'
import { tau, seedRng } from './batch'
export function signTexture() {
  const c = document.createElement('canvas')
  c.width = 4096
  c.height = 640
  const ctx = c.getContext('2d')!
  const rng = seedRng(41788)
  function box(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function text(s: string, x: number, y: number, size: number, color = white, strong = 700) {
    ctx.fillStyle = color
    ctx.font = strong + ' ' + size + 'px "PingFang TC","Microsoft JhengHei",sans-serif'
    ctx.fillText(s, x, y)
  }
  const white = '#f8f6de',
    dark = '#134532',
    green = '#13604a',
    gold = '#f2d17f'
  const legend = [
    ['榕蔭森林公園', 'BANYAN FOREST PARK', '公園導覽圖', '您在這裡'],
    ['生態觀察池', 'ECOLOGICAL POND', '水深危險　請勿戲水', '請勿餵食野生動物'],
    ['環 園 步 道', 'JOGGING TRAIL', '請依順時針方向慢跑', '共用步道　禮讓行人'],
    ['體 健 園 地', 'FITNESS AREA', '量力而為　注意安全', '運動前請先暖身'],
  ]
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.translate(i * 1024, 0)
    const [title, en, sub, note] = legend[i]
    box(0, 0, 1024, 640, dark)
    box(9, 9, 1006, 622, white)
    box(15, 15, 994, 610, green)
    box(26, 215, 972, 322, white)
    text(title, 52, 139, 101)
    text(en, 55, 190, 37, gold, 600)
    text('臺北市', 820, 91, 40)
    text('TAIPEI', 824, 129, 34, gold)
    if (i === 0) {
      text(sub, 68, 313, 64, dark)
      box(70, 350, 45, 21, '#c16d55')
      text('環園步道', 134, 379, 44, dark, 500)
      box(70, 398, 45, 21, '#62a4b6')
      text('生態池', 134, 426, 44, dark, 500)
      box(70, 446, 45, 21, '#e43830')
      text(note, 134, 473, 44, dark, 500)
      box(404, 230, 575, 288, '#b3ca88')
      ctx.strokeStyle = '#cd8c6d'
      ctx.lineWidth = 13
      for (let j = 0; j < 2; j++) {
        ctx.beginPath()
        ctx.ellipse(687, 375, 101 + j * 142, 51 + j * 65, 0, 0, tau)
        ctx.stroke()
      }
      ctx.fillStyle = '#69a1bd'
      ctx.beginPath()
      ctx.ellipse(830, 310, 98, 45, 0.27, 0, tau)
      ctx.fill()
      ctx.fillStyle = '#e43830'
      ctx.beginPath()
      ctx.arc(687, 438, 17, 0, tau)
      ctx.fill()
    } else {
      text(sub, 57, 344, 89, dark)
      text(note, 63, 459, 74, '#9e4332')
    }
    text('臺北市政府工務局　公園路燈工程管理處', 53, 598, 35, white, 500)
    for (let j = 0; j < 5000; j++)
      box(rng() * 1024, rng() * 640, 1 + rng() * 4, 1 + rng() * 5, '#3726190f')
    ctx.restore()
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
