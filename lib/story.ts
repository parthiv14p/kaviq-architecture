import gsap from "gsap";
import type { Pic, Shot, View } from "./film";

/** Chapters of the page that move the film. The last one comes back to the first picture. */
export const CHAPTERS = ["hero", "plans", "axo", "elevations", "section", "rooms", "closing"] as const;
export const END = 6; // the closing chapter starts here

type Spot = { wide: [number, number]; tall: [number, number] };
type Scene = {
  shot: Shot; /** track that moves the camera */ move?: "build" | "rise" | "axo" | "sec";
  /** when the line sweeps this scene in, on the story clock */ cut?: [number, number];
  /** or: when we arrive in it by flying through the scene before */ fly?: [number, number];
  /** where we fly to at the end of this scene, when, and how far in */ exit?: Spot & { time: [number, number]; zoom: number };
  /** which room this is */ room?: number;
};
/** One list, in order. A new scene is uncovered by a line that crosses the screen, or entered through an opening in the last one. */
export const SCENES: Scene[] = [
  { shot: "build", move: "build" }, // a pencil drawing that turns into the house
  { shot: "rise", move: "rise", cut: [0.46, 0.4601] }, // the same picture, now with a camera that can fly
  { shot: "plan2", cut: [1.18, 1.27] },
  { shot: "plan1", cut: [1.56, 1.65] },
  { shot: "axo", move: "axo", cut: [2, 2.09] },
  { shot: "ink0", cut: [3, 3.06] }, { shot: "elev0", cut: [3.08, 3.16] },
  { shot: "ink1", cut: [3.24, 3.31] }, { shot: "elev1", cut: [3.33, 3.41] },
  { shot: "ink2", cut: [3.49, 3.56] }, { shot: "elev2", cut: [3.58, 3.66] },
  { shot: "ink3", cut: [3.74, 3.81] }, { shot: "elev3", cut: [3.83, 3.91] },
  // into the section, through the hall, the doorway by the fire, the table, the glass, the courtyard
  { shot: "sec", move: "sec", cut: [4, 4.07], exit: { time: [4.94, 5.1], zoom: 8, wide: [0.527, 0.562], tall: [0.53, 0.512] } },
  { shot: "walk0", room: 0, fly: [5.035, 5.1], exit: { time: [5.26, 5.38], zoom: 7, wide: [0.38, 0.66], tall: [0.38, 0.55] } },
  { shot: "walk1", room: 1, fly: [5.325, 5.38], exit: { time: [5.53, 5.64], zoom: 5, wide: [0.08, 0.46], tall: [0.07, 0.48] } },
  { shot: "walk3", room: 2, fly: [5.59, 5.64] },
  { shot: "walk2", room: 3, cut: [5.8, 5.86] },
];
/** Moments when a room stands still long enough to read: in, out. */
export const ROOMS: [number, number][] = [[5.1, 5.27], [5.38, 5.54], [5.64, 5.79], [5.85, 6.01]];
/** The drawn floor plans lie over the pictures: when the line lays them down, and when it takes them away. */
export const DRAWN = { first: { lay: [1.35, 1.44], lift: [1.56, 1.65] }, ground: { lay: [1.7, 1.79], lift: [2, 2.09] } } as const;

export type Track = { build: number; rise: number; axo: number; sec: number; first: number; ground: number; site: number; layers: number; levels: number; climate: number; cut: number[]; exit: number[]; walk: number[]; lens: number; back: number; word: number; zoom: number };
export const start = (): Track => ({ build: 0, rise: 0, axo: 0, sec: 0, first: 1, ground: 1, site: 0, layers: 0, levels: 0, climate: 0, zoom: 1.03, back: 1, word: 0, cut: SCENES.map(() => 1), exit: SCENES.map(() => 0), walk: [0, 0, 0, 0], lens: 1 });

