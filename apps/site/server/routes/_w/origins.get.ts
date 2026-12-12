// All origins with their counts, for /origins (v0.18.0; shared/origins.ts).
import config from "../../../../../w1913.config.ts";

export default defineEventHandler((event) => {
  setHeader(event, "cache-control", `public, max-age=${config.cache.entrySeconds}`);
  return useDb().prepare("SELECT code, name, abbr, pages FROM origins ORDER BY pages DESC").all();
});
