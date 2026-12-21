import { describe, expect, it } from "vitest";
import { FEATURED_PROJECTS, PORTFOLIO_PROJECTS } from "./featured";
import { showcaseIds, showcase } from "./showcase";
import { isDemo } from "../city/control";
import { existsSync } from "node:fs";
import { PUBLIC_REPOS as MORE_PROJECTS, PROFESSIONAL_CASES, REPO_CATEGORIES } from "./projects";

describe("PROFESSIONAL_CASES", () => {
  it("has complete case-study fields with stack tags", () => {
    expect(PROFESSIONAL_CASES.length).toBeGreaterThanOrEqual(3);
    for (const item of PROFESSIONAL_CASES) {
      expect(item.title).toBeTruthy();
      expect(item.context).toBeTruthy();
      expect(item.problem).toBeTruthy();
      expect(item.approach).toBeTruthy();
      expect(item.outcome).toBeTruthy();
      expect(item.stack.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("FEATURED_PROJECTS", () => {
  it("shares the same demos and previews across the gallery and city", () => {
    const projects = PORTFOLIO_PROJECTS.filter((p) => p.demo);
    expect(projects.map((p) => p.demo).sort()).toEqual([...showcaseIds].sort());
    for (const id of showcaseIds) {
      expect(isDemo(id)).toBe(true);
      expect(projects.find((p) => p.demo === id)).toMatchObject({
        title: showcase[id].name,
        image: showcase[id].image,
      });
      expect(existsSync("public" + showcase[id].image)).toBe(true);
      expect(existsSync("public/showcase/" + id + "/index.html")).toBe(true);
    }
  });
  it("pairs every project with a unique identifier, local image, story and working link format", () => {
    const ids = FEATURED_PROJECTS.map((p) => p.id);
    expect(new Set(ids).size).toEqual(ids.length);
    expect(ids.slice(0, 2)).toEqual(["motionless", "tallownaise"]);
    expect(ids).toEqual(
      expect.arrayContaining([
        "toxinmap",
        "peptipedia",
        "tallownaise",
        "motionless",
        "rockstar",
        "anchorread",
      ]),
    );
    for (const p of FEATURED_PROJECTS) {
      expect(existsSync("public" + p.image)).toBe(true);
      expect(p.story.length).toBeGreaterThan(80);
      expect(p.live || p.repo).toMatch(/^https:\/\//);
      if (p.repo) expect(MORE_PROJECTS.some((r) => r.href === p.repo)).toBe(true);
    }
  });
});
describe("MORE_PROJECTS", () => {
  it("only uses declared categories", () => {
    for (const r of MORE_PROJECTS) {
      expect(REPO_CATEGORIES).toContain(r.category);
    }
  });

  it("every category has at least one repo", () => {
    for (const cat of REPO_CATEGORIES) {
      expect(MORE_PROJECTS.some((r) => r.category === cat)).toBe(true);
    }
  });

  it("links every repo to Christian's GitHub with unique names", () => {
    const names = MORE_PROJECTS.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
    for (const r of MORE_PROJECTS) {
      expect(r.href).toBe(`https://github.com/christianortel/${r.name}`);
    }
  });
});
