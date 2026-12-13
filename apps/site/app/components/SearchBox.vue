<script setup lang="ts">
// One-step lookup (DESIGN.md §4): a combobox over headwords and variants.
// "/" or Cmd/Ctrl-K focuses it. Enter on free text goes to the closest page.
import config from "../../../../w1913.config";
import { entryPath, slugify } from "../../shared/fold";

interface Item { label: string; slug: string; anchor?: string }

// "hero" fills the home page; "bar" heads the main column of every other page.
const props = withDefaults(defineProps<{ size?: "hero" | "bar"; autofocus?: boolean }>(), { size: "bar", autofocus: false });
const selected = ref<Item | undefined>(undefined);

// The home page offers every kind of search the search page has (v0.21.1).
// It always starts on "A word": the one-step lookup. The others go to /search.
const MODES = [
  { id: "word", label: "A word", param: "", placeholder: "Enter word here", hint: "" },
  { id: "meaning", label: "By meaning", param: "m", placeholder: "describe it", hint: "Describe the thing in your own words; a language model finds the definitions nearest in meaning." },
  { id: "defs", label: "Words in definitions", param: "q", placeholder: "walk idly", hint: "Entries whose definitions use these words." },
  { id: "like", label: "Synonyms of a word", param: "like", placeholder: "lofty", hint: "The words the dictionary lists as synonyms of this one." },
  { id: "rhyme", label: "Rhymes for a word", param: "rhyme", placeholder: "night", hint: "Words that rhyme with this one, in modern American pronunciation." },
  { id: "pattern", label: "Letters and patterns", param: "pattern", placeholder: "s?bl*", hint: "? stands for one letter and * for any number; letters alone are rearranged." },
  { id: "quotes", label: "Words in quotations", param: "q", placeholder: "sleep", hint: "The quotations the dictionary uses to show words in use." },
] as const;
type ModeId = (typeof MODES)[number]["id"];
const mode = ref<ModeId>("word");
const current = computed(() => MODES.find((m) => m.id === mode.value)!);

const term = ref("");
const items = ref<Item[]>([]);
const loading = ref(false);
let seq = 0;

let timer: ReturnType<typeof setTimeout> | undefined;
watch(term, (q) => {
  clearTimeout(timer);
  timer = setTimeout(() => fetchSuggestions(q), config.features.suggestDelayMs);
});

watch(mode, () => { seq++; items.value = []; focusInput(); });

async function fetchSuggestions(q: string) {
  const mine = ++seq;
  // Headwords are suggested only when a word is being looked up.
  if (!q.trim() || mode.value !== "word") { items.value = []; return; }
  loading.value = true;
  try {
    const rows = await $fetch<{ form: string; slug: string; anchor?: string }[]>("/_w/suggest", { query: { q } });
    if (mine === seq) items.value = rows.map((r) => ({ label: r.form, slug: r.slug, anchor: r.anchor }));
  } catch {
    // No connection: headwords from the copy saved on this device, if there is one (useOffline.ts).
    const rows = await shardLookup().suggest(q, config.features.suggestions).catch(() => []);
    if (mine === seq) items.value = rows.map((r) => ({ label: r.headword, slug: r.slug }));
  } finally {
    if (mine === seq) loading.value = false;
  }
}

async function go(item: Item | undefined) {
  if (!item) return;
  selected.value = undefined;
  term.value = "";
  items.value = [];
  track("Search", { kind: "word" });
  await navigateTo(item.anchor ? { path: entryPath(item.slug), hash: `#${item.anchor}` } : entryPath(item.slug));
}

async function freeText(q: string) {
  const text = q.trim();
  if (!text) return;
  term.value = "";
  items.value = [];
  if (mode.value !== "word") {
    await navigateTo({ path: "/search", query: { [current.value.param]: text, ...(mode.value === "quotes" ? { in: "quotes" } : {}) } });
    return;
  }
  track("Search", { kind: "word" });
  // The server says which page is closest (/_w/go). Fixed in v0.18.0: this
  // used to follow /w/go inside the site, which the router reads as the
  // entry for "go", so Enter and the Look up button opened "Go".
  // With no connection, the word's own address; the saved copy resolves it.
  let path = entryPath(slugify(text) || "a");
  try {
    path = (await $fetch<{ path: string }>("/_w/go", { query: { q: text } })).path;
  } catch {
    // Keep the word's own address.
  }
  await navigateTo(path);
}

