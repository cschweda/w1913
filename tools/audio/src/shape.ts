// Turns the speech model's output for one word into the clip: finds where the
// word begins and ends, and repairs three slips the model makes on a word
// said alone. All were found by ear on 13 Dec 2026 and each repair was
// checked by ear, voice by voice, before the full set was made again.
//
//   1. A quiet first consonant was being trimmed off with the silence
//      ("ace" for "case"): the start is now looked for at a fiftieth of the
//      peak, not a tenth.
//   2. A word that should open with a hiss (f, th, s, sh, ch) sometimes opens
//      with a moment of voice ("vish" for "fish"). The voiced moment is
//      dropped; where that leaves too little hiss, the word is said again
//      after a lead-in vowel, which makes the model produce the hiss
//      properly, and the lead-in is cut off.
//   3. After a final consonant the model sometimes adds a voiced sound
//      ("thick-ah", "red-a"). It is cut off.
//
// The model is also given a full stop after the sounds (generate.ts): with
// nothing to mark the end it stumbles on very short words ("a-key").
//
// Sound is measured in 10 ms frames by two numbers: loudness (as a share of
// the take's loudest frame) and zero crossings, which are few in voiced
// sound and many in a hiss.
import type { Phones } from "../../../apps/site/shared/sounds.ts";

export interface Frames { frame: number; rms: number[]; zc: number[]; peak: number }
export function frames(s: Float32Array, rate: number): Frames {
  const frame = Math.round(rate / 100);
  const rms: number[] = [];
  const zc: number[] = [];
  for (let f = 0; f < Math.floor(s.length / frame); f++) {
    let sum = 0;
    let z = 0;
    for (let i = f * frame; i < (f + 1) * frame; i++) {
      sum += s[i]! * s[i]!;
      if (i > f * frame && (s[i - 1]! < 0) !== (s[i]! < 0)) z++;
    }
    rms.push(Math.sqrt(sum / frame));
    zc.push(z * (240 / frame)); // as counted at 24 kHz, the model's rate
  }
  return { frame, rms, zc, peak: Math.max(...rms) };
}

/** Where the word starts and ends in a take: the model is silent first, and trails off after. */
export function ends(s: Float32Array, rate: number): { from: number; to: number } {
  const { frame, rms, peak } = frames(s, rate);
  const count = rms.length;
  const loud = (f: number, share: number) => rms[f]! >= share * peak;
  // Where the sound first holds a tenth of its peak; then back, up to 150 ms, to where it first reached a fiftieth (a quiet k, th or h).
  let start = 0;
  while (start < count - 3 && !(loud(start, 0.1) && loud(start + 1, 0.1) && loud(start + 2, 0.1))) start++;
  const held = start;
  for (let f = held - 1; f >= Math.max(0, held - 15); f--) if (loud(f, 0.02)) start = f;
  // The end is where it last rises above a two-hundredth (a final s is very quiet).
  let end = count - 1;
  while (end > start && !loud(end, 0.005)) end--;
  return { from: Math.max(0, start * frame - Math.round(0.03 * rate)), to: Math.min(s.length, (end + 1) * frame + Math.round(0.16 * rate)) };
}

const bare = (phone: string) => phone.replace(/\d/, "");
const HISS = new Set(["F", "TH", "S", "SH", "CH"]);
const VOICELESS = new Set(["P", "T", "K", "F", "TH", "S", "SH", "CH"]);
const VOICED_STOP = new Set(["B", "D", "G"]);
/** Endings that are noise, or may be released with some: every one but the vowels and m, n, ng, l, r, w, y. */
const NOISY_END = new Set(["P", "T", "K", "F", "TH", "S", "SH", "CH", "B", "D", "G", "V", "DH", "Z", "ZH", "JH", "HH"]);

export interface Shaped { samples: Float32Array; opening: "" | "trimmed" | "resaid" | "failed"; ending: "" | "cut" }

/**
 * The clip for one word. `say` asks the model for a take of some text in its
 * own phone alphabet; `model` is the word in that alphabet and `phones` the
 * same word in CMU's, which says how the word should open and close.
 */
