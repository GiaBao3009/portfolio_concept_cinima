import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const vw = (n: number) => () => (innerWidth * n) / 100

/**
 * Two ends of film meeting at a splice: each line slides in from its own side,
 * they line up mid-screen, then drift apart again. Distances are in vw.
 */
export function splice(trigger: Element, lines: ArrayLike<Element>, moves: [from: number, out: number][]) {
  const tl = gsap.timeline({ scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: 0.5, invalidateOnRefresh: true } })
  moves.forEach(([from, out], k) => {
    if (!lines[k]) return
    tl.fromTo(lines[k], { x: vw(from) }, { x: 0, duration: 0.48, ease: 'power2.out' }, 0).to(lines[k], { x: vw(out), duration: 0.52, ease: 'power1.in' }, 0.48)
  })
}
