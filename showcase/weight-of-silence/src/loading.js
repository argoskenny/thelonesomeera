// Runs before the large inline assets. Each decoded block advances the meter,
// including on file://, without fetching the document a second time.
window.silenceBoot = (() => {
  const panel = document.querySelector('#waiting')
  const meter = panel.querySelector('[role=progressbar]')
  const number = panel.querySelector('output')
  const label = panel.querySelector('.phase')
  const retry = panel.querySelector('button')
  const frame = document.querySelector('.frame')
  const model = new Uint8Array(MODEL_BYTES)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  let bytes = 0, target = 0, shown = 0, last = -1, pending = 0
  let complete = false, failed = false
  const paint = () => {
    pending = 0
    const remaining = target - shown
    shown = reduce || remaining < .32 ? target : shown + remaining * .24
    const value = Math.floor(shown)
    if (last !== value) {
      last = value
      number.textContent = value + '%'
      meter.setAttribute('aria-valuenow', value)
      meter.style.setProperty('--loaded', value + '%')
    }
    if (shown < target) pending = requestAnimationFrame(paint)
    else if (value === 100 && !complete) {
      complete = true
      label.textContent = '準備就緒'
      setTimeout(() => {
        frame.inert = false
        document.body.classList.add('ready')
        panel.setAttribute('aria-hidden', 'true')
      }, reduce ? 0 : 180)
    }
  }
  function advance(value, phase) {
    if (failed) return
    if (phase) label.textContent = phase
    target = Math.max(target, value)
    if (!pending) pending = requestAnimationFrame(paint)
  }
  function fail(message) {
    if (failed || complete) return
    failed = true
    cancelAnimationFrame(pending)
    panel.classList.add('error')
    label.textContent = message
    retry.hidden = false
  }
  retry.onclick = () => location.reload()
  let started = false
  window.addEventListener('load', () => {
    if (!started) fail('作品讀取中斷，請重新載入。')
  }, {once:true})
  return {
    append(encoded) {
      if (failed) return
      if (model.setFromBase64) {
        bytes += model.subarray(bytes).setFromBase64(encoded).written
      } else {
        const block = atob(encoded)
        for (let i = 0; i < block.length; i++) model[bytes++] = block.charCodeAt(i)
      }
      advance(86 * bytes / PAYLOAD_BYTES)
      document.currentScript?.remove()
    },
    takeModel() {
      if (bytes !== model.length) throw new Error('Incomplete sculpture data')
      started = true
      return model
    },
    async stage(value, phase) {
      advance(value, phase)
      // Give the browser a paint opportunity before the next synchronous GPU job.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    },
    finish() { advance(100) },
    fail
  }
})()
