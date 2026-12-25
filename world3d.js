// Three rooms lit in Blender (street, study, bar), an alley built here, the people in them, and the camera.
// Story code drives it through shots, mood and cues; nothing here knows the plot.
import * as THREE from "three";
import { lampFlicker, smokingFrame } from "./scenery.js";
import { loadRoom, loadModel, loadPicture, makeMirror } from "./baked.js";
import { makePost, MAX_GLOWS } from "./post.js";

// push: metres the camera creeps toward its subject. focus: metres to the sharp plane. aperture 0 keeps all of it sharp.
export const SHOTS = {
  title: { room: "street", pos: [0.7, 0.85, 12.4], look: [-1.75, 2.15, 0], fov: 36, focus: 8, aperture: 5, push: 1.6, slow: 60 },
  door: { room: "street", pos: [1.55, 0.75, 7.2], look: [-0.15, 2.0, 0], fov: 37, focus: 5.4, aperture: 5, push: 1.2, slow: 26 },
  "desk-parcel": { room: "study", pos: [0.95, 1.62, 0.62], look: [0.06, 0.80, -0.72], fov: 33, focus: 1.75, aperture: 7, push: 0.16, slow: 30 },
  desk: { room: "study", pos: [1.95, 1.75, 1.7], look: [-0.1, 1.02, -0.75], fov: 36, focus: 2.9, aperture: 6, push: 0.35, slow: 34 },
  page: { room: "study", pos: [0.42, 1.34, 0.18], look: [-0.16, 1.0, -0.86], fov: 30, focus: 1.1, aperture: 8, push: 0.1, slow: 30 },
  shelf: { room: "study", pos: [1.0, 1.35, 1.1], look: [0.1, 2.05, -1.9], fov: 42, focus: 3, aperture: 3, push: 0.7, slow: 30 },
  bar: { room: "bar", pos: [5.3, 1.75, 4.7], look: [-0.2, 1.15, -1.1], fov: 42, focus: 6, aperture: 5, push: 1.1, slow: 30 },
  table: { room: "bar", pos: [1.75, 1.42, 1.95], look: [-0.12, 1.02, -0.55], fov: 36, focus: 2.6, aperture: 7, push: 0.18, slow: 40 },
  him: { room: "bar", pos: [0.5, 1.12, 0.62], look: [-0.05, 1.13, -0.9], fov: 34, focus: 1.55, aperture: 8, push: 0.14, slow: 26, beam: 0.35 },
  you: { room: "bar", pos: [-0.72, 1.28, -0.72], look: [0.12, 1.08, 0.95], fov: 36, focus: 1.8, aperture: 8, push: 0.12, slow: 26, beam: 0.35 },
  hands: { room: "bar", pos: [0.62, 1.22, 0.55], look: [-0.03, 0.80, -0.22], fov: 32, focus: 1.05, aperture: 9, push: 0.08, slow: 24, beam: 0.3 },
  keeper: { room: "bar", pos: [0.3, 1.35, 0.4], look: [2.7, 1.5, -3.7], fov: 24, focus: 4.6, aperture: 9, push: 0.3, slow: 26, glass: 1 },
  mirror: { room: "bar", pos: [0.545, 1.30, -3.0], look: [0.365, 1.225, -5.2], fov: 13.5, focus: 1.6, aperture: 0, push: 0.1, slow: 20, glass: 4.0 },
  empty: { room: "bar", pos: [0.32, 1.5, 1.25], look: [-0.05, 0.88, -0.75], fov: 38, focus: 1.9, aperture: 6, push: 0.25, slow: 26 },
  counter: { room: "bar", pos: [2.35, 1.52, -1.75], look: [2.93, 1.42, -3.62], fov: 34, focus: 1.95, aperture: 7, push: 0.12, slow: 40, glass: 1 },
  exit: { room: "bar", pos: [4.35, 1.30, 2.0], look: [6.9, 1.42, 3.75], fov: 40, focus: 2.9, aperture: 5, push: 0.25, slow: 30 },
  alley: { room: "alley", pos: [0.55, 1.30, 4.4], look: [0.12, 1.22, 0], fov: 36, focus: 3.4, aperture: 4, push: 0.9, slow: 60 },
  bolt: { room: "alley", pos: [0.42, 1.36, 0.95], look: [0.02, 1.16, 0.05], fov: 32, focus: 1.0, aperture: 8, push: 0.05, slow: 20 },
  burning: { room: "street", pos: [0.5, 0.62, 9.6], look: [-0.35, 2.25, 0], fov: 38, focus: 6.4, aperture: 4, push: 0.8, slow: 50 },
  away: { room: "street", pos: [0.55, 1.0, 11.6], look: [-0.5, 2.0, 0], fov: 32, focus: 4.6, aperture: 5, push: -0.5, slow: 60 },
};

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
const rand = rng(1683);
const V = (a) => new THREE.Vector3(...a);
function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });
}
function mesh(geometry, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
function canvasTexture(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const clamp = THREE.MathUtils.clamp;

// Paper that has been handled: fibre, creases, a tide line where the wet got in.
const paperTexture = (tone, stain) =>
  canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${tone})`;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rand() > 0.5 ? `rgba(255,240,210,${rand() * 0.06})` : `rgba(30,15,5,${rand() * 0.12})`;
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 7, 1);
    }
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(40,22,10,${0.1 + rand() * 0.16})`;
      g.beginPath();
      g.moveTo(rand() * w, rand() * h);
      g.lineTo(rand() * w, rand() * h);
      g.stroke();
    }
    for (let i = 0; i < stain; i++) {
      const x = rand() * w, y = rand() * h, r = 24 + rand() * 60, s = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      s.addColorStop(0, "rgba(40,22,10,.10)");
      s.addColorStop(0.88, "rgba(40,22,10,.22)");
      s.addColorStop(1, "rgba(40,22,10,0)");
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
    }
  });

// A person modelled in Blender: a body with morphs along one movement, and a head that can turn.
async function loadActor(name) {
  const root = await loadModel(name);
  const g = new THREE.Group();
  g.add(root);
  const body = root.getObjectByName("body"), head = root.getObjectByName("head");
  const morphs = [], materials = new Set();
  root.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    if (m.morphTargetInfluences) morphs.push(m);
    materials.add(m.material);
    if (m.material.name === "coat" || m.material.name === "band") m.material.side = THREE.DoubleSide;
  });
  const track = (key) => {
    const raw = body.userData[key], out = [];
    // Blender's axes, stored in metres
    for (let i = 0; i < raw.length; i += 3) out.push(new THREE.Vector3(raw[i], raw[i + 2], -raw[i + 1]));
    return out;
  };
  const hand = track("hand"), knuckle = track("knuckle");
  const at = (list, p, out) => {
    const i = Math.min(list.length - 1, Math.floor(p)), j = Math.min(list.length - 1, i + 1);
    return out.lerpVectors(list[i], list[j], p - i);
  };
  return {
    group: g, body, head, headRest: head.quaternion.clone(), materials: [...materials],
    handAt: (p, out) => at(hand, p, out),
    knuckleAt: (p, out) => at(knuckle, p, out),
    // p: 0 is the resting pose, 4 the end of the movement.
    pose(p) {
      for (const m of morphs) for (let i = 0; i < m.morphTargetInfluences.length; i++) m.morphTargetInfluences[i] = Math.max(0, 1 - Math.abs(p - (i + 1)));
    },
    look(x, y, z = 0) {
      head.quaternion.setFromEuler(new THREE.Euler(x, y, z)).multiply(this.headRest);
    },
  };
}

const rainVert = `attribute float seed; uniform float time; uniform vec3 area; varying float vA;
void main(){ vec3 p = position; float sp = 7.0 + seed * 3.0; p.y = mod(p.y - time * sp - seed * 9.0, area.y); float end = uv.y; p.y += end * (0.34 + seed * 0.2); p.x += end * 0.03;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); mv.x += (uv.x - 0.5) * 0.007 * (1.0 + seed); gl_Position = projectionMatrix * mv; vA = (1.0 - end) * smoothstep(0.4, 1.6, -mv.z); }`;
const rainFrag = `uniform vec3 tint; varying float vA; void main(){ gl_FragColor = vec4(tint * vA, vA * 0.5); }`;
function makeRain(count, w, h, d) {
  const pos = [], uv = [], seed = [], idx = [];
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * w, y = rand() * h, z = (rand() - 0.5) * d, s = rand();
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      pos.push(x, y, z);
      uv.push(a, b);
      seed.push(s);
    }
    const k = i * 4;
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("seed", new THREE.Float32BufferAttribute(seed, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, area: { value: new THREE.Vector3(w, h, d) }, tint: { value: new THREE.Color(0.25, 0.3, 0.4) } }, vertexShader: rainVert, fragmentShader: rainFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false;
  return m;
}

