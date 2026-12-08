import { archetypeFor } from './orbital-models.js';
import { ParticleAssembly } from './orbital-formation.js';
const shortScale=1/32767;
function readMeshPack(buffer) {
  const headerBytes=new DataView(buffer).getUint32(0,true);
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,headerBytes)));
  let offset=(4+headerBytes+3)&~3;
  return header.map(({key,v,i,n})=>{
    const vertices=new Int16Array(buffer,offset,v*10);offset+=vertices.byteLength;
    const index=new Uint16Array(buffer,offset,i);offset+=index.byteLength;offset=(offset+3)&~3;
    const nodes=new Float32Array(buffer,offset,n*8);offset+=nodes.byteLength;
    const pos=new Float32Array(v*3);
    for(let j=0;j<v;j++)for(let k=0;k<3;k++)pos[j*3+k]=vertices[j*10+k]*shortScale;
    return {key,vertices,index,nodes,pos};
  });
}
function boxHit(n,b,o,d,limit){
  let near=0,far=limit;
  for(let k=0;k<3;k++){
    const v=d[k],low=n[b+k]-.00006,hi=n[b+k+3]+.00006;
    if(Math.abs(v)<1e-8){if(o[k]<low||o[k]>hi)return false;continue;}
    const a=(low-o[k])/v,z=(hi-o[k])/v;near=Math.max(near,Math.min(a,z));far=Math.min(far,Math.max(a,z));
    if(far<near)return false;
  }
  return true;
}
// Double-sided Möller–Trumbore against the exact displayed triangles. The
// bounds tree is baked alongside the meshes. Empty ring and wing gaps stay empty.
function surfaceHit(mesh,o,d,limit) {
  const {nodes,index,pos}=mesh, stack=[0];
  let distance=limit;
  while(stack.length) {
    const i=stack.pop(),base=i*8;
    if(!boxHit(nodes,base,o,d,distance))continue;
    const first=nodes[base+6],count=nodes[base+7];
    if(!count){stack.push(i+1,first);continue;}
    for(let t=first*3;t<(first+count)*3;t+=3){
      const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3;
      const ax=pos[a],ay=pos[a+1],az=pos[a+2];
      const ex=pos[b]-ax,ey=pos[b+1]-ay,ez=pos[b+2]-az;
      const fx=pos[c]-ax,fy=pos[c+1]-ay,fz=pos[c+2]-az;
      const px=d[1]*fz-d[2]*fy,py=d[2]*fx-d[0]*fz,pz=d[0]*fy-d[1]*fx;
      const det=ex*px+ey*py+ez*pz;if(Math.abs(det)<1e-10)continue;
      const x=o[0]-ax,y=o[1]-ay,z=o[2]-az, inv=1/det, u=(x*px+y*py+z*pz)*inv;
      if(u<0||u>1)continue;
      const qx=y*ez-z*ey,qy=z*ex-x*ez,qz=x*ey-y*ex,v=(d[0]*qx+d[1]*qy+d[2]*qz)*inv;
      if(v<0||u+v>1)continue;
      const depth=(fx*qx+fy*qy+fz*qz)*inv;if(depth>0&&depth<distance)distance=depth;
    }
  }
  return distance;
}
function reachesView(matrix, offset, tower, camera) {
  const x=matrix[12], y=matrix[13]+offset, z=matrix[14];
  const wx=tower[0]*x+tower[4]*y+tower[8]*z+tower[12];
  const wy=tower[1]*x+tower[5]*y+tower[9]*z+tower[13];
  const wz=tower[2]*x+tower[6]*y+tower[10]*z+tower[14];
  const w=camera[3]*wx+camera[7]*wy+camera[11]*wz+camera[15];
  if(w<=0) return false;
  const cx=camera[0]*wx+camera[4]*wy+camera[8]*wz+camera[12];
  const cy=camera[1]*wx+camera[5]*wy+camera[9]*wz+camera[13];
  // Include a sculpture's outer envelope at the edge, before its center enters.
  return Math.abs(cx)<w+.43*Math.abs(camera[0]) && Math.abs(cy)<w+.43*Math.abs(camera[5]);
}
export class OrbitalField {
  static async load() {
    const response=await fetch(new URL('../orbit/scene/objects.orb',import.meta.url));
    if(!response.ok)throw Error('The orbital sculpture collection could not load');
    return new OrbitalField(readMeshPack(await response.arrayBuffer()));
  }
  constructor(meshes){this.meshes=meshes;this.byName=new Map(meshes.map(m=>[m.key,m]));}
  install(gl,tower,records){
    this.tower=tower;this.byIndex=records.map((e,i)=>this.byName.get(archetypeFor(e.id,i)));
    this.births=new Float64Array(records.length).fill(NaN);
    this.focusedBefore=new Uint8Array(records.length);
    this.capacity=records.length*2+2;
    for(const m of this.meshes){
      m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
      m.vertexBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);
      for(const [loc,size,off,normalized] of [[0,3,0,true],[1,3,6,true],[2,2,12,true],[3,1,16,false]]){
        gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.SHORT,normalized,20,off);
      }
      m.indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.index,gl.STATIC_DRAW);
      m.instanceBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.instanceBuffer);
      // Two complete periods cover the native tower wrap at its seam.
      m.live=new Float32Array(this.capacity*17);m.count=0;gl.bufferData(gl.ARRAY_BUFFER,m.live.byteLength,gl.DYNAMIC_DRAW);
      for(let j=0;j<4;j++){gl.enableVertexAttribArray(j+4);gl.vertexAttribPointer(j+4,4,gl.FLOAT,false,68,j*16);gl.vertexAttribDivisor(j+4,1);}
      gl.enableVertexAttribArray(8);gl.vertexAttribPointer(8,1,gl.FLOAT,false,68,64);gl.vertexAttribDivisor(8,1);
      m.progress=new Float32Array(this.capacity).fill(1);
      m.slots=[];
      m.formingCount=0;
      m.progressBuffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,m.progressBuffer);
      gl.bufferData(gl.ARRAY_BUFFER,m.progress,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(9);gl.vertexAttribPointer(9,1,gl.FLOAT,false,4,0);gl.vertexAttribDivisor(9,1);
    }
    gl.bindVertexArray(null);
    tower.pick=(origin,direction)=>this.pick(origin,direction);
    return {uploadInstances:()=>this.upload(gl)};
  }
  upload(gl){
    for(const m of this.meshes)m.count=0;
    for(const inst of this.tower.instances){
      const object=inst.cassette, m=this.byIndex[object.project],offset=17*m.count++;
      m.live.set(object.matrix,offset);m.live[offset+13]+=inst.offset;m.live[offset+16]=object.project;
      m.slots[m.count-1]=inst;
    }
    for(const m of this.meshes)if(m.count){
      gl.bindBuffer(gl.ARRAY_BUFFER,m.instanceBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.live,0,m.count*17);
    }
  }
  updateFormation(gl,app) {
    const time=app.elapsed;
    const focused=app.focused?.cassette.project;
    const sampled=Number.isFinite(this.formationSample);
    const still=app.motionScale===0;
    for (const m of this.meshes) {
      m.formingCount=0;
      let changed=false;
      for (let i=0;i<m.count;i++) {
        const slot=m.slots[i], object=slot.cassette, id=object.project;
        let progress=1;
        if(sampled) {
          // The cover photographer uses the same live geometry at a fixed exposure.
          const sample=this.formationSample;
          const stagger=(((id*31)%11)-5)*.012;
          progress=Math.max(0,Math.min(1,sample+stagger*Math.sin(Math.PI*sample)));
        } else if (reachesView(object.matrix,slot.offset,app.tower.matrix,app.viewProjection)) {
          if (still) {
            this.births[id]=-Infinity;
          } else {
            let start=this.births[id];
            if (Number.isNaN(start)) {
              // The first visible group develops in a short staggered wave.
              const stagger=((id*31)%11)*.031;
              start=time-.34+stagger;
            }
            if (id===focused && !this.focusedBefore[id]) {
              // Give an intentionally focused exhibit one close encounter, including
              // an object that originally formed in the back of the gallery.
              if(time-start>3.2) start=time-.21;
              this.focusedBefore[id]=1;
            }
            this.births[id]=start;
            progress=Math.max(0,Math.min(1,(time-start)/2.35));
          }
        }
        if(progress<1) m.formingCount++;
        const next=Math.fround(progress);
        if (next!==m.progress[i]) {m.progress[i]=next;changed=true;}
      }
      if(changed){
        gl.bindBuffer(gl.ARRAY_BUFFER,m.progressBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,m.progress,0,m.count);
      }
    }
  }
  drawParticles(gl,app){
    if(!this.meshes.some(m=>m.formingCount)) return;
    this.particles ||= new ParticleAssembly(gl,this.meshes,this.capacity);
    this.particles.draw(gl,app);
  }
  replayFormation(app) {
    if(!this.births || app.phasePaused || app.motionScale===0) return false;
    let found=false;
    for(const slot of this.tower.instances) {
      const object=slot.cassette;
      if(!reachesView(object.matrix,slot.offset,app.tower.matrix,app.viewProjection)) continue;
      this.births[object.project]=NaN;
      found=true;
    }
    return found;
  }
  draw(gl){
    // Ring sheets, two-sided solar sails, and sealed hulls all go through the same pass.
    gl.disable(gl.CULL_FACE);
    for(const m of this.meshes)if(m.count){gl.bindVertexArray(m.vao);gl.drawElementsInstanced(gl.TRIANGLES,m.index.length,gl.UNSIGNED_SHORT,0,m.count);}
  }
  pick(origin,direction){
    let hit,nearest=Infinity;
    for(const inst of this.tower.instances){
      const c=inst.cassette,m=c.matrix,dx=origin[0]-m[12],dy=origin[1]-m[13]-inst.offset,dz=origin[2]-m[14];
      const pos=[0,1,2].map(i=>m[i*4]*dx+m[i*4+1]*dy+m[i*4+2]*dz);
      const dir=[0,1,2].map(i=>m[i*4]*direction[0]+m[i*4+1]*direction[1]+m[i*4+2]*direction[2]);
      const distance=surfaceHit(this.byIndex[c.project],pos,dir,nearest);
      if(distance<nearest){nearest=distance;hit=inst;}
    }
    return hit;
  }
  dispose(gl){
    this.particles?.dispose(gl);
    for(const m of this.meshes){gl.deleteBuffer(m.vertexBuffer);gl.deleteBuffer(m.indexBuffer);gl.deleteBuffer(m.instanceBuffer);gl.deleteBuffer(m.progressBuffer);gl.deleteVertexArray(m.vao);}
  }
}
