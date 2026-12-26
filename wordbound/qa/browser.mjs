import http from 'node:http'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright'
import {routes} from '../site/quests.js'
import {trails} from '../site/trail.js'
import {SPECIAL,keyName} from '../site/state.js'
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
 ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,locale:'zh-CN',reducedMotion:'reduce'})
 p=await ctx.newPage()
 p.on('pageerror',e=>{report.errors.push(e.message);console.error('PAGE_ERROR',e.message)})
 p.on('console',msg=>{if(msg.type()==='error'){report.errors.push(msg.text().slice(0,200));console.log('ERR',msg.text().slice(0,200))}})
 p.on('response',r=>{if(r.status()>399)report.errors.push(r.status()+' '+r.url())})
 p.setDefaultTimeout(11000)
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
 const items=[...(document.querySelector('#veil').hidden?document.querySelectorAll('button.route,#enter button,#top button,#pins button,#foot button'):document.querySelectorAll('#panel .key,#panel [data-act="submit"]'))]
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
async function mission(c,ri,j){
 await press('trail');await press('trail-begin');await closed()
 let seen=new Set(),possible=[...c.steps,c.bonus]
 const context=p.locator('#run-clue')
 for(let k=0;k<4;k++){
 await context.waitFor()
 const question=(await context.textContent()).replace(/_+/g,'___')
 const correct=trails[c.id].findIndex(([s])=>s===question)
 assert(correct!==-1&&!seen.has(correct),'missing or duplicated challenge '+question)
 seen.add(correct)
 const target=p.locator('#pins button[aria-label="'+possible[correct].word+'"]')
 if(k===0){
 current=c.id+'.trail';await bounds()
 if(j===0||j===3)await snap(c.id+'-trail')
 if(!ri&&!j){
 await p.locator('#pins button[aria-label="'+possible[(correct+1)%4].word+'"]').tap()
 await p.locator('#pins .incorrect').waitFor()
 await press('trail-hear')
 }
 }
 await target.tap()
 if(k!==3)await p.getByText(question.replace('___','____'),{exact:true}).waitFor({state:'detached'})
 }
 await panel('首次选对')
 if(j===0)await snap('companion'+ri)
 await press('close');await closed()
 if(j===0)await snap('party'+ri)
 report.missions=(report.missions||0)+1
}
async function campaign(ri){
 let r=routes[ri];await start(ri,!ri)
 for(let [j,c] of r.chapters.entries()){
 console.log('PLAY',ri,c.id)
 if(j){await press('begin');await closed()}
 await snap(c.id);await bounds()
 if(!ri&&!j){
 await press('radio');await p.locator('body.speaking').waitFor();await press('slow')
 await press('transcript');await panel(c.voice);await press('translate');await snap('radio');await press('close')
 await press('note');await snap('letter');await press('close')
 await clickSpot(2);await panel('要在这里行动');await press('close')
 }
 for(let k of [0,1,2,4]){
 await clickSpot(k)
 if(k===2){
 let [, ,pair]=SPECIAL[c.id]
 if(!ri&&!j){await press('order-read');await press('use',pair[1]);await panel('稍后再用');await snap('order')}
 for(let n of pair)await press('use',n)
 }
 const item=k===4?c.bonus:c.steps[k]
 await p.locator('#spelling').waitFor()
 if(!ri&&!j&&!k){
 await snap('spelling');await bounds()
 await answer('magnt',true);await panel('还差一个字母');await press('clear');await press('hint');await snap('feedback')
 }else if(k===0&&j===0){await snap(c.id+'-question');await bounds()}
 await answer(item.word,!ri&&!j&&!k)
 await panel(item.after)
 if(!ri&&j===0&&k===0)await snap('loot')
 if(k===4)await mission(c,ri,j)
 else {await press('close');await closed()}
 if(!ri&&!j&&!k){
 await p.reload();await p.locator('#loading').waitFor({state:'hidden'})
 await press('start');await closed();assert(await p.locator('#pins .fixed').count()===1)
 }
 }
 await clickSpot(3)
 if(ri||j){await press('gate-radio');await press('other-note');await press('return-gate')}
 await btn('choice',0).waitFor()
 if(['grotto','clock','garden','sonar','power','beacon','vault'].includes(c.id))await snap(c.id+'-gate')
 if(!ri&&!j){
 await press('gate-read');await press('choice',0);await press('unlock');await panel('没有打开')
 await snap('gate')
 }
 for(const v of c.lock.order)await press('choice',c.lock.choices.indexOf(v))
 await press('unlock');await panel(c.lock.ending)
 if(!ri&&!j)await snap('reward')
 if(j===r.chapters.length-1){await press('ending');await snap('ending'+ri)}
 else await press('next')
 }
 const progress=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),keyName)
 for(const c of r.chapters)assert(progress.paths[ri].levels[c.id].cleared&&progress.paths[ri].levels[c.id].secret&&progress.paths[ri].levels[c.id].trail,c.id)
 report.routes.push(r.id)
 if(ri===0){
 await press('wordbook');await snap('wordbook');await press('weak');await answer('magnet');await press('next-review');await panel('复习完成');await press('close');await press('map');await snap('map');await press('home')
 }else await press('home')
}
try{
 await load(1440,900,false)
 await snap('desktop');await bounds()
 await press('share');await press('share',1);await snap('share');await press('close')
 await press('profiles');await press('select-profile',1);await press('route',2)
 await press('profiles');await press('select-profile',0);await press('profiles');await snap('profiles');await press('close')
 await start();await snap('desktop-play')
 await clickSpot(0);await snap('desktop-clue');await answer('magnet');await panel('台面上出现');await press('close')
 for(const [w,h,name] of [[667,375,'small'],[740,320,'short'],[915,412,'android'],[390,844,'portrait']]){
 await load(w,h);await snap(name);await bounds();await start();await snap(name+'-room');await bounds();await clickSpot(0);await snap(name+'-quiz');await bounds();await press('close')
 }
 await load(844,390,true,'?graphics=basic');await start();await snap('fallback');await clickSpot(1);await answer('rope',true);await panel('绳子足够长')
 await load(844,390);await snap('phone');await bounds()
 await press('share');await snap('scan');await press('close')
 await press('profiles');await snap('mobile-profiles');await press('close')
 for(let i=0;i<3;i++){await press('route',i);await p.locator('#stage.art-loaded').waitFor();await snap('route'+i);await campaign(i)}
 await press('profiles');await press('select-profile',2)
 await press('start');await btn('begin').waitFor();await press('begin');await press('home')
 await press('profiles');await press('reset-prompt');await press('reset-route')
 await press('profiles');await press('select-profile',0)
 const done=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),keyName)
 for(let [ri,r] of routes.entries())for(let c of r.chapters)assert(done.paths[ri].levels[c.id].cleared)
 report.profiles=true
 assert(!report.errors.length,JSON.stringify(report.errors))
 if(fs.existsSync(path.join(dir,'failure.jpg')))fs.unlinkSync(path.join(dir,'failure.jpg'))
 report.success=true
}catch(e){
 console.error('FAIL',current,e);report.failure=String(e);report.at=current
 if(p){console.log((await p.locator('body').innerText().catch(()=>'' )).slice(0,770));await snap('failure').catch(()=>{})}
 process.exitCode=1
}finally{
 console.log(JSON.stringify({passed:report.success,routes:report.routes,shots:report.shots.length,errors:report.errors}))
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2))
 await browser.close();server.close()
}
