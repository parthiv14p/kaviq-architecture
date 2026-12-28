import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MaterialPalette } from "./pbr";

export const LAKE_Y = -1.45;

export type EnvironmentResult = {
  root: THREE.Group;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  ambientFill: THREE.DirectionalLight;
  updateLighting: (hour: number, weather: "clear" | "mist" | "rain", scene: THREE.Scene, renderer: THREE.WebGLRenderer) => void;
  updateWind: (timeSec: number) => void;
  dispose: () => void;
};

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function vnoise(x: number, z: number, seed = 0): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fz = z - zi;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const hash = (ix: number, iz: number) => {
    const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  };
  const a = hash(xi, zi);
  const b = hash(xi + 1, zi);
  const c = hash(xi, zi + 1);
  const d = hash(xi + 1, zi + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number, scale: number, octaves = 4, seed = 0): number {
  let sum = 0;
  for (let k = 0; k < octaves; k++) {
    sum += vnoise((x / scale) * Math.pow(2, k), (z / scale) * Math.pow(2, k), seed + k) * Math.pow(0.5, k);
  }
  return sum;
}

export function shoreZ(x: number): number {
  return 14.6 + 1.6 * Math.sin(x * 0.13 + 1.0) + 0.9 * Math.sin(x * 0.31 + 0.4) - Math.max(0, -27 - x) * 0.62 - Math.max(0, x - 26) * -0.25;
}

export function groundY(x: number, z: number): number {
  const s = z - shoreZ(x);
  let h = -0.28 + fbm(x, z, 9.0, 4, 3) * 0.34;
  const back = Math.max(0, -z - 24) * 0.11 * (1 + 0.5 * Math.sin(x * 0.02 + 0.7));
  const ridgeBlend = Math.min(1, Math.max(0, (-z - 24) / 40));
  h += back + fbm(x, z, 60, 3, 9) * ridgeBlend * 7 + Math.max(0, x - 30) * 0.05;
  if (s > -3.5) {
    h += -(s + 3.5) * 0.27 * (1 + 0.4 * fbm(x, z, 3.0, 3, 5));
  }
  const padX = Math.min(1, Math.max(0, (x + 28) / 3)) * Math.min(1, Math.max(0, (24.5 - x) / 3));
  const padZ = Math.min(1, Math.max(0, (z + 31) / 3)) * Math.min(1, Math.max(0, (14.2 - z) / 1.2));
  const pad = padX * padZ;
  const stepsCarve = Math.min(1, Math.max(0, (8.2 - Math.abs(x)) / 1.2)) * Math.min(1, Math.max(0, (z - 12.2) / 0.8));
  return h * (1 - pad) + -0.33 * pad - stepsCarve * 1.5;
}

/** Builds faceted displaced granite boulder geometry with mossy top and wet shoreline base vertex colors. */
function makeRockGeometry(seed: number): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, 2).toNonIndexed();
  const rng = mulberry(seed);
  const planes: [THREE.Vector3, number][] = Array.from({ length: 8 }, () => [
    new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(),
    0.55 + rng() * 0.3,
  ]);
  const pos = base.getAttribute("position");
  const v = new THREE.Vector3();
  const colors = new Float32Array(pos.count * 3);
  const cDry = new THREE.Color("#b0aaa0");
  const cWet = new THREE.Color("#635f57");
  const cMoss = new THREE.Color("#6e7845");
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    for (const [n, d] of planes) {
      const q = v.dot(n) - d;
      if (q > 0) v.addScaledVector(n, -q * 0.9);
    }
    const nNoise = fbm(v.x * 2.1 + seed, v.z * 2.1, 1.4, 3, seed) * 0.14;
    v.multiplyScalar(1 + nNoise);
    v.y *= 0.62;
    pos.setXYZ(i, v.x, v.y, v.z);

    const isTop = v.y > 0.25 && nNoise > 0.01;
    tmp.copy(v.y < -0.18 ? cWet : isTop ? cMoss : cDry);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  base.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  base.computeVertexNormals();
  return base;
}

