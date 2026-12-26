import assert from 'node:assert/strict'
import {trails,makeTrail} from '../site/trail.js'
import {buddy} from '../site/buddy.js'
import * as state from '../site/state.js'
import {routes} from '../site/quests.js'
import {gridFor} from '../site/path.js'
import {makeHero,makeRoom,makePlayer} from '../site/world.js'
const counts={worlds:0,items:0,entries:0,paths:0,answers:0,locks:0}
let game=state.newGame()
for(const [i,r] of routes.entries()){
 game.route=i
 const hero=makeHero(i);assert(hero.children.length)
 assert(makePlayer(i).g.children.length)
 for(let rank of [1,3,6]){
 const a=makePlayer(i),pet=buddy(a,i,rank);pet.update(2.6,false);a.g.updateMatrixWorld()
 a.g.traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite)))
 }
 for(let [j,c] of r.chapters.entries()){
 counts.worlds++
 assert(trails[c.id].length===4&&trails[c.id].every(([a,b])=>a.includes('___')&&b.length))
 assert(new Set(makeTrail(c).asked).size===4)
 let p=game.paths[i].levels[c.id]
 assert(state.unlocked(game,i,j))
 if(j<r.chapters.length-1)assert(!state.unlocked(game,i,j+1))
 for(let s of [...c.steps,c.bonus]){
 counts.items++
 assert(s.word&&s.prompt&&s.clue&&s.usage&&s.gloss)
 assert(!s.prompt.toLowerCase().split(/[^a-z]+/).includes(s.word),c.id+' gives away '+s.word)
 }
 assert(!state.openLock(p,c,c.lock.order))
 assert(!state.solve(p,c,2,c.steps[2].word).ok)
 assert(!state.applyObject(p,c,0))
 for(let done of [0,7]){
 const room=makeRoom(c,i,{...p,mask:done})
 assert(room.spots.length===5)
 const grid=gridFor(c.id,room.spots,{...p,mask:done})
 assert(grid.allowed(...room.spawn),c.id+' spawn')
 for(let s of room.spots){
 if(c.id==='creek'&&!done&&s.i>=3)continue
 let end=grid.path(room.spawn,[s.x,s.z])
 let target=end.at(-1)??room.spawn;let d=Math.hypot(s.x-target[0],s.z-target[1])
 assert(d<(c.id==='dock'||c.id==='creek'?3.25:1.8),c.id+' '+s.i+' out of reach '+target+' / '+d)
 assert(end.every(q=>grid.allowed(...q)))
 counts.paths++
 }
 room.root.updateMatrixWorld(true)
 room.root.traverse(n=>{if(n.isMesh){assert(n.matrixWorld.elements.every(Number.isFinite));counts.entries++}})
 }
 for(let a of [1,0,2,4]){
 let s=a===4?c.bonus:c.steps[a]
 if(a===2){
 let pair=state.SPECIAL[c.id][2]
 assert(!state.applyObject(p,c,pair[1]));for(const step of pair)assert(state.applyObject(p,c,step))
 }
 assert(!state.solve(p,c,a,'wronganswer').ok)
 assert(state.solve(p,c,a,'  '+s.word.toUpperCase()+' ').ok)
 for(const other of s.accept){assert(state.solve({...p,uses:{}},c,a,other).ok);counts.answers++}
 }
 assert(p.secret&&p.mask===7);p.trail=true
 assert(!state.openLock(p,c,c.lock.order))
 p.radio=p.note=true
 assert(!state.openLock(p,c,['?']))
 assert(c.lock.order.every(k=>c.lock.choices.includes(k)))
 assert(state.openLock(p,c,c.lock.order));counts.locks++
 game=state.restore(JSON.stringify(game))
 assert(game.paths[i].levels[c.id].cleared)
 }
 const report=state.total(game,i)
 assert(report.earned===r.chapters.length*4&&report.finished&&report.bonds===r.chapters.length)
}
for(const [key,wrong] of [['temperature','heat'],['moisture','humidity'],['accurate','precise'],['interference','noise'],['infer','imply'],['distinguish','tell']]){
 const c=routes.flatMap(r=>r.chapters).find(x=>[...x.steps,x.bonus].some(y=>y.word===key))
 const n=[...c.steps,c.bonus].findIndex(x=>x.word===key),p=state.newChapter()
 p.applied=3
 const test=state.solve(p,c,n===3?4:n,wrong)
 assert(!test.ok&&test.msg.includes(wrong))
}
console.log('PASS',counts)

