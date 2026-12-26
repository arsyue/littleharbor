import {webkit,chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {voyages} from '../site/voyages.js'
import {routes} from '../site/quests.js'
import {keyName,SPECIAL,restore} from '../site/state.js'
const url='https://arsyue.github.io/littleharbor/wordbound/'
const delay=n=>new Promise(r=>setTimeout(r,n))
fs.mkdirSync('classroom',{recursive:true})
let live=false
for(let i=0;i<60&&!live;i++){
 try{
 const d=await (await fetch(url+'release.json?firstvisit='+Date.now(),{signal:AbortSignal.timeout(13000)})).json()
 assert.equal(d.voices,387);assert.equal(d.places,9);assert.equal(d.chapters,18)
 console.log('PUBLIC BUILD',d);live=true
 }catch(e){if(i%4===0) console.log('Waiting for new public deployment',e.message.slice(0,90));await delay(12000)}
}
assert(live)
async function play(engine,ri,width,height){
 const r=routes[ri],c=r.chapters[0],out='classroom/'+r.id+'-'
 const browser=await engine.launch({headless:true,...(engine===chromium?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})})
 let p
 try{
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,locale:'zh-CN',hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
 p=await ctx.newPage()
 const errors=[],clips=[],loads=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',res=>{
 if(res.status()>=400)errors.push(res.status()+' '+res.url())
 if(res.url().includes('/audio/')&&res.ok())clips.push(res.url().split('/').at(-1))
 loads.push(res.url().slice(url.length))
 })
 p.setDefaultTimeout(22000)
 const btn=(a,i)=>p.locator('button:not([inert] *)[data-act="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')).filter({visible:true}).first()
 const tap=(a,i)=>btn(a,i).tap(), snap=n=>p.screenshot({path:out+n+'.jpg',type:'jpeg',quality:88})
 const wait=()=>p.locator('#veil').waitFor({state:'hidden'})
 const readSave=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),keyName)
 const expectText=s=>p.locator('#panel').getByText(s,{exact:false}).first().waitFor()
 const type=async s=>{
 await p.locator('#spelling').waitFor()
 for(let ch of s)await p.locator('[data-ch="'+ch+'"]').tap()
 assert.equal(await p.locator('#spelling').inputValue(),s)
 await tap('submit')
 }
 const visit=async()=>{
 await p.goto(url+'?route='+r.id,{waitUntil:'domcontentloaded',timeout:42000})
 await p.locator('#stage.art-loaded').waitFor()
 assert.equal(await p.locator('body').getAttribute('data-route'),String(ri))
 }
 await visit()
 const cold=await p.evaluate(()=>({width:innerWidth,height:innerHeight,gl:!!document.querySelector('#stage canvas').getContext('webgl2'),transfer:performance.getEntriesByType('resource').reduce((a,b)=>a+(b.transferSize||0),0)}))
 assert(!loads.some(name=>/\.mp3|\.blend|\.zip/.test(name)))
 console.log('Cold visit',r.id,cold,loads.length,'requests')
 await tap('start');await tap('begin-radio');await p.locator('body.speaking').waitFor()
 await tap('slow');await tap('transcript');await expectText(c.voice)
 await tap('other-note');await expectText(c.diary);await tap('listen');await p.locator('body.speaking').waitFor();await tap('close');await wait()
 await tap('spot',1)
 if(ri===1){
 await type('magnifier');await expectText('弯曲玻璃');await tap('clear')
 }
 await type(c.steps[1].accept[0]||c.steps[1].word)
 if(c.steps[1].accept.length)await expectText('也可以')
 await tap('close');await wait()
 await tap('spot',0)
 const wrong=['magnt','directory','rust'][ri],msg=['还差一个字母','书后带页码','铁锈'][ri]
 await type(wrong);await expectText(msg);await snap('contrast');await tap('clear');await type(c.steps[0].word)
 await tap('close');await wait()
 await tap('spot',2);await tap('use',SPECIAL[c.id][2][0]);await tap('close');await wait()
 await p.reload();await p.locator('#stage.art-loaded').waitFor();await tap('start');await wait()
 const mid=(await readSave()).paths[ri].levels[c.id]
 assert.equal(mid.mask,3);assert(mid.applied>0&&mid.applied<3);assert(mid.radio&&mid.note)
 await tap('spot',2);await tap('use',SPECIAL[c.id][2][1])
 await type(ri===2?'equalise':c.steps[2].word)
 await tap('close');await wait()
 await tap('spot',3);await btn('choice',0).waitFor();await snap('lock')
 for(let choice of c.lock.order)await tap('choice',c.lock.choices.indexOf(choice))
 await tap('unlock');await expectText(c.lock.ending);await snap('unlocked')
 await tap('next');await tap('begin');await wait()
 assert.equal((await readSave()).paths[ri].current,1)
 await tap('wordbook');await tap('weak');await p.locator('#spelling').waitFor();await snap('recall')
 await tap('close');await tap('dictate');await p.locator('body.speaking').waitFor()
 await expectText('Listen and spell');await tap('close');await tap('close')
 await tap('home');await tap('profiles');await tap('select-profile',1)
 await tap('route',ri);await tap('start');await btn('begin').waitFor()
 await tap('close');await tap('home');await tap('profiles');await tap('select-profile',0)
 assert.equal((await readSave()).paths[ri].current,1)
 assert.equal((await readSave()).paths[ri].levels[c.id].cleared,true)
 assert(clips.includes(c.id+'-radio.mp3')&&clips.includes(c.id+'-note.mp3'))

 const v=voyages[ri],reply=[[0,1,2],[1,0,2],[2,0,1]][ri]
 const beforeTrip=restore(JSON.stringify(await readSave())).paths
 const special=url+'?route='+r.id+'&mode=voyage'
 await p.goto(special,{waitUntil:'domcontentloaded',timeout:42000})
 await expectText(v.opening);await snap('arrival');await tap('close')
 const tripMove=async i=>{
   await p.locator('#foot button[data-act="trip-go"][data-i="'+i+'"]').tap()
   await p.locator('#pins [data-i="0"]').waitFor()
   assert.equal(await p.locator('#brand strong').textContent(),v.places[i].title)
 }
 const getClue=async i=>{
   const place=v.places[i]
   await tap('spot',0)
   await expectText(place.person.line);await tap('trip-hear');await p.locator('body.speaking').waitFor()
   await tap('trip-answer',reply[i]);await expectText(place.person.reply)
   await tap('close')
   await tap('spot',4);await expectText(place.note);await tap('translate')
   assert(await p.locator('#zh').isVisible())
   await tap('close')
 }
 const spell=async(i,n,ready=false)=>{
   const w=v.places[i].items[n]
   if(!ready)await tap('spot',n===v.places[i].items.length-1?3:n+1)
   await type(w.word);await p.locator('.vocab').waitFor()
   assert.equal(await p.locator('.vocab').textContent(),w.word)
   await tap('close')
 }
 await getClue(0);await spell(0,0)
 for(const i of [2,1]){
   await tripMove(i);await getClue(i);await spell(i,0);await spell(i,1)
 }
 for(const i of [1,2]){
   if(i===2)await tripMove(i)
   await tap('spot',3);await expectText(v.places[i].instruction)
   await p.locator('[data-word="'+v.places[3-i].items[0].word+'"]').tap()
   await p.locator('#spelling').waitFor()
   if(i===1){
     await p.reload();await p.locator('#pins [data-i="2"]').waitFor()
     assert.equal((await readSave()).trips[ri].at,i)
     await tap('spot',3)
   }
   await spell(i,2,true)
 }
 await tripMove(0);await spell(0,1)
 await tap('spot',3);await expectText(v.finale.tip)
 for(const i of v.finale.order)await tap('trip-choice',i)
 await snap('decision');await tap('trip-launch')
 if(cold.gl){await p.waitForTimeout(1120);await snap('departure')}
 await expectText(v.finale.end);await snap('final')
 const complete=await readSave()
 assert(complete.trips[ri].cleared)
 assert.equal(Object.keys(complete.trips[ri].uses).length,8)
 assert.deepEqual(restore(JSON.stringify(complete)).paths,beforeTrip)
 assert(clips.includes(v.places[1].id+'-talk.mp3'))
 await tap('wordbook');await tap('dictate');await p.locator('body.speaking').waitFor()
 await expectText('Listen and spell')
 console.log('PUBLIC EXPEDITION COMPLETE',special,width,height,'all eight words, 3 characters, 3 journals, trades, continue, finale, dictation')
 assert.deepEqual(errors,[])
 console.log('CLASSROOM PASS',r.id,width,height,{clips:[...new Set(clips)],checks:'first chapter with motion, two clues, spelling feedback, lost-session recovery, gate, chapter 2, review, dictation, profile isolation'})
 }catch(e){if(p){console.log('At failure',r.id,(await p.locator('body').innerText().catch(()=>'' )).slice(0,490));await p.screenshot({path:out+'failed.jpg'}).catch(()=>{})}throw e}
 finally{await browser.close()}
}
let failed=false
for(const config of [[webkit,0,810,375],[chromium,2,942,432],[webkit,1,736,360]]){
 try{await play(...config)}catch(e){console.error('CLASSROOM FAIL',config[1],e);failed=true}
}
assert(!failed)
