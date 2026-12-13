// Webster's respelling, as printed in the Secondary-School Dictionary of 1913,
// read and turned into CMU's phones. Pure functions; build.ts uses them.
import type { Phones } from "../../apps/site/shared/sounds.ts";

/** Typing differences that are not differences of reading: quote marks for accents, the small capital N. */
export function norm(s: string): string {
  return s.normalize("NFC").replace(/ɴ/g, "N").replace(/['ʹ’]/g, "′").replace(/["ʺ”]/g, "″").replace(/̍/g, "̇")
    .replace(/^\((.*)\)$/, "$1").replace(/\s*;\s*/g, ";").replace(/\s+/g, " ").replace(/ᴋ/g, "K").trim();
}
/**
 * The book prints an apostrophe for the vowel-less syllable of "a-ble" (ā′bʼl) and
 * "prism" (prĭzʼm); the readers typed it with the same key as the accent. An
 * accent closes a syllable that has a vowel, so a mark followed by letters with no
 * vowel among them (up to the next hyphen or mark) is the apostrophe. Worked from
 * the right, so the accent of "yō′kʼl" is kept. Written here as ʼ (U+02BC).
 */
export function apostrophes(pron: string): string {
  const ch = [...pron];
  for (let i = ch.length - 1; i >= 0; i--) {
    if (ch[i] !== "′") continue;
    let j = i + 1, seg = "";
    while (j < ch.length && !"-′″; ".includes(ch[j]!)) seg += ch[j++];
    if (seg && !seg.includes("ʼ") && !/[aeiou]/i.test(seg.normalize("NFD"))) ch[i] = "ʼ";
  }
  return ch.join("");
}
/** The syllables of a headword or respelling, each with its accent (1 heavy, 2 light, 0 none). "al″i-men′ta-ry" -> al2 i0 men1 ta0 ry0 */
export function syllables(s: string): { text: string; accent: 0 | 1 | 2 }[] {
  const out: { text: string; accent: 0 | 1 | 2 }[] = [];
  for (const m of s.matchAll(/([^-′″\s–]+)([′″]?)/g)) out.push({ text: m[1]!, accent: m[2] === "′" ? 1 : m[2] === "″" ? 2 : 0 });
  return out;
}

// Webster's key (the "Guide to Pronunciation" of the book) in CMU's phones.
// Each vowel has a value under an accent and one without: an unaccented short
// vowel is the weak vowel of "sofa" or "pencil". The table was set by
// --tune, which counts, for the words CMU also has, which CMU vowel each
// Webster vowel lines up with; where the count was clear it was followed.
const VOWELS: [string, string, string][] = [
  // mark, accented, unaccented
  ["o͞o", "UW", "UW"], ["o͝o", "UH", "AH"], ["ou", "AW", "AW"], ["oi", "OY", "OY"],
  ["ā̇", "EY", "AH"], ["ē̇", "IY", "IH"], ["ō̇", "OW", "AH"], ["ū̇", "Y UW", "Y UW"],
  ["ā", "EY", "EY"], ["ă", "AE", "AH"], ["ä", "AA", "AA"], ["ȧ", "AE", "AH"], ["â", "EH", "EH"],
  ["ē", "IY", "IY"], ["ĕ", "EH", "AH"], ["ẽ", "ER", "ER"], ["ê", "EH", "EH"],
  ["ī", "AY", "AY"], ["ĭ", "IH", "IH"], ["ï", "IY", "IY"],
  ["ō", "OW", "OW"], ["ŏ̂", "AO", "AO"], ["ŏ̇", "AO", "AO"], ["ŏ", "AA", "AH"], ["ô", "AO", "AO"], ["ö", "ER", "ER"],
  ["ū", "Y UW", "Y UW"], ["ŭ", "AH", "AH"], ["û", "ER", "ER"], ["ü", "UW", "UW"], ["u̇", "UH", "UH"],
];
const CONSONANTS: [string, string][] = [
  ["t͟h", "DH"], ["t͜", "CH"], ["d͜", "JH"], // the t and d tied to a following ū: "nā′t͜ūr"
  ["th", "TH"], ["sh", "SH"], ["ch", "CH"], ["zh", "ZH"], ["ng", "NG"], ["ŋ", "NG"], ["hw", "W"], ["kw", "K W"], ["ks", "K S"], ["gz", "G Z"],
  ["b", "B"], ["d", "D"], ["f", "F"], ["g", "G"], ["h", "HH"], ["j", "JH"], ["k", "K"], ["l", "L"], ["m", "M"], ["n", "N"], ["p", "P"], ["r", "R"],
  ["s", "S"], ["t", "T"], ["v", "V"], ["w", "W"], ["y", "Y"], ["z", "Z"], ["N", "N"], ["K", "K"],
];
const nfd = (s: string) => s.normalize("NFD");
export const TABLE = [...VOWELS.map(([m, on, off]) => ({ mark: nfd(m), on, off, vowel: true })), ...CONSONANTS.map(([m, p]) => ({ mark: nfd(m), on: p, off: p, vowel: false }))].sort((x, y) => y.mark.length - x.mark.length);
const IS_VOWEL = new Set(["AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW"]);
export const combining = (ch: string | undefined) => !!ch && /\p{M}/u.test(ch);
/** A whole respelling as CMU phones with stress digits, or null if any mark is not in the key. "sŭb-līm′" -> S AH0 B L AY1 M */
export function convert(full: string): { phones: Phones; marks: { mark: string; accented: boolean; at: number }[] } | null {
  const syl = syllables(full);
  if (!syl.length) return null;
  const phones: string[] = [];
  const marks: { mark: string; accented: boolean; at: number }[] = [];
  const single = syl.length === 1;
  for (const s of syl) {
    const text = nfd(s.text);
    const stress = single ? 1 : s.accent;
    let i = 0, vowels = 0;
    const part: string[] = [];
    const local: { mark: string; accented: boolean; at: number }[] = [];
    while (i < text.length) {
      if (text[i] === "ʼ") { part.push("AH0"); vowels++; i++; continue; } // the vowel-less syllable: "ā′bʼl" -> EY1 B AH0 L
      const hit = TABLE.find((t) => text.startsWith(t.mark, i) && !combining(text[i + t.mark.length]));
      if (!hit) return null;
      i += hit.mark.length;
      const value = (stress ? hit.on : hit.off).split(" ");
      for (const ph of value) {
        // "ẽr", "ûr": the r is already in ER.
        if (ph === "R" && (part.at(-1) ?? (part.length ? "" : phones.at(-1)) ?? "").startsWith("ER")) continue;
        if (IS_VOWEL.has(ph)) { local.push({ mark: hit.mark.normalize("NFC"), accented: !!stress, at: part.length }); part.push(`${ph}${stress}`); vowels++; }
        else part.push(ph);
      }
    }
    // A syllable with no vowel is a syllabic l, m or n ("b'l", "z'm"): the weak vowel goes before it.
    if (!vowels) { const k = part.findIndex((ph) => ["L", "M", "N"].includes(ph)); if (k < 0) return null; part.splice(k, 0, "AH0"); }
    for (const m of local) marks.push({ ...m, at: m.at + phones.length });
    phones.push(...part);
  }
  // What the neighbours do to a vowel in American speech (all from --tune's counts against CMU).
  const BEFORE_R: Record<string, string> = { "ā": "EH", "ā̇": "EH", "â": "EH", "ă": "EH", "ē": "IH", "ē̇": "IH", "ō": "AO", "ō̇": "AO", "ŏ": "AO", "ū": "UH", "o͞o": "UH" };
  const isVowel = (ph: string | undefined) => !!ph && /\d$/.test(ph);
  marks.forEach((m, n) => {
    const digit = phones[m.at]!.slice(-1), next = phones[m.at + 1], last = m.at === phones.length - 1;
    const weakI = !m.accented && (m.mark === "ĭ" || m.mark === "ē̇");
    if (next === "R" && BEFORE_R[m.mark] && (m.accented || !["ă", "ŏ", "ō̇"].includes(m.mark))) phones[m.at] = BEFORE_R[m.mark] + digit;
    else if (weakI && (last || isVowel(next))) phones[m.at] = `IY${digit}`; // "hap-py", "me-di-um"
    else if (!m.accented && m.mark === "ō̇" && (last || n === 0 || isVowel(next))) phones[m.at] = `OW${digit}`; // "o-bey", "po-ta-to", "bil-low-y"
    else if (!m.accented && m.mark === "ĕ" && m.at === 0) phones[m.at] = `IH${digit}`; // "ex-pect", "en-joy"
  });
  for (let i = phones.length - 1; i >= 0; i--) {
    const ph = phones[i]!, prev = phones[i - 1], next = phones[i + 1];
    // A weak vowel and an r that ends its syllable are the one sound of "-er": "nec-tar", "les-sor", "na-ture", "fig-ure".
    if (/^(AH|UW|UH)0$/.test(ph) && next === "R" && !isVowel(phones[i + 2])) { phones.splice(i, 2, "ER0"); for (const m of marks) if (m.at > i) m.at--; continue; }
    // The y of "ū" is not said after these in American speech ("tube", "new", "suit"), and is part of sh, zh, ch and j.
    if (ph === "Y" && isVowel(next) && /^(UW|UH|AH|ER)/.test(next!) && prev && ["T", "D", "N", "L", "S", "Z", "R", "TH", "SH", "ZH", "CH", "JH"].includes(prev) && (next!.endsWith("0") ? ["SH", "ZH", "CH", "JH", "R"].includes(prev) : true)) { phones.splice(i, 1); for (const m of marks) if (m.at > i) m.at--; }
  }
  return { phones, marks };
}

