import { describe, expect, it } from "vitest";
import { clipName, clipPath, clipUrl, toModelPhones } from "./audio.ts";

describe("recorded pronunciations", () => {
  it("turns CMU phones into the model's, with stress before the vowel", () => {
    expect(toModelPhones("S AH0 B L AY1 M".split(" "))).toBe("səblˈIm");
    expect(toModelPhones("R EH1 K ER0 D".split(" "))).toBe("ɹˈɛkəɹd");
    expect(toModelPhones("R AH0 K AO1 R D".split(" "))).toBe("ɹəkˈɔɹd");
    expect(toModelPhones("B ER1 D".split(" "))).toBe("bˈɜɹd");
    expect(toModelPhones("K AH1 T".split(" "))).toBe("kˈʌt");
    expect(toModelPhones("AE2 M AH0 N Y UW0 EH1 N S IH0 S".split(" "))).toBe("ˌæmənjuˈɛnsɪs");
  });
  it("refuses what is not a CMU phone", () => {
    expect(toModelPhones(["S", "XX1"])).toBeNull();
    expect(toModelPhones(["QQ"])).toBeNull();
    expect(toModelPhones([])).toBeNull();
  });
  it("names a clip by its sounds and voice: same sounds, same clip", () => {
    const a = clipPath("S AH0 B L AY1 M".split(" "), "heart");
    expect(a).toMatch(/^heart\/[0-9a-f]{16}\.mp3$/);
    expect(clipPath("S AH0 B L AY1 M".split(" "), "heart")).toBe(a);
    expect(clipPath("R EH1 K ER0 D".split(" "), "heart")).not.toBe(clipPath("R AH0 K AO1 R D".split(" "), "heart"));
    expect(clipPath("S AH0 B L AY1 M".split(" "), "bella")).not.toBe(a);
    const name = clipName("S AH0 B L AY1 M".split(" "));
    expect(a).toBe(`heart/${name}.mp3`);
    expect(clipUrl(name, "bella")).toBe(`https://audio.w1913.com/bella/${name}.mp3`);
  });
});
