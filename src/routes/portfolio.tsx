import { Work } from "@/components/Work";
import { Career } from "@/components/Career";
import { Bio } from "@/components/Bio";
import { Contact, SiteFooter } from "@/components/SiteFooter";
import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/Hero";
import { SiteNav } from "@/components/SiteNav";
import {
  EMAIL,
  SITE_URL,
  SITE_NAME,
  GITHUB_URL,
  LINKEDIN_URL,
  LINK_HUB_URL,
  PROFILE_TITLE,
} from "@/lib/site";
import { metadata } from "@/lib/metadata";

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE_NAME,
  jobTitle: PROFILE_TITLE,
  email: "mailto:" + EMAIL,
  url: SITE_URL,
  sameAs: [GITHUB_URL, LINKEDIN_URL, LINK_HUB_URL],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Tampa",
    addressRegion: "FL",
    addressCountry: "US",
  },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Suffolk University" },
  knowsAbout: [
    "SQL",
    "Python",
    "Tableau",
    "Snowflake",
    "Retrieval-augmented generation",
    "Risk analytics",
    "Learning analytics",
  ],
};
export const Route = createFileRoute("/portfolio")({
  head: () => ({
    ...metadata(
      "home",
      SITE_NAME + " — " + PROFILE_TITLE,
      "I'm a data analyst at PwC and the founder of Motionless Labs and Tallownaise. Explore my analytics work at Citi and open-source projects including ToxinMap.",
    ),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(person) }],
  }),
  component: Home,
});

function Home() {
  return (
    <div id="top">
      <SiteNav />
      <main id="main">
        <Hero />
        <Work />
        <Career />
        <Bio />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  );
}
