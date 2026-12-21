import { SITE_URL, ogImage } from "./site";

const cardLabels = {
  home: "Christian Ortel, Data Analyst and Entrepreneur",
  projects: "Selected work by Christian Ortel",
  resume: "Christian Ortel’s résumé, career and education",
  about: "Meet Christian Ortel",
  contact: "Get in touch with Christian Ortel",
};

export function metadata(page: keyof typeof cardLabels, title: string, description: string) {
  const url = SITE_URL + "/" + (page === "home" ? "portfolio" : page);
  const image = ogImage(page);
  const alt = `${cardLabels[page]}. A blue lanyard holds Christian’s photo badge against gold and blue waves.`;
  return {
    meta: shareMeta(title, description, url, image, alt),
    links: [
      { rel: "canonical", href: url },
      {
        rel: "preload",
        as: "font",
        href: "/fonts/newsreader-latin-wght-normal.woff2",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      },
      {
        rel: "preload",
        as: "font",
        href: "/fonts/newsreader-latin-wght-italic.woff2",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      },
      {
        rel: "preload",
        as: "font",
        href: "/fonts/geist-latin.woff2",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      },
    ],
  };
}

function shareMeta(title: string, description: string, url: string, image: string, alt: string) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:type", content: "image/jpeg" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: alt },
  ];
}

export const cityMeta = shareMeta(
  "Ortel City | Christian Ortel’s Playable Portfolio",
  "I turned my portfolio into a 3D city. Ride through downtown, play my games at the arcade, or stop at City Hall to run a traffic simulation.",
  SITE_URL + "/",
  ogImage("city"),
  "Ortel City, Christian Ortel’s playable portfolio. A backpacker looks down a palm-lined street toward City Hall.",
);
