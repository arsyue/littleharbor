// A distant horizon behind the miniature. Use a consistent seed when the phone rotates.
export function horizon(ctx,w,h,route,level){
 let m=level.split('').reduce((v,c)=>v+c.charCodeAt(0),47)
 const rnd=()=>((m=(1664525*m+1013904223)>>>0)/4294967296)
 const path=(points,colour,line=0)=>{
 ctx.beginPath()
 points.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y))
 if(line){ctx.lineWidth=line;ctx.strokeStyle=colour;ctx.stroke()}
 else{ctx.closePath();ctx.fillStyle=colour;ctx.fill()}
 }
 const circle=(x,y,r,colour)=>{ctx.beginPath();ctx.arc(x,y,r,0,6.284);ctx.fillStyle=colour;ctx.fill()}
 const grad=(x,y,xx,yy,colors)=>{
 let a=ctx.createLinearGradient(x,y,xx,yy);colors.forEach((col,i)=>a.addColorStop(i/(colors.length-1),col));return a
 }
 const haze=(x,y,r,colour)=>{let a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,colour);a.addColorStop(1,'rgba(40,118,169,0)');circle(x,y,r,a)}
 ctx.save();ctx.globalAlpha=.85
 if(route===0){
 let y=h*.73,yy=h*.625
 haze(w*.83,y,h*.56,'#ee946132')
 haze(w*.11,y,h*.71,'#7993c33b')
 for(let t=0;t<3;t++){
 const pts=[[0,h]]
 for(let j=0;j<=35;j++){let x=w*j/35;pts.push([x,yy+t*h*.039-h*(.099*rnd()+Math.cos(2*Math.PI*j/35)*.068)])}
 path(pts.concat([[w,h]]),['#20385cb0','#142d4ace','#10253de2'][t])
 }
 for(let j=0;j<94;j++){
 let x=w*rnd(),k=h*(.018+rnd()*.025),top=y-(.03+rnd()*.071)*h
 path([[x-k,top],[x,top-k*.7],[x+k,top],[x+k,y],[x-k,y]],'#091c31da')
 if(rnd()>.2){
 for(let q=0;q<3;q++)if(rnd()>.271)circle(x+(q-1)*k*.47,top+k*.41,Math.max(.65,h*.0026),'#ffca82b0')
 if(rnd()>.81)haze(x,top,h*.062,'#fdad4c48')
 }
 }
 path([[0,y],[w,y],[w,h],[0,h]],grad(0,y,0,h,['#1e4060','#10253c','#08172a']))
 for(let i=0;i<150;i++){let x=rnd()*w,v=y+rnd()*(h-y),d=(rnd()*.031+.001)*w
 path([[x,v],[x+d,v]],rnd()>.928?'#ffc0784b':'#7eadd02d',.4+rnd()*1.26)}
 if(level==='beacon'||level==='dock'||level==='grotto'){
 let x=w*.853,k=h*.098
 path([[x-k*.744,y-k*1.438],[x-k*.379,y-k*.208],[x+k*.157,y-k*.178]],'#accbe57d')
 path([[x-k*.603,y-k*.198],[x+k*.754,y-k*.198],[x+k*.563,y],[x-k*.462,y]],'#091927')
 circle(x+k*.331,y-k*.259,h*.005,'#ffbd70')
 }
 }else if(route===1){
 for(let j=0;j<136;j++){
 const t=j/135,x=w*t,y=h*(.221+.062*Math.cos(t*12+.4)+.031*Math.sin(t*21))
 let top=y-h*(.149+.073*Math.sin(t*16)+rnd()*.039)
 path([[x,y],[x+w/110,y+1],[x+w*.052,top-4],[x+w*.04,top]],grad(0,y,0,top,['#78fbd82b','#67bffc0e','#3cb7fe00']))
 }
 for(let j=0;j<3;j++){
 let y=h*(.625+.1*j),span=w/(9+j*3),hue=['#253a5f','#142847','#102038'][j]
 for(let i=0;i<16;i++){
 let x=i*span,H=h*(.12+.181*rnd())
 path([[x-span,y+.03*h],[x,y-H],[x+span,y+.03*h],[x+span,h],[x-span,h]],hue)
 path([[x-span*.31,y-H*.68],[x,y-H],[x+span*.26,y-H*.73],[x+span*.07,y-H*.812],[x-span*.039,y-H*.697],[x-.137*span,y-H*.783]],'#b7d7ed38')
 }
 }
 for(let i=0;i<112;i++){
 let x=w*rnd(),a=h*(.06+.157*rnd()),bottom=h*(.896+.106*rnd())
 for(let j=0;j<3;j++){let k=a*(.101+.036*j),y=bottom-a*(.94-j*.238)
 path([[x-k,y+a*.389],[x,y],[x+k,y+a*.389]],'#091b30')}
 }
 }else{
 let top=grad(0,0,0,h*.71,['#65ecd639','#8aedfd0c','#46cbf100'])
 for(let j=0;j<16;j++){
 let x=w*rnd(),t=rnd()*w*.087
 path([[x,0],[x+t,0],[x+t-w*.108,h*.717],[x-w*.264,h*.717]],top)
 }
 for(let j=0;j<92;j++){
 const x=w*rnd(),y=h*(.776+.312*rnd()),sz=(.013+rnd()*.042)*h
 path([[x-sz,y],[x+sz,y-sz*.22],[x+sz*.663,h],[x-sz*.771,h]],'#06243bb3')
 if(rnd()>.6){let a=h*(.038+rnd()*.113),col=rnd()>.55?'#1a657875':'#20778064'
 path([[x,y],[x-a*.18,y-.66*a],[x-.09*a,y-a]],col,sz*.193)
 for(let i of [-1,1])path([[x-.08*a,y-a*.33],[x+i*.322*a,y-a*.554],[x+i*.355*a,y-a*.779]],col,sz*.127)}
 }
 for(let j=0;j<56;j++){
 let x=w*rnd(),y=rnd()*h,r=h*(.0017+.009*rnd());ctx.beginPath();ctx.arc(x,y,r,0,6.284);ctx.strokeStyle='#90dbe537';ctx.lineWidth=.76;ctx.stroke()
 }
 if(['reef','vent','vault'].includes(level))for(let i of [0,1]){
 let x=(.873+.037*i)*w,y=(.344+.079*i)*h,k=(.16-i*.067)*h
 ctx.save();ctx.translate(x,y);ctx.scale(k,k)
 ctx.beginPath();ctx.moveTo(-.63,0);ctx.bezierCurveTo(-.69,-.247,-.138,-.247,.316,-.034);ctx.quadraticCurveTo(.523,.148,.754,-.21);ctx.quadraticCurveTo(.902,-.251,1,-.159);ctx.quadraticCurveTo(.732,-.104,.622,.157);ctx.quadraticCurveTo(.934,.196,.921,.246);ctx.lineTo(.549,.187);ctx.bezierCurveTo(.258,.14,-.439,.313,-.63,0);ctx.fillStyle='#061e36bb';ctx.fill()
 path([[-.17,.116],[.067,.318],[.121,.297],[.014,.066]],'#071d37bd');ctx.restore()
 }
 }
 ctx.restore()
}
