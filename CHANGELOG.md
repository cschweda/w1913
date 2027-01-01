# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## How versions work

- **W1913** (site and code) has one version, in the root `package.json`, following
  [Semantic Versioning](https://semver.org/). Every deploy-worthy merge to `main` gets a new
  version and a section below; each version is tagged in git (`v0.2.0`). The site reports its
  version and commit at `/healthz` and in its footer, and `rebuild.sh` checks both on every deploy.
  A test fails if `package.json` names a version this file has no section for.
- **Edition data** (`w1913-<version>.jsonl`, DESIGN.md §3a) has its own releases (0.0, 0.1, … 1.0),
  one per layer. They are noted here as **Data** under the W1913 version that first ships them.

Design history (Drafts 2–5.5) is kept in DESIGN.md §9.

## [Unreleased]

## [0.23.2] - 2026-12-31

### Fixed

- **A deploy setting changed in `w1913.config.ts` applies to the deploy that brings it.**
  `rebuild.sh` runs itself again after pulling a changed configuration, but the second run
  took the first run's values for overrides, so v0.23.1 went live with the old 450 MB memory
  limit. The limit is now 900 MB in fact as well as in the file.

## [0.23.1] - 2026-12-31

### Security

- **Patched versions of five packages used by the build, the linter and the tools**: tar
  8.2.1, minimatch 11.0.23, glob 15.0.12, @isaacs/nonrecursive-glob-match 1.1.11 and
  node-forge 1.4.5. `pnpm audit` goes from 45 findings to 17. The 6 high ones left are all
  in node-forge, which only the build and the dev server load; the version that fixes them
  is installed once it has been public for a week (3 January 2027).

### Fixed

- **The site no longer restarts itself several times a day.** The process manager restarted it
  whenever it used more than 450 MB, a limit set before search by meaning, which keeps its
  model in memory; each restart meant a few seconds of errors. The limit is now 900 MB.
- The accessibility check and the smoke test cover an author page again (its address had
  changed), and the accessibility check covers the "not in this dictionary" page.

## [0.23.0] - 2026-12-31

### Added

- **A Preferences page** (`/about/preferences`, linked from the foot of every page): the
  voice Say it uses, and the light or dark theme. Choosing a voice says a sample word in it.

### Changed

- **One Say it button.** The three voice buttons beside it, and at the top of the Read page,
  are gone; the voice is chosen on the Preferences page. A choice made earlier is kept. On a
  page whose entries are said differently ("record" the noun and the verb), Say it plays the
  first, and an entry with another pronunciation keeps its own "Hear it" button.

### Fixed

- **The recordings v0.22.0 needs are on the server.** That version went live on 13 December
  before they were published, so until 31 December its words fell back to the device's voice.

## [0.22.0] - 2026-12-13

Three headwords in four can now be heard.

### Added

- **Sounds for words the CMU dictionary does not list.** For 50,875 headwords (rarer, older
  and learned words) the "sounds like" and the recording are now **a guess from the
  spelling**, worked out by eSpeak NG's rules for American English and kept only where the
  guess puts the stress where the 1913 prints it. Each says "a guess from the spelling"
  beside it. Scored on words CMU does have: the same sounds exactly for 62%, the main stress
  on the same syllable for 95%. 14,493 words where the guess and the 1913 disagree get
  nothing. With these, 75,537 of the 98,365 headwords have a "sounds like" and a recording
  (it was 24,300).
- **Sounds from a second 1913 book.** *Webster's Secondary-School Dictionary* (G. & C.
  Merriam Co., 1913; public domain) prints every vowel mark the Gutenberg text of the
  Unabridged lost. Its pronunciations were read from the Internet Archive's scan (each page
  twice, independently; 745 disagreements a third time; 257 entries with no two readings
  alike left out) and turned into sounds the voices can say. 12,509 entries (10,567
  headwords) now take their "sounds like" and recording from it, each marked "from a 1913
  school dictionary": 9,561 that were a guess from the spelling, and 2,948 that had nothing.
  It is used only where the CMU dictionary gives nothing, and only where it agrees with the
  stress the Unabridged prints. Against the 18,422 words CMU also has, the conversion gives
  the same consonants and stressed vowel for 84% and the same sounds throughout for 74%.
  77,826 of the 98,365 headwords can now be heard. The About page credits the book and
  describes the method; DESIGN.md §2 records it as a second outside source.
- `tools/secondary` holds the settled readings (`readings.tsv`), the readers' instructions
  and `build.ts`, which makes `apps/site/data/ssd-w1913.txt`. Plays of these words are
  counted with `source: 1913`.
- `tools/audio/src/g2p.ts` makes `apps/site/data/g2p-w1913.txt` (the worked-out sounds, in
  the CMU dictionary's format); `--check` scores the method.
- **Visits are counted with Plausible.** Its script is loaded from `plausible.io` on
  production builds, and the content security policy now allows that one host for scripts
  and connections. It uses no cookies. The page address is sent without its query string, so
  what is typed into a search (above all a description for search by meaning) never leaves
  the site; the path, which for an entry is the word, is sent. The About page's Privacy
  section and the README say so: "the words you look up are not logged" is no longer said of
  the site as a whole, only of the site's own server.
- **Four goals for Plausible** (`app/utils/track.ts`), for what the page counts cannot show:
  "Search" and "Search: no results" (property `kind`: word, meaning, defs, like, rhyme,
  pattern, quotes), "Say it" (`voice`: heart, bella, emma or device; `source`: cmu, guess or
  device) and "Save on this device". Only these fixed words are sent, never what was typed.
  A fifth, "404", is sent from the not-found page, so the words asked for and not in the
  dictionary can be seen by their addresses.

### Changed

- **The rule for agreeing with the 1913's stress is a little wider**, which gives 362 more
  words CMU's own pronunciation: a primary stress in common is enough where the 1913 marks
  two (*oversea*); "-sm" and "-ically" are counted the 1913's way (*criticism*,
  *organically*); and "wh" said as "w" or "hw" counts as one pronunciation (*whale*).
- **A privacy page** (`/about/privacy`), linked from the foot of every page: nothing typed
  goes to an outside AI service (search by meaning runs a small model on the site's own
  server; the voices were recorded ahead of time), what the server keeps, what the browser
  keeps, and what Plausible is told. The foot of the page also gains plain "Changelog" and
  "Project Gutenberg" links. The About page moved to `pages/about/index.vue`; its address is
  unchanged.
- **Pressing a voice says the word in it.** Beside "Say it", choosing Voice 1, 2 or 3 now
  plays the word in that voice as well as keeping the choice. Where the buttons stand for a
  whole page (a page with several recordings, the Read page) they still only choose.
