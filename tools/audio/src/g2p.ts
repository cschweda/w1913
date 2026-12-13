// node src/g2p.ts [--check]
//
// Sounds for headwords the CMU Pronouncing Dictionary does not have (or has
// only in a form that disagrees with the 1913's stress): worked out from the
// spelling by eSpeak NG's rules for American English, turned into the same
// phones CMU uses, and KEPT ONLY where they agree with the stress the 1913
// prints (the same rule as for CMU; apps/site/shared/sounds.ts). They are a
// model's reading of the spelling, not a record of how anyone says the word,
// and the site labels them so.
//
// Writes apps/site/data/g2p-w1913.txt in the CMU dictionary's format.
// --check: instead, score the method on the words CMU does have.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { phonemize } from "phonemizer";
import config from "../../../w1913.config.ts";
import { agreeing, parseCmu, stressOf, type Phones } from "../../../apps/site/shared/sounds.ts";

const repo = path.resolve(import.meta.dirname, "../../..");

// eSpeak's American English sounds as CMU's. Longest first. A vowel's stress digit is added later.
const VOWELS: [string, string[]][] = [
  ["aɪɚ", ["AY", "ER"]], ["aʊɚ", ["AW", "ER"]], ["ɑːɹ", ["AA", "R"]], ["ɔːɹ", ["AO", "R"]], ["oːɹ", ["AO", "R"]], ["ɜːɹ", ["ER"]], ["ɚɹ", ["ER"]],
  ["ɛɹ", ["EH", "R"]], ["ɪɹ", ["IH", "R"]], ["ʊɹ", ["UH", "R"]], ["aɪ", ["AY"]], ["aʊ", ["AW"]], ["eɪ", ["EY"]], ["oʊ", ["OW"]], ["ɔɪ", ["OY"]],
  ["ɑː", ["AA"]], ["ɔː", ["AO"]], ["ɜː", ["ER"]], ["iː", ["IY"]], ["uː", ["UW"]], ["oː", ["AO"]], ["aː", ["AA"]], ["iə", ["IY", "AH"]],
  ["æ", ["AE"]], ["ʌ", ["AH"]], ["ə", ["AH"]], ["ɐ", ["AH"]], ["ɛ", ["EH"]], ["ɚ", ["ER"]], ["ɪ", ["IH"]], ["ᵻ", ["IH"]], ["i", ["IY"]],
  ["ʊ", ["UH"]], ["ɔ", ["AO"]], ["ɑ", ["AA"]], ["ɒ", ["AA"]], ["e", ["EH"]], ["a", ["AE"]], ["o", ["OW"]], ["u", ["UW"]],
];
const CONSONANTS: [string, string[]][] = [
  ["dʒ", ["JH"]], ["tʃ", ["CH"]], ["b", ["B"]], ["d", ["D"]], ["f", ["F"]], ["ɡ", ["G"]], ["g", ["G"]], ["h", ["HH"]], ["k", ["K"]], ["l", ["L"]],
  ["m", ["M"]], ["n", ["N"]], ["ŋ", ["NG"]], ["p", ["P"]], ["ɹ", ["R"]], ["r", ["R"]], ["s", ["S"]], ["ʃ", ["SH"]], ["t", ["T"]], ["ɾ", ["T"]],
  ["ʔ", ["T"]], ["θ", ["TH"]], ["ð", ["DH"]], ["v", ["V"]], ["w", ["W"]], ["j", ["Y"]], ["z", ["Z"]], ["ʒ", ["ZH"]], ["x", ["K"]], ["ɬ", ["L"]], ["ɲ", ["N", "Y"]],
];
const REDUCED = new Set(["ə", "ɐ", "ɚ", "ɚɹ", "ᵻ"]);
const VOWEL_PHONES = new Set(VOWELS.flatMap(([, p]) => p).filter((p) => p !== "R"));

/** eSpeak's IPA for one word as CMU phones, or null if it holds a sound not in the tables. */
export function toArpabet(ipa: string): Phones | null {
  const out: Phones = [];
  let stress = 0; // the mark waiting for the next vowel
  for (let i = 0; i < ipa.length; ) {
    const c = ipa[i]!;
    if (c === "ˈ") { stress = 1; i++; continue; }
    if (c === "ˌ") { stress = 2; i++; continue; }
    if (c === "ː" || c === "̩" || c === "̃" || c === "-" || c === " ") { i++; continue; }
    const v = VOWELS.find(([s]) => ipa.startsWith(s, i));
    if (v) {
      const [first, ...rest] = v[1];
      out.push(`${first}${REDUCED.has(v[0]) ? 0 : stress}`);
      // A second vowel of the pair ("fire": AY ER) is unstressed; an R is a consonant.
      for (const p of rest) out.push(VOWEL_PHONES.has(p) ? `${p}0` : p);
      stress = 0;
      i += v[0].length;
      continue;
    }
    const k = CONSONANTS.find(([s]) => ipa.startsWith(s, i));
    if (!k) return null;
    out.push(...k[1]);
    i += k[0].length;
  }
  // A word with one vowel and no mark is still stressed, as in CMU ("the" aside).
  const vowels = out.filter((p) => /\d$/.test(p));
  if (vowels.length && !vowels.some((p) => p.endsWith("1"))) {
    const at = out.findIndex((p) => /[02]$/.test(p) && !p.startsWith("AH0"));
    if (vowels.length === 1 && at >= 0) out[at] = out[at]!.slice(0, -1) + "1";
  }
  return out.length ? out : null;
}

