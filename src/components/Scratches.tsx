import { useEffect, useRef } from 'react'
import { isCalm } from '../lib/store'

/** Scratches, hairs and dust, drawn at film speed. Used only where something is being projected. */
export default function Scratches({ amount = 1, dark = false }: { amount?: number; dark?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('2d')!
    if (isCalm()) return
    let timer = 0
    let lines: { x: number; life: number; a: number }[] = []
    const ink = dark ? '16,16,16' : '234,230,220'
    const tick = () => {
      const w = (c.width = c.clientWidth)
      const h = (c.height = c.clientHeight)
      if (Math.random() < 0.09 * amount) lines.push({ x: Math.random() * w, life: 4 + Math.random() * 14, a: 0.12 + Math.random() * 0.3 })
      lines = lines.filter((l) => l.life-- > 0)
      for (const l of lines) {
        l.x += (Math.random() - 0.5) * 3
        g.strokeStyle = `rgba(${ink},${l.a * (0.5 + Math.random() * 0.5)})`
        g.lineWidth = Math.random() < 0.8 ? 1 : 1.8
        g.beginPath()
        g.moveTo(l.x, 0)
        g.lineTo(l.x + (Math.random() - 0.5) * 5, h)
        g.stroke()
      }
      for (let i = Math.random() * 5 * amount; i > 1; i--) {
        const x = Math.random() * w
        const y = Math.random() * h
        const r = 0.6 + Math.random() ** 4 * 5
        g.fillStyle = g.strokeStyle = `rgba(${ink},${0.25 + Math.random() * 0.45})`
        g.beginPath()
        if (Math.random() < 0.12) {
          g.lineWidth = 1
          g.moveTo(x, y)
          g.bezierCurveTo(x + 14, y - 26 * Math.random(), x + 30 * Math.random(), y + 22, x + 34, y + 6)
          g.stroke()
        } else {
          g.ellipse(x, y, r, r * (0.4 + Math.random() * 0.6), Math.random() * 3, 0, 7)
          g.fill()
        }
      }
    }
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer)
      if (e.isIntersecting) timer = window.setInterval(tick, 83)
    })
    io.observe(c)
    return () => {
      io.disconnect()
      clearInterval(timer)
    }
  }, [amount, dark])
  return <canvas className="scratches" ref={ref} aria-hidden="true" />
}
