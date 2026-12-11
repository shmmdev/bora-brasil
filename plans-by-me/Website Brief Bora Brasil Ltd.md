# Website Brief: Bora Brasil Ltd

A build brief for a one-page, mobile-first website for a Brazilian street food take-away in London.

## 1. Business facts

- **Legal name:** BORA BRASIL LTD
- **Company number:** 17601904
- **Address:** 186-188 Old Kent Road, London, SE1 5TY
- **Type:** Take-away food shop (SIC 56103)
- **Food:** Brazilian street food (coxinha, pastel, etc.)
- **Customers:** Mostly walk-ins, plus orders via delivery apps, phone and WhatsApp

## 2. Goals

1. Show the menu clearly so people decide to visit.
2. Make the location and opening hours obvious.
3. Send online orders to Uber Eats, Deliveroo and Just Eat, and give a WhatsApp/phone option.
4. Look good and load fast on phones, since most visitors will be on mobile.

## 3. Design direction

- **Feel:** Warm, casual street food. Friendly and a bit playful, not corporate.
- **Palette (suggested):** Deep green, golden yellow, warm cream background, charcoal text. Keep contrast accessible (WCAG AA).
- **Typography:** A friendly, slightly chunky display font for headings with a clean sans-serif for body text. Maximum two fonts.
- **Imagery:** No photos or logo yet, so use a simple text wordmark for "Bora Brasil", CSS shapes or patterns, and placeholder image slots that can be swapped when photos arrive.
- **Tone of copy:** Short, warm, a little playful. Light Portuguese touches such as "Bora!" (let's go!) are fine, always with English alongside.

## 4. Site structure (single page, sticky navigation)

1. **Header/nav:** wordmark plus anchor links (Menu, Visit, Order) and an "Order now" button.
2. **Hero:** headline, one-line tagline, two buttons ("See the menu" and "Find us"), and a today's-hours badge (e.g. "Open until 9pm").
3. **Menu:** category tabs or sections (Savoury snacks, Drinks, Desserts, and any others). Each item shows name, short description, price and dietary tags (V, VG, GF). A short note that allergen information is available on request.
4. **How to order:** three clear options: walk in, order on delivery apps (three buttons), or message on WhatsApp / call.
5. **Visit us:** full address, opening hours table, embedded map, and "Get directions" link.
6. **About:** 2-3 sentences about the story and the food.
7. **Footer:** legal details (below), social links, and privacy/cookie links.

## 5. Features

- Delivery buttons linking to each platform's page (placeholder links until supplied).
- WhatsApp click-to-chat link (`https://wa.me/<number>`) and a `tel:` link. Place them in the header on mobile, in the order section and in the footer.
- Google Maps embed or link to the address.
- Optional "open now" indicator driven by the hours data.
- Menu stored as a simple data structure (JSON or array) so prices and items are easy to edit.

## 6. Legal and compliance (UK)

- Footer should show: BORA BRASIL LTD, registered in England and Wales (confirm), company number 17601904, registered office address.
- Allergen notice on the menu section, since UK food businesses must be able to give allergen information.
- Food Hygiene Rating: add the rating or a link once available.
- Privacy policy page, and a cookie notice if any analytics or embeds set cookies.
- Prices should include VAT where applicable (confirm with the owner).

## 7. SEO and discoverability

- Page title such as "Bora Brasil | Brazilian Street Food on Old Kent Road, London".
- Meta description mentioning Brazilian street food, coxinha, pastel, Old Kent Road and take-away.
- `Restaurant` / `LocalBusiness` schema.org markup (address, hours, menu link, phone).
- Descriptive alt text, a favicon and social share image.
- Recommend that the owner claims and updates their Google Business Profile, which matters more than the website for local search.

## 8. Technical requirements

- Mobile-first, responsive, with no horizontal scrolling.
- A single self-contained HTML/CSS/JS file or a simple static site. No backend needed.
- Fast loading: compressed images, no heavy libraries.
- Accessible: semantic HTML, keyboard navigation, sufficient contrast, tappable buttons at least 44px.
- Hosting suggestion: any static host (Netlify, Vercel, GitHub Pages, or a published artifact), with a custom domain such as borabrasil.co.uk if available.

## 9. Content still needed from the owner

| Item | Status |
| --- | --- |
| Menu items, descriptions, prices | Needed |
| Allergen/dietary info per item | Needed |
| Opening hours | Needed |
| Phone / WhatsApp number | Needed |
| Uber Eats, Deliveroo, Just Eat links | Needed |
| Instagram or other social links | Optional |
| Logo | Not yet available |
| Food photos | Not yet available |
| Tagline and "about" story | Optional, can be drafted |
| Domain name | Needed |

Until these arrive, use clearly marked placeholders such as `[PRICE]`, `[PHONE]` and `[DELIVEROO LINK]`.

## 10. Build steps

1. Set up palette, fonts and layout tokens.
2. Build the sections in order: header, hero, menu, order, visit, about, footer.
3. Add the delivery, WhatsApp and phone links.
4. Add the map and hours, including the optional open-now logic.
5. Add SEO tags and schema markup.
6. Test on mobile widths (360-430px), tablet and desktop.
7. Replace placeholders with real content.
8. Publish, connect the domain, and check that every link works.

## 11. Definition of done

- All buttons and links work, and real content replaces placeholders.
- Looks right on a small phone screen.
- Address, hours and ordering options are visible without scrolling far.
- Legal footer and allergen note are present.