export async function shape(say: (text: string) => Promise<Float32Array>, model: string, phones: Phones, rate: number, stop = "."): Promise<Shaped> {
  const first = await say(`${model}${stop}`);
  let src = first;
  let { from, to } = ends(first, rate);
  let opening: Shaped["opening"] = "";
  let ending: Shaped["ending"] = "";

  if (HISS.has(bare(phones[0]!))) {
    const f = frames(first, rate);
    const f3 = f.rms.findIndex((v) => v >= 0.03 * f.peak);
    // A hiss is all noise from its first moment: any voice in the first 30 ms, or a slow start, is the fault.
    const head = [0, 1, 2].map((i) => f.zc[f3 + i] ?? 0);
    const faulty = head.some((z, i) => z < 30 && (f.rms[f3 + i] ?? 0) >= 0.05 * f.peak) || head.filter((z) => z < 70).length >= 2;
    if (faulty) {
      // Where the hiss proper begins, and how long it lasts.
      let n0 = f3;
      while (n0 < f.rms.length - 3 && !(f.zc[n0]! >= 60 && f.zc[n0 + 1]! >= 60 && f.zc[n0 + 2]! >= 60)) n0++;
      let hiss = 0;
      while (n0 + hiss < f.rms.length && f.zc[n0 + hiss]! >= 60) hiss++;
      if (hiss >= 5 && n0 - f3 <= 10) { from = n0 * f.frame; opening = "trimmed"; }
      else {
        // Said after a lead-in vowel: the word starts where the vowel's voice gives way to the hiss.
        const again = await say(`ə ${model}${stop}`);
        const g = frames(again, rate);
        const s0 = g.rms.findIndex((v) => v >= 0.03 * g.peak);
        let t = s0 + 5;
        while (t < g.rms.length - 3 && !(g.zc[t]! >= 60 && g.zc[t + 1]! >= 60 && g.zc[t + 2]! >= 60)) t++;
        if (t - s0 <= 40 && t < g.rms.length - 10) { src = again; from = t * g.frame; to = ends(again, rate).to; opening = "resaid"; }
        else opening = "failed";
      }
    }
  }

  const f = frames(src, rate);
  const last = bare(phones.at(-1)!);
  const lvl = (i: number) => (f.rms[i] ?? 0) / f.peak;
  let endF = f.rms.length - 1;
  while (endF > 0 && f.rms[endF]! < 0.005 * f.peak) endF--;
  if (VOICELESS.has(last)) {
    // A word that ends in a voiceless sound ends in noise. If the last voiced stretch has no noise after it, it is not part of the word: cut it off, and look again.
    const voicedAt = (i: number) => (f.zc[i] ?? 99) < 30 && lvl(i) >= 0.06;
    const noiseAt = (i: number) => (f.zc[i] ?? 0) >= 40 && lvl(i) >= 0.03;
    let stop = endF;
    for (let pass = 0; pass < 3; pass++) {
      let ve = stop;
      while (ve > 1 && !(voicedAt(ve) && voicedAt(ve - 1))) ve--;
      if (ve <= 1) break;
      let vs = ve;
      while (vs > 0 && voicedAt(vs - 1)) vs--;
      let after = false;
      for (let i = ve + 1; i < stop; i++) if (noiseAt(i) && noiseAt(i + 1)) after = true;
      let top = 0;
      for (let i = vs; i <= ve; i++) top = Math.max(top, lvl(i));
      const louderBefore = f.rms.slice(0, vs).some((v) => v >= 0.7 * f.peak);
      if (after || top > 0.6 || !louderBefore) break;
      stop = vs - 1;
      to = vs * f.frame;
      ending = "cut";
    }
  } else if (VOICED_STOP.has(last)) {
    // A loud release after the stop's closure: the loudest of the last 100 ms against the quietest of the 50 ms before it.
    let p = Math.max(1, endF - 9);
    for (let i = p; i <= endF; i++) if (lvl(i) > lvl(p)) p = i;
    let q = p - 1;
    for (let i = p - 5; i < p; i++) if (i > 0 && lvl(i) < lvl(q)) q = i;
    const vowelBefore = f.rms.slice(0, Math.max(0, q)).some((v) => v >= 0.7 * f.peak);
    if (vowelBefore && lvl(p) <= 0.6 && lvl(p) >= 0.15 && lvl(p) >= 1.3 * lvl(q)) { to = (q + 1) * f.frame + Math.round(0.03 * rate); ending = "cut"; }
  } else if (!NOISY_END.has(last)) {
    // A word that ends in a vowel, or in m, n, ng, l or r, ends in voice. A stretch of hiss after the last voice is an "s" the model added ("Hyrcanian" came out "Hyrcanians"): cut it off.
    const voicedAt = (i: number) => (f.zc[i] ?? 99) < 30 && lvl(i) >= 0.06;
    let ve = endF;
    while (ve > 1 && !(voicedAt(ve) && voicedAt(ve - 1))) ve--;
    let hiss = 0;
    for (let i = ve + 1; i <= endF; i++) if ((f.zc[i] ?? 0) >= 100 && lvl(i) >= 0.05) hiss++;
    if (ve > 1 && hiss >= 5) { to = (ve + 1) * f.frame + Math.round(0.02 * rate); ending = "cut"; }
  }
  return { samples: src.subarray(from, Math.max(from + 1, Math.min(to, src.length))), opening, ending };
}
