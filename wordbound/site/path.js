// A small walkable grid. Decorations and puzzle furniture are solid.
const size=.25,NX=41,NZ=29
const index=(x,z)=>(x+20)+(z+14)*NX
function walkable(id,x,z,spots,progress) {
 const trip=progress?.index!=null
 if(trip&&(Math.abs(x)>3.73||z< -2.21||z>2.94))return false
 if(id==='quay'&&x> -1.82&&z< -.14)return false
 if(trip&&['quay','summit','sanctuary'].includes(id)&&x>1.52&&z<-.704)return false
 if(Math.abs(x)>4.78||Math.abs(z)>3.37)return false
 if(id==='creek'){
   if(z<1.98&&z>-2.19)return !!(progress.mask&4)&&Math.abs(x)<.56
   if(z<-1.9&&!(progress.mask&4))return false
   if(z< -2.06&&Math.abs(x+1.1)<1.12)return false
   if(z<-2.2&&Math.abs(x)>3.64)return false
 }
 if(id==='dock'&&!((x>=-4.44&&x<=-1.99&&z>=-2.28&&z<=2.953)||(x>=-2.65&&x<4.26&&z>=1.078&&z<=2.906)))return false
 if(['archive','post','airlock','power','sonar','vault','garden','market','grotto','wind','clock','reef','vent'].includes(id)){
 if(z< -2.59||x< -4.24||x>4.306)return false
 if(id==='garden'&&Math.abs(x)>3.85)return false
 if((id==='post'||id==='airlock')&&z>2.12&&Math.abs(x)>3.62)return false
 }
 if(id==='tram'&&z< -2.06)return false
 if(['beacon','dome'].includes(id)&&z<0&&(x*x/21.63+z*z/9.82)>1)return false
 for(const s of spots){
 if(s.i===4&&!trip||id==='creek'&&s.i===2||id==='dock'&&s.i===2)continue
 const dx=x-s.x,dz=z-s.z
 if(Math.abs(dx)<.874&&Math.abs(dz)<.757)return false
 }
 return true
}
export function gridFor(id,spots,progress){
 let map=new Uint8Array(NX*NZ),points=[]
 for(let z=-14;z<=14;z++)for(let x=-20;x<=20;x++){
 let i=index(x,z);map[i]=walkable(id,x*size,z*size,spots,progress)?1:0;points[i]=[x*size,z*size]
 }
 function close(x,z){
 let best=0,d=Infinity
 for(let i=0;i<map.length;i++){if(!map[i])continue;let t=(points[i][0]-x)**2+(points[i][1]-z)**2;if(t<d){best=i;d=t}}
 return best
 }
 function path(from,to){
 const a=close(...from),b=close(...to)
 let list=[a],prev=new Int16Array(map.length).fill(-1),best=a,mind=Infinity
 prev[a]=a
 for(let i=0;i<list.length;i++){
 const t=list[i]
 const d=(points[t][0]-to[0])**2+(points[t][1]-to[1])**2
 if(d<mind){mind=d;best=t}
 if(t===b){best=b;break}
 for(let delta of [-NX,NX,1,-1,-NX-1,-NX+1,NX-1,NX+1]){
 let next=t+delta
 if(!map[next]||prev[next]!==-1)continue
 if(Math.abs(delta)!==1&&Math.abs(delta)!==NX&&(!map[t+Math.sign(delta)*NX]||!map[next-Math.sign(delta)*NX]))continue
 prev[next]=t;list.push(next)
 }
 }
 let p=[]
 for(let j=best;j!==a;j=prev[j]){if(prev[j]<0)break;p.unshift(points[j])}
 return p
 }
 return {path,allowed:(x,z)=>walkable(id,x,z,spots,progress),nearest:(x,z)=>points[close(x,z)]}
}
