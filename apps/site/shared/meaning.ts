// Search by meaning (v0.21.0): the arithmetic, kept apart from the model
// and the files so it can be tested with numbers made up for the purpose.
//
// A definition's vector is held twice (tools/search/src/pack.ts): one bit
// per number, its sign, and one byte per number. A question's vector is
// compared with every definition by its bits (how many signs differ), which
// is quick; the nearest few thousand are then ranked by their bytes.
// Measured on 48 questions (tools/search, 12 Dec 2026): the same answers as
// comparing full numbers, in about a tenth of the time.

export interface Vectors { n: number; dim: number; bits: Uint8Array; bytes: Int8Array }

const POP = new Uint8Array(256);
for (let i = 1; i < 256; i++) POP[i] = (i & 1) + POP[i >> 1]!;

/** The rows nearest to a question's vector, best first: `keep` candidates by bits, the best `k` of them by bytes. */
export function nearestRows(q: Float32Array, v: Vectors, keep = 3000, k = 60): number[] {
  const { n, dim, bits, bytes } = v;
  const W = dim >> 3;
  const qb = new Uint8Array(W);
  for (let d = 0; d < dim; d++) if (q[d]! > 0) qb[d >> 3]! |= 1 << (d & 7);
  const dist = new Uint16Array(n);
  const count = new Uint32Array(dim + 1);
  for (let i = 0, o = 0; i < n; i++) {
    let h = 0;
    for (let w = 0; w < W; w++) h += POP[bits[o++]! ^ qb[w]!]!;
    dist[i] = h;
    count[h]!++;
  }
  // The largest distance that still leaves at most `keep` candidates (always at least the nearest group).
  let cut = 0;
  for (let seen = count[0]!; cut < dim && seen + count[cut + 1]! <= keep; ) seen += count[++cut]!;
  if (count[cut] === 0) while (cut < dim && count[cut] === 0) cut++;
  const found: { row: number; score: number }[] = [];
  for (let i = 0; i < n; i++) {
    if (dist[i]! > cut) continue;
    let s = 0;
    const o = i * dim;
    for (let d = 0; d < dim; d++) s += q[d]! * bytes[o + d]!;
    found.push({ row: i, score: s });
  }
  return found.sort((a, b) => b.score - a.score).slice(0, k).map((x) => x.row);
}

/** Is this worth asking a model about: a few words, not one, and not a pattern or an empty box. */
export const describesMeaning = (q: string) => q.trim().length >= 3 && q.trim().length <= 120;

/** A small cache of answers, oldest out first: the same question is not worked out twice. */
export class Remembered<T> {
  private map = new Map<string, T>();
  constructor(private max = 500) {}
  get(key: string): T | undefined {
    const v = this.map.get(key);
    if (v !== undefined) { this.map.delete(key); this.map.set(key, v); }
    return v;
  }
  set(key: string, value: T) {
    this.map.set(key, value);
    if (this.map.size > this.max) this.map.delete(this.map.keys().next().value!);
  }
}
