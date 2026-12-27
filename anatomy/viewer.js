// Mô hình cơ thể 3D dạng khối: ranh giới và độ nổi của khối theo cơ thật trong dữ liệu giải phẫu BodyParts3D (xem LICENSE.txt).
// co-the.bin chỉ chứa nửa người, nửa kia là bản lật gương.
import * as T from 'three'
import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js'

const base=new URL('.',document.currentScript.src).href,ver=new URL(document.currentScript.src).search
let assets=null
function load(){
 return assets??=(async()=>{
  const res=await fetch(base+'co-the.bin'+ver)
  if(!res.ok)throw Error('co-the.bin '+res.status)
  let raw=new Uint8Array(await res.arrayBuffer());if(raw[0]===0x1f&&raw[1]===0x8b)raw=gunzipSync(raw)
  const n=new DataView(raw.buffer,raw.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n)))
  let at=4+n
  const take=(C,count)=>{const a=new C(raw.slice(at,at+count*C.BYTES_PER_ELEMENT).buffer);at+=count*C.BYTES_PER_ELEMENT;return a}
  const weave=(a,k,f=x=>x)=>{const o=new Float32Array(a.length);for(let c=0;c<k;c++)for(let i=0;i<h.v;i++)o[i*k+c]=f(a[c*h.v+i],c);return o}
  const pos=weave(take(Uint16Array,h.v*3),3,(x,c)=>h.lo[c]+x/65535*(h.hi[c]-h.lo[c]))
  const index=take(Uint16Array,h.i),nor=weave(take(Int8Array,h.v*3),3,x=>x/127),info=new Uint8Array(h.v*4)
  for(let c=0;c<4;c++){const a=take(Uint8Array,h.v);for(let i=0;i<h.v;i++)info[i*4+c]=a[i]}
  // Tâm và cỡ từng nhóm cơ, để phóng to đúng chỗ.
  const box={},mid={};for(let i=0;i<h.v;i++){const k=h.keys[info[i*4+2]];if(!k)continue;const p=new T.Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]);(box[k]??=new T.Box3()).expandByPoint(p);const m=mid[k]??=[new T.Vector3(),0];m[0].add(p);m[1]++}
  for(const k in mid)mid[k]=mid[k][0].divideScalar(mid[k][1])
  return {pos,index,nor,info,keys:h.keys,box,mid}
 })().catch(e=>{assets=null;throw e})
}

