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
    meta: [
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
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: alt },
    ],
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
