import http from 'node:http'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {webkit,chromium} from 'playwright'
const base=path.resolve('public/wordbound')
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
fs.mkdirSync('mobile-review',{recursive:true})
async function audit(engine,label,screen,ri,graphics=''){
 const [width,height]=screen
 const browser=await engine.launch({headless:true,...(engine===chromium?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})})
 try{
 const ctx=await browser.newContext({viewport:{width:height,height:width},deviceScaleFactor:2,locale:'zh-CN',hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>{console.log('Page error',e.message);errors.push(e.message)})
 p.on('response',r=>{if(r.status()>399)errors.push(r.status()+' '+r.url())})
 p.setDefaultTimeout(24000)
 await p.goto(url+'?route='+['harbor','ridge','ocean'][ri]+graphics)
 await p.locator('#stage.art-loaded').waitFor()
 const btn=(a,i)=>p.locator('button:not([inert] *)[data-act="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')).first()
 const tap=(a,i)=>btn(a,i).tap(),snap=async n=>p.screenshot({path:'mobile-review/'+label+'-'+n+'.jpg',type:'jpeg',quality:87})
 const screenInfo=await p.evaluate(()=>({gl:!!document.querySelector('#stage canvas').getContext('webgl2'),w:innerWidth,h:innerHeight,dpr:devicePixelRatio,coarse:matchMedia('(pointer: coarse)').matches}))
 console.log(label,'PORT',screenInfo)
 assert.equal(await p.locator('body').getAttribute('data-route'),String(ri))
 await tap('audio')
 await tap('start');await tap('begin');await p.locator('#pins .pin').first().waitFor()
 await p.setViewportSize({width,height})
 await p.waitForFunction(()=>innerWidth>innerHeight)
 await p.waitForTimeout(950);await snap('room')
 const before=await btn('spot',0).boundingBox()
 const cv=p.locator('#stage canvas')
 await cv.waitFor()
 await p.mouse.move(width*.51,height*.78)
 await p.mouse.down();await p.mouse.move(width*.51+58,height*.78-31,{steps:8});await p.mouse.up()
 await p.waitForTimeout(620)
 const rotated=await btn('spot',0).boundingBox()
 console.log('Camera change',Math.round(rotated.x-before.x),Math.round(rotated.y-before.y))
 await tap('center');await p.waitForTimeout(460)
 await tap('spot',0)
 await p.locator('#spelling').waitFor()
 const f=p.locator('#spelling')
 const check=await p.evaluate(()=>Array.from(document.querySelectorAll('#panel .key,[data-act="submit"]')).map(k=>k.getBoundingClientRect()).every(r=>r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1))
 assert(check,'virtual keyboard clipped on '+label)
 const word=['magnet','index','corrosion'][ri]
 for(let ch of word)await p.locator('[data-ch="'+ch+'"]').tap()
 assert.equal(await f.inputValue(),word)
 await snap('input');await tap('submit')
 await p.locator('#panel .vocab').waitFor()
 await tap('close')
 await tap('radio');assert(await p.locator('#script').isVisible())
 await tap('translate');await snap('script');await tap('close')
 await p.reload();await p.locator('#stage.art-loaded').waitFor();await tap('start')
 await p.locator('#pins .fixed').first().waitFor()
 await tap('map');await snap('map');await tap('close')
 await p.setViewportSize({width:height,height:width});await p.waitForTimeout(390);await snap('rotated')
 console.log('DEVICE PASS',label,screen,screenInfo,'script errors',errors)
 assert(!errors.length)
 } finally{await browser.close()}
}
let fail=false
try{
 for(const args of [[webkit,'webkit-compact',[667,375],0],[webkit,'webkit-wide',[852,393],1],[chromium,'android-wide',[942,432],2],[chromium,'compact-basic',[640,320],0,'&graphics=basic']]){
 try{await audit(...args)}catch(err){console.log('DEVICE_FAIL',args[1],err);fail=true}
 }
}finally{server.close()}
if(fail)process.exitCode=1
