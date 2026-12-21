import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { stack } from '../content'
import { pointer } from '../lib/scroll'
import { useWarmup, WarmFrames } from '../lib/warmup'
import { posterFontsReady } from './posters'

export type StackState = { enter: number; progress: number }

const INK = '#0a0b08'
const LIME = '#c6ff3d'
const BONE = '#ecebe2'

// shared materials
const lime = new THREE.MeshStandardMaterial({ color: LIME, emissive: LIME, emissiveIntensity: 0.28, roughness: 0.45, metalness: 0, envMapIntensity: 0.25, toneMapped: false })
const bone = new THREE.MeshStandardMaterial({ color: BONE, emissive: BONE, emissiveIntensity: 0.2, roughness: 0.5, envMapIntensity: 0.25, toneMapped: false })
const glass = new THREE.MeshPhysicalMaterial({
  color: '#ffffff',
  transmission: 1,
  thickness: 0.35,
  roughness: 0.03,
  ior: 1.28,
  dispersion: 1.6,
  attenuationColor: new THREE.Color('#b4f02c'),
  attenuationDistance: 4,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.5,
})

/* ---------- drawing helpers ---------- */

type P2 = [number, number]

/** A round-capped line between two points on the icon plane. */
function Stroke({ a, b, r = 0.045, mat = lime, z = 0 }: { a: P2; b: P2; r?: number; mat?: THREE.Material; z?: number }) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]} material={mat}>
      <capsuleGeometry args={[r, Math.hypot(dx, dy), 6, 14]} />
    </mesh>
  )
}

function Dot({ p, r = 0.085, mat = bone, z = 0 }: { p: P2; r?: number; mat?: THREE.Material; z?: number }) {
  return (
    <mesh position={[p[0], p[1], z]} material={mat}>
      <sphereGeometry args={[r, 20, 20]} />
    </mesh>
  )
}

function Tube({ points, r = 0.04, mat = lime }: { points: [number, number, number][]; r?: number; mat?: THREE.Material }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), [points])
  return (
    <mesh material={mat}>
      <tubeGeometry args={[curve, 90, r, 10, false]} />
    </mesh>
  )
}

function Extruded({ shape, depth = 0.08, mat = lime, ...rest }: { shape: THREE.Shape; depth?: number; mat?: THREE.Material; position?: [number, number, number]; scale?: number }) {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 24 }), [shape, depth])
  return <mesh geometry={geo} material={mat} {...rest} />
}

/* ---------- the icons (original marks, one idea per tool) ---------- */

// markup: angle brackets around a slash
const html = (
  <>
    <Stroke a={[-0.2, 0.22]} b={[-0.42, 0]} />
    <Stroke a={[-0.42, 0]} b={[-0.2, -0.22]} />
    <Stroke a={[0.2, 0.22]} b={[0.42, 0]} />
    <Stroke a={[0.42, 0]} b={[0.2, -0.22]} />
    <Stroke a={[0.08, 0.28]} b={[-0.08, -0.28]} mat={bone} />
  </>
)

// the cascade: three sheets, one over the next
const css = (
  <group rotation={[0, 0, 0.0]}>
    {[-1, 0, 1].map((k) => (
      <mesh key={k} position={[k * 0.11, -k * 0.11, k * 0.09]} material={k === 1 ? lime : bone}>
        <boxGeometry args={[0.44, 0.44, 0.035]} />
      </mesh>
    ))}
  </group>
)

// arrow function
const js = (
  <>
    <Stroke a={[-0.4, 0.1]} b={[0.06, 0.1]} mat={bone} />
    <Stroke a={[-0.4, -0.1]} b={[0.06, -0.1]} mat={bone} />
    <Stroke a={[0.16, 0.28]} b={[0.42, 0]} />
    <Stroke a={[0.42, 0]} b={[0.16, -0.28]} />
  </>
)

// components in orbit
function Atom() {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.z += dt * 0.5
  })
  return (
    <group ref={g}>
      <Dot p={[0, 0]} r={0.09} />
      {[0.55, -0.55].map((tilt) => (
        <group key={tilt} rotation={[1.15, tilt, 0]}>
          <mesh material={lime}>
            <torusGeometry args={[0.37, 0.022, 10, 64]} />
          </mesh>
          <Dot p={[0.37, 0]} r={0.05} mat={lime} />
        </group>
      ))}
    </group>
  )
}

