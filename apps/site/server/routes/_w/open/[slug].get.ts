// The dictionary opened at a headword: a page of consecutive entries (shared/reader.ts).
import config from "../../../../../../w1913.config.ts";
import { openAt } from "../../../../shared/reader";

export default defineEventHandler((event) => {
  const opening = openAt(useDb(), getRouterParam(event, "slug") ?? "");
  if (!opening) throw createError({ statusCode: 404, statusMessage: "No such place in the dictionary" });
  setHeader(event, "cache-control", `public, max-age=${config.cache.entrySeconds}`);
  return opening;
});
