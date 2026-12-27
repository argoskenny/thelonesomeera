export const actions = ['give', 'guard', 'dodge', 'feint', 'special', 'ultimate']
const keys = { KeyJ: 'give', KeyK: 'guard', Space: 'dodge', KeyQ: 'feint', KeyE: 'special', KeyR: 'ultimate' }
const movement = {
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}
const pad = [2, 6, 0, 1, 3, 5]
function selectRelative(direction) {
  const cards = Array.from(document.querySelectorAll('#dialog[open][data-panel="level"] [data-choice]'))
  if (!cards.length) return false
  const columns = cards.filter((c) => c.offsetTop === cards[0].offsetTop).length
  const stride = columns === cards.length ? 1 : columns
  const step = { left: -1, right: 1, down: stride, up: -stride }[direction]
  const selected = cards.indexOf(document.activeElement)
  const start = selected >= 0 ? selected : cards.findIndex((c) => c.getAttribute('aria-pressed') === 'true')
  cards[(start + step + cards.length) % cards.length].focus()
  return true
}
export class Input {
  constructor(canvas, mode, onPause, onStart) {
    this.reset()
    this.mode = mode
    this.onPause = onPause
    this.onStart = onStart
    this.buttons = {}
    this.touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
    this.device = this.touch ? 'touch' : 'keyboard'
    this.prev = []
    const stick = document.querySelector('#stick')
    const nub = stick.firstElementChild
    this.releaseStick = () => {
      this.stickId = null
      this.stick = [0, 0]
      nub.style.transform = ''
    }
    stick.onpointerdown = (e) => {
      if (this.stickId != null) return
      stick.setPointerCapture(e.pointerId)
      this.stickId = e.pointerId
      stick.onpointermove(e)
    }
    stick.onpointermove = (e) => {
      if (e.pointerId !== this.stickId) return
      const r = stick.getBoundingClientRect(),
        radius = r.width * 0.39
      const x = e.clientX - r.left - r.width * 0.5,
        z = e.clientY - r.top - r.height * 0.5
      const m = Math.max(radius, Math.hypot(x, z))
      this.stick = [x / m, z / m]
      nub.style.transform = 'translate(' + (x * radius) / m + 'px,' + (z * radius) / m + 'px)'
    }
    stick.onlostpointercapture = this.releaseStick
    addEventListener('keydown', (e) => {
      if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.code === 'Escape') {
        e.preventDefault()
        onPause()
        return
      }
      if (e.code === 'Enter' && !e.target.closest('button,input,a')) {
        onStart()
        return
      }
      if (mode() === 'title' && movement[e.code] && selectRelative(movement[e.code])) {
        e.preventDefault()
        return
      }
      if (mode() !== 'fight') return
      const key = keys[e.code] || movement[e.code]
      if (!key) return
      e.preventDefault()
      this.device = 'keyboard'
      this.set(key, true)
    })
    addEventListener('keyup', (e) => this.set(keys[e.code] || movement[e.code], false))
    canvas.oncontextmenu = (e) => e.preventDefault()
    canvas.onpointerdown = (e) => {
      if (mode() !== 'fight' || e.pointerType === 'touch') return
      this.device = 'keyboard'
      if (e.button === 0 || e.button === 2) this.set(e.button ? 'guard' : 'give', true)
    }
    addEventListener('mouseup', (e) => {
      if (e.button === 0 || e.button === 2) this.set(e.button ? 'guard' : 'give', false)
    })
    addEventListener('blur', () => this.reset())
    document.body.classList.toggle('touch', this.touch)
  }
  bind() {
    actions.forEach((action) => {
      const el = document.querySelector('[data-action="' + action + '"]')
      this.buttons[action] = el
      el.onpointerdown = (e) => {
        e.preventDefault()
        el.setPointerCapture(e.pointerId)
        this.device = 'touch'
        this.set(action, true)
      }
      el.onlostpointercapture = () => this.set(action, false)
      el.oncontextmenu = (e) => e.preventDefault()
    })
  }
  reset() {
    this.down = {}
    this.edge = {}
    this.stick = [0, 0]
    this.releaseStick?.()
    Object.values(this.buttons || {}).forEach((b) => b.classList.remove('held'))
  }
  set(action, value) {
    if (!action || !!this.down[action] === value) return
    this.down[action] = value
    if (action === 'give') this.edge[value ? 'press' : 'release'] = true
    else if (value) this.edge[action] = true
    this.buttons[action]?.classList.toggle('held', value)
  }
  poll() {
    const gp = Array.from(navigator.getGamepads?.() || []).find((g) => g?.connected)
    if (!gp) {
      if (this.prev.length) {
        this.prev = []
        this.reset()
        this.device = this.touch ? 'touch' : 'keyboard'
      }
      return
    }
    const now = gp.buttons.map((b) => b?.pressed || b?.value > 0.4)
    const tap = (n) => now[n] && !this.prev[n]
    if (this.mode() === 'title' && (tap(14) || tap(15) || tap(12) || tap(13))) {
      if (!document.querySelector('#dialog[open]')) document.getElementById('level').click()
      else selectRelative(tap(15) ? 'right' : tap(14) ? 'left' : tap(13) ? 'down' : 'up')
    } else if (tap(0) && document.activeElement?.matches('#dialog[open] .roster [data-choice]')) {
      document.activeElement.click()
    } else if (tap(9)) this.mode() === 'title' ? this.onStart() : this.onPause()
    else if (this.mode() === 'fight') {
      pad.forEach((n, j) => {
        if (!!now[n] !== !!this.prev[n]) {
          this.set(actions[j], !!now[n])
          this.device = 'pad'
        }
      })
      const axis = (v, a, b) => (now[a] ? -1 : now[b] ? 1 : Math.abs(v) > 0.18 ? v : 0)
      const x = axis(gp.axes[0], 14, 15),
        z = axis(gp.axes[1], 12, 13)
      if (x || z || this.device === 'pad') {
        this.stick = [x, z]
        this.device = 'pad'
      }
    } else if (tap(0)) this.onStart()
    else if (tap(1)) this.onPause()
    this.prev = now
  }
  read() {
    const d = this.down
    const sample = {
      guard: !!d.guard,
      ...this.edge,
      x: (d.right ? 1 : 0) - (d.left ? 1 : 0) + this.stick[0],
      z: (d.down ? 1 : 0) - (d.up ? 1 : 0) + this.stick[1],
    }
    this.edge = {}
    return sample
  }
}
