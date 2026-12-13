// node tools/secondary/build.ts [--tune] [--why word]
// Turns the readings of Webster's Secondary-School Dictionary (1913) into
// sounds for W1913 headwords. See README.md beside this file for the source,
// the method and what was measured.
//
//   1. settle: the two independent readings of each page, and the third
//      reading of the entries they disagreed on, become one reading or none.
//   2. complete: an entry that prints only the part of the respelling that
//      differs from the word above ("-mĕn′tȧ-rĭ") is filled in from that word.
//   3. convert: Webster's respelling becomes CMU's phones with stress.
//   4. match: a W1913 headword takes the sounds only where they agree with
//      the stress the 1913 Unabridged itself prints (the rule CMU is held to).
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { agreeing, parseCmu, type Phones } from "../../apps/site/shared/sounds.ts";
import { apostrophes, combining, convert, norm, syllables, TABLE } from "./respell.ts";

const repo = path.resolve(import.meta.dirname, "../..");
const SRC = path.join(repo, "cache/secondary");
const FIRST = 26; // page 1 of the dictionary
const LAST = 815; // "zymotic"; leaf 816 begins the proper names
const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : (process.argv[i + 1] ?? ""); };

// ---------- 1. settle ----------
const flat = (s: string) => s.replace(/[′″]/g, "′");
const letters = (s: string) => s.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");
interface Line { head: string; pron: string }
function read(file: string): Line[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").map((l) => l.split("\t")).filter((c) => c.length >= 2 && c[0] && c[1]).map((c) => ({ head: norm(c[0]!), pron: apostrophes(norm(c[1]!)) }));
}
/** Pairs two readers' lines for a page by their headwords, in order (longest common subsequence). */
function pair(a: Line[], b: Line[]): [Line | null, Line | null][] {
  const ka = a.map((x) => letters(x.head.split(",")[0]!)), kb = b.map((x) => letters(x.head.split(",")[0]!));
  const n = a.length, m = b.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i]![j] = ka[i] === kb[j] ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const out: [Line | null, Line | null][] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && ka[i] === kb[j]) out.push([a[i++]!, b[j++]!]);
    else if (j >= m || (i < n && t[i + 1]![j]! >= t[i]![j + 1]!)) out.push([a[i++]!, null]);
    else out.push([null, b[j++]!]);
  }
  return out;
}
/** Of two readings that differ only in the weight of an accent, the one with a single heavy accent in its first form: a word has one main stress. */
function oneHeavy(a: string, b: string): string {
  const heavy = (s: string) => (s.split(";")[0]!.match(/′/g) ?? []).length;
  return heavy(b) === 1 && heavy(a) !== 1 ? b : a;
}
// The third reading, by leaf and headword letters.
const third = new Map<string, Line>();
if (existsSync(path.join(SRC, "adj/tasks.json"))) {
  const tasks = JSON.parse(readFileSync(path.join(SRC, "adj/tasks.json"), "utf8")) as { id: string; leaf: number; h: string | null; hb: string | null }[];
  const byId = new Map(tasks.map((t) => [t.id, t]));
  for (const f of existsSync(path.join(SRC, "adj/out")) ? readdirSync(path.join(SRC, "adj/out")) : []) {
    for (const l of readFileSync(path.join(SRC, "adj/out", f), "utf8").split("\n")) {
      const c = l.split("\t");
      const t = byId.get(c[0] ?? "");
      if (!t || c.length < 3 || c[1] === "-" || !c[2]) continue;
      third.set(`${t.leaf}|${letters(((t.h ?? t.hb) as string).split(",")[0]!)}`, { head: norm(c[1]!), pron: apostrophes(norm(c[2]!)) });
    }
  }
}
export interface Entry { leaf: number; head: string; pron: string; how: "agreed" | "accent" | "third" | "unsettled"; a: string; b: string; c: string }
const entries: Entry[] = [];
const tally: Record<string, number> = {};
for (let leaf = FIRST; leaf <= LAST; leaf++) {
  for (const [a, b] of pair(read(path.join(SRC, `out/p${leaf}A.tsv`)), read(path.join(SRC, `out/p${leaf}B.tsv`)))) {
    const one = (a ?? b)!;
    const c = third.get(`${leaf}|${letters(one.head.split(",")[0]!)}`);
    let pron = "", head = one.head, how: Entry["how"] = "unsettled";
    if (a && b && a.pron === b.pron) { pron = a.pron; how = "agreed"; }
    else if (a && b && flat(a.pron) === flat(b.pron)) { pron = oneHeavy(a.pron, b.pron); how = "accent"; }
    else if (c) {
      const hit = [a, b].find((x) => x && flat(x.pron) === flat(c.pron));
      if (hit) { pron = hit.pron === c.pron ? c.pron : oneHeavy(hit.pron, c.pron); how = "third"; }
    }
    // The headword: where the two differ only by accent weight, the one with a single heavy accent.
    if (a && b && a.head !== b.head) head = flat(a.head) === flat(b.head) ? oneHeavy(a.head, b.head) : c && [a.head, b.head].includes(c.head) ? c.head : a.head;
    tally[how] = (tally[how] ?? 0) + 1;
    entries.push({ leaf, head, pron, how, a: a?.pron ?? "", b: b?.pron ?? "", c: c?.pron ?? "" });
  }
}

