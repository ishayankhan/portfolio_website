import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { projects } from '../content'
import { makePoster, posterFontsReady } from './posters'
import { useWarmup, WarmFrames } from '../lib/warmup'

// Panels sit on the inside of a cylinder; the camera looks at them from within.
const R = 6
const ARC = 4.6
const HEIGHT = 2.6
const HALF = ARC / R / 2
export const STEP = ARC / R + 0.14
const FOV = 30

export type CarouselState = { progress: number; enter: number; velocity: number }

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const frag = /* glsl */ `
uniform sampler2D uMap;
uniform float uDim;
uniform vec2 uSize;
uniform float uRadius;
varying vec2 vUv;
float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRound(p, uSize * 0.5, uRadius);
  float a = 1.0 - smoothstep(-0.012, 0.0, d);
  if (a < 0.01) discard;
  vec3 c = texture2D(uMap, vUv).rgb;
  c *= mix(1.0, 0.22, uDim);
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`

function bentPlane() {
  const g = new THREE.PlaneGeometry(ARC, HEIGHT, 64, 1)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) / R
    pos.setXYZ(i, R * Math.sin(a), pos.getY(i), -R * Math.cos(a))
  }
  pos.needsUpdate = true
  return g
}

function Ring({ state, onActive }: { state: RefObject<CarouselState>; onActive: (i: number) => void }) {
  const group = useRef<THREE.Group>(null)
  const angle = useRef(0)
  const push = useRef(0)
  const last = useRef(-1)
  const geometry = useMemo(bentPlane, [])
  const [textures, setTextures] = useState<THREE.Texture[] | null>(null)
  const aspect = useThree((s) => s.viewport.aspect)
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    let alive = true
    let made: THREE.Texture[] = []
    posterFontsReady().then(() => {
      if (!alive) return
      made = projects.map(makePoster)
      setTextures(made)
    })
    return () => {
      alive = false
      made.forEach((t) => t.dispose())
    }
  }, [])

  const materials = useMemo(
    () =>
      (textures ?? []).map(
        (map) =>
          new THREE.ShaderMaterial({
            vertexShader: vert,
            fragmentShader: frag,
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
              uMap: { value: map },
              uDim: { value: 0 },
              uSize: { value: new THREE.Vector2(ARC, HEIGHT) },
              uRadius: { value: 0.16 },
            },
          }),
      ),
    [textures],
  )

  // keep the active panel inside the frame on any aspect ratio
  useEffect(() => {
    const halfChord = R * Math.sin(HALF)
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const fill = aspect < 1 ? 0.92 : 0.7
    const dist = Math.max(7.4, halfChord / (fill * aspect * tan))
    camera.position.set(0, 0, dist - R)
    camera.lookAt(0, 0, -R)
  }, [aspect, camera])

  useFrame((_, dt) => {
    const s = state.current
    const g = group.current
    if (!s || !g) return
    const n = projects.length
    const target = s.progress * (n - 1) * STEP
    angle.current = THREE.MathUtils.damp(angle.current, target, 7, dt)
    // the ring swings in as the section arrives, and leans back while you scroll fast
    const swing = (1 - s.enter) * 0.9
    push.current = THREE.MathUtils.damp(push.current, Math.min(Math.abs(s.velocity) / 2600, 1), 5, dt)
    g.rotation.y = angle.current - swing
    g.position.z = -push.current * 1.4
    g.scale.setScalar(0.86 + 0.14 * s.enter)

    g.children.forEach((child, i) => {
      const rel = Math.abs(i * STEP - g.rotation.y)
      child.visible = rel < 1.75
      const m = (child as THREE.Mesh).material as THREE.ShaderMaterial
      m.uniforms.uDim.value = THREE.MathUtils.smoothstep(rel, 0.12, 0.8)
    })

    const idx = THREE.MathUtils.clamp(Math.round(angle.current / STEP), 0, n - 1)
    if (idx !== last.current) {
      last.current = idx
      onActive(idx)
    }
  })

  return (
    <group ref={group}>
      {materials.map((m, i) => (
        <mesh key={i} geometry={geometry} material={m} rotation-y={-i * STEP} />
      ))}
    </group>
  )
}

export default function WorkScene({
  state,
  active,
  onActive,
}: {
  state: RefObject<CarouselState>
  active: boolean
  onActive: (i: number) => void
}) {
  const [warm, warmed] = useWarmup()
  return (
    <Canvas
      flat
      frameloop={active || warm ? 'always' : 'never'}
      dpr={[1, 1.5]}
      camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 0, 1.4] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <WarmFrames onDone={warmed} />
      <Ring state={state} onActive={onActive} />
    </Canvas>
  )
}
