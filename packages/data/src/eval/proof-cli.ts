// pnpm --filter @w1913/data run eval:proof [how-many]
// The proofreading queue (DESIGN.md §2, Known problems 1; §8 "Plain-text
// typos"): places where the canonical text probably has a typo, most likely
// first, for a person to check against a scan of the printed page.
//
// It lists CANDIDATES and nothing else. It never writes corrections.json:
// a correction goes in by hand, after the printed page has been checked, with
// the page named in `checkedAgainst` (src/corrections/README.md). The tagged
// edition is used here only to notice where the two transcriptions disagree;
// the queue is written to cache/eval (gitignored) and is never committed.
//
// Rule for a candidate: in an entry the two editions agree on closely
// (word similarity at least 0.9), one word differs and the words on both
// sides of it agree; the two spellings are one or two letter-edits apart
// (or two letters swapped); the canonical spelling is rare in the canonical
// text itself (at most twice in the whole book) and the other spelling is
// common there (at least five times). Ranked by how common the other
// spelling is. Words with digits, capitals inside, or fewer than five
// letters are left out (too many abbreviations and proper names).
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { evalDir, taggedDir } from "../paths.ts";
import { loadCanonical } from "../source/load.ts";
import { segment } from "../segment/segment.ts";
import { foldForCompare } from "../segment/fold.ts";
import { TAGGED } from "../source/tagged-files.ts";
import { tokenizeTagged, type TaggedEntry } from "./tagged.ts";
import { pairEntries } from "./align.ts";
import { similarity } from "./similarity.ts";
import { loadCorrections } from "../corrections/apply.ts";

const MIN_SIM = 0.9;
const limit = Math.max(1, Number(process.argv[2] ?? 500) || 500);

interface Tok { raw: string; fold: string; line: number }
const SPLIT = /[^\p{L}\p{N}*"`']+/u;
/** The same word rule as similarity.ts, keeping each word's printed form and line. */
export function tokensOf(lines: readonly string[], firstLine: number): Tok[] {
  const out: Tok[] = [];
  lines.forEach((l, i) => {
    for (const raw of l.replace(/\b(?:Etym|Defn):/g, " ").split(SPLIT)) {
      const fold = foldForCompare(raw);
      if (fold) out.push({ raw, fold, line: firstLine + i });
    }
  });
  return out;
}

/** Edit distance of at most 2, counting a swap of neighbouring letters as one; 3 means "more". */
export function nearness(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return Math.min(3, d[a.length]![b.length]!);
}

/**
 * Rule: a substitution is a place where one word differs and the word
 * before and the word after agree in both lists. The lists are walked
 * together; where they part for longer, the walk looks up to twelve words
 * ahead in each for the next word they share and goes on from there.
 */
export function substitutions<T extends { fold: string }>(a: readonly T[], b: readonly T[]): [T, T][] {
  const out: [T, T][] = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i]!.fold === b[j]!.fold) { i++; j++; continue; }
    const before = i > 0 && j > 0 && a[i - 1]!.fold === b[j - 1]!.fold;
    const after = i + 1 < a.length && j + 1 < b.length && a[i + 1]!.fold === b[j + 1]!.fold;
    if (before && after) { out.push([a[i]!, b[j]!]); i++; j++; continue; }
    let found = false;
    for (let span = 1; span <= 12 && !found; span++) {
      for (let di = 0; di <= span && !found; di++) {
        const dj = span - di;
        if (i + di < a.length && j + dj < b.length && a[i + di]!.fold === b[j + dj]!.fold) { i += di; j += dj; found = true; }
      }
    }
    if (!found) { i++; j++; }
  }
  return out;
}

