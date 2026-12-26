import {emptyTrip,recoverTrip} from './travel.js'
import {voyages} from './voyages.js'
import {routes} from './quests.js'
export const SPECIAL={
 post:['Thread the loose end through the hook. Then attach the tool that attracts iron.','把绳端放到挂钩上，再装上能吸铁的工具。',[1,0],'rope','magnet'],
 creek:['Lay the material across the gap. Then use the tool to drive the nails in.','先铺上材料，再用工具敲钉子。',[0,1],'wood','hammer'],
 dock:['Check which way is north before you put anything into the water.','先确定北方，再把船桨伸入水中。',[1,0],'compass','oar'],
 market:['Put down the woven container. Then fill it with food from the baker.','先放下编织的容器，再往里面装面包师给你的食物。',[0,1],'basket','bread'],
 grotto:['Switch on the light before studying the route.','先打开照明工具，再研究路线。',[0,1],'torch','map'],
 wind:['Check how fast the air is moving before you record where it comes from.','先检查气流有多快，再记录来向。',[1,0],'speed','direction'],
 clock:['Hang the brass piece first. Then listen for the regular pattern.','先挂好黄铜重物，再听稳定的节拍。',[1,0],'weight','rhythm'],
 reef:['Establish that conditions are stable before examining how many animals are present.','先检查环境条件是否稳定，再看动物的数量。',[1,0],'constant','abundance'],
 vent:['Check for impurities before you establish a reference for later comparisons.','先排查杂质，再建立后续比较的基准。',[0,1],'contamination','baseline'],
 beacon:['Install the part that reflects light. Fill the empty tank afterwards.','先装能反光的部件，随后加满燃料。',[1,0],'mirror','oil'],
 archive:['Find the correct page number before examining its tiny marks.','先找页码，再观察细小的痕迹。',[0,1],'index','lens'],
 garden:['First read the air in degrees. Only then check how much water the soil holds.','先读空气的温度，再检查土壤中的水分。',[1,0],'temperature','moisture'],
 tram:['Fit the grooved wheel before testing the force on the cable.','先装有凹槽的轮子，再检查钢索所受的拉力。',[0,1],'pulley','tension'],
 dome:['Predict the comet’s path. Then set the direction of the telescope in degrees.','先预测彗星走的路径，再按度数设定望远镜的方向。',[1,0],'orbit','angle'],
 airlock:['Treat the damaged metal before fitting a seal that bends.','先处理金属受损处，再装可弯曲的密封件。',[0,1],'corrosion','flexible'],
 power:['Protect the exposed cable before connecting the storage module.','先保护裸露电缆，再接上储能模块。',[1,0],'insulation','capacity'],
 sonar:['Suppress the unwanted signals. Then check the number of cycles per second.','先排除无关干扰，再测量每秒振动次数。',[1,0],'interference','frequency'],
 vault:['Keep the original sample intact. Only after that should you seek supporting evidence.','先确保原始录音完好，再寻找独立证据。',[0,1],'preserve','corroborate']
}
export const transitions={
 creek:'你展开船长的信，纸上那幅风车的速写恰好和眼前的景色重合。',
 dock:'检票钳咔哒一响。船票背面印着一句话，“Follow the bell.”',
 market:'刚刚靠岸，一只小海鸥竟然叼走了你的灯塔门卡。它钻进了热闹的夜市。',
 grotto:'Salt 腿上的红铃铛轻轻响了两声。往岩洞深处看，有一道快要熄灭的光。',
 wind:'你用观测室钥匙打开山顶的第一道铁门。屋顶被风掀开了，通往钟楼的路还能走吗？',
 clock:'你把校时柄插进齿轮箱。一旁挂着一排时钟，每一只都指向不同的时刻。',
 reef:'耳机里又响起幼鲸的叫声。潜艇滑过珊瑚林，追踪它们停留过的地方。',
 vent:'按照靛蓝水域的坐标，你找到了那根细线。它是一根长满贝壳的观测电缆。',
 beacon:'门卡滑进铜槽，打开了塔顶的最后一扇门。',
 garden:'你用通行证打开了温室的玻璃门。玻璃上凝着细小的水珠。',
 tram:'星莲里找到的齿轮嵌进缆车传动箱。快看旁边的张力表。',
 dome:'观测室的钥匙转了一圈，穹顶缓缓打开，第一颗星出现了。',
 power:'你刷开舱门。备用电源的红灯一闪一闪，空气中有轻微的电流声。',
 sonar:'声呐模块接入水听器。耳机里有三条声轨，听起来几乎一模一样。',
 vault:'双源录音匣插入档案终端。请检查两个来源，决定能否把航道建议发往海面。'
}
export const keyName='wordbound.adventure.1'
export function newChapter(){return {mask:0,applied:0,secret:false,trail:false,cleared:false,radio:false,note:false,visits:0,failures:0,hints:{},errors:{},uses:{}}}
export function newGame(){return {ver:1,route:0,trips:voyages.map(emptyTrip),settings:{sound:true,slow:false,ambient:true,labels:true},paths:routes.map(r=>({current:0,levels:Object.fromEntries(r.chapters.map(c=>[c.id,newChapter()]))})),reviewed:{},badges:{}}}
export function restore(raw){
 let dest=newGame()
 if(!raw)return dest
 try{
 const data=JSON.parse(raw);if(data.ver!==1||!Array.isArray(data.paths))return dest
 if([0,1,2].includes(data.route))dest.route=data.route
 for(let k of Object.keys(dest.settings))if(typeof data.settings?.[k]==='boolean')dest.settings[k]=data.settings[k]
 for(let i=0;i<routes.length;i++){
 dest.trips[i]=recoverTrip(data.trips?.[i],voyages[i])
 let q=dest.paths[i],p=data.paths[i],prev=true
 if(!p)continue
 for(const chapter of routes[i].chapters){
 const a=p.levels?.[chapter.id];if(!a||!prev)break
 const b=q.levels[chapter.id]
 b.mask=[0,1,2,3,7].includes(a.mask)?a.mask:0
 b.applied=b.mask===7?3:b.mask===3?(a.applied&3):0
 b.secret=!!a.secret;b.trail=a.trail===true&&b.secret&&b.mask===7;b.cleared=!!a.cleared&&b.mask===7
 b.radio=!!a.radio;b.note=!!a.note;b.visits=Number(a.visits)||0;b.failures=Number(a.failures)||0
 for(const s of [...chapter.steps,chapter.bonus]){const w=s.word
 b.hints[w]=Math.min(3,Math.max(0,Number(a.hints?.[w])||0));b.errors[w]=Math.max(0,Number(a.errors?.[w])||0)
 if(a.uses?.[w]&&[w,...s.accept].includes(a.uses[w]))b.uses[w]=a.uses[w]
 if(data.reviewed?.[w])dest.reviewed[w]=true
 }
 prev=b.cleared
 }
 if(Number.isInteger(p.current)&&p.current>=0&&p.current<routes[i].chapters.length&&unlocked(dest,i,p.current))q.current=p.current
 if(data.badges?.[i])dest.badges[i]=true
 }
 }catch{}
 return dest
}
export function unlocked(game,r,j){return j===0||!!game.paths[r].levels[routes[r].chapters[j-1]?.id]?.cleared}
export function total(game,ri=game.route){
 let earned=0,completed=0,bonds=0,secret=0,mistakes=0,clean=0,revised=0,xp=0
 let learned=[]
 const route=routes[ri]
 route.chapters.forEach((c,j)=>{
 const p=game.paths[ri].levels[c.id]
 for(const [i,s] of [...c.steps,c.bonus].entries()){
 if(i===3?!p.secret:!(p.mask&(1<<i)))continue
 const weak=p.errors[s.word]>0||p.hints[s.word]>0
 const done=!!game.reviewed[s.word]
 learned.push({...s,i:i===3?4:i,j,c,weak,done,answer:p.uses[s.word]||s.word})
 earned++;xp+=10;if(!weak){clean++;xp+=5}
 if(done){xp+=5;revised++}
 }
 if(p.cleared){completed++;xp+=30}
 if(p.secret){secret++;xp+=10}
 if(p.trail){bonds++;xp+=15}
 mistakes+=Object.values(p.errors).reduce((a,b)=>a+b,0)
 })
 return {earned,completed,bonds,secret,mistakes,clean,revised,xp,learned,level:Math.min(17,1+Math.floor(xp/50)),finished:completed===route.chapters.length}
}
export const cleanInput=s=>String(s).normalize('NFKC').trim().toLowerCase().replace(/[.?!,。！？]/g,'').replace(/\s+/g,' ')
export function distance(a,b){
 let u=Array.from({length:a.length+1},(_,i)=>[i]);u[0]=Array.from({length:b.length+1},(_,j)=>j)
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
 u[i][j]=Math.min(u[i-1][j]+1,u[i][j-1]+1,u[i-1][j-1]+Number(a[i-1]!==b[j-1]))
 if(i>1&&j>1&&a[i-2]===b[j-1]&&a[i-1]===b[j-2])u[i][j]=Math.min(u[i][j],u[i-2][j-2]+1)
 }
 return u[a.length][b.length]
}
// A near miss can be a vocabulary distinction, even when the spelling is flawless.
const contrasts={
 pull:{lift:'lift 是向上提。这里请写出 push 的反义词。',raise:'raise 表示抬高，这里找 push 的反义词。'},
 oar:{oars:'题目只要一支桨。去掉表示复数的字母。'},
 index:{catalogue:'目录列出馆藏或商品。这里要找书后按主题列出页码的部分。',directory:'这个词常指名录。想一想书后带页码的主题表。'},
 lens:{magnifier:'这是整件放大工具，题目要的是里面的弯曲玻璃。','magnifying glass':'放大镜是一件工具，题目问相机和放大镜里共有的玻璃部件。'},
 moisture:{humidity:'humidity 常指空气湿度，这里说的是土壤中留存的水分。',water:'方向对了。请用一个表示物体含有少量水分的名词。'},
 temperature:{heat:'heat 表示热量。摄氏度用来衡量冷热程度，试试另一个名词。'},
 speed:{velocity:'velocity 包含方向信息。这件仪器只测量快慢。'},
 weight:{mass:'mass 表示质量。这里需要挂在链子上的一块重物。'},
 accurate:{precise:'precise 强调多次读数彼此接近。题目强调读数符合真实值。'},
 rhythm:{tempo:'tempo 强调快慢。这里要找的是声音重复的规律。'},
 corrosion:{rust:'rust 通常指铁锈。题目需要适用于多种金属的上位词。',oxidation:'oxidation 指氧化过程。重点是环境造成的金属损坏。'},
 insulation:{'insulating material':'意思接近。请把 insulate 变成一个名词。'},
 interference:{noise:'noise 是噪声，题目需要 interfere 的名词形式。',disturbance:'请按要求用 interfere 的名词形式。'},
 abundance:{number:'数量的方向对了。这个生态学词还可以表示丰富。',population:'population 指种群。这里要用也表示丰富的数量名词。'},
 distinguish:{tell:'tell 要和 apart 或 the difference 搭配。请填一个能接 between 的区分动词。'},
 isolate:{identify:'identify 只是识别。还需要把目标信号单独分离出来。',distinguish:'你已经能分辨信号。现在要把它从噪声中单独取出。'},
 infer:{imply:'说话者暗示是 imply。听者根据证据推断，用另一个词。'},
 release:{break:'break 是打破。这里的 brake 指制动器，需要解除制动。'}
}
export function solve(progress,chapter,i,text){
 if(![0,1,2,4].includes(i))return {ok:false,msg:'先选择一个可以调查的物件。'}
 if(i===2&&progress.applied!==3)return {ok:false,msg:'先使用两件道具。'}
 let item=i===4?chapter.bonus:chapter.steps[i],answer=cleanInput(text)
 if(!answer)return {ok:false,msg:'请先拼出一个英文单词。'}
 let word=item.word
 if(![word,...item.accept].includes(answer)){
 progress.errors[word]=(progress.errors[word]||0)+1
 const near=[word,...item.accept].map(w=>[w,distance(answer,w)]).sort((a,b)=>a[1]-b[1])[0]
 let msg='再找找线索里描述的特征，可以听一次慢速。'
 if(Object.hasOwn(contrasts[word]||{},answer))msg=contrasts[word][answer]
 else if(near[1]===1){
 const w=near[0],at=w.split('').findIndex((x,j)=>answer[j]!==x)
 msg=answer.length<w.length?'还差一个字母，看看第 '+(at+1)+' 位。':answer.length>w.length?'多了一个字母，再检查一下拼写。':'很接近了，检查第 '+(at+1)+' 个字母和前后顺序。'
 }else if(near[1]===2&&answer.length>=4)msg='拼写很接近。还有两处需要调整。'
 else if(chapter.steps.some(s=>s.word===answer))msg='这个词在本关有用，再想想它适合哪件物品。'
 return {ok:false,msg}
 }
 const already=i===4?progress.secret:!!(progress.mask&(1<<i))
 if(i===4)progress.secret=true
 else progress.mask|=1<<i
 progress.uses[word]=answer
 return {ok:true,answer,variant:answer!==word,xp:already?0:10+(!progress.errors[word]&&!progress.hints[word]?5:0)+(i===4?10:0)}
}
export function applyObject(p,c,j){
 if((p.mask&3)!==3||p.applied===3)return false
 let order=SPECIAL[c.id][2],right=order[p.applied===0?0:1]
 if(j!==right)return false
 p.applied|=1<<j
 return true
}
export function openLock(p,c,attempt){
 if(p.mask!==7||!p.note||!p.radio)return false
 const valid=attempt.length===c.lock.order.length&&attempt.every((s,i)=>s===c.lock.order[i])
 if(valid)p.cleared=true
 else p.failures++
 return valid
}
