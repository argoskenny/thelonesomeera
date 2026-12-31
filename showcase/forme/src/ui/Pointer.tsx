import { useEffect } from 'react'
import gsap from 'gsap'
import type { Language } from '../catalogue'

const names = {
  view: { en: 'View', zh: '檢視' },
  drag: { en: 'Drag', zh: '拖曳' },
  explore: { en: 'Explore', zh: '探索' },
  rotate: { en: 'Rotate', zh: '旋轉' },
}
export function Pointer({ lang }: { lang: Language }) {
  useEffect(() => {
    const media = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    const el = document.createElement('div')
    el.className = 'pointer'
    el.setAttribute('aria-hidden', 'true')
    const ring = document.createElement('i')
    el.appendChild(ring)
    const root = document.documentElement
    let button: HTMLElement | null = null
    let hide = 0
    const release = () => {
      if (button) gsap.to(button, { x: 0, y: 0, overwrite: true, duration: 0.46, ease: 'elastic.out(1,.62)' })
      button = null
    }
    const clear = () => {
      release()
      root.removeAttribute('data-mouse')
      el.remove()
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !media.matches || !(e.target instanceof Element)) {
        clear()
        return
      }
      const host = e.target.closest('dialog') ?? document.body
      if (host !== el.parentElement) host.appendChild(el)
      const x = e.clientX,
        y = e.clientY
      el.style.transform = `translate3d(${x}px,${y}px,0)`
      const target = e.target.closest<HTMLElement>('[data-cursor],button,a,input')
      const magnetic = e.target.closest<HTMLElement>('[data-magnet]')
      const role = target?.dataset.cursor as keyof typeof names
      const text = names[role]?.[lang] ?? ''
      if (ring.textContent !== text) ring.textContent = text
      const shape = text ? 'caption' : target ? 'link' : 'dot'
      if (el.dataset.shape !== shape) el.dataset.shape = shape
      if (!root.hasAttribute('data-mouse')) root.dataset.mouse = ''
      if (magnetic !== button) release()
      if (magnetic) {
        const r = magnetic.getBoundingClientRect()
        button = magnetic
        gsap.to(magnetic, {
          x: (x - r.left - r.width * 0.5) * 0.196,
          y: (y - r.top - r.height * 0.5) * 0.196,
          overwrite: true,
          duration: 0.37,
          ease: 'power3.out',
        })
      }
      clearTimeout(hide)
      hide = window.setTimeout(clear, 1900)
    }
    const cancel = (e: PointerEvent) => {
      if (!e.relatedTarget) clear()
    }
    const abort = new AbortController()
    const options = { signal: abort.signal }
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerout', cancel, options)
    window.addEventListener('pointerdown', clear, options)
    window.addEventListener('keydown', clear, options)
    window.addEventListener('blur', clear, options)
    window.addEventListener('wheel', clear, options)
    media.addEventListener('change', clear, options)
    return () => {
      abort.abort()
      clearTimeout(hide)
      clear()
    }
  }, [lang])
  return null
}
