import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import portraitUrl from '../assets/portrait.webp'
import { pointer, reducedMotion } from '../lib/scroll'

/**
 * The hero portrait, drawn in beads. The photograph is sampled on a hex grid; each bead takes
 * its size and colour from the picture, so the face reads the way a halftone print does. The
 * beads fly in and assemble, part around the pointer (showing the photo's true colours where
 * they do) and burst from a click, on the same springs as the SK monogram in the footer.
 */

// where the face sits in the photograph, and where it should land in the window (x right, y down)
const FOCUS = { x: 0.545, y: 0.53 }
const ANCHOR = { x: 0.5, y: 0.44 }

const DEEP = [0.03, 0.06, 0.012]
const MOSS = [0.15, 0.31, 0.03]
const LIME = [0.776, 1.0, 0.24]
const BONE = [0.95, 1.0, 0.84]

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** dark → moss → lime → bone, by brightness */
function ramp(l: number, out: Float32Array, o: number) {
  const a = smooth(0, 0.36, l)
  const b = smooth(0.28, 0.74, l)
  const c = smooth(0.76, 1, l) * 0.85
  for (let k = 0; k < 3; k++) {
    let v = DEEP[k] + (MOSS[k] - DEEP[k]) * a
    v += (LIME[k] * 0.9 - v) * b
    v += (BONE[k] - v) * c
    out[o + k] = v
  }
}

type Beads = {
  n: number
  cell: number
  home: Float32Array // x, y in CSS px from the centre, y up
  base: Float32Array // resting diameter
  duo: Float32Array
  truth: Float32Array
  delay: Float32Array
  ang: Float32Array
  rad: Float32Array
  spin: Float32Array
}

