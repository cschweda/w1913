// /_w/go?q=text: where the Look up button and Enter lead (v0.18.0): the path
// of the closest page for free text, by the same rule as /w/go
// (server/utils/lookup.ts, closestSlug). The search box asks this and then
// goes there itself.
import config from "../../../../../w1913.config.ts";
import { entryPath } from "../../../shared/fold.ts";
import { closestSlug } from "../../utils/lookup";

export default defineEventHandler((event) => {
  const q = String(getQuery(event).q ?? "").trim().slice(0, 60);
  setHeader(event, "cache-control", `public, max-age=${config.cache.suggestSeconds}`);
  return { path: q ? entryPath(closestSlug(q) || "a") : "/" };
});
