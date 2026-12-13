// Recorded pronunciations (in progress): a headword's CMU phones turned into
// the phones of the speech model that makes the clips, and the clip's name.
// The generator (tools/audio) and the site both use this file, so the site
// can work out a clip's address from the phones alone: there is no manifest.
// The model is given phones, never spelling, so it cannot guess.
import type { Phones } from "./sounds.ts";

/** Where the clips are served from: a folder of plain files on the same server as the site (docs: tools/audio/README.md). */
export const AUDIO_BASE = "https://audio.w1913.com";

/** Part of every clip name: raise it when the mapping or the cutting changes, so an old clip is never played by mistake. */
export const AUDIO_VERSION = 2;

export interface Voice { id: string; name: string; model: string; speed: number }
/** Voices of the open-source Kokoro model, chosen by ear on 12 Dec 2026 (Heart and Bella are American, Emma British), shown as "Voice 1" to "Voice 3" so a word can be heard more than one way. The first is the default. */
export const VOICES: readonly Voice[] = [
  { id: "heart", name: "Voice 1", model: "af_heart", speed: 1 },
  { id: "bella", name: "Voice 2", model: "af_bella", speed: 1 },
  // A British voice given the same American sounds: a British timbre, not British pronunciation.
  { id: "emma", name: "Voice 3", model: "bf_emma", speed: 1 },
];
export const DEFAULT_VOICE = VOICES[0]!.id;
export const isVoiceId = (id: unknown): id is string => typeof id === "string" && VOICES.some((v) => v.id === id);

const CONSONANTS: Record<string, string> = {
  B: "b", CH: "ʧ", D: "d", DH: "ð", F: "f", G: "ɡ", HH: "h", JH: "ʤ", K: "k", L: "l", M: "m", N: "n", NG: "ŋ",
  P: "p", R: "ɹ", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
};
/** The model writes the diphthongs of "bay, by, how, go, boy" as single capital letters. */
const VOWELS: Record<string, string> = {
  AA: "ɑ", AE: "æ", AO: "ɔ", AW: "W", AY: "I", EH: "ɛ", EY: "A", IH: "ɪ", IY: "i", OW: "O", OY: "Y", UH: "ʊ", UW: "u",
};

/**
 * Rule: each ARPAbet phone becomes the model's phone for it. A vowel's stress
 * digit becomes a mark directly before the vowel: 1 is "ˈ", 2 is "ˌ", 0 is
 * none. Two vowels depend on stress: AH is "ʌ" stressed ("cut") and "ə"
 * unstressed ("sofa"); ER is "ɜɹ" stressed ("bird") and "əɹ" unstressed
 * ("butter"). Null when a phone is not one of CMU's.
 * ["S","AH0","B","L","AY1","M"] -> "səblˈIm"
 */
export function toModelPhones(phones: Phones): string | null {
  let out = "";
  for (const p of phones) {
    const m = /^([A-Z]+)([012])?$/.exec(p);
    if (!m) return null;
    const [, base, digit] = m;
    if (digit === undefined) {
      const c = CONSONANTS[base!];
      if (!c) return null;
      out += c;
      continue;
    }
    const stressed = digit !== "0";
    const v = base === "AH" ? (stressed ? "ʌ" : "ə") : base === "ER" ? (stressed ? "ɜɹ" : "əɹ") : VOWELS[base!];
    if (!v) return null;
    out += (digit === "1" ? "ˈ" : digit === "2" ? "ˌ" : "") + v;
  }
  return out || null;
}

/** A small, fast, well-spread hash (cyrb53). Names clips; not for security. */
function hash(text: string): string {
  let h1 = 3735928559;
  let h2 = 1103547991;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

/** A pronunciation's clip name, the same in every voice: "3f9a1c0b7d2e4a61". Words that sound the same share it. The database keeps it for each entry that has one. */
export function clipName(phones: Phones): string {
  return hash(`${AUDIO_VERSION}|${phones.join(" ")}`);
}
/** Where the clip for a pronunciation lives under the audio root: "heart/3f9a1c0b7d2e4a61.mp3". */
export function clipPath(phones: Phones, voiceId: string): string {
  return `${voiceId}/${clipName(phones)}.mp3`;
}
/** The address a browser plays: "https://audio.w1913.com/heart/3f9a1c0b7d2e4a61.mp3". */
export function clipUrl(clip: string, voiceId: string): string {
  return `${AUDIO_BASE}/${voiceId}/${clip}.mp3`;
}
