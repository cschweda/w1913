import { describe, expect, it } from "vitest";
import { segment } from "../segment/segment.ts";
import { SegmentEntry } from "./schema.ts";
import { toSegmentEntries } from "./segment-layer.ts";

const body = [
  "", "AUGUST", 'Au*gust", a.', "", "Defn: Grand.", "",
  "AUGUST", 'Au"gust, n.', "", "Defn: The eighth month.", "",
  "SUBLIME", 'Sub*lime", a.', "", "Defn: Lofty.", "",
];

describe("toSegmentEntries", () => {
  const out = toSegmentEntries(segment(body).entries);
  it("numbers homographs that share a slug, in edition order", () => {
    expect(out.map((e) => e.id)).toEqual(["august-1", "august-2", "sublime-1"]);
  });
  it("produces entries that pass the schema", () => {
    for (const e of out) expect(() => SegmentEntry.parse(e)).not.toThrow();
  });
  it("keeps the entry text verbatim, headword line first", () => {
    expect(out[2]!.text).toBe('SUBLIME\nSub*lime", a.\n\nDefn: Lofty.');
  });
});

describe("SegmentEntry schema", () => {
  it("rejects an entry with an unknown field", () => {
    const e = toSegmentEntries(segment(body).entries)[0]!;
    expect(() => SegmentEntry.parse({ ...e, extra: 1 })).toThrow();
  });
});

describe("the notequotes layer (data 0.8)", () => {
  // An invented entry: a sense with a note, an entry note, and a synonym essay, each holding a quotation.
  const base = {
    id: "walk-1", headword: "Walk", layers: [], quotes: [], collocations: [],
    notes: [{ text: "The word is old.\nHe walks with God. Smith.", xrefs: [] }],
    senses: [{ n: 1, text: "To go on foot.", xrefs: [], sub: [], notes: [{ text: "Often used loosely.\nThey walked the long road home. Jones.", xrefs: [] }, { text: "No quotation here.", xrefs: [] }] }],
    synonyms: { words: [], note: null, derived: [], essays: [{ compares: [], xrefs: [], text: "To walk is to move at an easy pace.\nI walked alone beside the sea. Brown." }] },
  };
  it("finds quotations in entry notes, sense notes and synonym essays, and says where each is", async () => {
    const { toNoteQuotesEntry } = await import("./senses-layer.ts");
    const { NoteQuoteFields } = await import("./schema.ts");
    const e = toNoteQuotesEntry(base as unknown as Parameters<typeof toNoteQuotesEntry>[0]);
    expect(e.layers.at(-1)).toBe("notequotes");
    expect(NoteQuoteFields.safeParse({ noteQuotes: e.noteQuotes }).success).toBe(true);
    const where = e.noteQuotes.map((q) => [q.sense, q.note, q.essay, q.author]);
    expect(where).toEqual([[null, 0, null, "Smith"], [0, 0, null, "Jones"], [null, null, 0, "Brown"]]);
    const q = e.noteQuotes[1]!;
    expect(base.senses[0]!.notes[0]!.text.slice(q.start, q.end)).toBe("They walked the long road home.");
    // The quotes layer's own list is untouched.
    expect(e.quotes).toEqual([]);
  });
});
