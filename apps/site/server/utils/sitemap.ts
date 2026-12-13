// The sitemap (sitemaps.org): an index at /sitemap.xml naming one file for the
// site's own pages (with every label and author) and one per ENTRIES_PER_FILE
// entry pages, in dictionary order. Every address is the canonical one
// (entryPath: reserved words under /w/). Built from the database on request
// and cached by browsers and nginx for a day.
import config from "../../../../w1913.config.ts";
import { entryPath } from "../../shared/fold.ts";

/** Entry pages per sitemap file. The protocol allows 50,000; smaller files are fetched and re-read more cheaply. */
export const ENTRIES_PER_FILE = 20000;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
const abs = (path: string) => esc(`${config.site.url}${encodeURI(path)}`);

/** The site's own pages worth indexing. Search results, saved words and card decks are per-visitor or noindex. */
export const STATIC_PATHS = ["/", "/search", "/label", "/author", "/synonyms", "/origins", "/check", "/cards", "/about", "/about/privacy"];

export function sitemapFiles(): string[] {
  const n = (useDb().prepare("SELECT count(*) AS n FROM pages").get() as { n: number }).n;
  return ["pages", ...Array.from({ length: Math.ceil(n / ENTRIES_PER_FILE) }, (_, i) => `entries-${i + 1}`)];
}

export function sitemapIndexXml(modified: string): string {
  const items = sitemapFiles().map((f) => `<sitemap><loc>${abs(`/sitemaps/${f}.xml`)}</loc><lastmod>${modified}</lastmod></sitemap>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>\n`;
}

/** One sitemap file by name ("pages", "entries-3"), or null when there is no such file. */
export function sitemapXml(name: string, modified: string): string | null {
  const db = useDb();
  let paths: string[];
  if (name === "pages") {
    const labels = db.prepare("SELECT code FROM labels WHERE pages > 0 ORDER BY code").all() as { code: string }[];
    const authors = db.prepare("SELECT key FROM authors ORDER BY key").all() as { key: string }[];
    const origins = db.prepare("SELECT code FROM origins ORDER BY code").all() as { code: string }[];
    paths = [...STATIC_PATHS, ...labels.map((l) => `/label/${l.code}`), ...authors.map((a) => `/author/${a.key}`), ...origins.map((o) => `/origins/${o.code}`)];
  } else {
    const m = /^entries-([1-9]\d{0,3})$/.exec(name);
    if (!m) return null;
    const from = (Number(m[1]) - 1) * ENTRIES_PER_FILE;
    const rows = db.prepare("SELECT slug FROM pages WHERE rank >= ? AND rank < ? ORDER BY rank").all(from, from + ENTRIES_PER_FILE) as { slug: string }[];
    if (!rows.length) return null;
    paths = rows.map((r) => entryPath(r.slug));
  }
  const urls = paths.map((p) => `<url><loc>${abs(p)}</loc><lastmod>${modified}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
