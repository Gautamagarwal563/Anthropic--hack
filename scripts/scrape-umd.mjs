#!/usr/bin/env node
// Pre-scrape every important UMD page via Firecrawl into app/data/umd_corpus.json.
// Runs in parallel; sync /v1/scrape per URL (markdown only). Idempotent — safe to re-run.
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FC_KEY = process.env.FIRECRAWL_API_KEY;
if (!FC_KEY) {
  console.error("FIRECRAWL_API_KEY not set");
  process.exit(1);
}

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "..", "app", "data", "umd_corpus.json");

const URLS = [
  // Top-of-funnel
  "https://www.umd.edu/",
  "https://umd.edu/admissions",
  "https://umd.edu/academics",
  "https://umd.edu/student-life",
  // Academics / classes — the namesake page
  "https://app.testudo.umd.edu/soc/",
  "https://academiccatalog.umd.edu/undergraduate/",
  "https://academiccatalog.umd.edu/undergraduate/colleges-schools/",
  "https://registrar.umd.edu/",
  "https://registrar.umd.edu/registration",
  "https://registrar.umd.edu/current/registration/dates-deadlines",
  // Mental health + wellness
  "https://counseling.umd.edu/",
  "https://counseling.umd.edu/services",
  "https://counseling.umd.edu/crisis",
  "https://health.umd.edu/",
  // Financial aid + scholarships
  "https://financialaid.umd.edu/",
  "https://financialaid.umd.edu/types-aid/scholarships",
  "https://financialaid.umd.edu/apply/fafsa",
  // Career
  "https://careers.umd.edu/",
  "https://careers.umd.edu/students",
  // Accessibility + diversity
  "https://accessibility.umd.edu/",
  "https://diversity.umd.edu/",
  // Day-to-day life
  "https://stamp.umd.edu/",
  "https://transportation.umd.edu/",
  "https://lib.umd.edu/",
  "https://reslife.umd.edu/",
  "https://dining.umd.edu/",
  "https://dining.umd.edu/menus-locations",
  // Writing + academic support
  "https://writingcenter.umd.edu/",
  "https://tutoring.umd.edu/",
  // Safety + Title IX
  "https://www.umpd.umd.edu/",
  "https://ocrsm.umd.edu/",
  // International / DSO
  "https://globalmaryland.umd.edu/offices/international-students-scholar-services",
  // CS + Smith — the most common majors at UMD
  "https://www.cs.umd.edu/",
  "https://undergrad.cs.umd.edu/",
  "https://www.rhsmith.umd.edu/programs/undergraduate",
];

async function scrape(url) {
  const t0 = Date.now();
  try {
    const res = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FC_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
        timeout: 25000,
      }),
    });
    const json = await res.json();
    const ms = Date.now() - t0;
    if (!json.success || !json.data?.markdown) {
      console.error(`[FAIL ${ms}ms] ${url}: ${json.error ?? "no markdown"}`);
      return null;
    }
    const md = json.data.markdown.slice(0, 12000); // cap per page
    console.log(`[ok   ${ms}ms] ${url} (${md.length}c)`);
    return {
      url,
      title: json.data.metadata?.title ?? url,
      description: json.data.metadata?.description ?? "",
      markdown: md,
      scrapedAt: new Date().toISOString(),
    };
  } catch (e) {
    console.error(`[ERR ${Date.now() - t0}ms] ${url}: ${e.message}`);
    return null;
  }
}

async function main() {
  console.log(`Scraping ${URLS.length} UMD URLs in parallel…`);
  const results = await Promise.all(URLS.map(scrape));
  const docs = results.filter(Boolean);
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ docs, scrapedAt: new Date().toISOString() }, null, 2));
  console.log(`\n✓ Wrote ${docs.length}/${URLS.length} pages → ${OUT}`);
}

main().catch((e) => {
  console.error("fatal", e);
  process.exit(1);
});
