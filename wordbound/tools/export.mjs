/* Generate the same visible geometry for the offline art pipeline. */
import * as T from '../site/vendor/three.module.js'
import {makeHero,makeRoom,makePlayer} from '../site/world.js'
import {makeDistrict} from '../site/places.js'
import {voyages,linesFor} from '../site/voyages.js'
import {routes} from '../site/quests.js'
import {SPECIAL} from '../site/state.js'
import {companions,trails} from '../site/trail.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import path from 'node:path'
let out=path.resolve(process.argv[2]||'build/geometry')
mkdirSync(out,{recursive:true})
const close=n=>Math.round(n*1000000)/1000000
function exportScene(root,id,route,cover,english){
 const geos=[],models=[],lamps=[],seen=new Map(),layers=[]
 function geometry(g){
 if(seen.has(g))return seen.get(g)
 const i=geos.length;seen.set(g,i)
 const p=g.attributes.position
 geos.push({vertices:Array.from(p.array,close),indices:g.index?Array.from(g.index.array):Array.from({length:p.count},(_,k)=>k)})
 return i
 }
 root.updateMatrixWorld(true)
 let count=0
 function walk(o,name='Scenery'){
 if(o!==root&&o.name)name=o.name
 if(o.userData.effect){
 let e=o.userData.effect;const pos=o.getWorldPosition(new T.Vector3())
 lamps.push({...e,at:pos.toArray().map(close),dir:new T.Vector3(0,0,1).transformDirection(o.matrixWorld).toArray().map(close)})
 }
 if(o.isMesh){
 let m=o.material
 models.push([name,geometry(o.geometry),m.color.toArray().map(close),m.emissiveIntensity||0,m.metalness||0,o.matrixWorld.elements.map(close)])
 count+=1
 }
 o.children.forEach(child=>walk(child,name))
 }
 walk(root)
 const data={id,route,cover,english,geos,models,lamps}
 writeFileSync(path.join(out,id+'.json.gz'),gzipSync(JSON.stringify(data)))
 console.log(id,'meshes',count,'unique geometries',geos.length,'lamps',lamps.length)
}
const lines={}
routes.forEach((r,i)=>{
 exportScene(makeHero(i),'cover'+i,i,true,r.en)
 r.chapters.forEach(c=>{
 const {root,spawn}=makeRoom(c,i,{mask:0,applied:0})
 const {g}=makePlayer(i);g.position.set(spawn[0],.062,spawn[1]);g.rotation.y=.425;root.add(g)
 exportScene(root,c.id,i,false,c.english)
 function speak(code,txt){
 let clean=txt.replaceAll('___',', blank, ').replaceAll('—',', ').replaceAll('6:00','six o’clock').replaceAll('6:15','six fifteen').replaceAll('6:20','six twenty').replace('3,200','three thousand two hundred').replace('03, 09, 15 and 21','three, nine, fifteen and twenty-one').replace('01, 07, 13 and 19','one, seven, thirteen and nineteen').replace('02, 08, 10 and 23','two, eight, ten and twenty-three')
 lines[c.id+'-'+code]=[i,clean]
 }
 speak('radio',c.voice);speak('note',c.diary)
 speak('order',SPECIAL[c.id][0]);speak('gate',c.lock.tip)
 if(c===r.chapters.at(-1))speak('ending',companions[i].en)
 trails[c.id].forEach(([text],j)=>speak('trail'+j,text))
 ;[...c.steps,c.bonus].forEach((a,j)=>{speak('q'+j,a.prompt);speak('use'+j,a.word+'. '+a.usage)})
 })
})
voyages.forEach((voyage, i) => {
 voyage.places.forEach((place, index) => {
   const {root,spawn}=makeDistrict(place,i,{index})
   const {g}=makePlayer(i)
   g.position.set(spawn[0],.062,spawn[1]);g.rotation.y=.42;root.add(g)
   exportScene(root,place.id,i,false,place.english)
 })
 for (const [key, text] of Object.entries(linesFor(voyage))) lines[key]=[i,text]
})
writeFileSync(path.resolve(out,'..','lines.json'),JSON.stringify(lines,null,1))
