// Pattern search (v0.18.0, DESIGN.md §4 "Deferred" until now): words by their
// letters. Kept free of Nuxt so tests can run it against the database.
//   s?bl*      "?" is one letter, "*" any run of letters (none included)
//   listen     no wildcard: the anagrams of these letters
// Matching is on the folded spelling (lower case, no accents or marks), over
// headwords and variant spellings, never listed inflections.
import type Database from "better-sqlite3";
import { foldForCompare } from "./fold.ts";

/** The letters of a folded spelling, sorted: equal for anagrams. Null when there are fewer than two letters. */
export function anagramKey(fold: string): string | null {
  const letters = fold.replace(/[^a-z]/g, "");
  return letters.length >= 2 ? [...letters].sort().join("") : null;
}

export interface Pattern { kind: "pattern" | "anagram"; shown: string; glob?: string; key?: string }

/**
 * Rule: wildcards are kept ("?" and "*"; "_" and "." are also read as "?"),
 * everything else is folded as a headword is. With a wildcard the query is a
 * pattern; without one it asks for anagrams. A pattern needs at least two
 * letters or "?" besides its "*", so "*" alone cannot list the dictionary,
 * and may hold at most four "*": each one is a place the matcher may have to
 * try again, and no real question about a word's letters needs more. (The
 * worst pattern measured, nineteen "*", took 20 ms over every spelling, since
 * no spelling is longer than 35 letters; the cap keeps it that way.)
 */
export const MAX_STARS = 4;
export function parsePattern(q: string): Pattern | null {
  const raw = q.trim().slice(0, 40).replace(/[_.]/g, "?");
  if (!raw) return null;
  if (!/[?*]/.test(raw)) {
    const key = anagramKey(foldForCompare(raw));
    return key ? { kind: "anagram", shown: raw.toLowerCase(), key } : null;
  }
  const parts = raw.split(/([?*]+)/).map((p) => (/^[?*]+$/.test(p) ? p.replace(/\*+/g, "*") : foldForCompare(p)));
  const glob = parts.join("").replace(/\*+/g, "*");
  if (glob.replace(/\*/g, "").length < 2) return null;
  if (glob.split("*").length - 1 > MAX_STARS) return null;
  // GLOB's own special character besides ? and *; a folded spelling never has one.
  if (/[[\]]/.test(glob)) return null;
  return { kind: "pattern", shown: glob, glob };
}

export interface PatternHit { slug: string; headword: string; pos: string | null; marked: string | null; first_sense: string }

/** The pages matching a pattern, shorter words first, then alphabetical; `rhythmSql` narrows by syllables and stress. */
export function searchPattern(db: Database.Database, p: Pattern, limit: number, offset: number, rhythm: { sql: string; args: number[] } = { sql: "", args: [] }): { total: number; rows: PatternHit[] } {
  const where = p.kind === "pattern" ? "f.fold GLOB ?" : "f.akey = ?";
  const arg = p.kind === "pattern" ? p.glob! : p.key!;
  const base = `FROM (SELECT slug, MIN(fold) AS fold FROM forms f WHERE ${where} AND f.kind != 'inflection' GROUP BY slug) m JOIN pages p ON p.slug = m.slug WHERE 1${rhythm.sql}`;
  const total = (db.prepare(`SELECT count(*) AS n ${base}`).get(arg, ...rhythm.args) as { n: number }).n;
  const rows = db
    .prepare(
      `SELECT m.slug, p.headword,
              (SELECT pos FROM entries e WHERE e.slug = m.slug ORDER BY ord LIMIT 1) AS pos,
              (SELECT headword_marked FROM entries e WHERE e.slug = m.slug ORDER BY ord LIMIT 1) AS marked,
              (SELECT first_sense FROM entries e WHERE e.slug = m.slug ORDER BY ord LIMIT 1) AS first_sense
       ${base} ORDER BY length(m.fold), m.fold LIMIT ? OFFSET ?`,
    )
    .all(arg, ...rhythm.args, limit, offset) as PatternHit[];
  return { total, rows };
}
