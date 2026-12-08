// Each grain lands on an area-weighted sample of the same triangle mesh used for
// drawing and picking. A single wave drives both the glass and its moving grains.
export const formationGLSL = `
float orbitArrival(vec3 local, float variant) {
  float side = mix(-1., 1., step(.5, fract(variant * .6180339)));
  float axis = dot(local, vec3(side * .86, .42, -.24));
  float arc = .06 * sin(local.y * 10. + side * local.z * 5.);
  return clamp(.49 + axis * .69 + arc, .13, .86);
}
float orbitMaterialize(vec3 local, float progress, float variant) {
  if (progress >= 1.) return 1.;
  float front = orbitArrival(local, variant);
  return .11 + .89 * smoothstep(front - .085, front + .055, progress);
}
`;

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 surfacePoint;
layout(location=1) in vec3 grain;
layout(location=4) in mat4 instance;
layout(location=8) in float variant;
layout(location=9) in float progress;
uniform mat4 uTower, uCamera;
uniform vec2 uViewport;
out vec2 direction;
out float intensity, aspect, silver;
${formationGLSL}

// The incoming trail curls around an oblique axis, then collapses tangentially
// onto the surface. Nearby grains follow the same stream rather than free noise.
vec3 drift(float rest, vec3 target) {
  float side = mix(-1., 1., step(.5, fract(variant * .6180339)));
  float strand = floor(grain.y * 4.);
  float along = target.y * 2.1 + target.x * 2.8;
  float angle = strand * 1.5708 + along * 1.45 + rest * 1.25;
  vec3 coil = vec3(side * (.42 + .13 * along), .19 * cos(angle), .28 * sin(angle));
  vec3 spread = vec3(grain.y - .5, grain.z - .5, grain.x - .5);
  return mix(target, coil + spread * .045, rest) + sin(rest*3.14159) * vec3(0., .08 * cos(angle), .09 * sin(angle));
}
void main(){
  float finish = orbitArrival(surfacePoint, variant);
  float flight = clamp((progress - finish + .39) / .39, 0., 1.);
  float remaining = pow(1. - flight, 1.65);
  mat4 mvp = uCamera * uTower * instance;
  vec4 tip = mvp * vec4(drift(remaining, surfacePoint), 1.);
  vec4 tail = mvp * vec4(drift(remaining + .045, surfacePoint), 1.);
  vec2 axis = (tip.xy / tip.w - tail.xy / tail.w) * uViewport;
  direction = axis / max(length(axis), .0001);
  // gl_PointCoord.t grows downwards; projected vertical direction grows up.
  direction.y = -direction.y;
  gl_Position = tip;
  gl_Position.z = tip.z * 2. - tip.w;
  float fadeIn = smoothstep(-.055, .08, progress - finish + .39);
  float fadeOut = 1. - smoothstep(finish + .015, finish + .145, progress);
  float glint = 1. + .52 * exp(-abs(progress - finish) * 31.);
  silver = step(.83, grain.z);
  float distanceFade=clamp(2.1 / max(.4,tip.w),.42,1.);
  intensity = fadeIn * fadeOut * (.25 + .47 * grain.y) * glint * distanceFade;
  float scale = clamp(uViewport.y * abs(uCamera[1][1]) * .00165 / max(.1,tip.w), .64, 3.2);
  aspect = mix(1.65, 4.3, remaining) + step(.978, grain.x);
  gl_PointSize = clamp(scale * (2.3 + grain.z * 1.5) * (1. + remaining * .52), 2., 10.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 direction;
in float intensity, aspect, silver;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  vec2 perpendicular = vec2(-direction.y,direction.x);
  vec2 q = vec2(dot(p, direction), dot(p, perpendicular) * aspect);
  float radius = dot(q,q);
  if (radius > 1. || intensity < .009) discard;
  float core = exp(-radius * 4.2) * (1. - smoothstep(.6,1.,radius));
  vec3 tone = mix(vec3(.91,.009,.022), vec3(.86), silver);
  color = vec4(tone * intensity * core, 0.);
}`;

function createProgram(gl){
  const shaders = [];
  const program = gl.createProgram();
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}

function sequence(key) {
  let seed = 2166136261;
  for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0),16777619) >>> 0;
  return () => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function sampleSurface(mesh,count) {
  const {index,pos} = mesh, random = sequence(mesh.key);
  const areas = new Float64Array(index.length / 3);
  let total = 0;
  for (let t=0; t<areas.length; t++) {
    const a=index[t*3]*3, b=index[t*3+1]*3, c=index[t*3+2]*3;
    const x=pos[b]-pos[a], y=pos[b+1]-pos[a+1], z=pos[b+2]-pos[a+2];
    const i=pos[c]-pos[a], j=pos[c+1]-pos[a+1], k=pos[c+2]-pos[a+2];
    total += Math.hypot(y*k-z*j,z*i-x*k,x*j-y*i);
    areas[t] = total;
  }
  const samples = new Float32Array(count*6);
  for (let n=0; n<count; n++) {
    const weight = random()*total;
    let lo=0, hi=areas.length-1;
    while(lo<hi){
      const mid = (lo+hi)>>>1;
      if(areas[mid]<=weight) lo=mid+1; else hi=mid;
    }
    const a=index[lo*3]*3, b=index[lo*3+1]*3, c=index[lo*3+2]*3;
    const root=Math.sqrt(random()), w1=1-root, w2=root*(1-random());
    for(let d=0;d<3;d++) samples[n*6+d] = w1*pos[a+d]+w2*pos[b+d]+(root-w2)*pos[c+d];
    samples[n*6+3]=random(); samples[n*6+4]=random(); samples[n*6+5]=random();
  }
  return samples;
}

export class ParticleAssembly {
  constructor(gl, meshes, capacity) {
    this.program = createProgram(gl);
    this.points = 860;
    this.locations = Object.fromEntries(['uCamera','uTower','uViewport'].map(name=>[name,gl.getUniformLocation(this.program,name)]));
    this.geometries = meshes.map(mesh => {
      const vao=gl.createVertexArray(), samples=gl.createBuffer(), instances=gl.createBuffer();
      const data=new Float32Array(capacity*18);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,samples);
      gl.bufferData(gl.ARRAY_BUFFER,sampleSurface(mesh,this.points),gl.STATIC_DRAW);
      for (let loc=0;loc<2;loc++) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,12*loc);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
      for (let k=0;k<6;k++) {
        const loc=k+4;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,k<4?4:1,gl.FLOAT,false,72,k<4?k*16:64+(k-4)*4);
        gl.vertexAttribDivisor(loc,1);
      }
      return {mesh,vao,samples,instances,data};
    });
    gl.bindVertexArray(null);
  }
  draw(gl, app) {
    const active = this.geometries.some(g=>g.mesh.formingCount);
    if(!active) return;
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.locations.uCamera,false,app.viewProjection);
    gl.uniformMatrix4fv(this.locations.uTower,false,app.tower.matrix);
    gl.uniform2f(this.locations.uViewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE);
    const count = gl.canvas.clientWidth < 700 ? 545 : this.points;
    for (const g of this.geometries) {
      const m=g.mesh;
      if(!m.formingCount) continue;
      let offset=0;
      for(let i=0;i<m.count;i++){
        if (m.progress[i]>=1) continue;
        const start=i*17;
        for(let j=0;j<17;j++) g.data[offset+j]=m.live[start+j];
        g.data[offset+17]=m.progress[i];
        offset+=18;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,g.instances);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data,0,offset);
      gl.bindVertexArray(g.vao);
      gl.drawArraysInstanced(gl.POINTS,0,count,m.formingCount);
    }
    gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.depthMask(true);
  }
  dispose(gl) {
    for(const {vao,samples,instances} of this.geometries){
      gl.deleteBuffer(samples);gl.deleteBuffer(instances);gl.deleteVertexArray(vao);
    }
    gl.deleteProgram(this.program);
  }
}
