import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { pointer } from '../lib/scroll'
import { posterFontsReady } from './posters'
import { useWarmup, WarmFrames } from '../lib/warmup'

/**
 * "SK" as a bead sculpture.
 * The letters are drawn to a 2D canvas, sampled into points, and each point becomes a glossy bead
 * on a spring. Scroll in: the beads leave their vortex and assemble. Move the pointer through
 * them: they scatter and flow back. Click: shockwave.
 */

const INITIALS: [string, string] = ['S', 'K']
const WIDTH = 4.3 // world units the monogram spans
const BONE = new THREE.Color('#f3f2e8')
const LIME = new THREE.Color('#b9ff1a')
const WHITE = new THREE.Color('#ffffff')

type Beads = {
  n: number
  radius: number
  home: Float32Array
  letter: Uint8Array
  // vortex parameters per bead
  ang: Float32Array
  rad: Float32Array
  lift: Float32Array
  spin: Float32Array
  delay: Float32Array
}

function sampleInitials(): Beads {
  const W = 720
  const H = 400
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const fontA = '700 310px "Inter Tight Variable", sans-serif'
  const fontB = 'italic 400 345px "Instrument Serif", serif'
  ctx.font = fontA
  const wa = ctx.measureText(INITIALS[0]).width
  ctx.font = fontB
  const wb = ctx.measureText(INITIALS[1]).width
  const gap = -4
  const x0 = (W - (wa + wb + gap)) / 2
  const base = H / 2 + 108
  // one colour per letter so we can tell them apart when sampling
  ctx.font = fontA
  ctx.fillStyle = '#ff0000'
  ctx.fillText(INITIALS[0], x0, base)
  ctx.font = fontB
  ctx.fillStyle = '#00ff00'
  ctx.fillText(INITIALS[1], x0 + wa + gap, base)

  const img = ctx.getImageData(0, 0, W, H).data
  const step = 6
  const pts: number[] = []
  const which: number[] = []
  let minX = W, maxX = 0, minY = H, maxY = 0
  let row = 0
  for (let y = 0; y < H; y += step * 0.866, row++) {
    for (let x = row % 2 ? step / 2 : 0; x < W; x += step) {
      const i = (Math.floor(y) * W + Math.floor(x)) * 4
      if (img[i + 3] < 140) continue
      pts.push(x, y)
      which.push(img[i] > img[i + 1] ? 0 : 1)
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }
  const k = WIDTH / Math.max(maxX - minX, 1)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const radius = step * k * 0.5
  const layers = [-1, 0, 1]
  const per = which.length
  const n = per * layers.length

  const b: Beads = {
    n,
    radius,
    home: new Float32Array(n * 3),
    letter: new Uint8Array(n),
    ang: new Float32Array(n),
    rad: new Float32Array(n),
    lift: new Float32Array(n),
    spin: new Float32Array(n),
    delay: new Float32Array(n),
  }
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  layers.forEach((l, li) => {
    for (let p = 0; p < per; p++) {
      const i = li * per + p
      b.home[i * 3] = (pts[p * 2] - cx) * k
      b.home[i * 3 + 1] = -(pts[p * 2 + 1] - cy) * k
      b.home[i * 3 + 2] = l * radius * 1.75
      b.letter[i] = which[p]
      b.ang[i] = rnd() * Math.PI * 2
      b.rad[i] = 1.5 + rnd() * 2.3
      b.lift[i] = (rnd() - 0.5) * 2.6
      b.spin[i] = (0.25 + rnd() * 0.5) * (rnd() > 0.15 ? 1 : -1)
      // assemble left to right, with some noise
      b.delay[i] = THREE.MathUtils.clamp((b.home[i * 3] / WIDTH + 0.5) * 0.7 + rnd() * 0.3, 0, 1)
    }
  })
  return b
}

function Monogram({ beads }: { beads: Beads }) {
  const group = useRef<THREE.Group>(null)
  const mesh = useRef<THREE.InstancedMesh>(null)
  const form = useRef(0)
  const burst = useRef<THREE.Vector3 | null>(null)

  const sim = useMemo(() => {
    const pos = new Float32Array(beads.n * 3)
    const vel = new Float32Array(beads.n * 3)
    // start out in the vortex
    for (let i = 0; i < beads.n; i++) {
      pos[i * 3] = Math.cos(beads.ang[i]) * beads.rad[i]
      pos[i * 3 + 1] = beads.lift[i]
      pos[i * 3 + 2] = Math.sin(beads.ang[i]) * beads.rad[i] * 0.6
    }
    return { pos, vel }
  }, [beads])

  const tools = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
      ndc: new THREE.Vector2(),
      ray: new THREE.Raycaster(),
      plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      hit: new THREE.Vector3(),
      inv: new THREE.Matrix4(),
    }),
    [],
  )

  // a click anywhere on the card sends a shockwave from that point
  const clicked = useRef(false)
  useEffect(() => {
    const down = () => (clicked.current = true)
    window.addEventListener('pointerdown', down)
    return () => window.removeEventListener('pointerdown', down)
  }, [])

  useFrame((st, rawDt) => {
    const m = mesh.current
    const g = group.current
    if (!m || !g) return
    const dt = Math.min(rawDt, 1 / 30)
    const t = st.clock.elapsedTime
    const { dummy, color, ndc, ray, plane, hit, inv } = tools
    const { pos, vel } = sim

    // assemble once the card is well into view; dissolve again when it leaves
    const rect = st.gl.domElement.getBoundingClientRect()
    const seen = (window.innerHeight * 0.85 - rect.top) / (window.innerHeight * 0.6)
    form.current = THREE.MathUtils.damp(form.current, seen > 0.6 ? 1 : 0, 1.6, dt)

    // sway, and lean toward the pointer so the depth reads
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, Math.sin(t * 0.35) * 0.32 + pointer.x * 0.35, 3, dt)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.y * 0.22 + Math.cos(t * 0.28) * 0.06, 3, dt)
    const fit = Math.min(1, st.viewport.aspect * 0.62)
    g.scale.setScalar(fit)
    g.updateMatrixWorld()

    // pointer in the sculpture's own space
    const inside = pointer.cx >= rect.left && pointer.cx <= rect.right && pointer.cy >= rect.top && pointer.cy <= rect.bottom
    let hx = 999
    let hy = 999
    if (inside) {
      ndc.set(((pointer.cx - rect.left) / rect.width) * 2 - 1, -(((pointer.cy - rect.top) / rect.height) * 2 - 1))
      ray.setFromCamera(ndc, st.camera)
      if (ray.ray.intersectPlane(plane, hit)) {
        hit.applyMatrix4(inv.copy(g.matrixWorld).invert())
        hx = hit.x
        hy = hit.y
      }
    }
    if (clicked.current) {
      clicked.current = false
      if (inside) burst.current = new THREE.Vector3(hx, hy, 0)
    }
    const boom = burst.current
    burst.current = null

    const K = 34 // spring stiffness
    const C = 6.5 // damping
    const REACH = 0.8
    const r = beads.radius

    for (let i = 0; i < beads.n; i++) {
      const ix = i * 3
      const hxm = beads.home[ix]
      const hym = beads.home[ix + 1]
      const hzm = beads.home[ix + 2]

      // where this bead wants to be: somewhere between its orbit and its place in the letter
      let f = THREE.MathUtils.clamp(form.current * 1.7 - beads.delay[i] * 0.7, 0, 1)
      f = f * f * (3 - 2 * f)
      const a = beads.ang[i] + t * beads.spin[i]
      const ox = Math.cos(a) * beads.rad[i]
      const oy = beads.lift[i] + Math.sin(t * 0.7 + beads.ang[i]) * 0.25
      const oz = Math.sin(a) * beads.rad[i] * 0.6
      const tx = ox + (hxm - ox) * f
      const ty = oy + (hym - oy) * f
      const tz = oz + (hzm + Math.sin(hxm * 1.9 + hym * 0.8 + t * 1.7) * 0.07 - oz) * f

      let ax = (tx - pos[ix]) * K - vel[ix] * C
      let ay = (ty - pos[ix + 1]) * K - vel[ix + 1] * C
      let az = (tz - pos[ix + 2]) * K - vel[ix + 2] * C

      // the pointer parts the beads like a finger through water
      const dx = pos[ix] - hx
      const dy = pos[ix + 1] - hy
      const d = Math.hypot(dx, dy)
      if (d < REACH) {
        const push = (1 - d / REACH) * 46
        ax += (dx / (d + 0.001)) * push
        ay += (dy / (d + 0.001)) * push
        az += (i % 2 ? 1 : -1) * push * 0.7
      }

      if (boom) {
        const bx = pos[ix] - boom.x
        const by = pos[ix + 1] - boom.y
        const bd = Math.hypot(bx, by) + 0.15
        const kick = 7 / (0.35 + bd * bd)
        vel[ix] += (bx / bd) * kick
        vel[ix + 1] += (by / bd) * kick
        vel[ix + 2] += (((i * 37) % 17) / 8 - 1) * kick
      }

      vel[ix] += ax * dt
      vel[ix + 1] += ay * dt
      vel[ix + 2] += az * dt
      pos[ix] += vel[ix] * dt
      pos[ix + 1] += vel[ix + 1] * dt
      pos[ix + 2] += vel[ix + 2] * dt

      const speed = Math.hypot(vel[ix], vel[ix + 1], vel[ix + 2])
      dummy.position.set(pos[ix], pos[ix + 1], pos[ix + 2])
      dummy.scale.setScalar(r * (0.92 + Math.min(speed * 0.22, 0.9)))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)

      // beads flash white while they are moving fast
      color.copy(beads.letter[i] ? LIME : BONE).lerp(WHITE, Math.min(speed * 0.12, 0.6))
      m.setColorAt(i, color)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[undefined, undefined, beads.n]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshPhysicalMaterial roughness={0.22} metalness={0.05} clearcoat={1} clearcoatRoughness={0.08} envMapIntensity={0.9} />
      </instancedMesh>
    </group>
  )
}

export default function FooterMark({ active }: { active: boolean }) {
  const [beads, setBeads] = useState<Beads | null>(null)
  const [warm, warmed] = useWarmup()

  useEffect(() => {
    let alive = true
    Promise.all([posterFontsReady(), document.fonts.load('700 100px "Inter Tight Variable"')])
      .catch(() => {})
      .then(() => alive && setBeads(sampleInitials()))
    return () => {
      alive = false
    }
  }, [])

  return (
    <Canvas
      frameloop={active || warm ? 'always' : 'never'}
      dpr={[1, 1.5]}
      camera={{ fov: 32, position: [0, 0, 8] }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <WarmFrames onDone={warmed} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 6]} intensity={2.2} />
      <directionalLight position={[-5, -2, 3]} intensity={0.8} color="#c6ff3d" />
      {beads && <Monogram key={beads.n} beads={beads} />}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={4} color="#f4ffd6" position={[3, 3, 2]} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#c6ff3d" position={[-4, -1, 2]} scale={[2, 5, 1]} />
        <Lightformer form="circle" intensity={2} color="#ffffff" position={[0, -4, 3]} scale={3} />
      </Environment>
    </Canvas>
  )
}
