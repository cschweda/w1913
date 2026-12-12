// /sitemap.xml: the sitemap index (server/utils/sitemap.ts). robots.txt names it.
import { sitemapIndexXml } from "../utils/sitemap";

export default defineEventHandler((event) => {
  setHeader(event, "content-type", "application/xml; charset=utf-8");
  setHeader(event, "cache-control", "public, max-age=86400");
  return sitemapIndexXml(useRuntimeConfig().public.buildDate as string);
});
