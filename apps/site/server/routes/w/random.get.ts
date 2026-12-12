// /w/random: go to a word at random (v0.18.0). One of the card-worthy
// entries (not a bare cross-reference), so the page it opens has something
// to read. Never cached: every visit is a new word.
import { entryPath } from "../../../shared/fold";

export default defineEventHandler((event) => {
  const row = useDb().prepare("SELECT slug FROM entries WHERE rowid = (SELECT rowid FROM entries WHERE card_ok = 1 ORDER BY random() LIMIT 1)").get() as { slug: string } | undefined;
  setHeader(event, "cache-control", "no-store");
  setHeader(event, "x-robots-tag", "noindex");
  return sendRedirect(event, row ? entryPath(row.slug) : "/", 302);
});
