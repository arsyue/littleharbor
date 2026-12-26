import * as T from './vendor/three.module.js'
/* Small triangle rasterizer for devices where WebGL is unavailable, and reproducible scene checks. */
export function paintWorld(root,camera,w,h,advanced=false){
 root.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 const pv=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const matrix=new T.Matrix4(),normal=new T.Matrix3(),u=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const key=new T.Vector3(-.46,.86,.69).normalize(),rim=new T.Vector3(.53,.43,-.74).normalize()
 const pixels=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h).fill(9)
 let elements=[]
 root.traverseVisible(o=>{if(o.isMesh&&!o.userData.skipRaster) elements.push(o)})
 const s=advanced?1024:0
 const smap=new Float32Array(s*s).fill(10)
 const cam=new T.OrthographicCamera(-7,7,7,-7,.1,42);cam.position.copy(key).multiplyScalar(17);cam.lookAt(0,0,0);cam.updateMatrixWorld(true)
 const sun=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const toSun=sun.clone().multiply(pv.clone().invert()).elements
 function draw(tr,ds,W,H,shadow){
 for(const o of elements){
 const pos=o.geometry.getAttribute('position'),idx=o.geometry.index?.array
 if(!pos||o.material.transparent&&o.material.opacity<.5)continue
 const len=idx?idx.length:pos.count
 matrix.multiplyMatrices(tr,o.matrixWorld)
 normal.getNormalMatrix(o.matrixWorld)
 const vs=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){a.fromBufferAttribute(pos,i).applyMatrix4(matrix);vs[i*3]=(a.x+1)*W*.5;vs[i*3+1]=(1-a.y)*H*.5;vs[i*3+2]=a.z}
 let mat=o.material,base=mat.color,em=mat.emissiveIntensity||0
 for(let i=0;i<len;i+=3){
 const ia=(idx?idx[i]:i)*3,ib=(idx?idx[i+1]:i+1)*3,ic=(idx?idx[i+2]:i+2)*3
 const x=vs[ia],y=vs[ia+1],z=vs[ia+2],bx=vs[ib],by=vs[ib+1],cx=vs[ic],cy=vs[ic+1]
 const dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,den=dx*ey-dy*ex
 if(den>-.0001)continue
 const x0=Math.max(0,Math.floor(Math.min(x,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(x,bx,cx)))
 const y0=Math.max(0,Math.floor(Math.min(y,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(y,by,cy)))
 let R,G,B
 if(!shadow){
 a.fromBufferAttribute(pos,ia/3);b.fromBufferAttribute(pos,ib/3);c.fromBufferAttribute(pos,ic/3)
 n.crossVectors(u.subVectors(b,a),v.subVectors(c,a)).applyMatrix3(normal).normalize()
 const l=Math.max(0,n.dot(key)),q=Math.max(0,n.dot(rim)),amb=(1+n.y)*.122
 R=255*Math.pow(Math.min(1,base.r*(.538+amb+l*.858+q*.196+em)),.47)
 G=255*Math.pow(Math.min(1,base.g*(.576+amb+l*.71+q*.34+em)),.47)
 B=255*Math.pow(Math.min(1,base.b*(.785+amb+l*.401+q*.575+em)),.47)
 }
 for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){
 const xx=X+.5-x,yy=Y+.5-y,k=(xx*ey-yy*ex)/den,t=(yy*dx-xx*dy)/den
 if(k<-.0001||t<-.0001||t+k>1.0001)continue
 const zz=z+(vs[ib+2]-z)*k+(vs[ic+2]-z)*t,off=Y*W+X
 if(zz>ds[off])continue
 ds[off]=zz;if(shadow)continue
 let shade=1
 if(s&&!em){
 let A=(X+.5)*2/W-1,D=1-(Y+.5)*2/H,f=toSun
 let sx=Math.floor((A*f[0]+D*f[4]+zz*f[8]+f[12]+1)*s*.5),sy=Math.floor((1-A*f[1]-D*f[5]-zz*f[9]-f[13])*s*.5),sz=A*f[2]+D*f[6]+zz*f[10]+f[14]
 if(sx>0&&sx<s-1&&sy>0&&sy<s-1)for(let o of [-1,0,1])for(let h of [-1,0,1])if(smap[(sy+h)*s+sx+o]<sz-.00188)shade-=.027
 }
 pixels[off*4]=R*shade;pixels[off*4+1]=G*shade;pixels[off*4+2]=B*(.32+.68*shade);pixels[off*4+3]=255
 }
 }
 }
 }
 if(advanced)draw(sun,smap,s,s,true)
 draw(pv,depth,w,h,false)
 return pixels
}
