// Rooms lit in Blender. Each light switch has its own lightmap, so the game can dim, flicker or kill it.
import * as THREE from "three";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./vendor/meshopt_decoder.module.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const textures = new THREE.TextureLoader();
const base = "./assets/world/";
let scales = null;

export const loadModel = (name) => loader.loadAsync(`${base}${name}.glb`).then((g) => g.scene);
export async function loadPicture(name) {
  const t = await textures.loadAsync(`${base}${name}.webp`);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}
async function loadLightmap(key) {
  scales ??= fetch(`${base}lightmaps.json`).then((r) => r.json());
  const [t, s] = await Promise.all([textures.loadAsync(`${base}${key}.webp`), scales]);
  t.flipY = false;
  t.channel = 1;
  t.generateMipmaps = true;
  return { texture: t, scale: s[key] };
}

const begin = THREE.ShaderChunk.lights_fragment_begin;
const SPOTS = /#if\s*\(\s*NUM_SPOT_LIGHTS\s*>\s*0\s*\)\s*&&\s*defined\(\s*RE_Direct\s*\)/;
if (!SPOTS.test(begin)) throw new Error("three's light chunk changed shape");

// The bake already holds the soft light. At run time these surfaces only take the table lamp and highlights.
function patch(material, room, mirror) {
  material.lightMap = room.maps[0].texture;
  material.envMapIntensity = 1;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lmB = { value: room.maps[1]?.texture ?? null };
    shader.uniforms.lmC = { value: room.maps[2]?.texture ?? null };
    shader.uniforms.lmD = { value: room.maps[3]?.texture ?? null };
    shader.uniforms.lmW = room.weights;
    shader.uniforms.reflectOn = room.reflectOn;
    if (mirror) {
      shader.uniforms.tMirror = room.mirror.texture;
      shader.uniforms.mirrorRes = room.mirror.res;
      shader.uniforms.wetTime = room.time;
    }
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D lmB, lmC, lmD; uniform vec4 lmW; uniform float reflectOn;
        ${mirror ? `uniform sampler2D tMirror; uniform vec2 mirrorRes; uniform float wetTime; varying vec3 vWet;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }
        vec2 ripple(vec2 p){ vec2 o = vec2(0.0); for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 3.1 : 4.7) + float(k) * 7.3; vec2 c = floor(q); float r = wh(c); float t = fract(wetTime * (0.7 + r * 0.6) + r * 9.0);
          vec2 d = fract(q) - 0.5 - (vec2(wh(c + 1.7), wh(c + 4.1)) - 0.5) * 0.5; float l = length(d); o += d / max(l, 0.01) * sin((l - t * 0.5) * 60.0) * smoothstep(0.06, 0.0, abs(l - t * 0.5)) * (1.0 - t); } return o; }` : ""}
        vec3 lmDecode(sampler2D t, vec2 uv){ return pow(texture2D(t, uv).rgb, vec3(2.2)); }`)
      .replace("#include <lights_fragment_begin>", begin.replace(SPOTS, (m) => `reflectedLight.directDiffuse = vec3(0.0);\n${m}`))
      .replace("#include <lights_fragment_maps>", `
        irradiance += PI * (lmDecode(lightMap, vLightMapUv) * lmW.x + lmDecode(lmB, vLightMapUv) * lmW.y + lmDecode(lmC, vLightMapUv) * lmW.z + lmDecode(lmD, vLightMapUv) * lmW.w);
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * reflectOn${mirror ? " * 0.35" : ""};
        #endif`);
    if (mirror) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWet;").replace("#include <project_vertex>", "#include <project_vertex>\nvWet = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
        { vec2 sp = gl_FragCoord.xy / mirrorRes; sp.y = 1.0 - sp.y;
          float puddle = ${mirror.puddles ? "smoothstep(0.50, 0.66, wn(vWet.xz * 0.55) * 0.7 + wn(vWet.xz * 1.9) * 0.3 + (0.5 - roughnessFactor) * 0.25)" : "0.0"};
          vec3 nn = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), puddle * 0.92));
          vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          vec2 bend = (nn - upV).xy * ${(mirror.bend ?? 0.1).toFixed(3)};
          ${mirror.rain ? "bend += ripple(vWet.xz) * 0.006 * (0.3 + puddle);" : ""}
          float rough = mix(roughnessFactor, 0.04, puddle);
          float fr = 0.03 + 0.97 * pow(1.0 - saturate(dot(nn, normalize(vViewPosition))), 5.0);
          vec3 m = textureLod(tMirror, sp + bend, rough * ${(mirror.blur ?? 5).toFixed(1)}).rgb;
          outgoingLight = mix(outgoingLight, outgoingLight * 0.45, puddle);
          outgoingLight += min(m, vec3(9.0)) * mix(fr, 1.0, 0.05) * pow(1.0 - rough, 1.4) * ${(mirror.gain ?? 1.6).toFixed(2)};
        }
        #include <opaque_fragment>`);
    }
  };
  material.customProgramCacheKey = () => `baked-${JSON.stringify(mirror ?? 0)}`;
}

// groups: the switches, in lightmap order (at most four).
export async function loadRoom(name, groups, { mirrors = {} } = {}) {
  const [model, ...maps] = await Promise.all([loadModel(name), ...groups.map((g) => loadLightmap(`${name}_${g}`))]);
  const room = {
    model, maps, weights: { value: new THREE.Vector4() }, reflectOn: { value: 1 }, time: { value: 0 },
    mirror: { texture: { value: null }, res: { value: new THREE.Vector2(1, 1) } },
    set(levels) {
      groups.forEach((g, i) => room.weights.value.setComponent(i, (levels[g] ?? 0) * maps[i].scale));
    },
    materials: {},
  };
  const seen = new Set();
  model.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    if (!m.geometry.attributes.uv1 || seen.has(m.material)) return;
    seen.add(m.material);
    room.materials[m.material.name] = m.material;
    patch(m.material, room, mirrors[m.material.name]);
  });
  return room;
}

// Planar reflection. "y": wet stone and waxed boards, the room from under the floor. "z": a looking glass on a wall.
export function makeMirror(renderer, axis = "y", at = 0) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const cam = new THREE.PerspectiveCamera(), dir = new THREE.Vector3();
  const normal = new THREE.Vector3(0, 0, 0);
  normal[axis] = 1;
  const planes = [new THREE.Plane(normal, -at - 0.02)];
  return {
    texture: rt.texture,
    setSize: (w, h) => rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)),
    // The camera goes through the glass; whoever samples the texture flips it back (y for floors, x for walls).
    render(scene, camera, hide = []) {
      camera.getWorldDirection(dir);
      cam.position.copy(camera.position);
      cam.position[axis] = 2 * at - cam.position[axis];
      dir[axis] *= -1;
      cam.lookAt(dir.add(cam.position));
      cam.projectionMatrix.copy(camera.projectionMatrix);
      cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => (o.visible = false));
      renderer.clippingPlanes = planes;
      const auto = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.render(scene, cam);
      renderer.shadowMap.autoUpdate = auto;
      renderer.clippingPlanes = [];
      hide.forEach((o, i) => (o.visible = was[i]));
    },
  };
}