import {voyages,allItems,linesFor} from '../site/voyages.js'
import {makeDistrict} from '../site/places.js'
import {emptyTrip,recoverTrip,tripView,replyTo,found,recordReply,canLearn,handOver,decide} from '../site/travel.js'
const baseGame=state.newGame()
delete baseGame.trips
baseGame.paths[0].levels.post.visits=3
baseGame.paths[0].levels.post.mask=1
const upgraded=state.restore(JSON.stringify(baseGame))
assert.equal(upgraded.paths[0].levels.post.visits,3)
assert.equal(upgraded.paths[0].levels.post.mask,1)
assert.deepEqual(upgraded.trips,voyages.map(emptyTrip))
let paths=0,checks=0,gates=0
for(const [ri,v] of voyages.entries()){
 assert.equal(allItems(v).length,8)
 assert.equal(Object.keys(linesFor(v)).length,32)
 for(const [index,p] of v.places.entries()){
   for(const complete of [false,true]){
     const phase={index,complete,tasks:p.items.map(()=>complete),met:complete,read:complete}
     const {root,spots,spawn}=makeDistrict(p,ri,phase)
     root.updateMatrixWorld(true)
     root.traverse(n=>{if(n.isMesh)assert(n.matrixWorld.elements.every(Number.isFinite),p.id+' invalid transform')})
     const grid=gridFor(p.id,spots,phase)
     assert(grid.allowed(...spawn))
     for(const s of spots){
       let steps=grid.path(spawn,[s.x,s.z+.935])
       let pos=steps.at(-1)||spawn
       assert(steps.every(q=>grid.allowed(...q)))
       assert(Math.hypot(s.x-pos[0],s.z-pos[1])<1.78,p.id+' unreachable '+s.i)
       paths++
     }
   }
 }
 for(const first of [1,2])for(const hubFirst of [true,false]){
   let q=emptyTrip();q.started=true
   const persist=()=>{
     const restored=recoverTrip(JSON.parse(JSON.stringify(q)),v)
     for(const k of ['at','uses','met','read','given','cleared','wrongTurns'])assert.deepEqual(restored[k],q[k])
     q=restored;checks++
   }
   const meet=at=>{
     q.at=at
     assert(!canLearn(q,v,at,0))
     assert(!recordReply(q,ri,(replyTo(ri,at)+1)%3))
     assert(recordReply(q,ri,replyTo(ri,at)))
     q.read[at]=true
     persist()
   }
   const puzzle=j=>{
     const p=v.places[q.at],w=p.items[j]
     assert(canLearn(q,v,q.at,j))
     const solved=state.solve({uses:q.uses,hints:q.hints,errors:q.errors,applied:3,mask:0},{steps:p.items},j,w.word)
     assert(solved.ok);persist()
     assert(found(q,v,q.at,j))
   }
   const hub=()=>{meet(0);puzzle(0)}
   if(hubFirst){hub();assert(!canLearn(q,v,0,1))}
   for(const i of [first,3-first]){meet(i);puzzle(1);puzzle(0);assert(!canLearn(q,v,i,2))}
   for(const i of [3-first,first]){
     q.at=i
     assert(!handOver(q,v,v.places[i].items[0].word))
     assert(handOver(q,v,v.places[3-i].items[0].word))
     persist()
     assert(!handOver(q,v,v.places[3-i].items[0].word))
     puzzle(2)
   }
   if(!hubFirst)hub()
   q.at=0;puzzle(1)
   let accepted=0
   for(const i of v.finale.options.keys())for(const j of v.finale.options.keys()){
     if(decide({...q},v,[i,j]))accepted++
     gates++
   }
   assert.equal(accepted,1)
   assert(decide(q,v,v.finale.order))
   persist()
   assert(tripView(q,v).complete&&Object.keys(q.uses).length===8)
 }
}
console.log('JOURNEY LOGIC PASS',{paths,checks,gates})
