import {horizon} from './distance.js'
import {face,reading} from './devices.js'
import {companions,trails,makeTrail} from './trail.js'
import {routes} from './quests.js'
import {newGame,keyName,restore,total,unlocked,solve,applyObject,openLock,SPECIAL,transitions,cleanInput} from './state.js'
import {AdventureStage} from './engine.js'
import {icon as ic} from './icons.js'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>String(n).padStart(2,'0')
const compact=()=>innerWidth>innerHeight&&innerHeight<561
const vaultPath=p=>window.WORLDBUNDLE?.[p]||p
const art=id=>vaultPath('art/'+id+'.webp')
const ref=()=>game.paths[game.route], R=()=>routes[game.route], J=()=>ref().current, C=()=>R().chapters[J()], P=()=>ref().levels[C().id]
const selectedKey='wordbound.profile',slotName=n=>n===0?keyName:'wordbound.slot.'+n+'.v1'
let ephemeral=false,game,profile=0,guestGames=[]
function readSlot(n){
 if(n===profile&&game)return game
 if(guestGames[n])return guestGames[n]
 try{return restore(localStorage.getItem(slotName(n)))}catch{ephemeral=true;return newGame()}
}
try{profile=Number(localStorage.getItem(selectedKey))||0;if(![0,1,2].includes(profile))profile=0}catch{ephemeral=true}
game=readSlot(profile)
const preset=routes.findIndex(r=>r.id===new URLSearchParams(location.search).get('route'))
if(preset>=0)game.route=preset
function save(){
 guestGames[profile]=game
 try{localStorage.setItem(slotName(profile),JSON.stringify(game))}catch{ephemeral=true}
}
function profiles(){
 const deck=[0,1,2].map(n=>{
 const g=readSlot(n),all=routes.map((r,i)=>total(g,i))
 const sum=k=>all.reduce((s,o)=>s+o[k],0),played=g.paths.some(p=>Object.values(p.levels).some(a=>a.visits))
 return button('select-profile',`<span>${ic(n===profile?'check':'compass')} 档案 ${num(n+1)}</span><strong>${played?sum('completed')+' 章 · '+sum('earned')+' 词':'新旅程'}</strong><small>${played?routes[g.route].title+' · '+sum('xp')+' XP':'使用独立进度'}</small>`,null,'profile-item '+(profile===n?'active':''),`data-i="${n}"`)
 }).join('')
 show('profiles',head('compass','冒险档案','Choose a traveller')+`<p class="bodycopy">${ephemeral?'浏览器存储不可用，临时进度仅在当前页面保留。':'进度保存在当前浏览器。三份档案互相独立，可供不同学生轮流使用。'}</p><div class="profile-list">${deck}</div>`+
 row(Object.values(ref().levels).some(p=>p.visits)?button('reset-prompt','重玩本路线','restore'):'',continueBtn('close','返回选线')))
}
function chooseProfile(n){
 if(![0,1,2].includes(n))return
 save()
 const next=readSlot(n);profile=n;game=next
 try{localStorage.setItem(selectedKey,String(n))}catch{ephemeral=true}
 home()
 toast('已切换至档案 '+num(n+1),1400)
}
function resetPrompt(){
 show('reset',head('restore','从第一章重新开始','Replay route')+
 `<div class="story bodycopy">这会清空档案 ${num(profile+1)} 内「${R().title}」的章节进度、词册和伙伴记录，无法撤销。另两条路线与其他档案会保留。</div>`+
 row(button('reset-route','确认清空这条路线','restore'),continueBtn('profiles','保留进度')))
}
function replayRoute(){
 if(mode!=='reset')return
 for(const c of R().chapters)for(const v of [...c.steps,c.bonus])delete game.reviewed[v.word]
 game.paths[game.route]=newGame().paths[game.route];delete game.badges[game.route]
 home();toast('本路线可从第一章开始。')
}
const publicGame='https://arsyue.github.io/littleharbor/wordbound/'
let routeForCode=null
function shareGame(i=-1){
 routeForCode=i
 const picked=routes[i],id=picked?.id||'phone'
 const url=publicGame+(picked?'?route='+picked.id:'')
 show('share',head('qr','用手机继续探索','Scan to play')+`<div class="share-grid"><img src="${vaultPath(id+'.svg')}" alt="扫码打开${picked?.title||'游戏首页'}"><div>
 <h3>${picked?.title||'三条路线自由选择'}</h3><p class="bodycopy">用手机扫码，打开后横放屏幕。各设备分别存档，分享链接只会选中路线。</p>
 <div class="tabs">${['全部','初中','高中','大学 / 雅思'].map((t,j)=>button('share',t,null,'mini'+(i===j-1?' active':''),'data-i="'+(j-1)+'"')).join('')}</div>
 <code class="tiny-link">${url}</code></div></div>`+row(button('copy-link','复制链接','note'),continueBtn('close','返回选线')))
}
async function copyLink(){
 const route=routes[routeForCode],url=publicGame+(route?'?route='+route.id:'')
 try{await navigator.clipboard.writeText(url);toast('已复制游戏链接。')}catch{
 let a=document.createRange();a.selectNodeContents($('.tiny-link'));let s=getSelection();s.removeAllRanges();s.addRange(a);toast('长按已选中的链接即可复制。')}
}
let toastHandle
function toast(t,ms=2600){
 const b=$('#toast');b.hidden=false;b.textContent=t;clearTimeout(toastHandle);toastHandle=setTimeout(()=>b.hidden=true,ms)
}
const stageRoot=$('#stage'),veil=$('#veil'),panel=$('#panel'),hud=$('#hud')
const isHome=()=>document.body.dataset.screen==='home'
let selected=null,lockAttempt=[],mode='',quizIndex=null,currentQuiz=null,review=null,whichNote='',onExit=null,asmError='',msgError='',quizRetry=0,started=0,lastChoice=-1,tabReturn=null,celebration=0,keyboardMode=false
const stage=new AdventureStage(stageRoot,{interact,positions,rank:()=>total(game).bonds,info:toast,target:walkIndicator,lost:()=>toast('图形连接暂时中断。已保存进度，刷新可继续。')},new URLSearchParams(location.search).get('graphics')==='basic')
const ringstar=b=>`<svg class="icon" viewBox="0 0 48 48" stroke="currentColor" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="15" opacity=".65" stroke-dasharray="1 4"/><path d="m24 1 4 18 18 5-18 4-4 18-4-18-18-4 18-5z" fill="currentColor"/><path d="m24 13 3 9 8 2-8 2-3 9-2-9-9-2 9-2z" fill="#122539" stroke="none"/><path d="m9 9 7 7m16 16 7 7m0-30-7 7M16 32l-7 7"/></svg>`
const button=(a,label,ico,css='plain',extra='')=>`<button type="button" class="${css}" data-act="${a}" ${extra}>${ico?ic(ico):''}${label}</button>`
const round=(a,ico,label)=>button(a,'',ico,'circle',`title="${label}" aria-label="${label}"`)
const head=(ico,title,en)=>`<div class="panel-top"><span>${ic(ico)}</span><div>${en?`<small>${en}</small>`:''}<h2>${title}</h2></div></div>`
const row=(...a)=>`<div class="actions">${a.join('')}</div>`
const continueBtn=(a,label='继续探索')=>button(a,label,'compass','primary')
const mini=(a,s,i,on=false)=>button(a,s,i,'mini'+(on?' active':''))
function sky(){
 let canv=$('#skyStars'),w=innerWidth,h=innerHeight,ctx=canv.getContext('2d'),d=Math.min(2,devicePixelRatio||1);canv.width=w*d;canv.height=h*d;ctx.scale(d,d)
 let seed=13456+game.route*261
 function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function star(x,y,r,b,cross=false){
 ctx.fillStyle='rgba(250,232,185,'+b+')';ctx.beginPath()
 if(cross){for(let i=0;i<8;i++){let t=i*Math.PI/4,s=i%2?.169*r:r;ctx.lineTo(x+Math.sin(t)*s*.81,y+Math.cos(t)*s)}ctx.closePath()}
 else ctx.arc(x,y,r,0,2*Math.PI)
 ctx.fill()
 }
 for(let j=0;j<Math.min(710,w*h/2810);j++){let x=rnd()*w,y=rnd()*h,bright=rnd();star(x,y,(.18+1.08*rnd())*(bright>.956?3.81:1),.17+.685*rnd(),bright>.956)}
 const sag=(arr,opacity)=>{
 ctx.strokeStyle='rgba(193,222,240,'+opacity+')';ctx.lineWidth=.7;ctx.beginPath();arr.forEach(([x,y,l])=>ctx.lineTo(x*w,y*h));ctx.stroke()
 arr.forEach(([x,y,l])=>star(x*w,y*h,l||1.7,.8,l>3))
 }
 sag([[.027,.629],[.049,.543],[.022,.403],[.075,.345],[.102,.225,4]],.24)
 sag([[.476,.113],[.54,.079],[.595,.131,5],[.556,.157],[.523,.267]],.25)
 sag([[.872,.244],[.924,.314,4],[.974,.376],[.953,.5],[.965,.592,6]],.24)
 if(!isHome())horizon(ctx,w,h,game.route,C().id)
 if(game.route!==2)for(const [x,y,s] of [[.345,.113,57],[.919,.146,93],[.51,.731,49]]){
 const grad=ctx.createLinearGradient(x*w,y*h,x*w+s,y*h-s*.52);grad.addColorStop(0,'#f2d29c98');grad.addColorStop(1,'#a4caec00');ctx.strokeStyle=grad;ctx.beginPath();ctx.moveTo(x*w,y*h);ctx.lineTo(x*w+s,y*h-s*.52);ctx.stroke()
 }
}
let fxctx=null,spoken=null,serial=0,lastTrack=null,isPaused=false
function sfx(kind='tap'){
 if(!game.settings.sound||!game.settings.ambient)return
 try{
 const AudioAPI=window.AudioContext||window.webkitAudioContext
 fxctx??=new AudioAPI()
 if(fxctx.state==='suspended')fxctx.resume().catch(()=>{})
 let ctx=fxctx,t=ctx.currentTime,d=kind==='goal'?.47:kind==='page'?.132:.067
 const src=ctx.createBufferSource(),b=ctx.createBuffer(1,Math.ceil(d*ctx.sampleRate),ctx.sampleRate),f=ctx.createBiquadFilter(),amp=ctx.createGain()
 const arr=b.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
 src.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(kind==='tap'?896:kind==='page'?3600:1805,t)
 f.frequency.exponentialRampToValueAtTime(kind==='goal'?3500:367,t+d);f.Q.value=kind==='goal'?12:2
 amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(kind==='tap'?.046:.116,t+.008);amp.gain.exponentialRampToValueAtTime(.0002,t+d)
 src.connect(f);f.connect(amp);amp.connect(ctx.destination);src.start(t)
 }catch{}
}
function silence(){
 serial++
 if(spoken){spoken.pause();spoken.removeAttribute('src');spoken.load();spoken=null}
 if(window.speechSynthesis)window.speechSynthesis.cancel()
 document.body.classList.remove('speaking');lastTrack=null;isPaused=false
 $$('.voice-play').forEach(b=>{b.innerHTML=ic('play')+'播放'})
}
function speak(key,spokenText,force=false,ended=null){
 if(!game.settings.sound&&!force)return
 if(!game.settings.sound&&force){game.settings.sound=true;save();toolbar()}
 silence();const token=serial;lastTrack=[key,spokenText];const a=new Audio();spoken=a
 const speed=game.settings.slow?.746:1
 const mark=()=>{if(token!==serial)return;document.body.classList.add('speaking');$$('.voice-play').forEach(b=>b.innerHTML=ic('pause')+'暂停')}
 const stop=()=>{if(token!==serial)return;spoken=null;lastTrack=null;document.body.classList.remove('speaking');$$('.voice-play').forEach(b=>b.innerHTML=ic('play')+'重播');ended?.()}
 let tried=false
 const backup=()=>{
 if(tried||token!==serial)return;tried=true;spoken=null
 if(!window.speechSynthesis){stop();toast('语音暂时不可用，可查看英文原文。');return}
 const t=new SpeechSynthesisUtterance(spokenText.replaceAll('___',' blank '))
 t.lang='en-US';t.rate=.92*speed
 const vv=speechSynthesis.getVoices().filter(o=>/^en[-_]/.test(o.lang));let v=vv.find(x=>/Aria|Samantha|Zira|Jenny|Female/.test(x.name))||vv[0];if(v)t.voice=v
 t.onstart=mark;t.onend=stop;t.onerror=()=>{stop();if(token===serial)toast('请点播放重试，或查看英文原文。')}
 window.speechSynthesis.speak(t)
 }
 a.preload='auto';a.onerror=backup;a.onended=stop;a.onplaying=mark;a.src=vaultPath('audio/'+key+'.mp3');a.playbackRate=speed
 a.play().catch(e=>{if(token!==serial)return;if(e.name==='NotAllowedError'){stop();toast('点播放即可收听。')}else backup()})
}
function voiceControls(){
 return `<div class="radio-band">${button('listen','播放','play','plain voice-play')}${mini('slow',game.settings.slow?'0.75×':'1.0×',null,game.settings.slow)}<span class="wave" aria-hidden="true">${Array.from({length:53},(_,i)=>`<i style="height:${10+Math.abs(Math.sin(i*2.542)*Math.cos(i*.348))*29}px;animation-delay:-${i*.116}s"></i>`).join('')}</span></div>`
}
function artCover(route){
 stageRoot.classList.remove('art-loaded')
 let im=$('#heroArt');im.onload=()=>{if(isHome()&&route===game.route&&!stageRoot.classList.contains('hand')){stageRoot.classList.add('art-loaded');stage.sleep=true}}
 im.onerror=()=>{stageRoot.classList.remove('art-loaded');stage.sleep=false}
 stageRoot.classList.remove('hand')
 im.src=art('cover'+route)
}
function wakeHero(){if(isHome()){stageRoot.classList.add('hand');stageRoot.classList.remove('art-loaded');stage.sleep=false;stage.dirty=true}}
stage.c.addEventListener('pointerdown',wakeHero);stage.c.addEventListener('wheel',wakeHero)
function toolbar(){
 const audio=round('audio',game.settings.sound?'sound':'mute',game.settings.sound?'关闭声音':'开启声音')
 const full=round('full',document.fullscreenElement?'restore':'fullscreen',document.fullscreenElement?'退出全屏':'全屏')
 $('#tools').innerHTML=(isHome()?round('share','qr','手机扫码')+round('help','help','玩法说明'):round('map','map','章节地图'))+audio+full+(isHome()?'':round('help','gear','设置与玩法'))
 $('#brand').innerHTML=isHome()?`<button data-act="profiles" class="switcher" title="切换冒险档案" aria-label="切换冒险档案"><span class="signet">${ringstar()}</span><span class="logotype">WORD ATLAS<span>冒险档案 · ${num(profile+1)}</span></span><small>${num(profile+1)}</small></button>`:round('home','home','选择路线')+`<button class="chapter-label" data-act="map"><strong>${C().title}</strong><small>${R().title} · 第 ${J()+1} / ${R().chapters.length} 章</small></button>`
}
function home(route=game.route){
 clearRun()
 dismiss(false);game.route=route;selected=null;review=null
 document.body.dataset.screen='home';document.body.dataset.route=route;$('#home').hidden=false;hud.hidden=true;$('#pins').innerHTML='';$('#walkmark').hidden=true
 $('#routes').innerHTML=routes.map((r,i)=>`<button data-act="route" data-i="${i}" class="route ${i===route?'selected':''}" aria-pressed="${i===route}"><span class="sigil">${ic(r.icon)}</span><div><strong>${r.title}</strong><small>${r.level}  ·  ${r.band}</small></div><span class="indicator"></span></button>`).join('')
 const s=total(game)
 const begun=Object.values(ref().levels).some(p=>p.visits>0)
 $('#enter').innerHTML=button('start',s.finished?'重温旅程':begun?'继续冒险':'开始冒险','compass','primary')+(begun?button('map','','map','plain','title="章节地图" aria-label="章节地图"'):'')
 $('#caption').innerHTML=`<div>${ic('star')}${R().en.toUpperCase()}${ic('star')}</div><small>${begun?'已完成 '+s.completed+' / '+R().chapters.length+' 章 · 收集 '+s.earned+' 词':R().chapters.length+' 个章节  ·  '+R().chapters.length*4+' 个目标词'}</small>`
 save();sky();toolbar();stage.sleep=false;stage.show(route);artCover(route)
}
function setPins(){
 let p=P(),c=C(),i0=p.mask&1?p.mask&2?p.mask&4?3:2:1:0
 $('#pins').className=game.settings.labels?'':'quiet'
 $('#pins').innerHTML=stage.spots.map(s=>{
 let i=s.i,locked=(i===2&&(p.mask&3)!==3)||(i===3&&p.mask!==7),done=i<=2?!!(p.mask&(1<<i)):i===3?p.cleared:p.secret
 let cs=[done?'fixed':'',locked?'locked':'',i===4?'secret':'',i===i0&&!done?'current':''].join(' ')
 let role=i<3?c.steps[i].label:i===3?c.lock.label:'隐藏信封'
 return button('spot',`<b>${ic(done?'check':locked?'lock':['search','search','gear','key','star'][i])}</b><span>${role}</span>`,null,'pin '+cs,`data-i="${i}" aria-label="${role}${done?'，已完成':''}"`)
 }).join('')
 stage.dirty=true;stage.placeMarkers()
}
function positions(data,w,h){
 const used=[]
 data.forEach(({x,y,i})=>{
 const b=$('#pins [data-i="'+i+'"]');if(!b)return
 let dx=x,dy=y
 const wide=innerWidth>innerHeight,hw=b.offsetWidth/2+3
 dy=Math.max(wide?49:61,Math.min(h-(trail?wide?75:150:wide?47:119),y));dx=Math.min(w-hw,Math.max(hw,x))
 for(let prior of used){
 if(Math.abs(dx-prior.x)<hw+prior.hw-5&&Math.abs(dy-prior.y)<42){
 dy=prior.y+48;if(dy>h-42)dy=prior.y-48
 }}
 used.push({x:dx,y:dy,hw});b.style.left=dx+'px';b.style.top=dy+'px'
 })
}
let walkTimer
function walkIndicator([x,z]){
 const [dx,dy]=stage.project(x,.08,z),el=$('#walkmark');el.style.left=dx+'px';el.style.top=dy+'px';el.hidden=false
 clearTimeout(walkTimer);walkTimer=setTimeout(()=>el.hidden=true,710)
}
function objective(){
 let p=P(),c=C()
 if(p.cleared)return p.secret?(!p.trail?'背包里还有伙伴寻词挑战。':J()===R().chapters.length-1?'本章已完整探索，查看结局。':'本章已完整探索，前往下一章。'):'找找发光的信封，或直接前进。'
 if(p.mask===7){return !p.radio?'收听电台，找出开锁条件。':!p.note?'读信，把文字和电台线索拼起来。':'操作「'+c.lock.label+'」解开最后的机关。'}
 if((p.mask&3)===3)return '前往「'+c.steps[2].label+'」'+(p.applied===3?'，输入行动词。':'，按线索使用道具。')
 if(p.mask)return '再调查「'+c.steps[p.mask===1?1:0].label+'」。'
 return c.mission
}
function updateHud(){
 if(trail){runBoard();return}
 let p=P(),c=C(),s=total(game),cnt=[1,2,4].filter(n=>n&p.mask).length
 toolbar()
 $('#objectives').innerHTML=button(p.cleared?'after':'tasks',`${ic(p.cleared?'check':'flag')}<span><strong>${p.cleared?'本章完成':(cnt===3?'最后的机关':'任务 · '+cnt+' / 3')}</strong>${objective()}</span>`,null,'task')
 const command=(a,i,t,alert=false,addon='')=>button(a,t+addon+(alert?'<i></i>':''),i,'hudcmd','aria-label="'+t+'"')
 $('#foot').innerHTML=`<div class="group">${command('radio','radio','电台',!p.radio)}${command('note','note','信件',!p.note)}${command('bag','bag','背包',false,`<small>${cnt}</small>`)}</div>
 <div class="group">${p.cleared?button('after',J()+1===R().chapters.length?'结局':'下一章','flag','primary'):round('center','target','恢复视角')+command('wordbook','book','词册',false,`<small>${s.earned}</small>`)}</div>`
 setPins()
}
function start(j=J(),showIntro=true){
 clearRun()
 if(!unlocked(game,game.route,j)){toast('先完成前一章。');return}
 dismiss(false);review=null;selected=null;started=Date.now();ref().current=j;P().visits++;save()
 document.body.dataset.screen='play';document.body.dataset.route=game.route;hud.hidden=false;$('#home').hidden=true
 $('#walkmark').hidden=true;stageRoot.classList.remove('art-loaded','hand');stage.sleep=false
 sky();stage.show(game.route,C(),P());updateHud()
 if(showIntro&&P().visits===1)intro()
 else if(showIntro)toast('已回到「'+C().title+'」')
}
function syncWorld(){save();stage.show(game.route,C(),P(),true);updateHud()}
function show(name,html,kind='',exit=null){
 if(trail)endRun(false)
 stage.endFocus()
 silence();onExit=exit;mode=name;stage.pause=true;stage.keys.clear();stage.path=[];stage.action=null;$('#toast').hidden=true
 panel.className=kind;panel.innerHTML=button('close','','close','circle close','aria-label="关闭"')+html;veil.hidden=false;panel.scrollTop=0
 panel.setAttribute('aria-label',panel.querySelector('h2')?.textContent||'冒险手册')
 $('#home').inert=true;$('#top').inert=true;hud.inert=true;stageRoot.inert=true
}
function dismiss(withExit=true){
 let f=onExit;onExit=null;silence();mode='';veil.hidden=true;panel.innerHTML='';stage.pause=false;stage.dirty=true
 $('#home').inert=false;$('#top').inert=false;hud.inert=false;stageRoot.inert=false
 if(withExit&&typeof f==='function')f()
}
function intro(){
 const c=C(),s=R(),first=J()===0,prev=s.chapters[J()-1]
 const pre=first?s.start:transitions[c.id]||c.mission
 show('intro',`<div class="entry"><div class="entry-art"><img src="${art(c.id)}" alt="${c.title}"></div><div>
 <div class="kicker">CH. ${num(J()+1)} · ${c.english}</div><h2>${c.title}</h2>
 <p class="bodycopy">${pre}</p>
 <div class="mission">${ic(first?'flag':'bag')} ${first?'本次任务':'带入 · '+prev.lock.reward}<br>${c.mission}</div>
 <div class="actions">${button('begin',first?'进入场景':'使用并进入','compass','primary')}${button('begin-radio','听电台','radio','plain')}</div>
 </div></div>`,'wide')
}

