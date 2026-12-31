import { useEffect, useRef, useState, type ReactNode } from 'react'
import { digits } from '../score'
import { letters, viewBox } from '../wordmark'
import { type Language, samples } from '../catalogue'

export function Mark({ title = 'FORMÉ' }: { title?: string }) {
  return (
    <svg className="mark" viewBox={viewBox} role="img" aria-label={title}>
      {letters.map((d, i) => (
        <path key={i} fillRule="evenodd" fill="currentColor" d={d} />
      ))}
    </svg>
  )
}
type IconName =
  | 'next'
  | 'prev'
  | 'up'
  | 'down'
  | 'go'
  | 'plus'
  | 'minus'
  | 'close'
  | 'menu'
  | 'select'
  | 'rotate'
  | 'ruler'
const paths = {
  next: 'M2 12H22M14 4L22 12L14 20',
  prev: 'M22 12H2M10 4L2 12L10 20',
  up: 'M12 23V2M3.5 10.5L12 2L20.5 10.5',
  down: 'M12 1V22M3.5 13.5L12 22L20.5 13.5',
  go: 'M4 20L20 4M5 4H20V19',
  plus: 'M2 12H22M12 2V22',
  minus: 'M2 12H22',
  close: 'M3 3L21 21M21 3L3 21',
  menu: 'M1 9H23M1 15H23',
  select: 'M3 8L12 17L21 8',
  rotate: 'M2 8C-1 19 25 19 22 8M17 6L22 8L21 13',
  ruler: 'M2 7V17H22V7ZM6 7V11M10 7V13M14 7V11M18 7V13',
}
export function Icon({ id }: { id: IconName }) {
  return (
    <svg aria-hidden="true" className={'icon ' + id} viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d={paths[id]} />
    </svg>
  )
}
export function Circle({
  label,
  icon,
  action,
  disabled = false,
}: {
  label: string
  icon: IconName
  action: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="circle"
      data-magnet=""
      onClick={action}
      aria-label={label}
    >
      <Icon id={icon} />
    </button>
  )
}
export const select = (lang: Language) => (en: string, zh: string) => (lang === 'en' ? en : zh)
export function Header({
  lang,
  menu,
  home,
  go,
  toggle,
  about,
  language,
}: {
  lang: Language
  menu: boolean
  home: () => void
  go: (i: number) => void
  toggle: () => void
  about?: () => void
  language: (l: Language) => void
}) {
  const L = select(lang)
  const [show, setShow] = useState(false)
  const picker = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!show) return
    const dismiss = (e: Event) => {
      if (!picker.current?.contains(e.target as Node)) setShow(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShow(false)
    }
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', escape)
    }
  }, [show])
  return (
    <header>
      <button className="brand" aria-label={L('FORMÉ home', 'FORMÉ 首頁')} onClick={home}>
        <Mark />
      </button>
      {!menu && (
        <nav aria-label={L('Main navigation', '主選單')}>
          <button onClick={() => go(3)}>{L('Collection', '家具系列')}</button>
          <button onClick={about}>{L('About', '關於')}</button>
          <button onClick={() => go(5)}>{L('Contact', '聯絡')}</button>
        </nav>
      )}
      <div className="utilities">
        <div
          ref={picker}
          className="language"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setShow(false)
          }}
        >
          <button
            aria-expanded={show}
            onClick={() => setShow(!show)}
            aria-label={L('Language, English', '語言，繁體中文')}
          >
            {L('EN', '繁中')} <Icon id="select" />
          </button>
          {show && (
            <div className="locales">
              {(['en', 'zh'] as const).map((l) => (
                <button
                  key={l}
                  lang={l === 'en' ? 'en' : 'zh-Hant'}
                  aria-pressed={l === lang}
                  onClick={() => {
                    language(l)
                    setShow(false)
                    picker.current?.querySelector('button')?.focus()
                  }}
                >
                  {l === 'en' ? 'English' : '繁體中文'}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="divider" />
        <button className="menu-toggle" aria-expanded={menu} onClick={toggle}>
          {menu ? L('Close', '關閉') : L('Menu', '選單')}
          <Icon id={menu ? 'close' : 'menu'} />
        </button>
      </div>
    </header>
  )
}

export function Progress({
  chapter,
  lang,
  go,
}: {
  chapter: number
  lang: Language
  go: (i: number) => void
}) {
  const L = select(lang)
  return (
    <aside className="progress" aria-label={L('Chapter navigation', '章節導覽')}>
      <span className="count" aria-live="polite">
        {digits(chapter + 1)}
        <i>
          <b />
        </i>
        06
      </span>
      <Circle
        icon="prev"
        action={() => go(chapter === 0 ? 5 : chapter - 1)}
        label={L('Previous chapter', '上一章')}
      />
      <Circle
        icon={chapter === 5 ? 'up' : 'next'}
        action={() => go((chapter + 1) % 6)}
        label={chapter === 5 ? L('Back to top', '回到開頭') : L('Next chapter', '下一章')}
      />
    </aside>
  )
}

export function Swatches({
  value,
  onChange,
  lang,
  available,
}: {
  value: number
  onChange: (n: number) => void
  lang: Language
  available?: number[]
}) {
  return (
    <div className="samples" role="group" aria-label={select(lang)('Finish', '材質')}>
      {samples.map(
        ({ name, id }, i) =>
          (!available || available.includes(i)) && (
            <button
              className={'sample ' + id}
              key={i}
              aria-label={name[lang]}
              title={name[lang]}
              aria-pressed={value === i}
              onClick={() => onChange(i)}
            >
              <span />
            </button>
          ),
      )}
    </div>
  )
}
export function Split({ children }: { children: string }) {
  return (
    <span className="split" aria-label={children}>
      {[...children].map((c, i) => (
        <span key={i} aria-hidden="true" style={{ animationDelay: i * 24 + 'ms' }}>
          {c === ' ' ? '\u00a0' : c}
        </span>
      ))}
    </span>
  )
}
export function Action({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="action" onClick={onClick}>
      {children}
      <Icon id="go" />
    </button>
  )
}
