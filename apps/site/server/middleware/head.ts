// HEAD is answered as GET without its body (v0.18.0). Nitro registers a
// route file named *.get.ts for GET only, so HEAD /sitemap.xml, /feed.xml,
// /healthz and the rest used to answer 404; link checkers, feed readers and
// uptime monitors ask with HEAD. Node has already decided, from the
// request line, that this response carries no body, so only the routing
// method changes here.
export default defineEventHandler((event) => {
  if (event.node.req.method !== "HEAD") return;
  event.node.req.method = "GET";
  // h3 remembers the method once it has been read.
  (event as unknown as { _method?: string })._method = "GET";
});
