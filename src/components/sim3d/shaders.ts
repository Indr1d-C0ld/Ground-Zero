/** GLSL for the 3D scene. World units are metres, y up, ground zero at the origin. */

/** Effects as functions of ground distance, sampled in a 1D texture: R arrival time (s), G overpressure (psi), B fluence (cal/cm²). */
const LUT = /* glsl */ `
uniform sampler2D uLut;
uniform float uLutR;
vec3 effectsAt(float d) { return texture2D(uLut, vec2(sqrt(clamp(d / uLutR, 0., 1.)), .5)).rgb; }
// hills: factor on the pressure, factor on the heat, share of the fireball in view; all 1 on flat ground
uniform sampler2D uHills;
uniform vec3 uHillsBox;   // radius (0 = flat), columns, rows
vec3 hillsAt(vec2 xz) {
  float r = length(xz) / max(uHillsBox.x, 1.);
  if (uHillsBox.x < 1. || r >= 1.) return vec3(1.);
  float turn = fract(atan(xz.x, -xz.y) / 6.2831853 + 1.);
  vec3 t = texture2D(uHills, vec2((r * (uHillsBox.y - 1.) + .5) / uHillsBox.y, turn + .5 / uHillsBox.z)).rgb;
  return vec3(exp2(t.r * 5. - 3.), t.g, t.b);
}
`;

const LIGHT = /* glsl */ `
uniform vec3 uSun;        // direction
uniform vec3 uSunColor;
uniform vec3 uAmbient;
uniform vec3 uBurstPos;
uniform vec3 uBurstColor; // radiance at one reference distance
uniform float uBurstRef;
uniform vec3 uHaze;
uniform float uHazeD;
uniform vec3 uCam;
uniform vec4 uShade;      // cloud shadow: centre x,z, radius, strength
vec3 burstLight(vec3 p, vec3 n) {
  vec3 l = uBurstPos - p;
  float d2 = dot(l, l);
  return uBurstColor * (.25 + .75 * max(dot(n, l) / sqrt(d2), 0.)) * uBurstRef * uBurstRef / (d2 + uBurstRef * uBurstRef * .02);
}
float cloudShade(vec3 p) {
  float r = length(p.xz - uShade.xy) / max(uShade.z, 1.);
  return 1. - uShade.w * smoothstep(1.15, .55, r);
}
vec3 haze(vec3 c, vec3 p) {
  float d = distance(p, uCam);
  return mix(c, uHaze, 1. - exp(-d / uHazeD));
}
`;

const NOISE2 = /* glsl */ `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm2(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 17.; a *= .5; } return s; }
`;

