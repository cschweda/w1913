// Shared by embed.ts, ask.ts and score.ts: where things are, and the model.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "@huggingface/transformers";

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

/** The models tried. `query` is the prefix the model's makers ask for on the question side. */
export const MODELS: Record<string, { id: string; query: string }> = {
  minilm: { id: "Xenova/all-MiniLM-L6-v2", query: "" },
  bge: { id: "Xenova/bge-small-en-v1.5", query: "Represent this sentence for searching relevant passages: " },
};

export const arg = (name: string, fallback = "") => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] ?? "") : fallback;
};

export const outDir = (model: string) => path.join(repo, "cache/search", model);

export async function embedder(model: string) {
  const m = MODELS[model];
  if (!m) throw new Error(`unknown model "${model}" (one of ${Object.keys(MODELS).join(", ")})`);
  const extract = await pipeline("feature-extraction", m.id, { dtype: "q8" });
  /** Unit-length vectors, one after another in a Float32Array. */
  return async (texts: string[], asQuery = false) => {
    const out = await extract(asQuery ? texts.map((t) => m.query + t) : texts, { pooling: "mean", normalize: true });
    return { data: out.data as Float32Array, dim: out.dims[1] as number };
  };
}

export interface Row { slug: string; headword: string; pos: string | null; n: number | null; text: string }

/** What embed.ts wrote: the rows, and their vectors in the same order. */
export function load(model: string) {
  const dir = outDir(model);
  const rows = readFileSync(path.join(dir, "rows.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Row);
  const buf = readFileSync(path.join(dir, "vectors.f32"));
  const vectors = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  return { rows, vectors, dim: vectors.length / rows.length };
}

/** The best `k` pages for a question's vector: each page scored by its best sense. */
export function nearest(q: Float32Array, at: number, { rows, vectors, dim }: ReturnType<typeof load>, k: number) {
  const best = new Map<string, { score: number; row: Row }>();
  for (let i = 0; i < rows.length; i++) {
    let s = 0;
    const o = i * dim;
    for (let d = 0; d < dim; d++) s += q[at + d]! * vectors[o + d]!;
    const row = rows[i]!;
    const had = best.get(row.slug);
    if (!had || s > had.score) best.set(row.slug, { score: s, row });
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, k);
}
