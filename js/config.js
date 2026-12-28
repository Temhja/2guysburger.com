/* =========================================================
   2 Guys Burger — site settings + menu
   Edit this file only. Prices are in Iraqi dinar (IQD).
   ========================================================= */
window.SITE = {
  name: "2 Guys Burger",
  url: "https://2guysburger.com",

  // WhatsApp that receives orders: international format, no +, no spaces, no leading 0
  // 07762272227  ->  9647762272227
  whatsapp: "9647762272227",
  phones: ["07762272227", "07812228228"],   // shown in the footer
  callPhone: "07762272227",                 // number the "اتصل بينا" buttons dial
  instagram: "2guys.burger",

  currency: "IQD",      // sent to Meta Pixel
  curLabel: "د.ع",      // shown on the page

  // Meta Pixel: paste the Pixel ID from Events Manager (numbers only). Empty = pixel off.
  metaPixelId: "1843019853632410",   // "2 Guys Burger - Online Menu", ad account 2guysburger

  // Google Analytics 4: Measurement ID from GA4 > Admin > Data streams (looks like "G-XXXXXXXXXX"). Empty = off.
  ga4Id: "G-PVZWD4C9GR",

  // Microsoft Clarity: Project ID from clarity.microsoft.com > Settings > Overview (letters+numbers, e.g. "abc123xyz"). Empty = off.
  clarityId: "zkt0watcpi",

  // Small badge on the hero photo. Set to "" to hide it after launch.
  badge: "SOFT OPENING · 15.11"
};

/* Offers popup. on:false hides the popup and the "العروض" button.
   Burgers category; the customer picks the mix, price = the burgers' menu prices.
   free: item ids that come free (wings: customer picks the flavour). */
window.OFFERS = {
  on: false,
  list: [
    { id: "o2", n: 2, title: "عرض ٢ برگر", head: "٢ برگر ← الأجنحة علينا", free: ["wings"] },
    { id: "o3", n: 3, title: "عرض ٣ برگر", head: "٣ برگر ← الأجنحة والبطاطا علينا", free: ["wings", "f1"] }
  ]
};

/* Free delivery area: line under the hero photo, footer, cart and WhatsApp order.
   words: spellings that count as this area when the customer types the address.
   not: places with a similar name that are NOT included (the cashier sets the price there).
   on:false hides it everywhere. */
window.FREE_DELIVERY = {
  on: true,
  area: "الكرادة",
  words: ["كرادة", "karada", "karrada"],
  not: ["كرادة مريم", "karada mariam", "karadat mariam", "karrada mariam", "karradat mariam"]
};

/* Double meat: button on the item page and in the cart for the items listed below.
   p is added to the item's price (per burger). on:false hides it everywhere. */
window.DOUBLE = {
  on: true,
  items: ["b1", "b2"],
  ar: "دبل لحم", en: "Double meat", size: "150 غم",
  p: 4000
};

/* Images live in assets/img/menu/<id>.webp (large, spins on item page)
   and <id>-t.webp (360px thumbnail). Keep the id when replacing a photo.
   d: short description (optional — leave "" to hide it). */
window.MENU = [
  { id: "burger", ar: "برگر", en: "Burgers", items: [
    { id: "b1", ar: "ترافل برگر", en: "Truffle burger", p: 10000, d: "" },
    { id: "b2", ar: "كلاسيك برگر", en: "Classic burger", p: 8000, d: "" }
  ]},
  { id: "wings", ar: "أجنحة", en: "Wings", items: [
    { id: "w1", ar: "أجنحة بافلو", en: "Buffalo wings", p: 6000, d: "" },
    { id: "w2", ar: "أجنحة هني ماسترد", en: "Honey mustard wings", p: 6000, d: "" }
  ]},
  { id: "fries", ar: "بطاطا", en: "Fries", items: [
    { id: "f1", ar: "كيرلي فرايز", en: "Curly fries", p: 4000, d: "" }
  ]},
  { id: "sweets", ar: "حلويات", en: "Sweets", items: [
    { id: "s1", ar: "ابل پاي", en: "Apple pie", p: 3000, d: "" },
    { id: "s2", ar: "كريم پف", en: "Cream puff", p: 3000, d: "" }
  ]},
  { id: "drinks", ar: "مشروبات", en: "Drinks", items: [
    { id: "d1", ar: "فلوت", en: "Float", p: 5000, d: "" }
    // Pepsi: add when the price is confirmed, e.g.
    // ,{ id: "d2", ar: "ببسي", en: "Pepsi", p: 1000, d: "" }   (needs assets/img/menu/d2.webp + d2-t.webp)
  ]}
];