// a breeze
const wind = (
  <>
    <Tube points={[[-0.42, 0.2, 0], [-0.12, 0.3, 0.06], [0.14, 0.14, -0.04], [0.42, 0.24, 0]]} />
    <Tube points={[[-0.3, 0, 0], [-0.02, 0.1, -0.06], [0.2, -0.06, 0.04], [0.42, 0.02, 0]]} mat={bone} />
    <Tube points={[[-0.42, -0.22, 0], [-0.16, -0.12, 0.05], [0.06, -0.28, -0.03], [0.26, -0.2, 0]]} />
  </>
)

// a spring
function Spring() {
  const pts = useMemo(() => {
    const out: [number, number, number][] = []
    for (let i = 0; i <= 60; i++) {
      const t = i / 60
      const a = t * Math.PI * 2 * 3.5
      out.push([-0.34 + t * 0.6, Math.sin(a) * 0.2, Math.cos(a) * 0.2])
    }
    return out
  }, [])
  return (
    <>
      <Tube points={pts} r={0.03} />
      <Dot p={[0.36, 0]} r={0.1} />
    </>
  )
}

// a branch leaving the main line
const git = (
  <>
    <Stroke a={[-0.16, -0.3]} b={[-0.16, 0.3]} r={0.035} />
    <Stroke a={[-0.16, -0.14]} b={[0.22, 0.06]} r={0.035} />
    <Dot p={[-0.16, -0.32]} />
    <Dot p={[-0.16, 0.32]} />
    <Dot p={[0.24, 0.08]} mat={lime} r={0.1} />
  </>
)

// a fork
const fork = (
  <>
    <Stroke a={[-0.25, 0.3]} b={[-0.25, 0.06]} r={0.035} />
    <Stroke a={[0.25, 0.3]} b={[0.25, 0.06]} r={0.035} />
    <Stroke a={[-0.25, 0.06]} b={[0, -0.1]} r={0.035} />
    <Stroke a={[0.25, 0.06]} b={[0, -0.1]} r={0.035} />
    <Stroke a={[0, -0.1]} b={[0, -0.3]} r={0.035} />
    <Dot p={[-0.25, 0.32]} />
    <Dot p={[0.25, 0.32]} />
    <Dot p={[0, -0.33]} mat={lime} r={0.1} />
  </>
)

// a published page
const page = (
  <>
    <mesh material={bone}>
      <boxGeometry args={[0.52, 0.66, 0.04]} />
    </mesh>
    <Stroke a={[-0.15, 0.17]} b={[0.15, 0.17]} r={0.032} z={0.05} />
    <Stroke a={[-0.15, 0.02]} b={[0.15, 0.02]} r={0.032} z={0.05} />
    <Stroke a={[-0.15, -0.13]} b={[0.02, -0.13]} r={0.032} z={0.05} />
  </>
)

// a pen-tool curve with its handle
const bezier = (
  <>
    <Tube points={[[-0.38, -0.2, 0], [-0.16, 0.24, 0.05], [0.16, -0.24, -0.05], [0.38, 0.2, 0]]} />
    <Stroke a={[-0.38, -0.2]} b={[-0.22, 0.26]} r={0.014} mat={bone} />
    <Dot p={[-0.22, 0.26]} r={0.05} />
    {([[-0.38, -0.2], [0.38, 0.2]] as P2[]).map((p) => (
      <mesh key={p[0]} position={[p[0], p[1], 0]} material={bone}>
        <boxGeometry args={[0.12, 0.12, 0.12]} />
      </mesh>
    ))}
  </>
)

// drag and drop: a frame and a pointer
function Drag() {
  const arrow = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.lineTo(0, -0.44)
    s.lineTo(0.11, -0.33)
    s.lineTo(0.19, -0.49)
    s.lineTo(0.26, -0.455)
    s.lineTo(0.18, -0.3)
    s.lineTo(0.32, -0.3)
    s.closePath()
    return s
  }, [])
  const f: P2[] = [[-0.4, 0.36], [0.16, 0.36], [0.16, -0.08], [-0.4, -0.08]]
  return (
    <>
      {f.map((p, i) => (
        <Stroke key={i} a={p} b={f[(i + 1) % 4]} r={0.022} mat={bone} />
      ))}
      <Extruded shape={arrow} position={[0.04, 0.12, 0.04]} />
    </>
  )
}

