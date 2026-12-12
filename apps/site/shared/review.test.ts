import { describe, expect, it } from "vitest";
import { addDays, dayOf, dueOn, inDays, INTERVALS, isReviewItem, MAX_BOX, mergeReview, rate, readReview } from "./review.ts";

const T = "2026-12-12";

describe("review (spaced repetition)", () => {
  it("counts in local calendar days, across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-02-27", 3)).toBe("2027-03-02");
    expect(dayOf(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
  it("enrolls a word rated new, due tomorrow", () => {
    const r = rate([], "saunter", "Saunter", false, T);
    expect(r.days).toBe(1);
    expect(r.items).toEqual([{ slug: "saunter", headword: "Saunter", box: 0, due: "2026-12-13", seen: T }]);
  });
  it("leaves a known word out of review", () => {
    expect(rate([], "walk", "Walk", true, T)).toEqual({ items: [], days: null });
  });
  it("lengthens the wait each time a word is known, up to the last box", () => {
    let items = rate([], "saunter", "Saunter", false, T).items;
    const waits: number[] = [];
    for (let i = 0; i < 7; i++) { const r = rate(items, "saunter", "Saunter", true, T); items = r.items; waits.push(r.days!); }
    expect(waits).toEqual([3, 7, 16, 35, 90, 90, 90]);
    expect(items[0]!.box).toBe(MAX_BOX);
    expect(INTERVALS[0]).toBe(1);
  });
  it("starts a forgotten word again", () => {
    let items = rate([], "saunter", "Saunter", false, T).items;
    items = rate(items, "saunter", "Saunter", true, T).items;
    const r = rate(items, "saunter", "Saunter", false, "2026-12-20");
    expect(r.items).toEqual([{ slug: "saunter", headword: "Saunter", box: 0, due: "2026-12-21", seen: "2026-12-20" }]);
  });
  it("lists what is due, longest overdue first", () => {
    const items = [
      { slug: "b", headword: "B", box: 0, due: "2026-12-12", seen: "2026-12-11" },
      { slug: "a", headword: "A", box: 1, due: "2026-12-10", seen: "2026-12-07" },
      { slug: "c", headword: "C", box: 0, due: "2026-12-13", seen: "2026-12-12" },
    ];
    expect(dueOn(items, T).map((r) => r.slug)).toEqual(["a", "b"]);
  });
  it("reads stored data leniently and merges by the later sighting", () => {
    const good = { slug: "a", headword: "A", box: 2, due: "2026-12-20", seen: "2026-12-12" };
    expect(readReview([good, { slug: "A!", headword: "x", box: 0, due: T, seen: T }, { ...good, box: 9 }, null])).toEqual([good]);
    expect(readReview("nope")).toEqual([]);
    expect(isReviewItem({ ...good, due: "tomorrow" })).toBe(false);
    const older = { ...good, box: 0, due: "2026-12-02", seen: "2026-12-01" };
    expect(mergeReview([older], [good])).toEqual([good]);
    expect(mergeReview([good], [older])).toEqual([good]);
  });
  it("says when in plain words", () => {
    expect([1, 3, 7, 16, 35, 90].map(inDays)).toEqual(["tomorrow", "in 3 days", "in 7 days", "in 2 weeks", "in 5 weeks", "in 3 months"]);
  });
});
