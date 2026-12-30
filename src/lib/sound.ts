/** Synthesised projector. Nothing is created until the visitor turns sound on. */
let ctx: AudioContext | null = null
let master: GainNode | null = null

function build() {
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // One second of 24 shutter ticks over soft motor noise, looped.
  const sr = ctx.sampleRate
  const buf = ctx.createBuffer(1, sr, sr)
  const d = buf.getChannelData(0)
  let low = 0
  for (let i = 0; i < sr; i++) {
    const t = ((i / sr) * 24) % 1
    low += ((Math.random() * 2 - 1) - low) * 0.06
    const tick = Math.exp(-t * 26) * (Math.random() * 2 - 1) * 0.5
    const tock = t > 0.45 ? Math.exp(-(t - 0.45) * 40) * (Math.random() * 2 - 1) * 0.22 : 0
    d[i] = low * 0.5 + tick + tock
  }
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.loop = true
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 1500
  const g = ctx.createGain()
  g.gain.value = 0.22
  src.connect(lp).connect(g).connect(master)
  src.start()
}

export function setSound(on: boolean) {
  if (on && !ctx) build()
  if (!ctx || !master) return
  if (on) void ctx.resume()
  master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.25)
}

export function blip(freq = 1000, len = 0.07, vol = 0.12) {
  if (!ctx || !master) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.frequency.value = freq
  g.gain.setValueAtTime(vol, ctx.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + len)
  o.connect(g).connect(master)
  o.start()
  o.stop(ctx.currentTime + len)
}

/** Two pieces of wood meeting: a hard burst of noise that is gone at once. Silent unless sound is on. */
export function clap() {
  if (!ctx || !master) return
  const len = Math.floor(ctx.sampleRate * 0.16)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 11)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const wood = ctx.createBiquadFilter()
  wood.type = 'bandpass'
  wood.frequency.value = 1700
  wood.Q.value = 0.8
  const g = ctx.createGain()
  g.gain.value = 0.7
  src.connect(wood).connect(g).connect(master)
  // The arm needs a moment to come down.
  src.start(ctx.currentTime + 0.1)
}