// an AI pair: one big spark and a small one
function Sparks() {
  const star = useMemo(() => {
    const s = new THREE.Shape()
    const r = 0.36
    const c = 0.07
    s.moveTo(0, r)
    s.quadraticCurveTo(c, c, r, 0)
    s.quadraticCurveTo(c, -c, 0, -r)
    s.quadraticCurveTo(-c, -c, -r, 0)
    s.quadraticCurveTo(-c, c, 0, r)
    return s
  }, [])
  return (
    <>
      <Extruded shape={star} position={[-0.08, -0.06, -0.04]} />
      <Extruded shape={star} mat={bone} position={[0.28, 0.26, -0.03]} scale={0.38} />
    </>
  )
}

const GLYPHS: Record<string, ReactNode> = {
  html,
  css,
  js,
  atom: <Atom />,
  wind,
  spring: <Spring />,
  git,
  fork,
  page,
  bezier,
  drag: <Drag />,
  sparks: <Sparks />,
}

/* ---------- optional official logos, supplied as files ---------- */

type LogoPart = { geo: THREE.BufferGeometry; mat: THREE.Material }

export const logoSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/**
 * Looks for /logos/<slug>.svg (see public/logos/README.txt). If the file exists, its filled
 * shapes are extruded and fitted to the pebble; otherwise the built-in icon is used.
 */
function useLogo(name: string) {
  const [parts, setParts] = useState<LogoPart[] | null>(null)

  useEffect(() => {
    let alive = true
    let made: LogoPart[] = []
    fetch(`${import.meta.env.BASE_URL}logos/${logoSlug(name)}.svg`)
      .then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('svg') ? r.text() : null))
      .then((text) => {
        if (!text || !alive) return
        const data = new SVGLoader().parse(text)
        const box = new THREE.Box3()
        for (const path of data.paths) {
          const fill = (path.userData as { style?: { fill?: string; fillOpacity?: number } } | undefined)?.style
          if (!fill?.fill || fill.fill === 'none' || fill.fillOpacity === 0) continue
          const shapes = SVGLoader.createShapes(path)
          if (!shapes.length) continue
          const geo = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false, curveSegments: 24 })
          geo.computeBoundingBox()
          box.union(geo.boundingBox!)
          // near-black (or uncoloured) marks would vanish inside dark glass: give them the site's lime
          const color = path.color.clone()
          const hsl = { h: 0, s: 0, l: 0 }
          color.getHSL(hsl)
          if (hsl.l < 0.12) color.set(LIME)
          made.push({
            geo,
            mat: new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.45, envMapIntensity: 0.25, side: THREE.DoubleSide, toneMapped: false }),
          })
        }
        if (!made.length) return
        const size = box.getSize(new THREE.Vector3())
        const c = box.getCenter(new THREE.Vector3())
        const k = 0.84 / Math.max(size.x, size.y)
        made.forEach((p) => {
          p.geo.translate(-c.x, -c.y, -0.5)
          p.geo.scale(k, -k, 0.1) // SVG y points down
          p.geo.computeVertexNormals()
        })
        setParts(made)
      })
      .catch(() => {})
    return () => {
      alive = false
      made.forEach((p) => {
        p.geo.dispose()
        p.mat.dispose()
      })
    }
  }, [name])

  return parts
}

/* ---------- text drawn to textures ---------- */

