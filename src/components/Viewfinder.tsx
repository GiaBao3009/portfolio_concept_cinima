import { useEffect, useRef, useState } from 'react'
import { setState } from '../lib/store'
import { blip } from '../lib/sound'
import { useT } from '../i18n'

/**
 * The Director's Viewfinder. The pointer becomes a camera finder. It focuses on
 * anything marked [data-focus]: the frame closes around the subject, the focus
 * light turns red, and the label says what a click will do.
 */
export default function Viewfinder() {
  const box = useRef<HTMLDivElement>(null)
  const { nav } = useT()
  const count = useRef<HTMLSpanElement>(null)
  const [subject, setSubject] = useState<{ label: string; action: string } | null>(null)

  useEffect(() => {
    const touch = matchMedia('(hover: none)').matches
    let x = innerWidth / 2
    let y = innerHeight / 2
    let cur = { x: x - 110, y: y - 72, w: 220, h: 144 }
    let target: Element | null = null
    let raf = 0

    const pick = () => {
      const t = document.elementFromPoint(x, y)?.closest('[data-focus]') ?? null
      if (t === target) return
      target = t
      if (t) {
        const el = t as HTMLElement
        setSubject({ label: el.dataset.focus!, action: el.dataset.action ?? '' })
        blip(1800, 0.04, 0.05)
      } else setSubject(null)
    }
    const move = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && setState({ viewfinder: false })
    const loop = () => {
      raf = requestAnimationFrame(loop)
      pick()
      let goal = { x: x - 110, y: y - 72, w: 220, h: 144 }
      if (target) {
        const r = target.getBoundingClientRect()
        const l = Math.max(12, r.left - 12)
        const t = Math.max(12, r.top - 12)
        goal = { x: l, y: t, w: Math.min(innerWidth - 12, r.right + 12) - l, h: Math.min(innerHeight - 12, r.bottom + 12) - t }
      }
      const k = target ? 0.2 : 0.5
      cur = {
        x: cur.x + (goal.x - cur.x) * k,
        y: cur.y + (goal.y - cur.y) * k,
        w: cur.w + (goal.w - cur.w) * k,
        h: cur.h + (goal.h - cur.h) * k,
      }
      const el = box.current
      if (el) {
        el.style.transform = `translate(${cur.x}px,${cur.y}px)`
        el.style.width = `${cur.w}px`
        el.style.height = `${cur.h}px`
        el.style.setProperty('--px', `${x - cur.x}px`)
        el.style.setProperty('--py', `${y - cur.y}px`)
      }
      if (count.current) count.current.textContent = String(Math.round(scrollY / 6)).padStart(5, '0')
    }
    if (!touch) addEventListener('pointermove', move, { passive: true })
    addEventListener('keydown', key)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', move)
      removeEventListener('keydown', key)
    }
  }, [])

  return (
    <div className={`vf ${subject ? 'is-locked' : ''}`} ref={box} aria-hidden="true">
      <i /><i /><i /><i />
      <b className="vf-cross" />
      <span className="vf-count" ref={count}>00000</span>
      <span className="vf-label">
        <em />
        {subject ? `${subject.label}, ${subject.action}` : nav.searching}
      </span>
    </div>
  )
}
