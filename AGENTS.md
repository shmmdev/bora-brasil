# AGENTS.md — project memory

Read this first. It is the handover note between sessions.

**Rule for every agent/session:** update this file before you finish. Append one line to
*Session log*, fix *Status* and *Next*, and add anything you learned the hard way to *Gotchas*.
Keep it short — this is a state file, not documentation.

---

## What this is

One-page website for **Bora Brasil Ltd**, a Brazilian street-food take-away at
186-188 Old Kent Road, London SE1 5TY (company no. 17601904).

- Repo: https://github.com/shmmdev/bora-brasil
- Local: `G:\projects\takeaway-food`
- Live: https://borabrasil.co.uk (VPS + cloudflared, see `deploy/README.md`).
- Brief: `plans-by-me/Website Brief Bora Brasil Ltd.md` (gitignored, stays local)
- Full build plan: `C:\Users\NNS\.opencode\plan\borabrasil-build-plan-v2.md` (outside repo)

## Stack — settled, do not re-litigate

Static HTML + CSS + vanilla JS. **No framework, no build step, no backend, no cookies.**
Next.js was evaluated and rejected: one page, static content, no auth — it would add a build
step and ~90KB of JS for nothing. A dashboard/CMS was rejected too: 7 menu rows don't justify
auth, a database and backups.

Revisit only if: real ordering/cart, multi-location, PT/EN i18n, or the site becomes a
template resold to other shops.

## Files

```
index.html          the page
styles.css          tokens + layout (mobile-first)
app.js              menu render, open-now, links, dormant consent banner
data/menu.json      generated from the sheet by CI — do not hand-edit
data/menu.csv       local seed mirroring the owner's Google Sheet
data/site.config.json  phone, address, delivery links, legal
data/hours.json     one source for badge + table + schema
data/images.json    item id -> { src, alt }
allergens.html      written allergen guide (required: they take WhatsApp orders)
privacy.html        "no cookies" — currently true
scripts/            sync-menu, validate, check, serve (zero deps)
.github/workflows/  hourly menu sync
deploy/             VPS + Cloudflare tunnel: compose.yaml, nginx.conf, README runbook
CREDITS.md          Unsplash attribution
```

## Run / verify

```bash
node scripts/serve.mjs     # http://localhost:8080  (file:// will NOT work — JSON fetch)
node scripts/check.mjs     # data + asset validation
```

`check.mjs` fails on: non-integer prices, unknown category/allergen tag, missing photo file,
missing alt text, orphan image id. It warns on remaining visible placeholders.

## Status

Done: page, menu, hours logic, allergens, privacy, a11y/contrast, SEO + JSON-LD, sitemap,
robots, photos + og card, prices, CI menu sync, consent banner (dormant), repo pushed,
deployed to the VPS behind a cloudflared tunnel and verified on the real domain.

Deploy facts (full runbook: `deploy/README.md`): VPS `vps-66ee41bb`, root
`/opt/sideprojects/bora-brasil/` (clone at `src/`, web root = the clone itself),
tunnel `bora-preview`, update via the `bora-update` alias in `~/.bashrc`.

Open:
1. `registeredOffice` — confirm on Companies House (footer currently shows `—`)
2. Phone / WhatsApp / email — placeholders, so those buttons hide by design
3. Delivery app links — placeholders, buttons render disabled
4. `hours.json` `confirmed: false` — badge and table hidden. **Never guess hours.**
5. Prices are estimates from comparable London takeaways — owner must confirm
6. `data/menu.csv` is the seed; real source is a Google Sheet + `SHEET_CSV_URL` secret
7. Guaraná photo shows another brand's can — replace first
8. Claim/align Google Business Profile — name/address/phone must match the site exactly.
   Hold until hours + phone are real: a live takeaway with no hours and no click-to-call
   is the wrong thing to send traffic to.

## Decisions that will otherwise get undone

- **Hours are hidden until `confirmed: true`.** Wrong opening hours are worse than none.
- **`[hidden]` needs `display:none!important`** in CSS — `.btn`/`.badge` set `display` and win.
- **Menu is client-rendered** from `data/menu.json`; footer/menu note is the no-JS fallback.
- **Delivery buttons stay visible but `aria-disabled`** when links are missing.
- **No `gf` tag** ever — can't guarantee cross-contamination.
- **Allergen data is the owner's**; a written guide is required because they take phone/WhatsApp orders.
- **Consent banner** lives behind `TRACKING_ENABLED = false` in `app.js`. No tracker → no banner.
  Flip only when a tracker is actually added.
- **Phone/WhatsApp/email hide themselves** via `data-requires` when the value is a placeholder.
- **Deploy is a manual pull, by choice.** No cron, no auto-deploy. Menu syncs land in git
  hourly; the VPS sees them on the next pull. See `deploy/README.md`.
- **Never add `X-Robots-Tag: noindex`.** It was on the demo host and was removed at
  go-live. `hours.json` and the estimate prices are still unconfirmed, so don't submit
  the sitemap to Search Console until both are settled.
- **`src/` (the clone) is the web root, mounted read-only.** No build or copy step —
  that is what makes the update one command. nginx hides the internals:
  `403` for dotfiles (`.git`, `.env`), `404` for `scripts/`, `deploy/`,
  `AGENTS.md`, `README.md`. **Adding a top-level internal dir means adding a deny rule.**
- **`bora-update`** (alias in `~/.bashrc` on the VPS) is the only deploy command:
  `git -C src pull --ff-only && docker compose -f src/deploy/compose.yaml up -d --force-recreate`.
  `--force-recreate` is deliberate — plain `up -d` reports "Running" and applies nothing.
- **`.env` lives at `src/deploy/.env`** — compose reads it from the compose file's
  directory. Gitignored, and unreachable over HTTP (dotfile rule).

## Gotchas

- Git line-ending warnings are normal (`core.autocrlf=true`).
- **A single-file bind mount survives a rewrite.** After `git pull` swaps `nginx.conf`,
  a plain `up -d` leaves the container reading the old inode and the config change
  silently does nothing. Always `--force-recreate` (or `down && up -d`) after config edits.
- cloudflared forwards the real `Host` header, which is what makes the `server_name`
  blocks work. Do not set `httpHostHeader` on the tunnel or the www→apex 301 dies.
- The original GitHub repo was corrupt: pushes died with *"receiving end does not support this
  repository's hash algorithm"*. Fixed by renaming it to `bora-brasil-old` and creating a fresh
  repo. **Two junk repos remain** — `bora-brasil-old`, `tmp-push-test` — the token lacks
  `delete_repo` scope, so delete them by hand.
- `generate_image` tool fails with *"Invalid credential"* — no image provider configured.
  That is why photos are Unsplash downloads.
- Playwright screenshots capture `loading="lazy"` images as blank unless the page is scrolled
  first. Not a bug.
- Playwright cannot open `file://` here; always go through the local server.

## Session log

- 2026-12-11 — Built the site, pushed to GitHub. Photos, og card, prices, CI sync added.
- 2026-12-11 — Demo live on the VPS via cloudflared (`demo-bora-brasil.shamim.dev`).
  `deploy/` added; updates are a manual `git pull` + re-extract on the server.
- 2026-12-11 — Go-live on `https://borabrasil.co.uk`. Web root is now the clone itself
  (no `site/` copy), `noindex` removed, www→apex 301 added.
- 2026-12-12 — Verified live: apex `200` with no `x-robots-tag`, www `301` → apex,
  `/.git/config` `403`, `/data/menu.json` `200`. `bora-update` fixed to
  `--force-recreate`. Nothing left to do on the deploy side — only owner-supplied
  content is missing.
