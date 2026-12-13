// Words a voice says wrongly however the clip is cut, each put right by hand
// and judged by ear. The key is the voice and the word's CMU phones; the
// value is what that voice is given instead of the usual model phones
// (apps/site/shared/audio.ts). Keep this list short: a rule that helps one
// word has been heard to spoil the next (a doubled final "sh" cures Heart's
// "rubbish" and gives her "finish" an extra syllable), so nothing here is
// general. After adding a line, delete that voice's clip for the word and run
// the generator for it: the clip's name does not change.
export const OVERRIDES: Record<string, string> = {
  // 13 Dec 2026: Heart said "rub-iss-ish". Holding the last sound cures it.
  "heart|R AH1 B IH0 SH": "ɹˈʌbɪʃʃ",
  // 13 Dec 2026: Bella said "griddle-take". Said as two words with a full stress on "cake", she says "cake".
  "bella|G R IH1 D AH0 L K EY2 K": "ɡɹˈɪdəl kˈAk",
  // 13 Dec 2026: Heart said "griddle-take" eleven ways. Given "griddo cake" she says "griddlecake" best (judged by ear, over a breathy k).
  "heart|G R IH1 D AH0 L K EY2 K": "ɡɹˈɪdoʊ kˈAk",
};