function useLabel(text: string, ready: boolean) {
  return useMemo(() => {
    if (!ready) return null
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 96
    const ctx = c.getContext('2d')!
    ctx.font = '500 40px "Geist Mono Variable", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = BONE
    try {
      ctx.letterSpacing = '4px'
    } catch {
      /* older engines */
    }
    ctx.fillText(text.toUpperCase(), 256, 50)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [text, ready])
}

/** The headline lives in the scene so the glass can bend it. */
function Headline({ ready, state }: { ready: boolean; state: RefObject<StackState> }) {
  const mesh = useRef<THREE.Mesh>(null)
  const vp = useThree((s) => s.viewport)
  const wide = vp.aspect > 1.05
  const lines = wide ? [['Tools I'], ['~think', ' in']] : [['Tools'], ['I ', '~think'], ['in']]

  const tex = useMemo(() => {
    if (!ready) return null
    const W = 2400
    const H = wide ? 1200 : 2000
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')!
    const size = wide ? 520 : 600
    const lh = size * 0.9
    const y0 = H / 2 - ((lines.length - 1) * lh) / 2
    ctx.textBaseline = 'middle'
    const font = (part: string) =>
      part.startsWith('~') ? `italic 400 ${size * 1.04}px "Instrument Serif", serif` : `500 ${size}px "Inter Tight Variable", sans-serif`
    const str = (part: string) => (part.startsWith('~') ? part.slice(1) : part.toUpperCase())
    lines.forEach((parts, li) => {
      const widths = parts.map((p) => {
        ctx.font = font(p)
        try {
          ctx.letterSpacing = p.startsWith('~') ? '-8px' : '-24px'
        } catch {
          /* older engines */
        }
        return ctx.measureText(str(p)).width
      })
      let x = W / 2 - widths.reduce((a, b) => a + b, 0) / 2
      parts.forEach((p, pi) => {
        ctx.font = font(p)
        try {
          ctx.letterSpacing = p.startsWith('~') ? '-8px' : '-24px'
        } catch {
          /* older engines */
        }
        ctx.fillStyle = p.startsWith('~') ? LIME : BONE
        ctx.fillText(str(p), x, y0 + li * lh)
        x += widths[pi]
      })
    })
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, wide])

  useFrame(() => {
    const s = state.current
    if (mesh.current && s) {
      const k = 0.94 + 0.1 * s.progress
      mesh.current.scale.set(k, k, 1)
      mesh.current.position.y = (s.progress - 0.5) * -0.5
    }
  })

  if (!tex) return null
  const w = vp.width * (wide ? 0.82 : 0.98)
  const h = w * (wide ? 0.5 : 2000 / 2400)
  return (
    <mesh ref={mesh} position={[0, 0, -1.4]}>
      <planeGeometry args={[w, h]} />
      {/* alphaTest keeps it in the opaque pass, which is what glass refracts */}
      <meshBasicMaterial map={tex} alphaTest={0.5} toneMapped={false} />
    </mesh>
  )
}

/* ---------- one floating pebble ---------- */

const backOut = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2)

