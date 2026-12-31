import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { address, collection, samples, type Language } from '../catalogue'
import { clamp, digits, GALLERY } from '../score'
import type { Director } from '../director'
import { Action, Circle, Icon, Mark, select, Split, Swatches } from './Primitives'

interface GalleryProps {
  index: number
  lang: Language
  director: Director
  open: (i: number) => void
}
export function Collection({ index, lang, director, open }: GalleryProps) {
  const L = select(lang)
  const start = useRef({ x: 0, y: 0, p: 0, drag: false })
  const active = collection[index]
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const node = e.currentTarget
    if (!node.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - start.current.x,
      dy = e.clientY - start.current.y
    if (!start.current.drag && (Math.abs(dx) < 5 || Math.abs(dy) > Math.abs(dx))) return
    start.current.drag = true
    node.dataset.cursor = 'drag'
    director.stepProduct(start.current.p - dx / (innerWidth * 0.815), true)
  }
  const end = (e: PointerEvent<HTMLDivElement>) => {
    const a = start.current
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    e.currentTarget.dataset.cursor = 'drag'
    const dx = a.x - e.clientX
    if (a.drag) {
      const slide = Math.abs(dx) > innerWidth * 0.115 ? Math.sign(dx) : 0
      const skipped = Math.round(dx / (innerWidth * 0.815))
      director.stepProduct(Math.round(a.p) + (skipped || slide))
    } else if (Math.hypot(dx, a.y - e.clientY) < 7) {
      const hit = e.currentTarget.querySelector('.target')!.getBoundingClientRect()
      if (e.clientX < hit.left && index > 0) director.stepProduct(index - 1)
      else if (e.clientX > hit.right && index < 5) director.stepProduct(index + 1)
      else if (e.clientY >= hit.top && e.clientY <= hit.bottom) open(index)
    }
  }
  useEffect(() => () => director.hover(false), [director])
  return (
    <section className="scene collection" aria-label={L('Collection', '家具系列')}>
      <div
        className="track live"
        data-cursor="drag"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          start.current = {
            x: e.clientX,
            y: e.clientY,
            p: clamp(director.position - GALLERY, 0, 5),
            drag: false,
          }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={drag}
        onPointerUp={end}
        onPointerCancel={() => director.hover(false)}
      >
        <div
          className={'target target-' + index}
          data-cursor="view"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') director.hover(true)
          }}
          onPointerLeave={() => director.hover(false)}
        />
      </div>
      <div className="legend">
        <div key={index} className="product-legend">
          <span className="micro">{digits(index + 1)} / 06</span>
          <h2>
            <Split>{active.name}</Split> <em>{active.kind[lang]}</em>
          </h2>
        </div>
        <button className="view-object action" data-cursor="view" onClick={() => open(index)}>
          {L('View object', '檢視家具')}
          <Icon id="go" />
        </button>
      </div>
      <div className="drag-hint micro">
        <button
          aria-label={L('Previous object', '上一件家具')}
          onClick={() => director.stepProduct(index - 1)}
          disabled={index === 0}
        >
          <Icon id="prev" />
        </button>
        <span>{L('Drag', '拖曳')}</span>
        <button
          aria-label={L('Next object', '下一件家具')}
          onClick={() => director.stepProduct(index + 1)}
          disabled={index === 5}
        >
          <Icon id="next" />
        </button>
      </div>
    </section>
  )
}

