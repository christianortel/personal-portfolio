import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect, vi } from "vitest";
import Terminals from "./Terminals";

function open(id: "work" | "labs") {
  const onComplete = vi.fn();
  const html = renderToStaticMarkup(createElement(Terminals, { id, onComplete }));
  expect(onComplete).not.toHaveBeenCalled();
  return html;
}
it("starts with seven simulated payments and keeps the inclusive boundary visible", () => {
  const html = open("work");
  expect(html.match(/<tr>/g)).toHaveLength(8);
  expect(html).toContain("$500");
  expect(html).toContain("Payment state");
  expect(html).not.toContain("Aggregate");
  expect(html).not.toContain("<input");
});
it("starts with a revision mismatch and a clearly fictional certificate", () => {
  const html = open("labs");
  expect(html).toContain("Rev 02");
  expect(html).toContain("Revision<b>01</b>");
  expect(html).toContain("No test results");
  expect(html.match(/aria-label="COA-/g)).toHaveLength(4);
  expect(html).not.toContain("ledger");
});