// What the windows look out on: wet glass, and one street lamp smeared across it.
const paneMaterial = (tint) =>
  new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, on: { value: 1 }, tint: { value: new THREE.Color(...tint) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time, on; uniform vec3 tint; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 drops(vec2 uv, float n, float sp){ vec2 g = uv * vec2(n, n * 0.35); float c = floor(g.x); g.y += time * sp * (0.4 + h(vec2(c, n))) + h(vec2(c, 3.0)) * 9.0; vec2 id = floor(g), f = fract(g) - 0.5;
        f.x += (h(id) - 0.5) * 0.5; float d = smoothstep(0.22, 0.05, length(f * vec2(1.0, 0.55) + vec2(0.0, 0.1))); float tr = smoothstep(0.10, 0.0, abs(f.x)) * smoothstep(-0.1, 0.5, f.y) * 0.5; return vec3(f * d, max(d, tr) * step(0.45, h(id + 7.0))); }
      void main(){
        vec3 a = drops(vUv, 16.0, 0.10), b = drops(vUv + 0.37, 31.0, 0.05);
        vec2 q = vUv + (a.xy * a.z + b.xy * b.z) * 0.22;
        float glow = 0.05 / (0.05 + dot(q - vec2(0.62, 0.66), q - vec2(0.62, 0.66)) * 3.0);
        vec3 col = tint * (0.16 + 0.5 * q.y) + vec3(1.0, 0.62, 0.30) * pow(glow, 2.2) * 0.9;
        col += (a.z + b.z * 0.6) * tint * 0.9;
        gl_FragColor = vec4(col * on, 1.0);
      }`,
  });

const smokeMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, amount: { value: 0 }, light: { value: new THREE.Color(0.9, 0.8, 0.68) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0); mv.x += position.x; gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform float time, amount; uniform vec3 light; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float y = clamp(vUv.y, 0.0, 1.0); // multisampling reads past the edge, and pow() of a negative is not a number
        vec2 p = vec2(vUv.x - 0.5, y * 3.2 - time * 0.42);
        float sway = (n(vec2(p.y * 1.1, 1.0)) - 0.5) * y * 0.75 + (n(vec2(p.y * 3.1, 5.0)) - 0.5) * y * 0.28;
        float w = 0.012 + y * y * 0.13; float x = p.x - sway;
        float a = exp(-x * x / (w * w)) * 0.55 + exp(-pow(x - w * 1.5 * sin(p.y * 2.0), 2.0) / (w * w * 0.25)) * 0.6;
        a *= 0.45 + 0.9 * n(vec2(x * 16.0, p.y * 2.6)); a *= smoothstep(0.0, 0.03, y) * pow(1.0 - y, 1.5);
        gl_FragColor = vec4(light * a * amount, a * amount); }`,
  });

// Fire seen through something: a window, or the gaps in a door.
const FIRE = `float fh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y); }
  vec3 fire(vec2 p, float t){ vec2 q = vec2(p.x * 2.6, p.y * 1.5 - t * 1.9); q.x += (fn(q * 0.8) - 0.5) * 1.4;
    float f = fn(q) * 0.55 + fn(q * 2.3 + 4.0) * 0.30 + fn(q * 5.1) * 0.15; f = clamp(f * 1.7 - p.y * 0.20, 0.0, 1.3);
    return vec3(2.6, 0.62, 0.09) * f * f + vec3(1.6, 1.0, 0.35) * pow(f, 6.0) + vec3(0.22, 0.03, 0.005); }`;
const fireMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, on: { value: 1 } },
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time, on; varying vec2 vP; ${FIRE} void main(){ gl_FragColor = vec4(fire(vP + vec2(3.0, 1.2), time) * on, 1.0); }`,
  });
function makeSparks(count, w, h, d) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos.set([(rand() - 0.5) * w, rand() * h, (rand() - 0.5) * d], i * 3);
    seed[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, high: { value: h } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform float time, high; varying float vL; void main(){ vec3 p = position; p.y = mod(p.y + time * (0.7 + seed * 1.3), high); p.x += sin(time * (1.0 + seed) + seed * 40.0) * 0.25 + p.y * 0.12;
      vL = (1.0 - p.y / high) * (0.5 + 0.5 * sin(time * 9.0 + seed * 60.0)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 1.0 + 7.0 * seed / -mv.z; }`,
    fragmentShader: "varying float vL; void main(){ gl_FragColor = vec4(vec3(4.0, 1.1, 0.2) * vL, 1.0); }",
  }));
  m.frustumCulled = false;
  return m;
}

