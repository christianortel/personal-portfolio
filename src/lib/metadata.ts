import { SITE_URL, ogImage } from "./site";
export function metadata(page: string, title: string, description: string) {
  const url = SITE_URL + "/" + (page === "home" ? "" : page);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: ogImage(page) },
      { name: "twitter:image", content: ogImage(page) },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