// info: x = khoảng cách tới rãnh giữa các khối, y = độ thoáng (bóng), z = nhóm cơ, w = 3 nếu là đầu, tay, chân.
const vert=`attribute vec4 info;varying vec3 vN;varying float vGap,vAo,vSkin,vSel,vKey;varying vec4 vTint;uniform float sel;uniform vec4 tint[16];
void main(){vGap=info.x/255.;vAo=info.y/255.;vSkin=step(2.5,info.w);int k=int(info.z+.5);vKey=k>0?1.:0.;vSel=k>0&&abs(info.z-sel)<.5?1.:0.;vTint=k<16?tint[k]:vec4(0.);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const frag=`uniform float picked;varying vec3 vN;varying float vGap,vAo,vSkin,vSel,vKey;varying vec4 vTint;
float lin(float c){return c<=.0031308?c*12.92:1.055*pow(c,1./2.4)-.055;}
float box(vec3 r,vec3 at,vec2 size,float soft){vec3 z=normalize(at),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);float d=dot(r,z);vec2 p=abs(vec2(dot(r,x),dot(r,y))/max(d,.01))-size;return d>0.?smoothstep(soft,-soft,max(p.x,p.y)):0.;}
void main(){
 vec3 n=normalize(vN),v=vec3(0.,0.,1.),r=reflect(-v,n);
 float edge=smoothstep(.03,.17,vGap),plate=smoothstep(.03,.75,vGap),body=1.-vSkin;edge=mix(edge,1.,vSkin);plate=mix(plate,1.,vSkin);
 vec3 base,groove,tint=vTint.rgb;float a=vTint.a,gloss;
 vec3 pick=vec3(.005,.21,.071);
 vec3 t=mix(vec3(.20,.42,.38),tint*2.2,min(1.,a*1.2));base=t*.055+vec3(.006,.012,.011);groove=t*1.7;gloss=1.15;
 base=mix(base,mix(base,vec3(dot(base,vec3(.35,.5,.15))),.6)*.55,picked*(1.-vSel));groove*=mix(1.,.6,picked*(1.-vSel));
 base=mix(base,pick,vSel);groove=mix(groove,vec3(.35,1.7,.85),vSel);
 base=mix(base,vec3(.030,.042,.041),vSkin);
 vec3 k=normalize(vec3(-.50,.62,.66));float d=max(dot(n,k),0.),fr=.04+.96*pow(1.-max(n.z,0.),5.),ao=mix(.10,1.,vAo*vAo)*mix(.45,1.,plate);
 vec3 c=mix(groove,base,edge);
 // Đèn chính hắt từ trên trái, hai tấm đèn viền hai bên, ánh nền lạnh từ trên.
 vec3 o=c*(vec3(.40,.50,.52)*(.5+.5*n.y)*ao+vec3(1.,.97,.93)*2.5*d*mix(ao,1.,.25)+vec3(.35,.95,.75)*1.1*pow(max(dot(n,normalize(vec3(.95,.1,.05))),0.),1.5)*ao);
 float s=box(r,vec3(-.62,.72,.60),vec2(.34,.55),.22)*.9+box(r,vec3(.98,.25,.10),vec2(.16,1.3),.12)*1.1+box(r,vec3(-.98,.05,-.12),vec2(.20,1.4),.14)*.8;
 o+=s*(fr+.035)*gloss*mix(1.,.35,vSkin)*edge*ao*vec3(1.,1.02,1.);
 o=mix(groove*.9,o,edge)+(1.-smoothstep(.0,.55,vGap))*groove*.16*body+pow(1.-max(n.z,0.),2.5)*groove*.22*body;
 o=o*(1.+o*.12)/(1.+o*.42);gl_FragColor=vec4(lin(o.r),lin(o.g),lin(o.b),1.);
}`

window.createTarget=function(canvas,select,angle=0,{onready,onerror,onframe,zoom=false}={}){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 const scene=new T.Scene(),body=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
 scene.add(body);body.rotation.y=angle
 let data=null,meshes=[],mat=null,key='',closed=false,raf=0,tintBy={},tints=Array.from({length:16},()=>new T.Vector4())
 const FULL={x:0,y:.86,s:.92},cur={...FULL}
 // Khung nhìn cần tới: cả người, hoặc nhóm cơ đang chọn (đi theo khi xoay).
 const goal=()=>{
  const b=zoom&&data?.box[key];if(!b)return FULL
  const c=b.getCenter(new T.Vector3()),a=body.rotation.y,near=(-c.x)*-Math.sin(a)+c.z*Math.cos(a)>c.x*-Math.sin(a)+c.z*Math.cos(a)?-1:1
  const wide=['chest','abs','traps','lowerback','lats','upback'].includes(key),x=wide?0:c.x*near
  return {x:x*Math.cos(a)+c.z*Math.sin(a),y:c.y,s:Math.max(.17,(b.max.y-b.min.y)*.62,wide?.27:0)}}
 const frame=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
  const s=Math.max(cur.s,(zoom?cur.s:.40)*h/w*(zoom?.8:1));camera.top=s;camera.bottom=-s;camera.right=s*w/h;camera.left=-camera.right
  camera.position.set(cur.x,cur.y,5);camera.updateProjectionMatrix();renderer.render(scene,camera);onframe?.()}
 const draw=(snap=true)=>{cancelAnimationFrame(raf);if(snap)Object.assign(cur,goal());if(!closed)frame()}
 const glide=()=>{cancelAnimationFrame(raf);if(matchMedia('(prefers-reduced-motion:reduce)').matches)return draw()
  const step=()=>{const g=goal();let far=0;for(const k of ['x','y','s']){const d=g[k]-cur[k];cur[k]+=d*.2;far=Math.max(far,Math.abs(d))}
   if(closed)return;if(far<.002)return draw();frame();raf=requestAnimationFrame(step)};step()}
 const setKey=()=>{if(!mat)return;mat.uniforms.sel.value=key?data.keys.indexOf(key):-1;mat.uniforms.picked.value=key?1:0
  tints.forEach((t,i)=>{const c=tintBy[data.keys[i]];c?t.set(...c):t.set(0,0,0,0)})}
 load().then(d=>{
  if(closed)return
  data=d
  mat=new T.ShaderMaterial({uniforms:{sel:{value:-1},picked:{value:0},tint:{value:tints}},vertexShader:vert,fragmentShader:frag,side:T.DoubleSide})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d.pos,3));g.setAttribute('normal',new T.BufferAttribute(d.nor,3));g.setAttribute('info',new T.BufferAttribute(d.info,4));g.setIndex(new T.BufferAttribute(d.index,1))
  for(const x of [1,-1]){const m=new T.Mesh(g,mat);m.scale.x=x;body.add(m);meshes.push(m)}
  setKey();draw();onready?.()
 }).catch(e=>{if(!closed)onerror?.(e)})
 const obs=new ResizeObserver(()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);draw()});obs.observe(canvas)
 canvas.addEventListener('webglcontextrestored',()=>draw())
 let start=null
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,body.rotation.y];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start){body.rotation.y=start[2]+(e.clientX-start[0])*.012;draw()}}
 canvas.onpointercancel=()=>start=null
 canvas.onpointerup=e=>{
  if(!start)return;const s=start;start=null;if(!data||Math.hypot(e.clientX-s[0],e.clientY-s[1])>6)return
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-2*(e.clientY-r.top)/r.height),camera)
  const hit=ray.intersectObjects(meshes)[0],k=hit&&data.keys[data.info[hit.face.a*4+2]];if(k)select(k)}
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();body.rotation.y+=(e.key==='ArrowLeft'?-1:1)*Math.PI/8;draw()}}
 return {
  get angle(){return body.rotation.y},get zoom(){return zoom},
  turn(a){body.rotation.y=a;draw()},
  paint(k){key=k;setKey();zoom?glide():draw()},
  tint(by){tintBy=by;setKey()},
  // Vị trí trên màn hình của một nhóm cơ, nửa bên trái hoặc bên phải khung nhìn.
  at(k,left){const c=data?.mid[k];if(!c)return null;const w=canvas.clientWidth,h=canvas.clientHeight;body.updateMatrixWorld()
   const p=[1,-1].map(s=>new T.Vector3(c.x*s,c.y,c.z).applyMatrix4(body.matrixWorld).project(camera)).map(q=>[(q.x+1)/2*w,(1-q.y)/2*h]).sort((a,b)=>a[0]-b[0]);return p[left?0:1]},
  // Vòng đo quanh thân hoặc quanh một bên tay, chân: [tâm x, tâm y, nửa bề ngang] trên màn hình, đổi theo góc xoay.
  ring([x,y,z,rx,rz],left){if(!data)return null;const w=canvas.clientWidth,h=canvas.clientHeight,a=body.rotation.y;body.updateMatrixWorld()
   const at=q=>{q.project(camera);return [(q.x+1)/2*w,(1-q.y)/2*h]},c=[x,-x].map(i=>at(new T.Vector3(i,y,z).applyMatrix4(body.matrixWorld))).sort((a,b)=>a[0]-b[0])[left?0:1]
   return [...c,Math.hypot(rx*Math.cos(a),rz*Math.sin(a))*w/(camera.right-camera.left)]},
  focus(on){zoom=on;glide()},
  close(){closed=true;cancelAnimationFrame(raf);obs.disconnect();meshes[0]?.geometry.dispose();mat?.dispose();renderer.dispose();renderer.forceContextLoss()}
 }
}
