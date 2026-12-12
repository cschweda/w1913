// RawEntry + segment entry -> senses layer, with cross-references resolved
// against the whole edition's headwords.
import { foldForCompare } from "../segment/fold.ts";
import type { RawEntry } from "../segment/segment.ts";
import { parseSenses, type Block, type SensesLayer } from "../senses/parse.ts";
import type { XrefMatch } from "../senses/xrefs.ts";
import { parseSyn } from "../syn/parse.ts";
import { labelsInGroup, labelsInText } from "../labels/vocabulary.ts";
import { prosodyOf, stressPattern } from "../prosody/prosody.ts";
import { listedForms } from "../prosody/forms.ts";
import { findQuotes } from "../quotes/parse.ts";
import { normaliseAuthor } from "../quotes/authors.ts";
import { findCollocations } from "../collocations/parse.ts";
import type { CollocationsEntry, NoteQuotesEntry, QuotesEntry, ProsodyEntry, LabelsEntry, SegmentEntry, SensesEntry, SynEntry } from "./schema.ts";

type ResolvedXref = XrefMatch & { id: string | null };

/**
 * Rule: a cross-reference resolves to the entries whose display headword or
 * variant folds to the same letters. When it names a part of speech, the
 * homograph with that part of speech wins; otherwise the first in edition
 * order. A word that matches no headword is kept with id null.
 */
export function makeResolver(entries: readonly SegmentEntry[]): (x: XrefMatch) => string | null {
  const byFold = new Map<string, SegmentEntry[]>();
  for (const e of entries) {
    for (const form of [e.headword, ...e.variants]) {
      const k = foldForCompare(form);
      const list = byFold.get(k);
      if (!list) byFold.set(k, [e]);
      else if (!list.includes(e)) list.push(e);
    }
  }
  const norm = (p: string | null) => (p ?? "").replace(/\s+/g, "");
  return (x) => {
    const list = byFold.get(foldForCompare(x.to));
    if (!list) return null;
    if (x.pos) {
      const hit = list.find((e) => norm(e.pos) === norm(x.pos));
      if (hit) return hit.id;
    }
    return list[0]!.id;
  };
}

export function toSensesEntry(seg: SegmentEntry, raw: RawEntry, resolve: (x: XrefMatch) => string | null): SensesEntry {
  const layer: SensesLayer = parseSenses(raw);
  const fix = <T extends Block>(b: T): T & { xrefs: ResolvedXref[] } => ({ ...b, xrefs: b.xrefs.map((x) => ({ ...x, id: resolve(x) })) });
  return {
    ...seg,
    inflections: layer.inflections,
    etymology: layer.etymology ? fix(layer.etymology) : null,
    headerLabels: layer.headerLabels,
    headerMarks: layer.headerMarks,
    spellings: layer.spellings,
    headerRest: layer.headerRest,
    senses: layer.senses.map((s) => ({ ...fix(s), sub: s.sub.map(fix), notes: s.notes.map(fix) })),
    notes: layer.notes.map(fix),
    syn: layer.syn,
    layers: ["segment", "senses"],
  };
}

/**
 * The syn layer on top of the senses layer. Rule: each list word and each
 * compared word resolves like a cross-reference to the word itself (no part
 * of speech); essays and the note keep their own cross-references.
 */
export function toSynEntry(e: SensesEntry, resolve: (x: XrefMatch) => string | null): SynEntry {
  const s = parseSyn(e.syn);
  const id = (word: string) => resolve({ start: 0, end: 0, to: word, pos: null, sense: null });
  const fix = <T extends { xrefs: XrefMatch[] }>(b: T) => ({ ...b, xrefs: b.xrefs.map((x) => ({ ...x, id: resolve(x) })) });
  return {
    ...e,
    synonyms: s && {
      words: s.words.map((w) => ({ text: w.text, lookup: w.lookup, id: id(w.lookup) })),
      note: s.note ? fix(s.note) : null,
      essays: s.essays.map((x) => ({ ...fix(x), compares: x.compares.map((c) => ({ text: c, id: id(c) })) })),
      derived: s.derived,
    },
    layers: ["segment", "senses", "syn"],
  };
}

/**
 * The labels layer. Rule: the entry's labels come from its header label
 * groups; each sense has those plus the label groups in its own text and its
 * sub-senses' text (labelsInGroup decides what counts as a label group).
 */
export function toLabelsEntry(e: SynEntry): LabelsEntry {
  const entry = [...new Set([...e.headerLabels, ...e.headerMarks].flatMap((g) => labelsInGroup(g) ?? []))];
  const senses = e.senses.map((s) => [...new Set([...entry, ...labelsInText([s.text, ...s.sub.map((x) => x.text)].join(" "))])]);
  return { ...e, labels: { entry, senses }, layers: ["segment", "senses", "syn", "labels"] };
}