- **Every recording is made again (audio version 2).** Heard on 13 December 2026: quiet first
  consonants were being trimmed off ("ace" for "case"), very short words stumbled ("a-key"),
  an opening f or s sometimes began with a moment of voice ("vish" for "fish"), and a voiced
  sound sometimes followed the last consonant ("thick-ah", "red-a"). The cutting now starts
  where the sound first reaches a fiftieth of its peak, the model is given a full stop after
  the sounds, and `tools/audio/src/shape.ts` finds and repairs the last two faults. Each
  repair was checked by ear in all three voices. Clip names change, so no browser keeps an
  old one.
- **Words beginning "un-" are said with the "un" of "undo".** The voices say an unstressed
  "uh" as the weak vowel of "sofa", which before an n was heard as "in-" (*unplumb* sounded
  like "in-plumb"). Headwords beginning "un-" whose pronunciation opens that way are now
  given a light stress on the vowel (`spoken()` in `shared/sounds.ts`); "sounds like" reads
  "un-PLUM" where it read "uhn-PLUM". 1,199 entries, 1,117 recordings in each voice, among
  them words already recorded from CMU (*unable*).
- Rhymes still use CMU's pronunciations only, never a guess.

### Release note

- The new recordings must be on audio.w1913.com before this version is released
  (`pnpm audio -- --all --voices heart,bella,emma`, then `pnpm audio:publish`).

## [0.21.2] - 2026-12-13

### Added

- **The Read page shows each word as its own page does**: the word plainly, its syllables
  with the stress marked, how it sounds (modern American, CMU), and a **Say it** button. One
  choice of the three voices at the top of the page serves every button on it. A word with
  no recording is read by the device's own voice, labelled as a guess, as elsewhere.
- **A notice when the copy kept on a device has been updated.** The saved copy was already
  refreshed quietly after a release; now a small notice says so, with the version and, when
  the dictionary itself changed, the edition. It stays until dismissed.

## [0.21.1] - 2026-12-13

### Added

- **The home page offers every kind of search**: above its search box are the same choices
  as on the search page (by meaning, words in definitions, synonyms, rhymes, letters and
  patterns, words in quotations). It always starts on "A word", the one-step lookup with
  suggestions; the others open their results on the search page.

## [0.21.0] - 2026-12-13

Search by meaning.

### Added

- **Search by meaning** (`/search?m=a soft whispering sound`, "By meaning" on the search
  page): describe the thing in your own words, and the thirty entries whose definitions are
  nearest in meaning come back, nearest first. A small open-source language model
  (bge-small-en-v1.5) judges nearness; it runs on the site's own server, and the description
  is not sent anywhere else. On a trial of 48 descriptions written before any results
  were seen, a fitting word was in the first ten for 38, against 21 for the search of the
  definitions' words. The page says plainly that the order is the model's judgement.
- A search of the definitions' words that reads like a description offers "Try this by
  meaning", and one that finds nothing offers it too.
- `tools/search` makes what the feature needs: `pnpm embed`, `pnpm pack-site`, then
  `pnpm search:publish` copies the pack to the server. It also holds the trial
  (`questions.json`, `pnpm score`, `pnpm quant`).

### Changed

- The server now carries a model runtime (`@huggingface/transformers`, ONNX). It is loaded
  on the first search by meaning, not at start-up; if it or the pack cannot be loaded the
  search says it is unavailable and nothing else is affected. One question at a time goes
  through the model, on one thread; a burst is turned away by the rate limiter as before.

### Release note

- The pack for an edition must be on the server before a version that pins that edition is
  released (`pnpm search:publish`), or search by meaning is off until it is.

## [0.20.0] - 2026-12-12

Edition 0.8: quotations in notes and synonym essays.

### Added

- **Quotations inside notes and synonym essays are set as quotations**, with the author
  linked, as those in senses already were: 1,132 more (778 in notes, 354 in essays), 43,968
  in all. They are on the author pages and in quotation search too (Shakespeare 6,449,
  Milton 3,234, the Bible 3,209; 2,331 authors).

### Changed

- The site reads **edition 0.8**. Its static data files are now at `/data/0.8/` (the format
  is unchanged). `npx w1913` finds the edition from the site and needs nothing; a program
  that wrote `/data/0.7/` into its own code must change it. A saved offline copy fetches the
  dictionary again (about 25 MB) on its next visit with a connection.

### Data

