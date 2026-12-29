import { useEffect, useState } from 'react'
import { useT } from '../i18n'

// Fictional demonstration data: code, site, on hand, minimum. Names come from the dictionary.
const ROWS = [
  ['A-1042', 0, 1240, 400],
  ['A-1077', 0, 8600, 2000],
  ['B-2210', 1, 96, 120],
  ['B-2231', 1, 415, 150],
  ['C-3004', 2, 60, 200],
  ['C-3019', 2, 188, 80],
  ['D-4120', 0, 730, 300],
  ['D-4166', 1, 2050, 500],
] as const

export default function ErpReel({ playing }: { playing: boolean }) {
  const [sel, setSel] = useState(2)
  const [low, setLow] = useState(false)
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setSel((s) => (s + 1) % ROWS.length), 1700)
    return () => clearInterval(id)
  }, [playing])
  const { erp } = useT().demo
  const { lang } = document.documentElement
  const [code, place, stock, min] = ROWS[sel]
  const site = erp.sites[place]
  const short = stock < min
  return (
    <div className="r-erp">
      <aside>
        <b>{erp.menu[0]}</b>
        {erp.menu.slice(1).map((m) => (
          <span key={m}>{m}</span>
        ))}
      </aside>
      <div className="erp-main">
        <header>
          <h4>{erp.heading}</h4>
          <button aria-pressed={low} onClick={() => setLow(!low)}>
            {erp.filter}
          </button>
        </header>
        <table>
          <thead>
            <tr>
              {erp.cols.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, k) => (
              <tr key={r[0]} className={`${k === sel ? 'is-sel' : ''} ${r[2] < r[3] ? 'is-low' : ''} ${low && r[2] >= r[3] ? 'is-dim' : ''}`} onClick={() => setSel(k)}>
                <td>{r[0]}</td><td>{erp.items[k]}</td><td>{erp.sites[r[1]]}</td><td>{r[2].toLocaleString(lang)}</td><td>{r[3].toLocaleString(lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="erp-side" key={code}>
        <span>{code}</span>
        <h4>{erp.items[sel]}</h4>
        <div className="erp-gauge">
          <i style={{ height: `${Math.min(100, (stock / (min * 5)) * 100)}%` }} className={short ? 'is-low' : ''} />
          <u />
        </div>
        <p>{(short ? erp.short : erp.ok).replace('{n}', String(min - stock)).replace('{site}', site)}</p>
      </div>
    </div>
  )
}
