import { useEffect, useRef } from 'react'
import { isCalm } from '../lib/store'

/** Dust in the projector beam. It gets out of the way of your hand. */
export default function Dust() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('2d')!
    const glow = document.createElement('canvas')
    const m = { x: -999, y: -999 }
    const P = Array.from({ length: 700 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), vx: 0, vy: 0 }))
    let raf = 0
    const calm = isCalm()
    const draw = (t: number) => {
      if (!calm) raf = requestAnimationFrame(draw)
      const w = c.clientWidth
      const h = c.clientHeight
      const k = Math.min(devicePixelRatio, 2)
      if (c.width !== Math.round(w * k)) c.width = Math.round(w * k)
      if (c.height !== Math.round(h * k)) c.height = Math.round(h * k)
      g.setTransform(k, 0, 0, k, 0, 0)
      g.clearRect(0, 0, w, h)
      // beam: narrow at the lamp (top right), wide at the screen (bottom left)
      const L = { x: w * 1.02, y: h * 0.04 }
      if (glow.width !== w || glow.height !== h) {
        glow.width = w
        glow.height = h
        const b = glow.getContext('2d')!
        const beam = b.createLinearGradient(L.x, L.y, 0, h * 0.8)
        beam.addColorStop(0, 'rgba(234,230,220,.6)')
        beam.addColorStop(0.22, 'rgba(234,230,220,.17)')
        beam.addColorStop(1, 'rgba(234,230,220,0)')
        b.fillStyle = beam
        for (const [blur, k2] of [[46, 1], [22, 0.6], [8, 0.3]]) {
          b.filter = `blur(${blur}px)`
          b.beginPath()
          b.moveTo(L.x + 30, L.y - 14)
          b.lineTo(-w * 0.1, h * (0.74 - 0.32 * k2))
          b.lineTo(w * (0.08 + 0.2 * k2), h * (0.95 + 0.2 * k2))
          b.fill()
        }
      }
      g.drawImage(glow, 0, 0)
      const a0 = Math.atan2(h * 0.42 - L.y, -w * 0.1 - L.x)
      const a1 = Math.atan2(h * 1.1 - L.y, w * 0.28 - L.x)
      const lo = Math.min((a0 + 6.283) % 6.283, (a1 + 6.283) % 6.283)
      const hi = Math.max((a0 + 6.283) % 6.283, (a1 + 6.283) % 6.283)
      for (const p of P) {
        p.vx += Math.sin(t / 2600 + p.z * 40 + p.y * 5) * 0.000006
        p.vy += Math.cos(t / 3100 + p.z * 31 + p.x * 6) * 0.000006
        const dx = p.x * w - m.x
        const dy = p.y * h - m.y
        const d = Math.hypot(dx, dy)
        if (d < 110) {
          p.vx += ((dx / (d + 1)) * (110 - d)) / 60000
          p.vy += ((dy / (d + 1)) * (110 - d)) / 60000
        }
        p.vx *= 0.96
        p.vy *= 0.96
        p.x = (p.x + p.vx + 1) % 1
        p.y = (p.y + p.vy + 1) % 1
        const x = p.x * w
        const y = p.y * h
        const an = (Math.atan2(y - L.y, x - L.x) + 6.283) % 6.283
        const lit = an > lo && an < hi ? 1 : 0.07
        g.globalAlpha = lit * (0.25 + p.z * 0.75)
        g.fillStyle = '#eae6dc'
        g.beginPath()
        g.arc(x, y, 0.5 + p.z * p.z * 2.1, 0, 7)
        g.fill()
      }
      g.globalAlpha = 1
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (e.isIntersecting) raf = requestAnimationFrame(draw)
    })
    io.observe(c)
    // Heard on the window, because the headline lies on top of the light.
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      m.x = e.clientX - r.left
      m.y = e.clientY - r.top
    }
    addEventListener('pointermove', move, { passive: true })
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', move)
    }
  }, [])
  return <canvas ref={ref} className="dust" aria-hidden="true" />
}
