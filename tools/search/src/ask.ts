// node src/ask.ts [--model minilm|bge] "a soft whispering sound"
// The ten pages whose definitions are nearest in meaning to the question.
import { arg, embedder, load, nearest } from "./common.ts";

const model = arg("model", "minilm");
const question = process.argv.at(-1)!;
const index = load(model);
const t0 = Date.now();
const embed = await embedder(model);
const t1 = Date.now();
const { data } = await embed([question], true);
const t2 = Date.now();
const hits = nearest(data, 0, index, 10);
console.log(`${question}   (model ${t1 - t0} ms, question ${t2 - t1} ms, search ${Date.now() - t2} ms over ${index.rows.length} definitions)`);
for (const h of hits) console.log(`  ${h.score.toFixed(3)}  ${h.row.headword} ${h.row.pos ?? ""}  ${h.row.text.slice(0, 110)}`);