function help(){
 const opts=game.settings
 const lines=[
 ['search','寻找道具','点亮着放大镜的物件，读英文描述，把答案拼出来。找到两个道具后，点齿轮图标，按英文指示使用它们。'],
 ['radio','解开机关','电台和信件各有一部分线索，通往下一章的钥匙藏在两者之间。星光标记是额外的收藏挑战。'],
 ['star','赢得伙伴','收集本章三个主线词与隐藏信封中的词，可从背包参加伙伴寻词。四个词会换到新句子中，点场景里的词牌填空。首次挑战成功就能带上伙伴。'],
 ['compass','移动与观察','手机横屏体验最佳。点地面移动，拖动旋转，双指缩放。电脑可以用 WASD 移动，E 调查最近物件，Esc 关闭窗口。'],
 ['book','保留进度',ephemeral?'当前浏览器禁用了存储，关闭页面后进度会丢失。':'每条路线在当前浏览器单独保存。可随时切换、返回已通过的章节，或打开词册复习。']
 ]
 show('help',head('compass','冒险指南','Field guide')+
 `<div class="list">${lines.map(([i,h,t])=>`<div>${ic(i)}<section><h3>${h}</h3><p class="bodycopy">${t}</p></section></div>`).join('')}</div>
 <div class="actions">${mini('toggleLabels',opts.labels?'物件名称已开':'物件名称已关','search',opts.labels)}${mini('toggleFx',opts.ambient?'音效已开':'音效已关','sound',opts.ambient)}${button('close','知道了','check','primary')}</div>`)
}
function routeMap(){
 let s=total(game),r=R()
 show('map',head('map',r.title,'Route map · '+r.en)+
 `<div class="ribbon"><strong>Lv. ${s.level}　${r.job}</strong><span>${s.xp} XP</span><span>${s.earned} / ${r.chapters.length*4} 词</span><span>${r.emblem} ${s.secret} / ${r.chapters.length}</span><span>${pal().name} · ${s.bonds} / 6</span></div>
 <div class="route-map">${r.chapters.map((c,j)=>{
 const p=ref().levels[c.id],ok=unlocked(game,game.route,j)
 return `<button type="button" data-act="chapter" data-j="${j}" class="chapter ${J()===j?'active':''}" ${ok?'':'disabled'}><b>${num(j+1)}</b>
 ${p.cleared?ic('check','corner'):!ok?ic('lock','corner lock'):''}<img src="${art(c.id)}" alt=""><strong>${c.title}</strong>
 <small>${p.cleared?(p.trail?'伙伴寻词完成':p.secret?'可挑战寻词':'已通过 · 可寻宝'):!ok?'尚未解锁':p.visits?'继续探索':'进入章节'}</small></button>`
 }).join('')}</div>
 <div class="actions">${button('home','切换路线','home')+button('wordbook','词册','book')+(s.finished?button('ending','旅程结算','trophy','primary'):button('start','继续旅程','compass','primary'))}</div>`,'map-panel')
}
function taskList(){
 const p=P(),c=C()
 const make=(i,n,txt,complete)=>`<button type="button" data-act="locate" data-i="${i}">${ic(complete?'check':i<2?'search':i===2?'gear':'key')}<aside><h3>${n}</h3><p class="bodycopy">${txt}</p></aside></button>`
 show('tasks',head('flag',c.title,c.english)+`<div class="list">${c.steps.map((q,i)=>make(i,q.label,p.mask&(1<<i)?q.product+' · '+q.word:i===2?'根据英文指令组合道具，然后完成动作。':'阅读线索，拼出英文单词。',p.mask&(1<<i))).join('')}${make(3,c.lock.label,p.cleared?c.lock.reward:'对照电台和信件，解开最后的机关。',p.cleared)}</div>
 ${row(button('radio','电台','radio'),button('note','信件','note'),continueBtn('close'))}`)
}
function documentView(which,back=false){
 const c=C(),p=P(),radio=which==='radio'
 if(!back)tabReturn=null
 else tabReturn=typeof back==='string'?back:'gate'
 whichNote=which;p[which]=true;save();updateHud()
 const actBack=tabReturn?'return-gate':'close'
 const hidden=radio&&game.settings.sound
 let body=`${head(radio?'radio':'note',radio?R().guide+' 的电台':'现场信件',radio?'Radio · Listening':'Field notes · Reading')}
 ${voiceControls()}
 <div class="${radio?'story':'note-bg'}"><p id="script" class="lang" lang="en" ${hidden?'hidden':''}>${radio?c.voice:c.diary}</p><div id="radio-intro" class="bodycopy" ${hidden?'':'hidden'}>听一听，找出解开「${c.lock.label}」的关键信息。</div>
 <p id="zh" class="translate" hidden>${radio?c.translation:c.translation2}</p></div>
 <div class="inline" style="margin-top:12px">${radio?mini('transcript',hidden?'查看原文':'隐藏原文','book'):''}${mini('translate','中文提示','globe')}</div>
 <div class="actions">${button(radio?'other-note':'other-radio',radio?'读信件':'听电台',radio?'note':'radio')}${continueBtn(actBack,tabReturn?'回到机关':'回到场景')}</div>`
 show(which,body,'',tabReturn?()=>{let s=tabReturn;tabReturn=null;if(s==='gate')gate()}:null)
 if(radio&&game.settings.sound)speak(c.id+'-radio',c.voice)
}
function bag(){
 let c=C(),p=P(),r=R(),records=[]
 for(let j=0;j<r.chapters.length;j++){const q=r.chapters[j];if(ref().levels[q.id].cleared)records.push([q.lock.reward,q.title,'key'])}
 c.steps.forEach((q,i)=>{if(p.mask&(1<<i))records.unshift([q.product,q.word+' · '+(i<2&&p.applied&(1<<i)?'已装配':'已获得'),i===2?'key':'bag'])})
 if(p.secret)records.push([c.bonus.product,c.bonus.word,'medal'])
 show('bag',head('bag','探险背包','Inventory')+`<div class="ribbon"><strong>${c.title}</strong>${objective()}</div>`+
 (records.length?`<div class="inventory">${records.map(([a,b,i])=>`<button type="button" class="plain" data-act="tasks">${ic(i)}<span>${a}<br><small>${b}</small></span></button>`).join('')}</div>`:`<p class="bodycopy">还没有道具。试试调查「${c.steps[0].label}」和「${c.steps[1].label}」。</p>`)+
 row(trailButton(),button('wordbook','查看词册','book'),button('locate',p.cleared?'查看出口':(p.mask&3)===3?'使用道具':'寻找道具','compass','primary',`data-i="${p.mask===7?3:(p.mask&3)===3?2:p.mask&1?1:0}"`)))
}
function interact(index){
 if(isHome()||!veil.hidden)return
 if(trail){answerRun(index);return}
 selected=index;let p=P(),c=C()
 if(index===3){if(p.cleared)after();else gate();return}
 if(index===4&&p.secret){toast('这封信已收入词册。');return}
 if(index<3&&p.mask&(1<<index)){wordDetail(c,index);return}
 if(index===2){
 if((p.mask&3)!==3){show('need',head('gear',c.steps[2].label,'Two items required')+`<p class="bodycopy">要在这里行动，先调查下面两处，找齐道具。</p><div class="appliance">${c.steps.slice(0,2).map((q,j)=>`<button class="plain" data-act="locate" data-i="${j}">${ic(p.mask&(1<<j)?'check':'search')}${q.label}<small>${p.mask&(1<<j)?q.product:'尚未获得'}</small></button>`).join('')}</div>`+row(continueBtn('close')));return}
 if(p.applied!==3){asmError='';assembly();return}
 }
 openQuiz(index)
}
function assembly(){
 const c=C(),p=P(),[order,zh,pair]=SPECIAL[c.id]
 show('combine',head('gear',c.steps[2].label,'Use your items')+`<p class="lang" lang="en">${order}</p><p class="translate" id="zh" hidden>${zh}</p>
 <div class="appliance">${c.steps.slice(0,2).map((q,j)=>{
 const done=p.applied&(1<<j)
 return `<button class="plain ${done?'done':''}" data-act="use" data-i="${j}" ${done?'disabled':''}>${ic(done?'check':'bag')}<b>${q.word}</b><small>${q.product} · ${done?'已使用':'点击使用'}</small></button>`
 }).join('')}</div><p class="${asmError?'detector':'sub'}" role="status">${asmError|| (p.applied?'第一步正确，继续使用剩下的道具。':'读懂指令，按顺序使用两件道具。')}</p>
 ${row(mini('order-read','听指令','sound'),mini('translate','查看中文','globe'),button('close','回到场景','compass'))}`)
}
function useItem(i){
 const c=C(),p=P()
 if(!applyObject(p,c,i)){asmError='这件物品稍后再用。先找出指令里的第一步。';assembly();return}
 asmError='';syncWorld()
 if(p.applied===3){sfx('goal');openQuiz(2)}
 else{assembly();sfx('page')}
}
const keyset=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
const alphaBoard=()=>`<div class="keys" id="keyboard" role="group" aria-label="拼写键盘">${keyset.map((r,i)=>`<div>${r.split('').map(v=>`<button type="button" data-act="key" data-ch="${v.toLowerCase()}" class="key">${v}</button>`).join('')}${i===2?button('delete','','backspace','key erase','aria-label="退格"'):''}</div>`).join('')}
 <div>${button('space','空格',null,'plain space')}${button('submit','确认拼写','check','primary')}</div></div>`
