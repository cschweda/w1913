// Word of the day (v0.18.0). The import gives each worthy entry a place in a
// fixed shuffled order (entries.wotd; scripts/db-import.ts says which
// entries are worthy). The word for a date is the one whose place is the
// number of days since the site's launch, wrapping round at the end: about
// 45 years of days. Dates are UTC, so the word changes at the same moment
// for every visitor. The same order serves the day's synonym essay.
import config from "../../../../w1913.config.ts";
import type { Card } from "../../shared/cards";

const DAY = 86400000;
const launch = Date.parse(`${config.site.launched}T00:00:00Z`);

/** Whole days from the launch to this date (UTC), never negative. */
export const dayNumber = (date: Date) => Math.max(0, Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - launch) / DAY));
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

interface Row { slug: string; anchor: string; headword: string; headword_marked: string | null; pos: string | null; pos_title: string | null; card_json: string }
export interface DayWord extends Card { date: string }

let count: number | null = null;

/** The word for a date, or null when the database has none marked. */
export function wordOfDay(date: Date): DayWord | null {
  const db = useDb();
  count ??= (db.prepare("SELECT count(*) AS n FROM entries WHERE wotd IS NOT NULL").get() as { n: number }).n;
  if (!count) return null;
  const r = db.prepare("SELECT slug, anchor, headword, headword_marked, pos, pos_title, card_json FROM entries WHERE wotd = ?").get(dayNumber(date) % count) as Row | undefined;
  if (!r) return null;
  const c = JSON.parse(r.card_json) as Pick<Card, "senses" | "similar" | "quote">;
  return { date: isoDate(date), slug: r.slug, anchor: r.anchor, headword: r.headword, marked: r.headword_marked, pos: r.pos, posTitle: r.pos_title, ...c };
}

/** The words for the `n` days ending at `date`, newest first. */
export function recentWords(date: Date, n: number): DayWord[] {
  const out: DayWord[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(date.getTime() - i * DAY);
    if (d.getTime() < launch) break;
    const w = wordOfDay(d);
    if (w) out.push(w);
  }
  return out;
}

export interface DayEssay { id: number; slug: string; headword: string; anchor: string; title: string; html: string }

/** The day's synonym essay: the essays in their stored order, one a day, wrapping round. */
export function essayOfDay(date: Date): DayEssay | null {
  const db = useDb();
  const n = (db.prepare("SELECT count(*) AS n FROM essays").get() as { n: number }).n;
  if (!n) return null;
  // 263 is prime to any plausible essay count's small factors: neighbouring days land far apart in the alphabet.
  const id = ((dayNumber(date) * 263) % n) + 1;
  return (db.prepare("SELECT id, from_slug AS slug, from_headword AS headword, from_anchor AS anchor, title, html FROM essays WHERE id = ?").get(id) as DayEssay | undefined) ?? null;
}

/** Seconds until the next UTC midnight, at least one minute: how long today's answers may be cached. */
export const secondsLeftToday = (now: Date) => Math.max(60, Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + DAY - now.getTime()) / 1000));
