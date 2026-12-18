// Send every old/alternate domain to the main one, keeping the path + query.
// *.pages.dev (production + preview links) is left alone.
const MAIN = "jimphieldday.com";
const REDIRECT_HOSTS = new Set([
  "www.jimphieldday.com",
  "jimphilympics.com",
  "www.jimphilympics.com",
  "jimphielday.com",
  "www.jimphielday.com",
]);

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (REDIRECT_HOSTS.has(url.hostname)) {
    url.hostname = MAIN;
    url.protocol = "https:";
    url.port = "";
    // 301 for page loads; 308 keeps the method/body for any API POSTs.
    const status = context.request.method === "GET" || context.request.method === "HEAD" ? 301 : 308;
    return Response.redirect(url.toString(), status);
  }
  return context.next();
}
