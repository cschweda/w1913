// /w/go?q=word: the browser search-engine entry point (public/opensearch.xml).
// An exact headword goes straight to its page; anything else to the closest page.
// (The site's own search box asks /_w/go instead: this address also matches
// the page route /w/<slug>, so a link followed inside the site would open
// the entry for "go".)
import { entryPath } from "../../../shared/fold.ts";
import { closestSlug } from "../../utils/lookup";

export default defineEventHandler((event) => {
  const q = String(getQuery(event).q ?? "").trim().slice(0, 60);
  if (!q) return sendRedirect(event, "/", 302);
  return sendRedirect(event, entryPath(closestSlug(q) || "a"), 302);
});
