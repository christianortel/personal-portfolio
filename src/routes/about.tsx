import { createFileRoute } from "@tanstack/react-router";
import { metadata } from "@/lib/metadata";
import { SiteNav } from "@/components/SiteNav";
import { Bio, Community } from "@/components/Bio";
import { Education } from "@/components/Career";
import { Contact, SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  head: () =>
    metadata(
      "about",
      "About Christian Ortel",
      "I started behind a teller window. Today I work in learning analytics at PwC and run two businesses in Tampa.",
    ),
  component: AboutPage,
});
function AboutPage() {
  return (
    <div id="top" className="inner">
      <SiteNav page="about" />
      <main id="main">
        <Bio full />
        <Education />
        <Community />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  );
}
