![w1913.com: W for Webster's, 1913 for the Revised Unabridged edition. A dictionary for writers.](assets/og-image.png)

[![Live: w1913.com](https://img.shields.io/badge/live-w1913.com-c8102e.svg)](https://w1913.com)
[![Laravel Forge Site Deployment Status](https://img.shields.io/endpoint?url=https%3A%2F%2Fforge.laravel.com%2Fsite-badges%2Faa2dc7ad-8200-4519-8da9-62f2daace363&style=plastic)](https://forge.laravel.com/chris-schweda/graceful-monet/3524816)
[![Version 0.23.2](https://img.shields.io/badge/version-0.23.2-111111.svg)](CHANGELOG.md)
[![Code: MIT](https://img.shields.io/badge/code-MIT-111111.svg)](LICENSE)
[![Data: CC0 1.0](https://img.shields.io/badge/data-CC0%201.0-111111.svg)](LICENSE-DATA)
[![Node 24](https://img.shields.io/badge/node-24-111111.svg)](.nvmrc)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-AA-111111.svg)](DESIGN.md#5-accessibility)

# W1913

A writer's tool built on *Webster's Revised Unabridged Dictionary* (1913, ed. Noah Porter), parsed from Project Gutenberg's public-domain plain-text edition.

The 1913 Webster's is loved for its discursive definitions, its literary quotations, and its short essays on how near-synonyms differ. Existing sites show it as a lookup box and a block of text. W1913 treats it as structured data and builds what that structure makes possible.

**Live at [w1913.com](https://w1913.com).** Type any word after the address: [w1913.com/sublime](https://w1913.com/sublime).

![The W1913 home page: the heading "Look up any word in the 1913 Webster's Dictionary", a large empty field with a red Look up button, a one-line instruction, and a three-step guide: type a word, use the address bar, press / anywhere.](docs/images/home.jpg)

## What it does today

- **A readable entry for every word**, at its own address (`w1913.com/sublime`). Every homograph on one page; numbered senses and lettered sub-senses; notes, inflections, spelling notes, and etymology; cross-references as links.
- **Syllables and stress**, read from the dictionary's own marks: **Sub** · tle, "2 syllables, stress on the first".
- **Say it**: one button that plays a recording of the headword, in whichever of three voices you choose in [Preferences](https://w1913.com/about/preferences), made from the word's sounds: the CMU dictionary's (modern American) for a quarter of the headwords, for about 12,500 entries the vowel marks of *Webster's Secondary-School Dictionary* (1913), read from a scan; and for the rest that can be heard a guess from the spelling (eSpeak NG's rules, kept only where it agrees with the 1913's stress, and labelled a guess). A word with no recording is read by your device's own voice, marked as a guess.
- **Unusual-word previews**: a word in a definition that may need explaining has a dashed underline: rare in the dictionary's own definitions (*consternation*, *plagiarist*), or a word a short definition rests on (*Yockel*: "The *yaffle*."). Point at it or tab to it for its first sense.

  ![The entry for Dismay: the headword with Say it, syllables, decoded abbreviations, numbered senses with "appall" and "consternation" underlined as unusual words, and the synonyms.](docs/images/entry-dismay.jpg)
- **Read the dictionary** ([Read](https://w1913.com/w/open)): open it anywhere, as you would the book, and read a page of consecutive entries; turn the page, go back, or open somewhere else.
- **Word of the day**, a random word and the day's synonym essay on the home page, with an [Atom feed](https://w1913.com/feed.xml).
- **Origins** ([/origins](https://w1913.com/origins)): browse by the language an etymology names first: Latin, French, Greek, Icelandic, Arabic and 34 more; each entry says where it is "From".
- **Letters and patterns**: [`s?bl*`](https://w1913.com/search?pattern=s%3Fbl*) finds *sable … sublime*; [letters alone](https://w1913.com/search?pattern=listen) find anagrams (*listen*: *enlist, silent, tinsel*).
- **Offline** ([/about#offline](https://w1913.com/about#offline)): "Keep W1913 on this device" saves the whole dictionary (about 8 MB) so entries, suggestions and the period check work with no connection. Opt-in, and removable.
- **"What's the word for…?"** ([/search](https://w1913.com/search?q=walk+idly)): search inside every definition, stemmed and ranked, a sense that holds all your words first, widened with the dictionary's own synonyms when little is found. *walk idly* finds **saunter**, **stroll**, **stroam**; *dread of water* finds **hydrophobia**. It matches the dictionary's own words, and says so.
- **"How did the masters use it?"**: the dictionary's 43,968 quotations shown as quotations (in senses, notes and the synonym essays), each author linked. [/author](https://w1913.com/author) lists the writers it quotes (Shakespeare 6,449 times, Milton 3,234, the Bible 3,209), each with their quotations in dictionary order and a card deck; [search the quotations](https://w1913.com/search?q=sleep&in=quotes) by word and by author. Measured at 97.7% precision against the older tagged edition before shipping.
- **"I need a word with this rhythm"**: filter search results, or a word's synonyms, by syllables and stress: [synonyms of *lofty*, two syllables, stress on the first](https://w1913.com/search?like=lofty&syl=2&stress=1) gives **haughty** and **stately**.
- **Period check** ([/check](https://w1913.com/check)): paste a passage to see which words the 1913 dictionary does not contain (*smartphone*, *taxi*, *airplane*), and which were already obsolete or archaic then (*eftsoons*). It runs in your browser; the text is never sent anywhere.
- **Inflected forms**: [w1913.com/walked](https://w1913.com/walked) opens *walk*, *goeth* opens *go*, *went* and *oxen* come from the forms the dictionary lists.
- **Labels** ([/label](https://w1913.com/label)): 99 usage and subject labels, from *Obsolete* (14,431 words) and *Poetic* to *Nautical*, *Heraldry* and *Falconry*, each with its words in dictionary order. In entries, printed labels like `[Poetic]` and `(Naut.)` are chips that link there.
- **Abbreviations decoded**: *OE.* Old English, *fr.* from, *[Obs.]* obsolete, with a key at the foot of each page.
- **Words that point here**: the entries that say "See *X*", "Cf. *X*", or "Same as *X*".
- **Synonyms**: each entry's synonym list with every word linked; the dictionary's **624 essays** on how near-synonyms differ, shown on every word they compare and collected at [/synonyms](https://w1913.com/synonyms); "Listed as a synonym under" for each word; and a side-by-side **compare** page ([abandon, desert, forsake](https://w1913.com/synonyms/compare?w=abandon,desert,forsake)).
- **One-step lookup**: a large search field on every page, with suggestions as you type, `/` or Ctrl-K from anywhere, "did you mean" for a word not in the dictionary, and W1913 as a browser search engine.
- **Rhymes**: on each entry, the words in the dictionary that rhyme with it, by syllable count (*night*: *bight, blight, … alight, delight, indict*), and [all of them filtered by rhythm](https://w1913.com/search?rhyme=night). Exact rhymes come from the CMU Pronouncing Dictionary (modern American); for a word it lacks, words spelled alike from the 1913's stressed vowel, labelled "may not rhyme".
- **Saved words and lists**: Save on any entry, or "New to me" on a card; and **Lists** on any entry to gather words by purpose ("Chapter 3", "Sea words"), each list with its own card deck. Kept in your browser only, at [/saved](https://w1913.com/saved), with export and import as a JSON file.
- **Copy with citation**: copies a sense with "Webster's Revised Unabridged Dictionary (1913)" and its address.
- **Review**: saved words come back on the cards page after 1, 3, 7, 16, 35 and 90 days as you keep knowing them.
- **Cards** ([/cards](https://w1913.com/cards)): a word at a time, from a random deck of 20, a deck for any label, author or search, your saved words or one of your lists, or the words you visited; "Knew it" and "New to me" on the back; flip for its senses and similar words, or show the definition first and guess the word. Space flips, arrows move.
- **Neighbors and a trail**: the entries around this one, as on the printed page, and the words you visited in this tab.
- **Look up by selection**: select a word in an entry to jump to it.
- **Dark and light themes**, fast on a phone (Lighthouse 100 for performance, accessibility, best practices, and SEO), and no WCAG 2.2 AA violations on any page type.
- **Private**: no accounts and no cookies. Visits are counted with Plausible (cookie-free); what you type into a search is never sent to it.
- **From a terminal**: `npx w1913 saunter` prints an entry; `npx w1913 bill of fare` finds a phrase; `npx w1913 --suggest saun` lists headwords; `--json` for scripts, `-n 2` for fewer senses, `--build <file>` to work offline. `npx w1913 --help` lists every option ([the package's README](packages/lookup#from-the-command-line) shows them all).
- **Search by meaning** ([/search?m=…](https://w1913.com/search?m=a+soft+whispering+sound)): describe the thing in your own words and a small language model (bge-small-en-v1.5, run on the site's own server) finds the definitions nearest in meaning. On a trial of 48 descriptions it put a fitting word in the first ten for 38, against 21 for the search of the definitions' words. Labelled as the model's judgement; the text shown is always the 1913's. Made by `tools/search`.
- **Offline lookup for other programs**: [`w1913` on npm](https://www.npmjs.com/package/w1913) (`packages/lookup`) looks words up with the same answers as the site, from an 8.1 MB lookup build (no API, nothing sent anywhere), or from static shards at `w1913.com/data/0.7/<prefix>.json`.
- **Readable by machines**: a canonical address, descriptions, and schema.org structured data on every page (each entry is a `DefinedTerm`), plus [/llms.txt](https://w1913.com/llms.txt).

![An entry: "Subtle", with its syllable diagram, decoded abbreviations in the etymology, four numbered senses, the Syn. line, and the neighbors list on the left.](docs/images/entry-subtle.jpg)

<p>
  <img src="docs/images/entry-light.jpg" alt="The entry for Saunter in the light theme: red logo, search field, the headword, its syllables, inflections, etymology, and definition." width="68%">
  <img src="docs/images/entry-mobile.jpg" alt="The entry for Xiphias on a phone: the search field, the headword, its etymology, and senses with lettered sub-senses, in one column." width="28%">
</p>

## What comes next

Each phase adds one layer to the edition and the features that rest on it (DESIGN.md §6):

| A writer asks | W1913 will answer with | Phase |
|---|---|---|
| Can my own tools use it? | Wiring the lookup build into Drafter (desktop and web) and the Markdown editor | (their repositories) |

## Security

Every red/blue team audit of W1913, newest first. The newest is in full; earlier ones will be kept here in a line each, with their full reports in [`docs/`](docs/). To report a problem privately, see [SECURITY.md](SECURITY.md).

**Newest: [red/blue team audit, 12 December 2026](docs/redblue-audit-2026-12-12.md)** (v0.18.0). A red team took four areas in turn (the server and its routes, the pages in the browser, the supply chain and the deploy, and privacy) and tried to break each with real requests against a production build. A blue team fixed what it could, re-ran each attack that had worked, and listed what only the maintainer can change. One High, three Medium and four Low findings: six fixed, one accepted, one for the maintainer. Nothing found let a visitor read or change anything they should not.

| | Severity | Finding | Mitigation | Status |
|---|---|---|---|---|
| R1 | High | One client could stall the site: 400 heavy searches, 40 at a time, made every page take over 7 seconds, and nothing limited requests | A limit per client inside the site: searches, card decks and share images get a burst of 12, then two a second; past it, `429` with `Retry-After`. The same flood afterwards: 371 of 400 refused, pages back to 5 ms | Fixed |
| S1 | Medium | The day's own dependency update had installed 139 package versions less than a week old, the window in which poisoned releases are caught | pnpm refuses any version younger than seven days (`minimumReleaseAge`); the update was redone under that rule; `pnpm audit` is clean | Fixed |
| S2 | Medium | GitHub actions were named by tag in the workflow that deploys; a tag can be moved to other code | Every action is pinned to a commit; Dependabot proposes updates monthly | Fixed |
| C1 | Medium | The content-security policy allowed any inline script, so it would not have stopped an injected one | Scripts from this origin only, plus the SHA-256 of each inline script Nuxt puts in that page. In Chrome, an injected script and an injected `onerror` handler were both blocked | Fixed |
| S3 | Medium | No ruleset protects release tags or `main`: any account or token that can push can push a tag, which deploys. Dependabot security updates are off | **Partly fixed, 12 Dec:** rulesets stop `main` being force-pushed or deleted and release tags being moved or deleted; `production` deploys only from `v*` tags; Dependabot security updates and private vulnerability reporting are on. Still open: a token that can push can still create a new tag; a required reviewer on `production` would close that, at the cost of a click on every release | Partly fixed |
| R2 | Low | A malformed address (`/%E0%A4%A`) answered 500 (nothing leaked) | Answered 400 before any work is done | Fixed |
| R3 | Low | `HEAD` requests to `/healthz` and every other server route answered 404, so a monitor asking with `HEAD` saw a healthy site as broken | `HEAD` is answered like `GET`, without the body | Fixed |
| S4 | Low | Share images add a native binary (`@resvg/resvg-js`) to the server | It is given only SVG the site builds, with the text escaped; no system fonts; rate-limited; falls back to the general image | Accepted |

**Attacked and held:** SQL, full-text and pattern injection in every parameter; path traversal against the sitemap, image, data and font routes; open redirects through `/w/go`; a forged `Host` header; oversized and unbounded parameters; reflected script in 13 parameters; imported saved-words files; the service worker; the deploy secret's exposure in the workflows. **Left open:** a flood from many addresses at once is for nginx's rate limit (written down in [`docs/nginx-site.conf`](docs/nginx-site.conf), not applied); styles may still be inline; HSTS (two years) is new and cannot be taken back quickly.

**Earlier red/blue audits:** none. This is the first.

## How it is built

Three packages in one pnpm workspace:

- **`packages/data`** (plain TypeScript, run by Node 24) turns Project Gutenberg eBook #29765 into a versioned, layered edition of the dictionary: `w1913-<version>.jsonl`, one entry per line, validated against a schema. The site currently serves **edition 0.7**: 113,409 entries with their senses, synonyms, labels, syllables and stress, listed inflections, quotations with their authors, and 24,628 phrases defined inside entries.
- **`packages/lookup`** (published to npm as `w1913`) is the offline lookup: the folding and suffix stripping the site itself uses, over a compact lookup build that `db:import` writes next to the database. `scripts/release-assets.sh` prepares the downloads for a release. `./publish.sh` puts it on npm (`--dry-run` first).
- **`apps/site`** (Nuxt 4, Nuxt UI v4) imports the pinned edition into a read-only SQLite database, renders every entry to semantic HTML once at import, and serves it with server-side rendering.

Every published word comes from #29765, which Project Gutenberg catalogues as public domain. The older tagged edition (#660–670) is used only to measure the parser's accuracy and never supplies data; DESIGN.md §2 explains why. What the source text turned out to be, including its damage and gaps, is in [docs/phase-0-notes.md](docs/phase-0-notes.md).

## Documents

- [DESIGN.md](DESIGN.md): scope, sources, data model, interface, accessibility, and phases. The source of truth.
- [CHANGELOG.md](CHANGELOG.md): every version, with what changed.
- [KICKOFF.md](KICKOFF.md): the Claude Code prompt, the deploy contract, and the standing rules.
- [docs/phase-0-notes.md](docs/phase-0-notes.md): measurements of the source text.
- [docs/nginx-site.conf](docs/nginx-site.conf): a record of the live nginx config, and what is proposed for it.
- [docs/redblue-audit-2026-12-12.md](docs/redblue-audit-2026-12-12.md): the red/blue team audit, in full ([summary above](#security)).
- [SECURITY.md](SECURITY.md): how to report a problem privately.
- [docs/ui/](docs/ui/): the original static mockups.

## Settings

The main settings live in one file, [`w1913.config.ts`](w1913.config.ts), at the repository root: the site's name and address, the edition the site serves, ports, deploy settings, interface limits, route words, footer links, and the colour theme. Its comments say what each setting does, what changing it means, and what not to change.

## Development

Requires Node 24 (`nvm use`) and pnpm 12 (`corepack enable`). Copy the canonical source to `cache/sources/29765.txt` first; it is not committed (the edition step verifies its SHA-256, and can download it when gutenberg.org is reachable).

```bash
pnpm install
pnpm dev                                    # clean caches, rebuild the edition and database, start Nuxt on :3913
pnpm test                                   # unit, golden, and coverage tests
pnpm lint && pnpm typecheck
pnpm smoke                                  # 61 checks of every kind of page and route against a running site (default http://localhost:3913)
pnpm a11y                                   # axe-core over 24 page types at two widths (needs the axecap command)
pnpm --filter @w1913/data run edition       # build the edition releases (cached when unchanged)
pnpm --filter @w1913/site run db:import     # write the SQLite database for the pinned edition
pnpm --filter @w1913/data run phase0        # source audit → cache/phase0/report.json
pnpm --filter @w1913/data run eval:quotes   # quotation precision and recall against the tagged edition → cache/eval/eval.json (needs cache/tagged)
pnpm --filter @w1913/data run eval:colloc   # phrase (collocation) precision and recall → cache/eval/colloc.json (needs cache/tagged)
pnpm --filter @w1913/data run eval:proof    # the proofreading queue: likely typos to check against a page scan → cache/eval/proof-queue.md (needs cache/tagged)
```

## Versions and deploying

W1913 has one version, in the root `package.json`. Every release to `main` gets a new version, a section in [CHANGELOG.md](CHANGELOG.md) (a test fails without it), and a git tag. The site reports its version and commit at [`/healthz`](https://w1913.com/healthz) and in its footer.

The site runs under PM2 on a Forge-provisioned DigitalOcean droplet. Pushing to `main` does not deploy. **Pushing a release tag does**: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs lint, typecheck and the tests, checks that the tag is the tip of `main` and matches `package.json`, calls Forge's Deployment Trigger URL (the `FORGE_DEPLOY_URL` repository secret), and waits until `/healthz` reports the tagged version and commit. To deploy by hand instead, click **Deploy** in Forge or run, on the droplet:

```bash
cd ~/w1913.com          # the checkout
./rebuild.sh --check    # preflight only
./rebuild.sh            # build a release, test it on a spare port, switch, check it
./rebuild.sh --rollback # back to the previous release
```

Each deploy builds a complete new release beside the live one, runs it on a spare port, and switches only if it answers. Then it checks the live port and the public address through nginx. Every check requires the new version and commit, and the smoke paths to answer. A failure at the live port rolls back automatically. The last line names what is live: `Deployed W1913 v0.17.1 (<commit>)`. `./rebuild.sh --help` lists the settings; DESIGN.md §3 "Deploying" explains the layout.

## Licence

- Code, documentation, and design: [MIT](LICENSE). The Inter typeface is under the SIL Open Font License ([apps/site/public/fonts/Inter-LICENSE.txt](apps/site/public/fonts/Inter-LICENSE.txt)).
- The published edition: [CC0 1.0](LICENSE-DATA). The 1913 text is in the US public domain; CC0 covers this project's tagging and corrections.

W1913 is independent of websters1913.com, Merriam-Webster, and every other dictionary site. Made in the [Metaincognita Workshop](https://metaincognita.com).
