import Scratches from './Scratches'

/** One second of countdown leader. Mount with a new key per number to restart the sweep. */
export default function Leader({ n, label }: { n: number | string; label: string }) {
  return (
    <div className="leader" role="img" aria-label={`${label}, ${n}`}>
      <div className="leader-gate">
        <div className="leader-sweep" key={`s${n}`} />
        <svg viewBox="-800 -500 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g fill="none" stroke="currentColor">
            <path d="M-1600 0H1600M0-1600V1600" strokeWidth="3" />
            <circle r="352" strokeWidth="7" />
            <circle r="318" strokeWidth="3" />
            <path d="M-760-460h70M-760-460v70M760-460h-70M760-460v70M-760 460h70M-760 460v-70M760 460h-70M760 460v-70" strokeWidth="3" />
          </g>
        </svg>
        <span className="leader-n" key={`n${n}`}>{n}</span>
      </div>
      <Scratches amount={2.2} dark />
      <Scratches amount={0.8} />
    </div>
  )
}
