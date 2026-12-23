import { touch } from './touch'
import { Vector3 } from 'three'
import { type Guard, typeName, nest } from './guard'
import type { Chase } from './flight'
import { clamp } from './terrain'
export const el = (name: string) => document.getElementById(name)!
const localize = (text: string) =>
  (window as Window & { tleLanguage?: { text: (s: string) => string } }).tleLanguage?.text(text) ?? text
const pad = (n: number) => String(n).padStart(2, '0')
const clock = (n: number) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
const white = '#fffcf1',
  gold = '#ffda42',
  blue = '#86e6ff',
  coral = '#ff8155',
  dark = '#081e29db'
const pt = new Vector3()
export class Hud {
  canvas = el('hud') as HTMLCanvasElement
  g = this.canvas.getContext('2d')!
  hide = false
  stats = false
  w = 0
  h = 0
  resize() {
    const d = Math.min(2, devicePixelRatio || 1)
    this.canvas.width = innerWidth * d
    this.canvas.height = innerHeight * d
    const k = clamp(Math.min(innerWidth / 1370, innerHeight / 825), 0.72, 1.45)
    this.w = innerWidth / k
    this.h = innerHeight / k
    this.g.setTransform(d * k, 0, 0, d * k, 0, 0)
  }
  draw(game: Guard, c: Chase, fps: number, calls: number, birds: number) {
    const g = this.g,
      { w, h } = this,
      x = w / 2,
      y = h / 2,
      p = game.player
    g.clearRect(0, 0, w, h)
    if (this.hide) return
    const text = (
      s: string,
      a: number,
      b: number,
      size = 15,
      color = white,
      weight = 740,
      align: CanvasTextAlign = 'center',
    ) => {
      g.textAlign = align
      g.textBaseline = 'middle'
      g.fillStyle = color
      g.font = weight + ' ' + size + 'px "Avenir Next",system-ui,"PingFang TC",sans-serif'
      g.fillText(localize(s), a, b)
    }
    const tile = (a: number, b: number, width: number, height: number, r = 11, color = dark) => {
      g.fillStyle = color
      g.beginPath()
      g.roundRect(a, b, width, height, r)
      g.fill()
    }
    g.save()
    if (game.homeBlink > 0) {
      const vignette = g.createRadialGradient(x, y, h * 0.24, x, y, w * 0.55)
      vignette.addColorStop(0, '#ff7f4700')
      vignette.addColorStop(1, 'rgba(239,99,45,' + 0.44 * game.homeBlink + ')')
      g.fillStyle = vignette
      g.fillRect(0, 0, w, h)
    }
    g.lineCap = 'round'
    g.lineJoin = 'round'
    const compact = w < 750 || touch
    const gate = game.practice ? '自由巡飛' : clock(Math.ceil(game.endTime))
    tile(x - 54, 22, 108, 43, 23)
    text(gate, x, 44, game.practice ? 17 : 24, game.endTime < 11 && !game.practice ? gold : white, 860)
    if (!game.practice) {
      tile(23, 24, compact ? 106 : 159, 39, 22)
      if (!compact) text('鳥巢', 54, 44, 15)
      for (let i = 0; i < 3; i++) {
        g.save()
        g.translate((compact ? 48 : 102) + i * 28, 44)
        g.rotate(0.46)
        g.fillStyle = i < game.saves ? gold : '#71817e'
        g.fill(new Path2D('M-1 11Q-9 -2 1 -12Q9 -4 4 3L1 4L4 5L0 11L0 2Z'))
        g.restore()
      }
    } else {
      tile(25, 25, 127, 38, 20)
      text('不限時練習', 88, 44, 14, blue)
    }
    tile(w - (compact ? 137 : 218), 22, compact ? 116 : 195, 43, 24)
    if (!compact) text('巴頭  ' + game.taps, w - 172, 44, 15, white)
    text(game.score.toLocaleString() + ' 分', w - 47, 44, 19, gold, 800, 'right')
    g.shadowColor = '#03191dc4'
    g.shadowBlur = 4
    g.shadowOffsetY = 1.5
    if (game.combo >= 2) text('× ' + game.combo + ' 連巴', w - 83, 84, 17, gold)
    if (this.stats)
      text(fps + ' FPS   ' + calls + ' calls    ' + birds + ' 鳥', 31, 87, 13, white, 670, 'left')
    const active = game.active
    function track(
      pos: Vector3,
      isNest: boolean,
      label: string,
      chosen: boolean,
      urgent: boolean,
      shield: boolean,
      fraction = 0,
    ) {
      const proj = pt.copy(pos)
      proj.y += isNest ? 0.28 : 0.25
      proj.project(c.cam)
      const px = x + proj.x * x,
        py = y - proj.y * y
      const tint = isNest ? blue : urgent ? coral : shield ? blue : chosen ? gold : white
      if (proj.z < 1 && proj.z > 0 && px > 51 && px < w - 51 && py > 114 && py < h - 66) {
        g.save()
        g.translate(px, py)
        g.lineWidth = 3.7
        if (chosen || isNest || urgent) {
          g.shadowBlur = 0
          const width = label.length * 13 + 28
          tile(-width / 2, -53, width, 26, 14, chosen ? tint : dark)
          text(label, 0, -40, 13, chosen ? '#0a2533' : tint, 840)
        }
        g.strokeStyle = tint
        g.beginPath()
        g.moveTo(-9, -16)
        g.lineTo(0, -7)
        g.lineTo(9, -16)
        g.stroke()
        if (fraction) {
          tile(-25, -59, 50, 4, 2, '#1e121899')
          tile(-25, -59, 50 * fraction, 4, 2, coral)
        }
        g.restore()
      } else {
        const d = pt.copy(pos).sub(p.pos)
        const a = Math.atan2(d.dot(c.right), d.dot(c.aim))
        const sin = Math.sin(a),
          cos = Math.cos(a)
        const dist = Math.min(
          (x - 48) / Math.max(0.01, Math.abs(sin)),
          (y - 108) / Math.max(0.01, Math.abs(cos)),
        )
        g.save()
        const ox = x + sin * dist,
          oy = y - cos * dist
        g.translate(ox, oy)
        g.rotate(a)
        g.fillStyle = tint
        g.beginPath()
        g.moveTo(0, -11)
        g.lineTo(8, 8)
        g.lineTo(0, 5)
        g.lineTo(-8, 8)
        g.closePath()
        g.fill()
        g.restore()
        if (isNest) text('巢', ox - sin * 23, oy + cos * 23, 13, tint)
        else if (urgent) text('!', ox - sin * 23, oy + cos * 23, 18, tint)
      }
    }
    if (game.action !== 'dive' && game.action !== 'rise' && game.action !== 'home') {
      if (p.pos.distanceTo(nest) > 4.25) track(nest, true, '鳥巢', false, false, false)
      for (const a of active.reverse()) {
        const picked = a === game.target,
          waiting = a.phase === 'wait'
        const label = waiting
          ? '巢下 ' + a.urgent.toFixed(1) + ' 秒'
          : a.cover
            ? '撐傘中'
            : typeName[a.type] + ' ' + Math.ceil(a.head.distanceTo(p.pos)) + ' m'
        track(
          a.head,
          false,
          label,
          picked,
          a.urgent < 3,
          a.cover,
          waiting ? Math.max(0.01, a.urgent / a.delay) : 0,
        )
      }
    }
    const fx = game.feedback
    if (fx > 0) {
      const left = game.added > 0
      const scale = (1 + 0.37 * Math.sin((1 - fx) * Math.PI * 4) * fx ** 3) * (compact ? 0.76 : 1.05)
      g.save()
      g.globalAlpha = clamp(fx * 3.9)
      g.translate(x + Math.min(254, x * 0.57), y - 78 - (1 - fx) * 79)
      g.scale(scale, scale)
      g.rotate(-0.14)
      g.font = '1000 39px system-ui'
      g.textAlign = 'center'
      g.lineWidth = 7
      g.strokeStyle = '#111f29'
      g.strokeText(localize(game.pop), 0, 0)
      g.fillStyle = left ? gold : blue
      g.fillText(localize(game.pop), 0, 0)
      if (left) text('+' + game.added, -4, 39, 24, white, 920)
      g.restore()
      if (game.flash > 0) {
        const q = pt.copy(game.point).project(c.cam),
          alpha = game.flash
        g.save()
        g.translate(x + q.x * x, y - q.y * y)
        g.globalAlpha = alpha
        for (let i = 0; i < 10; i++) {
          g.rotate(0.6283)
          g.beginPath()
          g.moveTo(0, 25 + 53 * (1 - alpha))
          g.lineTo(0, 51 + 64 * (1 - alpha))
          g.strokeStyle = i % 2 === 0 ? white : gold
          g.lineWidth = i % 3 === 1 ? 5 : 2.3
          g.stroke()
        }
        g.restore()
      }
    }
    g.shadowBlur = 0
    g.shadowColor = 'transparent'
    if (p.stamina < 99 || p.sprint) {
      g.save()
      if (touch) g.translate(5, -255)
      tile(26, h - 56, 131, 34, 16)
      text('體力', 53, h - 39, 13)
      tile(80, h - 42, 62, 6, 3, '#5d706c')
      tile(80, h - 42, 62 * clamp(p.stamina / 100), 6, 3, p.tired ? coral : gold)
      g.restore()
    }
    const focus = game.target
    const nearing = active.length > 0
    const notice =
      game.notice > 0
        ? game.hint
        : game.action === 'home'
          ? '回巢中'
          : game.action === 'dive' || game.action === 'rise'
            ? ''
            : focus
              ? game.reach > game.range
                ? '按 W 靠近路人'
                : !game.clear
                  ? '有遮擋，換個角度'
                  : focus.cover
                    ? '撐傘中　等傘放下再巴'
                    : game.cool > 0
                      ? '準備再次俯衝'
                      : '左鍵　俯衝巴頭'
              : nearing
                ? '右鍵　轉向路人'
                : game.action === 'perch'
                  ? '巢邊平靜　空白鍵起飛'
                  : 'E　飛回巢邊'
    if (notice && !game.result) {
      const hint = touch
        ? notice
            .replace('左鍵　俯衝巴頭', '點「巴頭」俯衝')
            .replace('右鍵　轉向路人', '點「找人」轉向')
            .replace('空白鍵起飛', '長按上升')
            .replace('E　飛回巢邊', '點「回巢」返航')
            .replace('W 往前飛', '推搖桿前進')
            .replace('按 W 靠近路人', '推搖桿靠近路人')
            .replace('巢邊平靜　長按上升', '長按上升起飛')
        : notice
      const w2 = hint.length * 15.8 + 38,
        hintY = touch && w < 780 ? h - 340 : h - 57
      tile(x - w2 / 2, hintY - 21, w2, 41, 21)
      text(hint, x, hintY, 16, game.notice > 0 ? white : focus?.cover ? blue : gold)
    }
    if (!compact && game.action !== 'dive') {
      const a = game.action === 'perch' ? '空白鍵 起飛' : 'E 回巢'
      g.shadowBlur = 5
      g.shadowColor = '#000d'
      text('右鍵 找人　 ·　' + a + '　 ·　P 暫停', w - 29, h - 36, 14, white, 650, 'right')
    }
    g.restore()
  }
}
