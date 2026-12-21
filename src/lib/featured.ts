import { showcase, type ShowcaseId } from "./showcase";

const github = "https://github.com/christianortel/";

export interface Project {
  id: string;
  title: string;
  type: "Data" | "Ventures" | "Software";
  specialty: string;
  image: string;
  blurb: string;
  question: string;
  story: string;
  detail: string;
  stack: string[];
  live?: string;
  repo?: string;
  demo?: ShowcaseId;
}
export const FEATURED_PROJECTS: Project[] = [
  {
    id: "motionless",
    title: "Motionless Labs",
    type: "Ventures",
    specialty: "Founder · E-commerce",
    image: "/work/motionless-2026.jpg",
    blurb: "A research-use-only catalog with lab reports linked to individual lots.",
    question: "How can a researcher check a specific batch?",
    story:
      "A product page describes a compound, but a lab report belongs to a particular lot. I built the catalog around that distinction so visitors can browse publicly and find the available documentation by product or lot number.",
    detail:
      "I worked on the packaging, lot identifiers, catalog, customer accounts and order flow. The same identifier on the label helps a researcher find the corresponding report online.",
    stack: ["Catalog design", "Lot tracking", "Account management", "E-commerce"],
    live: "https://motionlesslabs.com",
  },
  {
    id: "tallownaise",
    title: "Tallownaise",
    type: "Ventures",
    specialty: "Founder · Food",
    image: "/work/tallownaise-2026.jpg",
    blurb: "A beef tallow mayonnaise I took from recipe experiments to online preorders.",
    question: "Could I make the mayo I wanted to buy?",
    story:
      "I started experimenting with grass-fed beef tallow and pasture-raised eggs. The part I kept coming back to was texture. Beef tallow firms up in the fridge, and I wanted a mayonnaise you could spread straight from the jar.",
    detail:
      "I worked on the formula, packaging and production plan, then built the site and preorder flow. I wanted customers to be able to see what’s in the jar and understand where the first batch stands before they order.",
    stack: ["Product development", "Brand design", "E-commerce"],
    live: "https://tallownaise.com",
  },
  {
    id: "toxinmap",
    title: "ToxinMap",
    type: "Data",
    specialty: "Environmental data",
    image: "/work/toxinmap.webp",
    blurb: "Ten years of EPA release reports on an interactive globe.",
    question: "What did facilities near me report releasing?",
    story:
      "I wanted to start with a place on a map and work backward to the source. I brought together EPA Toxics Release Inventory records from 2015 through 2024, standardized the facility data and plotted it in Three.js.",
    detail:
      "A radius search narrows thousands of facilities to a neighborhood. From there, you can filter by chemical and release pathway, compare years and inspect the original filings. The map shows reported releases. Personal exposure is a separate question.",
    stack: ["Python", "PostgreSQL", "Next.js", "Three.js"],
    live: "https://www.toxinmap.com",
    repo: github + "toxinmap",
  },
  {
    id: "peptipedia",
    title: "Peptipedia",
    type: "Software",
    specialty: "AI & research",
    image: "/work/peptipedia-2026.jpg",
    blurb: "A searchable peptide reference with an AI assistant and a 3D molecular viewer.",
    question: "How do you trace an answer back to the research?",
    story:
      "A compound can have several names, and the most useful explanation might be buried in a paper or a long interview. I brought compound profiles, articles and transcripts into one searchable library.",
    detail:
      "I built the assistant to retrieve relevant material and link back to its sources. The 3D viewer lets readers inspect a molecular structure alongside the written explanation. I keep the reference library separate from my storefront.",
    stack: ["React", "TypeScript", "Three.js", "Retrieval-augmented generation"],
    live: "https://peptipedia.xyz",
  },
  {
    id: "rockstar",
    title: "Rockstar Sales Universe",
    type: "Data",
    specialty: "Sales analytics",
    image: "/work/rockstar.webp",
    blurb: "An interactive sales atlas with a SQL lab that runs in the browser.",
    question: "How do games compare across platforms and generations?",
    story:
      "I built a catalog of Rockstar releases and separated titles, platforms and sales observations into related tables. That made it possible to compare releases while keeping publisher figures distinct from estimates.",
    detail:
      "Readers can use the dashboard for a quick comparison or open the SQL lab and ask their own questions. Queries run locally against the same data used in the charts.",
    stack: ["Next.js", "TypeScript", "Recharts", "AlaSQL"],
    repo: github + "rockstar-games-sales",
  },
  {
    id: "anchorread",
    demo: "anchorread",
    title: "AnchorRead",
    type: "Software",
    specialty: "Browser extension",
    image: showcase.anchorread.image,
    blurb: "A Chrome extension for reading articles and documents with fewer distractions.",
    question: "What makes it easier to keep your place?",
    story:
      "I wanted to change how an article looks without having to copy it into another service. I built a reading view that lets you change the typography, emphasize the beginnings of words and guide your eyes with a reading ruler.",
    detail:
      "The extension can also open PDFs and documents. Reading preferences and document processing stay in the browser.",
    stack: ["JavaScript", "Chrome Manifest V3", "Local storage"],
    repo: github + "bionicreader-google-extension",
  },
];