function quizPrompt(item){
 const t=item.prompt.replaceAll('___','<span style="color:var(--gold2)">___</span>')
 return `<p class="lang" lang="en">${t}</p>`
}
function openQuiz(i,check=null){
 quizIndex=i;quizRetry=0;keyboardMode=false
 const c=check?.c||C(),p=ref().levels[c.id],s=check||((i===4)?c.bonus:c.steps[i])
 currentQuiz=s
 const label=check?'词汇回顾':s.label,task=check?'Recall':i===4?'Bonus · 隐藏词':i===2?'Action · 行动词':'Discover · 线索词'
 show(check?'review':'quiz',`<div class="question-grid">
 <section class="clue">
 ${head(check?'book':i===4?'medal':i===2?'gear':'pen',label,task)}
 ${check&&review?.listen?`<p class="lang">Listen and spell the word you hear.</p><p class="sub">听单词和例句，拼出目标词。</p>`:quizPrompt(s)}
 <div class="inline">${mini('read-q','听英语','sound')+mini('hint','提示','lamp')}</div>
 <div id="hint" class="hintrail" hidden></div>
 </section><section class="write">
 <div class="answer"><input id="spelling" aria-label="输入英文单词" placeholder="输入英文单词" inputmode="none" lang="en" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="30" autocapitalize="none"><button data-act="clear" aria-label="清空输入">${ic('close')}</button></div>
 <div class="feedback" id="feedback" role="status"></div>${alphaBoard()}
 </section></div>`,'quiz',()=>{if(check){review=null;wordbook()}})
 const field=$('#spelling');field.readOnly=matchMedia('(pointer:coarse)').matches;field.addEventListener('input',()=>{field.value=field.value.replace(/[^A-Za-z -]/g,'').slice(0,30);$('#feedback').textContent=''})
 field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();submit()}})
 if(!matchMedia('(pointer:coarse)').matches&&innerHeight>560)field.focus({preventScroll:true})
 if(check&&review?.listen)speak(c.id+'-use'+(i===4?3:i),s.word+'. '+s.usage,true)
 else if(!check&&p.hints[s.word])hint(false)
}
function hint(advance=true){
 const s=currentQuiz,p=P()
 let n=(mode==='review'?quizRetry:p.hints[s.word]||0)
 if(advance)n=Math.min(3,n+1)
 if(mode==='review')quizRetry=n
 else {p.hints[s.word]=n;save()}
 const field=$('#hint');field.hidden=false
 field.innerHTML=`<span>${s.clue}</span>`+(n===2?`<strong>${s.word[0].toUpperCase()} ${('_ ').repeat(s.word.length-1)}</strong>`:n>=3?`<strong>${s.word}</strong>用键盘再拼一次。`:'')
 $('[data-act="hint"]').innerHTML=ic('lamp')+(n===1?'看首字母':n===2?'显示答案':'再读提示')
 field.scrollIntoView({block:'nearest'})
}
function enterLetter(v){
 const el=$('#spelling');if(!el)return
 if(v==='backspace')el.value=el.value.slice(0,-1)
 else if(v==='reset')el.value=''
 else if(el.value.length<30)el.value+=v
 el.scrollLeft=el.scrollWidth;$('#feedback').textContent=''
}
function submit(){
 const el=$('#spelling');if(!el)return
 const check=mode==='review',p=P(),item=currentQuiz,i=quizIndex
 const result=check?{ok:cleanInput(el.value)===item.word,msg:'还没拼对，试试重听或查看提示。'}:solve(p,C(),i,el.value)
 save()
 if(!result.ok){
 if(check&&review)review.failed=true
 const a=$('.answer');a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake')
 $('#feedback').textContent=result.msg
 if(!check&&p.errors[item.word]>=3&&!p.hints[item.word])hint(true)
 el.select();return
 }
 if(check){
 const first=!game.reviewed[item.word]
 if(!review.failed&&!quizRetry){game.reviewed[item.word]=true;review.score++}
 save();sfx('goal')
 show('recall',head('check','回顾成功',`${review.index+1} / ${review.list.length}`)+
 `<div class="result"><div class="vocab">${item.word}</div><div class="phrase">${item.gloss}</div><div class="example" lang="en">${item.usage}</div><div class="loottag">${review.failed||quizRetry?'已纠正，下次再试一次':first?'独立拼写 +5 XP':'独立拼写成功'}</div></div>`+row(button('read-q','听例句','sound'),continueBtn('next-review',review.index+1===review.list.length?'查看结果':'下一个词')),'',()=>{review=null;wordbook()})
 return
 }
 syncWorld();sfx('goal')
 const reward=`<div class="loottag">${ic('star')} +${result.xp} XP · ${item.product}</div>`
 const tip=result.variant?`<p class="sub">你输入的 ${esc(result.answer)} 也可以。本关收录的目标词是</p>`:''
 show('success',`<div class="result">${reward}${tip}<div class="vocab" style="margin-top:12px" lang="en">${item.word}</div>
 <div class="phrase">${item.gloss}</div><p class="example" lang="en">${item.usage}</p><p class="bodycopy">${item.after}</p></div>`+
 `<div class="actions center">${button('read-q','听例句','sound')}${trailButton()}${continueBtn('close','回到场景')}</div>`)
 celebrate(13)
 if(game.settings.sound)speak(C().id+'-use'+(i===4?3:i),item.word+'. '+item.usage)
}
function readQuiz(){
 let reviewMode=mode==='review'||mode==='recall'
 let q=currentQuiz,idx=quizIndex===4?3:quizIndex,ex=mode==='success'||mode==='recall'||mode==='word'||reviewMode&&review?.listen
 let id=q.c?.id||C().id
 speak(id+(ex?'-use':'-q')+idx,ex?q.word+'. '+q.usage:q.prompt,true)
}
function wordDetail(c,i){
 const s=i===4?c.bonus:c.steps[i];currentQuiz={...s,c};quizIndex=i
 const s1=ref().levels[c.id]
 const back=mode==='wordbook'
 show('word',head('book',c.title,'Field dictionary')+`<div class="result"><div class="vocab">${s.word}</div><div class="phrase">${s.gloss}</div><div class="example" lang="en">${s.usage}</div>
 <p class="sub">${s1.errors[s.word]?'尝试纠正 '+s1.errors[s.word]+' 次':'拼写无误'} · ${s1.hints[s.word]?'用过提示':'未使用提示'}</p></div>`+
 row(button('read-q','听例句','sound'),continueBtn(back?'wordbook':'close',back?'回到词册':'回到场景')),'',back?()=>wordbook():null)
}

