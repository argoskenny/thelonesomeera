import { useLayoutEffect, useRef, useState } from 'react'
import { chapters, type Language } from '../catalogue'
import { digits } from '../score'
import { Action, Header, Icon, select } from './Primitives'

const images = [
  'images/atrium',
  'images/atelier',
  'images/walnut',
  'images/boucle',
  'prints/room-gold',
  'prints/room-night',
]
type IndexProps = {
  lang: Language
  about: boolean
  chapter: number
  go: (index: number) => void
  close: () => void
  language: (lang: Language) => void
}

export function Index({ lang, about, chapter, go, close, language }: IndexProps) {
  const L = select(lang)
  const ref = useRef<HTMLDialogElement>(null)
  const [atelier, showAtelier] = useState(about)
  const [highlight, setHighlight] = useState(chapter)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const page = (detail: boolean) => {
    showAtelier(detail)
    if (ref.current) ref.current.scrollTop = 0
  }
  const dismiss = () => {
    const dialog = ref.current
    if (!dialog || matchMedia('(prefers-reduced-motion:reduce)').matches) return close()
    if (dialog.inert) return
    dialog.inert = true
    const fold = dialog.animate(
      [{ clipPath: getComputedStyle(dialog).clipPath }, { clipPath: 'inset(0 0 100%)' }],
      { duration: 440, easing: 'cubic-bezier(.65,.02,.27,.96)', fill: 'forwards' },
    )
    fold.onfinish = close
  }
  const active = atelier ? 1 : highlight
  return (
    <dialog
      ref={ref}
      data-lenis-prevent=""
      className={'index ' + (atelier ? 'about' : 'chapters')}
      aria-label={atelier ? L('About FORMÉ', '關於 FORMÉ') : L('Exhibition guide', '展覽選單')}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
    >
      <Header lang={lang} menu home={() => go(0)} go={go} toggle={dismiss} language={language} />
      <div className="plates">
        {images.map((name, n) => (
          <img
            alt={
              atelier && n === 1
                ? L('Oiling Sella’s walnut back in the workshop', '為 Sella 的胡桃木椅背上油')
                : ''
            }
            key={name}
            className={active === n ? 'active' : ''}
            src={`${import.meta.env.BASE_URL}${name}.webp`}
          />
        ))}
      </div>
      {atelier ? (
        <article className="studio-copy">
          <button className="micro" onClick={() => page(false)}>
            <Icon id="prev" />
            {L('Index', '章節目錄')}
          </button>
          <h2>
            {L('By hand,', '手心的弧度，')}
            <br />
            <em>{L('by the lake.', '湖畔的光。')}</em>
          </h2>
          <div className="workshop">
            <p>
              {L(
                'Our workshop faces Lake Como. Every afternoon a strip of light crosses the bench, catching ridges the eye missed in the morning.',
                '工作室面向義大利科莫湖。每到午後，一道光斜斜劃過工作檯，照出早晨沒看見的細微起伏。',
              )}
            </p>
            <p>
              {L(
                'We shaped the first Sella in that light. A thumb follows the walnut from arm to back. Wherever it catches, we take another shaving.',
                '第一張 Sella 就在這道光裡成形。拇指從扶手沿著胡桃木滑向椅背，在哪裡停了一下，我們就在那裡再刨去薄薄一層。',
              )}
            </p>
          </div>
          <Action onClick={() => go(1)}>{L('Inside Sella', '看見 Sella 的構造')}</Action>
        </article>
      ) : (
        <div className="directory" key={lang}>
          {chapters.map((chapterName, i) => (
            <button
              key={i}
              aria-current={chapter === i ? 'step' : undefined}
              style={{ animationDelay: i * 48 + 'ms' }}
              onClick={() => go(i)}
              onFocus={() => setHighlight(i)}
              onPointerEnter={() => setHighlight(i)}
            >
              <span className="micro">{digits(i + 1)}</span>
              <span>{chapterName[lang]}</span>
              <Icon id="go" />
            </button>
          ))}
        </div>
      )}
      <div className="colophon">
        {!atelier && (
          <button className="action" onClick={() => page(true)}>
            {L('About FORMÉ', '關於 FORMÉ')}
            <Icon id="go" />
          </button>
        )}
        <a
          href="https://thelonesomeera.com/"
          aria-label={L('The Lonesome Era homepage', '回 The Lonesome Era 首頁')}
        >
          The Lonesome Era <Icon id="go" />
        </a>
      </div>
    </dialog>
  )
}
