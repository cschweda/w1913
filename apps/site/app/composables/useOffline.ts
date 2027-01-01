// Offline use (v0.18.0, DESIGN.md §4 "Deferred" until now): a visitor may
// keep the dictionary on their device. Nothing happens until they ask.
//
// "Keep" registers the service worker (public/sw.js) and saves, in the
// browser's Cache Storage:
//   - the dictionary as its static shards (/data/<edition>/<prefix>.json,
//     the same public files other programs use; about 25 MB), and the
//     period check's word lists;
//   - the site's own files (scripts, styles, fonts) and its application
//     shell (/w/shell), so a page can open with no network.
// Offline, a word's page shows its senses and phrases from the shards
// (packages/lookup); quotations, etymologies, synonyms and search need the
// network. "Remove" unregisters the worker and deletes every cache.
import config from "../../../../w1913.config";
import { createShardedLookup, type LookupShard } from "../../../../packages/lookup/src/index.ts";

const FLAG = "w1913-offline";
const DATA = "w1913-data-v1";
const ASSETS = "w1913-assets-v1";
const SHELL = "/w/shell";
/** One page of each kind, so every route's script is loaded (and so saved). */
const ROUTES = ["/", "/sublime", "/w/check", "/search", "/label", "/label/obs", "/origins", "/origins/latin", "/author", "/author/shakespeare", "/check", "/cards", "/synonyms", "/synonyms/compare", "/saved", "/about", "/about/privacy", "/about/preferences"];

interface Flag { edition: string; build: string; saved: string }
const readFlag = (): Flag | null => {
  try {
    const f = JSON.parse(localStorage.getItem(FLAG) ?? "null") as Flag | null;
    return f && typeof f.edition === "string" ? f : null;
  } catch {
    return null;
  }
};

/** In batches of `n`, so 380 small files do not all start at once. */
async function inBatches<T>(items: T[], n: number, run: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += n) await Promise.all(items.slice(i, i + n).map(run));
}

let lookup: ReturnType<typeof createShardedLookup> | null = null;
/** Look words up in the static shards: from the saved copy when there is one (the service worker answers), else the network. */
export function shardLookup() {
  lookup ??= createShardedLookup(async (prefix) => {
    const res = await fetch(`/data/${config.edition.version}/${prefix}.json`);
    return res.ok ? ((await res.json()) as LookupShard) : null;
  });
  return lookup;
}

export function useOffline() {
  const supported = useState("offline-supported", () => false);
  /** "off", "saving", "on", or "error". */
  const state = useState<"off" | "saving" | "on" | "error">("offline-state", () => "off");
  const progress = useState("offline-progress", () => ({ done: 0, total: 0 }));
  const message = useState("offline-message", () => "");
  /** Set when the saved copy has just been refreshed after a release: the layout shows it once (v0.21.2). */
  const updated = useState("offline-updated", () => "");
  const build = useRuntimeConfig().app.buildId as string;
  // Read here, not later: after an await a composable has lost its place.
  const version = useRuntimeConfig().public.version as string;

  /** The site's own files: the shell, everything it names, everything this page has loaded, and the fonts and icons. */
  async function saveApp() {
    const cache = await caches.open(ASSETS);
    const shell = await fetch(SHELL, { cache: "reload" });
    if (!shell.ok) throw new Error("The application shell could not be fetched.");
    const html = await shell.clone().text();
    await cache.put(SHELL, shell);
    // Load every route's script, so the list below includes them.
    await Promise.all(ROUTES.map((r) => preloadRouteComponents(r).catch(() => {})));
    const urls = new Set<string>(["/fonts/InterVariable-4.1-latin.woff2", "/fonts/InterVariable-Italic-4.1-latin.woff2", "/favicon.svg", "/icon-192.png", "/manifest.webmanifest"]);
    for (const m of html.matchAll(/["'](\/_nuxt\/[^"'?#]+)["']/g)) urls.add(m[1]!);
    for (const el of document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>("script[src^='/_nuxt/'], link[href^='/_nuxt/']")) urls.add(new URL("src" in el ? el.src : el.href).pathname);
    for (const e of performance.getEntriesByType("resource")) {
      const u = new URL(e.name, location.origin);
      if (u.origin === location.origin && u.pathname.startsWith("/_nuxt/")) urls.add(u.pathname);
    }
    await inBatches([...urls], 8, async (u) => { if (!(await cache.match(u))) await cache.add(u).catch(() => {}); });
  }

  /** The dictionary: every shard of the pinned edition and the period check's lists; other editions' files are dropped. */
  async function saveData() {
    const ed = config.edition.version;
    const cache = await caches.open(DATA);
    const index = (await (await fetch(`/data/${ed}/index.json`)).json()) as { prefixes: string[] };
    const urls = [`/data/${ed}/index.json`, ...index.prefixes.map((p) => `/data/${ed}/${p}.json`), `/_w/words?v=${ed}`, `/_w/words?v=${ed}&set=dated`];
    progress.value = { done: 0, total: urls.length };
    await inBatches(urls, 6, async (u) => {
      if (!(await cache.match(u))) await cache.add(u);
      progress.value = { ...progress.value, done: progress.value.done + 1 };
    });
    const keep = new Set(urls.map((u) => new URL(u, location.origin).href));
    for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
  }

  async function keep() {
    if (!supported.value || state.value === "saving") return;
    state.value = "saving";
    message.value = "";
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      await saveData();
      await saveApp();
      // Ask the browser not to clear the copy when space runs short (it may say no).
      await navigator.storage?.persist?.().catch(() => false);
      localStorage.setItem(FLAG, JSON.stringify({ edition: config.edition.version, build, saved: new Date().toISOString() } satisfies Flag));
      state.value = "on";
      message.value = "The dictionary is on this device. Words now open without a connection.";
      track("Save on this device");
    } catch (err) {
      state.value = "error";
      message.value = `Could not finish saving (${(err as Error).message}). Check the connection and try again.`;
    }
  }

  async function remove() {
    if (!supported.value) return;
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const n of await caches.keys()) if (n.startsWith("w1913-")) await caches.delete(n);
    localStorage.removeItem(FLAG);
    state.value = "off";
    progress.value = { done: 0, total: 0 };
    message.value = "Removed the copy from this device.";
  }

  onMounted(() => {
    supported.value = "serviceWorker" in navigator && "caches" in window && window.isSecureContext;
    if (!supported.value) return;
    const flag = readFlag();
    if (!flag || state.value !== "off") return;
    state.value = "on";
    // A new release or edition since the copy was saved: refresh it quietly while there is a network.
    if (navigator.onLine && (flag.build !== build || flag.edition !== config.edition.version)) {
      void (async () => {
        try {
          if (flag.edition !== config.edition.version) await saveData();
          await caches.delete(ASSETS);
          await saveApp();
          localStorage.setItem(FLAG, JSON.stringify({ edition: config.edition.version, build, saved: new Date().toISOString() } satisfies Flag));
          updated.value = flag.edition !== config.edition.version
            ? `The copy kept on this device has been updated: W1913 ${version}, with a newer edition of the dictionary (${config.edition.version}).`
            : `The copy kept on this device has been updated to W1913 ${version}.`;
        } catch {
          // Still offline-capable with the older copy; the next visit tries again.
        }
      })();
    }
  });

  return { supported, state, progress, message, updated, keep, remove };
}
