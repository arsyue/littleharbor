import {webkit,chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {routes} from '../site/quests.js'
import {keyName,SPECIAL} from '../site/state.js'
const url='https://arsyue.github.io/littleharbor/wordbound/'
const delay=n=>new Promise(r=>setTimeout(r,n))
fs.mkdirSync('classroom',{recursive:true})
let live=false
for(let i=0;i<60&&!live;i++){
 try{
 const d=await (await fetch(url+'release.json?firstvisit='+Date.now(),{signal:AbortSignal.timeout(13000)})).json()
 assert.equal(d.voices,291);assert.equal(d.chapters,18)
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
