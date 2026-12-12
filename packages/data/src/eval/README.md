# Evaluation (development only)

This folder reads the tagged v0.50 files (Project Gutenberg #660–670). It is
an answer key for measuring the parser and supplies **no data** to the
edition (DESIGN.md §2). Rules:

- Nothing in `src/` outside this folder may import from it. A test enforces this.
- Its outputs go to `cache/eval/`, which is gitignored: similarity numbers,
  the answer key, the proofreading queue, and the legend summary.
- No text from the tagged files is committed anywhere, including tests.

## Commands

| Command (`pnpm --filter @w1913/data run …`) | What it measures or lists | Output in `cache/eval/` |
|---|---|---|
| `eval` | How closely each plain entry matches its tagged entry | `alignment.json` |
| `eval:quotes 0.7` | Precision and recall of quotations, authors and authorities | `eval.json`, `quotes-errors.json` |
| `eval:colloc 0.7` | Precision and recall of collocations | `colloc.json`, `colloc-errors.json` |
| `eval:proof` | The proofreading queue: likely typos in the canonical text, for a person to check against a page scan (`../corrections/README.md`) | `proof-queue.md`, `proof-queue.json` |
