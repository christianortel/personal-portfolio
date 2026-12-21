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
    title: "AnchorRead",
    type: "Software",
    specialty: "Browser extension",
    image: "/work/anchorread.webp",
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
