import { SITE_URL, ogImage } from "./site";

const cardLabels = {
  home: "Christian Ortel, Data Analyst and Entrepreneur",
  projects: "Selected work by Christian Ortel",
  resume: "Christian Ortel’s résumé, career and education",
  about: "Meet Christian Ortel",
  contact: "Get in touch with Christian Ortel",
};

export function metadata(page: keyof typeof cardLabels, title: string, description: string) {
  const url = SITE_URL + "/" + (page === "home" ? "" : page);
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
    links: [{ rel: "canonical", href: url }],
  };
}
