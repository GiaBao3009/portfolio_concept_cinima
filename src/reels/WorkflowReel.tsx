import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { useT } from '../i18n'

type Key = 'message' | 'gemini' | 'filter' | 'sheets' | 'reply'
const KEYS: Key[] = ['message', 'gemini', 'filter', 'sheets', 'reply']
const EDGES: [Key, Key, number][] = [['message', 'gemini', 1], ['gemini', 'filter', 3], ['filter', 'sheets', 5], ['filter', 'reply', 5]]
const ORDER: Key[][] = [['message'], [], ['gemini'], [], ['filter'], [], ['sheets', 'reply'], []]
const WIDE: Record<Key, [number, number]> = { message: [12, 32], gemini: [35, 64], filter: [59, 32], sheets: [86, 20], reply: [84, 68] }
const TALL: Record<Key, [number, number]> = { message: [28, 12], gemini: [70, 30], filter: [30, 49], sheets: [70, 68], reply: [28, 85] }

export default function WorkflowReel({ playing }: { playing: boolean }) {
  const { flow } = useT().demo
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ k: Key; dx: number; dy: number } | null>(null)
  const [tall, setTall] = useState(false)
  const [moved, setMoved] = useState<Partial<Record<Key, [number, number]>>>({})
  const [t, setT] = useState(6)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setTall(e.contentRect.width < 620))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setT((v) => (v + 1) % ORDER.length), 950)
    return () => clearInterval(id)
  }, [playing])

  const pos = { ...(tall ? TALL : WIDE), ...moved }
  const down = (k: Key) => (e: PointerEvent<HTMLDivElement>) => {
    const r = box.current!.getBoundingClientRect()
    drag.current = { k, dx: ((e.clientX - r.left) / r.width) * 100 - pos[k][0], dy: ((e.clientY - r.top) / r.height) * 100 - pos[k][1] }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const r = box.current!.getBoundingClientRect()
    const x = Math.min(88, Math.max(12, ((e.clientX - r.left) / r.width) * 100 - d.dx))
    const y = Math.min(86, Math.max(14, ((e.clientY - r.top) / r.height) * 100 - d.dy))
    setMoved((m) => ({ ...m, [d.k]: [x, y] }))
  }
  const last = [...ORDER].slice(0, t + 1).flat()

  return (
    <div className="r-flow" ref={box} onPointerMove={move} onPointerUp={() => (drag.current = null)}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {EDGES.map(([a, b, on]) => {
          const [x1, y1] = pos[a]
          const [x2, y2] = pos[b]
          const d = tall
            ? `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`
            : `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
          return (
            <g key={a + b}>
              <path d={d} className={t >= on ? 'is-done' : ''} />
              {t === on && playing && <path d={d} className="signal" pathLength={100} />}
            </g>
          )
        })}
      </svg>
      {KEYS.map((k) => {
        const [name, kind, k1, v1, k2, v2] = flow.nodes[k]
        const live = ORDER[t].includes(k)
        return (
          <div key={k} className={`node ${live ? 'is-live' : ''} ${last.includes(k) ? 'is-done' : ''}`} style={{ left: `${pos[k][0]}%`, top: `${pos[k][1]}%` }} onPointerDown={down(k)}>
            <header>
              <b>{name}</b>
              <span>{kind}</span>
            </header>
            <p>
              <span>{k1}</span> {v1}
            </p>
            <p>
              <span>{k2}</span> {v2}
            </p>
          </div>
        )
      })}
      <p className="flow-hint">{flow.hint}</p>
    </div>
  )
}
