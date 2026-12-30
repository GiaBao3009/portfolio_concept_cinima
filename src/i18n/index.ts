import { useSyncExternalStore } from 'react'
import { en } from './en'
import type { Dict } from './en'
import { vi } from './vi'
import { recall, remember } from '../lib/consent'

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
  const saved = recall(KEY)
  return isLang(saved) ? saved : 'en'
}

let lang = initial()
// Noted, not written: a link that asks for a language does not replace the one the visitor chose.
remember(KEY, lang, false)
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
  remember(KEY, next)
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
