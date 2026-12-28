# 2guysburger.com

Online menu for **2 Guys Burger** (الكرادة، ساحة الواثق، بغداد). Customers build an order and send it straight to the restaurant's WhatsApp. Built by HUS Office.

Plain HTML/CSS/JS, no build step. Hosted on GitHub Pages.

## Folder structure

```
index.html            page markup + SEO, Open Graph, Restaurant schema
404.html              redirects unknown URLs to the menu
css/style.css         all styles (brand: green #193F32, coral #E6624D)
js/config.js          ← EDIT THIS: WhatsApp number, phones, Pixel ID, menu, prices
js/pixel.js           Meta Pixel loader + event helper
js/analytics.js       Google Analytics 4 (visitors, sources, item views, WhatsApp funnel)
js/app.js             menu, item page, cart, WhatsApp message
js/builder.js         burger item page as layers (recipes, what can be taken off)
js/guys.js            the two box-head guys and tray sketches as moving white line drawings
interactive/          old link, sends visitors to the main menu
assets/img/layers/    burger layer cut-outs used by js/builder.js
assets/img/hero.webp  home hero photo
assets/img/menu/      one photo per item: <id>.webp (900px) + <id>-t.webp (360px thumb)
assets/img/og-image.jpg  link preview image (1200×630)
assets/icons/         favicon, app icons
assets/brand/         logo files
CNAME                 custom domain for GitHub Pages
robots.txt, sitemap.xml, site.webmanifest
```

## Common edits (all in `js/config.js`)

| Task | What to change |
|---|---|
| Change a price or name | `MENU` → the item's `p` (price in IQD) / `ar` / `en` / `d` (description, optional) |
| Double meat price, size or on/off | `DOUBLE` → `p` (IQD added per burger) / `size` / `on` |
| Free delivery area, spellings or on/off | `FREE_DELIVERY` → `area` / `words` / `not` / `on` |
| Burger ingredients | `RECIPE` in `js/builder.js`; a line with `k` can be taken off, at the same price |
| Add Pepsi | uncomment the `d2` line in `MENU` and add `assets/img/menu/d2.webp` + `d2-t.webp` |
| Change the WhatsApp that receives orders | `whatsapp` (format `9647XXXXXXXXX`, no +, no leading 0) |
| Change the number the call buttons dial | `callPhone` (local format, `07XXXXXXXXX`) |
| Meta Pixel (on: `1843019853632410`, "2 Guys Burger - Online Menu") | `metaPixelId` — set to `""` to turn off |
| Turn on Google Analytics (visitor count) | `ga4Id: "G-XXXXXXXXXX"` |
| Remove the "SOFT OPENING" badge | `badge: ""` |
| Replace a photo | overwrite `assets/img/menu/<id>.webp` and `<id>-t.webp`, same file names |

Photos must be **top-down (90°), square, transparent background, dish centred**, or the spin effect looks off.

## Meta Pixel events

| Event | When |
|---|---|
| PageView | page load |
| ViewContent | item page opened |
| AddToCart | item added |
| InitiateCheckout | cart opened |
| Lead + Contact + custom `WhatsAppOrder` | customer taps "دز الطلب على الواتساب" |
| Contact + custom `PhoneCall` | customer taps a call button or a phone number |
| Contact + custom `WhatsAppClick` | customer taps a direct WhatsApp button (not a full order, so no Lead) |
| custom `CustomizeBurger` | customer takes an ingredient off (once per burger page opened) |
| custom `InstagramClick` | customer taps the Instagram link |

`PhoneCall` and `WhatsAppClick` carry `placement`: `top`, `middle`, `end`, `item`, `cart`, `nav`, `footer`. GA4 gets them as `phone_call_click` / `whatsapp_click`; Clarity gets the events plus the `contact_from` tag.

Automatic advanced matching is on in Events Manager (the name field on the order form feeds it).

Optimise sales campaigns for **Lead**. The order is completed inside WhatsApp, so the site never sees a confirmed Purchase.

## Ad links

Add UTMs to ad URLs, e.g. `https://2guysburger.com/?utm_source=ig&utm_campaign=launch&utm_content=smash-reel#b1`.
The source is added to the bottom of the WhatsApp order ("المصدر: ig / launch / smash-reel") so the cashier can see which ad brought it.
Item deep links: `#b1 #b2 #w1 #w2 #f1 #f2 #s1 #s2 #d1 #d2 #d3`, cart: `#cart`.

## DNS (at the domain registrar)

| Type | Host | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | temhja.github.io |

Then in GitHub → Settings → Pages, tick **Enforce HTTPS** once the certificate is issued.
