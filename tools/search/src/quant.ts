// node src/quant.ts
//
// What the site would really hold: each vector as bytes rather than 32-bit
// floats, and a first pass over one bit per number (the sign) that picks
// the candidates the bytes then rank. This scores questions.json for each
// model in each form, and times the search, to show what is lost.
import { readFileSync } from "node:fs";
import path from "node:path";
import { embedder, load, MODELS, repo, type Row } from "./common.ts";

const questions = JSON.parse(readFileSync(path.join(repo, "tools/search/questions.json"), "utf8")) as { q: string; words: string[] }[];
const K = 10;

const POP = new Uint8Array(256);
for (let i = 0; i < 256; i++) POP[i] = (i & 1) + POP[i >> 1]!;

function top(rows: Row[], n: number, score: (i: number) => number, among?: Int32Array) {
  const best = new Map<string, number>();
  const each = (i: number) => { const s = score(i); const slug = rows[i]!.slug; if (s > (best.get(slug) ?? -Infinity)) best.set(slug, s); };
  if (among) for (const i of among) each(i); else for (let i = 0; i < n; i++) each(i);
  return [...best.entries()].sort((a, b) => b[1] - a[1]).slice(0, K).map((x) => x[0]);
}

for (const model of Object.keys(MODELS)) {
  const { rows, vectors, dim } = load(model);
  const n = rows.length;
  let max = 0;
  for (let i = 0; i < vectors.length; i++) max = Math.max(max, Math.abs(vectors[i]!));
  const bytes = new Int8Array(vectors.length);
  for (let i = 0; i < vectors.length; i++) bytes[i] = Math.round((vectors[i]! / max) * 127);
  const W = dim / 8;
  const bits = new Uint8Array(n * W);
  for (let i = 0; i < n; i++) for (let d = 0; d < dim; d++) if (vectors[i * dim + d]! > 0) bits[i * W + (d >> 3)]! |= 1 << (d & 7);

  const embed = await embedder(model);
  const { data } = await embed(questions.map((x) => x.q), true);
  const forms: Record<string, (q: Float32Array) => string[]> = {
    "floats": (q) => top(rows, n, (i) => { let s = 0; const o = i * dim; for (let d = 0; d < dim; d++) s += q[d]! * vectors[o + d]!; return s; }),
    "bytes": (q) => top(rows, n, (i) => { let s = 0; const o = i * dim; for (let d = 0; d < dim; d++) s += q[d]! * bytes[o + d]!; return s; }),
  };
  for (const keep of [1000, 3000]) {
    forms[`bits, then bytes for ${keep}`] = (q) => {
      const qb = new Uint8Array(W);
      for (let d = 0; d < dim; d++) if (q[d]! > 0) qb[d >> 3]! |= 1 << (d & 7);
      const dist = new Uint16Array(n);
      for (let i = 0; i < n; i++) { let h = 0; const o = i * W; for (let w = 0; w < W; w++) h += POP[bits[o + w]! ^ qb[w]!]!; dist[i] = h; }
      // The `keep` nearest by bits: count how many sit at each distance, and take up to the cut.
      const count = new Uint32Array(dim + 1);
      for (let i = 0; i < n; i++) count[dist[i]!]!++;
      let cut = 0;
      for (let seen = 0; cut <= dim && seen + count[cut]! <= keep; cut++) seen += count[cut]!;
      const among: number[] = [];
      for (let i = 0; i < n; i++) if (dist[i]! <= cut) among.push(i);
      return top(rows, n, (i) => { let s = 0; const o = i * dim; for (let d = 0; d < dim; d++) s += q[d]! * bytes[o + d]!; return s; }, Int32Array.from(among));
    };
  }
  console.log(`${model}: an accepted word first, in the first 3, in the first ${K}; time for a question's search`);
  for (const [name, find] of Object.entries(forms)) {
    const t0 = performance.now();
    const ranks = questions.map((x, i) => { const r = find(data.subarray(i * dim, (i + 1) * dim)).findIndex((s) => x.words.includes(s)); return r < 0 ? 99 : r + 1; });
    const ms = (performance.now() - t0) / questions.length;
    const at = (k: number) => ranks.filter((r) => r <= k).length;
    console.log(`  ${name.padEnd(26)} ${String(at(1)).padStart(2)}  ${String(at(3)).padStart(2)}  ${String(at(K)).padStart(2)}   ${ms.toFixed(0)} ms`);
  }
}
