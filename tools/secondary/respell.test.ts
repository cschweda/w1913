import { describe, expect, it } from "vitest";
import { apostrophes, convert, norm, syllables } from "./respell.ts";

const say = (s: string) => convert(s)?.phones.join(" ") ?? null;

describe("the school dictionary's respelling", () => {
  it("treats typed quote marks as accents", () => {
    expect(norm("sŭb-līm'")).toBe("sŭb-līm′");
    expect(norm('ăv"ȧ-tär\'')).toBe("ăv″ȧ-tär′");
  });
  it("tells the vowel-less syllable's apostrophe from an accent", () => {
    expect(apostrophes("ā′b′l")).toBe("ā′bʼl");
    expect(apostrophes("yō′k′l")).toBe("yō′kʼl");
    expect(apostrophes("prĭz′m")).toBe("prĭzʼm");
    expect(apostrophes("sŭb-līm′")).toBe("sŭb-līm′");
    expect(apostrophes("ăv″ȧ-tär′")).toBe("ăv″ȧ-tär′");
  });
  it("splits into syllables with their accents", () => {
    expect(syllables("al″i-men′ta-ry").map((s) => `${s.text}${s.accent}`)).toEqual(["al2", "i0", "men1", "ta0", "ry0"]);
  });
  it("turns marks into sounds", () => {
    expect(say("sŭb-līm′")).toBe("S AH0 B L AY1 M");
    expect(say("ā′bʼl")).toBe("EY1 B AH0 L");
    expect(say("hăp′ĭ")).toBe("HH AE1 P IY0");
    expect(say("mo͞on")).toBe("M UW1 N");
    expect(say("t͟hĕn")).toBe("DH EH1 N");
    expect(say("sĭŋ′gẽr")).toBe("S IH1 NG G ER0");
  });
  it("gives a vowel before r its American value, and weak vowel plus r the one sound of -er", () => {
    expect(say("ōr")).toBe("AO1 R");
    expect(say("nĕk′tȧr")).toBe("N EH1 K T ER0");
    expect(say("nā′t͜ūr")).toBe("N EY1 CH ER0");
  });
  it("drops the y of long u where American speech does", () => {
    expect(say("tūb")).toBe("T UW1 B");
    expect(say("kūb")).toBe("K Y UW1 B");
  });
  it("refuses a respelling with a letter that carries no mark", () => {
    expect(say("snip")).toBeNull();
  });
});
