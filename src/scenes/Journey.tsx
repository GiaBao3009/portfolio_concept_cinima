import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { milestoneImages, rolls } from '../content'
import { useLayout } from '../lib/store'
import { useT } from '../i18n'

gsap.registerPlugin(ScrollTrigger)

const touch = matchMedia('(hover: none)').matches
const life = (n: string) => `life-${n}`
const noFace = rolls.main.filter((n) => n !== 'me')
const ROLL_A = rolls.loose.map(life)
const ROLL_C = [...rolls.loose].reverse().map(life)
const ROLL_B = [...rolls.main, ...noFace, ...noFace].map(life)

/** Black and white print, and the colour photograph it was made from. */
const print = (img: string, big: boolean) => `/frames/${img}${big ? (img.startsWith('life-') ? '-bw' : '') : '-s'}.webp`
const colour = (img: string) => `/frames/${img}.webp`

function Strip({ roll, start, className }: { roll: string[]; start: number; className: string }) {
  return (
    <div className={`strip ${className}`} aria-hidden="true">
      {roll.map((s, i) => (
        <div className="strip-frame" key={i}>
          <span>{start + i}</span>
          <div className="jframe" data-img={s} style={{ backgroundImage: `url(${print(s, false)})` }} />
        </div>
      ))}
    </div>
  )
}

export default function Journey() {
  const root = useRef<HTMLElement>(null)
  const loupe = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const layout = useLayout()
  const { journey: t } = useT()

  useEffect(() => {
    if (layout === 'flat') return
    const ctx = gsap.context(() => {
      const track = root.current!.querySelector<HTMLElement>('.jo-track')!
      const dist = () => track.offsetWidth - innerWidth
      const st = { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true }
      const tl = gsap.timeline({ scrollTrigger: st, defaults: { ease: 'none', duration: 1 } })
      tl.to(track, { x: () => -dist() }, 0)
      if (layout === 'pocket') {
        gsap.set('.strip-a, .strip-c', { xPercent: -50, yPercent: -50 })
        tl.fromTo('.strip-a', { y: -420 }, { y: 420 }, 0)
          .fromTo('.strip-c', { y: 520 }, { y: -420 }, 0)
          .fromTo('.strip-b', { x: 0 }, { x: () => innerWidth * 1.1 }, 0)
          .fromTo('.jo-hint', { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0.04)
        // Each print is dropped on the table as it comes in, then circled.
        gsap.utils.toArray<HTMLElement>('.print').forEach((p, i) => {
          const at = (n: number) => Math.min(0.97, Math.max(0, (p.offsetLeft - innerWidth * n) / dist()))
          const from = at(1)
          const to = at(0.12)
          const path = p.querySelector<SVGPathElement>('.grease path')!
          const len = path.getTotalLength()
          tl.fromTo(p.querySelector('.print-photo'), { rotation: i % 2 ? -13 : 13, y: 120, scale: 1.18 }, { rotation: 0, y: 0, scale: 1, duration: to - from, ease: 'power2.out' }, from)
            .fromTo(p.querySelector('.print-text'), { x: 130 }, { x: 0, duration: to - from, ease: 'power2.out' }, from)
            .fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.1 }, Math.min(0.9, to - 0.06))
        })
        return
      }
      tl.fromTo('.strip-a', { y: -500 }, { y: 420 }, 0)
        .fromTo('.strip-c', { y: 700 }, { y: -500 }, 0)
        .fromTo('.strip-b', { x: () => -innerWidth * 0.5 }, { x: () => innerWidth * 0.25 }, 0)
      gsap.utils.toArray<SVGPathElement>('.grease path').forEach((p, i) => {
        const len = p.getTotalLength()
        tl.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.1 }, 0.2 + i * 0.27)
      })
    }, root)
    return () => ctx.revert()
  }, [layout])

  // Fetch the colour photographs shortly before the light table comes into view.
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        for (const n of rolls.main) new Image().src = colour(life(n))
      },
      { rootMargin: '50%' },
    )
    io.observe(root.current!)
    return () => io.disconnect()
  }, [])

  // No loupe on a touch screen, so a tap develops the frame instead.
  const develop = (e: MouseEvent) => {
    const f = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList.contains('jframe')) as HTMLElement | undefined
    if (!f) return
    const on = f.toggleAttribute('data-colour')
    f.style.backgroundImage = `url(${on ? colour(f.dataset.img!) : print(f.dataset.img!, 'big' in f.dataset)})`
  }

  // A loupe on the light table: magnifies whichever frame it is resting on.
  const look = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const f = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList.contains('jframe')) as HTMLElement | undefined
    setNear(!!f)
    const l = loupe.current
    if (!f || !l) return
    const b = root.current!.getBoundingClientRect()
    const r = f.getBoundingClientRect()
    l.style.transform = `translate(${e.clientX - b.left}px,${e.clientY - b.top}px)`
    const g = l.firstElementChild as HTMLElement
    g.style.backgroundImage = `url(${colour(f.dataset.img!)})`
    g.style.backgroundSize = `${Math.min(1050, f.offsetWidth * 2.5)}px auto`
    g.style.backgroundPosition = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`
  }

  return (
    <section className={`journey ${near ? 'is-near' : ''}`} id="story" ref={root} onClick={develop} onPointerMove={look} onPointerLeave={() => setNear(false)}>
      <div className="jo-stage">
        <div className="jo-track">
          <Strip roll={ROLL_A} start={1} className="strip-a" />
          <Strip roll={ROLL_C} start={25} className="strip-c" />
          <Strip roll={ROLL_B} start={13} className="strip-b" />
          <h2>
            {t.headline[0]} <em>{t.headline[1]}</em>
          </h2>
          <p className="jo-hint">{touch ? t.hintTouch : t.hintLoupe}</p>
          {t.milestones.map((m, i) => (
            <article className={`print print-${i + 1}`} key={i}>
              <div className="print-photo" data-focus={m.title} data-action={t.focus}>
                <div className="jframe" data-img={milestoneImages[i]} data-big role="img" aria-label={m.alt} style={{ backgroundImage: `url(${print(milestoneImages[i], true)})` }} />
                <svg className="grease" viewBox="0 0 400 270" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M52 40C140 4 330 2 372 78c34 62-22 150-128 172C120 274 14 236 12 146 10 74 84 22 214 18c62-2 118 8 152 34" />
                </svg>
                <span className="note">{m.note}</span>
              </div>
              <div className="print-text">
                <span className="print-no">0{i + 1}</span>
                <h3>{m.title}</h3>
                <p>{m.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="loupe" ref={loupe} aria-hidden="true">
        <div />
      </div>
    </section>
  )
}