// The settled readings are kept in the repository, so the rest runs without the page images or the readers' files.
const READINGS = path.join(import.meta.dirname, "readings.tsv");
if (existsSync(path.join(SRC, "out"))) {
  writeFileSync(READINGS, "leaf\theadword\tpronunciation\tsettled\n" + entries.map((e) => `${e.leaf}\t${e.head}\t${e.pron}\t${e.how}`).join("\n") + "\n");
} else {
  entries.length = 0;
  for (const l of readFileSync(READINGS, "utf8").split("\n").slice(1)) {
    const c = l.split("\t");
    if (c.length === 4) entries.push({ leaf: Number(c[0]), head: c[1]!, pron: c[2]!, how: c[3] as Entry["how"], a: "", b: "", c: "" });
  }
}

// ---------- 2. complete ----------
const join = (syl: { text: string; accent: 0 | 1 | 2 }[]) => syl.map((s, i) => s.text + (s.accent === 1 ? "′" : s.accent === 2 ? "″" : i < syl.length - 1 ? "-" : "")).join("").replace(/-$/, "");
/** The first form of a pronunciation: before a semicolon, without a section number or a label such as "F." */
const firstForm = (pron: string) => pron.split(/[;,:]| or /)[0]!.trim();
const isWhole = (p: string) => !p.startsWith("-") && !p.endsWith("-") && !/[,.]/.test(p) && !/\d/.test(p) && p !== "";
export interface Done extends Entry { word: string; full: string; filled: boolean }
const done: Done[] = [];
let completed = 0, incomplete = 0;
for (const e of entries) {
  const head = e.head.split(",")[0]!.trim();
  const word = head.replace(/[′″\-–]/g, "");
  let full = "", filled = false;
  const p = e.how === "unsettled" ? "" : firstForm(e.pron);
  if (isWhole(p)) full = p;
  else if (p && (p.startsWith("-") !== p.endsWith("-")) && !/[,.\d ]/.test(p)) {
    const hs = syllables(head), ps = syllables(p.replace(/^-|-$/g, ""));
    const need = hs.length - ps.length;
    if (need > 0) {
      const tail = p.startsWith("-"); // the part given is the end of the word
      const want = (tail ? hs.slice(0, need) : hs.slice(-need)).map((s) => s.text.toLowerCase());
      // The nearest earlier entry with a whole respelling whose headword is spelled the same in the syllables to borrow.
      for (let k = done.length - 1; k >= Math.max(0, done.length - 60); k--) {
        const d = done[k]!;
        if (!d.full) continue;
        const dh = syllables(d.head.split(",")[0]!.trim()), dp = syllables(d.full);
        if (dh.length !== dp.length || dh.length < need) continue;
        const have = (tail ? dh.slice(0, need) : dh.slice(-need)).map((s) => s.text.toLowerCase());
        if (have.join("|") !== want.join("|")) continue;
        const borrowed = (tail ? dp.slice(0, need) : dp.slice(-need)).map((s, i) => ({ text: s.text, accent: (tail ? hs[i]! : hs[hs.length - need + i]!).accent }));
        full = join(tail ? [...borrowed, ...ps] : [...ps, ...borrowed]);
        filled = true;
        break;
      }
    }
    if (filled) completed++; else incomplete++;
  }
  done.push({ ...e, word, full, filled });
}

