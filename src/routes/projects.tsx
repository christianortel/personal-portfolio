import { createFileRoute } from "@tanstack/react-router";
import { metadata } from "@/lib/metadata";
import { SiteNav } from "@/components/SiteNav";
import { Work, Repositories } from "@/components/Work";
import { CaseStudies } from "@/components/Career";
import { Contact, SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/projects")({
  head: () =>
    metadata(
      "projects",
      "Projects & ventures — Christian Ortel",
      "Explore independent software, business ventures, enterprise case studies and public GitHub repositories.",
    ),
  component: ProjectsPage,
});
function ProjectsPage() {
  return (
    <div id="top" className="inner">
      <SiteNav page="work" />
      <main id="main">
        <Work standalone />
        <CaseStudies />
        <Repositories />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  );
}