/** Builds a feathered 3D crossed-card spruce/pine crown geometry mapped with needle sprigs. */
function makePineCrownGeometry(): THREE.BufferGeometry {
  const planes: THREE.BufferGeometry[] = [];
  const tiers = [
    { y: 0.38, w: 0.56, h: 0.36, tilt: 0.16 },
    { y: 0.54, w: 0.48, h: 0.34, tilt: 0.15 },
    { y: 0.68, w: 0.38, h: 0.30, tilt: 0.14 },
    { y: 0.82, w: 0.28, h: 0.25, tilt: 0.12 },
    { y: 0.93, w: 0.18, h: 0.20, tilt: 0.08 },
  ];
  for (const t of tiers) {
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI + t.y * 2.1;
      const card = new THREE.PlaneGeometry(t.w, t.h);
      card.rotateX(t.tilt);
      card.rotateY(ang);
      card.translate(0, t.y, 0);
      planes.push(card.toNonIndexed());
    }
  }
  const merged = mergeGeometries(planes, false)!;
  planes.forEach((p) => p.dispose());
  return merged;
}

/**
 * Constructs shoreline terrain, distant lake ridge mountains, instanced granite boulders,
 * instanced conifers, Courtyard birch tree, dynamic atmospheric sky dome & PMREM lighting.
 */
