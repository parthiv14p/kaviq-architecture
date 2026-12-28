/**
 * Single white-label brand & practice configuration.
 * Change this file to rebrand the entire architecture studio website for any client.
 */
export type TeamMember = {
  name: string;
  role: string;
  credential: string;
  bio: string;
  focus: string;
};

export type PracticePillar = {
  code: string;
  title: string;
  metric: string;
  note: string;
};

export type Testimonial = {
  quote: string;
  author: string;
  projectType: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export const BRAND = {
  shortName: "KaviQ",
  fullName: "KaviQ Architecture",
  legalName: "KaviQ Architecture Studio",
  tagline: "Architecture & Spatial Design",
  locationSummary: "Studio by Appointment · Worldwide",
  about:
    "A contemporary architectural practice creating thoughtful, functional and timeless spaces.",
  email: "kaviqstudio17@gmail.com",
  website: "https://kaviqstudio.vercel.app/",
  websiteHost: "kaviqstudio.vercel.app",
  phoneDisplay: "Direct & Remote Consultations",
  /** Set digits with country code (e.g. "919876543210") to enable 1-click WhatsApp brief sending. */
  whatsappNumber: "" as string,
  /** Set a Cal.com or Calendly link (e.g. "https://cal.com/kaviq/intro") to show instant call booking. */
  bookingUrl: "" as string,
  address: "Private Studio & Digital Model Review",
  instagram: "https://instagram.com/kaviq.studio",
  igHandle: "@kaviq.studio",
  linkedin: "https://linkedin.com/company/kaviq-studio",
  retentionPeriod: "two years",
  /** Turn false once a client replaces showcase CGI with photographed built sites. */
  showcaseCreditNote: true,
  accentHex: "#9B3A24",
  featured: {
    name: "KaviQ House",
    kind: "Signature Spatial Study",
    code: "KQ-00",
    elevationTag: "EL +9.9 M",
    datumLabel: "Studio · EL +9.9 M",
    northDatum: "North 0° · Lakeside Rock",
    groundAreaLabel: "517 m² Ground",
    spanLabel: "46.0 M · EL +9.9 M",
    boardPdf: "/board/kaviq-house-board.pdf",
    logoSvg: "/brand/kaviq-house-logo-horizontal.svg",
    plateFilename: "KaviQ-House-4K-Plate.png",
    briefPrefix: "kaviq-spatial-brief",
    ogAlt: "KaviQ Architecture — KaviQ House",
  },
  team: [
    {
      name: "Principal Architect",
      role: "Founding Partner · Spatial Direction",
      credential: "B.Arch · Registered Studio Lead",
      bio: "Leads site reading, massing geometry, section proportions, and natural daylighting across residential and hospitality commissions.",
      focus: "Site Strategy · Climate Section · Client Briefs",
    },
    {
      name: "Technical Partner",
      role: "Detailing, Structure & Execution",
      credential: "M.Arch · Envelope & Tectonics",
      bio: "Translates initial timber, zinc, and stone intentions into millimeter-accurate construction assemblies and site tender packages.",
      focus: "1:5 Wall Assemblies · Joinery · Site Coordination",
    },
    {
      name: "Visualisation & BIM Lead",
      role: "Interactive 3D & Solar Simulation",
      credential: "Real-Time Architecture & Lighting",
      bio: "Builds full-scale optical studies and Heliodon daylight simulations so clients walk through rooms accurately before excavation begins.",
      focus: "4K Daylight Renders · Live Plans · Presentation Boards",
    },
  ] satisfies TeamMember[],
  pillars: [
    {
      code: "01",
      title: "Drawing-First Precision",
      metric: "1:100 → 1:5",
      note: "Every commission resolves structure, thermal breaks, and rainwater shedding before site excavation.",
    },
    {
      code: "02",
      title: "Tested Against Real Sun",
      metric: "06:00 – 20:00",
      note: "Solstice and equinox shadow paths verify overhang depth and passive cooling in every primary room.",
    },
    {
      code: "03",
      title: "Single-Model Clarity",
      metric: "1 BIM Core",
      note: "Plans, sections, quantities, and client walkthroughs come from one live model — no surprise site guesswork.",
    },
    {
      code: "04",
      title: "End-to-End Stewardship",
      metric: "Concept → Handover",
      note: "Consistent senior involvement from schematic sketches through contractor tenders and finish inspections.",
    },
  ] satisfies PracticePillar[],
  testimonials: [
    {
      quote:
        "Walking the winter afternoon shadow study before casting the slab saved two west-wall redesigns and gave us complete certainty on budget.",
      author: "Private Commission",
      projectType: "420 m² Courtyard Residence",
    },
    {
      quote:
        "Their 1:5 eaves and concrete fin packages gave contractors zero ambiguity on site — finish tolerances matched the initial board almost identically.",
      author: "Structural Collaborator",
      projectType: "Timber & Concrete Pavilion",
    },
    {
      quote:
        "Instead of a static slide deck, reviewing the project on an interactive board let our investment partners approve the entire lodge phase in one meeting.",
      author: "Hospitality Founder",
      projectType: "5-Key Lagoon Retreat",
    },
  ] satisfies Testimonial[],
  faqs: [
    {
      question: "How does your design fee and stage billing work?",
      answer:
        "Fees are split clearly across four milestones — Concept Design (20%), Schematic & Heliodon Study (25%), Good-for-Construction Drawings & BOQ (35%), and Periodic Site Review (20%) — tailored to built area and scope.",
    },
    {
      question: "Do you work outside your home city or internationally?",
      answer:
        "Yes. Schematic design, full construction drawings, interior joinery schedules, and 3D daylighting packages are delivered remotely worldwide alongside coordinated visits with local site engineers.",
    },
    {
      question: "What do we actually see before construction starts?",
      answer:
        "You receive floor plans, sections, facade elevations, material swatch schedules, interactive solar shadow checks, and physically calibrated 3D plates so decisions happen on screen, not during costly site rework.",
    },
    {
      question: "What typical project sizes and timelines do you take on?",
      answer:
        "Private homes generally span 240 m² to 900 m² and boutique hospitality or institutional projects up to 3,500 m². Concept through full tender drawings typically runs 10 to 16 weeks.",
    },
    {
      question: "Can we configure a rough brief before a first meeting?",
      answer:
        "Yes — use the interactive Spatial Brief Builder on the Contact page to choose site type, massing direction, primary material, and target area, then submit or download your brief sheet directly.",
    },
  ] satisfies FaqItem[],
} as const;
