// What the paid plan costs in the visitor's country and what it includes, as
// the owner set it in Google Play Console. Nothing here knows a price: without
// Google's answer there is none, and the page says that the store shows it.
//
//   GOOGLE_PLAY_APP   the app's package name, in the Worker's settings
//   GOOGLE_PLAY_KEY   the JSON key of a Google service account that may view the
//                     app in Play Console: a secret, only ever kept in Cloudflare
const signIn = "https://oauth2.googleapis.com/token";
const api = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/";

const bytes = (text) => new TextEncoder().encode(text);
const base64 = (data) => btoa(String.fromCharCode(...data)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

async function ask(url, options) {
  const answer = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
  if (!answer.ok) throw Error(new URL(url).hostname + " answered " + answer.status);
  return answer.json();
}

// Google lets a service account in for a request that it has signed itself.
async function pass({ client_email, private_key }) {
  const now = Math.floor(Date.now() / 1000);
  const claim = [
    { alg: "RS256", typ: "JWT" },
    { iss: client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: signIn, iat: now, exp: now + 600 },
  ].map((part) => base64(bytes(JSON.stringify(part)))).join(".");
  const der = Uint8Array.from(atob(private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, bytes(claim)));
  const { access_token } = await ask(signIn, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: claim + "." + base64(signature) }),
  });
  return access_token;
}

async function subscriptions(app, key) {
  let account;
  try {
    account = JSON.parse(key);
  } catch {
    // The error itself would quote the secret.
    throw Error("GOOGLE_PLAY_KEY is not the JSON of a key");
  }
  const headers = { Authorization: "Bearer " + (await pass(account)) };
  const all = [];
  let page = "";
  do {
    const answer = await ask(`${api}${app}/subscriptions?pageSize=100${page && "&pageToken=" + encodeURIComponent(page)}`, { headers });
    all.push(...(answer.subscriptions ?? []));
    page = answer.nextPageToken ?? "";
  } while (page);
  return all;
}

// Only what a new customer can buy today: active plans that renew every month or
// every year, in the countries where they are sold.
const periods = { P1M: "monthly", P1Y: "yearly" };
export function arrange(all) {
  const prices = {}, benefits = {};
  for (const { basePlans = [], listings = [] } of all) {
    const plans = basePlans.filter((plan) => plan.state === "ACTIVE" && periods[plan.autoRenewingBasePlanType?.billingPeriodDuration]);
    for (const plan of plans) {
      const period = periods[plan.autoRenewingBasePlanType.billingPeriodDuration];
      for (const { regionCode, newSubscriberAvailability, price } of plan.regionalConfigs ?? []) {
        if (!newSubscriberAvailability || !price) continue;
        const here = (prices[regionCode] ??= { currency: price.currencyCode });
        const amount = Number(price.units ?? 0) + (price.nanos ?? 0) / 1e9;
        // Two plans for the same period at two prices: nobody can tell which one
        // the app sells, so the page shows neither.
        here[period] = period in here && here[period] !== amount ? null : amount;
      }
    }
    // The monthly and the yearly plan can be two subscriptions, each with its own list.
    if (plans.length) for (const { languageCode, benefits: points = [] } of listings)
      if (points.length) benefits[languageCode] = [...new Set([...(benefits[languageCode] ?? []), ...points])];
  }
  return { prices, benefits };
}

// Google is asked once an hour in each of Cloudflare's places, and again after a
// minute when it did not answer.
async function catalogue(at, { GOOGLE_PLAY_APP: app, GOOGLE_PLAY_KEY: key }) {
  const cache = globalThis.caches?.default;
  const kept = await cache?.match(at);
  if (kept) return kept.json();
  let said = null;
  try {
    said = arrange(await subscriptions(app, key));
  } catch (error) {
    console.error("No prices from Google Play: " + error.message);
  }
  await cache?.put(at, Response.json(said, { headers: { "Cache-Control": "max-age=" + (said ? 3600 : 60) } }));
  return said;
}

// Google's name for the site's own kind of a language, where it has several.
const own = { en: "en-GB", pt: "pt-BR", zh: "zh-CN", nb: "no-NO" };
const inLanguage = (benefits, lang) =>
  benefits[own[lang]] ?? benefits[Object.keys(benefits).find((code) => code.split("-")[0] === lang)];

export async function plansFor(request, env) {
  const url = new URL(request.url);
  // The answer is for this visitor's country, so nobody keeps it for another.
  const answer = (body, status) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  if (request.method !== "GET") return answer({}, 405);
  const said = env.GOOGLE_PLAY_APP && env.GOOGLE_PLAY_KEY ? await catalogue(new URL("/api/plans/google", url).href, env) : null;
  if (!said) return answer({}, 503);
  const country = request.cf?.country;
  return answer({ country, ...said.prices[country], benefits: inLanguage(said.benefits, url.searchParams.get("language")) }, 200);
}
