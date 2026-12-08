import { formationGLSL } from './orbital-formation.js';

export const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in float surface;
layout(location=4) in mat4 instance;
layout(location=8) in float variant;
layout(location=9) in float formation;
uniform mat4 uTower, uCamera;
out vec3 vNormal, vWorld, vLocal;
out vec2 vUv;
flat out int vSurface;
flat out float vSeed, vFormation;
void main() {
  mat4 world = uTower * instance;
  vWorld = (world * vec4(position, 1.)).xyz;
  vNormal = mat3(world) * normal;
  vLocal = position;
  vUv = uv;
  vSurface = int(surface + .5);
  vSeed = variant;
  vFormation = formation;
  gl_Position = uCamera * vec4(vWorld, 1.);
  gl_Position.z = gl_Position.z * 2. - gl_Position.w;
}`;

// Only neutral light and a single ruby absorption spectrum enter the scene.
export const skyGLSL = `
float distantSilver(vec2 pixel) {
  vec2 cell = floor(pixel / 97.);
  vec2 random = fract(sin(vec2(dot(cell, vec2(13.17,78.27)), dot(cell, vec2(84.7,24.11)))) * 43458.545);
  float dist = length(mod(pixel, 97.) - mix(vec2(6.), vec2(91.), random));
  return .0026 + exp(-dist * dist * 1.45) * (.12 * smoothstep(.42, .98, random.x));
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;
in vec3 vNormal, vWorld, vLocal;
in vec2 vUv;
flat in int vSurface;
flat in float vSeed, vFormation;
uniform vec3 uEye, uKey;
uniform mat4 uCamera;
uniform sampler2D uRear;
uniform highp sampler2DArray uInscriptions;
uniform vec2 uPixel, uSkyShift;
uniform float uStorage;
uniform int uPass;
out vec4 frag;
${formationGLSL}
${skyGLSL}

const vec3 ruby = vec3(1., .0065, .0065);
float saturate(float n) { return clamp(n, 0., 1.); }

// Tapered strip lights are fixed in the studio, slightly offset from its axis.
// Each curved, extended reflection breaks up naturally on bevels and facets.
float ribbon(vec3 ray, vec3 direction, float rotation, float bend, vec2 extent) {
  vec3 axis = normalize(direction);
  float incidence = dot(ray, axis);
  if (incidence <= .04) return 0.;
  vec3 right = normalize(cross(vec3(0., 1., 0.), axis));
  vec3 up = cross(axis, right);
  vec2 hit = vec2(dot(ray, right), dot(ray, up)) / incidence;
  vec2 axis2 = vec2(cos(rotation), sin(rotation));
  float along = dot(hit, axis2) / extent.y;
  float across = dot(hit, vec2(-axis2.y, axis2.x)) - bend * (along * along - .22);
  float tail = exp(-1.8 * along * along);
  float width = extent.x * (.38 + .62 * tail);
  float profile = exp2(-1.65 * across * across / (width * width));
  return tail * profile;
}

vec3 rearLight(vec2 uv) {
  vec4 layer = texture(uRear, clamp(uv, 0., 1.)) / uStorage;
  float density = layer.a;
  float transmittance = exp(-density);
  vec3 light = layer.rgb * (1. - transmittance) / max(density, .0005);
  return light + vec3(distantSilver(uv / uPixel + uSkyShift)) * transmittance;
}

void main() {
  float formed = orbitMaterialize(vLocal, vFormation, vSeed);
  if (formed < .006) discard;
  // The nearest-depth pass uses exactly the same forming silhouette as both
  // colour passes. Keeping depth per sample also antialiases the thin glass rims.
  if (uPass == 0) { frag = vec4(0.); return; }

  vec3 view = normalize(uEye - vWorld);
  vec3 n = normalize(vNormal);
  if (dot(n, view) < 0.) n = -n;
  float nv = saturate(dot(n, view));
  float edge = 1. - nv;
  float fresnel = .041 + .83 * pow(edge, 4.5);
  float bevel = pow(edge, 2.5);
  bool isFolio = vSurface == 14;
  bool isRing = vSurface == 7 || isFolio;
  bool isSphere = vSurface == 6 || vSurface == 8 || vSurface == 9 || vSurface == 10;
  float red = (isFolio || vSurface == 1 || vSurface == 5 || vSurface == 6 || vSurface == 10 || vSurface == 13) ? 1. : 0.;
  vec3 body = mix(vec3(.74), ruby, red);
  vec3 key = normalize(vec3(-.63,.71,.24) + .025 * uKey);
  vec3 reflected = reflect(-view, n);
  vec3 positionInStudio = vec3(vWorld.x, vWorld.y-uEye.y, vWorld.z);
  vec3 keyCard = vec3(-1.44, 1.84, .05) - .52 * positionInStudio;
  vec3 rimCard = vec3(1.04, .16, -1.07) - .21 * positionInStudio;
  float mainPanel = ribbon(reflected, keyCard, .46, .23, vec2(.065, 1.18));
  float sideCard = ribbon(reflected, rimCard, -.94, -.20, vec2(.059, 1.32));
  float lowCard = ribbon(reflected, vec3(-.52,-1.38,-.18), .22, .16, vec2(.13,.89));
  float chest = pow(saturate(dot(reflected,normalize(keyCard))),11.);
  float underLight = pow(saturate(dot(reflected,normalize(vec3(.52,-.31,-.73)))),8.);
  float broad = .30 + .70 * saturate(.5 + .5 * dot(n, key));
  float grazing = bevel * (.28 + .72 * broad);
  float thickness = isSphere ? .79 : (isRing ? .13 : .37);
  // Different dielectrics have different optical path lengths. Their diffuse
  // field stays dark; the bottom caustic and the outer Fresnel line define volume.
  float backLight = pow(saturate(dot(-n, key) * .5 + .5), 3.0);
  float inner = (isSphere ? .112 : .047) * backLight + .016 * broad;
  float rimLine = smoothstep(.79,.99,edge);
  float broadSurface = isRing ? .19 : 1.;
  vec3 coating = body * ((.0055 + inner + .22 * grazing) * broadSurface)
               + vec3((mainPanel * 2.45 + sideCard * 2.42 + lowCard * .43) * (.076 + fresnel * .80))
               + vec3((chest * .020 + underLight * (.036+.042*bevel)) * broadSurface)
               + vec3(rimLine * (.075 + .30 * broad));
  if (vSurface == 0 || vSurface == 1) {
    // A broad strip softbox lifts the turned faces of a wing as it catches the light.
    float planeCard = ribbon(reflected, vec3(-.64, 1.32, 1.18) - .45 * positionInStudio,
                             -.45, .10, vec2(.30, 1.06));
    coating += (vec3(.052) + body * .11) * planeCard;
  }
  if (isRing) {
    // In the lathed optical blank these are the two actual ground bevels.
    float profile = vUv.y * 8.;
    float lip = min(min(abs(profile - 1.), abs(profile - 4.)),
                    min(abs(profile - 5.), min(abs(profile), abs(profile - 8.))));
    float hairline = 1. - smoothstep(.008, .034 + fwidth(profile) * .7, lip);
    coating += vec3(.008 * broad + hairline * (.025 + .16 * broad * broad));
  }
  if (isFolio) {
    // The two broad faces of the annulus have opposite directions as it turns.
    float profile = vUv.y * 8.;
    bool upper = profile >= 4. && profile <= 5.;
    bool lower = profile >= 0. && profile <= 1.;
    float across = upper ? profile - 4. : 1. - profile;
    float along = (upper ? vUv.x : -vUv.x) * 2. + .08;
    // Polished radial foil catches the same softbox at a different angle around the ring.
    vec3 tangent = dFdx(vWorld) * dFdy(vUv.y) - dFdy(vWorld) * dFdx(vUv.y);
    tangent *= inversesqrt(max(dot(tangent,tangent), 1.e-20));
    vec3 halfLight = normalize(normalize(keyCard) + view);
    float bandLight = pow(1. - saturate(abs(dot(halfLight,tangent))), 6.);
    float enamel = .039 + .119 * broad * broad + .11 * bandLight;
    coating += ruby * enamel + vec3(.004 + .076 * bandLight) * broad;
    if (upper || lower) {
      vec2 strip = vec2(along, 1. - across);
      float ink = textureGrad(uInscriptions, vec3(strip, vSeed), dFdx(strip), dFdy(strip)).r;
      float edgeRule = 1. - smoothstep(.008, .019 + fwidth(across), abs(across - .12));
      float quiet = smoothstep(.01,.19,abs(dot(n,view)));
      vec3 lettering = fract(along) > .82 ? vec3(.19 + .15 * broad) : vec3(.003);
      coating = mix(coating, lettering, ink * quiet * .96);
      // Short divisions follow the inner bevel and disappear below a readable pixel size.
      float phase = vUv.x * 72.;
      float interval = abs(fract(phase + .5) - .5);
      float major = 1. - step(.13, abs(fract(phase / 6. + .5) - .5));
      float stepWidth = max(fwidth(phase), .015);
      float tick = (1. - smoothstep(.018, .018 + stepWidth, interval))
                 * smoothstep(.91 - major * .09, .94 - major * .09, across)
                 * (1. - smoothstep(.25, .65, stepWidth));
      coating += vec3(.045 * edgeRule + .11 * tick) * broad;
    }
  }
  // Small inner glints are cut in the same red glass as the large pieces.
  if (vSurface == 5 || vSurface == 13) coating += ruby * (.022 + .26 * grazing);
  float density = (thickness * .56 + .09 + .34 * bevel * broadSurface) * formed;
  if (uPass == 1) {
    // Order-independent radiance/optical density of all surfaces behind the
    // true nearest depth. Front and rear faces both contribute to the cavity.
    float w = density;
    frag = vec4(coating * w, w) * uStorage;
    return;
  }
  // Refract in camera space. A second central sample at silhouettes prevents
  // a thin glass plate borrowing an unrelated object across its own outline.
  vec2 screen = gl_FragCoord.xy * uPixel;
  vec3 incident = -view;
  vec3 refracted = refract(incident, n, 1. / 1.49);
  vec4 origin = uCamera * vec4(vWorld,1.);
  vec4 ray = uCamera * vec4(vWorld + refracted * (.006 + .072 * thickness), 1.);
  vec2 bend = .5 * (ray.xy / ray.w - origin.xy / origin.w);
  vec3 transmitted = mix(rearLight(screen), rearLight(screen + bend), .72);
  vec3 absorption = mix(vec3(.38), vec3(.18, 1.63, 1.63), red);
  vec3 transmittance = exp(-absorption * density) * (1. - fresnel * formed * (isRing ? .44 : 1.));
  frag = vec4(coating * formed + transmitted * transmittance, 1.);
}`;
