import{Z as e,a as t,it as n,pt as r,s as i,t as a,z as o}from"./react-three-fiber.esm-D02MYMtR.js";import{n as s,o as c,t as l,u}from"./index-CcdgBl1P.js";import{i as d,n as f,r as p,t as m}from"./warmup-BjO9mbsK.js";var h=u(c(),1),g=l(),_=6,v=4.6,y=2.6,b=v/_/2,x=.9066666666666666,S=30,C=`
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
}`;function T(){let t=new e(v,y,64,1),n=t.attributes.position;for(let e=0;e<n.count;e++){let t=n.getX(e)/_;n.setXYZ(e,_*Math.sin(t),n.getY(e),-6*Math.cos(t))}return n.needsUpdate=!0,t}function E({state:e,onActive:a}){let c=h.useRef(null),l=h.useRef(0),u=h.useRef(0),f=h.useRef(-1),m=h.useMemo(T,[]),[E,D]=h.useState(null),O=i(e=>e.viewport.aspect),k=i(e=>e.camera);h.useEffect(()=>{let e=!0,t=[];return d().then(()=>{e&&(t=s.map(p),D(t))}),()=>{e=!1,t.forEach(e=>e.dispose())}},[]);let A=h.useMemo(()=>(E??[]).map(e=>new n({vertexShader:C,fragmentShader:w,transparent:!0,side:2,uniforms:{uMap:{value:e},uDim:{value:0},uSize:{value:new r(v,y)},uRadius:{value:.16}}})),[E]);return h.useEffect(()=>{let e=_*Math.sin(b),t=Math.tan(o.degToRad(S/2)),n=Math.max(7.4,e/((O<1?.92:.7)*O*t));k.position.set(0,0,n-_),k.lookAt(0,0,-6)},[O,k]),t((t,n)=>{let r=e.current,i=c.current;if(!r||!i)return;let d=s.length,p=r.progress*(d-1)*x;l.current=o.damp(l.current,p,7,n);let m=(1-r.enter)*.9;u.current=o.damp(u.current,Math.min(Math.abs(r.velocity)/2600,1),5,n),i.rotation.y=l.current-m,i.position.z=-u.current*1.4,i.scale.setScalar(.86+.14*r.enter),i.children.forEach((e,t)=>{let n=Math.abs(t*x-i.rotation.y);e.visible=n<1.75;let r=e.material;r.uniforms.uDim.value=o.smoothstep(n,.12,.8)});let h=o.clamp(Math.round(l.current/x),0,d-1);h!==f.current&&(f.current=h,a(h))}),g.jsx(`group`,{ref:c,children:A.map((e,t)=>g.jsx(`mesh`,{geometry:m,material:e,"rotation-y":-t*x},t))})}function D({state:e,active:t,onActive:n}){let[r,i]=f();return g.jsxs(a,{flat:!0,frameloop:t||r?`always`:`never`,dpr:[1,1.5],camera:{fov:S,near:.1,far:60,position:[0,0,1.4]},gl:{antialias:!0,alpha:!0,powerPreference:`high-performance`},style:{position:`absolute`,inset:0},children:[g.jsx(m,{onDone:i}),g.jsx(E,{state:e,onActive:n})]})}export{x as STEP,D as default};