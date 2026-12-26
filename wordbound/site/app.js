import {voyages} from './voyages.js'
import {found,crafted,ready,known,recordReply,canLearn,handOver,decide,tripView,tripGoal} from './travel.js'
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
 const sum=k=>all.reduce((s,o)=>s+o[k],0),extras=g.trips.reduce((n,q,i)=>n+known(q,voyages[i]).length,0),played=g.trips.some(q=>q.started)||g.paths.some(p=>Object.values(p.levels).some(a=>a.visits))
 return button('select-profile',`<span>${ic(n===profile?'check':'compass')} 档案 ${num(n+1)}</span><strong>${played?sum('completed')+' 章 · '+(sum('earned')+extras)+' 词':'新旅程'}</strong><small>${played?routes[g.route].title+' · '+sum('xp')+' XP':'使用独立进度'}</small>`,null,'profile-item '+(profile===n?'active':''),`data-i="${n}"`)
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
 `<div class="story bodycopy">这会清空档案 ${num(profile+1)} 内「${R().title}」的章节进度、词册和伙伴记录，无法撤销。特别篇、另两条路线与其他档案会保留。</div>`+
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
let special=false,selected=null,lockAttempt=[],mode='',quizIndex=null,currentQuiz=null,review=null,whichNote='',onExit=null,asmError='',msgError='',quizRetry=0,started=0,lastChoice=-1,tabReturn=null,celebration=0,keyboardMode=false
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
 if(!isHome())horizon(ctx,w,h,game.route,special?place().id:C().id)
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
 if(special)return tripToolbar(audio,full)
 $('#tools').innerHTML=(isHome()?round('share','qr','手机扫码')+round('help','help','玩法说明'):round('map','map','章节地图'))+audio+full+(isHome()?'':round('help','gear','设置与玩法'))
 $('#brand').innerHTML=isHome()?`<button data-act="profiles" class="switcher" title="切换冒险档案" aria-label="切换冒险档案"><span class="signet">${ringstar()}</span><span class="logotype">WORD ATLAS<span>冒险档案 · ${num(profile+1)}</span></span><small>${num(profile+1)}</small></button>`:round('home','home','选择路线')+`<button class="chapter-label" data-act="map"><strong>${C().title}</strong><small>${R().title} · 第 ${J()+1} / ${R().chapters.length} 章</small></button>`
}
function home(route=game.route){
 leaveTrip()
 clearRun()
 dismiss(false);game.route=route;selected=null;review=null
 document.body.dataset.screen='home';document.body.dataset.route=route;$('#home').hidden=false;hud.hidden=true;$('#pins').innerHTML='';$('#walkmark').hidden=true
 $('#routes').innerHTML=routes.map((r,i)=>`<button data-act="route" data-i="${i}" class="route ${i===route?'selected':''}" aria-pressed="${i===route}"><span class="sigil">${ic(r.icon)}</span><div><strong>${r.title}</strong><small>${r.level}  ·  ${r.band}</small></div><span class="indicator"></span></button>`).join('')
 const s=total(game)
 const begun=Object.values(ref().levels).some(p=>p.visits>0)
 $('#enter').innerHTML=button('start',s.finished?'重温旅程':begun?'继续冒险':'开始冒险','compass','primary')+(begun?button('map','','map','plain','title="章节地图" aria-label="章节地图"'):'')
 $('#caption').innerHTML=`<div>${ic('star')}${R().en.toUpperCase()}${ic('star')}</div><small>${begun?'已完成 '+s.completed+' / '+R().chapters.length+' 章 · 收集 '+s.earned+' 词':R().chapters.length+' 个章节  ·  '+R().chapters.length*4+' 个目标词'}</small>`
 $('#caption').innerHTML+=tripHome()
 save();sky();toolbar();stage.sleep=false;stage.show(route);artCover(route)
}
function setPins(){
 if(special)return tripPins()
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
 dy=Math.max(wide?49:61,Math.min(h-(special?wide?68:130:trail?wide?75:150:wide?47:119),y));dx=Math.min(w-hw,Math.max(hw,x))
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
 leaveTrip()
 clearRun()
 if(!unlocked(game,game.route,j)){toast('先完成前一章。');return}
 dismiss(false);review=null;selected=null;started=Date.now();ref().current=j;P().visits++;save()
 document.body.dataset.screen='play';document.body.dataset.route=game.route;hud.hidden=false;$('#home').hidden=true
 $('#walkmark').hidden=true;stageRoot.classList.remove('art-loaded','hand');stage.sleep=false
 sky();stage.show(game.route,C(),P());updateHud()
 if(showIntro&&P().visits===1)intro()
 else if(showIntro)toast('已回到「'+C().title+'」')
}
function syncWorld(){if(special)return tripRender();save();stage.show(game.route,C(),P(),true);updateHud()}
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
 if(special)lines.splice(0,3,['radio','先认识这里的人','点名字听英语，选择一句符合情境的回应。再点桌上的手记，读出线索。'],['map','在三地往返','点下方地名即可出发。在两地分别找齐物品，按照对方的英文要求互换材料。'],['gear','把成品带回起点','完成两件成品，回到起点解决最后一个单词和推理机关。背包里可重读手记。'])
 show('help',head('compass','冒险指南','Field guide')+
 `<div class="list">${lines.map(([i,h,t])=>`<div>${ic(i)}<section><h3>${h}</h3><p class="bodycopy">${t}</p></section></div>`).join('')}</div>
 <div class="actions">${mini('toggleLabels',opts.labels?'物件名称已开':'物件名称已关','search',opts.labels)}${mini('toggleFx',opts.ambient?'音效已开':'音效已关','sound',opts.ambient)}${button('close','知道了','check','primary')}</div>`)
}
function routeMap(){
 if(special)return tripMap()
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
 if(special)return tripBag()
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
 if(special){if(!document.body.classList.contains('departing'))tripSpot(index);return}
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
 const c=check?.c||(special?place():C()),p=special?Q():ref().levels[c.id],s=check||(special?c.items[i]:i===4?c.bonus:c.steps[i])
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
 const s=currentQuiz,p=special?Q():P()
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
 const check=mode==='review',p=special?Q():P(),item=currentQuiz,i=quizIndex
 if(special&&!check&&!canLearn(p,V(),p.at,i))return
 const marks=special?Q().recalled:game.reviewed
 const result=check?{ok:cleanInput(el.value)===item.word,msg:'还没拼对，试试重听或查看提示。'}:special?solve({hints:p.hints,errors:p.errors,uses:p.uses,mask:0,applied:3},{steps:place().items},i,el.value):solve(p,C(),i,el.value)
 save()
 if(!result.ok){
 if(check&&review)review.failed=true
 const a=$('.answer');a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake')
 $('#feedback').textContent=result.msg
 if(!check&&p.errors[item.word]>=3&&!p.hints[item.word])hint(true)
 el.select();return
 }
 if(check){
 const first=!marks[item.word]
 if(!review.failed&&!quizRetry){marks[item.word]=true;review.score++}
 save();sfx('goal')
 show('recall',head('check','回顾成功',`${review.index+1} / ${review.list.length}`)+
 `<div class="result"><div class="vocab">${item.word}</div><div class="phrase">${item.gloss}</div><div class="example" lang="en">${item.usage}</div><div class="loottag">${review.failed||quizRetry?'已纠正，下次再试一次':first&&!special?'独立拼写 +5 XP':'独立拼写成功'}</div></div>`+row(button('read-q','听例句','sound'),continueBtn('next-review',review.index+1===review.list.length?'查看结果':'下一个词')),'',()=>{review=null;wordbook()})
 return
 }
 syncWorld();sfx('goal')
 const reward=special?'<div class="loottag">'+ic("star")+' '+(i===2?'获得'+V().products[Q().at-1]:known(Q(),V()).length+' / 8 词')+'</div>':`<div class="loottag">${ic('star')} +${result.xp} XP · ${item.product}</div>`
 const tip=result.variant?`<p class="sub">你输入的 ${esc(result.answer)} 也可以。本关收录的目标词是</p>`:''
 show('success',`<div class="result">${reward}${tip}<div class="vocab" style="margin-top:12px" lang="en">${item.word}</div>
 <div class="phrase">${item.gloss}</div><p class="example" lang="en">${item.usage}</p><p class="bodycopy">${item.after}</p></div>`+
 `<div class="actions center">${button('read-q','听例句','sound')}${special?'':trailButton()}${continueBtn('close','回到场景')}</div>`)
 celebrate(13)
 if(game.settings.sound)speak((special?place():C()).id+'-use'+(i===4?3:i),item.word+'. '+item.usage)
}
function readQuiz(){
 let reviewMode=mode==='review'||mode==='recall'
 let q=currentQuiz,idx=quizIndex===4?3:quizIndex,ex=mode==='success'||mode==='recall'||mode==='word'||reviewMode&&review?.listen
 let id=q.c?.id||(special?place():C()).id
 speak(id+(ex?'-use':'-q')+idx,ex?q.word+'. '+q.usage:q.prompt,true)
}
function wordDetail(c,i){
 const s=special?c.items[i]:i===4?c.bonus:c.steps[i];currentQuiz={...s,c};quizIndex=i
 const s1=special?Q():ref().levels[c.id]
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
 <div class="actions">${button('wordbook','复习词汇','book')+button('voyage','特别篇 · '+V().title,'star')+button('home','切换路线','compass','primary')}</div></div></div>`,'wide')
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
 const r=special?V():R(),s=special?{learned:tripLearned()}:total(game)
 if(special)Object.assign(s,{earned:s.learned.length,clean:s.learned.filter(x=>!x.weak).length,revised:s.learned.filter(x=>x.done).length})
 const weak=s.learned.filter(v=>v.weak&&!v.done)
 let report=`<div class="ribbon"><strong>${s.earned} / ${special?r.places.reduce((n,p)=>n+p.items.length,0):r.chapters.length*4} 词</strong><span>${s.clean} 词独立拼对</span><span>${weak.length} 词待巩固</span><span>${s.revised} 词已复习</span></div>`
 let cards=s.learned.map((v,k)=>`<button class="plain" data-act="entry" data-i="${k}">${ic(v.done?'check':v.weak?'lamp':'book')}<span><b>${v.word}</b><small>${v.gloss} · ${v.done?'已复习':v.weak?'待巩固':'已收录'}</small></span></button>`).join('')
 const cmds=s.learned.length?`<div class="inline" style="margin-bottom:16px">${weak.length?button('weak','复习易错词','lamp'):''}${button('recall','全部重拼','pen')+button('dictate','听写练习','sound','primary')}</div>`:''
 show('wordbook',head('book',r.title+' · 词册','My wordbook')+report+cmds+
 (cards?`<div class="inventory">${cards}</div>`:`<p class="bodycopy">解开物件的谜题后，目标词、发音和例句会保存在这里。</p>`)+row(continueBtn('close',isHome()?'返回选线':'回到场景')),'wide')
}
function beginReview(kind){
 let list=special?tripLearned():total(game).learned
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
 if(a==='voyage'||a.startsWith('trip-')){tripClick(a,i,b);return}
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
 case 'entry':{const w=(special?tripLearned():total(game).learned)[i];wordDetail(w.c,w.i);break}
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
 if(special&&document.body.classList.contains('departing'))return
 if(special&&e.code==='KeyR'){stage.inspect(0);return}
 if(e.code==='KeyM')routeMap()
 if(e.code==='KeyB')bag()
 if(e.code==='KeyR'){if(trail)readRun();else documentView('radio')}
 if(e.code==='Digit1'||e.code==='Digit2'||e.code==='Digit3'||e.code==='Digit4')stage.inspect(Number(e.code.at(-1))-1)
 }
})
document.addEventListener('fullscreenchange',toolbar)
window.addEventListener('resize',()=>{sky();stage.resize()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();save()}})
// Three optional, non-linear stories share movement, the voice player and the spelling keyboard.
const V=()=>voyages[game.route], Q=()=>game.trips[game.route], place=()=>V().places[Q().at]
const gateTitles=['辨认小船','设置航线','选择水道']
const lastAction=['点亮河灯','放飞气球','开启闸门']
let tripTrack,flightTimer,tripAnswer=[],tripTries=0
function tripSpeak(key,line,auto=true){
 tripTrack=[key,line]
 if(auto)speak(key,line)
}
function tripAudio(translate=false){
 return '<div class="inline trip-audio">'+mini('trip-hear','听英语','sound')+mini('slow',game.settings.slow?'0.75×':'1.0×',null,game.settings.slow)+(translate?mini('translate','查看中文','globe'):'')+'</div>'
}
function tripHome(){
 const q=Q(),v=V()
 return button('voyage','<span><small>特别篇 · '+(q.cleared?'已完成':q.started?known(q,v).length+' / 8 词':'3 个地点')+'</small><strong>'+v.title+'</strong></span>'+ic('compass'),'star','expedition')
}
function tripToolbar(audio,full){
 $('#brand').innerHTML=round('home','home','选择路线')+button('map','<strong>'+place().title+'</strong><small>'+V().title+' · '+known(Q(),V()).length+' / 8 词</small>',null,'chapter-label')
 $('#tools').innerHTML=round('map','map','特别篇地图')+round('center','target','恢复视角')+audio+full+round('help','gear','设置与玩法')
}
function tripPins(){
 const q=Q(),v=V(),p=place(),i=q.at,hub=i===0,view=tripView(q,v)
 const action=p.items.at(-1)
 const next=!q.met[i]?0:!q.read[i]?4:!view.tasks[0]?1:!hub&&!view.tasks[1]?2:3
 const text={0:p.person.name,4:'手记',1:p.items[0].label,2:p.items[1].label,3:hub&&view.tasks[1]?gateTitles[game.route]:action.label}
 $('#pins').className=game.settings.labels?'':'quiet'
 $('#pins').innerHTML=stage.spots.map(({i:k,done})=>{
   const locked=k!==0&&k!==4&&(!q.met[i]||!q.read[i]||(k===3&&(hub?!ready(q,v):!(view.tasks[0]&&view.tasks[1]))))
   const type=done?'check':locked?'lock':['radio','search','search',hub?'key':'gear','note'][k]
   const classes='pin '+(done?'fixed ':locked?'locked ':next===k?'current ':'')+(k===0?'person':'')
   return button('spot','<b>'+ic(type)+'</b><span>'+text[k]+'</span>',null,classes,'data-i="'+k+'" aria-label="'+text[k]+(done?'，已完成':'')+'"')
 }).join('')
 stage.dirty=true;stage.placeMarkers()
}
function tripHud(){
 const q=Q(),v=V(),n=q.at
 toolbar()
 let task=tripGoal(q,v)
 if(n&&crafted(q,v,n))task=crafted(q,v,3-n)?'返回'+v.places[0].title:'去'+v.places[3-n].title
 $('#objectives').innerHTML=button('map',ic(q.cleared?'medal':'flag')+'<span><strong>'+ (q.cleared?'获得'+v.badge:'当前任务')+'</strong>'+task+'</span>',null,'task')
 const footer=v.places.map((p,i)=>button('trip-go','<span>'+p.title+'</span>',(i?crafted(q,v,i):q.cleared)?'check':null,'port'+(n===i?' active':''),'data-i="'+i+'" aria-current="'+(i===n?'location':'false')+'"')).join('')
 $('#foot').innerHTML='<div class="ports">'+footer+'</div><div class="group">'+button('bag','背包','bag','hudcmd')+button('wordbook','词册','book','hudcmd')+'</div>'
 tripPins()
}
function leaveTrip(){
 clearTimeout(flightTimer)
 document.body.classList.remove('journey','departing')
 special=false
}
function tripRender(keep=true){
 save();sky();stage.show(game.route,place(),tripView(Q(),V()),keep);tripHud()
}
function enterTrip(i=Q().at){
 const q=Q(),fresh=!q.started
 if(![0,1,2].includes(i))return
 leaveTrip();clearRun();dismiss(false);review=null;selected=null
 q.at=i;q.started=special=true
 document.body.dataset.screen='play';document.body.dataset.route=game.route
 document.body.classList.add('journey')
 hud.hidden=false;$('#home').hidden=true;$('#walkmark').hidden=true
 stageRoot.classList.remove('art-loaded','hand');stage.sleep=false
 tripRender(false)
 if(fresh)tripIntro()
}
function tripIntro(){
 const v=V(),p=place()
 show('trip-intro','<div class="entry"><div class="entry-art"><img src="'+art(p.id)+'" alt="'+p.title+'"></div><div><div class="kicker">'+v.english+'</div><h2>'+v.title+'</h2><p class="bodycopy">'+v.opening+'</p><p class="mission">'+v.goal+'</p>'+row(continueBtn('close','进入'+p.title))+'</div></div>','wide')
}
function tripMap(){
 const q=Q(),v=V()
 const cards=v.places.map((p,i)=>button('trip-go','<img src="'+art(p.id)+'" alt=""><strong>'+p.title+'</strong><small>'+tripGoal(q,v,i)+'</small><b>0'+(i+1)+'</b>'+(q.at===i?'<span class="corner">'+ic('compass')+'</span>':''),null,'chapter'+(q.at===i?' here':''),'data-i="'+i+'"')).join('')
 show('trip-map',head('map',v.title,q.cleared?'Complete · '+v.badge:v.english)+'<p class="bodycopy">'+v.goal+'</p><div class="trip-cards">'+cards+'</div><p class="sub">可随时往返。和每个人对话，翻阅手记，把材料带到另一处，再带两件成品回来。</p>'+row(button('bag','查看背包','bag'),q.cleared?continueBtn('trip-ending','查看结局'):continueBtn('close','继续探索')),'wide')
}
function tripSpot(k){
 const q=Q(),v=V(),p=place(),i=q.at
 if(k===0){tripTalk();return}
 if(k===4){tripNote(i);return}
 if(!q.met[i]||!q.read[i]){
   const need=q.met[i]?4:0
   const msg=need===4?'去桌边读手记':'先和 '+p.person.name+' 对话'
   show('need',head('lamp',msg,'First clue')+'<p class="bodycopy">'+(need===4?'手记记录了任务要求，也藏着最终机关的线索。':'听听对方需要什么，选一句合适的英文回应。')+'</p>'+row(button('locate',msg,'compass','primary','data-i="'+need+'"')))
   return
 }
 if(k===3){
   if(i===0){
     if(q.cleared){tripEnding();return}
     if(!ready(q,v)){tripBag();return}
     if(found(q,v,0,1)){tripGate(true);return}
   }else{
     if(!found(q,v,i,0)||!found(q,v,i,1)){
       let j=found(q,v,i,0)?1:0
       show('need',head('bag','先调查这两处','Local supplies')+'<div class="list">'+p.items.slice(0,2).map((x,l)=>button('locate',x.label+' · '+(found(q,v,i,l)?x.word:'还未调查'),found(q,v,i,l)?'check':'search','plain','data-i="'+(l+1)+'"')).join('')+'</div>'+row(button('locate','前往'+p.items[j].label,'compass','primary','data-i="'+(j+1)+'"')))
       return
     }
     if(!q.given[i]){tripTrade();return}
   }
 }
 const j=k===3?p.items.length-1:k-1
 if(!canLearn(q,v,i,j))return
 if(found(q,v,i,j))wordDetail(p,j)
 else openQuiz(j)
}
function tripTalk(){
 const p=place(),d=p.person,q=Q()
 if(q.met[q.at]){tripResponse(true);return}
 const choices=[0,1,2]
 for(let j=2;j>0;j--){const k=Math.floor(Math.random()*(j+1));[choices[j],choices[k]]=[choices[k],choices[j]]}
 show('trip-talk',head('radio',d.name,'Listen & respond')+'<div class="trip-columns"><section><p class="lang" lang="en">'+d.line+'</p>'+tripAudio(true)+'<p id="zh" class="translate" hidden>'+d.translation+'</p></section><div class="answers">'+choices.map((k,j)=>button('trip-answer','<b>'+('ABC'[j])+'</b><span lang="en">'+d.responses[k]+'</span>',null,'reply','data-i="'+k+'"')).join('')+'</div></div>','wide')
 tripSpeak(p.id+'-talk',d.line)
}
function tripResponse(ok){
 const p=place(),d=p.person,q=Q(),line=ok?d.reply:d.correction
 show('trip-reply',head(ok?'check':'lamp',d.name,ok?'Message received':'Listen again')+'<p class="lang" lang="en">'+line+'</p>'+tripAudio()+'<p class="sub">'+(ok?tripGoal(q,V()):'根据刚才的细节再选一次。')+'</p>'+row(ok?button('trip-repeat','重听问题','radio'):'',continueBtn(ok?'close':'trip-retry',ok?'继续探索':'再试一次')))
 tripSpeak(p.id+(ok?'-reply':'-wrong'),line)
}
function tripNote(i,back=null){
 const q=Q(),p=V().places[i]
 if(!back&&!q.read[i]){q.read[i]=true;tripRender()}
 if(!q.read[i])return
 show('trip-note',head('note',p.title+' · 手记',p.english)+'<p lang="en" class="lang">'+p.note+'</p>'+tripAudio(true)+'<p class="translate" id="zh" hidden>'+p.translation+'</p>'+row(continueBtn('close',back?'返回':'收好手记')),'',back)
 tripSpeak(p.id+'-journal',p.note)
}

function tripBag(){
 const v=V(),q=Q()
 const supplies=[1,2].map(i=>{
   const p=v.places[i]
   const detail=p.items.slice(0,2).map((w,k)=>found(q,v,i,k)?'<b lang="en">'+w.word+'</b> · '+(k===0?(q.given[3-i]?'已交给':'交给')+' '+v.places[3-i].person.name:crafted(q,v,i)?'已使用':'留在这里'):w.label+' · 待调查').join('<br>')
   return button('trip-go','<section><h3>'+p.title+' · '+v.products[i-1]+'</h3><p class="bodycopy">'+detail+'</p><p class="sub">'+tripGoal(q,v,i)+'</p></section>',crafted(q,v,i)?'check':'compass','','data-i="'+i+'"')
 }).join('')
 const notes=v.places.map((p,i)=>q.read[i]?button('trip-note',p.title,'note','mini','data-i="'+i+'"'):'').join('')
 show('trip-bag',head('bag','背包与手记',v.english)+'<div class="list">'+supplies+'</div><p class="story bodycopy">'+v.places[0].title+' · '+tripGoal(q,v,0)+'</p><div class="inline">'+(notes||'<span class="sub">翻开桌上的手记就能随时重读。</span>')+'</div>'+row(button('map','地图','map'),continueBtn('close')))
}
function tripTrade(){
 const v=V(),q=Q(),a=q.at,p=place(),w=v.places[3-a].items[0]
 const options=v.places.slice(1).flatMap(s=>s.items.slice(0,2)).filter(x=>q.uses[x.word])
 const items=options.map(x=>button('trip-offer',x.word,'bag','plain','data-word="'+x.word+'"')).join('')
 show('trip-trade',head('gear',p.items[2].label+' · '+p.person.name,'Choose an item')+'<p class="lang" lang="en">'+p.instruction+'</p>'+tripAudio(true)+'<p id="zh" class="translate" hidden>'+p.useHint+'</p><div class="inline materials">'+items+'</div><p id="trade-feedback" class="sub" role="status">'+(q.uses[w.word]?'根据请求选择材料。选错不会损失物品。':'还需要去'+v.places[3-a].title+'带回一件材料。')+'</p>'+row(button('trip-go','前往'+v.places[3-a].title,'compass','plain','data-i="'+(3-a)+'"')))
 tripSpeak(p.id+'-request',p.instruction)
}
function tripOffer(word){
 const q=Q(),v=V()
 if(!handOver(q,v,word)){
   save();$('#trade-feedback').textContent=place().person.name+' 摇了摇头。'+place().useHint
   return
 }
 save();sfx('goal');openQuiz(2)
}
function tripGate(fresh=false,message=''){
 const v=V(),f=v.finale
 if(fresh){tripAnswer=[];tripTries=0}
 const hints=v.places.map((p,i)=>button('trip-source',p.title,'note','mini','data-i="'+i+'"')).join('')
 const choices=f.options.map((x,i)=>button('trip-choice',x,null,'plain'+(tripAnswer.includes(i)?' active':''),'data-i="'+i+'"')).join('')
 const slots=f.order.map((_,i)=>'<div class="slot '+(tripAnswer[i]!=null?'filled':'')+'">'+(f.options[tripAnswer[i]]??num(i+1))+'</div>').join('')
 show('trip-gate',head('key',gateTitles[game.route],'Final decision')+'<p lang="en" class="lang">'+f.tip+'</p><div class="inline materials">'+choices+'</div><div class="slots">'+slots+round('trip-undo','backspace','撤回')+'</div><p class="'+(message?'detector':'sub')+'" role="status">'+(message||'按英文要求依次选两项。点下方的地名可查阅手记。')+'</p><div class="inline">'+hints+'</div>'+row(mini('trip-hear','听问题','sound'),tripTries>=2?mini('trip-hint','推理提示','lamp'):'',button('trip-launch',lastAction[game.route],'key','primary',tripAnswer.length===2?'':'disabled')),'lock-panel')
 tripSpeak(v.id+'-task',f.tip,fresh)
}
function tripLaunch(){
 if(!decide(Q(),V(),tripAnswer)){
   save();tripTries++;tripAnswer=[]
   tripGate(false,['再看看船旗的颜色和窗户数量。','选一个风速合适的时段。风从哪边吹来，气球会往哪边去？','先排除巢址太少的地方，再比较船流量和出发时间。'][game.route]);return
 }
 tripCinema()
}
function tripCinema(){
 const v=V()
 dismiss(false);Q().at=0;tripRender(false)
 sfx('goal');celebrate(22)
 if(stage.low||stage.reduced){tripEnding();return}
 document.body.classList.add('departing')
 $('#foot').innerHTML=button('trip-ending','查看结局','star','plain')
 stage.pause=false;stage.timeBase=performance.now()*.001
 flightTimer=setTimeout(()=>{if(special&&V()===v&&document.body.classList.contains('departing'))tripEnding()},3380)
}
function tripEnding(){
 const v=V(),q=Q(),f=v.finale
 clearTimeout(flightTimer);document.body.classList.remove('departing');tripHud()
 const precise=known(q,v).filter(x=>!(q.hints[x.word]||q.errors[x.word])).length
 show('trip-end',head('medal',v.title+' · '+v.badge,'Story complete')+'<div class="loottag">'+ic('star')+' 8 / 8 词 · '+precise+' 词独立拼对</div><p class="lang" lang="en">'+f.line+'</p><p class="bodycopy">'+f.end+'</p><p class="sub">'+f.reason+'</p>'+row(mini('trip-hear','听结局','sound'),!stage.low&&!stage.reduced?mini('trip-cinema','重看','play'):'',button('wordbook','复习词汇','book'),button('home','切换路线','compass','primary')))
 tripSpeak(v.id+'-final',f.line)
}
function tripLearned(){
 const q=Q()
 return V().places.flatMap(c=>c.items.map((x,i)=>({...x,c,i,weak:q.hints[x.word]||q.errors[x.word],done:!!q.recalled[x.word]}))).filter(x=>q.uses[x.word])
}
function tripClick(a,i,b){
 switch(a){
 case 'voyage':enterTrip();break
 case 'trip-go':enterTrip(i);break
 case 'trip-answer':{
   const ok=recordReply(Q(),game.route,i);save()
   if(ok){sfx('goal');tripRender()}
   tripResponse(ok);break
 }
 case 'trip-repeat':{
   const p=place()
   show('trip-repeat',head('radio',p.person.name,p.english)+'<p class="lang" lang="en">'+p.person.line+'</p>'+tripAudio(true)+'<p id="zh" class="translate" hidden>'+p.person.translation+'</p>'+row(continueBtn('close')),'',()=>tripResponse(true))
   tripSpeak(p.id+'-talk',p.person.line);break
 }
 case 'trip-retry':tripTalk();break
 case 'trip-hear':if(tripTrack)speak(...tripTrack,true);break
 case 'trip-note':tripNote(i,tripBag);break
 case 'trip-source':tripNote(i,()=>tripGate());break
 case 'trip-offer':tripOffer(b.dataset.word);break
 case 'trip-choice':if(tripAnswer.length===2)tripAnswer=[];tripAnswer.push(i);tripGate();break
 case 'trip-undo':tripAnswer.pop();tripGate();break
 case 'trip-hint':tripGate(false,V().finale.reason);break
 case 'trip-launch':tripLaunch();break
 case 'trip-ending':tripEnding();break
 case 'trip-cinema':tripCinema();break
 }
}

if(preset>=0&&new URLSearchParams(location.search).get('mode')==='voyage')enterTrip()
else home()
$('#loading').hidden=true