function buildBeads(img: HTMLImageElement, w: number, h: number): Beads {
  const cols = Math.round(Math.min(70, Math.max(38, w / 5.6)))
  const cell = w / cols
  const rowH = cell * 0.866
  const rows = Math.ceil(h / rowH) + 1

  // the part of the photo this window shows: cover fit, a little tighter on wide windows
  const imgAspect = img.naturalWidth / img.naturalHeight
  const viewAspect = w / h
  let winW = viewAspect > imgAspect ? 1 : viewAspect / imgAspect
  let winH = viewAspect > imgAspect ? imgAspect / viewAspect : 1
  const zoom = 1 + 0.16 * smooth(0.45, 0.68, viewAspect)
  winW /= zoom
  winH /= zoom
  const ox = Math.min(1 - winW, Math.max(0, FOCUS.x - ANCHOR.x * winW))
  const oy = Math.min(1 - winH, Math.max(0, FOCUS.y - ANCHOR.y * winH))

  // resample that part of the photo at about two pixels per bead
  const sw = cols * 2
  const sh = Math.max(2, Math.round((h / cell) * 2))
  const cv = document.createElement('canvas')
  cv.width = sw
  cv.height = sh
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, ox * img.naturalWidth, oy * img.naturalHeight, winW * img.naturalWidth, winH * img.naturalHeight, 0, 0, sw, sh)
  const px = ctx.getImageData(0, 0, sw, sh).data

  const n = cols * rows
  const home = new Float32Array(n * 2)
  const base = new Float32Array(n)
  const duo = new Float32Array(n * 3)
  const truth = new Float32Array(n * 3)
  const delay = new Float32Array(n)
  const ang = new Float32Array(n)
  const rad = new Float32Array(n)
  const spin = new Float32Array(n)
  const lum = new Float32Array(n)

  let i = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++, i++) {
      const x = (c + (r % 2 ? 0.75 : 0.25)) * cell
      const y = (r + 0.5) * rowH
      home[i * 2] = x - w / 2
      home[i * 2 + 1] = h / 2 - y
      const sx = Math.min(sw - 1, Math.max(0, Math.floor((x / w) * sw)))
      const sy = Math.min(sh - 1, Math.max(0, Math.floor((y / h) * sh)))
      const o = (sy * sw + sx) * 4
      const rr = px[o] / 255
      const gg = px[o + 1] / 255
      const bb = px[o + 2] / 255
      truth[i * 3] = rr
      truth[i * 3 + 1] = gg
      truth[i * 3 + 2] = bb
      lum[i] = 0.299 * rr + 0.587 * gg + 0.114 * bb
    }
  }

  // stretch the contrast over what is actually in frame
  const sorted = Float32Array.from(lum).sort()
  const lo = sorted[Math.floor(n * 0.02)]
  const hi = sorted[Math.floor(n * 0.985)]

  const narrow = 1 - smooth(0.45, 0.6, viewAspect)
  const fx = (ANCHOR.x - 0.5) * w
  const fy = (0.5 - ANCHOR.y) * h
  for (i = 0; i < n; i++) {
    const hx = home[i * 2]
    const hy = home[i * 2 + 1]
    let l = Math.pow(Math.min(1, Math.max(0, (lum[i] - lo) / (hi - lo || 1))), 0.92)
    // the surroundings fall back so the face leads; the base settles into the dark for the headline
    const edge = smooth(0.24, 0.6, Math.hypot(((hx - fx) / h) * 1.5, (hy - fy) / h))
    l *= 1 - 0.5 * edge
    l *= 0.25 + 0.75 * smooth(-0.5, -0.12, hy / h)
    // in a narrow (phone) window the intro copy sits over the upper right: quieten it there
    l *= 1 - 0.6 * narrow * smooth(0.25, 0.7, hx / w + 0.5) * (1 - smooth(0.4, 0.52, 0.5 - hy / h))
    ramp(l, duo, i * 3)
    base[i] = cell * (0.3 + 0.78 * Math.pow(l, 0.8))
    // assemble from the face outwards
    delay[i] = Math.min(0.62, Math.hypot(hx - fx, hy - fy) / h) * 0.9 + Math.random() * 0.12
    ang[i] = Math.random() * Math.PI * 2
    rad[i] = h * (0.18 + Math.random() * 0.55)
    spin[i] = (0.5 + Math.random() * 0.9) * (Math.random() < 0.5 ? -1 : 1)
  }
  return { n, cell, home, base, duo, truth, delay, ang, rad, spin }
}

const vert = /* glsl */ `
attribute vec2 aPos;
attribute float aSize;
attribute float aMix;
attribute vec3 aDuo;
attribute vec3 aTruth;
uniform vec2 uHalf;
varying vec2 vUv;
varying vec3 vCol;
varying float vSize;
void main() {
  vUv = uv;
  vSize = aSize;
  vCol = mix(aDuo, aTruth, aMix);
  gl_Position = vec4((aPos + position.xy * aSize) / uHalf, 0.0, 1.0);
}`

// each bead is a flat square shaded as a glossy sphere
const frag = /* glsl */ `
precision highp float;
uniform float uDpr;
varying vec2 vUv;
varying vec3 vCol;
varying float vSize;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  vec3 n = vec3(p, sqrt(1.0 - r2));
  vec3 light = normalize(vec3(-0.45, 0.62, 0.64));
  float diff = max(dot(n, light), 0.0);
  float spec = pow(max(reflect(-light, n).z, 0.0), 22.0);
  float bright = dot(vCol, vec3(0.299, 0.587, 0.114));
  vec3 col = vCol * (0.46 + 0.7 * diff) + vec3(1.0, 1.0, 0.9) * spec * (0.08 + 0.42 * bright);
  float aa = 2.4 / max(vSize * uDpr, 1.0);
  gl_FragColor = vec4(col, 1.0 - smoothstep(1.0 - aa, 1.0, r));
  #include <colorspace_fragment>
}`

const K = 62
const C = 10.5

