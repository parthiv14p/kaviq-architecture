export type CameraPreset = {
  id: string;
  label: string;
  space: string;
  pos: [number, number, number];
  look: [number, number, number];
  hfov: number;
  floor: "ground" | "upper" | "lake";
  refPhoto?: string;
};

/**
 * Exact architectural viewpoints matching render/cams.py & render/film2.py 4K frames
 * so users can walk into the building seamlessly or overlay the 4K studio photo 1:1.
 */
export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: "lake",
    label: "01 · Lakefront Twilight",
    space: "South Elevation across Lake",
    pos: [-15.2, 0.9, 34.4],
    look: [-2.2, 4.3, 0.0],
    hfov: 65,
    floor: "lake",
    refPhoto: "/film/4k/rise-00.webp",
  },
  {
    id: "hall",
    label: "02 · Great Hall",
    space: "Double-Height Hearth & Stair",
    pos: [2.45, 1.6, 6.55],
    look: [-2.6, 2.9, -3.2],
    hfov: 86,
    floor: "ground",
    refPhoto: "/film/4k/walk0-06.webp",
  },
  {
    id: "dining",
    label: "03 · Kitchen & Dining",
    space: "South Living Wing",
    pos: [-16.4, 1.5, 2.9],
    look: [-9.2, 1.25, -1.0],
    hfov: 76,
    floor: "ground",
    refPhoto: "/film/4k/walk1-06.webp",
  },
  {
    id: "court",
    label: "04 · Courtyard",
    space: "Birch Court & Reflection Pool",
    pos: [-19.9, 1.5, -10.4],
    look: [-8.5, 3.4, -4.6],
    hfov: 76,
    floor: "ground",
    refPhoto: "/film/4k/walk3-06.webp",
  },
  {
    id: "bedroom",
    label: "05 · Main Bedroom",
    space: "Cantilevered Cedar Box (Upper Floor)",
    pos: [14.0, 5.1, -1.5],
    look: [17.7, 4.5, -8.2],
    hfov: 76,
    floor: "upper",
    refPhoto: "/film/4k/walk2-06.webp",
  },
  {
    id: "jetty",
    label: "06 · Jetty Pier",
    space: "Boardwalk & Lake Steps",
    pos: [0.0, 0.72, 22.4],
    look: [0.0, 3.8, 0.0],
    hfov: 72,
    floor: "lake",
    refPhoto: "/film/4k/day-01.webp",
  },
];

/** Converts Horizontal FOV (matching Blender's sensor_fit='HORIZONTAL') into Three.js Vertical FOV. */
export function hFovToVFov(hFovDeg: number, aspect: number): number {
  const halfH = (hFovDeg * Math.PI) / 360;
  const vRad = 2 * Math.atan(Math.tan(halfH) / Math.max(0.45, aspect));
  return (vRad * 180) / Math.PI;
}

/** Identifies which named architectural space of KaviQ House the visitor is standing in. */
export function identifySpace(x: number, y: number, z: number): string {
  if (z > 15.6 && Math.abs(x) < 3.2) return "Timber Lake Jetty";
  if (z > 13.0) return "Lakeside Terrace & Steps";
  if (y > 3.25) {
    if (x >= 13.0) return "Main Bedroom & Balcony (75 m²)";
    if (x >= 4.4) return "Upper Cedar Wing (82 m²)";
    return "Upper Gallery & Study (78 m²)";
  }
  if (x >= -20.6 && x <= -4.4 && z >= -11.2 && z <= -3.1) return "Courtyard & Pool (138 m²)";
  if (x >= -4.3 && x <= 4.3 && z >= -6.2) return "Great Hall & Hearth (108 m²)";
  if (x >= -4.3 && x <= 4.3) return "Entrance Hall & Music Room";
  if (x < -4.3 && z >= -3.1) return "Kitchen, Dining & Library (119 m²)";
  if (x > 4.4) return "Pool Room & East Wing (76 m²)";
  return "Northern Forest Clearing";
}
