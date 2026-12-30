import { PUBLIC_REPOS } from "../src/lib/projects.ts";

const endpoint = "https://api.github.com/users/christianortel/repos";
const pageSize = 100;

export async function listPublicRepos(request = fetch) {
  const repos = [];
  for (let page = 1; ; page++) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      type: "owner",
      sort: "full_name",
      per_page: String(pageSize),
      page: String(page),
    });
    const response = await request(url, {
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10" },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw new Error(`GitHub returned HTTP ${response.status} on page ${page}.`);
    }

    const batch = await response.json();
    if (
      !Array.isArray(batch) ||
      batch.some(
        (repo) =>
          typeof repo?.html_url !== "string" ||
          typeof repo.archived !== "boolean" ||
          repo.private !== false,
      )
    ) {
      throw new Error(`Unexpected public repository data on page ${page}.`);
    }
    repos.push(...batch);
    if (batch.length < pageSize) return repos;
  }
}

function key(href) {
  return href.replace(/\/$/, "").toLowerCase();
}

export function compareGallery(repos, gallery = PUBLIC_REPOS) {
  const byUrl = new Map(repos.map((repo) => [key(repo.html_url), repo]));
  const missing = [];
  const archived = [];
  for (const { href } of gallery) {
    const repo = byUrl.get(key(href));
    if (!repo) missing.push(href);
    else if (repo.archived) archived.push(href);
  }
  const listed = new Set(gallery.map(({ href }) => key(href)));
  const unlisted = repos
    .filter((repo) => !repo.archived && !listed.has(key(repo.html_url)))
    .map((repo) => repo.html_url);
  return { missing, archived, unlisted };
}

if (import.meta.main) {
  try {
    const repos = await listPublicRepos();
    const { missing, archived, unlisted } = compareGallery(repos);
    console.log(`Checked ${PUBLIC_REPOS.length} gallery links against ${repos.length} public repos.`);
    for (const url of missing) console.log("No public match", url);
    for (const url of archived) console.log("Archived", url);
    for (const url of unlisted) console.log("Outside the gallery", url);
    if (missing.length) process.exitCode = 1;
  } catch (error) {
    const detail = error.cause?.code ?? error.message;
    console.error("Could not check the gallery.", detail);
    process.exitCode = 2;
  }
}
