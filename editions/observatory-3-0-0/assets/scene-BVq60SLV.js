import{$ as e,B as t,E as n,H as r,J as i,K as a,M as o,N as s,Q as c,S as l,W as u,X as d,Y as f,Z as p,b as m,ct as h,dt as g,et as _,i as ee,j as te,lt as ne,n as v,nt as y,o as b,r as x,s as S,st as C,tt as re,u as w,ut as T,v as E,y as ie}from"./three.module-CFpG3m_d.js";var D=[`giant`,`armillary`,`tidal`,`lunar`,`skiff`,`gate`,`star`,`crown`,`saucer`,`relay`],O=[`relay`,`tidal`,`armillary`,`skiff`,`crown`,`lunar`,`saucer`,`giant`,`gate`,`star`,`skiff`],k={"starseeds-arcturian":`giant`,"starseeds-pleiadian":`skiff`,"starseeds-sirian":`saucer`,"starseeds-lyran":`crown`,"starseeds-vega":`tidal`,"starseeds-orion":`skiff`,"starseeds-zeta-reticuli":`gate`,"starseeds-andromedan":`armillary`,"starseeds-mintakan":`tidal`,"earth-interior-outer-core":`relay`,"earth-interior-inner-core":`star`,"earth-interior-lower-mantle":`crown`,"encounters-blue-book":`saucer`,"encounters-nasa-uap":`relay`,"encounters-contact-story":`crown`,"outer-lands-echo-plateau":`relay`,"agartha-sun":`star`,"antarctica-surface":`lunar`,"agartha-gates":`gate`,"outer-lands-glass-coast":`crown`};function A(e,t){return k[e]||D[t]||O[(t+Math.floor(t/8)*3)%O.length]}var j={giant:new URL(new URL(`cloud-relief-BN6JEsP1.webp`,import.meta.url).href,``+import.meta.url).href,moon:new URL(new URL(`lunar-relief-CU_EO69x.webp`,import.meta.url).href,``+import.meta.url).href},M=new Map;function N(e){let t=M.get(e);if(!t){let n=new C;if(n.wrapS=f,n.anisotropy=4,n.colorSpace=``,t={texture:n,count:0,ready:Promise.resolve()},M.set(e,t),typeof Image<`u`){let r=new Image;t.ready=new Promise(e=>{r.onload=()=>{t.count&&(n.image=r,n.needsUpdate=!0),e()},r.onerror=()=>e()}),r.src=j[e]}}return t.count++,{texture:t.texture,ready:t.ready,release(){--t.count===0&&(t.texture.dispose(),M.delete(e))}}}var P=`
  attribute vec3 optical;
  varying vec3 vRoot,vArt,vN,vEye,vLocalLight;
  varying vec2 vUv;
  void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    vRoot=position; vArt=optical; vN=normalize(normalMatrix*normal); vEye=-view.xyz; vUv=uv;
    vLocalLight=normalize(transpose(mat3(modelViewMatrix))*vec3(-.77,.595,.224));
    gl_Position=projectionMatrix*view;
  }`,F=`
  varying vec3 vRoot,vArt,vN,vEye,vLocalLight;
  varying vec2 vUv;
  uniform float uTime,uForm,uSeed,uVariant,uRuby;
  uniform vec3 ringNormal;
  uniform vec2 ringRange;
  uniform sampler2D detail;
  const vec3 LIGHT=vec3(-.77,.595,.224);
  float sat(float a){return clamp(a,0.,1.);}
  vec3 dye(float ruby,float silver){
    return vec3(0.79,0.0095,0.019)*ruby + vec3(1.)*silver;
  }
  float rand(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
  void develop(){
    float band=.43+.125*vRoot.x+.043*vRoot.y;
    if(uForm<1. && uForm < band + (rand(floor(gl_FragCoord.xy))-.5)*.104)discard;
  }
  float radialPenumbra(vec3 p){
    float t=-dot(ringNormal,p)/dot(ringNormal,vLocalLight);
    float r=length(p+t*vLocalLight);
    return step(.0,t)*smoothstep(1.10,1.21,r)*(1.-smoothstep(1.78,1.94,r));
  }
  vec2 ll(vec3 n) {
    return vec2(atan(n.z,-n.x)*.159154943+.5,asin(clamp(n.y,-1.,1.))*.318309886+.5);
  }
  `,I=`
    vec3 N=normalize(vN),E=normalize(vEye),P=normalize(vArt);
    float nv=sat(dot(N,E)), irradiance=dot(N,LIGHT);
    float shift=fract(uSeed*.013+.02)+uTime*.00125;
    vec2 surface=vUv+vec2(shift,0.);
    vec2 offset=vec2(N.x*.019,-N.y*.016)*(1.-nv);
    float nearCloud=texture2D(detail,surface+offset).r;
    float deepCloud=texture2D(detail,surface*vec2(1.,.84)+vec2(.06,.08)-offset*2.).r;
    float pressure=texture2D(detail,surface*vec2(2.,1.86)+vec2(-.05,-.35)-offset).r;
    float day=smoothstep(-.20,.76,irradiance);
    float innerLight=smoothstep(.34,.81,nearCloud*.79+deepCloud*.21);
    float strata=smoothstep(.38,.77,deepCloud*.48+pressure*.52);
    float lit= .035+day*(.31+.69*innerLight);
    float red=lit*(.15+.85*innerLight+.41*strata)+.042*strata;
    float wisp=smoothstep(.58,.83,nearCloud)*smoothstep(.33,.81,day);
    float silver=pow(innerLight,2.8)*(.028+.15*day)+.008*day+wisp*wisp*.68;
    red*=1.-.63*wisp;
    if(uVariant<.5){
      float shadow=radialPenumbra(vRoot);
      red*=1.-.67*shadow; silver*=1.-.72*shadow;
    }
    if(uVariant>1.5 && uVariant<2.5){
      float relief=smoothstep(.08,.78,nearCloud);
      silver=(.021+.49*day)*(.09+1.03*pow(relief,1.1));
      red=(.11+.10*relief)*(.40+.54*(1.-day));
    } else if(uVariant>=2.5){
      red*=1.32; silver+=.10*strata*day;
    }
    float limb=pow(1.-nv,5.8);
    float bevel=limb*(.025+.20*sat(dot(N,normalize(vec3(-.68,.71,.20)))));
    red+=.23*pow(1.-nv,2.9)*(.36+.64*day);
    float glass=sat(.46+.42*day+.11*innerLight+.06*strata-.23*pow(1.-nv,2.2));
    gl_FragColor=vec4(dye(red,silver+bevel),uVariant==2.? .76+.16*day:glass);
  `,ae=`
    vec3 N=normalize(vN),E=normalize(vEye);
    float edge=pow(1.-sat(dot(N,E)),3.5);
    float top=pow(sat(dot(N,normalize(vec3(-.56,.84,.015)))),7.);
    float bottom=pow(sat(dot(N,normalize(vec3(.83,-.43,.05)))),7.);
    gl_FragColor=vec4(dye(.42+.29*bottom,.08+.86*top),edge*(.19+.78*top+.36*bottom));
  `,L=`
    float radius=length(vArt.xy);
    float local=(radius-ringRange.x)/(ringRange.y-ringRange.x);
    float a=atan(vArt.y,vArt.x);
    float t=dot(-vRoot,vLocalLight);
    float dist=length(vRoot+t*vLocalLight);
    float light=1.-.88*step(0.,t)*(1.-smoothstep(.79,.94,dist));
    float fine=radius*950.+sin(radius*143.+uSeed)*1.5;
    float grain=(cos(fine)*.5+.5)*exp(-.14*fwidth(fine));
    float band= .46+.34*sin(radius*168.+1.2*sin(radius*43.))+.17*cos(radius*403.);
    float rim=smoothstep(.78,1.,1.-2.*min(local,1.-local));
    float petals=.47+.53*pow(.5+.5*cos(a-.48),1.5);
    float sil=(.029+.27*grain+.41*max(.0,band)+.25*rim)*(1.-uRuby*.67);
    float red=(.06+.36*grain+.37*max(0.,band)+.28*rim)*(.1+uRuby);
    float filament= max(exp(-abs(radius-1.848)*111.),exp(-abs(radius-1.391)*138.));
    float arc=.18+.82*pow(.5+.5*cos(a-2.05),1.6);
    float vein=.35+.65*smoothstep(-.55,.85,sin(radius*35.8+.33*sin(radius*12.)));
    sil=sil*.78*vein*light*petals+filament*arc*(.26+light*.74)*1.65;
    red=red*.84*vein*light*petals;
    gl_FragColor=vec4(dye(red,sil),min(.96,(.44+.22*grain+.23*max(0.,band))*(.74+.26*rim)+.15*filament));
  `,R=`
    vec3 E=normalize(vEye),N=normalize(vN);
    if(!gl_FrontFacing)N=-N;
    // Bent foil and ground optical faces have long changes in reflection.
    // vN still carries the real bevels and all silhouette normals.
    vec3 p=vRoot;
    float curved=.045*sin(3.7*p.y+.8*p.x)+.028*sin(5.0*p.x-2.1*p.z);
    N=normalize(N+vec3(.064*p.x+curved,.105*p.y+.68*curved,.023*sin(p.x-2.5*p.y)));
    vec3 R=reflect(-E,N);
    float nv=sat(dot(E,N)),edge=pow(1.-nv,3.);
    float day=sat(dot(N,LIGHT)*.5+.5);
    float sky=smoothstep(-.42,.61,R.y);
    float dome=pow(sat(dot(R,normalize(vec3(-.32,.55,.77)))),5.5);
    float scrim=dot(R,normalize(vec3(.20,.89,-.33)))+.08*sin(R.x*4.);
    float strip=exp(-abs(scrim+.09)*17.)*(.52+.48*sat(-R.x+.23));
    float strip2=exp(-abs(scrim-.092)*37.);
    float cut=exp(-abs(R.x+ .39*R.y+.15)*8.)*(.29+.71*sat(.4+R.z));
    float engraving=1.-.12*pow(.5+.5*cos(p.y*426.+p.x*35.+p.z*62.),4.)*exp(-fwidth(p.y*426.+p.x*35.)*.45);
    float reflectance=(.007+.045*sky+.58*dome+1.2*strip+.49*strip2+.45*cut+.29*edge)*engraving;
    float folded=pow(.5+.5*cos(4.0*p.x-3.1*p.y+R.z*2.5),4.);
    float ruby=(.020+.16*day+.18*folded+.28*cut+.09*edge)*uRuby;
    float transmitted=mix(.05,.31,folded)*(1.-edge);
    float silver=reflectance*mix(.97,.36,uRuby);
    gl_FragColor=vec4(dye(ruby,silver),sat(mix(.84,.58+transmitted,uRuby)+.19*edge+.18*strip));
  `;function oe(t,{map:n=null,variant:r=0,range:i=[0,1],ringN:a,seed:o=0,ruby:s=1}){let c={atmosphere:I,sheath:ae,ring:L,crystal:R}[t],l=new e({name:`Observatory `+t,vertexShader:P,fragmentShader:F+`
void main(){develop();
`+c+`
#include <colorspace_fragment>
}`,uniforms:{uTime:{value:0},uForm:{value:1},uSeed:{value:o},uVariant:{value:r},uRuby:{value:s},ringNormal:{value:a},ringRange:{value:new T(...i)},detail:{value:n}},side:t===`ring`||t===`crystal`?2:0,transparent:!0,depthWrite:!1,toneMapped:!1});return l.forceSinglePass=!0,l}var z=Math.PI*2,B=(e=0,t=0,n=0)=>new g(e,t,n),V=(e=[0,0,0],t=[0,0,0],n=[1,1,1])=>new o().compose(B(...e),new a().setFromEuler(new E(...t,`ZXY`)),B(...n)),H=[-1.17,.06,.28],se=B(0,0,1).transformDirection(V(void 0,H));function ce(e){let t=e>>>0;return()=>{t+=1831565813;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function le(e){let t;return(n,r=0)=>{if(!t){t={sum:0,triangles:[]};let n=B(),r=B(),i=B(),a=B();for(let o of e){let e=o.geometry,s=e.attributes.position,c=e.index?.array;for(let e=0;e<(c?.length??s.count);e+=3){let o=c?.[e]??e,l=c?.[e+1]??e+1,u=c?.[e+2]??e+2;n.fromBufferAttribute(s,o),r.fromBufferAttribute(s,l).sub(n),i.fromBufferAttribute(s,u).sub(n);let d=a.crossVectors(r,i).length();d<1e-10||(t.sum+=d,t.triangles.push({end:t.sum,pos:s,ia:o,ib:l,ic:u}))}}}let i=ce(r),a=new Float32Array(n*3),o=t.triangles;for(let e=0;e<n;e++){let n=i()*t.sum,r=0,s=o.length-1;for(;r<s;){let e=r+s>>>1;o[e].end<n?r=e+1:s=e}let{pos:c,ia:l,ib:u,ic:d}=o[r],f=Math.sqrt(i()),p=i(),m=1-f,h=f*(1-p),g=f*p,_=c.array;for(let t=0;t<3;t++)a[e*3+t]=m*_[l*3+t]+h*_[u*3+t]+g*_[d*3+t]}return a}}function ue(e,t=0){let r=typeof e==`string`?e:e.id,i=A(r,t),a=new l,c=[],u=new Map,f=new Map;a.name=i+` / `+r;let p=[...r].reduce((e,t)=>e*33+t.charCodeAt(0)>>>0,5381)%997;function g(e,t={}){let n=[e,t.ruby,t.variant,t.map,t.range?.join(`/`)].join(`:`);if(!u.has(n)){let r=null;t.map&&(f.has(t.map)||f.set(t.map,N(t.map)),r=f.get(t.map).texture),u.set(n,oe(e,{...t,map:r,ringN:se,seed:p}))}return u.get(n)}function v(e,t,n=new o,r=2,i=!0){e.setAttribute(`optical`,e.attributes.position.clone()),e.applyMatrix4(n);let l=new s(e,t);return l.renderOrder=r,a.add(l),i&&c.push(l),l}let b=()=>g(`crystal`,{ruby:1}),x=()=>g(`crystal`,{ruby:0});function C(e,t,n=[0,0,0],r=b()){let i=[],a=[[.05,-1,.2],[.7,-.21,-.08],[.82,-.08,.03],[.74,.35,.21],[.21,.96,-.11]],o=(e,t)=>{let[n,r,i]=a[e],o=t/7*z+i;return[Math.cos(o)*n,r,Math.sin(o)*n]};for(let e=0;e<a.length-1;e++)for(let t=0;t<7;t++){let n=o(e,t),r=o(e,t+1),a=o(e+1,t+1),s=o(e+1,t);i.push(...n,...s,...r,...s,...a,...r)}for(let e=1;e<6;e++)i.push(...o(4,0),...o(4,e+1),...o(4,e));let s=new S;return s.setAttribute(`position`,new m(i,3)),s.computeVertexNormals(),v(s,r,V(e,n,t),4)}function E(e,t,n,r,i,a=3,o=[0,Math.PI]){let s=t[0]<.14?[32,20]:t[0]<.4?[52,36]:[96,64];return v(new y(1,...s,0,z,o[0],o[1]),g(`atmosphere`,{map:i,variant:r}),V(e,n,t),a)}function D(e,t,n=[0,0,0]){return v(new y(1,96,64),g(`sheath`),V(e,n,t),5,!1)}function O(e,t,n,r=H,i=[0,0,0],a=z,o=0){let s=g(`ring`,{ruby:n,range:[e,t]}),c=V(i,r);if(a===z){let n=Math.atan2(c.elements[6],c.elements[2])-Math.PI*.5;v(new d(e,t,224,1,n+Math.PI,Math.PI),s,c,1),v(new d(e,t,224,1,n,Math.PI),s,c,7)}else v(new d(e,t,164,1,o,a),s,c,5)}function k(e,t,n,r,i,a=z){return v(new h(e,t,10,144,a),i,V(r,n),5)}function j(e,t,n,r=!1){let i=new w(e.map(e=>B(...e)),r);return v(new ne(i,Math.max(64,e.length*2),n,8,r),t,void 0,4)}function M(e,t,r,i=4){return v(new n(e.map(([e,t])=>new T(e,t)),112),r,t,i)}function P(e,t,n,r,i,a=4){let o=new _;for(let[t,n]of e)o[t](...n);return o.closePath(),v(new ie(o,{depth:t,bevelEnabled:!0,bevelSize:n,bevelThickness:n,bevelSegments:4,steps:1,curveSegments:24}),r,i,a)}let F=[0,0,0];function I(){E(F,[.902,.848,.902],[-.03,-.52,.22],0,`giant`),D(F,[.915,.865,.915],[-.03,-.52,.22]),O(1.096,1.156,.78),O(1.166,1.315,.82),O(1.323,1.497,.39),O(1.519,1.73,.26),O(1.742,1.854,.32),O(1.86,1.884,.2),O(1.932,1.946,.12),E([-1.29,.57,-.11],[.055,.055,.055],[-.16,.4,0],2,`moon`,2),E([1.55,-.26,.28],[.028,.028,.028],[0,.8,0],2,`moon`,8)}function ae(){let e=[.11,-.8,-.47];E([-.13,.08,0],[.992,.951,.992],e,1,`giant`,3,[0,1.62]),E([-.106,.013,-.035],[.987,.96,.987],e,1,`giant`,3,[1.651,Math.PI-1.651]),D([-.118,.038,0],[1.007,.982,1.007],e),E([1.16,-.45,.4],[.196,.196,.196],[-.48,.7,.17],2,`moon`,7),O(1.49,1.499,.12,[1.105,.17,-.44],[-.1,.043,0],z*.8,.43)}function L(){E([-.3,.04,.03],[.881,.872,.88],[.2,.51,-.18],2,`moon`),D([-.3,.04,.03],[.9,.887,.9]),E([.88,-.3,.31],[.345,.34,.345],[.15,-.33,-.44],1,`giant`,7),O(1.27,1.299,.81,[1.08,-.28,.29],[-.3,.04,.03],z*.77,-.34)}function R(){k(1.206,.045,[.48,-.47,-.54],F,x(),z*.88),k(1.08,.016,[-.96,.58,.76],F,b()),O(.7,.748,.11,[.48,.23,.29]),O(.79,.872,.79,[1.21,-.29,-.61]),C(F,[.35,.47,.35],[.1,.46,-.16]),v(new y(.088,28,20),x(),V([.815,.724,.44]),6)}function ce(){E(F,[.542,.531,.542],[.41,.21,.16],3,`giant`),D(F,[.552,.541,.552]);for(let e=0;e<2;e++){let t=[];for(let n=0;n<80;n++){let r=n/80*z,i=r+e*Math.PI/2;t.push([1.36*Math.cos(i),.7*Math.sin(i)*Math.cos(r+.17)+.21*Math.cos(i),.53*Math.sin(i)])}j(t,e?b():x(),e?.012:.021,!0)}}function ue(){let e=V(F,[.54,-.26,.3]);for(let t of[-1,1]){let n=(e,n)=>{let r=Math.max(0,Math.sin(e*Math.PI))**.78,i=e*e*(1.44-.16*e);return[-1.57+2.88*e+.17*Math.sin(Math.PI*e)*n,t*(.012+i+(n-.24)*r*.61),.09-.37*e*e+r*(.24*Math.sin(Math.PI*n)+.065*Math.sin(n*Math.PI*3))]},r=[],i=[];for(let e=0;e<=55;e++)for(let t=0;t<=8;t++)if(r.push(...n(e/55,t/8)),e<55&&t<8){let n=e*9+t,r=n+8+1;i.push(n,r,n+1,r,r+1,n+1)}let a=new S;a.setAttribute(`position`,new m(r,3)),a.setIndex(i),a.computeVertexNormals(),v(a,x(),e);for(let[t,r,i]of[[.03,x(),.009],[.68,b(),.008],[.99,x(),.006]])j(Array.from({length:45},(r,i)=>B(...n(.012+i/44*.977,t)).applyMatrix4(e).toArray()),r,i)}let t=e.clone().multiply(V([-.08,0,.035],[0,0,-Math.PI/2],[1,1,.87]));M([[.007,-1.48],[.039,-1.11],[.086,-.72],[.142,-.16],[.127,.23],[.065,.68],[.017,.82]],t,x()),v(new y(1,64,40),b(),e.clone().multiply(V([-.18,0,.128],[0,0,0],[.5,.125,.089])),6);for(let e of[.23,.34,.45])M([[.1,e],[.107,e+.012],[.096,e+.027]],t,x(),7)}function de(){let e=V(F,[.43,.3,-.33]);for(let t of[-1,1]){let n=[],r=[];function i(e,n){let r=.27+.25*Math.sin(e*Math.PI),i=.12*Math.sin(e*Math.PI)-.25*e*e;return[t*(.22+e*1.18),n*r,i+.16*(1-n*n)+.025*Math.cos(e*Math.PI*2)*n]}for(let e=0;e<=24;e++)for(let t=0;t<=12;t++)if(n.push(...i(e/24,t/6-1)),e<24&&t<12){let n=e*13+t,i=n+13;r.push(n,i,n+1,i,i+1,n+1)}let a=new S;a.setAttribute(`position`,new m(n,3)),a.setIndex(r),a.computeVertexNormals(),v(a,b(),e);for(let t=0;t<=6;t++)j(Array.from({length:10},(n,r)=>B(...i(t/6,r/4.5-1)).add(B(0,0,.005)).applyMatrix4(e).toArray()),x(),.007);for(let t of[-.97,0,.97])j(Array.from({length:22},(n,r)=>B(...i(r/21,t)).add(B(0,0,.006)).applyMatrix4(e).toArray()),x(),.005)}M([[.006,-.91],[.13,-.44],[.16,.18],[.094,.41],[.03,.72],[.003,.98]],e,x()),M([[.018,.39],[.195,.48],[.33,.61],[.32,.625],[.187,.5],[.017,.419]],e,b(),6)}function fe(){let e=V(F,[.11,-.22,-.26],[1,.85,1]);M([[.006,-.275],[.4,-.21],[1.13,-.11],[1.47,-.025],[1.51,0],[1.42,.034],[1.08,.11],[.72,.147],[.48,.17],[.012,.16]],e,x(),3),v(new y(1,68,32),b(),e.clone().multiply(V([-.05,.146,.02],void 0,[.52,.28,.5])),5),O(1.52,1.535,.87,[1.3,-.1,-.26]),k(1.25,.012,[1.36,0,-.265],[0,-.03,.01],b())}function pe(){let e=V(F,[-.2,.41,.13]),t=[B(-1.05,-.79,0),B(1.04,-.79,0),B(0,1.05,0)];for(let n=0;n<3;n++){let r=t[n],i=t[(n+1)%3],a=i.clone().sub(r),o=a.length()*.91,s=r.clone().lerp(i,.495);P([[`moveTo`,[-o/2,-.108]],[`lineTo`,[o/2-.1,-.108]],[`lineTo`,[o/2,0]],[`lineTo`,[o/2-.043,.11]],[`lineTo`,[-o/2+.085,.11]]],.14,.025,n===2?b():x(),e.clone().multiply(V(s.toArray(),[0,0,Math.atan2(a.y,a.x)])));let c=r.clone().lerp(i,.5),l=Math.atan2(a.y,a.x),u=e.clone().multiply(V(c.toArray(),[0,0,l]));for(let e of[-.074,.074])j([[-o*.4,e,.16],[0,e,.165],[o*.39,e,.16]].map(e=>B(...e).applyMatrix4(u).toArray()),n===2?x():b(),.008)}C([.07,-.02,.13],[.21,.38,.21],[.23,.32,-.095]),k(.47,.012,[1.09,.25,.35],[.07,-.02,.12],x(),z*.83)}function me(){for(let e of[-1,1])P([[`moveTo`,[e*.12,-.89]],[`bezierCurveTo`,[e*1.41,-.45,e*1.14,.48,e*.83,1.08]],[`bezierCurveTo`,[e*.9,.1,e*.5,-.18,e*.06,-.32]],[`quadraticCurveTo`,[e*.025,-.66,e*.12,-.89]]],.077,.026,e>0?x():b(),V(F,[.01,.3*e,.12])),j([[e*.11,-.79,.112],[e*.47,-.53,.114],[e*.77,-.22,.111],[e*.886,.2,.11],[e*.871,.61,.11],[e*.833,.9,.105]].map(t=>B(...t).applyMatrix4(V(F,[.01,.3*e,.12])).toArray()),e>0?b():x(),.008);C([.045,.31,.06],[.24,.52,.26],[.09,.56,.12]),k(.28,.009,[1.23,.26,.29],[.05,.15,.035],x(),z*.86)}return{giant:I,tidal:ae,lunar:L,armillary:R,star:ce,skiff:ue,relay:de,saucer:fe,gate:pe,crown:me}[i](),{object:a,kind:i,pickables:c,radius:new ee().setFromObject(a).getBoundingSphere(new re).radius,sample:le(c),ready:Promise.all(Array.from(f.values(),e=>e.ready)).then(()=>{}),setFormation(e){for(let t of u.values())t.uniforms.uForm.value=te.clamp(e,0,1)},update(e){for(let t of u.values())t.uniforms.uTime.value=e},dispose(){for(let e of a.children)e.geometry.dispose();for(let e of u.values())e.dispose();for(let e of f.values())e.release()}}}var de=`
  varying vec2 vScreen;
  void main() {
    vScreen = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, .999999, 1.);
  }`;function fe(){let t=new e({depthWrite:!1,depthTest:!1,transparent:!1,toneMapped:!1,uniforms:{view:{value:new T(1,1)},shift:{value:new T},origin:{value:new T(.68,.53)}},vertexShader:de,fragmentShader:`
      uniform vec2 view, shift, origin;
      varying vec2 vScreen;
      float noise(vec2 n) { vec3 p=fract(vec3(n.xyx)*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      float dust(vec2 pixel,float cell,float density,float size,float drift) {
        vec2 uv=(pixel+shift*drift)/cell;
        vec2 key=floor(uv);
        vec2 source=.13+.74*vec2(noise(key+3.32),noise(key+87.1));
        float d=length((fract(uv)-source)*cell);
        return step(1.-density,noise(key))*exp(-d*d/(size*size))*(.35+.65*noise(key+17.8));
      }
      void main(){
        vec2 p = vScreen, pixel=p*view;
        vec2 d=(p-origin)*vec2(view.x/view.y,1.);
        float halo=exp(-dot(d,d)*5.4);
        float plane=exp(-pow((d.y-.30*d.x)*5.2,2.))*exp(-dot(d,d)*1.4);
        float layer=dust(pixel,32.,.08,.68,1.)*.23 + dust(pixel,71.,.21,.83,1.8)*.41;
        float grain=(noise(floor(pixel))-.5)*.004;
        vec3 base=vec3(.009,.01,.013)+halo*vec3(.028,.012,.014)+plane*vec3(.007,.003,.003);
        gl_FragColor=vec4(max(vec3(0.),base+grain+vec3(layer)),1.);
      }`}),n=new r(2,2),i=new s(n,t);return i.frustumCulled=!1,i.renderOrder=-1e3,{mesh:i,uniforms:t.uniforms,dispose(){n.dispose(),t.dispose()}}}function pe(t,n,r){let i=r?1280:2340,a=t.sample(i,n+7),o=new S;o.setAttribute(`position`,new b(a,3));let s=new Float32Array(a.length),c=(n+1)*9781;for(let e=0;e<s.length;e++)c=Math.imul(c,1664525)+1013904223>>>0,s[e]=c/4294967296;o.setAttribute(`grain`,new b(s,3));let l={progress:{value:0},ratio:{value:1}},d=new e({uniforms:l,transparent:!0,depthWrite:!1,blending:2,toneMapped:!1,vertexShader:`
      attribute vec3 grain; uniform float progress, ratio; varying float light, silver;
      void main(){
        float arrival=clamp(.43+.125*position.x+.043*position.y+.07*grain.y,.15,.81);
        float f=1.-smoothstep(arrival-.13,arrival+.16,progress);
        float radius=.09+.39*grain.z;
        float angle=grain.x*6.28318+f*1.75;
        vec3 offset=vec3(cos(angle)*radius*2.1,sin(angle)*radius*.83,.12+.28*sin(angle*.6))*f;
        vec3 vertex=position+offset+vec3(-.42*f*f,.16*f*f,0.);
        vec4 mv=modelViewMatrix*vec4(vertex,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=ratio*(.86+1.3*pow(grain.z,3.));
        float front=1.-smoothstep(.05,.42,abs(arrival-progress));
        light=(.17+.83*front)*smoothstep(.005,.15,progress)*(1.-smoothstep(arrival+.015,arrival+.19,progress));
        silver=step(.54,grain.y);
      }`,fragmentShader:`varying float light,silver;
      void main(){ vec2 q=2.*gl_PointCoord-1.; float g=dot(q,q);
        if(g>=1.)discard;
        gl_FragColor=vec4(mix(vec3(.86,.085,.12),vec3(.75,.75,.75),silver),light*exp(-2.8*g));
      }`}),f=new u(o,d);return f.frustumCulled=!1,f.renderOrder=20,{object:f,uniforms:l,dispose(){o.dispose(),d.dispose()}}}function me(e,t,n,r){let i=document.createElement(`button`);i.className=`observatory-scan`,i.type=`button`,i.hidden=!0;let a=document.createElement(`span`);a.className=`observatory-aperture`;let o=document.createElement(`img`);o.alt=``,o.draggable=!1;let s=document.createElement(`video`);s.muted=!0,s.loop=!0,s.playsInline=!0,s.preload=`none`,s.setAttribute(`aria-hidden`,`true`);let c=document.createElement(`span`);c.className=`observatory-scan-caption`,c.textContent=`Open exhibit`,a.append(o,s),i.append(a,c),e.append(i);let l,u=0,d=0,f=!1,p;function m(){s.pause(),s.classList.remove(`playing`),s.hasAttribute(`src`)&&(s.removeAttribute(`src`),s.load())}function h(){if(m(),!l?.video||f)return;let e=l.id;s.src=l.video,s.play().then(()=>{l?.id===e&&!f&&s.classList.add(`playing`)}).catch(()=>{})}function g(){clearTimeout(d),d=0}function _(){g(),clearTimeout(u),l&&(l=null,i.hidden=!0,i.dataset.state=`idle`,m(),n?.(null))}function ee(t){let n=e.getBoundingClientRect(),r=n.width,a=n.height,o=r<=900&&r<=a,s=o?Math.max(118,Math.min(r*.34,156)):Math.min(174,r*.18),c=s*1.02+24,l,u;o?(l=r-s-18,u=Math.max(60,Math.min(a*.4-c*.38,a*.52-c))):(l=Math.min(r-s-34,Math.max(r*.46,t.x-n.left+25)),u=Math.min(a-c-74,Math.max(75,t.y-n.top-c*.44))),i.style.setProperty(`--scan-width`,s+`px`),i.style.transform=`translate3d(`+Math.round(l)+`px,`+Math.round(u)+`px,0)`}return i.addEventListener(`pointerenter`,g),i.addEventListener(`pointerleave`,e=>{e.pointerType!==`touch`&&(d=setTimeout(_,170))}),i.addEventListener(`click`,()=>{l&&t(l.id,a.getBoundingClientRect())}),{get id(){return l?.id},show(e,t){if(g(),l?.id===e.id)return;_(),l=e,p=t,o.src=e.image,i.setAttribute(`aria-label`,`Open `+e.title),i.hidden=!1,i.dataset.state=`reading`,ee(t),n?.(e.id,t),r();let a=()=>{l&&(i.dataset.state=`open`,h())};f?a():u=setTimeout(a,460)},delayHide(){l&&!d&&(d=setTimeout(()=>{d=0,_()},190))},hold(){clearTimeout(d),d=0},setReducedMotion(e){f=e,l&&(clearTimeout(u),i.dataset.state=`open`,h())},bounds(e){return l?.id===e&&!i.hidden?a.getBoundingClientRect():null},resize(){l&&p&&ee(p)},hide:_,dispose(){_(),i.remove()}}}function he(){let e,t,n,r,i=!1,a=!1,o=!1,s=0,c=0,l=[],u=[54.99,61.74,49,55,46.25,51.91];function d(t){if(s=t,!e)return;let n=u[Math.floor(t/3)%u.length];l.forEach(({oscillator:t,ratio:r},i)=>{t.frequency.setTargetAtTime(n*r,e.currentTime,.85+i*.19)})}function f(){let i=window.AudioContext||window.webkitAudioContext;if(!i)return!1;e=new i,t=e.createGain(),t.gain.value=0,t.connect(e.destination);let a=e.createBiquadFilter();a.type=`lowpass`,a.frequency.value=660,a.Q.value=.3,a.connect(t);for(let[t,n,r]of[[1,.095,0],[1.5,.065,-3],[2.002,.025,4],[3,.014,1]]){let i=e.createOscillator(),o=e.createGain();i.type=t===1?`triangle`:`sine`,i.detune.value=r,o.gain.value=n,i.connect(o).connect(a),i.start(),l.push({oscillator:i,ratio:t})}return n=e.createDelay(2),n.delayTime.value=.31,r=e.createGain(),r.gain.value=.26,n.connect(r).connect(n),r.connect(t),d(s),!0}function p(){e&&!o&&(clearTimeout(c),a?e.suspend().catch(()=>{}):(i&&e.resume().catch(()=>{}),t.gain.setTargetAtTime(i?.31:0,e.currentTime,i?.35:.035),i||(c=setTimeout(()=>{!o&&!i&&e.suspend().catch(()=>{})},220))))}return{setEnabled(t){if(o)return!1;try{i=!!(t&&(e||f()))}catch{i=!1}return p(),i},setPaused(e){a=e,p()},tune:d,scan(){if(!i||a||!e||e.state!==`running`)return;let r=e.createOscillator(),o=e.createGain(),c=e.currentTime;r.type=`sine`,r.frequency.value=u[Math.floor(s/3)%u.length]*7.5,o.gain.setValueAtTime(1e-5,c),o.gain.exponentialRampToValueAtTime(.042,c+.06),o.gain.exponentialRampToValueAtTime(1e-5,c+1.35),r.connect(o),o.connect(t),o.connect(n),r.start(),r.stop(c+1.5),r.onended=()=>{r.disconnect(),o.disconnect()}},dispose(){o=!0,clearTimeout(c);for(let{oscillator:e}of l)e.stop();r?.disconnect(),n?.disconnect(),t?.disconnect(),e&&e.state!==`closed`&&e.close().catch(()=>{})}}}var{clamp:U,lerp:ge}=te,_e=`starseeds-arcturian`,W=1.75,ve=.49;async function ye(e,n={}){let r=n.entries||[];if(!r.length)throw Error(`The observatory needs at least one exhibit.`);if(n.signal?.aborted)throw new DOMException(`Archive closed`,`AbortError`);let a=e.ownerDocument,o=a.defaultView,s=a.createElement(`canvas`);s.className=`observatory-canvas`,s.tabIndex=0,s.setAttribute(`aria-label`,`Observatory. Use the arrow keys to travel and Enter to inspect a specimen.`);let u=new v({canvas:s,antialias:!0,alpha:!1,powerPreference:`high-performance`});u.outputColorSpace=p,u.toneMapping=0,u.setClearColor(197381),e.prepend(s);let d=new c,f=new t(29,1,.05,100),m=fe(),h=new l;d.add(m.mesh,h);let _=new Map(r.map((e,t)=>[e.id,t])),ne=new T,y=new T,b=new T,S=new i,C=new g,re=new g,w=new ee,E=he(),ie=new AbortController,D=-1,O,k,A=0,j=0,M=0,N=0,P=null,F=1,I=0,ae=0,L=0,R,oe=null,z=1,B=1,V=!1,H=5,se=.68,ce=.47,le=1,de=!1,ye=!1,G=!1,K=!1,q=!!n.reducedMotion,be=!1,xe=0,Se=0,Ce=0,we=0,Te=0,Ee=typeof n.onCaptureReady==`function`,De=typeof ResizeObserver==`function`?new ResizeObserver(Pe):null,J=me(e,He,n.onHover,()=>E.scan());function Y(e,t,n,r={}){e.addEventListener(t,n,{...r,signal:ie.signal})}function X(){return!ye&&!G&&!K&&!a.hidden}function Oe(){o.cancelAnimationFrame(A),A=0,j=0}function Z(){de&&!A&&X()&&!Ee&&(A=o.requestAnimationFrame(Fe))}function ke(e){return be=E.setEnabled(!!e),n.onSoundChange?.(be),be}function Ae(e){ye=!!e,E.setPaused(!X()),ye?(Oe(),Q()):Z()}function Q(){delete s.dataset.hit,J.hide(),oe=null}function je(){P&&=(d.remove(P.rig),P.model.dispose(),null)}function Me(e,t=0,i=!1){if(K||e<0||e>=r.length||e===D)return!1;Q();let a=D<0,o=ue(r[e],e),c;try{c=pe(o,e,V)}catch(e){throw o.dispose(),e}if(je(),O){if(h.remove(O.object,k.object),k.dispose(),!i&&!q&&X()&&N>.58&&!Ee){let e=new l;e.rotation.copy(h.rotation),e.add(O.object),d.add(e),P={rig:e,model:O,time:0,depth:H,start:N/W}}else O.dispose()}return D=e,O=o,k=c,w.setFromObject(O.object,!0),w.getSize(re),h.add(O.object,k.object),I=t,F=a||i||q?1:0,N=W*(i||q?1:a?ve:0),ae=0,L=0,s.dataset.destination=r[e].id,E.tune(e),Ne(),$(0),o.ready?.then(()=>{X()&&O===o&&!Ee&&($(0),Z())}),n.onDestination?.(r[e].id),Z(),!0}function Ne(){if(!O)return;let e=Math.tan(te.degToRad(f.fov*.5)),t=V?.88:.55,n=V?.38:.63;H=Math.max(re.x*.5/(z/B*e*t),re.y*.5/(e*n))+re.z*.32,f.position.set(0,0,H),f.updateMatrixWorld()}function Pe(){if(K)return;let t=e.getBoundingClientRect();z=Math.max(1,t.width),B=Math.max(1,t.height),V=z<=900&&z<=B,se=V?.51:.68,ce=V?.34:.47,le=Math.min(o.devicePixelRatio||1,V?1.75:2,2500/Math.max(z,B)),u.setPixelRatio(le),u.setSize(z,B,!1),f.aspect=z/B,f.setViewOffset(z,B,z*(.5-se),B*(.5-ce),z,B),f.updateProjectionMatrix(),m.uniforms.view.value.set(z,B),m.uniforms.origin.value.set(se,1-ce),Ne(),J.resize(),X()&&O&&$(0),Z()}function $(t,n=null){if(!O||G||K)return;M+=t,N=Math.min(W,N+t),F=Math.min(1,F+t/.87);let r=n??(q?1:U(N/W,0,1)),i=q?0:(1-F)**3,a=t===0?0:1-Math.exp(-t*6);b.lerp(y,a),L=ge(L,ae,q?1:a);let o=q?0:Math.sin(M*.105)*.03;if(P){let e=P;e.time+=t;let n=U(e.time/.32,0,1),r=H/e.depth;e.rig.scale.setScalar(r*(1-.08*n)),e.rig.position.set(-I*.51*n*n*r,.09*n*r,-.54*n*r),e.model.setFormation(e.start*(1-n*n*(3-2*n))),e.model.update(M),(n>=1||q)&&je()}h.position.set(I*i*.52,Math.abs(I)*i*.14,-i*.83),h.rotation.set(q?0:b.y*.028,L+o+(q?0:b.x*.055)+I*i*.085,I*i*.05),m.uniforms.shift.value.copy(b).multiplyScalar(q?0:3),O.setFormation(r),O.update(M),k.uniforms.ratio.value=le,k.uniforms.progress.value=r,k.object.visible=r>0&&r<1,e.toggleAttribute(`data-forming`,r<1),u.render(d,f)}function Fe(e){if(A=0,!X())return;let t=R||F<1||N<W||b.distanceToSquared(y)>.002;if(!q&&!t&&j&&e-j<(V?31:21)){Z();return}let n=j?Math.min((e-j)/1e3,.09):0;j=e,$(n),q||Z()}function Ie(e){if(!e)return Q(),!1;let t=_.get(e);return t!==void 0&&Me(t,Math.sign(t-D))}function Le(e){if(!X()||!Number.isFinite(e)||!Math.sign(e))return!1;let t=Math.sign(e);return Me((D+t+r.length)%r.length,t)}function Re(){return!X()||q||!O?!1:(Q(),je(),N=0,F=1,$(0),Z(),!0)}function ze(e){q=!!e,J.setReducedMotion(q),q&&(je(),N=W,F=1,y.set(0,0),b.set(0,0),Oe()),X()&&($(0),Z())}function Be(e,t){if(!O||!X())return!1;let n=s.getBoundingClientRect();return ne.set((e-n.left)/z*2-1,1-(t-n.top)/B*2),S.setFromCamera(ne,f),S.intersectObjects(O.pickables,!1).length>0}function Ve(e){let t=J.bounds(e);if(t)return t;if(!O||r[D].id!==e)return null;let n=s.getBoundingClientRect(),i=new x;for(let e of[w.min.x,w.max.x])for(let t of[w.min.y,w.max.y])C.set(e,t,0).applyMatrix4(h.matrixWorld).project(f),i.expandByPoint(new T(n.left+(.5+C.x*.5)*z,n.top+(.5-C.y*.5)*B));return new DOMRect(i.min.x,i.min.y,i.max.x-i.min.x,i.max.y-i.min.y)}function He(e,t){if(!X()||e!==r[D]?.id)return;o.clearTimeout(xe);let i=t||Ve(e);xe=o.setTimeout(()=>{X()&&e===r[D]?.id&&n.onSelect?.(e,i)},0)}function Ue(e,t){J.show(r[D],{x:e,y:t}),s.dataset.hit=``}function We(e){if(!X())return;if(R){if(R.id!==e.pointerId)return;let t=e.clientX-R.x,n=e.clientY-R.y;Math.hypot(t,n)>9&&(R.moved=!0,s.dataset.dragging=``,Q(),Math.abs(t)>Math.abs(n)&&(ae=U(R.rotation+t/z*2.8,-1.15,1.15),q&&$(0)));return}if(e.pointerType===`touch`)return;let t=s.getBoundingClientRect();y.set(U(2*(e.clientX-t.left)/z-1,-1,1),U(1-2*(e.clientY-t.top)/B,-1,1)),Be(e.clientX,e.clientY)?Ue(e.clientX,e.clientY):(delete s.dataset.hit,J.delayHide())}function Ge(e){X()&&e.button===0&&!R&&e.isPrimary&&(n.onActivity?.(),R={id:e.pointerId,x:e.clientX,y:e.clientY,rotation:L,moved:!1},s.setPointerCapture?.(e.pointerId))}function Ke(e){if(!R||R.id!==e.pointerId)return;let t=R;if(R=null,delete s.dataset.dragging,s.hasPointerCapture?.(e.pointerId)&&s.releasePointerCapture(e.pointerId),!X()||e.type===`pointercancel`)return;let n=e.clientX-t.x,i=e.clientY-t.y;if(t.moved||Math.hypot(n,i)>10){Math.abs(i)>Math.max(40,B*.055)&&Math.abs(i)>1.18*Math.abs(n)&&Le(-Math.sign(i));return}if(!Be(e.clientX,e.clientY)){Q();return}let a=r[D].id;e.pointerType===`touch`&&oe!==a?(oe=a,Ue(e.clientX,e.clientY)):(Ue(e.clientX,e.clientY),He(a))}function qe(e){if(!X()||e.ctrlKey)return;let t=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(!t)return;e.preventDefault(),n.onActivity?.();let r=performance.now(),i=r-Ce,a=Math.sign(t);(i>180||a!==Te)&&(Se=0),Ce=r,Te=a,we&&r-we<450||we&&i<90&&Math.abs(t)<8||(Se+=t*(e.deltaMode===1?16:e.deltaMode===2?B:1),Math.abs(Se)>=42&&(Le(a),Se=0,we=r))}function Je(e){if(!X()||e.altKey||e.ctrlKey||e.metaKey)return;let t={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1};if(e.key in t)Le(t[e.key]);else if(e.key===`Enter`||e.key===` `){let e=r[D].id;if(J.id===e)He(e);else{let e=s.getBoundingClientRect();Ue(e.left+z*se,e.top+B*ce)}}else if(e.key===`Escape`)Q();else return;e.preventDefault(),e.stopPropagation(),n.onActivity?.()}async function Ye({time:e=0,formation:t=1,destination:n}={}){if(K||G)return;n&&_.has(n)&&Me(_.get(n),0,!0);let r=O;if(await r.ready,!(r!==O||K||G))return Q(),y.set(0,0),b.set(0,0),ae=L=0,F=1,M=e,N=U(t,0,1)*W,$(0,U(t,0,1)),s}function Xe(){K||(K=!0,Oe(),o.clearTimeout(xe),ie.abort(),De?.disconnect(),n.signal?.removeEventListener(`abort`,Xe),je(),O?.dispose(),k?.dispose(),m.dispose(),E.dispose(),J.dispose(),u.dispose(),s.remove(),delete e.dataset.forming,delete e.dataset.renderer)}try{if(Y(s,`pointerdown`,Ge),Y(s,`pointermove`,We),Y(s,`pointerup`,Ke),Y(s,`pointercancel`,Ke),Y(s,`pointerleave`,e=>{R||e.pointerType===`touch`||(y.set(0,0),delete s.dataset.hit,e.relatedTarget?.closest?.(`.observatory-scan`)?J.hold():J.delayHide())}),Y(s,`wheel`,qe,{passive:!1}),Y(s,`keydown`,Je),Y(a,`visibilitychange`,()=>{E.setPaused(!X()),X()?Z():Oe()}),Y(s,`webglcontextlost`,t=>{t.preventDefault(),G=!0,Oe(),Q(),E.setPaused(!0),e.dataset.renderer=`index`,n.onFailure?.(Error(`Observatory graphics context lost`))}),Y(s,`webglcontextrestored`,()=>{K||(G=!1,Pe(),E.setPaused(!X()),de&&(e.dataset.renderer=`webgl`,n.onReady?.(`webgl`),Z()))}),n.signal?.addEventListener(`abort`,Xe,{once:!0}),De?.observe(e),Y(o,`resize`,Pe),Pe(),J.setReducedMotion(q),Me(_.get(n.initialId)??_.get(_e)??0,0,Ee||n.arrival===!1),await O.ready,K)throw new DOMException(`Archive closed`,`AbortError`);return $(0),de=!0,G||(e.dataset.renderer=`webgl`,n.onReady?.(`webgl`)),Ee?n.onCaptureReady(Ye):Z(),{focus:Ie,step:Le,replayFormation:Re,getTapeBounds:Ve,setSound:ke,setPaused:Ae,setReducedMotion:ze,dispose:Xe,get soundEnabled(){return be},get backend(){return G?`index`:`webgl`}}}catch(e){throw Xe(),e}}export{ye as createArchiveScene};