export function buildEnvironment(mats: MaterialPalette, renderer: THREE.WebGLRenderer): EnvironmentResult {
  const root = new THREE.Group();
  root.name = "KaviQEnvironment";

  // -------------------------------------------------------------------------
  // 1. PROCEDURAL SHORELINE & FOREST FLOOR TERRAIN
  // -------------------------------------------------------------------------
  const segX = 110;
  const segZ = 95;
  const terrGeo = new THREE.PlaneGeometry(180, 120, segX, segZ);
  terrGeo.rotateX(-Math.PI / 2);
  terrGeo.translate(0, 0, -28); // Spans X [-90..90], Z [-88..32]
  const tPos = terrGeo.getAttribute("position");
  const tCol = new Float32Array(tPos.count * 3);
  const cMoss = new THREE.Color("#333622");
  const cNeedle = new THREE.Color("#524f31");
  const cShore = new THREE.Color("#4a473f");
  const tmpC = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = groundY(x, z);
    tPos.setY(i, y);
    const n = fbm(x, z, 8, 3, 19);
    const nearWater = y < LAKE_Y + 0.9 ? 1 - Math.max(0, Math.min(1, (y - LAKE_Y) / 0.9)) : 0;
    tmpC.copy(cMoss).lerp(cNeedle, Math.min(1, Math.max(0, n * 0.7 + 0.35)));
    tmpC.lerp(cShore, nearWater * 0.85);
    tCol[i * 3] = tmpC.r;
    tCol[i * 3 + 1] = tmpC.g;
    tCol[i * 3 + 2] = tmpC.b;
  }
  terrGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
  terrGeo.computeVertexNormals();
  const terrMesh = new THREE.Mesh(terrGeo, mats.terrain);
  terrMesh.receiveShadow = true;
  root.add(terrMesh);

  // Distant Far-Shore Mountain Ridge across the South Lake (matching far hills in rise-00 / walk1 / walk3)
  const ridgeGeo = new THREE.PlaneGeometry(1400, 120, 140, 6);
  ridgeGeo.rotateX(-Math.PI / 2);
  ridgeGeo.translate(0, LAKE_Y - 1.5, 420);
  const rPos = ridgeGeo.getAttribute("position");
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const z = rPos.getZ(i);
    const depth = (z - 360) / 120;
    const hill = Math.pow(Math.max(0, depth), 0.75) * (24 + 16 * Math.sin(x * 0.006 + 1) + 9 * Math.sin(x * 0.017) + 4 * Math.sin(x * 0.06));
    rPos.setY(i, LAKE_Y - 1.2 + hill);
  }
  ridgeGeo.computeVertexNormals();
  const ridgeMat = new THREE.MeshStandardMaterial({ color: "#3d4642", roughness: 0.95 });
  const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
  root.add(ridgeMesh);

  // -------------------------------------------------------------------------
  // 2. INSTANCED GRANITE BOULDERS ALONG THE WATERLINE (InstancedMesh)
  // -------------------------------------------------------------------------
  const rng = mulberry(42);
  const rockGeo = makeRockGeometry(7);
  const rockSpecs: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }[] = [];

  for (let q = 0; q < 260; q++) {
    const x = -50 + rng() * 94;
    const s0 = -2.4 + rng() * 5.6;
    const sizes = [0.28, 0.38, 0.52, 0.75, 1.05, 1.45, 1.95];
    const s = sizes[Math.floor(rng() * sizes.length)];
    const z = shoreZ(x) + s0;
    if (Math.abs(x) < 7.2 + s * 1.4 && z > 8 && z < 26) continue;
    if (x > -26 && x < 17 && z - s < 13.45) continue;
    const y = groundY(x, z) + s * 0.22;
    rockSpecs.push({ x, y, z, sx: s * (0.85 + rng() * 0.65), sy: s * (0.7 + rng() * 0.45), sz: s * (0.75 + rng() * 0.45), ry: rng() * Math.PI * 2 });
  }
  // Foreground lakeside rocks flanking central stairs (matching rise-00.webp bottom-left!)
  for (let q = 0; q < 75; q++) {
    const x = -28 + rng() * 46;
    const s = [0.3, 0.45, 0.65, 0.9, 1.25][Math.floor(rng() * 5)];
    if (Math.abs(x) < 6.8 + s * 1.25) continue;
    const z = 13.35 + s * 0.85 + rng() * 1.1;
    const y = groundY(x, z) + s * 0.28;
    rockSpecs.push({ x, y, z, sx: s * (0.9 + rng() * 0.5), sy: s * 0.85, sz: s * (0.8 + rng() * 0.3), ry: rng() * Math.PI * 2 });
  }

  const rockInst = new THREE.InstancedMesh(rockGeo, mats.rock, rockSpecs.length);
  const dummy = new THREE.Object3D();
  rockSpecs.forEach((rk, i) => {
    dummy.position.set(rk.x, rk.y, rk.z);
    dummy.scale.set(rk.sx, rk.sy, rk.sz);
    dummy.rotation.set(0, rk.ry, 0);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  });
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  root.add(rockInst);

  // -------------------------------------------------------------------------
  // 3. INSTANCED NORDIC PINE FOREST (Trunks + Foliage Crowns with Wind Sway)
  // -------------------------------------------------------------------------
  const pineSpecs: { x: number; y: number; z: number; h: number; ry: number }[] = [];
  // Iconic Sentinel Pines from vs.py framing the house & bedroom panoramic window
  const nearPines: [number, number, number, number][] = [
    [-31.5, 5.5, 17.5, 0.4],
    [-35.5, 0.5, 14.5, 2.0],
    [-29.2, -6.5, 20.0, 3.3],
    [-38.0, -9.0, 19.0, 5.0],
    [-28.6, 2.6, 8.2, 1.0],
    [25.5, 6.0, 18.5, 1.2],
    [29.5, 1.5, 15.5, 0.2],
    [27.4, -8.0, 21.0, 2.7],
    [23.9, 8.6, 7.2, 4.0],
    [33.5, 8.8, 16.5, 3.0],
    [38.0, -2.0, 20.0, 0.9],
    [-22.0, -23.0, 21.0, 0.5],
    [-15.5, -26.0, 18.5, 1.9],
    [-9.0, -22.5, 16.0, 4.0],
    [7.8, -23.0, 19.5, 2.2],
    [13.5, -20.0, 22.0, 5.1],
    [20.0, -17.5, 17.5, 0.3],
    [15.2, -15.4, 15.0, 1.4], // framed cleanly outside Master Bedroom north strip window without clipping
    [19.2, -15.6, 15.8, 2.7], // framed cleanly outside Master Bedroom north strip window
    [25.6, -6.2, 16.0, 1.9], // lush conifers outside Master Bedroom east panoramic glass
    [26.2, -2.0, 14.5, 0.6],
    [28.5, -10.0, 18.0, 3.1],
    [24.8, -12.8, 17.0, 0.9],
    [2.0, -31.0, 22.0, 3.0],
    [-28.0, -19.0, 23.0, 2.6],
  ];
  for (const [x, z, h, ry] of nearPines) {
    pineSpecs.push({ x, y: groundY(x, z) - 0.15, z, h, ry });
  }
  // Background Nordic forest clusters behind & beside the lakefront clearing
  for (let q = 0; q < 260; q++) {
    const z = -22 - rng() * 68;
    const x = (rng() * 2 - 1) * (54 + Math.abs(z) * 0.65);
    if (z > -20 && x > -28 && x < 24) continue;
    if (Math.abs(x) < 2.2 && z > -31 && z < -15) continue;
    pineSpecs.push({ x, y: groundY(x, z) - 0.2, z, h: 12 + rng() * 11, ry: rng() * Math.PI * 2 });
  }
  for (let q = 0; q < 45; q++) {
    const side = q % 2 === 0 ? -1 : 1;
    const x = side * (36 + rng() * 44);
    const z = -26 + rng() * 34;
    if (z > shoreZ(x) - 3) continue;
    pineSpecs.push({ x, y: groundY(x, z) - 0.2, z, h: 11 + rng() * 10, ry: rng() * Math.PI * 2 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.012, 0.025, 0.92, 7);
  trunkGeo.translate(0, 0.46, 0);
  const crownGeo = makePineCrownGeometry();

  // Gentle wind sway shader hook on pines
  const windUniform = { uTime: { value: 0 } };
  mats.pineLeaf.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniform.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float hFactor = max(0.0, transformed.y - 0.2);
       transformed.x += sin(uTime * 1.15 + position.z * 2.0 + float(gl_InstanceID) * 1.7) * 0.018 * hFactor;
       transformed.z += cos(uTime * 0.95 + float(gl_InstanceID) * 2.3) * 0.014 * hFactor;`
    );
  };

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.bark, pineSpecs.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, mats.pineLeaf, pineSpecs.length);
  pineSpecs.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(p.h, p.h, p.h);
    dummy.rotation.set(0, p.ry, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;
  root.add(trunkInst, crownInst);

  // -------------------------------------------------------------------------
  // 4. SCULPTED COURTYARD BIRCH / ASPEN TREE AT (-7.6, -7.4) (walk3-06.webp!)
  // -------------------------------------------------------------------------
  const birchGroup = new THREE.Group();
  birchGroup.position.set(-7.6, -0.05, -7.4);
  const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 4.8, 10), mats.birchBark);
  mainStem.position.set(0, 2.4, 0);
  mainStem.rotation.z = 0.03;
  mainStem.castShadow = true;
  birchGroup.add(mainStem);
  const topStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.045, 3.1, 8), mats.birchBark);
  topStem.position.set(-0.08, 6.2, 0.05);
  topStem.rotation.z = -0.04;
  birchGroup.add(topStem);

  const limbAngles: [number, number, number, number, number][] = [
    [2.6, 0.45, 0.3, 1.5, 0.026],
    [3.3, -0.5, -0.4, 1.7, 0.024],
    [4.1, 0.35, -0.5, 1.6, 0.022],
    [4.9, -0.4, 0.45, 1.4, 0.018],
    [5.8, 0.3, 0.2, 1.1, 0.014],
  ];
  for (const [ly, rz, rx, len, r] of limbAngles) {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r, len, 7), mats.birchBark);
    limb.position.set(0, ly, 0);
    limb.rotation.set(rx, 0, rz);
    limb.translateY(len * 0.45);
    limb.castShadow = true;
    birchGroup.add(limb);
  }
  const leafClusterGeo = mergeGeometries(
    [
      new THREE.PlaneGeometry(0.95, 0.95).toNonIndexed(),
      new THREE.PlaneGeometry(0.95, 0.95).rotateY(Math.PI / 2).toNonIndexed(),
    ],
    false
  )!;
  const bLeafRng = mulberry(91);
  const leafCount = 72;
  const birchLeaves = new THREE.InstancedMesh(leafClusterGeo, mats.birchLeaf, leafCount);
  for (let i = 0; i < leafCount; i++) {
    const t = i / leafCount;
    const h = 2.5 + t * 5.1;
    const spread = (1 - Math.abs(t - 0.55) * 1.1) * 1.5;
    const ang = bLeafRng() * Math.PI * 2;
    const rad = Math.sqrt(bLeafRng()) * spread;
    dummy.position.set(Math.cos(ang) * rad, h, Math.sin(ang) * rad);
    const sc = 0.72 + bLeafRng() * 0.58;
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set((bLeafRng() - 0.5) * 0.5, bLeafRng() * Math.PI * 2, (bLeafRng() - 0.5) * 0.5);
    dummy.updateMatrix();
    birchLeaves.setMatrixAt(i, dummy.matrix);
  }
  birchLeaves.instanceMatrix.needsUpdate = true;
  birchLeaves.castShadow = true;
  birchLeaves.receiveShadow = true;
  birchGroup.add(birchLeaves);
  root.add(birchGroup);

  // -------------------------------------------------------------------------
  // 5. PROCEDURAL SKY DOME, SUN DIRECTIONAL SHADOWS & PMREM ENVIRONMENT
  // -------------------------------------------------------------------------
  const skyUniforms = {
    uHorizon: { value: new THREE.Color("#cdb8a5") },
    uZenith: { value: new THREE.Color("#5c6c7d") },
    uCloudTint: { value: new THREE.Color("#e8dcd0") },
    uSunDir: { value: new THREE.Vector3(-0.4, 0.25, -0.8).normalize() },
    uMist: { value: 0.45 },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uHorizon, uZenith, uCloudTint, uSunDir;
      uniform float uMist;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p) { return 0.5*noise(p) + 0.25*noise(p*2.04+4.1) + 0.125*noise(p*4.13+9.2); }
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.55));
        float up = max(0.08, h + 0.14);
        vec2 uv = vDir.xz / up * 0.9;
        float cl = smoothstep(0.36, 0.78, fbm(uv));
        sky = mix(sky, uCloudTint, cl * (0.48 + uMist * 0.32) * smoothstep(0.0, 0.35, h));
        float sunGlow = pow(max(0.0, dot(normalize(vDir), normalize(uSunDir))), 24.0);
        sky += uCloudTint * sunGlow * 0.25;
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(720, 32, 20), skyMat);
  root.add(skyDome);

  // PMREM Scene for accurate metallic zinc & physical glass environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const envSphere = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat);
  envScene.add(envSphere);
  let currentEnvRT: THREE.WebGLRenderTarget | null = null;

  // Main Sun/Moon Shadow-Casting Directional Light
  const sunLight = new THREE.DirectionalLight("#ffe8d0", 2.2);
  sunLight.position.set(-28, 22, 32);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 140;
  const d = 34;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  root.add(sunLight);

  const hemiLight = new THREE.HemisphereLight("#9fb0c2", "#3e4033", 1.15);
  root.add(hemiLight);

  const ambientFill = new THREE.DirectionalLight("#8ba4c0", 0.42);
  ambientFill.position.set(22, 16, -26);
  root.add(ambientFill);

  let lastEnvKey = "";
  const updateLighting = (hour: number, weather: "clear" | "mist" | "rain", scene: THREE.Scene, r: THREE.WebGLRenderer) => {
    const key = `${hour.toFixed(2)}_${weather}`;
    if (key === lastEnvKey) return;
    lastEnvKey = key;

    // 0: Morning (sunrise), 1: Midday (overcast bright Nordic daylight), 2: Dusk (iconic hero twilight!), 3: Night (moonlight)
    const fogColor = new THREE.Color();
    const isMist = weather === "mist";
    const isRain = weather === "rain";

    if (hour < 0.7) {
      // Morning warm misty dawn
      const t = hour / 0.7;
      skyUniforms.uHorizon.value.set("#cbb8aa").lerp(new THREE.Color("#cfd5da"), t);
      skyUniforms.uZenith.value.set("#778390").lerp(new THREE.Color("#8897a6"), t);
      skyUniforms.uCloudTint.value.set("#f2dec8");
      fogColor.set("#b9bec4");
      sunLight.position.set(-48, 11 + t * 18, 14);
      sunLight.color.set("#ffc790");
      sunLight.intensity = 2.6;
      hemiLight.intensity = 1.05;
      r.toneMappingExposure = 1.08;
    } else if (hour < 1.65) {
      // Nordic Soft Midday (matching day-01.webp!)
      skyUniforms.uHorizon.value.set("#cfd6dc");
      skyUniforms.uZenith.value.set("#8f9ca8");
      skyUniforms.uCloudTint.value.set("#eef2f5");
      fogColor.set("#bac3cc");
      sunLight.position.set(-28, 36, 26);
      sunLight.color.set("#fff2e2");
      sunLight.intensity = 3.1;
      hemiLight.intensity = 1.35;
      r.toneMappingExposure = 1.02;
    } else if (hour < 2.55) {
      // Signature Nordic Twilight / Dusk (matching rise-00.webp!)
      skyUniforms.uHorizon.value.set("#b5aba1");
      skyUniforms.uZenith.value.set("#5c6874");
      skyUniforms.uCloudTint.value.set("#c7beb7");
      fogColor.set("#949ca3");
      sunLight.position.set(-34, 18, 28);
      sunLight.color.set("#dfd5cb");
      sunLight.intensity = 1.55;
      hemiLight.color.set("#8d9ba8");
      hemiLight.groundColor.set("#36382c");
      hemiLight.intensity = 0.92;
      r.toneMappingExposure = 1.05;
    } else {
      // Moonlit Blue Night (matching day-02.webp!)
      skyUniforms.uHorizon.value.set("#28374a");
      skyUniforms.uZenith.value.set("#0e1724");
      skyUniforms.uCloudTint.value.set("#445a75");
      fogColor.set("#1a2433");
      sunLight.position.set(24, 28, 22);
      sunLight.color.set("#8eb4e6");
      sunLight.intensity = 0.85;
      hemiLight.color.set("#496387");
      hemiLight.groundColor.set("#181e24");
      hemiLight.intensity = 0.45;
      r.toneMappingExposure = 1.08;
    }

    if (isMist) {
      fogColor.lerp(new THREE.Color("#b4bcc2"), 0.35);
      skyUniforms.uMist.value = 0.92;
      sunLight.intensity *= 0.85;
    } else if (isRain) {
      fogColor.lerp(new THREE.Color("#69747e"), 0.42);
      skyUniforms.uHorizon.value.lerp(new THREE.Color("#68727b"), 0.45);
      skyUniforms.uZenith.value.lerp(new THREE.Color("#3c444d"), 0.45);
      skyUniforms.uMist.value = 0.88;
      sunLight.intensity *= 0.65;
    } else {
      skyUniforms.uMist.value = 0.45;
    }

    skyUniforms.uSunDir.value.copy(sunLight.position).normalize();
    const fogDensity = isMist ? 0.009 : isRain ? 0.008 : hour > 2.5 ? 0.0075 : 0.0046;
    scene.fog = new THREE.FogExp2(fogColor.getHex(), fogDensity);
    scene.background = fogColor;

    // Refresh PMREM cubemap for physically accurate PBR reflections on zinc & glass
    const nextEnv = pmrem.fromScene(envScene, 0.04);
    scene.environment = nextEnv.texture;
    scene.environmentIntensity = hour > 2.5 ? 0.48 : 0.85;
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = nextEnv;
  };

  return {
    root,
    sunLight,
    hemiLight,
    ambientFill,
    updateLighting,
    updateWind: (timeSec: number) => {
      windUniform.uTime.value = timeSec;
    },
    dispose: () => {
      if (currentEnvRT) currentEnvRT.dispose();
      pmrem.dispose();
      terrGeo.dispose();
      ridgeGeo.dispose();
      ridgeMat.dispose();
      rockGeo.dispose();
      trunkGeo.dispose();
      crownGeo.dispose();
      leafClusterGeo.dispose();
      skyDome.geometry.dispose();
      skyMat.dispose();
    },
  };
}
