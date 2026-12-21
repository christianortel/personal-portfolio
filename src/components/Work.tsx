import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, ArrowRight, ArrowLeft, X, Github, Search } from "lucide-react";
import { FEATURED_PROJECTS, PORTFOLIO_PROJECTS, type Project } from "@/lib/featured";
import { showcaseUrl } from "@/lib/showcase";
import { PUBLIC_REPOS, REPO_CATEGORIES } from "@/lib/projects";
import { GITHUB_URL } from "@/lib/site";

import { tiltMove, tiltReset } from "@/lib/tilt";
import { spotlightMove } from "@/lib/spotlight";

function ProjectDialog({
  initial,
  items,
  close,
}: {
  initial: Project;
  items: Project[];
  close: () => void;
}) {
  const [index, setIndex] = useState(() => items.indexOf(initial));
  const dialog = useRef<HTMLDialogElement>(null);
  const item = items[index];
  const turn = (step: number) => {
    setIndex((current) => (current + step + items.length) % items.length);
    dialog.current?.scrollTo({ top: 0, behavior: "instant" });
  };
  useEffect(() => {
    const el = dialog.current!;
    const old = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="case-dialog"
      aria-labelledby="case-title"
      onCancel={close}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowRight") turn(1);
        if (event.key === "ArrowLeft") turn(-1);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="case-wrap">
        <button
          className="icon-btn dismiss"
          aria-label="Close project"
          title="Close project"
          onClick={close}
        >
          <X />
        </button>
        <div className="case-preview">
          <img width="1440" height="900" src={item.image} alt={item.title + " preview"} />
          {item.demo && (
            <a
              className="pill solid"
              href={showcaseUrl(item.demo)}
              target="_blank"
              rel="noreferrer"
            >
              {item.demo === "pocketkin"
                ? "Play Pocketkin"
                : item.demo === "anchorread"
                  ? "Try reading tools"
                  : "Open demo"}{" "}
              <ArrowUpRight />
            </a>
          )}
        </div>
        <div className="case-content">
          <div className="story-nav">
            <p className="micro">{item.specialty}</p>
            {items.length > 1 && (
              <div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Previous project"
                  title="Previous project"
                  onClick={() => turn(-1)}
                >
                  <ArrowLeft />
                </button>
                <span>
                  {index + 1} / {items.length}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Next project"
                  title="Next project"
                  onClick={() => turn(1)}
                >
                  <ArrowRight />
                </button>
              </div>
            )}
          </div>
          <h2 id="case-title" aria-live="polite">
            {item.title}
          </h2>
          <h3>{item.question}</h3>
          <p>{item.story}</p>
          <p>{item.detail}</p>
          <ul className="tags">
            {item.stack.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
          {(item.live || item.repo) && (
            <div className="actions">
              {item.live && (
                <a className="pill solid" href={item.live} target="_blank" rel="noreferrer">
                  Visit website <ArrowUpRight />
                </a>
              )}
              {item.repo && (
                <a
                  className={"pill " + (item.live || item.demo ? "line" : "solid")}
                  href={item.repo}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Github />
                  View source
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
export function ProjectStrip() {
  const [open, setOpen] = useState<Project | null>(null);
  return (
    <div className="project-strip">
      <div className="rail">
        <a className="micro" href="#work">
          Featured <ArrowRight />
        </a>
        <div className="previews">
          {FEATURED_PROJECTS.slice(0, 4).map((item) => (
            <button
              key={item.id}
              onClick={() => setOpen(item)}
              aria-haspopup="dialog"
              aria-label={"Preview " + item.title}
            >
              <img src={item.image} alt="" width="64" height="40" fetchPriority="low" />
              {item.title}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
      {open && (
        <ProjectDialog initial={open} items={FEATURED_PROJECTS} close={() => setOpen(null)} />
      )}
    </div>
  );
}

export function Work({ standalone = false }: { standalone?: boolean }) {
  const [type, setType] = useState("All");
  const [open, setOpen] = useState<Project | null>(null);
  const Heading = standalone ? "h1" : "h2";
  const options = ["All", "Demos", "Data", "Ventures", "Software"];
  const group = PORTFOLIO_PROJECTS.filter(
    (p) => type === "All" || p.type === type || (type === "Demos" && p.demo),
  );
  return (
    <section id="work" className="section work">
      <div className="rail">
        <div className="micro eyebrow">
          {standalone ? "Portfolio" : "01"} <i>/</i> Projects & ventures
        </div>
        <div className="section-head">
          <Heading className="display">
            Selected <em>work.</em>
          </Heading>
          <div className="filters" role="group" aria-label="Filter featured work">
            {options.map((name) => (
              <button key={name} aria-pressed={type === name} onClick={() => setType(name)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="gallery">
          {group.map((item) => (
            <article key={item.id} className="project">
              <button
                className="project-link"
                onClick={() => setOpen(item)}
                aria-label={"Explore " + item.title}
                aria-haspopup="dialog"
              >
                <span
                  className="shot"
                  onMouseMove={(event) => {
                    tiltMove(event);
                    spotlightMove(event);
                  }}
                  onMouseLeave={tiltReset}
                >
                  <img src={item.image} alt="" loading="lazy" width="1440" height="900" />
                </span>
                <span className="micro project-type">{item.specialty}</span>
                <span className="project-name">
                  {item.title}
                  <span className="icon-btn">
                    <ArrowUpRight />
                  </span>
                </span>
              </button>
              <p>{item.blurb}</p>
            </article>
          ))}
        </div>
        {!standalone && (
          <a href="/projects#repositories" className="under-link">
            More projects on GitHub <ArrowRight />
          </a>
        )}
      </div>
      {open && <ProjectDialog initial={open} items={group} close={() => setOpen(null)} />}
    </section>
  );
}

export function Repositories() {
  const [cat, setCat] = useState("");
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const category = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    // Keep input entered before the server-rendered controls became interactive.
    setQuery(search.current?.value ?? "");
    setCat(category.current?.value ?? "");
  }, []);
  const results = PUBLIC_REPOS.filter(
    (r) =>
      (!cat || cat === r.category) &&
      [r.name, r.blurb, r.lang, r.category]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="section" id="repositories">
      <div className="rail">
        <div className="micro eyebrow">
          GitHub <i>/</i> Public repositories
        </div>
        <div className="section-head">
          <h2 className="display">
            Project <em>archive.</em>
          </h2>
          <a href={GITHUB_URL} className="pill line" target="_blank" rel="noreferrer">
            GitHub profile
            <Github />
          </a>
        </div>
        <div className="finder">
          <label>
            <Search />
            <input
              ref={search}
              type="search"
              placeholder="Search projects or tools"
              aria-label="Search public projects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            ref={category}
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {REPO_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div aria-live="polite" className="sr-only">
          {results.length} projects
        </div>
        {results.map((repo) => (
          <a key={repo.name} className="repo-row" href={repo.href} target="_blank" rel="noreferrer">
            <div>
              <h3>{repo.name}</h3>
              <p>{repo.blurb}</p>
            </div>
            <span className="micro">{repo.lang}</span>
            <ArrowUpRight />
          </a>
        ))}
        {!results.length && (
          <div className="empty">
            No projects match.{" "}
            <button
              onClick={() => {
                setQuery("");
                setCat("");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
