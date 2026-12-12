// Strict-Transport-Security, for the site's own hostname only (v0.18.0).
// A browser remembers this header for the whole host, every port, for two
// years. Sent for w1913.com that is right. Sent for "localhost" or a
// computer's address (a production build tried over HTTPS at home) it
// would make that browser refuse plain http for every other project on that
// machine. So it is sent only when the request is for the configured site.
import config from "../../../../w1913.config.ts";

const host = new URL(config.site.url).host;

export default defineEventHandler((event) => {
  if (process.env.NODE_ENV !== "production") return;
  if ((getRequestHeader(event, "host") ?? "").toLowerCase() !== host) return;
  setResponseHeader(event, "strict-transport-security", "max-age=63072000");
});
