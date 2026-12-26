// The engine's shaders. Light is worked out at the corners of the paper, not at every pixel: a facet of folded paper is
// flat, so its light is the same all over it. What is left for a pixel is one look at the paper's grain, the shadow,
// the mist and the picture's tone, which is what lets a phone draw it 120 times a second. Only glossy things (ink,
// ice, wet blots) get their highlight worked out pixel by pixel.

/** Slots in one row of the slot texture, and the texels each takes: three rows of a matrix, colour, glow. */
export const PER_ROW = 64,
  TEXELS = 5;

/** What is the same for everything in a frame. (std140: only vec4s and mat4s, in the order renderer.js writes them.) */
const FRAME = `
layout(std140) uniform Frame {
  mat4 uView;        // world to screen
  mat4 uShade;       // world to the shadow map (0..1)
  vec4 uEye;         // the camera; w: exposure
  vec4 uAhead;       // depth in front of the camera = dot(uAhead, vec4(place, 1))
  vec4 uSun;         // towards the sun; w: 1 if it throws shadows
  vec4 uSunLight;    // its light; w: how far a shadow is looked up off the surface
  vec4 uSky;         // light from above; w: how far from its place a shadow is looked up, in the map
  vec4 uGround;      // light from below; w: shadow bias
  vec4 uFog;         // the mist's colour on screen; w: density
  vec4 uLight;       // light on the backdrop
  vec4 uMist;        // the backdrop's air
  vec4 uRight;       // the camera's right and up
  vec4 uUp;
  vec4 uLamp;        // the lamp map: its middle on the page, and 1 / its width and height
  vec4 uLampK;       // how strong lamps are, how deep the clouds' shade, how far they have drifted
  vec4 uWash;        // the ink wash: how soft its edges are (in pixels), how many spills there are (and as the half after
                     // the point, how blank the paper is where nothing was ever painted); z: how far black and
                     // white have changed places (see NOIR); w: how grey the spills are
  vec4 uWashInk;     // the wash's own tint; w: how much of the picture is black and white
  vec4 uSpill[6];    // every spill, in pixels: its middle and radius, and then the same for the hole in it
};`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;`;

const SLOT = `
uniform highp sampler2D uSlots;
layout(location = 0) in vec3 aPlace;
layout(location = 1) in uint aSlot;
vec4 slot(int k) { return texelFetch(uSlots, ivec2(int(aSlot % ${PER_ROW}u) * ${TEXELS} + k, int(aSlot / ${PER_ROW}u)), 0); }`;

/**
 * Lamplight and the shade of passing clouds, from the lamp map (a tiny picture of the page, drawn afresh each frame):
 * every glow lights the paper round it, and a pixel pays one look for all of them. A quarter is "nothing here", less is
 * a cloud over the sun, more is lamplight.
 */
const LAMPS = `
uniform highp sampler2D uLamps;
mediump vec3 lamps(highp vec3 at) { return (texture(uLamps, at.xy).rgb * 4.0 - 1.0) * at.z; }`;

/**
 * The ink wash. Where the Hush has spilled over the page, only a painting in grey ink is left. Every spill is a round
 * stain (a Guardian's is as wide as its page) with the dark rim wet ink leaves, and with a hole in it where the colour
 * has come back: growing from inside, until nothing of the stain is left. Three can be in the picture at once.
 */
const WASH = `
highp float edge(highp vec2 at, highp float r, highp float s) {
  highp float d = (length(at) - r) / s;
  if (abs(d) > 2.0) return d;
  // (the edge runs in long soft tongues, as far as the paper was thirsty)
  return d + 0.42 * sin(at.y / s * 1.9 + at.x / s * 0.8) + 0.2 * sin(at.y / s * 4.7 - at.x / s * 2.9)
    + 0.1 * sin(at.x / s * 6.1 + at.y / s * 7.3);
}
mediump vec3 wash(mediump vec3 c) {
  if (uWash.w <= 0.0) return c;
  highp float s = uWash.x;
  mediump float k = 0.0, rim = 0.0;
  for (int i = 0; i < int(uWash.y); i++) {
    highp vec4 o = uSpill[i * 2], h = uSpill[i * 2 + 1];
    highp float d = -edge(gl_FragCoord.xy - o.xy, o.z, s);
    mediump float in1 = 1.0;
    if (h.z > 0.0) {
      highp float e = edge(gl_FragCoord.xy - h.xy, h.z, s);
      in1 = smoothstep(0.0, 1.0, e);
      d = min(d, e);
    }
    k = max(k, smoothstep(0.0, 1.0, d) * in1);
    rim = max(rim, 1.0 - abs(d - 0.25) * 3.5);
  }
  mediump float l = dot(c, vec3(0.3, 0.59, 0.11));
  mediump vec3 grey = uWashInk.rgb * mix(l * (0.8 + 0.28 * l) + 0.02, 0.8 + 0.2 * smoothstep(0.05, 0.5, l), fract(uWash.y) * 2.0);
  return mix(c, grey, k * uWash.w) * (1.0 - 0.2 * (1.0 - fract(uWash.y)) * uWash.w * max(rim, 0.0));
}`;

/**
 * Black and white: what is painted turns to bare paper with a few grey lines left on it, and whoever stands on it to one
 * black shape. Turned over, they are cut out of white paper before a page of ink.
 */
const NOIR = `
mediump vec3 noir(mediump vec3 c, mediump float painted) {
  mediump float k = uWashInk.w;
  if (k <= 0.0) return c;
  mediump float l = dot(c, vec3(0.3, 0.59, 0.11));
  mediump float page = 0.66 + 0.34 * smoothstep(0.05, 0.5, l), 
    shape = 0.02 + 0.3 * smoothstep(0.42, 0.62, l) + 0.68 * smoothstep(0.74, 0.86, l);
  mediump float night = 0.02 + 0.13 * smoothstep(0.25, 0.9, l), cut = 0.5 + 0.5 * smoothstep(0.1, 0.55, l);
  mediump float v = mix(mix(shape, cut, uWash.z), mix(page, night, uWash.z), painted);
  return mix(c, mix(vec3(0.07, 0.055, 0.09), vec3(0.98, 0.955, 0.9), v), k);
}`;

/** Sun and sky on paper of roughness r: light that takes the paper's colour, and the sheen, which doesn't. */
const LIGHT = `
void shine(vec3 n, vec3 v, float r, out vec3 sky, out float sun, out float sheen) {
  float nl = clamp(dot(n, uSun.xyz), 0.0, 1.0), nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 h = normalize(uSun.xyz + v);
  float nh = clamp(dot(n, h), 0.0, 1.0), vh = clamp(dot(v, h), 0.0, 1.0);
  float f = 0.04 + 0.96 * exp2((-5.55473 * vh - 6.98316) * vh);
  float a = r * r, a2 = a * a;
  float gv = nl * sqrt(a2 + (1.0 - a2) * nv * nv), gl = nv * sqrt(a2 + (1.0 - a2) * nl * nl);
  float d = nh * nh * (a2 - 1.0) + 1.0;
  sheen = nl * f * (0.5 / max(gv + gl, 1e-6)) * (a2 / (3.14159265 * d * d));
  sun = nl * 0.31830989 * (1.0 - f);
  // (the part of the sky's light the sheen keeps back)
  vec4 k = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float q = min(k.x * k.x, exp2(-9.28 * nv)) * k.x + k.y;
  float kept = 0.04 * (-1.04 * q + k.z) + (1.04 * q + k.w);
  sky = mix(uGround.rgb, uSky.rgb, n.y * 0.5 + 0.5) * 0.31830989 * (1.0 - kept);
}`;

const TONE = `
mediump vec3 screen(mediump vec3 c) {
  mediump float exposure = uEye.w;
  c *= exposure;
  mediump float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  mediump float p = max(c.r, max(c.g, c.b));
  if (p >= 0.76) {
    mediump float q = 1.0 - 0.0576 / (p - 0.52);
    c *= q / p;
    c = mix(c, vec3(q), 1.0 - 1.0 / (0.05 * (p - q) + 1.0));
  }
  mediump vec3 bright = 1.055 * pow(max(c, vec3(0.0031308)), vec3(0.41666)) - 0.055;
  return mix(bright, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
}`;

const SHADOW = `
uniform highp sampler2DShadow uShadow;
float shadow(vec3 p) {
  if (uSun.w == 0.0 || any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) return 1.0;
  // four looks a step and a half of the map apart. The card blends each between its neighbours, so together they make
  // one smooth soft edge, with no grain in it.
  vec2 q = vec2(uSky.w, -uSky.w);
  float z = p.z + uGround.w;
  return 0.25 * (texture(uShadow, vec3(p.xy + q.xx, z)) + texture(uShadow, vec3(p.xy + q.xy, z)) +
    texture(uShadow, vec3(p.xy + q.yx, z)) + texture(uShadow, vec3(p.xy + q.yy, z)));
}`;

/**
 * Paper. Parts, switched on by #define:
 *   GLOSS   the light worked out at every pixel
 *   MAP     a picture of its own instead of a sheet; its glow may take the picture's colours (uGlowMap)
 *   BLEND   see-through (premultiplied, so covering and adding light need no switch between them)
 *   MANY    instanced: matrix and colour come with each copy
 */
export const paperVS = (d) => `${HEAD}
${d}
${FRAME}
${SLOT}
layout(location = 2) in vec4 aNormal;
layout(location = 3) in vec4 aFinish;
layout(location = 4) in vec2 aUv;
layout(location = 5) in vec4 aColor;
#ifdef MANY
layout(location = 6) in vec4 iX;
layout(location = 7) in vec4 iY;
layout(location = 8) in vec4 iZ;
layout(location = 9) in vec4 iColor;
#endif
uniform vec4 uLie; // how the picture lies: repeat, offset
out highp vec3 vUv;
out highp vec3 vLamp; // place in the lamp map; z: how much of it reaches this deep into the page
out highp vec4 vShade; // place in the shadow map; w: 1 if it takes shadows
out mediump vec4 vColor;
out mediump vec4 vGlow; // w: mist
flat out mediump float vPainted; // 1 if the wash takes its colour
#ifdef GLOSS
out highp vec3 vNormal;
out highp vec3 vPlace;
out mediump float vRough;
#else
out mediump vec4 vSky; // w: the sun's sheen
out mediump float vSun;
#endif
#ifdef BLEND
out mediump float vAdds;
#endif
${LIGHT}
void main() {
  vec4 x = slot(0), y = slot(1), z = slot(2), tint = slot(3), glow = slot(4);
  #ifdef MANY
  x = iX; y = iY; z = iZ;
  #endif
  int flags = int(aNormal.w * 127.0 + 0.5);
  vec4 at = vec4(aPlace, 1.0);
  vec4 p = vec4(dot(x, at), dot(y, at), dot(z, at), 1.0);
  gl_Position = uView * p;
  // (the matrix of cofactors turns normals rightly whatever the piece is squeezed or mirrored by)
  vec3 a = cross(y.xyz, z.xyz), b = cross(z.xyz, x.xyz), c = cross(x.xyz, y.xyz);
  vec3 n = vec3(dot(a, aNormal.xyz), dot(b, aNormal.xyz), dot(c, aNormal.xyz));
  n *= (dot(x.xyz, a) < 0.0 ? -1.0 : 1.0) / max(length(n), 1e-12);
  vec3 v = normalize(uEye.xyz - p.xyz);
  if ((flags & 2) != 0 && dot(n, v) < 0.0) n = -n;
  float lit = float(flags & 1);
  vColor = aColor * tint;
  #ifdef MANY
  vColor *= iColor;
  #endif
  float deep = dot(uAhead, p) * uFog.w;
  vGlow = vec4(aFinish.rgb * 2.0 + glow.rgb, (flags & 4) != 0 ? 1.0 - exp(-deep * deep) : 0.0);
  vUv = vec3(aUv * uLie.xy + uLie.zw, float((flags >> 4) & 3));
  vPainted = float(flags >> 6);
  vShade = vec4((uShade * vec4(p.xyz + n * uSunLight.w, 1.0)).xyz, (flags & 8) != 0 ? 1.0 : 0.0);
  vLamp = vec3((p.xy - uLamp.xy) * uLamp.zw + 0.5, lit * smoothstep(-8.0, -2.5, p.z) * (1.0 - smoothstep(1.5, 5.0, p.z)));
  #ifdef GLOSS
  vNormal = n;
  vPlace = p.xyz;
  vRough = max(aFinish.a, 0.045);
  #else
  shine(n, v, max(aFinish.a, 0.045), vSky.rgb, vSun, vSky.a);
  // (what is not lit shows its own colour)
  vSky = mix(vec4(1.0, 1.0, 1.0, 0.0), vSky, lit);
  vSun *= lit;
  #endif
  #ifdef BLEND
  vAdds = glow.a;
  #endif
}`;

export const paperFS = (d) => `${HEAD}
precision mediump sampler2DArray;
${d}
${FRAME}
in highp vec3 vUv;
in highp vec3 vLamp;
in highp vec4 vShade;
in mediump vec4 vColor;
in mediump vec4 vGlow;
flat in mediump float vPainted;
#ifdef GLOSS
in highp vec3 vNormal;
in highp vec3 vPlace;
in mediump float vRough;
${LIGHT}
#else
in mediump vec4 vSky;
in mediump float vSun;
#endif
#ifdef BLEND
in mediump float vAdds;
#endif
#ifdef MAP
uniform mediump sampler2D uMap;
uniform float uGlowMap;
#else
uniform mediump sampler2DArray uSheets;
#endif
out mediump vec4 color;
${TONE}
${SHADOW}
${LAMPS}
${WASH}
${NOIR}
void main() {
  #ifdef MAP
  mediump vec4 paper = texture(uMap, vUv.xy);
  mediump vec3 glow = vGlow.rgb * mix(vec3(1.0), paper.rgb, uGlowMap);
  #else
  mediump vec4 paper = vec4(texture(uSheets, vUv).rgb, 1.0);
  mediump vec3 glow = vGlow.rgb;
  #endif
  paper *= vColor;
  #ifdef GLOSS
  vec3 sky;
  float sun, sheen;
  shine(normalize(vNormal), normalize(uEye.xyz - vPlace), vRough, sky, sun, sheen);
  #else
  mediump vec3 sky = vSky.rgb;
  mediump float sun = vSun, sheen = vSky.a;
  #endif
  mediump vec3 lamp = lamps(vLamp);
  mediump float open = 1.0 + min(lamp.b, 0.0);
  sun *= open;
  sheen *= open;
  if (sun > 0.0 && vShade.w > 0.5) {
    mediump float s = shadow(vShade.xyz);
    sun *= s;
    sheen *= s;
  }
  mediump vec3 light = uSunLight.rgb, mist = uFog.rgb;
  mediump vec3 c = screen(paper.rgb * (sky + sun * light + max(lamp, vec3(0.0))) + sheen * light + glow);
  c = mix(c, mist, vGlow.w);
  if (vPainted > 0.5) c = wash(c);
  c = noir(c, vPainted);
  #ifdef BLEND
  color = vec4(c * paper.a, paper.a * (1.0 - vAdds));
  #else
  color = vec4(c, 1.0);
  #endif
}`;

/** Only depth, seen from the sun. */
export const shadowVS = `${HEAD}
${FRAME}
${SLOT}
void main() {
  vec4 at = vec4(aPlace, 1.0);
  vec4 p = uShade * vec4(dot(slot(0), at), dot(slot(1), at), dot(slot(2), at), 1.0);
  gl_Position = vec4(p.xyz * 2.0 - 1.0, 1.0);
}`;
export const shadowFS = `${HEAD}
void main() {}`;

/** The hills and clouds of the backdrop: unlit paper seen through air. Its slot's colour is haze, and where the low
 *  mist ends and begins. */
export const airVS = `${HEAD}
${FRAME}
${SLOT}
layout(location = 5) in vec4 aColor;
out mediump vec3 vColor;
out highp vec2 vPlace;
flat out highp vec3 vAir;
void main() {
  vec4 at = vec4(aPlace, 1.0);
  gl_Position = uView * vec4(dot(slot(0), at), dot(slot(1), at), dot(slot(2), at), 1.0);
  vColor = aColor.rgb * uLight.rgb;
  vPlace = aPlace.xy;
  vAir = slot(3).rgb;
}`;
export const airFS = `${HEAD}
precision mediump sampler2DArray;
${FRAME}
uniform mediump sampler2DArray uSheets;
in mediump vec3 vColor;
in highp vec2 vPlace;
flat in highp vec3 vAir;
out mediump vec4 color;
${TONE}
${WASH}
${NOIR}
void main() {
  float g = texture(uSheets, vec3(vPlace * 0.09, 1.0)).r;
  float low = 1.0 - smoothstep(vAir.y, vAir.z, vPlace.y);
  color = vec4(noir(wash(screen(mix(vColor * (0.72 + 0.32 * g), uMist.rgb, vAir.x + (1.0 - vAir.x) * 0.5 * low))), 1.0), 1.0);
}`;

/** Soft glows and puffs: squares that face the camera, all of them in one draw. */
export const glowVS = `${HEAD}
${FRAME}
layout(location = 0) in vec4 iPlace; // w: bit 1 takes mist, bit 2 covers instead of adding light
layout(location = 1) in vec2 iSize;
layout(location = 2) in vec4 iColor;
out highp vec2 vUv;
out mediump vec4 vColor;
out mediump vec2 vAir;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  int bits = int(iPlace.w + 0.5);
  vec4 p = vec4(iPlace.xyz + uRight.xyz * ((c.x - 0.5) * iSize.x) + uUp.xyz * ((c.y - 0.5) * iSize.y), 1.0);
  gl_Position = uView * p;
  float deep = dot(uAhead, p) * uFog.w;
  vUv = c;
  vColor = iColor;
  vAir = vec2((bits & 1) != 0 ? 1.0 - exp(-deep * deep) : 0.0, float(bits >> 1));
}`;
export const glowFS = `${HEAD}
${FRAME}
uniform mediump sampler2D uMap;
in highp vec2 vUv;
in mediump vec4 vColor;
in mediump vec2 vAir;
out mediump vec4 color;
${TONE}
${NOIR}
void main() {
  vec4 t = texture(uMap, vUv) * vColor;
  // (light has no place in black and white; what covers, does)
  t.a *= 1.0 - uWashInk.w * (1.0 - vAir.y);
  // (light covers a little, too: gold over a bright page stays gold and doesn't burn out to white)
  color = vec4(noir(mix(screen(t.rgb), uFog.rgb, vAir.x), 0.0) * t.a, t.a * max(vAir.y, 0.5));
}`;

/** The lamp map's ground: clouds passing over the sun, as wide soft patches of shade. */
export const cloudVS = `${HEAD}
${FRAME}
out highp vec2 vPlace;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vPlace = uLamp.xy + (c - 0.5) / uLamp.zw;
  gl_Position = vec4(c * 2.0 - 1.0, 0.0, 1.0);
}`;
export const cloudFS = `${HEAD}
${FRAME}
in highp vec2 vPlace;
out mediump vec4 color;
void main() {
  // (they slant with the light, and no two are the same width)
  float x = vPlace.x + vPlace.y * 0.45 - uLampK.z;
  float k = sin(x * 0.21) + 0.7 * sin(x * 0.083 + 1.7) + 0.35 * sin(x * 0.47 + vPlace.y * 0.3);
  color = vec4(vec3(0.25 - 0.25 * uLampK.y * smoothstep(0.25, 1.25, k)), 1.0);
}`;
/** Every glow again, as the light it throws on the page round it. */
export const lampVS = `${HEAD}
${FRAME}
layout(location = 0) in vec4 iPlace;
layout(location = 1) in vec2 iSize;
layout(location = 2) in vec4 iColor;
layout(location = 3) in float iReach;
out highp vec2 vAt;
out mediump vec3 vColor;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) - 0.5;
  vec2 p = (iPlace.xy + c * iSize * iReach - uLamp.xy) * uLamp.zw;
  // (what hangs far behind the page or right before the eye lights nothing on it)
  float near = smoothstep(-8.0, -3.0, iPlace.z) * (1.0 - smoothstep(2.5, 5.0, iPlace.z));
  gl_Position = vec4(near > 0.0 ? p * 2.0 : vec2(2.0), 0.0, 1.0);
  vAt = c * 2.0;
  vColor = iColor.rgb * (iColor.a * near * uLampK.x * 0.25);
}`;
export const lampFS = `${HEAD}
in highp vec2 vAt;
in mediump vec3 vColor;
out mediump vec4 color;
void main() {
  float k = max(0.0, 1.0 - dot(vAt, vAt));
  color = vec4(vColor * k * k, 0.0);
}`;
