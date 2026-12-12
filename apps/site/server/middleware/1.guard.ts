// Two refusals before any work is done (v0.18.0; the red/blue audit of
// 12 Dec 2026):
//   1. An address that is not valid percent-encoding ("/%E0%A4%A") is a bad
//      request, 400. It used to reach the router and answer 500.
//   2. A client that asks for too much too fast gets 429 with Retry-After
//      (shared/ratelimit.ts says how much is too much).
// The client's address is the one nginx passes in X-Real-IP; the site only
// listens on 127.0.0.1 in production (ecosystem.config.cjs), so nobody else
// can set that header. A request with no socket is the site asking itself
// while it renders a page, and is never limited.
import { Limiter, clientKey, tierOf } from "../../shared/ratelimit";

const limiter = new Limiter();

export default defineEventHandler((event) => {
  const path = event.path.split("?")[0] ?? "/";
  try {
    decodeURIComponent(path);
  } catch {
    throw createError({ statusCode: 400, statusMessage: "Bad request" });
  }
  const socket = event.node.req.socket?.remoteAddress;
  if (!socket) return;
  const address = getRequestHeader(event, "x-real-ip") || socket;
  const wait = limiter.take(clientKey(address), tierOf(path), Date.now());
  if (!wait) return;
  setResponseHeader(event, "retry-after", wait);
  setResponseHeader(event, "cache-control", "no-store");
  throw createError({ statusCode: 429, statusMessage: "Too many requests" });
});