function gate(fresh=true){
 let c=C(),p=P()
 if(fresh){lockAttempt=[];msgError=''}
 if(p.cleared){after();return}
 let need=p.mask!==7
 const sources=`<div class="inline">${mini('gate-radio',p.radio?'重听电台':'收听电台','radio',p.radio)}${mini('gate-note',p.note?'重读信件':'阅读信件','note',p.note)}</div>`
 if(need||!p.note||!p.radio){
 show('gate',head('lock',c.lock.label,'Last lock')+
 `<div class="story bodycopy">${need?'机关还缺少一件关键物品。先完成场景中的三个词汇任务。':'这道机关需要两份线索。先听电台，再读信件。'}</div>${sources}
 ${row(need?button('tasks','查看任务','flag','primary'):button('close','回到场景','compass'))}`);return
 }

 let slots=c.lock.order.map((v,j)=>`<div class="slot ${lockAttempt[j]?'filled':''}">${lockAttempt[j]||num(j+1)}</div>`).join('')
 show('gate',head('key',c.lock.label,'Last lock · '+c.steps[2].product)+`
 <p class="lang" lang="en">${c.lock.tip}</p>
 <div class="lock-grid count-${c.lock.choices.length} type-${c.id}">${c.lock.choices.map((v,j)=>button('choice',face(c.id,j,v)+`<span>${v}</span>`,null,'plain'+(lockAttempt.includes(v)?' active':''),`data-i="${j}"`)).join('')}</div>
 <div class="slots">${slots}${button('undo','','backspace','mini','aria-label="撤回一步"')}</div>
 <p class="${msgError?'detector':'sub'}" role="status">${msgError||reading(c,lockAttempt)||(c.lock.order.length===1?'对照两份线索，选出符合条件的一项。':'对照两份线索，按顺序点选上面的选项。')}</p>
 <div class="actions">${mini('gate-read','听问题','sound')}${sources}${p.failures>=2?mini('reason','推理提示','lamp'):''}
 ${button('unlock','开启机关','key','primary',lockAttempt.length===c.lock.order.length?'':'disabled')}</div>`,'lock-panel')
}
function tryLock(){
 const p=P(),c=C()
 if(openLock(p,c,lockAttempt)){
 save();sfx('goal');dismiss(false);syncWorld();celebrate(21)
 const token=++celebration,delay=stage.focusReward()
 setTimeout(()=>{if(token===celebration&&veil.hidden&&c===C()&&!isHome()){stage.endFocus();after()}},delay)
 }else{
 save();lockAttempt=[];msgError='机关没有打开。再核对电台和信件，之前收集的物品都还在。';gate(false)
 }
}
function after(){
 const c=C(),p=P(),r=R(),last=J()===r.chapters.length-1
 show('after',head('medal','获得 · '+c.lock.reward,'Chapter '+num(J()+1)+' · Complete')+
 `<p class="bodycopy">${c.lock.ending}</p>
 <div class="story" style="margin-top:15px"><h3>线索复盘</h3><p class="bodycopy">${c.lock.reason}</p></div>
 <p class="sub">${p.secret?'本章的 '+r.emblem+' 已收入背包。':'本章还有一封隐藏信件，可以稍后从章节地图回来寻找。'}</p>
 ${row(button('close',p.secret?'回到场景':'寻找隐藏信','search'),p.secret?trailButton():button('wordbook','词册','book'),button(last?'ending':'next',last?'查看结局':'前往'+r.chapters[J()+1].title,last?'trophy':'compass','primary'))}`)
}
function ending(){
 let s=total(game),r=R()
 show('ending',`<div class="entry"><div class="entry-art"><img src="${art('cover'+game.route)}" alt="${r.title}"></div>
 <div><div class="kicker">${r.en} · Complete</div><h2>${r.chapters.at(-1).lock.reward}</h2>
 <p class="bodycopy">${['最后一封信里只有一行字。“Thank you for bringing us home.”','七十六年后，下一位观星者会翻开你的日志。“Look up. You might see it too.”','海底安静下来。水面上的电台传来答复。“Both whales are safe.”'][game.route]}</p>
 <div class="stats"><div><b>${s.earned}</b><small>收录单词</small></div><div><b>${s.clean}</b><small>独立拼对</small></div><div><b>${s.secret}/${r.chapters.length}</b><small>${r.emblem}</small></div></div>
 <p class="sub">Lv. ${s.level}　${s.xp} XP · ${pal().name} ${s.bonds}/6 · ${s.secret===r.chapters.length?'全收藏达成':'可回访补齐收藏'}</p>
 <div class="actions">${button('wordbook','复习词汇','book')+button('map','地图','map')+button('home','切换路线','compass','primary')}</div></div></div>`,'wide')
 celebrate(34)
 if(game.settings.sound)speak(r.chapters.at(-1).id+'-ending',pal().en)
}

