import { describe, expect, it } from "vitest";
import { findQuotes } from "./parse.ts";
import { AUTHORS, normaliseAuthor } from "./authors.ts";

// Hand-written examples in the 1913's own shapes (no tagged text here).
describe("quotations", () => {
  it("finds a block quotation after the definition, with its author", () => {
    const t = "Sum of scenes or views; general aspect.\nNever need an American look beyond his own country for the sublime\nand beautiful of natural scenery. W. Irving.";
    const q = findQuotes(t).quotes;
    expect(q.map((x) => [x.kind, x.author])).toEqual([["block", "W. Irving"]]);
    expect(t.slice(q[0]!.start, q[0]!.end)).toMatch(/^Never need.*scenery\.$/s);
  });
  it("keeps a wrapped author whole and reads Scripture references", () => {
    const t = "Sudden; hasty.\nThe cause of this abrupt departure. Sir T.\nBrowne.\nIn all thy ways acknowledge Him. Prov. iii. 6.";
    expect(findQuotes(t).quotes.map((x) => x.author)).toEqual(["Sir T. Browne", "Prov. iii. 6"]);
  });
  it("finds an inline quotation and an author on a line of its own", () => {
    const t = 'Distinguished by lofty traits; -- said of persons. "The sublime Julian leader." De Quincey.\nReasons were adduced on both sides. Macaulay.\nEnough could not be adduced to satisfy the purpose of illustration.\nDe Quincey.';
    expect(findQuotes(t).quotes.map((x) => [x.kind, x.author])).toEqual([["inline", "De Quincey"], ["block", "Macaulay"], ["block", "De Quincey"]]);
  });
  it("reads a bare name after the definition as an authority, not a quotation", () => {
    const f = findQuotes("To exhibit as a scene; to display. [Obs.]\nAbp. Sancroft.");
    expect(f.quotes).toEqual([]);
    expect(f.authorities.map((a) => a.author)).toEqual(["Abp. Sancroft"]);
  });
  // Parser 0.6.2: four shapes the first rules missed.
  it("keeps the author of an inline quotation when it wraps to the next line", () => {
    const t = 'Toward the back or rear; backward. "Therewith aback she started."\nChaucer.';
    const f = findQuotes(t);
    expect(f.quotes.map((x) => [x.kind, x.text, x.author])).toEqual([["inline", "Therewith aback she started.", "Chaucer"]]);
    expect(f.authorities).toEqual([]);
    const two = findQuotes('Sunk to a low condition. "Base and abject flatterers." Addison. "An abject liar."\nMacaulay.\nAnd banish hence these abject, lowly dreams. Shak.');
    expect(two.quotes.map((x) => [x.kind, x.author])).toEqual([["inline", "Addison"], ["inline", "Macaulay"], ["block", "Shak"]]);
  });
  it("starts a quotation at an apostrophe or an editor's bracketed word", () => {
    expect(findQuotes("To keep steady; to steady, morally.\n'T is charity must ballast the heart. Hammond.").quotes.map((x) => x.author)).toEqual(["Hammond"]);
    expect(findQuotes("To plan; to fit by the adaptation of means to an end.\n[Religion] is . . . calculated for our benefit. Abp. Tillotson.").quotes.map((x) => x.author)).toEqual(["Abp. Tillotson"]);
  });
  it("does not start a quotation at a bracketed label", () => {
    const f = findQuotes("To rail at; to scold.\n[Obs.] Holland.");
    expect(f.quotes).toEqual([]);
  });
  it("reads the year of a citation as part of the author", () => {
    const q = findQuotes("To inclose in, or as in, a coffin.\nDevotion is not coffined in a cell. John Hall (1646).").quotes;
    expect(q.map((x) => x.author)).toEqual(["John Hall (1646)"]);
  });
  it("does not read cross-references or run-on phrases as quotations", () => {
    expect(findQuotes("A thing.\nSee Sublime.").quotes).toEqual([]);
    expect(findQuotes("A lace.\nLaced mutton, a prostitute. [Old slang] -- Laced stocking, a stocking. Dunglison.").quotes).toEqual([]);
  });
});

describe("authors", () => {
  it("has unique keys and forms", () => {
    expect(new Set(AUTHORS.map((a) => a.key)).size).toBe(AUTHORS.length);
    const forms = AUTHORS.flatMap((a) => a.forms.map((f) => f.toLowerCase()));
    expect(new Set(forms).size).toBe(forms.length);
  });
  it("normalises printed forms, typos and Scripture", () => {
    expect(normaliseAuthor("Shak").name).toBe("William Shakespeare");
    expect(normaliseAuthor("Macualay").key).toBe("macaulay");
    expect(normaliseAuthor("1 Cor. xii. 5")).toMatchObject({ key: "bible", ref: "1 Corinthians xii. 5" });
    expect(normaliseAuthor("Jer. Taylor").key).toBe("jeremy-taylor");
    expect(normaliseAuthor("Jer. xlii. 4")).toMatchObject({ key: "bible", ref: "Jeremiah xlii. 4" });
    expect(normaliseAuthor("Knight")).toMatchObject({ key: "knight", name: "Knight", known: false });
    // Identified in the top-300 pass, keeping the key the printed form had.
    expect(normaliseAuthor("Rogers")).toMatchObject({ key: "rogers", name: "Samuel Rogers", known: true });
    expect(normaliseAuthor("W. Irwing").key).toBe("washington-irving");
    // The year of a citation is its reference, not part of the author.
    expect(normaliseAuthor("Bp. Sanderson (1624)")).toMatchObject({ key: normaliseAuthor("Bp. Sanderson").key, ref: "1624" });
  });
});
