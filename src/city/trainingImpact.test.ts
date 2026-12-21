import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, it } from "vitest";
import { createMotion, initPhysics } from "./mobility";
import { baseline, restoreJourney, train } from "./progress";
import { RideSpeed } from "./RideSpeed";
import { bikeLaunch, launchComparison, sprintTank } from "./trainingImpact";

beforeAll(async () => {
  await initPhysics();
});

it.each([
  { tune: 0, rain: false, storm: false },
  { tune: 1, rain: true, storm: false },
  { tune: 2, rain: true, storm: true },
] as const)("matches actual launch acceleration under %o", (settings) => {
  const motion = createMotion([]);
  try {
    motion.tune(settings.tune);
    for (const skill of [baseline.cycling, 12, 100]) {
      motion.fitness(20, skill);
      expect(motion.dispatch(0, 0, 0, 0)).toBe(true);
      motion.step({ ...settings, camera: 0, forward: 1, turn: 0, run: false });
      expect(motion.speed * 60).toBeCloseTo(bikeLaunch(skill, settings), 3);
    }
  } finally {
    motion.dispose();
  }
});

it("displays actual speed separately from launch and keeps the original rider baseline on reload", () => {
  const fresh = restoreJourney();
  const trained = train(fresh, "bike", 500, 4, 1);
  const html = (journey = fresh) =>
    renderToStaticMarkup(createElement(RideSpeed, { speed: 24, journey }));
  expect(html()).not.toContain("→");
  expect(html(restoreJourney(trained))).toContain("8.06 → 8.11 m/s²");
  expect(html(trained)).toContain("24 km/h");
  expect(launchComparison(14, undefined, 12)).toBe("8.11 → 8.16");
  expect(launchComparison(100, undefined, 100)).toBe("10.40");
});

it("reports the full sprint tank, including its fading end", () => {
  const j = train(restoreJourney(), "run", 100, 2, 1);
  const motion = createMotion([], true);
  try {
    motion.fitness(j.stats.endurance, 0);
    const frames = Number(sprintTank(j.stats.endurance)) * 60;
    const input = { camera: 0, forward: 1, turn: 0, run: true };
    for (let i = 0; i < Math.floor(frames); i++) motion.step(input);
    expect(motion.stamina).toBeGreaterThan(0);
    motion.step(input);
    expect(motion.stamina).toBe(0);
  } finally {
    motion.dispose();
  }
});
