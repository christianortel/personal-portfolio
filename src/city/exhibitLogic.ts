export const exhibitIds = ["projects", "work", "ventures", "labs", "wiki"] as const;
export type ExhibitId = (typeof exhibitIds)[number];

function neighbors(a: number, b: number, width: number) {
  const dx = Math.abs((a % width) - (b % width));
  const dy = Math.abs(Math.floor(a / width) - Math.floor(b / width));
  return dx + dy === 1;
}

export const sites = [0, 2, 3, 5, 6, 8, 9, 10, 11, 13];
export const sensorLimit = 3;
export function scanned(cell: number, sensors: number[]) {
  return sensors.some((s) => s === cell || neighbors(s, cell, 4));
}

export interface Query {
  state: "open" | "closed";
  comparison: "<" | ">" | ">=";
  order: "ASC" | "DESC";
}

const cases = [
  { id: "C1", state: "open", days: 7 },
  { id: "C2", state: "closed", days: 3 },
  { id: "C3", state: "open", days: 14 },
  { id: "C4", state: "closed", days: 11 },
  { id: "C5", state: "open", days: 4 },
  { id: "C6", state: "closed", days: 6 },
  { id: "C7", state: "open", days: 9 },
];

export function queryCases({ state, comparison, order }: Query) {
  return cases
    .filter((c) => c.state === state)
    .filter(({ days }) =>
      comparison === "<" ? days < 7 : comparison === ">" ? days > 7 : days >= 7,
    )
    .sort((a, b) => (order === "ASC" ? a.days - b.days : b.days - a.days));
}

export const orders = [6, 7, 11, 12];
export const cartons = [1, 7, 3, 2, 5, 4, 8, 6];

export function packed(cartons: number[]) {
  return orders.map((_, i) => cartons[2 * i] + cartons[2 * i + 1]);
}

export const lots = ["A-24", "B-37", "A-27", "A-37", "B-27"];
export const certificates = ["?-37", "B-?7", "A-3?", "?-27", "A-2?"];
export function compatible(lot: string, certificate: string) {
  return (
    lot.length === certificate.length && [...certificate].every((c, i) => c === "?" || c === lot[i])
  );
}

export const letters = "ELUTS" + "DYDRE" + "OATAV" + "MDWEI";
export const glossary = [
  { word: "DATA", clue: "Facts collected for analysis" },
  { word: "STUDY", clue: "A research investigation" },
  { word: "MODEL", clue: "A simplified representation" },
  { word: "REVIEW", clue: "A summary of prior research" },
];
export function canTrace(path: number[], cell: number) {
  return !path.includes(cell) && (!path.length || neighbors(path[path.length - 1], cell, 5));
}
