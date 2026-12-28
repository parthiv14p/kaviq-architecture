import { BRAND } from "./brand";

/**
 * Practice profile & portfolio content fed directly from BRAND and CMS.
 */
export const studio = {
  name: BRAND.shortName,
  fullName: BRAND.fullName,
  city: BRAND.tagline,
  email: BRAND.email,
  website: BRAND.website,
  phone: BRAND.phoneDisplay,
  address: BRAND.address,
  instagram: BRAND.instagram,
  igHandle: BRAND.igHandle,
  linkedin: BRAND.linkedin,
  about: BRAND.about,
};

export const figures: { value: number; label: string }[] = [
  { value: 12, label: "Years in practice" },
  { value: 34, label: "Architectural commissions" },
  { value: 18, label: "Thousand m² shaped" },
  { value: 1, label: "Shared 3D model per work" },
];

export type Project = {
  slug: string;
  title: string;
  type: string;
  location: string;
  year: string;
  area: string;
  status: string;
  line: string;
  intro: string;
  concept: string;
  process: string;
  materials: { name: string; note: string; tone: string }[];
  planNote: string;
  sectionNote: string;
  alts: { hero: string; second: string };
  images?: {
    hero?: string;
    heroInk?: string;
    alt?: string;
    plan?: string;
    sec?: string;
  };
  compare?: {
    beforeLabel?: string;
    afterLabel?: string;
    beforeImg?: string;
    afterImg?: string;
  };
};

/** Selected studio works and architectural dossiers. */
export const projects: Project[] = [
  {
    slug: "courtyard",
    title: "Courtyard House",
    type: "Residential",
    location: "Lakeshore Sanctuary",
    year: "2026",
    area: "420 m²",
    status: "Built Commission",
    line: "One long roof, one tree, and the rooms arranged around its shade.",
    intro:
      "The house is a single concrete roof held low over the ground. A square is cut from it, and a tree grows through the opening.",
    concept:
      "Every room looks at the courtyard before it looks at the landscape. The day can be read from where the tree's shadow falls.",
    process:
      "The plan began as a wall with a garden behind it. Moving the garden to the middle removed the need for corridors.",
    materials: [
      { name: "Board-marked concrete", note: "Roof and walls", tone: "#b9b2a6" },
      { name: "Oiled oak", note: "Screens and lining", tone: "#a98a63" },
      { name: "Still water", note: "Pool along the south edge", tone: "#39433f" },
    ],
    planNote: "Living rooms to the left, bedrooms to the right, the courtyard between.",
    sectionNote: "The upper room sits over the bedrooms and looks across the roof.",
    alts: {
      hero: "Low concrete house with a wide flat roof, a tree rising through its courtyard and a dark pool in front",
      second: "Living room with an oak table, looking towards a tree growing through an opening in the roof",
    },
    compare: {
      beforeLabel: "Architectural Line Study",
      afterLabel: "Built Courtyard View",
    },
  },
  {
    slug: "reading",
    title: "Reading Room",
    type: "Institutional",
    location: "Cultural District",
    year: "2025",
    area: "1,180 m²",
    status: "Civic Commission",
    line: "Seventeen deep fins turn hard sunlight into light you can read by.",
    intro:
      "A public library with one great room. The front is a row of concrete fins, deep enough that direct sun reaches the floor but never the page.",
    concept:
      "Books line the shaded wall and readers sit in the middle, so the building works like a lens between the two.",
    process:
      "Fin depth was tested against the sun angle first. The spacing of the shelves, tables and lamps then followed the same measure.",
    materials: [
      { name: "Pale concrete", note: "Fins, floors and steps", tone: "#cfc8bb" },
      { name: "Smoked oak", note: "Tables and stools", tone: "#6b513a" },
      { name: "Clear glass", note: "Behind the fins", tone: "#9aa3a0" },
    ],
    planNote: "Shelves along the back, tables down the middle, fins across the front.",
    sectionNote: "A gallery runs above the lower shelves. Roof lights open over the tables.",
    alts: {
      hero: "Tall library front made of seventeen pale concrete fins above a flight of wide steps",
      second: "Double-height reading room with a wall of books, long tables and timber beams under a roof light",
    },
    compare: {
      beforeLabel: "Solar Fin Section Elevation",
      afterLabel: "Finished Public Facade",
    },
  },
  {
    slug: "stairhall",
    title: "Stair Hall",
    type: "Interior",
    location: "Private Gallery",
    year: "2025",
    area: "260 m²",
    status: "Completed Interior",
    line: "A single flight of oak in a room made for daylight.",
    intro:
      "The hall joins two floors of a gallery. It holds one stair, one bench and a line of sky.",
    concept:
      "Light enters only at the back wall, so people walk up towards brightness. The wall becomes the clock.",
    process:
      "The balustrade and the steps were drawn as one solid piece, then cut away until only what the hand and foot need was left.",
    materials: [
      { name: "Fair-faced concrete", note: "Walls and floor", tone: "#c4bcae" },
      { name: "Solid oak", note: "Stair and balustrade", tone: "#8a6c49" },
      { name: "Limestone", note: "Plinth and sculpture", tone: "#a9a092" },
    ],
    planNote: "The stair follows the back wall and leaves the floor open.",
    sectionNote: "The roof stops short of the wall and lets the sky in.",
    alts: {
      hero: "Tall concrete room with a solid oak stair climbing the back wall under a strip of daylight",
      second: "Close view of the oak balustrade and steps against a sunlit concrete wall",
    },
    compare: {
      beforeLabel: "Joinery & Skylight Line Study",
      afterLabel: "Installed Oak & Concrete Hall",
    },
  },
  {
    slug: "vault",
    title: "Vault Lodge",
    type: "Hospitality",
    location: "Coastal Peninsula",
    year: "2026",
    area: "640 m²",
    status: "Hospitality Retreat",
    line: "Five earth vaults, five rooms, one long view of water.",
    intro:
      "A small lodge where each guest room is a vault. The thick shells stay cool through the day and give back warmth at night.",
    concept:
      "The arch frames the same view five times, a little differently each time. Deep porches keep the glass in shade.",
    process:
      "One vault was drawn at full size and walked through with string. Its width came from a bed, a chair and room to pass.",
    materials: [
      { name: "Earth render", note: "Vaults, inside and out", tone: "#c9ae8c" },
      { name: "Dark timber", note: "Window frames and benches", tone: "#5f4936" },
      { name: "Raw linen", note: "Beds and curtains", tone: "#d9d2c4" },
    ],
    planNote: "Five equal rooms linked along the back, each with its own porch.",
    sectionNote: "Neighbouring vaults lean on each other and share a wall.",
    alts: {
      hero: "Five earth-coloured vaults in a row beside a long pool in evening light",
      second: "Inside a vaulted earth room, looking past the bed to an arched window and water",
    },
    compare: {
      beforeLabel: "Structural Arch Elevation",
      afterLabel: "Dusk Reflection Over Pool",
    },
  },
];

