(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,67171,e=>{"use strict";var t=e.i(24400),l=e.i(70108);async function r(e){let t=new Uint8Array(await (await fetch(e)).arrayBuffer());if(31===t[0]&&139===t[1]&&(t=new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())),"CRMP"!==String.fromCharCode(t[0],t[1],t[2],t[3]))throw Error("crumple: not a crumple file");let l=new DataView(t.buffer,t.byteOffset,t.byteLength),[r,o,a,i,n]=[4,6,8,10,12].map(e=>l.getUint16(e,!0));if(4!==r)throw Error("crumple: unknown version");let c=l.getFloat32(14,!0),s=[l.getFloat32(18,!0),l.getFloat32(22,!0)],f=i*n*3,d=new Int8Array(t.buffer,t.byteOffset+26+o*f*2,o*(a-1)*f),u=Array.from({length:o},(e,t)=>{let r=new Float32Array(a*f),o=new Int32Array(f);for(let e=0;e<f;e++)o[e]=l.getInt16(26+(t*f+e)*2,!0),r[e]=o[e]*c;for(let e=1;e<a;e++){let l=(t*(a-1)+e-1)*f;for(let t=0;t<f;t++)o[t]+=d[l+t],r[e*f+t]=o[t]*c}return r}),h=u[0],v=(i*n-1)*3;return{variants:u,frames:a,cols:i,rows:n,w:h[v]-h[0],h:h[v+1]-h[1],pin:s}}let o=(0,t.n)(100),a=`
varying vec2 vUv;
varying vec3 vPos;
varying vec3 vNormal;
void main() {
  vUv = uv;
  vec4 p = modelMatrix * vec4(position, 1.0);
  vPos = p.xyz;
  vNormal = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * p;
}`,i=`
uniform sampler2D map;
uniform float crease;
uniform vec2 size, staple;
uniform vec4 tear;
varying vec2 vUv;
varying vec3 vPos;
varying vec3 vNormal;
const vec3 KEY = vec3(-0.4511, 0.5514, 0.7018), FILL = vec3(0.7442, -0.2481, 0.6202);
void main() {
  vec4 c = texture2D(map, vUv);
  if (c.a < 0.5) discard;
  if (tear.w > 0.5) {
    vec2 d = vec2(vUv.x, 1.0 - vUv.y) * size - staple;
    float a = atan(d.y, d.x);
    if (length(d) < ${l.W}) discard;
  }
  vec3 f = normalize(cross(dFdx(vPos), dFdy(vPos))), s = normalize(vNormal);
  if (dot(s, f) < 0.0) s = -s;
  vec3 n = normalize(mix(s, f, crease));
  vec3 col = gl_FrontFacing ? c.rgb : vec3(0.93, 0.905, 0.88);
  float light = 0.38 + 0.62 * max(dot(n, KEY), 0.0) + 0.16 * max(dot(n, FILL), 0.0);
  gl_FragColor = vec4(col * light / (0.38 + 0.62 * KEY.z + 0.16 * FILL.z), 1.0);
}`;e.s(["loadCrumples",0,r,"makeSheet",0,function(e,t,l,r,o){let{cols:n,rows:c,frames:s}=t,f=n*c,d=new Float32Array(3*f),u=new Float32Array(2*f),h=[];for(let e=0;e<c;e++)for(let t=0;t<n;t++){let l=e*n+t;u[2*l]=t/(n-1),u[2*l+1]=e/(c-1)}for(let e=0;e<c-1;e++)for(let t=0;t<n-1;t++){let l=e*n+t,r=l+1,o=l+n+1,a=l+n;h.push(l,r,o,l,o,a)}let v=new e.BufferGeometry,g=new e.BufferAttribute(d,3).setUsage(e.DynamicDrawUsage);v.setAttribute("position",g),v.setAttribute("uv",new e.BufferAttribute(u,2)),v.setIndex(h);let p=new e.CanvasTexture(l);p.colorSpace=e.NoColorSpace,p.anisotropy=4;let m=[(t.pin[0]-.5)*r,(.5-t.pin[1])*o],y={map:{value:p},crease:{value:0},size:{value:new e.Vector2(r,o)},staple:{value:new e.Vector2(t.pin[0]*r,t.pin[1]*o)},tear:{value:new e.Vector4}},w=new e.ShaderMaterial({uniforms:y,vertexShader:a,fragmentShader:i,side:e.DoubleSide}),S=new e.Mesh(v,w);S.frustumCulled=!1;let x=r/t.w,b=o/t.h,C=(x+b)/2,A=t.variants[0],M=C,F=e=>{let t=Math.min(s-1,Math.max(0,e)*(s-1)),l=Math.min(s-2,Math.floor(t)),r=t-l,o=l*f*3,a=o+3*f;for(let e=0;e<3*f;e+=3)d[e]=x*(A[o+e]+(A[a+e]-A[o+e])*r),d[e+1]=b*(A[o+e+1]+(A[a+e+1]-A[o+e+1])*r),d[e+2]=M*(A[o+e+2]+(A[a+e+2]-A[o+e+2])*r);g.needsUpdate=!0,v.computeVertexNormals(),w.uniforms.crease.value=.6*Math.min(1,Math.max(0,(e-.15)/.5))};return F(0),{mesh:S,set:F,pick:(e,l)=>{A=t.variants[e%t.variants.length],M=l?-C:C},tear:e=>{y.tear.value.set(e?.r??0,e?.f??0,e?.g??0,+!!e)},pin:m,middle:()=>{let e=0,t=0,l=0;for(let r=0;r<3*f;r+=3)e+=d[r],t+=d[r+1],l+=d[r+2];return[e/f,t/f,l/f]},dispose:()=>{v.dispose(),w.dispose(),p.dispose()}}},"snapshot",0,function(e,t){let l=e.getBoundingClientRect(),r=l.width,a=l.height,i=document.createElement("canvas");i.width=Math.ceil(r*t),i.height=Math.ceil(a*t);let n=i.getContext("2d");n.scale(i.width/r,i.height/a);let c=e=>{let t=e.getBoundingClientRect();return{x:t.left-l.left,y:t.top-l.top,w:t.width,h:t.height}},s=getComputedStyle(e),f=parseFloat(s.getPropertyValue("--z"))||7;n.beginPath(),n.moveTo(0,f);for(let e=0;e<r;e+=2*f)n.lineTo(e+f,0),n.lineTo(Math.min(r,e+2*f),f);n.lineTo(r,a-f);for(let e=r;e>0;e-=2*f)n.lineTo(Math.max(0,e-f),a),n.lineTo(Math.max(0,e-2*f),a-f);n.closePath(),n.fillStyle=s.backgroundColor,n.fill();let d=n.createLinearGradient(0,0,0,a);d.addColorStop(0,"rgba(0,0,0,0.06)"),d.addColorStop(.08,"rgba(0,0,0,0)"),d.addColorStop(.92,"rgba(0,0,0,0)"),d.addColorStop(1,"rgba(0,0,0,0.07)"),n.fillStyle=d,n.fill(),e.querySelectorAll(".rc-rule").forEach(e=>{let t=c(e),l=getComputedStyle(e);if(n.fillStyle=l.color,n.globalAlpha=parseFloat(l.opacity),e.classList.contains("rc-double"))n.fillRect(t.x,t.y,t.w,1.5),n.fillRect(t.x,t.y+t.h-1.5,t.w,1.5);else for(let e=0;e<t.w;e+=9)n.fillRect(t.x+e,t.y,Math.min(5,t.w-e),t.h);n.globalAlpha=1}),e.querySelectorAll(".rc-cta").forEach(e=>{let t=c(e);n.fillStyle=getComputedStyle(e).backgroundColor,n.fillRect(t.x,t.y,t.w,t.h)}),e.querySelectorAll(".rc-bars svg").forEach(e=>{let t=c(e);n.fillStyle=getComputedStyle(e).color,e.querySelectorAll("rect").forEach(e=>n.fillRect(t.x+e.getAttribute("x")*t.w/200,t.y,e.getAttribute("width")*t.w/200,t.h))}),e.querySelectorAll(".rc-logo").forEach(e=>{let t=c(e),l=getComputedStyle(e),r=parseFloat(l.borderTopWidth)||1.5;n.strokeStyle=l.color,n.lineWidth=r,n.beginPath(),n.arc(t.x+t.w/2,t.y+t.h/2,t.w/2-r/2,0,2*Math.PI),n.stroke();let a=e.querySelector("svg");if(!a)return;let i=c(a);n.save(),n.translate(i.x,i.y),n.scale(i.w/100,i.h/100),n.lineCap="round",n.lineJoin="round",n.lineWidth=5.5,n.stroke(new Path2D(o.lines)),n.fillStyle=l.color,n.fill(new Path2D(o.solid)),n.stroke(new Path2D(o.solid)),n.strokeStyle="#8c8c8c",n.lineWidth=6,n.stroke(new Path2D(o.crease)),n.restore()});let u=document.createRange(),h=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),v=new Map;n.textBaseline="alphabetic";for(let e=h.nextNode();e;e=h.nextNode()){let t=getComputedStyle(e.parentElement);if("hidden"===t.visibility)continue;let r=`${t.fontStyle} ${t.fontWeight} ${t.fontSize} ${t.fontFamily}`,o="uppercase"===t.textTransform;if(n.font=r,n.fillStyle=t.color,!v.has(r)){let e=n.measureText("Hg");v.set(r,e.fontBoundingBoxAscent??e.actualBoundingBoxAscent)}let a=v.get(r);for(let t=0;t<e.data.length;t++){let r=e.data[t];if(!r.trim())continue;u.setStart(e,t),u.setEnd(e,t+1);let i=u.getBoundingClientRect();i.width&&n.fillText(o?r.toUpperCase():r,i.left-l.left,i.top-l.top+a)}}return i}])}]);