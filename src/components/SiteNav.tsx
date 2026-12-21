import { useEffect, useRef, useState } from "react";
import { Menu, X, Download } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { RESUME_URL, RESUME_FILENAME } from "@/lib/site";

const links = [
  ["top", "Home"],
  ["work", "Work"],
  ["experience", "Experience"],
  ["about", "About"],
  ["contact", "Contact"],
] as const;

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 68 38" fill="none" aria-hidden="true">
      <path d="M32 8.8A15 15 0 1 0 32 29.2" stroke="currentColor" strokeWidth="6.3" />
      <circle cx="45" cy="19" r="14.9" stroke="currentColor" strokeWidth="6.3" />
      <circle cx="63.8" cy="32.8" r="3.9" fill="var(--signal)" />
    </svg>
  );
}
export function SiteNav({ page = "top" }: { page?: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(page);
  const [scrolled, setScrolled] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function update() {
      setScrolled(scrollY > 35);
      if (page !== "top") return;
      const onPage = links.filter(([id]) => {
        const el = document.getElementById(id);
        return el && el.getBoundingClientRect().top < innerHeight * 0.38;
      });
      setActive(
        scrollY + innerHeight >= document.documentElement.scrollHeight - 4
          ? "contact"
          : (onPage.at(-1)?.[0] ?? "top"),
      );
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [page]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Element && !e.target.closest(".nav-wrap")) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header className={"site-header" + (scrolled || open ? " scrolled" : "")}>
      <div className="rail nav-wrap">
        <a
          className="brand"
          href={page === "top" ? "#top" : "/portfolio"}
          aria-label="Christian Ortel home"
          onClick={() => setOpen(false)}
        >
          <Mark />
          <span>Christian Ortel</span>
        </a>
        <nav aria-label="Primary" className={open ? "links open" : "links"} id="site-links">
          {links.map(([id, label]) => (
            <a
              key={id}
              onClick={() => setOpen(false)}
              aria-current={active === id ? "location" : undefined}
              href={(page === "top" ? "" : "/portfolio") + "#" + id}
            >
              {label}
            </a>
          ))}
          <a href="/" className="city-link">
            Ortel City
          </a>
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <a className="pill resume" href={RESUME_URL} download={RESUME_FILENAME}>
            Résumé <Download />
          </a>
          <button
            ref={button}
            type="button"
            className="menu-btn"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-controls="site-links"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
