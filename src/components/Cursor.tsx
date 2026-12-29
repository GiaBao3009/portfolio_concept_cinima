import { useEffect, useRef } from 'react'
import { isCalm } from '../lib/store'

/** Things that answer to a press or a drag. */
const LIVE = 'a, button, video, .wo-screen, .node, .card, .r-erp tbody tr'

/**
 * A dot at the pointer with a ring that trails it. Over anything that can be pressed the ring grows and fills.
 * It is a popover so that it can sit above the dialogs, which the browser draws on top of everything else.
 */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || !el.showPopover) return
    const [ring, dot] = el.children as unknown as HTMLElement[]
    const root = document.documentElement
    const at = { x: 0, y: 0 }
    const goal = { x: 0, y: 0 }
    let raf = 0
    let last = 0
    const place = (e: HTMLElement, p: { x: number; y: number }) => (e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`)
    const follow = (now: number) => {
      const k = isCalm() ? 1 : 1 - Math.exp(-Math.min(50, now - last) / 65)
      last = now
      at.x += (goal.x - at.x) * k
      at.y += (goal.y - at.y) * k
      place(ring, at)
      raf = Math.hypot(goal.x - at.x, goal.y - at.y) > 0.1 ? requestAnimationFrame(follow) : 0
    }
    const over = (e: PointerEvent) => el.classList.toggle('is-live', !!(e.target as Element | null)?.closest?.(LIVE))
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      goal.x = e.clientX
      goal.y = e.clientY
      place(dot, goal)
      if (!root.classList.contains('has-cursor')) {
        root.classList.add('has-cursor')
        Object.assign(at, goal)
        over(e)
      }
      if (!raf) {
        last = performance.now() - 16
        raf = requestAnimationFrame(follow)
      }
    }
    const down = () => el.classList.add('is-down')
    const up = () => el.classList.remove('is-down')
    const out = () => root.classList.remove('has-cursor')

    // Whatever opened last is on top, so step back on top each time a dialog opens.
    const raise = () => {
      if (el.matches(':popover-open')) el.hidePopover()
      el.showPopover()
    }
    raise()
    const dialogs = new MutationObserver((list) => list.some((m) => (m.target as HTMLDialogElement).open) && raise())
    document.querySelectorAll('dialog').forEach((d) => dialogs.observe(d, { attributes: true, attributeFilter: ['open'] }))

    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerover', over, { passive: true })
    addEventListener('pointerdown', down, { passive: true })
    addEventListener('pointerup', up, { passive: true })
    addEventListener('pointercancel', up, { passive: true })
    root.addEventListener('pointerleave', out)
    return () => {
      cancelAnimationFrame(raf)
      dialogs.disconnect()
      removeEventListener('pointermove', move)
      removeEventListener('pointerover', over)
      removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      root.removeEventListener('pointerleave', out)
      out()
    }
  }, [])
  return (
    <div className="cursor" ref={ref} popover="manual" aria-hidden="true">
      <i />
      <b />
    </div>
  )
}
