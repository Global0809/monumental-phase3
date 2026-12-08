// Native archive camera, filmic glare and focus for the orbital sculpture collection.
import {vertex,fragment,skyGLSL} from './orbital-material.js';
import {makeInscriptions} from './orbital-inscriptions.js';
const screenVertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const glareFragment = `#version 300 es
precision highp float;
uniform sampler2D uScreen;
uniform float uHeadroom;
in vec2 uv;
out vec4 frag;
void main(){
  vec3 light=texture(uScreen,uv).rgb;
  float energy=max(max(light.r,light.g),light.b);
  vec3 thresholded=light*smoothstep(.72,uHeadroom,energy);
  frag=vec4(1.-exp(-thresholded*.36),1.);
}`;
const screenFragment = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uScreen,uDepth,uGlare;
uniform vec2 uPixel;
uniform float uFocus;
uniform vec2 uSkyShift;
in vec2 uv;
out vec4 frag;
${skyGLSL}
void main() {
  vec3 center=texture(uScreen,uv).rgb,color=center;
  float z=texture(uDepth,uv).r;
  float distance=.1*30./max(30.-z*(30.-.1),.1);
  float radius=clamp(abs(distance-uFocus)/distance*.013/uPixel.y,0.,6.);
  if(radius>.4&&z<.9999) {
    for(int i=0;i<6;i++) {
      float a=float(i)*2.399963;
      color+=texture(uScreen,uv+vec2(cos(a),sin(a))*uPixel*radius*sqrt((float(i)+.5)/6.)).rgb;
    }
    color/=7.;
  }
  vec3 bloom=textureLod(uGlare,uv,.5).rgb*.16+textureLod(uGlare,uv,2.15).rgb*.24
    +textureLod(uGlare,uv,3.75).rgb*.46+textureLod(uGlare,uv,4.75).rgb*.34;
  if(z<.9999){
    const vec2 dirs[4]=vec2[4](vec2(.94,.34),vec2(-.34,.94),vec2(-.94,-.34),vec2(.34,-.94));
    float contact=0.;
    for(int i=0;i<4;i++){
      float d=texture(uDepth,uv+dirs[i]*uPixel*vec2(5.0,5.0)).r;
      float delta=distance-.1*30./max(30.-d*(30.-.1),.1);
      contact+=smoothstep(.008,.034,delta)*(1.-smoothstep(.12,.27,delta));
    }
    color*=1.-contact*.085;
  }
  float vignette=1.-smoothstep(.24,.88,length(uv-.5))*.39;
  if(z>.99999)color+=vec3(distantSilver(gl_FragCoord.xy+uSkyShift));
  vec3 linear=(color+bloom)*vignette*.98;
  vec3 mapped=linear*(2.51*linear+.03)/(linear*(2.43*linear+.59)+.14);
  vec3 srgb=mix(12.92*mapped,1.055*pow(max(mapped,vec3(0.)),vec3(1./2.4))-.055,step(.00313,mapped));
  float luma=dot(srgb,vec3(.2126,.7152,.0722));
  float grain=(fract(sin(dot(gl_FragCoord.xy,vec2(18.277,74.43)))*43758.545)-.5)*.016;
  frag=vec4(clamp((srgb-.5)*1.13+.5+grain*smoothstep(.03,.18,luma),0.,1.),1.);
}`;


function program(gl, v, f) {
  const compiled = [v,f].map((text,index)=>{
    const shader=gl.createShader(index?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);
    gl.shaderSource(shader,text); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  });
  const result=gl.createProgram();
  for(const shader of compiled) gl.attachShader(result,shader);
  gl.linkProgram(result);
  for(const shader of compiled) gl.deleteShader(shader);
  if(!gl.getProgramParameter(result,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(result));
  return result;
}

export class ArchiveGL {
  constructor(canvas) {
    this.canvas=canvas;
    this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'high-performance'});
    if(!this.gl) throw Error('This device could not start the WebGL 2 orbital view.');
    this.ready=Promise.resolve();
    this.isReady=true;
    this.lastTime=0;
    this.callbacks=new Set();
    this.onFrame=this.onFrame.bind(this);
    this.onContextLost=event=>{
      event.preventDefault();
      this.destroy();
      canvas.ownerDocument.defaultView.dispatchEvent(new CustomEvent('phase3:graphics-lost'));
    };
    this.canvas.addEventListener('webglcontextlost',this.onContextLost);
  }
  addDeviceRestoredHandler() {}
  add(callback) {
    this.callbacks.add(callback);
    if(!this.raf) this.raf=requestAnimationFrame(this.onFrame);
  }
  remove(callback) { this.callbacks.delete(callback); }
  onFrame(time) {
    if(!this.isReady) return;
    this.raf=requestAnimationFrame(this.onFrame);
    if(document.hidden) { this.lastTime=0; return; }
    const delta=this.lastTime?(time-this.lastTime)/1000:1/60;
    this.lastTime=time;
    for(const callback of this.callbacks) callback({deltaTime:delta});
  }
  build(tower) {
    const gl=this.gl;
    this.main=program(gl,vertex,fragment);
    this.screen=program(gl,screenVertex,screenFragment);
    this.glareProgram=program(gl,screenVertex,glareFragment);
    this.loc=Object.fromEntries(['uTower','uCamera','uEye','uKey','uPixel','uSkyShift','uRear','uPass','uStorage','uInscriptions'].map(name=>[name,gl.getUniformLocation(this.main,name)]));
    this.hdr=Boolean(gl.getExtension('EXT_color_buffer_float'));
    this.targetFormat=this.hdr?gl.RGBA16F:gl.RGBA8;
    const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,this.targetFormat,gl.SAMPLES);
    const depthSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES);
    const cap=this.canvas.ownerDocument.defaultView.innerWidth<700 ? 2 : 4;
    const options=cap===2 ? [2,4] : [4,2];
    this.samples=options.find(n=>supported.includes(n)&&depthSamples.includes(n))||0;
    this.screenPixel=gl.getUniformLocation(this.screen,'uPixel');
    this.screenDepth=gl.getUniformLocation(this.screen,'uDepth');
    this.screenFocus=gl.getUniformLocation(this.screen,'uFocus');
    this.skyShift=gl.getUniformLocation(this.screen,'uSkyShift');
    this.screenGlare=gl.getUniformLocation(this.screen,'uGlare');
    this.glareHeadroom=gl.getUniformLocation(this.glareProgram,'uHeadroom');
    this.fbo=gl.createFramebuffer();
    this.rearFbo=gl.createFramebuffer();
    this.rearColor=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.rearColor);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.glareFbo=gl.createFramebuffer();
    this.glare=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.glare);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.depth=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.depth);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(this.samples){
      this.msFbo=gl.createFramebuffer();
      this.msColor=gl.createRenderbuffer();
      this.msDepth=gl.createRenderbuffer();
    }
    this.frameColor=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.frameColor);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.inscriptions=makeInscriptions(gl,this.records);
    return this.field.install(gl,tower,this.records);
  }
  resizeTarget(w,h) {
    if(this.w===w&&this.h===h) return;
    this.w=w;this.h=h;
    const gl=this.gl;
    this.glareW=Math.max(1,Math.ceil(w/4));this.glareH=Math.max(1,Math.ceil(h/4));
    gl.bindTexture(gl.TEXTURE_2D,this.glare);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,this.glareW,this.glareH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.glareFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.glare,0);
    gl.bindTexture(gl.TEXTURE_2D,this.frameColor);
    gl.texImage2D(gl.TEXTURE_2D,0,this.targetFormat,w,h,0,gl.RGBA,this.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    gl.bindTexture(gl.TEXTURE_2D,this.depth);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.bindTexture(gl.TEXTURE_2D,this.rearColor);
    gl.texImage2D(gl.TEXTURE_2D,0,this.targetFormat,w,h,0,gl.RGBA,this.hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.rearFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.rearColor,0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.depth,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.frameColor,0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.depth,0);
    if(this.samples){
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.msFbo);
      for(const [attachment,format,buffer] of [[gl.COLOR_ATTACHMENT0,this.targetFormat,this.msColor],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24,this.msDepth]]){
        gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,this.samples,format,w,h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,buffer);
      }
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)this.samples=0;
    }
  }
  draw(app) {
    const gl=this.gl,w=this.canvas.width,h=this.canvas.height;
    this.resizeTarget(w,h);
    this.field.updateFormation(gl, app);
    const shiftX=app.pointer.x*2.4, shiftY=app.cameraHeight*6.2+app.pointer.y*1.8;
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.samples?this.msFbo:this.rearFbo);
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.useProgram(this.main);
    gl.uniformMatrix4fv(this.loc.uTower,false,app.tower.matrix);
    gl.uniformMatrix4fv(this.loc.uCamera,false,app.viewProjection);
    gl.uniform3fv(this.loc.uEye,app.camera);
    gl.uniform3f(this.loc.uKey,-1.6+app.pointer.x*1.4,2.6+app.pointer.y*.8,2.2);
    gl.uniform2f(this.loc.uSkyShift,shiftX,shiftY);
    gl.uniform2f(this.loc.uPixel,1/w,1/h);
    gl.uniform1f(this.loc.uStorage,this.hdr?1:.21);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.inscriptions);
    gl.uniform1i(this.loc.uInscriptions,3);
    gl.activeTexture(gl.TEXTURE0);
    // A complete, unattached texture keeps the shader valid on non-MSAA paths.
    gl.bindTexture(gl.TEXTURE_2D,this.frameColor);
    gl.uniform1i(this.loc.uRear,0);

    // First isolate the nearest visible surface at each multisample. Then
    // integrate optical density and light from every surface farther away.
    gl.colorMask(false,false,false,false);
    gl.uniform1i(this.loc.uPass,0);
    this.field.draw(gl);
    gl.colorMask(true,true,true,true);
    gl.depthMask(false);
    gl.depthFunc(gl.GREATER);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1i(this.loc.uPass,1);
    this.field.draw(gl);
    if(this.samples){
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.msFbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.rearFbo);
      gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    }
    // Front glass samples the rear light at its refracted screen coordinate.
    // The same depth attachment is retained for particles and focus blur.
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.samples?this.msFbo:this.fbo);
    gl.disable(gl.BLEND);
    gl.depthFunc(gl.EQUAL);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,this.rearColor);
    gl.uniform1i(this.loc.uPass,2);
    this.field.draw(gl);
    gl.depthFunc(gl.LEQUAL);
    this.field.drawParticles(gl, app);
    gl.depthMask(true);
    gl.bindVertexArray(null);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
    if(this.samples){
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.msFbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.fbo);
      gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.glareFbo);
    gl.viewport(0,0,this.glareW,this.glareH);
    gl.useProgram(this.glareProgram);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.frameColor);
    gl.uniform1f(this.glareHeadroom,this.hdr?1.5:.99);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.useProgram(this.screen);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.glare);gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(this.screenGlare,2);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.depth);
    gl.uniform1i(this.screenDepth,1);
    gl.uniform1f(this.screenFocus,app.camera[2]-.54+(app.arrivalWeight||0)*.24);
    gl.uniform2f(this.skyShift,shiftX,shiftY);
    gl.uniform2f(this.screenPixel,1/w,1/h);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  destroy() {
    if(!this.isReady) return;
    this.isReady=false;
    cancelAnimationFrame(this.raf);
    this.callbacks.clear();
    this.canvas.removeEventListener('webglcontextlost',this.onContextLost);
    const gl=this.gl;
    this.field?.dispose(gl);
    gl.deleteTexture(this.inscriptions);
    gl.deleteTexture(this.rearColor);gl.deleteFramebuffer(this.rearFbo);
    gl.deleteTexture(this.frameColor);gl.deleteFramebuffer(this.fbo);gl.deleteTexture(this.depth);
    if(this.msFbo) {gl.deleteFramebuffer(this.msFbo);gl.deleteRenderbuffer(this.msColor);gl.deleteRenderbuffer(this.msDepth);}
    gl.deleteTexture(this.glare);gl.deleteFramebuffer(this.glareFbo);
    gl.deleteProgram(this.main);gl.deleteProgram(this.screen);gl.deleteProgram(this.glareProgram);
  }
}
