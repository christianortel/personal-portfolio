// Small enough for the city directory. The builds themselves only load on launch.
export const showcase = {
  pocketkin: {
    name: "Pocketkin",
    image: "/work/pocketkin.jpg",
    note: "Raise Wagyu · Three.js pet game",
    keywords: "virtual pet tamagotchi tomagotchi 3js",
  },
  lockstep: {
    name: "Lockstep",
    image: "/work/lockstep.jpg",
    note: "Blackridge Prison · AI simulation",
    keywords: "prison AI agents simulation",
  },
  anchorread: {
    name: "AnchorRead",
    image: "/work/anchorread.webp",
    note: "Try the reading tools · Extension preview",
    keywords: "anchor read bionic reader chrome ruler",
  },
  footwear: {
    name: "ORTEL Footwear",
    image: "/work/footwear.jpg",
    note: "3D-printed shoes · Design studio",
    keywords: "3d printed shoes sneakers zero drop",
  },
  pawprint: {
    name: "Pawprint Peptides",
    image: "/work/pawprint.jpg",
    note: "Peptides for Pets · Research catalog concept",
    keywords: "peptides for pets kintide",
  },
  kraken: {
    name: "Kraken",
    image: "/work/kraken.jpg",
    note: "Cold plunge & sauna · 3D studio",
    keywords: "cold plunge sauna",
  },
  restaurant: {
    name: "Digital Restaurant",
    image: "/work/restaurant.jpg",
    note: "Griddlewild · Storefront concept",
    keywords: "digital restaurants food ordering",
  },
} as const;
export type ShowcaseId = keyof typeof showcase;
export const showcaseIds = Object.keys(showcase) as ShowcaseId[];
export const isShowcase = (id: string): id is ShowcaseId => Object.hasOwn(showcase, id);
export const showcaseUrl = (id: string) =>
  "/showcase/" + id + (import.meta.env.DEV ? "/index.html" : "/");
