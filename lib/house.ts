import { BRAND } from "./brand";

/**
 * The featured residence: every word, room and measurement the scroll story and the board use.
 * Swap this file, lib/plan.json and the pictures in public/film to present another building.
 * Areas and heights are measured from the 3D model.
 */
export const house = {
  name: BRAND.featured.name,
  kind: BRAND.featured.kind,
  line: "A lakeside residence proportioned for daylight, cross-breeze, and multigenerational living.",
  concept: "Three simple shapes stand around a courtyard: a long wing for living, a tall hall for gathering and a timber box for sleeping. Each one is turned to the water, so the evening light reaches every main room.",
};

/** Sheets of the story. at: moment on the timeline (see lib/story.ts) where the sheet is complete. */
export const sheets = [
  { id: "site", tab: "Site", title: "Site plan", text: "Forest behind, water in front. The house takes the narrow strip of rock between them.", fact: "1.4 m", unit: "above the water", from: 0.93, at: 1.13 },
  { id: "first", tab: "First floor", title: "First floor plan", text: "Three bedrooms float over the terrace. The gallery looks down into the hall.", fact: "286 m²", unit: "measured from the model", from: 1.2, at: 1.5 },
  { id: "ground", tab: "Ground floor", title: "Ground floor plan", text: "Living rooms wrap a quiet courtyard. You cross from the forest to the water in one line.", fact: "517 m²", unit: "measured from the model", from: 1.58, at: 1.86 },
  { id: "axo", tab: "Exploded", title: "Exploded view", text: "Lift the roofs and the floors come apart, so you can see how the rooms stack.", fact: "3", unit: "layers", from: 2.03, at: 2.93 },
  { id: "elev0", tab: "Elevations", title: "South elevation", text: "The lake side. Glass from floor to roof.", fact: "46 m", unit: "from end to end", from: 3.02, at: 3.19 },
  { id: "elev1", tab: "", title: "East elevation", text: "The bedroom box reaches out over the arrival court.", fact: "5.6 m", unit: "overhang", from: 3.26, at: 3.44 },
  { id: "elev2", tab: "", title: "North elevation", text: "The forest side. Fewer openings, thicker walls, the front door.", fact: "12.2 m", unit: "to the chimney top", from: 3.51, at: 3.69 },
  { id: "elev3", tab: "", title: "West elevation", text: "One low roof line, then the hall rising behind it.", fact: "23.7 m", unit: "length of the hall", from: 3.76, at: 3.94 },
  { id: "sec", tab: "Section", title: "Section through the fireplace", text: "A blade passes through the house and stops at the hearth.", fact: "9.9 m", unit: "floor to ridge, inside", from: 4.03, at: 4.68 },
] as const;

export type Room = { n: number; name: string; r: [number, number, number, number]; label?: [number, number] };
/** r: x from, x to, z from, z to, in metres on the model */
export const rooms: Record<"g" | "f", Room[]> = {
  g: [
    { n: 1, name: "Entrance hall", r: [-4.18, 4.18, -15.2, -10.4], label: [0, -11.4] },
    { n: 2, name: "Great hall", r: [-4.18, 4.18, -6.05, 6.85], label: [-0.6, -3.9] },
    { n: 3, name: "Kitchen", r: [-11.5, -6.1, -2.9, 3.4], label: [-8.6, 2.5] },
    { n: 4, name: "Dining", r: [-16.95, -11.5, -2.9, 3.4], label: [-14.2, 2.6] },
    { n: 5, name: "Library", r: [-23.1, -17.45, -2.9, 3.4], label: [-20.4, 2.6] },
    { n: 6, name: "Garden walk", r: [-23.1, -20.65, -12.3, -3.2], label: [-21.85, -7.8] },
    { n: 7, name: "Courtyard", r: [-20.55, -4.5, -11.05, -3.2], label: [-17.6, -4.2] },
    { n: 8, name: "Guest room", r: [-23.1, -17.6, -15.2, -12.45], label: [-20.4, -12.85] },
    { n: 9, name: "Guest bath", r: [-17.45, -14.9, -15.2, -12.45] },
    { n: 10, name: "Guest room", r: [-14.75, -9.5, -15.2, -12.45], label: [-12.2, -12.85] },
    { n: 11, name: "Laundry", r: [-9.35, -4.5, -15.2, -12.45], label: [-6.9, -13.7] },
    { n: 12, name: "Music room", r: [-4.18, 0.2, -10.25, -6.2], label: [-2, -6.75] },
    { n: 13, name: "Cinema", r: [8.85, 14.65, -8.65, -3.55], label: [11.75, -4.2] },
    { n: 14, name: "Store", r: [4.5, 8.7, -8.65, -5.6], label: [6.6, -7.1] },
    { n: 15, name: "Pool room", r: [4.5, 14.65, -3.4, 0.25], label: [6.9, -1.5] },
  ],
  f: [
    { n: 16, name: "Gallery", r: [-4.15, 4.15, -9.15, -3], label: [0.9, -6] },
    { n: 17, name: "Study", r: [-4.15, 4.15, -14.95, -9.3], label: [0, -12.2] },
    { n: 18, name: "Open to the hall", r: [-4.18, 4.18, -2.95, 6.85], label: [0, 1.7] },
    { n: 19, name: "Bedroom", r: [4.5, 10.2, -4.6, 1.9], label: [7.5, -3.3] },
    { n: 20, name: "Bedroom", r: [4.5, 10.2, -9.7, -6.2], label: [7.4, -6.7] },
    { n: 21, name: "Dressing", r: [10.35, 13.05, -9.7, -6.2], label: [11.85, -6.75] },
    { n: 22, name: "Bath", r: [10.35, 13.05, -4.6, 1.9], label: [11.7, -3.4] },
    { n: 23, name: "Main bedroom", r: [13.2, 20.3, -9.7, 0.8], label: [16.8, -3.4] },
    { n: 24, name: "Balcony", r: [13.35, 20, 0.85, 2.2], label: [16.7, 1.75] },
  ],
};
export const area = (r: Room["r"]) => Math.round((r[1] - r[0]) * (r[3] - r[2]));

