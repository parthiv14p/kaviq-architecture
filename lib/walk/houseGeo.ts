import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MaterialPalette } from "./pbr";

export type RectHole = { u0: number; u1: number; y0: number; y1: number };

export type HouseModelResult = {
  root: THREE.Group;
  flameGroup: THREE.Group;
  hearthLight: THREE.PointLight;
  emissiveMeshes: THREE.Mesh[];
  practicalLights: THREE.PointLight[];
  dispose: () => void;
};

/** Recomputes planar world-scale UVs so timber/concrete/limestone grain stays distortion-free. */
function applyWorldBoxUVs(geo: THREE.BufferGeometry, scale = 0.25): THREE.BufferGeometry {
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const uv = geo.getAttribute("uv");
  if (!pos || !norm || !uv) return geo;

  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x * scale, z * scale);
    } else if (nx >= ny && nx >= nz) {
      uv.setXY(i, z * scale, y * scale);
    } else {
      uv.setXY(i, x * scale, y * scale);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/** Ensures non-indexed geometries all share position/normal/uv attributes before mergeGeometries. */
function normalizeGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) {
    const count = g.getAttribute("position").count;
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== "position" && attr !== "normal" && attr !== "uv") {
      g.deleteAttribute(attr);
    }
  }
  return g;
}

/** Creates an axis-aligned box geometry in exact architectural metres [x0, x1, y0, y1, z0, z1]. */
function makeBoxGeo(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  uvScale = 0.28
): THREE.BufferGeometry {
  const w = Math.max(0.002, x1 - x0);
  const h = Math.max(0.002, y1 - y0);
  const d = Math.max(0.002, z1 - z0);
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
  return applyWorldBoxUVs(normalizeGeo(g), uvScale);
}

/** Creates a closed polygonal prism extruded along Z or rotated into X. */
function makePrismZGeo(pts: [number, number][], z0: number, z1: number, holes: [number, number][][] = [], uvScale = 0.28): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  for (const holePts of holes) {
    const hPath = new THREE.Path();
    hPath.moveTo(holePts[0][0], holePts[0][1]);
    for (let i = 1; i < holePts.length; i++) hPath.lineTo(holePts[i][0], holePts[i][1]);
    hPath.closePath();
    shape.holes.push(hPath);
  }

  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, z0);
  return applyWorldBoxUVs(normalizeGeo(g), uvScale);
}

/**
 * Builds an extruded Z-facing wall [x0..x1, y0..y1, z0..z1] supporting both
 * floor-to-lintel doorways (notches on bottom edge) and floating windows (inner holes).
 */
function makeWallZGeo(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  openings: RectHole[] = [],
  uvScale = 0.26
): THREE.BufferGeometry {
  const doors = openings.filter((o) => o.y0 <= y0 + 0.02 && o.y1 < y1 - 0.02).sort((a, b) => a.u0 - b.u0);
  const fullCutouts = openings.filter((o) => o.y0 <= y0 + 0.02 && o.y1 >= y1 - 0.02);
  if (fullCutouts.length > 0) {
    // Split wall around full-height gaps recursively
    const sorted = [...fullCutouts].sort((a, b) => a.u0 - b.u0);
    const parts: THREE.BufferGeometry[] = [];
    let curX = x0;
    for (const c of sorted) {
      if (c.u0 > curX + 0.01) {
        const sub = openings.filter((o) => o.u1 <= c.u0 + 0.01 && o.u0 >= curX - 0.01 && o !== c);
        parts.push(makeWallZGeo(curX, c.u0, y0, y1, z0, z1, sub, uvScale));
      }
      curX = Math.max(curX, c.u1);
    }
    if (x1 > curX + 0.01) {
      const sub = openings.filter((o) => o.u0 >= curX - 0.01);
      parts.push(makeWallZGeo(curX, x1, y0, y1, z0, z1, sub, uvScale));
    }
    return parts.length ? mergeGeometries(parts, false)! : makeBoxGeo(x0, x0 + 0.01, y0, y0 + 0.01, z0, z1);
  }

  const pts: [number, number][] = [[x0, y0]];
  for (const d of doors) {
    const du0 = Math.max(x0 + 0.02, d.u0);
    const du1 = Math.min(x1 - 0.02, d.u1);
    if (du1 > du0) {
      pts.push([du0, y0], [du0, d.y1], [du1, d.y1], [du1, y0]);
    }
  }
  pts.push([x1, y0], [x1, y1], [x0, y1]);

  const innerHoles: [number, number][][] = openings
    .filter((o) => o.y0 > y0 + 0.02 && o.y1 < y1 - 0.02)
    .map((o) => [
      [o.u0, o.y0],
      [o.u1, o.y0],
      [o.u1, o.y1],
      [o.u0, o.y1],
    ]);

  return makePrismZGeo(pts, z0, z1, innerHoles, uvScale);
}

/** Builds an extruded X-facing wall [x0..x1, y0..y1, z0..z1] with doors & windows. */
function makeWallXGeo(
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  x0: number,
  x1: number,
  openings: RectHole[] = [],
  uvScale = 0.26
): THREE.BufferGeometry {
  const g = makeWallZGeo(z0, z1, y0, y1, 0, x1 - x0, openings, uvScale);
  g.rotateY(-Math.PI / 2);
  g.translate(x1, 0, 0);
  // rotateY(-PI/2): local X->world Z, local Z->world -X => map z in [z0, z1] properly!
  // Let's verify: (z, y, d) -> rotateY(-PI/2) -> (-d, y, z) -> translate(x1, 0, 0) -> (x1 - d, y, z) => x in [x0, x1], z in [z0, z1]!
  return applyWorldBoxUVs(g, uvScale);
}

/** Creates a vertical cylinder mesh geometry with exact bounds [y0..y1] at (x, z). */
function makeCylGeo(x: number, z: number, y0: number, y1: number, r: number, seg = 20): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, Math.max(0.01, y1 - y0), seg);
  g.translate(x, (y0 + y1) * 0.5, z);
  return normalizeGeo(g);
}

/** Builds a sloped quad plank between (x0,y0) and (x1,y1), thickness `thick` inward along +z spanning [z0..z1]. */
function makeSlopedStripGeo(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  thick: number,
  z0: number,
  z1: number,
  uvScale = 0.45
): THREE.BufferGeometry {
  const L = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / L;
  const uy = (by - ay) / L;
  // Normal pointing right of a->b
  const vx = uy;
  const vy = -ux;
  const pts: [number, number][] = [
    [ax, ay],
    [bx, by],
    [bx + vx * thick, by + vy * thick],
    [ax + vx * thick, ay + vy * thick],
  ];
  return makePrismZGeo(pts, z0, z1, [], uvScale);
}

