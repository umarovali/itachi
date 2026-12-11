export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const secret = env.RELAY_PATH || "";
    const site = (env.SITE_ORIGIN || "https://admin.faapay.shop").replace(/\/$/, "");

    if (secret.length >= 16 && url.pathname.startsWith(`/${secret}/`)) {
      const target = "https://api.telegram.org/" + url.pathname.slice(secret.length + 2) + url.search;
      const headers = new Headers();
      const type = req.headers.get("content-type");
      if (type) headers.set("content-type", type);
      return fetch(target, { method: req.method, headers, body: req.method === "GET" ? undefined : req.body });
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/tg-file/")) {
      return fetch(site + url.pathname);
    }

    return new Response("Not found", { status: 404 });
  },
};
