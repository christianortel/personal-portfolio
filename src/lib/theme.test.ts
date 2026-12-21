import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

const script = readFileSync("public/theme.js", "utf8");

function openPage(saved: string | null = null, blocked = false) {
  const classes = new Set<string>();
  const classList = {
    contains: (name: string) => classes.has(name),
    toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)),
  };
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), {
    documentElement: { classList },
    querySelector: () => null,
    closest: (selector: string) => selector === "button[data-toggle-theme]",
  });
  const device = Object.assign(new EventTarget(), { matches: false });
  const localStorage = {
    getItem: () => {
      if (blocked) throw new Error("blocked");
      return saved;
    },
    setItem: (key: string, value: string) => {
      if (blocked) throw new Error("blocked");
      if (key === "theme") saved = value;
    },
  };
  runInNewContext(script, {
    window,
    document,
    localStorage,
    matchMedia: () => device,
  });
  return {
    classes,
    saved: () => saved,
    toggle: () => document.dispatchEvent(new Event("click")),
    sync: (newValue: string | null) =>
      window.dispatchEvent(Object.assign(new Event("storage"), { key: "theme", newValue })),
    deviceDark: () => {
      device.matches = true;
      device.dispatchEvent(new Event("change"));
    },
  };
}

it("follows the device until a visitor chooses a theme and syncs changes between tabs", () => {
  const page = openPage();
  expect([...page.classes]).toEqual(["light"]);
  page.deviceDark();
  expect([...page.classes]).toEqual(["dark"]);
  page.toggle();
  expect(page.saved()).toBe("light");
  const next = openPage(page.saved());
  next.deviceDark();
  expect([...next.classes]).toEqual(["light"]);
  next.sync("dark");
  expect([...next.classes]).toEqual(["dark"]);
  next.sync("light");
  next.sync(null);
  expect([...next.classes]).toEqual(["dark"]);
});

it("still toggles when storage is unavailable", () => {
  const page = openPage(null, true);
  page.toggle();
  expect([...page.classes]).toEqual(["dark"]);
  page.toggle();
  expect([...page.classes]).toEqual(["light"]);
});