if (import.meta.main) {
  const tagged: TaggedEntry[] = [];
  for (const spec of TAGGED) {
    const file = path.join(taggedDir, spec.name);
    if (existsSync(file)) tagged.push(...tokenizeTagged(spec.name, (await readFile(file)).toString("latin1")));
  }
  if (!tagged.length) { console.log("No tagged files in cache/tagged (pnpm --filter @w1913/data run download); nothing to compare."); process.exit(0); }

  const canonical = await loadCanonical();
  const { entries } = segment(canonical.lines, canonical.firstLineNumber);
  const pairing = pairEntries(entries, tagged);

  // How often each spelling occurs in the canonical text itself.
  const freq = new Map<string, number>();
  for (const l of canonical.lines) for (const w of l.toLowerCase().match(/\p{L}+/gu) ?? []) freq.set(w, (freq.get(w) ?? 0) + 1);

  const corrected = new Set(loadCorrections().list.map((c) => `${c.line}:${c.find}`));
  interface Item { line: number; headword: string; find: string; maybe: string; seen: number; maybeSeen: number; context: string }
  const items: Item[] = [];
  let compared = 0;
  for (const p of pairing.pairs) {
    const a = tokensOf(p.plain.lines.slice(1), p.plain.line + 1);
    const b = tokensOf(p.tagged.text.split("\n"), 0);
    if (similarity(a.map((t) => t.fold), b.map((t) => t.fold)) < MIN_SIM) continue;
    compared++;
    for (const [x, y] of substitutions(a, b)) {
      const find = x.raw.replace(/[*"`']/g, "");
      const maybe = y.raw.replace(/[*"`']/g, "");
      if (find.length < 5 || !/^\p{L}\p{Ll}+$/u.test(find) || !/^\p{L}\p{Ll}+$/u.test(maybe)) continue;
      const near = nearness(find.toLowerCase(), maybe.toLowerCase());
      if (near < 1 || near > 2) continue;
      const seen = freq.get(find.toLowerCase()) ?? 0;
      const maybeSeen = freq.get(maybe.toLowerCase()) ?? 0;
      if (seen > 2 || maybeSeen < 5) continue;
      const context = canonical.lines[x.line - canonical.firstLineNumber] ?? "";
      if (context.split(find).length !== 2 || corrected.has(`${x.line}:${find}`)) continue;
      items.push({ line: x.line, headword: p.plain.headwordLine, find, maybe, seen, maybeSeen, context });
    }
  }
  items.sort((p, q) => q.maybeSeen - p.maybeSeen || p.line - q.line);
  const top = items.slice(0, limit);

  const md = [
    "# Proofreading queue",
    "",
    `Generated ${new Date().toISOString().slice(0, 10)} by \`pnpm --filter @w1913/data run eval:proof\`. ${items.length.toLocaleString("en-US")} candidates from ${compared.toLocaleString("en-US")} entries; the first ${top.length} are below.`,
    "",
    "Each is a place where the canonical text (Project Gutenberg #29765) may have a typo. **None is a correction yet.**",
    "To make one: open a scan of the printed 1913 page for the headword (the Internet Archive has several), read the word there,",
    "and only if the print agrees add an entry to `packages/data/corrections.json` with the page in `checkedAgainst`",
    "(see `packages/data/src/corrections/README.md`). If the print has the canonical spelling, leave it: the dictionary is right and the queue is wrong.",
    "",
    "| # | Line | Entry | Canonical text has | Perhaps | In the line |",
    "|---|------|-------|--------------------|---------|-------------|",
    ...top.map((it, i) => `| ${i + 1} | ${it.line} | ${it.headword} | ${it.find} (${it.seen}×) | ${it.maybe} (${it.maybeSeen}×) | ${it.context.replace(/\|/g, "\\|")} |`),
    "",
    "A skeleton to copy for one that the printed page confirms:",
    "",
    "```json",
    JSON.stringify({ line: top[0]?.line ?? 0, find: top[0]?.find ?? "", replace: top[0]?.maybe ?? "", reason: "Typo in the transcription.", checkedAgainst: "", checkedBy: "", date: new Date().toISOString().slice(0, 10) }, null, 2),
    "```",
    "",
    "The build refuses a correction whose `checkedAgainst` is empty.",
    "",
  ].join("\n");
  await mkdir(evalDir, { recursive: true });
  await writeFile(path.join(evalDir, "proof-queue.json"), JSON.stringify({ generated: new Date().toISOString(), compared, candidates: items.length, items: top }, null, 2) + "\n");
  await writeFile(path.join(evalDir, "proof-queue.md"), md);
  console.log(`${items.length} candidates from ${compared} entries; wrote the first ${top.length} to cache/eval/proof-queue.md and proof-queue.json.`);
  for (const it of top.slice(0, 12)) console.log(`  line ${it.line}  ${it.headword}: "${it.find}" (${it.seen}×), perhaps "${it.maybe}" (${it.maybeSeen}×)`);
}