// ---------- 3. convert ----------
// ---------- 4. match, and score against CMU ----------
const cmu = parseCmu(readFileSync(path.join(repo, "apps/site/data/cmudict-w1913.txt"), "utf8"));
const db = new DatabaseSync(path.join(repo, "cache/db/w1913.sqlite"), { readOnly: true });
const stressOf = new Map<string, Set<string>>();
for (const r of db.prepare("SELECT DISTINCT lower(headword) AS w, stress FROM entries").all() as { w: string; stress: string | null }[]) {
  const set = stressOf.get(r.w) ?? new Set<string>();
  set.add(r.stress ?? "");
  stressOf.set(r.w, set);
}
const bareOf = (p: Phones) => p.map((x) => x.replace(/\d/, ""));
const skeleton = (p: Phones) => p.map((x) => (/\d/.test(x) ? (x.endsWith("1") ? x.slice(0, -1) : "v") : x)).join(" ");
const out = new Map<string, { phones: Phones; full: string; leaf: number }[]>();
const score = { withCmu: 0, exact: 0, skeleton: 0, unconverted: 0, notHeadword: 0, refused: 0 };
const confusion = new Map<string, Map<string, number>>();
const misses: string[] = [];
for (const d of done) {
  if (!d.full) continue;
  const w = d.word.toLowerCase();
  if (!/^[a-z']+$/.test(w)) continue;
  const got = convert(d.full);
  if (!got) { score.unconverted++; continue; }
  const patterns = stressOf.get(w);
  if (!patterns) { score.notHeadword++; continue; }
  // Held to the Unabridged's own stress for the word, as CMU is.
  const ok = [...patterns].some((s) => agreeing([got.phones], s || null, w));
  if (!ok) { score.refused++; continue; }
  const list = out.get(w) ?? [];
  if (!list.some((x) => x.phones.join(" ") === got.phones.join(" "))) list.push({ phones: got.phones, full: d.full, leaf: d.leaf });
  out.set(w, list);
  const known = cmu.get(w);
  if (known) {
    score.withCmu++;
    if (known.some((k) => bareOf(k).join(" ") === bareOf(got.phones).join(" "))) score.exact++;
    const near = known.find((k) => skeleton(k) === skeleton(got.phones));
    if (near) score.skeleton++; else if (misses.length < 4000) misses.push(`${w}\t${d.full}\t${got.phones.join(" ")}\t${known.map((k) => k.join(" ")).join(" / ")}`);
    // For --tune: where the consonants line up, which CMU vowel each Webster vowel met.
    const same = known.find((k) => k.length === got.phones.length && k.every((x, i) => /\d/.test(x) === /\d/.test(got.phones[i]!) && (/\d/.test(x) || x === got.phones[i])));
    if (same) for (const m of got.marks) {
      const next = got.phones[m.at + 1] === "R" || got.phones[m.at]!.startsWith("ER") ? "+r" : "";
      const key = `${m.mark}${m.accented ? " accented" : " unaccented"}${next}`;
      const row = confusion.get(key) ?? new Map<string, number>();
      const v = same[m.at]!.replace(/\d/, "");
      row.set(v, (row.get(v) ?? 0) + 1);
      confusion.set(key, row);
    }
  }
}

console.log(`Entries read: ${entries.length} (${Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(", ")})`);
console.log(`Partial respellings: ${completed} completed, ${incomplete} not`);
console.log(`Whole respellings: ${done.filter((d) => d.full).length}; not convertible ${score.unconverted}; not a W1913 headword ${score.notHeadword}; refused by the Unabridged's stress ${score.refused}`);
console.log(`W1913 headwords with sounds from the school dictionary: ${out.size}`);
console.log(`Of ${score.withCmu} that CMU also has: every sound the same ${score.exact} (${((100 * score.exact) / score.withCmu).toFixed(1)}%); consonants and the stressed vowel the same ${score.skeleton} (${((100 * score.skeleton) / score.withCmu).toFixed(1)}%)`);
if (process.argv.includes("--tune")) {
  for (const [key, row] of [...confusion].sort()) console.log(`  ${key.padEnd(22)} ${[...row].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([v, n]) => `${v} ${n}`).join("  ")}`);
  writeFileSync(path.join(SRC, "misses.tsv"), misses.join("\n"));
}
const why = arg("why");
if (why) for (const d of done.filter((x) => x.word.toLowerCase() === why)) console.log(d, convert(d.full)?.phones.join(" "));

// The file the site reads: only the words CMU does not settle for some entry of that spelling.
const lines: string[] = [];
let served = 0;
for (const [w, list] of [...out].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
  const prons = list.map((x) => x.phones);
  const needed = [...stressOf.get(w)!].some((st) => !agreeing(cmu.get(w), st || null, w) && agreeing(prons, st || null, w));
  if (!needed) continue;
  served++;
  list.forEach((x, i) => lines.push(`${w}${i ? `(${i + 1})` : ""}  ${x.phones.join(" ")} # ${x.full}`));
}
const HEADER = `;;; Sounds for W1913 headwords from the respellings printed in Webster's Secondary-School
;;; Dictionary (G. & C. Merriam Co., 1913; public domain), read from the Internet Archive's scan
;;; and turned into CMU's phones by tools/secondary/build.ts. Only words for which the CMU
;;; Pronouncing Dictionary has nothing that agrees with the 1913 Unabridged's stress.
;;; After the # is the respelling as the school dictionary prints it. Same format as cmudict.
`;
if (process.argv.includes("--write")) {
  writeFileSync(path.join(repo, "apps/site/data/ssd-w1913.txt"), HEADER + lines.join("\n") + "\n");
  console.log(`Wrote apps/site/data/ssd-w1913.txt: ${served} words, ${lines.length} pronunciations`);
} else console.log(`Would write ${served} words, ${lines.length} pronunciations (--write)`);

if (process.argv.includes("--gaps")) {
  const bad = new Map<string, number>(), eg = new Map<string, string>();
  for (const d of done) if (d.full && /^[a-z']+$/i.test(d.word) && !convert(d.full)) {
    const t = d.full.normalize("NFD").replace(/[-′″]/g, "");
    let i = 0, miss = "?";
    while (i < t.length) { const hit = TABLE.find((x) => t.startsWith(x.mark, i) && !combining(t[i + x.mark.length])); if (!hit) { let j = i + 1; while (combining(t[j])) j++; miss = t.slice(i, j).normalize("NFC"); break; } i += hit.mark.length; }
    bad.set(miss, (bad.get(miss) ?? 0) + 1); eg.set(miss, `${d.head} ${d.full}`);
  }
  console.log([...bad].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `${k} ${n} (${eg.get(k)})`).join("\n"));
  const inc = done.filter((d) => !d.full && d.how !== "unsettled");
  console.log("no whole form:", inc.length);
  for (let k = 0; k < inc.length; k += Math.ceil(inc.length / 40)) console.log("  ", inc[k]!.leaf, inc[k]!.head, "|", inc[k]!.pron);
}
