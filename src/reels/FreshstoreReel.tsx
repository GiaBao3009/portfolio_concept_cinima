import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { useT } from '../i18n'

export default function FreshstoreReel({ playing }: { playing: boolean }) {
  const { fresh } = useT().demo
  const [full, setFull] = useState(1)
  const { size, cells } = useMemo(() => {
    const m = QRCode.create('PURCHASE ORDER PO-0427 (DEMO)', { errorCorrectionLevel: 'M' }).modules
    const c: { x: number; y: number; o: number }[] = []
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) c.push({ x, y, o: ((x * 73 + y * 151 + x * y * 7) % 97) / 97 })
    return { size: m.size, cells: c }
  }, [])
  // The code develops in the tray, one patch of modules at a time.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    const t0 = performance.now()
    const f = (t: number) => {
      const p = Math.min(1, (t - t0) / 1600)
      setFull(p)
      if (p < 1) raf = requestAnimationFrame(f)
    }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  return (
    <div className="r-fresh">
      <div className="po">
        <header>
          <h4>{fresh.heading}</h4>
          <span>PO-0427</span>
        </header>
        <dl>
          {fresh.fields.map(([k, v], i) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className={i === 3 ? 'red' : ''}>{v}</dd>
            </div>
          ))}
        </dl>
        <table>
          <tbody>
            {fresh.lines.map(([a, b]) => (
              <tr key={a}><td>{a}</td><td>{b}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <figure className="qr">
        <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={fresh.qrAlt} shapeRendering="crispEdges">
          <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#eae6dc" />
          <path d={cells.filter((c) => c.o <= full).map((c) => `M${c.x} ${c.y}h1v1h-1z`).join('')} fill="#101010" />
        </svg>
        <figcaption>{fresh.scan}</figcaption>
      </figure>
    </div>
  )
}
