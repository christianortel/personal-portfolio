import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, ArrowRight, X, Github, Search } from "lucide-react";
import { FEATURED_PROJECTS, type Project } from "@/lib/featured";
import { MORE_PROJECTS, REPO_CATEGORIES } from "@/lib/projects";
import { GITHUB_URL } from "@/lib/site";

function ProjectDialog({ item, close }: { item: Project; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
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
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="case-wrap">
        <button className="icon-btn dismiss" aria-label="Close project" onClick={close}>
          <X />
        </button>
        <img width="1440" height="900" src={item.image} alt={item.title + " website preview"} />
        <div className="case-content">
          <p className="micro">{item.specialty}</p>
          <h2 id="case-title">{item.title}</h2>
          <h3>{item.question}</h3>
          <p>{item.story}</p>
          <p>{item.detail}</p>
          <ul className="tags">
            {item.stack.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
          <div className="actions">
            {item.live && (
              <a className="pill solid" href={item.live} target="_blank" rel="noreferrer">
                Visit website <ArrowUpRight />
              </a>
            )}
            {item.repo && (
              <a
                className={"pill " + (item.live ? "line" : "solid")}
                href={item.repo}
                target="_blank"
                rel="noreferrer"
              >
                <Github />
                View source
              </a>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
export function Work({ standalone = false }: { standalone?: boolean }) {
  const [type, setType] = useState("All");
  const [open, setOpen] = useState<Project | null>(null);
  const Heading = standalone ? "h1" : "h2";
  const options = ["All", "Data", "Ventures", "Software"];
  const group = FEATURED_PROJECTS.filter((p) => type === "All" || p.type === type);
  return (
    <section id="work" className="section work">
      <div className="rail">
        <div className="micro eyebrow">
          {standalone ? "Portfolio" : "01"} <i>/</i> Projects & ventures
        </div>
        <div className="section-head">
          <Heading className="display">
            Selected work<span className="period">.</span>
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
                <span className="shot">
                  <img src={item.image} alt="" loading="lazy" width="1440" height="900" />
                </span>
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
      {open && <ProjectDialog item={open} close={() => setOpen(null)} />}
    </section>
  );
}

export function Repositories() {
  const [cat, setCat] = useState("");
  const [query, setQuery] = useState("");
  const results = MORE_PROJECTS.filter(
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
            Project archive<span className="period">.</span>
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
              type="search"
              placeholder="Search projects or tools"
              aria-label="Search public projects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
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
