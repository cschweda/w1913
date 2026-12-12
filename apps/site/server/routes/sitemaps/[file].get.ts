// /sitemaps/pages.xml and /sitemaps/entries-<n>.xml (server/utils/sitemap.ts).
import { sitemapXml } from "../../utils/sitemap";

export default defineEventHandler((event) => {
  const file = getRouterParam(event, "file") ?? "";
  const xml = file.endsWith(".xml") ? sitemapXml(file.slice(0, -4), useRuntimeConfig().public.buildDate as string) : null;
  if (xml === null) throw createError({ statusCode: 404, statusMessage: "No such sitemap" });
  setHeader(event, "content-type", "application/xml; charset=utf-8");
  setHeader(event, "cache-control", "public, max-age=86400");
  return xml;
});
