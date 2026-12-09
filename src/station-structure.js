import {T,M} from './model.js';

export async function stationStructure(){
 const response=await fetch(new URL('../public/data/station-structure.json',import.meta.url));
 if(!response.ok)throw Error('Station structure: HTTP '+response.status);
 return response.json();
}

export function addStationStructure(scene,roof,structure){
 for(const [role,positions] of Object.entries(structure)){
  const key=role.split('/').at(-1),geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal,uv=new Float32Array(normals.count*2);
  for(let i=0;i<normals.count;i++){
   const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2];
   const floor=Math.abs(normals.getY(i))>.65;
   uv[2*i]=(Math.abs(normals.getX(i))>.65?z:x)/4.2;
   uv[2*i+1]=(floor?z:y)/4.2;
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  const material=M[key].clone();material.side=T.DoubleSide;
  const mesh=new T.Mesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;
  (role.startsWith('roof/')?roof:scene).add(mesh);
 }
}
