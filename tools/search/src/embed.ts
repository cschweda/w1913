// node src/embed.ts [--model minilm|bge] [--limit N]
//
// One vector for each sense's definition in the pinned edition: the sense's
// text with its sub-senses, without block quotations (they are someone
// else's words, not the meaning) and without the phrases that run on after
// it. Writes cache/search/<model>/rows.jsonl and vectors.f32.
import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { arg, embedder, outDir, repo, type Row } from "./common.ts";

const model = arg("model", "minilm");
const limit = Number(arg("limit", "0")) || Infinity;
const MAX = 420; // characters of a definition that are embedded; the models read about 256 tokens

interface Span { sense: number; sub: number | null; start: number; authorEnd: number; kind: string }
interface Colloc { sense: number | null; sub: number | null; note: number | null; at: number }
interface Entry {
  id: string; pos: string | null;
  senses: { n: number | null; text: string; sub: { text: string }[] }[];
  quotes: Span[]; collocations: Colloc[];
}

/** A sense's or sub-sense's definition: up to its phrases, block quotations left out. */
function definition(e: Entry, i: number, sub: number | null, text: string): string {
  const cut = Math.min(text.length, ...e.collocations.filter((c) => c.sense === i && c.sub === sub && c.note === null).map((c) => c.at));
  let out = "";
  let at = 0;
  for (const q of e.quotes.filter((x) => x.sense === i && x.sub === sub && x.kind === "block" && x.authorEnd <= cut).sort((a, b) => a.start - b.start)) {
    out += text.slice(at, q.start);
    at = Math.min(cut, q.authorEnd + 1);
  }
  return (out + text.slice(at, cut)).replace(/\s+/g, " ").replace(/--/g, "—").trim();
}

const db = new DatabaseSync(path.join(repo, "cache/db/w1913.sqlite"), { readOnly: true });
const page = new Map((db.prepare("SELECT id, slug, headword FROM entries").all() as { id: string; slug: string; headword: string }[]).map((r) => [r.id, r]));
const edition = (db.prepare("SELECT value FROM meta WHERE key = 'edition'").get() as { value: string } | undefined)?.value ?? "0.8";

const rows: Row[] = [];
for await (const line of createInterface({ input: createReadStream(path.join(repo, `cache/editions/w1913-${edition}/w1913-${edition}.jsonl`)) })) {
  const e = JSON.parse(line) as Entry;
  const p = page.get(e.id);
  if (!p) continue;
  e.senses.forEach((s, i) => {
    const text = [definition(e, i, null, s.text), ...s.sub.map((x, j) => definition(e, i, j, x.text))].filter(Boolean).join(" ");
    // A bare pointer ("See Foo.", "Same as Foo.") says nothing about meaning.
    if (text.length < 12 || (text.length < 40 && /^(See|Same as|Alt\. of|imp\.|p\. p\.|pl\. of)\b/.test(text))) return;
    rows.push({ slug: p.slug, headword: p.headword, pos: e.pos, n: s.n, text: text.slice(0, MAX) });
  });
  if (rows.length >= limit) break;
}
console.log(`${rows.length} definitions from edition ${edition}; model ${model}`);

const embed = await embedder(model);
// Texts of like length together, so a batch is not padded out to its longest member.
const order = rows.map((_, i) => i).sort((a, b) => rows[a]!.text.length - rows[b]!.text.length);
const BATCH = 64;
let vectors: Float32Array | null = null;
let dim = 0;
const t0 = Date.now();
for (let b = 0; b < order.length; b += BATCH) {
  const ids = order.slice(b, b + BATCH);
  const out = await embed(ids.map((i) => rows[i]!.text));
  if (!vectors) { dim = out.dim; vectors = new Float32Array(rows.length * dim); }
  ids.forEach((i, k) => vectors!.set(out.data.subarray(k * dim, (k + 1) * dim), i * dim));
  if ((b / BATCH) % 50 === 0) {
    const done = b + ids.length;
    const rate = done / ((Date.now() - t0) / 1000);
    console.log(`${done}/${rows.length}  ${rate.toFixed(0)}/s  about ${Math.round((rows.length - done) / rate / 60)} min left`);
  }
}
const dir = outDir(model);
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, "rows.jsonl"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
writeFileSync(path.join(dir, "vectors.f32"), Buffer.from(vectors!.buffer));
console.log(`wrote ${rows.length} × ${dim} to ${dir} in ${Math.round((Date.now() - t0) / 1000)} s`);
