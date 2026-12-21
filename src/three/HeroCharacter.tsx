import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import characterUrl from '../assets/character.webp'
import depthUrl from '../assets/character-depth.webp'
import { pointer, reducedMotion } from '../lib/scroll'

/**
 * The hero character. One still image, brought to life in the fragment shader: a relief map
 * shifts the near parts (head, hands) more than the far ones as the pointer moves, the irises
 * slide to follow the pointer, the lids blink, and the hands lift in a slow shrug. The whole
 * figure also leans a few degrees towards the pointer.
 *
 * With `beads`, the figure is built out of beads instead (the same springs as the SK monogram):
 * they swirl in and assemble, lift and lean with the figure, burst from a click, and clear away
 * under the pointer to show the smooth character underneath.
 */

// the source image, in its own pixels (y down)
const IMG_W = 1024
const IMG_H = 1536
const PAR_X = 30
const PAR_Y = 22
const HAND_L = { x: 140, y: 960 }
const HAND_R = { x: 890, y: 940 }
const HAND_RAD = { x: 190, y: 150 }
const CHEST = { x: 512, y: 800, rx: 330, ry: 300 }

/** What the figure is doing right now, shared by the smooth figure and its beads. */
type Live = {
  px: number
  py: number
  shrug: number
  breath: number
  form: number // 0 scattered .. 1 assembled
  lens: { x: number; y: number; r: number; on: number } // image pixels
}

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}`

const frag = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uDepth;
uniform vec2 uPar;     // pointer, -1..1 (x right, y down)
uniform vec2 uLookL;   // iris offsets in pixels
uniform vec2 uLookR;
uniform float uBlink;  // 0 open .. 1 closed
uniform float uShrug;  // pixels the hands lift
uniform float uBreath; // pixels the chest rises
uniform vec2 uFade;    // where the base dissolves, as a fraction of the height
uniform float uDim;    // brightness away from the lens (1 = no beads over it)
uniform vec3 uLens;    // x, y, radius: where the beads have cleared
uniform float uShow;
varying vec2 vUv;

const vec2 SIZE = vec2(${IMG_W}.0, ${IMG_H}.0);
const vec2 EYE_L = vec2(495.0, 484.0);
const vec2 RAD_L = vec2(31.0, 20.0);
const vec2 IRIS_L = vec2(497.5, 484.5);
const vec2 EYE_R = vec2(612.0, 511.0);
const vec2 RAD_R = vec2(28.0, 21.0);
const vec2 IRIS_R = vec2(602.5, 511.0);

vec4 tex(vec2 p) { return texture2D(uTex, vec2(p.x, SIZE.y - p.y) / SIZE); }
float relief(vec2 p) { return texture2D(uDepth, vec2(p.x, SIZE.y - p.y) / SIZE).r; }
float blob(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return exp(-dot(q, q)); }

// slide the iris inside its eye; the pull fades out before the lids
vec2 look(vec2 p, vec2 eye, vec2 rad, vec2 iris, vec2 off) {
  float inside = 1.0 - smoothstep(0.7, 1.05, length((p - eye) / rad));
  float pull = exp(-dot(p - iris, p - iris) / (17.0 * 17.0));
  return p - off * pull * inside;
}

// a lid that comes down over one eye and meets the lower lid in a soft arc
vec3 lid(vec3 col, vec2 p, vec2 eye, vec2 rad) {
  vec2 e = (p - eye) / rad;
  float cover = 1.0 - smoothstep(1.16, 1.42, length(e));
  float arc = 0.88 * sqrt(max(1.0 - e.x * e.x, 0.0));
  float edge = mix(-1.5, arc, uBlink);
  float closed = (1.0 - smoothstep(edge - 0.08, edge + 0.06, e.y)) * cover;
  // lid colour comes from the cheek just under the eye, so it keeps the face's shading
  vec3 skin = tex(vec2(p.x, eye.y + rad.y * 1.75)).rgb * 0.95;
  float across = 1.0 - smoothstep(0.92, 1.12, abs(e.x));
  float lash = (1.0 - smoothstep(0.05, 0.19, abs(e.y - edge))) * across * smoothstep(0.05, 0.4, uBlink);
  col = mix(col, skin, closed);
  return mix(col, vec3(0.1, 0.06, 0.04), lash * 0.9);
}

void main() {
  vec2 p0 = vec2(vUv.x, 1.0 - vUv.y) * SIZE;
  vec2 p = p0;

  // the hands lift, the chest rises
  float hands = blob(p, vec2(${HAND_L.x}.0, ${HAND_L.y}.0), vec2(${HAND_RAD.x}.0, ${HAND_RAD.y}.0)) + blob(p, vec2(${HAND_R.x}.0, ${HAND_R.y}.0), vec2(${HAND_RAD.x}.0, ${HAND_RAD.y}.0));
  p.y += uShrug * hands;
  p.y += uBreath * blob(p, vec2(${CHEST.x}.0, ${CHEST.y}.0), vec2(${CHEST.rx}.0, ${CHEST.ry}.0));

  // near parts travel further than far ones
  float d = relief(p);
  p -= uPar * (d - 0.3) * vec2(${PAR_X}.0, ${PAR_Y}.0);

  vec2 q = look(p, EYE_L, RAD_L, IRIS_L, uLookL);
  q = look(q, EYE_R, RAD_R, IRIS_R, uLookR);

  vec4 c = tex(q);
  vec3 col = c.rgb;
  if (uBlink > 0.001) {
    col = lid(col, p, EYE_L, RAD_L);
    col = lid(col, p, EYE_R, RAD_R);
  }

  // under the beads the figure is only a dark shape, except where they have cleared
  float clear = uLens.z > 0.0 ? 1.0 - smoothstep(uLens.z * 0.6, uLens.z, distance(p0, uLens.xy)) : 0.0;
  col *= mix(uDim, 1.0, clear);

  // the base settles into the dark, so the headline can sit over it
  float v = 1.0 - vUv.y;
  float sink = smoothstep(uFade.x, uFade.y, v);
  col *= mix(1.0, 0.25, sink);
  float a = c.a * (1.0 - smoothstep(mix(uFade.x, uFade.y, 0.35), uFade.y, v)) * uShow;

  gl_FragColor = vec4(col * a, a);
}`

