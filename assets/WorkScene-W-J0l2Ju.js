import{I as e,J as t,a as n,lt as r,s as i,t as a,tt as o}from"./react-three-fiber.esm-B4zKmRjR.js";import{a as s,l as c,n as l,t as u}from"./index-BRJfx7q7.js";import{i as d,n as f,r as p,t as m}from"./warmup-DmIoTdtO.js";var h=c(s(),1),g=u(),_=6,v=4.6,y=2.6,b=v/_/2,x=.9066666666666666,S=30,C=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,w=`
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
}`;function T(){let e=new t(v,y,64,1),n=e.attributes.position;for(let e=0;e<n.count;e++){let t=n.getX(e)/_;n.setXYZ(e,_*Math.sin(t),n.getY(e),-6*Math.cos(t))}return n.needsUpdate=!0,e}function E({state:t,onActive:a}){let s=h.useRef(null),c=h.useRef(0),u=h.useRef(0),f=h.useRef(-1),m=h.useMemo(T,[]),[E,D]=h.useState(null),O=i(e=>e.viewport.aspect),k=i(e=>e.camera);h.useEffect(()=>{let e=!0,t=[];return d().then(()=>{e&&(t=l.map(p),D(t))}),()=>{e=!1,t.forEach(e=>e.dispose())}},[]);let A=h.useMemo(()=>(E??[]).map(e=>new o({vertexShader:C,fragmentShader:w,transparent:!0,side:2,uniforms:{uMap:{value:e},uDim:{value:0},uSize:{value:new r(v,y)},uRadius:{value:.16}}})),[E]);return h.useEffect(()=>{let t=_*Math.sin(b),n=Math.tan(e.degToRad(S/2)),r=Math.max(7.4,t/((O<1?.92:.7)*O*n));k.position.set(0,0,r-_),k.lookAt(0,0,-6)},[O,k]),n((n,r)=>{let i=t.current,o=s.current;if(!i||!o)return;let d=l.length,p=i.progress*(d-1)*x;c.current=e.damp(c.current,p,7,r);let m=(1-i.enter)*.9;u.current=e.damp(u.current,Math.min(Math.abs(i.velocity)/2600,1),5,r),o.rotation.y=c.current-m,o.position.z=-u.current*1.4,o.scale.setScalar(.86+.14*i.enter),o.children.forEach((t,n)=>{let r=Math.abs(n*x-o.rotation.y);t.visible=r<1.75;let i=t.material;i.uniforms.uDim.value=e.smoothstep(r,.12,.8)});let h=e.clamp(Math.round(c.current/x),0,d-1);h!==f.current&&(f.current=h,a(h))}),g.jsx(`group`,{ref:s,children:A.map((e,t)=>g.jsx(`mesh`,{geometry:m,material:e,"rotation-y":-t*x},t))})}function D({state:e,active:t,onActive:n}){let[r,i]=f();return g.jsxs(a,{flat:!0,frameloop:t||r?`always`:`never`,dpr:[1,1.5],camera:{fov:S,near:.1,far:60,position:[0,0,1.4]},gl:{antialias:!0,alpha:!0,powerPreference:`high-performance`},style:{position:`absolute`,inset:0},children:[g.jsx(m,{onDone:i}),g.jsx(E,{state:e,onActive:n})]})}export{x as STEP,D as default};