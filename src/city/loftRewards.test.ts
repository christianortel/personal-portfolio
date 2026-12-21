import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Apps from "./Apps";
import { defaults } from "./control";
import { LoftPreview } from "./LoftPreview";
import { loftAwards, loftMilestones, loftSpots } from "./loftProgress";
import { collectLoftReward, loftReward } from "./loftRewards";
import type { Passport } from "./Phone";
import { baseline, funds, purchase, restoreJourney } from "./progress";

const progress: Passport = {
  journey: restoreJourney(),
  fish: 0,
  rare: 0,
  photos: 0,
  medal: true,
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
};
const spots = loftSpots(loftAwards(loftMilestones(progress), []));

it("requires a real milestone, a loft visit and an explicit claim, once per tier", () => {
  const j = progress.journey;
  expect(collectLoftReward(j, progress, [], 1)).toBe(j);
  expect(collectLoftReward(j, { ...progress, medal: false }, spots, 1)).toBe(j);
  expect(collectLoftReward(j, progress, spots, 3)).toBe(j);
  const first = collectLoftReward(j, progress, spots, 1);
  expect(funds(first, 0)).toBe(2);
  expect(first.ledger).toEqual([{ reason: "Loft · 1 trophy", delta: 2 }]);
  const loaded = restoreJourney(JSON.parse(JSON.stringify(first)));
  expect(collectLoftReward(loaded, progress, spots, 1)).toBe(loaded);
  expect(collectLoftReward(loaded, progress, spots, 3)).toBe(loaded);
  const three = { ...progress, fish: 1, best: 50 };
  const second = collectLoftReward(loaded, three, spots, 3);
  expect(funds(second, 0)).toBe(6);
  expect(loftReward({ ...three, journey: second }, spots).next?.target).toBe(6);
  expect(collectLoftReward(second, three, spots, 6)).toBe(second);
  const six = {
    ...three,
    visited: ["profile", "school", "labs", "work", "projects"],
    exhibits: ["a", "b", "c"],
    journey: {
      ...second,
      finish: {
        ms: 30000,
        splits: [7000, 14000, 22000, 30000],
        visits: 0,
        sales: 0,
        jars: 0,
        queues: 0,
      },
    },
  };
  const final = collectLoftReward(six.journey, six, spots, 6);
  expect(funds(final, 0)).toBe(12);
  expect(loftReward({ ...six, journey: final }, spots).next).toBeUndefined();
  expect(collectLoftReward(final, six, spots, 6)).toBe(final);
});

it("offers a discounted preview without spending, hides owned items and blocks unaffordable purchases", () => {
  const j = restoreJourney({ stats: { ...baseline, charisma: 20 } });
  const render = (coins: number, journey = j, id = "lamp") =>
    renderToStaticMarkup(
      createElement(LoftPreview, {
        id,
        journey,
        coins,
        update: () => {
          throw Error("Unexpected purchase");
        },
        onClose: () => {},
      }),
    );
  expect(render(3)).toContain("disabled");
  expect(render(3)).toContain("1 short");
  expect(render(4)).toContain("Buy Lab blue light for 4 coins");
  expect(render(4)).toContain("Cancel preview");
  expect(render(4, j, "gold")).toBe("");
  expect(render(4, purchase(j, "lamp", 4))).toBe("");
  expect(funds(j, 4)).toBe(4);
});

it("offers previews from both panels and reserves collection for the room", () => {
  const noop = () => {};
  const props: ComponentProps<typeof Apps> = {
    panel: "shop",
    progress,
    settings: defaults,
    spots: [],
    live: true,
    event: "none",
    hour: 12,
    subject: "",
    hostName: "",
    contact: { name: "", action: "" },
    album: [],
    audio: () => null,
    home: noop,
    talk: noop,
    action: noop,
    launch: noop,
    configure: noop,
    select: noop,
    update: noop,
    go: noop,
    trial: noop,
    photo: noop,
    caseComplete: noop,
    ferry: noop,
  };
  const render = (patch: Partial<typeof props>) =>
    renderToStaticMarkup(createElement(Apps, { ...props, ...patch }));
  for (const panel of ["shop", "decor"] as const) {
    const html = render({ panel });
    expect(html.match(/Preview in loft/g)).toHaveLength(7);
    expect(html).toContain("Preview Reef aquarium in loft");
    expect(html).not.toContain("Preview Podium jacket");
    expect(render({ panel, live: false })).not.toContain("Preview in loft");
    expect(render({ panel, event: "race" })).not.toContain("Preview in loft");
  }
  expect(render({ panel: "decor" })).toContain("Visit loft for reward");
  expect(render({ panel: "wallet" })).toContain("Visit loft for reward");
  expect(render({ panel: "decor" })).not.toContain("Collect 2 coins");
  expect(render({ panel: "staff", spots })).toContain("Collect 2 coins");
  expect(render({ panel: "decor", spots })).toContain("Collect 2 coins");
});