function load(url: string) {
  const t = new THREE.TextureLoader().load(url)
  t.colorSpace = THREE.NoColorSpace
  t.minFilter = THREE.LinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = false
  return t
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function Figure({
  tilt,
  go,
  live,
  fade,
  beads,
}: {
  tilt: RefObject<HTMLDivElement | null>
  go: boolean
  live: Live
  fade: THREE.Vector2
  beads: boolean
}) {
  const gl = useThree((s) => s.gl)
  const still = useMemo(() => reducedMotion(), [])
  const touch = useMemo(() => window.matchMedia('(hover: none)').matches, [])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uTex: { value: load(characterUrl) },
          uDepth: { value: load(depthUrl) },
          uPar: { value: new THREE.Vector2() },
          uLookL: { value: new THREE.Vector2() },
          uLookR: { value: new THREE.Vector2() },
          uBlink: { value: 0 },
          uShrug: { value: 0 },
          uBreath: { value: 0 },
          uFade: { value: fade },
          uDim: { value: beads ? 0.13 : 1 },
          uLens: { value: new THREE.Vector3(0, 0, 0) },
          uShow: { value: 1 },
        },
        transparent: true,
        blending: THREE.NoBlending,
        depthTest: false,
        depthWrite: false,
      }),
    [fade, beads],
  )
  useEffect(
    () => () => {
      material.uniforms.uTex.value.dispose()
      material.uniforms.uDepth.value.dispose()
      material.dispose()
    },
    [material],
  )

  // the figure dissolves where the headline crosses it
  useEffect(() => {
    const measure = () => {
      if (window.scrollY > 8) return
      const head = document.querySelector('.hero-head .hero-line')
      const arch = document.querySelector('.hero-arch')
      // layout height, and the arch's base: neither is moved by the entrance animation
      const h = gl.domElement.clientHeight
      if (!head || !arch || h < 8) return
      const top = (head.getBoundingClientRect().top - (arch.getBoundingClientRect().bottom - h)) / h
      const start = Math.min(0.9, Math.max(0.45, top - 0.13))
      fade.set(start, Math.min(1, start + 0.2))
    }
    measure()
    const id = window.setTimeout(measure, 600)
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', measure)
    }
  }, [gl, fade, go])

  const s = useRef({ t: 0, lx: 0, ly: 0, blink: 0, nextBlink: 2.2, blinkAt: -1 })

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const st = s.current
    const u = material.uniforms
    if (still) {
      live.form = 1
      return
    }
    if (go) {
      st.t += dt
      live.form = Math.min(1, live.form + dt / 2.4)
    }

    // where to look: the pointer, or a slow wander on touch screens
    let tx = 0
    let ty = 0
    const box = gl.domElement.getBoundingClientRect()
    const lens = live.lens
    let lensOn = 0
    let lensX = lens.x
    let lensY = lens.y
    if (touch || pointer.cx < -999) {
      tx = Math.sin(st.t * 0.5) * 0.55
      ty = Math.sin(st.t * 0.37 + 1.1) * 0.35
      if (touch) {
        // no pointer to clear the beads, so a clearing drifts over the face by itself
        lensX = 545 + Math.sin(st.t * 0.42) * 170
        lensY = 520 + Math.sin(st.t * 0.29 + 1.3) * 210
        lensOn = 0.9
      }
    } else if (box.width > 8) {
      // measured from the face, so the eyes cross centre when the pointer does
      const fx = box.left + box.width * 0.54
      const fy = box.top + box.height * 0.32
      tx = Math.max(-1, Math.min(1, (pointer.cx - fx) / (window.innerWidth * 0.36)))
      ty = Math.max(-1, Math.min(1, (pointer.cy - fy) / (window.innerHeight * 0.4)))
      const lu = (pointer.cx - box.left) / box.width
      const lv = (pointer.cy - box.top) / box.height
      if (lu > -0.08 && lu < 1.08 && lv > -0.05 && lv < 1.05) {
        lensX = lu * IMG_W
        lensY = lv * IMG_H
        lensOn = 1
      }
    }
    const k = 1 - Math.exp(-dt * 5)
    live.px += (tx - live.px) * k
    live.py += (ty - live.py) * k
    const ke = 1 - Math.exp(-dt * 11)
    st.lx += (tx - st.lx) * ke
    st.ly += (ty - st.ly) * ke

    u.uPar.value.set(live.px, live.py)
    // the right eye already rests towards the nose, so it has less room that way
    u.uLookL.value.set(st.lx * 7, st.ly * 4.2)
    u.uLookR.value.set(st.lx < 0 ? st.lx * 3.5 : st.lx * 8.5, st.ly * 4.2)

    // blink now and then
    if (st.blinkAt < 0 && st.t > st.nextBlink) st.blinkAt = st.t
    if (st.blinkAt >= 0) {
      const b = (st.t - st.blinkAt) / 0.2
      st.blink = b >= 1 ? 0 : Math.sin(Math.PI * b)
      if (b >= 1) {
        st.blinkAt = -1
        st.nextBlink = st.t + 2.4 + Math.random() * 3.6
      }
    }
    u.uBlink.value = st.blink

    live.shrug = 5 + 5 * Math.sin(st.t * 1.15)
    live.breath = 2.4 * Math.sin(st.t * 1.6)
    u.uShrug.value = live.shrug
    u.uBreath.value = live.breath

    if (beads) {
      if (live.form < 0.97) lensOn = 0
      const kl = 1 - Math.exp(-dt * 10)
      lens.x += (lensX - lens.x) * kl
      lens.y += (lensY - lens.y) * kl
      lens.on += (lensOn - lens.on) * (1 - Math.exp(-dt * 6))
      u.uLens.value.set(lens.x, lens.y, lens.r * lens.on)
      u.uShow.value = smooth(0.3, 0.9, live.form)
    }

    // the whole figure leans a little with the pointer
    if (tilt.current) {
      tilt.current.style.transform = `perspective(900px) translate3d(${(live.px * 7).toFixed(2)}px, ${(live.py * 4).toFixed(2)}px, 0) rotateY(${(live.px * 4.5).toFixed(2)}deg) rotateX(${(-live.py * 3).toFixed(2)}deg)`
    }
  })

  return (
    <mesh frustumCulled={false} material={material} renderOrder={0}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}

