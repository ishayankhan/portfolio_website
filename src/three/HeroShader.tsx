import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { pointer } from '../lib/scroll'

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

// Liquid lime: domain-warped noise read as glossy contour bands.
const frag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uMouse;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) {
    s += a * noise(p);
    p = p * 2.03 + vec2(3.1, 1.7);
    a *= 0.5;
  }
  return s;
}

void main() {
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 1.35;
  float t = uTime * 0.09;

  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, -t * 0.8)));
  vec2 r = vec2(fbm(p + 2.6 * q + vec2(1.7, 9.2) + t * 0.6),
                fbm(p + 2.6 * q + vec2(8.3, 2.8) - t * 0.4));
  float v = fbm(p * 0.9 + 2.2 * r + uMouse * 0.18);

  float bands = sin(v * 15.0 - uTime * 0.3 + r.x * 3.0);
  float gloss = smoothstep(0.0, 0.95, bands);

  vec3 deep = vec3(0.012, 0.03, 0.004);
  vec3 moss = vec3(0.1, 0.24, 0.01);
  vec3 lime = vec3(0.776, 1.0, 0.24);

  vec3 col = mix(deep, moss, smoothstep(0.25, 0.75, v));
  col = mix(col, lime, gloss * smoothstep(0.3, 0.72, v + 0.25 * q.y));
  col += vec3(0.96, 1.0, 0.86) * pow(max(bands, 0.0), 14.0) * 0.55 * smoothstep(0.4, 0.8, v);

  // settle into the dark at the base so type can sit on it
  col *= mix(0.1, 1.0, smoothstep(0.0, 0.5, uv.y));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.05;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

function Liquid() {
  const size = useThree((s) => s.size)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2() },
    }),
    [],
  )
  useFrame((_, dt) => {
    uniforms.uTime.value += Math.min(dt, 0.05)
    uniforms.uRes.value.set(size.width, size.height)
    uniforms.uMouse.value.x += (pointer.x - uniforms.uMouse.value.x) * 0.04
    uniforms.uMouse.value.y += (pointer.y - uniforms.uMouse.value.y) * 0.04
  })
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vert} fragmentShader={frag} depthTest={false} depthWrite={false} />
    </mesh>
  )
}

export default function HeroShader({ active }: { active: boolean }) {
  return (
    <Canvas
      flat
      linear
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Liquid />
    </Canvas>
  )
}
