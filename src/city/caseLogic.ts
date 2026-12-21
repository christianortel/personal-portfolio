import { PROFESSIONAL_CASES } from "@/lib/projects";

export function projectMatcher(query: string, group: string) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return (category: string, ...fields: string[]) => {
    if (group !== "All" && group !== category) return false;
    const text = [category, ...fields].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  };
}

export function matchingCases(match: ReturnType<typeof projectMatcher>) {
  return PROFESSIONAL_CASES.filter((item) =>
    match(
      "Professional",
      item.title,
      item.highlight,
      item.context,
      item.problem,
      item.approach,
      item.outcome,
      ...item.stack,
    ),
  );
}

// Fictional snapshots in chronological order. An issue can change status more than once.
export const updates = [
  { ticket: "A", state: "Open" },
  { ticket: "B", state: "Done" },
  { ticket: "A", state: "Done" },
  { ticket: "B", state: "Open" },
];

export function reportRows(latest: boolean) {
  return latest ? [...new Map(updates.map((row) => [row.ticket, row])).values()] : updates;
}

export const reviews = [
  { account: "A", review: 1 },
  { account: "A", review: 2 },
  { account: "B", review: 3 },
];

export function reviewCount(distinct: boolean) {
  return distinct ? new Set(reviews.map((row) => row.account)).size : reviews.length;
}

export const manifest = [
  { id: "P1", dollars: 120 },
  { id: "P2", dollars: 120 },
  { id: "P3", dollars: 80 },
];
export const batches = [
  { name: "A", rows: [manifest[0], manifest[0], manifest[2]] },
  { name: "B", rows: [manifest[0], manifest[1]] },
  { name: "C", rows: [manifest[2], manifest[0], manifest[1]] },
];

export const expectedTotal = manifest.reduce((sum, row) => sum + row.dollars, 0);

export function reconcile(rows: typeof manifest) {
  const total = rows.reduce((sum, row) => sum + row.dollars, 0);
  const missing = manifest.filter((p) => !rows.some((row) => row.id === p.id));
  const duplicate = rows.find((row, i) => rows.findIndex((p) => p.id === row.id) !== i);
  const changed = rows.find(
    (row) => !manifest.some((p) => p.id === row.id && p.dollars === row.dollars),
  );
  const issues = [
    duplicate && `Duplicate ${duplicate.id}`,
    ...missing.map((p) => `Missing ${p.id}`),
    changed && `Unexpected ID or amount for ${changed.id}`,
  ].filter(Boolean);
  return { total, issues };
}
