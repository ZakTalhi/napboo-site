# Napboo website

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

## Availability

During the prelaunch pause, `wrangler.jsonc` contains `"main": "./paused.mjs"` and
no assets. Deploying this configuration answers every path with HTTP 503,
including image requests and any support pages. Changes to `public/` can be
committed safely while paused. Open `public/index.html` locally to preview.

To launch, review the platform links and replace the `"main": "./paused.mjs"`
line in `wrangler.jsonc` with the following block, keeping the trailing comma.

```jsonc
  "assets": {
    "directory": "./public",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page"
  },
```

To pause again, replace the entire assets block with `"main": "./paused.mjs",`.
In either case run `npx wrangler deploy --dry-run`, then commit and push to
`main` when ready. With Workers Builds connected, check the production deployment
and verify the root and www addresses. Keep the existing DNS and mail records.