/* ---------------------------------- beads --------------------------------- */

const beadVert = /* glsl */ `
attribute vec2 aPos;
attribute float aSize;
attribute vec3 aCol;
uniform vec2 uHalf;
varying vec2 vUv;
varying vec3 vCol;
varying float vSize;
varying float vV;
void main() {
  vUv = uv;
  vSize = aSize;
  vCol = aCol;
  vV = 0.5 - aPos.y / (2.0 * uHalf.y);
  gl_Position = vec4((aPos + position.xy * aSize) / uHalf, 0.0, 1.0);
}`

// each bead is a flat square shaded as a glossy sphere
const beadFrag = /* glsl */ `
precision highp float;
uniform float uDpr;
uniform vec2 uFade;
varying vec2 vUv;
varying vec3 vCol;
varying float vSize;
varying float vV;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  vec3 n = vec3(p, sqrt(1.0 - r2));
  vec3 light = normalize(vec3(-0.45, 0.62, 0.64));
  float diff = max(dot(n, light), 0.0);
  float spec = pow(max(reflect(-light, n).z, 0.0), 24.0);
  float bright = dot(vCol, vec3(0.299, 0.587, 0.114));
  vec3 col = vCol * (0.52 + 0.66 * diff) + vec3(1.0, 1.0, 0.92) * spec * (0.1 + 0.34 * bright);
  col *= mix(1.0, 0.25, smoothstep(uFade.x, uFade.y, vV));
  float aa = 2.4 / max(vSize * uDpr, 1.0);
  float a = (1.0 - smoothstep(1.0 - aa, 1.0, r)) * (1.0 - smoothstep(mix(uFade.x, uFade.y, 0.35), uFade.y, vV));
  gl_FragColor = vec4(col * a, a);
}`

