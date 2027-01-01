// Which language the website opens in. The visitor's own choice, made on the
// page, comes first. Then the country: where people speak several of the site's
// languages, their browser decides which. Elsewhere the browser decides alone.
const countries = {
  en: "GB IE US AU NZ CA ZA NG GH KE UG TZ ZM ZW SG PH MT JM TT IN PK",
  ar: "AE BH DZ EG IQ JO KW LB LY MA MR OM PS QA SA SD SY TN YE",
  zh: "CN HK MO TW SG",
  da: "DK GL FO",
  nl: "NL BE SR AW CW SX BQ",
  fi: "FI",
  fr: "FR MC BE LU CH CA SN CI ML BF NE TG BJ GA CG CD CM GN MG HT RE GP MQ GF NC PF DZ MA TN LB",
  de: "DE AT LI CH LU BE",
  hi: "IN",
  ko: "KR KP",
  nb: "NO SJ",
  pl: "PL",
  pt: "BR PT AO MZ CV GW ST TL",
  ru: "RU BY KZ KG",
  es: "ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ US",
  sv: "SE AX FI",
  tr: "TR",
  ur: "PK",
};
export const languages = Object.keys(countries);

// The language a country gets when the browser asks for none of its languages,
// where that is not the first in the list above.
const first = { CA: "en", US: "en", SG: "en", BE: "nl", CH: "de", LU: "fr", IN: "hi", PK: "ur", FI: "fi" };

const code = (tag) => {
  const short = tag.trim().toLowerCase().split("-")[0];
  return ["no", "nn"].includes(short) ? "nb" : short;
};
function wanted(request) {
  return (request.headers.get("Accept-Language") ?? "").split(",")
    .map((part) => {
      const [tag, q] = part.split(";q=");
      return [code(tag), q === undefined ? 1 : Number(q) || 0];
    })
    .filter(([lang, weight]) => weight && languages.includes(lang))
    .sort((a, b) => b[1] - a[1]).map(([lang]) => lang);
}

export function languageFor(request) {
  const chosen = /(?:^|;\s*)site-language=(\w+)/.exec(request.headers.get("Cookie") ?? "")?.[1];
  if (languages.includes(chosen)) return chosen;
  const country = request.cf?.country;
  const spoken = languages.filter((lang) => countries[lang].split(" ").includes(country));
  const asked = wanted(request);
  if (!spoken.length) return asked[0] ?? "en";
  return (spoken.length > 1 && asked.find((lang) => spoken.includes(lang))) || first[country] || spoken[0];
}

// Search engines and link previews read the page they asked for.
const robot = /bot|crawl|spider|slurp|preview|externalhit|embed|whatsapp|telegram|lighthouse/i;

// Where the start address leads this visitor, or nothing if to itself. A link
// within the site to the English start page always opens the English one.
export function startFor(request) {
  if (robot.test(request.headers.get("User-Agent") ?? "") || request.headers.get("Sec-Fetch-Site") === "same-origin") return;
  const lang = languageFor(request);
  return lang === "en" ? undefined : "/index-" + lang;
}
