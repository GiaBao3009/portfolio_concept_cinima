import { useEffect, useRef } from 'react'
import { isCalm } from '../lib/store'

const SHOTS = ['life-sea', 'life-calico', 'reel', 'life-lamp', 'life-wires', 'doorway', 'life-grey', 'life-pot', 'stairs', 'life-coffee']

/** A film loop with one side and no last frame. Drag to turn it, scroll past to thread it. */
export default function FilmLoop() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = ref.current!
    let dead = false
    let clean = () => {}
    const start = async () => {
      const T = await import('three')
      const imgs = await Promise.all(
        SHOTS.map((s) => {
          const im = new Image()
          im.src = `/frames/${s}-s.webp`
          return im.decode().then(() => im)
        }),
      )
      if (dead) return
      // Film stock: pictures, perforations and frame lines painted into one texture.
      const FW = 400
      const H = 300
      const c = document.createElement('canvas')
      const holes = document.createElement('canvas')
      c.width = holes.width = FW * SHOTS.length
      c.height = holes.height = H
      const g = c.getContext('2d')!
      const a = holes.getContext('2d')!
      g.fillStyle = '#0c0b0a'
      g.fillRect(0, 0, c.width, H)
      a.fillStyle = '#fff'
      a.fillRect(0, 0, c.width, H)
      a.fillStyle = '#000'
      imgs.forEach((im, i) => {
        const w = FW - 22
        const h = H - 84
        const s = Math.max(w / im.width, h / im.height)
        g.drawImage(im, (im.width - w / s) / 2, (im.height - h / s) / 2, w / s, h / s, i * FW + 11, 42, w, h)
        for (let k = 0; k < 10; k++) {
          for (const y of [10, H - 32]) {
            a.beginPath()
            a.roundRect(i * FW + k * 40 + 11, y, 18, 22, 4)
            a.fill()
          }
        }
      })
      const map = new T.CanvasTexture(c)
      map.colorSpace = T.SRGBColorSpace
      const alpha = new T.CanvasTexture(holes)
      for (const t of [map, alpha]) {
        t.wrapS = T.RepeatWrapping
        t.anisotropy = 8
      }

      const R = 1.62
      const W = 0.46
      const NU = 320
      const NV = 12
      const pos: number[] = []
      const uv: number[] = []
      const idx: number[] = []
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * Math.PI * 2
        for (let j = 0; j <= NV; j++) {
          const v = (j / NV - 0.5) * 2 * W
          const r = R + v * Math.cos(u / 2) + 0.16 * Math.sin(u * 2)
          pos.push(r * Math.cos(u), r * Math.sin(u) * 0.92, v * Math.sin(u / 2) + 0.34 * Math.sin(u + 0.6))
          uv.push(i / NU, j / NV)
          if (i < NU && j < NV) {
            const p = i * (NV + 1) + j
            idx.push(p, p + NV + 1, p + 1, p + 1, p + NV + 1, p + NV + 2)
          }
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      const mat = new T.MeshPhysicalMaterial({
        map, alphaMap: alpha, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.32, metalness: 0.05,
        clearcoat: 0.7, clearcoatRoughness: 0.28, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.34,
      })
      const loop = new T.Mesh(geo, mat)
      const pivot = new T.Group()
      pivot.add(loop)
      const scene = new T.Scene()
      scene.add(pivot)
      const key = new T.DirectionalLight(0xf4efe4, 4.2)
      key.position.set(-3, 4, 4)
      const red = new T.DirectionalLight(0x9c342b, 5)
      red.position.set(4, -2, -2)
      const amber = new T.PointLight(0xd99a3d, 9)
      amber.position.set(1.8, 1.6, 1.4)
      scene.add(key, red, amber, new T.AmbientLight(0xffffff, 0.25))

      const cam = new T.PerspectiveCamera(32, 1, 0.1, 40)
      cam.position.z = 7.6
      const gl = new T.WebGLRenderer({ alpha: true, antialias: true })
      gl.setPixelRatio(Math.min(devicePixelRatio, 2))
      host.append(gl.domElement)
      const size = () => {
        gl.setSize(host.clientWidth, host.clientHeight)
        cam.aspect = host.clientWidth / host.clientHeight
        cam.updateProjectionMatrix()
      }
      size()
      const ro = new ResizeObserver(size)
      ro.observe(host)

      let ry = -0.5
      let rx = -0.62
      let vy = 0
      let vx = 0
      let held = false
      const calm = isCalm()
      const el = gl.domElement
      el.addEventListener('pointerdown', (e) => {
        held = true
        el.setPointerCapture(e.pointerId)
      })
      el.addEventListener('pointermove', (e) => {
        if (!held) return
        vy = e.movementX * 0.006
        vx = e.movementY * 0.006
      })
      for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => (held = false))
      let lastY = scrollY
      gl.setAnimationLoop(() => {
        const dy = scrollY - lastY
        lastY = scrollY
        ry += vy
        rx = Math.max(-1.3, Math.min(1.3, rx + vx))
        vy *= held ? 0.6 : 0.95
        vx *= held ? 0.6 : 0.92
        if (!calm) {
          if (!held) ry += 0.0022 + dy * 0.0009
          map.offset.x += 0.00035 + dy * 0.00012
        }
        pivot.rotation.set(rx, ry, 0.35)
        alpha.offset.x = map.offset.x
        gl.render(scene, cam)
      })
      clean = () => {
        gl.setAnimationLoop(null)
        ro.disconnect()
        geo.dispose()
        mat.dispose()
        map.dispose()
        alpha.dispose()
        gl.dispose()
        gl.domElement.remove()
      }
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect()
          void start()
        }
      },
      { rootMargin: '60%' },
    )
    io.observe(host)
    return () => {
      dead = true
      io.disconnect()
      clean()
    }
  }, [])
  return <div className="film-loop" ref={ref} aria-hidden="true" />
}
