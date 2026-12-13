# Transcribing pronunciations from a 1913 Merriam-Webster school dictionary

Accuracy of the diacritical marks is the whole point. This is a measurement of how well they can be read, so never guess silently and never fill in a mark from your own knowledge of how a word is said.

You are given page numbers (e.g. 141) and a reader letter (A or B). For each page:

1. Read its 10 strip images with the Read tool, in this order: `strips/p<N>_c1_s1.jpg` … `_c1_s5.jpg` (left column, top to bottom), then `strips/p<N>_c2_s1.jpg` … `_c2_s5.jpg` (right column). All paths are inside this folder. Adjacent strips overlap by about 80 pixels, so an entry at a strip edge may appear twice: report it once. Each strip also shows a sliver of the other column at one side: ignore text cut off by the image edge.
2. For every MAIN entry (a bold headword set flush left at the start of an entry paragraph) that is followed by a pronunciation in parentheses, write one line:
   `headword<TAB>pronunciation<TAB>confidence`
   - headword: as printed, with its syllable hyphens and accent marks. Use ′ for the heavy (primary) accent and ″ for the lighter (secondary) one. Example: `ap′os-teme`
   - pronunciation: the full contents of the first parentheses after the headword, exactly as printed, in Unicode: macron ā ē ī ō ū; breve ă ĕ ĭ ŏ ŭ; dot above ȧ; circumflex â ê ô û; diaeresis ä ö ü; tilde ẽ ñ; a macron with a small tick or dot above it (the "half-long" vowel) as the macron letter plus U+0307, e.g. ā̇ ē̇ ō̇ ū̇; linked double o as o͞o (long) or o͝o (short); ŋ for the n with a tail; t͟h for the barred th; a t joined to u by a tie below as t͜ū. Write italic letters plainly. Keep hyphens and accent marks. If the parentheses give only part of the word (starting or ending with a hyphen, like `-tīz`), copy that partial form as is. If there are two forms separated by a semicolon, keep both.
   - confidence: `sure` if every mark was clearly legible, otherwise `unsure: <which letter and why>`.
3. Skip run-on derivatives inside an entry (bold words after a dash in the middle of a paragraph) and skip entries with no parenthesised pronunciation.
4. Do not normalise, modernise or correct anything. If a mark is illegible, write the bare letter and say so in the confidence column.
5. If a strip is too small to read a mark, you may crop the full page image `pages/p<N>.jpg` yourself into the scratch folder `tmp/` (create files only there) and read that.

Write the lines for each page, in page order, to `out/p<N><reader>.tsv` (for example `out/p141A.tsv`) with the Write tool: only the TSV lines, no header. If a page is not a dictionary page, write a single line `NOT A DICTIONARY PAGE`.

Your final message must be one line per page: `p<N><reader>: <number of lines written>`. Nothing else.
