const HEAD = `precision highp float;uniform vec2 R;uniform float T;uniform vec2 M;uniform float V;uniform float P;uniform vec4 Q;uniform sampler2D A;uniform sampler2D B;uniform vec2 AR;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
`

/** What a shader can be told each frame. y runs down the screen, as in CSS. */
export interface Uniforms {
  /** Point of interest, 0 to 1. */ m?: [number, number]
  /** Speed. */ v?: number
  /** Progress. */ p?: number
  /** A rectangle in CSS pixels: x, y, width, height. */ q?: [number, number, number, number]
}

/** Minimal full-canvas fragment shader with up to two pictures (A and B). Null where WebGL is missing. */
export function shader(c: HTMLCanvasElement, frag: string) {
  const g = c.getContext('webgl', { antialias: false })
  if (!g) return null
  const prog = g.createProgram()!
  const add = (type: number, src: string) => {
    const s = g.createShader(type)!
    g.shaderSource(s, src)
    g.compileShader(s)
    if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) console.error(g.getShaderInfoLog(s))
    g.attachShader(prog, s)
  }
  add(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')
  add(g.FRAGMENT_SHADER, HEAD + frag)
  g.linkProgram(prog)
  g.useProgram(prog)
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  const loc = g.getAttribLocation(prog, 'a')
  g.enableVertexAttribArray(loc)
  g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)
  const at = (n: string) => g.getUniformLocation(prog, n)
  const U = { R: at('R'), T: at('T'), M: at('M'), V: at('V'), P: at('P'), Q: at('Q'), AR: at('AR') }
  const ratio = [1.5, 1.5]
  for (const i of [0, 1]) {
    g.uniform1i(at(i ? 'B' : 'A'), i)
    g.activeTexture(g.TEXTURE0 + i)
    g.bindTexture(g.TEXTURE_2D, g.createTexture())
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v)
  }
  return {
    picture(i: 0 | 1, src: HTMLVideoElement | HTMLImageElement) {
      g.activeTexture(g.TEXTURE0 + i)
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, src)
      ratio[i] = src instanceof HTMLVideoElement ? src.videoWidth / src.videoHeight : src.naturalWidth / src.naturalHeight
    },
    draw({ m = [0.5, 0.5], v = 0, p = 0, q = [0, 0, 1, 1] }: Uniforms) {
      const dpr = Math.min(devicePixelRatio, 1.5)
      const w = Math.round(c.clientWidth * dpr)
      const hh = Math.round(c.clientHeight * dpr)
      if (c.width !== w || c.height !== hh) {
        c.width = w
        c.height = hh
        g.viewport(0, 0, w, hh)
      }
      g.uniform2f(U.R, w, hh)
      g.uniform1f(U.T, performance.now() / 1000)
      g.uniform2f(U.M, m[0], m[1])
      g.uniform1f(U.V, v)
      g.uniform1f(U.P, p)
      g.uniform4f(U.Q, q[0] * dpr, q[1] * dpr, q[2] * dpr, q[3] * dpr)
      g.uniform2f(U.AR, ratio[0], ratio[1])
      g.drawArrays(g.TRIANGLES, 0, 3)
    },
    /** Hands the context back once the canvas has left the page. */
    free: () => setTimeout(() => c.isConnected || g.getExtension('WEBGL_lose_context')?.loseContext()),
  }
}
