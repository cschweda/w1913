// Tests for the v0.18.0 features: origins, pattern search, widened
// definition search, the period check's "already old" marks, word of the
// day and the sitemap's contents. The first group needs nothing; the second
// runs when the database has been built (it is in CI: .github/workflows/ci.yml).
import { existsSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import config from "../../../w1913.config.ts";
import { checkPassage } from "./check.ts";
import { FILE_LIKE, entryPath } from "./fold.ts";
import { ORIGINS, originOf } from "./origins.ts";
import { anagramKey, parsePattern } from "./pattern.ts";
import { patternResults, searchDefinitions, senseQuery } from "./search.ts";
import { SPREAD, anywhere, openAt } from "./reader.ts";

describe("origins", () => {
  it("reads the first language an etymology names", () => {
    expect(originOf("[L. sublimis: cf. F. sublime. Cf. Sumptuous.]")?.code).toBe("latin");
    expect(originOf("[F. sublime, fr. L. sublimis.]")?.code).toBe("french");
    expect(originOf("[OE. night, niht, AS. neaht, niht; akin to D. nacht]")?.code).toBe("old-english");
    expect(originOf("[Icel. saga.]")?.name).toBe("Icelandic");
  });
  it("passes over Prov. (provincial) and abbreviations inside words", () => {
    expect(originOf("[Prov. E. bogle, a goblin.]")?.code).toBe("english");
    expect(originOf("[Etymol. uncertain.]")).toBeNull();
    expect(originOf("[Pref. un- + able.]")).toBeNull();
    expect(originOf(null)).toBeNull();
  });
  it("gives every origin a distinct code and a name", () => {
    expect(new Set(ORIGINS.map((o) => o.code)).size).toBe(ORIGINS.length);
    for (const o of ORIGINS) expect(o.name.length).toBeGreaterThan(1);
  });
});

describe("pattern search: reading the query", () => {
  it("keeps wildcards and folds the rest", () => {
    expect(parsePattern("S?bl*")).toEqual({ kind: "pattern", shown: "s?bl*", glob: "s?bl*" });
    expect(parsePattern("c_t")).toMatchObject({ kind: "pattern", glob: "c?t" });
    expect(parsePattern("**ing")).toMatchObject({ glob: "*ing" });
  });
  it("asks for anagrams when there is no wildcard", () => {
    expect(parsePattern("Listen")).toEqual({ kind: "anagram", shown: "listen", key: "eilnst" });
    expect(anagramKey("silent")).toBe(anagramKey("tinsel"));
    expect(anagramKey("a")).toBeNull();
  });
  it("refuses patterns that would list the dictionary, and never passes other GLOB syntax on", () => {
    expect(parsePattern("*")).toBeNull();
    expect(parsePattern("a*")).toBeNull();
    // Folding removes GLOB's brackets, so a character class cannot reach the database.
    expect(parsePattern("[a-z]*zz")?.glob).toBe("az*zz");
    expect(parsePattern("   ")).toBeNull();
    expect(parsePattern("*a*b*c*d")?.glob).toBe("*a*b*c*d");
    expect(parsePattern("*a*b*c*d*e")).toBeNull();
  });
});

describe("definition search: the per-sense query", () => {
  it("is the content words, each quoted", () => {
    expect(senseQuery("to walk in one's sleep")).toBe('"walk" AND "sleep"');
    // Only little words: they are kept, as in the page-level query.
    expect(senseQuery("of the")).toBe('"of" AND "the"');
    expect(senseQuery(" ;; ")).toBeNull();
  });
});

describe("period check: words already old in 1913", () => {
  const has = (f: string) => ["he", "went", "eftsoons", "to", "the", "taxi"].includes(f);
  const dated = (f: string) => (f === "eftsoons" ? "obs" : null);
  it("lists a dated word with its mark and leaves the rest alone", () => {
    const c = checkPassage("He went eftsoons to the taxi. Eftsoons!", has, true, dated);
    expect(c.dated).toEqual([{ word: "eftsoons", count: 2, mark: "obs" }]);
    expect(c.missing).toEqual([]);
    expect(c.tokens.filter((t) => t.dated).map((t) => t.text)).toEqual(["eftsoons", "Eftsoons"]);
  });
  it("marks nothing when no dated list is given", () => {
    expect(checkPassage("He went eftsoons.", has).dated).toEqual([]);
  });
});

describe("file-like addresses", () => {
  it("are told apart from words", () => {
    for (const s of ["wp-login.php", "apple-touch-icon-precomposed.png", "ads.txt", ".env", "favicon.ico"]) expect(FILE_LIKE.test(s), s).toBe(true);
    for (const s of ["sublime", "will-o-the-wisp", "a", "bill-of-fare"]) expect(FILE_LIKE.test(s), s).toBe(false);
  });
});

const file = path.join(import.meta.dirname, "../../..", config.paths.devDatabase);
describe.skipIf(!existsSync(file))("v0.18.0 features against the database", () => {
  const db = existsSync(file) ? new Database(file, { readonly: true }) : (null as unknown as Database.Database);
  const slugs = (r: { hits: { slug: string }[] }, n = 10) => r.hits.slice(0, n).map((h) => h.slug);

  it("finds words by pattern, shortest first", () => {
    const r = patternResults(db, "s?bl*", {}, 30, 0);
    expect(r.pattern?.kind).toBe("pattern");
    expect(slugs(r, 30)).toEqual(expect.arrayContaining(["sable", "sublime"]));
    expect(r.hits[0]!.headword.length).toBeLessThanOrEqual(r.hits.at(-1)!.headword.length);
  });
  it("finds anagrams", () => {
    expect(slugs(patternResults(db, "listen", {}, 30, 0)).sort()).toEqual(["enlist", "listen", "silent", "tinsel"]);
  });
  it("narrows a pattern by syllables", () => {
    const r = patternResults(db, "*ation", { syllables: 2 }, 30, 0);
    expect(r.total).toBeGreaterThan(0);
    expect(slugs(r, 30)).toContain("nation");
    expect(slugs(r, 30)).not.toContain("abdication");
  });
  it("ranks a sense that holds the whole phrase first", () => {
    expect(slugs(searchDefinitions(db, "dread of water"), 3)).toContain("hydrophobia");
    expect(slugs(searchDefinitions(db, "government by the few"), 5)).toContain("oligarchy");
  });
  it("widens a thin search with the dictionary's own synonyms, and says so", () => {
    const r = searchDefinitions(db, "to walk in one's sleep");
    expect(slugs(r, 5)).toEqual(expect.arrayContaining(["somnambulation"]));
    const wide = searchDefinitions(db, "abash lodger");
    if (wide.widened) for (const w of wide.widened) expect(w.also.length).toBeGreaterThan(0);
  });
  it("keeps origins, dated marks and a word for every day", () => {
    const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
    expect(n("SELECT pages AS n FROM origins WHERE code = 'latin'")).toBeGreaterThan(10000);
    expect(n("SELECT count(*) AS n FROM page_origins WHERE slug = 'saga' AND code = 'icelandic'")).toBe(1);
    expect(n("SELECT count(*) AS n FROM pages WHERE dated IS NOT NULL")).toBeGreaterThan(5000);
    const days = n("SELECT count(*) AS n FROM entries WHERE wotd IS NOT NULL");
    expect(days).toBeGreaterThan(5000);
    // The places are 0…n-1 with none missing or doubled, so every day has exactly one word.
    expect(n("SELECT count(DISTINCT wotd) AS n FROM entries WHERE wotd IS NOT NULL")).toBe(days);
    expect(n("SELECT max(wotd) AS n FROM entries")).toBe(days - 1);
  });
  it("opens the dictionary at a headword, and turning pages walks it in order without gaps", () => {
    const here = openAt(db, "sublime")!;
    expect(here.words.map((w) => w.slug).slice(0, 3)).toEqual(["sublime", "sublimed", "sublimely"]);
    expect(here.words).toHaveLength(SPREAD);
    expect(here.words[0]!.entries.length).toBeGreaterThan(1);
    const next = openAt(db, here.next!)!;
    expect(next.words[0]!.slug).toBe(here.next);
    // Back from the next page is this page again.
    expect(next.prev).toBe("sublime");
    expect(openAt(db, "zzzznotaword")).toBeNull();
    // The two ends of the book.
    const first = openAt(db, "a")!;
    expect(first.prev).toBeNull();
    const lastSlug = (db.prepare("SELECT slug FROM pages ORDER BY rank DESC LIMIT 1").get() as { slug: string }).slug;
    const end = openAt(db, lastSlug)!;
    expect(end.next).toBeNull();
    expect(end.words).toHaveLength(1);
    expect(end.place).toBe(1);
    // Anywhere is a real place.
    expect(openAt(db, anywhere(db)!)).not.toBeNull();
  });
  it("gives an entry a recording wherever it has a sounds-like, and homographs their own", () => {
    const rows = db.prepare("SELECT pos, sounds, clip FROM entries WHERE slug = 'record' ORDER BY ord").all() as { pos: string; sounds: string | null; clip: string | null }[];
    const noun = rows.find((r) => r.pos === "n.")!;
    const verb = rows.find((r) => r.pos === "v. t.")!;
    expect(noun.clip).toMatch(/^[0-9a-f]{16}$/);
    expect(verb.clip).toMatch(/^[0-9a-f]{16}$/);
    expect(noun.clip).not.toBe(verb.clip);
    const n = db.prepare("SELECT count(*) AS n FROM entries WHERE (sounds IS NULL) != (clip IS NULL)").get() as { n: number };
    expect(n.n).toBe(0);
  });
  it("sets quotations in notes and synonym essays as quotations (data 0.8)", () => {
    // A note: "abdicate" has one with a quotation from Gibbon.
    const body = (db.prepare("SELECT group_concat(body_html, '') AS h FROM entries WHERE slug = 'abdicate'").get() as { h: string }).h;
    expect(body).toMatch(/class="note"><span class="cap">Note<\/span>.*?<blockquote class="qt">.*?<a href="\/author\/gibbon"/s);
    // An essay: the quotation is on its author's page, pointing at the Synonyms block.
    const inEssays = db.prepare("SELECT count(*) AS n FROM quotes WHERE anchor LIKE '%-syn'").get() as { n: number };
    expect(inEssays.n).toBeGreaterThan(300);
    const essay = db.prepare("SELECT html FROM essays WHERE from_slug = 'abash'").get() as { html: string };
    expect(essay.html).toMatch(/<blockquote class="qt">.*Satan stood/s);
  });
  it("gives the Read page each entry's sound and recording (v0.21.2)", () => {
    const saucy = openAt(db, "saucy")!.words[0]!.entries[0]!;
    expect(saucy.sounds).toBe("SAW-see");
    expect(saucy.clip).toMatch(/^[0-9a-f]{16}$/);
  });
  it("lists pages for the sitemap at the address each really has", () => {
    // A dictionary word that is also a site address (check, search, origins) lives under /w/.
    const reserved = (db.prepare("SELECT slug FROM pages").all() as { slug: string }[]).filter((p) => (config.reservedWords as readonly string[]).includes(p.slug));
    expect(reserved.length).toBeGreaterThan(3);
    for (const p of reserved) expect(entryPath(p.slug)).toBe(`/w/${p.slug}`);
    expect(entryPath("sublime")).toBe("/sublime");
  });
});
