import { createFileRoute } from "@tanstack/react-router";
import { City } from "@/city/City";
import { SITE_URL, EMAIL, GITHUB_URL, LINK_HUB_URL, ogImage } from "@/lib/site";

const PERSON_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Christian Ortel",
  jobTitle: "Data & Analytics Analyst, Learning Insights",
  email: `mailto:${EMAIL}`,
  url: SITE_URL,
  sameAs: [GITHUB_URL, "https://www.linkedin.com/in/christianortel", LINK_HUB_URL],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Tampa",
    addressRegion: "FL",
    addressCountry: "US",
  },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Suffolk University" },
  hasCredential: [
    {
      "@type": "EducationalOccupationalCredential",
      name: "Google Data Analytics Professional Certificate",
    },
    {
      "@type": "EducationalOccupationalCredential",
      name: "PCAP - Certified Associate in Python Programming",
    },
  ],
  knowsAbout: [
    "SQL",
    "Python",
    "Snowflake",
    "Tableau",
    "Power BI",
    "Retrieval-Augmented Generation",
    "Prompt Engineering",
    "Risk & Compliance Analytics",
  ],
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ortel City | Christian Ortel, Data & Analytics" },
      {
        name: "description",
        content:
          "Explore Christian Ortel’s interactive 3D portfolio, with data analytics, AI, open source projects and startup work in a playable city.",
      },
      { property: "og:title", content: "Ortel City | Christian Ortel" },
      {
        property: "og:description",
        content:
          "Explore a playable city of projects, businesses and data analytics. Visit the arcade, drive along the harbor or run the city simulation.",
      },
      { property: "og:url", content: SITE_URL },
      { property: "og:image", content: ogImage("city") },
      { name: "twitter:image", content: ogImage("city") },
    ],
    links: [
      { rel: "canonical", href: `${SITE_URL}/` },
      {
        rel: "preload",
        as: "font",
        href: "/fonts/dm-sans-latin-wght-normal.woff2",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(PERSON_JSON_LD),
      },
    ],
  }),
  component: City,
});