export const TERRAIN_VERT = /* glsl */ `
varying vec3 vP;
varying vec2 vUv;
varying vec3 vN;
attribute float skirt;
varying float vSkirt;
void main() {
  vUv = uv; vN = normal; vSkirt = skirt;
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const TERRAIN_FRAG = /* glsl */ `
precision highp float;
varying vec3 vP; varying vec2 vUv; varying vec3 vN; varying float vSkirt;
uniform sampler2D uMap, uMapUp;
uniform vec4 uUp;         // this patch inside the coarser one: offset and scale of uv; scale 0 = no coarser one
uniform vec4 uHole;       // west, north, east, south of the finer patch; empty if west > east
uniform float uTime;      // seconds after the burst, <0 before
uniform float uShockR, uShockO, uFireR;
uniform float uIgnite, uSkirtR;
uniform int uRings;
uniform vec4 uRing[10];   // colour, radius
uniform float uRingO;
uniform sampler2D uFall;
uniform vec4 uFallBox;    // west, north, 1/side, 1/side
uniform sampler2D uFallWhen; // hour of arrival, logarithmic
uniform float uHours, uFallO;
uniform float uCrater;
uniform float uFade;      // radius where the ground melts into the haze
uniform float uLift;      // 0 = fireball where it burst, 1 = so high that no hill hides it
uniform vec4 uHint;       // before the burst: what the hills change; 1 = heat, 2 = blast; radius
uniform vec3 uHintLess, uHintMore;
${LUT}${LIGHT}${NOISE2}
void main() {
  if (vP.x > uHole.x && vP.x < uHole.z && vP.z > uHole.y && vP.z < uHole.w) discard;
  vec3 col = texture2D(uMap, vUv).rgb;
  if (uUp.z > 0.) { // photographs taken in different seasons: melt the edge into the coarser patch
    vec2 e = min(vUv, 1. - vUv);
    col = mix(texture2D(uMapUp, uUp.xy + vUv * uUp.z).rgb, col, smoothstep(0., .2, min(e.x, e.y)));
  }
  float water = smoothstep(.005, .05, col.b - col.r) * smoothstep(.3, .14, dot(col, vec3(.3, .59, .11)));
  col = max(mix(vec3(dot(col, vec3(.3, .59, .11))), col, 1.25), 0.) * .92;
  float d = length(vP.xz);
  vec3 fx = effectsAt(d);
  vec3 hills = hillsAt(vP.xz);
  fx.gb *= hills.xy;
  if (uTime > 0.) {
    float hit = smoothstep(0., .6 + fx.r * .08, uTime - fx.r);
    float n = fbm2(vP.xz / (90. + d * .06));
    // scorching follows the heat pulse, wreckage follows the shock
    float burnt = smoothstep(uIgnite * .8, uIgnite * 3.5, fx.b * (.55 + .9 * n)) * smoothstep(.05, 3., uTime) * (1. - water);
    float wreck = smoothstep(1.5, 9., fx.g * (.6 + .8 * n)) * hit * (1. - water * .8);
    vec3 ash = vec3(.075, .066, .058) * (.55 + .9 * n);
    vec3 rubble = mix(vec3(dot(col, vec3(.2))), vec3(.15, .13, .108), .62) * (.55 + .8 * n);
    col = mix(col, rubble, wreck * .72);
    col = mix(col, ash, burnt * .82);
    if (uCrater > 1.) {
      float k = smoothstep(uCrater * 2.6, uCrater * .7, d * (.85 + .3 * n));
      col = mix(col, vec3(.2, .17, .14) * (.5 + n), k * smoothstep(.2, 4., uTime));
    }
  }
  vec3 N = normalize(vN);
  vec3 lit = col * (uAmbient + uSunColor * max(dot(N, uSun), 0.) * cloudShade(vP)) + col * burstLight(vP, N) * mix(hills.y, 1., uLift);
  if (uHint.x > .5 && uTime < 0. && d < uHint.y) {
    float v = uHint.x < 1.5 ? hills.z - 1. : log2(hills.x) / 1.3219;
    vec3 tint = (v < 0. ? uHintLess : uHintMore) * (.3 + .7 * dot(lit, vec3(.33)));
    lit = mix(lit, tint, smoothstep(.1, .16, abs(v)) * (.22 + .45 * min(abs(v), 1.)));
  }
  if (uTime > 0.) {
    // fires inside the ignition zone, once the flash is over
    float f = fbm2(vP.xz / 26. + 7.);
    float spots = smoothstep(.6, .74, f) * smoothstep(uIgnite, uIgnite * 2.4, fx.b) * smoothstep(2., 25., uTime) * (1. - smoothstep(20000., 60000., uTime)) * smoothstep(uFireR * .8, uFireR * 1.6, d) * (1. - water);
    float flick = .65 + .35 * sin(uTime * .0 + f * 80. + vP.x * .01);
    lit += vec3(1.7, .52, .1) * spots * flick;
    // the front itself: a bright compressed rim and the dust it lifts
    float w = max(uShockR * .012, 14.);
    float rim = exp(-pow((d - uShockR) / w, 2.)) * uShockO;
    lit += (uSunColor * .35 + uAmbient) * rim * 1.1;
    float trail = smoothstep(uShockR - w * 14., uShockR, d) * step(d, uShockR) * uShockO;
    lit = mix(lit, (uAmbient + uSunColor * .5) * vec3(.62, .55, .46), trail * .4);
  }
  // fallout already on the ground, coloured by dose
  if (uFallO > 0.) {
    vec2 fuv = (vP.xz - uFallBox.xy) * uFallBox.zw;
    if (fuv.x > 0. && fuv.y > 0. && fuv.x < 1. && fuv.y < 1.) {
      vec4 fo = texture2D(uFall, fuv);
      float at = .2 * exp(texture2D(uFallWhen, fuv).r * 6.9078);
      float here = smoothstep(at * .94, at * 1.06, uHours);
      lit = mix(lit, fo.rgb * (.35 + .65 * (uAmbient + uSunColor * .6)), fo.a * here * uFallO);
    }
  }
  // threshold rings, constant width on screen
  float px = fwidth(d);
  for (int i = 0; i < 10; i++) {
    if (i >= uRings) break;
    float r = uRing[i].w;
    float line = 1. - smoothstep(px * .45, px * 1.25, abs(d - r));
    float glow = exp(-abs(d - r) / (px * 3.2)) * .16 + step(d, r) * .02;
    lit = mix(lit, uRing[i].rgb * 1.25, clamp(line + glow, 0., 1.) * uRingO);
  }
  lit = haze(lit, vP);
  float edge = smoothstep(uFade, uFade * .72, d);
  lit = mix(uHaze, lit, edge);
  gl_FragColor = vec4(lit, 1.);
}`;

export const BUILDING_VERT = /* glsl */ `
attribute vec4 info;   // centre x, centre z, height, seed*2 + roof
attribute float base;  // ground level under the building
uniform float uTime, uFireR, uFireY;
uniform float uLift;
varying vec3 vP; varying vec3 vN; varying float vChar, vDown, vH, vRoof, vSeed, vLit;
${LUT}
void main() {
  float roof = mod(info.w, 2.);
  float seed = (info.w - roof) / 2000.;
  float d = length(info.xy);
  vec3 fx = effectsAt(d);
  vec3 hills = hillsAt(info.xy);
  fx.gb *= hills.xy;
  vLit = mix(hills.y, 1., uLift);
  float h = info.z;
  // light houses give way near 5 psi, tall framed buildings between 10 and 20 (Glasstone ch. 5)
  float limit = mix(4.2, 13., clamp((h - 7.) / 45., 0., 1.)) * mix(.75, 1.3, seed);
  float broken = smoothstep(limit * .55, limit * 1.35, fx.g);
  float fall = uTime > 0. ? smoothstep(0., mix(.9, 3.5, clamp(h / 60., 0., 1.)), uTime - fx.r) : 0.;
  float gone = uTime > 0. && length(vec2(d, uFireY)) < uFireR ? smoothstep(0., .02, uTime) : 0.;
  float c = max(broken * fall, gone);
  vec3 p = position;
  float keep = mix(1., .06 + .2 * seed * (1. - smoothstep(15., 40., fx.g)), c);
  vec2 away = d > 1. ? info.xy / d : vec2(0.);
  float lean = p.y * broken * sin(3.14159 * min(fall, 1.)) * .55;
  p.y *= keep;
  p.xz += away * (lean + (1. - keep) * h * .22 * step(.5, p.y));
  p.y += base;
  vP = p; vN = normal; vRoof = roof; vH = position.y; vSeed = seed;
  vDown = c;
  vChar = uTime > 0. ? smoothstep(4., 22., fx.b) * smoothstep(.05, 2., uTime) : 0.;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export const BUILDING_FRAG = /* glsl */ `
precision highp float;
varying vec3 vP; varying vec3 vN; varying float vChar, vDown, vH, vRoof, vSeed, vLit;
uniform float uTime, uNight, uFade;
${LIGHT}${NOISE2}
void main() {
  vec3 tint = mix(vec3(.60, .56, .50), vec3(.46, .47, .50), fract(vSeed * 7.3));
  tint *= .72 + .5 * fract(vSeed * 13.7);
  vec3 col = mix(tint, tint * vec3(.78, .70, .64), vRoof);
  float near = smoothstep(3500., 600., distance(vP, uCam));
  // storeys and windows, only where they can be seen
  vec2 g = vec2(dot(vP.xz, vec2(-vN.z, vN.x)) / 3.4, vH / 3.2);
  vec2 cell = floor(g);
  vec2 q = abs(fract(g) - .5);
  float win = (1. - vRoof) * step(q.x, .27) * step(q.y, .3) * near * (1. - vDown);
  col = mix(col, vec3(.1, .12, .15), win * .75);
  vec3 dustc = vec3(.34, .30, .25) * (.6 + .7 * n2(vP.xz * .35));
  col = mix(col, dustc, vDown * .85);
  col = mix(col, vec3(.05, .045, .04), vChar * (.55 + .35 * vDown));
  vec3 N = normalize(vN);
  vec3 lit = col * (uAmbient * (.62 + .38 * N.y) + uSunColor * max(dot(N, uSun), 0.) * cloudShade(vP)) + col * burstLight(vP, N) * vLit;
  float lamp = step(.62, h21(cell + vSeed * 91.));
  lit += win * lamp * uNight * vec3(1., .74, .42) * .55;
  lit = haze(lit, vP);
  float d = length(vP.xz);
  lit = mix(uHaze, lit, smoothstep(uFade, uFade * .72, d));
  gl_FragColor = vec4(lit, 1.);
}`;

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Sky, fireball and cloud in one ray march. Output: premultiplied colour, transmittance in alpha. */
export const CLOUD_FRAG = /* glsl */ `
precision highp float;
precision highp sampler3D;
varying vec2 vUv;
uniform sampler2D uDepth;
uniform sampler3D uNoise;
uniform mat4 uInvVP;
uniform vec3 uCam, uSun, uSunColor, uAmbient, uHaze;
uniform float uHazeD;
uniform float uFrame;
uniform vec2 uRes;
uniform int uSteps;
uniform vec4 uCap;     // y, radius, height, opacity
uniform vec4 uStem;    // radius, opacity, top y, drift per metre of height
uniform vec4 uSkirt;   // radius, height, opacity, 0
uniform vec4 uShell;   // radius, opacity, y, 0
uniform vec4 uBall;    // y, radius, heat, power
uniform vec3 uDust;    // colour of the dust in stem and skirt
uniform vec3 uCloudCol;
uniform vec2 uDrift;   // unit vector downwind
uniform float uPhase;  // slow churning clock
uniform float uGround; // lowest terrain level

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

vec3 blackbody(float t) { // t 0..1 → from dull red to white-blue
  return vec3(1.) * mix(mix(vec3(1.6, .16, .02), vec3(2.4, .95, .22), smoothstep(0., .5, t)), vec3(2.6, 2.4, 2.2), smoothstep(.45, 1., t));
}

vec2 axis(float y) { return uDrift * uStem.w * y; } // the column leans with the wind

// signed distance to the smooth shape (metres); part: 0 cap, 1 stem, 2 skirt
float shape(vec3 p, out float part) {
  float d = 1e9; part = 0.;
  if (uCap.w > .001) {
    vec3 q = p - vec3(axis(uCap.x).x, uCap.x, axis(uCap.x).y);
    float R = uCap.y, H = uCap.z * .5;
    float e = R / H;                       // work in a space where the cap is as tall as wide
    vec3 s = vec3(q.x, q.y * e, q.z);
    float rho = length(s.xz);
    float tor = length(vec2(rho - R * .56, s.y + R * .1)) - R * .44;
    float dome = length(vec3(s.x, (s.y - R * .12) * 1.05, s.z)) - R * .8;
    float c = smin(tor, dome, R * .28) * min(1., 1. / e * 1.15);
    d = c;
  }
  if (uStem.y > .001) {
    vec2 a = axis(p.y);
    float top = uStem.z;
    float k = clamp(p.y / max(top, 1.), 0., 1.);
    float r = uStem.x * (.78 + .7 * exp(-k * 9.) + .75 * smoothstep(.72, 1., k));
    float c = max(length(p.xz - a) - r, p.y - top);
    if (c < d) part = 1.;
    d = smin(d, c, uStem.x * .7);
  }
  if (uSkirt.z > .001) {
    float rho = length(p.xz);
    vec2 q = vec2((rho - uSkirt.x * .66) / (uSkirt.x * .36), (p.y - uGround * .0) / uSkirt.y);
    float c = (length(q) - 1.) * min(uSkirt.y, uSkirt.x * .3) * .8;
    if (c < d) part = 2.;
    d = min(d, c);
  }
  return d;
}

float fbm(vec3 p) { return texture(uNoise, p).r * .62 + texture(uNoise, p * 2.7 + .31).r * .27 + texture(uNoise, p * 6.9 + .73).r * .11; }

// density 0..1 and how deep inside the cloud we are
float density(vec3 p, bool fine, out float part, out float deep) {
  float d = shape(p, part);
  float scale = part > 1.5 ? uSkirt.y * 1.4 : part > .5 ? max(uStem.x, 1.) * 1.3 : min(uCap.y, uCap.z) * .62;
  deep = -d / scale;
  if (d > scale * .55) return 0.;
  vec3 q = p;
  // boil: the cap rolls outwards over its rim, the stem climbs
  if (part < .5) {
    vec3 c = p - vec3(axis(uCap.x).x, uCap.x, axis(uCap.x).y);
    float rho = length(c.xz) + 1.;
    float ang = uPhase * .55;
    vec2 m = vec2(rho - uCap.y * .56, c.y * uCap.y / uCap.z * 2.);
    float f1 = fract(ang), f2 = fract(ang + .5);
    vec2 t = vec2(m.y, -m.x) / max(length(m), 1.) * scale;
    vec3 dir = vec3(c.x / rho, 0., c.z / rho);
    vec3 o1 = dir * t.x * (f1 - .5) + vec3(0, t.y * (f1 - .5), 0);
    vec3 o2 = dir * t.x * (f2 - .5) + vec3(0, t.y * (f2 - .5), 0);
    float w = abs(f1 * 2. - 1.);
    float a = fbm((q - o1 * 1.3) / (scale * 2.6)), b = fbm((q - o2 * 1.3) / (scale * 2.6) + .5);
    float n = mix(a, b, w);
    float e = d + (n - .44) * scale * 1.15;
    return smoothstep(0., -scale * .16, e);
  }
  if (part < 1.5) q.y -= uPhase * scale * 1.6;
  else q.xz -= normalize(p.xz + .01) * uPhase * scale * .8;
  float n = fbm(q / (scale * 2.3));
  float e = d + (n - .46) * scale * 1.05;
  return smoothstep(0., -scale * .22, e);
}

float phaseHG(float c, float g) { float k = 1. + g * g - 2. * g * c; return (1. - g * g) / (12.566 * k * sqrt(k)); }

void main() {
  vec4 n4 = uInvVP * vec4(vUv * 2. - 1., -1., 1.);
  vec4 f4 = uInvVP * vec4(vUv * 2. - 1., 1., 1.);
  vec3 ro = uCam;
  vec3 rd = normalize(f4.xyz / f4.w - n4.xyz / n4.w);
  float z = texture2D(uDepth, vUv).r;
  vec4 w4 = uInvVP * vec4(vUv * 2. - 1., z * 2. - 1., 1.);
  float tScene = z >= .99999 ? 1e9 : distance(w4.xyz / w4.w, ro);

  // vertical slab and cylinder around everything that can be dense
  float R = max(max(uCap.w > .0 ? uCap.y * 1.35 + length(axis(uCap.x)) : 0., uSkirt.z > 0. ? uSkirt.x * 1.15 : 0.), uStem.y > 0. ? uStem.x * 3. : 0.);
  float yTop = max(uCap.w > 0. ? uCap.x + uCap.z * .95 : 0., uSkirt.y * 2.);
  float yBot = min(uGround, 0.) - 50.;
  float t0 = 0., t1 = min(tScene, 1e8);
  bool hit = R > 1.;
  if (hit) {
    float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - R * R;
    float h = b * b - a * c;
    if (h < 0.) hit = false;
    else { h = sqrt(h); t0 = max(t0, (-b - h) / a); t1 = min(t1, (-b + h) / a); }
    float ya = (yTop - ro.y) / rd.y, yb = (yBot - ro.y) / rd.y;
    t0 = max(t0, min(ya, yb)); t1 = min(t1, max(ya, yb));
    if (t1 <= t0) hit = false;
  }

  vec3 col = vec3(0.);
  float T = 1.;
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uFrame * .61803);

  // fireball surface, analytic
  float tb = 1e9; vec3 bc = vec3(0.);
  if (uBall.y > 1. && uBall.z > .02) {
    vec3 oc = ro - vec3(0., uBall.x, 0.);
    float b = dot(oc, rd), c = dot(oc, oc) - uBall.y * uBall.y, h = b * b - c;
    if (h > 0.) {
      tb = -b - sqrt(h);
      if (tb < 0. && c < 0.) tb = 0.;
      if (tb >= 0. && tb < tScene) {
        vec3 n = (oc + rd * tb) / uBall.y;
        float cell = fbm(n * .55 + uPhase * .05 + vec3(.2, uPhase * .02, .4));
        float limb = pow(max(dot(n, -rd), 0.), .35);
        float temp = clamp(pow(uBall.z, 1.35) * (.5 + .95 * cell) * (.5 + .5 * limb), 0., 1.);
        bc = blackbody(temp) * (.75 + 5. * uBall.w + 1.1 * temp) * mix(.35, 1.25, smoothstep(.25, .7, cell));
      } else tb = 1e9;
    }
  }

  if (hit) {
    float len = t1 - t0;
    float base = len / float(uSteps);
    float t = t0 + base * dither;
    float mu = dot(rd, uSun);
    float ph = mix(phaseHG(mu, .5), phaseHG(mu, -.2), .5) * 5.2;
    float unit = min(max(uCap.y, uSkirt.x * .5), max(uCap.z, uSkirt.y * 2.)); // optical length scale
    float sigma = 16. / max(unit, 1.);
    for (int i = 0; i < 160; i++) {
      if (t > t1 || T < .015 || i >= uSteps * 2) break;
      if (t > tb) { col += T * bc; T = 0.; break; }
      vec3 p = ro + rd * t;
      float part, deep;
      float den = density(p, true, part, deep);
      if (den <= .002) {
        float dd = shape(p, part);
        t += max(base * .6, dd * .55);
        continue;
      }
      float op = part > 1.5 ? uSkirt.z * smoothstep(uSkirt.y * 2.2, uSkirt.y * .2, p.y) * .4 : part > .5 ? uStem.y * .85 : uCap.w;
      float ds = base * .62;
      float s = sigma * den * op;
      // light from the sun through the cloud
      float shade = 0.;
      float ls = min(uCap.y, uCap.z * 1.3) * .13 + 20.;
      for (int j = 1; j <= 5; j++) {
        float pp, dp;
        shade += density(p + uSun * ls * (float(j) - .4 + dither * .4), false, pp, dp);
      }
      float beer = exp(-shade * ls * sigma * 1.25);
      float multi = .13 * exp(-shade * ls * sigma * .2);
      float powder = 1. - .55 * exp(-den * 3.5 * max(deep, .05) * 4.);
      vec3 alb = part > .5 ? uDust : mix(uCloudCol, uDust, .25 * smoothstep(.1, -.45, (p.y - uCap.x) / uCap.z));
      float up = clamp((p.y - uCap.x) / max(uCap.z, 1.) + .55, 0., 1.);
      vec3 light = uSunColor * (beer * (ph + .12) + multi) * powder + uAmbient * (.3 + .55 * up) * (.45 + .55 * exp(-max(deep, 0.) * 2.2));
      vec3 c = alb * light;
      // incandescent gas shows through the folds until the ball has cooled
      if (uBall.z > .001) {
        vec3 q = p - vec3(0., uCap.x - uCap.z * .08, 0.);
        float core = exp(-dot(q, q) / (uCap.y * uCap.y * mix(.18, .75, uBall.z)));
        float fold = smoothstep(.15, 1.1, deep + core * .5);
        c += blackbody(clamp(uBall.z * (.3 + .75 * core), 0., 1.)) * (core * 1.5 + fold * .6) * smoothstep(0., .35, uBall.z) * 2.1;
      }
      float a = 1. - exp(-s * ds);
      col += T * a * c;
      T *= 1. - a;
      t += ds;
    }
  }
  if (T > 0. && tb < 1e8) { col += T * bc; T = 0.; }

  // thin condensation shell behind the shock
  if (uShell.y > .003) {
    vec3 oc = ro - vec3(0., uShell.z, 0.);
    float b = dot(oc, rd), c = dot(oc, oc) - uShell.x * uShell.x, h = b * b - c;
    if (h > 0.) {
      h = sqrt(h);
      for (int k = 0; k < 2; k++) {
        float th = k == 0 ? -b - h : -b + h;
        if (th < 0. || th > tScene) continue;
        vec3 p = ro + rd * th;
        vec3 n = (oc + rd * th) / uShell.x;
        float graze = 1. - abs(dot(n, rd));
        float tex = smoothstep(.3, .65, fbm(n * .9 + .2));
        float a = uShell.y * mix(.18, .95, pow(graze, 2.)) * tex * smoothstep(uGround, uGround + uShell.x * .06, p.y);
        col += T * a * (uSunColor * .55 + uAmbient);
        T *= 1. - a;
      }
    }
  }

  // aerial perspective on the cloud
  float far = hit ? t0 : 0.;
  float hz = 1. - exp(-far / uHazeD * .8);
  col = mix(col, uHaze * (1. - T), hz);
  gl_FragColor = vec4(col, T);
}`;

export const SKY_FRAG = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform vec3 uSun, uSunColor, uZenith, uHaze;
uniform float uNight;
float h31(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.);
  vec3 c = mix(uHaze, uZenith, 1. - exp(-up * 3.4));
  float s = max(dot(d, uSun), 0.);
  c += uSunColor * (pow(s, 900.) * 14. + pow(s, 12.) * .13 + pow(s, 90.) * .3) * (1. - uNight);
  if (uNight > .5) {
    vec3 g = floor(d * 190.), f = fract(d * 190.) - .5;
    float r = h31(g);
    float px = fwidth(d.x) + fwidth(d.y) + fwidth(d.z);
    float dot0 = smoothstep(.12 + px * 60., .0, length(f));
    c += step(.988, r) * dot0 * smoothstep(.02, .3, d.y) * vec3(.75, .84, 1.) * pow(h31(g + 3.), 3.) * 1.6;
  }
  gl_FragColor = vec4(c, 1.);
}`;
export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`;