async function clear() {
  seq++;
  clearTimeout(timer);
  term.value = "";
  items.value = [];
  selected.value = undefined;
  await nextTick();
  // The combobox keeps its own copy of the text; empty the element too and
  // tell it, so the field shows what the state says.
  const el = document.getElementById("lookup") as HTMLInputElement | null;
  if (el && el.value) {
    el.value = "";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  focusInput();
}

function focusInput() {
  const el = document.getElementById("lookup");
  el?.focus();
}
defineShortcuts({ "/": focusInput, meta_k: focusInput });
onMounted(() => {
  if (props.autofocus) focusInput();
});

// Sizes are set in the scoped CSS below (Nuxt UI's own size classes would
// otherwise win); these only clear its default chrome.
const inputClass = "px-0 rounded-none border-b-2 border-[var(--fg)] text-[var(--fg)] placeholder:text-[var(--mu)]";
const itemClass = computed(() => (props.size === "hero" ? "rounded-none text-xl py-2" : "rounded-none text-lg"));
</script>

<template>
  <form role="search" :class="['box', size === 'hero' ? 'is-hero' : 'is-bar']" @submit.prevent="freeText(term)">
    <h1 v-if="size === 'hero'" class="ask"><label for="lookup">Look up any word in the 1913 Webster's Dictionary</label></h1>
    <label v-else for="lookup" class="cap lbl">Look up a word</label>
    <fieldset v-if="size === 'hero'" class="modes">
      <legend class="vh">Search for</legend>
      <label v-for="m in MODES" :key="m.id"><input v-model="mode" type="radio" name="lookup-mode" :value="m.id" /> {{ m.label }}</label>
    </fieldset>
    <div class="row">
    <UInputMenu
      id="lookup"
      v-model="selected"
      v-model:search-term="term"
      :items="items"
      :loading="loading"
      ignore-filter
      :create-item="items.length ? false : { position: 'bottom', when: 'always' }"
      variant="none"
      :placeholder="size === 'hero' ? current.placeholder : 'another word'"
      class="field"
      :ui="{ root: 'w-full', base: inputClass, content: 'rounded-none border border-[var(--fg)] bg-[var(--bg)]', item: itemClass }"
      :reset-search-term-on-blur="false"
      :trailing="false"
      autocomplete="off"
      @update:model-value="(v: Item | undefined) => go(v)"
      @create="freeText"
    >
      <template #empty>
        <span class="cap">Type a word</span>
      </template>
    </UInputMenu>
    <button type="submit" class="btn go">{{ mode === "word" ? "Look up" : "Search" }}</button>
    <button v-if="term" type="button" class="btn clear" @click="clear">Clear<span class="vh"> the search</span></button>
    </div>
    <!-- The home page says how to look a word up in its three steps below, so the large field stands alone (v0.18.1). -->
    <p v-if="size === 'hero'" class="mhint" role="status">{{ current.hint }}</p>
    <p v-if="size !== 'hero'" class="hint" aria-hidden="true">Press <kbd>/</kbd> or <kbd>Ctrl K</kbd> to look up from anywhere</p>
  </form>
</template>

<style scoped>
.box { margin: 0; }
.lbl { display: block; margin-bottom: 4px; }
.row { display: flex; align-items: center; gap: 16px; }
.field { display: flex; width: 100%; flex: 1; min-width: 0; }
.clear { flex: none; }
.go { flex: none; background: var(--ac); color: var(--on); border-color: var(--ac); font-weight: 700; }
.go:hover { background: transparent; color: var(--ac); }
.is-hero .clear, .is-hero .go { min-height: 60px; padding: 0 26px; font-size: 20px; }
.modes { display: flex; flex-wrap: wrap; gap: 6px 24px; border: 0; padding: 0; margin: 0 0 clamp(10px, 2vh, 22px); font-size: 17px; }
.modes label { display: inline-flex; align-items: center; gap: 8px; min-height: 32px; }
.modes label { white-space: nowrap; }
/* More specific than the rule below that makes the text field fill its row. */
.box .modes input { accent-color: var(--ac); width: 18px; height: 18px; flex: none; }
/* Always there, so choosing a kind of search does not move the page. */
.mhint { margin: 10px 0 0; min-height: 1.5em; font-size: 15px; color: var(--mu); }
.ask { margin: 0 0 clamp(12px, 2.4vh, 28px); font-size: clamp(24px, 3.4vw, 40px); font-weight: 700; letter-spacing: -.02em; line-height: 1.15; }
@media (max-width: 560px) { .row { flex-wrap: wrap; } .is-hero .field { flex-basis: 100%; } }
/* On a phone the bar is one compact row (field and button side by side), so
   the entry below starts sooner; Clear, when there is text, wraps under it. */
@media (max-width: 560px) {
  .is-bar .row { gap: 10px; }
  .is-bar .row { flex-wrap: nowrap; }
  .is-bar .field { flex: 1 1 0; width: 0; }
  .is-bar .clear { padding: 0 10px; }
  .is-bar :deep(input) { height: 48px; font-size: 20px; }
  .is-bar .go { padding: 0 12px; }
}
/* The keyboard hint is for keyboards: not shown where there is no hover (touch screens) or on a phone-width screen. */
@media (hover: none), (max-width: 560px) { .is-bar .hint { display: none; } }
.box :deep(input) { width: 100%; }
/* Focus is shown on the field's own rule, not by a box round it (v0.18.1): the
   rule turns the accent colour and doubles in weight. The site's usual
   outline (main.css) would frame the whole field, which on the home page
   has focus from the moment it loads. */
.box :deep(input:focus), .box :deep(input:focus-visible) { outline: none; border-bottom-color: var(--ac); box-shadow: 0 2px 0 0 var(--ac); }
.is-bar { max-width: 860px; }
.is-hero :deep(input) { height: auto; padding-top: 4px; padding-bottom: 8px; font-size: clamp(40px, 8vw, 104px); font-weight: 700; letter-spacing: -.045em; line-height: 1.05; }
.is-bar :deep(input) { height: 56px; font-size: clamp(22px, 3vw, 30px); font-weight: 700; letter-spacing: -.02em; }
.box :deep(input::placeholder) { font-weight: 400; color: var(--mu); opacity: 1; }
/* The home page's prompt is a whisper for first-time visitors: the label and hint
   below carry the instructions, so it can sit far back. */
.is-hero :deep(input::placeholder) { opacity: .28; }
.hint { margin: 8px 0 0; font-size: 13px; color: var(--mu); }
kbd { font: inherit; font-weight: 700; color: var(--fg); padding: 0 6px; border: 1px solid var(--mu); }
</style>
