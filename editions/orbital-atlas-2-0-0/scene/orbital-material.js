export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in float surface;
layout(location=4) in mat4 instance;
layout(location=8) in float variant;
uniform mat4 uTower,uCamera;
out vec3 vNormal,vWorld,vCenter;
out vec2 vUv;
flat out int vSurface;
flat out float vSeed;
void main(){
 mat4 world=uTower*instance;
 vWorld=(world*vec4(position,1.)).xyz;
 vNormal=mat3(world)*normal;vCenter=world[3].xyz;vUv=uv;
 vSurface=int(surface+.5);vSeed=variant;
 gl_Position=uCamera*vec4(vWorld,1.);
 gl_Position.z=gl_Position.z*2.-gl_Position.w;
}`;
export const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 vNormal,vWorld,vCenter;
in vec2 vUv;
flat in int vSurface;
flat in float vSeed;
uniform sampler2D uCloud,uMoon;
uniform vec3 uEye,uKey,uRim;
out vec4 frag;
const float TAU=6.2831853;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float coarse(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float strip(vec3 dir,vec3 to,vec2 span,float rough){
 vec3 f=normalize(to);float a=dot(dir,f);if(a<=0.)return 0.;
 vec3 right=normalize(cross(vec3(0.,1.,0.),f));
 vec3 hit=dir*length(to)/a-to;vec2 xy=vec2(dot(hit,right),dot(hit,cross(f,right)))/span;
 float edge=max(abs(xy.x),abs(xy.y));return 1.-smoothstep(.72-rough,1.05+rough,edge);
}
vec3 panels(vec3 dir,float rough){
 return vec3(.1,.12,.15)*(.4+.6*max(dir.y,0.))
 +vec3(2.4,2.23,2.04)*strip(dir,vec3(-1.3,2.9,1.7),vec2(2.25,.88),rough)
 +vec3(.83,.90,1.05)*2.1*strip(dir,vec3(2.5,1.65,-2.),vec2(2.8,.42),rough)
 +vec3(1.40,.15,.07)*strip(dir,vec3(-3.,-.8,-.8),vec2(1.3,1.7),rough)
 +vec3(1.,.75,.51)*1.9*strip(dir,vec3(2.4,-1.1,1.1),vec2(.33,1.3),rough);
}
float band(float u,float f){float w=fwidth(u*f);return .5+.5*sin(u*f*TAU)*exp(-4.*w*w);}
void main(){
 vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
 vec3 v=normalize(uEye-vWorld),l=normalize(uKey),rim=normalize(uRim);
 bool celestial=vSurface==6||vSurface==7||vSurface==8||vSurface==9;
 if(celestial)l=normalize(vec3(-.89,.61,-.055)+.065*uKey);
 float nv=sat(dot(n,v)),nl=dot(n,l),fr=pow(1.-nv,3.2);
 float variant=fract(vSeed*.618034);
 vec2 uv=vUv;vec3 col=vec3(.45,.46,.46),emission=vec3(0.);
 float metal=.88,rough=.28;
 if(vSurface==1){col=mix(vec3(.38,.014,.006),vec3(.74,.048,.018),variant);metal=.58;rough=.26;}
 if(vSurface==2){col=vec3(.63,.35,.145);metal=.91;rough=.25;}
 if(vSurface==3){col=vec3(.030,.034,.040);metal=.57;rough=.36;}
 if(vSurface==4){col=vec3(.96,.73,.44);emission=vec3(.99,.56,.22)*1.2;metal=.1;}
 if(vSurface==5){col=vec3(.28,.005,.012);emission=vec3(.20,.002,.009)*(.25+fr);metal=.74;rough=.115;}
 if(vSurface==12){col=vec3(.37,.38,.39);metal=.65;rough=.32;}
 if(vSurface==13){col=vec3(.97,.07,.012);emission=vec3(1.40,.075,.019);metal=.21;}
 if(vSurface==11){
   vec2 grid=abs(fract(uv*vec2(7.,11.))-.5)*2.;
   float seams=smoothstep(.9,.99,max(grid.x,grid.y));
   col=mix(vec3(.026,.061,.104),vec3(.38,.258,.14),seams);
   col+=vec3(.015,.028,.052)*band(uv.y,110.);metal=.74;rough=.24;
 }
 if(vSurface==6){
   vec2 map=vec2(fract(uv.x+.11+variant*.47),uv.y);
   vec3 dat=texture(uCloud,map).rgb;float lum=dot(dat,vec3(.28,.58,.14));
   float belts=clamp((lum-.225)*2.05,0.,1.);
   col=mix(vec3(.036,.002,.004),vec3(.255,.011,.014),smoothstep(.0,.53,belts));
   col=mix(col,vec3(.540,.049,.021),smoothstep(.39,.83,belts));
   col=mix(col,vec3(.70,.156,.076),smoothstep(.78,.998,belts));
   col*=.75+.22*band(map.y+dat.r*.006,82.)+.12*(coarse(map*vec2(120.,290.))-.5);
   metal=.04;rough=.92;
   emission+=vec3(.37,.076,.025)*pow(1.-nv,7.)*(.10+.90*sat(nl+.43));
 }
 if(vSurface==7){
   float r=clamp(uv.x,0.,1.),longwave=coarse(vec2(r*29.,.4)),dust=coarse(vec2(r*260.,1.2));
   float grain=.31*band(r,159.)+.21*band(r,94.)+.18*band(r,53.)+.30*longwave;
   float divide=(1.-smoothstep(.009,.019,abs(r-.737)))*.94+(1.-smoothstep(.002,.008,abs(r-.31)))*.56;
   float density=sat(.07+grain*.99-divide);
   col=mix(vec3(.021,.006,.012),vec3(.49,.028,.018),density*density);
   float ribs=max(max(1.-smoothstep(.001,.009,abs(r-.17)),1.-smoothstep(.001,.007,abs(r-.68))),1.-smoothstep(.002,.013,abs(r-.925)));
   float graphite=.55*(1.-smoothstep(.012,.023,abs(r-.395)))+.68*(1.-smoothstep(.035,.079,abs(r-.748)))+.31*(1.-smoothstep(.015,.05,abs(r-.066)));
   col=mix(col,vec3(.023,.020,.025),sat(graphite));
   col=mix(col,vec3(.43,.28,.22),ribs*.64);
   col*=.66+.34*dust;
   // Planet shadow wraps around the actual disk in the key-light direction.
   vec3 ray=vWorld-vCenter;float along=dot(ray,l);
   float planetShadow=(1.-smoothstep(.195,.221,length(ray-l*along)))*step(along,0.);
   float forward=sat(dot(normalize(ray),l)*.5+.5);
   col*=.69+.59*forward;
   col+=vec3(.28,.208,.174)*ribs*pow(forward,2.);
   col*=1.-.73*planetShadow;
   metal=.29;rough=.66;emission=col*.080+vec3(.14,.09,.07)*ribs*pow(forward,4.);
 }
 if(vSurface==8||vSurface==9){
   vec2 map=vec2(fract(uv.x+variant*.87),uv.y);
   float h=texture(uMoon,map).r,h2=texture(uMoon,map+vec2(.0017,.0012)).r;
   float relief=clamp((h-h2)*5.,-.28,.28);
   float value=sat((h-.14)*2.05);
   if(vSurface==8)col=mix(vec3(.026,.021,.024),vec3(.27,.239,.225),value);
   else{
     vec2 warped=map+.033*vec2(coarse(map*19.),coarse(map*vec2(23.,16.)));
     float continent=coarse(warped*vec2(13.,8.))+.25*coarse(warped*41.)+.13*coarse(warped*104.)+.15*value;
     col=mix(vec3(.004,.025,.033),vec3(.016,.123,.132),smoothstep(.24,.85,continent));
     col=mix(col,mix(vec3(.035,.050,.046),vec3(.18,.137,.089),value),smoothstep(.71,.85,continent));
     float cloud=coarse(warped*vec2(29.,41.))*.66+coarse(warped*98.)*.20+.16*value;
     col=mix(col,vec3(.30,.35,.32),smoothstep(.766,.970,cloud)*.58);
   }
   col*=1.+relief;metal=.07;rough=.83;emission=col*.012+vec3(.037,.09,.101)*fr*.26;
 }
 if(vSurface==10){
   float a=coarse(uv*vec2(29.,17.)),b=coarse(uv*vec2(102.,72.)+a*4.),c=coarse(uv*vec2(218.,141.)+b*2.);
   float heat=pow(sat(a*.3+b*.46+c*.24),1.37);
   col=mix(vec3(.32,.014,.002),vec3(.84,.26,.043),heat);
   emission=col*(.24+heat*.66+fr*.12);metal=.0;rough=.85;
 }
 vec3 h=normalize(l+v);float power=mix(135.,7.,rough);
 vec3 direct=col*max(nl,0.)*vec3(1.20,1.09,1.)*(1.-metal*.66);
 vec3 reflected=panels(reflect(-v,n),rough*.35);
 vec3 spec=mix(vec3(.043),col,metal);
 vec3 sheen=reflected*(spec+(1.-spec)*fr*.6)*(1.-rough*.53);
 if(celestial || vSurface==10) sheen*=.14;
 vec3 fill=col*(vec3(.055,.070,.095)+vec3(.23,.066,.042)*max(dot(n,vec3(-.7,-.2,-.6)),0.));
 if(celestial)fill*=.36;
 vec3 color=direct+fill+sheen+emission+spec*pow(max(dot(n,h),0.),power)*(1.-rough)*1.35
 +vec3(.53,.34,.21)*pow(max(dot(n,rim),0.),3.)*fr*.65;
 frag=vec4(max(color,vec3(0.)),1.);
}`;