/**
 * The prosody and forms layers (data 0.5): syllables and stress from the
 * header's marked form (prosodyOf), and the inflected forms the header lists
 * (listedForms).
 */
export function toProsodyEntry(e: LabelsEntry): ProsodyEntry {
  const p = prosodyOf(e.marked);
  return {
    ...e,
    prosody: p ? { syllables: p.syllables.length, stress: stressPattern(p) } : null,
    forms: listedForms(e.inflections),
    layers: ["segment", "senses", "syn", "labels", "prosody", "forms"],
  };
}

/**
 * The quotes layer (data 0.6): findQuotes() over each sense's text and each
 * sub-sense's text, authors normalised (quotes/authors.ts). Measured against
 * the tagged edition (src/eval/quotes-cli.ts): 97.9% precision for a
 * quotation with its author, 90.4% recall (parser 0.6.2, 12 Dec 2026; it
 * was 97.7% and 87.3%). Quotations inside notes and synonym essays are the
 * notequotes layer's (data 0.8, below): with them, 97.8% and 92.6%.
 */
export function toQuotesEntry(e: ProsodyEntry): QuotesEntry {
  const quotes: QuotesEntry["quotes"] = [];
  e.senses.forEach((s, i) => {
    const texts: [string, number | null][] = [[s.text, null], ...s.sub.map((x, j) => [x.text, j] as [string, number])];
    for (const [text, sub] of texts) {
      if (!text) continue;
      for (const q of findQuotes(text).quotes) {
        const a = normaliseAuthor(q.author);
        quotes.push({ sense: i, sub, start: q.start, end: q.end, authorStart: q.authorStart, authorEnd: q.authorEnd, kind: q.kind, author: q.author, authorKey: a.key, authorName: a.name, ref: a.ref });
      }
    }
  });
  return { ...e, quotes, layers: ["segment", "senses", "syn", "labels", "prosody", "forms", "quotes"] };
}

/**
 * The collocations layer (data 0.7): findCollocations() over every sense's
 * text, sub-senses and notes, and the entry's notes; a "See under X" target
 * resolves like a cross-reference. Measured against the tagged edition
 * (src/eval/colloc-cli.ts): 96.8% precision, 89.0% recall (27 Nov 2026).
 */
export function toCollocationsEntry(e: QuotesEntry, resolve: (x: XrefMatch) => string | null): CollocationsEntry {
  const collocations: CollocationsEntry["collocations"] = [];
  const scan = (text: string, sense: number | null, sub: number | null, note: number | null) => {
    if (!text) return;
    for (const c of findCollocations(text, e.headword)) {
      const seeId = c.see ? resolve({ start: 0, end: 0, to: c.see, pos: null, sense: null }) : null;
      collocations.push({ sense, sub, note, at: c.at, defStart: c.defStart, end: c.end, phrases: c.phrases, see: c.see, seeId });
    }
  };
  e.notes.forEach((n, k) => scan(n.text, null, null, k));
  e.senses.forEach((s, i) => {
    scan(s.text, i, null, null);
    s.sub.forEach((x, j) => scan(x.text, i, j, null));
    s.notes.forEach((n, k) => scan(n.text, i, null, k));
  });
  return { ...e, collocations, layers: ["segment", "senses", "syn", "labels", "prosody", "forms", "quotes", "collocations"] };
}

/**
 * The notequotes layer (data 0.8): findQuotes() over the texts the quotes
 * layer leaves out: the entry's notes, each sense's notes, and the synonym
 * essays. Same heuristics, same author table.
 */
export function toNoteQuotesEntry(e: CollocationsEntry): NoteQuotesEntry {
  const noteQuotes: NoteQuotesEntry["noteQuotes"] = [];
  const scan = (text: string, sense: number | null, note: number | null, essay: number | null) => {
    if (!text) return;
    for (const q of findQuotes(text).quotes) {
      const a = normaliseAuthor(q.author);
      noteQuotes.push({ sense, note, essay, start: q.start, end: q.end, authorStart: q.authorStart, authorEnd: q.authorEnd, kind: q.kind, author: q.author, authorKey: a.key, authorName: a.name, ref: a.ref });
    }
  };
  e.notes.forEach((n, k) => scan(n.text, null, k, null));
  e.senses.forEach((s, i) => s.notes.forEach((n, k) => scan(n.text, i, k, null)));
  e.synonyms?.essays.forEach((x, m) => scan(x.text, null, null, m));
  return { ...e, noteQuotes, layers: ["segment", "senses", "syn", "labels", "prosody", "forms", "quotes", "collocations", "notequotes"] };
}
