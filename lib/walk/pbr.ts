import * as THREE from "three";

export type MaterialPalette = {
  zinc: THREE.MeshStandardMaterial;
  cedar: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  oakh: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  pale: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  gravel: THREE.MeshStandardMaterial;
  greywood: THREE.MeshStandardMaterial;
  linen: THREE.MeshStandardMaterial;
  wool: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  rug: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  sheer: THREE.MeshPhysicalMaterial;
  flame: THREE.MeshBasicMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  terrain: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  pineLeaf: THREE.MeshStandardMaterial;
  birchLeaf: THREE.MeshStandardMaterial;
  birchBark: THREE.MeshStandardMaterial;
  dispose: () => void;
};

/** Deterministic seeded PRNG (Mulberry32) so procedural grain & formwork are reproducible. */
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

/** 2D smooth value noise helper for organic surfaces. */
function noise2D(x: number, y: number, perm: Uint8Array): number {
  const xi = Math.floor(x) & 255;
  const yi = Math.floor(y) & 255;
  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const h = (ix: number, iy: number) => perm[(perm[ix & 255] + (iy & 255)) & 255] / 255;
  const a = h(xi, yi);
  const b = h(xi + 1, yi);
  const c = h(xi, yi + 1);
  const d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm2D(x: number, y: number, perm: Uint8Array, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let o = 0; o < octaves; o++) {
    val += amp * noise2D(x * freq, y * freq, perm);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

function makePerm(seed: number): Uint8Array {
  const rng = mulberry(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  return p;
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext("2d")!];
}

/** Converts a scalar heightfield into a tangent-space normal map CanvasTexture. */
function heightToNormalTexture(
  height: Float32Array,
  size: number,
  strength: number,
  anisotropy: number,
  repeat: [number, number]
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(size);
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const idx = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = height[idx(x - 1, y)];
      const hR = height[idx(x + 1, y)];
      const hD = height[idx(x, y - 1)];
      const hU = height[idx(x, y + 1)];
      let nx = (hL - hR) * strength;
      let ny = (hD - hU) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const o = (y * size + x) * 4;
      data[o] = Math.round((nx * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  return tex;
}

function finalizeColorTex(canvas: HTMLCanvasElement, anisotropy: number, repeat: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  return tex;
}

function finalizeLinearTex(canvas: HTMLCanvasElement, anisotropy: number, repeat: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  return tex;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Generates paired albedo, normal, and roughness maps matching the 5 physical architecture
 * materials from mat-*.webp and the studio 4K plates.
 */
export function createMaterialPalette(maxAnisotropy: number, resolution = 512): MaterialPalette {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    materials.push(m);
    return m;
  };

  /** Procedural vertical timber planks (Cedar or Oak) matching mat-cedar / mat-oak / walk0 walls */
  const buildWoodPBR = (opts: {
    seed: number;
    planks: number;
    baseRgb: [number, number, number];
    darkRgb: [number, number, number];
    roughnessBase: number;
    metalness?: number;
    repeat: [number, number];
    horizontal?: boolean;
  }) => {
    const S = resolution;
    const perm = makePerm(opts.seed);
    const rng = mulberry(opts.seed + 91);
    const plankShift = Array.from({ length: opts.planks }, () => (rng() - 0.5) * 0.24);
    const plankFreq = Array.from({ length: opts.planks }, () => 18 + rng() * 14);
    const [colC, colX] = createCanvas(S);
    const [rghC, rghX] = createCanvas(S);
    const colImg = colX.createImageData(S, S);
    const rghImg = rghX.createImageData(S, S);
    const height = new Float32Array(S * S);

    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const u0 = opts.horizontal ? py / S : px / S;
        const v0 = opts.horizontal ? px / S : py / S;
        const pid = Math.floor(u0 * opts.planks) % opts.planks;
        const localU = u0 * opts.planks - Math.floor(u0 * opts.planks);
        const seam = Math.min(localU, 1 - localU);
        const groove = seam < 0.045 ? (1 - seam / 0.045) : 0;

        const w = fbm2D(u0 * 28 + pid * 4.7, v0 * 4.2, perm, 4);
        const ringPhase = (u0 * plankFreq[pid] + w * 4.2 + pid * 1.9) * Math.PI * 2;
        const ring = 0.5 + 0.5 * Math.sin(ringPhase);
        const fine = fbm2D(u0 * 90, v0 * 14, perm, 2);
        const grain = Math.pow(ring, 1.4) * 0.65 + fine * 0.35;
        const shade = Math.max(0.05, Math.min(1.0, 0.32 + grain * 0.56 + plankShift[pid]));

        const r = opts.darkRgb[0] + (opts.baseRgb[0] - opts.darkRgb[0]) * shade;
        const g = opts.darkRgb[1] + (opts.baseRgb[1] - opts.darkRgb[1]) * shade;
        const b = opts.darkRgb[2] + (opts.baseRgb[2] - opts.darkRgb[2]) * shade;
        const seamDark = 1 - groove * 0.62;

        const o = (py * S + px) * 4;
        colImg.data[o] = clampByte(r * seamDark);
        colImg.data[o + 1] = clampByte(g * seamDark);
        colImg.data[o + 2] = clampByte(b * seamDark);
        colImg.data[o + 3] = 255;

        const rg = clampByte((opts.roughnessBase + (1 - grain) * 0.14 + groove * 0.22) * 255);
        rghImg.data[o] = rg;
        rghImg.data[o + 1] = rg;
        rghImg.data[o + 2] = rg;
        rghImg.data[o + 3] = 255;

        height[py * S + px] = grain * 0.32 - groove * 0.95;
      }
    }
    colX.putImageData(colImg, 0, 0);
    rghX.putImageData(rghImg, 0, 0);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(finalizeColorTex(colC, aniso, opts.repeat)),
        normalMap: trackTex(heightToNormalTexture(height, S, 2.6, aniso, opts.repeat)),
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: trackTex(finalizeLinearTex(rghC, aniso, opts.repeat)),
        roughness: 1.0,
        metalness: opts.metalness ?? 0.02,
      })
    );
  };

  /** Procedural pre-weathered quartz zinc matching mat-zinc.webp */
  const buildZincPBR = () => {
    const S = resolution;
    const perm = makePerm(301);
    const rng = mulberry(309);
    const cols = 6;
    const panShift = Array.from({ length: cols }, () => (rng() - 0.5) * 0.1);
    const [colC, colX] = createCanvas(S);
    const [rghC, rghX] = createCanvas(S);
    const colImg = colX.createImageData(S, S);
    const rghImg = rghX.createImageData(S, S);
    const height = new Float32Array(S * S);

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = x / S;
        const v = y / S;
        const pid = Math.floor(u * cols) % cols;
        const lu = u * cols - Math.floor(u * cols);
        const ribDist = Math.min(lu, 1 - lu);
        const rib = ribDist < 0.036 ? 1 - ribDist / 0.036 : 0;
        const patina = fbm2D(u * 6 + pid * 3, v * 5, perm, 4);
        const brush = fbm2D(u * 140, v * 8, perm, 2);
        const lum = 0.23 + patina * 0.08 + brush * 0.04 + panShift[pid] * 0.3 + rib * 0.06;

        const o = (y * S + x) * 4;
        colImg.data[o] = clampByte(lum * 238);
        colImg.data[o + 1] = clampByte(lum * 244);
        colImg.data[o + 2] = clampByte(lum * 250);
        colImg.data[o + 3] = 255;

        const rg = clampByte((0.40 + patina * 0.16 - rib * 0.08) * 255);
        rghImg.data[o] = rg;
        rghImg.data[o + 1] = rg;
        rghImg.data[o + 2] = rg;
        rghImg.data[o + 3] = 255;

        height[y * S + x] = rib * 1.15 + brush * 0.12 + patina * 0.08;
      }
    }
    colX.putImageData(colImg, 0, 0);
    rghX.putImageData(rghImg, 0, 0);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(finalizeColorTex(colC, aniso, [3, 3])),
        normalMap: trackTex(heightToNormalTexture(height, S, 3.2, aniso, [3, 3])),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: trackTex(finalizeLinearTex(rghC, aniso, [3, 3])),
        roughness: 0.94,
        metalness: 0.62,
      })
    );
  };

  /** Procedural board-marked cast concrete with formwork seams and tie-rod cone holes (mat-concrete.webp) */
  const buildConcretePBR = () => {
    const S = resolution;
    const perm = makePerm(503);
    const rng = mulberry(511);
    const planks = 10;
    const plankShift = Array.from({ length: planks }, () => (rng() - 0.5) * 0.16);
    const [colC, colX] = createCanvas(S);
    const [rghC, rghX] = createCanvas(S);
    const colImg = colX.createImageData(S, S);
    const rghImg = rghX.createImageData(S, S);
    const height = new Float32Array(S * S);

    const ties: [number, number][] = [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
      [0.75, 0.75],
    ];

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = x / S;
        const v = y / S;
        const pid = Math.floor(u * planks) % planks;
        const lu = u * planks - Math.floor(u * planks);
        const vSeam = Math.min(lu, 1 - lu) < 0.025 ? 1 : 0;
        const hSeam = Math.min(Math.abs(v - 0.5), Math.min(v, 1 - v)) < 0.008 ? 1 : 0;

        let tie = 0;
        for (const [tx, ty] of ties) {
          const d = Math.hypot(u - tx, v - ty);
          if (d < 0.015) tie = Math.max(tie, 1 - d / 0.015);
        }

        const blotch = fbm2D(u * 5 + pid * 1.3, v * 5, perm, 4);
        const pores = fbm2D(u * 52, v * 52, perm, 2);
        const shade = (0.72 + plankShift[pid] + (blotch - 0.5) * 0.18 + (pores - 0.5) * 0.08) * (1 - Math.max(vSeam, hSeam) * 0.15 - tie * 0.55);

        const o = (y * S + x) * 4;
        colImg.data[o] = clampByte(shade * 204);
        colImg.data[o + 1] = clampByte(shade * 197);
        colImg.data[o + 2] = clampByte(shade * 186);
        colImg.data[o + 3] = 255;

        const rg = clampByte((0.76 + pores * 0.14 + vSeam * 0.1) * 255);
        rghImg.data[o] = rg;
        rghImg.data[o + 1] = rg;
        rghImg.data[o + 2] = rg;
        rghImg.data[o + 3] = 255;

        height[y * S + x] = pores * 0.25 + blotch * 0.12 - (vSeam + hSeam) * 0.45 - tie * 1.1;
      }
    }
    colX.putImageData(colImg, 0, 0);
    rghX.putImageData(rghImg, 0, 0);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(finalizeColorTex(colC, aniso, [2, 2])),
        normalMap: trackTex(heightToNormalTexture(height, S, 2.2, aniso, [2, 2])),
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: trackTex(finalizeLinearTex(rghC, aniso, [2, 2])),
        roughness: 1.0,
        metalness: 0.02,
      })
    );
  };

  /** Procedural honed limestone slabs matching mat-limestone.webp */
  const buildLimestonePBR = (tint: [number, number, number], tileCount: number, roughnessBase: number, repeat: [number, number]) => {
    const S = resolution;
    const perm = makePerm(701 + Math.round(tint[0] * 100));
    const [colC, colX] = createCanvas(S);
    const [rghC, rghX] = createCanvas(S);
    const colImg = colX.createImageData(S, S);
    const rghImg = rghX.createImageData(S, S);
    const height = new Float32Array(S * S);

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = x / S;
        const v = y / S;
        const colIdx = Math.floor(u * tileCount);
        const rowOffset = colIdx % 2 === 1 ? 0.5 : 0;
        const tu = u * tileCount - colIdx;
        const tv = (v * tileCount + rowOffset) % 1;
        const seam = Math.min(tu, 1 - tu, tv, 1 - tv) < 0.014 ? 1 : 0;

        const cloud = fbm2D(u * 9, v * 9, perm, 4);
        const grain = fbm2D(u * 40, v * 40, perm, 2);
        const shade = (0.84 + (cloud - 0.5) * 0.14 + (grain - 0.5) * 0.06) * (1 - seam * 0.36);

        const o = (y * S + x) * 4;
        colImg.data[o] = clampByte(tint[0] * shade * 255);
        colImg.data[o + 1] = clampByte(tint[1] * shade * 255);
        colImg.data[o + 2] = clampByte(tint[2] * shade * 255);
        colImg.data[o + 3] = 255;

        const rg = clampByte((roughnessBase + grain * 0.12 + seam * 0.25) * 255);
        rghImg.data[o] = rg;
        rghImg.data[o + 1] = rg;
        rghImg.data[o + 2] = rg;
        rghImg.data[o + 3] = 255;

        height[y * S + x] = cloud * 0.25 + grain * 0.12 - seam * 0.85;
      }
    }
    colX.putImageData(colImg, 0, 0);
    rghX.putImageData(rghImg, 0, 0);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(finalizeColorTex(colC, aniso, repeat)),
        normalMap: trackTex(heightToNormalTexture(height, S, 2.0, aniso, repeat)),
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: trackTex(finalizeLinearTex(rghC, aniso, repeat)),
        roughness: 1.0,
        metalness: 0.02,
      })
    );
  };

  /** Fine plaster/stone micro-noise texture for matte architectural planes */
  const buildNoiseSurface = (hex: string, roughness: number, metalness = 0.02, seed = 88, scale = 28, nScale = 0.3) => {
    const S = 256;
    const perm = makePerm(seed);
    const c0 = new THREE.Color(hex);
    const [colC, colX] = createCanvas(S);
    const colImg = colX.createImageData(S, S);
    const height = new Float32Array(S * S);

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const n = fbm2D((x / S) * scale, (y / S) * scale, perm, 3);
        const lum = 0.91 + (n - 0.5) * 0.18;
        const o = (y * S + x) * 4;
        colImg.data[o] = clampByte(c0.r * lum * 255);
        colImg.data[o + 1] = clampByte(c0.g * lum * 255);
        colImg.data[o + 2] = clampByte(c0.b * lum * 255);
        colImg.data[o + 3] = 255;
        height[y * S + x] = n;
      }
    }
    colX.putImageData(colImg, 0, 0);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(finalizeColorTex(colC, aniso, [4, 4])),
        normalMap: trackTex(heightToNormalTexture(height, S, 1.8, aniso, [4, 4])),
        normalScale: new THREE.Vector2(nScale, nScale),
        roughness,
        metalness,
      })
    );
  };

  const oak = buildWoodPBR({
    seed: 101,
    planks: 10,
    baseRgb: [204, 178, 144],
    darkRgb: [148, 122, 92],
    roughnessBase: 0.72,
    repeat: [2, 2],
  });

  const oakh = buildWoodPBR({
    seed: 149,
    planks: 9,
    baseRgb: [186, 156, 122],
    darkRgb: [122, 97, 70],
    roughnessBase: 0.68,
    repeat: [2, 2],
    horizontal: true,
  });

  const cedar = buildWoodPBR({
    seed: 211,
    planks: 11,
    baseRgb: [186, 142, 95],
    darkRgb: [108, 75, 48],
    roughnessBase: 0.76,
    repeat: [2.5, 1.5],
  });

  const greywood = buildWoodPBR({
    seed: 277,
    planks: 12,
    baseRgb: [152, 144, 132],
    darkRgb: [94, 87, 77],
    roughnessBase: 0.84,
    repeat: [3, 2],
    horizontal: true,
  });

  const zinc = buildZincPBR();
  const concrete = buildConcretePBR();
  const limestone = buildLimestonePBR([0.78, 0.75, 0.70], 2, 0.72, [0.45, 0.45]);
  const stone = buildLimestonePBR([0.66, 0.63, 0.58], 2, 0.76, [0.45, 0.45]);

  const steel = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1b1a19"),
      roughness: 0.46,
      metalness: 0.68,
    })
  );

  const plaster = buildNoiseSurface("#ded7cb", 0.94, 0.0, 401, 24, 0.2);
  const pale = buildNoiseSurface("#d0cbc2", 0.86, 0.01, 409, 20, 0.16);
  const dark = buildNoiseSurface("#262422", 0.90, 0.02, 419, 16, 0.22);
  const gravel = buildNoiseSurface("#7d7870", 0.96, 0.01, 431, 48, 0.75);
  const linen = buildNoiseSurface("#e8e3d9", 0.95, 0.0, 443, 42, 0.18);
  const wool = buildNoiseSurface("#9c9385", 0.97, 0.0, 449, 44, 0.35);
  const leather = buildNoiseSurface("#7e5538", 0.66, 0.02, 457, 36, 0.24);
  const rug = buildNoiseSurface("#beb7ac", 0.98, 0.0, 461, 56, 0.42);
  const ceramic = trackMat(new THREE.MeshStandardMaterial({ color: "#efece6", roughness: 0.16, metalness: 0.04 }));
  const bark = buildNoiseSurface("#503f30", 0.92, 0.0, 467, 24, 0.65);
  const soil = buildNoiseSurface("#494233", 0.96, 0.0, 479, 40, 0.55);

  const glass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d5e2ea"),
      transparent: true,
      opacity: 0.22,
      roughness: 0.04,
      metalness: 0.08,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const sheer = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#eae6dc"),
      transparent: true,
      opacity: 0.74,
      roughness: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const flame = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 0.95, 0.24),
    })
  );

  const lampGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fff3e2"),
      emissive: new THREE.Color("#ffd096"),
      emissiveIntensity: 2.1,
      roughness: 0.35,
    })
  );

  const terrain = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const rock = buildNoiseSurface("#9b968d", 0.78, 0.02, 521, 18, 0.85);
  rock.vertexColors = true;

  const [pCanvas, pCtx] = createCanvas(512);
  pCtx.clearRect(0, 0, 512, 512);
  const pRng = mulberry(912);
  pCtx.lineCap = "round";
  // Central woody twig spine
  pCtx.strokeStyle = "#3f3427";
  pCtx.lineWidth = 6;
  pCtx.beginPath();
  pCtx.moveTo(256, 500);
  pCtx.lineTo(256, 40);
  pCtx.stroke();
  // Sub-twigs & layered pine needles
  for (let side = -1; side <= 1; side += 2) {
    for (let y = 75; y < 460; y += 34) {
      const len = (1 - (460 - y) / 500) * 185 + 38;
      const ex = 256 + side * len * (0.85 + pRng() * 0.22);
      const ey = y - 35 - pRng() * 20;
      pCtx.strokeStyle = "#3a3125";
      pCtx.lineWidth = 3.2;
      pCtx.beginPath();
      pCtx.moveTo(256, y);
      pCtx.lineTo(ex, ey);
      pCtx.stroke();

      const steps = 36;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const bx = 256 + (ex - 256) * t;
        const by = y + (ey - y) * t;
        for (let n = 0; n < 4; n++) {
          const ang = (side > 0 ? -0.55 : -2.59) + (pRng() - 0.5) * 1.45;
          const nLen = 14 + pRng() * 18;
          const shade = Math.floor(pRng() * 3);
          pCtx.strokeStyle = shade === 0 ? "#283623" : shade === 1 ? "#35462e" : "#44573b";
          pCtx.lineWidth = 1.9;
          pCtx.beginPath();
          pCtx.moveTo(bx, by);
          pCtx.lineTo(bx + Math.cos(ang) * nLen, by + Math.sin(ang) * nLen);
          pCtx.stroke();
        }
      }
    }
  }
  // Tip needles
  for (let n = 0; n < 24; n++) {
    const ang = -Math.PI / 2 + (pRng() - 0.5) * 1.4;
    pCtx.strokeStyle = "#3b4c33";
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.moveTo(256, 65);
    pCtx.lineTo(256 + Math.cos(ang) * 28, 65 + Math.sin(ang) * 28);
    pCtx.stroke();
  }
  const pineTex = trackTex(finalizeColorTex(pCanvas, aniso, [1, 1]));
  pineTex.wrapS = pineTex.wrapT = THREE.ClampToEdgeWrapping;

  const [bCanvas, bCtx] = createCanvas(512);
  bCtx.clearRect(0, 0, 512, 512);
  const bRng = mulberry(643);
  bCtx.strokeStyle = "#6c6152";
  bCtx.lineWidth = 3.5;
  bCtx.beginPath();
  bCtx.moveTo(256, 500);
  bCtx.quadraticCurveTo(240, 260, 268, 30);
  bCtx.stroke();
  for (let i = 0; i < 82; i++) {
    const lx = 75 + bRng() * 362;
    const ly = 30 + bRng() * 430;
    const r = 10 + bRng() * 14;
    bCtx.save();
    bCtx.translate(lx, ly);
    bCtx.rotate((bRng() - 0.5) * 2.4);
    bCtx.fillStyle = bRng() > 0.35 ? "#8b9843" : "#707f34";
    bCtx.beginPath();
    bCtx.ellipse(0, 0, r * 0.62, r, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }
  const birchTex = trackTex(finalizeColorTex(bCanvas, aniso, [1, 1]));
  birchTex.wrapS = birchTex.wrapT = THREE.ClampToEdgeWrapping;

  const pineLeaf = trackMat(
    new THREE.MeshStandardMaterial({
      map: pineTex,
      alphaTest: 0.36,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const birchLeaf = trackMat(
    new THREE.MeshStandardMaterial({
      map: birchTex,
      alphaTest: 0.34,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const birchBark = buildNoiseSurface("#d4cfc4", 0.88, 0.0, 541, 22, 0.45);

  return {
    zinc,
    cedar,
    oak,
    oakh,
    concrete,
    limestone,
    stone,
    steel,
    plaster,
    pale,
    dark,
    gravel,
    greywood,
    linen,
    wool,
    leather,
    rug,
    ceramic,
    bark,
    soil,
    glass,
    sheer,
    flame,
    lampGlow,
    terrain,
    rock,
    pineLeaf,
    birchLeaf,
    birchBark,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
