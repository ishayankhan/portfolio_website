import{A as e,C as t,H as n,Z as r,a as i,it as a,j as o,pt as s,s as c,t as l}from"./react-three-fiber.esm-CDyJQS3A.js";import{a as u,i as d,o as f,t as p,u as m}from"./index-Bb23PPax.js";var h=m(f(),1),g=`/portfolio_website/assets/portrait-J459CbuI.webp`,_=p(),v={x:.545,y:.53},y={x:.5,y:.44},b=[.03,.06,.012],x=[.15,.31,.03],S=[.776,1,.24],C=[.95,1,.84],w=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function T(e,t,n){let r=w(0,.36,e),i=w(.28,.74,e),a=w(.76,1,e)*.85;for(let e=0;e<3;e++){let o=b[e]+(x[e]-b[e])*r;o+=(S[e]*.9-o)*i,o+=(C[e]-o)*a,t[n+e]=o}}function E(e,t,n){let r=Math.round(Math.min(70,Math.max(38,t/5.6))),i=t/r,a=i*.866,o=Math.ceil(n/a)+1,s=e.naturalWidth/e.naturalHeight,c=t/n,l=c>s?1:c/s,u=c>s?s/c:1,d=1+.16*w(.45,.68,c);l/=d,u/=d;let f=Math.min(1-l,Math.max(0,v.x-y.x*l)),p=Math.min(1-u,Math.max(0,v.y-y.y*u)),m=r*2,h=Math.max(2,Math.round(n/i*2)),g=document.createElement(`canvas`);g.width=m,g.height=h;let _=g.getContext(`2d`,{willReadFrequently:!0});_.imageSmoothingQuality=`high`,_.drawImage(e,f*e.naturalWidth,p*e.naturalHeight,l*e.naturalWidth,u*e.naturalHeight,0,0,m,h);let b=_.getImageData(0,0,m,h).data,x=r*o,S=new Float32Array(x*2),C=new Float32Array(x),E=new Float32Array(x*3),D=new Float32Array(x*3),O=new Float32Array(x),k=new Float32Array(x),A=new Float32Array(x),j=new Float32Array(x),M=new Float32Array(x),N=0;for(let e=0;e<o;e++)for(let o=0;o<r;o++,N++){let r=(o+(e%2?.75:.25))*i,s=(e+.5)*a;S[N*2]=r-t/2,S[N*2+1]=n/2-s;let c=Math.min(m-1,Math.max(0,Math.floor(r/t*m))),l=(Math.min(h-1,Math.max(0,Math.floor(s/n*h)))*m+c)*4,u=b[l]/255,d=b[l+1]/255,f=b[l+2]/255;D[N*3]=u,D[N*3+1]=d,D[N*3+2]=f,M[N]=.299*u+.587*d+.114*f}let P=Float32Array.from(M).sort(),F=P[Math.floor(x*.02)],I=P[Math.floor(x*.985)],L=1-w(.45,.6,c),R=(y.x-.5)*t,z=(.5-y.y)*n;for(N=0;N<x;N++){let e=S[N*2],r=S[N*2+1],a=Math.min(1,Math.max(0,(M[N]-F)/(I-F||1)))**.92,o=w(.24,.6,Math.hypot((e-R)/n*1.5,(r-z)/n));a*=1-.5*o,a*=.25+.75*w(-.5,-.12,r/n),a*=1-.6*L*w(.25,.7,e/t+.5)*(1-w(.4,.52,.5-r/n)),T(a,E,N*3),C[N]=i*(.3+.78*a**.8),O[N]=Math.min(.62,Math.hypot(e-R,r-z)/n)*.9+Math.random()*.12,k[N]=Math.random()*Math.PI*2,A[N]=n*(.18+Math.random()*.55),j[N]=(.5+Math.random()*.9)*(Math.random()<.5?-1:1)}return{n:x,cell:i,home:S,base:C,duo:E,truth:D,delay:O,ang:k,rad:A,spin:j}}var D=`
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
}`,O=`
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
}`,k=62,A=10.5;function j({img:l,go:f}){let p=c(e=>e.size),m=c(e=>e.gl),g=c(e=>e.viewport.dpr),v=Math.round(p.width),y=Math.round(p.height),b=h.useMemo(()=>window.matchMedia(`(hover: none)`).matches,[]),x=h.useMemo(()=>v>8&&y>8?E(l,v,y):null,[l,v,y]),S=h.useMemo(()=>{if(!x)return null;let{n:e}=x;return{pos:new Float32Array(e*2),vel:new Float32Array(e*2),size:new Float32Array(e),mix:new Float32Array(e),placed:!1}},[x]),C=h.useMemo(()=>{if(!x||!S)return null;let i=new r(1,1),c=new o;c.index=i.index,c.setAttribute(`position`,i.getAttribute(`position`)),c.setAttribute(`uv`,i.getAttribute(`uv`));let l=(n,r)=>{let i=new e(n,r);return i.setUsage(t),i};c.setAttribute(`aPos`,l(S.pos,2)),c.setAttribute(`aSize`,l(S.size,1)),c.setAttribute(`aMix`,l(S.mix,1)),c.setAttribute(`aDuo`,new e(x.duo,3)),c.setAttribute(`aTruth`,new e(x.truth,3)),c.instanceCount=x.n;let u=new a({vertexShader:D,fragmentShader:O,uniforms:{uHalf:{value:new s(v/2,y/2)},uDpr:{value:1}},transparent:!0,depthTest:!1,depthWrite:!1}),d=new n(c,u);return d.frustumCulled=!1,d},[x,S,v,y]);h.useEffect(()=>()=>{C&&(C.geometry.dispose(),C.material.dispose())},[C]);let T=h.useRef({t:0,form:+!!u(),lens:0,lx:0,ly:0}),j=h.useRef(null),M=(e,t)=>{let n=m.domElement.getBoundingClientRect(),r=(e-n.left)/n.width,i=(t-n.top)/n.height;return{x:(r-.5)*v,y:(.5-i)*y,inside:r>-.1&&r<1.1&&i>-.06&&i<1.06}};return h.useEffect(()=>{let e=e=>{let t=M(e.clientX,e.clientY);t.inside&&(j.current={x:t.x,y:t.y})};return window.addEventListener(`pointerdown`,e),()=>window.removeEventListener(`pointerdown`,e)}),i((e,t)=>{if(!x||!S||!C)return;let n=Math.min(t,.033),r=T.current;r.t+=n,f&&r.form<1&&(r.form=Math.min(1,r.form+n/2.4));let{n:i,cell:a,home:o,base:s,delay:c,ang:l,rad:u,spin:p}=x,{pos:m,vel:h,size:_,mix:E}=S,D=r.form,O=D>=1,N=0,P=r.lx,F=r.ly;if(b)P=Math.sin(r.t*.45)*v*.2,F=y*.06+Math.sin(r.t*.31+1.3)*y*.16,N=.75;else{let e=M(d.cx,d.cy);e.inside&&(P=e.x,F=e.y,N=1)}D<.9&&(N=0);let I=1-Math.exp(-n*9);r.lx+=(P-r.lx)*I,r.ly+=(F-r.ly)*I,r.lens+=(N-r.lens)*(1-Math.exp(-n*5));let L=r.lens,R=Math.min(y*.17,v*.34),z=b?0:a*2.4,B=1-Math.exp(-n*8),V=j.current;j.current=null;let H=y*.36;for(let e=0;e<i;e++){let t=o[e*2],i=o[e*2+1];S.placed||(m[e*2]=O?t:Math.cos(l[e])*u[e]*.8,m[e*2+1]=O?i:Math.sin(l[e])*u[e]);let d=m[e*2],f=m[e*2+1],g=t,v=i,b=1;if(!O){b=w(c[e],c[e]+.34,D);let n=l[e]+r.t*.5*p[e],a=Math.cos(n)*u[e]*.8,o=Math.sin(n)*u[e];g=a+(t-a)*b,v=o+(i-o)*b}let x=0;if(L>.01){let e=d-r.lx,n=f-r.ly,a=Math.hypot(e,n)||.001;if(a<R){let t=1-a/R;g+=e/a*t*t*z*L,v+=n/a*t*t*z*L}x=(1-w(R*.7,R*1.9,Math.hypot(t-r.lx,i-r.ly)))*L}E[e]+=(x-E[e])*B;let C=h[e*2],T=h[e*2+1];if(V){let e=d-V.x,t=f-V.y,n=Math.hypot(e,t)||.001,r=Math.exp(-n/H)*y*(1.5+Math.random()*1.2);C+=e/n*r,T+=t/n*r}C+=((g-d)*k-C*A)*n,T+=((v-f)*k-T*A)*n,d+=C*n,f+=T*n,h[e*2]=C,h[e*2+1]=T,m[e*2]=d,m[e*2+1]=f;let j=s[e]+(a*.98-s[e])*E[e]*.9,M=1+.07*Math.sin(r.t*1.5-i*.022+t*.012),N=Math.min(.5,Math.hypot(C,T)/(y*1.2));_[e]=j*(.5+.5*b)*M*(1+N)}S.placed=!0;let U=C.geometry;U.getAttribute(`aPos`).needsUpdate=!0,U.getAttribute(`aSize`).needsUpdate=!0,U.getAttribute(`aMix`).needsUpdate=!0,C.material.uniforms.uDpr.value=g}),C?_.jsx(`primitive`,{object:C}):null}function M({active:e,go:t=!0}){let[n,r]=h.useState(null);return h.useEffect(()=>{let e=!1,t=new Image;return t.decoding=`async`,t.onload=()=>{e||r(t)},t.src=g,()=>{e=!0}},[]),_.jsxs(l,{flat:!0,linear:!0,frameloop:e?`always`:`never`,dpr:[1,2],gl:{antialias:!1,powerPreference:`high-performance`},style:{position:`absolute`,inset:0},children:[_.jsx(`color`,{attach:`background`,args:[`#0a0f05`]}),n&&_.jsx(j,{img:n,go:t})]})}export{M as default};