type BeadSet = {
  n: number
  cell: number
  home: Float32Array // CSS px from the centre, y up
  base: Float32Array
  col: Float32Array
  depth: Float32Array
  lift: Float32Array // how much of the shrug this bead takes
  rise: Float32Array // how much of the breath
  delay: Float32Array
  ang: Float32Array
  rad: Float32Array
  spin: Float32Array
}

function pixels(img: HTMLImageElement, sw: number, sh: number) {
  const cv = document.createElement('canvas')
  cv.width = sw
  cv.height = sh
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, sw, sh)
  return ctx.getImageData(0, 0, sw, sh).data
}

function buildBeads(img: HTMLImageElement, depthImg: HTMLImageElement, w: number, h: number): BeadSet {
  const cols = Math.round(Math.min(84, Math.max(46, w / 6.1)))
  const cell = w / cols
  const rowH = cell * 0.866
  const rows = Math.ceil(h / rowH)
  const sw = cols * 2
  const sh = Math.max(2, Math.round((h / cell) * 2))
  const px = pixels(img, sw, sh)
  const dp = pixels(depthImg, sw, sh)

  const max = cols * rows
  const home = new Float32Array(max * 2)
  const base = new Float32Array(max)
  const col = new Float32Array(max * 3)
  const depth = new Float32Array(max)
  const lift = new Float32Array(max)
  const rise = new Float32Array(max)
  const delay = new Float32Array(max)
  const ang = new Float32Array(max)
  const rad = new Float32Array(max)
  const spin = new Float32Array(max)
  const blob = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))

  // the face, to assemble outwards from
  const fx = (540 / IMG_W - 0.5) * w
  const fy = (0.5 - 480 / IMG_H) * h

  let n = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c + (r % 2 ? 0.75 : 0.25)) * cell
      const y = (r + 0.5) * rowH
      const sx = Math.min(sw - 1, Math.floor((x / w) * sw))
      const sy = Math.min(sh - 1, Math.floor((y / h) * sh))
      const o = (sy * sw + sx) * 4
      const a = px[o + 3] / 255
      if (a < 0.45) continue
      const rr = px[o] / 255
      const gg = px[o + 1] / 255
      const bb = px[o + 2] / 255
      const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb
      // a touch more colour than the render, so the beads read as beads and not as blur
      col[n * 3] = Math.min(1, lum + (rr - lum) * 1.18)
      col[n * 3 + 1] = Math.min(1, lum + (gg - lum) * 1.18)
      col[n * 3 + 2] = Math.min(1, lum + (bb - lum) * 1.18)
      const hx = x - w / 2
      const hy = h / 2 - y
      home[n * 2] = hx
      home[n * 2 + 1] = hy
      base[n] = cell * (0.8 + 0.2 * lum) * (0.5 + 0.5 * smooth(0.45, 0.95, a))
      depth[n] = dp[o] / 255
      const ix = (x / w) * IMG_W
      const iy = (y / h) * IMG_H
      lift[n] = blob(ix, iy, HAND_L.x, HAND_L.y, HAND_RAD.x, HAND_RAD.y) + blob(ix, iy, HAND_R.x, HAND_R.y, HAND_RAD.x, HAND_RAD.y)
      rise[n] = blob(ix, iy, CHEST.x, CHEST.y, CHEST.rx, CHEST.ry)
      delay[n] = Math.min(0.6, Math.hypot(hx - fx, hy - fy) / h) * 0.9 + Math.random() * 0.12
      ang[n] = Math.random() * Math.PI * 2
      rad[n] = h * (0.12 + Math.random() * 0.4)
      spin[n] = (0.5 + Math.random() * 0.9) * (Math.random() < 0.5 ? -1 : 1)
      n++
    }
  }
  return { n, cell, home, base, col, depth, lift, rise, delay, ang, rad, spin }
}

