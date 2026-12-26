import fs from 'node:fs'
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
fs.writeFileSync(path.join(dest,'release.json'),JSON.stringify({game:'Wordbound',source:process.env.GITHUB_SHA||'development',frames:frames.scenes.length,voices:Object.keys(voice.clips).length,renderer:frames.engine,version:frames.version}))
console.log('Wordbound',frames.engine,frames.version,frames.scenes.length,'renders,',Object.keys(voice.clips).length,'recordings')
