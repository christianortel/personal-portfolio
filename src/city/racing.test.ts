import { it, expect } from "vitest";
import { createMotion, initPhysics } from "./mobility";
import { compare } from "./experiment";
import { advanceRun, defaults } from "./control";
import { guideRide, pacePoint, restoreFinish, restoreTrail, rideLog } from "./racing";
import { createSimulation } from "./simulation";
import {
  engage,
  finishRace,
  train,
  compete,
  restoreJourney,
  hasRod,
  equip,
  grant,
} from "./progress";

it("runs identical conditions and changes only the event or the selected policy", () => {
  const result = compare(defaults, "race");
  expect(compare(defaults, "race")).toEqual(result);
  const [base, race] = result;
  expect(race.kmh).toBeLessThan(base.kmh);
  expect(race.jars).toBeGreaterThan(base.jars);
  expect(race.mean_queue).toBeGreaterThan(base.mean_queue);
  const [a, b] = compare(defaults, "pedestrian");
  expect(a.event).toBe(b.event);
  expect(a.kmh).not.toBe(b.kmh);
});
it("releases queued cars and maintains independent records after the event", () => {
  const city = createSimulation();
  const log = rideLog(city.snapshot());
  for (let step = 1; step <= 60; step++) {
    city.update(1, 0, 5, [], { ...defaults, low: false, event: "race" });
    if (step % 15 === 0) log.gate(step * 1000);
    log.record(step * 1000, 0, step / 2);
  }
  const { result, path } = log.finish(city.snapshot());
  expect(result.queues).toBeGreaterThan(0);
  const j = finishRace(restoreJourney(), result, path);
  expect(j.energy).toBe(90);
  expect(restoreJourney(JSON.parse(JSON.stringify(j)))).toEqual(j);
  expect(pacePoint(path, 2500)?.z).toBe(1.25);
  expect(restoreTrail([[1, NaN, 1]])).toEqual([]);
  expect(restoreFinish({ ...result, ms: 100 })).toBeUndefined();
  for (let step = 0; step < 20; step++) city.update(1, 0, 5, [], { ...defaults, low: false });
  expect(city.snapshot().moving).toBeGreaterThan(0);
});
it("rides all four gates under assisted forward input with stock parked vehicles", async () => {
  await initPhysics();
  const m = createMotion([]);
  try {
    expect(m.dispatch(0, -1.8, 13.8, Math.PI)).toBe(true);
    let stage = 0;
    for (let i = 0; i < 2400 && stage < 4; i++) {
      const { x, z } = m.position();
      const { turn, brake } = guideRide(stage, x, z, m.yaw, m.speed);
      m.step({ turn, forward: 1, run: brake, camera: 0 });
      stage = advanceRun(stage, x, z, "bike");
    }
    expect(stage, JSON.stringify(m.position())).toBe(4);
  } finally {
    m.dispose();
  }
});
it("requires fresh topics, an equipped rod and training energy", () => {
  const empty = restoreJourney({ energy: 0 });
  const j = engage(empty, "Imani", "archive");
  expect(engage(j, "Imani", "Archive")).toBe(j);
  expect(train(j, "bench", 500, 8, 1)).toBe(j);
  expect(compete(j, 1, 300, true, 2)).toBe(j);
  const rod = grant(j, "carbon");
  expect(hasRod(rod)).toBe(false);
  expect(hasRod(equip(rod, "carbon"))).toBe(true);
});
