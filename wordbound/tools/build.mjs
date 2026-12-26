import fs from 'node:fs'
import assert from 'node:assert/strict'
import {voyages,allItems,linesFor} from '../site/voyages.js'
import {routes} from '../site/quests.js'
import {trails} from '../site/trail.js'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const dest=path.resolve('public','wordbound')
const copy=(f,to)=>{fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(f,to)}
fs.mkdirSync(dest,{recursive:true})
const source=path.join(dir,'site')
for(const part of ['art','audio'])fs.cpSync(path.join(source,part),path.join(dest,part),{recursive:true})
for(const file of fs.readdirSync(source)){
 if(/^[a-z][a-z0-9-]+\.(?:js|css|svg|html)$/.test(file))copy(path.join(source,file),path.join(dest,file))
}
for(const file of ['three.core.js','three.module.js'])copy('node_modules/three/build/'+file,path.join(dest,'vendor',file))
copy('node_modules/three/LICENSE',path.join(dest,'vendor','LICENSE-three.txt'))
const read=file=>JSON.parse(fs.readFileSync(path.join(dest,file),'utf8'))
const frames=read('art/manifest.json'),voice=read('audio/manifest.json')
for(const f of frames.scenes){if(fs.statSync(path.join(dest,'art',f.name+'.webp')).size<5000)throw Error(f.name)}
for(const [name,c] of Object.entries(voice.clips)){if(fs.statSync(path.join(dest,'audio',name+'.mp3')).size!==c.bytes)throw Error(name)}
const chapters=routes.flatMap(r=>r.chapters)
const words=chapters.flatMap(c=>[...c.steps,c.bonus].map(s=>s.word))
const slugs=frames.scenes.map(scene=>scene.name)
const expected=[]
for(const r of routes){
 assert(slugs.includes('cover'+routes.indexOf(r)))
 for(const c of r.chapters){
 assert(slugs.includes(c.id))
 for(const v of ['radio','note','order','gate',...trails[c.id].flatMap((row,i)=>['q'+i,'use'+i,'trail'+i])])expected.push(c.id+'-'+v)
 }
 expected.push(r.chapters.at(-1).id+'-ending')
}
const districts=voyages.flatMap(v=>v.places)
for(const v of voyages){
 for(const p of v.places)assert(slugs.includes(p.id),'Missing render '+p.id)
 expected.push(...Object.keys(linesFor(v)))
 words.push(...allItems(v).map(x=>x.word))
}
assert.equal(slugs.length,chapters.length+routes.length+districts.length)
assert.equal(Object.keys(voice.clips).length,expected.length)
for(let k of expected)assert(voice.clips[k]?.duration>.3,'Missing recording '+k)
assert.equal(new Set(words).size,words.length,'Check for duplicate target words')
for(let item of ['index.html','style.css','app.js','world.js','engine.js','places.js','voyages.js','travel.js','buddy.js','trail.js','distance.js','devices.js','phone.svg',...routes.map(r=>r.id+'.svg')])assert(fs.statSync(path.join(dest,item)).size>0)
const playtime=Math.round(Object.values(voice.clips).reduce((s,v)=>s+v.duration,0))
fs.writeFileSync(path.join(dest,'release.json'),JSON.stringify({game:'Wordbound',routes:routes.map(r=>r.id),chapters:chapters.length,voyages:voyages.length,places:districts.length,words:words.length,voiceSeconds:playtime,source:process.env.GITHUB_SHA||'development',frames:frames.scenes.length,voices:Object.keys(voice.clips).length,renderer:frames.engine,version:frames.version}))
console.log('Wordbound',frames.engine,frames.version,frames.scenes.length,'renders,',Object.keys(voice.clips).length,'recordings')
