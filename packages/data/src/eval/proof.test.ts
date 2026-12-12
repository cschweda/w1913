// The proofreading queue's two rules, on words written for this test.
import { describe, expect, it } from "vitest";
import { nearness, substitutions, tokensOf } from "./proof-cli.ts";

const toks = (s: string) => tokensOf([s], 1);

describe("nearness", () => {
  it("counts letter edits, and a swap of neighbours as one", () => {
    expect(nearness("which", "which")).toBe(0);
    expect(nearness("whoch", "which")).toBe(1);
    expect(nearness("wihch", "which")).toBe(1);
    expect(nearness("whiiich", "which")).toBe(2);
    expect(nearness("where", "which")).toBe(3);
    expect(nearness("a", "which")).toBe(3);
  });
});

describe("substitutions", () => {
  it("finds a word that differs between agreeing neighbours", () => {
    const s = substitutions(toks("a drink made fronm rum and water"), toks("a drink made from rum and water"));
    expect(s.map(([x, y]) => [x.raw, y.raw])).toEqual([["fronm", "from"]]);
  });
  it("is not misled by a word that only one side has", () => {
    const s = substitutions(toks("to hang over; to be imminent"), toks("to hang over; hence, to be imminent"));
    expect(s).toEqual([]);
  });
  it("keeps the line each word is on", () => {
    expect(tokensOf(["Defn: To ally;", "to unite witgh."], 40).map((t) => [t.raw, t.line])).toEqual([["To", 40], ["ally", 40], ["to", 41], ["unite", 41], ["witgh", 41]]);
  });
});
