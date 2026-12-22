# Napboo website

**Paused.** Deployments currently return HTTP 503 for every request. No public assets are deployed. To launch, restore the static asset configuration from commit 663c641 in wrangler.jsonc, then commit and push to main.

This repository deploys the Napboo product website to Cloudflare. The static
files in `public/` include the app tour, launch email links, account-deletion
instructions and a custom 404 page. The page uses local fonts and images.

Build future updates in the app repository with
`node apps/product-sites/build.mjs napboo`. Copy the contents of
`apps/Napboo/build/website/` to `public/`. Preserve the alternate domain
links, the 404 page and the existing account-deletion URL. Commit and push
the public site files to this repository to trigger the Worker build.

**Hosting after launch.** A Cloudflare Worker named `napboo` with no script, set up by
`wrangler.jsonc`, serves `public/` as static assets. Workers Builds deploys it on
every push to `main` (no build command; deploy command `npx wrangler deploy`). It
serves the same pages on two domains:

- `napboo.co.uk` for the UK;
- `napboo.com` for the US and everywhere else.

Each page names both versions with `hreflang` (`en-GB` for napboo.co.uk, `en`
and `x-default` for napboo.com), so search engines show the right domain. Nobody
is redirected by country. `www.` on either domain redirects to the bare domain.

The privacy policy is drafted in the app's repository
(`flutter-apps/apps/Napboo/store/privacy-policy.html`) and is added here only
once it has been reviewed. The app's code lives in `flutter-apps`
(`apps/Napboo`) and its database in `platform-db`.

