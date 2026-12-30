import { useEffect, useRef, useState } from 'react'
import { scenes } from '../content'
import { getState, goTo, sceneTop, setState, useStore } from '../lib/store'
import { setSound } from '../lib/sound'
import { languages, setLang, useLang, useT } from '../i18n'
import type { Lang } from '../i18n'

/** Height at which the bar's words sit. */
const LINE = 32
const alpha = (q: string) => Number(getComputedStyle(document.querySelector(q)!).opacity)

/** Whether the picture right behind the bar is light. The bar takes on its colour, so it never lies across a scene as a slab. */
function lightBehind() {
  const here = [...document.querySelectorAll<HTMLElement>('main > section')].filter((s) => {
    const r = s.getBoundingClientRect()
    return r.top <= LINE && r.bottom > LINE
  })
  // The last scene opens on top of the one before it, so it is asked first.
  for (const s of here.reverse()) {
    if (s.id === 'contact') {
      const paper = s.querySelector('.co-paper')!.getBoundingClientRect().top
      if (paper + parseFloat(getComputedStyle(s.querySelector('.co-paper')!, '::before').top) <= LINE) return true
      if (sceneTop(s) <= LINE) return alpha('.co-white') > 0.5
    } else if (s.id === 'top') return alpha('.aw-white') > 0.5
    else if (s.id === 'intro') {
      const lamp = s.querySelector<HTMLElement>('.cr-light')!
      const r = lamp.getBoundingClientRect()
      const cut = parseFloat(/inset\(([\d.]+)%/.exec(getComputedStyle(lamp).clipPath)?.[1] ?? '0') / 100
      return r.top + r.height * cut <= LINE && r.bottom > LINE
    } else if (s.id === 'story') {
      const strip = s.querySelector('.strip-b')!.getBoundingClientRect()
      return !strip.height || strip.top > LINE
    } else return false
  }
  return false
}

/** Where the playhead is: index of the running scene, and how far through it we are. */
function usePlayhead(onProgress: (i: number, p: number) => void) {
  const [active, setActive] = useState(-1)
  const [light, setLight] = useState(false)
  const cb = useRef(onProgress)
  useEffect(() => {
    cb.current = onProgress
  })
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      let idx = -1
      let p = 0
      scenes.forEach((s, i) => {
        const el = document.getElementById(s.id)
        const top = el ? sceneTop(el) : Infinity
        if (el && top <= innerHeight * 0.4) {
          idx = i
          p = Math.min(1, Math.max(0, (innerHeight * 0.4 - top) / Math.max(1, el.getBoundingClientRect().bottom - top - innerHeight * 0.6)))
        }
      })
      setActive(idx)
      setLight(lightBehind())
      cb.current(idx, p)
    }
    // Scenes glide on for a moment after the scroll has stopped, so it looks once more when they have settled.
    let late = 0
    const on = () => {
      raf ||= requestAnimationFrame(read)
      clearTimeout(late)
      late = window.setTimeout(read, 600)
    }
    read()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(late)
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
    }
  }, [])
  return { active, light }
}

const langs = Object.keys(languages) as Lang[]

function LangSwitch() {
  const lang = useLang()
  const { nav } = useT()
  return (
    <div className="langs" role="group" aria-label={nav.language}>
      {langs.map((l) => (
        <button key={l} lang={l} aria-pressed={l === lang} aria-label={languages[l].name} onClick={() => setLang(l)}>
          {languages[l].label}
        </button>
      ))}
    </div>
  )
}

export default function Nav() {
  const t = useT()
  const phase = useStore((s) => s.phase)
  const sound = useStore((s) => s.sound)
  const viewfinder = useStore((s) => s.viewfinder)
  const [menu, setMenu] = useState(false)
  const [tucked, setTucked] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const heads = useRef<HTMLElement>(null)

  const { active, light } = usePlayhead((i, p) => {
    heads.current?.querySelectorAll<HTMLElement>('i').forEach((el, k) => {
      el.style.transform = `scaleX(${k < i ? 0 : k === i ? p : 0})`
    })
  })

  useEffect(() => {
    if (menu) dialog.current?.showModal()
    else dialog.current?.close()
  }, [menu])

  // The bar gets out of the way while you read on, and returns when you look back or reach for it.
  useEffect(() => {
    let last = scrollY
    const on = () => {
      if (Math.abs(scrollY - last) < 8) return
      setTucked(scrollY > last && scrollY > 200)
      last = scrollY
    }
    const reach = (e: PointerEvent) => e.pointerType === 'mouse' && e.clientY < 72 && setTucked(false)
    addEventListener('scroll', on, { passive: true })
    addEventListener('pointermove', reach, { passive: true })
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('pointermove', reach)
    }
  }, [])

  // V picks the viewfinder up and puts it down.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey && !e.altKey) setState({ viewfinder: !getState().viewfinder })
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])

  const toggleSound = () => {
    setSound(!sound)
    setState({ sound: !sound })
  }
  const toggleVf = () => setState({ viewfinder: !viewfinder })
  const go = (id: string, land: number) => {
    setMenu(false)
    requestAnimationFrame(() => goTo(id, land))
  }

  const toggles = (
    <>
      <button className="toggle" aria-pressed={sound} onClick={toggleSound}>
        <span className="ico ico-sound" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="toggle-name">{t.nav.sound}</span>
      </button>
      <button className="toggle" aria-pressed={viewfinder} onClick={toggleVf} aria-keyshortcuts="v">
        <span className="ico ico-finder" aria-hidden="true" />
        <span className="toggle-name">{t.nav.viewfinder}</span>
      </button>
    </>
  )

  return (
    <>
      <header className={`nav ${phase === 'title' ? 'is-in' : ''} ${light ? 'is-light' : active < 0 ? 'is-first' : ''} ${tucked ? 'is-tucked' : ''}`} inert={phase !== 'title'}>
        <a className="nav-logo" href="#top" onClick={(e) => (e.preventDefault(), scrollTo({ top: 0, behavior: 'smooth' }))}>
          {t.name.short}
        </a>
        <nav aria-label={t.nav.label} ref={heads}>
          {scenes.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} aria-current={i === active ? 'true' : undefined} onClick={(e) => (e.preventDefault(), go(s.id, s.land))}>
              {t.nav.scenes[s.id]}
              <i />
            </a>
          ))}
        </nav>
        <div className="nav-tools">
          {toggles}
          <LangSwitch />
        </div>
        <div className="nav-small">
          <LangSwitch />
          <button className="nav-menu" onClick={() => setMenu(true)}>
            {t.nav.menu}
          </button>
        </div>
      </header>

      <dialog className="menu" ref={dialog} onClose={() => setMenu(false)} aria-label={t.nav.label}>
        <button className="menu-close" onClick={() => setMenu(false)}>
          {t.nav.close}
        </button>
        <ol>
          {scenes.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} aria-current={i === active ? 'true' : undefined} onClick={(e) => (e.preventDefault(), go(s.id, s.land))}>
                <span>{s.no}</span>
                {t.nav.scenes[s.id]}
              </a>
            </li>
          ))}
        </ol>
        <div className="menu-tools">
          {toggles}
          <button className="menu-privacy" onClick={() => (setMenu(false), setState({ privacy: true }))}>
            {t.privacy.title}
          </button>
        </div>
      </dialog>
    </>
  )
}