/** Core disciplines offered by the practice. */
export const services = [
  { name: "Architectural Design", text: "From first sketch to finished building, led by the same people throughout.", gives: "Concept, planning drawings, construction drawings, site visits", img: "courtyard-hero" },
  { name: "Interior Architecture", text: "Rooms shaped from the inside: light, joinery, surfaces and the way you move.", gives: "Room layouts, joinery drawings, material and lighting schedules", img: "stairhall-hero" },
  { name: "Residential Architecture", text: "Houses that fit a family's days as closely as they fit the site.", gives: "Site study, house design, detailed drawings", img: "courtyard-alt" },
  { name: "Commercial Architecture", text: "Workplaces and shops that are clear to use and calm to be in.", gives: "Feasibility study, building design, tenant layouts", img: "reading-hero" },
  { name: "Master Planning", text: "Streets, courts and gardens arranged before any single building.", gives: "Site strategy, phasing plan, design guidelines", img: "model-library" },
  { name: "Space Planning", text: "Finding the room you already have.", gives: "Measured survey, layout options, furniture plan", img: "reading-alt" },
  { name: "3D Visualisation", text: "Images honest enough to make decisions from.", gives: "Still images, walkthroughs, sun studies", img: "vault-hero" },
  { name: "Renovation and Restoration", text: "Careful work on buildings that have already earned their place.", gives: "Condition survey, repair drawings, new insertions", img: "detail" },
  { name: "Landscape Design", text: "The ground, the shade and the way in.", gives: "Planting plan, levels, outdoor details", img: "vault-alt" },
];

export const enquiryTypes = ["Residential", "Commercial", "Hospitality", "Interior", "Institutional", "Landscape", "Something else"];
export const timelines = ["As soon as possible", "Within 6 months", "6 to 12 months", "More than a year away", "Not sure yet"];
