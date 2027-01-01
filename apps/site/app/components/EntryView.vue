<script setup lang="ts">
// The entry page (DESIGN.md §4a, docs/ui/entry-phase1.html). The entry comes
// first in the DOM; the rail (on this page, neighbors) follows it and is
// moved to the left on wide screens with CSS only.
import config from "../../../../w1913.config";
import { entryPath, FILE_LIKE, RESERVED, slugify } from "../../shared/fold";
import { abbreviationsIn } from "../../shared/abbreviations";
import { prosodyOf } from "../../shared/prosody";
import { definedTermLd, ldScript } from "../../shared/structured";

interface Entry {
  id: string; anchor: string; headword: string; headword_marked: string | null; pos: string | null;
  pos_title: string | null; sounds: string | null; sounds_guess: number; clip: string | null; sense_count: number; meta_html: string; body_html: string;
}
interface Page {
  labels: { code: string; name: string }[];
  origins?: { code: string; name: string }[];
  slug: string; headword: string; entries: Entry[];
  neighbors: { slug: string; headword: string; current: boolean }[];
  backlinks: { slug: string; headword: string }[];
  listedUnder: { slug: string; headword: string }[];
  rhymes: { kind: "sound" | "spelling"; labelled: boolean; pos: string[]; sounds: string | null; total: number; words: { slug: string; headword: string; syllables: number | null }[] }[];
  essaysElsewhere: { id: number; slug: string; headword: string; anchor: string; html: string }[];
}

const props = defineProps<{ slug: string; reservedRoute: boolean }>();

// A request for a file the site does not have (/apple-touch-icon-precomposed.png,
// /wp-login.php) is not a word: answer 404 at once, without the redirect to a
// slug that a real word with stray punctuation gets.
if (FILE_LIKE.test(props.slug)) {
  throw createError({ statusCode: 404, statusMessage: "Not found", data: { word: "", suggestions: [] } });
}
// Canonical addresses: lower-case slugs; reserved words live under /w/.
const canonical = slugify(decodeURIComponent(props.slug));
const isReserved = RESERVED.has(canonical);
if (canonical && (canonical !== props.slug || isReserved !== props.reservedRoute)) {
  await navigateTo(entryPath(canonical), { redirectCode: 301 });
}

const route = useRoute();
const { data, error } = await useFetch<Page | { formOf: string; anchor?: string }>(`/_w/entry/${encodeURIComponent(canonical)}`, { key: `entry-${canonical}` });
// No answer at all (not a 404: no connection, on a device that keeps the
// dictionary): error.vue shows the word from the saved copy.
// ofetch words a request that got no response "<no response>"; a server's own error has a status line there.
if (import.meta.client && error.value && /<no response>/.test(error.value.message ?? "")) {
  throw createError({ statusCode: 503, statusMessage: "Offline", fatal: true, data: { word: canonical, suggestions: [], offline: true } });
}
if (error.value || !data.value) {
  // fatal: when this happens on a link followed inside the site (not a fresh page load), show the error page too.
  throw createError({
    fatal: true,
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: error.value?.statusMessage ?? "Not in this dictionary",
    data: (error.value?.data as { data?: unknown } | undefined)?.data ?? { word: canonical, suggestions: [] },
  });
}
if ("formOf" in data.value) {
  // A phrase (data 0.7) goes to its place in the Phrases list; an inflected form gets the "is a form of" note.
  const to = data.value.anchor ? { path: entryPath(data.value.formOf), hash: `#${data.value.anchor}` } : { path: entryPath(data.value.formOf), query: { from: canonical } };
  await navigateTo(to, { redirectCode: 302 });
}
const page = data.value as Page;
/** The inflected form that led here ("walked" for walk), shown as a note under the headword. */
const fromForm = computed(() => {
  const f = typeof route.query.from === "string" ? route.query.from.replace(/-/g, " ").slice(0, 40) : "";
  return f && slugify(f) !== page.slug ? f : "";
});

