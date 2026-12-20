import { createFileRoute } from "@tanstack/react-router";
import { metadata } from "@/lib/metadata";
import { SiteNav } from "@/components/SiteNav";
import { Contact, SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/contact")({
  head: () =>
    metadata(
      "contact",
      "Contact Christian Ortel",
      "Email Christian Ortel about data analyst roles, business partnerships and product collaborations.",
    ),
  component: ContactPage,
});
function ContactPage() {
  return (
    <div id="top" className="inner">
      <SiteNav page="contact" />
      <main id="main">
        <Contact full />
      </main>
      <SiteFooter />
    </div>
  );
}
