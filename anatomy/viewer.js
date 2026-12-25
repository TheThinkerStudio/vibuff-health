import * as T from './three.module.js'
// Upright model authored in Z-up coordinates. No orbital controls.
window.createTarget=function(canvas,select,angle=0){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 const scene=new T.Scene(),body=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
 camera.position.set(0,-5,0);camera.up.set(0,0,1);camera.lookAt(0,0,0);scene.add(body);body.position.z=-.99;body.rotation.z=angle
 const light=(x,y,z,c,i)=>{let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 scene.add(new T.AmbientLight(0xb6d3d0,1.05));light(-3,-4,5,0xffffff,2.15);light(3,2,2,0x66ffc8,3);light(1,-2,-1,0x8abaea,.55)
 // rings: height, lateral center, depth center, horizontal radius, depth radius
 const parts=[]
 function form(key,points,sign=1,color=0x77928e){
 const N=36,vs=[],ix=[],curves=points[0].map((v,k)=>new T.SplineCurve(points.map((p,i)=>new T.Vector2(i,p[k]))))
 for(let j=0;j<=40;j++){
 const [z,x,y,a,b]=curves.map(c=>c.getPoint(j/40).y)
 for(let i=0;i<N;i++){
 let t=i*2*Math.PI/N;vs.push(sign*x+Math.max(.001,a)*Math.cos(t),y+Math.max(.001,b)*Math.sin(t),z)
 if(j){let u=(j-1)*N+i,v=(j-1)*N+(i+1)%N;ix.push(u,v,u+N,v,v+N,u+N)}
 }}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ix);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.65}));m.userData={key,color};body.add(m);parts.push(m)
 }
 form('',[[.83,0,0,.01,.01],[.94,0,0,.166,.106],[1.18,0,0,.15,.095],[1.45,0,0,.221,.122],[1.56,0,0,.224,.101],[1.64,0,0,.082,.062],[1.75,0,0,.056,.05],[1.78,0,0,0,0]],1,0x435854)
 form('',[[1.66,0,-.054,.005,.005],[1.687,0,-.035,.063,.072],[1.76,0,-.009,.098,.107],[1.87,0,0,.096,.102],[1.925,0,0,.063,.072],[1.946,0,0,0,0]],1,0x92aaa4)
 function oval(k,x,y,z,a,b,c,s,dx=0,color){form(k,Array.from({length:13},(_,i)=>{let t=Math.PI*i/12;return[z-c*Math.cos(t),x-dx*Math.cos(t),y,a*Math.sin(t),b*Math.sin(t)]}),s,color)}
 for(let s of [-1,1]){
 oval('traps',.087,.057,1.535,.087,.054,.148,s,-.063)
 oval('delt',.248,0,1.485,.091,.112,.121,s,-.027)
 form('chest',[[1.373,.087,-.107,0,0],[1.385,.096,-.102,.085,.034],[1.426,.103,-.097,.099,.052],[1.497,.112,-.091,.104,.046],[1.538,.102,-.083,.081,.028],[1.56,.071,-.081,0,0]],s)
 oval('lats',.122,.071,1.347,.087,.063,.193,s,.049)
 oval('lowerback',.056,.072,1.16,.051,.043,.184,s,.014)
 oval('obliques',.117,-.036,1.207,.044,.059,.168,s,.017)
 for(let j=0;j<4;j++)oval('abs',.046,-.096,1.325-j*.077,.044,.032,.045,s,0,0x708982)
 oval('biceps',.307,-.037,1.304,.062,.066,.157,s,-.036)
 oval('triceps',.304,.046,1.321,.067,.067,.168,s,-.041)
 form('forearm',[[.87,.424,0,0,0],[.93,.411,0,.035,.04],[1.123,.359,0,.06,.064],[1.21,.33,0,.04,.047],[1.236,.329,0,0,0]],s)
 oval('',.43,0,.854,.04,.051,.088,s,-.017,0x879f99)
 oval('glutes',.089,.095,.924,.091,.093,.121,s)
 oval('quads',.113,-.037,.712,.094,.096,.269,s,-.02)
 oval('hams',.116,.05,.719,.088,.079,.25,s,-.018)
 oval('tibialis',.148,-.021,.304,.05,.054,.237,s,-.009)
 oval('calves',.14,.035,.338,.065,.067,.186,s,-.009)
 oval('',.159,-.038,.07,.052,.114,.053,s,0,0x78918c)
 }
 form('',[[.769,0,0,.005,.005],[.809,0,0,.204,.128],[.969,0,0,.194,.135],[1.045,0,0,.167,.119],[1.065,0,0,.012,.01]],1,0x1a302c)
 const draw=()=>renderer.render(scene,camera)
 const obs=new ResizeObserver(()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const d=Math.max(1.05,.55*h/w);camera.top=d;camera.bottom=-d;camera.right=d*w/h;camera.left=-camera.right;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()});obs.observe(canvas)
 let start=null
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,body.rotation.z];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start){body.rotation.z=start[2]+(e.clientX-start[0])*.014;draw()}}
 canvas.onpointercancel=()=>start=null
 canvas.onpointerup=e=>{if(!start)return;let s=start;start=null;if(Math.hypot(e.clientX-s[0],e.clientY-s[1])>6)return
 const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-2*(e.clientY-rect.top)/rect.height),camera)
 const hit=ray.intersectObjects(parts)[0]?.object.userData.key;if(hit)select(hit)}
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();body.rotation.z+=(e.key==='ArrowLeft'?-1:1)*Math.PI/8;draw()}}
 return {get angle(){return body.rotation.z},turn(a){body.rotation.z=a;draw()},paint(key){for(const m of parts){const active=m.userData.key===key;m.material.color.set(active?0x2aff94:m.userData.color);m.material.emissive.set(active?0x05642d:0)}draw()},close(){obs.disconnect();for(const m of parts){m.geometry.dispose();m.material.dispose()}renderer.dispose();renderer.forceContextLoss()}}
}
