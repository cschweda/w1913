# tools/search: search by meaning

This began as a trial, kept apart from the site, and since v0.21.0 it also
makes what the site's search by meaning reads (see "For the site" below).
The trial answers one question: if a reader
types what they mean ("a soft whispering sound") rather than a word of the
definition, does a small language model find the word better than the
site's search of the definitions' words does? Nothing here runs in a deploy.

## What it does

- `pnpm embed [--model minilm|bge]` reads the pinned edition and the local
  database and makes one vector for each sense's definition (block
  quotations and run-on phrases left out; bare pointers such as "See Foo."
  skipped). Output: `cache/search/<model>/rows.jsonl` and `vectors.f32`.
- `pnpm ask "a soft whispering sound"` prints the ten nearest pages.
- `pnpm score --site http://127.0.0.1:3000 --html out.html` runs
  `questions.json` through each way of searching and counts how often an
  accepted word comes first, in the first three, in the first ten. `--site`
  is a locally running copy of the site, asked for its present results.

`questions.json` was written before any results were seen, and the accepted
words were not changed afterwards. It is small (48 questions): enough to
see a large difference, not a small one.

## Setting up

    cd tools/search
    pnpm install        # its own install, like tools/audio
    pnpm embed          # needs cache/editions and cache/db (pnpm db:import)

The models come from Hugging Face on first use and are kept in
`node_modules/@huggingface/transformers/.cache`.

## What the trial found (12 Dec 2026, edition 0.8)

150,554 definitions. Of the 48 questions, an accepted word was:

| Way of searching | first | in the first 3 | in the first 10 |
| --- | --- | --- | --- |
| words of the definition (the site today) | 14 | 18 | 21 |
| meaning, `minilm` (all-MiniLM-L6-v2, 23 MB) | 18 | 26 | 36 |
| meaning, `bge` (bge-small-en-v1.5, 33 MB) | 18 | 32 | 38 |
| both merged, `minilm` | 16 | 28 | 36 |
| both merged, `bge` | 18 | 28 | 39 |

So search by meaning finds an accepted word in the first ten for about
three questions in four, the present search for fewer than half. Between
the two models the difference (36 and 38) is too small for 48 questions to
settle. Merging the two ways gained almost nothing.

Costs measured on a Mac mini: embedding everything takes 3 to 4 minutes;
the vectors are 221 MB as 32-bit floats (they would be about 55 MB as
bytes); a question takes about 10 ms to embed and 150 ms to compare with
every definition, once the model is loaded.

Not yet known: how it behaves on the server (a small droplet shared with
another site), and whether byte-sized vectors lose accuracy.

## For the site

    pnpm embed --model bge     # the vectors, 3 to 4 minutes
    pnpm quant                 # optional: what the compact form loses (12 Dec 2026: nothing)
    pnpm pack-site             # cache/search/pack/<edition>/: bits, bytes, rows, the model, meta.json
    cd ../.. && pnpm search:publish

Do this whenever the pinned edition changes, before the release that pins
it. The site (`apps/site/server/utils/meaning.ts`) reads the pack for its
own edition and nothing else; without one, search by meaning says it is
unavailable. On the server a question takes 15 to 25 ms to embed (measured
on the droplet, 13 Dec 2026) and about 10 ms to compare.