/** Sculpted oval freestanding bathtub geometry matching vesper.py's tub(). */
function makeTubGeo(cx: number, cz: number, floorY: number, w = 0.85, l = 1.75): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const segs = 28;
  const h = 0.56;
  const rim = new THREE.Shape();
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = Math.cos(a) * (w * 0.5);
    const pz = Math.sin(a) * (l * 0.5);
    if (i === 0) rim.moveTo(px, pz);
    else rim.lineTo(px, pz);
  }
  rim.closePath();
  const inner = new THREE.Path();
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = Math.cos(a) * (w * 0.5 - 0.055);
    const pz = Math.sin(a) * (l * 0.5 - 0.055);
    if (i === 0) inner.moveTo(px, pz);
    else inner.lineTo(px, pz);
  }
  inner.closePath();
  rim.holes.push(inner);
  const wallG = new THREE.ExtrudeGeometry(rim, { depth: h, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.015, bevelSegments: 2 });
  wallG.rotateX(Math.PI / 2);
  wallG.translate(cx, floorY + h, cz);
  parts.push(normalizeGeo(wallG));

  const baseG = new THREE.CylinderGeometry(w * 0.45, w * 0.4, 0.08, 24);
  baseG.scale(1, 1, l / w);
  baseG.translate(cx, floorY + 0.04, cz);
  parts.push(normalizeGeo(baseG));
  return mergeGeometries(parts, false)!;
}

/**
 * Procedurally constructs the complete KaviQ House architectural model in metre coordinates
 * matching render/vesper.py and lib/plan.json, using geometry batching and InstancedMesh.
 */
