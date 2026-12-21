import{a as e,lt as t,s as n,t as r}from"./react-three-fiber.esm-B4zKmRjR.js";import{a as i,i as a,l as o,t as s}from"./index-BRJfx7q7.js";var c=o(i(),1),l=s(),u=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,d=`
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
}`;function f(){let r=n(e=>e.size),i=c.useMemo(()=>({uTime:{value:0},uRes:{value:new t(1,1)},uMouse:{value:new t}}),[]);return e((e,t)=>{i.uTime.value+=Math.min(t,.05),i.uRes.value.set(r.width,r.height),i.uMouse.value.x+=(a.x-i.uMouse.value.x)*.04,i.uMouse.value.y+=(a.y-i.uMouse.value.y)*.04}),l.jsxs(`mesh`,{frustumCulled:!1,children:[l.jsx(`planeGeometry`,{args:[2,2]}),l.jsx(`shaderMaterial`,{uniforms:i,vertexShader:u,fragmentShader:d,depthTest:!1,depthWrite:!1})]})}function p({active:e}){return l.jsx(r,{flat:!0,linear:!0,frameloop:e?`always`:`never`,dpr:[1,1.5],gl:{antialias:!1,powerPreference:`high-performance`},style:{position:`absolute`,inset:0},children:l.jsx(f,{})})}export{p as default};