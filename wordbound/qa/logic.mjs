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