/** GSAP plays every number on one timeline. Scrolling is its clock: one unit for each chapter. */
export function buildStory(s: Track) {
  Object.assign(s, start());
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const sweep = "power1.inOut", span = (r: readonly [number, number]) => r[1] - r[0];
  tl.to(s, { zoom: 1, duration: 0.3, ease: "power1.out" }, 0)
    .to(s, { lens: 0, duration: 0.025 }, 0.005)
    .to(s, { build: 6 / 9, duration: 0.185 }, 0.025)
    // finished at sunrise. Then its first day passes: morning, midday, dusk
    .to(s, { build: 7 / 9, duration: 0.035 }, 0.21).to(s, { build: 8 / 9, duration: 0.045, ease: "sine.inOut" }, 0.27).to(s, { build: 1, duration: 0.05, ease: "sine.inOut" }, 0.335)
    .to(s, { back: 0, duration: 0.195, ease: "sine.inOut" }, 0.02) // the camera steps back while the house goes up
    .to(s, { word: 1, duration: 0.12, ease: "power2.out" }, 0.29)
    .to(s, { rise: 1, duration: 0.5, ease: "sine.inOut" }, 0.461).to(s, { word: 0, duration: 0.05, ease: "power1.in" }, 0.425)
    .to(s, { site: 1, duration: 0.11 }, 0.96).to(s, { site: 0, duration: 0.03 }, 1.15)
    .to(s, { axo: 1, duration: 0.6, ease: "sine.inOut" }, 2.12)
    .to(s, { layers: 1, duration: 0.12 }, 2.7).to(s, { layers: 0, duration: 0.03 }, 2.96)
    .to(s, { sec: 1, duration: 0.42 }, 4.09)
    .to(s, { levels: 1, duration: 0.1 }, 4.52).to(s, { climate: 1, duration: 0.13 }, 4.7)
    .to(s, { levels: 0, climate: 0, duration: 0.03 }, 4.92);
  SCENES.forEach((c, i) => {
    const on = c.cut ?? c.fly; if (on) tl.to(s.cut, { [i]: 0, duration: span(on), ease: c.cut ? sweep : "none" }, on[0]);
    if (c.exit) tl.to(s.exit, { [i]: 1, duration: span(c.exit.time), ease: "power2.in" }, c.exit.time[0]);
    if (c.room !== undefined) { const t0 = on![0]; tl.to(s.walk, { [c.room]: 1, duration: ROOMS[c.room][0] + 0.075 - t0, ease: "sine.out" }, t0); }
  });
  for (const k of ["first", "ground"] as const) tl.to(s, { [k]: 0, duration: span(DRAWN[k].lay), ease: sweep }, DRAWN[k].lay[0]);
  tl.to(s, {}, END);
  return tl;
}

import type { Weather } from "./daylight";
/** What the film shows at a moment of the story. sway: the visitor's own movement, right and up, -1 to 1. hour: 0 morning, 1 midday, 2 dusk, 3 night, for the closing view. */
export function view(t: number, s: Track, sway: [number, number], tall: boolean, hour = 2, weather: Weather = "clear"): View {
  const [x, y] = sway;
  if (t > END) {
    const q = t - END, hero: Pic = { shot: "day", at: hour / 3, life: { depth: "hero", cam: [x, y * 0.4, 0.2 + q * 0.7], water: 1, mist: weather === "mist" ? 1.45 : weather === "rain" ? 0.85 : 0.7, fire: 0, dust: weather === "rain" ? 0.15 : 1, rain: weather === "rain" ? 1 : 0 } };
    return { left: hero, right: hero, split: 0, fade: 1, zoom: 1.03, shade: [1, 1] };
  }
  let i = 0; while (i + 1 < SCENES.length && s.cut[i + 1] < 1) i++;
  const pic = (n: number): Pic => {
    const c = SCENES[n], p: Pic = { shot: c.shot, at: c.move ? s[c.move] : 0 };
    if (c.shot === "build" || (c.shot === "rise" && s.rise < 0.02)) {
      const calmDown = 1 - s.rise * 50, lit = Math.min(1, Math.max(0, (s.build * 9 - 5) / 2)), whole = s.build > 0.06 && s.build < 0.68 ? 0.55 : 1; // while walls are missing, lean less
      p.life = { depth: "hero", cam: [x * 1 * whole * calmDown, y * 0.5 * whole * calmDown, s.back * 3.1], water: (0.35 + 0.65 * lit) * calmDown, mist: lit * calmDown, fire: 0, dust: lit * calmDown, word: s.word };
    }
    if (c.room !== undefined) {
      const w = s.walk[c.room], rest = Math.min(1, Math.max(0, (w - 0.985) / 0.015)); // we walk in on real frames, then stand still and only sway
      p.at = w; p.life = { depth: c.shot as "walk0", cam: [x * 0.03 * rest, y * 0.015 * rest, 0], water: rest, mist: 0, fire: c.room === 0 ? rest : 0, dust: c.room === 2 ? 0.35 : 1 };
    }
    if (c.fly) p.zoom = 1 + 0.32 * s.cut[n] ** 2;
    if (c.exit && s.exit[n] > 0) { p.zoom = (p.zoom ?? 1) * c.exit.zoom ** s.exit[n]; p.about = c.exit[tall ? "tall" : "wide"]; p.rush = 0.55 * s.exit[n]; }
    return p;
  };
  const c = SCENES[i], l = Math.max(0, i - 1), dim = (n: number) => (SCENES[n].room !== undefined ? 1 : 0);
  return { left: pic(l), right: pic(i), split: c.fly || !i ? 0 : s.cut[i], fade: c.fly ? 1 - s.cut[i] : 1, zoom: s.zoom, shade: [dim(l), dim(i)] };
}
/** Is the top of the screen paper (dark letters) or a photograph (light letters)? */
export const onPaper = (t: number) => t < 0.115 || (t > 1.4 && t < 1.6) || (t > 1.75 && t < 5.05);
/** Resting points, used instead of continuous movement when reduced motion is on. */
export const RESTS = [0, 0.2, 0.26, 0.32, 0.42, 1.1, 1.32, 1.5, 1.68, 1.86, 2.1, 2.9, 3.07, 3.2, 3.32, 3.45, 3.57, 3.7, 3.82, 3.95, 4.68, 4.9, 5.18, 5.46, 5.7, 5.93, 6.5];
