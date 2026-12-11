# Bora Brasil — website

One-page site for a Brazilian street-food take-away at 186-188 Old Kent Road, London SE1 5TY.

Static HTML, CSS and ~6KB of vanilla JS. No framework, no build step, no backend, no cookies.

```
index.html          the page (headers, hero, sections, footer)
styles.css          tokens + mobile-first layout
app.js              menu render, open-now badge, links, consent (dormant)
data/menu.json      generated from the sheet — never edit by hand
data/menu.csv       local seed, mirrors the owner's sheet
data/hours.json     one source for badge, table and schema.org
data/site.config.json  phone, address, delivery links, legal details
allergens.html      written allergen guide (required for phone/WhatsApp orders)
privacy.html        privacy + cookies
scripts/            sync-menu, validate, check, serve
.github/workflows/  hourly menu sync
```

## Run it locally

```bash
node scripts/serve.mjs      # http://localhost:8080
node scripts/check.mjs      # data validation
```

`file://` won't work — the menu and config are fetched as JSON.

## How the owner edits the menu

No login, no deploy button. The menu lives in a Google Sheet.

1. Sheet columns, in this order: `id,name,description,price,tags,allergens,sold_out,category,sort`
   - `price` — pounds as typed, `3.50`. Empty is allowed (shows `[PRICE]`).
   - `tags` — `v` and/or `vg`, pipe-separated. No `gf` (we can't guarantee it).
   - `allergens` — pipe-separated IDs from `scripts/validate.mjs`.
   - `sold_out` — `true` / `false`.
2. **File → Share → Publish to web → CSV** — copy that URL.
3. GitHub → Settings → Secrets → Actions → new secret `SHEET_CSV_URL` with that URL.
4. Edits go live within the hour. For an urgent price change: **Actions → Sync menu → Run workflow**.

The sync fails loudly and writes nothing if a row is broken (`scripts/validate.mjs`).

## Photos

`data/images.json` maps a menu item id to `{ src, alt }`. Add a photo without touching code:

1. Drop the file in `assets/img/` (square, 600×600, JPEG/WebP, under ~80KB).
2. Add an entry to `data/images.json`.
3. `node scripts/check.mjs` verifies the file exists, the alt text is present and the id matches a menu item.

Hero and About photos are plain `<img>` tags in `index.html`.

Current photos are Unsplash stock — see `CREDITS.md`. Replace them with the owner's own food before launch.

## Before launch — placeholders to replace

| Where | Placeholder | Note |
|---|---|---|
| `data/site.config.json` | `registeredOffice` | Confirm on Companies House — may differ from the shop address. Required in the footer. |
| `data/site.config.json` | `phoneDisplay`, `phoneE164` | E.164 (`+44207…`). Call buttons hide until set. |
| `data/site.config.json` | `whatsappNumber` | Digits only, no `+`. Enables the WhatsApp button + sticky bar. |
| `data/site.config.json` | `email` | Required by the E-Commerce Regulations. |
| `data/site.config.json` | `links.uberEats` / `deliveroo` / `justEat` | Buttons render disabled until set. |
| `data/site.config.json` | `vatNumber` | If registered. If not, remove the VAT line from the footer. |
| `data/hours.json` | `confirmed: true` | **Never guessed.** Until true, the hours table and "Open now" badge stay hidden, by design. |
| `data/menu.json` | `price_pence` | Prices in `menu.csv` are estimates from comparable London takeaways — the owner must confirm. Edit in the sheet, not here. |
| `index.html` | canonical / `og:url` | Update if the domain isn't `borabrasil.co.uk`. |
| `assets/img/*.jpg` | stock photos | Replace with photos of the actual food. The guaraná photo shows another brand's can. |

Allergen data is the owner's responsibility — do not fill it in from intuition.

## Deploy

Netlify (or GitHub Pages — set `robots.txt`/`sitemap.xml` domain first).

- Build command: **none**
- Publish directory: **repo root**
- Pick one canonical host (`www` or apex) and 301 the other
- After launch: claim the Google Business Profile and make the name, address and phone match this site character for character

## Deliberately excluded

No Next.js, no CMS, no dashboard, no cart, no cookie banner. Add the banner only if a tracker appears — `TRACKING_ENABLED` in `app.js` is the switch, and the banner is already written.
