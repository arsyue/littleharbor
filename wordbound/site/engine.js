import * as T from './vendor/three.module.js'
import {makeHero,makePlayer,makeRoom} from './world.js'
import {makeDistrict} from './places.js'
import {gridFor} from './path.js'
import {paintWorld} from './soft.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const {sin,cos,PI}=Math
const v=new T.Vector3(),zero=new T.Vector3(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
const basic=new T.MeshBasicMaterial({vertexColors:true})
const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,flatShading:true})
function compile(root){
 // Merge the static triangle buffers into two draws and keep original nodes for picking.
 root.updateMatrixWorld(true)
 const result=new T.Group(),lit=[],glow=[],effects=[],moves=[]
 const chain=(o,dynamic=false)=>{
 if(o.userData.motion){
 moves.push({o,p:o.position.clone(),r:o.rotation.clone(),...o.userData.motion})
 dynamic=true
 }
 if(o.userData.effect){effects.push(o);return}
 if(o.isMesh&&!dynamic){
 const em=o.material.emissiveIntensity||0
 ;(em>.35?glow:lit).push(o);o.visible=false
 }
 for(const c of o.children)chain(c,dynamic)
 }
 chain(root)
 for(const list of [lit,glow]){
 let nv=0,ni=0
 for(const o of list){let n=o.geometry.attributes.position.count;nv+=n;ni+=o.geometry.index?.count??n}
 if(!ni)continue
 let pos=new Float32Array(nv*3),rgb=new Float32Array(nv*3),index=nv>65535?new Uint32Array(ni):new Uint16Array(ni),off=0,offset=0
 for(const o of list){
 const p=o.geometry.attributes.position,t=o.geometry.index?.array,c=o.material.color
 for(let i=0;i<p.count;i++){
 v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(pos,(off+i)*3)
 c.toArray(rgb,(off+i)*3)
 }
 for(let k=0;k<(t?t.length:p.count);k++)index[offset++]=off+(t?t[k]:k)
 off+=p.count
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals()
 const mesh=new T.Mesh(g,list===lit?flat:basic);mesh.castShadow=mesh.receiveShadow=list===lit;result.add(mesh)
 }
 return {result,effects,moves}
}
let glowTex
function stamp(){
 if(!glowTex){
 const b=document.createElement('canvas');b.width=b.height=128
 const ctx=b.getContext('2d'),c=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [i,a] of [[0,1],[.13,.66],[.33,.28],[.63,.086],[1,0]])c.addColorStop(i,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=c;ctx.fillRect(0,0,128,128)
 glowTex=new T.CanvasTexture(b)
 }
 return glowTex
}
function emitLight(o){
 const {kind,size,color,opacity}=o.userData.effect
 if(kind==='halo'){
 let m=new T.SpriteMaterial({map:stamp(),color,opacity,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending})
 let l=new T.Sprite(m);l.scale.set(size,size,1);l.renderOrder=4;o.add(l)
 }else{
 const g=new T.CylinderGeometry(size*.188,.164,size,28,1,true)
 g.translate(0,size/2,0);g.rotateX(PI/2)
 const m=new T.ShaderMaterial({uniforms:{tone:{value:new T.Color(color)},alpha:{value:opacity}},vertexShader:'varying vec2 vv; varying float edge; void main(){vv=uv;edge=abs((normalMatrix*normal).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vv;varying float edge;uniform vec3 tone;uniform float alpha;void main(){float a=pow(1.-vv.y,1.38)*alpha*(.22+edge);gl_FragColor=vec4(tone,a);}',side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const beam=new T.Mesh(g,m);beam.renderOrder=3;o.add(beam)
 }
}
function advanceMoves(moves,t){
 const a=clamp((t-.12)/2.95,0,1),travel=a*a*(3-2*a)
 for(const {o,p,r,kind,speed,range,phase} of moves){
 const k=t*speed+phase
 switch(kind){
 case 'bob':o.position.y=p.y+sin(k)*range;break
 case 'float':o.position.y=p.y+sin(k)*range;o.rotation.z=r.z+cos(k)*.039;break
 case 'flap':o.rotation.z=r.z+Math.sign(p.x)*sin(t*speed)*range;break
 case 'sail':
   o.position.x=p.x+5.156*travel;o.position.z=p.z-.991*travel+.028*sin(PI*travel)
   o.position.y=p.y+sin(k*3.1)*range;o.rotation.z=r.z+.042*sin(k*3.1);break
 case 'rise':
   o.position.x=p.x+1.36*travel;o.position.y=p.y+5.66*travel
   o.rotation.z=r.z+sin(t*2.2)*range*.49;break
 case 'swim':
   o.position.z=p.z+3.24*travel;o.position.x=p.x-.26*travel
   o.position.y=p.y+sin(k)*range;o.rotation.y=r.y+.129*sin(k*1.5);break
 case 'prop':o.rotation.x=r.x+t*speed;break
 case 'orbit':o.rotation.y=r.y+t*speed+phase;break
 case 'pendulum':o.rotation.z=r.z+sin(k)*range;break
 case 'roll':o.rotation.z=r.z+t*speed;break
 case 'sweep':o.rotation.y=r.y+sin(k)*range;break
 }
 }
}
import {buddy} from './buddy.js'
function driftingLights(route){
 let count=route===0?37:route===1?121:61
 let raw=new Float32Array(count*3)
 for(let i=0;i<count;i++){raw[i*3]=Math.random()*11.12-5.56;raw[i*3+1]=Math.random()*4.9-.17;raw[i*3+2]=Math.random()*7.95-4.32}
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(raw,3);g.setAttribute('position',p)
 const mat=new T.PointsMaterial({map:stamp(),size:route===0?.132:.152,transparent:true,opacity:route===1?.82:.754,depthWrite:false,blending:T.AdditiveBlending,color:[0xffdf91,0xe5f5ff,0x9cffef][route]})
 const points=new T.Points(g,mat);points.frustumCulled=false;points.renderOrder=6
 return {points,free(){g.dispose();mat.dispose()},update(dt,t){
 for(let i=0;i<count;i++){
 let a=i*3,rate=route===1?-.615:route===0?.116:.41
 raw[a]+=dt*(route===1?.187:.056)*cos(t*.91+i*91.2)
 raw[a+1]+=rate*dt*(.62+(i%9)*.071)
 if(raw[a+1]<-.16)raw[a+1]=4.84
 if(raw[a+1]>4.86)raw[a+1]=-.14
 }
 p.needsUpdate=true
 }}
}
export class AdventureStage{
 constructor(container,callbacks,forceCanvas=false){
 this.box=container;this.cb=callbacks;this.c=document.createElement('canvas');this.box.prepend(this.c)
 this.phone=matchMedia('(pointer:coarse)').matches||innerHeight<560
 this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 this.scene=new T.Scene();this.cam=new T.OrthographicCamera(-8,8,6,-6,.1,80)
 this.scale=1;this.down=new Map();this.keys=new Set();this.facing=0;this.pos=null;this.dirty=true;this.lastTime=0;this.lastPaint=0;this.low=false;this.pause=false
 try{
 if(forceCanvas)throw new Error('Canvas fallback')
 const ctx=this.c.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'default'})
 if(!ctx)throw new Error('WebGL 2 unavailable')
 this.r=new T.WebGLRenderer({canvas:this.c,context:ctx,alpha:true,antialias:true})
 this.r.setClearColor(0,0);this.r.outputColorSpace=T.SRGBColorSpace
 this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;this.r.shadowMap.autoUpdate=false
 const fill=new T.HemisphereLight(0xe1eeff,0xc68ca0,1.65);this.scene.add(fill)
 const light=new T.DirectionalLight(0xffe0b0,2.86)
 light.position.set(-5.189,9.17,6.678);light.castShadow=true
 const size=this.phone?1024:2048
 light.shadow.mapSize.set(size,size)
 Object.assign(light.shadow.camera,{near:.4,far:28,left:-7,right:7,top:7,bottom:-7});light.shadow.camera.updateProjectionMatrix()
 light.shadow.bias=-.00032;light.shadow.normalBias=.018;light.shadow.radius=3;this.scene.add(light)
 const rim=new T.DirectionalLight(0x9dceff,1.454);rim.position.set(4.6,5.9,-7.8);this.scene.add(rim)
 this.c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.cb.lost?.()})
 this.c.addEventListener('webglcontextrestored',()=>{this.r.shadowMap.needsUpdate=true;this.dirty=true})
 }catch(error){
 this.r=null;this.low=true
 this.ctx=this.c.getContext('2d')
 if(!this.ctx){let fresh=document.createElement('canvas');this.c.replaceWith(fresh);this.c=fresh;this.ctx=this.c.getContext('2d')}
 }
 this.bind();this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(container)
 requestAnimationFrame(t=>this.tick(t))
 }
 disposeWorld(){
 this.endFocus()
 if(this.dust){this.scene.remove(this.dust.points);this.dust.free();this.dust=null}
 if(this.merged){for(const m of this.merged.children)m.geometry.dispose();this.scene.remove(this.merged);this.merged=null}
 if(this.world){
 this.world.traverse(o=>{if(o.userData.effect){for(let f of o.children){if(f.isMesh)f.geometry.dispose();f.material.dispose()}}})
 this.scene.remove(this.world)
 }
 if(this.actor){
 this.actor.g.traverse(o=>{if(o.isSprite)o.material.dispose()})
 this.scene.remove(this.actor.g)
 }
 if(this.shadow){this.scene.remove(this.shadow);this.shadow.material.dispose()}
 this.moves=[];this.buddy=null;this.actor=null;this.path=[];this.action=null;this.shadow=null;this.keys.clear();this.down.clear()
 }
 show(route,chapter=null,progress={},keep=false){
 let previous=this.actor?.g.position.clone(),rot=this.actor?.g.rotation.y
 this.disposeWorld();this.hero=!chapter;this.route=route;this.chapter=chapter
 this.box.classList.toggle('at-home',this.hero)
 this.spots=[];this.timeBase=performance.now()*.001
 if(!keep){this.yaw=this.hero?.505:.314;this.el=this.hero?.384:.567;this.scale=1}
 if(this.hero)this.world=makeHero(route)
 else{
 const {root,spots,spawn}=(chapter.journey?makeDistrict:makeRoom)(chapter,route,progress);this.world=root;this.spots=spots
 this.grid=gridFor(chapter.id,spots,progress)
 this.actor=makePlayer(route)
 const rank=this.cb.rank?.()||0
 if(rank&&progress)this.buddy=buddy(this.actor,route,rank)
 const [x,z]=keep&&previous?[previous.x,previous.z]:spawn
 this.actor.g.position.set(x,.061,z);this.actor.g.rotation.y=keep&&rot!=null?rot:this.yaw+.167
 if(!this.low){
 const sh=new T.Sprite(new T.SpriteMaterial({map:stamp(),color:0x101426,depthWrite:false,opacity:.65,transparent:true}));sh.scale.set(1.152,.593,1);this.shadow=sh;this.scene.add(sh)
 this.actor.g.traverse(o=>{if(o.userData.effect)emitLight(o);if(o.isMesh)o.castShadow=false})
 this.scene.add(this.actor.g)
 }else root.add(this.actor.g)
 }
 if(!this.low){
 const {result,effects,moves}=compile(this.world);this.merged=result;this.scene.add(result);this.scene.add(this.world);this.moves=moves
 effects.forEach(emitLight);this.r.shadowMap.needsUpdate=true
 if(!this.hero&&!this.reduced){this.dust=driftingLights(route);this.scene.add(this.dust.points)}
 }
 this.resize();this.dirty=true
 }
 resize(){
 const w=Math.round(this.box.clientWidth),h=Math.round(this.box.clientHeight)
 if(!w||!h)return
 this.w=w;this.h=h
 if(this.r){this.r.setPixelRatio(Math.min(devicePixelRatio||1,this.phone?1.66:1.8,Math.sqrt(2550000/(w*h))));this.r.setSize(w,h,false)}
 else {let q=Math.min(1,1010/w,786/h);this.c.width=Math.round(w*q);this.c.height=Math.round(h*q)}
 this.frameCamera(0);this.dirty=true
 }
 // Mark the solved mechanism in world space before the chapter summary.
 focusReward(){
 if(this.hero||this.reduced||this.low)return 32
 const spot=this.spots.find(o=>o.i===3)
 if(!spot)return 40
 this.endFocus()
 const duration=1560,group=new T.Group()
 this.scene.add(group)
 const mesh=(g,m,x,y,z)=>{const obj=new T.Mesh(g,m);obj.position.set(x,y,z);group.add(obj);return obj}
 const metal=new T.MeshStandardMaterial({color:0xe6b05b,metalness:.36,roughness:.4})
 const glow=new T.MeshBasicMaterial({color:0xffe99b})
 const tint=new T.MeshStandardMaterial({color:[0xb44335,0x3053a7,0x176779][this.route],roughness:.45})
 mesh(new T.CylinderGeometry(.356,.356,.09,24),tint,0,0,0).rotation.x=Math.PI/2
 mesh(new T.TorusGeometry(.365,.042,6,32),metal,0,0,0)
 for(let j=0;j<4;j++){
 const point=mesh(new T.OctahedronGeometry(1),glow,0,0,.06);point.scale.set(.058,j%2?.189:.294,.047);point.rotation.z=j*PI/4
 }
 const halo=new T.Sprite(new T.SpriteMaterial({map:stamp(),color:0xffc355,opacity:.48,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 halo.scale.set(2.77,2.77,1);halo.position.z=-.12;group.add(halo)
 const target=new T.Vector3(spot.x,spot.h+.104,spot.z)
 this.focus={group,start:performance.now(),duration,target,materials:[metal,glow,tint,halo.material]}
 this.box.classList.add('revealing');this.dirty=true
 return duration+30
 }
 endFocus(){
 if(!this.focus)return
 const {group,materials}=this.focus;this.focus=null;this.scene.remove(group)
 for(const a of group.children)if(a.isMesh)a.geometry.dispose()
 materials.forEach(m=>m.dispose());this.box.classList.remove('revealing');this.dirty=true
 }
 frameCamera(time){
 const {cam,w,h,hero}=this;if(!w||!h)return
 const shape=w/h
 let H=hero?Math.max(this.route===2?9.33:10.12,10.77/shape):this.chapter?.journey?Math.max(10.24,14.1/shape):Math.max(11.64,13.964/shape)
 H/=this.scale
 Object.assign(cam,{left:-H*shape/2,right:H*shape/2,top:H/2,bottom:-H/2})
 let turn=this.yaw+(hero&&!this.reduced&&!this.low&&!this.down.size?.099*sin(time*.26):0)
 let tx=0,ty=hero?(this.route===2?1.32:1.616):1.05,tz=0
 if(!hero&&this.actor&&this.scale>1){let q=(this.scale-1)*.622;tx=this.actor.g.position.x*q;tz=this.actor.g.position.z*q}
 if(this.focus){
 const {group,start,duration,target}=this.focus
 const a=clamp((performance.now()-start)/duration,0,1)
 const amp=sin(PI*a)**2
 const n=clamp(.63*amp,0,1)
 H/=1+.36*amp
 Object.assign(cam,{left:-H*shape/2,right:H*shape/2,top:H/2,bottom:-H/2})
 tx+=(target.x-tx)*n;tz+=(target.z-tz)*n;ty+=(target.y-ty)*n
 turn+=.137*amp
 group.position.copy(target);group.position.y+=.62*sin(a*PI)
 group.scale.setScalar(Math.max(.001,Math.min(1.47,sin(a*PI)*3.69)))
 group.rotation.set(-.335,this.yaw+PI*2*(1-(1-a)**3),.1)
 if(a>=1)this.endFocus()
 }
 cam.position.set(tx+sin(turn)*cos(this.el)*24,ty+sin(this.el)*24,tz+cos(turn)*cos(this.el)*24)
 cam.lookAt(tx,ty,tz);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 refresh(){this.scale=1;this.yaw=this.hero?.505:.314;this.el=this.hero?.384:.567;this.dirty=true}
 zoom(delta){this.scale=clamp(this.scale+delta,.82,1.62);this.dirty=true}
 project(x,y,z){v.set(x,y,z).project(this.cam);return [(1+v.x)*this.w/2,(1-v.y)*this.h/2]}
 placeMarkers(){
 if(this.hero)return
 let positions=[]
 for(let s of this.spots){
 let [x,y]=this.project(s.x,s.h,s.z);positions.push({i:s.i,x,y})
 }
 this.cb.positions(positions,this.w,this.h)
 }
 go(x,z,then,face){
 if(!this.actor)return
 const q=this.actor.g.position
 this.path=this.grid.path([q.x,q.z],[x,z]);this.action=then||null;this.face=face;this.dirty=true
 if(!then)this.cb.target?.(this.path.at(-1)||[x,z])
 }
 inspect(index){
 const s=this.spots.find(a=>a.i===index)
 if(!s||!this.actor)return
 const id=this.chapter.id
 if(id==='creek'&&(index===4||index===3)&&!this.grid.allowed(0,0)){this.cb.info('木桥还没修好，先调查这侧的木板和工具箱。');return}
 let target=[s.x,s.z+.935]
 if(index===4&&!this.chapter.journey)target=[s.x,s.z]
 if(id==='creek'&&index===2)target=[0,2.15]
 if(id==='dock'&&index===2)target=[-.084,1.38]
 if(id==='creek'&&index===3)target=[1.623,-2.576]
 this.go(...target,()=>this.cb.interact(index),[s.x,s.z])
 }
 click(x,y){
 if(this.hero||this.pause)return
 let rect=this.c.getBoundingClientRect()
 ray.setFromCamera({x:((x-rect.left)/rect.width)*2-1,y:1-((y-rect.top)/rect.height)*2},this.cam)
 const hits=ray.intersectObjects(this.spots.map(s=>s.node),true)
 for(let hit of hits){let q=hit.object;while(q&&q.userData.spot===undefined)q=q.parent;if(q)return this.inspect(q.userData.spot)}
 if(ray.ray.intersectPlane(plane,v)&&Math.abs(v.x)<5.4&&Math.abs(v.z)<4)this.go(v.x,v.z)
 }
 bind(){
 const c=this.c;let press=null,pinch=0
 const dist=()=>{const [a,b]=[...this.down.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
 c.addEventListener('pointerdown',e=>{
 if(this.pause||e.button>0)return
 this.down.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId)
 press={x:e.clientX,y:e.clientY,drag:this.down.size>1,yaw:this.yaw,el:this.el};pinch=dist()
 })
 c.addEventListener('pointermove',e=>{
 if(!press||!this.down.has(e.pointerId))return
 this.down.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(this.down.size>1){let d=dist();if(pinch>0)this.zoom((d-pinch)*.0039);pinch=d;return}
 if(pinch)return
 let dx=e.clientX-press.x,dy=e.clientY-press.y
 if(Math.abs(dx)+Math.abs(dy)>6)press.drag=true
 if(!press.drag)return
 this.yaw=clamp(press.yaw-dx*.0058,this.hero?-4.24:-.61,this.hero?4.25:1.297)
 this.el=clamp(press.el+dy*.0038,this.hero?.19:.336,this.hero?.83:1.128);this.dirty=true
 })
 c.addEventListener('pointerup',e=>{this.down.delete(e.pointerId);if(press&&!press.drag&&!this.pause)this.click(e.clientX,e.clientY);if(!this.down.size)press=null})
 c.addEventListener('pointercancel',e=>{this.down.delete(e.pointerId);press=null})
 c.addEventListener('wheel',e=>{if(this.pause)return;e.preventDefault();this.zoom(-Math.sign(e.deltaY)*.1)},{passive:false})
 window.addEventListener('blur',()=>{this.keys.clear();this.down.clear();press=null})
 window.addEventListener('keydown',e=>{if(this.hero||this.pause||e.altKey||e.ctrlKey||e.metaKey)return
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code)){e.preventDefault();this.keys.add(e.code);this.path=[];this.action=null}
 if(e.code==='KeyE'&&!e.repeat&&this.actor){let p=this.actor.g.position,d=s=>(s.x-p.x)**2+(s.z-p.z)**2;let s=[...this.spots].sort((a,b)=>d(a)-d(b))[0];if(s)this.inspect(s.i)}
 })
 window.addEventListener('keyup',e=>this.keys.delete(e.code))
 }

 walk(dt,t){
 if(this.hero||!this.actor||this.pause)return false
 const pos=this.actor.g.position
 const held=(a,b)=>Number(this.keys.has(a)||this.keys.has(b))
 const vx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),vz=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
 const speed=this.reduced?12:5.98
 let moving=false
 if(vx||vz){
 const x=cos(this.yaw)*vx+sin(this.yaw)*vz,z=cos(this.yaw)*vz-sin(this.yaw)*vx,s=dt*4.36/Math.hypot(vx,vz)
 if(this.grid.allowed(pos.x+x*s,pos.z))pos.x+=x*s
 if(this.grid.allowed(pos.x,pos.z+z*s))pos.z+=z*s
 moving=true;this.actor.g.rotation.y=Math.atan2(x,z)
 }else if(this.path.length){
 let left=dt*speed
 while(this.path.length&&left>0){
 const [x,z]=this.path[0],dx=x-pos.x,dz=z-pos.z,len=Math.hypot(dx,dz)
 if(len>.001)this.actor.g.rotation.y=Math.atan2(dx,dz)
 if(len<left+.0001){pos.x=x;pos.z=z;this.path.shift();left-=len}
 else{pos.x+=dx*left/len;pos.z+=dz*left/len;left=0}
 }
 moving=true
 }else if(this.action){
 const handler=this.action;this.action=null
 this.dirty=true
 if(this.face)this.actor.g.rotation.y=Math.atan2(this.face[0]-pos.x,this.face[1]-pos.z)
 handler()
 }
 const pace=moving?Math.sin(t*17):0
 this.actor.limbs.forEach((l,i)=>l.rotation.x=pace*(i===0||i===3?1:-1)*.581)
 this.actor.torso.position.y=.512+(moving?.042*absval(pace):this.reduced?0:sin(t*2.67)*.015)
 if(this.shadow)this.shadow.position.set(pos.x,.074,pos.z)
 if(this.buddy)this.buddy.update(t,this.reduced||this.low)
 return moving
 }
 tick(now){
 requestAnimationFrame(t=>this.tick(t))
 if(!this.world||!this.h||document.hidden||this.sleep&&!this.dirty||this.pause&&!this.dirty)return
 if(!this.dirty&&now-this.lastPaint<(this.low?82:this.pause?100:this.phone?31:16))return
 const dt=clamp((now-this.lastTime)*.001,.001,.105);this.lastTime=now
 const t=now*.001-this.timeBase
 const moved=this.walk(dt,t)
 if(this.low&&!this.dirty&&!moved&&!this.action)return
 if(this.reduced&&!this.dirty&&!moved&&!this.action)return
 if(this.dirty||this.hero||this.scale>1||this.focus){this.frameCamera(t);this.placeMarkers()}
 if(this.dust&&!this.pause)this.dust.update(dt,t)
 if(!this.reduced&&!this.low){advanceMoves(this.moves,t);if(this.chapter?.journey&&t<3.2&&this.moves.some(m=>['sail','rise','swim'].includes(m.kind)))this.r.shadowMap.needsUpdate=true}
 if(this.low){
 let {width:w,height:h}=this.c
 let pixels=paintWorld(this.world,this.cam,w,h)
 this.ctx.putImageData(new ImageData(pixels,w,h),0,0)
 }else this.r.render(this.scene,this.cam)
 this.lastPaint=now;this.dirty=false
 }
}
const absval=Math.abs
