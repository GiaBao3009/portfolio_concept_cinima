import { useSyncExternalStore } from 'react'
import { en } from './en'
import type { Dict } from './en'
import { vi } from './vi'

/** To add a language: write its file, then add it here. The type checker lists anything missing. */
export const languages = {
  en: { label: 'EN', name: 'English', dict: en },
  vi: { label: 'VI', name: 'Tiếng Việt', dict: vi },
}
export type Lang = keyof typeof languages
const KEY = 'aof-lang'
const isLang = (x: string | null): x is Lang => !!x && x in languages

function initial(): Lang {
  const url = new URLSearchParams(location.search).get('lang')
  if (isLang(url)) return url
  try {
    const saved = localStorage.getItem(KEY)
    if (isLang(saved)) return saved
  } catch {
    /* storage blocked: fall through */
  }
  return 'en'
}

let lang = initial()
const subs = new Set<() => void>()

function apply() {
  const { meta } = languages[lang].dict
  document.documentElement.lang = lang
  document.title = meta.title
  document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
}
apply()

export function setLang(next: Lang) {
  if (next === lang) return
  lang = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* storage blocked: the choice lasts for this visit */
  }
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', next)
    history.replaceState(history.state, '', url)
  }
  apply()
  subs.forEach((f) => f())
}

export const useLang = (): Lang =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => lang,
  )
export const useT = (): Dict => languages[useLang()].dict
