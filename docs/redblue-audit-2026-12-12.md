# Red/blue team audit, 12 December 2026

**Version audited:** W1913 0.18.0 (unreleased; branch `improvements-and-features`), as a production build run locally (`node .output/server/index.mjs`), with read-only checks of the live site's headers and of the repository's settings on GitHub.

**Method.** A red team took four areas in turn and tried to break each: the server and its routes, the pages in the browser, the supply chain and the deploy, and privacy. Every probe was a real request or a real page load, and its result is recorded below. A blue team then fixed what could be fixed in the code, re-ran the attack that had worked, and wrote down what is left for the maintainer (settings that live in GitHub, Forge or nginx and cannot be changed from the repository).

**Result.** One High, three Medium and four Low findings. Six are fixed in 0.18.0, one is accepted with its reason, and one is for the maintainer. Nothing found let a visitor read or change anything they should not: the site is read-only, holds no accounts and no personal data, and its database is opened read-only.

## Findings

| | Severity | Finding | Mitigation | Status |
|---|---|---|---|---|
| R1 | High | **One client could stall the site.** The database is read synchronously, so 400 heavy searches sent 40 at a time (`/_w/search?q=a&page=N`) made an ordinary entry page take 7.2–7.9 s for everyone, for as long as the flood lasted. Nothing limited requests: the nginx rate limit was planned and never applied. | A limit per client inside the site (`apps/site/shared/ratelimit.ts`, `server/middleware/1.guard.ts`): searches, card decks and share images get a burst of 12 and then two a second; everything else a burst of 240 and then 40 a second. Past it, `429` with `Retry-After`. The same flood afterwards: 371 of 400 refused, and entry pages back to 5 ms within a second. | Fixed |
| S1 | Medium | **The day's own dependency update installed brand-new releases.** `pnpm update` had pulled in 139 package versions published in the previous seven days (some hours old), the window in which poisoned releases are usually caught. | `minimumReleaseAge: 10080` (seven days) in `pnpm-workspace.yaml`; pnpm now refuses younger versions, in the lockfile too. The update was redone from the committed lockfile under that rule. `pnpm audit`: no known vulnerabilities. | Fixed |
| S2 | Medium | **GitHub actions were named by tag** (`actions/checkout@v7`) in the workflow that deploys. A tag can be moved to other code. | Every action in `deploy.yml` and `ci.yml` is pinned to a commit, with its version beside it. Dependabot proposes updates monthly (`.github/dependabot.yml`). | Fixed |
| C1 | Medium | **The content-security policy allowed any inline script** (`'unsafe-inline'`), so it would not have stopped an injected `<script>` if one ever got into a page. | The policy now allows scripts from this origin only, plus the SHA-256 of each inline script Nuxt itself puts in that page (`server/plugins/response.ts`). Checked in Chrome: an injected inline script and an injected `onerror` handler were both blocked; the site, the offline shell and the service worker ran with no violation. | Fixed |
| S3 | Medium | **Nothing protects release tags or `main`.** The repository has no rulesets, so any account or token that can push can push a `vX.Y.Z` tag, which deploys. Dependabot security updates are off. | For the maintainer, in GitHub settings: a tag ruleset for `v*` and a branch ruleset for `main` (restrict who can create or update them), a required reviewer on the `production` environment, Dependabot security updates on, and private vulnerability reporting on (`SECURITY.md` now points to it). | Maintainer |
| R2 | Low | An address that is not valid percent-encoding (`/%E0%A4%A`) answered `500`. No stack trace or path leaked. | Answered `400` before any work is done. | Fixed |
| R3 | Low | `HEAD` requests to `/healthz`, `/llms.txt` and every other server route answered `404` (on the live site too), so an uptime monitor or link checker that asks with `HEAD` saw a healthy site as broken. | `HEAD` is answered like `GET`, without the body. | Fixed |
| S4 | Low | Share images add a native binary (`@resvg/resvg-js`) to the server process. | Accepted. It is given only SVG the site builds itself, with the dictionary's text escaped; it loads two font files by path and no system fonts; if it fails to load, the general image is served instead. Images are rate-limited (R1) and at most 300 are kept in memory. The two Inter TTF files are from the Inter 4.1 release (SHA-256 `40d692fc…7ebe0c82` Regular, `28831609…db01947f` Bold). | Accepted |

## What was attacked and held

**The server and its routes.**

