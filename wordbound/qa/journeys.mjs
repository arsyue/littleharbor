import http from 'node:http'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright'
import {routes} from '../site/quests.js'
import {voyages} from '../site/voyages.js'
import {keyName,restore} from '../site/state.js'
const base=path.resolve('public/wordbound'),dir=path.resolve('wordbound/review')
fs.mkdirSync(dir,{recursive:true})
const server=http.createServer((req,res)=>{
 const file=new URL(req.url,'http://test').pathname
 const name=path.resolve(base,'.'+(file==='/'?'/index.html':file))
 if(!name.startsWith(base+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())return res.writeHead(404).end()
 const size=fs.statSync(name).size,headers={'Content-Type':({js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp',svg:'image/svg+xml',json:'application/json',mp3:'audio/mpeg'})[name.split('.').at(-1)]||'application/octet-stream','Accept-Ranges':'bytes'}
 if(req.headers.range){
 const match=/bytes=(\d+)-(\d*)/.exec(req.headers.range)
 const start=+match[1],end=match[2]?Math.min(+match[2],size-1):size-1
 res.writeHead(206,{...headers,'Content-Length':end-start+1,'Content-Range':'bytes '+start+'-'+end+'/'+size})
 fs.createReadStream(name,{start,end}).pipe(res)
 }else{res.writeHead(200,{...headers,'Content-Length':size});fs.createReadStream(name).pipe(res)}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
let ctx,p,mobile,current
const report={commit:process.env.GITHUB_SHA,success:false,shots:[],events:[],errors:[],routes:[],sizes:[]}
const load=async(w,h,phone=true,q='')=>{
 if(ctx)await ctx.close()
 mobile=phone
 ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,locale:'zh-CN',reducedMotion:phone?'reduce':'no-preference'})
 p=await ctx.newPage()
 p.on('pageerror',e=>{report.errors.push(e.message);console.error('PAGE_ERROR',e.stack||e.message)})
 p.on('console',msg=>{if(msg.type()==='error'){report.errors.push(msg.text().slice(0,200));console.log('ERR',msg.text().slice(0,200))}})
 p.on('response',r=>{if(r.status()>399)report.errors.push(r.status()+' '+r.url())})
 p.setDefaultTimeout(17500)
 await p.goto(url+q)
 await p.locator('#loading').waitFor({state:'hidden'})
 await p.locator('#stage.art-loaded').waitFor()
 const cap=await p.evaluate(()=>({webgl:!!document.querySelector('#stage canvas').getContext('webgl2'),screen:[innerWidth,innerHeight]}))
 console.log('CAP',cap);report.sizes.push(cap)
 if(!q)assert(cap.webgl)
}
async function snap(n){
 current=n
 await p.screenshot({path:path.join(dir,n+'.jpg'),type:'jpeg',quality:90,animations:'disabled',timeout:15000});report.shots.push(n)
}
const btn=(a,i,prefix='')=>p.locator(prefix+'button:not([inert] *)[data-act="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')).filter({visible:true}).first()
async function press(a,i,prefix=''){
 current=a+' '+(i??'')
 const b=btn(a,i,prefix)
 if(mobile)await b.tap();else await b.click()
}
const panel=async text=>{await p.locator('#panel').getByText(text,{exact:false}).first().waitFor()}
const closed=async()=>p.locator('#veil').waitFor({state:'hidden'})
async function start(route=0,intro=false){
 if(route!==0||await p.locator('body').getAttribute('data-route')!=='0')await press('route',route)
 await press('start');await btn('begin').waitFor()
 if(intro)await snap('intro')
 await press('begin');await closed()
}
async function clickSpot(i){await press('spot',i);await p.locator('#veil').waitFor({state:'visible'})}
async function answer(word,byTouch=false){
 let f=p.locator('#spelling')
 await f.waitFor()
 if(byTouch){
 for(let k of word)await p.locator('[data-ch="'+k+'"]').tap()
 }else if(!mobile){await f.fill(word)}
 else {await p.keyboard.type(word)}
 assert((await f.inputValue()).toLowerCase()===word,'keyboard failed: '+word+' received '+await f.inputValue())
 await press('submit')
}
async function bounds(){
 const b=await p.evaluate(()=>{
 const items=[...(document.querySelector('#veil').hidden?document.querySelectorAll('button.route,#caption button,#enter button,#top button,#pins button,#foot button'):document.querySelectorAll('#panel .key,#panel [data-act="submit"]'))]
 return items.filter(el=>el.getClientRects().length).map(el=>{
 const rect=el.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2
 let hit=document.elementFromPoint(x,y)
 return [el.dataset.act,el.dataset.i??el.innerText.slice(0,6),Math.round(x),Math.round(y),hit===el||el.contains(hit),rect.left>=-1&&rect.top>=-2&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1]
 })
 })
 let bad=b.filter(a=>!a[4]||!a[5])
 if(bad.length)console.log('LAYOUT_CHECK',current,JSON.stringify(bad))
 report.events.push({screen:current,issue:bad})
 return bad
}

const slot=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),keyName)
const replies=[[0,1,2],[1,0,2],[2,0,1]]
const checkPos=async tag=>{
 current=tag
 await p.waitForTimeout(175)
 const bad=await bounds()
 if(bad.length)await snap('journey-issue-'+tag)
 assert.deepEqual(bad,[],tag+' controls should be reachable')
}
async function expedition(ri){
 const route=routes[ri],v=voyages[ri],first=ri===1?2:1,second=3-first
 const [width,height]=[[667,375],[844,390],[740,320]][ri]
 await load(width,height)
 await press('route',ri);await p.locator('#stage.art-loaded').waitFor()
 await snap('special-menu-'+ri);await checkPos('menu'+ri)
 await press('audio')
 await start(ri)
 await clickSpot(0);await answer(route.chapters[0].steps[0].word,true);await p.locator('.vocab').waitFor();await press('close');await press('home')
 const origin=restore(JSON.stringify(await slot())).paths
 await press('voyage');await panel(v.opening);await snap('special-'+ri);await press('close')
 await press('map',null,'#tools ');await p.waitForFunction(()=>[...document.querySelectorAll('.trip-cards img')].filter(i=>i.naturalWidth>0).length===3)
 await snap('special-map-'+ri);await press('close')
 async function move(i){
   await press('trip-go',i,'#foot ');await closed()
   assert.equal(await p.locator('#brand strong').textContent(),v.places[i].title)
   assert.equal((await slot()).trips[ri].at,i)
 }
 async function meet(i){
   const place=v.places[i],idx=replies[ri][i]
   await checkPos(place.id+'-enter')
   await snap('visit-'+place.id)
   await clickSpot(0);await btn('trip-answer').waitFor()
   if(i===0){
     await snap('listen-'+ri);await press('translate')
     assert(await p.locator('#zh').isVisible())
     await press('trip-answer',(idx+1)%3)
     await panel(place.person.correction);await press('trip-retry')
   }
   await press('trip-answer',idx);await panel(place.person.reply);await press('close')
   await clickSpot(4);await panel(place.note)
   if(ri===2&&i===0)await snap('journey-reading')
   await press('close')
   await checkPos(place.id+'-met')
 }
 async function spell(at,j,inQuiz=false){
   const w=v.places[at].items[j]
   if(!inQuiz)await clickSpot(j===v.places[at].items.length-1?3:j+1)
   await p.locator('#spelling').waitFor()
   if(at===0&&j===0){
     await answer('zzz',true)
     assert((await p.locator('#feedback').textContent()).length>0)
     await press('clear');await press('hint')
     await checkPos('quiz'+ri);await snap('special-spell-'+ri)
   }
   await answer(w.word,true)
   await p.locator('.vocab').waitFor()
   assert.equal((await p.locator('.vocab').textContent()),w.word)
   await press('close');await closed()
   assert((await slot()).trips[ri].uses[w.word])
   report.words=(report.words||0)+1
 }
 await meet(0);await spell(0,0)
 await clickSpot(3);await panel('背包与手记');await press('close')
 for(const at of [first,second]){
   await move(at);await meet(at)
   for(const j of [1,0])await spell(at,j)
 }
 for(const at of [second,first]){
   if(at===first)await move(at)
   await clickSpot(3);await btn('trip-offer').waitFor()
   await p.locator('[data-word="'+v.places[at].items[0].word+'"]').tap()
   assert((await p.locator('#trade-feedback').textContent()).includes('摇了摇头'))
   await snap('trade-'+v.places[at].id)
   await p.locator('[data-word="'+v.places[3-at].items[0].word+'"]').tap()
   await p.locator('#spelling').waitFor()
   if(at===second){
     await p.reload();await p.locator('#stage.art-loaded').waitFor();await press('voyage')
     assert.equal((await slot()).trips[ri].at,at)
     await clickSpot(3)
   }
   await spell(at,2,true)
 }
 await move(0);await spell(0,1)
 await clickSpot(3);await press('trip-source',2);await panel(v.places[2].note);await press('close')
 await press('trip-choice',0);await press('trip-choice',0);await press('trip-launch')
 assert.equal((await slot()).trips[ri].cleared,false)
 for(const i of v.finale.order)await press('trip-choice',i)
 await snap('finish-'+ri)
 await press('trip-launch');await panel(v.finale.end);await snap('badge-'+ri)
 const save=await slot()
 assert(save.trips[ri].cleared)
 assert.deepEqual(restore(JSON.stringify(save)).paths,origin)
 await press('wordbook');await btn('weak').waitFor()
 await panel('8 / 8 词');await snap('vocabulary-'+ri);await press('entry',1);await panel(v.places[0].items[1].word);await press('close');await btn('weak').waitFor()
 await press('weak');await answer(v.places[0].items[0].word,true);await press('next-review');await panel('复习完成')
 await press('close');await press('home');await press('profiles');await press('select-profile',1)
 await press('route',ri);await press('voyage');await panel(v.opening);await press('close');await press('home')
 await press('profiles');await press('select-profile',0)
 assert((await slot()).trips[ri].cleared)
 await p.goto(url+'?route='+route.id+'&mode=voyage');await p.locator('body.journey').waitFor()
 await clickSpot(3);await panel(v.finale.end)
 report.routes.push(v.id)
 console.log('EXPEDITION COMPLETE',ri,v.id,width,height,report.words,'words so far')
}
try{
 for(let ri=0;ri<3;ri++)await expedition(ri)
 await load(1366,768,false);await press('route',1);await press('voyage');await press('close')
 await checkPos('desktop');await snap('journey-desktop')
 await press('trip-go',2);await clickSpot(0);await press('trip-hear');await p.locator('body.speaking').waitFor()
 await snap('journey-desktop-npc')
 await load(390,844);await checkPos('portrait');await snap('journey-portrait')
 await press('voyage');await press('close');await checkPos('portrait-room');await snap('journey-upright')
 await load(640,320,true,'?graphics=basic');await press('voyage');await press('close')
 await checkPos('fallback');await snap('journey-basic')
 assert(!report.errors.length,JSON.stringify(report.errors))
 const failure=path.join(dir,'journey-failure.jpg')
 if(fs.existsSync(failure))fs.unlinkSync(failure)
 report.success=true
}catch(e){
 console.error('FAIL',current,e)
 report.failure=String(e);report.at=current
 if(p){
   console.log((await p.locator('body').innerText().catch(()=>'' )).slice(0,750))
   await snap('journey-failure').catch(()=>{})
 }
 process.exitCode=1
}finally{
 console.log(JSON.stringify({passed:report.success,routes:report.routes,shots:report.shots.length,words:report.words,errors:report.errors}))
 fs.writeFileSync(path.join(dir,'journeys.json'),JSON.stringify(report,null,2))
 await browser.close();server.close()
}
