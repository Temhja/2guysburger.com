/* 2 Guys Burger — menu app (home → item → cart → WhatsApp). Reads SITE + MENU from config.js */
(function () {
  "use strict";
  var S = window.SITE, MENU = window.MENU;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString("en-US"); };
  var money = function (n) { return fmt(n) + "<small>" + S.curLabel + "</small>"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var img = function (id, thumb) { return "assets/img/menu/" + id + (thumb ? "-t" : "") + ".webp"; };
  var ITEMS = {}, CAT = {};
  MENU.forEach(function (c) { c.items.forEach(function (it, k) { ITEMS[it.id] = it; CAT[it.id] = c; it.no = String(k + 1).padStart(2, "0"); }); });

  /* ---------- double meat: a burger with it is its own cart line, id "<item>-x2" ---------- */
  var DB = (window.DOUBLE && DOUBLE.on) ? DOUBLE : null;
  if (DB) DB.items.forEach(function (id) {
    var b = ITEMS[id]; if (!b) return;
    b.dbl = id + "-x2";
    ITEMS[b.dbl] = { id: b.dbl, base: id, x2: true, ar: b.ar + " + " + DB.ar, en: b.en + " + " + DB.en.toLowerCase(), p: b.p + DB.p, thumb: img(id, 1) };
  });
  /* a burger with ingredients taken off is its own line too: "<item>[-x2]~onion.cheese", same price */
  var BLD = window.Builder;
  function custom(id, x2, off) {
    var from = x2 ? ITEMS[id].dbl : id, l = BLD && BLD.has(id) ? BLD.clean(id, off) : []; if (!from || !l.length) return from || id;
    var key = from + "~" + l.join("."), i = ITEMS[from];
    if (!ITEMS[key]) ITEMS[key] = { id: key, base: id, x2: x2, off: l, wo: BLD.names(id, l).join("، "), ar: i.ar, en: i.en, p: i.p, thumb: img(id, 1),
      dbl: !x2 && ITEMS[id].dbl ? ITEMS[id].dbl + "~" + l.join(".") : "" };
    return key;
  }
  function known(id) {
    var m = /^([a-z]\d+)(-x2)?~([a-z.]+)$/.exec(id);
    if (m && ITEMS[m[1]] && (!m[2] || ITEMS[m[1]].dbl)) { var k = custom(m[1], !!m[2], m[3].split(".")); return k === id; }
    return !!(ITEMS[id] || offerItem(id));
  }
  var baseId = function (id) { return ITEMS[id].base || id; };

  /* ---------- offers: cart ids look like o2-<classic>-<truffle>-<wing id> ---------- */
  var OF = (window.OFFERS && OFFERS.on) ? OFFERS.list : [];
  var OFB = {}; OF.forEach(function (o) { OFB[o.id] = o; });
  var BUR = (MENU.filter(function (c) { return c.id === "burger"; })[0] || { items: [] }).items;
  function offerItem(id) {
    if (ITEMS[id]) return ITEMS[id];
    var m = /^(o\d)-(\d)-(\d)-(w\d)$/.exec(id), o = m && OFB[m[1]]; if (!o || !ITEMS[m[4]]) return null;
    var cnt = [+m[2], +m[3]]; if (cnt[0] + cnt[1] !== o.n) return null;
    var parts = [], p = 0;
    BUR.slice().sort(function (x, y) { return x.p - y.p; }).forEach(function (b, k) { if (cnt[k]) { parts.push(cnt[k] + " " + b.ar); p += cnt[k] * b.p; } });
    var free = o.free.map(function (f) { return f === "wings" ? ITEMS[m[4]].ar : ITEMS[f] ? ITEMS[f].ar : ""; }).filter(Boolean);
    return (ITEMS[id] = { id: id, offer: true, ar: o.title + ": " + parts.join(" + ") + " + " + free.join(" + ") + " مجاناً", en: o.title, p: p, thumb: img(BUR[0] ? BUR[0].id : "b1", 1) });
  }

  /* ---------- storage (cart survives a trip to WhatsApp) ---------- */
  var cart = new Map(), curId = null, qty = 1, dbl = false, off = [], editing = "", customised = false, code = "", checkoutTracked = false;
  function save() { try { localStorage.setItem("2g_cart", JSON.stringify([...cart])); } catch (e) {} }
  try { JSON.parse(localStorage.getItem("2g_cart") || "[]").forEach(function (r) { if (known(r[0]) && r[1] > 0) cart.set(r[0], r[1]); }); } catch (e) {}

  /* ---------- ad source (UTM / fbclid) → shown to the cashier in the order ---------- */
  var src = {};
  try {
    var qs = new URLSearchParams(location.search);
    ["utm_source", "utm_campaign", "utm_content"].forEach(function (k) { if (qs.get(k)) src[k] = qs.get(k).slice(0, 60); });
    if (qs.get("fbclid")) src.fbclid = 1;
    if (Object.keys(src).length) sessionStorage.setItem("2g_src", JSON.stringify(src));
    else src = JSON.parse(sessionStorage.getItem("2g_src") || "{}");
  } catch (e) {}
  function sourceLine() {
    var parts = [src.utm_source, src.utm_campaign, src.utm_content].filter(Boolean);
    if (parts.length) return "المصدر: " + parts.join(" / ");
    if (src.fbclid) return "المصدر: إعلان فيسبوك/انستغرام";
    return "";
  }

  /* ---------- pixel helpers ---------- */
  var T = function (ev, p, custom) { if (window.track) window.track(ev, p, custom); if (window.gaTrack) window.gaTrack(ev, p); if (window.clTrack) window.clTrack(ev, p); };
  function cartPayload() {
    var t = totals();
    return {
      content_ids: [...new Set([...cart.keys()].map(baseId))], content_type: "product",
      contents: [...cart].map(function (r) { return { id: baseId(r[0]), quantity: r[1], item_price: ITEMS[r[0]].p }; }),
      num_items: t.c, value: t.t, currency: S.currency
    };
  }

  /* ---------- static bits from config ---------- */
  if (S.badge) $("heroTag").textContent = S.badge; else $("heroTag").hidden = true;
  $("phoneTxt").textContent = S.phones[0];
  $("contact").innerHTML =
    S.phones.map(function (p) { return '<a href="tel:' + p + '">' + p + "</a>"; }).join("") +
    '<a href="https://www.instagram.com/' + S.instagram + '/" target="_blank" rel="noopener">@' + S.instagram + "</a>";

  /* free delivery area */
  var FD = (window.FREE_DELIVERY && FREE_DELIVERY.on) ? FREE_DELIVERY : null;
  if (FD) {
    FD.to = "لل" + FD.area.replace(/^ال/, "");   // الكرادة -> للكرادة
    $("freeDel").innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="17" r="3"/><circle cx="18.5" cy="17" r="2.5"/><path d="M9 17h4l3-6M13 6h3l2.5 8.5M3 12h7l2 5M3 8h5v4"/></svg><b>التوصيل مجاني ' + FD.to + "</b>";
    $("freeDel").hidden = false;
    $("footDel").textContent = " (مجاني " + FD.to + ")";
  }

  /* call + WhatsApp buttons: every .reach block on the page (data-only="call" leaves WhatsApp out) */
  var callIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16.5v3a2 2 0 0 1-2.2 2A18 18 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a1.5 1.5 0 0 1 1.5 1.3c.1.9.3 1.8.6 2.6a1.5 1.5 0 0 1-.3 1.6L8 9.8a14 14 0 0 0 6.2 6.2l1.3-1.3a1.5 1.5 0 0 1 1.6-.3c.8.3 1.7.5 2.6.6A1.5 1.5 0 0 1 21 16.5Z"/></svg>';
  var waIcon = $("navWa").innerHTML;
  function reach(el) {
    el.innerHTML = '<a class="call" href="tel:' + (S.callPhone || S.phones[0]) + '">' + callIcon + "اتصل بينا</a>" +
      (el.dataset.only === "call" ? "" : '<a class="wa" data-wa href="https://wa.me/' + S.whatsapp + '" target="_blank" rel="noopener">' + waIcon + "واتساب</a>");
  }

  /* phone, WhatsApp and Instagram taps anywhere on the page. A direct WhatsApp tap is Contact, never Lead:
     Lead stays reserved for a full order sent from the cart. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
    var h = a.getAttribute("href"), from = a.closest("[data-place]"), place = from ? from.dataset.place : "footer";
    if (h.indexOf("tel:") === 0) { T("Contact", { method: "phone", placement: place }); T("PhoneCall", { number: h.slice(4), placement: place }, true); }
    else if (a.hasAttribute("data-wa")) {
      a.href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(directMessage());
      T("Contact", { method: "whatsapp", placement: place }); T("WhatsAppClick", { placement: place }, true);
    }
    else if (h.indexOf("instagram.com") > -1) T("InstagramClick", {}, true);
  });

  /* ---------- structured data: menu (built from config so prices stay in one place) ---------- */
  var ld = document.createElement("script"); ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org", "@type": "Menu", "@id": S.url + "/#menu", "name": "منيو " + S.name, "inLanguage": "ar",
    "hasMenuSection": MENU.map(function (c) {
      return { "@type": "MenuSection", "name": c.ar, "hasMenuItem": c.items.map(function (i) {
        return { "@type": "MenuItem", "name": i.ar, "alternateName": i.en, "description": i.d || undefined, "image": S.url + "/" + img(i.id),
          "offers": { "@type": "Offer", "price": i.p, "priceCurrency": S.currency } };
      }) };
    })
  });
  document.head.appendChild(ld);

  /* ---------- home ---------- */
  var plusIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  $("pills").innerHTML = MENU.map(function (c, i) { return '<button type="button" data-to="' + c.id + '" aria-pressed="' + (i === 0) + '">' + c.ar + "</button>"; }).join("");
  $("menu").innerHTML = MENU.map(function (c) {
    var pair = c.items.length === 2;
    return '<section class="cat" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '">' +
      '<div class="cat-h"><h2 id="h-' + c.id + '">' + c.ar + '</h2><span class="vs">' + (pair ? "<b>01</b> لو <b>02</b>" : c.en.toUpperCase()) + "</span></div>" +
      '<div class="grid' + (c.items.length === 3 ? " three" : c.items.length === 1 ? " one" : "") + '">' +
      c.items.map(function (i) {
        return '<div class="card">' +
          '<span class="ph"><img src="' + img(i.id, 1) + '" alt="' + esc(i.ar + " – " + i.en) + '" loading="lazy" decoding="async" width="360" height="360"></span>' +
          (pair ? '<span class="no">' + i.no + "</span>" : "") +
          '<div class="body"><h3><a class="lk" href="#' + i.id + '">' + i.ar + '</a></h3><p class="en">' + i.en + "</p>" +
          '<div class="ft"><span class="num">' + money(i.p) + '</span><button type="button" class="plus" data-quick="' + i.id + '" aria-label="ضيف ' + esc(i.ar) + '">' + plusIcon + "</button></div></div>" +
          "</div>";
      }).join("") + "</div></section>";
  }).join("");

  /* the two guys invite the customer to build the burger */
  var G = window.Guys, two = G ? '<span class="peek" aria-hidden="true">' + G.head("a") + G.head("b") + "</span>" : "";
  if (BLD && BUR[0] && BLD.has(BUR[0].id)) {
    var inv = document.createElement("a"); inv.className = "invite"; inv.href = "#" + BUR[0].id;
    inv.innerHTML = two + "<span><b>ركّب برگرك مثل ما تحب</b><small>شيل اللي ما تريده، وضيف دبل لحم</small></span>";
    $("cat-burger").appendChild(inv); $("peek").innerHTML = two.replace(/^<span[^>]*>|<\/span>$/g, "");
  }

  /* ask strip halfway down the menu */
  var ask = document.createElement("div"); ask.className = "ask";
  ask.innerHTML = '<h2>تريد تطلب مباشرة؟</h2><p>دزلنا رسالة أو اتصل بينا.</p><div class="reach" data-place="middle"></div>';
  var cats = document.querySelectorAll("#menu .cat"); if (cats.length > 2) cats[1].insertAdjacentElement("afterend", ask);
  $("navWa").href = "https://wa.me/" + S.whatsapp;
  document.querySelectorAll(".reach").forEach(reach);

  $("pills").addEventListener("click", function (e) { var b = e.target.closest("[data-to]"); if (b) $("cat-" + b.dataset.to).scrollIntoView({ behavior: "smooth" }); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) return; var id = en.target.id.slice(4);
      document.querySelectorAll("#pills button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.to === id); }); }); }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".cat").forEach(function (s) { io.observe(s); });
  }
  $("menu").addEventListener("click", function (e) {
    var q = e.target.closest("[data-quick]"); if (!q) return;
    e.preventDefault(); add(q.dataset.quick, 1); toast("انضاف " + ITEMS[q.dataset.quick].ar);
  });
  function quick() { document.querySelectorAll("[data-quick]").forEach(function (b) { var id = b.dataset.quick, n = 0; cart.forEach(function (q, k) { if (baseId(k) === id) n += q; }); b.classList.toggle("on", n > 0); b.innerHTML = n ? n : plusIcon; }); }

  /* ---------- item ---------- */
  function showItem(id) {
    var it = ITEMS[id], c = CAT[id]; if (curId !== id) { qty = 1; dbl = false; off = []; }
    var ed = editing && ITEMS[editing]; if (ed && ed.base === id || editing === id) { qty = cart.get(editing) || 1; dbl = !!ed.x2; off = ed.off || []; }
    curId = id; customised = false;
    var bld = !!BLD && BLD.has(id); $("build").hidden = !bld; $("spin").hidden = bld; $("v-item").classList.toggle("is-build", bld);
    $("crumb").textContent = c.en.toUpperCase() + " · " + it.no + " / " + String(c.items.length).padStart(2, "0");
    if (!bld) $("stage").innerHTML = '<div class="enter"><img class="spin" src="' + img(id) + '" alt="' + esc(it.ar + " – " + it.en) + '" width="900" height="900"></div>';
    $("sw").innerHTML = c.items.map(function (x, k) { return (k ? "<i>لو</i>" : "") + '<button type="button" data-go="' + x.id + '" aria-current="' + (x.id === id) + '" aria-label="' + esc(x.ar) + '">' + x.no + "</button>"; }).join("");
    $("iName").textContent = it.ar; $("iEn").textContent = it.en; $("iDesc").textContent = it.d || ""; $("iDesc").hidden = !it.d;
    $("sw").hidden = c.items.length < 2;
    $("bothBtn").hidden = c.items.length !== 2;
    $("dblBtn").hidden = !it.dbl;
    if (it.dbl) { $("dblName").textContent = DB.ar; $("dblSize").textContent = "قطعة لحم زيادة " + DB.size; $("dblP").innerHTML = '<bdi dir="ltr">+' + fmt(DB.p) + "</bdi><small>" + S.curLabel + "</small>"; }
    if (bld) BLD.show(id, off, dbl, {
      off: function (l) { off = l; if (!customised) { customised = true; T("CustomizeBurger", { content_ids: [id], content_name: it.en }, true); } },
      swipe: function () { var o = c.items.filter(function (x) { return x.id !== id; })[0]; if (o) location.replace("#" + o.id); },
      patty: function () { $("dblBtn").onclick(); }
    });
    qtyUI();
    document.title = it.ar + " · " + S.name;
    T("ViewContent", { content_ids: [id], content_name: it.en, content_category: c.en, content_type: "product", value: it.p, currency: S.currency });
  }
  function picked(id) { return custom(id, dbl && !!ITEMS[id].dbl, id === curId ? off : []); }
  function qtyUI() { $("qVal").textContent = qty; $("iTot").innerHTML = money(qty * ITEMS[picked(curId)].p); $("dblBtn").setAttribute("aria-pressed", dbl); $("bothX").textContent = dbl ? " " + DB.ar : ""; $("addBtn").textContent = editing ? "احفظ التعديل" : "ضيف للسلة"; if (editing) $("bothBtn").hidden = true; }
  $("dblBtn").onclick = function () { dbl = !dbl; qtyUI(); if (!$("build").hidden) BLD.set(off, dbl); };
  $("sw").addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b && b.dataset.go !== curId) location.replace("#" + b.dataset.go); });
  $("qPlus").onclick = function () { qty = Math.min(20, qty + 1); qtyUI(); };
  $("qMinus").onclick = function () { qty = Math.max(1, qty - 1); qtyUI(); };
  $("addBtn").onclick = function () { var id = picked(curId);
    if (editing) { replaceLine(editing, id, qty); save(); badge(true); quick(); location.hash = "cart"; return; } add(id, qty); toast("انضاف " + qty + " × " + ITEMS[id].ar); };
  $("bothBtn").onclick = function () { CAT[curId].items.forEach(function (x) { add(picked(x.id), qty); }); toast("انضاف الثنين" + (dbl ? " " + DB.ar : "") + " للسلة"); };

  /* ---------- cart ---------- */
  function add(id, n) {
    cart.set(id, (cart.get(id) || 0) + n); save(); badge(true); quick();
    T("AddToCart", { content_ids: [baseId(id)], content_name: ITEMS[id].en, content_type: "product", contents: [{ id: baseId(id), quantity: n, item_price: ITEMS[id].p }], value: ITEMS[id].p * n, currency: S.currency });
  }
  function totals() { var c = 0, t = 0; cart.forEach(function (q, id) { c += q; t += q * ITEMS[id].p; }); return { c: c, t: t }; }
  function badge(pop) {
    if (window.dealUI) window.dealUI(pop);
    var t = totals(), b = $("badge"); b.textContent = t.c; $("navTot").innerHTML = money(t.t);
    if (pop) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
  }
  /* cart line: add the extra meat to one burger, or take it off */
  function dblChip(i) {
    if (i.x2 !== true && i.dbl) return '<button type="button" class="x2" data-swap="' + i.id + '" data-to="' + i.dbl + '" aria-label="ضيف ' + esc(DB.ar) + " لـ" + esc(i.ar) + '">+ ' + DB.ar + ' <span class="num">' + fmt(DB.p) + "</span></button>";
    if (i.x2) return '<button type="button" class="x2 off" data-swap="' + i.id + '" data-to="' + custom(i.base, false, i.off || []) + '">شيل الدبل</button>';
    return "";
  }
  /* edited burger: takes the place of the old line, or joins a line that is already the same */
  function replaceLine(from, to, n) {
    var next = new Map(), joined = from !== to && cart.has(to);
    cart.forEach(function (q, id) { if (id === from) { if (!joined) next.set(to, n); } else next.set(id, joined && id === to ? q + n : q); });
    cart = next;
  }
  function swapOne(from, to) {
    known(to);
    var next = new Map(), had = cart.has(to);
    cart.forEach(function (q, id) {
      if (id === from) { if (q > 1) next.set(id, q - 1); if (!had) next.set(to, 1); }
      else next.set(id, id === to ? q + 1 : q);
    });
    cart = next;
  }
  function renderCart() {
    var t = totals(); $("cartFull").hidden = !t.c; $("cartEmpty").hidden = !!t.c; if (!t.c) return;
    if (!code) code = "2G-" + String(Math.floor(1000 + Math.random() * 9000));
    $("cl").innerHTML = [...cart].map(function (r) { var id = r[0], q = r[1], i = ITEMS[id];
      return '<div class="ci"><img src="' + (i.thumb || img(id, 1)) + '" alt="" width="60" height="60"><div><h3>' + i.ar + "</h3>" + (i.wo ? '<p class="no-x">بدون ' + i.wo + "</p>" : "") + '<span class="num">' + money(i.p * q) + '</span><div class="chips">' + dblChip(i) + (BLD && BLD.has(baseId(id)) ? '<button type="button" class="x2 off" data-edit="' + id + '">عدّل</button>' : "") + "</div></div>" +
        '<span class="step"><button type="button" data-dec="' + id + '" aria-label="نقّص ' + esc(i.ar) + '">−</button><span>' + q + '</span><button type="button" data-inc="' + id + '" aria-label="زيد ' + esc(i.ar) + '">+</button></span></div>'; }).join("");
    $("sCount").textContent = t.c + " قطعة"; $("sSub").innerHTML = money(t.t); $("sTot").innerHTML = money(t.t); $("oCode").textContent = "ORDER #" + code; tray(); link();
  }

  /* the tray: what is in the cart as photos, and what is not yet as moving sketches that can be tapped */
  var SPOT = [[86, 19], [86, 81], [14, 50], [86, 50], [14, 19], [14, 81]], SIDES = [];
  MENU.forEach(function (c) { if (c.id !== "burger") SIDES = SIDES.concat(c.items); });
  function tray(added) {
    if (!G) { $("tray").hidden = true; return; }
    var spot = function (x, y, s, h, n, cls) { return '<span class="' + (cls || "") + '" style="--x:' + x + "%;--y:" + y + "%;--s:" + s + '%">' + h + (n > 1 ? "<em>×" + n + "</em>" : "") + "</span>"; };
    var sum = {}, mid = []; cart.forEach(function (q, id) { var b = baseId(id); if (ITEMS[id].offer || BUR.indexOf(ITEMS[b]) > -1) { if (!sum[b]) mid.push(b); } sum[b] = (sum[b] || 0) + q; });
    var h = mid.length ? mid.slice(0, 2).map(function (b, i) { var one = mid.length < 2; return spot(one ? 50 : i ? 58 : 42, one ? 50 : i ? 66 : 34, one ? 34 : 27, '<img src="' + (ITEMS[b].thumb || img(b, 1)) + '" alt="">', sum[b]); }).join("")
      : spot(50, 50, 30, '<a href="#' + BUR[0].id + '" aria-label="ضيف برگر">' + G.food("burger") + "</a>");
    SIDES.slice(0, SPOT.length).forEach(function (s, i) { var p = SPOT[i], q = sum[s.id];
      h += q ? spot(p[0], p[1], 19, '<img src="' + img(s.id, 1) + '" alt="">', q, added === s.id ? "in" : "") : spot(p[0], p[1], 19, '<button type="button" data-tray="' + s.id + '" aria-label="ضيف ' + esc(s.ar) + '">' + G.food(s.id) + "<i>+</i></button>"); });
    $("tray").innerHTML = h;
  }
  $("tray").addEventListener("click", function (e) { var b = e.target.closest("[data-tray]"); if (!b) return; var id = b.dataset.tray; add(id, 1); renderCart(); tray(id); toast("انضاف " + ITEMS[id].ar + " · " + fmt(ITEMS[id].p)); });
  $("cl").addEventListener("click", function (e) {
    var i = e.target.closest("[data-inc]"), d = e.target.closest("[data-dec]"), x = e.target.closest("[data-swap]"), ed = e.target.closest("[data-edit]");
    if (ed) { editing = ed.dataset.edit; curId = null; location.hash = baseId(editing); return; }
    if (x) swapOne(x.dataset.swap, x.dataset.to);
    if (i) cart.set(i.dataset.inc, cart.get(i.dataset.inc) + 1);
    if (d) { var id = d.dataset.dec, q = cart.get(id) - 1; if (q > 0) cart.set(id, q); else cart.delete(id); }
    if (i || d || x) { save(); badge(false); renderCart(); quick(); }
  });
  $("clearBtn").onclick = function () { cart.clear(); code = ""; save(); badge(false); renderCart(); quick(); };

  var isDel = function () { return $("tDel").checked; };
  /* same spelling for ة/ه, أ/ا and spaces, so any way of typing the area matches */
  function plain(s) { return s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/ة/g, "ه").replace(/[أإآ]/g, "ا").replace(/\s+/g, " "); }
  function freeHere() {
    if (!FD || !isDel()) return false;
    var a = plain($("fAddr").value);
    FD.not.forEach(function (w) { a = a.split(plain(w)).join(" "); });
    return FD.words.some(function (w) { return a.indexOf(plain(w)) > -1; });
  }
  function delUI() {
    var free = freeHere(), typed = $("fAddr").value.trim();
    $("sDel").hidden = !isDel(); $("sDelV").classList.toggle("fr", free);
    $("sDelV").textContent = free ? "مجاني" : FD && !typed ? "مجاني " + FD.to + "، والباقي حسب المنطقة" : "يحدده الكاشير حسب منطقتك";
  }
  function orderLine(id, q) { return "• " + q + " × " + ITEMS[id].ar + (ITEMS[id].x2 ? " (لحم زيادة " + DB.size + ")" : "") + " — " + fmt(q * ITEMS[id].p) + (ITEMS[id].wo ? "\n   بدون: " + ITEMS[id].wo : ""); }
  /* direct WhatsApp buttons: greeting + the cart, plus the item being viewed if it isn't in the cart yet */
  function directMessage() {
    var rows = [...cart], id = !$("v-item").hidden && picked(curId);
    if (id && !cart.has(id)) rows.push([id, qty]);
    var m = ["هلا 2 Guys، أريد أطلب" + (rows.length ? ":" : "")];
    if (rows.length) m.push.apply(m, rows.map(function (r) { return orderLine(r[0], r[1]); }).concat(["", "المجموع: " + fmt(rows.reduce(function (t, r) { return t + r[1] * ITEMS[r[0]].p; }, 0)) + " " + S.curLabel + (FD ? " (بدون التوصيل، ومجاني " + FD.to + ")" : " (بدون التوصيل)")]));
    var s = sourceLine(); if (s) m.push("", s);
    return m.join("\n");
  }
  function message() {
    var m = ["هلا 2 Guys، طلب جديد #" + code, ""]
      .concat([...cart].map(function (r) { return orderLine(r[0], r[1]); }))
      .concat(["", "المجموع: " + fmt(totals().t) + " " + S.curLabel + (freeHere() ? "" : " (بدون التوصيل)"), "النوع: " + (isDel() ? "توصيل" + (freeHere() ? " (مجاني، " + FD.area + ")" : "") : "استلام"), "الاسم: " + $("fName").value.trim()]);
    if (isDel()) m.push("العنوان: " + $("fAddr").value.trim());
    var n = $("fNote").value.trim(); if (n) m.push("ملاحظات: " + n);
    var s = sourceLine(); if (s) m.push("", s);
    return m.join("\n");
  }
  /* one of the guys climbs on the WhatsApp button once the order can be sent */
  if (G) $("ready").innerHTML = G.head("a");
  function guide() {
    var ok = !!G && !!cart.size && !$("v-cart").hidden && !validate(), was = !$("ready").hidden; $("ready").hidden = !ok; $("send").classList.toggle("up", ok);
    if (ok && !was) setTimeout(function () { var w = $("waBtn").getBoundingClientRect(); G.look(w.left + w.width / 2, w.bottom); G.cheer($("ready")); }, 400);
  }
  function link() { delUI(); guide(); $("waBtn").href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(message()); }
  function validate() {
    if (!$("fName").value.trim()) return "اكتب اسمك حتى نعرف الطلب منو.";
    if (isDel() && !$("fAddr").value.trim()) return "اكتب المنطقة وأقرب نقطة دالة حتى يوصلك الدلفري.";
    return "";
  }
  function showErr(v) { $("err").textContent = v; $("err").hidden = false; }
  $("form").addEventListener("input", function () { $("addrWrap").hidden = !isDel(); $("err").hidden = true; link(); });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); });
  $("waBtn").addEventListener("click", function (e) {
    var v = validate(); if (v) { e.preventDefault(); showErr(v); return; }
    link();
    var p = cartPayload(); p.order_type = isDel() ? "delivery" : "pickup";
    T("Lead", p); T("Contact", { value: p.value, currency: S.currency }); T("WhatsAppOrder", p, true);
    toast("كمّل الإرسال بالواتساب");
  });
  $("copyBtn").addEventListener("click", function () {
    var v = validate(); if (v) { showErr(v); return; }
    var b = $("copyBtn"), fail = function () { b.textContent = "ما انْسخ، صوّر الفاتورة"; };
    try { navigator.clipboard.writeText(message()).then(function () { b.textContent = "تم النسخ ✓"; }, fail); } catch (e) { fail(); }
  });

  /* ---------- offers popup ---------- */
  if (OF.length) {
    var WINGS = (CAT.w1 || { items: [] }).items, cheap = BUR.slice().sort(function (x, y) { return x.p - y.p; });
    var pick = {};
    var dlg = document.createElement("div"); dlg.className = "ofr"; dlg.hidden = true; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-labelledby", "ofrH");
    var tile = function (o, it, kind, k) {
      var free = kind !== "b";
      return '<button type="button" class="tl' + (free ? " tf" : "") + '" ' + (kind === "b" ? 'data-ob="' + o.id + ':' + k + '"' : kind === "w" ? 'data-ow="' + o.id + ':' + it.id + '" role="radio"' : 'disabled') + '>' +
        '<span class="ph"><img src="' + img(it.id, 1) + '" alt="" width="64" height="64">' + (kind === "b" ? '<b class="ct" data-ov="' + o.id + ':' + k + '"></b>' : '') + '</span>' +
        '<span class="nm">' + it.ar + '</span><span class="pz">' + (free ? "مجاناً" : money(it.p)) + '</span>' +
        (kind === "b" ? '<span class="mn" data-om="' + o.id + ':' + k + '" role="button" aria-label="شيل ' + esc(it.ar) + '">−</span>' : '') + '</button>';
    };
    dlg.innerHTML = '<div class="ofr-bg" data-x></div><div class="ofr-box"><div class="ofr-top"><div><p class="ofr-k">OFFERS</p><h2 id="ofrH">عروض <em><bdi dir="ltr">2 Guys</bdi></em></h2></div><button type="button" class="ofr-x" data-x><span aria-hidden="true">×</span>اغلق</button></div>' +
      '<p class="ofr-s">اضغط على العرض، واختار البرگر اللي تريده.</p>' +
      OF.map(function (o) {
        pick[o.id] = { c: cheap.map(function () { return 0; }), w: WINGS[0] ? WINGS[0].id : "w1" };
        var hasW = o.free.indexOf("wings") > -1, others = o.free.filter(function (f) { return f !== "wings" && ITEMS[f]; });
        return '<div class="ofc" data-o="' + o.id + '">' +
          '<button type="button" class="ofc-hd" data-open="' + o.id + '" aria-expanded="false"><span class="ofc-n">' + o.n + '</span><span class="ofc-t"><b>' + (o.head || o.title) + '</b><small>من <span class="num">' + money(cheap[0].p * o.n) + '</span></small></span><span class="ofc-go">اختار</span></button>' +
          '<div class="ofc-bd">' +
            '<p class="sh"><span>١</span> اختار ' + o.n + ' برگر <em data-oq="' + o.id + '"></em></p>' +
            '<div class="tls">' + cheap.map(function (b, k) { return tile(o, b, "b", k); }).join("") + '</div>' +
            (hasW && WINGS.length ? '<p class="sh"><span>٢</span> الأجنحة علينا، اختار الصوص</p><div class="tls" role="radiogroup" aria-label="نوع الأجنحة">' + WINGS.map(function (w) { return tile(o, w, "w"); }).join("") + '</div>' : '') +
            (others.length ? '<p class="sh"><span>٣</span> وهم علينا</p><div class="tls">' + others.map(function (f) { return tile(o, ITEMS[f], "f"); }).join("") + '</div>' : '') +
            '<div class="ofc-ft"><span class="num" data-op="' + o.id + '"></span><button type="button" class="btn" data-oa="' + o.id + '" disabled></button></div>' +
          '</div></div>';
      }).join("") + '<p class="ofr-n">تدفع سعر البرگر بس. ' + (FD ? "التوصيل مجاني " + FD.to + "، والباقي حسب المنطقة." : "التوصيل حسب منطقتك.") + '</p><button type="button" class="ofr-close" data-x>اغلق</button></div>';
    document.body.appendChild(dlg);
    var tot = function (s) { return s.c.reduce(function (x, y) { return x + y; }, 0); };
    var oUI = function () {
      OF.forEach(function (o) { var s = pick[o.id], n = tot(s), left = o.n - n;
        s.c.forEach(function (v, k) { var e = dlg.querySelector('[data-ov="' + o.id + ':' + k + '"]'); e.textContent = v ? "×" + v : ""; e.closest(".tl").classList.toggle("on", v > 0); });
        dlg.querySelectorAll('[data-ow^="' + o.id + ':"]').forEach(function (b) { var on = b.dataset.ow.split(":")[1] === s.w; b.setAttribute("aria-checked", on); b.classList.toggle("on", on); });
        dlg.querySelector('[data-oq="' + o.id + '"]').textContent = n + "/" + o.n;
        var p = s.c.reduce(function (x, v, k) { return x + v * cheap[k].p; }, 0);
        dlg.querySelector('[data-op="' + o.id + '"]').innerHTML = n ? money(p) : "";
        var btn = dlg.querySelector('[data-oa="' + o.id + '"]'); btn.disabled = left > 0;
        btn.textContent = left > 0 ? (n ? "باقي " + left + " برگر" : "اختار " + o.n + " برگر") : "ضيف العرض للسلة";
      });
    };
    var openCard = function (id) {
      dlg.querySelectorAll(".ofc").forEach(function (c) { var on = c.dataset.o === id && !c.classList.contains("open"); c.classList.toggle("open", on); c.querySelector(".ofc-hd").setAttribute("aria-expanded", on); });
      var c = dlg.querySelector('.ofc[data-o="' + id + '"]'); if (c.classList.contains("open")) setTimeout(function () { c.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 30);
    };
    var lastFocus;
    var fromCart = null;
    var openOffers = function (auto, pre) { lastFocus = document.activeElement; dlg.hidden = false; document.documentElement.classList.add("lock");
      dlg.querySelectorAll(".ofc").forEach(function (c) { c.classList.remove("open"); c.querySelector(".ofc-hd").setAttribute("aria-expanded", "false"); });
      OF.forEach(function (o) { pick[o.id].c = cheap.map(function () { return 0; }); });
      fromCart = pre || null;
      if (pre) { pick[pre.id].c = pre.c.slice(); openCard(pre.id); }
      oUI();
      var bx = dlg.querySelector(".ofr-box"); bx.tabIndex = -1; bx.focus({ preventScroll: true });
      T("ViewOffers", { auto: !!auto }, true); try { sessionStorage.setItem("2g_ofr", "1"); } catch (e) {} };
    var closeOffers = function () { dlg.hidden = true; document.documentElement.classList.remove("lock"); if (lastFocus && lastFocus.focus) lastFocus.focus(); };
    var cE = function (name, id) { try { if (typeof window.clarity === "function") { if (id) window.clarity("set", "offer", id); window.clarity("event", name); } } catch (e) {} };
    var nudge = function (el) { el.classList.remove("nope"); void el.offsetWidth; el.classList.add("nope"); };
    dlg.addEventListener("click", function (e) {
      var t = e.target, b;
      if (t.closest("[data-x]")) return closeOffers();
      if ((b = t.closest("[data-open]"))) { if (!b.closest(".ofc").classList.contains("open")) cE("offer_opened", b.dataset.open); return openCard(b.dataset.open); }
      if ((b = t.closest("[data-om]"))) { var m = b.dataset.om.split(":"), sm = pick[m[0]]; if (sm.c[+m[1]] > 0) sm.c[+m[1]]--; return oUI(); }
      if ((b = t.closest("[data-ob]"))) { var q = b.dataset.ob.split(":"), s = pick[q[0]];
        if (tot(s) >= OFB[q[0]].n) return nudge(dlg.querySelector('[data-oq="' + q[0] + '"]').parentNode);
        s.c[+q[1]]++; cE("burger_picked", q[0]); return oUI(); }
      if ((b = t.closest("[data-ow]"))) { var w = b.dataset.ow.split(":"); pick[w[0]].w = w[1]; return oUI(); }
      if ((b = t.closest("[data-oa]")) && !b.disabled) { var s2 = pick[b.dataset.oa], id = b.dataset.oa + "-" + s2.c.join("-") + "-" + s2.w; offerItem(id);
        var conv = fromCart && fromCart.id === b.dataset.oa;
        if (conv) s2.c.forEach(function (v, k) { var bid = cheap[k].id, have = cart.get(bid) || 0, take = Math.min(v, have); if (take) { if (have - take > 0) cart.set(bid, have - take); else cart.delete(bid); } });
        add(id, 1); cE("offer_completed", b.dataset.oa);
        if (conv) { cE("offer_upsold", b.dataset.oa); T("OfferUpsell", { offer: b.dataset.oa, value: ITEMS[id].p, currency: S.currency }, true); }
        closeOffers(); if (!$("v-cart").hidden) renderCart(); quick();
        toast(conv ? "تحوّل طلبك لـ" + OFB[b.dataset.oa].title + "، والمجاني انضاف" : "انضاف " + OFB[b.dataset.oa].title + " للسلة"); }
    });
    /* deal nudge: tells the customer when the burgers already in the cart qualify (or almost) for an offer */
    var byN = OF.slice().sort(function (x, y) { return x.n - y.n; });
    var deal = document.createElement("div"); deal.className = "deal"; deal.hidden = true; deal.setAttribute("role", "status");
    document.body.appendChild(deal);
    var dealOff = false; try { dealOff = sessionStorage.getItem("2g_deal") === "x"; } catch (e) {}
    var lastKey = "";
    window.dealUI = function (pop) {
      var cnt = cheap.map(function (b) { return cart.get(b.id) || 0; }), n = cnt.reduce(function (x, y) { return x + y; }, 0);
      var hasOffer = false; cart.forEach(function (q, id) { if (ITEMS[id] && ITEMS[id].offer) hasOffer = true; });
      var show = !dealOff && !hasOffer && n > 0 && !!byN.length;
      deal.hidden = !show; document.body.classList.toggle("has-deal", show); if (!show) return;
      var o = byN.filter(function (x) { return x.n <= n; }).pop(), next = byN.filter(function (x) { return x.n > n; })[0];
      var html, act, pre;
      if (!o) { // not enough yet: nudge to the first offer
        var miss = next.n - n;
        html = '<b>ضيف ' + (miss === 1 ? "برگر ثاني" : miss + " برگر") + '، و' + freeLine(next) + ' علينا</b><small>عرض ' + next.n + ' برگر · تكدر تختار أي نوع</small>';
        act = "ضيف"; pre = { id: next.id, c: cnt.slice() };
      } else {
        var c = cnt.slice(), left = o.n; c = c.map(function (v) { var t = Math.min(v, left); left -= t; return t; });
        html = '<b>عندك ' + o.n + ' برگر، ' + freeLine(o) + ' علينا!</b><small>' + (o.free.indexOf("wings") > -1 ? "اختار الصوص وخذها مجاناً" : "خذها مجاناً") + '</small>';
        act = "استلمها"; pre = { id: o.id, c: c };
      }
      deal.innerHTML = '<span class="dg" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 4 8.5 4 6 6.5 8 8M12 8s1.5-4 3.5-4S18 6.5 16 8"/></svg></span><span class="dt">' + html + '</span><button type="button" class="da">' + act + '</button><button type="button" class="dx" aria-label="سد">×</button>';
      deal.querySelector(".da").onclick = function () { cE(o ? "deal_claim" : "deal_nudge", pre.id); openOffers(false, pre); };
      deal.querySelector(".dx").onclick = function () { dealOff = true; try { sessionStorage.setItem("2g_deal", "x"); } catch (e) {} window.dealUI(); };
      var key = (o ? o.id : "n") + n; if (key !== lastKey) { lastKey = key; deal.classList.remove("in"); void deal.offsetWidth; deal.classList.add("in"); }
    };
    var freeLine = function (o) { var hasW = o.free.indexOf("wings") > -1, fr = o.free.filter(function (f) { return f !== "wings" && ITEMS[f]; }).length; return hasW && fr ? "الأجنحة والبطاطا" : hasW ? "الأجنحة" : "البطاطا"; };
    window.dealUI();
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !dlg.hidden) closeOffers(); });
    var ob = document.createElement("button"); ob.type = "button"; ob.className = "ofr-btn"; ob.innerHTML = "<span>العروض</span><b>" + OF.length + "</b>";
    ob.onclick = function () { openOffers(false); };
    document.querySelector(".hero .tx").insertBefore(ob, document.querySelector(".hero h1"));
    var nb = document.createElement("button"); nb.type = "button"; nb.className = "o"; nb.id = "navOffers"; nb.setAttribute("aria-haspopup", "dialog");
    nb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 4 8.5 4 6 6.5 8 8M12 8s1.5-4 3.5-4S18 6.5 16 8"/></svg>عروض';
    nb.onclick = function () { openOffers(false); };
    $("navHome").insertAdjacentElement("afterend", nb);
    var seen = false; try { seen = sessionStorage.getItem("2g_ofr") === "1"; } catch (e) {}
    if (!seen) setTimeout(function () { if (!$("v-home").hidden && dlg.hidden) openOffers(true); }, 1400);
  }

  /* ---------- toast + routing ---------- */
  var tt;
  function toast(s) { var t = $("toast"); t.textContent = s; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 1700); }
  var HOME_TITLE = document.title;
  function route() {
    var h = decodeURIComponent(location.hash.slice(1)), view = h === "cart" ? "cart" : CAT[h] ? "item" : "home";
    ["home", "item", "cart"].forEach(function (v) { $("v-" + v).hidden = v !== view; });
    if (view !== "item") editing = "";
    $("navHome").setAttribute("aria-current", view === "home");
    $("navWa").hidden = view === "cart";   // the cart has its own WhatsApp button that sends the full order
    if (view === "item") showItem(h); else document.title = HOME_TITLE;
    if (view === "cart") { renderCart(); if (cart.size && !checkoutTracked) { checkoutTracked = true; T("InitiateCheckout", cartPayload()); } }
    else checkoutTracked = false;
    window.scrollTo(0, 0);
  }
  $("navHome").onclick = function () { location.hash = "home"; };
  $("navCart").onclick = function () { location.hash = "cart"; };
  window.addEventListener("hashchange", route);
  badge(false); quick(); route();
  /* the first burger's layers, ready before the customer opens it */
  if (BLD && BUR[0] && BLD.has(BUR[0].id)) window.addEventListener("load", function () { setTimeout(function () { BLD.load(BUR[0].id); }, 1200); });
})();