/** In walking order. img: picture number in public/film */
export const interiors = [
  { img: 0, word: "Hall", text: "Two floors tall, lined in oak, with the fire at its centre.", alt: "Double-height hall lined in pale oak with a concrete chimney breast, open stair and gallery" },
  { img: 1, word: "Table", text: "Through the door by the fire: kitchen and dining in one long room.", alt: "Dining table and chairs under round lamps, with a kitchen island behind and glass on both sides" },
  { img: 3, word: "Court", text: "Out through the glass. One tree, one pool, and light from every room around it.", alt: "Courtyard at dusk with a still pool, a slender tree and the dark roof of the hall rising behind" },
  { img: 2, word: "Rest", text: "Upstairs, the main bedroom looks into the trees on one side and over the lake on the other.", alt: "Bedroom with a timber headboard wall, sheer curtains and a view into pine trees" },
];

export const moves = [
  { title: "Take the clearing", text: "Build only on the bare rock. The trees and the shore stay as they are." },
  { title: "Lay down the long wing", text: "Low roofs wrap a courtyard and keep the north wind out." },
  { title: "Raise the hall", text: "One steep roof opens to the lake and carries warm air up." },
  { title: "Float the bedrooms", text: "A timber box rests on the wing and shelters the arrival court." },
];

export const materials = [
  { name: "Zinc", use: "Roof and walls of the hall", img: "mat-zinc", spec: "0.8 mm pre-weathered standing-seam quartz zinc", role: "Folded with concealed clips on site to weather evenly over decades." },
  { name: "Cedar", use: "Skin of the bedroom box", img: "mat-cedar", spec: "Vertical Western red cedar boards, brushed natural oil", role: "Cantilevered timber box shields the arrival court and softens into silver-grey." },
  { name: "Concrete", use: "Chimney and garden walls", img: "mat-concrete", spec: "Board-marked cast-in-situ architectural concrete", role: "Anchors the thermal hearth core and plinths above the lakeside bedrock." },
  { name: "Oak", use: "Ceilings, stair and joinery", img: "mat-oak", spec: "Quarter-sawn European oak, matte soap finish", role: "Lines the 9.9 m tall hall, acoustic battens, and custom stair treads." },
  { name: "Limestone", use: "Floors, terrace and steps", img: "mat-limestone", spec: "Honed pale limestone slabs, 40 mm thermal mass bed", role: "Stores low winter sun across the living wing and extends outdoors to the jetty." },
];

/** Build-up at the eaves of the hall, from the rain to the room. d: drawn thickness, not to scale */
export const layers = [
  { name: "Standing-seam zinc", text: "Folded on site, so no screw goes through it.", d: 0.07, fill: "zinc" },
  { name: "Battens and air gap", text: "Moving air dries anything the wind drives in.", d: 0.2, fill: "batten" },
  { name: "Breathable membrane", text: "Stops water. Lets vapour out.", d: 0.05, fill: "membrane" },
  { name: "Wood-fibre insulation", text: "One thick coat with no breaks at the corner.", d: 0.62, fill: "wool" },
  { name: "Solid timber panel", text: "Wall and roof are the same structure.", d: 0.36, fill: "clt" },
  { name: "Service gap", text: "Cables run here, so the panel is never cut.", d: 0.16, fill: "gap" },
  { name: "Oak lining", text: "The face you see and touch.", d: 0.09, fill: "oak" },
];

export const climate = [
  { icon: "sun", name: "Low winter sun", text: "South glass lets it reach the stone floor." },
  { icon: "air", name: "Rising air", text: "Warm air climbs the hall and leaves near the ridge." },
  { icon: "rain", name: "Rain kept on site", text: "Flat roofs hold it, then feed the garden." },
  { icon: "tree", name: "Trees as shelter", text: "The forest breaks the wind on the north side." },
];

/** How the studio works. Edit the words to match your own service. */
export const stages = [
  { title: "Draw it before anyone digs.", text: "We study the rock, the wind and the view, then draw the house around them. You see plans, sections and a model you can walk through.", gives: ["Site study", "Concept drawings", "3D model"], img: "build-00", alt: "Pencil drawing of KaviQ House on its lake shore" },
  { title: "Get the bones right.", text: "Walls and floors go up under scaffolding. We visit at every level and check the work against the drawings.", gives: ["Construction drawings", "Site visits", "Cost checks"], img: "build-04", alt: "KaviQ House half built, with scaffolding around its walls" },
  { title: "Close it, then line it.", text: "Roof, glass and timber keep the weather out. Inside, joinery and stone follow the same lines we drew first.", gives: ["Material samples", "Joinery drawings", "Lighting plan"], img: "build-06", alt: "KaviQ House complete, before the lights are on" },
  { title: "Turn on the lights.", text: "We walk every room with you, settle the last details and hand over the full set of drawings.", gives: ["Final walk-through", "Handover file", "Finished board"], img: "rise-00", alt: "KaviQ House at dusk with warm light in every room" },
];
