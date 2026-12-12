// Review (v0.18.0): spaced repetition for cards, kept in the browser only.
// A word enters review when it is rated "New to me" on a card. It comes back
// after a day; each time it is then rated "Knew it" the wait grows (3 days,
// a week, 16 days, 5 weeks, 3 months), and "New to me" starts it again.
// Pure functions, so the rules are tested. Dates are local calendar days
// ("2026-12-12"): a word due today is due all day.

export interface ReviewItem { slug: string; headword: string; box: number; due: string; seen: string }

/** Days until the next review, by box: a word in box 0 returns tomorrow. */
export const INTERVALS = [1, 3, 7, 16, 35, 90] as const;
export const MAX_BOX = INTERVALS.length - 1;
/** At most this many words in review; the longest-waiting beyond it are dropped. */
export const MAX_REVIEW = 5000;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A local calendar day as "YYYY-MM-DD". */
export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The day `n` days after `day`. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y!, m! - 1, d! + n));
}

export function isReviewItem(x: unknown): x is ReviewItem {
  const r = x as ReviewItem;
  return !!r && typeof r.slug === "string" && SLUG.test(r.slug) && r.slug.length <= 80 && typeof r.headword === "string" && r.headword.length > 0 && r.headword.length <= 80
    && Number.isInteger(r.box) && r.box >= 0 && r.box <= MAX_BOX && typeof r.due === "string" && DAY.test(r.due) && typeof r.seen === "string" && DAY.test(r.seen);
}
export const readReview = (data: unknown): ReviewItem[] => (Array.isArray(data) ? data.filter(isReviewItem).slice(0, MAX_REVIEW) : []);

/**
 * Rule: "New to me" puts the word in box 0, due tomorrow, whether or not it
 * was in review. "Knew it" moves a word already in review up one box and
 * sets its next day by that box; a word not in review is left out of it (a
 * word you know needs no schedule). Returns the new list and, when the word
 * is in review, how many days until it returns.
 */
export function rate(items: ReviewItem[], slug: string, headword: string, knew: boolean, today: string): { items: ReviewItem[]; days: number | null } {
  const had = items.find((r) => r.slug === slug);
  if (knew && !had) return { items, days: null };
  const box = knew ? Math.min(had!.box + 1, MAX_BOX) : 0;
  const days = INTERVALS[box]!;
  const next: ReviewItem = { slug, headword, box, due: addDays(today, days), seen: today };
  const rest = items.filter((r) => r.slug !== slug);
  return { items: [...rest, next].sort((a, b) => a.due.localeCompare(b.due) || a.slug.localeCompare(b.slug)).slice(0, MAX_REVIEW), days };
}

/** The words due on or before `today`, longest overdue first. */
export const dueOn = (items: ReviewItem[], today: string): ReviewItem[] => items.filter((r) => r.due <= today).sort((a, b) => a.due.localeCompare(b.due) || a.slug.localeCompare(b.slug));

/** Rule: importing keeps one item per slug; of two, the one seen later wins. */
export function mergeReview(mine: ReviewItem[], incoming: ReviewItem[]): ReviewItem[] {
  const by = new Map<string, ReviewItem>();
  for (const r of [...mine, ...incoming]) {
    const had = by.get(r.slug);
    if (!had || r.seen > had.seen) by.set(r.slug, r);
  }
  return [...by.values()].sort((a, b) => a.due.localeCompare(b.due) || a.slug.localeCompare(b.slug)).slice(0, MAX_REVIEW);
}

/** "tomorrow", "in 3 days", "in 5 weeks", "in 3 months". */
export function inDays(n: number): string {
  if (n <= 1) return "tomorrow";
  if (n < 14) return `in ${n} days`;
  if (n < 60) return `in ${Math.round(n / 7)} weeks`;
  return `in ${Math.round(n / 30)} months`;
}