- **Edition 0.8** adds the `notequotes` layer: `noteQuotes`, each with the text it is in
  (an entry note, a sense's note, or a synonym essay) and the same offsets and author fields
  as `quotes`. `quotes` itself is unchanged. Parser 0.7.0. Against the tagged edition:
  **97.8% precision, 92.6% recall** for a quotation with its author (0.7 was 97.9% and 90.4%).
- `eval:quotes` scores notes and essays for an edition that has the layer.

## [0.19.1] - 2026-12-12

### Added

- **Recordings you have played are kept offline.** While the offline copy is on, each recorded
  pronunciation that is played is saved on the device with a note of its word, so the offline
  page of a word you have heard has a working Say it. A word not heard is read by the device's
  voice. All the clips together (about 190 MB a voice) are too large to save unasked. Removing
  the offline copy removes the kept recordings.

### Changed

- The content policy allows the site to fetch from `audio.w1913.com` (to keep a clip) and to
  play a kept clip (`media-src blob:`).

### Security

- GitHub settings from the 12 December audit (S3), applied the same day: rulesets stop
  force-pushes to and deletion of `main`, and stop release tags (`v*`) being moved or deleted;
  the `production` environment deploys only from `v*` tags; Dependabot alerts and security
  updates and private vulnerability reporting are on. A required reviewer on `production` was
  left off: it would make every release wait for a click.

## [0.19.0] - 2026-12-12

Recorded pronunciations.

### Added

- **Say it plays a recording** where the headword has a "sounds like" (35,386 entries; 23,512
  distinct pronunciations). The recordings are made from the word's sounds as the CMU
  dictionary gives them, never from its spelling, so they are exact, in modern American. Three
  voices, "Voice 1" to "Voice 3" (the third is a British voice saying the same sounds), chosen beside the button and kept in the browser.
- **"Hear it" on each entry** where a page has more than one pronunciation: *record* the noun
  and *record* the verb each play their own.
- `tools/audio`: the generator (the open-source Kokoro model, run locally) and `pnpm audio`,
  `pnpm audio:publish`. The clips are plain files on `audio.w1913.com`, a static site on the
  same server; the site's content policy allows media from it and nothing else new.

### Changed

- A word with no recording is still read by the device's voice, now captioned "your device's
  voice, a guess". If a recording cannot be fetched (offline), Say it falls back to the same.
- The About page describes the recordings and says where they are served from.
- The database has a new `entries.clip` column (the clip's name).

### Not done

- **The 1913's own pronunciation.** Checked on 12 December 2026, with Gutenberg back: book
  #29765 on the site is byte-identical to the text used here (no vowel marks), and the tagged
  files #660 to #670 have a `(?)` placeholder where each pronunciation was printed (71,377 of
  them, none transcribed). Neither can supply it.
- Recordings in the offline copy (it falls back to the device's voice).

## [0.18.2] - 2026-12-12

### Changed

- **The home page says "Word of the day" plainly.** The label above the day's word is now a
  heading in red at 22px, with the date beside it, where it was a small grey caption.

## [0.18.1] - 2026-12-12

Reading the dictionary, and a calmer home page.

### Added

- **Read the dictionary.** "Read" in the header (and "Open the dictionary anywhere" on the home
  page) opens the book at a random headword, every headword equally likely, and shows that
  headword and the seven after it with their full entries, as on a printed page
  (`/open/<headword>`). "Turn the page" carries on in dictionary order, "Back a page" goes
  back, "Open somewhere else" picks a new place. The page says where you are ("77% of the way
  through") and its heading is the page's first and last words, like a dictionary's running
  head. Reading pages are not offered to search engines: every entry has its own address.

### Changed

- **The home page has room.** More space above and between its parts (more on a tall screen),
  and the line of instructions under the search field is gone: the three steps below say the
  same.
- **The search field shows focus on its own rule**, which turns red and doubles in weight,
  not with an outline round the whole field (on the home page the field has focus from the
  moment the page loads, so the outline was always there).
- `pnpm smoke` has 60 checks; `pnpm a11y` covers 24 page types.

## [0.18.0] - 2026-12-12

Ways in and ways around: a home page with a word of the day, browsing by origin, pattern search,
review that spaces itself out, the dictionary offline, and a share image for every word. Under
them, a round of upkeep: a sitemap, security and cache headers, checks on every push, and more of
the dictionary's quotations found.

### Added

- **Word of the day, a random word, and the day's essay** on the home page. The word changes at
  midnight UTC and is the same for everyone; the order is fixed by the edition, so a date always
  has the same word (about 17,000 words: 46 years before one repeats). [/feed.xml](https://w1913.com/feed.xml)
  is an Atom feed of the last 14; `/w/random` goes to a random entry.
- **Origins** ([/origins](https://w1913.com/origins)): browse by the language an etymology names
  first. 39 of them, from Latin (13,358 words), French and Greek to Icelandic, Arabic and
  Sanskrit; each entry shows its own under "From"; any origin can be a card deck. The rule is a
  reading of the printed line, not a judgment about a word's history, and the pages say so.
- **Pattern search** (`/search`, "Letters and patterns"): `s?bl*` finds *sable … sublime*
  (`?` one letter, `*` any run); letters alone find anagrams (*listen* → *enlist, silent, tinsel*).
  The rhythm filter applies.
- **Review** on the cards page: saved words come back after 1, 3, 7, 16, 35 and 90 days as you
  keep knowing them, and go back to the start when you do not (Leitner boxes). Kept in your
  browser with your saved words, and in their export file (version 3; older files still import).
- **Offline** ([/about#offline](https://w1913.com/about#offline)): "Keep W1913 on this device"
  saves the whole dictionary (about 8 MB) so entries, lookup suggestions, the period check and
  your saved words work with no connection. Opt-in; nothing is stored until you ask, "Remove"
  deletes it, and the copy refreshes itself after a release. The site can be installed to a
  phone's home screen (web app manifest, touch icons).
- **A share image for every word**: `/og/<word>.png` (1200 × 630), the headword and its first
  definition in the site's own style, named in each entry's `og:image`. Drawn on first request
  and kept in memory. Needs `@resvg/resvg-js` (a prebuilt binary) and two Inter TTF files; if
  either is missing the site's general image is used.
- **Period check: words that were already old in 1913.** A word whose every sense the
  dictionary marks obsolete or archaic (*eftsoons*, 9,326 of them) gets a dotted underline and
  its own list, apart from the words the dictionary lacks.
- **"Report a typo"** at the foot of every entry: a GitHub issue, already titled and pointing at
  the entry.
- **A sitemap**: [/sitemap.xml](https://w1913.com/sitemap.xml) indexes every page (98,365 entries
  in files of 20,000, plus labels, authors, origins and the fixed pages); `robots.txt` names it.
- **Checks on every push and pull request** (`.github/workflows/ci.yml`): lint, typecheck, `pnpm
  audit`, and a second job that fetches the source text (cached, checksum pinned), builds the
  edition and the database, runs the tests that need them (they used to skip on GitHub), builds
  the site and runs `pnpm smoke` against it. Nothing in it deploys.
- `pnpm smoke [url]`: 56 checks of every kind of page and data route (status, redirects, headers,
  content), with no browser. `pnpm a11y [url]`: axe-core over 23 page types at two widths (needs
  the `axecap` command).
- **The proofreading queue**: `pnpm --filter @w1913/data run eval:proof` lists places where the
  source text probably has a typo ("witgh", "fronm"; about 1,700), most likely first, in
  `cache/eval/proof-queue.md`. It only lists: a correction still goes into `corrections.json` by
  hand after the printed page has been checked.

### Changed

- **Definition search ranks better and finds more.** A sense that holds all of your words now
  comes before an entry that merely has them scattered across senses (*dread of water* →
  **hydrophobia** first; *government by the few* → **oligarchy**). When a search finds fewer
  than ten entries it is widened with the dictionary's own synonyms for your words, and says
  which (*to walk in one's sleep* → **noctambulation**, **somnambulation**). It still matches
  the 1913's wording; searching by meaning with a language model remains an open question
  (DESIGN.md §8, 4).
- **More quotations found** (parser 0.6.2; edition 0.7 rebuilt, same layers): 42,836, up from
  41,454. Against the answer key, recall rose from 87.3% to **90.4%** with precision at **97.9%**
  (it was 97.7%); inline quotations from 77.9% to 90.1%. Four shapes were being missed: an author
  on the line after an inline quotation (`"Therewith aback she started."` / `Chaucer.`), a
  quotation opening with an apostrophe or an editor's bracketed word (`[Religion] is . . .`), and
  an author cited with a year (`John Hall (1646).`; the year is now the reference, not part of
  the name).
- **Entries on a phone start sooner.** The lookup field is one row, the hint under it is hidden
  on touch screens, the tool buttons are compact and a one-syllable word has no syllable diagram:
  the first sense of *night* starts about 630 px down instead of 940.
- **Headers.** Pages and data now carry `cache-control: public, max-age=300` and an `ETag`, and
  answer `If-None-Match` with 304. In production the site sends `Strict-Transport-Security`
  (two years, no subdomains, no preload), a `Content-Security-Policy` (everything from this
  origin only) and a `Permissions-Policy`. `X-Powered-By` is gone. Static files are shipped
  pre-compressed with gzip and Brotli. `docs/nginx-site.conf` lists what could follow in nginx
  (compression of rendered pages, the page cache, the rate limit); none of it is applied.
- **Less JavaScript**: the unused Nuxt UI app wrapper (toasts, tooltips, overlays) is no longer
  loaded; the client bundle is 940 kB, down from 981 kB (276 kB gzipped, from 287 kB).
- Dependencies updated within their ranges, to versions at least a week old.
  `pnpm audit` is clean: `tar` and `minimatch`, which only build tools use, are held at patched
  versions by overrides in `pnpm-workspace.yaml`. TypeScript stays at 6: `vue-tsc` 3.4 cannot
  load TypeScript 7 yet.

### Security

A red/blue team audit ([docs/redblue-audit-2026-12-12.md](docs/redblue-audit-2026-12-12.md);
the findings are also in the README): one High, three Medium, four Low; six fixed here.

- **A limit per client** (R1). Forty heavy searches at once from one computer made every page
  take over 7 seconds. Searches, card decks and share images now get a burst of 12 and then two
  a second per client, everything else 240 and then 40 a second; past it, `429` with
  `Retry-After`. The client is the address nginx passes; the count is kept in memory only.
- **The content-security policy no longer allows any inline script** (C1): each page's policy
  names the SHA-256 of the inline scripts Nuxt put in it, and nothing else inline runs.
- **New package versions wait a week** (S1): `minimumReleaseAge` in `pnpm-workspace.yaml`. The
  dependency update in this release was redone under it.
- **GitHub actions are pinned to commits** (S2), with Dependabot proposing updates monthly;
  `SECURITY.md` says how to report a problem privately.
- A pattern may hold at most four `*` (a review of the commit asked for a cap; the worst
  pattern measured took 20 ms, and the cap keeps it so).
- A malformed address answers 400, not 500 (R2). The About page says what the limit keeps.
- For the maintainer (S3): tag and branch rulesets, a reviewer on the `production`
  environment, and Dependabot security updates are GitHub settings, not yet on.

### Fixed

- **Enter and the Look up button opened the entry for "Go"** whenever the text was not chosen
  from the suggestions (type *sauntered*, press Enter). The search box followed `/w/go?q=…`
  inside the site, where the router reads it as the entry page for *go*. It now asks the server
  which page is closest (`/_w/go`) and goes there. `/w/go` itself, the browser search-engine
  address, always worked and is unchanged.
- **HEAD requests** to `/healthz`, `/llms.txt`, the data routes and every other server route
  answered 404; they are now answered like GET, without the body.
- Addresses that look like files (`/wp-login.php`, `/apple-touch-icon-precomposed.png`) are
  answered 404 at once instead of being looked up as words; the site now has the touch icons
  browsers ask for.
- "Prov." in an etymology is decoded as *provincial* ("Prov. E.", 160 times), not *Provençal*
  (which is "Pr.").
- A missing space in the search page's rhythm hint.

### Data

- Edition 0.7 rebuilt with parser 0.6.2 (quotations, above); same layers and shape.
- The database gains `origins`, `page_origins`, a per-sense search index (`fts_senses`),
  anagram keys, the "already old" mark on pages and the word-of-the-day order: 279 MB, from 250.

### Not done

- **Quotations inside notes and synonym essays** (about 700 in the answer key) are still not
  marked; that needs a place for them in the edition's shape, so a new edition version.
- **Exact pronunciation for "Say it"** and **searching by meaning** both wait on decisions
  recorded in DESIGN.md (§2 and §8).

## [0.17.3] - 2026-11-30

### Changed

- **The lookup package is published to npm as `w1913`** (`npm install w1913`; it was to be
  `@w1913/lookup`, but npm has no `w1913` organization), version 0.2.0. `./publish.sh` publishes
  it: it builds and tests the committed `main`, checks what goes in the package, installs the packed
  tarball and looks words up with it, and only then asks npm for your approval.

### Added

- **`npx w1913`**: the `w1913` package 0.3.0 has a command. `npx w1913 saunter` prints the entry,
  wrapped to the terminal; inflections and phrases work as on the site (`walked`, `bill of fare`).
  `--suggest` lists headwords, `--json` prints the library's result, `-n` limits senses, `--build`
  works offline from a lookup build (`.json` or `.json.gz`), `--edition` and `--site` choose the
  shards. Its help is the package's `HELP.txt`, shown in full in its README (a test keeps them
  the same). Exit status 0 found, 1 not found, 2 usage or data error.
- `createShardedLookup().suggest(prefix)`: headwords from one shard, alphabetically.

## [0.17.2] - 2026-11-27

Upkeep.

### Changed

- The deploy workflow uses the current GitHub actions (`actions/checkout@v7`,
  `actions/setup-node@v7`, `pnpm/action-setup@v6`), which run on Node 24; GitHub had warned
  that the old ones ran on a deprecated Node.
- The README shows Forge's deployment status badge.

### Checked

- The light theme: axe-core finds no WCAG 2.2 AA violations (and no contrast items left for
  review) on 16 page types, at desktop and phone widths. Until now only the dark theme had been
  audited.

## [0.17.1] - 2026-11-27

The first release deployed by pushing its tag.

### Added

- **Deploy on release tags**: `.github/workflows/deploy.yml`. Pushing `vX.Y.Z` runs lint,
  typecheck and the tests on GitHub, checks the tag is the tip of `main` and matches
  `package.json`, triggers the Forge deploy through the `FORGE_DEPLOY_URL` repository secret,
  and waits until w1913.com's `/healthz` reports that version and commit.

### Fixed

- `check.test.ts` no longer crashes when there is no database (as on GitHub); it skips, as the
  other data-backed tests do.

## [0.17.0] - 2026-11-27

Rhymes, like Synonyms.

### Added

- **A Rhymes section on every entry** that has rhymes, grouped by syllable count, fewer
  syllables first: *time* → *chime, climb, crime, … sublime*; *night* → 56, from *bight* to
  *outright*. Exact rhymes come from the CMU Pronouncing Dictionary (modern American, as for
  "Sounds like"), matching from the last stressed vowel to the end, so *indict* rhymes with
  *night*. When homographs sound different, each pronunciation says which rhymes are its own
  (*minute*, a., my-NOOT).
- **Spelling rhymes for words CMU lacks**, from the 1913's own stress marks: *yaffle* →
  *baffle, raffle, snaffle, waffle*. Always labelled **"By spelling; these may not rhyme."**
- **Rhymes for a word** on the search page (`/search?rhyme=night`), with the rhythm filter:
  "rhymes for *night*, two syllables" → *alight, delight, … tonight*.
- 24,299 pages rhyme by sound and 67,144 more by spelling.

### Changed

- The rhythm filter's syllable count now includes one-syllable headwords the 1913 prints without
  marks (*Time*, *Chime*), counted from CMU or from a single vowel group.

## [0.16.0] - 2026-11-27

"Sounds like", a phone-sized header, and a WCAG 2.1 AA pass.

### Added

- **"Sounds like"** under the headword: a plain sound-it-out spelling, the stressed syllable in
  capitals (*sublime*: suh-BLYME; *gossamer*: GAH-suh-mer). From the CMU Pronouncing Dictionary,
  so modern American, and labelled so, with an About section explaining it. Shown only where CMU
  agrees with the 1913's own syllables and stress: *minute* gets MIN-uht as a noun and my-NOOT as
  an adjective; *lead* and *wind* get none. 35,386 entries. The first outside source, kept out of
  the edition (DESIGN.md §2). Say it is unchanged.
- **`pnpm --filter site run cmu:subset`** rebuilds the committed CMU subset
  (`apps/site/data/cmudict-w1913.txt`, 1 MB) from the pinned `cmudict.dict`.

### Changed

- **Header on small screens:** below 760px the sections fold behind a **Menu** button (visible
  label, `aria-expanded`; Escape closes it and returns focus; choosing a page or clicking outside
  closes it). The theme switch moves into the menu there. "Saved" joins the sections.
- **Reflow (WCAG 1.4.10):** search results no longer scroll sideways at 320px (a long headword
  and its marked form now wrap). Checked: no horizontal scrolling on 20 page types at 320, 390,
  768 and 1024px.
- **WCAG 2.1 AA:** axe finds 0 violations on 17 page types at desktop and phone sizes;
  pixel-level contrast checks pass on the main pages.

## [0.15.0] - 2026-11-27

Named lists: words gathered by purpose, kept in the browser.

### Added

- **Lists** on every entry, beside Save: tick the lists the word belongs in, or make a new list
  with it ("Chapter 3", "Sea words"). Keyboard and screen-reader friendly (a disclosure button,
  a checkbox per list, Escape closes it).
- **`/saved` shows your lists**, and `/saved?list=<id>` one list: rename, delete (confirmed in
  place), remove words, and **Study them as cards** (a deck of up to 20 of its words).
- **Export and import carry lists** (file version 2; version 1 files still import). Imported
  lists merge with yours by name. At most 100 lists of 2,000 words; nothing leaves the browser.

### Changed

- The footer link reads "Saved words and lists", and the footer links' underlines sit a little
  closer to the words.

## [0.14.0] - 2026-11-27

Phrases everywhere the words are, and the top-300 authors pass.

### Added

- **"On this page"** lists each entry's Phrases section ("22 phrases") under the entry.
- **Phrases in the lookup build and shards.** `@w1913/lookup` 0.2.0: `lookup("bill of fare")`
  returns the *bill* page with `phrase` set (its phrases, definition, anchor and URL), and every
  entry has `phrases`. Sense text ends where the phrases begin, as on the site. Still format 1
  (the new fields are optional). 24.8 MB, 8.1 MB gzipped; 380 shards. The Phase 7 agreement
  test gains 20 phrases (the build and the shards answer exactly as the site's `/bill-of-fare`).

### Changed

- **Authors: the top-300 pass.** 57 more of the most-quoted short forms identified, each only
  where it names one writer (*Rogers* → Samuel Rogers, *Hood* → Thomas Hood, *Blackw. Mag.* →
  Blackwood's Magazine; *W. Irwing* merged into Washington Irving). 312 authors; 286 of the 300
  most quoted; 91.1% of quotations now have a named author (was 89.4%). Their `/author`
  addresses do not change. Bare surnames that could be several writers (*Taylor*, *Scott*) stay
  as printed.

### Data

- Edition 0.7 rebuilt with parser 0.6.1 (the author table); same layers.

## [0.13.0] - 2026-11-27

Phrases: the collocations planned for Phase 5 ("Bill of fare", "Apple of discord", "To play
possum"), found, shown and looked up.

### Added

- **Phrases list on entries.** The 1913 printed phrases with their own definitions in bold after
  the senses; the plain text runs them on into the last sense (*bill*'s sense 6 was 4,500
  characters). Each entry now ends its senses where its phrases begin and lists them in a
  **Phrases** section (`<dl>`, each phrase a `<dfn>` with its own anchor), labels as chips,
  quotations and links kept. 24,628 phrases on 7,931 entries.
- **Phrase lookup.** `/bill-of-fare` goes to *Bill of fare* under *bill*; typing a phrase with a
  space ("apple of") offers phrases in the lookup box after the headwords.
- Cards use the definition without its phrases.
- **`pnpm --filter @w1913/data run eval:colloc`** measures the heuristic against the tagged
  edition's `<col>` markup (development only, as before). **96.7% precision, 89.2% recall**
  (23,487 of 26,341 key phrases), above the 95% bar used for quotations.

### Data

- **Edition 0.7**: the `collocations` layer. For each run of phrases: the text that holds it
  (sense, sub-sense or note), its offsets, its phrases, and the word a "See under …" definition
  points to. Parser 0.6.0. The site is pinned to 0.7; shards move to `/data/0.7/`.

## [0.12.0] - 2026-11-27

Phase 7, "Can my own tools use it?": offline lookup and static data, with no API (DESIGN.md §4b).

### Added

- **`@w1913/lookup`** (`packages/lookup`): `createLookup(build).lookup(word)` and `suggest()`,
  plus `createShardedLookup()` for shards. No dependencies; compiles to plain ESM for npm
  (`pnpm --filter @w1913/lookup build`). The folding and the suffix stripper moved here, and the
  site imports them, so the two cannot drift apart.
- **The lookup build**, `w1913-lookup-<edition>.json`, written by `db:import` next to the
  database from the same rows: every page, its entries' parts of speech and senses (block
  quotations left out), and the form maps that reproduce the site's lookup rules.
  **22.7 MB, 7.5 MB gzipped** for edition 0.6. JSON rather than SQLite (DESIGN.md §8 question 6).
- **Static shards** at `/data/<edition>/<prefix>.json` (362) and `/data/<edition>/index.json`,
  cached for a year, open to any origin. CC0. `db:import` writes them as files beside the
  database (24 MB) and the server reads one per request, so its memory stays flat.
- **Phase 7 exit test:** `lookup()` agrees with the site on 200 fixed words (headwords,
  variants, diacritics, inflections, archaic and learned forms, reserved words, misses), from the
  whole build and from shards.
- **`scripts/release-assets.sh`** prepares a release's downloads (the edition tarball, the lookup
  build, SHA-256 sums) and prints the `gh release create` command; it publishes nothing itself.

## [0.11.0] - 2026-11-27

Phase 6, "Keeping", and three smaller items.

### Added

- **Saved words:** a Save toggle on every entry; `/saved` (linked in the footer) lists them with
  remove, remove all (confirmed in place), export and import as a JSON file. Kept in the browser
  only (`localStorage`), never sent anywhere; at most 5,000 words. Import skips and counts
  anything that is not a saved word.
- **Cards:** a Saved deck, and "Knew it" / "New to me" on the back of every card ("New to me"
  saves the word). No score, no scheduling.
- **Copy with citation** on every entry: the sense in the address (`#a-4`) or the first sense,
  labels as printed ("[Poetic]"), quotations left out, then "— Webster's Revised Unabridged
  Dictionary (1913)" and the sense's address.
- **Labels here:** every label on the page's senses as chips under the headword.
- **Corrections workflow:** `packages/data/corrections.json` (empty for now) with its rules in
  `packages/data/src/corrections/README.md`. A correction fixes one typo on one source line, must
  match exactly once, and must name the printed page it was checked against; the build applies
  corrections before parsing and records them in each manifest.

### Changed

- **The browser bundle is split** into Vue, Nuxt UI and other-library chunks (largest 363 kB,
  was 502 kB), so a release that changes only the site's code leaves the libraries cached.
- **PM2 shows the real version** (it showed 0.0.0): the build writes it into the server's
  `package.json`.
- `saved` is a reserved route word.

## [0.10.0] - 2026-11-27

Phase 5, "How did the masters use it?". Data 0.6 (parser 0.5.0) adds the `quotes` layer.

### Added

- **Data 0.6, `quotes` layer:** quotations in senses and sub-senses with their authors, block
  (a line after the definition, ending in an author) and inline ("…" then an author); an author
  on a line of its own closes the quotation before it; a bare name after a definition is an
  authority, not a quotation. Measured against the answer key from the tagged edition
  (`pnpm --filter @w1913/data run eval:quotes`): **97.7% precision** for a quotation with its
  correct author, 87.3% recall, above the 95% bar in DESIGN.md §8. 41,454 quotations.
- **Author table** (`authors.json` in the edition): the 300 most frequent printed forms, as 254
  authors and works plus The Bible (every Scripture reference, by book). Typos merged
  (*Macualay*, *Miltom*); ambiguous surnames kept as printed. 89.4% of quotations resolve.
- **Entries:** block quotations as `<blockquote>` with a linked `<cite>`; inline quotations link
  their author. Short forms stay visible ("Shak."), the full name is read to screen readers.
- **Authors** at `/author` and `/author/<key>`: each author's quotations in dictionary order,
  linked to the sense they illustrate; a card deck and a quotation search for each.
- **Quotation search:** "Words in quotations" on `/search`, optionally for one author.
- **Cards:** a short quotation on the back (when the word is shown first), and author decks
  (`/cards?deck=author:milton`). Card definitions no longer run on into their quotations.
- Authors in the navbar and `/llms.txt`.

## [0.9.0] - 2026-11-27

Phase 4, "I need a word with this rhythm" and "Would my 1890s narrator say this?". Data 0.5
(parser 0.4.0) adds the `prosody` and `forms` layers.

### Added

- **Data 0.5:** `prosody` (syllable count and stress pattern, one digit per syllable, for
  109,178 entries; the rule moved from the site into the data package so both share it) and
  `forms` (the inflections the header lines list, 14,750 forms: *Went*, *Gone*, *Oxen*,
  *Better*). Commentary after the forms ("These words, though used as…") is never read as forms.
- **Suffix stripper** (`shared/inflect.ts`), one module for the server and the browser: plurals,
  past tenses and participles with restored -e or undoubled consonants, comparatives, adverbs,
  the archaic forms the 1913's quotations use (*goeth*, *knowest*, *lov'd*), and learned plurals
  (*criteria*, *larvae*, *appendices*). Prefixes and suffixes ("Com-") are never stems. Tested on
  220 forms, every one found (the Phase 4 exit test asks for 200).
- **Inflected lookup:** `/walked` opens *walk* with "walked is a form of Walk"; the lookup box,
  Look up by selection and `/w/go` all use it.
- **Rhythm filter** on `/search`: syllables and stressed syllable, over definition search or
  "synonyms of a word". Results show the marked form (*Haugh″ty*). Synonym sections link to it.
- **Period check** at `/check`: paste a passage to see which words are not in this dictionary.
  Runs in the browser on a 350 KB word list fetched once; the passage is never sent anywhere.
  "Skip names" is on by default; the page says what a mark does and does not mean.
- Check in the navbar; rhythm and the period check in `/llms.txt`.

### Changed

- **More words in definitions are linked for a preview** (you asked for *yaffle* in *Yockel*):
  in a short definition (six words or fewer, like "The yaffle."), every word the meaning rests on
  is linked when at most 40 entries' definitions use it (`features.unusualShortMaxEntries`), so
  *yaffle*, *chaise*, *burdock* and *caprice* are linked but *rough*, *talk* and *plant* are not.
  Elsewhere the rarity rule now skips inflections of other headwords (*strutting*). 34,605 words
  are linked, up from 16,238. The Key explains the dashed underline accordingly.

## [0.8.0] - 2026-11-27

Phase 3, "What's the word for…?". Data 0.4 (parser 0.3.0) adds the `labels` layer.

### Added

- **Data 0.4, `labels` layer:** a closed vocabulary of 99 labels (17 usage, 82 subject), built
  by counting every bracketed and parenthesised group used 20 or more times, with spelling
  variants merged (`Zoöl.`, `Zoöl`, `Zool.`). A group counts as labels only when it is made
  entirely of known forms (`[Obs. or Prov. Eng.]`, `(Bot. & Zoöl.)`). Each entry has its header
  labels and, per sense, the labels that apply; the edition ships `labels.json`. 60,554 of 157,690
  senses carry a label.
- **Definition search** at `/search`: SQLite FTS5 with Porter stemming, ranked by bm25 with the
  headword weighted. Every word is quoted, so no query syntax reaches SQLite; function words
  are dropped outside "quoted phrases"; if no entry has every word, any word may match, and the
  page says so. Matches as highlights, pages of 30, and a link to make a card deck of the results.
- **Labels:** `/label` lists every label with its word count; `/label/<code>` lists its words in
  dictionary order with each first sense. In entries, printed label groups are chips linking there.
- **Card decks by label and by search** (`/cards?deck=label:poetic`, `/cards?deck=q:walk idly`),
  with Poetic, Nautical and Obsolete as buttons.
- Search and Labels in the navbar; both in `/llms.txt`.
- The Phase 3 exit test: 20 fixed queries, each must find its word in the top results.

### Changed

- The random card deck leaves out entries whose every sense is a natural-science term
  (zoology, botany, chemistry, and nine more), as DESIGN.md asked: 68,572 entries are card-worthy.
- On narrow screens the navbar puts the theme toggle beside the logo and the sections below.
- The database is about 207 MB (was 162 MB), mostly the search index.

## [0.7.2] - 2026-11-27

### Changed

- The home page's lookup field shows a very faint "Enter word here" while it is empty, so a
  first-time visitor sees where to type.

## [0.7.1] - 2026-11-27

### Added

- About: what the 1913 Webster's is (its descent from Webster's 1828 dictionary through the
  Merriam revisions and Porter's 1890 *International*, and why this version is the free one), why
  writers like it (definitions written to be read, literary quotations, 600+ synonym essays), and
  what it isn't (not the historical OED, not a modern dictionary: no words after about 1910, dated
  science and attitudes, pronunciations and Greek mostly lost in this transcription).

### Fixed

- About: a garbled phrase in "The text" ("where they were" → "where they are missing"), and a
  sweeping opening claim softened.

## [0.7.0] - 2026-11-27

### Added

- **Cards** at `/cards` (DESIGN.md §4, Phase 2): one word at a time from a deck of 20. Decks:
  **Random** (drawn from the 79,594 `card_ok` entries: a real definition of 40+ characters, not
  only a cross-reference) and **Trail** (the words visited in this tab). **Show first**: the word,
  or the definition (reverse mode: "What's the word?"). The back shows the marked headword, part of
  speech, up to three senses, similar words (the entry's synonyms, linked), and a link to the full
  entry. Space or Enter flips and the arrow keys move, never while focus is in a field or on a
  control; every key has a button. The flip is a disclosure (`aria-expanded`), the hidden face is
  not rendered, and the revealed face is announced; no 3D, no motion. A note says cards are drawn
  from a 1913 dictionary and shown as printed. "Cards" in the header; `features.deckSize` in
  `w1913.config.ts`.

### Changed

- The home heading reads "Look up any word in the 1913 Webster's Dictionary".

## [0.6.2] - 2026-11-27

### Fixed

- The home page offered "petrichor" as an example, which was coined in 1964 and is not in the
  1913 dictionary, so its link led to "Not in this dictionary". Replaced with "amanuensis", and a
  test now checks every example word against the pinned edition.

## [0.6.1] - 2026-11-27

### Changed

- The home page says what it is for: a heading, "Look up any word in the 1913 Webster's" (also
  the field's label), a red **Look up** button beside the field, and a one-line instruction under
  it. Entry pages get the Look up button too.
- A larger header: the logo badge 48 px (was 36), the wordmark 32 px (was 24), larger navigation
  links and theme button, more room around them.
- README screenshots updated (the home page; an entry with unusual words).

## [0.6.0] - 2026-11-27

### Added

- **Unusual-word previews.** A word in a definition is marked with a dashed underline when it is
  a headword itself and appears in at most 3 entries' definitions (16,238 words; about 9% of
  senses), at most 2 per sense, the rarest first, never the entry's own word family. Measured from
  the edition alone, with no outside word lists. Pointing at it (after 250 ms) or tabbing to it
  shows a card with the word, its part of speech, and its first sense; Esc closes it, it stays
  open while the pointer is on it, and it describes the link for screen readers (WCAG 1.4.13). On
  touch screens the word simply opens its entry. The page's key explains the dashed underline.
- The threshold, the number per sense, and the hover delay are settings in `w1913.config.ts`
  (`features.unusualMaxEntries`, `unusualPerSense`, `previewDelayMs`).

## [0.5.0] - 2026-11-27

### Added

- **Say it**: a button under each headword that speaks the word with the device's own voice
  (Web Speech API), preferring a local English voice, slightly slowed. Nothing is fetched or sent;
  it works offline, says "your device's voice" beside it, and is hidden where speech is
  unavailable. The 1913 text has no reliable pronunciations, so this is the device's reading.
- Structured data on every page (schema.org JSON-LD): the site as a `WebSite` with a
  `SearchAction` (`/w/go?q=`); each entry as a `DefinedTerm` in a `DefinedTermSet` based on the
  1913 `Book` (ed. Noah Porter, G. & C. Merriam Co.); About as `AboutPage`; `/synonyms` as
  `CollectionPage`; with `datePublished` (launch day) and `dateModified` (the release's build date).
- `/llms.txt` (llmstxt.org): what W1913 is, its source and licence, and its main pages.
- `<meta name="author">` and a publisher in the structured data (`site.author` in
  `w1913.config.ts`).

### Fixed

- Every page has exactly one canonical link (the home page and others had none), an
  `og:description`, a `twitter:description`, `og:type` and `og:url`. The default description is
  145 characters (it was 79); About and Synonyms have their own.

## [0.4.0] - 2026-11-27

### Added

- **Synonyms (Phase 2).** **Data 0.3** adds the `syn` layer: each Syn. section parsed into its
  list (19,412 words, resolved to entries where they match), a note ("See Grand."), the essays on
  how near-synonyms differ (624: 600 with a heading of compared words, 24 without), and run-in
  derived forms set aside for the quotes layer. Parser version 0.2.0.
- On every entry, a Synonyms block: the list with each word linked, the note, and the essays,
  each headed by the words it compares and linking to a side-by-side comparison.
- On every page: essays printed under other entries that compare this word, and "Listed as a
  synonym under" (18,317 links reaching 6,426 pages).
- `/synonyms`: all 624 essays, A to Z. `/synonyms/compare?w=a,b,c`: two or three words side by
  side, with their first senses and the essays that compare them. "Synonyms" in the header.

### Changed

- Headwords never break inside a word: the size is fitted to the longest word in the headword
  (container query units), so *Amenorrhoeal* shrinks to fit a phone instead of splitting.
- Checked for WCAG 2.1/2.2 AA: no axe violations on any page type at desktop and mobile, and no
  horizontal scrolling on any page type at 320, 390, 768, 1024 and 1440 px (reflow, 1.4.10).

## [0.3.2] - 2026-11-27

### Changed

- The About page and the footer link "Project Gutenberg eBook #29765" to its page at
  gutenberg.org (`site.source` in `w1913.config.ts`).

## [0.3.1] - 2026-11-27

### Added

- Footer links: the version (to this changelog), About, the source on GitHub, and the
  Metaincognita Workshop (`site.workshop` in `w1913.config.ts`).

### Changed

- README rewritten for the live site: what it does today, what comes next, screenshots (home,
  an entry, light theme, phone) in `docs/images/`, versions and deploying. A test keeps its
  version badge in step with `package.json`.

## [0.3.0] - 2026-11-27

### Added

- **Deploys verify the version.** `/healthz` reports the W1913 version, the commit, and the
  edition. `rebuild.sh` requires the new version and commit at the canary, at the live port, and
  through nginx at the public address (`site.url`), with the smoke paths checked publicly too, and
  ends with `Deployed W1913 v0.3.0 (<commit>)`. The footer shows the version.
- Versioning: one version in the root `package.json`, a CHANGELOG section per version, git tags.
- A logo in the header: the accent square with a W, from the social card, beside the wordmark.
- A **Clear** button to the right of the search field, shown once something is typed; it empties
  the field and the suggestions and puts the cursor back.

### Changed

- The home page opens with the search field empty (no placeholder word) and the cursor in it.

## [0.2.0] - 2026-11-27

### Added

- On every entry: **syllables and stress** read from the printed marks (sub · **lime**, "2
  syllables, stress on the second"); **decoded abbreviations** (languages in etymologies, labels
  in brackets, grammatical words in inflections) as `<abbr>`, with an "Abbreviations on this page"
  key; and **Words that point here**, the 37,218 reversed cross-references.

## [0.1.2] - 2026-11-27

### Changed

- The search is front and centre: a full-page search on the home page with a three-step guide to
  the ways in, and a large search field at the top of the entry column on every page (no longer in
  the header).

### Fixed

- Inter cut to the Latin range the dictionary uses: 352 KB → 106 KB (italic 388 KB → 116 KB),
  with a test that every character in the edition is covered. Mobile Lighthouse 100 in 10 of 10
  live runs (one in five had dropped to 81).

## [0.1.1] - 2026-11-27

### Added

- `docs/nginx-site.conf`: a record of the live nginx config for the Forge site, with what each
  part is for.

### Fixed

- No layout shift when the font loads (`font-display: optional` plus a size-matched fallback);
  fonts cached for a year under versioned names, other public files for a day. Lighthouse
  performance 91 → 100.

## [0.1.0] - 2026-11-27

First public release: w1913.com.

### Added

- **Phase 1** (`apps/site`, Nuxt 4 + Nuxt UI v4): entry pages at root URLs (`w1913.com/sublime`;
  route words under `/w/`), all homographs on one page, numbered senses with sub-senses, notes,
  inflections, spellings and etymology, linked cross-references, neighbors, the trail, the
  on-this-page list, look up by selection (exact matches), autocomplete with `/` and Cmd/Ctrl-K,
  "did you mean" on a miss, browser search-engine registration, dark and light themes,
  self-hosted Inter. WCAG 2.2 AA: no axe violations on any page type.
  - `db:import`: renders every entry to semantic HTML once and writes the read-only SQLite
    database (96 MB, about 1 s).
  - `/healthz` for the deploy's health checks.
- **Data 0.1** (`segment`, all 113,409 entries) and **Data 0.2** (`senses`): etymology,
  inflections, spelling notes, labels, numbered senses, lettered sub-senses, notes, the Syn.
  paragraph, and cross-references (96.4% resolve to an entry). 50 golden entries, hand-checked.
- `w1913.config.ts`: one file at the root for the main settings, with comments on what to change
  and what not to.
- DESIGN.md Draft 5.5: Phase 0 findings folded into §2; §4b, offline use and static data for
  Drafter and the Markdown editor, with the reasons a keyed API was declined; Phase 7.
- **Phase 0** (`packages/data`): pnpm workspace scaffold (pnpm 12.16.1, Node 24 running TypeScript
  directly, Vitest, ESLint).
  - `download`: verifies the canonical file against its pinned SHA-256, fetches the tagged files
    for evaluation from gutenberg.org or PG's mirror, and records their checksums in
    `checksums.json`.
  - Segmenter: lossless split of #29765 into 113,409 entries, with header parsing (display
    headword, variants, part of speech), umlaut pseudo-variant detection, and 12 golden entries.
  - `phase0`: structure counts, header-echo classes, character audit, and untranscribed-gap audit.
  - `edition`: release 0.0 (X–Z and SU, `segment` layer), validated against a zod schema, cached
    by source checksum and parser version.
  - `eval` (development only): tolerant tokenizer for the tagged edition and the alignment proof.
  - `docs/phase-0-notes.md`: what the data turned out to be.
  - `pnpm dev` (`scripts/dev.sh`): clears build caches, rebuilds the edition, starts Nuxt on port
    3913. Never touches `cache/sources/` or `cache/tagged/`.
- **Data 0.0** (not published): 2,532 entries, `segment` layer only, a format check.
- The design (DESIGN.md), the Claude Code kickoff prompt (KICKOFF.md), static interface mockups in
  `docs/ui/`, the social card, README, LICENSE (MIT, code and docs), LICENSE-DATA (CC0 1.0,
  edition data), `.nvmrc` (Node 24), `.gitignore`.
- `rebuild.sh` and `ecosystem.config.cjs`: manual deploys to the droplet under PM2, with
  side-by-side releases, a canary check, and automatic rollback.

### Fixed

- Header parsing: the part of speech is no longer found inside an etymology ("Been. Etym: [... p.
  p. ...]"), variants separated by spaces are split, a form ends at ". " when there is no part of
  speech, and a long header form no longer replaces the headword. Parser version 0.1.1.

[Unreleased]: https://github.com/cschweda/w1913/compare/v0.22.0...HEAD
[0.22.0]: https://github.com/cschweda/w1913/compare/v0.21.2...v0.22.0
[0.21.2]: https://github.com/cschweda/w1913/compare/v0.21.1...v0.21.2
[0.21.1]: https://github.com/cschweda/w1913/compare/v0.21.0...v0.21.1
[0.21.0]: https://github.com/cschweda/w1913/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/cschweda/w1913/compare/v0.19.1...v0.20.0
[0.19.1]: https://github.com/cschweda/w1913/compare/v0.19.0...v0.19.1
[0.19.0]: https://github.com/cschweda/w1913/compare/v0.18.2...v0.19.0
[0.18.2]: https://github.com/cschweda/w1913/compare/v0.18.1...v0.18.2
[0.18.1]: https://github.com/cschweda/w1913/compare/v0.18.0...v0.18.1
[0.18.0]: https://github.com/cschweda/w1913/compare/v0.17.3...v0.18.0
[0.17.3]: https://github.com/cschweda/w1913/compare/v0.17.2...v0.17.3
[0.17.2]: https://github.com/cschweda/w1913/compare/v0.17.1...v0.17.2
[0.17.1]: https://github.com/cschweda/w1913/compare/v0.17.0...v0.17.1
[0.17.0]: https://github.com/cschweda/w1913/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/cschweda/w1913/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/cschweda/w1913/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/cschweda/w1913/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/cschweda/w1913/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/cschweda/w1913/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/cschweda/w1913/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/cschweda/w1913/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/cschweda/w1913/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/cschweda/w1913/compare/v0.7.2...v0.8.0
[0.7.2]: https://github.com/cschweda/w1913/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/cschweda/w1913/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/cschweda/w1913/compare/v0.6.2...v0.7.0
[0.6.2]: https://github.com/cschweda/w1913/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/cschweda/w1913/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/cschweda/w1913/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/cschweda/w1913/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/cschweda/w1913/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/cschweda/w1913/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/cschweda/w1913/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/cschweda/w1913/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/cschweda/w1913/compare/v0.1.2...v0.2.0
[0.1.2]: https://github.com/cschweda/w1913/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/cschweda/w1913/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/cschweda/w1913/releases/tag/v0.1.0
