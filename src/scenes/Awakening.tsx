import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Leader from '../components/Leader'
import Scratches from '../components/Scratches'
import { isCalm, setState, useStore } from '../lib/store'
import { blip } from '../lib/sound'
import { useT } from '../i18n'

gsap.registerPlugin(ScrollTrigger)

const DARK = 1900
const COUNT = 640
const STRIKE = 900

export default function Awakening() {
  const phase = useStore((s) => s.phase)
  const t = useT()
  const [n, setN] = useState(5)
  const root = useRef<HTMLElement>(null)

  // dark -> 5..1 -> projector strike -> title card
  useEffect(() => {
    if (isCalm() || scrollY > innerHeight * 0.5) {
      setState({ phase: 'title' })
      return
    }
    setState({ phase: 'dark' })
    const timers: number[] = []
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms))
    at(DARK, () => setState({ phase: 'count' }))
    for (let i = 0; i < 5; i++) at(DARK + i * COUNT, () => (setN(5 - i), blip(i === 4 ? 1400 : 900)))
    at(DARK + 5 * COUNT, () => setState({ phase: 'strike' }))
    at(DARK + 5 * COUNT + STRIKE, () => setState({ phase: 'title' }))
    const skip = () => {
      timers.forEach(clearTimeout)
      setState({ phase: 'title' })
    }
    const key = (e: KeyboardEvent) => ['Escape', ' ', 'ArrowDown', 'PageDown'].includes(e.key) && skip()
    // Reaching for the scroll is reaching for the skip button.
    addEventListener('wheel', skip, { passive: true, once: true })
    addEventListener('touchmove', skip, { passive: true, once: true })
    addEventListener('keydown', key)
    // However the page came to be moved (a reload that puts it back where it was, a dragged scroll bar), the countdown has no audience any more.
    const moved = () => scrollY > 24 && skip()
    addEventListener('scroll', moved, { passive: true })
    addEventListener('skip-intro', skip)
    return () => {
      timers.forEach(clearTimeout)
      removeEventListener('wheel', skip)
      removeEventListener('touchmove', skip)
      removeEventListener('keydown', key)
      removeEventListener('scroll', moved)
      removeEventListener('skip-intro', skip)
    }
  }, [])

  // Scroll: walk down the aisle and through the screen until the lamp whites everything out.
  useEffect(() => {
    if (isCalm()) return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.4 }, defaults: { ease: 'none' } })
        .to('.aw-enter', { autoAlpha: 0, duration: 0.12 }, 0)
        .to('.aw-room', { scale: 3.4, duration: 1, ease: 'power2.in' }, 0)
        .to('.aw-by', { y: -40, autoAlpha: 0, duration: 0.45 }, 0.1)
        .to('.aw-title', { letterSpacing: '0.04em', duration: 0.8 }, 0)
        .fromTo('.aw-leak', { xPercent: -60, opacity: 0 }, { xPercent: 40, opacity: 0.9, duration: 0.6 }, 0.25)
        .to('.aw-white', { opacity: 1, duration: 0.42, ease: 'power1.in' }, 0.56)
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section className={`awakening is-${phase}`} id="top" ref={root}>
      <div className="aw-stage">
        <div className="aw-room">
          <div className="aw-beam" />
          <div className="aw-screen">
            <Scratches amount={0.9} />
            <h1>
              <span className="aw-by">{t.opening.by}</span>
              <span className="aw-title">
                <span>
                  {t.name.first} {t.name.middle}
                </span>
                <em>{t.name.given}</em>
              </span>
            </h1>
          </div>
        </div>
        <div className="aw-leak" />
        <div className="aw-white" />

        {phase === 'dark' && (
          <div className="aw-dark">
            <i className="aw-lamp" />
            {t.opening.slates.map((s, k) => (
              <p key={k}>{s}</p>
            ))}
          </div>
        )}
        {phase === 'count' && <Leader n={n} label={t.opening.countdown} />}
        {phase === 'strike' && <div className="aw-strike" />}

        <div className="aw-enter">
          <p>{t.opening.enter}</p>
        </div>
        {phase !== 'title' && (
          <button className="aw-skip" onClick={() => dispatchEvent(new Event('skip-intro'))}>
            {t.opening.skip}
          </button>
        )}
      </div>
    </section>
  )
}
