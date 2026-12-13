// Definition search and the rhythm filter:
// /_w/search?q=...&syl=2&stress=1&page=N, ?like=lofty for synonyms of a word,
// ?rhyme=time for its rhymes (v0.17.0), ?pattern=s?bl* for words by their letters (v0.18.0),
// or ?m=a soft whispering sound for the definitions nearest in meaning (v0.21.0).
import config from "../../../../../w1913.config.ts";
import { patternResults, rhymesOf, searchDefinitions, searchQuotes, synonymsOf } from "../../../shared/search";
import { describesMeaning } from "../../../shared/meaning";
import { lookupWord } from "../../utils/lookup";
import { searchMeaning } from "../../utils/meaning";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const int = (v: unknown, max: number) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= max ? n : null; };

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const q = String(query.q ?? "").slice(0, 120);
  const like = String(query.like ?? "").slice(0, 60).trim();
  const rhyme = String(query.rhyme ?? "").slice(0, 60).trim();
  const rhythm = { syllables: int(query.syl, 12), stress: int(query.stress, 12) };
  const page = Math.max(1, Math.min(50, Number(query.page ?? 1) || 1));
  const per = config.features.resultsPerPage;
  // By meaning (v0.21.0): no pages and no rhythm, the nearest thirty.
  const m = String(query.m ?? "").slice(0, 120).trim();
  if (m) {
    const found = describesMeaning(m) ? await searchMeaning(m, per) : [];
    const off = found === null || found === "busy";
    // An answer that says "not now" must not be kept by a cache.
    setHeader(event, "cache-control", off ? "no-store" : `public, max-age=${config.cache.entrySeconds}`);
    const hits = off ? [] : found.map((h) => ({ slug: h.slug, headword: h.headword, pos: h.pos, marked: null, snippet: esc(h.text) }));
    return { query: m, total: hits.length, hits, broadened: false, page: 1, per, like: null, meaning: off ? (found === null ? "unavailable" : "busy") : "ok" };
  }
  setHeader(event, "cache-control", `public, max-age=${config.cache.entrySeconds}`);
  if (query.in === "quotes") {
    const authorKey = String(query.author ?? "").slice(0, 60);
    const author = authorKey ? (useDb().prepare("SELECT key, name FROM authors WHERE key = ?").get(authorKey) as { key: string; name: string } | undefined) ?? null : null;
    return { ...searchQuotes(useDb(), q, per, (page - 1) * per, author?.key ?? ""), page, per, like: null, author };
  }
  // Pattern search (v0.18.0): ?pattern=s?bl* or the anagrams of ?pattern=listen.
  const pattern = String(query.pattern ?? "").slice(0, 40).trim();
  if (pattern) return { ...patternResults(useDb(), pattern, rhythm, per, (page - 1) * per), page, per, like: null };
  if (rhyme) {
    const found = lookupWord(rhyme);
    if (!found) return { query: rhyme, total: 0, hits: [], broadened: false, page, per, like: null, rhyme: null, kind: null };
    const headword = (useDb().prepare("SELECT headword FROM pages WHERE slug = ?").get(found.slug) as { headword: string }).headword;
    return { ...rhymesOf(useDb(), found.slug, rhythm, per, (page - 1) * per), page, per, like: null, rhyme: { slug: found.slug, headword } };
  }
  if (like) {
    const found = lookupWord(like);
    if (!found) return { query: like, total: 0, hits: [], broadened: false, page, per, like: null };
    const headword = (useDb().prepare("SELECT headword FROM pages WHERE slug = ?").get(found.slug) as { headword: string }).headword;
    return { ...synonymsOf(useDb(), found.slug, rhythm, per, (page - 1) * per), page, per, like: { slug: found.slug, headword } };
  }
  return { ...searchDefinitions(useDb(), q, per, (page - 1) * per, rhythm), page, per, like: null };
});