export async function soundOut(word: string): Promise<Phones | null> {
  const [ipa] = await phonemize(word, "en-us");
  return ipa ? toArpabet(ipa.trim()) : null;
}

if (import.meta.main) {
  const cmu = parseCmu(readFileSync(path.join(repo, "apps/site/data/cmudict-w1913.txt"), "utf8"));
  const edition = path.join(repo, config.paths.editions, `w1913-${config.edition.version}`, `w1913-${config.edition.version}.jsonl`);
  const entries = readFileSync(edition, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as { headword: string; prosody: { stress: string } | null });

  if (process.argv.includes("--check")) {
    // On words CMU has in a form agreeing with the 1913: how often does the method give the same?
    let n = 0, same = 0, stressSame = 0, agrees = 0, unmapped = 0, near = 0;
    const seen = new Set<string>();
    const misses: string[] = [];
    for (const e of entries) {
      const w = e.headword.toLowerCase();
      if (!/^[a-z']+$/.test(w) || seen.has(w)) continue;
      const truth = agreeing(cmu.get(w), e.prosody?.stress ?? null, w);
      if (!truth) continue;
      seen.add(w);
      if (seen.size % 4 !== 0) continue; // a quarter of them is plenty
      n++;
      const got = await soundOut(w);
      if (!got) { unmapped++; continue; }
      const bare = (p: Phones) => p.map((x) => x.replace(/\d$/, "")).join(" ");
      if (got.join(" ") === truth.join(" ")) same++;
      else if (misses.length < 40 && n % 25 === 0) misses.push(`${w}: ${got.join(" ")}  /  CMU ${truth.join(" ")}`);
      if (bare(got) === bare(truth)) near++;
      if (stressOf(got).length === stressOf(truth).length && stressOf(got).indexOf("1") === stressOf(truth).indexOf("1")) stressSame++;
      if (agreeing([got], e.prosody?.stress ?? null, w)) agrees++;
    }
    console.log(`${n} words CMU has: identical ${same} (${((100 * same) / n).toFixed(1)}%), same sounds ignoring stress digits ${near} (${((100 * near) / n).toFixed(1)}%), primary stress as CMU ${stressSame} (${((100 * stressSame) / n).toFixed(1)}%), agrees with the 1913's stress ${agrees} (${((100 * agrees) / n).toFixed(1)}%), not mapped ${unmapped}`);
    console.log(misses.join("\n"));
  } else {
    const out = new Map<string, Phones>();
    let tried = 0, unmapped = 0, disagree = 0;
    const done = new Set<string>();
    for (const e of entries) {
      const w = e.headword.toLowerCase();
      if (!/^[a-z']+$/.test(w)) continue;
      const stress = e.prosody?.stress ?? null;
      const key = `${w}|${stress}`;
      if (done.has(key) || agreeing(cmu.get(w), stress, w)) continue;
      done.add(key);
      // A word CMU lists is left to CMU: where CMU and the 1913 disagree, a guess would only be a third opinion.
      if (cmu.has(w)) continue;
      tried++;
      const got = out.get(w) ?? (await soundOut(w));
      if (!got) { unmapped++; continue; }
      if (!agreeing([got], stress, w)) { disagree++; continue; }
      out.set(w, got);
      if (tried % 5000 === 0) console.log(`${tried} tried, ${out.size} kept`);
    }
    const head = [
      ";;; Sounds for W1913 headwords that the CMU Pronouncing Dictionary does not list,",
      ";;; worked out from the spelling by eSpeak NG (American English) and kept only where",
      ";;; they agree with the stress the 1913 Webster's prints. Made by tools/audio/src/g2p.ts.",
      ";;; A model's reading of the spelling, not a record of speech. Same format as cmudict.",
    ];
    writeFileSync(path.join(repo, "apps/site/data/g2p-w1913.txt"), [...head, ...[...out.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([w, p]) => `${w}  ${p.join(" ")}`)].join("\n") + "\n");
    console.log(`${tried} words tried: ${out.size} kept, ${disagree} disagree with the 1913's stress, ${unmapped} hold a sound not mapped`);
  }
}
