import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { features, supporting } from '../content'
import type { CSSProperties, MouseEvent } from 'react'
import type { ProjectId } from '../content'
import CutTitle from '../components/CutTitle'
import Dust from '../components/Dust'
import Gate from '../components/Gate'
import CueBar, { cueAt } from '../components/CueBar'
import Scratches from '../components/Scratches'
import { useT } from '../i18n'
import type { Spark } from '../lib/burn'
import { splice } from '../lib/motion'
import { reelSrc } from '../lib/net'
import { isCalm, lead, useLayout } from '../lib/store'
import { blip } from '../lib/sound'
import { REELS } from '../reels'

/** Scroll lengths in vh: how long one reel runs, how much of that the film spends moving, and the pull back from full screen. */
const EACH = 130
const PULL = 56
const OPENING = 80
const POSTERS = features.map((f) => `/reels/${f.id}.webp`)

interface Props {
  onOpen: (id: ProjectId, spark?: Spark) => void
  /** A project is open on top of the theatre, so nothing here needs to run. */
  covered: boolean
}

export default function Works({ onOpen, covered }: Props) {
  const { works } = useT()
  return (
    <section className="works" id="works">
      <Dust />
      <CutTitle className="wo-head" lines={works.headline as [string, string]} />
      <Theatre onOpen={onOpen} covered={covered} />
      <SecondBill onOpen={onOpen} covered={covered} />
    </section>
  )
}

