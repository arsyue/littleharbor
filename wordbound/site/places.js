// Three linked districts. The same geometry is used by the WebGL engine and by Blender.
import { seedDistrict, pigment, group, box, cyl, rod, ring, ball, stone, spin, shine, wire, post, pine, grass,
         fish, coral, bird, barrel, crate, windowPane, table, book, rug, chart, gear,
         dial, consoleUnit, floorSurface, walls, lab, cottage, vase, makePlayer, pick,
         C, ice, fire, sun, gold, hot, PI, TAU } from './world.js'

function hangingLamp(parent, x, y, z, scale, lit = true, colour = 0xf54432) {
  const lamp = group(parent,x,y,z)
  lamp.scale.setScalar(scale)
  ball(lamp,0,0,0,.302,.362,.302,lit ? fire : colour)
  for (const sign of [-1,1]) {
    cyl(lamp,0,sign*.324,0,.167,.167,.104,C.bark,12)
    cyl(lamp,0,sign*.26,0,.23,.23,.034,gold,12)
  }
  for (let j=0;j<5;j++) {
    const frame = group(lamp,0,0,0,j*PI/5)
    ring(frame,0,0,0,.302,.014,colour,'z',16).scale.y *= 1.202
  }
  rod(lamp,[0,-.38,0],[0,-.65,0],.039,colour,6,.075)
  if (lit) shine(lamp,0,.01,.08,1.8,0xff9727,.56)
}

function canopy(g, width, shade) {
  for (const sign of [-1,1]) {
    cyl(g,sign*(width/2-.09),1.27,-.32,.062,.086,2.64,C.wood)
    rod(g,[sign*(width/2-.09),1.82,-.32],[sign*(width/2-.09),2.17,.74],.056,gold)
  }
  for (let j=0;j<9;j++) {
    const x = (j-4)*width/9, colour=j%2 ? C.cream : shade
    box(g,x,2.459,-.052,width/9+.004,.114,1.87,colour).rotation.x=.292
    box(g,x,2.1,.835,width/9+.004,.222,.086,colour)
    cyl(g,x,1.985,.835,width/18,width/18,.094,colour,10).rotation.x=PI/2
  }
}

function guide(g, route, index) {
  const {g:actor,torso} = makePlayer(route)
  const coats = [[0xd04f32,0x28a98b,0x905495],[0x645898,0xb5503d,0x217989],[0xdf813e,0xa24e75,0x456bcb]]
  const original = [0xe59926,0x5f7bb6,0x32a097][route]
  actor.traverse(part => {
    if (part.isMesh && part.material.color.getHex() === original) {
      part.material = pigment(coats[route][index])
    }
  })
  actor.name = 'Local guide'
  actor.rotation.y=.46
  actor.scale.setScalar(1.17)
  g.add(actor)
  spin(torso,'bob',2.28,.022)
  if (route!==2) {
    if(index===1) {
      for(const d of [-1,1]) ball(torso,d*.248,.506,-.138,.136,.213,.165,C.bark)
      ball(torso,.018,.943,-.024,.111,.112,.112,fire)
    } else {
      for(const d of [-1,1]) ring(torso,d*.119,.546,.304,.088,.014,gold)
      box(torso,0,.551,.308,.075,.015,.018,C.gold)
    }
  }
  if(index===0) {
    const folder=group(torso,-.16,.149,.278,-.33)
    folder.rotation.x=-.27
    box(folder,0,0,0,.364,.427,.042,C.oak)
    box(folder,0,0,.029,.301,.364,.019,C.cream)
    box(folder,0,.189,.051,.133,.09,.031,C.iron)
  }
}

