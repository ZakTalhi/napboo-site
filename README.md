# napboo-site

Napboo's public pages: the home page and the account-deletion page that Google
Play and the App Store ask for. Plain HTML and one stylesheet in `public/`, with
no build step, no scripts, and no fonts or trackers from anywhere else.

The look is the app's "Cradle" design (`flutter-apps`,
`apps/Napboo/docs/decisions/0009-cradle-design-system.md`): `site.css` holds its
tokens by day and by night. The two fonts in `public/fonts/` are the app's, under
the SIL Open Font License beside them. `moon-day.svg` and `moon-night.svg` are the
app's welcome picture (`moon_picture.dart`), and the icons come from its
`assets/branding/`.

- `public/index.html`: home
- `public/delete-account.html`: how to delete an account, and what is deleted
  (served at `/delete-account`)
- `public/404.html`: page not found
- `public/_headers`: how long browsers may keep the fonts (30 days)

**Hosting.** A Cloudflare Worker named `napboo` with no script, set up by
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
