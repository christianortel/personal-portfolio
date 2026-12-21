/// <reference types="node" />
import { readFileSync } from "node:fs";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, RESUME_URL } from "@/lib/site";
import { CaseStudies, RecruiterLinks } from "./CaseStudies";
import { defaults } from "./control";
import { restoreJourney } from "./progress";
import { Station } from "./Stations";
import {
  batches,
  expectedTotal,
  manifest,
  matchingCases,
  projectMatcher,
  reconcile,
  reportRows,
  reviewCount,
} from "./caseLogic";

describe("recruiter view", () => {
  it("links to the actual PDF and portfolio contact destinations", () => {
    const html = renderToStaticMarkup(createElement(RecruiterLinks));
    for (const href of [RESUME_URL, "mailto:" + EMAIL, GITHUB_URL, LINKEDIN_URL])
      expect(html).toContain(`href="${href}"`);
    expect(
      readFileSync("public" + RESUME_URL)
        .subarray(0, 5)
        .toString(),
    ).toBe("%PDF-");
  });

  it("matches terms across company, title and stack without leaking other groups", () => {
    const find = (q: string, group = "All") =>
      matchingCases(projectMatcher(q, group)).map((c) => c.id);
    expect(find(" Citi  SQL snowFLAKE ")).toEqual(["snowflake"]);
    expect(find("Citi")).toEqual(["reporting", "snowflake"]);
    expect(find("SQL")).toEqual(["learning", "snowflake", "payments"]);
    expect(find("PwC Alteryx")).toEqual(["learning"]);
    expect(find("tableau payments mThree", "Professional")).toEqual(["payments"]);
    expect(find("pandas Jira")).toEqual(["reporting"]);
    expect(find("", "Professional")).toHaveLength(4);
    expect(find("Citi", "GitHub")).toEqual([]);
    expect(find("Citi Tableau")).toEqual([]);
  });

  it("keeps outcomes visible before opening each synthetic example", () => {
    const html = renderToStaticMarkup(createElement(CaseStudies));
    expect(html.match(/<summary>/g)).toHaveLength(4);
    expect(html.match(/Synthetic data/g)).toHaveLength(4);
    expect(html).toContain("PwC via TEKsystems");
    expect(html).toContain("1.5M rows");
    expect(html).toContain("four weeks to ten minutes");
    expect(html).toContain("JPMorgan Chase");
    expect(html).toContain("Duplicate P1");
  });
});

describe("interactive case examples", () => {
  it("reports the last state per ticket and counts accounts, not reviews", () => {
    expect(reportRows(false)).toHaveLength(4);
    expect(reportRows(true)).toEqual([
      { ticket: "A", state: "Done" },
      { ticket: "B", state: "Open" },
    ]);
    expect(reviewCount(false)).toBe(3);
    expect(reviewCount(true)).toBe(2);
  });

  it("holds duplicates even at a matching total and accepts reordered rows", () => {
    expect(reconcile(batches[0].rows)).toEqual({
      total: expectedTotal,
      issues: ["Duplicate P1", "Missing P2"],
    });
    expect(reconcile(batches[1].rows).issues).toEqual(["Missing P3"]);
    expect(reconcile(batches[2].rows)).toEqual({ total: expectedTotal, issues: [] });
    expect(reconcile([...manifest.slice(0, 2), { id: "P3", dollars: 77 }]).issues).toEqual([
      "Unexpected ID or amount for P3",
    ]);
  });
});

describe("handset destinations", () => {
  function station(panel: ComponentProps<typeof Station>["panel"], event = "none") {
    const noop = () => {};
    const props: ComponentProps<typeof Station> = {
      panel,
      settings: defaults,
      library: { q: "Citi SQL Snowflake", group: "All" },
      setLibrary: noop,
      select: noop,
      configure: noop,
      dispatch: () => false,
      launch: noop,
      route: noop,
      reset: noop,
      toggle: noop,
      sound: false,
      medal: false,
      best: 0,
      samples: [],
      stage: 1,
      phone: {
        event,
        action: noop,
        update: noop,
        spots: [],
        audio: () => null,
        album: [],
        hostName: "",
        subject: "",
        contact: { name: "Imani", action: "" },
        talk: noop,
        hour: 14,
        ferry: noop,
        caseComplete: noop,
        photo: noop,
        go: noop,
        home: noop,
        live: true,
        trial: noop,
        progress: {
          journey: restoreJourney(),
          fish: 0,
          rare: 0,
          photos: 0,
          medal: false,
          best: 0,
          bestRide: 0,
          bestBoat: 0,
          visited: [],
          cases: [],
          friends: [],
          exhibits: [],
          coins: [],
          galleries: [],
          photoSpots: [],
        },
      },
    };
    return renderToStaticMarkup(createElement(Station, props));
  }

  it("offers recruiter and race shortcuts, news, music and both loft actions", () => {
    const home = station("phone");
    for (const label of ["Recruiter view", "Harbor Race Day", "Coach Atlas", "City News", "Music"])
      expect(home).toContain(label);
    expect(home).not.toContain("Harbor time trial");
    const loft = station("home");
    expect(loft).toContain("Customize interior");
    expect(loft).toContain("Sleep");
  });

  it("keeps filtered professional results separate from demos and repositories", () => {
    const html = station("collection");
    expect(html).toContain("1 result");
    expect(html).toContain("Plain-English SQL workflow over Snowflake");
    expect(html).not.toContain("Harbor regatta");
    expect(html).not.toContain("Payments production-support reporting");
  });

  it("shows only the matching route controls during a race", () => {
    expect(station("jobs", "race")).toContain("Cancel race");
    expect(station("jobs", "race")).not.toContain("Cancel delivery");
    expect(station("jobs")).toContain("Cancel delivery");
    expect(station("jobs")).not.toContain("Cancel race");
  });
});
