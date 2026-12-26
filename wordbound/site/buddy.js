import * as T from './vendor/three.module.js'
// One animated travel companion for each campaign, shared mesh and colour caches.
const ball=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1),cone=new T.ConeGeometry(1,1,8),cache=new Map()
function part(parent,geometry,color,x,y,z,a,b,c){
 if(!cache.has(color))cache.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.63}))
 const m=new T.Mesh(geometry,cache.get(color));parent.add(m);m.position.set(x,y,z);m.scale.set(a,b,c);return m
}
const bulb=(p,...args)=>part(p,ball,...args),bar=(p,...args)=>part(p,box,...args)
const white=0xfff4d8,navy=0x142135,steel=0x304e6f,gold=0xf8b63b,red=0xf25233,blue=0x64e7f4
export function buddy(actor,route,rank){
 const root=new T.Group(),body=new T.Group(),wings=[]
 const owl=route===1,ray=route===2
 root.name=['Salt','Tick','Ray'][route];root.add(body);actor.g.add(root)
 const coat=owl?0x985131:ray?0x208c9c:white
 if(ray){
 bulb(body,coat,0,0,0,.281,.129,.417)
 bulb(body,white,0,-.05,.061,.261,.081,.331)
 for(let j=0;j<4;j++)bulb(body,coat,.078*Math.sin(j),-.017*j,-.39-.131*j,.061-.009*j,.061-.009*j,.14)
 bulb(body,blue,.015,-.081,-.878,.041,.041,.063)
 for(let d of [-1,1]){bulb(body,blue,.176*d,.041,.232,.113,.107,.114);bulb(body,navy,d*.179,.076,.309,.057,.063,.044)}
 }else{
 bulb(body,coat,0,0,0,.212,.205,.301)
 bulb(body,owl?0xfdd99a:white,0,-.024,.189,.173,.168,.133)
 bulb(body,coat,0,.197,.134,.245,.232,.221)
 for(let i of [-1,1]){
 if(owl){
 bulb(body,gold,.111*i,.229,.306,.113,.11,.057)
 bulb(body,white,.111*i,.23,.345,.088,.084,.051)
 part(body,cone,coat,.153*i,.386,.117,.085,.167,.087).rotation.z=-.481*i
 }
 bulb(body,navy,.117*i,.233,owl?.376:.318,.044,.055,.036)
 bulb(body,white,.11*i,.248,owl?.404:.349,.012,.013,.012)
 bulb(body,gold,.094*i,-.173,.019,.053,.046,.094)
 }
 part(body,cone,owl?0xd4752c:gold,0,.157,.375,.083,owl?.124:.217,.067).rotation.x=1.74
 bar(body,owl?0x633d28:white,0,.031,-.273,.236,.06,.248).rotation.x=.354
 if(!owl){bulb(body,red,0,.083,.164,.212,.043,.14);bulb(body,red,-.098,-.148,.014,.049,.049,.053)}
 }
 for(let d of [-1,1]){
 let a=new T.Group();wings.push(a);a.position.set(d*.142,ray?0:.059,0);body.add(a)
 bulb(a,ray?0x37bfbd:owl?0x783f2b:0xd2e5ed,.182*d,0,0,.248,.068,.146)
 bulb(a,ray?0x157999:owl?0x512f2a:navy,.389*d,.031,-.049,.122,.046,.106)
 if(rank>=3)for(let j=0;j<3;j++)bulb(a,ray?blue:gold,d*(.205+j*.084),.063,-.047,.028,.024,.028)
 }
 if(rank>=3)bulb(body,ray?gold:blue,0,ray?.131:.424,ray?.104:.176,.076,.05,.08)
 if(rank>=6){
 const y=ray?.214:.507
 bulb(body,gold,0,y,.066,.153,.046,.138)
 for(let i=-1;i<2;i++)part(body,cone,gold,i*.089,y+.049,.082,.061,i?.147:.203,.068)
 }
 root.scale.setScalar(rank<3?.767:rank<6?.901:1)
 function update(t,reduce){
 let a=-actor.g.rotation.y
 root.position.set(.642*Math.cos(a),1.26+(reduce?0:Math.sin(2.44*t)*.119),-.642*Math.sin(a))
 root.rotation.y=a+.2+(reduce?0:Math.sin(t*1.42)*.282)
 body.rotation.x=reduce?0:.085*Math.sin(t*2.313)
 let tilt=reduce?.216:(.181+Math.sin(t*(ray?4:owl?7:10))*(ray?.39:.559))
 wings[0].rotation.z=-tilt;wings[1].rotation.z=tilt
 }
 update(0,true);return {root,update}
}
