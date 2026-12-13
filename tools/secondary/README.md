# tools/secondary: sounds from a 1913 school dictionary

The Gutenberg text of the 1913 Unabridged lost its vowel marks (DESIGN.md §2), so it cannot
say how a word sounds. *Webster's Secondary-School Dictionary* (G. & C. Merriam Co., 1913;
public domain) is an abridgment by the same publisher, printed with every mark. This folder
turns its respellings into sounds for W1913 headwords.

Source: the Internet Archive's scan, `websterssecondar0000unse_h0c0`. The dictionary proper
is leaves 26 to 815 of the scan (790 pages, about 32,500 entries with a pronunciation).

## What is here

| File | What it is |
| --- | --- |
| `readings.tsv` | The settled reading of every entry: leaf, headword, pronunciation as printed, and how it was settled |
| `respell.ts` | Reads Webster's respelling and converts it to CMU's phones (tested in `respell.test.ts`) |
| `build.ts` | Settles, completes, converts, matches; writes `apps/site/data/ssd-w1913.txt` |
| `reading/` | The instructions the readers were given, and the scripts that cut the page images |

Run `node tools/secondary/build.ts --write` (needs the site's database, `pnpm --filter site
db:import`). `--tune` prints which CMU vowel each Webster vowel lines up with; `--gaps` lists
what could not be converted or completed; `--why <word>` traces one word.

## Method

1. **Read.** Each page image was cut into overlapping strips of one column and read by an AI
   model (Claude Sonnet), twice, by two readers that could not see each other's work
   (`reading/INSTRUCTIONS.md`). The rule for both: write the marks that are printed, never the
   marks the word ought to have.
2. **Settle.** Identical readings are accepted: 30,186 of 32,480. Readings that differ only in
   the weight of an accent (1,534) take the one with a single heavy accent. The other 745 were
   read a third time (Claude Opus) from an enlarged crop of the entry, without sight of the
   first two (`reading/ADJUDICATE.md`); the third reading settles an entry when it matches one
   of the first two (503). The 257 with no two readings alike are marked `unsettled` and used
   for nothing.
3. **Complete.** The book often prints only the part of a respelling that differs from the
   entry above ("al″i-men′ta-ry (-mĕn′tȧ-rĭ)"). The missing syllables are borrowed from the
   nearest earlier entry whose headword spells those syllables the same way, with the accents
   of the entry's own headword. 8,792 completed; 460 could not be and are left out (most are
   prefixes and suffixes, which have no whole form).
4. **Convert.** `respell.ts` holds the table from Webster's key to CMU's phones. Each vowel has
   a value under an accent and one without, and a few rules cover what a neighbouring sound
   does in American speech (a vowel before r; weak vowel plus r as "-er"; the y of long u
   dropped after t, d, n, l, s). The table was set from counts over the words both sources
   have, not from intuition.
5. **Match.** A W1913 headword takes the sounds only where they agree with the stress the
   Unabridged prints for it (`agreeing()` in `apps/site/shared/sounds.ts`, the rule CMU is
   held to), and only where CMU itself gives nothing.

## Measured (13 Dec 2026)

- 27,700 W1913 headwords get sounds from the book; 10,567 of them are ones CMU does not
  settle, and those are what the site uses (12,509 entries).
- Against the 18,422 words CMU also has: same consonants and stressed vowel 84.2%; same
  sounds throughout 74.0%. Most of the difference is CMU's choice of unstressed vowel.
- 418 words were refused because their stress disagrees with the Unabridged; 101 respellings
  have a letter with no legible mark and were not converted.

## Limits

- The sounds are said in modern American phones. The book's distinctions that American
  speech has lost (the "ask" vowel, the y in "tube") are not kept.
- A model's reading of 32,000 small-type entries has slips that two agreeing readings do not
  catch when both make the same mistake. A wrong word is fixed in `readings.tsv`, after
  checking the page scan.
- Foreign respellings (the nasal N, the German K) are approximated.
