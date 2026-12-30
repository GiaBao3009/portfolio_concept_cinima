import { useSyncExternalStore } from 'react'

/** What the visitor said about keeping things on their device. Until they answer, nothing is written. */
export type Answer = 'yes' | 'no' | null
const KEY = 'aof-keep'

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null // storage blocked
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* storage blocked: it lasts for this visit */
  }
}

const saved = read(KEY)
let answer: Answer = saved === 'yes' || saved === 'no' ? saved : null
const subs = new Set<() => void>()
/** Everything the site would like to keep, whether or not it may. */
const wanted = new Map<string, string>()

export const recall = read
/** Notes a value to keep. It reaches the device only once the visitor has agreed. */
export function remember(key: string, value: string, now = true) {
  wanted.set(key, value)
  if (now && answer === 'yes') write(key, value)
}
export function setAnswer(next: 'yes' | 'no') {
  answer = next
  // A no has to be kept as well, or the question would come back on every visit.
  write(KEY, next)
  wanted.forEach((value, key) => write(key, next === 'yes' ? value : null))
  subs.forEach((f) => f())
}
export const useAnswer = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => answer,
  )
