// The picture after the picture: air, lens, film. The room renders small and leaves here as large, dithered pixels.
import * as THREE from "three";

const vert = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
export const MAX_GLOWS = 10;

// Air. Every light has a halo in the smoke; the table lamp gets a real beam, cut by whatever stands in it.
const airFrag = `
uniform sampler2D tScene, tDepth;
#ifdef BEAM
precision highp sampler2DShadow;
uniform sampler2DShadow tShadow;
#endif
uniform mat4 invProj, camWorld, shadowMatrix; uniform vec3 camPos;
uniform vec4 glowPos[${MAX_GLOWS}]; uniform vec3 glowColor[${MAX_GLOWS}]; uniform int glowCount;
uniform vec3 lampPos, lampDir, lampColor; uniform float lampCos, lampOn, lampReach, haze, fogDensity, time, focus, aperture, beam;
uniform vec3 fogColor; uniform vec2 texel;
varying vec2 vUv;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float viewZ(vec2 uv, out vec3 v){ float d = texture2D(tDepth, uv).r; vec4 p = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); v = p.xyz / p.w; return -v.z; }
void main(){
  vec3 v; float z = viewZ(vUv, v);
  vec3 col = texture2D(tScene, vUv).rgb;
  // Lens: a small wide aperture. Far things soften; near things soften more.
  float coc = clamp(abs(1.0 / focus - 1.0 / max(z, 0.05)) * aperture, 0.0, 7.0);
  float n = ign(gl_FragCoord.xy);
  if (aperture > 0.0) {
    vec3 acc = col; float w = 1.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i) + 0.5; float r = sqrt(fi / 14.0), a = fi * 2.39996 + n * 0.8;
      vec2 uv2 = vUv + vec2(cos(a), sin(a)) * r * max(coc, 0.001) * texel;
      vec3 vv; float zz = viewZ(uv2, vv);
      float c2 = clamp(abs(1.0 / focus - 1.0 / max(zz, 0.05)) * aperture, 0.0, 7.0);
      float k = zz < z ? smoothstep(r * coc - 1.0, r * coc + 0.5, c2) : 1.0;
      acc += min(texture2D(tScene, uv2).rgb, vec3(12.0)) * k; w += k;
    }
    col = acc / w;
  }
  vec3 world = (camWorld * vec4(v, 1.0)).xyz;
  vec3 ray = world - camPos; float dist = length(ray); ray /= dist;
  float ext = exp(-dist * fogDensity);
  col = col * ext + fogColor * (1.0 - ext);
  // Light scattered toward the lens by each lamp, in closed form.
  vec3 glow = vec3(0.0); float through = min(dist, 15.0); // open sky must not collect more of it than the walls do
  for (int i = 0; i < ${MAX_GLOWS}; i++) {
    if (i >= glowCount) break;
    vec3 q = camPos - glowPos[i].xyz; float b = dot(ray, q);
    float c = sqrt(max(dot(q, q) - b * b, glowPos[i].w * glowPos[i].w));
    glow += glowColor[i] * (atan((through + b) / c) - atan(b / c)) / c;
  }
  col += glow * haze;
  #ifdef BEAM
  if (lampOn > 0.001 && beam > 0.0) {
    // March only where the ray crosses the cone's bounding sphere.
    vec3 mid = lampPos + lampDir * lampReach * 0.5; vec3 oc = camPos - mid; float R = lampReach * 0.62;
    float b = dot(oc, ray), disc = b * b - dot(oc, oc) + R * R;
    if (disc > 0.0) {
      float s = sqrt(disc), t0 = max(0.0, -b - s), t1 = min(dist, -b + s);
      float st = (t1 - t0) / 26.0; vec3 sum = vec3(0.0);
      if (st > 0.0) for (int i = 0; i < 26; i++) {
        vec3 p = camPos + ray * (t0 + (float(i) + n) * st);
        vec3 l = p - lampPos; float d2 = dot(l, l), dl = sqrt(d2);
        float a = smoothstep(lampCos, mix(lampCos, 1.0, 0.45), dot(l / dl, lampDir));
        if (a <= 0.0) continue;
        vec4 sc = shadowMatrix * vec4(p, 1.0); sc.xyz /= sc.w;
        float lit = texture(tShadow, vec3(sc.xy, sc.z - 0.002));
        float smoke = 0.35 + 1.3 * pow(noise(p * vec3(2.6, 1.7, 2.6) + vec3(time * 0.05, -time * 0.10, time * 0.03)) * 0.65 + noise(p * 7.0 + vec3(0.0, -time * 0.16, time * 0.05)) * 0.35, 2.0);
        sum += a * lit * smoke / (d2 + 0.12);
      }
      col += sum * st * lampColor * lampOn * beam;
    }
  }
  #endif
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

const downFrag = `uniform sampler2D tSrc; uniform vec2 texel; uniform float cut; varying vec2 vUv;
vec3 s(vec2 o){ return texture2D(tSrc, vUv + o * texel).rgb; }
void main(){ vec3 c = s(vec2(0.0)) * 4.0 + s(vec2(-1.0)) + s(vec2(1.0)) + s(vec2(1.0,-1.0)) + s(vec2(-1.0,1.0)); c /= 8.0;
  if (cut > 0.0) { float l = max(c.r, max(c.g, c.b)); c = min(c, vec3(14.0)) * smoothstep(cut * 0.5, cut * 2.0, l); }
  gl_FragColor = vec4(c, 1.0); }`;
const upFrag = `uniform sampler2D tSrc, tAdd; uniform vec2 texel; varying vec2 vUv;
vec3 s(vec2 o){ return texture2D(tSrc, vUv + o * texel).rgb; }
void main(){ vec3 c = (s(vec2(-1,0)*2.0) + s(vec2(1,0)*2.0) + s(vec2(0,1)*2.0) + s(vec2(0,-1)*2.0) + 2.0*(s(vec2(-1,-1)) + s(vec2(1,1)) + s(vec2(1,-1)) + s(vec2(-1,1)))) / 12.0;
  gl_FragColor = vec4(c + texture2D(tAdd, vUv).rgb, 1.0); }`;

// Film. Exposure, halation, a split tone, then a short palette with an ordered dither to walk between its steps.
const filmFrag = `
uniform sampler2D tAir, tBloom, tVision, tVisionB, tVisionDepth; uniform vec2 res; uniform float time, unease, beat, fade, glitch, exposure, warmth, vision, visionB, visionRed, steps, still, visionZoom; uniform vec2 visionShift;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float bayer(vec2 p){ ivec2 i = ivec2(mod(p, 4.0)); int k = i.x + i.y * 4;
  float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[k] + 0.5) / 16.0 - 0.5; }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 seen(vec2 uv){
  // The pictures are 16:9. Other windows crop them rather than squash them.
  float wide = res.x / res.y / (16.0 / 9.0);
  uv = (uv - 0.5) * vec2(min(1.0, wide), min(1.0, 1.0 / wide)) + 0.5;
  // A remembered place: a flat picture with its depth, so it leans a little when you do.
  vec2 u = (uv - 0.5) * (0.94 - visionZoom * 0.05) + 0.5;
  vec2 v = u;
  // red: how near things are in the first picture; green: in the second.
  for (int i = 0; i < 4; i++) {
    float d = texture2D(tVisionDepth, u).r, e = texture2D(tVisionDepth, v).g;
    u = (uv - 0.5) * (0.94 - visionZoom * (0.05 + d * 0.05)) + 0.5 + visionShift * (d - 0.35);
    v = (uv - 0.5) * (0.94 - visionZoom * (0.05 + e * 0.05)) + 0.5 + visionShift * (e - 0.35);
  }
  vec3 a = texture2D(tVision, u).rgb, b = texture2D(tVisionB, v).rgb;
  // The second version burns through the first from its brightest parts outward.
  float l = dot(b, vec3(0.3, 0.5, 0.2)), k = smoothstep(0.0, 0.25, visionB * 1.5 - (1.0 - l) * 0.7 - vnoise(uv * vec2(14.0, 9.0)) * 0.55);
  if (visionB >= 1.0) k = 1.0;
  vec3 c = mix(a, b, k) + vec3(1.0, 0.25, 0.05) * smoothstep(0.0, 0.5, k) * smoothstep(1.0, 0.5, k) * 0.5;
  return c;
}
void main(){
  vec2 uv = vUv, px = floor(vUv * res);
  if (glitch > 0.0) {
    float row = floor(uv.y * 40.0), h = hash(vec2(row, floor(time * 20.0)));
    if (h > 1.0 - glitch * 0.6) uv.x += (hash(vec2(row, floor(time * 20.0) + 3.0)) - 0.5) * 0.12 * glitch;
  }
  vec2 d = uv - 0.5; float r2 = dot(d, d);
  float ab = 0.0035 * r2 * 4.0 + unease * 0.002 + beat * 0.007 + glitch * 0.006;
  vec3 col = vec3(texture2D(tAir, uv + d * ab).r, texture2D(tAir, uv).g, texture2D(tAir, uv - d * ab).b);
  vec3 bl = texture2D(tBloom, uv).rgb;
  col += bl * vec3(0.20, 0.14, 0.12) + vec3(dot(bl, vec3(0.4, 0.4, 0.2)), 0.0, 0.0) * 0.05;
  // Fades dim the light, not the print: the neon goes down through red, not grey.
  col = aces(col * exposure * pow(1.0 - fade, 2.0));
  col = pow(col, vec3(1.0 / 2.2));
  // A hard toe: what the lamps do not reach is gone, not grey.
  float toe = dot(col, vec3(0.299, 0.587, 0.114));
  col *= mix(0.12, 1.0, smoothstep(0.0, 0.46, toe + 0.06)) ;
  if (vision > 0.0) {
    vec3 a = texture2D(tVision, uv).rgb;
    float k = clamp(vision * 1.6 - vnoise(uv * vec2(9.0, 6.0) + 3.0) * 0.6 * (1.0 - vision), 0.0, 1.0);
    col = mix(col, seen(uv) * (1.0 - fade), k);
  }
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  // Shadows go to sea-green, lights to tallow.
  col = mix(col, col * vec3(0.80, 1.02, 1.0), smoothstep(0.45, 0.0, lum) * 0.8);
  col = mix(col, col * vec3(1.06, 1.0, 0.88), smoothstep(0.3, 0.9, lum) * warmth);
  vec3 blood = vec3(lum * 1.35 + 0.01, lum * lum * 0.35, lum * lum * 0.30);
  col = mix(col, blood, clamp(unease * 0.30 * (1.0 - lum) + visionRed, 0.0, 1.0));
  float vg = smoothstep(1.05, 0.28, length(d * vec2(1.2, 1.05)) * (1.0 + beat * 0.4));
  col *= mix(0.18, 1.0, vg);
  float g = hash(px + (still > 0.5 ? 0.0 : floor(time * 14.0)) * 17.13) - 0.5;
  col += g * 0.030 * (0.35 + lum);
  col = floor(col * steps + bayer(px) * 0.95 + 0.5) / steps;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function makePost(renderer) {
  const type = THREE.HalfFloatType;
  const rt = (o = {}) => new THREE.WebGLRenderTarget(2, 2, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const sceneRT = rt({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) });
  const airRT = rt();
  const LEVELS = 5;
  const down = Array.from({ length: LEVELS }, () => rt()), up = Array.from({ length: LEVELS - 1 }, () => rt());
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  black.needsUpdate = true;
  const u = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
  const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader, uniforms: u(uniforms), depthTest: false, depthWrite: false });
  const air = mat(airFrag, {
    tScene: sceneRT.texture, tDepth: sceneRT.depthTexture, tShadow: null, invProj: new THREE.Matrix4(), camWorld: new THREE.Matrix4(), shadowMatrix: new THREE.Matrix4(), camPos: new THREE.Vector3(),
    glowPos: Array.from({ length: MAX_GLOWS }, () => new THREE.Vector4()), glowColor: Array.from({ length: MAX_GLOWS }, () => new THREE.Vector3()), glowCount: 0,
    lampPos: new THREE.Vector3(), lampDir: new THREE.Vector3(0, -1, 0), lampColor: new THREE.Vector3(), lampCos: 0.8, lampOn: 0, lampReach: 2.4, beam: 0.1, haze: 0.02, fogDensity: 0.03, fogColor: new THREE.Vector3(), time: 0, focus: 3, aperture: 0, texel: new THREE.Vector2(),
  });
  // The same air with a lamp in it. Rooms without one must not bind an empty shadow map.
  const airBeam = mat(airFrag, {});
  airBeam.uniforms = air.uniforms;
  airBeam.defines = { BEAM: 1 };
  const downM = mat(downFrag, { tSrc: null, texel: new THREE.Vector2(), cut: 0 });
  const upM = mat(upFrag, { tSrc: null, tAdd: null, texel: new THREE.Vector2() });
  const film = mat(filmFrag, {
    tAir: airRT.texture, tBloom: up[0].texture, tVision: black, tVisionB: black, tVisionDepth: black, res: new THREE.Vector2(), time: 0, unease: 0, beat: 0, fade: 1, glitch: 0, exposure: 1, warmth: 1, vision: 0, visionB: 0, visionRed: 0, visionZoom: 0, visionShift: new THREE.Vector2(), steps: 26, still: 0,
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(geo, air);
  quad.frustumCulled = false;
  const qs = new THREE.Scene();
  qs.add(quad);
  const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(qs, qc);
  };
  return {
    sceneRT, air: air.uniforms, film: film.uniforms, black,
    setSize(w, h) {
      sceneRT.setSize(w, h);
      airRT.setSize(w, h);
      down.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
      up.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
      air.uniforms.texel.value.set(1 / w, 1 / h);
      film.uniforms.res.value.set(w, h);
    },
    render() {
      pass(air.uniforms.beam.value > 0 ? airBeam : air, airRT);
      let src = airRT;
      down.forEach((t, i) => {
        downM.uniforms.tSrc.value = src.texture;
        downM.uniforms.texel.value.set(1 / src.width, 1 / src.height);
        downM.uniforms.cut.value = i ? 0 : 0.55;
        pass(downM, t);
        src = t;
      });
      for (let i = LEVELS - 2; i >= 0; i--) {
        upM.uniforms.tSrc.value = src.texture;
        upM.uniforms.tAdd.value = down[i].texture;
        upM.uniforms.texel.value.set(1 / src.width, 1 / src.height);
        pass(upM, up[i]);
        src = up[i];
      }
      pass(film, null);
    },
  };
}