- *Injection.* SQL, FTS5 and GLOB syntax in every parameter (`q`, `pattern`, `like`, `rhyme`, `author`, `deck`, `set`, `w`, route parameters): every query is parameterised; search words are quoted one by one; folding removes GLOB's brackets; unknown codes are 404.
- *Path traversal.* `..%2F` and encoded dots against `/sitemaps/`, `/og/`, `/data/0.7/`, `/fonts/` and `/_nuxt/`, and requests for `/.env` and `/.git/config`: all 404.
- *Redirects.* `/w/go?q=//evil.example`, `?q=https://evil.example/x`, `//evil.example/%2e%2e` and a CRLF in a path: every redirect stays on the site (the target is always a slug).
- *Host header.* A forged `Host` and `X-Forwarded-Host`: the feed, the sitemap and the canonical links are built from the configured address and never reflect it.
- *Cost.* Unbounded pages (`page=999999999`, `page=-5`, `page=1e9`), 400-word queries, wildcard-heavy patterns, 500 words to compare, a 100,000-character parameter: every input is cut to a fixed length, pages are capped, and the dearest single request measured 0.19 s. (What many of them at once did is R1.)
- *Other methods and odd keys.* `POST`, `PUT`, `DELETE`, `OPTIONS`, `TRACE`, `PATCH` are 404; `q[]=`, `q[__proto__]=`, `/label/constructor`, `/author/__proto__` do nothing.
- *Errors.* No error page shows a stack trace or a file path.

**The pages in the browser.**

- *Reflected script.* A `<script>` and an `<img onerror>` payload in 13 parameters and paths, including one meant to break out of the page's JSON state: none comes back unescaped.
- *Stored HTML.* Entries and search snippets are the only HTML inserted as HTML; both are built on the server from the dictionary's text, escaped (tests cover it).
- *Imported files.* A saved-words file is checked field by field: slugs must have the site's slug form, lengths are capped, everything is shown as text.
- *The service worker* (only for visitors who ask for the offline copy) answers same-origin `GET` requests only and keeps only successful same-origin responses.
- *Framing.* `frame-ancestors 'self'` from the site and `X-Frame-Options` from nginx.

**The supply chain and the deploy.**

- The deploy secret is read only by the deploy job's own `curl` step; no third-party action runs in that job. Both workflows have `contents: read` only; CI runs on `pull_request`, never `pull_request_target`, and has no secrets.
- A tag deploys only if it is the tip of `main` and matches `package.json`. The production server listens on 127.0.0.1 only, so the client address nginx passes cannot be forged from outside.
- `pnpm audit`: no known vulnerabilities. Secret scanning and push protection are on.

**Privacy.**

- The live pages load nothing from another host (scripts, fonts, images, analytics: none), and the policy's `connect-src 'self'` would block it.
- Searches are in addresses; nginx's access log is off and the site logs no requests.
- New in this version, and now said on the About page: the rate limit keeps each client's address (IPv4, or the /64 of an IPv6 address) and a count in memory, never what was asked, never on disk, at most 50,000 at once.
- "Report a typo" sends the entry's address to GitHub only when it is clicked.

## Left open

- **S3**, above. Applied on 12 December: a branch ruleset for `main` (no force-push, no deletion), a tag ruleset for `v*` (a release tag cannot be moved or deleted), the `production` environment limited to `v*` tags, Dependabot alerts and security updates, and private vulnerability reporting. **Still open:** a token that can push can still create a *new* tag, which deploys; a required reviewer on `production` would close that, and was left off because every release would then wait for a click.
- **Many clients at once.** R1's limit is per client. A flood from many addresses is for nginx (`limit_req`, in `docs/nginx-site.conf`, proposed and not applied) or a CDN in front.
- **`style-src 'unsafe-inline'`** stays: the pages set a few CSS variables in `style` attributes. An injected style can restyle a page but cannot run code or load anything from elsewhere.
- **HSTS** is new in this version (two years, this hostname only). It is correct for a site that is HTTPS only, and it cannot be taken back quickly: browsers that have seen it will refuse plain HTTP for two years. It is sent only when the request is for `w1913.com` (`server/middleware/2.hsts.ts`), so a production build tried over HTTPS on a developer's own machine cannot make that browser refuse plain HTTP for `localhost`.

## How to repeat it

```bash
pnpm --filter @w1913/site run build
W1913_DB_PATH="$PWD/cache/db/w1913.sqlite" PORT=3913 node apps/site/.output/server/index.mjs &
pnpm smoke                                   # the routes, headers and refusals, 56 checks
# R1: the flood, then an ordinary page
seq 1 400 | xargs -P 40 -I{} curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3913/_w/search?q=a&page={}" | sort | uniq -c
curl -s -o /dev/null -w "%{time_total}s\n" http://localhost:3913/sublime
```
