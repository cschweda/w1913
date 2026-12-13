import { describe, expect, it } from "vitest";
import { nearestRows, Remembered, type Vectors } from "./meaning";

/** Vectors made up for the test: each row a unit vector along one of 16 directions, some negated. */
function made(rows: number[][]): Vectors {
  const dim = 16;
  const bits = new Uint8Array(rows.length * (dim / 8));
  const bytes = new Int8Array(rows.length * dim);
  rows.forEach((r, i) => r.forEach((x, d) => { bytes[i * dim + d] = Math.round(x * 127); if (x > 0) bits[i * 2 + (d >> 3)]! |= 1 << (d & 7); }));
  return { n: rows.length, dim, bits, bytes };
}
const axis = (d: number, sign = 1, also: Record<number, number> = {}) => Array.from({ length: 16 }, (_, i) => (i === d ? sign : (also[i] ?? 0)));

describe("search by meaning: nearestRows", () => {
  const v = made([axis(0), axis(1), axis(2, 1, { 3: 0.9 }), axis(2, 1, { 3: 0.2 }), axis(5, -1)]);
  it("puts the row most like the question first", () => {
    expect(nearestRows(Float32Array.from(axis(1)), v)[0]).toBe(1);
    expect(nearestRows(Float32Array.from(axis(0)), v)[0]).toBe(0);
  });
  it("ranks rows with the same signs by their bytes", () => {
    // Rows 2 and 3 have the same bits (directions 2 and 3 positive); the question leans to direction 3.
    const q = Float32Array.from(axis(3, 1, { 2: 0.5 }));
    expect(nearestRows(q, v).slice(0, 2)).toEqual([2, 3]);
  });
  it("returns at most k rows, and still answers when keep is smaller than the nearest group", () => {
    expect(nearestRows(Float32Array.from(axis(0)), v, 3000, 2)).toHaveLength(2);
    expect(nearestRows(Float32Array.from(axis(0)), v, 0, 5)[0]).toBe(0);
  });
});

describe("search by meaning: Remembered", () => {
  it("forgets the answer least recently asked for", () => {
    const r = new Remembered<number>(2);
    r.set("a", 1); r.set("b", 2);
    expect(r.get("a")).toBe(1);
    r.set("c", 3);
    expect(r.get("b")).toBeUndefined();
    expect(r.get("a")).toBe(1);
    expect(r.get("c")).toBe(3);
  });
});
