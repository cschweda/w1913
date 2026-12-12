// The home page's daily pieces (v0.18.0; server/utils/today.ts): the word of
// the day and the day's synonym essay. Cached until the day turns (UTC), at
// most cache.entrySeconds at a time.
import config from "../../../../../w1913.config.ts";
import { essayOfDay, secondsLeftToday, wordOfDay } from "../../utils/today";

export default defineEventHandler((event) => {
  const now = new Date();
  setHeader(event, "cache-control", `public, max-age=${Math.min(config.cache.entrySeconds, secondsLeftToday(now))}`);
  return { word: wordOfDay(now), essay: essayOfDay(now) };
});