export const BLUR_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uPx;
uniform float uFirst;
void main() {
  // 13-tap downsample; the first pass keeps only what is brighter than white paper
  vec3 a = texture2D(uTex, vUv).rgb * .25;
  for (int i = 0; i < 4; i++) {
    vec2 s = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.);
    a += texture2D(uTex, vUv + s * uPx).rgb * .125 + texture2D(uTex, vUv + s * uPx * 2.).rgb * .0625;
  }
  if (uFirst > .5) { float l = max(a.r, max(a.g, a.b)); a *= smoothstep(1.05, 2.4, l); a = min(a, vec3(24.)); }
  gl_FragColor = vec4(a, 1.);
}`;

/** 9-tap tent: each level is added to the finer one, so the halo is round and has no visible steps. */
export const UP_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uPx;
uniform float uGain;
void main() {
  vec3 a = texture2D(uTex, vUv).rgb * 4.;
  a += (texture2D(uTex, vUv + vec2(uPx.x, 0.)).rgb + texture2D(uTex, vUv - vec2(uPx.x, 0.)).rgb + texture2D(uTex, vUv + vec2(0., uPx.y)).rgb + texture2D(uTex, vUv - vec2(0., uPx.y)).rgb) * 2.;
  a += texture2D(uTex, vUv + uPx).rgb + texture2D(uTex, vUv - uPx).rgb + texture2D(uTex, vUv + uPx * vec2(1., -1.)).rgb + texture2D(uTex, vUv + uPx * vec2(-1., 1.)).rgb;
  gl_FragColor = vec4(a / 16. * uGain, 1.);
}`;