const K = 62
const C = 10.5

function Beads({ img, depthImg, live, fade }: { img: HTMLImageElement; depthImg: HTMLImageElement; live: Live; fade: THREE.Vector2 }) {
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const dpr = useThree((s) => s.viewport.dpr)
  const w = Math.round(size.width)
  const h = Math.round(size.height)

  const set = useMemo(() => (w > 8 && h > 8 ? buildBeads(img, depthImg, w, h) : null), [img, depthImg, w, h])
  const sim = useMemo(() => {
    if (!set) return null
    return { pos: new Float32Array(set.n * 2), vel: new Float32Array(set.n * 2), size: new Float32Array(set.n), gone: new Float32Array(set.n), placed: false }
  }, [set])

  const mesh = useMemo(() => {
    if (!set || !sim) return null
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
    geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(set.col.subarray(0, set.n * 3), 3))
    geo.instanceCount = set.n
    const mat = new THREE.ShaderMaterial({
      vertexShader: beadVert,
      fragmentShader: beadFrag,
      uniforms: { uHalf: { value: new THREE.Vector2(w / 2, h / 2) }, uDpr: { value: 1 }, uFade: { value: fade } },
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    })
    const m = new THREE.Mesh(geo, mat)
    m.frustumCulled = false
    m.renderOrder = 1
    return m
  }, [set, sim, w, h, fade])

  useEffect(
    () => () => {
      if (!mesh) return
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
    [mesh],
  )

  const burst = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const box = gl.domElement.getBoundingClientRect()
      const u = (e.clientX - box.left) / box.width
      const v = (e.clientY - box.top) / box.height
      if (u > -0.1 && u < 1.1 && v > -0.05 && v < 1.05) burst.current = { x: (u - 0.5) * w, y: (0.5 - v) * h }
    }
    window.addEventListener('pointerdown', down)
    return () => window.removeEventListener('pointerdown', down)
  }, [gl, w, h])

  const clock = useRef(0)

  useFrame((_, dtRaw) => {
    if (!set || !sim || !mesh) return
    const dt = Math.min(dtRaw, 0.033)
    clock.current += dt
    const t = clock.current
    const { n, cell, home, base, depth, lift, rise, delay, ang, rad, spin } = set
    const { pos, vel, size: sz, gone } = sim
    const form = live.form
    const formed = form >= 1
    const scale = w / IMG_W

    // the clearing, in this canvas's own pixels
    const lens = live.lens
    const lx = (lens.x / IMG_W - 0.5) * w
    const ly = (0.5 - lens.y / IMG_H) * h
    const R = lens.r * scale
    const on = lens.on
    const kGone = 1 - Math.exp(-dt * 12)

    const b = burst.current
    burst.current = null
    const reach = h * 0.3

    const parX = live.px * PAR_X * scale
    const parY = live.py * PAR_Y * scale
    const shrug = live.shrug * scale
    const breath = live.breath * scale

    for (let i = 0; i < n; i++) {
      // where the figure has this bead right now: its place, plus the lean, the shrug and the breath
      const hx = home[i * 2] + parX * (depth[i] - 0.3)
      const hy = home[i * 2 + 1] - parY * (depth[i] - 0.3) + shrug * lift[i] + breath * rise[i]
      if (!sim.placed) {
        pos[i * 2] = formed ? hx : Math.cos(ang[i]) * rad[i] * 0.8
        pos[i * 2 + 1] = formed ? hy : Math.sin(ang[i]) * rad[i] - h * 0.08
      }
      let x = pos[i * 2]
      let y = pos[i * 2 + 1]

      let gx = hx
      let gy = hy
      let f = 1
      if (!formed) {
        f = smooth(delay[i], delay[i] + 0.34, form)
        const a = ang[i] + t * 0.5 * spin[i]
        const ox = Math.cos(a) * rad[i] * 0.8
        const oy = Math.sin(a) * rad[i] - h * 0.08
        gx = ox + (hx - ox) * f
        gy = oy + (hy - oy) * f
      }

      // under the pointer the beads step back and shrink away
      let g = 0
      if (on > 0.01) {
        const dx = hx - lx
        const dy = hy - ly
        const d = Math.hypot(dx, dy) || 1e-3
        g = (1 - smooth(R * 0.55, R * 1.02, d)) * on
        if (d < R * 1.5) {
          const k = 1 - d / (R * 1.5)
          gx += (dx / d) * k * k * cell * 2.2 * on
          gy += (dy / d) * k * k * cell * 2.2 * on
        }
      }
      gone[i] += (g - gone[i]) * kGone

      let vx = vel[i * 2]
      let vy = vel[i * 2 + 1]
      if (b) {
        const dx = x - b.x
        const dy = y - b.y
        const d = Math.hypot(dx, dy) || 1e-3
        const imp = Math.exp(-d / reach) * h * (1.4 + Math.random() * 1.2)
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

      const wave = 1 + 0.05 * Math.sin(t * 1.5 - hy * 0.022 + hx * 0.012)
      const fast = Math.min(0.4, Math.hypot(vx, vy) / (h * 1.2))
      sz[i] = base[i] * (0.45 + 0.55 * f) * wave * (1 + fast) * (1 - gone[i])
    }
    sim.placed = true

    const geo = mesh.geometry as THREE.InstancedBufferGeometry
    geo.getAttribute('aPos').needsUpdate = true
    geo.getAttribute('aSize').needsUpdate = true
    ;(mesh.material as THREE.ShaderMaterial).uniforms.uDpr.value = dpr
  })

  return mesh ? <primitive object={mesh} /> : null
}

