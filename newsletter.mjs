// The Worker of a website: it takes the news sign-ups, opens the start page in
// the visitor's language, tells it what Google Play charges there, and leaves
// everything else to the static files.
import { languages, startFor } from "./country.mjs";
import { plansFor } from "./prices.mjs";

const response = (status) => Response.json({accepted: status === 202}, {
  status, headers: { "Cache-Control": "no-store" }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/" && ["GET", "HEAD"].includes(request.method)) {
      const start = startFor(request);
      // Another visitor may be led elsewhere, so nobody keeps this answer.
      const answer = start
        ? new Response(null, { status: 302, headers: { Location: start + url.search } })
        : await env.ASSETS.fetch(request).then((page) => new Response(page.body, page));
      answer.headers.set("Cache-Control", "private, no-store");
      return answer;
    }
    if (url.pathname === "/api/plans") return plansFor(request, env);
    if (url.pathname !== "/api/newsletter") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return response(405);
    if (request.headers.get("Origin") !== url.origin) return response(403);
    if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json")
      return response(415);
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > 1500) return response(413);
    if (!env.NEWS) return response(503);
    const data = await request.json().catch(() => null);
    if (!data || data.company || data.consent !== true || typeof data.email !== "string"
        || !languages.includes(data.language)) return response(400);
    const email = data.email.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)
        || /[\x00-\x1f\x7f]/.test(email)) return response(400);
    try {
      // Each Worker has its own D1 binding. Never return an address or reveal
      // whether this signup already exists. Do not reactivate unsubscribed rows.
      await env.NEWS.batch([
        env.NEWS.prepare(`CREATE TABLE IF NOT EXISTS newsletter (
          email TEXT PRIMARY KEY, language TEXT NOT NULL,
          consent_version TEXT NOT NULL, requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          status TEXT NOT NULL DEFAULT 'requested'
            CHECK (status IN ('requested','confirmed','unsubscribed'))
        )`),
        env.NEWS.prepare(`INSERT INTO newsletter (email,language,consent_version)
          VALUES (?, ?, '2026-12-22') ON CONFLICT(email) DO NOTHING`).bind(email, data.language),
      ]);
      return response(202);
    } catch {
      return response(500);
    }
  },
};