export function startWorld(canvas, { reduced = false, hotspotLabel = () => null, onPick = () => {}, onHover = () => {}, onHoverStart = () => {}, onProgress = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // post.js owns the transfer curve
  renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 90);
  const post = makePost(renderer);
  const mirror = makeMirror(renderer), glass = makeMirror(renderer, "z", -4.52);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rooms = {};
  const hotspots = {};
  const tag = (name, object) => {
    object.traverse((m) => {
      if (m.isMesh) {
        m.userData.hotspot = name;
        (hotspots[name] ??= []).push(m);
      }
    });
    return object;
  };
  // A light that also hangs a halo in the air. core: how small and hot the halo's heart is.
  function glowLight(room, color, at, { power = 1, range = 7, halo = 1, core = 0.12 } = {}) {
    const light = new THREE.PointLight(color, power, range, 2);
    light.position.set(...at);
    room.scene.add(light);
    const g = { light, power, halo, core, color: new THREE.Color(color), level: 1 };
    room.glows.push(g);
    return g;
  }
  function newRoom(name, options) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020304);
    const room = { name, scene, glows: [], haze: 0.02, fogDensity: 0.02, fogColor: [0.004, 0.006, 0.01], exposure: 1.2, beam: 0, lamp: null, mirror: false, hide: [], update() {}, ...options };
    rooms[name] = room;
    return room;
  }
  function tableLamp(room, at, target, angle, color, power) {
    const l = new THREE.SpotLight(color, power, 9, angle, 0.55, 1.7);
    l.position.set(...at);
    l.target.position.set(...target);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0008;
    l.shadow.normalBias = 0.01;
    l.shadow.camera.near = 0.08;
    room.scene.add(l, l.target);
    room.lamp = l;
    room.lampPower = power;
    return l;
  }
  // Every room reflects itself once: bottles, brass and lacquer pick up its real lights.
  function selfie(room, at) {
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.1, 40, rt);
    cam.position.set(...at);
    room.update(0, 0);
    const hidden = room.hide.filter((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    cam.update(renderer, room.scene);
    hidden.forEach((o) => (o.visible = true));
    room.scene.environment = pmrem.fromCubemap(rt.texture).texture;
    rt.dispose();
  }

  // ——— Wharf Street, in the rain ———
  async function buildStreet() {
    const room = newRoom("street", { haze: 0.05, fogDensity: 0.042, fogColor: [0.006, 0.009, 0.016], exposure: 1.45, mirror: true });
    const baked = await loadRoom("street", ["lamps", "neon", "win", "moon"], { mirrors: { cobble: { puddles: true, rain: true, bend: 0.16, blur: 5, gain: 2.0 }, pave: { puddles: true, rain: true, bend: 0.12, blur: 5, gain: 1.3 } } });
    room.baked = baked;
    room.scene.add(baked.model);
    const lamps = [[-2.3, 3.62, 7.4], [2.32, 3.62, 13.6]].map((p) => glowLight(room, 0xffa050, p, { power: 9, range: 9, halo: 0.75, core: 0.06 }));
    const sign = [-1.75, -0.55, 0.45].map((x) => glowLight(room, 0xff2412, [x, 3.9, 0.55], { power: 3.4, range: 9, halo: 0.75, core: 0.22 }));
    const windows = [[-1.6, 1.8, 0.4], [2.7, 1.8, 0.4], [1.05, 1.7, 0.4]].map((p, i) => glowLight(room, 0xff9040, p, { power: 2.2, range: 5, halo: 0.16, core: 0.5 }));
    const neonTubes = baked.model.getObjectByName("neon"), deadTubes = baked.model.getObjectByName("neondead");
    for (const o of [neonTubes, deadTubes]) o.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
    // Behind the curtain: shelves, a lamp, and somebody in a hat who got here first.
    const inside = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, on: { value: 1 }, burn: { value: 0 }, nobody: { value: 0 } },
      vertexShader: "varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }",
      fragmentShader: `uniform float time, on, burn, nobody; varying vec3 vW; ${FIRE}
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float e(vec2 p, vec2 c, vec2 r){ return smoothstep(1.12, 0.9, length((p - c) / r)); }
        void main(){
          vec2 p = vW.xy; p.x += (n(vec2(p.x * 14.0, p.y * 5.0 + time * 0.3)) - 0.5) * 0.05; p.y += (n(p * 11.0) - 0.5) * 0.03;
          vec3 par = normalize(vW - cameraPosition); vec2 q = p + par.xy / max(-par.z, 0.2) * 1.4;
          float lamp = 0.030 / (0.03 + dot(q - vec2(-2.35, 2.25), q - vec2(-2.35, 2.25))) + 0.022 / (0.03 + dot(q - vec2(2.6, 2.3), q - vec2(2.6, 2.3)));
          vec3 col = vec3(1.0, 0.44, 0.13) * (0.13 + 0.16 * smoothstep(0.9, 2.7, p.y) + lamp * 0.9);
          float sh = max(max(e(q, vec2(-1.55, 1.86), vec2(0.115, 0.15)), e(q, vec2(-1.55, 1.97), vec2(0.27, 0.035))), max(e(q, vec2(-1.55, 2.06), vec2(0.125, 0.10)), e(q, vec2(-1.55, 1.28), vec2(0.34, 0.50))));
          float shelf = step(0.93, fract(q.y * 2.2 + 0.2)) * step(0.0, q.x - 1.6);
          col *= 1.0 - 0.93 * sh * (1.0 - nobody); col *= 1.0 - 0.6 * shelf;
          col *= 0.75 + 0.5 * n(p * vec2(9.0, 2.0) + vec2(0.0, time * 0.25));
          col = mix(col, fire(q + vec2(0.0, -0.6), time) * 1.5, burn);
          gl_FragColor = vec4(col * on * 1.5, 1.0);
        }`,
    });
    baked.model.traverse((m) => {
      if (m.isMesh && (m.material.name === "shopglass" || m.material.name === "doorglass")) m.material = inside;
      if (m.isMesh && m.material.name === "amber") m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.42, 0.13) });
      if (m.isMesh && m.material.name === "amberdim") m.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.28, 0.12, 0.04) });
    });
    // The light over the door, and whatever the planks do not cover.
    mesh(new THREE.PlaneGeometry(1.3, 2.75), inside, 1.05, 1.4, -0.06, room.scene);
    mesh(box(1.2, 0.07, 0.08), mat(0x0b0807), 1.05, 2.42, 0, room.scene);
    const sky = mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 d; void main(){ float y = normalize(d).y; gl_FragColor = vec4(mix(vec3(0.007, 0.006, 0.008), vec3(0.003, 0.004, 0.008), smoothstep(0.0, 0.5, y)), 1.0); }" }), 0, 0, 0, room.scene);
    sky.renderOrder = -1;
    const rain = makeRain(2600, 14, 9, 17);
    rain.position.set(0, 0, 7);
    room.scene.add(rain);
    const sparks = makeSparks(260, 7, 7, 1.6);
    sparks.position.set(0, 1.2, 0.6);
    sparks.visible = false;
    room.scene.add(sparks);
    const blaze = [[-1.7, 2.0, 0.7], [1.6, 2.1, 0.7]].map((p) => glowLight(room, 0xff5a14, p, { power: 16, range: 13, halo: 0.55, core: 0.5 }));
    let dark = 0;
    const man = actors.standing;
    // His face stays dark, whatever is burning.
    man.head.traverse((m) => m.isMesh && m.material.name === "skin" && (m.material = m.material.clone()).color.setScalar(0.06));
    room.enter = () => {
      room.scene.add(man.group);
      man.group.visible = true;
      if (shotName === "door") man.group.position.set(-0.62, 0.0, 3.3);
      else if (shotName === "burning") man.group.position.set(-0.75, 0.0, 4.4);
      else if (shotName === "away") man.group.position.set(0.05, 0.0, 6.2);
      else man.group.position.set(0.95, 0.0, 5.6);
      man.group.rotation.y = shotName === "away" ? 0.15 : Math.PI + 0.12;
    };
    room.hide = [rain, sparks];
    room.update = (t, dt) => {
      const burning = shotName === "burning";
      // Gerry turns the sign off behind you.
      dark += ((mood.signOff ? 1 : 0) - dark) * (1 - Math.exp(-dt * 6));
      const buzz = (reduced ? 1 : Math.sin(t * 61) > 0.96 - 0.12 * Math.max(0, Math.sin(t * 0.37)) ? 0.45 : 1) * (1 - dark) * (burning ? 0.25 : 1);
      // Now and then the dead half remembers how.
      const c = t % 19, gasp = reduced || dark > 0.5 || burning || c > 1.1 ? 0 : Math.sin(c * 47) > 0.2 && Math.sin(c * 13) > -0.3 ? 1 : 0;
      neonTubes.material.color.setRGB(7 * buzz, 0.85 * buzz, 0.45 * buzz);
      deadTubes.material.color.setRGB(0.02 + gasp * 5, 0.010 + gasp * 0.6, 0.010 + gasp * 0.3);
      sign.forEach((g) => (g.level = buzz + gasp * 0.6));
      lamps.forEach((g, i) => (g.level = reduced ? 1 : 0.94 + 0.06 * Math.sin(t * 11 + i * 4) * Math.sin(t * 5.3)));
      const flame = burning ? 1 + (reduced ? 0 : 0.22 * Math.sin(t * 9.1) * Math.sin(t * 5.7) + 0.12 * Math.sin(t * 23)) : 0;
      blaze.forEach((g, i) => (g.level = flame * (i ? 0.9 : 1)));
      windows.forEach((g) => (g.level = 1 - dark * 0.75));
      sparks.visible = burning && !reduced;
      sparks.material.uniforms.time.value = t;
      inside.uniforms.burn.value = burning ? 1 : 0;
      inside.uniforms.nobody.value = shotName === "away" ? 1 : 0;
      inside.uniforms.on.value = 1 - dark * 0.8;
      baked.set({ lamps: lamps[0].level * 1.0, neon: buzz + gasp * 0.8, win: burning ? 4.5 * flame : 1 - dark * 0.8, moon: 1 });
      baked.time.value = t;
      inside.uniforms.time.value = t;
      rain.material.uniforms.time.value = t;
      if (shotName === "door" && !reduced) man.group.position.z = Math.max(1.35, man.group.position.z - dt * 0.16);
      if (shotName === "away" && !reduced) man.group.position.z = Math.min(8.4, man.group.position.z + dt * 0.10);
    };
    selfie(room, [0, 1.6, 4.5]);
    return room;
  }
  // ——— Round the side: one door, bolted on the outside ———
  async function buildAlley() {
    const room = newRoom("alley", { haze: 0.05, fogDensity: 0.05, fogColor: [0.005, 0.007, 0.013], exposure: 1.5 });
    const S = room.scene, DX = -0.12;
    const brick = (rx, ry) => canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = "#17120f";
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) {
        const v = 40 + rand() * 34;
        g.fillStyle = `rgb(${v * 1.25},${v * 0.82},${v * 0.66})`;
        g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 29 + rand(), 13 + rand());
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(0,0,0,${rand() * 0.35})`;
        g.fillRect(rand() * w, rand() * h, 1 + rand() * 5, 1 + rand() * 3);
      }
    }, [rx, ry]);
    const wood = canvasTexture(64, 256, (g, w, h) => {
      g.fillStyle = "#4a3626";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 320; i++) {
        g.fillStyle = `rgba(${rand() > 0.6 ? "120,88,60" : "10,6,4"},${rand() * 0.35})`;
        g.fillRect(rand() * w, rand() * h, 1, 20 + rand() * 90);
      }
    });
    const wall = (w, h, x, y, z, ry = 0) => {
      const m = mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: brick(w / 1.6, h / 1.6), roughness: 0.78 }), x, y, z, S);
      m.rotation.y = ry;
      return m;
    };
    const left = DX - 0.53, right = DX + 0.53;
    wall(left + 1.9, 5, (left - 1.9) / 2, 2.5, 0);
    wall(1.9 - right, 5, (right + 1.9) / 2, 2.5, 0);
    wall(1.06, 2.86, DX, 3.57, 0);
    wall(7, 5, -1.9, 2.5, 3.5, Math.PI / 2);
    wall(7, 5, 1.9, 2.5, 3.5, -Math.PI / 2);
    const timber = mat(0xffffff, { map: wood, roughness: 0.75 }), iron = mat(0x4a4846, { roughness: 0.38, metalness: 0.8 });
    for (const x of [left, right]) mesh(box(0.10, 2.2, 0.16), timber, x, 1.1, 0.02, S);
    mesh(box(1.2, 0.12, 0.18), timber, DX, 2.17, 0.02, S);
    mesh(box(1.2, 0.09, 0.34), mat(0x55504a), DX, 0.045, 0.12, S);
    const flames = mesh(new THREE.PlaneGeometry(1.1, 2.2), fireMaterial(), DX, 1.1, -0.10, S);
    for (let i = 0; i < 6; i++) mesh(box(0.142 - (i % 3) * 0.004, 1.99, 0.045), timber, DX - 0.385 + i * 0.154, 1.09, 0.02, S);
    for (const y of [0.45, 1.72]) mesh(box(0.92, 0.13, 0.03), timber, DX, y, 0.055, S);
    // The bolt. It sticks: up a little, then across.
    const bolt = new THREE.Group();
    const bar = mesh(cyl(0.016, 0.016, 0.44, 12), iron, 0, 0, 0, bolt);
    bar.rotation.z = Math.PI / 2;
    const knob = mesh(cyl(0.011, 0.011, 0.09, 8), iron, -0.10, -0.035, 0.025, bolt);
    knob.rotation.x = 0.7;
    mesh(new THREE.SphereGeometry(0.02, 10, 8), iron, -0.10, -0.068, 0.055, bolt);
    S.add(bolt);
    for (const x of [DX + 0.13, DX + 0.34, right]) mesh(box(0.035, 0.075, 0.05), iron, x, 1.16, 0.095, S);
    mesh(box(0.34, 0.11, 0.012), iron, DX + 0.23, 1.16, 0.072, S);
    // Wet ground: what little light there is runs down it toward you.
    mesh(new THREE.PlaneGeometry(3.8, 7).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, on: { value: 1 } },
      vertexShader: "varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }",
      fragmentShader: `uniform float time, on; varying vec3 vW; ${FIRE}
        void main(){ vec2 p = vW.xz; vec2 c = p * vec2(5.0, 6.5); c.x += step(1.0, mod(c.y, 2.0)) * 0.5; vec2 f = fract(c) - 0.5; float stone = smoothstep(0.5, 0.36, max(abs(f.x), abs(f.y))) * (0.6 + 0.4 * fh(floor(c)));
          vec3 eye = normalize(vW - cameraPosition); float x = p.x + eye.x / max(0.12, -eye.z) * p.y + (fn(p * 9.0) - 0.5) * 0.5;
          float s = exp(-pow((x + 0.12) / 0.38, 2.0)) * exp(-p.y * 0.55) * (0.35 + 0.9 * fn(vec2(p.x * 26.0, p.y * 5.0 + time * 0.7)));
          vec3 col = vec3(0.004, 0.005, 0.008) * (0.5 + stone) + vec3(1.0, 0.30, 0.06) * s * 1.5 * on * (0.35 + 0.65 * stone);
          gl_FragColor = vec4(col, 1.0); }`,
    }), 0, 0, 3.5, S);
    const ground = S.children.at(-1).material;
    S.add(new THREE.HemisphereLight(0x46608f, 0x120c08, 0.35));
    const moon = glowLight(room, 0x5f86d8, [1.5, 4.4, 2.6], { power: 7, range: 9, halo: 0.10, core: 0.7 });
    const fires = [[DX, 1.75, 0.60], [DX, 0.40, 0.55]].map((p) => glowLight(room, 0xff6a1c, p, { power: 4.2, range: 7, halo: 0.34, core: 0.35 }));
    const smokes = [-0.3, 0.05, 0.34].map((x, i) => {
      const m = mesh(new THREE.PlaneGeometry(1.1, 2.4).translate(0, 1.2, 0), smokeMaterial(), DX + x, 1.95, 0.12 + i * 0.05, S);
      m.material.uniforms.light.value.set(0.9, 0.42, 0.20);
      m.renderOrder = 5;
      return m;
    });
    const sparks = makeSparks(60, 1, 3.4, 0.4);
    sparks.position.set(DX, 1.9, 0.2);
    S.add(sparks);
    const rain = makeRain(900, 3.8, 6, 6);
    rain.position.set(0, 0, 3.2);
    S.add(rain);
    const man = actors.standing;
    room.hide = [rain, sparks, ...smokes];
    room.enter = () => {
      S.add(man.group);
      man.group.visible = shotName === "alley";
      man.group.position.set(0.72, 0, 1.0);
      man.group.rotation.y = Math.PI + 0.12;
    };
    let lit = 0;
    room.update = (t, dt, now = performance.now()) => {
      lit = 0.75 + 0.5 * smooth(0, 45, (now - mood.fireAt) / 1000);
      const flame = lit * (reduced ? 1 : 1 + 0.18 * Math.sin(t * 9.1) * Math.sin(t * 5.7) + 0.10 * Math.sin(t * 23));
      fires.forEach((g) => (g.level = flame));
      moon.level = 1;
      flames.material.uniforms.time.value = ground.uniforms.time.value = reduced ? 0 : t;
      ground.uniforms.on.value = flame;
      flames.material.uniforms.on.value = flame * 2.4;
      smokes.forEach((m, i) => {
        m.material.uniforms.time.value = t * 1.6 + i * 7;
        m.material.uniforms.amount.value = reduced ? 0 : 0.30 * lit;
      });
      sparks.visible = !reduced;
      sparks.material.uniforms.time.value = t;
      rain.material.uniforms.time.value = t;
      const k = mood.boltAt ? (reduced ? 9 : (now - mood.boltAt) / 1000) : 0;
      const up = smooth(0.5, 0.9, k), across = smooth(1.25, 1.55, k);
      bolt.position.set(DX + 0.36 - across * 0.24, 1.16 + up * 0.012, 0.095);
      bolt.rotation.x = -up * 0.9;
    };
    selfie(room, [0, 1.4, 1.6]);
    return room;
  }
  // ——— The study, three nights earlier and the night after ———
  const study = new THREE.Group();
  const type = {};
  async function buildStudy() {
    const room = newRoom("study", { haze: 0.028, fogDensity: 0.03, fogColor: [0.006, 0.006, 0.008], exposure: 1.7, beam: 0.05 });
    const baked = await loadRoom("study", ["desk", "win", "shelf"]);
    room.baked = baked;
    room.scene.add(baked.model, study);
    const chrome = mat(0xb9b6ad, { roughness: 0.22, metalness: 0.95 });
    const enamel = mat(0x0c0d0e, { roughness: 0.2, metalness: 0.35 });
    const rubber = mat(0x0b0b0b, { roughness: 0.8 });
    const pane = paneMaterial([0.10, 0.15, 0.27]);
    const glass = mesh(new THREE.PlaneGeometry(1.15, 1.5), pane, -2.52, 1.7, -0.35, room.scene);
    glass.rotation.y = Math.PI / 2;
    tableLamp(room, [-0.57, 1.11, -0.9], [0.05, 0.77, -0.6], 1.02, 0xffb070, 9.5);
    const lampGlow = glowLight(room, 0xffa860, [-0.58, 1.10, -0.91], { power: 0.25, range: 2.4, halo: 0.16, core: 0.05 });
    const win = glowLight(room, 0x5f86d8, [-2.2, 1.9, -0.35], { power: 3.2, range: 6, halo: 0.35, core: 0.5 });
    const shelfGlow = glowLight(room, 0xffa060, [0.35, 2.5, -0.9], { power: 2.6, range: 5, halo: 0.10, core: 0.4 });
    const bulb = mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.4, 2.6) }), -0.585, 1.135, -0.925, room.scene);
    bulb.castShadow = false;
    const man = actors.desk;
    man.group.position.set(0.0, 0, 0.13);
    man.group.rotation.y = Math.PI;
    man.group.visible = false;
    room.scene.add(man.group);
    // A real machine: glossy body, four rows of round keys, type bars, ribbon spools, a carriage that walks.
    const typewriter = tag("manuscript", new THREE.Group());
    mesh(box(0.44, 0.03, 0.34), enamel, 0, 0.015, 0, typewriter);
    mesh(box(0.42, 0.09, 0.17), enamel, 0, 0.075, -0.075, typewriter);
    const deck = new THREE.Group();
    deck.position.set(0, 0.06, 0.085);
    deck.rotation.x = 0.3;
    typewriter.add(deck);
    mesh(box(0.42, 0.02, 0.17), enamel, 0, -0.01, 0, deck);
    mesh(box(0.06, 0.012, 0.018), mat(0x9a7a3a, { metalness: 0.7, roughness: 0.35 }), 0, 0.045, -0.165, typewriter);
    const keyCap = mat(0xddd3bd, { roughness: 0.5 }), keyStem = mat(0x2a2a2a, { metalness: 0.5 });
    const keys = [];
    [11, 11, 10, 9].forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const k = new THREE.Group();
        mesh(cyl(0.0025, 0.0025, 0.02, 4), keyStem, 0, 0.01, 0, k);
        mesh(cyl(0.0135, 0.0135, 0.004, 12), chrome, 0, 0.021, 0, k);
        mesh(cyl(0.0115, 0.0115, 0.006, 12), keyCap, 0, 0.025, 0, k);
        k.position.set((i - (count - 1) / 2) * 0.031 + (row % 2) * 0.008, 0, -0.06 + row * 0.033);
        deck.add(k);
        keys.push(k);
      }
    });
    const spaceBar = new THREE.Group();
    mesh(box(0.2, 0.008, 0.016), keyCap, 0, 0.02, 0, spaceBar);
    for (const x of [-0.08, 0.08]) mesh(cyl(0.002, 0.002, 0.02, 4), keyStem, x, 0.01, 0, spaceBar);
    spaceBar.position.set(0, 0, 0.078);
    deck.add(spaceBar);
    // The type basket: a fan of bars under a half-moon opening.
    const basket = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), mat(0x050505), 0, 0.122, -0.06, typewriter);
    basket.rotation.y = Math.PI;
    const typeBars = [];
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) / 15) * Math.PI;
      const bar = mesh(box(0.003, 0.002, 0.075), chrome, Math.sin(a) * 0.05, 0.13, -0.06 + Math.cos(a) * 0.05);
      bar.rotation.y = a;
      typewriter.add(bar);
      typeBars.push(bar);
    }
    for (const x of [-0.13, 0.13]) {
      mesh(cyl(0.036, 0.036, 0.01, 14), chrome, x, 0.125, -0.075, typewriter);
      mesh(cyl(0.03, 0.03, 0.014, 14), mat(0x5a1410), x, 0.135, -0.075, typewriter);
    }
    // The carriage slides left a step for every letter and rings home.
    const carriage = new THREE.Group();
    typewriter.add(carriage);
    mesh(box(0.5, 0.025, 0.05), chrome, 0, 0.145, -0.14, typewriter);
    const platen = mesh(cyl(0.032, 0.032, 0.46, 16), rubber, 0, 0.19, -0.14, carriage);
    platen.rotation.z = Math.PI / 2;
    for (const x of [-0.25, 0.25]) mesh(cyl(0.034, 0.034, 0.03, 14), rubber, x, 0.19, -0.14, carriage).rotation.z = Math.PI / 2;
    mesh(cyl(0.003, 0.003, 0.42, 6), chrome, 0, 0.215, -0.1, carriage).rotation.z = Math.PI / 2;
    const lever = mesh(box(0.01, 0.01, 0.1), chrome, -0.22, 0.225, -0.09, carriage);
    lever.rotation.set(0.35, 0.5, 0);
    mesh(new THREE.SphereGeometry(0.012, 8, 6), chrome, -0.245, 0.24, -0.045, carriage);
    const sheet = mesh(box(0.22, 0.3, 0.002), mat(0xe9e2cf), 0, 0.33, -0.165, carriage);
    sheet.rotation.x = -0.15;
    typewriter.position.set(-0.17, 0.772, -0.76);
    study.add(typewriter);
    const keyPress = new Float32Array(keys.length);
    let spacePress = 0, strike = 0, strikeBar = 0, carriageX = 0.08, carriageTarget = 0.08;
    function poseTypewriter(dt) {
      const k = Math.exp(-dt * 18);
      keys.forEach((key, i) => {
        keyPress[i] *= k;
        key.position.y = -keyPress[i] * 0.008;
      });
      spacePress *= k;
      spaceBar.position.y = -spacePress * 0.006;
      strike *= Math.exp(-dt * 14);
      typeBars.forEach((b, i) => (b.rotation.x = i === strikeBar ? -strike * 1.1 : 0));
      carriageX += (carriageTarget - carriageX) * (1 - Math.exp(-dt * (carriageTarget > carriageX ? 9 : 30)));
      carriage.position.x = carriageX;
      const tap = Math.max(...keyPress, spacePress);
      actors.desk.group.position.y = -tap * 0.003;
    }

    // The parcel opens slowly: the string gives, the lid comes off, the diary is lifted out and set down
    // beside the box. The letter stays tucked between its pages, so nothing collides.
    const parcel = new THREE.Group();
    const kraft = mat(0xffffff, { map: paperTexture("150,112,72", 7), roughness: 0.9 }), twine = mat(0xc9b88e, { roughness: 1 });
    const parcelBox = tag("parcel", new THREE.Group());
    mesh(box(0.36, 0.11, 0.28), kraft, 0, 0.055, 0, parcelBox);
    mesh(box(0.34, 0.002, 0.26), mat(0x3a2c1e), 0, 0.111, 0, parcelBox);
    const lid = tag("parcel", new THREE.Group());
    mesh(box(0.375, 0.035, 0.295), kraft, 0, 0, 0, lid);
    const strings = [mesh(box(0.38, 0.14, 0.012), twine, 0, -0.045, 0), mesh(box(0.012, 0.14, 0.3), twine, 0, -0.045, 0)];
    for (const st of strings) lid.add(st);
    mesh(box(0.05, 0.02, 0.05), twine, 0, 0.02, 0, lid);
    const diary = tag("journal", new THREE.Group());
    mesh(box(0.22, 0.04, 0.3), mat(0x2c1509, { roughness: 0.5 }), 0, 0, 0, diary);
    mesh(box(0.2, 0.032, 0.285), mat(0xffffff, { map: paperTexture("170,150,112", 3) }), 0.012, 0, 0, diary);
    const letter = tag("letter", mesh(box(0.15, 0.004, 0.2), mat(0xffffff, { map: paperTexture("226,214,186", 1) })));
    letter.position.set(0.01, 0.003, -0.07);
    letter.rotation.y = 0.14;
    diary.add(letter);
    parcel.add(parcelBox, lid, diary);
    parcel.position.set(0.3, 0.77, -0.64);
    study.add(parcel);
    let parcelOpenedAt = null;
    function poseParcel(now) {
      const t = parcelOpenedAt === null ? 0 : reduced ? 9 : (now - parcelOpenedAt) / 1000;
      // String: a tug, then it slackens and falls away.
      const snap = smooth(0.4, 1.0, t);
      strings.forEach((st, i) => {
        st.scale.set(1 + Math.sin(Math.min(t, 0.4) * 30) * 0.02, 1, 1);
        st.position.y = -0.045 - snap * 0.03;
        st.rotation.z = i ? 0 : snap * 0.5;
        st.rotation.x = i ? snap * 0.5 : 0;
        st.visible = snap < 1;
      });
      // Lid: up, tipped back, set down behind the box.
      const rise = smooth(0.9, 1.9, t), away = smooth(1.6, 2.9, t);
      lid.position.set(-away * 0.04, 0.128 + rise * 0.22 - away * 0.33, -away * 0.3);
      lid.rotation.set(-rise * 0.5 + away * 0.5, -away * 0.2, 0);
      // Diary: lifted straight up once the lid is clear, then carried to the right and laid down.
      const up = smooth(2.8, 3.8, t), across = smooth(3.7, 5.0, t);
      diary.position.set(across * 0.31, 0.06 + up * 0.2 - across * 0.24 + Math.sin(across * Math.PI) * 0.04, across * 0.03);
      diary.rotation.set(0, across * 0.18, Math.sin(up * Math.PI) * 0.06 - Math.sin(across * Math.PI) * 0.1);
      diary.visible = t > 0;
    }
    study.traverse((m) => m.isMesh && (m.castShadow = m.receiveShadow = true));
    type.openParcel = (open) => (parcelOpenedAt = open ? performance.now() : null);
    type.key = (ch) => {
      if (ch === " ") spacePress = 1;
      else {
        keyPress[Math.floor(rand() * keys.length)] = 1;
        strikeBar = Math.floor(rand() * typeBars.length);
        strike = 1;
      }
      carriageTarget = Math.max(-0.11, carriageTarget - 0.0026);
    };
    type.home = () => (carriageTarget = 0.08);

    room.lampGlow = lampGlow;
    room.update = (t, dt, now = performance.now()) => {
      const flick = reduced ? 0 : lampFlicker(now) * 0.5;
      const on = 1 - flick * 0.85;
      room.lamp.intensity = room.lampPower * on;
      lampGlow.level = on;
      bulb.material.color.setRGB(9 * on, 5.4 * on, 2.6 * on);
      shelfGlow.level = shotName === "shelf" ? 1.9 : 0.55;
      baked.set({ desk: on * 1.3, win: 1.5, shelf: (shelfNow += (shelfGlow.level - shelfNow) * (1 - Math.exp(-dt * 0.8))) });
      pane.uniforms.time.value = reduced ? 0 : t;
      poseParcel(now);
      poseTypewriter(dt);
      man.look(0.10 + Math.sin(t * 0.5) * 0.02, Math.sin(t * 0.23) * 0.05);
    };
    selfie(room, [0.1, 1.5, 0.6]);
    return room;
  }
  let shelfNow = 0.55;
  // ——— The Last Light ———
  async function buildBar() {
    const room = newRoom("bar", { haze: 0.022, fogDensity: 0.03, fogColor: [0.002, 0.003, 0.005], exposure: 1.75, beam: 0.10, mirror: true });
    const baked = await loadRoom("bar", ["lamp", "pend", "neon", "win"], { mirrors: { floor: { bend: 0.10, blur: 6, gain: 1.5 }, bartop: { bend: 0.0, blur: 5, gain: 0.0 } } });
    room.baked = baked;
    const S = room.scene;
    S.add(baked.model);
    const lampMesh = tag("lamp", baked.model.getObjectByName("lamp"));
    // The shade hangs from a hook in the beam, so it swings from there.
    const hook = new THREE.Group();
    hook.position.set(0, 3.5, 0);
    S.add(hook);
    hook.attach(lampMesh);
    const bulb = mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -1.13, 0, hook);
    const LAMP_Y = 2.31;
    tableLamp(room, [0, LAMP_Y, 0], [0, 0, 0], 0.56, 0xffa864, 19);
    const tubes = baked.model.getObjectByName("neon");
    tubes.material = new THREE.MeshBasicMaterial({ color: 0xff2010 });
    const bulbs = [];
    baked.model.traverse((m) => m.isMesh && m.material.name === "bulb" && bulbs.push(m));
    for (const x of [0.5, 2.3, 4.1]) glowLight(room, 0xffa050, [x, 2.40, -2.75], { power: 5.5, range: 6, halo: 0.26, core: 0.05 });
    const neon = [1.3, 3.2].map((x) => glowLight(room, 0xff2210, [x, 2.78, -3.95], { power: 3.2, range: 6, halo: 0.30, core: 0.25 }));
    for (const z of [-1.8, 1.5]) glowLight(room, 0x5f86d8, [-6.1, 2.1, z], { power: 7, range: 8, halo: 0.55, core: 0.7 });
    const lampGlow = glowLight(room, 0xffb070, [0, LAMP_Y - 0.02, 0], { power: 0.6, range: 3, halo: 0.40, core: 0.06 });
    glowLight(room, 0xff3018, [6.7, 1.7, 3.7], { power: 1.2, range: 4, halo: 0.35, core: 0.4 });
    const pane = paneMaterial([0.10, 0.15, 0.27]);
    for (const z of [-1.8, 1.5]) {
      const p = mesh(new THREE.PlaneGeometry(1.5, 1.9), pane, -6.74, 1.95, z, S);
      p.rotation.y = Math.PI / 2;
    }
    const doorPane = paneMaterial([0.30, 0.05, 0.035]);
    const dp = mesh(new THREE.PlaneGeometry(0.9, 1.2), doorPane, 6.95, 1.6, 3.7, S);
    dp.rotation.y = -Math.PI / 2;

    // The old glass behind the bottles. It shows the room as it is.
    const lookingGlass = mesh(new THREE.PlaneGeometry(6.1, 1.9), new THREE.ShaderMaterial({
      uniforms: { gain: { value: 1 }, tGlass: { value: null }, res: { value: new THREE.Vector2() } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D tGlass; uniform vec2 res; uniform float gain; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){
          vec2 sp = gl_FragCoord.xy / res; sp.x = 1.0 - sp.x;
          vec2 q = vUv * vec2(32.0, 10.0);
          sp += (vec2(n(q * 0.5), n(q * 0.5 + 9.0)) - 0.5) * 0.006;
          float rot = smoothstep(0.52, 0.80, n(q) * 0.6 + n(q * 4.3) * 0.4), edge = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
          vec3 c = textureLod(tGlass, sp, 0.6 + rot * 2.5).rgb * vec3(0.80, 0.86, 0.78) * gain;
          gl_FragColor = vec4(c * mix(1.0, 0.25, rot) * mix(0.35, 1.0, edge) + vec3(0.004, 0.005, 0.004), 1.0);
        }`,
    }), 2.3, 1.95, -4.515, S);
    lookingGlass.visible = false;
    // The beam in the air is drawn after the room, so the glass needs its own.
    const glassBeam = mesh(new THREE.ConeGeometry(1.25, 2.2, 40, 1, true).translate(0, -1.1, 0), new THREE.ShaderMaterial({
      uniforms: { on: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vN, vP; void main(){ vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }",
      fragmentShader: "uniform float on; varying vec3 vN, vP; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vP))), 2.2); gl_FragColor = vec4(vec3(1.0, 0.52, 0.22) * f * 0.016 * on, 1.0); }",
    }), 0, LAMP_Y, 0, S);
    glassBeam.visible = false;
    // The people.
    const { stranger, writer, barkeep } = actors;
    stranger.group.position.set(0, 0, -0.93);
    writer.group.position.set(0.02, 0, 0.95);
    writer.group.rotation.y = Math.PI + 0.06;
    barkeep.group.position.set(2.95, 0, -3.62);
    barkeep.group.rotation.y = -0.35;
    for (const a of [stranger, writer, barkeep]) S.add(a.group);
    // Under the brim the lamp never lands; what little leaks in is taken back here.
    for (const a of [stranger, writer]) a.head.traverse((m) => m.isMesh && m.material.name === "skin" && (m.material = m.material.clone()).color.setScalar(0.10));
    for (const a of [stranger, writer]) a.materials.filter((m) => m.name === "skin").forEach((m) => m.color.setScalar(0.42));
    // What Gerry is drying, and what he is drying it with.
    const tumbler = new THREE.Group();
    mesh(cyl(0.034, 0.029, 0.10, 18, true), new THREE.MeshStandardMaterial({ color: 0xcfdadd, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, tumbler);
    mesh(cyl(0.029, 0.029, 0.012, 18), new THREE.MeshStandardMaterial({ color: 0xcfdadd, roughness: 0.08, transparent: true, opacity: 0.6 }), 0, -0.046, 0, tumbler);
    const cloth = mesh(new THREE.SphereGeometry(0.046, 14, 10), mat(0x59616b, { roughness: 1 }), 0.03, -0.03, 0.015, tumbler);
    cloth.scale.set(0.8, 0.8, 0.7);
    mesh(cyl(0.03, 0.055, 0.13, 9, true), mat(0x59616b, { roughness: 1, side: THREE.DoubleSide }), 0.04, -0.10, 0.015, tumbler).scale.z = 0.35;
    S.add(tumbler);
    const cig = new THREE.Group();
    mesh(cyl(0.0042, 0.0042, 0.075, 8), mat(0xd8d0bc), 0, 0, 0, cig).rotation.x = Math.PI / 2;
    const ember = mesh(new THREE.SphereGeometry(0.0062, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a20 }), 0, 0, 0.039, cig);
    S.add(cig);
    const emberGlow = glowLight(room, 0xff6a2a, [0, 1, 0], { power: 0.05, range: 1.2, halo: 0.02, core: 0.02 });
    const eyes = [-1, 1].map((s) => {
      const e = mesh(new THREE.SphereGeometry(0.0062, 6, 5), new THREE.MeshBasicMaterial({ color: 0 }), 0, 0, 0, S);
      e.userData.side = s;
      e.castShadow = false;
      return e;
    });
    const smoke = mesh(new THREE.PlaneGeometry(0.62, 1.15, 1, 1).translate(0, 0.575, 0), smokeMaterial(), 0, 0, 0, S);
    smoke.renderOrder = 5;
    // The diary, open on the table between them.
    const barDiary = tag("journal", new THREE.Group());
    mesh(box(0.30, 0.014, 0.21), mat(0x2c1509, { roughness: 0.55 }), 0, 0.007, 0, barDiary);
    const leaf = mat(0x8c8c8c, { map: paperTexture("186,166,124", 4), roughness: 0.95 });
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(0.142, 0.198, 10, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) / 0.142 + 0.5) * (s > 0 ? 1 : -1) + (s > 0 ? 0 : 1);
        p.setZ(i, 0.022 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * 0.75 + 0.004);
      }
      g.computeVertexNormals();
      const pg = mesh(g, leaf, s * 0.0715, 0.013, 0, barDiary);
      pg.rotation.x = -Math.PI / 2;
    }
    barDiary.position.set(0.04, 0.772, 0.36);
    barDiary.rotation.y = 0.16;
    S.add(barDiary);

    const dustGeo = new THREE.BufferGeometry(), DUST = 220, dp0 = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      const r = Math.sqrt(rand()) * 0.95, a = rand() * 7;
      dp0.set([Math.cos(a) * r, 0.8 + rand() * 1.5, Math.sin(a) * r], i * 3);
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dp0, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffc890, size: 0.006, transparent: true, opacity: 0.55, depthWrite: false }));
    S.add(dust);

    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), look = new THREE.Vector3();
    let drag = 0, wipe = 0;
    room.hide = [smoke, dust, lookingGlass, ...eyes];
    room.enter = () => {
      S.add(actors.standing.group);
      if (mood.phase === "none") actors.standing.group.visible = false;
    };
    // He is not in it.
    room.glass = () => {
      glassBeam.visible = true;
      glass.render(S, camera, [stranger.group, cig, smoke, dust, lookingGlass, ...eyes]);
      glassBeam.visible = false;
      lookingGlass.material.uniforms.gain.value = shot.glass;
      lookingGlass.material.uniforms.tGlass.value = glass.texture;
      lookingGlass.material.uniforms.res.value.set(post.sceneRT.width, post.sceneRT.height);
    };
    room.showGlass = (on) => (lookingGlass.visible = on);
    room.update = (t, dt, now = performance.now()) => {
      const flick = reduced ? 0 : Math.max(lampFlicker(now * (1 + mood.unease * 0.25)), now - tappedAt < 1200 ? lampFlicker(now - tappedAt + 17000) : 0);
      const lampOn = 1 - flick * 0.88;
      // After he is gone the lamp keeps swinging a little, as if someone had brushed it.
      const swing = reduced ? 0 : 0.012 + 0.10 * Math.exp(-(now - mood.swingAt) / 5200) * (mood.swingAt ? 1 : 0);
      hook.rotation.set(Math.sin(t * 1.9) * swing, 0, Math.cos(t * 1.63) * swing * 0.8);
      tmp.set(0, LAMP_Y - 3.5, 0).applyEuler(hook.rotation);
      room.lamp.position.set(tmp.x, 3.5 + tmp.y, tmp.z);
      room.lamp.target.position.set(tmp.x * 3, 0, tmp.z * 3);
      room.lamp.intensity = room.lampPower * lampOn;
      room.lampOn = lampOn;
      lampGlow.light.position.copy(room.lamp.position);
      lampGlow.level = lampOn;
      bulb.material.color.setRGB(9 * lampOn, 5.6 * lampOn, 2.8 * lampOn);
      const buzz = (reduced ? 1 : Math.sin(t * 37) > 0.975 - mood.unease * 0.02 ? 0.35 : 1);
      neon.forEach((g) => (g.level = buzz));
      tubes.material.color.setRGB(5.5 * buzz + 0.02, 0.62 * buzz, 0.34 * buzz);
      pane.uniforms.time.value = doorPane.uniforms.time.value = reduced ? 0 : t;
      bulbs.forEach((b) => (b.material.emissiveIntensity = 7));
      baked.set({ lamp: lampOn * 1.5, pend: 1.15, neon: buzz * 1.25, win: 1.15 });
      baked.reflectOn.value = (1 + buzz) / 2;
      S.environmentIntensity = 0.55;

      // The stranger: fades in, smokes, and is not always there.
      mood.presence = Math.min(1, mood.presence + dt / 2.4);
      const vanishing = now < mood.vanishUntil;
      const gone = mood.strangerGone || (vanishing && (reduced || Math.sin(now * 0.09) > -0.2));
      const here = !gone && mood.presence > 0;
      stranger.group.visible = here;
      for (const m of stranger.materials) {
        m.transparent = mood.presence < 1;
        m.opacity = mood.presence;
      }
      const puff = reduced ? 0 : smokingFrame(now % 27000);
      const want = puff >= 1 && puff <= 5 ? 1 : 0;
      drag += (want - drag) * (1 - Math.exp(-dt * 3.2));
      const p = clamp(smooth(0.03, 0.97, drag), 0, 1) * 4;
      stranger.pose(p);
      const breath = Math.sin(t * 1.05) * 0.006;
      // He watches you. When you are not the one looking, he watches the barkeep.
      const stare = shotName === "keeper" || shotName === "mirror" ? 0.5 : Math.sin(t * 0.17) * 0.06;
      stranger.look(0.05 + breath * 2 - mood.lean * 0.10, stare, Math.sin(t * 0.11) * 0.03 + mood.tilt);
      stranger.group.scale.y = 1 + breath * 0.5;
      cig.visible = here;
      stranger.group.updateWorldMatrix(true, true);
      stranger.handAt(p, tmp).applyMatrix4(stranger.group.matrixWorld);
      stranger.knuckleAt(p, tmp2).applyMatrix4(stranger.group.matrixWorld);
      cig.position.copy(tmp);
      look.copy(tmp).add(tmp2.set(-0.25 - drag * 0.1, 0.42 - drag * 0.5, 0.65 + drag * 0.5));
      cig.lookAt(look);
      const inhale = puff === 3 || puff === 4 ? 1 : 0;
      mood.ember += ((0.35 + inhale * 1.5 + Math.sin(t * 7) * 0.05) - mood.ember) * (1 - Math.exp(-dt * 4));
      ember.material.color.setRGB(5 * mood.ember, 1.3 * mood.ember, 0.25 * mood.ember);
      ember.getWorldPosition(tmp);
      emberGlow.light.position.copy(tmp);
      emberGlow.level = here ? mood.ember : 0;
      smoke.position.copy(tmp);
      smoke.material.uniforms.time.value = t;
      smoke.material.uniforms.amount.value = here && !reduced ? (0.16 + (puff >= 6 ? 0.22 : 0)) * lampOn * mood.presence : 0;
      // His eyes are only there when something lights them: the ember, or your pulse.
      const glint = here ? inhale * 0.9 + mood.beat * 2.2 + mood.lean * 0.5 : 0;
      stranger.head.updateWorldMatrix(true, false);
      for (const e of eyes) {
        e.position.set(e.userData.side * 0.032, 0.072, 0.108).applyMatrix4(stranger.head.matrixWorld);
        e.visible = glint > 0.02;
        e.material.color.setRGB(glint * 2.2, glint * 0.30, glint * 0.10);
      }

      writer.look(0.06 + Math.sin(t * 0.4) * 0.02, Math.sin(t * 0.3) * 0.07);
      // He puts the cloth down at closing time.
      const working = mood.phase === "none" || mood.phase === "counter";
      wipe += dt * (working ? 2.1 : 0.0);
      barkeep.pose(reduced ? 0 : (0.5 - 0.5 * Math.cos(wipe)) * 4);
      tumbler.visible = working;
      barkeep.group.updateWorldMatrix(true, false);
      tumbler.position.copy(barkeep.handAt(reduced ? 0 : (0.5 - 0.5 * Math.cos(wipe)) * 4, tmp)).applyMatrix4(barkeep.group.matrixWorld);
      tumbler.rotation.set(0.35, Math.sin(wipe) * 0.5, 0.25);
      barkeep.look(0.02, mood.phase === "none" ? Math.sin(t * 0.13) * 0.4 - 0.1 : -0.12, 0);
      if (!reduced) {
        const d = dustGeo.attributes.position;
        for (let i = 0; i < DUST; i++) d.setY(i, 0.8 + ((d.getY(i) - 0.8 + dt * 0.02) % 1.5));
        d.needsUpdate = true;
        dust.rotation.y += dt * 0.015;
      }
      dust.material.opacity = 0.32 * lampOn;
      glassBeam.material.uniforms.on.value = lampOn;

      const st = actors.standing.group;
      if (mood.phase !== "none") {
        writer.group.visible = false;
        // Over your own shoulder there is nothing of you to see.
        const seated = shotName === "mirror";
        writer.group.visible = seated;
        st.visible = !seated && shotName !== "counter" && shotName !== "empty";
      } else writer.group.visible = true;
      if (mood.phase === "exit" && !reduced) st.position.lerp(tmp.set(6.2, 0, 3.6), 1 - Math.exp(-dt * 0.16));
      baked.time.value = t;
    };
    selfie(room, [1.2, 1.5, -0.4]);
    return room;
  }
  // ——— Bellwether, 1683: two pictures of each place. What he says, and what she wrote. ———
  const visions = {};
  const loadVision = (id) => (visions[id] ??= Promise.all([loadPicture(`vision_${id}_a`), loadPicture(`vision_${id}_b`), loadPicture(`vision_${id}_z`)]));
  // ——— Rendering ———
  let inset = 0, lines = 470, slow = 0;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    // Whole device pixels per picture pixel, so the grid stays even.
    const dpr = Math.min(devicePixelRatio || 1, 3);
    const px = Math.max(1, Math.round((h * dpr) / lines));
    const lw = Math.max(2, Math.ceil((w * dpr) / px)), lh = Math.max(2, Math.ceil((h * dpr) / px));
    renderer.setSize(lw, lh, false);
    post.setSize(lw, lh);
    mirror.setSize(lw, lh);
    glass.setSize(lw * 2, lh * 2);
    for (const r of Object.values(rooms)) r.baked?.mirror.res.value.set(lw, lh);
    camera.aspect = (w + inset) / h;
    if (inset) camera.setViewOffset(w + inset, h, inset, 0, w, h);
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);

  // ——— Direction ———
  const actors = {};
  let shotName = "title", shot = SHOTS.title, shotAt = performance.now(), fov = shot.fov;
  let room = null, pending = null;
  const camPos = V(shot.pos), camLook = V(shot.look), aimPos = new THREE.Vector3(), aimLook = new THREE.Vector3();
  const mood = { unease: 0, presence: 0, fade: 1, fadeTarget: 1, fadeRate: 3, glitch: 0, beat: 0, vanishUntil: 0, strangerGone: false, phase: "none", phaseAt: 0, swingAt: 0, lean: 0, leanTarget: 0, tilt: 0, ember: 0.4, vision: 0, visionTarget: 0, visionB: 0, visionBTarget: 0, visionAt: 0, visionRed: 0, signOff: false, fireAt: 0, boltAt: 0 };
  const pointer = new THREE.Vector2(), parallax = new THREE.Vector2();
  let hovered = null, tappedAt = -Infinity;

  function setShot(name, { cut = false } = {}) {
    if (!SHOTS[name]) return;
    const change = SHOTS[name].room !== shot.room || !room;
    if (name === shotName && !cut && !change) return;
    shotName = name;
    shot = SHOTS[name];
    shotAt = performance.now();
    if (change) {
      room = rooms[shot.room] ?? null;
    }
    if (change || cut) room?.enter?.();
    if (cut || reduced || change) {
      camPos.set(...shot.pos);
      camLook.set(...shot.look);
      fov = shot.fov;
    }
  }
  function setHighlight(name, on) {
    for (const m of hotspots[name] ?? []) if (m.material.emissive && name !== "lamp") m.material.emissive.setHex(on ? 0x3a2008 : 0x000000);
  }
  const raycaster = new THREE.Raycaster();
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = mood.visionTarget > 0 ? null : raycaster.intersectObjects(Object.values(hotspots).flat().filter((m) => isShown(m)), false)[0];
    const name = hit && hotspotLabel(hit.object.userData.hotspot) ? hit.object.userData.hotspot : null;
    if (name !== hovered) {
      if (hovered) setHighlight(hovered, false);
      hovered = name;
      if (name) {
        setHighlight(name, true);
        onHoverStart(name);
      }
      canvas.style.cursor = name ? "pointer" : "";
    }
    onHover(name && hotspotLabel(name), e.clientX, e.clientY);
  });
  canvas.addEventListener("pointerleave", () => {
    if (hovered) setHighlight(hovered, false);
    hovered = null;
    onHover(null);
  });
  canvas.addEventListener("click", () => {
    if (!hovered) return;
    if (hovered === "lamp") tappedAt = mood.swingAt = performance.now();
    onPick(hovered);
  });
  function isShown(m) {
    let o = m;
    for (; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === room?.scene) return true;
    }
    return false;
  }

  // ——— Frame loop ———
  const seenBy = new THREE.Vector3(), side = new THREE.Vector3(), upV = new THREE.Vector3();
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const ease = (rate) => 1 - Math.exp(-dt * rate);
    mood.fade += (mood.fadeTarget - mood.fade) * ease(mood.fadeRate);
    mood.lean += (mood.leanTarget - mood.lean) * ease(1.6);
    mood.beat *= Math.exp(-dt * 5);
    mood.glitch = Math.max(0, mood.glitch - dt * 1.4);
    mood.vision += clamp(mood.visionTarget - mood.vision, -dt / 0.9, dt / 1.5);
    mood.visionB += clamp(mood.visionBTarget - mood.visionB, -dt * 3, dt / 2.4);
    parallax.lerp(pointer, ease(2));

    const f = post.film;
    f.time.value = post.air.time.value = t;
    f.unease.value = Math.min(1, mood.unease / 6);
    f.glitch.value = reduced ? 0 : mood.glitch;
    f.beat.value = reduced ? 0 : mood.beat;
    f.fade.value = clamp(mood.fade, 0, 1);
    f.still.value = reduced ? 1 : 0;
    f.vision.value = mood.vision;
    f.visionB.value = mood.visionB;
    f.visionZoom.value = reduced ? 0.4 : Math.min(1, (now - mood.visionAt) / 26000);
    f.visionShift.value.set(-parallax.x * 0.016 + (reduced ? 0 : Math.sin(t * 0.19) * 0.006), -parallax.y * 0.009);
    if (!room) return;
    // A machine that cannot keep up gets bigger pixels, once.
    slow = dt > 1 / 28 ? slow + dt : Math.max(0, slow - dt);
    if (slow > 4 && lines > 330) {
      lines = 330;
      resize();
    }

    // The camera creeps toward its subject for as long as a shot lasts.
    const creep = reduced ? 0 : 1 - Math.pow(1 - Math.min(1, (now - shotAt) / 1000 / shot.slow), 2);
    aimLook.set(...shot.look);
    aimPos.set(...shot.pos);
    seenBy.copy(aimLook).sub(aimPos).normalize();
    aimPos.addScaledVector(seenBy, shot.push * creep);
    camPos.lerp(aimPos, ease(reduced ? 50 : 1.8));
    camLook.lerp(aimLook, ease(reduced ? 50 : 1.8));
    fov += (shot.fov - fov) * ease(1.8);
    const reachOut = camPos.distanceTo(camLook), drift = reduced ? 0 : 0.012 * reachOut;
    side.crossVectors(seenBy, camera.up).normalize();
    upV.crossVectors(side, seenBy);
    camera.position.copy(camPos).addScaledVector(side, (Math.sin(t * 0.21) * 0.7 + parallax.x * 2.2) * drift).addScaledVector(upV, (Math.sin(t * 0.17) * 0.5 + parallax.y * 1.1) * drift);
    camera.lookAt(camLook);
    // Narrow windows keep the subject by widening the lens.
    camera.fov = fov * (camera.aspect < 1.5 ? Math.min(1.7, 1 + (1.5 - camera.aspect) * 0.62) : 1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    if (mood.vision >= 0.999) return void post.render(); // the room is out of sight; let it rest
    room.update(t, dt, now);
    let n = 0;
    const a = post.air;
    for (const g of room.glows) {
      g.light.intensity = g.power * g.level;
      if (n < MAX_GLOWS && g.level * g.halo > 0.001) {
        a.glowPos.value[n].set(g.light.position.x, g.light.position.y, g.light.position.z, g.core);
        a.glowColor.value[n++].set(g.color.r, g.color.g, g.color.b).multiplyScalar(g.halo * g.level);
      }
    }
    a.glowCount.value = n;
    a.haze.value = room.haze;
    a.fogDensity.value = room.fogDensity;
    a.fogColor.value.set(...room.fogColor);
    a.focus.value = shot.focus;
    a.aperture.value = shot.aperture * (post.sceneRT.height / 470) * 3.2;
    f.exposure.value = room.exposure;
    renderer.info.reset();
    if (room.mirror) {
      room.baked.mirror.texture.value = null;
      mirror.render(room.scene, camera, room.hide);
      room.baked.mirror.texture.value = mirror.texture;
    }
    room.showGlass?.(!!shot.glass);
    if (shot.glass) room.glass();
    renderer.setRenderTarget(post.sceneRT);
    renderer.render(room.scene, camera);
    const l = room.lamp;
    if (l?.shadow.map) {
      a.tShadow.value = l.shadow.map.depthTexture;
      a.shadowMatrix.value.copy(l.shadow.matrix);
      a.lampPos.value.copy(l.position);
      a.lampDir.value.copy(l.target.position).sub(l.position).normalize();
      a.lampCos.value = Math.cos(l.angle);
      a.lampColor.value.set(l.color.r, l.color.g, l.color.b);
      a.lampOn.value = l.intensity / room.lampPower;
      a.beam.value = room.beam * (shot.beam ?? 1);
    } else a.beam.value = 0;
    a.invProj.value.copy(camera.projectionMatrixInverse);
    a.camWorld.value.copy(camera.matrixWorld);
    a.camPos.value.copy(camera.position);
    post.render();
    canvas.dataset.artReady = "true";
  }

  // The street and the study come first; the bar arrives while you read your post.
  const wanted = [];
  let done = 0;
  const step = (p) => {
    wanted.push(p);
    return p.then((v) => (onProgress(++done / 13), v));
  };
  const cast = (name) => step(loadActor(name)).then((a) => (actors[name] = a));
  const ready = Promise.all([cast("standing"), cast("desk")]).then(() => Promise.all([step(buildStreet()), step(buildStudy()), step(buildAlley())]));
  const barReady = ready.then(() => Promise.all(["stranger", "writer", "barkeep"].map(cast))).then(() => step(buildBar()));
  barReady.then(() => {
    resize();
    // Compile behind the curtain so the first cut to the bar does not stall.
    renderer.compile(rooms.bar.scene, camera);
    for (const id of ["fire", "lock", "river"]) loadVision(id).then((ts) => ts.forEach((x) => renderer.initTexture(x)));
  });
  ready.then(() => {
    resize();
    setShot(shotName, { cut: true });
  }, () => {});
  barReady.catch((error) => console.error(error));
  resize();
  requestAnimationFrame(frame);

  return {
    ready, barReady,
    get shotName() {
      return shotName;
    },
    setInset(px) {
      inset = px;
      resize();
    },
    shot: setShot,
    fadeIn(rate = 0.8) {
      mood.fadeRate = rate;
      mood.fadeTarget = 0;
    },
    // A cut through black, for changes of place. A slow cut lingers in the dark first.
    cut(name, then, { slow = false, hold = 0 } = {}) {
      mood.fadeRate = slow ? 1.8 : 3.4;
      mood.fadeTarget = 1;
      pending = {};
      const mine = pending;
      const wait = new Promise((r) => setTimeout(r, reduced ? 0 : slow ? 1900 : 800));
      Promise.all([wait, SHOTS[name].room === "bar" ? barReady : ready]).then(() => {
        if (mine !== pending) return;
        mood.fade = 1;
        setShot(name, { cut: true });
        then?.();
        setTimeout(() => {
          shotAt = performance.now();
          mood.fadeRate = slow ? 1.1 : 3;
          mood.fadeTarget = 0;
        }, reduced ? 0 : hold);
      });
    },
    // Bellwether. contradicted: the same place, as the diary has it.
    async vision(id, contradicted = false) {
      const [ta, tb, tz] = await loadVision(id);
      const f = post.film;
      if (mood.visionTarget === 0) {
        f.tVision.value = ta;
        f.tVisionB.value = tb;
        f.tVisionDepth.value = tz;
        mood.visionAt = performance.now();
        mood.visionB = 0;
      }
      mood.visionTarget = 1;
      mood.visionBTarget = contradicted ? 1.4 : 0;
      if (reduced) {
        mood.vision = 1;
        mood.visionB = mood.visionBTarget;
      }
    },
    visionTurn() {
      mood.visionBTarget = 1.4;
      if (reduced) mood.visionB = 1.4;
    },
    visionEnd() {
      mood.visionTarget = 0;
      shotAt = performance.now();
      if (reduced) mood.vision = 0;
    },
    unease(n) {
      mood.unease = n;
    },
    // You stop at the bar first. The back table is empty.
    atCounter() {
      mood.phase = "counter";
      mood.strangerGone = true;
      actors.standing.group.position.set(1.95, 0, -2.15);
      actors.standing.group.rotation.y = Math.PI - 0.55;
    },
    strangerArrives() {
      mood.phase = "none";
      mood.presence = 0;
      mood.strangerGone = false;
      actors.standing.group.visible = false;
    },
    lean(on) {
      mood.leanTarget = on ? 1 : 0;
    },
    parcel(open) {
      type.openParcel(open);
    },
    typeKey(ch) {
      type.key(ch);
    },
    carriageReturn() {
      type.home();
    },
    writerAtDesk(on) {
      actors.desk.group.visible = on;
    },
    cue(kind) {
      if (kind === "glitch") mood.glitch = 1;
      if (kind === "heartbeat") {
        mood.beat = 1;
        setTimeout(() => (mood.beat = 1), 240);
      }
      if (kind === "vanish") {
        mood.glitch = 1;
        mood.vanishUntil = performance.now() + 2600;
      }
    },
    // You come back down with the page, and nobody is at the back table.
    reveal() {
      mood.phase = "reveal";
      mood.swingAt = performance.now();
      mood.strangerGone = true;
      actors.standing.group.position.set(-0.55, 0, 0.95);
      actors.standing.group.rotation.y = Math.PI * 0.95;
      setShot("empty", { cut: true });
    },
    walkOut() {
      mood.phase = "exit";
      actors.standing.group.position.set(5.25, 0, 2.75);
      actors.standing.group.rotation.y = 1.05;
      setShot("exit", { cut: true });
    },
    startFire() {
      mood.fireAt = performance.now();
      mood.boltAt = 0;
    },
    liftBolt() {
      mood.boltAt = performance.now();
    },
    signOff() {
      mood.signOff = true;
    },
    resetNight() {
      mood.phase = "none";
      mood.strangerGone = mood.signOff = false;
      mood.swingAt = mood.boltAt = 0;
    },
    // For the art tools: the scene graph, and numbers on the last frame.
    rooms, actors, camera, THREE,
    stats: () => ({ ...renderer.info.render, w: renderer.domElement.width, h: renderer.domElement.height }),
  };
}
