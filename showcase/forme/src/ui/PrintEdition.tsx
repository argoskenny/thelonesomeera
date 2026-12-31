import { useLayoutEffect, useRef, useState } from 'react'
import {
  address,
  chapters,
  collection,
  construction,
  hours,
  parts,
  samples,
  type Language,
} from '../catalogue'
import { digits, timeOfDay } from '../score'
import { Action, Circle, Header, Icon, Mark, select, Swatches } from './Primitives'
import { Index } from './Index'
import './print.css'

const print = (key: string) => `${import.meta.env.BASE_URL}prints/${key}.webp`
const plates = ['dawn', 'noon', 'gold', 'night']
interface PrintProps {
  lang: Language
  chapter: number
  index: number
  finish: number
  period: number
  language: (lang: Language) => void
}

// A still edition for a lost or unavailable WebGL context. These photographs
// are captures of the actual models, in the same order as the exhibition.
export default function PrintEdition({ lang, language, chapter, index, finish, period }: PrintProps) {
  const L = select(lang)
  const [menu, show] = useState<'menu' | 'about' | null>(null)
  const [choice, setChoice] = useState(finish)
  const [piece, setPiece] = useState(index)
  const [sun, setSun] = useState(period)
  const [here, mark] = useState(chapter)
  const book = useRef<HTMLElement>(null)
  const object = collection[piece]
  const sample = samples[choice]
  const [w, d, h] = object.dimensions
  const go = (i: number) => {
    show(null)
    const node = book.current?.querySelectorAll('section')[i]
    node?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
    node?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    const pages = book.current!.querySelectorAll('section')
    pages[chapter]?.scrollIntoView()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) mark([...pages].indexOf(entry.target as HTMLElement))
      },
      { rootMargin: '-31% 0px -31% 0px' },
    )
    for (const page of pages) observer.observe(page)
    return () => observer.disconnect()
  }, [chapter])
  return (
    <main ref={book} className="print-edition">
      <div className={'print-head ' + (here === 0 ? '' : 'opaque')}>
        <Header
          lang={lang}
          menu={false}
          home={() => go(0)}
          go={go}
          language={language}
          toggle={() => show('menu')}
          about={() => show('about')}
        />
      </div>
      <section tabIndex={-1} className="print-cover">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={print('portrait')} />
          <img src={print('sella')} alt={L('Sella in the afternoon sun', '午後陽光下的 Sella 單椅')} />
        </picture>
        <h1>
          <span className="sr-only">FORMÉ — </span>Objects That <br />
          Shape <em>Silence.</em>
        </h1>
        <div className="print-note">
          <span>{L('3D unavailable. Viewing the catalogue.', '3D 暫時無法使用，已切換為圖錄。')}</span>
          <button className="action" onClick={() => location.reload()}>
            {L('Retry 3D', '重試 3D')}
            <Icon id="rotate" />
          </button>
        </div>
      </section>
      <section tabIndex={-1} className="print-spread print-anatomy">
        <div>
          <span className="micro">02 / 06</span>
          <h2>
            {L('The anatomy of ', '一張單椅的構造 ')}
            <em>Sella.</em>
          </h2>
          <p>{construction[lang]}</p>
          <ol>
            {parts.map(({ [lang]: label }, i) => (
              <li key={i}>{label}</li>
            ))}
          </ol>
        </div>
        <img
          loading="lazy"
          src={print('joinery')}
          width="921"
          height="972"
          alt={L('An exploded view of the chair', '單椅分解圖')}
        />
      </section>
      <section tabIndex={-1} className="print-samples">
        <img
          loading="lazy"
          key={sample.id}
          src={`${import.meta.env.BASE_URL}images/${sample.id}.webp`}
          alt={sample.name[lang]}
        />
        <div>
          <h2 aria-live="polite">{sample.name[lang]}</h2>
          <p>{sample.note[lang]}</p>
          <Swatches lang={lang} value={choice} onChange={setChoice} />
        </div>
      </section>
      <section tabIndex={-1} className="print-spread print-pieces dark">
        <img
          loading="lazy"
          key={piece}
          src={print('piece-' + object.name.toLowerCase())}
          width="1510"
          height="947"
          alt={object.name}
        />
        <div>
          <span className="micro">
            {chapters[3][lang]}　{digits(piece + 1)} / 06
          </span>
          <h2 aria-live="polite">{object.name}</h2>
          <em>{object.kind[lang]}</em>
          <p>{object.story[lang]}</p>
          <p>{L(`W ${w} × D ${d} × H ${h} cm`, `寬 ${w} × 深 ${d} × 高 ${h} 公分`)}</p>
          <div className="print-controls">
            <Circle
              label={L('Previous object', '上一件家具')}
              icon="prev"
              action={() => setPiece((piece + 5) % 6)}
            />
            <Circle
              label={L('Next object', '下一件家具')}
              icon="next"
              action={() => setPiece((piece + 1) % 6)}
            />
            <a
              href={`mailto:${address}?subject=${encodeURIComponent('FORMÉ — ' + object.name)}`}
              className="action"
            >
              {L('Enquire', '洽詢')}
              <Icon id="go" />
            </a>
          </div>
        </div>
      </section>
      <section tabIndex={-1} className="print-room">
        <img
          loading="lazy"
          key={sun}
          src={print('room-' + plates[sun])}
          width="1366"
          height="768"
          alt={chapters[4][lang] + ' — ' + hours[sun][lang]}
        />
        <div>
          {hours.map((hour, i) => (
            <button key={i} aria-pressed={i === sun} onClick={() => setSun(i)}>
              {timeOfDay(i)} <em>{hour[lang]}</em>
            </button>
          ))}
        </div>
      </section>
      <section tabIndex={-1} className="print-end">
        <img
          loading="lazy"
          src={print('house')}
          alt={L('An architectural model of the lakeside house', '湖畔住宅的建築模型')}
          width="1380"
          height="776"
        />
        <h2>
          <Mark />
        </h2>
        <p>{L('Objects That Shape Silence.', '以家具，形塑寧靜。')}</p>
        <Action onClick={() => go(3)}>{L('Explore Collection', '探索家具系列')}</Action>
        <a href={`mailto:${address}`}>
          {address} <Icon id="go" />
        </a>
      </section>
      {menu && (
        <Index
          about={menu === 'about'}
          lang={lang}
          chapter={here}
          language={language}
          go={go}
          close={() => show(null)}
        />
      )}
    </main>
  )
}
