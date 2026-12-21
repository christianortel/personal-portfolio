import { useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy } from "lucide-react";
import { EMAIL, LINKEDIN_URL, GITHUB_URL, LINK_HUB_URL } from "@/lib/site";
import { Mark } from "./SiteNav";

export function Contact({ full = false }: { full?: boolean }) {
  const [result, setResult] = useState("");
  const Heading = full ? "h1" : "h2";
  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setResult("Email copied");
    } catch {
      const sel = window.getSelection();
      const node = document.getElementById("email");
      if (node && sel) {
        const range = document.createRange();
        range.selectNodeContents(node);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      setResult("Select and copy the email address");
    }
    window.setTimeout(() => setResult(""), 2600);
  }
  return (
    <section id="contact" className={"section contact" + (full ? " full-contact" : "")}>
      <div className="star-sky" />
      <div className="rail">
        <div className="micro eyebrow">
          {full ? "Tampa, FL" : "04"} <i>/</i> Contact
        </div>
        <Heading className="display">
          Get in <em>touch.</em>
        </Heading>
        <p>Have a role in mind or a project you’d like to talk through?</p>
        <div className="email-row">
          <a href={"mailto:" + EMAIL}>
            <span id="email">{EMAIL}</span>
            <ArrowUpRight />
          </a>
          <button
            className="icon-btn"
            onClick={copy}
            aria-label="Copy email address"
            title="Copy email address"
          >
            {result === "Email copied" ? <Check /> : <Copy />}
          </button>
          <div className="copy-status" role="status">
            {result}
          </div>
        </div>
        <div className="elsewhere">
          <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
            LinkedIn <ArrowUpRight />
          </a>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight />
          </a>
          <a href={LINK_HUB_URL} target="_blank" rel="noreferrer">
            Hoo.be <ArrowUpRight />
          </a>
        </div>
      </div>
    </section>
  );
}
export function SiteFooter() {
  return (
    <footer>
      <div className="rail end-row">
        <a href="/portfolio" aria-label="Christian Ortel home">
          <Mark />
        </a>
        <span>© 2026 Christian Ortel</span>
        <button onClick={() => window.dispatchEvent(new Event("open-cmdk"))}>
          Quick links <kbd>⌘ K</kbd>
        </button>
        <a href="#top" className="back-top">
          Back to top <ArrowUp />
        </a>
      </div>
    </footer>
  );
}
