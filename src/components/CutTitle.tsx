import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { isCalm } from '../lib/store'

gsap.registerPlugin(ScrollTrigger)

const CUTS = 13
/** Strips reach past the line box so stacked Vietnamese accents and tails are never cut off. */
const strip = (i: number) => `inset(${-30 + (i / CUTS) * 160}% -60% ${130 - ((i + 1) / CUTS) * 160 - 0.4}% -60%)`

/** A headline cut frame by frame: scrolling lines the strips up and pulls them apart again, and the pointer nudges the ones it passes. */
export default function CutTitle({ lines, className }: { lines: [string, string]; className: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (isCalm()) return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
        .fromTo(ref.current, { '--s': 1 }, { '--s': 0, duration: 0.44, ease: 'power2.out' })
        .to(ref.current, { '--s': -0.7, duration: 0.36, ease: 'power2.in' }, 0.64)
    })
    return () => ctx.revert()
  }, [])

  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || isCalm()) return
    ref.current!.querySelectorAll<HTMLElement>('.cut').forEach((line) => {
      const r = line.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height
      line.querySelectorAll('i').forEach((s, i) => {
        const d = -0.3 + ((i + 0.5) / CUTS) * 1.6 - y
        const near = Math.exp(-d * d * 22)
        s.style.transform = near > 0.01 ? `translateX(${((x * 16 + Math.sin(i * 2.4) * 2) * near).toFixed(2)}%)` : ''
      })
    })
  }
  const leave = () => ref.current!.querySelectorAll<HTMLElement>('.cut i').forEach((s) => (s.style.transform = ''))

  return (
    <h2 className={className} ref={ref} onPointerMove={move} onPointerLeave={leave}>
      <span className="sr">{lines.join(' ')}</span>
      {lines.map((text, k) => (
        <span className="cut" key={k} aria-hidden="true">
          {Array.from({ length: CUTS }, (_, i) => (
            <i key={i} style={{ clipPath: strip(i), translate: `calc(var(--s, 0) * ${(Math.sin(i * 2.4 + k) * 30 + Math.sin(i * 0.7 + k * 2) * 14).toFixed(1)}vw)` }}>
              {text}
            </i>
          ))}
        </span>
      ))}
    </h2>
  )
}
