import { createFileRoute } from "@tanstack/react-router";
import { metadata } from "@/lib/metadata";
import { SiteNav } from "@/components/SiteNav";
import { Career, Education } from "@/components/Career";
import { Contact, SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/resume")({
  head: () =>
    metadata(
      "resume",
      "Christian Ortel — Résumé",
      "Read or download my résumé covering PwC, Citi, JPMorgan Chase, analytics, software engineering and education.",
    ),
  component: ResumePage,
});
function ResumePage() {
  return (
    <div id="top" className="inner">
      <SiteNav page="experience" />
      <main id="main">
        <Career full />
        <Education />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  );
}
