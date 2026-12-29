import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { useT } from '../i18n'

// Fictional demonstration data: which column each card starts in.
const START = [0, 0, 1, 1, 2, 3, 0]
const WHO = ['M', 'K', 'T', 'M', 'L', 'K', 'T']

export default function TaskReel({ playing }: { playing: boolean }) {
  const { task } = useT().demo
  const [cols, setCols] = useState(START)
  const [last, setLast] = useState(-1)
  const [over, setOver] = useState(-1)
  const drag = useRef<{ el: HTMLElement; i: number; x: number; y: number } | null>(null)

  // Left alone, the board works through itself, then starts the week again.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      if (drag.current) return
      setCols((c) => {
        const furthest = Math.max(...c.filter((x) => x < 3), -1)
        if (furthest < 0 || c.filter((x) => x === 3).length > 4) return START
        const i = c.indexOf(furthest)
        setLast(i)
        return c.map((x, k) => (k === i ? x + 1 : x))
      })
    }, 1900)
    return () => clearInterval(id)
  }, [playing])

  const colAt = (e: PointerEvent) => {
    const el = document.elementsFromPoint(e.clientX, e.clientY).find((x) => (x as HTMLElement).dataset.col) as HTMLElement | undefined
    return el ? +el.dataset.col! : -1
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    d.el.style.transform = `translate(${e.clientX - d.x}px,${e.clientY - d.y}px) rotate(2deg)`
    setOver(colAt(e))
  }
  const drop = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const to = colAt(e)
    d.el.style.transform = ''
    drag.current = null
    setOver(-1)
    if (to >= 0) {
      setLast(d.i)
      setCols((c) => c.map((x, k) => (k === d.i ? to : x)))
    }
  }

  return (
    <div className="r-task" onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
      {task.columns.map((name, c) => (
        <section key={c} data-col={c} className={over === c ? 'is-over' : ''}>
          <h4>
            {name} <span>{cols.filter((x) => x === c).length}</span>
          </h4>
          {task.cards.map(
            (text, i) =>
              cols[i] === c && (
                <div
                  key={i}
                  className={`card ${last === i ? 'is-moved' : ''}`}
                  onPointerDown={(e) => {
                    drag.current = { el: e.currentTarget, i, x: e.clientX, y: e.clientY }
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }}
                >
                  <p>{text}</p>
                  <span>CT-{118 + i * 7}</span>
                  <i>{WHO[i]}</i>
                </div>
              ),
          )}
        </section>
      ))}
    </div>
  )
}
