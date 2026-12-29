import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { allProjects, features, isFeature, supporting } from '../content'
import type { FeatureId, ProjectId, SupportId } from '../content'
import CueBar, { cueAt } from '../components/CueBar'
import { useT } from '../i18n'
import CloseUp from './CloseUp'
import type { Shot } from './CloseUp'
import { burn } from '../lib/burn'
import type { Spark } from '../lib/burn'
import { reelSrc } from '../lib/net'
import { reading } from '../lib/reading'
import { isCalm } from '../lib/store'
import { REELS } from '../reels'
import WorkflowReel from '../reels/WorkflowReel'

/** The director's breakdown of one project. */
interface Props {
  id: ProjectId | null
  /** The film frame this was opened from. It burns through to the page. */
  spark?: Spark
  onChange: (id: ProjectId | null) => void
}

export default function Breakdown({ id, spark, onChange }: Props) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const fire = useRef<HTMLCanvasElement>(null)
  const [shot, setShot] = useState<Shot | null>(null)
  const [past, setPast] = useState(false)
  useEffect(() => {
    const d = ref.current!
    if (id && !d.open) d.showModal()
    if (!id && d.open) d.close()
    if (!id) delete d.dataset.fire
    d.scrollTop = 0
    document.documentElement.classList.toggle('is-locked', !!id)
  }, [id])
  // First the frame grows over the theatre, which still shows behind it; then it burns away and this page is underneath.
  useEffect(() => {
    if (!spark || isCalm()) return
    const d = ref.current!
    d.dataset.fire = 'growing'
    const stop = burn(fire.current!, spark, () => (d.dataset.fire = 'burning'), () => (d.dataset.fire = 'out'))
    return () => {
      stop()
      d.dataset.fire = 'out'
    }
  }, [spark])
  // The page has to be open and at its top before anything on it is measured.
  useEffect(() => {
    if (!id) return
    const d = ref.current!
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { root: d, rootMargin: '-60px 0px 0px' })
    io.observe(d.querySelector('header h2')!)
    const stop = isCalm() ? undefined : reading(d, spark ? 0.65 : 0.1)
    return () => {
      io.disconnect()
      stop?.()
    }
  }, [id, spark])

  const p = id && t.projects[id]
  const k = allProjects.findIndex((x) => x.id === id)
  const next = allProjects[(k + 1) % allProjects.length].id
  return (
    <>
    <dialog className="bd" ref={ref} onClose={() => onChange(null)} aria-label={p?.name}>
      {spark && <canvas className="bd-fire" ref={fire} key={spark.when} aria-hidden="true" />}
      {id && p && (
        <>
          <div className={`bd-bar${past ? ' is-past' : ''}`}>
            <b aria-hidden="true">{p.name}</b>
            <button className="bd-close" onClick={() => onChange(null)}>
              {t.nav.close}
            </button>
            <i />
          </div>
          <header>
            <h2>
              <span>{p.title[0]}</span> <em>{p.title[1]}</em>
            </h2>
            <p>{p.summary}</p>
          </header>
          <dl className="bd-facts">
            <div><dt>{t.works.category}</dt><dd>{p.category}</dd></div>
            <div><dt>{t.works.role}</dt><dd>{p.role}</dd></div>
            <div><dt>{t.works.stack}</dt><dd>{allProjects[k].stack.join(', ')}</dd></div>
            <div><dt>{t.works.status}</dt><dd>{p.status}</dd></div>
          </dl>
          {isFeature(id) ? <Feature id={id} key={id} onLook={setShot} /> : <Second id={id} key={id} />}
          <button className="bd-next" onClick={() => onChange(next)}>
            <span>{t.works.breakdown.next}</span>
            <b>{t.projects[next].title[0]}</b> <em>{t.projects[next].title[1]}</em>
          </button>
        </>
      )}
    </dialog>
    <CloseUp shot={shot} onClose={() => setShot(null)} />
    </>
  )
}

function Did({ items }: { items: string[] }) {
  const { works } = useT()
  return (
    <section>
      <h3>{works.breakdown.did}</h3>
      <ul className="bd-did">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </section>
  )
}

function Feature({ id, onLook }: { id: FeatureId; onLook: (shot: Shot) => void }) {
  const t = useT()
  const p = t.projects[id]
  const f = features.find((x) => x.id === id)!
  const video = useRef<HTMLVideoElement>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const now = cueAt(f.cues, time)
  const seek = (s: number) => {
    const v = video.current!
    v.currentTime = s
    setTime(s)
    v.play().catch(() => {})
  }
  // Pressed with a pointer it goes to that spot; from the keyboard, to the middle.
  const look = (e: MouseEvent) => {
    const r = video.current!.getBoundingClientRect()
    const at = e.detail > 0
    onLook({ id, video: video.current!, at: video.current!.currentTime, fx: at ? (e.clientX - r.left) / r.width : 0.5, fy: at ? (e.clientY - r.top) / r.height : 0.5 })
  }
  return (
    <>
      <div className="bd-video">
        <div>
          <div className="bd-frame">
            <video ref={video} src={reelSrc(id)} poster={`/reels/${id}.webp`} muted loop playsInline autoPlay={!isCalm()} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
            <button className="bd-look" onClick={look}>
              <span>{t.works.closeUp.open}</span>
            </button>
          </div>
          <div className="bd-run">
            <button className={playing ? 'is-on' : ''} aria-label={playing ? t.works.pause : t.works.play} onClick={() => (playing ? video.current!.pause() : video.current!.play().catch(() => {}))} />
            <CueBar cues={f.cues} length={f.length} time={time} captions={p.cues} onSeek={seek} />
          </div>
        </div>
        <ol className="bd-cues" aria-label={t.works.breakdown.video}>
          {p.cues.map((c, i) => (
            <li key={i}>
              <button aria-current={i === now} onClick={() => seek(f.cues[i] + 0.05)}>
                <span>0:{String(Math.floor(f.cues[i])).padStart(2, '0')}</span>
                {c}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="bd-script">
        <Did items={p.did} />
        <section>
          <h3>{t.works.breakdown.how}</h3>
          <ol className="bd-how">
            {p.how.map(([h, x], i) => (
              <li key={i}>
                <b>{h}</b>
                <p>{x}</p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h3>{t.works.breakdown.hard}</h3>
          <p className="bd-hard">
            {p.hard.split(' ').map((w, i) => (
              <span key={i}>{w} </span>
            ))}
          </p>
        </section>
      </div>
      {id === 'workflow-platform' && (
        <div className="bd-try">
          <h3>{t.works.breakdown.illustration}</h3>
          <p>{t.works.breakdown.illustrationNote}</p>
          <div className="bd-reel">
            <WorkflowReel playing={!isCalm()} />
          </div>
        </div>
      )}
    </>
  )
}

function Second({ id }: { id: SupportId }) {
  const t = useT()
  const Reel = REELS[supporting.find((s) => s.id === id)!.id]
  return (
    <>
      <figure className="bd-second">
        <div className="bd-reel">
          <Reel playing={!isCalm()} />
        </div>
        <figcaption>{t.works.illustration}</figcaption>
      </figure>
      <div className="bd-script">
        <Did items={t.projects[id].did} />
      </div>
    </>
  )
}
