import { useRef } from 'react'
import type { Director } from '../director'
import { address, collection, furnished, hours, type Language } from '../catalogue'
import { clamp, HOME, timeOfDay } from '../score'
import { Action, Icon, Mark, select } from './Primitives'

type RoomProps = { director: Director; lang: Language; period: number; open: (i: number) => void }
export function Room({ director, lang, period, open }: RoomProps) {
  const L = select(lang)
  const current = clamp(director.position - HOME, 0, 3)
  const gesture = useRef({ start: 0, moved: false })
  return (
    <section className="scene room" aria-label={L('A living space', '居所')}>
      {furnished.map((index) => {
        const p = collection[index]
        return (
          <button
            key={index}
            className={'spot spot-' + index}
            data-cursor="view"
            aria-label={L('View ', '檢視 ') + p.name + ' ' + p.kind[lang]}
            onClick={() => open(index)}
          >
            <span>{p.name}</span>
          </button>
        )
      })}
      <h2>
        {L('A living ', '光與')}
        <em>{L('space.', '居所')}</em>
      </h2>
      <div className="day">
        <div
          className="solar"
          data-lenis-prevent=""
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            const button = (e.target as HTMLElement).closest('button')
            button?.setPointerCapture(e.pointerId)
            gesture.current = { start: e.clientX, moved: false }
          }}
          onPointerMove={(e) => {
            const button = (e.target as HTMLElement).closest('button')
            if (
              !button?.hasPointerCapture(e.pointerId) ||
              (Math.abs(e.clientX - gesture.current.start) < 4 && !gesture.current.moved)
            )
              return
            gesture.current.moved = true
            const r = e.currentTarget.getBoundingClientRect()
            director.setPeriod(3 * clamp((e.clientX - r.left) / r.width), true)
          }}
          onClickCapture={(e) => {
            if (e.detail && gesture.current.moved) e.stopPropagation()
          }}
        >
          <input
            id="sun"
            type="range"
            min="0"
            max="3"
            step=".01"
            defaultValue={current}
            aria-label={L('Time of day', '調整時間')}
            aria-valuetext={timeOfDay(current)}
            onChange={(e) => director.setPeriod(Number(e.currentTarget.value), true)}
            onKeyDown={(e) => {
              const direction = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1 }[e.key]
              if (!direction) return
              e.preventDefault()
              director.setPeriod(clamp(period + direction, 0, 3))
            }}
          />
          {hours.map((hour, i) => (
            <button
              key={i}
              aria-label={timeOfDay(i) + ' ' + hour[lang]}
              aria-pressed={i === period}
              onClick={() => director.setPeriod(i)}
            >
              <span>{hour[lang]}</span>
            </button>
          ))}
          <i />
        </div>
        <output htmlFor="sun" id="solar-time">
          {timeOfDay(current)}
        </output>
        <em key={period}>{hours[period][lang]}</em>
      </div>
    </section>
  )
}

export function Finale({ go, lang }: { go: (index: number) => void; lang: Language }) {
  const L = select(lang)
  return (
    <section className="scene finale" aria-label={L('Contact the studio', '聯絡工作室')}>
      <div className="signature">
        <h2>
          <Mark />
          <Mark />
        </h2>
        <p>{L('Objects That Shape Silence.', '以家具，形塑寧靜。')}</p>
        <Action onClick={() => go(3)}>{L('Explore Collection', '探索家具系列')}</Action>
      </div>
      <a className="email" href={`mailto:${address}`}>
        {address}
        <Icon id="go" />
      </a>
    </section>
  )
}
