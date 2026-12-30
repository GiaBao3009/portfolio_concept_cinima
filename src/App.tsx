import { useEffect, useLayoutEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { ProjectId } from './content'
import type { Spark } from './lib/burn'
import { useLang } from './i18n'
import { useLayout, useStore } from './lib/store'
import Consent from './components/Consent'
import Cursor from './components/Cursor'
import Nav from './components/Nav'
import Viewfinder from './components/Viewfinder'
import Awakening from './scenes/Awakening'
import Creator from './scenes/Creator'
import Journey from './scenes/Journey'
import Works from './scenes/Works'
import Connection from './scenes/Connection'
import Breakdown from './scenes/Breakdown'
import Privacy from './scenes/Privacy'

export default function App() {
  const layout = useLayout()
  const lang = useLang()
  const viewfinder = useStore((s) => s.viewfinder)
  const [open, setOpen] = useState<{ id: ProjectId | null; spark?: Spark }>({ id: null })

  // Before the scenes measure themselves.
  useLayoutEffect(() => {
    document.documentElement.dataset.layout = layout
  }, [layout])
  useEffect(() => {
    document.documentElement.classList.toggle('vf-on', viewfinder)
  }, [viewfinder])
  // Another language means other line breaks, so the scroll distances are measured again.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => live && ScrollTrigger.refresh())
    return () => void (live = false)
  }, [lang])

  return (
    <>
      <Nav />
      <Consent />
      <main>
        <Awakening />
        <Creator key={`c${layout}`} />
        <Journey key={`j${layout}`} />
        <Works key={`w${layout}`} onOpen={(id, spark) => setOpen({ id, spark })} covered={!!open.id} />
        <Connection key={`e${layout}`} />
      </main>
      <div className="grain" aria-hidden="true" />
      <Breakdown id={open.id} spark={open.spark} onChange={(id) => setOpen({ id })} />
      <Privacy />
      {viewfinder && <Viewfinder />}
      <Cursor />
    </>
  )
}
