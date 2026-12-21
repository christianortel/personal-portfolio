import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { cityMeta, metadata } from "./metadata";
import { SITE_URL, RESUME_URL, ogImage, canonical, EMAIL, PHONE_INTL } from "./site";

describe("site constants", () => {
  it("shares a versioned, publicly served city card with equivalent social metadata", () => {
    const image = ogImage("city");
    expect(image).toBe(SITE_URL + "/og/city-v3.jpg");
    expect(existsSync("public" + new URL(image).pathname)).toBe(true);
    expect(cityMeta).toContainEqual({ property: "og:url", content: SITE_URL + "/" });
    expect(cityMeta).toContainEqual({ property: "og:image", content: image });
    expect(cityMeta).toContainEqual({ property: "og:image:width", content: "1200" });
    expect(cityMeta).toContainEqual({ property: "og:image:height", content: "630" });
    for (const field of ["title", "description", "image", "image:alt"]) {
      const values = cityMeta.filter((tag) => tag.property === "og:" + field);
      expect(values).toHaveLength(1);
      expect(values[0].content).toBeTruthy();
      expect(cityMeta).toContainEqual({ name: "twitter:" + field, content: values[0].content });
    }
  });
  it("uses the .com domain everywhere", () => {
    expect(SITE_URL).toBe("https://christianortel.com");
    expect(ogImage("home")).toBe("https://christianortel.com/og/home-v2.jpg");
    expect(canonical("/about")).toBe("https://christianortel.com/about");
  });

  it.each(["home", "projects", "resume", "about", "contact"] as const)(
    "serves a matching social card for %s",
    (page) => {
      const { meta } = metadata(page, "Title", "Description");
      const image = ogImage(page);
      expect(existsSync("public" + new URL(image).pathname)).toBe(true);
      expect(meta).toContainEqual({ property: "og:image", content: image });
      expect(meta).toContainEqual({ name: "twitter:image", content: image });
      const alt = meta.find((entry) => entry.property === "og:image:alt")?.content;
      expect(alt).toContain("Christian Ortel");
      expect(meta).toContainEqual({ name: "twitter:image:alt", content: alt });
    },
  );

  it("serves the resume from public/ (no third-party asset host)", () => {
    expect(RESUME_URL).toBe("/christian-ortel-resume.pdf");
    expect(RESUME_URL).not.toContain("__l5e");
  });

  it("has well-formed contact details", () => {
    expect(EMAIL).toContain("@");
    expect(PHONE_INTL).toMatch(/^\+1-/);
  });
});
