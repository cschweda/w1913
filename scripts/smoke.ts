// pnpm smoke [base-url]
// A browserless check of a running W1913 (default http://localhost:3913):
// every kind of page and data route answers as it should, with the headers
// the site promises. Used by CI after a production build (.github/workflows/
// ci.yml) and handy after `pnpm dev` or a deploy:
//   pnpm smoke https://w1913.com
// Exit status 0 when every check passes, 1 otherwise. No dependencies.
const base = (process.argv[2] ?? "http://localhost:3913").replace(/\/$/, "");

interface Check {
  path: string;
  /** Expected status; redirects are not followed. Default 200. */
  status?: number;
  /** The body must match. */
  body?: RegExp;
  /** Response headers that must match. */
  headers?: Record<string, RegExp>;
  /** A redirect must lead here (path only). */
  location?: string;
  /** Ask for JSON rather than a page. */
  json?: boolean;
  /** The request method. Default GET. */
  method?: "GET" | "HEAD";
}

const checks: Check[] = [
  { path: "/", body: /Look up any word/, headers: { "cache-control": /max-age=\d+/, etag: /^W\// } },
  { path: "/sublime", body: /Lifted up; high in place/, headers: { etag: /^W\// } },
  { path: "/Sublime", status: 301, location: "/sublime" },
  { path: "/walked", status: 302, location: "/walk?from=walked" },
  { path: "/bill-of-fare", status: 302, location: "/bill#n4-p-bill-of-fare" },
  { path: "/w/check", body: /<h1/ },
  { path: "/zzzznotaword", status: 404, body: /Not in this dictionary/ },
  { path: "/apple-touch-icon-precomposed.png", status: 404 },
  { path: "/wp-login.php", status: 404 },
  { path: "/search?q=walk+idly", body: /Saunter/ },
  { path: "/search?pattern=s%3Fbl*", body: /Sublime/ },
  { path: "/search?pattern=listen", body: /Silent/ },
  { path: "/search?like=lofty&syl=2&stress=1", body: /Stately/ },
  { path: "/search?rhyme=night", body: /Bight/ },
  { path: "/search?q=sleep&in=quotes", body: /quotation/ },
  { path: "/label", body: /Obsolete/ },
  { path: "/label/nautical", body: /Nautical/ },
  { path: "/origins", body: /Icelandic/ },
  { path: "/origins/icelandic", body: /Words from/ },
  { path: "/origins/klingon", status: 404 },
  { path: "/author", body: /Shakespeare/ },
  { path: "/author/shakespeare", body: /<h1/ },
  { path: "/synonyms", body: /<h1/ },
  { path: "/synonyms/compare?w=abandon,desert,forsake", body: /Forsake/ },
  { path: "/check", body: /1890s narrator/ },
  { path: "/cards", body: /Cards/ },
  { path: "/saved", body: /<h1/ },
  { path: "/about", body: /id="offline"/ },
  { path: "/about/privacy", body: /id="browser"/ },
  { path: "/about/preferences", body: /id="voice"/ },
  { path: "/w/random", status: 302, headers: { "cache-control": /no-store/ } },
  { path: "/w/open", status: 302, headers: { "cache-control": /no-store/, location: /\/open\/[a-z0-9-]+$/ } },
  { path: "/open/sublime", body: /Sublimely/, headers: { etag: /^W\// } },
  { path: "/open/sublime", body: /name="robots" content="noindex, follow"/ },
  { path: "/open/zzzznotaword", status: 404 },
  { path: "/w/go?q=sublim", status: 302, location: "/sublime" },
  { path: "/_w/go?q=sublim", json: true, body: /"\/sublime"/ },
  { path: "/_w/go?q=walked", json: true, body: /"\/walk"/ },
  { path: "/_w/suggest?q=sub", json: true, body: /"slug"/ },
  { path: "/_w/today", json: true, body: /"headword"/ },
  { path: "/_w/search?q=dread+of+water", json: true, body: /"hydrophobia"/ },
  // By meaning (v0.21.0): answers where the pack is installed, says so where it is not (CI, a fresh clone).
  { path: "/_w/search?m=a+morbid+fear+of+water", json: true, body: /"meaning":"unavailable"|"hydrophobia".*"meaning":"ok"/ },
  { path: "/_w/words?v=0", body: /^a\n/, headers: { "cache-control": /no-cache/ } },
  { path: "/_w/words?set=dated", body: /\t(obs|archaic)\n/ },
  { path: "/healthz", json: true, body: /"ok":\s*true/, headers: { "cache-control": /no-store/ } },
  { path: "/sitemap.xml", body: /<sitemapindex/, headers: { "content-type": /xml/ } },
  { path: "/sitemaps/pages.xml", body: /\/origins\/latin</ },
  { path: "/sitemaps/entries-1.xml", body: /<loc>[^<]+\/a<\/loc>/ },
  { path: "/sitemaps/entries-999.xml", status: 404 },
  { path: "/feed.xml", body: /<feed xmlns/, headers: { "content-type": /atom\+xml/ } },
  { path: "/robots.txt", body: /Sitemap: / },
  { path: "/llms.txt", body: /# W1913/ },
  { path: "/opensearch.xml", body: /OpenSearchDescription/ },
  { path: "/manifest.webmanifest", body: /"short_name"/ },
  { path: "/sw.js", body: /addEventListener\("fetch"/, headers: { "cache-control": /no-cache/ } },
  { path: "/w/shell", body: /id="__nuxt"/, headers: { "x-robots-tag": /noindex/ } },
  // Refusals and HEAD (the red/blue audit of 12 Dec 2026, R2 and R3).
  { path: "/%E0%A4%A", status: 400 },
  { path: "/healthz", method: "HEAD", headers: { "content-type": /json/ } },
  { path: "/sitemap.xml", method: "HEAD", headers: { "content-type": /xml/ } },
  { path: "/apple-touch-icon.png", headers: { "content-type": /image\/png/ } },
  { path: "/og/sublime.png", headers: { "content-type": /image\/png/, "cache-control": /max-age=86400/ } },
  { path: "/og/zzzznotaword.png", status: 404 },
  { path: "/sublime", body: /property="og:image" content="[^"]+\/og\/sublime\.png"/ },
  { path: "/fonts/InterVariable-4.1-latin.woff2", headers: { "cache-control": /immutable/ } },
];

let failed = 0;
for (const c of checks) {
  const problems: string[] = [];
  try {
    const res = await fetch(base + c.path, { method: c.method ?? "GET", redirect: "manual", headers: { accept: c.json ? "application/json" : "text/html,*/*" } });
    const want = c.status ?? 200;
    if (res.status !== want) problems.push(`status ${res.status}, expected ${want}`);
    if (c.location) {
      const got = (res.headers.get("location") ?? "").replace(base, "");
      if (got !== c.location) problems.push(`redirects to ${got || "(nothing)"}, expected ${c.location}`);
    }
    for (const [name, re] of Object.entries(c.headers ?? {})) {
      const v = res.headers.get(name) ?? "";
      if (!re.test(v)) problems.push(`header ${name}: "${v}" does not match ${re}`);
    }
    if (c.body && !c.body.test(await res.text())) problems.push(`body does not match ${c.body}`);
    if (res.headers.get("x-powered-by")) problems.push("sends x-powered-by");
  } catch (err) {
    problems.push((err as Error).message);
  }
  if (problems.length) failed++;
  console.log(`${problems.length ? "FAIL" : "ok  "} ${c.method === "HEAD" ? "HEAD " : ""}${c.path}${problems.length ? `\n       ${problems.join("\n       ")}` : ""}`);
}
console.log(failed ? `\n${failed} of ${checks.length} checks failed against ${base}.` : `\nAll ${checks.length} checks passed against ${base}.`);
process.exit(failed ? 1 : 0);
