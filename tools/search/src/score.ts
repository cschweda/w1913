// node src/score.ts [--site http://127.0.0.1:3915] [--html out.html]
//
// questions.json holds plain-language questions and, for each, words a
// reader would accept as the answer (written before any results were
// seen). For each way of searching: in how many questions is an accepted
// word the first result, in the first three, in the first ten?
//
// Ways: the site's present search by the words of the definition (asked of
// a running local site, --site), search by meaning with each model, and
// the two merged (each result scored 1/(60 + rank) in each list).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { arg, embedder, load, MODELS, nearest, repo } from "./common.ts";

const questions = JSON.parse(readFileSync(path.join(repo, "tools/search/questions.json"), "utf8")) as { q: string; words: string[] }[];
const site = arg("site");
const K = 10;

type Hit = { slug: string; headword: string; text: string };
const lists: Record<string, Hit[][]> = {};

if (site) {
  const out: Hit[][] = [];
  for (const { q } of questions) {
    const r = (await (await fetch(`${site}/_w/search?q=${encodeURIComponent(q)}`)).json()) as { hits: { slug: string; headword: string; snippet: string }[] };
    out.push(r.hits.slice(0, K).map((h) => ({ slug: h.slug, headword: h.headword, text: h.snippet.replace(/<[^>]+>/g, "") })));
  }
  lists["words (the site today)"] = out;
}
for (const model of Object.keys(MODELS)) {
  let index;
  try { index = load(model); } catch { continue; }
  const embed = await embedder(model);
  const { data, dim } = await embed(questions.map((x) => x.q), true);
  lists[`meaning (${model})`] = questions.map((_, i) => nearest(data, i * dim, index, 30).map((h) => ({ slug: h.row.slug, headword: h.row.headword, text: h.row.text })));
}
// Merged: reciprocal rank fusion of the word search with each meaning search.
const words = lists["words (the site today)"];
if (words) {
  for (const name of Object.keys(lists).filter((n) => n.startsWith("meaning"))) {
    lists[`both (${name.slice(9, -1)})`] = questions.map((_, i) => {
      const score = new Map<string, { s: number; h: Hit }>();
      for (const list of [words[i]!, lists[name]![i]!]) list.forEach((h, r) => { const had = score.get(h.slug); score.set(h.slug, { s: (had?.s ?? 0) + 1 / (60 + r), h: had?.h ?? h }); });
      return [...score.values()].sort((a, b) => b.s - a.s).map((x) => x.h);
    });
  }
}

const rankOf = (hits: Hit[], accepted: string[]) => { const i = hits.slice(0, K).findIndex((h) => accepted.includes(h.slug)); return i < 0 ? null : i + 1; };
console.log(`${questions.length} questions; an accepted word at rank 1, in the first 3, in the first ${K}:`);
for (const [name, out] of Object.entries(lists)) {
  const ranks = out.map((hits, i) => rankOf(hits, questions[i]!.words));
  const at = (k: number) => ranks.filter((r) => r !== null && r <= k).length;
  console.log(`  ${name.padEnd(26)} ${String(at(1)).padStart(2)}  ${String(at(3)).padStart(2)}  ${String(at(K)).padStart(2)}`);
}

const html = arg("html");
if (html) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const names = Object.keys(lists);
  let body = `<h1>Search by meaning: a trial</h1><p>${questions.length} questions. In each column the first five results; a word accepted as an answer is marked.</p>`;
  questions.forEach(({ q, words: ok }, i) => {
    body += `<h2>${esc(q)}</h2><table><tr>${names.map((n) => `<th>${esc(n)}</th>`).join("")}</tr><tr>`;
    for (const n of names) body += `<td><ol>${lists[n]![i]!.slice(0, 5).map((h) => `<li${ok.includes(h.slug) ? ' class="ok"' : ""}><b>${esc(h.headword)}</b> <span>${esc(h.text.slice(0, 90))}</span></li>`).join("")}</ol></td>`;
    body += "</tr></table>";
  });
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><title>Search by meaning: a trial</title><style>body{font:15px/1.45 system-ui;margin:2rem;max-width:1500px}table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{vertical-align:top;text-align:left;padding:.3rem .8rem .3rem 0;border-top:1px solid #ccc}ol{margin:0;padding-left:1.3rem}li span{color:#555;font-size:13px}li.ok b{background:#bfe8c4}h2{font-size:17px;margin:1.6rem 0 .3rem}</style>${body}`);
  console.log(`wrote ${html}`);
}
