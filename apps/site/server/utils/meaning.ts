// Search by meaning (v0.21.0, DESIGN.md §4): a small language model turns
// the reader's description into a vector, and the definitions whose vectors
// lie nearest are the answer (shared/meaning.ts).
//
// The vectors and the model are made on a developer's machine
// (tools/search) and put in cache/search/pack/<edition>/, which every
// release on the server shares. Nothing is fetched from anywhere when the
// site runs. If the pack is missing, is for another edition, or the model's
// runtime will not load on this machine, the search says it is unavailable
// and the rest of the site is untouched.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import config from "../../../../w1913.config.ts";
import { nearestRows, Remembered, type Vectors } from "../../shared/meaning";

export interface MeaningHit { slug: string; headword: string; pos: string | null; text: string }
interface Loaded { vectors: Vectors; rows: Buffer; offsets: Uint32Array; embed: (text: string) => Promise<Float32Array> }

let loading: Promise<Loaded | null> | null = null;

async function load(): Promise<Loaded | null> {
  const dir = resolve(useRuntimeConfig().searchDir as string, config.edition.version);
  if (!existsSync(resolve(dir, "meta.json"))) return null;
  const meta = JSON.parse(readFileSync(resolve(dir, "meta.json"), "utf8")) as { formatVersion: number; edition: string; model: string; query: string; dim: number; n: number };
  if (meta.formatVersion !== 1 || meta.edition !== config.edition.version) return null;
  const bits = readFileSync(resolve(dir, "bits.bin"));
  const bytes = readFileSync(resolve(dir, "bytes.bin"));
  const rows = readFileSync(resolve(dir, "rows.jsonl"));
  if (bits.length !== (meta.n * meta.dim) / 8 || bytes.length !== meta.n * meta.dim) return null;
  // Where each row's line starts, so a result's line can be read without parsing the rest.
  const offsets = new Uint32Array(meta.n + 1);
  for (let i = 0, row = 1; i < rows.length && row <= meta.n; i++) if (rows[i] === 10) offsets[row++] = i + 1;

  const { env, pipeline } = await import("@huggingface/transformers");
  env.allowRemoteModels = false;
  env.localModelPath = resolve(dir, "model");
  // One thread: the server has two cores, and pages should keep the other.
  const extract = await pipeline("feature-extraction", meta.model, { dtype: "q8", session_options: { intraOpNumThreads: 1, interOpNumThreads: 1 } });
  return {
    vectors: { n: meta.n, dim: meta.dim, bits: new Uint8Array(bits.buffer, bits.byteOffset, bits.length), bytes: new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length) },
    rows,
    offsets,
    embed: async (text) => (await extract(meta.query + text, { pooling: "mean", normalize: true })).data as Float32Array,
  };
}

const remembered = new Remembered<MeaningHit[]>(500);
let waiting = 0;
let last: Promise<unknown> = Promise.resolve();
const MAX_WAITING = 8;

/**
 * The pages whose definitions are nearest in meaning to `q`, best first
 * (each page once, by its best sense). null: not available on this server.
 * "busy": too many questions are already waiting; ask again shortly.
 */
export async function searchMeaning(q: string, limit: number): Promise<MeaningHit[] | null | "busy"> {
  const key = q.trim().toLowerCase().replace(/\s+/g, " ");
  const had = remembered.get(key);
  if (had) return had.slice(0, limit);
  loading ??= load().catch((e) => { console.error("search by meaning is off:", (e as Error).message); return null; });
  const m = await loading;
  if (!m) return null;
  if (waiting >= MAX_WAITING) return "busy";
  waiting++;
  // One question at a time through the model.
  const mine = last.then(() => m.embed(key));
  last = mine.catch(() => {});
  let vector: Float32Array;
  try { vector = await mine; } finally { waiting--; }
  const hits: MeaningHit[] = [];
  const seen = new Set<string>();
  for (const row of nearestRows(vector, m.vectors, 3000, limit * 4)) {
    const r = JSON.parse(m.rows.subarray(m.offsets[row]!, m.offsets[row + 1]! - 1).toString("utf8")) as { s: string; h: string; p: string | null; t: string };
    if (seen.has(r.s)) continue;
    seen.add(r.s);
    hits.push({ slug: r.s, headword: r.h, pos: r.p, text: r.t });
    if (hits.length >= limit) break;
  }
  remembered.set(key, hits);
  return hits;
}