function Portrait({ img, go }: { img: HTMLImageElement; go: boolean }) {
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const dpr = useThree((s) => s.viewport.dpr)
  const w = Math.round(size.width)
  const h = Math.round(size.height)
  const touch = useMemo(() => window.matchMedia('(hover: none)').matches, [])

  const beads = useMemo(() => (w > 8 && h > 8 ? buildBeads(img, w, h) : null), [img, w, h])

  // live state, rebuilt with the grid
  const sim = useMemo(() => {
    if (!beads) return null
    const { n } = beads
    return { pos: new Float32Array(n * 2), vel: new Float32Array(n * 2), size: new Float32Array(n), mix: new Float32Array(n), placed: false }
  }, [beads])

  const mesh = useMemo(() => {
    if (!beads || !sim) return null
    const quad = new THREE.PlaneGeometry(1, 1)
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = quad.index
    geo.setAttribute('position', quad.getAttribute('position'))
    geo.setAttribute('uv', quad.getAttribute('uv'))
    const dyn = (arr: Float32Array, item: number) => {
      const a = new THREE.InstancedBufferAttribute(arr, item)
      a.setUsage(THREE.DynamicDrawUsage)
      return a
    }
    geo.setAttribute('aPos', dyn(sim.pos, 2))
    geo.setAttribute('aSize', dyn(sim.size, 1))
    geo.setAttribute('aMix', dyn(sim.mix, 1))
    geo.setAttribute('aDuo', new THREE.InstancedBufferAttribute(beads.duo, 3))
    geo.setAttribute('aTruth', new THREE.InstancedBufferAttribute(beads.truth, 3))
    geo.instanceCount = beads.n
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uHalf: { value: new THREE.Vector2(w / 2, h / 2) }, uDpr: { value: 1 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    const m = new THREE.Mesh(geo, mat)
    m.frustumCulled = false
    return m
  }, [beads, sim, w, h])

  useEffect(
    () => () => {
      if (!mesh) return
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
    [mesh],
  )

  const clock = useRef({ t: 0, form: reducedMotion() ? 1 : 0, lens: 0, lx: 0, ly: 0 })
  const burst = useRef<{ x: number; y: number } | null>(null)

  // pointer position in the window's own pixel space (centre origin, y up)
  const local = (cx: number, cy: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    const u = (cx - rect.left) / rect.width
    const v = (cy - rect.top) / rect.height
    return { x: (u - 0.5) * w, y: (0.5 - v) * h, inside: u > -0.1 && u < 1.1 && v > -0.06 && v < 1.06 }
  }

  useEffect(() => {
    const down = (e: PointerEvent) => {
      const p = local(e.clientX, e.clientY)
      if (p.inside) burst.current = { x: p.x, y: p.y }
    }
    window.addEventListener('pointerdown', down)
    return () => window.removeEventListener('pointerdown', down)
  })

  useFrame((_, dtRaw) => {
    if (!beads || !sim || !mesh) return
    const dt = Math.min(dtRaw, 0.033)
    const s = clock.current
    s.t += dt
    if (go && s.form < 1) s.form = Math.min(1, s.form + dt / 2.4)
    const { n, cell, home, base, delay, ang, rad, spin } = beads
    const { pos, vel, size: sz, mix } = sim
    const form = s.form
    const formed = form >= 1

    // lens: under the pointer, or wandering on its own on touch screens
    let on = 0
    let tx = s.lx
    let ty = s.ly
    if (touch) {
      tx = Math.sin(s.t * 0.45) * w * 0.2
      ty = h * 0.06 + Math.sin(s.t * 0.31 + 1.3) * h * 0.16
      on = 0.75
    } else {
      const p = local(pointer.cx, pointer.cy)
      if (p.inside) {
        tx = p.x
        ty = p.y
        on = 1
      }
    }
    if (form < 0.9) on = 0
    const kp = 1 - Math.exp(-dt * 9)
    s.lx += (tx - s.lx) * kp
    s.ly += (ty - s.ly) * kp
    s.lens += (on - s.lens) * (1 - Math.exp(-dt * 5))
    const lens = s.lens
    const R = Math.min(h * 0.17, w * 0.34)
    const push = touch ? 0 : cell * 2.4 // on touch the lens only shows colour; a wandering gap would hide the face
    const kMix = 1 - Math.exp(-dt * 8)

    const b = burst.current
    burst.current = null
    const reach = h * 0.36

    for (let i = 0; i < n; i++) {
      const hx = home[i * 2]
      const hy = home[i * 2 + 1]
      if (!sim.placed) {
        // first frame: start out in the swirl (or in place, if motion is reduced)
        pos[i * 2] = formed ? hx : Math.cos(ang[i]) * rad[i] * 0.8
        pos[i * 2 + 1] = formed ? hy : Math.sin(ang[i]) * rad[i]
      }
      let x = pos[i * 2]
      let y = pos[i * 2 + 1]

      // where this bead wants to be
      let gx = hx
      let gy = hy
      let f = 1
      if (!formed) {
        f = smooth(delay[i], delay[i] + 0.34, form)
        const a = ang[i] + s.t * 0.5 * spin[i]
        const ox = Math.cos(a) * rad[i] * 0.8
        const oy = Math.sin(a) * rad[i]
        gx = ox + (hx - ox) * f
        gy = oy + (hy - oy) * f
      }

      let m = 0
      if (lens > 0.01) {
        const dx = x - s.lx
        const dy = y - s.ly
        const d = Math.hypot(dx, dy) || 1e-3
        if (d < R) {
          const k = 1 - d / R
          gx += (dx / d) * k * k * push * lens
          gy += (dy / d) * k * k * push * lens
        }
        m = (1 - smooth(R * 0.7, R * 1.9, Math.hypot(hx - s.lx, hy - s.ly))) * lens
      }
      mix[i] += (m - mix[i]) * kMix

      let vx = vel[i * 2]
      let vy = vel[i * 2 + 1]
      if (b) {
        const dx = x - b.x
        const dy = y - b.y
        const d = Math.hypot(dx, dy) || 1e-3
        const imp = Math.exp(-d / reach) * h * (1.5 + Math.random() * 1.2)
        vx += (dx / d) * imp
        vy += (dy / d) * imp
      }
      vx += ((gx - x) * K - vx * C) * dt
      vy += ((gy - y) * K - vy * C) * dt
      x += vx * dt
      y += vy * dt
      vel[i * 2] = vx
      vel[i * 2 + 1] = vy
      pos[i * 2] = x
      pos[i * 2 + 1] = y

      // size: from the photo, fuller where the true colours show, with a slow ripple running through
      const full = base[i] + (cell * 0.98 - base[i]) * mix[i] * 0.9
      const wave = 1 + 0.07 * Math.sin(s.t * 1.5 - hy * 0.022 + hx * 0.012)
      const fast = Math.min(0.5, Math.hypot(vx, vy) / (h * 1.2))
      sz[i] = full * (0.5 + 0.5 * f) * wave * (1 + fast)
    }
    sim.placed = true

    const geo = mesh.geometry as THREE.InstancedBufferGeometry
    geo.getAttribute('aPos').needsUpdate = true
    geo.getAttribute('aSize').needsUpdate = true
    geo.getAttribute('aMix').needsUpdate = true
    ;(mesh.material as THREE.ShaderMaterial).uniforms.uDpr.value = dpr
  })

  return mesh ? <primitive object={mesh} /> : null
}

export default function HeroShader({ active, go = true }: { active: boolean; go?: boolean }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    let dead = false
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => {
      if (!dead) setImg(im)
    }
    im.src = portraitUrl
    return () => {
      dead = true
    }
  }, [])

  return (
    <Canvas
      flat
      linear
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 2]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#0a0f05']} />
      {img && <Portrait img={img} go={go} />}
    </Canvas>
  )
}
