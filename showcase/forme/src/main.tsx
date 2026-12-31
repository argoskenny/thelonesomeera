import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Director, View } from './director'
import {
  collection,
  construction,
  initialLanguage,
  joinery,
  saveLanguage,
  type Language,
  samples,
} from './catalogue'
import { Header, Icon, Mark, Progress, select, Swatches } from './ui/Primitives'
import { Collection, Inspector, MaterialPreview } from './ui/Collection'
import { Room, Finale } from './ui/Home'
import { Index } from './ui/Index'
import { Pointer } from './ui/Pointer'
import 'lenis/dist/lenis.css'
import './fonts/type.css'
import './style.css'
import './ui/collection.css'
import './ui/home.css'
import './ui/index.css'

const PrintEdition = lazy(() => import('./ui/PrintEdition'))

function App() {
  const [lang, setLang] = useState(initialLanguage)
  const [view, setView] = useState<View>({ chapter: 0, index: 0, period: 0 })
  const [ratio, progress] = useState(0)
  const [failure, fail] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const control = useRef<Director>()
  const [finishes, choose] = useState(() => collection.map((p) => p.initial))
  const [product, inspect] = useState<number | null>(null)
  const choice = finishes[0]
  const [menu, setMenu] = useState<'menu' | 'about' | null>(null)
  const L = select(lang)
  const { chapter } = view
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'
    document.title = L('FORMÉ — Objects That Shape Silence.', 'FORMÉ｜形塑寧靜的家具')
  }, [lang])
  useEffect(() => {
    const target = canvas.current
    if (failure || !target) return
    let active = true
    const onLoss = (event: Event) => {
      event.preventDefault()
      if (active) fail(true)
    }
    target.addEventListener('webglcontextlost', onLoss)
    async function start(el: HTMLCanvasElement) {
      // Request the same context attributes as the studio. The driver-free
      // catalogue never needs to fetch the Three.js bundle.
      if (!el.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' })) {
        fail(true)
        return
      }
      const { Director } = await import('./director')
      if (!active) return
      const d = (control.current = new Director(el, setView))
      await d.start(progress)
    }
    start(target).catch((error) => {
      if (!active) return
      console.warn('FORMÉ • 3D unavailable', error)
      fail(true)
    })
    return () => {
      active = false
      target.removeEventListener('webglcontextlost', onLoss)
      control.current?.dispose()
      control.current = undefined
    }
  }, [failure])
  const showMenu = (value: typeof menu) => {
    setMenu(value)
    control.current?.pause(value !== null)
  }
  const go = (n: number) => {
    if (menu) showMenu(null)
    control.current?.go(n)
  }
  const language = (newLang: Language) => {
    saveLanguage(newLang)
    setLang(newLang)
  }
  const material = (n: number) => {
    const id = product ?? 0
    choose((previous) => previous.map((v, i) => (i === id ? n : v)))
    control.current?.setMaterial(n, id)
  }
  const open = (i: number) => {
    control.current?.inspect(i)
    inspect(i)
  }
  const close = () => {
    control.current?.close()
    inspect(null)
  }
  if (failure)
    return (
      <Suspense
        fallback={
          <div className="loader">
            <Mark />
          </div>
        }
      >
        <PrintEdition
          lang={lang}
          language={language}
          chapter={chapter}
          index={product ?? view.index}
          finish={choice}
          period={view.period}
        />
      </Suspense>
    )
  return (
    <>
      <div id="journey" aria-hidden="true" />
      <main
        className={'stage ' + ((chapter === 1 || chapter === 3) && !menu ? 'dark' : '')}
        data-chapter={chapter + 1}
        data-ready={ratio === 1}
        data-inspecting={product !== null}
      >
        <canvas ref={canvas} aria-label={L('FORMÉ furniture exhibition in 3D', 'FORMÉ 家具立體展覽')} />
        <Header
          lang={lang}
          menu={false}
          home={() => go(0)}
          go={go}
          language={language}
          toggle={() => showMenu('menu')}
          about={() => showMenu('about')}
        />
        <section className="scene opening" aria-hidden={chapter !== 0}>
          <h1>
            <span className="sr-only">FORMÉ — </span>Objects That
            <br />
            Shape <em>Silence.</em>
          </h1>
          <button
            className="enter"
            tabIndex={-1}
            data-cursor="explore"
            onClick={() => go(1)}
            aria-label={L('Explore Sella', '探索 Sella')}
          />
          <button className="explore micro live" onClick={() => go(1)} tabIndex={chapter === 0 ? 0 : -1}>
            <span>
              {L('Scroll', '滑動')}
              <span className="desktop">{L(' to explore', '探索')}</span>
            </span>
            <Icon id="down" />
          </button>
        </section>
        <section className="scene anatomy" aria-hidden={chapter !== 1}>
          <div className="joinery">
            <h2>
              {L('The anatomy ', '一張單椅')}
              <br />
              {L('of ', '的構造 ')}
              <em>Sella.</em>
            </h2>
            <p>{construction[lang]}</p>
          </div>
          {joinery(choice).map((part, i) => (
            <div key={i} className="pin">
              <i />
              <em>{part[lang]}</em>
            </div>
          ))}
        </section>
        <section className="scene materials" aria-hidden={chapter !== 2}>
          <div className="material-copy" key={choice}>
            <h2>{samples[choice].name[lang]}</h2>
            <p>{samples[choice].note[lang]}</p>
          </div>
          {chapter === 2 && <Swatches value={choice} onChange={material} lang={lang} />}
          {chapter === 2 && <MaterialPreview lang={lang} show={() => open(0)} />}
        </section>
        {chapter === 3 && control.current && (
          <Collection lang={lang} director={control.current} index={view.index} open={open} />
        )}
        {chapter === 4 && control.current && (
          <Room lang={lang} director={control.current} period={view.period} open={open} />
        )}
        {chapter === 5 && <Finale lang={lang} go={go} />}
        <Progress chapter={chapter} lang={lang} go={go} />
      </main>
      {menu && (
        <Index
          about={menu === 'about'}
          lang={lang}
          language={language}
          chapter={chapter}
          go={go}
          close={() => showMenu(null)}
        />
      )}
      <Pointer lang={lang} />
      {product !== null && control.current && (
        <Inspector
          index={product}
          lang={lang}
          director={control.current}
          current={finishes[product]}
          set={material}
          close={close}
        />
      )}
      <div className={'loader ' + (ratio === 1 ? 'loaded' : '')} role="status" aria-live="polite">
        <Mark />
        <div>
          <i style={{ transform: `scaleX(${ratio})` }} />
        </div>
        <span className="micro">{Math.round(ratio * 100)}%</span>
      </div>
    </>
  )
}

createRoot(document.getElementById('exhibition')!).render(<App />)
