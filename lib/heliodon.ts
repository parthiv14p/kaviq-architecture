/**
 * Solar geometry helper for the interactive CAD Heliodon.
 * Model coordinate system: +X = East (Sunrise), -X = West (Sunset), -Z = North, +Z = South (Lake).
 */

export type SolarState = {
  /** Hour of day in decimal hours, 6.0 (06:00) to 20.0 (20:00) */
  hour: number;
  /** Solar azimuth in degrees clockwise from North (90° E, 180° S, 270° W) */
  azimuthDeg: number;
  /** Solar altitude above horizon in degrees */
  altitudeDeg: number;
  /** Horizontal shadow shift per metre of building height [dx, dz] in model metres */
  shadowPerMetre: [number, number];
  /** Formatted HH:MM clock */
  clock: string;
  /** Readable daylight phase */
  phase: string;
};

export function computeSolar(hour: number): SolarState {
  const h = Math.max(6, Math.min(20, hour));
  // Normalized day span: 0 at 06:00 (East), 0.5 at 13:00 (Solar Noon South), 1 at 20:00 (West)
  const span = (h - 6) / 14;
  const azimuthDeg = 76 + span * 208; // 76° ENE to 284° WNW
  const altitudeDeg = Math.max(8, 54 * Math.sin(span * Math.PI));

  const azRad = (azimuthDeg * Math.PI) / 180;
  const altRad = (altitudeDeg * Math.PI) / 180;
  // Direction TO the sun in [x, z] where +X=East, -Z=North (+Z=South)
  const sunX = Math.sin(azRad);
  const sunZ = -Math.cos(azRad);
  // Shadow casts AWAY from the sun, scaled by cotangent of altitude (clamped to keep plans readable)
  const lengthFactor = Math.min(3.4, 1 / Math.tan(altRad));
  const shadowPerMetre: [number, number] = [-sunX * lengthFactor, -sunZ * lengthFactor];

  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const clock = `${String(mm === 60 ? hh + 1 : hh).padStart(2, "0")}:${String(mm === 60 ? 0 : mm).padStart(2, "0")}`;
  const phase = h < 9 ? "Morning" : h < 12 ? "Late Morning" : h < 15.5 ? "Midday" : h < 18 ? "Afternoon" : "Dusk";

  return { hour: h, azimuthDeg: Math.round(azimuthDeg), altitudeDeg: Math.round(altitudeDeg), shadowPerMetre, clock, phase };
}

/** Projects a 3D roof box [x0, x1, z0, z1, heightM] onto a 2D shadow hull polygon path string. */
export function castBoxShadow(
  [x0, x1, z0, z1, height]: readonly [number, number, number, number, number],
  [sx, sz]: readonly [number, number]
): string {
  const dx = sx * height;
  const dz = sz * height;
  const base: [number, number][] = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const cast: [number, number][] = base.map(([x, z]) => [x + dx, z + dz]);
  // Convex hull via Andrew's monotone chain over the 8 corners for exact clean shadow polygon
  const pts = [...base, ...cast].sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]));
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = [...lower, ...upper];
  return "M" + hull.map(([x, z]) => `${x.toFixed(2)} ${z.toFixed(2)}`).join("L") + "Z";
}

/** Main Vesper House volumetric blocks for casting CAD solar shadows [x0, x1, z0, z1, heightM] */
export const VESPER_VOLUMES: readonly [number, number, number, number, number][] = [
  [-23.4, -4.5, -15.5, -11.1, 3.5], // North wing
  [-23.4, -20.6, -11.1, -3.2, 3.5], // West gallery link
  [-23.4, -4.5, -3.2, 3.6, 3.5], // South living wing
  [-4.5, 4.5, -15.5, 8.2, 10.4], // Double-height gable hall
  [4.5, 15.0, -9.0, 0.6, 3.2], // East ground wing
  [4.5, 20.6, -10.0, 2.2, 7.0], // Cantilevered cedar bedroom box
];
