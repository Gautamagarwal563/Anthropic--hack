import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FC_KEY = process.env.FIRECRAWL_API_KEY;
const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, "..", "app", "data", "umd_corpus.json");

const URLS = [
  "https://www.cs.umd.edu/iribe",
  "https://www.lib.umd.edu/mckeldin",
  "https://stamp.umd.edu/about/about_stamp",
  "https://stamp.umd.edu/dining",
  "https://transportation.umd.edu/parking",
  "https://transportation.umd.edu/shuttle-um",
  "https://campus-map.umd.edu/",
  "https://accessibility.umd.edu/locations",
  "https://counseling.umd.edu/about/location",
  "https://health.umd.edu/visitus",
  "https://careers.umd.edu/about-us/contact-us",
  "https://reslife.umd.edu/about/contactus",
  "https://www.rhsmith.umd.edu/about/contact",
  "https://undergrad.cs.umd.edu/contact",
  "https://lib.umd.edu/about/locations-hours",
];

async function scrape(url) {
  const t0 = Date.now();
  try {
    const r = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: { Authorization: `Bearer ${FC_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, formats: ["markdown"], onlyMainContent: true, timeout: 30000 }),
    });
    const j = await r.json();
    const ms = Date.now() - t0;
    if (!j.success || !j.data?.markdown) { console.error(`[FAIL ${ms}ms] ${url}`); return null; }
    console.log(`[ok ${ms}ms] ${url} (${j.data.markdown.length}c)`);
    return { url, title: j.data.metadata?.title ?? url, description: j.data.metadata?.description ?? "", markdown: j.data.markdown.slice(0, 12000), scrapedAt: new Date().toISOString() };
  } catch (e) { console.error(`[ERR] ${url}: ${e.message}`); return null; }
}

const existing = JSON.parse(await readFile(OUT, "utf8"));
const have = new Set(existing.docs.map((d) => d.url));
const targets = URLS.filter((u) => !have.has(u));
console.log(`Existing: ${existing.docs.length}. Adding: ${targets.length} buildings…`);
const fresh = (await Promise.all(targets.map(scrape))).filter(Boolean);
const merged = [...existing.docs, ...fresh];
await writeFile(OUT, JSON.stringify({ docs: merged, scrapedAt: new Date().toISOString() }, null, 2));
console.log(`✓ Now ${merged.length} docs (added ${fresh.length})`);
