import {allItems} from './voyages.js'

// A profile owns one save per expedition, separate from its linear chapter saves.
export function emptyTrip(){
 return {started:false,at:0,met:[false,false,false],read:[false,false,false],given:[false,false,false],uses:{},hints:{},errors:{},recalled:{},wrongTurns:0,cleared:false}
}
export const replyTo=(route,at)=>[[0,1,2],[1,0,2],[2,0,1]][route][at]
export const found=(q,v,at,i)=>!!q.uses[v.places[at].items[i].word]
export const crafted=(q,v,at)=>found(q,v,at,2)
export const ready=(q,v)=>crafted(q,v,1)&&crafted(q,v,2)&&found(q,v,0,0)
export const known=(q,v)=>allItems(v).filter(w=>q.uses[w.word])
export function recordReply(q,route,answer){
 if(answer!==replyTo(route,q.at)){q.wrongTurns++;return false}
 q.met[q.at]=true
 return true
}
// Field notes can be collected before speaking. Each tool has a single destination.
export function canLearn(q,v,at,i){
 if(!q.met[at]||!q.read[at])return false
 if(!at&&i===1)return ready(q,v)
 if(at&&i===2)return q.given[at]&&found(q,v,at,0)&&found(q,v,at,1)
 return !!v.places[at]?.items[i]
}
export function handOver(q,v,word){
 const at=q.at
 if(!at||q.given[at]||!q.met[at]||!q.read[at]||!found(q,v,at,0)||!found(q,v,at,1))return false
 if(!q.uses[word]||word!==v.places[3-at].items[0].word){q.wrongTurns++;return false}
 q.given[at]=true
 return true
}
export function decide(q,v,choices){
 if(q.at!==0||!ready(q,v)||!found(q,v,0,1))return false
 if(choices.length!==v.finale.order.length||!v.finale.order.every((value,i)=>value===choices[i])){q.wrongTurns++;return false}
 q.cleared=true
 return true
}
export function recoverTrip(src,v){
 const q=emptyTrip()
 if(!src||typeof src!=='object')return q
 q.started=src.started===true
 if(!q.started)return q
 if([0,1,2].includes(src.at))q.at=src.at
 const count=n=>Math.min(9999,Math.max(0,Math.trunc(Number(n)||0)))
 q.wrongTurns=count(src.wrongTurns)
 for(let i=0;i<3;i++){
   q.read[i]=src.read?.[i]===true
   q.met[i]=src.met?.[i]===true
 }
 function recover(at,i){
   const x=v.places[at].items[i],k=x.word
   q.hints[k]=Math.min(3,count(src.hints?.[k]))
   q.errors[k]=count(src.errors?.[k])
   if(canLearn(q,v,at,i)&&[k,...x.accept].includes(src.uses?.[k])){
     q.uses[k]=src.uses[k]
     if(src.recalled?.[k]===true)q.recalled[k]=true
   }
 }
 recover(0,0)
 for(const at of [1,2]){recover(at,0);recover(at,1)}
 for(const at of [1,2]){
   q.given[at]=src.given?.[at]===true&&found(q,v,at,0)&&found(q,v,at,1)&&found(q,v,3-at,0)
   recover(at,2)
 }
 recover(0,1)
 q.cleared=!!src.cleared&&found(q,v,0,1)
 return q
}
export function tripView(q,v){
 const index=q.at
 return {index,met:q.met[index],read:q.read[index],tasks:v.places[index].items.map(x=>!!q.uses[x.word]),complete:index===0&&q.cleared}
}
export function tripGoal(q,v,i=q.at){
 const p=v.places[i]
 if(!q.met[i])return '和 '+p.person.name+' 对话'
 if(!q.read[i])return '阅读桌上的手记'
 if(!found(q,v,i,0))return '调查'+p.items[0].label
 if(i){
   if(!found(q,v,i,1))return '调查'+p.items[1].label
   if(!q.given[i]&&!found(q,v,3-i,0))return '去'+v.places[3-i].title+'找材料'
   if(!q.given[i])return '在'+p.items[2].label+'交付材料'
   if(!crafted(q,v,i))return '操作'+p.items[2].label
   return '已取得'+v.products[i-1]
 }
 if(!ready(q,v))return '从两地带回成品'
 if(!found(q,v,i,1))return '组装 · '+p.items[1].label
 return q.cleared?'重看结局':'根据三份手记推理'
}
