import { expect, it } from "vitest";
import { readAddress, addressUrl, historyMethod, placeKey } from "./cityAddress";

const source = "https://christianortel.com/?ref=demo";
const read = (query: string) => readAddress(new URLSearchParams(query));

it.each([
  "stop=arcade",
  "stop=loft",
  "floor=roof",
  "island=agents",
  "tour=1",
  "view=ops",
  "view=portfolio&section=resume",
  "view=phone",
  "section=contacts&handset=1",
  "view=portfolio&section=collection&group=Demos&q=Warhol.ai&demo=warhol",
])("round trips %s", (query) => {
  const initial = read(query);
  const url = addressUrl(source, initial);
  expect(url.searchParams.get("ref")).toBe("demo");
  expect(readAddress(url.searchParams)).toEqual(initial);
});

it("pushes interior and demo changes but replaces search keystrokes", () => {
  const room = read("stop=projects");
  const library = read("stop=projects&section=collection&q=warhol");
  const demo = read("stop=projects&section=collection&q=warhol&demo=warhol");
  expect(historyMethod(room, library)).toBe("push");
  expect(historyMethod(library, { ...library, library: { q: "warp", group: "Demos" } })).toBe(
    "replace",
  );
  expect(historyMethod(library, demo)).toBe("push");
  expect(historyMethod(room, read(""))).toBe("push");
  expect(addressUrl(source + "&stop=projects", read("")).search).toBe("?ref=demo");
});
it("rejects unknown destinations, limits typed search and never enters a room in reader mode", () => {
  const entry = read(
    "view=portfolio&section=constructor&demo=unknown&stop=work&group=secret&q=" + "a".repeat(250),
  );
  expect(placeKey(entry)).toBeNull();
  expect(entry.panel).toBe("guide");
  expect(entry.demo).toBeNull();
  expect(entry.library.group).toBe("All");
  expect(entry.library.q).toHaveLength(160);
});
