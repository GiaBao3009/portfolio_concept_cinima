import { useT } from '../i18n'

export const cueAt = (cues: readonly number[], time: number) => cues.reduce((k, c, i) => (time >= c ? i : k), 0)

/** The running time of a video, cut at its captions. Each piece is a button that jumps there. */
export default function CueBar({ cues, length, time, captions, onSeek }: { cues: readonly number[]; length: number; time: number; captions: string[]; onSeek: (s: number) => void }) {
  const { works } = useT()
  return (
    <div className="cuebar">
      {cues.map((from, i) => {
        const to = cues[i + 1] ?? length
        const done = Math.min(1, Math.max(0, (time - from) / (to - from)))
        return (
          <button key={from} style={{ flexGrow: to - from }} aria-label={`${works.jump}: ${captions[i]}`} title={captions[i]} onClick={() => onSeek(from + 0.05)}>
            <i style={{ transform: `scaleX(${done})` }} />
          </button>
        )
      })}
    </div>
  )
}
