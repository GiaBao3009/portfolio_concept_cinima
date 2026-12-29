import { useEffect, useRef, useState } from 'react'
import { scenes } from '../content'
import { getState, goTo, sceneTop, setState, useStore } from '../lib/store'
import { setSound } from '../lib/sound'
import { languages, setLang, useLang, useT } from '../i18n'
import type { Lang } from '../i18n'

/** Where the playhead is: index of the running scene, and how far through it we are. */
function usePlayhead(onProgress: (i: number, p: number) => void) {
  const [active, setActive] = useState(-1)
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
      cb.current(idx, p)
    }
    const on = () => (raf ||= requestAnimationFrame(read))
    read()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
    }
  }, [])
  return active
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
  const heads = useRef<HTMLDivElement>(null)

  const active = usePlayhead((i, p) => {
    heads.current?.querySelectorAll<HTMLElement>('i').forEach((el, k) => {
      el.style.transform = `scaleX(${k < i ? 0 : k === i ? p : 0})`
    })
  })

  useEffect(() => {
    if (menu) dialog.current?.showModal()
    else dialog.current?.close()
  }, [menu])

  // On small screens the bar gets out of the way while you read on, and returns when you look back.
  useEffect(() => {
    let last = scrollY
    const on = () => {
      if (Math.abs(scrollY - last) < 8) return
      setTucked(scrollY > last && scrollY > 200)
      last = scrollY
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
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
        <span className="toggle-track" aria-hidden="true" />
        {t.nav.sound}
      </button>
      <button className="toggle" aria-pressed={viewfinder} onClick={toggleVf} aria-keyshortcuts="v">
        <span className="toggle-track" aria-hidden="true" />
        {t.nav.viewfinder}
      </button>
    </>
  )

  return (
    <>
      <header className={`nav ${phase === 'title' ? 'is-in' : ''} ${active >= 0 ? 'is-matte' : ''} ${tucked ? 'is-tucked' : ''}`} inert={phase !== 'title'}>
        <a className="nav-logo" href="#top" onClick={(e) => (e.preventDefault(), scrollTo({ top: 0, behavior: 'smooth' }))}>
          {t.name.short}
        </a>
        <nav aria-label={t.nav.label}>
          {scenes.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} aria-current={i === active ? 'true' : undefined} onClick={(e) => (e.preventDefault(), go(s.id, s.land))}>
              <span>{s.no}</span> {t.nav.scenes[s.id]}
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

      {/* Same grid, unblended, so the red playhead stays red over light scenes. */}
      <div className={`nav nav-heads ${phase === 'title' ? 'is-in' : ''}`} ref={heads} aria-hidden="true">
        <span className="nav-logo">{t.name.short}</span>
        <nav>
          {scenes.map((s) => (
            <b key={s.id}>
              <span>{s.no}</span> {t.nav.scenes[s.id]}
              <i />
            </b>
          ))}
        </nav>
        <div className="nav-tools">
          <span className="toggle"><span className="toggle-track" />{t.nav.sound}</span>
          <span className="toggle"><span className="toggle-track" />{t.nav.viewfinder}</span>
          <span className="langs">
            {langs.map((l) => (
              <span key={l}>{languages[l].label}</span>
            ))}
          </span>
        </div>
      </div>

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
        </div>
      </dialog>
    </>
  )
}
