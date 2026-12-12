// /og/<slug>.png: the share image for a word's page (v0.18.0), named in the
// page's og:image. The word, its part of speech and its first definition
// (the definition only: the card text the import already keeps). A slug
// that is not a page is 404; if the image cannot be rendered on this
// machine the request is sent to the site's own image.
import config from "../../../../../w1913.config.ts";
import type { Card } from "../../../shared/cards";
import { shareCardPng } from "../../utils/sharecard";

export default defineEventHandler(async (event) => {
  const m = /^([a-z0-9][a-z0-9-]{0,80})\.png$/.exec(getRouterParam(event, "file") ?? "");
  if (!m) throw createError({ statusCode: 404, statusMessage: "Not found" });
  const row = useDb()
    .prepare("SELECT headword, pos, card_json, first_sense FROM entries WHERE slug = ? ORDER BY ord LIMIT 1")
    .get(m[1]) as { headword: string; pos: string | null; card_json: string; first_sense: string } | undefined;
  if (!row) throw createError({ statusCode: 404, statusMessage: "Not found" });
  const definition = (JSON.parse(row.card_json) as Pick<Card, "senses">).senses[0] || row.first_sense;
  const png = await shareCardPng(m[1]!, { headword: row.headword, pos: row.pos, definition, site: new URL(config.site.url).host });
  if (!png) return sendRedirect(event, "/og-image.png", 302);
  setHeader(event, "content-type", "image/png");
  setHeader(event, "cache-control", "public, max-age=86400");
  return png;
});