function useImage(url: string, wanted: boolean) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!wanted) return
    let dead = false
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => {
      if (!dead) setImg(im)
    }
    im.src = url
    return () => {
      dead = true
    }
  }, [url, wanted])
  return img
}

export default function HeroCharacter({ active, go = true, beads = false }: { active: boolean; go?: boolean; beads?: boolean }) {
  const tilt = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => setShown(true), [])

  const fade = useMemo(() => new THREE.Vector2(0.8, 1), [])
  const live = useMemo<Live>(
    () => ({ px: 0, py: 0, shrug: 0, breath: 0, form: reducedMotion() ? 1 : 0, lens: { x: 540, y: 500, r: 178, on: 0 } }),
    [],
  )
  const img = useImage(characterUrl, beads)
  const depthImg = useImage(depthUrl, beads)

  return (
    <div ref={tilt} style={{ position: 'absolute', inset: 0, transformOrigin: '50% 85%', willChange: 'transform' }}>
      {shown && (
        <Canvas
          flat
          linear
          frameloop={active ? 'always' : 'never'}
          dpr={[1, 2]}
          gl={{ antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }}
          style={{ position: 'absolute', inset: 0 }}
        >
          <Figure tilt={tilt} go={go} live={live} fade={fade} beads={beads} />
          {beads && img && depthImg && <Beads img={img} depthImg={depthImg} live={live} fade={fade} />}
        </Canvas>
      )}
    </div>
  )
}