export const FINAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene, uCloud, uBloom;
uniform vec2 uPx;
uniform vec3 uCam;
uniform mat4 uInvVP;
uniform vec4 uWave;   // shock sphere: y, radius, strength, 0
uniform float uExposure, uFlash, uGrain, uTimeS;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = vUv;
  float limb = 0.;
  if (uWave.z > .002) {
    vec4 a = uInvVP * vec4(vUv * 2. - 1., -1., 1.), b = uInvVP * vec4(vUv * 2. - 1., 1., 1.);
    vec3 rd = normalize(b.xyz / b.w - a.xyz / a.w);
    vec3 oc = uCam - vec3(0., uWave.x, 0.);
    float m = dot(oc, rd);
    float miss = sqrt(max(dot(oc, oc) - m * m, 0.)) / uWave.y; // 1 = grazing the sphere
    if (m < 0. && rd.y > -.02) limb = exp(-pow((miss - .985) / .02, 2.)) * uWave.z;
    vec4 c = vec4(0., uWave.x, 0., 1.);
    uv += (vUv - .5) * limb * -.035;
  }
  vec3 col = texture2D(uScene, uv).rgb;
  // small blur of the half-resolution cloud hides the dithering
  vec4 cl = texture2D(uCloud, uv) * .4;
  cl += (texture2D(uCloud, uv + uPx * vec2(1.1, .4)) + texture2D(uCloud, uv - uPx * vec2(1.1, .4)) + texture2D(uCloud, uv + uPx * vec2(-.4, 1.1)) + texture2D(uCloud, uv + uPx * vec2(.4, -1.1))) * .15;
  col = col * cl.a + cl.rgb;
  col += texture2D(uBloom, uv).rgb * .3;
  col *= 1. + limb * .22;
  col = aces(col * uExposure);
  col = mix(col, vec3(1., .985, .95), uFlash);
  float v = length((vUv - .5) * vec2(1.05, .9));
  col *= 1. - smoothstep(.45, .95, v) * .32;
  col = pow(col, vec3(1. / 2.2));
  col = mix(col, col * col * (3. - 2. * col), .42);
  col = mix(vec3(dot(col, vec3(.3, .59, .11))), col, 1.12);
  col += (hash(gl_FragCoord.xy + fract(uTimeS) * 91.) - .5) * uGrain;
  gl_FragColor = vec4(col, 1.);
}`;
