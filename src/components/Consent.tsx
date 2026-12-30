import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { setAnswer, useAnswer } from '../lib/consent'
import { clap } from '../lib/sound'
import { isCalm, setState } from '../lib/store'

/** The clap, a moment to read the call, and the way out: see "clapperboard" in chrome.css. */
const LEAVE = 1500

/**
 * Asks whether the site may remember the language, on a clapperboard. Either answer claps it shut.
 * It waits until the opening has been seen: nothing is stored before the answer, so there is no hurry.
 */
export default function Consent() {
  const { consent: t, name } = useT()
  const answer = useAnswer()
  const [due, setDue] = useState(false)
  const [gone, setGone] = useState(answer !== null)

  useEffect(() => {
    if (gone) return
    const on = () => {
      if (scrollY < innerHeight) return
      setDue(true)
      removeEventListener('scroll', on)
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [gone])

  useEffect(() => {
    if (!answer) return
    const id = setTimeout(() => setGone(true), isCalm() ? 0 : LEAVE)
    return () => clearTimeout(id)
  }, [answer])

  const say = (a: 'yes' | 'no') => {
    clap()
    setAnswer(a)
  }

  if (gone || !due) return null
  return (
    <aside className={`slate ${answer ? 'is-shut' : ''}`} aria-label={t.label} inert={!!answer}>
      <div className="sl-arm" aria-hidden="true" />
      <div className="sl-bar" aria-hidden="true" />
      <div className="sl-board">
        <dl>
          <div>
            <dt>{t.film}</dt>
            <dd>The Art of Frame</dd>
          </div>
          <div>
            <dt>{t.director}</dt>
            <dd>{name.short}</dd>
          </div>
        </dl>
        <p>
          {t.body}{' '}
          <button onClick={() => setState({ privacy: true })}>{t.more}</button>
        </p>
        <div className="sl-answers">
          <button onClick={() => say('no')}>{t.no}</button>
          <button className="sl-yes" onClick={() => say('yes')}>
            {t.yes}
          </button>
        </div>
        {answer && <b>{t.call[answer]}</b>}
      </div>
    </aside>
  )
}
