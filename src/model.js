import * as T from 'three';
import {HDRLoader} from '../public/vendor/HDRLoader.js';
export {T};
let seed=871903;
export function rand(a=0,b=1){seed=(1664525*seed+1013904223)>>>0;return a+(b-a)*seed/4294967296}
export const choose=a=>a[Math.floor(rand(0,a.length))];
export function canvas(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function mat(color,roughness=.8,metalness=0,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extra})}
function textured(kind,base,size){
 const t=canvas(512,512,(g,w,h)=>{
 g.fillStyle=base;g.fillRect(0,0,w,h);
 if(['stone','paving','roof','marble','brick','earth'].includes(kind)){
  let rows={stone:12,paving:8,roof:20,marble:4,brick:24,earth:36}[kind],bh=h/rows,bw=kind==='earth'?180:kind==='roof'?18:kind==='marble'?125:bh*2.7;
  for(let row=0;row<rows;row++)for(let x=-(row%2)*bw*.5;x<w;x+=bw){
   g.fillStyle='rgba('+(rand()>.42?'255,245,219':'25,20,19')+','+rand(.025,.16)+')';g.fillRect(x+1,row*bh+1,bw-2,bh-2);
   g.fillStyle='rgba(25,20,19,.25)';g.fillRect(x,row*bh,bw,1);g.fillRect(x,row*bh,1,bh)
  }
 }
 if(kind==='glass'){const grd=g.createLinearGradient(0,0,240,512);grd.addColorStop(0,'#819294');grd.addColorStop(.42,'#bdc4b8');grd.addColorStop(.54,'#768b8e');grd.addColorStop(1,'#576b70');g.fillStyle=grd;g.fillRect(0,0,w,h);for(let n=0;n<16;n++){g.fillStyle='rgba(223,225,222,.18)';g.fillRect(n*32,0,1,512);g.fillStyle='#414b4a';g.fillRect(n*32,0,2,512);g.fillRect(0,n*64,w,2)}}
 if(kind==='marble')for(let k=0;k<55;k++){g.beginPath();let x=rand(-100,560),y=rand(-100,560);g.moveTo(x,y);for(let j=0;j<12;j++){x+=rand(1,12);y+=rand(-7,1);g.lineTo(x,y)}g.strokeStyle='rgba(92,75,68,.15)';g.stroke()}
 const pixels=g.getImageData(0,0,w,h),a=pixels.data;let grain=kind==='ballast'?40:kind==='grass'?32:kind==='glass'?3:10;
 for(let i=0;i<a.length;i+=4){let n=rand(-grain,grain);a[i]+=n;a[i+1]+=n;a[i+2]+=n}g.putImageData(pixels,0,0);
 });t.wrapS=t.wrapT=T.RepeatWrapping;
 const m=mat(0xffffff,kind==='glass'?.24:kind==='marble'?.32:.89,kind==='glass'?.19:.03,{map:t});
 if(kind!=='glass'){m.bumpMap=t;m.bumpScale=.075}else{m.emissive.set('#e5c89c');m.emissiveMap=t;m.emissiveIntensity=.07}
 sizeUV(m,size,kind);return m
}
function sizeUV(m,size,key){
 m.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 #ifdef USE_INSTANCING
 vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec2 faceMeters=abs(normal.y)>.5?dim.xz:abs(normal.x)>.5?dim.zy:dim.xy;
 vMapUv*=faceMeters/${size.toFixed(2)};
 #ifdef USE_BUMPMAP
 vBumpMapUv=vMapUv;
 #endif
 #ifdef USE_EMISSIVEMAP
 vEmissiveMapUv=vMapUv;
 #endif
 #ifdef USE_NORMALMAP
 vNormalMapUv=vMapUv;
 #endif
 #ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv=vMapUv;
 #endif
 #endif`)};m.customProgramCacheKey=()=>key+size;return m
}
const textureCache=new Map(),loader=new T.TextureLoader();
function mapFile(name,kind){
 const key=name+'-'+kind;if(!textureCache.has(key)){
 const tex=loader.load('./public/materials/'+key+'.webp');tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;if(kind==='color')tex.colorSpace=T.SRGBColorSpace;textureCache.set(key,tex)}
 return textureCache.get(key)
}
export function photo(name,size,tint='#ffffff',rough=.88,strength=.65){
 const m=mat(tint,rough,.02,{map:mapFile(name,'color'),normalMap:mapFile(name,'normal'),roughnessMap:mapFile(name,'rough')});
 m.normalScale.setScalar(strength);return sizeUV(m,size,name)
}
export const M={
 stone:photo('sandstone_blocks_04',4.2,'#d7c6a9'),lightStone:photo('sandstone_blocks_04',5.4,'#f3e5cf'),brick:photo('red_bricks_02',3.3,'#ac8c75'),pave:photo('pavement_02',3.3,'#c4c0af'),
 roof:photo('clay_roof_tiles',4.0,'#e5c4a4'),ballast:photo('gravel_floor',2.1,'#968c80'),asphalt:photo('asphalt_04',5.1,'#bdbab1'),
 grass:textured('grass','#737641',3),earth:photo('brown_mud_02',4.8,'#a69b92'),glassRoof:textured('glass','#677985',15),
 marble:photo('marble_01',4.4,'#fffae8',.29,.19),greenMarble:photo('marble_01',3.3,'#648071',.34,.19),redMarble:photo('marble_01',3.1,'#a47d72',.32,.19),
 steel:mat('#808482',.33,.68),iron:mat('#414747',.55,.55),black:mat('#252a2b'),white:mat('#e2d9bf'),
 cream:mat('#d6bea0'),darkGlass:mat('#394a4e',.19,.44,{emissive:'#d29e62',emissiveIntensity:.1}),
 lamp:mat('#fff1cf',.35,0,{emissive:'#ffd098',emissiveIntensity:1}),wood:photo('brown_planks_03',3.1,'#bb8e6e'),yellow:mat('#e9c453'),red:mat('#a33c2c'),
 concrete:textured('paving','#b3ac9c',12),copper:mat('#756f5c',.66,.35),teal:mat('#51675f'),trim:mat('#b2996c',.45,.5),
};
const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(.5,.5,1,12),sphere=new T.SphereGeometry(.5,12,8),ico=new T.IcosahedronGeometry(.5,1);
const dummy=new T.Object3D();
export class Batch{
 constructor(){this.items=new Map()}
 place(geo,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  let key=geo.uuid+m.uuid,slot=this.items.get(key);if(!slot){slot={geo,m,a:[]};this.items.set(key,slot)}
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();slot.a.push(dummy.matrix.clone());
 }
 box(...args){this.place(cube,...args)}
 cyl(m,x,y,z,w,h,d=w,rx=0,ry=0,rz=0){this.place(cylinder,m,x,y,z,w,h,d,rx,ry,rz)}
 ball(...args){this.place(sphere,...args)}
 leaf(...args){this.place(ico,...args)}
 beam(m,x,y,z,X,Y,Z,r){const v=new T.Vector3(X-x,Y-y,Z-z),l=v.length();const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));this.cyl(m,(x+X)/2,(y+Y)/2,(z+Z)/2,r,l,r,rot.x,rot.y,rot.z)}
 finish(group){for(const {geo,m,a} of this.items.values()){const mesh=new T.InstancedMesh(geo,m,a.length);a.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.castShadow=!m.transparent;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh)}this.items.clear();return group}
}
const labels=new Map();
export function lettering(str,fg='#edead8',bg='#293135',ratio=5){
 let key=str+fg+bg+ratio;if(labels.has(key))return labels.get(key);
 const map=canvas(Math.round(100*ratio),100,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='600 64px Arial';g.fillText(str,w/2,h*.54,w*.93)});
 const m=mat(0xffffff,.65,.05,{map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.24});labels.set(key,m);return m
}
export function label(b,str,x,y,z,w,h,ry=0,fg,bg){b.box(lettering(str,fg,bg,w/h),x,y,z,w,h,.06,0,ry)}
export const litPools=[];
const haloTexture=canvas(128,128,(g)=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,209,135,0.68)');a.addColorStop(.32,'rgba(255,192,103,0.28)');a.addColorStop(1,'rgba(255,187,94,0)');g.fillStyle=a;g.fillRect(0,0,128,128)});
export const poolMat=new T.MeshBasicMaterial({map:haloTexture,transparent:true,opacity:.08,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
export function pool(b,x,y,z,w,d){b.place(plane,poolMat,x,y,z,w,d,1,-Math.PI/2)}
const plane=new T.PlaneGeometry(1,1);
export const contactMat=new T.MeshBasicMaterial({map:canvas(64,64,g=>{const a=g.createRadialGradient(32,32,1,32,32,31);a.addColorStop(0,'rgba(26,23,20,.43)');a.addColorStop(.52,'rgba(30,26,22,.20)');a.addColorStop(1,'rgba(34,30,25,0)');g.fillStyle=a;g.fillRect(0,0,64,64)}),transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
export function contact(b,x,y,z,w,d){b.place(plane,contactMat,x,y,z,w,d,1,-Math.PI/2)}

export async function environment(renderer){
 const t=await new HDRLoader().loadAsync('./public/materials/spruit_sunrise.hdr');t.mapping=T.EquirectangularReflectionMapping;
 const p=new T.PMREMGenerator(renderer),out=p.fromEquirectangular(t);p.dispose();t.dispose();return out
}