/** Visible marked form: stress marks as the printed accents, syllables as middle dots. */
function shownMarked(m: string | null, fallback: string) {
  if (!m) return fallback;
  return m.replace(/\*/g, "·").replace(/"/g, "″").replace(/`/g, "′");
}
/** Rhymes grouped by syllable count ("1 syllable", "2 syllables"; unknown last). */
function bySyllables(words: { slug: string; headword: string; syllables: number | null }[]) {
  const out: { label: string; words: typeof words }[] = [];
  for (const w of words) {
    const label = w.syllables ? `${w.syllables} ${w.syllables === 1 ? "syllable" : "syllables"}` : "Other";
    const g = out.find((x) => x.label === label);
    if (g) g.words.push(w); else out.push({ label, words: [w] });
  }
  return out;
}
// "On this page": each homograph, and its Phrases list when it has one (data 0.7).
const sections = computed(() =>
  page.entries.flatMap((e) => {
    const pos = e.pos ?? "entry";
    const own = { anchor: e.anchor, label: [pos, e.sense_count > 1 ? `${e.sense_count} senses` : ""].filter(Boolean).join(" · ") };
    const n = e.body_html.includes(`id="${e.anchor}-phrases"`) ? e.body_html.split('class="ci"').length - 1 : 0;
    return n ? [own, { anchor: `${e.anchor}-phrases`, label: `${n} ${n === 1 ? "phrase" : "phrases"}`, child: true }] : [own];
  }),
);
/**
 * Rule: a headword never breaks inside a word. Lines may break at spaces and
 * hyphens, so the size is fitted to the longest run without them; CSS takes
 * the smaller of the design size and the size at which that run fits the
 * entry column (DESIGN.md §4a type scale).
 */
const longestRun = (s: string) => Math.max(1, ...s.split(/[\s-]+/).map((w) => [...w].length));
const fit = (s: string) => ({ "--n": String(longestRun(s)) });

/** The page's distinct recordings, in entry order (shared/audio.ts). */
const clips = computed(() => [...new Set(page.entries.map((e) => e.clip).filter((c): c is string => !!c))]);
/** Entries that bring in a pronunciation the page's Say it does not play: the first with each further recording. */
const saidAnew = computed(() => new Set(clips.value.slice(1).map((c) => page.entries.find((e) => e.clip === c)!.id)));
const prosody = computed(() => Object.fromEntries(page.entries.map((e) => [e.id, prosodyOf(e.headword_marked)])));

// The key: every abbreviation decoded on this page, parts of speech included.
const hasUnusual = computed(() => page.entries.some((e) => e.body_html.includes('class="rare"')));
const abbreviations = computed(() => {
  const html = page.entries
    .map((e) => `${e.pos && e.pos_title ? `<abbr title="${e.pos_title}">${e.pos}</abbr>` : ""}${e.meta_html}${e.body_html}`)
    .join("");
  return abbreviationsIn(html);
});

// Many pages are pointed to by hundreds of entries; show the first ones.
const BACKLINKS_SHOWN = 60;
const showAllBacklinks = ref(false);
const backlinksShown = computed(() => (showAllBacklinks.value ? page.backlinks : page.backlinks.slice(0, BACKLINKS_SHOWN)));

const firstText = computed(() =>
  (page.entries[0]?.body_html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 155),
);
const url = `${config.site.url}${entryPath(page.slug)}`;
// "Report a typo": a new GitHub issue, already titled and pointing at this entry (corrections.json's review rule is in packages/data/src/corrections/README.md).
const typoUrl = `${config.site.repo}/issues/new?${new URLSearchParams({
  title: `Typo in “${page.headword}”`,
  labels: "typo",
  body: `Entry: ${url}\n\nThe text as it reads now:\n\n\nWhat it should say:\n\n\nHow you know (a page scan, another edition), if you can say:\n`,
}).toString()}`;
useSeoMeta({
  title: page.headword,
  description: () => `${page.headword}: ${firstText.value}`,
  ogTitle: `${page.headword} · ${config.site.name}`,
  ogDescription: () => firstText.value,
  ogUrl: url,
  // The word's own share image (server/routes/og/[file].get.ts, v0.18.0).
  ogImage: `${config.site.url}/og/${page.slug}.png`,
  ogImageAlt: () => `${page.headword}: ${firstText.value}`,
  twitterImage: `${config.site.url}/og/${page.slug}.png`,
});
const description = computed(() => `${page.headword}: ${firstText.value}`);
useSeoMeta({ twitterDescription: () => firstText.value, twitterTitle: `${page.headword} · ${config.site.name}` });
useHead({
  link: [{ rel: "canonical", href: url, key: "canonical" }],
  script: [ldScript(definedTermLd({ url, headword: page.headword, description: description.value, modified: useRuntimeConfig().public.buildDate as string }), "ld-page")],
});
</script>

<template>
  <div>
    <TrailNav :current="page.slug" :headword="page.headword" />
    <div class="cols">
      <article class="entry" data-lookup>
        <SearchBox size="bar" class="lookup" />
        <h1 class="hw" :style="fit(page.headword)">{{ page.headword }}</h1>
        <p v-if="fromForm" class="from" role="note"><i>{{ fromForm }}</i> is a form of <b>{{ page.headword }}</b>.</p>
        <div aria-hidden="true" class="bar" />
        <div class="tools">
          <!-- One button, in the voice chosen in Preferences. It plays the page's first recording; an entry said differently (record, the verb) has its own below. None: the device's voice. -->
          <SayIt :word="page.headword" :clip="clips[0] ?? null" :slug="page.slug" :source="page.entries.find((e) => e.clip)?.sounds_guess ?? 0" />
          <SaveButton :slug="page.slug" :headword="page.headword" />
          <AddToList :slug="page.slug" :headword="page.headword" />
          <CiteButton :slug="page.slug" :headword="page.headword" :path="entryPath(page.slug)" />
        </div>
        <p v-if="page.labels.length" class="m here">
          <span class="cap">Labels here</span>
          <NuxtLink v-for="l in page.labels" :key="l.code" :to="`/label/${l.code}`" class="chip">{{ l.name }}</NuxtLink>
        </p>
        <p v-if="page.origins?.length" class="m here">
          <span class="cap">From</span>
          <NuxtLink v-for="o in page.origins" :key="o.code" :to="`/origins/${o.code}`" class="chip">{{ o.name }}</NuxtLink>
        </p>
        <p v-if="page.entries.length > 1" class="m count">{{ page.entries.length }} entries</p>
        <section v-for="e in page.entries" :id="e.anchor" :key="e.id" class="sec" :aria-labelledby="`${e.anchor}-h`">
          <h2 :id="`${e.anchor}-h`" class="hh" :style="fit(shownMarked(e.headword_marked, e.headword))">
            <span aria-hidden="true">{{ shownMarked(e.headword_marked, e.headword) }}</span>
            <span class="vh">{{ e.headword }}</span>
            <abbr v-if="e.pos" :title="e.pos_title ?? undefined">{{ e.pos }}</abbr>
          </h2>
          <p v-if="prosody[e.id]" class="pros">
            <!-- A one-syllable word has nothing to divide: the diagram would only repeat the headword. -->
            <span v-if="prosody[e.id]!.syllables.length > 1" aria-hidden="true" class="syls">
              <template v-for="(s, i) in prosody[e.id]!.syllables" :key="i"><span v-if="i" class="dot">·</span><span :class="['syl', `s${s.stress}`]">{{ s.text }}</span></template>
            </span>
            <span class="pros-text">{{ prosody[e.id]!.summary }}</span>
            <span v-if="e.sounds" class="pros-text sounds"><HearIt v-if="e.clip && saidAnew.has(e.id)" :clip="e.clip" :word="e.headword" :slug="page.slug" :source="e.sounds_guess" /> sounds like <b class="sl">{{ e.sounds }}</b> <span v-if="e.sounds_guess === 1" class="src">(a guess from the spelling: <a href="/about#sounds" class="x">how</a>)</span><span v-else-if="e.sounds_guess === 2" class="src">(from a 1913 school dictionary: <a href="/about#school" class="x">how</a>)</span><span v-else class="src">(modern American, <a href="/about#sounds" class="x">CMU</a>)</span></span>
          </p>
          <p v-else-if="e.sounds" class="pros">
            <span class="pros-text sounds"><HearIt v-if="e.clip && saidAnew.has(e.id)" :clip="e.clip" :word="e.headword" :slug="page.slug" :source="e.sounds_guess" /> sounds like <b class="sl">{{ e.sounds }}</b> <span v-if="e.sounds_guess === 1" class="src">(a guess from the spelling: <a href="/about#sounds" class="x">how</a>)</span><span v-else-if="e.sounds_guess === 2" class="src">(from a 1913 school dictionary: <a href="/about#school" class="x">how</a>)</span><span v-else class="src">(modern American, <a href="/about#sounds" class="x">CMU</a>)</span></span>
          </p>
          <!-- Rendered at import from the edition (shared/render.ts); all text escaped there. -->
          <div v-html="e.meta_html" />
          <div v-html="e.body_html" />
        </section>

        <section v-if="page.rhymes.length" id="rhymes" class="sec more" aria-labelledby="rhymes-h">
          <h2 id="rhymes-h" class="hh small">Rhymes</h2>
          <div v-for="(g, i) in page.rhymes" :key="i" class="rgrp">
            <p v-if="g.kind === 'sound'" class="m">
              <template v-if="g.labelled"><b>{{ g.pos.join(", ") || page.headword }}</b><template v-if="g.sounds">, {{ g.sounds }}</template>: </template>
              {{ g.total.toLocaleString("en-US") }} {{ g.total === 1 ? "word" : "words" }} in this dictionary that rhyme in modern American pronunciation (<NuxtLink to="/about#sounds" class="x">CMU</NuxtLink>).
            </p>
            <p v-else class="m">
              <b>By spelling; these may not rhyme.</b> The pronunciation dictionary lacks {{ page.headword }}, so these are the
              {{ g.total.toLocaleString("en-US") }} {{ g.total === 1 ? "word" : "words" }} spelled the same from the 1913's stressed vowel on.
            </p>
            <dl class="rg">
              <div v-for="grp in bySyllables(g.words)" :key="grp.label">
                <dt class="cap">{{ grp.label }}</dt>
                <dd><ul class="back"><li v-for="w in grp.words" :key="w.slug"><NuxtLink :to="entryPath(w.slug)" class="x">{{ w.headword }}</NuxtLink></li></ul></dd>
              </div>
            </dl>
          </div>
          <p class="cmp"><NuxtLink :to="`/search?rhyme=${page.slug}`" class="t x">{{ page.rhymes.some((g) => g.total > g.words.length) ? "All the rhymes, filtered by rhythm →" : "Filter these by rhythm →" }}</NuxtLink></p>
        </section>

        <section v-if="page.essaysElsewhere.length" class="sec more" aria-labelledby="else-h">
          <h2 id="else-h" class="hh small">Essays that discuss {{ page.headword }}</h2>
          <p class="m">Printed under other entries, on how near-synonyms differ.</p>
          <div v-for="x in page.essaysElsewhere" :key="x.id" class="elsewhere">
            <!-- Rendered at import (shared/render.ts); text escaped there. -->
            <div v-html="x.html" />
            <p class="m">From the entry <NuxtLink :to="`${entryPath(x.slug)}#${x.anchor}-syn`" class="x">{{ x.headword }}</NuxtLink>.</p>
          </div>
        </section>

        <section v-if="page.listedUnder.length" class="sec more" aria-labelledby="under-h">
          <h2 id="under-h" class="hh small">Listed as a synonym under <span class="n">{{ page.listedUnder.length }}</span></h2>
          <p class="m">Entries whose synonym lists name {{ page.headword }}.</p>
          <ul class="back">
            <li v-for="b in page.listedUnder" :key="b.slug"><NuxtLink :to="entryPath(b.slug)" class="x">{{ b.headword }}</NuxtLink></li>
          </ul>
        </section>

        <section v-if="page.backlinks.length" class="sec more" aria-labelledby="back-h">
          <h2 id="back-h" class="hh small">Words that point here <span class="n">{{ page.backlinks.length }}</span></h2>
          <p class="m">Entries that say “See {{ page.headword }}”, “Cf. {{ page.headword }}”, or “Same as {{ page.headword }}”.</p>
          <ul class="back">
            <li v-for="b in backlinksShown" :key="b.slug"><NuxtLink :to="entryPath(b.slug)" class="x">{{ b.headword }}</NuxtLink></li>
          </ul>
          <button v-if="page.backlinks.length > BACKLINKS_SHOWN && !showAllBacklinks" type="button" class="btn btn-quiet all" @click="showAllBacklinks = true">
            Show all {{ page.backlinks.length }}
          </button>
        </section>

        <section v-if="abbreviations.length || hasUnusual" class="sec more" aria-labelledby="abbr-h">
          <h2 id="abbr-h" class="hh small">Key</h2>
          <p v-if="hasUnusual" class="m keyline">
            <span class="rare-sample" aria-hidden="true">word</span> A dashed underline marks a word that may need
            explaining (rare in the dictionary's own definitions, or one a short definition rests on): point at it, or tab to it, for its first sense.
          </p>
          <dl class="key">
            <div v-for="a in abbreviations" :key="a.abbr"><dt>{{ a.abbr }}</dt><dd>{{ a.meaning }}</dd></div>
          </dl>
        </section>
        <p class="m typo">
          Seen a typo? The text comes from a 1996 transcription and has some.
          <a :href="typoUrl" class="x">Report it</a>: a correction is made once it has been checked against a scan of the printed page.
        </p>
      </article>
      <EntryRail class="side" :sections="sections" :neighbors="page.neighbors" />
    </div>
  </div>
</template>

<style scoped>
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; margin: 0 0 16px; }
.tools :deep(.say) { margin: 0; }
.here { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 0; margin-top: 16px; }
.here .cap { margin-right: 10px; }
.here + .here { margin-top: 6px; }
.typo { margin-top: 40px; padding-top: 16px; border-top: 1px solid var(--ln); font-size: 14px; }
.from { margin: 12px 0 0; font-size: 18px; color: var(--mu); }
.from b { color: var(--fg); }
.lookup { margin: 0 0 40px; }
.cols { display: flex; flex-wrap: wrap; gap: 48px; margin-top: 28px; }
.entry { flex: 999 1 560px; min-width: 0; max-width: 860px; }
.side { flex: 0 1 220px; }
@media (min-width: 900px) { .side { order: -1; } }
.entry { container-type: inline-size; }
/* 0.62em is a safe average width for Inter Bold with this tracking (wide
   letters like m and w included); see the rule above fit(). */
.hw { margin: 0; font-size: min(clamp(56px, 11vw, 160px), calc(100cqi / (var(--n, 8) * 0.62))); line-height: .95; font-weight: 700; letter-spacing: -.045em; overflow-wrap: normal; hyphens: none; }
.hh { font-size: min(32px, calc(100cqi / (var(--n, 8) * 0.6))); overflow-wrap: normal; hyphens: none; }
.bar { width: 96px; height: 8px; background: var(--ac); margin: 28px 0 20px; }
.count { margin: 0; }
.pros { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin: 10px 0 0; }
.syls { font-size: 20px; letter-spacing: .01em; }
.dot { margin: 0 6px; color: var(--mu); }
.syl.s0 { color: var(--mu); }
.syl.s1 { color: var(--fg); font-weight: 700; box-shadow: inset 0 -3px 0 var(--ac); }
.syl.s2 { color: var(--fg); font-weight: 500; box-shadow: inset 0 -1px 0 var(--mu); }
.pros-text { font-size: 14px; color: var(--mu); }
.sl { color: var(--fg); font-weight: 700; letter-spacing: .02em; }
.more { margin-top: 56px; }
.rgrp + .rgrp { margin-top: 24px; }
.rg { margin: 12px 0 0; }
.rg > div + div { margin-top: 10px; }
.rg dt { margin: 0; }
.rg dd { margin: 0; }
.rg .back { margin-top: 4px; }
.cmp { margin: 12px 0 0; font-size: 15px; }
.small { font-size: 22px; }
.n { font-size: 15px; font-weight: 400; color: var(--mu); margin-left: 8px; }
.back { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 20px; font-size: 18px; line-height: 1.8; }
.all { margin-top: 16px; }
.keyline { display: flex; gap: 12px; align-items: baseline; }
.rare-sample { color: var(--fg); border-bottom: 1px dashed var(--ac); }
.key { margin: 16px 0 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px 24px; font-size: 15px; }
.key div { display: flex; gap: 10px; }
.key dt { font-weight: 700; min-width: 56px; }
.key dd { margin: 0; color: var(--mu); }
.elsewhere { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--ln); }
/* Phones: the first sense should be on the first screen. The lookup bar, the
   headword, the accent bar and the tools are tightened, and the tools share
   one row (Say it, Save, Lists, Copy). */
@media (max-width: 560px) {
  .cols { margin-top: 16px; }
  .lookup { margin-bottom: 20px; }
  .hw { font-size: min(44px, calc(100cqi / (var(--n, 8) * 0.62))); }
  .bar { height: 6px; margin: 14px 0 12px; }
  .tools { gap: 6px; margin-bottom: 8px; }
  .tools :deep(.btn) { padding: 0 8px; gap: 5px; font-size: 13px; }
  .tools :deep(.sayb) { font-size: 13px; }
  .tools :deep(.say) { gap: 0; }
  .entry > .sec:first-of-type { margin-top: 16px; padding-top: 16px; }
  .hh { font-size: min(26px, calc(100cqi / (var(--n, 8) * 0.6))); }
}
</style>
