import sharp from 'sharp'
import jsQR from 'jsqr'
import assert from 'node:assert/strict'
for(let id of ['phone','harbor','ridge','ocean']){
 const {data,info}=await sharp('public/wordbound/'+id+'.svg').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const qr=jsQR(new Uint8ClampedArray(data),info.width,info.height)
 assert.equal(qr?.data,'https://arsyue.github.io/littleharbor/wordbound/'+(id==='phone'?'':'?route='+id))
 console.log('QR PASS',id,qr.data)
}
