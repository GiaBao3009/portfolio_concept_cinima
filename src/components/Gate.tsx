import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { shader } from '../lib/gl'
import { isCalm } from '../lib/store'

// The film strip as the projector sees it: frame A, a black line, frame B. P is how far it has been pulled,
// V is how hard. Each column loses its grip on the sprockets by a different amount.
const GATE = `vec3 pic(sampler2D s,float ar,vec2 u){float r=R.x/R.y;vec2 k=r>ar?vec2(1.,ar/r):vec2(r/ar,1.);return texture2D(s,vec2((u.x-.5)*k.x+.5,u.y*k.y)).rgb;}
void main(){vec2 u=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R;float col=floor(u.x*26.);float j=h(vec2(col,3.))-.5;
float y=u.y+P*1.05+j*V*.62;float cell=floor(y/1.05);float l=y-cell*1.05;vec2 q=vec2(u.x+j*V*.035,l);
vec3 c=cell<.5?pic(A,AR.x,q):pic(B,AR.y,q);
c*=(1.-smoothstep(.994,1.,l))*(1.-.4*V*step(.25,j));c*=1.-V*.25*h(u*R+T);gl_FragColor=vec4(c,1.);}`

interface Props {
  videos: RefObject<(HTMLVideoElement | null)[]>
  posters: string[]
  /** How many frames the film has been pulled so far: 1.5 is halfway from the second to the third. */
  at: RefObject<number>
  active: boolean
}

/** Lies over the film and takes its place only while the film is slipping: between reels, or when scrolled hard. */
export default function Gate({ videos, posters, at, active }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const key = posters.join('|')
  useEffect(() => {
    if (!active || isCalm()) return
    const c = ref.current!
    const s = shader(c, GATE)
    if (!s) return
    const stills = key.split('|').map((src) => Object.assign(new Image(), { src }))
    const source = (k: number) => {
      const v = videos.current[k]
      return v && v.readyState >= 2 && v.currentTime > 0 ? v : stills[k]?.naturalWidth ? stills[k] : null
    }
    let raf = 0
    let last = performance.now()
    let seen = scrollY
    let speed = 0
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const dy = Math.abs(scrollY - seen)
      seen = scrollY
      speed *= Math.exp(-dt * 5)
      const p = at.current
      // A jump, such as a link in the menu, is not a pull. Nor is the opening, before the film is in place.
      if (p >= 0 && dy < 500) speed = Math.min(1.2, speed + dy * 0.0013)
      const k = Math.min(stills.length - 1, Math.max(0, Math.floor(p + 0.001)))
      const f = Math.max(0, p - k)
      const slip = Math.min(1, Math.max(0, speed - 0.14))
      const on = p >= 0 && (f > 0.002 || slip > 0.004)
      const a = on && source(k)
      const b = on && source(Math.min(stills.length - 1, k + 1))
      c.style.visibility = a && b ? 'visible' : 'hidden'
      if (!a || !b) return
      s.picture(0, a)
      s.picture(1, b)
      s.draw({ p: f, v: slip })
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      c.style.visibility = 'hidden'
      s.free()
    }
  }, [active, at, key, videos])
  return <canvas className="wo-gate" ref={ref} aria-hidden="true" />
}
