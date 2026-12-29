import { useEffect, useState } from 'react'
import { useT } from '../i18n'

export default function NsiReel({ playing }: { playing: boolean }) {
  const { nsi } = useT().demo
  const [k, setK] = useState(0)
  const [edit, setEdit] = useState(false)
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setK((v) => (v + 1) % 4), 3200)
    return () => clearInterval(id)
  }, [playing])
  const t = nsi.topics[k]
  return (
    <div className="r-nsi">
      <nav aria-label={nsi.heading}>
        <h4>{nsi.heading}</h4>
        {nsi.topics.map((x, i) => (
          <button key={x.t} aria-current={i === k} onClick={() => setK(i)}>
            {x.t}
          </button>
        ))}
      </nav>
      <article key={k} className={edit ? 'is-edit' : ''}>
        <button className="nsi-edit" aria-pressed={edit} onClick={() => setEdit(!edit)}>
          {edit ? nsi.preview : nsi.edit}
        </button>
        <h5>{t.t}</h5>
        <p>{t.d}</p>
        <ul>
          {t.s.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </article>
    </div>
  )
}