interface InspectorProps {
  index: number
  lang: Language
  director: Director
  current: number
  set: (value: number) => void
  close: () => void
}
export function Inspector({ index, lang, director, current, set, close }: InspectorProps) {
  const L = select(lang)
  const item = collection[index]
  const dialog = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const diagram = useRef<SVGSVGElement>(null)
  const [measuring, toggle] = useState(false)
  useEffect(() => {
    if (!measuring) return
    director.diagram(diagram.current)
    return () => director.diagram(null)
  }, [director, measuring])
  const hands = useRef(new Map<number, number[]>())
  const extent = () => {
    const [a, b] = hands.current.values()
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
  }
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.focus({ preventScroll: true })
    const node = area.current!
    const zoom = (e: WheelEvent) => {
      e.preventDefault()
      toggle(false)
      director.zoom(Math.exp(-clamp(e.deltaY, -160, 160) * 0.0018))
    }
    node.addEventListener('wheel', zoom, { passive: false })
    return () => {
      el.close()
      node.removeEventListener('wheel', zoom)
    }
  }, [director])
  const orbit = (e: PointerEvent) => {
    const old = hands.current.get(e.pointerId)
    if (!old) return
    const d = extent()
    hands.current.set(e.pointerId, [e.clientX, e.clientY])
    if (d > 0) director.zoom(extent() / d)
    else director.rotate((e.clientX - old[0]) * 0.009, (e.clientY - old[1]) * 0.007)
  }
  const [w, d, h] = item.dimensions
  const description = L(`W ${w} × D ${d} × H ${h} cm`, `寬 ${w} × 深 ${d} × 高 ${h} 公分`)
  const subject = encodeURIComponent(`FORMÉ — ${item.name} / ${samples[current].name[lang]}`)
  return (
    <dialog
      className="inspector dark"
      ref={dialog}
      aria-label={item.name}
      data-lenis-prevent=""
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
          director.rotate(e.key === 'ArrowLeft' ? -0.15 : 0.15, 0)
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
          director.rotate(0, e.key === 'ArrowUp' ? 0.1 : -0.1)
        else if (e.key === '+' || e.key === '=') director.zoom(1.15)
        else if (e.key === '-') director.zoom(0.87)
        else return
        toggle(false)
        e.preventDefault()
      }}
    >
      <div
        tabIndex={0}
        className="orbit"
        ref={area}
        data-cursor="rotate"
        role="group"
        aria-label={L(
          'Drag or use the arrow keys to rotate. Pinch or use plus and minus to zoom.',
          '拖曳或按方向鍵旋轉，雙指或加減鍵縮放。',
        )}
        onPointerDown={(e) => {
          toggle(false)
          e.currentTarget.setPointerCapture(e.pointerId)
          hands.current.set(e.pointerId, [e.clientX, e.clientY])
        }}
        onPointerMove={orbit}
        onLostPointerCapture={(e) => hands.current.delete(e.pointerId)}
        onDoubleClick={() => director.resetView()}
      />
      {measuring && (
        <svg className="diagram" ref={diagram} aria-hidden="true">
          {item.dimensions.map((value, i) => (
            <g key={i}>
              <path />
              <text>
                {value} {L('cm', '公分')}
              </text>
            </g>
          ))}
        </svg>
      )}
      <div className="inspect-top">
        <div className="brand">
          <Mark />
        </div>
        <button onClick={close} className="exit">
          {L('Close', '關閉')}
          <Icon id="close" />
        </button>
      </div>
      <div className="inspect-copy">
        <div className="info-head">
          <span className="micro">{digits(index + 1)} / 06</span>
          <h2>{item.name}</h2>
          <em>{item.kind[lang]}</em>
        </div>
        <p className="story">{item.story[lang]}</p>
        <div className="choices">
          <p>
            <em>{L('Finish', '表面材質')}</em> <span aria-live="polite">{samples[current].name[lang]}</span>
          </p>
          <Swatches
            lang={lang}
            value={current}
            onChange={set}
            available={Object.keys(item.palette).map(Number)}
          />
        </div>
        <div className="measure">
          <button
            aria-pressed={measuring}
            onClick={() => toggle(!measuring)}
            aria-label={L('Show dimensions on object', '在家具上標示尺寸')}
          >
            <em>{L('Dimensions', '尺寸')}</em>
            <Icon id="ruler" />
          </button>
          <p>{description}</p>
        </div>
        <a href={`mailto:${address}?subject=${subject}`} className="action enquire">
          <em>{L('Enquire', '洽詢')}</em>
          <Icon id="go" />
        </a>
      </div>
      <div className="zoom" onClickCapture={() => toggle(false)}>
        <span className="micro">{L('Drag to rotate', '拖曳旋轉')}</span>
        <Circle label={L('Zoom out', '縮小')} icon="minus" action={() => director.zoom(0.8)} />
        <Circle label={L('Reset view', '重設視角')} icon="rotate" action={() => director.resetView()} />
        <Circle label={L('Zoom in', '放大')} icon="plus" action={() => director.zoom(1.25)} />
      </div>
    </dialog>
  )
}

export function MaterialPreview({ lang, show }: { lang: Language; show: () => void }) {
  return (
    <div className="try">
      <Action onClick={show}>{select(lang)('View on Sella', '套用至 Sella')}</Action>
    </div>
  )
}
