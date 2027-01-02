# Napboo website

Worker `napboo` serves napboo.com and napboo.co.uk and the corresponding www addresses.
The pages, in 18 languages, are generated from the product website source.

## Deployment

The site is offline since 31 December 2026, at the owner's request:
`wrangler.jsonc` and `wrangler.live.jsonc` are both copies of
`wrangler.paused.jsonc`, and every path returns 503. To put it back online, copy
`wrangler.online.jsonc`, with the website and signup API, over both files and push.
Preview locally with `npx wrangler dev --local --config wrangler.online.jsonc`. A
static file preview supports browsing but cannot store signups.

For updates, rebuild the site in the app repository. Copy the generated website
into `public/` and the shared `newsletter.mjs`, `country.mjs` and `prices.mjs` to this repository root. Keep
the static files separate from Worker code and any credentials. Push to
`main` and verify the Cloudflare Workers Builds check on the latest commit.

`repository.mjs` in the app repository copies all of this, and it also writes the
online config into `wrangler.live.jsonc`. While the site is offline, move that to
`wrangler.online.jsonc` and copy `wrangler.paused.jsonc` over
`wrangler.live.jsonc` again before you push.

## Release review

Check store pricing and links, the operator identity, contact details,
retention and processing terms, and review the translations before launch.
Confirm the Worker can provision its own D1 database or bind its existing
database ID to NEWS. Never share a newsletter database between products.
At launch only, save the pause config, copy the reviewed live config to
`wrangler.jsonc`, commit and push. Check the build, domains, signup and
D1 binding. Restore the paused config to take the website offline again.

## Languages

Eighteen languages; Arabic and Urdu run from the right. The start address opens
in the language of the visitor's country, from `country.mjs`. A language chosen
on the page comes first and is remembered in the cookie `site-language`. Every
other address stays as it is.

## Prices

The price and the features of the paid plan come from Google Play Console, for
the visitor's country, through `prices.mjs`. The Worker needs the secret
`GOOGLE_PLAY_KEY` for that, set in Cloudflare and never in this repository. Without
it the page names no price. The steps are in `apps/product-sites/README.md` of the
app's repository, under Prices.

## Newsletter

A signup records the address, language, timestamp, consent version and
requested status. The form does not send email. Verify ownership before
marking a request confirmed. Honour unsubscribe requests sent to support
by setting the corresponding status to unsubscribed and suppressing later
sends. Duplicate signups cannot override a previous unsubscribe. Do not
commit subscriber data or include it in previews.