function Pebble({
  index,
  name,
  glyph,
  home,
  size,
  state,
  ready,
}: {
  index: number
  name: string
  glyph: string
  home: THREE.Vector3
  size: number
  state: RefObject<StackState>
  ready: boolean
}) {
  const group = useRef<THREE.Group>(null)
  const tilt = useRef<THREE.Group>(null)
  const push = useRef(new THREE.Vector2())
  const near = useRef(0)
  const label = useLabel(name, ready)
  const logo = useLogo(name)
  const seed = index * 1.618
  const lens = index % 3 === 1

  useFrame((st, dt) => {
    const g = group.current
    const s = state.current
    if (!g || !s || !tilt.current) return
    const t = st.clock.elapsedTime
    const px = (pointer.x * st.viewport.width) / 2
    const py = (pointer.y * st.viewport.height) / 2

    // drift + depth parallax with scroll
    const bx = home.x + Math.sin(t * 0.45 + seed) * size * 0.22
    const by = home.y + Math.cos(t * 0.38 + seed * 2) * size * 0.3 + (0.5 - s.progress) * (1.2 + home.z * 0.9)

    // the pointer shoves pebbles aside; they spring back
    const dx = bx + push.current.x - px
    const dy = by + push.current.y - py
    const d = Math.hypot(dx, dy) || 0.0001
    const reach = size * 2.1
    const f = d < reach ? Math.pow(1 - d / reach, 2) * size * 1.2 : 0
    push.current.x = THREE.MathUtils.damp(push.current.x, (dx / d) * f, 5, dt)
    push.current.y = THREE.MathUtils.damp(push.current.y, (dy / d) * f, 5, dt)
    near.current = THREE.MathUtils.damp(near.current, d < reach ? 1 : 0, 6, dt)

    g.position.set(bx + push.current.x, by + push.current.y, home.z)

    // staggered pop-in as the section arrives
    const e = THREE.MathUtils.clamp(s.enter * 1.7 - index * 0.055, 0, 1)
    g.scale.setScalar(Math.max(size * backOut(e) * (1 + near.current * 0.1), 0.0001))

    // lean toward the pointer, plus an idle wobble
    const lx = THREE.MathUtils.clamp((px - g.position.x) * 0.1, -0.55, 0.55)
    const ly = THREE.MathUtils.clamp((py - g.position.y) * 0.1, -0.55, 0.55)
    tilt.current.rotation.y = THREE.MathUtils.damp(tilt.current.rotation.y, lx + Math.sin(t * 0.5 + seed) * 0.28, 4, dt)
    tilt.current.rotation.x = THREE.MathUtils.damp(tilt.current.rotation.x, -ly + Math.cos(t * 0.42 + seed) * 0.2, 4, dt)
    tilt.current.rotation.z = Math.sin(t * 0.3 + seed * 3) * 0.08
  })

  return (
    <group ref={group} scale={0.0001}>
      <group ref={tilt}>
        <group scale={1.05}>
          {logo ? logo.map((p, i) => <mesh key={i} geometry={p.geo} material={p.mat} />) : GLYPHS[glyph]}
        </group>
        {lens ? (
          <mesh material={glass} scale={[1, 1, 0.46]}>
            <sphereGeometry args={[0.72, 40, 28]} />
          </mesh>
        ) : (
          <RoundedBox args={[1.2, 1.2, 0.56]} radius={0.28} smoothness={6} material={glass} />
        )}
      </group>
      {label && (
        <mesh position={[0, -0.9, 0.2]}>
          <planeGeometry args={[1.5, 0.28]} />
          <meshBasicMaterial map={label} transparent opacity={0.8} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

/* ---------- little lights for the glass to catch ---------- */

function Motes({ count = 26 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const vp = useThree((s) => s.viewport)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const seeds = useMemo(() => Array.from({ length: count }, (_, i) => ({ a: (i * 7.31) % 1, b: (i * 3.77) % 1, c: (i * 5.13) % 1 })), [count])
  useFrame((st) => {
    const m = ref.current
    if (!m) return
    const t = st.clock.elapsedTime
    seeds.forEach((s, i) => {
      const y = ((s.b + t * (0.012 + s.c * 0.02)) % 1) - 0.5
      dummy.position.set((s.a - 0.5) * vp.width * 1.1 + Math.sin(t * 0.3 + i) * 0.3, y * vp.height * 1.2, -0.6 - s.c * 2.2)
      dummy.scale.setScalar(0.03 + s.c * 0.07)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 12, 12]} />
      <meshBasicMaterial color={LIME} toneMapped={false} />
    </instancedMesh>
  )
}

/* ---------- layout ---------- */

function Field({ state }: { state: RefObject<StackState> }) {
  const vp = useThree((s) => s.viewport)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    posterFontsReady().then(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  // a loose, jittered grid that reflows with the viewport
  const { homes, size } = useMemo(() => {
    const n = stack.length
    const cols = vp.aspect > 1.05 ? 4 : 3
    const rows = Math.ceil(n / cols)
    const cw = (vp.width * 0.92) / cols
    const ch = (vp.height * 0.74) / rows
    const size = Math.min(cw, ch) * 0.44
    const homes = stack.map((_, i) => {
      const c = i % cols
      const r = Math.floor(i / cols)
      const jx = (((i * 37) % 11) / 11 - 0.5) * cw * 0.3
      const jy = (((i * 53) % 13) / 13 - 0.5) * ch * 0.3
      return new THREE.Vector3(
        (c + 0.5 - cols / 2) * cw + jx,
        (rows / 2 - r - 0.5) * ch + jy + (c % 2 ? ch * 0.12 : -ch * 0.12) + vp.height * 0.015,
        (((i * 29) % 7) / 7 - 0.5) * 1.1,
      )
    })
    return { homes, size }
  }, [vp.width, vp.height, vp.aspect])

  return (
    <>
      <Headline ready={ready} state={state} />
      <Motes />
      {stack.map((s, i) => (
        <Pebble key={s.name} index={i} name={s.name} glyph={s.glyph} home={homes[i]} size={size} state={state} ready={ready} />
      ))}
    </>
  )
}

export default function StackScene({ state, active }: { state: RefObject<StackState>; active: boolean }) {
  const [warm, warmed] = useWarmup()
  return (
    <Canvas
      frameloop={active || warm ? 'always' : 'never'}
      dpr={[1, 2]}
      camera={{ fov: 35, near: 0.1, far: 50, position: [0, 0, 10] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <WarmFrames onDone={warmed} />
      <color attach="background" args={[INK]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 6]} intensity={0.9} />
      <Field state={state} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={6} color="#f2ffcc" position={[4, 4, 3]} scale={[5, 2, 1]} />
        <Lightformer form="rect" intensity={4} color="#c6ff3d" position={[-5, -2, 2]} scale={[2, 6, 1]} />
        <Lightformer form="circle" intensity={3} color="#ffffff" position={[0, -5, 4]} scale={3} />
        <Lightformer form="rect" intensity={2} color="#6ea800" position={[0, 3, -6]} scale={[12, 4, 1]} />
      </Environment>
    </Canvas>
  )
}
