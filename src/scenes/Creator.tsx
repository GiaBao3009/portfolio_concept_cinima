import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLayout } from '../lib/store'
import { useT } from '../i18n'

gsap.registerPlugin(ScrollTrigger)

export default function Creator() {
  const root = useRef<HTMLElement>(null)
  const layout = useLayout()
  const { name, creator: c } = useT()

  // The white we just walked into turns out to be the light behind a person.
  useEffect(() => {
    if (layout === 'flat') return
    const ctx = gsap.context(() => {
      if (layout === 'pocket') {
        // Same idea on a phone: the light shrinks to a window, the figure steps in front of it, the name closes in from both sides.
        // A staggered tween leaves its later items untouched until their turn, so they are put away first.
        gsap.set('.cr-copy > *', { y: 60, opacity: 0 })
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${innerHeight * 0.9}`, scrub: 0.4, invalidateOnRefresh: true }, defaults: { ease: 'none' } })
          .fromTo('.cr-light', { height: () => innerHeight * 1.2 }, { height: () => innerWidth * 1.38, duration: 0.6, ease: 'power2.inOut' }, 0)
          .fromTo('.cr-portrait', { yPercent: 55, scale: 1.35 }, { yPercent: 0, scale: 1, duration: 0.6, ease: 'power2.out' }, 0)
          .fromTo('.cr-first', { xPercent: -115 }, { xPercent: 0, duration: 0.5, ease: 'power3.out' }, 0.1)
          .fromTo('.cr-middle', { xPercent: 130 }, { xPercent: 0, duration: 0.5, ease: 'power3.out' }, 0.18)
          .fromTo('.cr-given', { xPercent: -115 }, { xPercent: 0, duration: 0.5, ease: 'power3.out' }, 0.3)
          .fromTo('.cr-copy > *', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, stagger: 0.06, ease: 'power2.out' }, 0.58)
        gsap.fromTo('.cr-credits li', { x: (k) => (k % 2 ? 1 : -1) * innerWidth * 0.5, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.15, ease: 'power2.out', scrollTrigger: { trigger: root.current, start: 'bottom 135%', end: 'bottom 98%', scrub: 0.4, invalidateOnRefresh: true } })
        return
      }
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5 }, defaults: { ease: 'none' } })
        .fromTo('.cr-light', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(9% 5% 21% 31%)', duration: 0.5, ease: 'power2.inOut' }, 0)
        .fromTo('.cr-portrait', { yPercent: 62, scale: 1.25, filter: 'blur(14px)' }, { yPercent: 0, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'power2.out' }, 0)
        .fromTo('.cr-first', { xPercent: -70, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.12)
        .fromTo('.cr-middle', { xPercent: 90, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0.12)
        .fromTo('.cr-given', { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.34, ease: 'power3.out' }, 0.26)
        .fromTo('.cr-copy, .cr-credits li', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.14, stagger: 0.025 }, 0.42)
        .to('.cr-first', { xPercent: -5, duration: 0.4 }, 0.6)
        .to('.cr-middle', { xPercent: 8, duration: 0.4 }, 0.6)
        .to('.cr-given', { xPercent: 4, duration: 0.4 }, 0.6)
        .to('.cr-portrait', { scale: 1.05, duration: 0.4 }, 0.6)
    }, root)
    return () => ctx.revert()
  }, [layout])

  return (
    <section className="creator" id="intro" ref={root}>
      <div className="cr-stage">
        <div className="cr-light" />
        <div className="cr-name cr-name-back" aria-hidden="true">
          <span className="cr-first">{name.first}</span>
          <span className="cr-middle">{name.middle}</span>
        </div>
        <img className="cr-portrait" src="/frames/portrait.webp" width="1400" height="1400" alt={c.portraitAlt} />
        <div className="cr-name cr-name-front" aria-hidden="true">
          <span className="cr-given">{name.given}</span>
        </div>
        <div className="cr-copy">
          <h2>
            {c.headline[0]} <em>{c.headline[1]}</em>
          </h2>
          <p className="cr-role">
            <span className="sr">{name.full}, </span>
            {c.role}
          </p>
          <p>{c.message}</p>
        </div>
        <ul className="cr-credits">
          {c.credits.map((x, k) => (
            <li key={k}>{x}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}
