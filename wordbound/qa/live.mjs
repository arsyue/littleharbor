import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {voyages} from '../site/voyages.js'
import {routes} from '../site/quests.js'
const root='https://arsyue.github.io/littleharbor/',url=root+'wordbound/'
const expected=process.env.GITHUB_SHA,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const query='?verify='+Date.now()
async function read(uri,format='arrayBuffer'){
 const res=await fetch(uri,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error(uri+' '+res.status)
 return res[format]()
}
for(let i=0;i<18;i++){
 try{
 const release=await read(url+'release.json?verify='+Date.now(),'json')
 assert.equal(release.source,expected,'latest deployment is not visible yet')
 assert.equal(release.frames,routes.reduce((v,r)=>v+r.chapters.length,3)+9)
 assert.equal(release.voices,387);assert.equal(release.words,96);assert.equal(release.places,9)
 const original=await read(root+query,'text')
 assert(!original.includes('wordbound.adventure'))
 assert(original.includes('app.mjs'))
 const aquarium=await read(root+'aquarium/aquarium.mjs'+query)
 assert(aquarium.byteLength>3000)
 const index=await read(url+query,'text')
 assert(index.includes('Wordbound')&&index.includes('app.js'))
 console.log('ORIGINAL OK, PUBLIC RELEASE',release)
 break
 }catch(e){console.log('Waiting for GitHub Pages',String(e).slice(0,160));if(i===17)throw e;await wait(9000)}
}
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,locale:'zh-CN',deviceScaleFactor:2})
 const p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(22000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const at=action=>p.locator('button:not([inert] *)[data-act="'+action+'"]').first()
 for(const [ri,r] of routes.entries()){
 const target=url+'?route='+r.id
 await p.goto(target,{waitUntil:'domcontentloaded'})
 await p.locator('#stage.art-loaded').waitFor()
 assert.equal(await p.locator('body').getAttribute('data-route'),String(ri))
 const info=await p.evaluate(()=>({w:innerWidth,h:innerHeight,gl:!!document.querySelector('#stage canvas').getContext('webgl2'),cover:document.querySelector('#heroArt').naturalWidth}))
 assert(info.cover===1280&&info.w===844&&info.h===390)
 if(ri===0)await p.screenshot({path:'mobile-home.jpg',type:'jpeg',quality:92})
 await at('start').tap();await at('begin').tap();await p.locator('#veil').waitFor({state:'hidden'})
 await at('radio').tap();await p.locator('body.speaking').waitFor();await at('transcript').tap()
 assert((await p.locator('#script').textContent()).length>60)
 await at('close').tap()
 await p.locator('#pins [data-i="0"]').tap();await p.locator('#spelling').waitFor()
 for(let k of r.chapters[0].steps[0].word)await p.locator('[data-ch="'+k+'"]').tap()
 await at('submit').tap()
 await p.locator('#panel .vocab').waitFor()
 assert.equal((await p.locator('#panel .vocab').textContent()),r.chapters[0].steps[0].word)
 await at('close').tap()
 if(ri===0)await p.screenshot({path:'mobile-room.jpg',type:'jpeg',quality:92})
 const voyage=target+'&mode=voyage'
 await p.goto(voyage,{waitUntil:'domcontentloaded'})
 const intro=p.locator('#panel .entry h2')
 await intro.waitFor();assert.equal(await intro.textContent(),voyages[ri].title)
 await at('close').tap()
 await p.locator('#pins [data-i="0"]').tap();await at('trip-answer').waitFor()
 assert.equal(await p.locator('#panel .lang').textContent(),voyages[ri].places[0].person.line)
 await at('trip-hear').tap();await p.locator('body.speaking').waitFor()
 await p.locator('#panel [data-act="trip-answer"][data-i="'+ri+'"]').tap()
 await at('trip-repeat').waitFor();await at('close').tap()
 await p.locator('#foot .port[data-i="2"]').tap()
 await p.locator('#pins [data-i="2"]').waitFor()
 assert.equal(await p.locator('#brand strong').textContent(),voyages[ri].places[2].title)
 await p.reload();await p.locator('#pins [data-i="2"]').waitFor()
 assert.equal(await p.locator('#brand strong').textContent(),voyages[ri].places[2].title)
 await p.screenshot({path:'mobile-'+voyages[ri].id+'.jpg',type:'jpeg',quality:90})
 console.log('EXPEDITION PASS',voyage,'voice, NPC reply, travel, continue')
 console.log('PUBLIC PLAY PASS',target,info,'touch, radio, first word, local save')
 }
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('LIVE PASS',url)
}finally{await browser.close()}