function demoProject(
  id: ShowcaseId,
  story: Omit<Project, "id" | "title" | "image" | "demo">,
): Project {
  return { id, demo: id, title: showcase[id].name, image: showcase[id].image, ...story };
}

// Orbit Run uses the six featured stops. The full gallery can grow independently.
export const PORTFOLIO_PROJECTS: Project[] = [
  ...FEATURED_PROJECTS,
  demoProject("pocketkin", {
    type: "Software",
    specialty: "3D pet game",
    blurb: "A pocket-sized game starring Wagyu, my French bulldog.",
    question: "What if my dog lived inside a keychain?",
    story:
      "I modeled a handheld pet game in Three.js, right down to the buttons and the chain. Behind the glass is Wagyu, waiting for a snack or a game of fetch.",
    detail:
      "Take him for a walk along Fuji Shore, collect stamps, then check the journal to see what you found.",
    stack: ["Three.js", "WebGL", "Game design"],
  }),
  demoProject("footwear", {
    type: "Ventures",
    specialty: "3D-printed footwear",
    blurb: "Eight shoe concepts with a wide toe box and a zero-drop sole.",
    question: "How does a shoe change when you can print the whole shape?",
    story:
      "I explored how a single printed form could wrap around the foot, from the open weave of Loom to the solid curves of Shell.",
    detail:
      "Choose a design, rotate it and try different colors. These are digital prototypes. Fit and durability still need physical testing.",
    stack: ["Product design", "3D modeling", "WebGL"],
  }),
  demoProject("lockstep", {
    type: "Software",
    specialty: "AI simulation",
    blurb: "Follow 24 agents through a day at Blackridge Prison.",
    question: "How does a single decision play out across a prison?",
    story:
      "I built a simulation where agents have individual goals and memories. You can watch the whole facility, follow one person, or speed up time and trace an incident in the live feed.",
    detail:
      "The browser edition runs locally with its own decision model. It doesn't require a separate AI server.",
    stack: ["Agent simulation", "AI", "Browser game"],
  }),
  demoProject("kraken", {
    type: "Ventures",
    specialty: "3D product studio",
    blurb: "A storefront concept for cold plunges, saunas and red light equipment.",
    question: "What does a home spa look like before you build it?",
    story:
      "I paired a product catalog with a 3D studio. You can turn a plunge tub around to see its footprint, then switch to a sauna to inspect the interior.",
    detail:
      "The models are illustrative. Water, steam and reflections give each design a sense of scale and atmosphere.",
    stack: ["Three.js", "Product design", "WebGL"],
  }),
  demoProject("pawprint", {
    type: "Ventures",
    specialty: "Peptides for Pets",
    blurb: "A research catalog concept with side-by-side comparisons and batch documents.",
    question: "Can the catalog and the paperwork stay connected?",
    story:
      "I designed Pawprint Peptides around two tasks: comparing listings and finding the certificate for a specific lot.",
    detail:
      "The demo keeps selections on your device. It’s a research-only prototype with ordering closed, not a veterinary service.",
    stack: ["Catalog design", "JavaScript", "Local storage"],
  }),
  demoProject("restaurant", {
    type: "Ventures",
    specialty: "Restaurant ordering",
    blurb: "Griddlewild, a Tampa restaurant concept with a digital menu and pickup flow.",
    question: "How quickly can a hungry visitor put together lunch?",
    story:
      "I built a menu that lets you go from a photo to a customized meal without losing your place. You can browse ingredients, adjust your selection and review the bag.",
    detail:
      "The prototype explores how local and airport pickup fit into the same ordering flow. No food orders are sent.",
    stack: ["Interaction design", "JavaScript", "E-commerce"],
  }),
];
