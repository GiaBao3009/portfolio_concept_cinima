import { shader } from './gl'
import { blip } from './sound'

/** The film frame that catches fire: which video, where it is on screen, and where it was touched. */
export interface Spark {
  video: HTMLVideoElement
  rect: DOMRect
  x: number
  y: number
  /** When it caught, which also tells one fire from the next. */
  when: number
}

// Q is where the frame is right now. Outside it, and inside the hole, the canvas is clear.
const BURN = `void main(){vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec2 l=px-Q.xy;
if(l.x<0.||l.y<0.||l.x>Q.z||l.y>Q.w){gl_FragColor=vec4(0.);return;}
vec3 a=texture2D(A,vec2(l.x/Q.z,l.y*AR.x/Q.z)).rgb;
vec2 k=vec2(R.x/R.y,1.);vec2 u=px/R*k;float d=distance(u,M*k);
float f=fbm(u*4.5)*.55+fbm(u*17.)*.12;float e=P*(k.x+1.75)-.08-d-f*.9;
float hole=smoothstep(0.,.02,e);float hot=smoothstep(-.10,0.,e)*(1.-hole);
a*=1.-smoothstep(-.34,-.05,e)*.96;
a+=vec3(.851,.604,.239)*pow(hot,1.6)*1.02+vec3(.612,.204,.169)*smoothstep(-.17,-.05,e)*(1.-smoothstep(-.05,.02,e))*.6;
float glow=(1.-smoothstep(0.,.12,e))*hole*.35;
gl_FragColor=vec4(a*(1.-hole)+vec3(1.,.93,.8)*glow,1.-hole*(1.-glow));}`

const GROW = 420
const BURNING = 1150

/**
 * The frame comes forward until it fills the window, then burns through from where it was touched.
 * `caught` fires when the window is covered, so whatever is underneath can be put in place.
 */
export function burn(canvas: HTMLCanvasElement, { video, rect, x, y }: Spark, caught: () => void, done: () => void) {
  const s = shader(canvas, BURN)
  const end = () => {
    caught()
    done()
  }
  if (!s || video.readyState < 2) {
    end()
    return () => {}
  }
  s.picture(0, video)
  const ratio = video.videoWidth / video.videoHeight
  let raf = 0
  let covered = false
  const t0 = performance.now()
  const step = (now: number) => {
    const t = Math.max(0, now - t0)
    const g = Math.min(1, t / GROW)
    const k = g < 0.5 ? 4 * g ** 3 : 1 - (2 - 2 * g) ** 3 / 2
    const w = Math.max(innerWidth, innerHeight * ratio)
    const mix = (a: number, b: number) => a + (b - a) * k
    s.draw({
      q: [mix(rect.left, (innerWidth - w) / 2), mix(rect.top, 0), mix(rect.width, w), mix(rect.height, innerHeight)],
      m: [x / innerWidth, y / innerHeight],
      p: Math.max(0, (t - GROW) / BURNING) ** 1.35,
    })
    if (g === 1 && !covered) {
      covered = true
      caught()
      blip(90, 0.4, 0.3)
    }
    if (t < GROW + BURNING) raf = requestAnimationFrame(step)
    else done()
  }
  step(t0)
  raf = requestAnimationFrame(step)
  return () => {
    cancelAnimationFrame(raf)
    s.free()
  }
}
