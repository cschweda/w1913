// One origin's pages, in edition order, paginated: /_w/origin/icelandic?page=N.
import config from "../../../../../../w1913.config.ts";

export default defineEventHandler((event) => {
  const code = getRouterParam(event, "code") ?? "";
  const db = useDb();
  const origin = db.prepare("SELECT code, name, abbr, pages FROM origins WHERE code = ?").get(code) as { pages: number } | undefined;
  if (!origin) throw createError({ statusCode: 404, statusMessage: "No such origin" });
  const per = config.features.resultsPerPage * 2;
  const page = Math.max(1, Math.min(Math.ceil(origin.pages / per) || 1, Number(getQuery(event).page ?? 1) || 1));
  const words = db
    .prepare(
      `SELECT po.slug, p.headword, (SELECT pos FROM entries e WHERE e.slug = po.slug ORDER BY ord LIMIT 1) AS pos,
              (SELECT first_sense FROM entries e WHERE e.slug = po.slug ORDER BY ord LIMIT 1) AS first_sense
       FROM page_origins po JOIN pages p ON p.slug = po.slug WHERE po.code = ? ORDER BY po.ord LIMIT ? OFFSET ?`,
    )
    .all(code, per, (page - 1) * per);
  setHeader(event, "cache-control", `public, max-age=${config.cache.entrySeconds}`);
  return { origin, words, page, per };
});
