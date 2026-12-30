import { useSyncExternalStore } from 'react'

export type Phase = 'dark' | 'count' | 'strike' | 'title'
interface State {
  phase: Phase
  sound: boolean
  viewfinder: boolean
  /** The privacy note is open. */
  privacy: boolean
}
let state: State = { phase: 'dark', sound: false, viewfinder: false, privacy: false }
const subs = new Set<() => void>()

export const getState = () => state
export function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  subs.forEach((f) => f())
}
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => pick(state),
  )
}

/**
 * film: the full pinned scenes, on wide screens.
 * pocket: the same scenes cut for a phone held upright. Chosen by shape only, never by height,
 *   because a phone's window changes height every time the address bar slides away.
 * flat: plain vertical flow, for phones on their side and people who asked for less motion.
 */
export type Layout = 'film' | 'pocket' | 'flat'
const MOVES = '(prefers-reduced-motion: no-preference)'
const POCKET = `(max-width: 900px) and (orientation: portrait) and ${MOVES}`
const film = window.matchMedia(`(min-width: 901px) and (min-height: 481px) and ${MOVES}`)
const pocket = window.matchMedia(POCKET)
const layout = (): Layout => (film.matches ? 'film' : pocket.matches ? 'pocket' : 'flat')
export const useLayout = () =>
  useSyncExternalStore((f) => {
    for (const m of [film, pocket]) m.addEventListener('change', f)
    return () => [film, pocket].forEach((m) => m.removeEventListener('change', f))
  }, layout)
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const media = (m: MediaQueryList) => () =>
  useSyncExternalStore(
    (f) => (m.addEventListener('change', f), () => m.removeEventListener('change', f)),
    () => m.matches,
  )
export const useCalm = media(calm)
export const isCalm = () => calm.matches

/** Where the second bill fits on one screen it is pinned, and the last scene opens on top of it for one more screen. */
const pinned = window.matchMedia(`(min-width: 901px) and (min-height: 680px) and ${MOVES}, ${POCKET}`)
let probe: HTMLElement | undefined
/** 100lvh in pixels: the window with the address bar out of the way, which is what the stylesheets measure pinned scenes in. */
function tallest() {
  if (!probe) {
    probe = document.createElement('div')
    probe.style.cssText = 'position:absolute;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'
    document.body.append(probe)
  }
  return probe.offsetHeight
}
export const lead = () => (pinned.matches ? tallest() : 0)
/** Page position at which a scene has really begun. */
export const sceneTop = (el: HTMLElement) => el.getBoundingClientRect().top + (el.id === 'contact' ? lead() : 0)

export function goTo(id: string, land = 0) {
  const el = document.getElementById(id)
  if (!el) return
  const top = sceneTop(el) + scrollY
  const mode = layout()
  // On a phone the introduction is one pinned screen followed by text, so its best frame is near the end of the pin.
  const y = mode === 'film' ? top + (el.offsetHeight - innerHeight) * land : mode === 'pocket' && land ? top + innerHeight * 0.85 : top
  scrollTo({ top: y, behavior: isCalm() ? 'auto' : 'smooth' })
}
