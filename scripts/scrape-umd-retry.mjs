#!/usr/bin/env node
// Retry the URLs that timed out in the first pass, with bigger timeout + serial execution.
// Merges results into the existing umd_corpus.json (no overwrite of good docs).
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FC_KEY = process.env.FIRECRAWL_API_KEY;
if (!FC_KEY) { console.error("FIRECRAWL_API_KEY not set"); process.exit(1); }

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "..", "app", "data", "umd_corpus.json");

const RETRY_URLS = [
  "https://undergrad.cs.umd.edu/",
  "https://counseling.umd.edu/crisis",
  "https://counseling.umd.edu/services",
  "https://academiccatalog.umd.edu/undergraduate/",
  "https://academiccatalog.umd.edu/undergraduate/colleges-schools/",
  "https://careers.umd.edu/students",
  "https://umd.edu/student-life",
  "https://writingcenter.umd.edu/",
  "https://financialaid.umd.edu/types-aid/scholarships",
  "https://financialaid.umd.edu/apply/fafsa",
  "https://lib.umd.edu/",
];

async function scrape(url) {
  const t0 = Date.now();
  try {
    const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: { Authorization: `Bearer ${FC_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true, timeout: 60000 }),
    });
    const json = await res.json();
    const ms = Date.now() - t0;
    if (!json.success || !json.data?.markdown) {
      console.error(`[FAIL ${ms}ms] ${url}`);
      return null;
    }
    console.log(`[ok   ${ms}ms] ${url} (${json.data.markdown.length}c)`);
    return {
      url,
      title: json.data.metadata?.title ?? url,
      description: json.data.metadata?.description ?? "",
      markdown: json.data.markdown.slice(0, 12000),
      scrapedAt: new Date().toISOString(),
    };
  } catch (e) {
    console.error(`[ERR ${Date.now() - t0}ms] ${url}: ${e.message}`);
    return null;
  }
}

async function main() {
  const existing = JSON.parse(await readFile(OUT, "utf8"));
  const have = new Set(existing.docs.map((d) => d.url));
  console.log(`Existing: ${existing.docs.length} docs. Retrying ${RETRY_URLS.length}…`);
  const fresh = [];
  for (const url of RETRY_URLS) {
    if (have.has(url)) continue;
    const doc = await scrape(url);
    if (doc) fresh.push(doc);
  }
  const merged = [...existing.docs, ...fresh];
  await writeFile(OUT, JSON.stringify({ docs: merged, scrapedAt: new Date().toISOString() }, null, 2));
  console.log(`\n✓ Now have ${merged.length} docs (added ${fresh.length})`);
}

main().catch((e) => { console.error("fatal", e); process.exit(1); });