let trail=null
const bond=()=>total(game).bonds
const pal=()=>companions[game.route]
const canRun=()=>P().secret&&P().mask===7
const trailButton=()=>canRun()?button('trail',P().trail?'重玩寻词':'伙伴寻词','star',P().trail?'plain':'primary'):''
function clearRun(){
 document.body.classList.remove('tracking');trail=null
}
function runBrief(){
 if(!canRun())return
 const b=bond()
 const next=b===0?'第一次完成，'+pal().name+'就会加入你的队伍。':b<3?'再完成 '+(3-b)+' 章，伙伴会换上发光的装饰。':b<6?'再完成 '+(6-b)+' 章，为伙伴赢得金冠。':'金冠已解锁，可随时练习。'
 show('trail-brief',head('star','伙伴寻词 · '+pal().name,'A field mission')+
 `<div class="story"><h3>${C().title} · 4 个新语境</h3><p class="bodycopy">读或听有空缺的英文句子，点场景中的英文词牌。角色会走到选中的地方。每答对一题，词牌都会换位置。</p></div>
 <div class="ribbon"><strong>${pal().alias}</strong><span>羁绊 ${b} / 6</span><span>${P().trail?'本章已完成':'完成 +15 XP'}</span></div>
 <p class="bodycopy">${next}</p>${row(button('close','稍后再来','close'),continueBtn('trail-begin','进入寻词'))}`)
}
function beginRun(){
 dismiss(false);trail=makeTrail(C());stage.refresh()
 stage.keys.clear();stage.path=[];stage.action=null
 document.body.classList.add('tracking');runBoard()
}
const trailQuestion=()=>trails[C().id][trail.asked[trail.index]]
function runBoard(){
 if(!trail)return
 const {index,locations}=trail,c=C()
 toolbar()
 const slots=[...c.steps,c.bonus]
 $('#objectives').innerHTML=`<div class="task run-count">${ic('star')}<span><strong>伙伴寻词 · ${index+1} / 4</strong>${pal().name}</span></div>`
 $('#foot').innerHTML=`<div id="run-clue" role="status" lang="en">${trailQuestion()[0].replace('___','<em>____</em>')}</div><div class="group">${round('trail-hear','sound','听句子')+round('trail-tip','lamp','中文提示')+round('trail-exit','close','退出寻词')}</div>`
 const pins=$('#pins')
 pins.className=''
 pins.innerHTML=locations.map((k,i)=>button('spot',`<span lang="en">${slots[k].word}</span>`,null,'pin term',`data-i="${i}" aria-label="${slots[k].word}"`)).join('')
 stage.placeMarkers()
 if(game.settings.sound)readRun()
}
function readRun(){
 if(!trail)return
 speak(C().id+'-trail'+trail.asked[trail.index],trailQuestion()[0].replace('___',' blank '),true)
}
function endRun(withMessage=false){
 if(!trail)return
 silence();clearRun();stage.action=null;stage.path=[];updateHud()
 if(withMessage)toast('已回到主线。打开背包，可以重新开始伙伴寻词。')
}
function answerRun(i){
 if(!trail||i>3)return
 const hit=trail.locations[i],expected=trail.asked[trail.index]
 if(hit!==expected){
 trail.miss=true;const wrong=[...C().steps,C().bonus][hit]
 const b=$('#pins button[data-i="'+i+'"]');if(b)b.classList.add('incorrect')
 toast(wrong.word+' 意为“'+wrong.gloss+'”。'+trailQuestion()[1],3100)
 return
 }
 silence()
 if(!trail.miss)trail.score++
 trail.index++;trail.miss=false
 if(trail.index===4){
 let score=trail.score,p=P(),first=!p.trail
 p.trail=true;clearRun();syncWorld()
 let b=bond(),award=first&&b===1?pal().name+' 加入队伍':first&&b===3?'伙伴换上了新装饰':first&&b===6?'赢得伙伴金冠':'伙伴寻词完成'
 const body=trails[C().id].map(([sentence],n)=>' <p class="line-review" lang="en">'+sentence.replace('___','<strong>'+[...C().steps,C().bonus][n].word+'</strong>')+'</p>').join('')
 sfx('goal');show('trail-result',head('medal',award,'Field mission · '+(first?'+15 XP':'Review'))+
 `<div class="ribbon"><strong>${score} / 4 首次选对</strong><span>${pal().name} · 羁绊 ${b} / 6</span></div><div class="recap-lines">${body}</div>`+
 row(button('trail-begin','换序重玩','star'),continueBtn('close','回到场景')))
 celebrate(19);return
 }
 sfx('goal')
 const old=trail.locations.join()
 trail.locations=trail.mix()
 if(old===trail.locations.join())trail.locations.push(trail.locations.shift())
 $('#toast').hidden=true
 runBoard()
}

