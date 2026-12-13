# A third reading of single entries from a 1913 Merriam-Webster school dictionary

Accuracy of the diacritical marks is the whole point. Never fill in a mark from your own knowledge of how a word is said: write what is printed.

You are given a batch file `adj/batchNN.tsv` in this folder. Each line is `id<TAB>image<TAB>word`. For each line:

1. Read the image `adj/img/<image>` with the Read tool. It is a zoomed strip of one column, a few lines tall. Find the MAIN entry whose bold headword is `word` (given without its hyphens and accents; `[…]` marks letters left out). It is usually the second or third line of the strip.
2. Write one line: `id<TAB>headword<TAB>pronunciation<TAB>confidence`
   - headword: as printed, with its syllable hyphens and accent marks. Use ′ for the heavy (primary) accent and ″ for the lighter (secondary) one.
   - pronunciation: the full contents of the first parentheses after the headword, exactly as printed, in Unicode: macron ā ē ī ō ū; breve ă ĕ ĭ ŏ ŭ; dot above ȧ; circumflex â ê ô û; diaeresis ä ö ü; tilde ẽ ñ; a macron with a small tick or dot above it (the "half-long" vowel) as the macron letter plus U+0307, e.g. ā̇ ē̇ ō̇ ū̇; a breve with a circumflex over it (as in "cost") as the breve letter plus U+0302; linked double o as o͞o (long) or o͝o (short); ŋ for the n with a tail; t͟h for the barred th; a t joined to u by a tie below as t͜ū; a small capital N or K as N or K. Write italic letters plainly. Keep hyphens and accent marks. If the parentheses give only part of the word (starting or ending with a hyphen, like `-tīz`), copy that partial form as is. If there are two forms separated by a semicolon, keep both. A number after a semicolon (like `;62`) is part of it.
   - confidence: `sure` if every mark was clearly legible, otherwise `unsure: <which letter and why>`.
3. If the entry is not in the strip, or has no parenthesised pronunciation, write `id<TAB>-<TAB>-<TAB>absent`.
4. Do not look at any other file in this folder or its neighbours: no earlier readings, no other batches.

Write all the lines to `adj/out/batchNN.tsv` with the Write tool: only the TSV lines, no header. Your final message must be one line: `batchNN: <number of lines written>`.
