import assert from "node:assert/strict";
import test from "node:test";
import { compareGallery, listPublicRepos } from "./check-gallery.mjs";

function repo(name, archived = false) {
  return { html_url: `https://github.com/christianortel/${name}`, private: false, archived };
}

test("checks full links, tolerates case and trailing slash, and keeps warnings separate", () => {
  const gallery = ["Alpha/", "old", "gone"].map((name) => ({ href: repo(name).html_url }));
  const repos = [repo("alpha"), repo("old", true), repo("new"), repo("retired", true)];
  assert.deepEqual(compareGallery(repos, gallery), {
    missing: [repo("gone").html_url],
    archived: [repo("old").html_url],
    unlisted: [repo("new").html_url],
  });
});

test("fetches the next page with public, read-only requests", async () => {
  const rows = Array.from({ length: 101 }, (_, i) => repo(String(i)));
  let calls = 0;
  const result = await listPublicRepos(async (url, options) => {
    calls++;
    assert.equal(url.origin + url.pathname, "https://api.github.com/users/christianortel/repos");
    assert.equal(url.searchParams.get("page"), String(calls));
    assert.equal(url.searchParams.get("per_page"), "100");
    assert.equal(url.searchParams.get("type"), "owner");
    assert.equal(options.method ?? "GET", "GET");
    assert.equal(new Headers(options.headers).has("authorization"), false);
    return Response.json(rows.slice((calls - 1) * 100, calls * 100));
  });
  assert.equal(calls, 2);
  assert.deepEqual(result, rows);
});

test("never reports a partial list as complete after an API failure", async () => {
  const first = Array.from({ length: 100 }, (_, i) => repo(String(i)));
  await assert.rejects(
    listPublicRepos(async (url) =>
      url.searchParams.get("page") === "1"
        ? Response.json(first)
        : new Response(null, { status: 403 }),
    ),
    /HTTP 403 on page 2/,
  );
});

test("rejects malformed responses and non-public data", async () => {
  for (const data of [{}, [null], [{ ...repo("internal"), private: true }]]) {
    await assert.rejects(listPublicRepos(async () => Response.json(data)), /Unexpected public/);
  }
});
