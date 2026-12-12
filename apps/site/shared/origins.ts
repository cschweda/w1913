// Origins (v0.18.0): browse the dictionary by the language an etymology
// names first. Printed etymologies run from the nearest source back
// ("F. sublime, fr. L. sublimis"), so the first language named is usually the
// one the word came into English from, or the oldest English form
// ("OE. night, AS. neaht"). That is the whole rule, and the pages say so: it
// is a reading of the printed line, not a judgment about a word's history.
import { ETYMOLOGY } from "./abbreviations.ts";

/** The languages of the etymology table, by printed abbreviation, each with the code its page lives at. */
const CODES: Record<string, string> = {
  "L.": "latin", "LL.": "late-latin", "NL.": "new-latin", "ML.": "medieval-latin", "OL.": "old-latin",
  "Gr.": "greek", "F.": "french", "OF.": "old-french", "E.": "english", "OE.": "old-english", "ME.": "middle-english",
  "AS.": "anglo-saxon", "G.": "german", "OHG.": "old-high-german", "MHG.": "middle-high-german", "D.": "dutch",
  "OD.": "old-dutch", "LG.": "low-german", "OS.": "old-saxon", "OFries.": "old-frisian", "Icel.": "icelandic",
  "Sw.": "swedish", "Dan.": "danish", "Goth.": "gothic", "It.": "italian", "Sp.": "spanish", "Pg.": "portuguese",
  "Pr.": "provencal", "Skr.": "sanskrit", "Ar.": "arabic", "Heb.": "hebrew", "Per.": "persian",
  "W.": "welsh", "Ir.": "irish", "Gael.": "gaelic", "Armor.": "breton", "Russ.": "russian",
  "Lith.": "lithuanian", "Hind.": "hindi", "Turk.": "turkish", "Scand.": "scandinavian", "Scot.": "scottish",
};

export interface Origin { code: string; name: string; abbr: string }

/** Every origin, in the table's order. */
export const ORIGINS: Origin[] = Object.entries(CODES).map(([abbr, code]) => ({ code, abbr, name: ETYMOLOGY[abbr]!.replace(/ \(.*\)$/, "") }));
const BY_ABBR = new Map(ORIGINS.map((o) => [o.abbr, o]));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(`(?<![\\p{L}.])(${Object.keys(CODES).sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}])`, "u");

/**
 * Rule: the first language abbreviation in the etymology's text, never inside
 * a word. "Prov." before it ("Prov. E. bogle") means provincial and is passed
 * over: the language is the one that follows. Null when none is named
 * ("Etymol. uncertain.", "1st pref. un- + ...").
 */
export function originOf(etymology: string | null | undefined): Origin | null {
  if (!etymology) return null;
  const m = RE.exec(etymology);
  return m ? BY_ABBR.get(m[1]!) ?? null : null;
}
