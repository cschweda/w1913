// /w/open: open the dictionary anywhere (v0.18.1). Goes to the reading page
// (/open/<headword>) at a headword chosen at random, every headword equally
// likely, as when a book falls open. Never cached: each visit is a new place.
import { anywhere } from "../../../shared/reader";

export default defineEventHandler((event) => {
  const slug = anywhere(useDb());
  setHeader(event, "cache-control", "no-store");
  setHeader(event, "x-robots-tag", "noindex");
  return sendRedirect(event, slug ? `/open/${slug}` : "/", 302);
});
