// Physical dials and glyphs. Answers always come from the two narrative sources.
const gold='#ffd076',blue='#75d6f2',white='#fff1cf',mint='#66e9cb',red='#ff937b'
function svg(markup,width=40){return '<svg class="device" viewBox="0 0 '+width+' 36" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+markup+'</svg>'}
const path=(d,c='currentColor',fill='none')=>'<path d="'+d+'" stroke="'+c+'" fill="'+fill+'"/>'
const dot=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+color+'" fill="'+color+'"/>'
const orbit=(x,y,r,col)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+col+'"/>'
const rect=(x,y,w,h,fill='none',s='currentColor',r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+s+'"/>'
const spin=(deg,mark)=>'<g transform="rotate('+deg+' 20 18)">'+mark+'</g>'
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function timeDial(t){
 const [h,m]=t.split(':').map(Number)
 return svg(orbit(20,18,15,gold)+range(12,i=>spin(i*30,path('M20 5v'+(i%3?1:2.6),white)))+
 spin(h*30+m/2,path('M20 18V11',white))+spin(m*6,path('M20 18V7',red))+dot(20,18,1.45,gold))
}
function pulse(times){
 return svg(range(4,i=>path('M'+(8+i*21)+' 3v30','#27445d'))+path('M2 18H96','#5e839d')+times.map(t=>{
 let x=5+t*3.8
 return path('M'+(x-2.6)+' 18l1 -7 1.7 19 1.9 -25 2 13',mint)
 }).join(''),100)
}
const bells=(c,tag=false)=>svg(path('M9 24c4-3 3-7 4-11 2-7 12-7 14 0 1 4 0 7 4 11H9Z',c,c)+path('M17 28 q3 4 6 0M18 7V5h4v2',gold)+path('M12 22h16','#283752')+(tag?path('M9 12l22 11',white):''))
export function face(id,j,label){
 switch(id){
 case 'post':{
 let fill=['#c74930','#259369','#286da5'][j]
 return svg(rect(8,3,24,30,fill,white,3)+rect(12,9,16,3,'#101d30',white,1)+dot(20,21,1.5,white)+path('M20 23v3M11 30h18',white))}
 case 'creek':case 'grotto':{
 let direction=id==='creek'?[90,0,-90][j]:[-90,0,90][j]
 return svg(orbit(20,18,15,'#7794b0')+spin(direction,path('M20 6l7 15-7-4-7 4z',gold,gold)+path('M20 17v12',white)))}
 case 'dock':return [
 svg(path('M3 25l6-12 5 4 5-10 9 14 3-5 6 9z',white,'#526889')+path('M3 30q4-3 8 0t8 0t8 0t8 0',blue)),
 bells(gold),svg(path('M7 23h26l-4 5H11z',white,white)+path('M15 22v-8l5-7 5 7v8M20 7V3',white)+path('M2 31q4-3 8 0t8 0t8 0t8 0',blue))][j]
 case 'market':return j?bells(j===1?blue:red):svg(path('M10 22l2-12q8-5 16 0l2 12Z',red,'#ab4541')+path('M4 22h32M11 17h18',white)+path('M6 24q14 6 28 0',red))
 case 'beacon':return svg(dot(6,18,3,gold)+range([1,3,5][j],i=>rect(13+5.2*i,8,2.6,20,gold,gold,1)))
 case 'archive':return svg(range(4,i=>rect(5,2+i*8,30,7,i===j?'#986129':'#223951',i===j?gold:'#6585a0',1)+path('M17 '+(5.4+i*8)+'h6',white)))
 case 'garden':return j<3?svg(path('M20 3Q9 16 9 22a11 11 0 0 0 22 0Q31 16 20 3z',blue)+range(1+j,i=>path('M15 '+(26-i*5)+'h10',blue))):svg(path('M17 7a3 3 0 0 1 6 0v13a7 7 0 1 1-6 0z',white)+dot(20,26,3,red)+path('M20 26V'+[17,13,6][j-3],red))
 case 'tram':case 'clock':return timeDial(label)
 case 'wind':return svg(path('M6 31V13L20 4l14 9v18H6Z',white)+path('M13 31V15h14v16',gold)+path('M28 24h-5m0 0h2',white)+path('M20 21v-9m-3 3 3-3 3 3',mint))
 case 'dome':return svg(orbit(20,18,15,'#537ca6')+'<g transform="translate(20 18) scale('+[1,.48,.78][j]+')">'+path('M0 -14L3 -3 13 0 3 3 0 14 -3 3 -13 0 -3 -3z',white,gold)+'</g>'+dot(32,7,.87,blue)+dot(8,27,.96,blue))
 case 'airlock':return [
 svg(path('M3 13l22-7 12 6v9l-22 9L3 23zM3 13l12 8v9m0-9 22-9',white)),
 svg(orbit(20,18,14,mint)+orbit(20,18,8,blue)+path('M11 11l3 2M29 25l-3-2',mint)),
 svg(path('M5 8l25-3 5 23L9 31z',gold)+range(4,i=>path('M'+(9+i*5)+' 11l3 15',white))+range(3,i=>path('M10 '+(15+i*4)+'l20 -3',white)))][j]
 case 'power':return svg(rect(3,9,31,18,'none',white)+rect(35,14,2,8,white,white)+range([6,5,4,2][j],i=>rect(6+i*4.42,12,2.23,12,mint,mint,0)))
 case 'sonar':return pulse([[3,9,15,21],[1,7,13,19],[2,8,10,23]][j])
 case 'reef':{
 let co=[gold,'#9baaff',red][j]
 return svg(path('M19 32V12M7 6v10l12 6 12-6V7M7 11l6-4M31 13l5-5M13 19l1-8M25 20V9M20 29l11-4 4-5M19 28l-9-2-5-5',co)+dot(19,9,2.7,co))}
 case 'vent':{
 let k=['#bb9bef',white,mint,'#9ed7fe',red][j]
 return svg(path('M13 5h14m-12 1v20a5 5 0 0 0 10 0V6',white)+rect(18,19,4,9,k,k)+path('M16 12h3m-3 3h2',white)+dot(21,16,1,k))}
 case 'vault':return j===1?pulse([1,7,13,19]):j===0?svg(path('M4 11l10-5 12 5 10-5v20l-10 5-12-5-10 5zm10-5v20M26 11v20',gold)+path('M8 22l8-7 8 6 7-9',blue)):svg(path('M20 31V8M8 31h24M11 31l9-21 9 21M14 16Q7 10 14 4M26 16q7-6 0-12',mint)+dot(20,8,2,white))
 default:return ''
 }
}
export function reading(c,attempt){
 if(!attempt.length)return ''
 if(c.id==='power'){
 const used=attempt.reduce((a,t)=>a+[6,5,4,2][c.lock.choices.indexOf(t)],0)
 return '已接入 '+used+' / 9 单位电量'+(used>9?'，超过电源容量。':'。')
 }
 if(c.id==='beacon')return '信号时长 '+attempt.reduce((a,t)=>a+parseInt(t),0)+' 秒。还可重复选择相同的时长。'
 if(c.id==='grotto')return '摇柄方向　'+attempt.map(v=>({Left:'←',Ahead:'↑',Right:'→'})[v]).join('　')
 if(c.id==='tram'){
 const t=Number(attempt[0].slice(2))+12
 return '预计抵达时间　6:'+String(t).padStart(2,'0')
 }
 if(c.id==='sonar')return '已调至 '+attempt[0]+' 频道。请核对原声与回声的时间差。'
 return ''
}