function celebrate(count){
 if(stage.reduced)return
 const f=$('#confetti');f.innerHTML=Array.from({length:count},(_,j)=>`<i style="--x:${Math.random()*92-46}vw;--y:${Math.random()*100-36}vh;animation-delay:${Math.random()*.24}s;background:${['#76dfd1','#ffe08a','#ed9855','#eaf0ff'][j%4]}"></i>`).join('')
}
function wordbook(){
 const r=R(),s=total(game),weak=s.learned.filter(v=>v.weak&&!v.done)
 let report=`<div class="ribbon"><strong>${s.earned} / ${r.chapters.length*4} 词</strong><span>${s.clean} 词独立拼对</span><span>${weak.length} 词待巩固</span><span>${s.revised} 词已复习</span></div>`
 let cards=s.learned.map((v,k)=>`<button class="plain" data-act="entry" data-i="${k}">${ic(v.done?'check':v.weak?'lamp':'book')}<span><b>${v.word}</b><small>${v.gloss} · ${v.done?'已复习':v.weak?'待巩固':'已收录'}</small></span></button>`).join('')
 const cmds=s.learned.length?`<div class="inline" style="margin-bottom:16px">${weak.length?button('weak','复习易错词','lamp'):''}${button('recall','全部重拼','pen')+button('dictate','听写练习','sound','primary')}</div>`:''
 show('wordbook',head('book',r.title+' · 词册','My wordbook')+report+cmds+
 (cards?`<div class="inventory">${cards}</div>`:`<p class="bodycopy">解开物件的谜题后，目标词、发音和例句会保存在这里。</p>`)+row(continueBtn('close',isHome()?'返回选线':'回到场景')),'wide')
}
function beginReview(kind){
 let list=total(game).learned
 if(kind==='weak')list=list.filter(x=>x.weak&&!x.done)
 if(!list.length){wordbook();return}
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 review={index:0,score:0,list,listen:kind==='dictate',failed:false}
 openQuiz(list[0].i,list[0])
}
function nextReview(){
 let r=review;r.index++;r.failed=false
 if(r.index<r.list.length){openQuiz(r.list[r.index].i,r.list[r.index]);return}
 show('review-end',head('medal','复习完成','Practice report')+`<div class="result"><div class="vocab">${r.score} / ${r.list.length}</div><p class="bodycopy">独立拼对的词语已在词册中标记。复习不会改变冒险路线。</p></div>`+row(button('wordbook','回到词册','book'),continueBtn('close')))
 review=null
}
async function full(){
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement){
 if(document.exitFullscreen)await document.exitFullscreen();else await document.webkitExitFullscreen()
 }else{
 if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:'hide'})
 else if(document.documentElement.webkitRequestFullscreen)await document.documentElement.webkitRequestFullscreen()
 else throw Error('no fullscreen')
 try{if(screen.orientation?.lock&&matchMedia('(pointer:coarse)').matches)await screen.orientation.lock('landscape')}catch{}
 }
 }catch{toast('当前浏览器未开放全屏。横放手机即可继续游戏。')}
 toolbar()
}
function listen(){
 if(lastTrack){
 if(isPaused){
 if(spoken)spoken.play().catch(()=>{});else window.speechSynthesis?.resume()
 isPaused=false;document.body.classList.add('speaking')
 }else{
 if(spoken)spoken.pause();else window.speechSynthesis?.pause()
 isPaused=true;document.body.classList.remove('speaking')
 }
 const b=$('.voice-play');if(b)b.innerHTML=isPaused?ic('play')+'继续':ic('pause')+'暂停'
 }else if(mode==='radio')speak(C().id+'-radio',C().voice,true)
 else speak(C().id+'-note',C().diary,true)
}
document.addEventListener('click',e=>{
 if(e.target===veil){dismiss();return}
 let b=e.target.closest('button[data-act]');if(!b||b.disabled)return
 const a=b.dataset.act,i=Number(b.dataset.i)
 if(!['audio','listen','read-q','slow','submit','unlock','use'].includes(a))sfx('tap')
 switch(a){
 case 'profiles':profiles();break
 case 'select-profile':chooseProfile(i);break
 case 'reset-prompt':resetPrompt();break
 case 'reset-route':replayRoute();break
 case 'share':shareGame(Number.isInteger(i)?i:-1);break
 case 'copy-link':copyLink();break
 case 'trail':runBrief();break
 case 'trail-begin':beginRun();break
 case 'trail-hear':readRun();break
 case 'trail-tip':if(trail)toast(trailQuestion()[1]);break
 case 'trail-exit':endRun(true);break
 case 'order-read':speak(C().id+'-order',SPECIAL[C().id][0],true);break
 case 'gate-read':speak(C().id+'-gate',C().lock.tip,true);break
 case 'route':home(i);break
 case 'close':dismiss();break
 case 'home':home();break
 case 'help':help();break
 case 'toggleLabels':game.settings.labels=!game.settings.labels;save();if(!isHome())setPins();help();break
 case 'toggleFx':game.settings.ambient=!game.settings.ambient;save();help();break
 case 'audio':game.settings.sound=!game.settings.sound;if(!game.settings.sound)silence();save();toolbar();toast(game.settings.sound?'声音已开启':'声音已关闭',1100);break
 case 'full':full();break
 case 'start':if(total(game).finished&&isHome()&&mode!=='map'){routeMap();break}start();break
 case 'begin':dismiss();if(J()===0)toast('点物件调查，点地面走动，拖动画面转动视角。',2300);break
 case 'begin-radio':dismiss();documentView('radio');break
 case 'chapter':start(Number(b.dataset.j));break
 case 'next':start(J()+1);break
 case 'after':after();break
 case 'ending':ending();break
 case 'tasks':taskList();break
 case 'map':routeMap();break
 case 'spot':stage.inspect(i);break
 case 'locate':dismiss(false);stage.inspect(i);break
 case 'center':stage.refresh();break
 case 'radio':case 'note':documentView(a);break
 case 'other-note':case 'other-radio':documentView(a==='other-note'?'note':'radio',tabReturn);break
 case 'gate-radio':case 'gate-note':documentView(a==='gate-radio'?'radio':'note','gate');break
 case 'return-gate':tabReturn=null;dismiss(false);gate(false);break
 case 'listen':listen();break
 case 'slow':game.settings.slow=!game.settings.slow;save();b.classList.toggle('active',game.settings.slow);b.textContent=game.settings.slow?'0.75×':'1.0×';if(spoken)spoken.playbackRate=game.settings.slow?.746:1;break
 case 'transcript':$('#script').hidden=!$('#script').hidden;$('#radio-intro').hidden=!$('#script').hidden;b.innerHTML=ic('book')+($('#script').hidden?'查看原文':'隐藏原文');break
 case 'translate':$('#zh').hidden=!$('#zh').hidden;b.innerHTML=ic('globe')+($('#zh').hidden?'查看中文':'隐藏中文');if(!$('#zh').hidden)$('#zh').scrollIntoView({block:'nearest'});break
 case 'use':useItem(i);break
 case 'clear':enterLetter('reset');break
 case 'key':enterLetter(b.dataset.ch);break
 case 'space':enterLetter(' ');break
 case 'delete':enterLetter('backspace');break
 case 'read-q':readQuiz();break
 case 'hint':hint();break
 case 'submit':submit();break
 case 'bag':bag();break
 case 'choice':if(lockAttempt.length>=C().lock.order.length)lockAttempt=[];lockAttempt.push(C().lock.choices[i]);msgError='';gate(false);break
 case 'undo':lockAttempt.pop();msgError='';gate(false);break
 case 'reason':msgError=C().lock.reason;gate(false);break
 case 'unlock':tryLock();break
 case 'wordbook':wordbook();break
 case 'entry':{const w=total(game).learned[i];wordDetail(w.c,w.i);break}
 case 'weak':case 'recall':case 'dictate':beginReview(a);break
 case 'next-review':nextReview();break
 }
})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&trail){endRun(true);return}
 if(e.key==='Escape'&&!veil.hidden){e.preventDefault();dismiss();return}
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(mode==='quiz'||mode==='review'){
 if(e.target.id==='spelling'&&!e.target.readOnly)return
 if(/^[a-zA-Z]$/.test(e.key)||e.key===' '){e.preventDefault();enterLetter(e.key.toLowerCase())}
 if(e.key==='Backspace'){e.preventDefault();enterLetter('backspace')}
 if(e.key==='Enter'){e.preventDefault();submit()}
 }else if(mode==='success'&&e.key==='Enter'){e.preventDefault();dismiss()}
 else if(mode==='recall'&&e.key==='Enter'){e.preventDefault();nextReview()}
 else if(veil.hidden&&!isHome()){
 if(e.code==='KeyM')routeMap()
 if(e.code==='KeyB')bag()
 if(e.code==='KeyR'){if(trail)readRun();else documentView('radio')}
 if(e.code==='Digit1'||e.code==='Digit2'||e.code==='Digit3'||e.code==='Digit4')stage.inspect(Number(e.code.at(-1))-1)
 }
})
document.addEventListener('fullscreenchange',toolbar)
window.addEventListener('resize',()=>{sky();stage.resize()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();save()}})
home()
$('#loading').hidden=true
