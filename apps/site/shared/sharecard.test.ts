import { describe, expect, it } from "vitest";
import { shareCardSvg, textWidth, wrap } from "./sharecard";

describe("share image", () => {
  it("wraps to the width and ends a cut definition with an ellipsis", () => {
    const text = "To wander or walk about idly and in a leisurely or lazy manner; to lounge; to stroll; to loiter; and then some more words that will not fit on the card at all, however small";
    const lines = wrap(text, 38, 1016, 3);
    expect(lines).toHaveLength(3);
    for (const l of lines) expect(textWidth(l, 38)).toBeLessThanOrEqual(1016);
    expect(lines[2]!.endsWith("…")).toBe(true);
    expect(wrap("Lofty.", 38, 1016, 3)).toEqual(["Lofty."]);
  });
  it("sets a short headword large and a long one small enough to fit", () => {
    const size = (svg: string) => Number(/font-size="(\d+)" font-weight="700"/.exec(svg)![1]);
    expect(size(shareCardSvg({ headword: "Sublime", pos: "a.", definition: "Lifted up.", site: "w1913.com" }))).toBe(190);
    const long = size(shareCardSvg({ headword: "Young Women's Christian Association", pos: "n.", definition: "A society.", site: "w1913.com" }));
    expect(long).toBeGreaterThanOrEqual(64);
    expect(long).toBeLessThan(80);
  });
  it("escapes text", () => {
    const svg = shareCardSvg({ headword: "R & D <x>", pos: null, definition: 'Said "so" & so.', site: "w1913.com" });
    expect(svg).toContain("R &amp; D &lt;x&gt;");
    expect(svg).toContain("&quot;so&quot; &amp; so.");
  });
});
