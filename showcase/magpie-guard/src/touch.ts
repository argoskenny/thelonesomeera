import type { Controls } from './flight'
export const touch = matchMedia('(pointer: coarse)').matches
export function bindTouch(canvas: HTMLCanvasElement, input: Controls, pause: () => void) {
  const controls = document.createElement('div')
  controls.id = 'touch'
  controls.innerHTML = `<button class="break" title="暫停" aria-label="暫停">Ⅱ</button>
    <div class="stick" aria-label="飛行搖桿"><div></div></div>
    <button data-code="Space">上升</button><button data-code="KeyC">下降</button>
    <button data-code="KeyE">回巢</button><button data-code="Tab">找人</button>
    <button data-code="KeyJ">巴頭</button>`
  document.body.appendChild(controls)
  document.querySelector('.keys')!.innerHTML =
    '<p class="mobile">搖桿前推加速，後拉減速，左右轉彎。滑動畫面調整方向和俯仰。長按上升起飛，按下降靠近地面。<br>點「找人」切換目標，再點「巴頭」俯衝。「回巢」會飛回雛鳥身邊。</p>'
  const note = document.querySelector('#manual > p:last-of-type')!
  note.textContent = '從背後掠過或連續巴頭可加分。選「自由巡飛」可以不限時練習。'
  controls.querySelector<HTMLButtonElement>('.break')!.onclick = pause
  for (const b of controls.querySelectorAll<HTMLButtonElement>('[data-code]')) {
    const code = b.dataset.code!
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      input.press(code)
    }
    b.onlostpointercapture = () => input.lift(code)
  }
  const stick = controls.querySelector<HTMLDivElement>('.stick')!,
    knob = stick.firstElementChild as HTMLElement
  let pad = -1,
    look = -1,
    x = 0,
    y = 0
  function move(e: PointerEvent) {
    const r = stick.getBoundingClientRect(),
      a = e.clientX - r.x - r.width * 0.5,
      b = e.clientY - r.y - r.height * 0.5
    const mag = Math.max(1, Math.hypot(a, b) / 38)
    knob.style.transform = 'translate(' + a / mag + 'px,' + b / mag + 'px)'
    const directions: Record<string, boolean> = {
      KeyW: b / mag < -11,
      KeyS: b / mag > 11,
      KeyA: a / mag < -11,
      KeyD: a / mag > 11,
      ShiftLeft: b < -11 && Math.hypot(a, b) > 54,
    }
    for (const [k, down] of Object.entries(directions)) down ? input.press(k) : input.lift(k)
  }
  stick.onpointerdown = (e) => {
    if (pad !== -1) return
    pad = e.pointerId
    stick.setPointerCapture(pad)
    move(e)
  }
  stick.onpointermove = (e) => {
    if (e.pointerId === pad) move(e)
  }
  stick.onlostpointercapture = () => {
    pad = -1
    knob.style.transform = ''
    for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft']) input.lift(k)
  }
  canvas.onpointerdown = (e) => {
    if (look !== -1) return
    canvas.setPointerCapture((look = e.pointerId))
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (look !== e.pointerId) return
    input.turn((e.clientX - x) * 2.4, (e.clientY - y) * 2.1)
    x = e.clientX
    y = e.clientY
  }
  canvas.onlostpointercapture = () => (look = -1)
}
