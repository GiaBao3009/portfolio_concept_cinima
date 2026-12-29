import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * The scroll effects inside a project page, which scrolls in its own window `d`.
 * Everything lights up as it reaches the reading line, about a third of the way up the screen.
 * `wait` holds the title back while the fire burns through.
 */
export function reading(d: HTMLElement, wait: number) {
  const ctx = gsap.context(() => {
    const all = (q: string) => gsap.utils.toArray<HTMLElement>(q, d)
    const header = d.querySelector('header')!
    const title = all('header h2 > *')
    const side = (k: number) => (k ? 1 : -1)

    // The two halves of the title arrive from either side, and part again on the way out.
    gsap.from(title, { x: (k) => side(k) * innerWidth * 0.3, opacity: 0, duration: 1.1, ease: 'power3.out', delay: wait })
    gsap.from(all('header > p, .bd-facts > div'), { y: 26, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'power2.out', delay: wait + 0.25 })
    gsap.to(title, { xPercent: (k) => side(k) * 34, ease: 'none', scrollTrigger: { trigger: header, scroller: d, start: 0, end: 'bottom top', scrub: 0.4 } })
    gsap.fromTo('.bd-bar i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { scroller: d, start: 0, end: 'max', scrub: 0.2 } })

    /** Runs while `el` climbs from `from` to `to` (percent of the window), or from the first scroll if it already shows. What is above the line already is left alone. */
    const climb = (el: HTMLElement, targets: gsap.TweenTarget, a: gsap.TweenVars, b: gsap.TweenVars, from = 94, to = 62) => {
      if (el.getBoundingClientRect().top + d.scrollTop < (d.clientHeight * to) / 100) return
      gsap.fromTo(targets, a, { ease: 'none', ...b, scrollTrigger: { trigger: el, scroller: d, start: `clamp(top ${from}%)`, end: `clamp(top ${to}%)`, scrub: 0.4 } })
    }
    const open = { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out' }
    all('.bd-frame, .bd-reel').forEach((el) => climb(el, el, { clipPath: 'inset(24% 0% 24% 0%)' }, open, 100, 48))
    all('.bd-script section').forEach((el) => climb(el, el, { '--l': 0 }, { '--l': 1 }, 98, 55))
    all('.bd-script h3, .bd-try h3').forEach((el) => climb(el, el, { x: -46, opacity: 0.1 }, { x: 0, opacity: 1, ease: 'power2.out' }, 98, 66))
    all('.bd-cues li').forEach((el) => climb(el, el, { x: 40, opacity: 0.1 }, { x: 0, opacity: 1, ease: 'power2.out' }, 99, 80))
    all('.bd-did li').forEach((el) => climb(el, el, { '--d': 0, opacity: 0.16 }, { '--d': 1, opacity: 1 }))
    all('.bd-how li').forEach((el) => climb(el, el, { '--r': 1, '--d': 0, opacity: 0.16 }, { '--r': 0, '--d': 1, opacity: 1 }, 94, 54))

    // The hard part is read out word by word.
    all('.bd-hard').forEach((el) => {
      gsap.fromTo(el.children, { opacity: 0.14 }, { opacity: 1, ease: 'none', duration: 0.3, stagger: 0.1, scrollTrigger: { trigger: el, scroller: d, start: 'clamp(top 86%)', end: 'clamp(bottom 56%)', scrub: 0.4 } })
    })

    // The next title is spliced together exactly as the page runs out.
    gsap.fromTo('.bd-next > :not(span)', { x: (k) => side(k) * innerWidth * 0.4 }, { x: 0, ease: 'power2.out', scrollTrigger: { trigger: '.bd-next', scroller: d, start: 'clamp(top bottom)', end: 'max', scrub: 0.4 } })
  }, d)
  return () => ctx.revert()
}
