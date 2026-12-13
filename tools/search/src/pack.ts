// node src/pack.ts [--model bge]
//
// What the site reads (apps/site/server/utils/meaning.ts), made from what
// embed.ts wrote: cache/search/pack/<edition>/ with
//   bits.bin    one bit per number (its sign): the first pass
//   bytes.bin   one byte per number: ranks the candidates of the first pass
//   rows.jsonl  for each vector its page, headword and the definition's opening
//   model/      the model's own files, so the server never fetches them
//   meta.json   edition, model, sizes, and a SHA-256 of each file
// src/quant.ts measures what this compact form loses (12 Dec 2026: nothing).
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { arg, load, MODELS, repo } from "./common.ts";

const model = arg("model", "bge");
const { rows, vectors, dim } = load(model);
const n = rows.length;
const db = new DatabaseSync(path.join(repo, "cache/db/w1913.sqlite"), { readOnly: true });
const edition = (db.prepare("SELECT value FROM meta WHERE key = 'edition'").get() as { value: string }).value;

let max = 0;
for (let i = 0; i < vectors.length; i++) max = Math.max(max, Math.abs(vectors[i]!));
const bytes = new Int8Array(vectors.length);
for (let i = 0; i < vectors.length; i++) bytes[i] = Math.round((vectors[i]! / max) * 127);
const W = dim / 8;
const bits = new Uint8Array(n * W);
for (let i = 0; i < n; i++) for (let d = 0; d < dim; d++) if (vectors[i * dim + d]! > 0) bits[i * W + (d >> 3)]! |= 1 << (d & 7);

const dir = path.join(repo, "cache/search/pack", edition);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const SHOWN = 220; // characters of a definition shown under a result
const files: Record<string, Buffer> = {
  "bits.bin": Buffer.from(bits.buffer),
  "bytes.bin": Buffer.from(bytes.buffer),
  "rows.jsonl": Buffer.from(rows.map((r) => JSON.stringify({ s: r.slug, h: r.headword, p: r.pos, n: r.n, t: r.text.length > SHOWN ? r.text.slice(0, SHOWN).replace(/\s+\S*$/, "") + "…" : r.text })).join("\n") + "\n"),
};
for (const [name, buf] of Object.entries(files)) writeFileSync(path.join(dir, name), buf);
// The model as the library laid it out when it fetched it.
const id = MODELS[model]!.id;
const from = path.join(repo, "tools/search/node_modules/@huggingface/transformers/.cache", id);
for (const f of ["config.json", "tokenizer.json", "tokenizer_config.json", "onnx/model_quantized.onnx"]) {
  mkdirSync(path.dirname(path.join(dir, "model", id, f)), { recursive: true });
  cpSync(path.join(from, f), path.join(dir, "model", id, f));
  files[`model/${id}/${f}`] = readFileSync(path.join(from, f));
}
const sha256 = Object.fromEntries(Object.entries(files).map(([name, buf]) => [name, createHash("sha256").update(buf).digest("hex")]));
writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ format: "w1913-meaning", formatVersion: 1, edition, model: id, query: MODELS[model]!.query, dim, n, sha256 }, null, 2) + "\n");
console.log(`packed ${n} definitions of edition ${edition} (${id}) into ${dir}`);