export function buildHouseModel(mats: MaterialPalette): HouseModelResult {
  const root = new THREE.Group();
  root.name = "KaviQHouseModel";

  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const addGeo = (mat: THREE.Material, geo: THREE.BufferGeometry) => {
    let arr = buckets.get(mat);
    if (!arr) {
      arr = [];
      buckets.set(mat, arr);
    }
    arr.push(geo);
  };
  const addBox = (mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, uv = 0.28) =>
    addGeo(mat, makeBoxGeo(x0, x1, y0, y1, z0, z1, uv));

  // -------------------------------------------------------------------------
  // 1. GREAT HALL GABLE SHELL, OAK LINING & CHIMNEY CORE
  // -------------------------------------------------------------------------
  // Outer hall walls & steep 50-deg zinc gable slopes (x in [-4.5..4.5], z in [-15.5..8.2])
  const hallOpeningsW: RectHole[] = [
    { u0: -12.3, u1: -11.1, y0: 0, y1: 2.6 }, // north entrance link
    { u0: -10.2, u1: -6.9, y0: 0, y1: 2.6 }, // music room window to courtyard
    { u0: -2.75, u1: -1.25, y0: 0, y1: 2.6 }, // doorway beside hearth to kitchen
    { u0: -0.35, u1: 1.55, y0: 0.45, y1: 1.35 }, // firebox throat
  ];
  const hallOpeningsE: RectHole[] = [
    { u0: -8.4, u1: -7.2, y0: 0, y1: 2.6 }, // link to store/cinema
    { u0: -6.0, u1: -4.8, y0: 3.5, y1: 5.95 }, // upper hall door to east bedrooms
  ];
  addGeo(mats.zinc, makeWallXGeo(-15.5, 8.2, -0.2, 5.0, -4.5, -4.18, hallOpeningsW, 0.34));
  addGeo(mats.zinc, makeWallXGeo(-15.5, 8.2, -0.2, 5.0, 4.18, 4.5, hallOpeningsE, 0.34));
  // Steep zinc roof pitch slabs positioned STRICTLY outward/above inner oak ceiling (keeping oak ceiling unobstructed inside!)
  addGeo(mats.zinc, makeSlopedStripGeo(-4.58, 5.26, 0, 10.65, 0.28, -15.5, 8.2, 0.32));
  addGeo(mats.zinc, makeSlopedStripGeo(0, 10.65, 4.58, 5.26, 0.28, -15.5, 8.2, 0.32));

  // Interior European Oak horizontal boards & sloped soffit ceiling inside Great Hall (matching walk0-06.webp)
  addGeo(mats.oakh, makeWallXGeo(-15.4, 8.15, 0, 4.884, -4.18, -4.14, hallOpeningsW, 0.38));
  addGeo(mats.oakh, makeWallXGeo(-15.4, 8.15, 0, 4.884, 4.14, 4.18, hallOpeningsE, 0.38));
  addGeo(mats.oakh, makeSlopedStripGeo(-4.18, 4.884, 0, 9.9, 0.04, -15.4, 8.15, 0.45));
  addGeo(mats.oakh, makeSlopedStripGeo(0, 9.9, 4.18, 4.884, 0.04, -15.4, 8.15, 0.45));

  // Gable South glazed curtain wall + blackened steel mullions & gable portal trim (z = 6.85)
  const gableRimPts: [number, number][] = [[-4.18, 0], [4.18, 0], [4.18, 4.88], [0, 9.9], [-4.18, 4.88]];
  const gableRimHole: [number, number][] = [[-4.08, 0.04], [4.08, 0.04], [4.08, 4.84], [0, 9.78], [-4.08, 4.84]];
  addGeo(mats.steel, makePrismZGeo(gableRimPts, 6.78, 6.95, [gableRimHole]));
  // 9 steel mullions trimmed exactly under the 48-deg gable roof
  for (let k = 0; k <= 8; k++) {
    const mx = -4.18 + k * 1.045;
    const roofY = 4.884 + (1 - Math.abs(mx) / 4.18) * (9.9 - 4.884);
    addBox(mats.steel, mx - 0.032, mx + 0.032, 0.0, roofY, 6.78, 6.94);
  }
  addBox(mats.steel, -4.18, 4.18, 0, 0.08, 6.78, 6.94);
  addBox(mats.steel, -4.18, 4.18, 3.2, 3.29, 6.78, 6.94);
  addGeo(
    mats.glass,
    makePrismZGeo(
      [[-4.15, 0.05], [4.15, 0.05], [4.15, 4.86], [0, 9.8], [-4.15, 4.86]],
      6.85,
      6.87
    )
  );

  // North Gable concrete facade (z = -15.2..-14.95) with entrance doorway & triangular clerestory glass
  const backPts: [number, number][] = [[-4.18, 0], [-1.3, 0], [-1.3, 2.7], [1.3, 2.7], [1.3, 0], [4.18, 0], [4.18, 4.88], [0, 9.9], [-4.18, 4.88]];
  const backClerestory: [number, number][] = [[-2.6, 3.6], [2.6, 3.6], [2.6, 5.6], [0, 8.7], [-2.6, 5.6]];
  addGeo(mats.concrete, makePrismZGeo(backPts, -15.2, -14.95, [backClerestory], 0.25));
  addGeo(mats.glass, makePrismZGeo(backClerestory, -15.09, -15.075));
  addBox(mats.cedar, -1.28, 1.28, 0, 2.68, -15.12, -15.04, 0.4); // main timber front door

  // Board-marked concrete Chimney tower (-6.1..-4.5, y: -0.2..12.2, z: -1..2.2) + hearth breast inside Hall
  addBox(mats.concrete, -6.1, -4.5, -0.2, 0.45, -1.0, 2.2, 0.26);
  addBox(mats.concrete, -6.1, -4.5, 1.35, 12.2, -1.0, 2.2, 0.26);
  addBox(mats.concrete, -6.1, -4.5, 0.45, 1.35, -1.0, -0.35, 0.26);
  addBox(mats.concrete, -6.1, -4.5, 0.45, 1.35, 1.55, 2.2, 0.26);
  addBox(mats.concrete, -6.1, -5.6, 0.45, 1.35, -0.35, 1.55, 0.26); // firebox backplate
  // Interior chimney breast projection all way up to the 9.5m oak ridge (walk0-06.webp)
  addBox(mats.concrete, -4.5, -4.1, 0, 0.45, -1.0, 2.2, 0.3);
  addBox(mats.concrete, -4.5, -4.1, 1.35, 9.45, -1.0, 2.2, 0.3);
  addBox(mats.concrete, -4.5, -4.1, 0.45, 1.35, -1.0, -0.35, 0.3);
  addBox(mats.concrete, -4.5, -4.1, 0.45, 1.35, 1.55, 2.2, 0.3);
  // 4 charred oak logs inside fireplace hearth
  for (let i = 0; i < 4; i++) {
    addBox(mats.bark, -5.3 + i * 0.02, -4.75 - i * 0.02, 0.47 + i * 0.07, 0.55 + i * 0.07, 0.15 + i * 0.2, 0.25 + i * 0.2);
  }

  // -------------------------------------------------------------------------
  // 2. WEST U-SHAPED LIVING WING (KITCHEN, DINING, LIBRARY, COURTYARD)
  // -------------------------------------------------------------------------
  // South courtyard corridor concrete wall (-23.4..-4.5, z = -3.2..-2.9)
  addGeo(
    mats.concrete,
    makeWallZGeo(-23.4, -4.5, -0.2, 3.2, -3.2, -2.9, [
      { u0: -22.7, u1: -20.9, y0: 0, y1: 2.6 },
      { u0: -16.6, u1: -11.8, y0: 0, y1: 2.75 },
      { u0: -9.9, u1: -7.1, y0: 1.05, y1: 2.4 },
    ])
  );
  // West exterior concrete wall (-23.4..-23.1, z = -15.5..4.6)
  addGeo(
    mats.concrete,
    makeWallXGeo(-15.5, 4.6, -0.2, 3.2, -23.4, -23.1, [
      { u0: -9.6, u1: -5.0, y0: 0.9, y1: 2.6 },
      { u0: 0.2, u1: 3.3, y0: 0, y1: 2.75 },
    ])
  );
  // North forest facade wall (-23.4..-4.5, z = -15.5..-15.2)
  addGeo(
    mats.concrete,
    makeWallZGeo(-23.4, -4.5, -0.2, 3.2, -15.5, -15.2, [
      { u0: -21.6, u1: -18.8, y0: 0.9, y1: 2.6 },
      { u0: -16.6, u1: -15.6, y0: 1.7, y1: 2.6 },
      { u0: -13.6, u1: -10.6, y0: 0.9, y1: 2.6 },
    ])
  );

  // Reusable window wall helper (mullions + architectural glazing)
  const addWindowBayX = (x0: number, x1: number, y0: number, y1: number, z: number, bays: number) => {
    const w = (x1 - x0) / bays;
    for (let i = 0; i <= bays; i++) {
      addBox(mats.steel, x0 + i * w - 0.025, x0 + i * w + 0.025, y0, y1, z - 0.05, z + 0.05);
    }
    addBox(mats.steel, x0, x1, y0, y0 + 0.05, z - 0.05, z + 0.05);
    addBox(mats.steel, x0, x1, y1 - 0.05, y1, z - 0.05, z + 0.05);
    addBox(mats.glass, x0, x1, y0 + 0.05, y1 - 0.05, z - 0.008, z + 0.008);
  };
  const addWindowBayZ = (z0: number, z1: number, y0: number, y1: number, x: number, bays: number) => {
    const w = (z1 - z0) / bays;
    for (let i = 0; i <= bays; i++) {
      addBox(mats.steel, x - 0.05, x + 0.05, y0, y1, z0 + i * w - 0.025, z0 + i * w + 0.025);
    }
    addBox(mats.steel, x - 0.05, x + 0.05, y0, y0 + 0.05, z0, z1);
    addBox(mats.steel, x - 0.05, x + 0.05, y1 - 0.05, y1, z0, z1);
    addBox(mats.glass, x - 0.008, x + 0.008, y0 + 0.05, y1 - 0.05, z0, z1);
  };

  addWindowBayX(-23.1, -4.55, 0, 3.2, 3.4, 11);
  addWindowBayX(-16.6, -11.8, 0, 2.75, -3.05, 3);
  addWindowBayX(-9.9, -7.1, 1.05, 2.4, -3.05, 2);
  addWindowBayZ(0.2, 3.3, 0, 2.75, -23.25, 2);
  addWindowBayZ(-9.6, -5.0, 0.9, 2.6, -23.25, 2);
  addWindowBayX(-20.6, -4.55, 0, 3.0, -11.1, 9);
  addWindowBayZ(-11.0, -3.2, 0, 3.0, -20.6, 5);
  addWindowBayX(-21.6, -18.8, 0.9, 2.6, -15.35, 2);
  addWindowBayX(-13.6, -10.6, 0.9, 2.6, -15.35, 2);
  addWindowBayX(-16.6, -15.6, 1.7, 2.6, -15.35, 1);
  addWindowBayZ(-10.2, -6.9, 0, 2.6, -4.4, 3);

  // West Flat Overhang Roof fascia + core + gravel roof + 4 slender porch columns (z = 5.0)
  addBox(mats.pale, -24.9, -4.53, 3.32, 3.6, -4.3, 5.9);
  addBox(mats.pale, -24.9, -4.53, 3.32, 3.6, -16.1, -10.2);
  addBox(mats.pale, -24.9, -19.9, 3.32, 3.6, -10.3, -4.2);
  addBox(mats.dark, -24.4, -4.55, 3.2, 3.33, -3.7, 5.3);
  addBox(mats.dark, -24.4, -4.55, 3.2, 3.33, -15.8, -10.6);
  addBox(mats.dark, -24.4, -20.3, 3.2, 3.33, -10.7, -3.6);
  addBox(mats.gravel, -24.6, -4.6, 3.6, 3.64, -4.0, 5.6);
  addBox(mats.gravel, -24.6, -4.6, 3.6, 3.64, -15.8, -10.5);
  addBox(mats.gravel, -24.6, -20.2, 3.6, 3.64, -10.6, -3.9);
  // Warm quarter-sawn European oak soffit slats across Living/Dining/Kitchen wing (walk1-06.webp)
  addBox(mats.oakh, -24.3, -4.55, 3.16, 3.21, -2.9, 5.2, 0.45);
  for (const cx of [-23.8, -19.2, -14.6, -10.0]) {
    addGeo(mats.steel, makeCylGeo(cx, 5.0, 0, 3.3, 0.055, 16));
  }

  // Interior wing partitions
  addBox(mats.plaster, -17.1, -16.95, 0, 3.2, -2.9, 1.6); // library divider
  addGeo(
    mats.plaster,
    makeWallZGeo(-23.1, -4.5, 0, 3.2, -12.45, -12.33, [
      { u0: -21, u1: -20, y0: 0, y1: 2.3 },
      { u0: -16.4, u1: -15.6, y0: 0, y1: 2.3 },
      { u0: -13.6, u1: -12.7, y0: 0, y1: 2.3 },
      { u0: -7.0, u1: -6.1, y0: 0, y1: 2.3 },
    ])
  );
  addBox(mats.plaster, -17.6, -17.45, 0, 3.2, -15.2, -12.4);
  addBox(mats.plaster, -14.9, -14.75, 0, 3.2, -15.2, -12.4);
  addBox(mats.plaster, -9.5, -9.35, 0, 3.2, -15.2, -12.4);

  // -------------------------------------------------------------------------
  // 3. EAST WING & CANTILEVERED CEDAR BEDROOM BOX
  // -------------------------------------------------------------------------
  // Ground East Pool & Cinema Wing
  addGeo(
    mats.stone,
    makeWallZGeo(4.5, 15.0, -0.2, 3.2, 0.25, 0.6, [{ u0: 5.4, u1: 14.2, y0: 0, y1: 2.7 }])
  );
  addGeo(
    mats.stone,
    makeWallXGeo(-9.0, 0.6, -0.2, 3.2, 14.65, 15.0, [{ u0: -6.6, u1: -3.9, y0: 0, y1: 2.7 }])
  );
  addBox(mats.stone, 4.5, 15.0, -0.2, 3.2, -9.0, -8.65);
  addWindowBayX(5.4, 14.2, 0, 2.7, 0.4, 5);
  addWindowBayZ(-6.6, -3.9, 0, 2.7, 14.85, 2);
  addGeo(mats.plaster, makeWallZGeo(4.5, 14.65, 0, 3.2, -3.55, -3.4, [{ u0: 6.6, u1: 7.6, y0: 0, y1: 2.3 }]));
  addGeo(mats.plaster, makeWallXGeo(-8.65, -3.5, 0, 3.2, 8.7, 8.85, [{ u0: -5.0, u1: -4.1, y0: 0, y1: 2.3 }]));
  addGeo(mats.plaster, makeWallZGeo(4.5, 8.7, 0, 3.2, -5.6, -5.45, [{ u0: 7.4, u1: 8.3, y0: 0, y1: 2.3 }]));
  // Iconic Cantilever support concrete blade pier at X = 18.3..18.7
  addBox(mats.concrete, 18.3, 18.7, -0.2, 3.2, -8.4, -0.4);

  // Upper Cedar Box Exterior Shell (x: 4.5..20.6, y: 3.2..7.0, z: -10.0..2.2)
  addBox(mats.oakh, 4.15, 20.29, 3.21, 3.5, -9.69, 1.89, 0.45); // upper bedroom wing slab
  addBox(mats.oakh, -4.15, 4.15, 3.2, 3.5, -14.95, -3.0, 0.45); // Great Hall gallery slab
  addGeo(
    mats.plaster,
    makeWallZGeo(4.5, 20.6, 3.2, 7.0, 1.9, 2.2, [
      { u0: 5.9, u1: 10.0, y0: 3.9, y1: 6.3 },
      { u0: 13.35, u1: 20.0, y0: 3.55, y1: 6.5 },
    ])
  );
  addGeo(
    mats.plaster,
    makeWallZGeo(4.5, 20.6, 3.2, 7.0, -10.0, -9.7, [
      { u0: 6.0, u1: 9.0, y0: 4.4, y1: 6.3 },
      { u0: 14.4, u1: 19.0, y0: 5.2, y1: 6.3 },
    ])
  );
  addGeo(
    mats.plaster,
    makeWallXGeo(-10.0, 2.2, 3.2, 7.0, 20.3, 20.6, [{ u0: -8.6, u1: -3.2, y0: 3.9, y1: 6.3 }])
  );
  // Cedar Box Cladding Base Layer + Black Steel Shadow Reveals + Skylight Roof
  addGeo(
    mats.cedar,
    makeWallZGeo(4.5, 20.63, 3.16, 7.04, 2.2, 2.23, [
      { u0: 5.9, u1: 10.0, y0: 3.9, y1: 6.3 },
      { u0: 13.35, u1: 20.0, y0: 3.55, y1: 6.5 },
    ], 0.42)
  );
  addGeo(
    mats.cedar,
    makeWallZGeo(4.5, 20.63, 3.16, 7.04, -10.03, -10.0, [
      { u0: 6.0, u1: 9.0, y0: 4.4, y1: 6.3 },
      { u0: 14.4, u1: 19.0, y0: 5.2, y1: 6.3 },
    ], 0.42)
  );
  addGeo(
    mats.cedar,
    makeWallXGeo(-10.03, 2.23, 3.16, 7.04, 20.6, 20.63, [{ u0: -8.6, u1: -3.2, y0: 3.9, y1: 6.3 }], 0.42)
  );
  addBox(mats.cedar, 4.5, 15.0, 3.12, 3.21, 0.55, 2.2, 0.42);
  addBox(mats.cedar, 15.0, 20.6, 3.12, 3.21, -10.0, 2.2, 0.42); // 5.6m overhang soffit
  // Roof fascia & gravel bed
  addBox(mats.steel, 4.5, 20.66, 7.0, 7.09, -10.06, 2.26);
  addBox(mats.gravel, 4.7, 20.4, 7.09, 7.12, -9.8, 2.0);
  // Steel reveals around cantilevered windows
  const addRevealX = (u0: number, u1: number, y0: number, y1: number, z0: number, z1: number) => {
    addBox(mats.steel, u0 - 0.04, u0, y0 - 0.04, y1 + 0.04, z0, z1);
    addBox(mats.steel, u1, u1 + 0.04, y0 - 0.04, y1 + 0.04, z0, z1);
    addBox(mats.steel, u0, u1, y1, y1 + 0.04, z0, z1);
    addBox(mats.steel, u0, u1, y0 - 0.04, y0, z0, z1);
  };
  addRevealX(13.35, 20.0, 3.55, 6.5, 1.9, 2.28);
  addRevealX(5.9, 10.0, 3.9, 6.3, 1.9, 2.32);
  addRevealX(14.4, 19.0, 5.2, 6.3, -10.08, -9.7);
  addRevealX(6.0, 9.0, 4.4, 6.3, -10.08, -9.7);

  addWindowBayX(13.2, 20.3, 3.5, 6.7, 0.8, 4);
  addWindowBayX(5.9, 10.0, 3.9, 6.3, 2.0, 3);
  addWindowBayZ(-8.6, -3.2, 3.9, 6.3, 20.45, 3);
  addWindowBayX(6.0, 9.0, 4.4, 6.3, -9.85, 2);
  addWindowBayX(14.4, 19.0, 5.2, 6.3, -9.85, 3);

  // Upper bedroom & hallway interior partitions (clipped strictly inside the Great Hall oak gable triangle!)
  const galInnerPoly: [number, number][] = [
    [-4.14, 3.5],
    [-0.6, 3.5],
    [-0.6, 5.8],
    [0.6, 5.8],
    [0.6, 3.5],
    [4.14, 3.5],
    [4.14, 4.86],
    [0, 9.82],
    [-4.14, 4.86],
  ];
  addGeo(mats.plaster, makePrismZGeo(galInnerPoly, -9.3, -9.15, [], 0.25));
  // Warm plaster soffit ceiling inside upper cedar bedroom wing (walk2-06.webp!)
  addBox(mats.plaster, 4.5, 20.3, 6.66, 6.72, -9.7, 1.9, 0.25);
  addGeo(mats.plaster, makeWallXGeo(-9.7, 1.9, 3.5, 6.7, 10.2, 10.35, [{ u0: -6.0, u1: -4.8, y0: 3.5, y1: 5.8 }]));
  addGeo(mats.plaster, makeWallXGeo(-9.7, 1.9, 3.5, 6.7, 13.05, 13.2, [{ u0: -5.9, u1: -5.0, y0: 3.5, y1: 5.8 }]));
  addGeo(mats.plaster, makeWallZGeo(4.5, 13.2, 3.5, 6.7, -4.75, -4.6, [{ u0: 7.0, u1: 7.9, y0: 3.5, y1: 5.8 }, { u0: 11.2, u1: 12.0, y0: 3.5, y1: 5.8 }]));
  addGeo(mats.plaster, makeWallZGeo(4.5, 13.2, 3.5, 6.7, -6.2, -6.05, [{ u0: 7.0, u1: 7.9, y0: 3.5, y1: 5.8 }, { u0: 11.2, u1: 12.0, y0: 3.5, y1: 5.8 }]));

  // Ground Great Hall partitions (Music room & Entrance hall doors)
  addGeo(mats.plaster, makeWallZGeo(-4.15, 4.15, 0, 3.2, -6.2, -6.05, [{ u0: 0.6, u1: 2.6, y0: 0, y1: 2.7 }]));
  addGeo(mats.plaster, makeWallZGeo(-4.15, 4.15, 0, 3.2, -10.4, -10.25, [{ u0: 0.6, u1: 2.6, y0: 0, y1: 2.7 }]));
  addGeo(mats.plaster, makeWallXGeo(-10.3, -6.1, 0, 3.2, 0.2, 0.35, [{ u0: -8.6, u1: -7.4, y0: 0, y1: 2.4 }]));

  // -------------------------------------------------------------------------
  // 4. FLOATING OAK STAIRCASE, BALUSTRADES & INTERIOR FLOORS
  // -------------------------------------------------------------------------
  addBox(mats.limestone, -23.1, -4.5, -0.2, 0, -15.2, -11.1, 0.25);
  addBox(mats.limestone, -23.1, -20.65, -0.2, 0, -11.1, -3.2, 0.25);
  addBox(mats.limestone, -23.1, -4.5, -0.2, 0, -3.2, 4.6, 0.25);
  addBox(mats.limestone, -4.18, 4.18, -0.2, 0, -15.3, 8.2, 0.25);
  addBox(mats.limestone, 4.18, 9.2, -0.2, 0, -8.64, 0.24, 0.25);
  addBox(mats.limestone, 9.2, 14.64, -0.2, 0, -8.64, -2.9, 0.25);
  addBox(mats.limestone, 9.2, 14.64, -0.2, 0, -0.4, 0.24, 0.25);

  for (let i = 0; i < 18; i++) {
    addBox(mats.oakh, 2.85, 4.1, 0.1944 * (i + 1) - 0.065, 0.1944 * (i + 1), 2.0 - 0.27 * i - 0.3, 2.0 - 0.27 * i, 0.45);
  }
  // Blackened steel gallery & balcony handrails
  addBox(mats.steel, -4.1, 2.8, 4.5, 4.54, -3.02, -2.98);
  addBox(mats.steel, 13.4, 19.95, 4.45, 4.49, 2.12, 2.16);

  // -------------------------------------------------------------------------
  // 5. ARCHITECTURAL FURNISHINGS & SCENES
  // -------------------------------------------------------------------------
  // Rugs
  addBox(mats.rug, -3.4, 2.2, 0.002, 0.018, -1.4, 3.6, 0.5);
  addBox(mats.rug, 14.6, 19.2, 3.502, 3.518, -8.6, -5.2, 0.5);
  addBox(mats.rug, -22.6, -18.0, 0.002, 0.018, -1.8, 1.6, 0.5);
  addBox(mats.rug, -3.4, 1.2, 3.502, 3.518, -8.4, -4.2, 0.5);

  // Great Hall low oak coffee table & warm leather/oak sofa (walk0-06 foreground!)
  addBox(mats.oakh, -1.35, 0.35, 0.26, 0.36, 0.1, 1.3);
  addBox(mats.oakh, -1.05, 0.05, 0.0, 0.26, 0.35, 1.05);
  // Leather sofa facing fireplace / diagonally in Great Hall
  addBox(mats.leather, 1.55, 2.45, 0.16, 0.44, -0.3, 1.9, 0.4); // seat cushion
  addBox(mats.leather, 2.25, 2.52, 0.16, 0.82, -0.3, 1.9, 0.4); // backrest
  addBox(mats.leather, 1.55, 2.52, 0.16, 0.62, -0.38, -0.18, 0.4); // arm N
  addBox(mats.leather, 1.55, 2.52, 0.16, 0.62, 1.78, 1.98, 0.4); // arm S
  addBox(mats.oakh, 1.55, 2.48, 0.0, 0.16, -0.34, 1.94); // oak plinth base

  // Terracotta planter & indoor foliage right by Great Hall stairs (matching walk0-06.webp)
  addGeo(mats.cedar, makeCylGeo(3.25, -2.55, 0.0, 0.42, 0.26, 18));
  addBox(mats.birchLeaf, 3.0, 3.55, 0.42, 1.15, -2.8, -2.3, 0.5);

  // Dining Room & Kitchen (walk1-06.webp)
  // Dining oak table (-16.2..-12.2, z: -0.5..0.75) + 6 cream chairs
  addBox(mats.oakh, -16.2, -12.2, 0.695, 0.74, -0.5, 0.75, 0.4);
  addBox(mats.oakh, -15.95, -15.88, 0, 0.7, -0.4, 0.65, 0.4);
  addBox(mats.oakh, -12.52, -12.45, 0, 0.7, -0.4, 0.65, 0.4);
  for (const cx of [-15.6, -14.7, -13.7, -12.8]) {
    for (const cz of [1.15, -0.95]) {
      const dir = cz > 0 ? -1 : 1;
      addBox(mats.linen, cx - 0.24, cx + 0.24, 0.4, 0.46, cz - 0.22, cz + 0.22);
      addBox(mats.linen, cx - 0.23, cx + 0.23, 0.44, 0.80, cz - dir * 0.21, cz - dir * 0.14);
      addBox(mats.oakh, cx - 0.25, cx + 0.25, 0.43, 0.81, cz - dir * 0.23, cz - dir * 0.20);
      addBox(mats.steel, cx - 0.21, cx - 0.18, 0, 0.4, cz - 0.19, cz - 0.16);
      addBox(mats.steel, cx + 0.18, cx + 0.21, 0, 0.4, cz - 0.19, cz - 0.16);
      addBox(mats.steel, cx - 0.21, cx - 0.18, 0, 0.4, cz + 0.16, cz + 0.19);
      addBox(mats.steel, cx + 0.18, cx + 0.21, 0, 0.4, cz + 0.16, cz + 0.19);
    }
  }
  // Cedar kitchen counter, vertical tall cedar cabinet block, white limestone island & stools
  addBox(mats.cedar, -11.9, -10.95, 0, 2.65, -2.89, -2.2, 0.45);
  addBox(mats.cedar, -10.9, -6.4, 0, 0.92, -2.88, -2.25, 0.45);
  addBox(mats.pale, -10.95, -6.35, 0.92, 0.96, -2.89, -2.2);
  addBox(mats.cedar, -10.2, -7.0, 0, 0.9, -0.35, 0.75, 0.45);
  addBox(mats.pale, -10.3, -6.9, 0.9, 0.95, -0.45, 0.85);
  for (const sx of [-9.8, -8.9, -8.0, -7.3]) {
    addGeo(mats.steel, makeCylGeo(sx, 1.25, 0.62, 0.66, 0.19, 16));
    addGeo(mats.steel, makeCylGeo(sx, 1.25, 0, 0.62, 0.02, 10));
    addGeo(mats.steel, makeCylGeo(sx, 1.25, 0, 0.025, 0.17, 16));
  }

  // Library shelves (-17.42..-17.1)
  for (const sy of [0.3, 0.75, 1.2, 1.65, 2.1, 2.55]) {
    addBox(mats.oakh, -17.42, -17.1, sy, sy + 0.035, -2.85, 1.55);
  }
  for (const sz of [-2.88, -1.8, -0.72, 0.36, 1.52]) {
    addBox(mats.oakh, -17.42, -17.1, 0, 2.9, sz, sz + 0.035);
  }

  // Beds (ground guests + upper guest + Main Bedroom at 16.8, -9.6)
  const addBed = (cx: number, hz: number, y: number, w = 1.9, l = 2.1, dir = 1) => {
    const z0 = Math.min(hz, hz + dir * l);
    const z1 = Math.max(hz, hz + dir * l);
    addBox(mats.oakh, cx - w * 0.5 - 0.06, cx + w * 0.5 + 0.06, y + 0.08, y + 0.3, z0, z1);
    const headZ0 = Math.min(hz - 0.12 * dir, hz);
    const headZ1 = Math.max(hz - 0.12 * dir, hz);
    addBox(mats.oakh, cx - w * 0.5 - 0.48, cx + w * 0.5 + 0.48, y, y + 1.05, headZ0, headZ1);
    addBox(mats.linen, cx - w * 0.5, cx + w * 0.5, y + 0.3, y + 0.52, z0, z1);
    const pZ0 = Math.min(hz + 0.12 * dir, hz + 0.55 * dir);
    const pZ1 = Math.max(hz + 0.12 * dir, hz + 0.55 * dir);
    addBox(mats.linen, cx - w * 0.5 + 0.1, cx - 0.06, y + 0.52, y + 0.66, pZ0, pZ1);
    addBox(mats.linen, cx + 0.06, cx + w * 0.5 - 0.1, y + 0.52, y + 0.66, pZ0, pZ1);
  };
  addBed(-20.4, -15.15, 0);
  addBed(-12.2, -15.15, 0);
  addBed(7.4, -9.65, 3.5);
  addBed(7.6, 1.85, 3.5, 1.8, 2.1, -1);
  addBed(16.8, -9.6, 3.5, 2.2, 2.2, 1);

  // Main Bedroom oak bench, vertical oak headboard batten wall & sheer curtains (walk2-06.webp)
  addBox(mats.oakh, 15.9, 17.7, 3.86, 3.94, -7.05, -6.6);
  addBox(mats.oakh, 16.05, 16.12, 3.5, 3.86, -7.0, -6.65);
  addBox(mats.oakh, 17.48, 17.55, 3.5, 3.86, -7.0, -6.65);
  // Bathtubs
  addGeo(mats.ceramic, makeTubGeo(12.2, -1.2, 3.5));
  addGeo(mats.ceramic, makeTubGeo(-16.2, -13.4, 0));
  // Indoor pool housing & sheer window drapes in bedroom
  addBox(mats.stone, 9.2, 14.2, -1.2, -0.01, -2.9, -0.4);
  for (let i = 0; i < 6; i++) {
    const cx = 20.12;
    const zPos = -9.3 + i * 0.18;
    addBox(mats.sheer, cx - 0.04, cx + 0.04, 3.52, 6.66, zPos, zPos + 0.14);
  }
  addBox(mats.sheer, 20.08, 20.18, 3.52, 6.66, -3.55, -2.35);

  // -------------------------------------------------------------------------
  // 6. OUTDOOR TERRACES, POOLS, STEPS & LAKEFRONT TIMBER JETTY
  // -------------------------------------------------------------------------
  // Limestone Terrace plinth around pool (-25.4..16.4, z = 3.4..13.2) minus infinity pool hole (-20..-7, z = 7.2..11.2)
  addBox(mats.limestone, -25.4, -20.0, -0.55, -0.03, 3.4, 13.2, 0.22);
  addBox(mats.limestone, -7.0, -4.18, -0.55, -0.03, 3.4, 13.2, 0.22);
  addBox(mats.limestone, -20.0, -7.0, -0.55, -0.03, 3.4, 7.2, 0.22);
  addBox(mats.limestone, -20.0, -7.0, -0.55, -0.03, 11.2, 13.2, 0.22);
  addBox(mats.limestone, -4.18, 4.18, -0.55, -0.03, 8.21, 13.2, 0.22);
  addBox(mats.limestone, 4.18, 16.4, -0.55, -0.03, 3.4, 13.2, 0.22);
  // Courtyard paving slabs around Courtyard plunge pool (-15.4..-11.4, -9.2..-5.2) & tree soil bed (-9.4..-5.8, -9.4..-5.4)
  addBox(mats.limestone, -20.6, -15.4, -0.4, -0.03, -11.1, -3.2, 0.25);
  addBox(mats.limestone, -15.4, -5.8, -0.4, -0.03, -11.1, -9.4, 0.25);
  addBox(mats.limestone, -15.4, -9.4, -0.4, -0.03, -5.4, -3.2, 0.25);
  addBox(mats.limestone, -11.4, -9.4, -0.4, -0.03, -9.4, -5.4, 0.25);
  addBox(mats.limestone, -9.4, -4.5, -0.4, -0.03, -5.4, -3.2, 0.25);
  addBox(mats.limestone, -5.8, -4.5, -0.4, -0.03, -11.1, -5.4, 0.25);
  addBox(mats.soil, -9.4, -5.8, -0.4, -0.05, -9.4, -5.4);
  // Pool basins (so translucent water sits over crisp dark stone basins)
  addBox(mats.stone, -20.2, -6.8, -1.9, -1.2, 7.0, 11.4);
  addBox(mats.stone, -15.4, -11.4, -0.45, -0.35, -9.2, -5.2);

  // 5 Wide Concrete Lakeside Steps (-6..6, descending z = 13.2..15.7)
  for (let i = 0; i < 5; i++) {
    addBox(mats.limestone, -6.0, 6.0, -0.55 - 0.2 * (i + 1) - 0.6, -0.03 - 0.2 * (i + 1), 13.2 + i * 0.5, 13.7 + i * 0.5, 0.25);
  }
  // 6 Steel pier pilings under Lake Jetty
  for (const px of [-2.1, 2.1]) {
    for (const pz of [17, 19.5, 22]) {
      addGeo(mats.steel, makeCylGeo(px, pz, -3.6, -1.1, 0.09, 14));
    }
  }
  // Arrival concrete terrace & north stepping pavers
  addBox(mats.limestone, 15.05, 24.0, -0.2, -0.05, -9.5, 2.8, 0.22);
  addBox(mats.oakh, -20.4, -19.9, 0, 0.42, -9.6, -5.0); // courtyard bench
  // Exterior patio dining table + 4 pool loungers
  addBox(mats.greywood, 7.2, 11.6, 0.695, 0.74, 5.6, 6.7);
  addBox(mats.greywood, 7.45, 7.51, -0.03, 0.7, 5.7, 6.6);
  addBox(mats.greywood, 11.29, 11.35, -0.03, 0.7, 5.7, 6.6);
  for (const lx of [-19, -17.6, -12.4, -11]) {
    addBox(mats.greywood, lx, lx + 0.72, 0.22, 0.3, 5.0, 6.8);
  }

  // Merge all geometry buckets into efficient shadow-casting meshes
  for (const [mat, list] of buckets.entries()) {
    const merged = mergeGeometries(list, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    const isGlass = mat === mats.glass || mat === mats.sheer;
    mesh.castShadow = !isGlass;
    mesh.receiveShadow = !isGlass;
    root.add(mesh);
    list.forEach((g) => g.dispose());
  }

  // -------------------------------------------------------------------------
  // 7. TRUE GPU INSTANCED ARCHITECTURAL DETAILS (THREE.InstancedMesh)
  // -------------------------------------------------------------------------
  const addInstancedBoxes = (mat: THREE.Material, transforms: { pos: [number, number, number]; scale: [number, number, number]; rotX?: number }[], cast = true) => {
    const base = new THREE.BoxGeometry(1, 1, 1);
    const inst = new THREE.InstancedMesh(base, mat, transforms.length);
    const dummy = new THREE.Object3D();
    transforms.forEach((t, i) => {
      dummy.position.set(t.pos[0], t.pos[1], t.pos[2]);
      dummy.scale.set(t.scale[0], t.scale[1], t.scale[2]);
      dummy.rotation.set(t.rotX ?? 0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = cast;
    inst.receiveShadow = true;
    root.add(inst);
    return inst;
  };

  // Instanced #1: 53 Standing-seam Zinc roof ribs along the 23.7m pitched hall
  const ribPitchAngle = Math.atan2(10.45 - 4.95, 4.55); // ~50.4 deg
  const slopeLen = Math.hypot(4.55, 10.45 - 4.95);
  const ribTransforms: { pos: [number, number, number]; scale: [number, number, number]; rotZ: number }[] = [];
  const ribDummy = new THREE.Object3D();
  for (let i = 0; i < 53; i++) {
    const rz = -15.4 + i * 0.45;
    ribTransforms.push(
      { pos: [-2.27, 7.72, rz], scale: [slopeLen, 0.045, 0.032], rotZ: ribPitchAngle },
      { pos: [2.27, 7.72, rz], scale: [slopeLen, 0.045, 0.032], rotZ: -ribPitchAngle }
    );
    // Vertical wall seams on West/East zinc sidewalls
    if (rz < -3.25 && rz > -10.95) ribTransforms.push({ pos: [-4.515, 4.1, rz], scale: [0.03, 1.8, 0.032], rotZ: 0 });
    else if (rz > 3.55 || rz < -15.4) ribTransforms.push({ pos: [-4.515, 2.4, rz], scale: [0.03, 5.2, 0.032], rotZ: 0 });
    ribTransforms.push({ pos: [4.515, 4.1, rz], scale: [0.03, 1.8, 0.032], rotZ: 0 });
  }
  const ribGeo = new THREE.BoxGeometry(1, 1, 1);
  const ribInst = new THREE.InstancedMesh(ribGeo, mats.zinc, ribTransforms.length);
  ribTransforms.forEach((t, i) => {
    ribDummy.position.set(t.pos[0], t.pos[1], t.pos[2]);
    ribDummy.scale.set(t.scale[0], t.scale[1], t.scale[2]);
    ribDummy.rotation.set(0, 0, t.rotZ);
    ribDummy.updateMatrix();
    ribInst.setMatrixAt(i, ribDummy.matrix);
  });
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.castShadow = true;
  ribInst.receiveShadow = true;
  root.add(ribInst);

  // Instanced #2: 46 Weathered Greywood Jetty Planks + 10 North Entry Stepping Stones
  const plankItems = Array.from({ length: 46 }, (_, i) => ({
    pos: [0, -1.085, 15.875 + i * 0.16] as [number, number, number],
    scale: [4.8, 0.07, 0.148] as [number, number, number],
  }));
  addInstancedBoxes(mats.greywood, plankItems);
  addInstancedBoxes(
    mats.limestone,
    Array.from({ length: 10 }, (_, i) => ({
      pos: [0, -0.09, -16.65 - i * 1.3] as [number, number, number],
      scale: [3.2, 0.1, 1.1] as [number, number, number],
    }))
  );

  // Instanced #3: 53 Gallery Vertical Steel Balusters + 51 Balcony Pickets + 20 Cedar Window Fins + 35 Headboard Battens
  addInstancedBoxes(
    mats.steel,
    [
      ...Array.from({ length: 53 }, (_, i) => ({ pos: [-4.094 + i * 0.13, 4.005, -3.0] as [number, number, number], scale: [0.014, 1.01, 0.012] as [number, number, number] })),
      ...Array.from({ length: 51 }, (_, i) => ({ pos: [13.406 + i * 0.13, 4.005, 2.14] as [number, number, number], scale: [0.014, 0.91, 0.016] as [number, number, number] })),
    ]
  );
  addInstancedBoxes(
    mats.cedar,
    Array.from({ length: 20 }, (_, i) => ({
      pos: [8.02 + i * 0.1, 5.1, 2.16] as [number, number, number],
      scale: [0.04, 2.36, 0.08] as [number, number, number],
    }))
  );
  addInstancedBoxes(
    mats.oak,
    Array.from({ length: 35 }, (_, i) => {
      const bx = 13.315 + i * 0.2;
      const inBand = bx > 14.3 && bx < 19.1;
      const top = inBand ? 5.18 : 6.68;
      return {
        pos: [bx, (3.5 + top) * 0.5, -9.67] as [number, number, number],
        scale: [0.186, top - 3.5, 0.04] as [number, number, number],
      };
    })
  );

  // Instanced #4: Colored Library Book Volumes (~160 books)
  const bookItems: { pos: [number, number, number]; scale: [number, number, number]; color: string }[] = [];
  const palette = ["#8a7e6e", "#5b554e", "#b8aa96", "#42464b", "#9b4a33", "#c4b6a1"];
  let bSeed = 17;
  const bRand = () => {
    bSeed = (bSeed * 16807) % 2147483647;
    return bSeed / 2147483647;
  };
  for (const by of [0.335, 0.785, 1.235, 1.685, 2.135]) {
    for (let z = -2.82; z < 1.46; z += 0.048) {
      if (bRand() > 0.76) continue;
      const bh = 0.21 + bRand() * 0.13;
      bookItems.push({
        pos: [-17.27 + bRand() * 0.04, by + bh * 0.5, z],
        scale: [0.24, bh, 0.036],
        color: palette[Math.floor(bRand() * palette.length)],
      });
    }
  }
  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const bookInst = new THREE.InstancedMesh(bookGeo, bookMat, bookItems.length);
  const bDummy = new THREE.Object3D();
  const bColor = new THREE.Color();
  bookItems.forEach((b, i) => {
    bDummy.position.set(b.pos[0], b.pos[1], b.pos[2]);
    bDummy.scale.set(b.scale[0], b.scale[1], b.scale[2]);
    bDummy.updateMatrix();
    bookInst.setMatrixAt(i, bDummy.matrix);
    bookInst.setColorAt(i, bColor.set(b.color));
  });
  bookInst.instanceMatrix.needsUpdate = true;
  if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
  root.add(bookInst);

  // -------------------------------------------------------------------------
  // 8. EMISSIVE ARCHITECTURAL FIXTURES & PRACTICAL LIGHTS
  // -------------------------------------------------------------------------
  const emissiveMeshes: THREE.Mesh[] = [];
  const practicalLights: THREE.PointLight[] = [];

  // Hearth Fire Flame & Glowing Bed
  const flameGroup = new THREE.Group();
  flameGroup.position.set(-5.0, 0.52, 0.6);
  const emberBed = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.35), mats.flame);
  flameGroup.add(emberBed);
  for (let f = 0; f < 5; f++) {
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 7), mats.flame);
    tongue.position.set((f % 2 === 0 ? -0.05 : 0.05), 0.14, -0.45 + f * 0.22);
    flameGroup.add(tongue);
  }
  root.add(flameGroup);

  const hearthLight = new THREE.PointLight("#ff8a3c", 28, 16, 1.7);
  hearthLight.position.set(-4.35, 0.95, 0.6);
  root.add(hearthLight);

  // Pendant Spheres: 3 in Double-Height Great Hall + 3 in Dining Room + Kitchen linear bar + 2 Bedside Cylinders
  const addGlobePendant = (x: number, y: number, z: number, r: number, cordTop: number, banded = false) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Math.max(0.1, cordTop - y), 8), mats.steel);
    stem.position.set(x, (cordTop + y) * 0.5, z);
    root.add(stem);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mats.lampGlow);
    bulb.position.set(x, y, z);
    root.add(bulb);
    emissiveMeshes.push(bulb);

    if (banded) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.006, r + 0.006, 0.025, 24), mats.steel);
      band.position.set(x, y, z);
      root.add(band);
    }
  };

  addGlobePendant(-1.0, 6.1, 1.2, 0.34, 9.0);
  addGlobePendant(-0.2, 6.8, 2.2, 0.34, 9.6);
  addGlobePendant(-1.5, 7.2, 0.2, 0.32, 8.8);
  addGlobePendant(-15.6, 2.17, 0.12, 0.21, 3.2, true);
  addGlobePendant(-14.2, 2.17, 0.12, 0.21, 3.2, true);
  addGlobePendant(-12.8, 2.17, 0.12, 0.21, 3.2, true);

  // Linear Kitchen Pendant
  const kitchenBar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.032, 0.05), mats.lampGlow);
  kitchenBar.position.set(-8.6, 2.21, 0.2);
  root.add(kitchenBar);
  emissiveMeshes.push(kitchenBar);

  // Bedroom Bedside Cylindrical Pendants
  for (const bx of [15.45, 18.15]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.7, 6), mats.steel);
    cord.position.set(bx, 5.85, -9.25);
    root.add(cord);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16), mats.steel);
    shade.position.set(bx, 4.89, -9.25);
    root.add(shade);
    const diff = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), mats.lampGlow);
    diff.position.set(bx, 4.77, -9.25);
    root.add(diff);
    emissiveMeshes.push(diff);
  }

  const lightSpecs: [number, number, number, number, number, string][] = [
    [-0.5, 5.6, 1.2, 16, 22, "#ffd4a3"], // Great Hall chandelier glow
    [-0.5, 2.7, -0.6, 5.2, 13, "#ffd6ad"], // Great Hall soft bounce away from soffit beam
    [0.0, 2.6, -11.5, 8.5, 14, "#ffd6ad"], // North Entrance hall
    [-14.2, 2.15, 0.12, 10, 13, "#ffe0bd"], // Dining globe glow
    [-8.6, 2.15, 0.2, 10, 13, "#ffe4c4"], // Kitchen island
    [-19.8, 2.7, 0.3, 9, 13, "#ffd8ad"], // Library warm wash
    [16.8, 5.15, -5.2, 10, 15, "#ffd8ad"], // Main Bedroom mid-air ambient wash (no ceiling hotspot)
    [8.2, 5.15, -1.2, 8.5, 13, "#ffd6ad"], // South Upper Bedroom
    [9.8, 2.6, -1.4, 8.5, 13, "#ffd2a6"], // Indoor Pool Room
    [-14.0, 0.5, -7.2, 4.5, 10, "#99d6db"], // Subtle Courtyard Pool uplight
  ];
  for (const [lx, ly, lz, intensity, dist, hex] of lightSpecs) {
    const p = new THREE.PointLight(hex, intensity, dist, 1.6);
    p.position.set(lx, ly, lz);
    root.add(p);
    practicalLights.push(p);
  }

  return {
    root,
    flameGroup,
    hearthLight,
    emissiveMeshes,
    practicalLights,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
        }
      });
      bookMat.dispose();
    },
  };
}
