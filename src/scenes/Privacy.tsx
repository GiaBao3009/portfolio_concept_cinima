import { useEffect, useRef } from 'react'
import { contacts } from '../content'
import { useT } from '../i18n'
import { setAnswer, useAnswer } from '../lib/consent'
import { setState, useStore } from '../lib/store'

const email = contacts.find((c) => c.href?.startsWith('mailto:'))!

/** The privacy note, set as the credits at the end of a film: what on the left, who or how on the right. */
export default function Privacy() {
  const open = useStore((s) => s.privacy)
  const answer = useAnswer()
  const { privacy: t, consent, nav } = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const close = () => setState({ privacy: false })

  useEffect(() => {
    if (!open) return
    const el = ref.current!
    const root = document.documentElement
    el.showModal()
    el.scrollTop = 0
    root.classList.add('is-locked')
    return () => {
      el.close()
      root.classList.remove('is-locked')
    }
  }, [open])

  return (
    <dialog className="pv" ref={ref} onClose={close} aria-labelledby="pv-title">
      <div className="bd-bar">
        <button className="bd-close" onClick={close}>
          {nav.close}
        </button>
      </div>
      <div className="pv-roll">
        <h2 id="pv-title">{t.title}</h2>
        <p className="pv-lede">{t.lede}</p>
        <dl>
          {t.credits.map(([what, how]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>{how}</dd>
            </div>
          ))}
          <div>
            <dt>{t.host[0]}</dt>
            <dd>
              {t.host[1]}{' '}
              <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer">
                {t.host[2]}
              </a>
            </dd>
          </div>
          <div>
            <dt>{t.ask}</dt>
            <dd>
              <a href={email.href!}>{email.value}</a>
            </dd>
          </div>
        </dl>
        <section className="pv-choice" aria-labelledby="pv-choice">
          <h3 id="pv-choice">{t.choice}</h3>
          <p role="status">{t.state[answer ?? 'none']}</p>
          <div>
            <button aria-pressed={answer === 'no'} onClick={() => setAnswer('no')}>
              {consent.no}
            </button>
            <button aria-pressed={answer === 'yes'} onClick={() => setAnswer('yes')}>
              {consent.yes}
            </button>
          </div>
        </section>
        <p className="pv-date">{t.updated}</p>
      </div>
    </dialog>
  )
}