/** Main features: real recordings, one reel each, captioned like a film. */
function Theatre({ onOpen, covered }: Props) {
  const t = useT()
  const theatre = useRef<HTMLDivElement>(null)
  const videos = useRef<(HTMLVideoElement | null)[]>([])
  const [i, setI] = useState(0)
  const [near, setNear] = useState(false)
  const [seen, setSeen] = useState(false)
  const [playing, setPlaying] = useState(() => !isCalm())
  const [time, setTime] = useState(0)
  const prev = useRef(0)
  /** How far the film has been pulled, in frames. Below zero: still opening. */
  const pulled = useRef(-1)
  const layout = useLayout()
  const opening = layout === 'flat' ? 0 : OPENING
  const total = opening + features.length * EACH

  // The film is pulled by the scroll itself. First the picture fills the window, then it backs off into the theatre;
  // on a phone, where filling the window would only show a corner of it, the gate opens right under the headline while that is still
  // on its way out, the picture sinks to mid-screen as the stage locks, then rises into place.
  useEffect(() => {
    if (isCalm()) return
    // The phone's opening begins one screen early, as soon as the stage shows.
    const early = layout === 'pocket' ? 100 : 0
    const start = early + opening
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: theatre.current, start: early ? 'top bottom' : 'top top', end: 'bottom bottom', scrub: 0.35, invalidateOnRefresh: true },
        defaults: { ease: 'none' },
      })
      const film = theatre.current!.querySelector('.wo-film')!
      tl.to({}, { duration: early + total }, 0)
      tl.eventCallback('onUpdate', () => {
        pulled.current = tl.time() < start ? -1 : Number(gsap.getProperty(film, 'yPercent')) / -105
      })
      if (opening) {
        const screen = theatre.current!.querySelector<HTMLElement>('.wo-screen')!
        // Staggered items stay as they are until their turn comes, so they are put away first.
        gsap.set('.cuebar, .wo-caption, .wo-index', { y: 90, opacity: 0 })
        const middle = () => innerHeight / 2 - screen.offsetTop - screen.offsetHeight / 2
        const big = 1.5
        const underTitle = () => (screen.offsetHeight * (big - 1)) / 2 - screen.offsetTop
        if (early)
          tl.fromTo(screen, { clipPath: 'inset(48% 22% 48% 22%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: early * 0.5, ease: 'power2.inOut' }, early * 0.12)
            .fromTo(screen, { y: underTitle, scale: big }, { y: middle, duration: early, ease: 'power2.in' }, 0)
            .to(screen, { y: 0, scale: 1, duration: opening * 0.65, ease: 'power2.inOut' }, early)
        else
          tl.fromTo(
            screen,
            { scale: () => Math.max(innerWidth / screen.offsetWidth, innerHeight / screen.offsetHeight) * 1.01, y: middle },
            { scale: 1, y: 0, duration: opening, ease: 'power2.inOut' },
            0,
          )
        tl.fromTo('.cuebar, .wo-caption, .wo-index', { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: opening * 0.4, stagger: opening * 0.06, ease: 'power2.out' }, early + opening * (early ? 0.38 : 0.48))
      }
      for (let k = 1; k < features.length; k++) tl.to(film, { yPercent: -105 * k, duration: PULL, ease: 'power2.inOut' }, start + k * EACH - PULL / 2)
    }, theatre)
    return () => ctx.revert()
  }, [layout, opening, total])

  // The caption changes as the frame line crosses the middle of the gate.
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const r = theatre.current!.getBoundingClientRect()
      if (r.top < innerHeight * 2) setNear(true)
      setSeen(r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3)
      const at = (-r.top / (r.height - innerHeight)) * total - opening
      const next = Math.min(features.length - 1, Math.max(0, Math.floor(at / EACH)))
      if (next !== prev.current) {
        prev.current = next
        setI(next)
        setTime(videos.current[next]?.currentTime ?? 0)
        blip(140, 0.12, 0.3)
      }
    }
    const on = () => (raf ||= requestAnimationFrame(read))
    read()
    addEventListener('scroll', on, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', on)
    }
  }, [opening, total])

  // Only the reel on screen runs.
  useEffect(() => {
    videos.current.forEach((v, k) => {
      if (!v) return
      if (k === i && near && seen && playing && !covered) v.play().catch(() => {})
      else v.pause()
    })
  }, [i, near, seen, playing, covered])

  const jump = (k: number) => {
    const el = theatre.current!
    const top = el.getBoundingClientRect().top + scrollY
    scrollTo({ top: top + (el.offsetHeight - innerHeight) * ((opening + (k + 0.5) * EACH) / total), behavior: isCalm() ? 'auto' : 'smooth' })
  }

  // Opening a film sets fire to the frame, where it was touched or in the middle.
  const open = (e?: MouseEvent) => {
    const video = videos.current[i]
    const rect = video?.parentElement?.getBoundingClientRect()
    const id = features[i].id
    if (!video || !rect || isCalm()) onOpen(id)
    else onOpen(id, { video, rect, x: e?.clientX ?? rect.left + rect.width / 2, y: e?.clientY ?? rect.top + rect.height / 2, when: performance.now() })
  }

  const f = features[i]
  const p = t.projects[f.id]
  return (
    <div className="wo-theatre" ref={theatre} style={{ height: `${total + 100}vh` }}>
      <div className="wo-stage">
        <div className="wo-spill" aria-hidden="true" />
        <div className="wo-screen" data-focus={p.name} data-action={t.works.open} onClick={open}>
          <div className="wo-film" style={isCalm() ? { transform: `translateY(${-105 * i}%)` } : undefined}>
            {features.map((q, k) => (
              <div className="wo-frame" key={q.id}>
                <video
                  ref={(v) => void (videos.current[k] = v)}
                  src={near ? reelSrc(q.id) : undefined}
                  poster={near ? `/reels/${q.id}.webp` : undefined}
                  preload={k === i ? 'auto' : 'none'}
                  muted
                  loop
                  playsInline
                  tabIndex={-1}
                  aria-label={t.projects[q.id].summary}
                  onTimeUpdate={(e) => k === prev.current && setTime(e.currentTarget.currentTime)}
                />
              </div>
            ))}
          </div>
          <Gate videos={videos} posters={POSTERS} at={pulled} active={near && seen && !covered} />
          <Scratches amount={0.35} />
          <div className="wo-flash" key={i} />
          <p className="wo-sub" key={`${f.id}${cueAt(f.cues, time)}`}>
            <span>{p.cues[cueAt(f.cues, time)]}</span>
          </p>
        </div>
        <CueBar
          cues={f.cues}
          length={f.length}
          time={time}
          captions={p.cues}
          onSeek={(s) => {
            const v = videos.current[i]
            if (v) v.currentTime = s
            setTime(s)
          }}
        />

        <div className="wo-caption">
          <h3 key={f.id}>
            {p.title[0]} <em>{p.title[1]}</em>
          </h3>
          <div className="wo-about">
            <p>{p.summary}</p>
            <div className="wo-actions">
              <button className="btn" onClick={() => open()}>
                {t.works.view}
              </button>
              <button className="btn btn-quiet" onClick={() => setPlaying(!playing)}>
                {playing ? t.works.pause : t.works.play}
              </button>
            </div>
          </div>
          <dl>
            <div><dt>{t.works.role}</dt><dd>{p.role}</dd></div>
            <div><dt>{t.works.stack}</dt><dd>{f.stack.join(', ')}</dd></div>
          </dl>
        </div>

        <ol className="wo-index" aria-label={t.works.projects}>
          {features.map((q, k) => (
            <li key={q.id}>
              <button aria-current={k === i} aria-label={t.projects[q.id].name} onClick={() => jump(k)}>
                <span>{k + 1}</span>
                <b>{t.projects[q.id].name}</b>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/** Second bill: company work whose screens stay private, so each one is redrawn. */
function SecondBill({ onOpen, covered }: Props) {
  const t = useT()
  const [i, setI] = useState(0)
  const [seen, setSeen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  // Pinned while the scroll walks down the bill. Pointing at a title still works at any moment.
  useEffect(() => {
    if (isCalm()) return
    const ctx = gsap.context(() => {
      const el = root.current!
      const head = el.querySelector('.su-head h3')!
      splice(head, head.children, [[-30, 5], [34, -5]])
      const run = el.querySelector<HTMLElement>('.su-run')!
      // Scroll distance over which the list is walked. After it, the door of the last scene opens on top.
      const walk = () => run.offsetHeight - 2 * lead()
      const enter = { trigger: run, start: 'top 95%', end: 'top 10%', scrub: 0.5 }
      gsap.fromTo('.su-bill > figure', { clipPath: 'inset(46% 0% 46% 0%)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'power2.out', scrollTrigger: enter })
      gsap.fromTo('.su-bill > ol > li', { x: (k) => -60 - k * 70 }, { x: 0, ease: 'power2.out', scrollTrigger: enter })
      // House lights down while the door of the last scene opens over the bill.
      gsap.fromTo('.su-bill', { opacity: 1 }, { opacity: 0.12, ease: 'none', immediateRender: false, scrollTrigger: { trigger: run, start: () => (lead() ? `top top-=${walk()}` : 'bottom 60%'), end: () => (lead() ? `+=${lead() * 0.6}` : 'bottom top'), scrub: 0.3, invalidateOnRefresh: true } })
      let at = 0
      ScrollTrigger.create({
        trigger: run,
        start: 'top top',
        end: () => (lead() ? `+=${walk()}` : 'bottom bottom'),
        invalidateOnRefresh: true,
        onUpdate: (st) => {
          if (!lead()) return
          const k = Math.min(supporting.length - 1, Math.floor(st.progress * supporting.length))
          if (k !== at) setI((at = k))
        },
      })
    }, root)
    return () => ctx.revert()
  }, [])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    io.observe(root.current!)
    return () => io.disconnect()
  }, [])
  const id = supporting[i].id
  const Reel = REELS[id]
  return (
    <div className="su" ref={root}>
      <div className="su-head">
        <h3>
          <span>{t.works.second[0]}</span> <em>{t.works.second[1]}</em>
        </h3>
        <p>{t.works.secondText}</p>
      </div>
      <div className="su-run" style={{ '--n': supporting.length } as CSSProperties}>
        <div className="su-bill">
          <ol>
            {supporting.map((s, k) => {
              const p = t.projects[s.id]
              return (
                <li key={s.id} data-focus={p.name} data-action={t.works.open}>
                  <button className={k === i ? 'is-on' : ''} onPointerEnter={(e) => e.pointerType === 'mouse' && setI(k)} onFocus={() => setI(k)} onClick={() => onOpen(s.id)}>
                    <b>{p.name}</b>
                    <span>{p.category}</span>
                    <span>{p.role}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          <figure>
            <div className="su-screen" key={id}>
              <Reel playing={seen && !covered && !isCalm()} />
            </div>
            <figcaption>{t.works.illustration}</figcaption>
          </figure>
        </div>
      </div>
    </div>
  )
}