function river(g) {
  for(let z=-3.5;z<4;z+=.3) {
    for(let side of [-1,1]) {
      const x=side*4.79
      box(g,x,-.188,z,1.96,.163,.31,0x236586)
      box(g,x+Math.sin(z*6)*.59,-.1,z,.32,.015,.051,0x60b3c1)
    }
  }
  for(let i=0;i<4;i++) {
    const holder=spin(group(g,5.15,-.1,[-2.86,.05,1.48,2.891][i],i*.39),'float',1.15,.043)
    box(holder,0,.017,0,.578,.115,.556,C.bark)
    cyl(holder,0,.265,0,.183,.173,.463,i%2?fire:sun,6)
    shine(holder,0,.217,0,1.07)
  }
  for(let d of [-1,1]) {
    for(let x of [-3.91,3.91])post(g,x,.021,d*3.1,1.39,.88)
    fenceRail(g,d*4.02,d===1?-.12:-2.76,2.76,0)
  }
  // A mooring cut through the wharf opens onto the water on the right.
  box(g,2.018,.041,-1.285,7.36,.05,1.89,0x1d668e)
  for(let j=0;j<22;j++){
    const z=-1.31+Math.sin(j*2.76)*.728
    box(g,-1.244+j*.298,.075,z,.157+(j%4)*.058,.012,.028,j%3?0x58afc6:0x99dee6)
  }
  for(const d of [-1,1]){
    box(g,1.14,.094,-1.285+d*.986,5.769,.156,.112,C.wood)
    for(const x of [-1.614,1.701,3.878]){
      cyl(g,x,.173,-1.285+d*.987,.112,.123,.361,C.bark,10)
      cyl(g,x,.338,-1.285+d*.987,.118,.119,.066,C.oak,10)
    }
  }
  box(g,-1.726,.089,-1.285,.114,.173,2.014,C.wood)
  for(let j=0;j<2;j++) {
    cottage(g,-2.32+4.76*j,-.048,-3.58,1.15,j?-.36:.12)
    pine(g,-4.15+j*8.29,0,-3.45,3.13)
  }
  wire(g,[-4.24,3.89,-3.05],[4.24,3.89,-3.05],.61,C.bark,.018,21)
  for(let d of [-1,1])rod(g,[d*4.24,0,-3.05],[d*4.24,3.89,-3.05],.068,C.bark)
  for(let j=0;j<9;j++) {
    const t=(j+1)/10
    hangingLamp(g,8.48*t-4.24,3.63-2.44*t*(1-t),-3.05,.72,true,j%2?C.jade:C.red)
  }
  bird(g,3.77,3.15,-2.29,.757,-.71)
  rug(g,0,1.7,2.52,2.97,0x29647c,true)
}
function fenceRail(g,x,z1,z2,route) {
  const wood=route===0?C.wood:C.iron
  for(let z=z1;z<=z2+.01;z+=(z2-z1)/4)cyl(g,x,.319,z,.053,.069,.642,wood,8)
  rod(g,[x,.59,z1],[x,.59,z2],.045,route===2?ice:gold)
}
function shop(g,clock) {
  walls(g,0,1)
  if (clock) {
    for(let j=0;j<3;j++) {
      const x=2.77+j*.83
      dial(g,x,2.42-(j%2)*.647,-3.427,.349,j!==1)
      rod(g,[x,2.43-(j%2)*.647,-3.431],[x,1.23-(j%2)*.38,-3.431],.021,gold)
      ball(g,x,1.23-(j%2)*.38,-3.37,.116,.134,.075,gold)
    }
    spin(gear(g,-4.69,1.96,-.138,.644),'roll',.4)
    barrel(g,4.48,0,2.91,.863)
  } else {
    for(let j=0;j<4;j++)hangingLamp(g,2.52+j*.649,1.8+(j%2)*.56,-3.365,.89,j!==1,C.red)
    for(let j=0;j<6;j++) {
      const holder=group(g,-4.65+j*.141,0,3.104,0)
      holder.rotation.z=(j-2.5)*.097
      cyl(holder,0,.668,0,.122,.106,1.46,pick([C.cream,C.jade,C.red,C.gold]))
    }
    vase(g,4.597,.01,-2.51,1.29)
  }
  rug(g,0,.694,3.18,4.74,clock?0x87394c:0x2c7870,true)
}
function mountain(g, hut) {
  for (let i=0;i<10;i++) {
    const x=i-4.5, h=.56+Math.abs(x)*.33
    stone(g,x,-.056,-3.83,.953,h,1.136,0x6a7c96)
    stone(g,x,h*.375,-3.83,.816,h*.669,1.115,0xd7eeff)
  }
  for (let d of [-1,1]) {
    pine(g,4.38*d,0,-3.16,3.29+d*.47,true)
    pine(g,4.89*d,0,-1.58,1.77,true)
    pine(g,4.62*d,0,2.689,1.18,true)
    for(let j=0;j<9;j++)stone(g,d*4.599,.035,-2.8+j*.737,.51,.183,.456,0xd7edff)
    fenceRail(g,d*4.255,-1.8,2.16,1)
    post(g,d*4.251,.01,2.13,1.244)
  }
  if(hut) {
    cottage(g,-1.35,0,-3.313,1.32,.025,true)
    const anemometer=group(g,2.886,.012,-3.1)
    cyl(anemometer,0,1.678,0,.055,.139,3.544,C.blu)
    const arms=spin(group(anemometer,0,3.43,0),'orbit',2.15)
    for(let j=0;j<3;j++){
      const stem=group(arms,0,0,0,j*TAU/3)
      rod(stem,[0,0,0],[0,0,.798],.034,C.oak)
      ball(stem,0,0,.819,.135,.183,.191,C.red)
    }
  }else{
    for(let i of [-1,1]){
      const mast=group(g,i*3.739,0,-2.684)
      cyl(mast,0,1.527,0,.048,.1,3.16,C.iron)
      const flag=spin(group(mast,0,2.839,0),'sweep',.81,.112)
      for(let j=0;j<6;j++)rod(flag,[j*.183,-j*.034,0],[(j+1)*.183,-(j+1)*.034,0],.207-j*.016,j%2?C.white:C.red,10,.191-j*.016)
    }
    ring(g,0,.038,.336,2.18,.037,gold,'y',44)
    ring(g,0,.038,.336,2.374,.013,C.cream,'y',44)
  }
}
function reef(g, inside) {
  if(inside) {
    walls(g,2)
    for(let side of [-1,1]){
      consoleUnit(g,side*1.247,0,-3.012,.848,true)
      for(let j=0;j<6;j++) {
        const x=side*4.651
        box(g,x,.032,j-2.52,.173,.046,.64,j%2?ice:gold)
      }
    }
    return
  }
  for (let side of [-1,1]){
    fenceRail(g,4.14*side,-2.52,2.8,2)
    for(let j=0;j<7;j++) {
      const x=side*(4.67+.217*Math.sin(j*3)),z=j-3.38
      stone(g,x,-.276,z,.745,.498,.762,0x285262)
      if(j%2)coral(g,x,.05,z,1.22,j===3?hot:0x28b697)
      else grass(g,x,.025,z,1.44)
    }
  }
  for (let i=0;i<10;i++){
    const x=i-4.57
    stone(g,x,.148,-3.586,.958,.673,.823,0x285264)
    for(let j=0;j<4;j++){
      const stem=group(g,x+j*.193-.288,.477,-3.36,1.4*j)
      const h=.7+Math.sin(x*.56+j*3.84)*.42
      stone(stem,.098,h,-.097,.123,h,.049,pick([0x1a977e,0x72d284,0x1a9397,0x8bc864])).rotation.z=.24
    }
    if(i%2===1)fish(g,x-.637,1.848+Math.sin(i)*.41,-3.46,.74,i===7?C.red:C.gold)
  }
}
function turtle(g, freed) {
  const t=spin(group(g,0,.55,0,freed?-.14:.455),freed?'swim':'float',1.3,.079)
  ball(t,0,-.084,0,.512,.184,.712,0xf9c88a)
  ball(t,0,.028,0,.532,.269,.738,0x227669)
  for(let j=0;j<6;j++){
    const a=group(t,0,.187,0,TAU*j/6)
    cyl(a,0,0,.316,.181,.18,.067,0x77ab4b,6).rotation.x=.244
  }
  cyl(t,0,.271,0,.2,.21,.063,0xa6ca53,6)
  ball(t,0,-.006,.756,.214,.181,.266,0x88c86f)
  for(let i of [-1,1]){
    ball(t,i*.142,.061,.914,.047,.057,.048,C.ink)
    const wing=spin(group(t,i*.368,-.041,.313),'flap',2.35,.324)
    ball(wing,.24*i,0,-.055,.424,.073,.173,0x6db184).rotation.y=.478*i
    ball(t,i*.38,-.045,-.51,.247,.063,.142,0x6dae74).rotation.y=.696*i
  }
  return t
}
function waterGate(g, freed) {
  box(g,0,.075,0,2.09,.14,2.42,0x1f799e)
  for(let d of [-1,1]){
    box(g,d*.997,.139,0,.123,.24,2.56,C.blu)
    box(g,d*.997,.271,0,.089,.036,2.56,ice)
    cyl(g,d*.926,.487,1.18,.074,.109,.92,C.iron)
    ball(g,d*.926,.958,1.18,.093,.094,.093,freed?ice:hot)
  }
  box(g,0,.109,-1.25,2.035,.248,.118,C.blu)
  if(freed){
    box(g,0,-.014,3.245,1.87,.069,3.994,0x14678a)
    for(let i=0;i<13;i++){
      box(g,Math.cos(i*2.81)*.69,.03,1.347+.298*i,.246,.009,.046,0x54deec)
    }
  }
  if(!freed)for(let j=0;j<2;j++)box(g,0,.277+j*.393,1.221,1.91,.092,.095,C.gold)
  turtle(g,freed)
}
function balloon(g,inflated,ready) {
  const lines=group(g,0,0,0)
  const orb=spin(group(lines,0,inflated?2.364:1.074,0),'bob',1.3,.047)
  if(!inflated)orb.scale.set(.916,.287,.845)
  ball(orb,0,0,0,.937,1.019,.937,0xf2842f)
  for(let j=0;j<10;j++){
    const panel=group(orb,0,0,0,j*TAU/10)
    ball(panel,0,0,.493,.294,1.015,.473,j%2?0xf78337:C.cream)
    if(j%2)rod(lines,[Math.sin(j*TAU/10)*.558,inflated?1.721:.94,Math.cos(j*TAU/10)*.558],[0,.385,0],.012,C.cream,5)
  }
  ring(orb,0,0,0,.951,.025,C.red,'y',32)
  crate(g,0,.035,0,.724,0,true)
  if(ready){
    box(g,0,.42,.296,.388,.268,.061,C.iron)
    box(g,0,.419,.333,.316,.182,.025,ice)
    shine(g,0,.48,.45,.852,0x3bc9ff)
  }
  return lines
}
function shell(g, route, completed) {
  if(route===0){
    for(const sign of [-1,1])rod(g,[sign*.948,0,0],[sign*.948,2.18,0],.061,C.bark)
    rod(g,[-1.14,2.141,0],[1.14,2.141,0],.083,C.red)
    for(const x of [-.658,0,.658])hangingLamp(g,x,1.794,0,.821,completed||x!==0)
    table(g,0,.051,1.46,.795,.789)
    if(completed)hangingLamp(g,0,1.134,.09,.611,true)
    else chart(g,-.007,.86,.059,.95)
  }else if(route===1){
    consoleUnit(g,0,0,0,1.016,completed,false)
    dial(g,0,1.484,0,.523,completed)
  }else{
    waterGate(g,completed)
  }
}
function boat(g,lit,complete){
  const hull=group(g,0,.024,0,PI/2+.19)
  if(complete)spin(hull,'sail',1,.05)
  for(let [y,rt,rb,h,c] of [[.172,.641,.39,.341,C.wood],[.35,.665,.652,.081,C.gold],[.394,.596,.567,.053,C.wood2]]){
    const m=cyl(hull,0,y,0,rt,rb,h,c,10)
    m.scale.z*=2.1
  }
  box(hull,0,.706,-.295,.826,.586,1.053,C.jade)
  for(let d of [-1,1])for(let j=0;j<2;j++)box(hull,d*.419,.733,j*.471-.544,.042,.281,.331,lit?fire:C.ink)
  box(hull,0,1.031,-.295,1.062,.102,1.197,C.red)
  cyl(hull,0,1.128,.716,.032,.046,1.567,C.wood)
  box(hull,0,1.769,.534,.038,.237,.368,C.red)
  if(lit)hangingLamp(hull,.013,1.176,.89,.687)
}
function workbench(g,id,idx,done){
  const science=['hydro','kelp','weather'].includes(id)
  if(id==='paper' && idx===2){
    table(g,0,0)
    hangingLamp(g,0,1.38,0,1.062,done)
    return 1.95
  }
  if(id==='chime' && idx===0){
    table(g,0,0)
    dial(g,0,1.549,-.116,.523,done)
    for(let i of [-1,1]){
      cyl(g,i*.391,1.165,.316,.103,.109,.43,C.iron)
      cyl(g,i*.391,1.366,.316,.107,.104,.094,C.gold)
    }
    return 2.126
  }
  if(id==='loom' && idx===0){
    crate(g,0,.042,0,1.34)
    for(let i=-1;i<2;i++){
      const spool=group(g,.311*i,1.347,.006,i*.21)
      spool.rotation.z=-.146*i
      cyl(spool,0,0,0,.174,.174,1.072,[C.red,C.cream,C.jade][i+1])
      cyl(spool,0,.544,0,.076,.076,.022,C.bark)
    }
    return 1.97
  }
  if(idx===2 && science){
    consoleUnit(g,0,0,0,.978,done)
    return 2.117
  }
  table(g,0,0,1.613,.925,.837,science)
  const desk=group(g,0,.891,0)
  if(id==='paper' && idx===0){
    for(let j=0;j<11;j++)box(desk,0,.031+j*.055,0,.771,.053,.585,j%3===0?C.jade:C.cream,.12*Math.cos(j))
    return 1.581
  }
  if(id==='paper' || id==='loom' && idx===1) {
    for(let j of [-1,1]){
      cyl(desk,j*.341,.189,0,.229,.229,.361,id==='paper'?C.cream:C.red)
      cyl(desk,j*.341,.376,0,.135,.135,.028,C.bark)
    }
    if(id==='loom')rod(desk,[-.52,.155,.201],[.494,.772,.298],.021,ice)
    return 1.433
  }
  if(id==='chime' && idx===1){
    for(let sign of [-1,1]){
      ring(desk,sign*.137,.071,.24,.12,.034,C.red,'y')
      rod(desk,[sign*.104,.077,.168],[-sign*.26,.08,-.449],.061,C.slate,5,.006)
    }
    return 1.339
  }
  if(id==='chime' || id==='loom'){
    if(done||id==='loom')crate(desk,0,0,0,.856,0,true)
    else chart(desk,0,.019,.04)
    if(done)box(desk,0,.318,.368,.194,.226,.111,gold)
    return 1.72
  }
  if(id==='kelp'){
    if(idx===0)vase(desk,0,0,0,.882)
    else{
      for(let i=-2;i<=2;i++){
        box(desk,i*.246,.063,0,.029,.031,.849,C.gold)
        box(desk,0,.061,i*.207,1.002,.023,.029,C.gold)
      }
      grass(desk,0,.04,0,.841)
    }
    return idx===0?2.107:1.42
  }
  if(id==='weather' && !idx){
    for(let k of [-1,1])ring(desk,k*.214,.298,0,.186,.062,k<0?C.red:C.gold).scale.y*=1.466
  }else if(id==='hydro' && !idx){
    cyl(desk,0,.211,0,.259,.291,.422,C.gold)
    rod(desk,[0,.428,0],[0,1.102,0],.039,C.ink)
    ball(desk,0,1.103,0,.081,.084,.081,ice)
    for(let j of [-1,1])ring(desk,0,.724,0,.251,.021,ice,'y').position.y+=.102*j
  }else{
    dial(desk,0,.426,0,.42,done)
    for(let d of [-1,1])cyl(desk,d*.557,.196,.137,.084,.087,.379,ice)
  }
  return 1.95
}
function furnish(g,route,p) {
  const id=p.id
  if(id==='quay') {
    floorSurface(g,0,8.361,7.626)
    river(g)
  }else if (route===0){
    floorSurface(g,0)
    shop(g,id==='chime')
  }else if(id==='loom'){
    floorSurface(g,1)
    walls(g,1,1)
    rug(g,0,.522,3.68,4.96,0x295677,true)
    for (let j=0;j<6;j++) {
      const c=[C.jade,C.red,C.cream][j%3]
      box(g,2.68+j*.383,1.88,-3.436,.371,1.5,.151,c)
      box(g,2.68+j*.383,1.36,-3.342,.377,.082,.029,C.oak)
    }
    vase(g,-4.089,0,2.857,.889,true)
    barrel(g,4.48,.013,-2.71)
  }else if (route===1) {
    floorSurface(g,1)
    mountain(g,id==='weather')
  }else {
    floorSurface(g,2)
    reef(g,id==='hydro')
    if(id==='sanctuary'){
      lab(g,.174,.166,-3.379,.829)
      for(let j of [-1,1])fish(g,j*1.93,2.27,-2.725,.834,C.red)
    }
  }
}
export function makeDistrict(p, route, state={}) {
  const root=group(null,0,0,0,0,p.english)
  const spots=[]
  seedDistrict(p.id)
  furnish(root,route,p)
  const index=state.index ?? (['quay','summit','sanctuary'].includes(p.id)?0:1)
  const hub=index===0
  const tasks=state.tasks||[]
  const complete=state.complete||false
  const add=(i,x,z,angle,h,draw,done)=>{
    const node=group(root,x,.062,z,angle,'Station '+i)
    node.userData.spot=i
    const level=draw(node)
    spots.push({i,x,z,h:(typeof level==='number'?level:h)+.172,node,done})
  }
  add(0,-2.68,-1.396,.016,2.04,g=>guide(g,route,index),state.met)
  add(4,-2.635,1.865,.269,1.23,g=>{
    table(g,0,0,1.326,.828,.721,route===2)
    book(g,-.19,.777,.073,1.413,route===1?C.red:C.jade,.167)
    chart(g,.256,.757,-.063,.58)
    cyl(g,.483,1.049,-.26,.079,.094,.563,route===2?ice:fire)
    shine(g,.483,1.347,-.26,.968,route===2?0x5cdcff:0xff9842)
  },state.read)
  if(hub){
    add(1,.029,route===0?-1.285:-1.129,-.19,route===1&&tasks[0]?3.469:1.692,g=>{
      if(route===0)boat(g,!!tasks[1],complete)
      if(route===1){balloon(g,!!tasks[0],!!tasks[1]);if(complete)spin(g,'rise',1,.13)}
      if(route===2)consoleUnit(g,0,0,0,.912,!!tasks[0])
    },tasks[0])
    add(3,2.798,1.298,-.429,route===2?1.36:2.19,g=>shell(g,route,(route!==2&&tasks[1])||complete),complete)
    if(route===0) {
      canopy(group(root,2.916,0,1.199,-.429),2.194,C.red)
      crate(root,3.673,0,2.428,.615)
      barrel(root,1.789,0,1.67,.684)
    }
    if(route===1) {
      for(let sign of [-1,1]) {
        const c=group(root,2.929+sign*.269,0,-1.675,-.08)
        cyl(c,0,.68,0,.218,.235,1.357,sign===1?C.red:C.blu)
        cyl(c,0,1.372,0,.105,.214,.121,gold)
        dial(c,0,1.591,.022,.162)
      }
    }
    if(route===2)for(let i=0;i<3;i++)coral(root,3.08-i*.424,0,-2.282,.994, i===2?C.gold:C.red)
  }else{
    add(1,2.645,-1.72,-.237,1.54,g=>workbench(g,p.id,0,tasks[0]),tasks[0])
    add(2,.004,-.123,.042,1.64,g=>workbench(g,p.id,1,tasks[1]),tasks[1])
    add(3,2.773,1.859,-.365,1.93,g=>workbench(g,p.id,2,tasks[2]),tasks[2])
  }
  return {root,spots,spawn:[.124,2.381]}
}
