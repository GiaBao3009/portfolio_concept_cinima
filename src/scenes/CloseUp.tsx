import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { features } from '../content'
import type { FeatureId } from '../content'
import CueBar, { cueAt } from '../components/CueBar'
import { useLang, useT } from '../i18n'
import { reelSrc } from '../lib/net'
import { isCalm } from '../lib/store'

/** The recording to look at closely, and where on it the visitor pointed, from 0 to 1. */
export interface Shot {
  id: FeatureId
  video: HTMLVideoElement
  /** Seconds into it. */
  at: number
  fx: number
  fy: number
}
const MAX = 6
/** Room kept clear for the bar above and the controls below. */
const TOP = 60

/** One recording, full screen: pinch, wheel or double tap to come closer, drag to look around. */
export default function CloseUp({ shot, onClose }: { shot: Shot | null; onClose: () => void }) {
  const t = useT()
  const lang = useLang()
  const ref = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const still = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const deck = useRef<HTMLDivElement>(null)
  const finder = useRef<HTMLDivElement>(null)
  const act = useRef<{ zoom: (by: number) => void; leave: () => void }>(null)
  const [seen, setTime] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true)
  const [scale, setScale] = useState(1)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    const d = ref.current!
    if (!shot) return
    d.showModal()
    const el = stage.current!
    const film = video.current!
    const from = shot.video
    const wasPlaying = !from.paused
    const start = shot.at
    const ratio = from.videoWidth / from.videoHeight || 2.09
    from.pause()
    // The frame it was opened on stays underneath until the sharper file has caught up.
    if (from.readyState >= 2) {
      still.current!.width = from.videoWidth
      still.current!.height = from.videoHeight
      still.current!.getContext('2d')!.drawImage(from, 0, 0)
    }
    const ready = () => {
      film.currentTime = start
      if (wasPlaying) film.play().catch(() => {})
    }
    film.addEventListener('loadedmetadata', ready, { once: true })
    film.src = reelSrc(shot.id, true)

    // Where the sheet is: s times its fitted size, its corner at x, y.
    const v = { s: 1, x: 0, y: 0 }
    let W = 0
    let H = 0
    let w = 0
    let h = 0
    let bottom = 0
    let tween: gsap.core.Tween | undefined
    const measure = () => {
      W = el.clientWidth
      H = el.clientHeight
      bottom = deck.current!.offsetHeight
      w = Math.min(W, (H - TOP - bottom) * ratio)
      h = w / ratio
      sheet.current!.style.width = `${w}px`
      sheet.current!.style.height = `${h}px`
    }
    const axis = (at: number, size: number, a: number, b: number) => (size <= b - a ? (a + b - size) / 2 : Math.min(a, Math.max(b - size, at)))
    const held = (p: typeof v) => {
      const s = Math.min(MAX, Math.max(1, p.s))
      return { s, x: axis(p.x, w * s, 0, W), y: axis(p.y, h * s, TOP, H - bottom) }
    }
    const draw = () => {
      sheet.current!.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.s})`
      setScale(Math.round(v.s * 10) / 10)
      const f = finder.current!.style
      const cut = (n: number) => `${(Math.min(1, Math.max(0, n)) * 100).toFixed(1)}%`
      f.setProperty('--l', cut(-v.x / (w * v.s)))
      f.setProperty('--r', cut(1 - (W - v.x) / (w * v.s)))
      f.setProperty('--t', cut((TOP - v.y) / (h * v.s)))
      f.setProperty('--b', cut(1 - (H - bottom - v.y) / (h * v.s)))
    }
    const put = (p: typeof v) => (Object.assign(v, held(p)), draw())
    const glide = (p: typeof v, duration: number, ease = 'power3.out', done?: () => void) => {
      tween?.kill()
      if (isCalm()) {
        Object.assign(v, p)
        draw()
        done?.()
      } else tween = gsap.to(v, { ...p, duration, ease, onUpdate: draw, onComplete: done })
    }
    /** The same view at another scale, with the point px, py staying where it is. */
    const about = (s: number, px: number, py: number) => {
      const k = Math.min(MAX, Math.max(1, s))
      return { s: k, x: px - ((px - v.x) * k) / v.s, y: py - ((py - v.y) * k) / v.s }
    }
    const middle = () => (TOP + H - bottom) / 2

    // It grows out of the page to the spot that was pointed at: close enough to read on a phone, a little closer than before on a desk.
    measure()
    const place = () => {
      const r = from.getBoundingClientRect()
      return { s: r.width / w, x: r.left, y: r.top }
    }
    Object.assign(v, place())
    draw()
    const near = W < 700 ? 2.6 : 1.6
    glide(held({ s: near, x: W / 2 - shot.fx * w * near, y: middle() - shot.fy * h * near }), 0.75, 'power3.inOut')

    let left = false
    const leave = () => {
      if (left) return
      left = true
      d.dataset.leaving = ''
      glide(place(), 0.4, 'power3.inOut', () => d.close())
    }
    const step = (by: number) => (setTouched(true), glide(held(about(v.s * by, W / 2, middle())), 0.35))
    act.current = { zoom: step, leave }

    const fingers = new Map<number, { x: number; y: number }>()
    const speed = { x: 0, y: 0, at: 0 }
    let moved = 0
    let last = { x: 0, y: 0, at: 0 }
    const down = (e: PointerEvent) => {
      if (left) return
      tween?.kill()
      el.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (fingers.size === 1) moved = 0
      speed.x = speed.y = 0
    }
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId)
      if (!f || left) return
      const dx = e.clientX - f.x
      const dy = e.clientY - f.y
      moved += Math.hypot(dx, dy)
      if (moved > 6) setTouched(true)
      if (fingers.size === 1) {
        const now = performance.now()
        const dt = Math.max(8, now - speed.at)
        speed.x = speed.x * 0.6 + (dx / dt) * 0.4
        speed.y = speed.y * 0.6 + (dy / dt) * 0.4
        speed.at = now
        put({ s: v.s, x: v.x + dx, y: v.y + dy })
      } else {
        const other = [...fingers].find(([id]) => id !== e.pointerId)![1]
        const by = Math.hypot(e.clientX - other.x, e.clientY - other.y) / Math.max(1, Math.hypot(f.x - other.x, f.y - other.y))
        const next = about(v.s * by, (f.x + other.x) / 2, (f.y + other.y) / 2)
        put({ s: next.s, x: next.x + dx / 2, y: next.y + dy / 2 })
      }
      f.x = e.clientX
      f.y = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId) || left) return
      if (fingers.size) return void (moved = 99)
      const now = performance.now()
      if (moved < 8 && e.type === 'pointerup') {
        // Two taps on one spot: come close, or step all the way back.
        if (now - last.at < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40) {
          setTouched(true)
          glide(held(about(v.s < 2 ? 3.4 : 1, e.clientX, e.clientY)), 0.45)
          last.at = 0
        } else last = { x: e.clientX, y: e.clientY, at: now }
      } else if (now - speed.at < 60) glide(held({ s: v.s, x: v.x + speed.x * 220, y: v.y + speed.y * 220 }), 0.7)
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (left) return
      tween?.kill()
      setTouched(true)
      put(about(v.s * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY))
    }
    const key = (e: KeyboardEvent) => {
      const go = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]
      if (e.ctrlKey || e.metaKey || e.altKey || left) return
      if (go) glide(held({ s: v.s, x: v.x + go[0], y: v.y + go[1] }), 0.25)
      else if (e.key === '+' || e.key === '=') step(1.4)
      else if (e.key === '-') step(1 / 1.4)
      else if (e.key === '0') glide(held({ ...v, s: 1 }), 0.35)
      else return
      e.preventDefault()
    }
    const cancel = (e: Event) => {
      e.preventDefault()
      leave()
    }
    const resize = () => {
      if (left) return
      tween?.kill()
      const cx = (W / 2 - v.x) / (w * v.s)
      const cy = (middle() - v.y) / (h * v.s)
      measure()
      put({ s: v.s, x: W / 2 - cx * w * v.s, y: middle() - cy * h * v.s })
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    d.addEventListener('keydown', key)
    d.addEventListener('cancel', cancel)
    addEventListener('resize', resize)
    return () => {
      tween?.kill()
      act.current = null
      delete d.dataset.leaving
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      d.removeEventListener('keydown', key)
      d.removeEventListener('cancel', cancel)
      removeEventListener('resize', resize)
      film.removeEventListener('loadedmetadata', ready)
      // The page underneath carries on from here.
      if (film.readyState) {
        from.currentTime = film.currentTime
        if (!film.paused) from.play().catch(() => {})
      } else if (wasPlaying) from.play().catch(() => {})
      film.pause()
      if (d.open) d.close()
    }
  }, [shot])

  const f = features.find((x) => x.id === shot?.id)
  const p = f && t.projects[f.id]
  const c = t.works.closeUp
  const time = seen ?? shot?.at ?? 0
  const closed = () => {
    setTime(null)
    setTouched(false)
    onClose()
  }
  return (
    <dialog className="cu" ref={ref} onClose={closed} aria-label={p && `${c.open}: ${p.name}`}>
      {f && p && (
        <>
          <div className="cu-stage" ref={stage}>
            <div className="cu-sheet" ref={sheet}>
              <canvas ref={still} aria-hidden="true" />
              <video ref={video} muted loop playsInline aria-label={p.summary} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
            </div>
          </div>
          <div className="bd-bar is-past">
            <b>{p.name}</b>
            <button className="bd-close" onClick={() => act.current?.leave()}>
              {t.nav.close}
            </button>
          </div>
          <p className={`cu-hint${touched ? ' is-off' : ''}`}>{matchMedia('(pointer: coarse)').matches ? c.hintTouch : c.hintMouse}</p>
          <div className={`cu-finder${scale > 1.05 ? '' : ' is-off'}`} ref={finder} style={{ aspectRatio: 2.09 }} aria-hidden="true">
            <i />
          </div>
          <div className="cu-deck" ref={deck}>
            <p>{p.cues[cueAt(f.cues, time)]}</p>
            <CueBar
              cues={f.cues}
              length={f.length}
              time={time}
              captions={p.cues}
              onSeek={(s) => {
                video.current!.currentTime = s
                setTime(s)
              }}
            />
            <div className="cu-keys">
              <button className="cu-play" onClick={() => (video.current!.paused ? video.current!.play().catch(() => {}) : video.current!.pause())}>
                {playing ? t.works.pause : t.works.play}
              </button>
              <button aria-label={c.out} disabled={scale <= 1} onClick={() => act.current?.zoom(1 / 1.5)}>
                −
              </button>
              <output>{scale.toLocaleString(lang, { minimumFractionDigits: 1 })}×</output>
              <button aria-label={c.in} disabled={scale >= MAX} onClick={() => act.current?.zoom(1.5)}>
                +
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  )
}
