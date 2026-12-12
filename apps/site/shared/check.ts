// The period check (DESIGN.md §4, "Would my 1890s narrator say this?"):
// which words of a passage this dictionary does not contain. Runs in the
// browser on the static word list; the passage is never sent anywhere.
import { foldForCompare } from "./fold.ts";
import { lookupWith } from "./inflect.ts";

/** `dated`: in the dictionary, but marked obsolete ("obs") or archaic in every sense (v0.18.0). */
export interface Token { text: string; word: boolean; missing: boolean; dated?: string | null }
export interface Check { tokens: Token[]; words: number; missing: { word: string; count: number }[]; dated: { word: string; count: number; mark: string }[] }

const WORD = /\p{L}[\p{L}'’]*(?:-\p{L}[\p{L}'’]*)*/gu;

/**
 * Rule: a word is found when it, or a stem of it (the same suffix stripper the
 * server uses), is a headword, variant or listed inflection. A hyphenated word
 * is found whole or when every part is. A trailing apostrophe is ignored.
 * When `skipNames` is set, a capitalised word that does not begin a sentence
 * is taken as a name and not checked. Single letters are not checked.
 * A found word is dated when `datedOf` knows its exact folded spelling (not
 * a stem of it: "wight" is dated, "wights" is left alone, since the rule
 * that strips its ending could be wrong about which word it is).
 */
export function checkPassage(text: string, has: (fold: string) => boolean, skipNames = true, datedOf: (fold: string) => string | null | undefined = () => null): Check {
  const exact = (w: string) => (has(foldForCompare(w)) ? w : null);
  const found = (w: string) => !!lookupWith(w.replace(/[’]/g, "'").replace(/'$/, ""), exact, foldForCompare);
  const tokens: Token[] = [];
  const counts = new Map<string, number>();
  const datedCounts = new Map<string, { count: number; mark: string }>();
  let at = 0;
  let words = 0;
  for (const m of text.matchAll(WORD)) {
    if (m.index > at) tokens.push({ text: text.slice(at, m.index), word: false, missing: false });
    const w = m[0];
    const before = text.slice(0, m.index).trimEnd();
    const startsSentence = before === "" || /[.!?:"“(\n]$/.test(before);
    const isName = skipNames && /^\p{Lu}/u.test(w) && !startsSentence;
    let missing = false;
    if (w.length > 1 && !isName) {
      words++;
      missing = !found(w) && !(w.includes("-") && w.split("-").every((p) => p.length < 2 || found(p)));
      if (missing) counts.set(w.toLowerCase(), (counts.get(w.toLowerCase()) ?? 0) + 1);
    }
    const dated = w.length > 1 && !isName && !missing ? datedOf(foldForCompare(w.replace(/[’]/g, "'").replace(/'$/, ""))) ?? null : null;
    if (dated) datedCounts.set(w.toLowerCase(), { count: (datedCounts.get(w.toLowerCase())?.count ?? 0) + 1, mark: dated });
    tokens.push({ text: w, word: true, missing, dated });
    at = m.index + w.length;
  }
  if (at < text.length) tokens.push({ text: text.slice(at), word: false, missing: false });
  return {
    tokens, words,
    missing: [...counts].map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count || a.word.localeCompare(b.word)),
    dated: [...datedCounts].map(([word, v]) => ({ word, ...v })).sort((a, b) => b.count - a.count || a.word.localeCompare(b.word)),
  };
}
