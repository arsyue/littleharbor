import * as T from './vendor/three.module.js'
/* All distances in metres. +Y up. Scene graphs shared by WebGL and glTF export. */
const PI=Math.PI, TAU=2*PI, {sin,cos,min,max,abs}=Math
const C={wood:0x904e32,wood2:0xbd7243,oak:0xe09d5d,bark:0x633831,iron:0x23364e,blu:0x45718c,gold:0xf8bf59,brass:0xc9823c,cream:0xffe5ae,white:0xfef3d9,red:0xe54731,darkred:0x922b31,aqua:0x48e3dc,jade:0x108079,roof:0x27647a,black:0x1b2337,ink:0x31304f,slate:0x505879,green:0x3e8769}
let geo=new Map(),mat=new Map(),seed=7766
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function rr(a,b){return a+rand()*(b-a)}
function pick(list){return list[Math.floor(rand()*list.length)]}
function cached(k,f){if(!geo.has(k)) geo.set(k,f());return geo.get(k)}
function pigment(color,emit=0,metal=0){
 if(color?.isMaterial)return color
 const key=color+':'+emit+':'+metal
 if(!mat.has(key))mat.set(key,new T.MeshStandardMaterial({color,flatShading:true,roughness:metal?.44:.82,metalness:metal,emissive:emit?color:0,emissiveIntensity:emit}))
 return mat.get(key)
}
function group(p,x=0,y=0,z=0,rotation=0,name=''){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;g.name=name;p?.add(g);return g
}
function mesh(p,geometry,col,x,y,z,sx=1,sy=1,sz=1){
 const m=new T.Mesh(geometry,pigment(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=!m.material.emissiveIntensity;p.add(m);return m
}
function box(p,x,y,z,w,h,d,c,turn=0){
 const m=mesh(p,cached('b',()=>new T.BoxGeometry()),c,x,y,z,w,h,d);m.rotation.y=turn;return m
}
function cyl(p,x,y,z,rt,rb,h,c,n=16){
 let ratio=Math.round(rt/rb*1000)/1000
 return mesh(p,cached('y'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,rb,h,rb)
}
function rod(p,a,b,r,c,n=8,tip=r){
 const v=new T.Vector3(...a),w=new T.Vector3(...b),t=w.clone().sub(v),m=v.add(w).multiplyScalar(.5)
 const o=cyl(p,m.x,m.y,m.z,tip,r,t.length(),c,n);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t.normalize());return o
}
function stone(p,x,y,z,w,h,d,c,n=0){
 const o=mesh(p,cached('s'+n,()=>new T.DodecahedronGeometry(1,n)),c,x,y,z,w,h,d)
 return o
}
function ring(p,x,y,z,r,t,c,axis='z',n=24){
 const j=Math.round(t/r*1000)/1000
 const o=mesh(p,cached('r'+j+':'+n,()=>new T.TorusGeometry(1,j,6,n)),c,x,y,z,r,r,r)
 if(axis==='y')o.rotation.x=PI/2
 if(axis==='x')o.rotation.y=PI/2
 return o
}
function ball(p,x,y,z,w,h,d,c){return mesh(p,cached('ell',()=>new T.SphereGeometry(1,12,8)),c,x,y,z,w,h,d)}
function wire(p,start,end,dip,c,r=.016,n=12){
 const v=new T.Vector3(...start),w=new T.Vector3(...end)
 let a=start;for(let i=1;i<=n;i++){let t=i/n,pt=new T.Vector3().lerpVectors(v,w,t);pt.y-=4*t*(1-t)*dip;rod(p,a,pt.toArray(),r,c,6);a=pt.toArray()}
}
const fire=pigment(0xffb134,1.5),sun=pigment(0xffe984,1.25),ice=pigment(0x5cf6ed,.85),hot=pigment(0xff6b41,.8),gold=pigment(0xffba50,.09,.35)
function fx(p,kind,x,y,z,size,color,opacity=.65){
 let t=group(p,x,y,z);t.userData.effect={kind,size,color,opacity};return t
}
function shine(p,x,y,z,size=1,color=0xff9a34,opacity=.65){return fx(p,'halo',x,y,z,size,color,opacity)}
function spin(p,kind,speed=1,range=.15){p.userData.motion={kind,speed,range,phase:rand()*6};return p}
function post(p,x,y,z,h=1.35,scale=1){
 let g=group(p,x,y,z);g.scale.setScalar(scale)
 cyl(g,0,h*.47,0,.034,.05,h*.94,C.iron,8)
 cyl(g,0,.08,0,.085,.11,.16,C.bark,8)
 cyl(g,0,h-.1,0,.115,.085,.1,C.gold,8)
 cyl(g,0,h+.075,0,.12,.09,.26,fire,6)
 cyl(g,0,h+.25,0,.035,.18,.12,C.iron,6)
 ball(g,0,h+.34,0,.035,.06,.035,gold)
 for(let j of [-1,1])for(let k of [-1,1])rod(g,[j*.067,h-.05,k*.067],[j*.09,h+.2,k*.09],.011,C.iron)
 shine(g,0,h+.08,0,1.12)
 return g
}
function fence(p,a,b,N,metal=false){
 for(let i=0;i<=N;i++){let t=i/N,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t,y=a[1]
 cyl(p,x,y+.29,z,.047,.063,.65,metal?C.iron:C.wood,7);cyl(p,x,y+.61,z,.06,.06,.05,metal?C.aqua:C.oak,8)
 if(i>0)wire(p,[x,y+.53,z],[x-(b[0]-a[0])/N,y+.53,z-(b[2]-a[2])/N],metal?.01:.095,metal?C.blu:0xc59758,.02,5)
 }
}
function pine(p,x,y,z,h,snow=false){
 const g=group(p,x,y,z,rr(0,4));g.scale.setScalar(h);g.rotation.z=rr(-.085,.085)
 cyl(g,0,.2,0,.034,.042,.4,C.bark,7)
 const colors=pick([[0x123949,0x19535a,0x247160,0x42a37c],[0x16384a,0x225864,0x2b7976,0x55a894],[0x143944,0x184d4d,0x23745c,0x498f64]])
 for(let i=0;i<4;i++){
 let r=.213-.032*i
 cyl(g,0,.36+i*.16,0,.001,r,.4-i*.027,colors[i],8).rotation.y=2.1*i
 if(snow)cyl(g,0,.415+i*.16,0,.001,r*.78,.34-i*.02,i===3?0xffffff:0xc7e4ff,8).rotation.y=2.1*i
 }
 return g
}
function grass(p,x,y,z,s=1,snow=false){
 const g=group(p,x,y,z,rr(0,6));g.scale.setScalar(s)
 for(let i=0;i<5;i++)rod(g,[0,0,0],[rr(-.18,.18),rr(.13,.36),rr(-.16,.16)],.056,pick(snow?[0x66bfbb,0x82d7fa,0xc4e8ff]:[0x3c7152,0x65a647,0xa9ca58,0x58a773]),5,.003)
 if(rand()<.42)stone(g,.02,.235,.015,.063,.055,.06,pick([sun,fire,0xff9953,0xff8784]))
}
function envelope(p,x,y,z,s=1,rx=0,ry=0,rz=0){
 const g=group(p,x,y,z);g.rotation.set(rx,ry,rz);g.scale.setScalar(s)
 box(g,0,0,0,.52,.345,.038,0xffebba)
 for(let sign of [-1,1]){rod(g,[sign*.25,.155,.024],[0,-.02,.024],.009,C.brass);rod(g,[sign*.25,-.16,.024],[sign*.08,-.03,.024],.006,0xdba869)}
 cyl(g,0,-.02,.039,.056,.056,.038,C.red,12).rotation.x=PI/2
 return g
}
function crate(p,x,y,z,s=1,r=0,blue=false){
 const a=group(p,x,y,z,r);a.scale.setScalar(s)
 box(a,0,.36,0,.78,.7,.75,blue?C.roof:C.wood)
 for(let h of [.06,.68])box(a,0,h,0,.84,.092,.8,blue?C.blu:C.wood2)
 for(let i of [-1,1]){box(a,.348*i,.36,.39,.08,.65,.05,C.oak);rod(a,[.31*i,.1,.406],[-.31*i,.64,.406],.037,C.oak,4)}
}
function windowPane(p,x,y,z,w=.65,h=.82,r=0){
 const g=group(p,x,y,z,r)
 box(g,0,0,0,w+.12,h+.13,.09,C.bark)
 box(g,0,0,.055,w,h,.04,fire)
 box(g,0,0,.09,.046,h,.06,C.wood)
 box(g,0,.05,.09,w,.047,.06,C.wood)
 box(g,0,-h/2-.05,.055,w+.2,.098,.23,C.oak)
 shine(g,0,0,.14,max(w,h)*1.7,0xff9c34,.34)
 return g
}
function cottage(p,x,y,z,s=1,rot=0,snow=false){
 const g=group(p,x,y,z,rot,'Harbor cottage');g.scale.setScalar(s)
 box(g,0,.74,0,2.45,1.48,1.75,0xe4b473)
 for(let i=0;i<7;i++)box(g,0,1.49+i*.105,0,2.43-.34*i,.11,1.73,0xe5bd7e)
 for(let j of [-1,1]){
 for(let k of [-1,1])box(g,1.19*j,.76,.86*k,.13,1.51,.13,C.wood)
 box(g,.706*j,1.855,0,1.79,.165,2.19,C.bark).rotation.z=-j*.555
 for(let i=0;i<7;i++){
 const a=group(g,.205*j*(i+.55),2.357-.127*i,0)
 box(a,0,0,0,.328,.095,2.17,snow?0xdceeff:pick([0x275769,0x2a6472,0x317888,0x2d6075])).rotation.z=-j*.555
 }
 rod(g,[0,2.39,1.11],[j*1.5,1.46,1.11],.071,C.wood2)
 }
 box(g,0,2.36,0,.15,.13,2.31,C.wood)
 box(g,0,.12,0,2.53,.22,1.82,C.wood)
 box(g,.4,.64,.9,.64,1.28,.12,C.bark)
 box(g,.4,.615,.98,.54,1.23,.075,0x327384)
 box(g,.4,.91,1.025,.36,.34,.033,fire)
 ball(g,.56,.55,1.05,.055,.055,.055,gold)
 windowPane(g,-.59,.84,.905,.605,.65);windowPane(g,1.24,.79,-.08,.72,.68,PI/2)
 ring(g,0,1.798,.905,.18,.044,C.bark);cyl(g,0,1.8,.895,.157,.157,.05,sun,14).rotation.x=PI/2
 for(let i=0;i<2;i++)box(g,.4,.135-i*.075,1.11+.22*i,.96+i*.13,.13,.296,C.wood2)
 box(g,-.805,2.075,-.45,.341,.97,.385,0x97514a)
 box(g,-.805,2.55,-.45,.405,.135,.445,C.bark)
 for(let i=0;i<4;i++)spin(stone(g,-.81-.13*i,2.86+.225*i,-.45,.132+.052*i,.13+.045*i,.12+.04*i,0x93abc1),'bob',.8,.06)
 return g
}

function lighthouse(p,x,y,z,s=1,lit=true){
 const g=group(p,x,y,z,0,'Beacon tower');g.scale.setScalar(s)
 cyl(g,0,.15,0,1.04,1.11,.3,C.slate,20)
 cyl(g,0,.33,0,.996,1.04,.14,C.cream,20)
 for(let i=0;i<5;i++)cyl(g,0,.4+(i+.5)*.689,0,.933-(i+1)*.068,.933-i*.068,.69,i%2?C.red:C.white,24)
 cyl(g,0,3.9,0,.833,.56,.217,C.iron,24)
 cyl(g,0,4.035,0,.99,.99,.121,0x294660,24)
 cyl(g,0,4.119,0,.97,.97,.067,C.gold,24)
 for(let i=0;i<14;i++){
 let a=TAU*i/14;rod(g,[sin(a)*.89,4.1,cos(a)*.89],[sin(a)*.89,4.499,cos(a)*.89],.026,C.iron)
 }
 for(let y of [4.27,4.5])ring(g,0,y,0,.89,.025,C.iron,'y')
 cyl(g,0,4.245,0,.59,.59,.25,C.iron,16)
 cyl(g,0,4.773,0,.492,.492,.85,lit?sun:C.roof,16)
 for(let i=0;i<8;i++){let a=TAU*i/8;rod(g,[sin(a)*.54,4.31,cos(a)*.54],[sin(a)*.54,5.24,cos(a)*.54],.044,C.iron)}
 cyl(g,0,5.208,0,.695,.695,.124,C.iron,16)
 cyl(g,0,5.488,0,.12,.757,.48,0xc73632,16)
 cyl(g,0,5.77,0,.128,.14,.12,C.iron,14);rod(g,[0,5.8,0],[0,6.38,0],.024,gold)
 ball(g,0,6.39,0,.052,.064,.052,sun)
 box(g,-.227,6.171,0,.443,.226,.027,C.red).rotation.z=.09
 box(g,-.193,6.175,.02,.093,.068,.012,C.white)
 for(let i of [0,1,2,3]){
 let a=group(g,0,0,0,.4+i*1.56)
 if(i!==0)windowPane(a,0,1.015,.854,.302,.46)
 else{box(a,0,.887,.892,.557,1.073,.118,C.bark);box(a,0,.913,.96,.426,.935,.079,C.roof);ring(a,0,1.114,1.016,.11,.02,gold);cyl(a,0,1.114,1.014,.1,.1,.012,sun,12).rotation.x=PI/2;box(a,0,.2,1.124,.8,.22,.408,C.slate)}
 if(i%2===0)windowPane(a,0,3.38,.647,.242,.376)
 if(i%2===1)windowPane(a,0,2.118,.763,.231,.363)
 }
 if(lit){
 shine(g,0,4.77,.43,3.1,0xffae38,.74)
 shine(g,0,4.77,.5,1.45,0xffda54,.69)
 const lightarm=spin(group(g,0,4.77,0,.8),'sweep',.5,.72)
 fx(lightarm,'beam',0,0,0,5.83,0xffda81,.32)
 }
 return g
}
function ship(p,x,y,z,s=1,r=-.9){
 let a=spin(group(p,x,y,z,r,'Mail cutter'),'float',1.1,.045);a.scale.setScalar(s)
 for(let [yy,rt,rb,h,c] of [[.052,.554,.38,.265,0x9f3027],[.237,.582,.554,.152,C.white],[.343,.6,.58,.085,C.roof],[.381,.52,.52,.064,C.oak]]){
 let m=cyl(a,0,yy,0,rt,rb,h,c,10);m.scale.z*=2.32}
 box(a,0,.592,-.125,.75,.42,1.07,C.cream)
 box(a,0,.894,-.174,.73,.25,.773,C.wood)
 for(let i of [-1,1]){box(a,.363*i,.899,-.158,.03,.17,.535,sun);box(a,.16*i,.887,.214,.24,.174,.031,fire)}
 box(a,0,1.08,-.163,.833,.103,.911,0xcc4935)
 cyl(a,0,1.314,-.282,.117,.12,.427,C.iron,10);cyl(a,0,1.444,-.282,.126,.126,.093,C.red,10)
 rod(a,[0,.427,.693],[0,1.685,.693],.037,C.wood);box(a,.185,1.589,.689,.38,.195,.022,C.red)
 ring(a,.414,.68,-.214,.146,.045,C.red,'x')
 shine(a,.34,.886,.06,.85);return a
}
function observatory(p,x,y,z,s=1,open=true){
 const g=group(p,x,y,z,.2,'Meridian Observatory');g.scale.setScalar(s)
 cyl(g,0,.185,0,1.728,1.87,.37,0x54627e,16)
 cyl(g,0,1.277,0,1.484,1.544,1.875,0x9a7d77,16)
 for(let y of [.44,1.966,2.195])cyl(g,0,y,0,1.613,1.63,.125,C.gold,16)
 for(let i=0;i<12;i++){
 let frame=group(g,0,0,0,i*PI/6)
 windowPane(frame,0,1.295,1.492,.358,.746)
 box(frame,-.365,1.198,1.465,.131,1.483,.165,C.slate)
 }
 let dome=group(g,0,2.255,0,.521)
 for(let j=0;j<7;j++){
 let a=j*PI/14
 cyl(dome,0,(sin(a)+sin(a+PI/14))*.825,0,max(.001,cos(a+PI/14))*1.664,cos(a)*1.664,1.65*(sin(a+PI/14)-sin(a)),j===0?C.iron:0x247992,28)
 }
 for(let i=0;i<12;i++){
 let f=group(dome,0,0,0,i*PI/6)
 for(let j=0;j<6;j++){let a=j*PI/12;rod(f,[0,sin(a)*1.66,cos(a)*1.666],[0,sin(a+PI/12)*1.66,cos(a+PI/12)*1.666],.033,gold)}
 }
 ball(dome,0,1.7,0,.123,.16,.124,gold)
 if(open){let t=group(dome,.14,.358,.3,.826,'Great refractor');t.rotation.x=.962
 for(let [u,h,r,c] of [[1.067,1.13,.407,C.iron],[1.915,.923,.339,0xb87336],[2.252,.946,.315,C.blu],[2.955,.724,.228,0xcc8042],[3.318,.272,.336,C.iron],[3.468,.103,.356,C.gold],[3.536,.045,.286,ice]])cyl(t,0,u,0,r,r,h,c,16)
 shine(t,0,3.59,0,1.24,0x74cbff)
 }
 for(let j=0;j<5;j++)box(g,0,.386-.079*j,1.647+.22*j,1.08+.1*j,.135,.241,0xc1c7e1)
 return g
}
function coral(p,x,y,z,s=1,co=0xf2676f){
 const g=group(p,x,y,z,rr(-.6,.8));g.scale.setScalar(s)
 for(let i=-2;i<3;i++){
 let a=[i*.137,rr(.238,.469),rr(-.13,.13)],b=[i*.17,a[1]+rr(.191,.509),a[2]]
 rod(g,[0,0,0],a,.076,co,7,.047);rod(g,a,b,.048,co,7,.038);ball(g,...b,.045,.045,.045,co)
 if(i%2===0)rod(g,a,[a[0]+.163,a[1]+.126,a[2]],.034,co,6)
 }
}
function sub(p,x,y,z,s=1,r=.6){
 const g=spin(group(p,x,y,z,r,'Dive craft'),'bob',.9,.09);g.scale.setScalar(s)
 ball(g,0,0,0,1.51,.667,.718,0xf29b29)
 ball(g,.899,.045,.043,.808,.617,.669,0x1b697e)
 for(let x0 of [-.87,.69])ring(g,x0,0,0,.652,.073,C.iron,'x')
 for(let i of [-1,1]){
 for(let j of [-.4,.179]){cyl(g,j,.062,i*.693,.216,.216,.057,C.iron,16).rotation.x=PI/2;cyl(g,j,.062,i*.729,.15,.15,.062,ice,16).rotation.x=PI/2}
 rod(g,[-.999,-.7,i*.431],[.954,-.7,i*.431],.063,C.iron);rod(g,[.35,-.69,i*.431],[.35,-.44,i*.432],.044,C.iron)
 ball(g,1.354,-.233,i*.387,.089,.114,.11,sun);shine(g,1.422,-.197,.421*i,1.098)
 }
 cyl(g,0,.655,0,.383,.386,.304,C.iron,14);cyl(g,0,.834,0,.366,.392,.066,C.gold,14)
 rod(g,[0,.843,0],[0,1.284,0],.063,C.brass);rod(g,[0,1.266,0],[.36,1.266,0],.076,C.brass)
 box(g,-1.294,.135,0,.444,1.24,.133,C.red)
 const prop=spin(group(g,-1.665,0,0),'prop',3.45)
 rod(g,[-1.29,0,0],[-1.74,0,0],.105,C.iron)
 for(let j=0;j<3;j++){let a=group(prop);a.rotation.x=j*TAU/3;ball(a,0,.257,0,.054,.275,.128,gold)}
 return g
}
function lab(p,x,y,z,s=1){
 const g=group(p,x,y,z,-.28,'Station Pelagos');g.scale.setScalar(s)
 for(let i of [-1,1])for(let j of [-1,1])cyl(g,.92*i,.648,.918*j,.161,.239,1.921,C.iron,10)
 cyl(g,0,1.1,0,1.62,1.125,.487,C.iron,20)
 cyl(g,0,1.465,0,1.665,1.61,.266,C.white,20)
 cyl(g,0,2.085,0,1.529,1.53,1.043,C.roof,20)
 for(let j=0;j<16;j++){let a=group(g,0,0,0,j*PI/8);box(a,0,2.051,1.513,.485,.593,.07,j%4===0?fire:ice);box(a,.269,2.065,1.55,.065,.841,.09,C.iron)}
 cyl(g,0,2.585,0,1.35,1.689,.291,C.white,20)
 ball(g,0,2.642,0,1.144,.933,1.144,0x267d96)
 ring(g,0,2.739,0,1.159,.069,gold,'y')
 for(let j=0;j<4;j++){let f=group(g,0,2.662,0,j*PI/4);ring(f,0,0,0,1.163,.043,C.iron).scale.y*=.821}
 rod(g,[0,3.46,0],[0,4.386,0],.048,C.iron);ball(g,0,4.354,0,.085,.096,.085,hot);shine(g,0,4.36,0,.936,0xff4929)
 for(let i of [-1,1]){rod(g,[1.32*i,1.843,0],[2.267*i,1.843,0],.491,C.blu,12);cyl(g,2.215*i,1.162,0,.566,.666,2.423,C.iron,12);cyl(g,2.215*i,2.39,0,.41,.617,.221,gold,12);ring(g,2.215*i,1.832,0,.617,.066,ice,'y')}
 return g
}

function boatPier(p,x,y,z,dir=0,w=1.25,d=2.76){
 let g=group(p,x,y,z,dir),n=Math.floor(d/.226)
 for(let j=0;j<=n;j++)box(g,0,0,d*j/n,w,.118,d/n*.958,pick([C.wood2,C.oak,0xd38d51]))
 for(let sign of [-1,1]){box(g,sign*w*.38,-.13,d/2,.12,.19,d+.12,C.bark)
 for(let k=0;k<3;k++){let tx=sign*w*.47,tz=k*d/2
 cyl(g,tx,-.11,tz,.067,.084,.85,C.bark,9);cyl(g,tx,.22,tz,.082,.082,.088,C.oak,9)
 }}
 return g
}
function bird(p,x,y,z,k=1,angle=0){
 const g=spin(group(p,x,y,z,angle),'bob',1.43,.15);g.scale.setScalar(k)
 ball(g,0,0,0,.09,.095,.245,C.white);rod(g,[0,.026,.186],[0,.023,.351],.044,C.gold,6,.008)
 for(let i of [-1,1]){rod(g,[0,0,0],[i*.299,.159,0],.071,C.white,5,.055);rod(g,[i*.299,.159,0],[i*.596,.077,-.13],.059,C.white,5,.005)}
}
function fish(p,x,y,z,k=1,c=0xfcac37){
 const g=spin(group(p,x,y,z,.14),'bob',1.09,.114);g.scale.setScalar(k)
 ball(g,0,0,0,.32,.141,.088,c);rod(g,[-.432,0,0],[-.209,0,0],.162,c,5,.016).scale.z*=.39
 ball(g,.174,.04,.077,.025,.025,.025,C.iron)
}
function ground(p,route){
 let middle=route===1,deep=route===2
 const t=group(p,0,0,0,0,'Cliff & tide')
 let tones=deep?[0x183551,0x194862,0x255679,0x16696f]:middle?[0x434768,0x55567c,0x7d7d9d,0x475783]:[0x293e54,0x386075,0x475e6b,0x6f7077]
 let g=cyl(t,0,-.88,0,3.32,2.41,1.48,tones[1],20);g.scale.z*=.83
 for(let i=0;i<31;i++){
 let a=i/31*TAU,h=rr(.45,1.18),u=3.002+rr(-.11,.13)
 if(route===0&&cos(a)>.948)continue
 let m=stone(t,sin(a)*u,-.65,cos(a)*u*.842,.712,h,.663,pick(tones));m.rotation.set(rr(-.268,.266),a,rr(-.28,.28))
 if(i%3===1)stone(t,sin(a)*3.374,-.282,cos(a)*2.783,.46,.316,.45,middle?0xc4d6ef:deep?0x25658a:0x548160)
 }
 let color=deep?0x527f8d:middle?0xcde2f6:0x599355
 g=cyl(t,0,-.163,0,3.178,3.352,.396,color,24);g.scale.z*=.866
 if(!middle){
 let a=cyl(t,0,-1.176,0,4.651,4.28,.426,deep?0x0a516b:0x0c6a8d,40);a.scale.z*=.878
 let b=cyl(t,0,-.956,0,4.72,4.632,.102,deep?0x057589:0x1198a6,48);b.scale.z*=.873
 let r=ring(t,0,-.978,0,4.658,.044,deep?ice:0x42c1c6,'y',48);r.scale.y*=.875
 for(let i=0;i<125;i++){
 let a=rand()*TAU,r=rr(3.604,4.51),m=box(t,sin(a)*r,-.891,cos(a)*r*.867,rr(.07,.394),.018,rr(.021,.069),pick([0x45c9c4,0x35b4be,0x9ae3dd,0x228194,0x4dc1cd]),rr(-.1,.1));if(i%15===0)spin(m,'bob',1.54,.013)
 }
 for(let i=0;i<19;i++){
 let a=rr(1.4,5.73),r=rr(3.66,4.27),j=rr(.1,.38)
 stone(t,sin(a)*r,-.939,cos(a)*r*.873,j,j*rr(.61,1.45),j*.937,pick(tones))
 }
 }else{
 let lower=stone(t,0,-1.202,0,3.275,1.352,2.643,0x383b60)
 for(let i=0;i<17;i++){
 let a=TAU*i/17,r=rr(2.649,3.267)
 cyl(t,sin(a)*r,-1.304,cos(a)*r*.827,.543,.102,rr(1.15,2.032),pick(tones),6)
 }
 }
 for(let j=0;j<87;j++){let a=rr(0,TAU),r=rr(2.49,3.17);let x=r*sin(a),z=r*cos(a)*.858
 if(!deep&&z>1.535&&x>-1.16&&x<1.51)continue
 if(j%3===1)stone(t,x,.05,z,rr(.114,.31),rr(.116,.303),rr(.132,.291),pick(tones))
 else grass(t,x,.027,z,rr(.45,1.166),middle||deep)}
 return t
}
function mountain(p,x,y,z,h){
 let s=group(p,x,y,z,.13)
 cyl(s,0,h*.461,0,.014,h*.413,h,0x59628c,7)
 cyl(s,0,h*.817,0,.002,h*.147,.358*h,0xedf6ff,7)
}
function mailbox(p,x,y,z,s=1,rotation=0){
 let a=group(p,x,y,z,rotation);a.scale.setScalar(s)
 box(a,0,.481,0,.133,1,.147,C.bark);box(a,0,.96,0,.655,.076,.831,C.wood2)
 box(a,0,1.19,0,.55,.417,.75,C.red)
 cyl(a,0,1.397,0,.276,.276,.754,C.red,14).rotation.x=PI/2
 box(a,0,1.401,.386,.356,.056,.04,C.iron);box(a,.28,1.568,0,.041,.583,.053,gold);box(a,.28,1.831,.11,.048,.153,.256,C.red)
 envelope(a,0,1.206,.393,.536)
}
export function makeHero(route){
 seed=719+route
 let p=group(null,0,0,0,0,'Wordbound | '+['Fog Harbor','Meridian Peak','Pelagos'][route])
 ground(p,route)
 if(route===0){
 lighthouse(p,.741,.08,-.789,.958,true)
 cottage(p,-1.412,.054,-.222,.893,.238)
 for(let [x,z,h] of [[-2.42,-1.409,2.372],[-1.66,-1.993,2.665],[-.779,-2.16,1.818],[1.709,-1.875,2.113],[2.357,-.844,2.57],[2.674,.034,1.625],[2.168,.705,1.209],[-2.697,.511,1.143]])pine(p,x,.022,z,h)
 for(let j=0;j<12;j++){let t=j/12;stone(p,.973-1.212*t-.377*sin(PI*t),.076,.173+t*2.329,.297,.048,.141,0xe5ca8b).rotation.y=rr(-.6,.24)}
 for(let j=0;j<8;j++)box(p,-.192,.041-.111*j,2.374+j*.168,1.09,.141,.221,C.wood2)
 boatPier(p,-.196,-.694,3.116,0,1.12,.866)
 ship(p,1.775,-.89,3.201,.628,-1.033)
 fence(p,[-2.212,.082,1.545],[-.745,.082,2.261],3)
 fence(p,[.65,.032,2.344],[2.3,.032,1.441],4)
 post(p,-.783,.041,1.294,1.23,.91);post(p,1.844,.023,1.053,1.183,.93)
 mailbox(p,.767,.091,1.278,.63,.42)
 crate(p,-1.618,.095,1.07,.683,-.16)
 for(let i=0;i<3;i++)bird(p,...[[-2.231,3.493,.299,.69,-1.133],[-1.166,4.007,.823,.498,-1.332],[2.879,3.118,-1.327,.566,-.83]][i])
 }else if(route===1){
 for(let a of [[-2.132,0,-1.417,3.463],[-1.257,0,-2.051,4.15],[.357,0,-2.39,2.98]])mountain(p,...a)
 observatory(p,.447,.063,-.46,1.013)
 cottage(p,-1.635,.064,.784,.651,.36,true)
 for(let [x,z,h] of [[-2.738,-.485,1.862],[-2.358,.048,1.424],[1.863,-1.605,1.554],[2.629,-.431,2.087],[2.543,.518,1.251],[2.135,1.368,1.872],[-1.808,1.568,1.116]])pine(p,x,.044,z,h,true)
 post(p,.064,.054,1.935,1.47,.831);post(p,1.934,.054,1.226,1.47,.871)
 fence(p,[-1.28,.045,2.113],[.04,.045,2.441],3)
 for(let i=0;i<3;i++){let g=spin(group(p,.482,4.258,-.348),'orbit',.156+i*.078);g.rotation.z=.383+i*.555;let r=1.184+i*.334;ring(g,0,0,0,r,.018,gold,'y',48);ball(g,r,0,0,.128,.128,.128,[sun,ice,hot][i]);shine(g,r,0,0,.697)}
 }else{
 lab(p,-.182,.033,-.887,1.054)
 sub(p,.532,1.284,1.797,.93,.148)
 for(let i=0;i<17;i++){let a=TAU*i/17;coral(p,2.644*sin(a),.043,2.25*cos(a),rr(.55,1.617),pick([0xe66c94,0xe38545,0xf67359,0xa98aff]))}
 for(let i=0;i<19;i++){let x=rr(-2.866,2.684),y=rr(2.16,4.495),z=rr(.589,1.655)
 if(i%4===0)fish(p,x,y,z,rr(.51,.871),pick([0xffb148,0xff7266,0xf7e188]));else spin(ring(p,x,y,z,rr(.041,.121),.011,ice),'bob',1.127,.131)}
 }
 return p
}

/* Play spaces */
function table(p,x=0,z=0,w=1.54,d=.916,h=.894,metal=false){
 let t=group(p,x,0,z)
 for(let i of [-1,1])for(let j of [-1,1])box(t,(w/2-.105)*i,h/2,(d/2-.09)*j,.105,h,.121,metal?C.blu:C.bark)
 box(t,0,h-.138,0,w-.061,.237,d-.046,metal?C.iron:C.wood);box(t,0,h,0,w+.062,.099,d+.043,metal?C.blu:C.oak)
 if(!metal)box(t,0,h-.174,d/2,w-.297,.151,.031,C.wood2)
 box(t,0,h-.173,d/2+.038,.199,.042,.05,metal?ice:C.gold)
 return t
}
function book(p,x,y,z,s=1,c=0x29526a,rotation=0){
 let t=group(p,x,y,z,rotation)
 t.scale.setScalar(s)
 box(t,0,.079,0,.44,.081,.327,C.cream)
 for(let h of [.021,.129])box(t,0,h,0,.467,.035,.349,c)
 box(t,0,.079,.176,.468,.138,.03,c)
 for(let x of [-1,1])box(t,x*.146,.079,.193,.018,.128,.012,C.gold)
}
function shelf(p,x,z,r=0,width=1.85,mail=false,tall=2.83){
 let a=group(p,x,0,z,r)
 box(a,0,tall/2,-.233,width,tall,.095,C.bark)
 for(let i of [-1,1])box(a,i*width/2,tall/2,0,.106,tall,.551,C.wood)
 const rows=Math.round(tall/.538)
 for(let j=0;j<=rows;j++){
 let y=tall/rows*j
 box(a,0,y,0,width+.173,.094,.603,j===rows?C.oak:C.wood2)
 if(j===rows)break
 if(mail){
 for(let i=0;i<3;i++){let w=(width-.136)/3,tx=w*(i-1);box(a,tx,y+.223,.05,w*.951,.363,.478,pick([C.wood,C.wood2,0xb1693f]));box(a,tx,y+.249,.301,.226,.105,.023,C.cream);box(a,tx,y+.134,.319,.143,.038,.044,gold)}
 }else for(let l=-width/2+.15;l<width/2-.07;l+=.155){
 let h=rr(.271,.447),col=pick([C.blu,C.ink,C.red,C.jade,0x86523e,C.brass,0x624460]);box(a,l,y+.048+h/2,0,.144,h,.387,col);box(a,l,y+h*.79,.2,.133,.029,.018,C.gold)
 }
 }
 return a
}
function barrel(p,x,y,z,s=1,blue=false){
 let a=group(p,x,y,z);a.scale.setScalar(s)
 cyl(a,0,.51,0,.392,.421,1.011,blue?C.blu:C.wood2,14)
 for(let h of [.088,.827,1.027])cyl(a,0,h,0,.431,.431,.078,C.iron,14)
 cyl(a,0,1.062,0,.338,.338,.024,blue?0x15476d:C.oak,14)
 box(a,0,.48,.41,.3,.277,.022,blue?ice:0xfbe2a2)
}
function vase(p,x,y,z,s=1,k=0){
 let a=group(p,x,y,z,rr(-.3,.3));a.scale.setScalar(s)
 cyl(a,0,.241,0,.371,.263,.491,k===1?C.roof:0xac5640,9);cyl(a,0,.45,0,.415,.416,.11,C.oak,9);cyl(a,0,.51,0,.329,.329,.03,C.bark,10)
 for(let i=0;i<11;i++){
 let angle=i*2.4,len=rr(.315,.69),h=rr(.334,.994)
 let b=group(a,0,.52,0,angle);b.rotation.z=rr(.31,1.14)
 stone(b,0,len*.732,0,.114,len*.766,.067,pick([0x247457,0x297e62,0x66a64e,0x62b878]),0)
 if(i%4===0)stone(a,cos(angle)*.293,.53+h*.641,sin(angle)*.249,.091,.141,.09,k===1?ice:pick([sun,hot,0xee8596]))
 }
}
function chart(p,x,y,z,k=1){
 let g=group(p,x,y,z,-.149);g.scale.setScalar(k)
 box(g,0,.016,0,1,.025,.635,0xfde2ab)
 for(let i of [-1,1])rod(g,[i*.512,.074,-.343],[i*.512,.074,.34],.064,0xe5bb7c)
 for(let i=0;i<8;i++)box(g,-.313+i*.091,.037,.101*sin(i*1.4),.064,.011,.025,C.red,.91*cos(i))
 ring(g,.202,.04,-.174,.082,.012,C.wood,'y')
}
function gear(p,x,y,z,r,c=gold){
 let g=group(p,x,y,z);ring(g,0,0,0,r,.087,c)
 for(let i=0;i<8;i++){let a=group(g,0,0,0);a.rotation.z=TAU*i/8;box(a,0,r+.093,0,.124,.158,.126,c);if(i%2===0)box(a,0,r/2,0,.094,r,.1,c)}
 cyl(g,0,0,.056,.127,.127,.156,C.iron,12).rotation.x=PI/2
 return g
}
function dial(p,x,y,z,r=.39,ok=false){
 let g=group(p,x,y,z);g.scale.setScalar(r)
 cyl(g,0,0,0,1,1,.206,C.iron,24).rotation.x=PI/2
 cyl(g,0,0,.113,.887,.887,.056,0xfceac6,24).rotation.x=PI/2
 ring(g,0,0,.149,.961,.081,gold)
 for(let i=0;i<11;i++){let a=group(g);a.rotation.z=i*.421-2.11;box(a,0,.706,.156,.042,.169,.038,i<2?C.red:C.iron)}
 rod(g,[0,0,.194],[ok?.503:-.467,.456,.187],.053,ok?C.green:C.red);ball(g,0,0,.2,.098,.098,.061,C.bark)
}
function consoleUnit(p,x,y,z,s=1,active=false,monitor=true){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 box(g,0,.455,0,1.217,.916,.726,C.iron)
 for(let i of [-1,1])box(g,.599*i,.47,0,.117,1.038,.854,C.blu)
 box(g,0,.985,.054,1.514,.179,.986,0x507c94)
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)box(g,-.474+i*.188,1.093,.141+j*.178,.135,.052,.111,active?ice:pick([C.white,C.iron,C.iron,fire]))
 if(monitor){
 box(g,0,1.515,-.248,1.364,.935,.163,C.iron)
 box(g,0,1.533,-.156,1.165,.721,.021,0x0d364a)
 for(let i=0;i<14;i++)box(g,-.483+i*.075,1.542,-.131,.039,.106+abs(sin(i*.54))*(active?.455:rr(.193,.479)),.016,active?ice:0x41c8c9)
 box(g,.559,1.113,-.145,.1,.042,.02,active?ice:fire)
 shine(g,0,1.54,-.079,1.512,0x32dbff,.25)
 }
}
function motor(p,x,y,z,s=1,ok=false){
 let g=group(p,x,y,z);g.scale.setScalar(s)
 box(g,0,.113,0,1.793,.231,1.115,C.iron);box(g,0,.803,-.182,1.371,1.323,.671,C.blu)
 for(let i of [-1,1]){cyl(g,.709*i,.794,.009,.136,.136,1.409,C.brass);cyl(g,.712*i,1.396,.008,.155,.168,.101,C.iron)}
 spin(gear(g,-.176,.986,.263,.427,ok?ice:gold),'roll',ok?.574:.117)
 spin(gear(g,.339,.487,.269,.247,C.cream),'roll',ok?-1.1:-.228)
}
function mechanism(model,p,x,z,ry=0,state=0,route=0){
 const g=group(p,x,.062,z,ry,model)
 const ok=state===2,built=state>=1
 let h=1.5
 function atDesk(science=false){table(g,0,0,1.627,.928,.851,science)}
 switch(model){
 case 'wicker':case 'bakery':{
 const bake=model==='bakery',tone=bake?C.red:C.jade
 atDesk()
 for(let i of [-1,1]){cyl(g,.81*i,1.09,-.33,.051,.057,2.227,C.wood,9);cyl(g,.81*i,1.477,.363,.038,.04,1.129,C.bark,9)}
 for(let j=0;j<8;j++){let x=(j-3.5)*.249,c=j%2?tone:C.cream
 box(g,x,2.125,-.027,.248,.082,1.36,c).rotation.x=.238
 box(g,x,1.902,.629,.248,.177,.045,c);ball(g,x,1.814,.628,.121,.072,.024,c)}
 box(g,0,.51,.453,1.61,.571,.062,tone)
 if(bake){
 for(let j=-1;j<=1;j++)for(let k of [0,1]){
 let a=group(g,j*.491,1.012,k*.36-.191,-.25)
 ball(a,0,0,0,.235,.144,.164,ok?C.cream:C.oak)
 for(let n of [-1,0,1])box(a,.099*n,.132,0,.023,.025,.113,C.cream,-.392)}
 }else{
 for(let x of [-.38,.38]){
 cyl(g,x,1.077,.035,.294,.199,.387,C.oak,11)
 for(let j=0;j<4;j++)ring(g,x,.94+j*.112,.035,.216+j*.028,.021,C.wood2,'y',12)
 ring(g,x,1.247,.035,.283,.029,gold)
 if(ok)for(let j=0;j<5;j++)ball(g,x+rr(-.17,.17),1.273,rr(-.06,.149),.095,.092,.095,pick([C.red,C.green]))}
 }
 shine(g,0,1.434,.17,1.761,0xffbf58,.282);h=2.336;break
 }
 case 'gulls':{
 ship(g,0,.091,-.245,.586,1.212)
 crate(g,.336,0,.382,.52,.125);bird(g,.392,ok?1.55:.89,.331,.992,-.714)
 if(!ok){box(g,.273,.817,.611,.227,.142,.032,C.red);ring(g,.249,.92,.608,.059,.016,C.gold)}
 else{cyl(g,-.456,.146,.44,.238,.182,.271,C.oak);for(let j=0;j<8;j++)ball(g,rr(-.55,-.32),.293,rr(.33,.51),.04,.047,.031,C.cream)}
 h=1.632;break
 }
 case 'birdboard':{
 for(let j of [-1,1])cyl(g,.641*j,1.027,0,.058,.081,2.054,C.bark)
 box(g,0,1.163,0,1.677,.846,.106,C.roof)
 box(g,0,1.663,0,1.829,.12,.288,C.oak)
 for(let j of [-1,0,1]){let x=j*.49;ball(g,x,1.2,.091,.188,.164,.067,ok&&j===0?ice:C.white)
 rod(g,[x+.089,1.197,.109],[x+.239,1.164,.109],.059,C.gold,6,.005);ball(g,x+.067,1.243,.164,.021,.021,.021,C.black)
 if(j<0){cyl(g,x,1.397,.103,.091,.128,.112,C.red,8);cyl(g,x,1.344,.098,.173,.173,.026,C.red)}else cyl(g,x,.979,.106,.043,.09,.116,j===1?C.blu:C.red,8)}
 bird(g,0,2.069,0,1.25,.414);h=2.331;break
 }
 case 'torch':{
 crate(g,-.218,0,-.029,1.08,.21,true);crate(g,.376,0,.247,.715,-.11)
 let a=group(g,.065,.973,.013,.397);a.rotation.x=.86
 cyl(a,0,0,0,.105,.105,.614,C.iron);cyl(a,0,.321,0,.171,.117,.161,C.red);cyl(a,0,.419,0,.152,.161,.077,built?sun:C.cream)
 if(built)shine(g,.242,1.02,.416,1.447)
 h=1.493;break
 }
 case 'mapstone':{
 stone(g,0,.793,0,.941,1.192,.447,C.slate)
 box(g,0,1.057,.397,1.248,.994,.091,C.bark)
 box(g,0,1.057,.458,1.139,.917,.066,C.cream)
 for(let i=0;i<7;i++){let a=i*.499,x=(i-3)*.139,y=1.071+.236*sin(a*3)
 ball(g,x,y,.497,.034,.034,.025,ok?ice:C.red)
 if(i>0)rod(g,[x-.139,1.071+.236*sin((a-.499)*3),.498],[x,y,.498],.018,C.red)}
 h=1.927;break
 }
 case 'wheel':{
 for(let j of [-1,1])box(g,j*.331,.499,0,.157,.963,.219,C.wood2)
 let a=gear(g,0,1.138,.152,.57,built?gold:C.brass)
 if(ok)spin(a,'roll',.442)
 ring(a,0,0,0,.489,.046,C.red);ball(g,0,1.144,.39,.159,.159,.16,C.iron)
 h=1.952;break
 }
 case 'crossing':{
 box(g,0,.067,.061,1.763,.189,1.352,C.iron)
 for(let n of [-1,1]){box(g,.752*n,1.144,0,.216,2.286,.956,C.bark);for(let k of [.3,1.114,2.184])box(g,.754*n,k,0,.247,.127,1.019,C.brass)}
 for(let k=0;k<8;k++)box(g,(k-3.5)*.161,1.123,ok?-.49:0,.149,2.18,.173,ok?C.ink:C.wood2)
 box(g,0,2.327,.066,1.974,.247,1.212,C.wood);for(let i of [-1,0,1])ball(g,i*.359,2.317,.694,.076,.079,.069,built?ice:fire)
 h=2.477;break
 }
 case 'cups':case 'vane':{
 cyl(g,0,.119,0,.316,.48,.22,C.blu)
 cyl(g,0,1.26,0,.048,.091,2.411,C.iron)
 for(let y of [.31,1.21,1.777,2.34])cyl(g,0,y,0,.113,.117,.116,gold)
 if(model==='cups'){
 let a=spin(group(g,0,2.041,0),'orbit',built?3.832:1.534)
 for(let i=0;i<4;i++){
 let b=group(a,0,0,0,i*PI/2)
 rod(b,[0,0,0],[.615,0,0],.039,C.iron)
 cyl(b,.632,0,0,.211,.092,.242,i%2?C.red:C.cream,10).rotation.x=PI/2
 cyl(b,.632,0,.121,.171,.171,.015,C.black,10).rotation.x=PI/2
 }
 dial(g,.026,1.121,.112,.446,built)
 }else{
 let a=spin(group(g,0,2.127,0,.06),'sweep',built?.636:1.117,built?.07:.578)
 rod(a,[-.842,0,0],[.678,0,0],.061,C.brass)
 rod(a,[.612,0,0],[1,0,0],.243,C.red,4,.013)
 box(a,-.645,.01,0,.391,.425,.048,C.gold)
 for(let j of [0,PI/2]){let b=group(g,0,1.348,0,j);box(b,0,0,0,1.291,.064,.071,C.cream);ball(b,.641,0,0,.081,.081,.081,C.red)}
 }
 ball(g,0,2.465,0,.117,.117,.117,built?ice:fire);h=2.654;break
 }
 case 'azimuth':{
 atDesk(true);let a=group(g,0,1.153,0,-.21);a.rotation.x=-.169
 cyl(a,0,0,0,.663,.62,.227,C.iron,24)
 ring(a,0,.138,0,.588,.049,gold,'y')
 for(let i=0;i<16;i++){let b=group(a,0,.145,0,i*PI/8);box(b,0,0,.431,.039,.043,i%2?.076:.154,i%4?C.white:C.red)}
 let v=spin(group(a,0,.187,0,ok?1.17:.314),'sweep',1.565,ok?.021:.451)
 rod(v,[-.372,0,0],[.41,0,0],.121,ok?ice:hot,4,.012);ball(v,0,0,0,.09,.09,.09,gold)
 h=1.541;break
 }
 case 'arches':{
 for(let i of [-1,0,1]){let a=group(g,i*.705,.079,0)
 box(a,0,.843,0,.676,1.705,.262,ok&&i===1?C.jade:C.iron)
 for(let k of [-1,1])box(a,k*.309,.875,.149,.057,1.739,.098,C.cream)
 rod(a,[-.334,1.721,.164],[0,2.097,.164],.068,C.white)
 rod(a,[.334,1.721,.164],[0,2.097,.164],.068,C.white)
 ball(a,0,1.579,.194,.107,.107,.087,built?ice:hot)
 for(let j=0;j<5;j++)box(a,0,.232+j*.193,.147,.434,.062,.059,C.blu)
 }
 h=2.252;break
 }
 case 'metronome':{
 atDesk()
 cyl(g,0,1.384,0,.139,.496,1.072,C.wood,4).rotation.y=PI/4
 box(g,0,1.387,.244,.315,1.038,.045,C.cream).rotation.x=-.217
 for(let j=0;j<7;j++)box(g,0,1.192+.098*j,.319-.022*j,.212,.02,.032,C.bark)
 let a=spin(group(g,0,1.106,.398),'pendulum',4.32,.493)
 box(a,0,.416,.005,.045,1.083,.057,C.gold);box(a,0,.437,.007,.167,.118,.082,built?ice:C.iron);ball(g,0,1.123,.444,.062,.062,.067,gold)
 h=2.168;break
 }
 case 'scales':{
 crate(g,-.205,.02,-.091,1.071,-.13)
 for(let [x,y,z,k] of [[-.345,.788,-.138,1.21],[.113,.79,-.106,.81],[.507,.015,.318,1.13]]){
 let a=group(g,x,y,z);a.scale.setScalar(k);cyl(a,0,.289,0,.139,.192,.574,ok?C.gold:C.brass,12)
 for(let yy of [.062,.501])cyl(a,0,yy,0,.201,.202,.048,C.iron,12);ring(a,0,.637,0,.081,.022,C.gold)
 }h=1.773;break
 }
 case 'lever':{
 box(g,0,.092,0,1.524,.154,.739,C.bark);cyl(g,0,.727,0,.068,.177,1.267,C.brass)
 let a=group(g,0,1.35,0);a.rotation.z=ok?0:.284
 box(a,0,0,0,1.688,.105,.124,gold)
 for(let d of [-1,1]){
 for(let z of [-.24,.24])rod(a,[.714*d,0,0],[.714*d,-.698,z],.018,C.gold)
 cyl(a,.714*d,-.701,0,.278,.106,.113,gold)
 if(d<0||built)cyl(a,.714*d,-.486,0,.11,.165,.348,C.iron)
 }
 ball(g,0,1.361,.059,.158,.158,.161,ok?ice:C.cream)
 h=1.776;break
 }
 case 'clockface':{
 box(g,0,1.091,0,1.177,2.174,.52,C.bark)
 box(g,0,.186,0,1.54,.369,.752,C.wood2)
 box(g,0,.966,.253,.675,1.209,.037,C.ink)
 let pen=spin(group(g,0,1.437,.343),'pendulum',2.19,.287)
 rod(pen,[0,0,0],[0,-.787,0],.025,gold);ball(pen,0,-.793,0,.177,.177,.064,gold)
 let a=group(g,0,2.289,.174)
 cyl(a,0,0,0,.911,.911,.297,C.brass,32).rotation.x=PI/2
 cyl(a,0,0,.157,.806,.806,.091,C.cream,32).rotation.x=PI/2
 for(let i=0;i<12;i++){let b=group(a);b.rotation.z=i*PI/6;box(b,0,.674,.215,.056,.157,.035,i%3?C.wood:C.red)}
 rod(a,[0,0,.249],[-.385,.094,.249],.046,C.iron)
 rod(a,[0,0,.253],[ok?0:.224,-.535,.253],.031,C.red)
 ball(a,0,0,.275,.073,.073,.073,C.gold);ring(a,0,0,.177,.863,.051,gold)
 h=3.19;break
 }
 case 'micro':{
 atDesk(true)
 cyl(g,0,.922,0,.4,.436,.092,C.white)
 box(g,0,1.356,-.266,.146,.839,.139,C.iron)
 box(g,0,1.178,.081,.572,.071,.461,C.blu)
 box(g,0,1.466,.251,.452,.031,.157,built?ice:C.white)
 rod(g,[0,1.427,.224],[0,2.052,-.097],.142,C.cream,12)
 rod(g,[0,1.929,-.063],[0,2.188,-.17],.081,C.black)
 ball(g,.091,1.63,-.119,.127,.12,.12,gold)
 for(let j=0;j<3;j++)cyl(g,.493,1.067,.244-j*.235,.073,.073,.374,j===1?ice:hot)
 h=2.18;break
 }
 case 'aquarium':{
 box(g,0,.48,0,1.529,.924,.849,C.iron);box(g,0,.52,.438,1.159,.321,.045,C.blu)
 box(g,0,1.508,-.437,1.519,1.17,.067,0x12688a)
 for(let j of [-1,1]){box(g,0,1.498+j*.538,0,1.604,.119,.94,C.blu);box(g,.702*j,1.548,.396,.073,1.147,.085,C.jade)}
 coral(g,-.351,.998,-.097,.747,0xfc748c);coral(g,.357,.983,.07,.431,0xfba63f)
 fish(g,.182,1.67,.155,.922,C.gold)
 for(let j=0;j<6;j++)ball(g,rr(-.351,.185),rr(1.19,1.818),.314,.019,.023,.023,ice)
 box(g,0,1.997,.419,1.362,.052,.077,ok?ice:C.white)
 dial(g,.356,.484,.471,.258,built);h=2.165;break
 }
 case 'rov':{
 let a=spin(group(g,0,ok?1.184:.877,0,.211),'float',1.782,.082)
 box(a,0,0,0,1.113,.611,.978,C.gold)
 box(a,0,.105,.468,.673,.336,.139,C.iron)
 for(let d of [-1,1]){ball(a,d*.173,.116,.572,.127,.125,.063,built?ice:C.white)
 cyl(a,d*.627,0,0,.228,.228,.772,C.iron,12).rotation.x=PI/2
 ring(a,d*.628,0,.386,.203,.049,C.red)
 let b=spin(group(a,d*.628,0,.389),'roll',built?3.16:1.241)
 for(let k of [0,1])box(b,0,0,0,.337,.057,.052,C.white).rotation.z=k*PI/2
 box(a,d*.386,-.449,0,.067,.356,.064,C.iron)
 box(a,d*.386,-.601,0,.076,.065,.958,C.blu)
 }
 rod(a,[0,.303,0],[0,.788,0],.018,C.white);ball(a,0,.79,0,.083,.081,.082,hot)
 if(ok)shine(g,0,1.146,.517,1.72,0x62ebf8,.38)
 h=1.972;break
 }
 case 'reefmarker':{
 for(let j=0;j<3;j++){let x=(j-1)*.547,y=[1.23,1.851,1.437][j]
 cyl(g,x,y/2,0,.099,.162,y,C.iron,9)
 ring(g,x,y,0,.217,.072,[fire,ice,hot][j])
 ball(g,x,y,0,.119,.119,.137,built?ice:C.cream)
 coral(g,x,0,.31,.816,[C.gold,0x657fff,0xe94269][j])}
 h=2.23;break
 }
 case 'sample':{
 atDesk(true);box(g,0,1.006,0,1.474,.253,.722,C.blu)
 for(let j=-2;j<=2;j++){
 let a=group(g,.251*j,1.129,0)
 cyl(a,0,.297,0,.096,.096,.594,j%2===0?C.aqua:C.gold)
 for(let h of [.061,.581])cyl(a,0,h,0,.117,.117,.097,C.iron)
 box(a,0,.377,.089,.113,.168,.024,C.white)}
 h=1.843;break
 }
 case 'probe':{
 for(let x of [-.413,0,.413]){
 let y=1.479+(.401-abs(x))*1.357
 cyl(g,x,y/2,0,.109,.154,y,C.blu)
 for(let i=0;i<7;i++)cyl(g,x,.207+i*(y-.307)/7,0,.147,.147,.069,i<4||built?ice:C.iron)
 ball(g,x,y,0,.153,.156,.156,gold)
 }
 dial(g,.029,1.183,.232,.406,built);h=2.273;break
 }
 case 'diverter':{
 for(let d of [-1,1]){cyl(g,d*.526,.627,0,.251,.251,1.261,C.blu,12)
 for(let j of [.131,.471,1.114])cyl(g,d*.527,j,0,.292,.292,.108,d===1?ice:hot,12)}
 rod(g,[-.593,1.28,0],[.593,1.28,0],.232,C.iron,12)
 let wheel=gear(g,0,1.134,.326,.486,ok?ice:C.red);if(built)spin(wheel,'roll',.814)
 h=1.966;break
 }
 case 'relay':{
 cyl(g,0,.139,0,.461,.592,.266,C.iron)
 cyl(g,0,.989,0,.073,.139,1.714,C.cream)
 for(let j of [0,1,2])cyl(g,0,.548+.263*j,0,.211,.211,.156,built?ice:C.red)
 let a=spin(group(g,0,1.753,0),'sweep',.962,.589);a.rotation.x=-.272
 cyl(a,0,0,.036,.624,.215,.421,C.white,20).rotation.x=PI/2
 ring(a,0,0,.251,.607,.053,C.gold)
 rod(a,[0,0,.244],[0,0,.723],.042,C.iron)
 ball(a,0,0,.741,.117,.117,.117,built?ice:hot)
 h=2.426;break
 }
 case 'bench':
 atDesk();box(g,0,1.368,-.437,1.473,.981,.081,C.wood)
 for(let i=0;i<5;i++){let u=-.55+.256*i;box(g,u,1.342,-.346,.06,.487,.066,C.oak);box(g,u,1.57,-.346,.219,.143,.147,C.iron)}
 if(built){for(let sign of [-1,1])box(g,sign*.118,1.133,.239,.129,.394,.122,sign<0?0x3666e7:C.red);box(g,0,1.281,.24,.323,.1,.119,C.iron)}
 else{gear(g,-.249,.939,.097,.212).rotation.x=-PI/2;box(g,.456,.984,.116,.25,.168,.314,C.red)} h=1.95;break
 case 'parcel':
 crate(g,-.212,0,0,1.187,.167);crate(g,.44,.044,.15,.773,-.174);crate(g,-.242,.849,.023,.694,-.152)
 for(let i=0;i<4;i++)ring(g,.448,.625+.061*i,.137,.203,.048,built?C.gold:C.oak,'y')
 envelope(g,-.317,1.126,.28,.632,.116,.004,.044);h=1.514;break
 case 'drain':
 box(g,0,.044,0,1.638,.084,1.219,0x172739)
 for(let j of [-1,1]){box(g,0,.126,j*.586,1.74,.176,.143,C.blu);box(g,j*.793,.126,0,.147,.174,1.091,C.blu)}
 for(let i=0;i<6;i++)box(g,-.61+.245*i,.129,0,.065,.087,1.115,C.iron)
 ring(g,0,.122,.134,.134,.038,gold,'y')
 if(built){rod(g,[-.36,1.088,.084],[.015,.156,.084],.025,C.oak);box(g,-.023,.255,.082,.159,.185,.181,C.red)}
 if(ok){let k=spin(group(g,0,.7,0),'bob',2.1,.054);ring(k,0,.248,0,.191,.041,sun);box(k,0,-.075,0,.072,.345,.067,gold);box(k,.056,-.213,0,.161,.08,.08,sun);shine(k,0,-.1,0,.975)}
 h=ok?1.34:.676;break
 case 'mailboxes':
 for(let j=-1;j<=1;j++){let b=group(g,j*.708,0,0);box(b,0,.799,0,.688,1.593,.735,C.bark);box(b,0,.839,.369,.605,1.323,.107,[C.red,C.green,0x4183b3][j+1]);box(b,0,1.238,.435,.427,.093,.044,C.iron);box(b,0,.943,.457,.237,.137,.041,C.cream);ball(b,.181,.571,.47,.047,.047,.036,gold);if(ok&&j===0)envelope(b,0,1.26,.638,.963,.479)}
 box(g,0,1.621,0,2.265,.132,.898,C.oak);h=1.903;break
 case 'planks':
 for(let j=0;j<7;j++)box(g,0,j*.119+.061,0,1.655,.109,.637,j%2?C.wood2:C.oak,.026*j)
 for(let j of [-1,1])box(g,j*.48,.444,0,.077,.882,.723,C.bark);h=1.025;break
 case 'tools':
 box(g,0,.33,0,1.213,.574,.715,route===2?C.blu:C.red);box(g,0,.65,0,1.279,.127,.774,C.iron)
 box(g,0,.768,0,.479,.15,.118,C.gold);box(g,0,.486,.38,.257,.169,.058,gold)
 rod(g,[-.641,.707,.319],[.534,.73,-.199],.059,C.oak);box(g,-.534,.732,.242,.197,.192,.553,C.iron,-.421);h=1.094;break
 case 'bridge':
 for(let i=0;i<8;i++){if(i>2&&i<6&&!ok)continue;box(g,0,.037,-1.89+.526*i,1.693,.137,.503,i%2?C.oak:C.wood2)}
 for(let j of [-1,1]){box(g,j*.684,-.137,0,.157,.233,4.337,C.wood);fence(g,[j*.788,.073,-1.95],[j*.788,.073,1.758],3)}
 if(!ok)box(g,.285,.016,.135,.237,.131,1.68,C.bark,.601)
 h=.857;break
 case 'sign':
 box(g,0,1,0,.132,2,.149,C.bark)
 for(let [n,k] of [[1.78,1],[1.36,-1],[.95,1]]){box(g,k*.172,n,0,1.116,.319,.09,C.oak);box(g,k*.719,n,0,.226,.226,.087,C.oak).rotation.z=.785;box(g,k*.279,n,.059,.543,.045,.011,C.wood)}
 h=2.112;break
 case 'oars':
 crate(g,0,0,0,1.125,.086)
 for(let i of [-1,1]){rod(g,[.273*i,.318,.2],[.533*i,1.872,0],.049,C.wood);stone(g,.539*i,1.89,0,.167,.395,.067,C.oak).rotation.z=-i*.19}h=2.326;break
 case 'chart':
 atDesk(route===2);chart(g,0,.91,.082,1.09);ring(g,.473,1.026,.208,.144,.033,gold,'y');book(g,-.511,.921,-.137,.806,C.red,.24);h=1.276;break
 case 'boat':{
 let hull=spin(group(g,0,-.456,0,-.8),'float',1.18,.023)
 for(let [yy,rt,rb,hh,co] of [[.1,.52,.36,.37,C.red],[.32,.567,.519,.088,C.cream],[.417,.605,.564,.117,C.wood2],[.478,.508,.51,.016,C.bark]]){let o=cyl(hull,0,yy,0,rt,rb,hh,12);o.scale.z*=2.66}
 for(let i of [-1,1])box(hull,0,.508,i*.546,.965,.056,.216,C.oak)
 for(let j of [-1,1]){if(!built)continue;rod(hull,[.151*j,.646,.365],[1.162*j,.115,-.612],.044,C.oak);ball(hull,1.108*j,.169,-.558,.092,.05,.276,C.wood2).rotation.y=-j*.827}
 post(hull,0,.469,-1.103,.761,.633)
 h=1.321;break
 }
 case 'buoy':
 cyl(g,0,.257,0,.334,.553,.473,C.red);cyl(g,0,.589,0,.291,.345,.216,C.white);cyl(g,0,.781,0,.138,.292,.222,C.red);cyl(g,0,1.252,0,.054,.065,.766,C.iron);ball(g,0,1.666,0,.128,.166,.132,ok?ice:hot);shine(g,0,1.697,0,.976,ok?0x4cedee:0xff5522)
 h=1.987;break
 case 'barrel':barrel(g,-.292,0,.041,1.094);barrel(g,.394,0,.337,.781);h=1.386;break
 case 'mirror':
 case 'glass':
 atDesk(route===2);let a=group(g,0,1.542,-.087,.128);ring(a,0,0,0,.51,.062,gold);cyl(a,0,0,.012,.445,.445,.051,ok?ice:0x80cee2,22).rotation.x=PI/2;box(a,-.106,.018,.056,.078,.642,.021,C.white).rotation.z=-.429
 for(let j of [-1,1])box(a,.54*j,-.31,0,.081,.581,.144,C.wood)
 h=2.291;break
 case 'beaconLamp':
 cyl(g,0,.557,0,.684,.872,1.114,C.iron,18);cyl(g,0,1.117,0,1,1,.141,gold,18)
 for(let j=0;j<7;j++)cyl(g,0,1.242+j*.168,0,.564,.706,.171,ok?sun:built?C.gold:C.blu,20)
 for(let j=0;j<8;j++)cyl(g,sin(j*PI/4)*.776,1.757,cos(j*PI/4)*.776,.03,.036,1.301,C.iron,7)
 cyl(g,0,2.564,0,.152,.986,.413,C.red)
 if(ok){shine(g,0,1.75,.621,3.84);fx(spin(group(g,0,1.78,0,1),'sweep',.59,1.031),'beam',0,0,0,5.332,0xffcf63,.515)}
 h=2.914;break
 case 'switch':
 consoleUnit(g,0,0,0,.98,ok,false);rod(g,[-.273,1.126,-.229],[.183,1.686,ok?.226:-.294],.071,C.brass);ball(g,.183,1.686,ok?.226:-.294,.167,.167,.167,ok?ice:C.red);h=1.991;break
 case 'books':
 atDesk();for(let j=0;j<4;j++)book(g,-.279,.901+.147*j,0,1,pick([C.red,C.blu,C.green]),rr(-.33,.294))
 book(g,.354,.901,.114,1.237,C.red,.155);post(g,.594,.878,-.33,.634,.65);h=1.764;break
 case 'cabinet':shelf(g,0,0,0,1.749,true,2.196);h=2.394;break
 case 'plant':vase(g,-.339,0,0,1.045);vase(g,.411,0,.279,.748);h=1.512;break
 case 'gauge':
 box(g,0,.764,0,.938,1.493,.669,route===2?C.iron:C.wood);dial(g,0,1.463,.333,.542,built);for(let j=0;j<4;j++)box(g,-.29+j*.188,.473,.351,.096,.211+rand()*.364,.074,built?ice:fire)
 h=2.209;break
 case 'fan':
 box(g,0,.871,0,1.687,1.704,.32,C.iron);ring(g,0,.911,.189,.69,.06,C.blu)
 let f=spin(group(g,0,.912,.28),'roll',ok?3.747:.133)
 for(let j=0;j<5;j++){let b=group(f);b.rotation.z=TAU*j/5;stone(b,.14,.329,0,.136,.288,.074,ok?ice:C.cream).rotation.z=-.45}
 ball(f,0,0,.076,.156,.156,.073,gold);h=1.892;break
 case 'flower':
 vase(g,0,0,0,1.456,1);rod(g,[0,.6,0],[0,1.833,0],.043,C.green)
 for(let j=0;j<9;j++){let f=group(g,0,1.819,0,TAU*j/9);stone(f,0,ok?.083:.174,ok?.367:.202,.193,.352,.138,built||ok?ice:0xb9d6fd).rotation.x=ok?1.136:.368}
 ball(g,0,1.99,0,.156,.178,.158,sun);shine(g,0,2.015,0,1.403,0x5dd7ff);h=2.585;break

 case 'pulley':motor(g,0,0,0,1.14,built);h=2.028;break
 case 'tramcar':
 box(g,0,.909,0,1.855,1.368,1.253,C.red);box(g,0,1.364,0,1.899,.756,1.274,0x203957)
 for(let i of [-1,1]){
 box(g,.444*i,1.364,.652,.765,.57,.029,built?sun:0x81c3d9)
 box(g,.957*i,1.365,0,.04,.584,.949,0x76bed0)
 }
 box(g,0,1.792,0,2.042,.153,1.411,C.iron);box(g,0,.291,0,1.941,.131,1.391,C.iron)
 rod(g,[0,1.862,0],[0,2.774,0],.092,C.iron);rod(g,[-1.232,2.724,0],[1.232,2.724,0],.055,C.iron)
 ring(g,0,2.639,.044,.194,.031,gold);ring(g,0,.645,.65,.155,.027,gold);h=2.911;break
 case 'orbit':
 cyl(g,0,.413,0,.44,.653,.826,C.iron)
 for(let j=0;j<3;j++){let a=spin(group(g,0,1.348,0),'orbit',.226+j*.193);a.rotation.z=1.423*j+.312;ring(a,0,0,0,.541+.115*j,.039,gold,'y');ball(a,.541+.115*j,0,0,.111,.111,.111,[hot,ice,sun][j])}
 ball(g,0,1.348,0,.277,.277,.277,fire);shine(g,0,1.348,0,1.63);h=2.342;break
 case 'scope':
 for(let j=0;j<3;j++)rod(g,[0,1.342,0],[.829*sin(j*TAU/3),0,.829*cos(j*TAU/3)],.093,C.brass)
 let b=group(g,0,1.472,0,1.337);b.rotation.x=ok?.776:1.104
 for(let [y,r,l,c] of [[-.766,.167,.632,C.iron],[-.18,.289,.852,C.brass],[.615,.324,.922,C.blu],[1.006,.364,.151,gold],[1.101,.317,.047,ice]])cyl(b,0,y,0,r,r,l,c,20)
 shine(b,0,1.159,0,1.15,0x6ebdef);h=2.542;break
 case 'recorder':
 atDesk(true);box(g,0,1.42,-.042,1.398,1.047,.407,C.ink)
 for(let i of [-1,1]){
 let gr=spin(group(g,.341*i,1.533,.187),'roll',ok?1.287:.229)
 cyl(gr,0,0,0,.29,.29,.052,C.cream,18).rotation.x=PI/2;ring(gr,0,0,.051,.231,.019,C.brass)
 for(let j=0;j<3;j++)ball(gr,sin(TAU*j/3)*.129,cos(TAU*j/3)*.129,.046,.061,.061,.031,C.iron)
 }
 for(let j=0;j<7;j++)box(g,-.478+.157*j,1.104,.19,.116,.096,.059,j<3?fire:ice)
 h=2.203;break
 case 'valve':
 box(g,0,.155,0,1.425,.308,.856,C.iron)
 cyl(g,0,.862,0,.311,.308,1.235,C.blu);rod(g,[-.816,1.046,0],[.816,1.046,0],.233,C.brass)
 let w=group(g,0,1.116,.381,0);w.rotation.z=ok?1:.12
 ring(w,0,0,0,.47,.076,ok?ice:C.red)
 for(let j=0;j<3;j++)rod(w,[.431*cos(j*PI/3),.431*sin(j*PI/3),0],[-.431*cos(j*PI/3),-.431*sin(j*PI/3),0],.059,C.red)
 dial(g,0,1.717,0,.303,built);h=2.191;break
 case 'hatch':
 box(g,0,1.263,0,2.127,2.528,.441,0x365978)
 cyl(g,0,1.264,.249,.952,.952,.147,ok?0x0b3540:C.iron,28).rotation.x=PI/2
 ring(g,0,1.264,.344,.953,.067,ok?ice:gold)
 if(!ok)gear(g,0,1.26,.35,.32,C.red)
 for(let i=0;i<12;i++)ball(g,.824*sin(i*PI/6),1.264+.824*cos(i*PI/6),.346,.057,.057,.042,C.blu)
 h=2.661;break
 case 'cylinder':
 case 'battery':
 cyl(g,0,.286,0,.627,.714,.573,C.iron)
 for(let j=0;j<4;j++){let x=.328*sin(j*PI/2),z=.328*cos(j*PI/2)
 cyl(g,x,1.06,z,.17,.175,1.211,C.blu);cyl(g,x,1.057,z,.191,.192,.847,built?ice:route===2?0x32c7cb:fire)
 for(let h of [.689,1.41])ring(g,x,h,z,.195,.026,gold,'y')
 }
 cyl(g,0,1.647,0,.459,.659,.25,C.iron);ring(g,0,1.794,0,.463,.033,ice,'y')
 shine(g,0,1.116,.398,1.533,0x53dfff,.411);h=2.04;break
 case 'pipe':
 for(let i of [-1,1]){cyl(g,.44*i,.749,0,.218,.218,1.497,i>0?C.brass:C.blu);for(let j of [.188,.92,1.421])cyl(g,.44*i,j,0,.251,.251,.088,C.iron)}
 rod(g,[-.447,1.433,0],[.447,1.433,0],.156,C.cream)
 for(let j=0;j<7;j++)ring(g,.444,.436+j*.069,0,.228,.034,j%2?C.iron:gold,'y')
 h=1.766;break
 case 'antenna':
 case 'sonar':
 cyl(g,0,.34,0,.407,.617,.688,C.iron)
 let d=spin(group(g,0,1.17,0,.684),'sweep',.55,.78);d.rotation.x=.902
 cyl(d,0,0,0,.813,.273,.397,C.blu,22);cyl(d,0,.19,0,.797,.797,.033,0x22526a,24);ring(d,0,.241,0,.819,.038,ice,'y')
 for(let j=0;j<3;j++)rod(d,[.785*sin(TAU*j/3),.213,.785*cos(TAU*j/3)],[0,.813,0],.019,C.white)
 ball(d,0,.81,0,.11,.11,.11,fire);shine(d,0,.822,0,.859)
 h=2.407;break
 case 'console':consoleUnit(g,0,0,0,1.113,built);h=2.391;break
 case 'envelope':
 let k=spin(group(g,0,.394,0,.295),'bob',1.6,.105);envelope(k,0,0,0,1.18,-.276,0,.188);shine(k,0,0,.1,.917,0xffc04f,.331);h=.758;break
 default:throw Error('No model for '+model)
 }
 if(state===2&&model!=='envelope'){shine(g,0,h*.78,.193,1.2,0x65ffcd,.258)}
 return {g,h}
}
function floorSurface(p,style=0,w=10.4,d=7.6){
 let industrial=style===2
 box(p,0,-.407,0,w-.25,.315,d-.25,industrial?C.blu:C.bark)
 box(p,0,-.217,0,w+.17,.183,d+.17,industrial?0x284966:C.wood2)
 box(p,0,-.124,0,w+.035,.048,d+.035,industrial?0x56cece:C.gold)
 if(industrial){
 for(let i=0;i<8;i++)for(let j=0;j<6;j++)box(p,(i-3.5)*w/8,-.062,(j-2.5)*d/6,w/8-.024,.137,d/6-.024,pick([0x42627b,0x3c5873,0x39526d]))
 for(let i of [-1,1]){for(let j=-3;j<=3;j++)box(p,i*4.434,.024,j,.048,.025,.821,ice);for(let j=-4;j<=4;j++)box(p,j,.018,i*3.345,.803,.027,.047,C.gold)}
 }else{
 let colors=style===1?[0x82614c,0x78554d,0x9e7255,0x89634f]:[0xac6a44,0xb47046,0xa96542,0x9d603f,0xaa704a]
 for(let j=0;j<16;j++){let z=(j-7.5)*d/16,left=-w/2
 while(left<w/2-.001){let b=min(w/2,left+rr(2.217,4.634));if(w/2-b<.62)b=w/2
 box(p,(b+left)/2,-.049,z,b-left-.016,.118,d/16-.012,pick(colors));left=b}
 }
 }
}
function rug(p,x,z,w,d,c,pattern=false){
 let a=group(p,x,.022,z)
 box(a,0,0,0,w,.018,d,c)
 for(let i of [-1,1]){box(a,0,.016,i*(d/2-.159),w-.225,.012,.051,C.oak);box(a,i*(w/2-.146),.016,0,.063,.012,d-.28,C.oak)
 for(let j=-6;j<=6;j++)box(a,w*.453*j/6,.009,i*(d/2-.057),.055,.016,.127,C.cream)}
 if(pattern){ring(a,0,.022,0,d*.307,.022,C.gold,'y');ring(a,0,.022,0,d*.262,.017,C.cream,'y')
 for(let j=0;j<8;j++){let s=group(a,0,.029,0,j*PI/4);box(s,0,0,d*.226,.042,.014,d*.246,C.gold)}}
}
function porthole(p,x,y,z,r=1,k=0,rot=0){
 let g=group(p,x,y,z,rot)
 cyl(g,0,0,.036,r,r,.073,k===2?0x126084:0x214774,32).rotation.x=PI/2
 ring(g,0,0,.104,r,.115,k===2?C.blu:C.wood2);ring(g,0,0,.113,r*.9,.024,k===2?ice:C.gold)
 for(let j=0;j<9;j++){
 let a=TAU*j/9;ball(g,sin(a)*r,cos(a)*r,.202,.038,.038,.022,gold)
 if(k===2){let u=rr(-.41,.41);ring(g,u*r,rr(-.65,.65)*r,.115,rr(.012,.071),.009,ice)}
 else stone(g,rr(-.495,.503)*r,rr(-.465,.47)*r,.115,.022,.022,.019,sun)
 }
 if(k!==2){ball(g,-.262*r,.281*r,.121,.244*r,.244*r,.023,sun);box(g,0,0,.165,.053,1.846*r,.052,C.bark);box(g,0,0,.164,r*1.817,.056,.045,C.bark)}
 else{fish(g,.154,-.189,.111,r*.87,C.gold);shine(g,0,0,.134,2.347,0x328fd8,.177)}
}
function walls(p,k=0,subtype=0){
 for(let n=0;n<2;n++){
 let a=n===0?group(p,0,0,-3.73):group(p,-5.14,0,0,PI/2)
 const w=n===0?10.39:7.638,h=n===0?3.28:2.97
 box(a,0,h/2,0,w,h,.157,k===0?0x27615e:k===1?0x384364:0x213955)
 for(let j=0;j<=(n===0?4:3);j++)box(a,w*(j/(n===0?4:3)-.5),h/2,.074,.154,h+.213,.235,k===2?C.blu:C.bark)
 for(let y of [.097,.917,h-.073])box(a,0,y,.102,w,.154,.245,k===2?C.blu:C.wood)
 box(a,0,h+.064,.041,w+.288,.109,.259,k===2?C.iron:C.oak)
 if(k===2){for(let j=0;j<4;j++)box(a,w*(j/4-.366),h-.255,.184,w*.176,.045,.066,ice)
 for(let j of [0,1])rod(a,[-w/2,.241+j*.251,.223],[w/2,.241+j*.251,.223],.072,j===0?C.iron:C.brass)}
 else{for(let j=0;j<Math.floor(w/.233);j++)box(a,-w/2+.136+j*.23,.481,.102,.212,.768,.117,pick([C.wood,C.wood2,0x955030]))}
 }
 if(k===2){
 for(let j of [-1,1])porthole(p,j*3.539,1.933,-3.566,.825,2)
 porthole(p,-4.997,1.892,-.28,.771,2,PI/2)
 for(let x of [-1.882,1.871]){box(p,x,1.78,-3.581,.434,2.788,.259,C.iron);box(p,x,1.93,-3.415,.13,1.512,.081,ice);shine(p,x,2.31,-3.386,2.091,0x418dff,.272)}
 }else{
 porthole(p,0,2.092,-3.555,.845,k)
 for(let j of [-1,1]){
 windowPane(p,-5.017,1.844,2.186*j,1.213,1.512,PI/2)
 if(subtype!==1||j!==1)shelf(p,j*3.668,-3.236,0,2.271,subtype===0,2.788)
 }
 for(let j of [-1,1]){post(p,2.149*j,1.64,-3.322,1.273,.765)}
 wire(p,[-4.992,3.023,-3.241],[4.943,3.042,-3.247],.563,C.iron,.015,19)
 for(let j=0;j<18;j++){let t=(j+.5)/18;ball(p,-4.992+9.935*t,3-4*t*(1-t)*.563,-3.25,.049,.075,.05,sun)}
 }
}

function exterior(p,k){
 const cold=k==='tram'
 if(k==='creek'){
 box(p,0,-.474,0,10.487,.642,7.582,0x635e66)
 box(p,0,-.233,0,10.435,.205,7.473,0x198f9d)
 for(let [z,depth] of [[-2.855,1.91],[2.708,2.181]]){
 box(p,0,-.103,z,10.403,.204,depth,0x6eac64)
 for(let j=0;j<36;j++){let t=-5.04+j*.289;let sign=z<0?-1:1
 if(abs(t)<.983)continue
 stone(p,t,-.042,z-sign*depth/2,rr(.126,.452),rr(.137,.286),rr(.174,.411),pick([C.slate,0x566978,0x94a78a]));if(j%3)grass(p,t,0,z-sign*depth*.349,.795)}
 }
 for(let j=0;j<59;j++)box(p,rr(-5.07,5),-.106,rr(-1.677,1.568),rr(.095,.441),.014,rr(.021,.065),pick([0x51c7c3,0x43b1b6,0x85dfcf]))
 for(let [x,z,h] of [[-4.034,-2.575,2.218],[-4.767,-2.03,2.747],[-2.864,-3.012,2.598],[4.582,-2.37,2.283],[-4.765,3.04,1.214],[4.691,1.986,1.517]])pine(p,x,0,z,h)
 let m=group(p,-1.122,.013,-2.952,.109,'Creek mill')
 cyl(m,0,1.333,0,.545,.92,2.667,C.cream,10);cyl(m,0,2.91,0,.045,.861,.894,C.red,10)
 windowPane(m,0,.615,.835,.322,.519)
 let f=spin(group(m,0,2.297,.952),'roll',.513)
 for(let j=0;j<4;j++){let a=group(f);a.rotation.z=j*PI/2;box(a,0,.81,0,.087,1.622,.092,C.bark);box(a,.207,1.068,0,.319,1.063,.052,C.white)
 for(let i=0;i<4;i++)box(a,.207,.659+.236*i,.043,.354,.038,.038,C.wood)}
 ball(f,0,0,.046,.131,.132,.087,C.brass)
 post(p,-1.169,.021,2.041,1.455,.84);post(p,1.249,.021,-2.13,1.455,.93)
 }else if(k==='dock'){
 let a=box(p,0,-.784,0,10.496,.713,7.657,0x154d75)
 box(p,0,-.428,0,10.56,.113,7.712,0x128494)
 for(let j=0;j<98;j++)box(p,rr(-4.977,4.971),-.353,rr(-3.623,3.63),rr(.104,.677),.023,.034,pick([0x348ca2,0x58c9c4,0xa7e3ce]))
 boatPier(p,-3.252,-.057,-2.882,0,3.331,6.176)
 boatPier(p,-1.553,-.053,1.997,PI/2,2.412,5.998)
 fence(p,[-4.768,.023,-2.678],[-4.768,.023,3.055],5)
 crate(p,-4.15,.018,-2.215,.987);crate(p,-3.418,.018,-2.35,.842,.16);barrel(p,-4.229,.025,-1.415,.827)
 post(p,-2.122,.042,-2.457,1.664,1.161);post(p,4.217,.042,2.813,1.665,1.061)
 post(p,-1.597,.042,.912,1.715,1.078);lighthouse(p,3.976,-.194,-2.424,.495,true)
 for(let j=0;j<13;j++)stone(p,3.929+sin(j*.495)*.881,-.298,-2.44+cos(j*.495)*.721,rr(.235,.595),rr(.23,.617),.456,C.slate)
 for(let j=0;j<3;j++)bird(p,-2.356+j*1.129,rr(1.965,3.124),-2.671,.499,-.663)
 }else if(cold){
 box(p,0,-.544,0,10.374,.823,7.634,0x535982);box(p,0,-.066,0,10.415,.192,7.671,0xc7def7)
 for(let j=0;j<33;j++){let x=-5.178+j*.326;stone(p,x,-.376,3.724,.325,rr(.343,.669),.327,pick([C.slate,0xdde9ff,0x7683aa]))}
 for(let [x,z,h] of [[-4.37,-2.802,3.455],[-3.503,-2.977,2.443],[-1.726,-3.146,3.186],[4.242,-2.87,3.077]])pine(p,x,0,z,h,true)
 for(let x of [-2,4.739]){box(p,x,1.571,-1.615,.181,3.159,.192,C.iron);box(p,x,3.059,-1.608,.447,.132,.758,C.brass)}
 for(let z of [-1.928,-1.341])rod(p,[-4.887,3.13,z],[5.119,3.13,z],.026,C.iron)
 fence(p,[-4.949,.067,3.429],[-.993,.067,3.429],4)
 for(let j=0;j<10;j++)box(p,-3.087+j*.693,.051,1.516,.465,.045,.889,0xbacade,rr(-.08,.082))
 post(p,-4.371,.04,.951,1.732);post(p,4.338,.04,.697,1.625)
 }
}
function outpost(p,id,r){
 if(id==='market'){
 floorSurface(p,0)
 for(let j=0;j<3;j++){let x=(j-1)*3.304
 box(p,x,1.014,-3.579,3.294,2.013,.41,[C.roof,C.jade,C.darkred][j])
 for(let k of [-1,1])windowPane(p,x+.796*k,1.232,-3.339,.969,1.084)
 for(let k=0;k<11;k++)box(p,x+(k-5)*.305,2.184,-3.321,.302,.116,1.329,k%2?C.cream:[C.red,C.jade,C.blu][j]).rotation.x=.254
 }
 for(let i of [-1,1]){
 fence(p,[4.907*i,0,-2.896],[4.907*i,0,3.379],5)
 barrel(p,i*4.372,.018,-.453,.861);crate(p,i*4.595,.025,-1.038,.687,.26)
 }
 for(let x of [-4.758,0,4.758])cyl(p,x,1.754,-2.815,.057,.092,3.536,C.wood)
 for(let d of [-1,1]){
 wire(p,[4.758*d,3.419,-2.815],[0,3.419,-2.815],.396,C.bark)
 for(let j=0;j<7;j++){
 let t=(j+.5)/7,x=d*4.758*t,y=3.229-1.584*t*(1-t)
 ball(p,x,y,-2.813,.163,.187,.163,[hot,fire,ice][j%3]);cyl(p,x,y+.185,-2.819,.064,.074,.092,C.bark,8)
 if(j%2)shine(p,x,y,-2.813,1.719,0xff7949,.489)
 }}
 rug(p,.159,-.144,2.514,4.902,0x9b4742,true)
 }else if(id==='wind'){
 floorSurface(p,1);fence(p,[-5.024,0,-3.309],[5.034,0,-3.309],9,true)
 for(let i of [-1,1]){
 fence(p,[4.903*i,0,-3.261],[4.903*i,0,3.431],6,true)
 for(let z of [-2.643,-1.374,.241,1.532,2.847]){
 stone(p,i*4.797,.032,z,.431,.372,.865,C.white)
 if(z<0)pine(p,i*4.792,.226,z,rr(1.589,3.716),true)
 }
 post(p,4.876*i,0,2.966,1.674)
 }
 for(let j=0;j<13;j++){
 let x=j/12*9.72-4.86;stone(p,x,-.045,-3.429,.912,.248,.426,C.white)
 if(j>0&&j<11&&j%2===0)mountain(p,x,-.862,-4.154,rr(2.38,4.342))
 }
 for(let rr of [.35,1.29,1.69])ring(p,0,.086,0,rr,.031,rr>.9?C.cream:C.red,'y',36)
 for(let j=0;j<24;j++){let a=group(p,0,.087,0,j*TAU/24);box(a,0,0,-1.495,.046,.027,j%3?.136:.354,j%3?C.cream:fire)}
 let windsock=spin(group(p,.258,3.012,-3.147,-.177),'sweep',1.73,.153)
 cyl(p,.258,1.526,-3.147,.043,.066,3.047,C.iron)
 for(let j=0;j<6;j++)rod(windsock,[j*.253,0,0],[j*.253+.247,0,0],.265-.023*j,j%2?C.white:C.red,12,.243-.023*j)
 }else if(id==='clock'){
 floorSurface(p,1);walls(p,1,1)
 for(let j=0;j<7;j++){
 let x=j*1.391-4.294
 if(j%2===0)spin(gear(p,x,2.167,-3.011,.684,gold),'roll',.151)
 else{spin(gear(p,x,1.866,-3.011,.462,C.cream),'roll',-.239);wire(p,[x,2.616,-3.01],[x,1.12,-3.018],0,C.brass,.028,2)
 cyl(p,x,.912,-3.014,.145,.164,.491,C.gold)}
 }
 shelf(p,-4.745,-.19,PI/2,2.444,false,2.717);shelf(p,4.715,.16,-PI/2,1.669,false,1.727)
 rug(p,.142,-.386,4.792,3.178,0x934235,true)
 post(p,-4.663,0,2.993,2.276);post(p,4.455,0,2.693,1.794)
 }else{
 const cave=id==='grotto',warm=id==='vent',tones=warm?[0x30415b,0x463348,0x242e45]:cave?[0x47536c,0x586581,0x3a4a62]:[0x206a7c,0x346380,0x247685]
 box(p,0,-.327,0,10.511,.558,7.737,tones[2])
 box(p,0,-.446,0,10.567,.048,7.806,warm?hot:ice)
 for(let j=0;j<12;j++)for(let k=0;k<9;k++){
 let x=(j-5.5)*.87,z=(k-4)*.852
 box(p,x,-.069,z,.859,rr(.118,.165),.831,pick(tones),rr(-.013,.013))
 if(rand()<.31)stone(p,x,.049,z,.069,.045,.114,C.blu)
 }
 for(let j=0;j<24;j++){
 const x=j<12?j*.895-4.873:j%2===0?-4.857:4.857,z=j<12?-3.494:Math.floor((j-12)/2)*1.142-2.528
 let h=j<12?rr(.65,cave?2.81:1.683):rr(.227,.806)
 stone(p,x,.063,z,.76,h,.666,pick(tones))
 if(cave){
 for(let n=0;n<(j%2?3:1);n++){
 let l=rr(.356,j<12?1.834:.72),a=rr(-.24,.237)
 rod(p,[x+a,h*.61,z+.277],[x+a*2,h*.61+l,z+.242],.181,n===1?ice:0x739ae9,5,.011)
 }
 if(j%3===0)shine(p,x,h,z+.38,1.955,0x2cf5f2,.433)
 }else if(!warm){
 coral(p,x,h*.624,z,rr(.721,j<12?2.343:1.122),pick([0xf65287,0xef925a,0x8962eb,0x2cd6b6]))
 if(j%3===0)fish(p,x,rr(1.796,3.081),z+.343,rr(.726,1.394),pick([C.gold,C.cream,C.aqua]))
 if(j%4===0)shine(p,x,h,z,2.056,0x4ad7ff,.584)
 }else if(j<12&&j%2===0){
 const l=rr(1.072,2.324)
 cyl(p,x,h*.46+l/2,z,.217,.471,l,0x212437,8)
 ring(p,x,h*.46+l,z,.216,.041,hot,'y',9);shine(p,x,h*.46+l,z,2.539,0xff5637,.582)
 for(let n=0;n<6;n++)spin(stone(p,x+rr(-.216,.216),h*.46+l+rr(.137,.882),z,.081,.155,.076,n%2?fire:C.slate),'bob',1.355,.143)
 }else if(j>=12)coral(p,x,h*.51,z,.781,0xef6f4e)
 }
 if(cave){for(let x of [-1.243,1.243]){post(p,x,.063,-2.361,1.668);box(p,x,.035,.362,.127,.074,5.788,C.oak)}
 for(let j=0;j<13;j++)box(p,0,.041,(j-6)*.422,2.292,.055,.398,pick([C.wood,C.wood2,C.bark]))}
 else{for(let i of [-1,1]){post(p,4.067*i,0,2.854,1.694);wire(p,[i*4.067,.1,2.854],[i*4.063,.104,-2.753],.012,ice,.025,3)}
 for(let j=0;j<16;j++){let x=rr(-4.156,4.16),z=rr(-3.28,-2.639);spin(ring(p,x,rr(1,3.353),z,rr(.033,.079),.009,ice,'z',10),'bob',rr(.854,1.52),.229)}}
 }
}
function roomDecor(p,id,r){
 if(['market','grotto','wind','clock','reef','vent'].includes(id)){outpost(p,id,r);return}
 if(['creek','dock','tram'].includes(id)){exterior(p,id);return}
 floorSurface(p,r)
 if(id==='beacon'||id==='dome'){
 const sky=id==='dome'
 for(let j=0;j<12;j++){
 let a=j/11*PI
 let x=cos(a)*4.812,z=-sin(a)*3.432
 cyl(p,x,1.449,z,.076,.121,2.918,sky?C.blu:C.bark)
 cyl(p,x,2.892,z,.157,.161,.109,gold)
 if(j>0){let b=(j-1)/11*PI
 for(let y of [.211,.912,2.854])rod(p,[x,y,z],[cos(b)*4.812,y,-sin(b)*3.432],.059,C.brass)}
 if(j%3===0)post(p,x,1.675,z,.813,.762)
 }
 for(let i of [-1,1])fence(p,[4.924*i,0,.01],[4.924*i,0,3.492],3,sky)
 rug(p,0,.09,4.272,4.116,sky?0x2a4c74:0x8c3933,true)
 if(sky){
 for(let i=0;i<22;i++){let a=TAU*i/22;ball(p,sin(a)*4.169,rr(1.916,3.689),-2.916+cos(a)*.304,.038,.049,.043,sun)}
 }else{barrel(p,-4.341,0,.04,.966);crate(p,4.422,0,-.284,.986);crate(p,4.459,.728,-.24,.719)}
 }else if(id==='garden'){
 for(let i=0;i<7;i++){
 let x=-4.977+1.656*i
 box(p,x,1.296,-3.573,.092,2.622,.122,C.jade);rod(p,[x,2.575,-3.576],[x,3.452,-2.612],.049,gold)
 }
 for(let [y,z] of [[.293,-3.575],[1.461,-3.575],[2.572,-3.575],[3.456,-2.627]])rod(p,[-5.148,y,z],[5.125,y,z],.052,C.jade)
 for(let x of [-4.68,4.68]){
 box(p,x,.192,-.021,.856,.389,6.724,C.wood)
 for(let j=0;j<8;j++)vase(p,x,.41,-3.03+j*.835,rr(.689,1.053),j%3===0?1:0)
 }
 for(let j=0;j<10;j++)vase(p,-3.813+j*.855,.071,-3.148,rr(.761,1.06),j%2)
 rug(p,.091,.967,2.871,4.114,0x276051)
 post(p,-1.861,0,-2.717,2.276);post(p,1.868,0,-2.717,2.181)
 }else{
 walls(p,r,r===0?0:r===1?1:2)
 if(id==='post'){
 rug(p,-.538,.261,4.045,3.581,0x86383c,true);vase(p,-4.586,.02,2.715,1.172);crate(p,4.465,.027,2.781,.938,-.106)
 post(p,4.597,.035,-2.508,1.957,1);crate(p,-4.496,.01,-.946,.796);mailbox(p,4.557,.03,.262,.823,-.485)
 table(p,-1.337,-2.635,1.741,.68,.772);for(let i=0;i<3;i++)envelope(p,-1.731+i*.347,.869,-2.636,.652,-1.485,.06,i*.29)
 }else if(id==='archive'){
 rug(p,-.297,.582,4.968,3.423,0x235673,true);shelf(p,-4.766,-.088,PI/2,2.244,false,2.036)
 for(let j=0;j<5;j++)book(p,4.003,.035+.146*j,2.663,1.059,pick([C.green,C.red,C.roof]),rr(-.452,.471))
 vase(p,-4.284,0,2.888,1.118);post(p,.991,0,-2.694,1.698);post(p,4.49,0,2.923,1.701)
 }else{
 const dark=id==='sonar'||id==='vault'
 if(id==='power'){for(let x of [-3.548,-1.041,1.045,3.526]){cyl(p,x,1.512,-3.135,.323,.412,3.108,C.iron);for(let j=0;j<5;j++)cyl(p,x,.423+.489*j,-3.134,.429,.429,.14,j%2?fire:C.brass)}}
 if(id==='sonar'){for(let i=0;i<3;i++)porthole(p,-2.154+i*1.656,2.162,-3.485,.644,2)}
 if(id==='vault'){for(let i=0;i<5;i++){let x=-3.94+1.945*i;box(p,x,1.172,-3.09,1.183,2.336,.583,C.iron)
  for(let j=0;j<6;j++){box(p,x,.345+j*.303,-2.77,.979,.207,.066,C.blu);box(p,x-.242,.338+j*.302,-2.702,.251,.035,.049,j===4?fire:ice)}}}
 for(let j of [-1,1]){
 let x=4.704*j;rod(p,[x,.193,-2.721],[x,.193,3.529],.112,C.iron)
 for(let z of [-2.241,2.905]){cyl(p,x,.639,z,.172,.247,1.321,C.iron,10);cyl(p,x,1.338,z,.183,.202,.312,dark?ice:fire,10);shine(p,x,1.43,z,1.721,dark?0x2099f1:0xff9832)}
 }
 if(id==='airlock'){barrel(p,-4.411,.02,2.66,.868,true);crate(p,4.027,.027,2.73,.975,.17,true)}
 if(id==='vault'||id==='sonar'){ring(p,0,.061,.2,2.079,.032,0x24b4bd,'y',48);ring(p,0,.06,.2,2.221,.013,0x6ccecb,'y',48)}
 }
 }
}
const layouts={
 market:[[-2.895,-1.664,.163],[2.943,-1.739,-.219],[-2.273,1.918,.2],[2.6,2.042,-.214],[4.092,.449]],
 grotto:[[-3.092,1.43,.16],[-2.417,-1.836,.299],[2.914,1.528,-.248],[2.233,-1.82,-.107],[-.067,-2.143]],
 wind:[[-3.373,-1.527,.206],[2.671,2.181,-.342],[-2.156,2.207,.07],[2.838,-1.814,-.241],[-.532,-2.478]],
 clock:[[-3.176,1.611,.129],[2.672,-1.665,-.193],[2.5,1.774,-.096],[-2.243,-1.633,.204],[3.913,2.803]],
 reef:[[-2.881,-1.616,.221],[3.019,1.864,-.251],[-2.122,1.715,.338],[2.447,-1.846,-.202],[-3.957,.23]],
 vent:[[-3.161,1.687,.194],[2.569,-1.689,-.187],[-2.265,-1.603,.179],[2.819,1.917,-.384],[.164,-2.116]],
 post:[[-3.367,-1.656,.27],[2.977,1.719,-.49],[-2.059,1.909,.019],[2.237,-2.171,-.18],[4.05,2.83]],
 creek:[[-3.237,2.451,.041],[3.188,2.665,-.133],[0,0,0],[2.547,-2.792,-.18],[-3.647,-1.842]],
 dock:[[-3.376,-.368,.287],[1.295,2.16,.064],[.557,-1.104,-.372],[3.558,.936,-.22],[-4.327,2.926]],
 beacon:[[-3.695,1.968,.11],[-2.982,-1.487,.28],[0,-.273,.14],[3.372,-1.183,-.426],[3.865,2.389]],
 archive:[[-2.989,-1.833,.188],[2.71,1.951,-.179],[-1.879,1.961,.156],[2.981,-2.396,-.115],[-4.079,.218]],
 garden:[[-3.114,1.233,.08],[2.497,-1.907,-.277],[-1.856,-1.977,.247],[2.739,1.762,-.341],[.351,-2.398]],
 tram:[[-3.176,-.877,.191],[2.443,2.017,-.115],[-2.507,2.421,.096],[2.566,-1.591,0],[.671,2.85]],
 dome:[[-2.941,1.94,.32],[3.234,1.422,-.287],[0,-.818,.016],[-3.49,-1.322,.258],[3.426,-1.47]],
 airlock:[[-2.891,-1.723,.306],[2.391,1.972,-.34],[-2.543,1.642,.22],[2.855,-2.525,.014],[4.211,.386]],
 power:[[-3.52,.543,.25],[2.367,2.221,-.144],[-1.141,-1.995,.17],[2.619,-1.717,-.22],[-3.15,-2.569]],
 sonar:[[-3.524,-1.493,.235],[2.943,2.212,-.2],[-2.473,1.977,.226],[2.311,-1.731,-.019],[.283,-2.116]],
 vault:[[-3.466,1.554,.152],[2.455,-1.687,-.112],[-1.918,-1.738,.08],[2.66,1.817,-.208],[4.126,-1.342]]
}
export function makeRoom(chapter,route,progress){
 const {id}=chapter
 seedDistrict(id)
 const root=group(null,0,0,0,0,chapter.english),spots=[]
 roomDecor(root,id,route)
 const places=layouts[id]
 ;[...chapter.steps,chapter.lock,chapter.bonus].forEach((s,i)=>{
 let [x,z,rot=0]=places[i]
 const done=i===4?progress.secret:i===3?progress.cleared:!!(progress.mask&(1<<i))
 if(i===4&&done)return
 const visual=done?2:i===2&&progress.applied===3||i===3&&progress.mask===7?1:0
 let {g,h}=mechanism(s.model,root,x,z,rot,visual,route)
 g.userData.spot=i
 if(i===4&&id==='post'){g.position.y+=.583;h+=.583}
 spots.push({i,x,z,h:h+.23,node:g,done})
 })
 return {root,spots,spawn:id==='dock'?[-.747,1.96]:id==='creek'?[0,2.872]:[.073,2.281]}
}
export function makePlayer(route=0){
 const g=group(null,0,0,0,0,'The courier')
 let coat=[0xe59926,0x5f7bb6,0x32a097][route],scarf=[0xd63c35,0xbf4263,0xef802d][route]
 let torso=group(g,0,.51,0),limbs=[]
 for(let i of [-1,1]){
 let leg=group(g,i*.114,.386,.003)
 cyl(leg,0,-.136,0,.078,.086,.293,C.ink,8);box(leg,0,-.299,.025,.165,.188,.237,C.bark)
 let arm=group(torso,.245*i,.279,0);rod(arm,[0,0,0],[i*.064,-.274,.092],.101,coat,9,.081);ball(arm,.067*i,-.303,.114,.081,.082,.081,C.bark)
 limbs.push(leg,arm)
 }
 cyl(torso,0,.072,0,.19,.269,.486,coat,12)
 box(torso,0,.089,-.233,.391,.413,.161,C.wood);box(torso,0,.163,-.319,.384,.185,.032,C.wood2);box(torso,0,.055,-.348,.079,.094,.023,gold)
 ball(torso,0,.55,.035,.307,.284,.272,0xffc68b)
 ball(torso,0,.635,-.055,.327,.287,.274,C.bark)
 for(let i of [-1,1])ball(torso,i*.119,.55,.284,.029,.049,.023,0x23212d)
 cyl(torso,0,.328,0,.26,.264,.136,scarf,12)
 box(torso,-.218,.231,-.207,.099,.311,.076,scarf).rotation.z=-.399
 if(route!==2){
 cyl(torso,0,.744,.017,.368,.385,.124,coat,12)
 ball(torso,0,.822,-.016,.308,.155,.309,coat);cyl(torso,0,.804,0,.317,.328,.087,C.bark,14)
 ball(torso,0,.806,.328,.053,.05,.024,gold)
 }else{ring(torso,0,.549,.219,.268,.042,C.gold);ball(torso,0,.846,0,.335,.186,.341,C.iron);box(torso,0,.883,.253,.176,.094,.084,ice)}
 let lamp=group(torso,.343,-.184,.152)
 cyl(lamp,0,.031,0,.081,.083,.156,fire,8);cyl(lamp,0,.131,0,.049,.106,.058,C.iron,8);cyl(lamp,0,-.058,0,.093,.091,.037,C.iron,8);shine(lamp,0,.047,.045,.885)
 return {g,limbs,torso}
}

export function seedDistrict(id){seed=id.split('').reduce((n,c)=>33*n+c.charCodeAt(0),47)>>>0}
// Reuse the same materials, palette and props in the new districts.
export { pigment, group, box, cyl, rod, ring, ball, stone, spin, shine, wire, post, pine, grass,
         fish, coral, bird, barrel, crate, windowPane, table, book, rug, chart, gear,
         dial, consoleUnit, floorSurface, walls, lab, cottage, vase, pick,
         C, ice, fire, sun, gold, hot, PI, TAU }
