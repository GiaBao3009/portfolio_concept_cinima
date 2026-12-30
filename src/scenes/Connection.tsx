import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import FilmLoop from '../components/FilmLoop'
import { contacts } from '../content'
import { useT } from '../i18n'
import { lead, setState, useCalm, useLayout } from '../lib/store'

gsap.registerPlugin(ScrollTrigger)

export default function Connection() {
  const root = useRef<HTMLElement>(null)
  const calm = useCalm()
  const layout = useLayout()
  const down = useRef([0, 0])
  const { contact: t, privacy } = useT()

  // The doorway is a large picture at the very end: not fetched with the page, but well before it is needed.
  useEffect(() => {
    const el = root.current!
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (el.querySelector<HTMLImageElement>('.co-img')!.loading = 'eager'), { rootMargin: '300% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      // A crack of light, right where the doorway is, that opens into the whole room.
      const x = layout === 'film' ? 62 : 48
      // On a phone the picture starts a third of the way down; above it there is only the dark.
      const top = layout === 'film' ? 0 : 38
      gsap
        .timeline({ scrollTrigger: { trigger: '.co-door', start: () => (lead() ? 'top top' : 'top 90%'), end: () => (lead() ? `+=${lead()}` : 'top top'), scrub: 0.4, invalidateOnRefresh: true } })
        .fromTo('.co-stage', { clipPath: `inset(${50 + top / 2}% ${99.7 - x}% ${50 - top / 2}% ${x}%)` }, { clipPath: `inset(${top}% ${99.7 - x}% 0% ${x}%)`, duration: 0.38, ease: 'power2.in' })
        .to('.co-stage', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.62, ease: 'power2.inOut' })
        // The words wait until the room is wide enough to hold them.
        .fromTo('.co-door h2', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.8)
      gsap
        .timeline({ scrollTrigger: { trigger: '.co-door', start: () => `top top-=${lead()}`, end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true }, defaults: { ease: 'none' } })
        .fromTo('.co-img', { scale: 1.02 }, { scale: 5.2, duration: 1, ease: 'power2.in' }, 0)
        .to('.co-door h2 span', { xPercent: -14, opacity: 0, duration: 0.4 }, 0.3)
        .to('.co-door h2 em', { xPercent: 10, opacity: 0, duration: 0.4 }, 0.34)
        .to('.co-white', { opacity: 1, duration: 0.3, ease: 'power1.in' }, 0.46)
      gsap.from('.co-end-title span', {
        yPercent: 60, opacity: 0, stagger: 0.08, ease: 'power3.out', duration: 0.9,
        scrollTrigger: { trigger: '.co-end-title', start: 'top 85%' },
      })
    }, root)
    return () => ctx.revert()
  }, [calm, layout])

  return (
    <section className="connection" id="contact" ref={root}>
      <div className="co-door">
        <div className="co-stage">
          <img className="co-img" loading="lazy" src="/frames/doorway.webp" alt={t.doorAlt} />
          <h2>
            <span>{t.headline[0]}</span> <em>{t.headline[1]}</em>
          </h2>
          <div className="co-white" />
        </div>
      </div>
      <div className="co-paper">
        <p className="co-idea">
          {t.idea[0]}
          <em>{t.idea[1]}</em>
        </p>
        <ul className="co-links">
          {contacts.map(
            (c) =>
              c.href && (
                <li key={c.label} data-focus={c.label} data-action={t.openAction}>
                  <a href={c.href} {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>
                    <b>{c.label}</b>
                    <span>{c.value}</span>
                  </a>
                </li>
              ),
          )}
        </ul>
        <div className="co-end-title">
          {t.end.map((w, k) => (
            <span key={k}>{w}</span>
          ))}
          {/* A loop has no last frame: drag it to turn it, press it to run the film again. */}
          <button
            onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}
            onClick={(e) => {
              const dragged = e.detail && Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 8
              if (!dragged) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
            }}
            aria-label={t.rewind} data-focus={`${t.end.join(' ')}?`} data-action={t.rewindAction}
          >
            <FilmLoop />
            <b>?</b>
          </button>
        </div>
        <p className="co-colophon">
          <span>{t.colophon}</span>
          <span>{t.colophonHint}</span>
          <button onClick={() => setState({ privacy: true })}>{privacy.title}</button>
        </p>
      </div>
    </section>
  )
}
