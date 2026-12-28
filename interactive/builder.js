/* 2 Guys Burger: interactive menu.
   Step 1 builds the burger layer by layer, step 2 fills the tray, step 3 sends the order on WhatsApp.
   Names, prices, double meat and free delivery all come from js/config.js.
   Sends the same Pixel, GA4 and Clarity events as the main menu (js/app.js), marked menu: "interactive".
   data-trial on <body> marks the WhatsApp message as a test. */
(function () {
  "use strict";
  var S = window.SITE, ROOT = document.documentElement.dataset.root || "", TRIAL = !!document.body.dataset.trial;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString("en-US"); };
  var ITEMS = {}, SIDES = [], BURGERS = [];
  window.MENU.forEach(function (c) { c.items.forEach(function (it) { ITEMS[it.id] = it; (c.id === "burger" ? BURGERS : SIDES).push(it); }); });
  var DB = window.DOUBLE && DOUBLE.on ? DOUBLE : null;
  var FD = window.FREE_DELIVERY && FREE_DELIVERY.on ? FREE_DELIVERY : null;
  var pic = function (id, thumb) { return ROOT + "assets/img/menu/" + id + (thumb ? "-t" : "") + ".webp"; };
  var layer = function (n) { return ROOT + "assets/img/layers/" + n + ".webp"; };
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ---------- recipes, bottom to top ----------
     img: file in assets/img/layers · w: width against the bun · t: thickness once stacked
     k: ingredient the customer can take off · alt: picture shown without it (the layer itself stays) */
  var RECIPE = {
    b2: [
      { img: "c-base", alt: "base", k: "sauce", ar: "صوص", w: 1, t: .125 },
      { img: "c-lettuce", k: "lettuce", ar: "خس", w: 1.08, t: .05 },
      { img: "tomato", k: "tomato", ar: "طماطة", w: .96, t: .045 },
      { img: "onion", k: "onion", ar: "بصل", w: .86, t: .02 },
      { img: "patty", x2: 1, w: .98, t: .13 },
      { img: "c-patty", alt: "patty", k: "cheese", ar: "جبن", w: .99, t: .13 },
      { img: "c-bacon", k: "bacon", ar: "بيكن لحم", w: 1.2, t: .03 },
      { img: "c-top", w: 1.01, t: 0 }
    ],
    b1: [
      { img: "t-base", alt: "base", k: "mayo", ar: "ترافل مايو", w: 1, t: .125 },
      { img: "t-lettuce", k: "lettuce", ar: "خس", w: 1.06, t: .05 },
      { img: "t-mush", k: "mushroom", ar: "مشروم", w: .96, t: .06 },
      { img: "patty", x2: 1, w: .98, t: .13 },
      { img: "t-patty", alt: "patty", k: "cheese", ar: "جبن", w: 1, t: .12 },
      { img: "t-sauce", k: "sauce", ar: "صلصة ترافل", w: .95, t: .035 },
      { img: "t-top", w: 1.01, t: 0 }
    ]
  };
  /* height ÷ width of every layer picture, so the stack can be placed before the pictures load */
  var RATIO = { "c-top": .429, "c-bacon": .287, "c-patty": .415, "c-lettuce": .272, "c-base": .41, "t-top": .443, "t-sauce": .286, "t-patty": .344, "t-mush": .24, "t-lettuce": .294, "t-base": .373, onion: .366, tomato: .347, patty: .443, base: .408 };
  BURGERS = BURGERS.filter(function (b) { return RECIPE[b.id]; });

  /* ---------- order ---------- */
  var fresh = function (id) { return { id: id, off: [], x2: false, q: 1 }; };
  var st = { burgers: [fresh(BURGERS[0].id)], cur: 0, sides: {}, f: {}, code: "" };
  /* ad source: same key as the main menu, so it survives moving between the two */
  var src = {};
  try {
    var qs = new URLSearchParams(location.search);
    ["utm_source", "utm_campaign", "utm_content"].forEach(function (k) { if (qs.get(k)) src[k] = qs.get(k).slice(0, 60); });
    if (qs.get("fbclid")) src.fbclid = 1;
    if (Object.keys(src).length) sessionStorage.setItem("2g_src", JSON.stringify(src)); else src = JSON.parse(sessionStorage.getItem("2g_src") || "{}");
  } catch (e) {}
  function source() { var p = [src.utm_source, src.utm_campaign, src.utm_content].filter(Boolean); return "المصدر: المنيو التفاعلي" + (p.length ? " / " + p.join(" / ") : src.fbclid ? " / إعلان فيسبوك/انستغرام" : ""); }

  /* tracking */
  var T = function (ev, p, custom) { p = Object.assign({ menu: "interactive" }, p); if (window.track) track(ev, p, custom); if (window.gaTrack) gaTrack(ev, p); if (window.clTrack) clTrack(ev, p); };
  try { if (typeof window.clarity === "function") clarity("set", "menu", "interactive"); } catch (e) {}
  var once = {}, one = function (k, f) { if (!once[k]) { once[k] = 1; f(); } };
  function tAdd(id, q, p) { T("AddToCart", { content_ids: [id], content_name: ITEMS[id].en, content_type: "product", contents: [{ id: id, quantity: q, item_price: p }], value: q * p, currency: S.currency }); }
  function payload() {
    var c = st.burgers.map(function (b) { return { id: b.id, quantity: b.q, item_price: price(b) }; }).concat(Object.keys(st.sides).map(function (k) { return { id: k, quantity: st.sides[k], item_price: ITEMS[k].p }; }));
    return { content_ids: c.map(function (x) { return x.id; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), content_type: "product", contents: c, num_items: c.reduce(function (t, x) { return t + x.quantity; }, 0), value: total(), currency: S.currency };
  }

  try {
    var old = JSON.parse(localStorage.getItem("2g_build"));
    if (old && old.burgers.every(function (b) { return RECIPE[b.id] && b.off && b.q > 0; })) { st = Object.assign(st, old); if (!DB) st.burgers.forEach(function (b) { b.x2 = false; }); Object.keys(st.sides).forEach(function (k) { if (!ITEMS[k]) delete st.sides[k]; }); }
  } catch (e) {}
  /* the last order was sent over 30 minutes ago: start a new one, keep the name and address */
  if (st.sent && Date.now() - st.sent > 18e5) st = { burgers: [fresh(BURGERS[0].id)], cur: 0, sides: {}, f: st.f, code: "" };
  if (!st.burgers[st.cur]) st.cur = 0;
  var save = function () { try { localStorage.setItem("2g_build", JSON.stringify(st)); } catch (e) {} };
  var B = function () { return st.burgers[st.cur]; };
  var price = function (b) { return ITEMS[b.id].p + (b.x2 && DB ? DB.p : 0); };
  var total = function () {
    return st.burgers.reduce(function (t, b) { return t + price(b) * b.q; }, 0) + Object.keys(st.sides).reduce(function (t, k) { return t + ITEMS[k].p * st.sides[k]; }, 0);
  };
  var without = function (b) { return RECIPE[b.id].filter(function (l) { return l.k && b.off.indexOf(l.k) > -1; }).map(function (l) { return l.ar; }); };

  var shown = 0, rolling;
  function money() {
    var to = total(), from = shown, t0 = performance.now(); save(); cancelAnimationFrame(rolling);
    if (still || !from) { shown = to; $("tot").textContent = fmt(to); return; }
    (function step(t) { var k = Math.max(0, Math.min(1, (t - t0) / 380)); shown = Math.round((from + (to - from) * k) / 250) * 250; if (k === 1) shown = to; $("tot").textContent = fmt(shown); if (k < 1) rolling = requestAnimationFrame(step); })(t0);
  }

  /* ---------- step 1: the burger. Every layer is a spring that chases its place in the stack ---------- */
  var parts = [], open = 1, raf = 0, shade, W = 230, cx = 120, H = 400;
  function makeStack(intro) {
    var b = B(), it = ITEMS[b.id]; one("v" + b.id, function () { T("ViewContent", { content_ids: [b.id], content_name: it.en, content_category: "Burgers", content_type: "product", value: it.p, currency: S.currency }); });
    $("stack").innerHTML = '<div class="shade"></div>'; shade = $("stack").firstChild;
    parts = RECIPE[b.id].filter(function (l) { return !l.x2 || DB; }).map(function (l, i) {
      var e = new Image(); e.alt = ""; e.style.zIndex = i + 1; $("stack").appendChild(e);
      return { l: l, e: e, src: "", x: 0, y: intro ? -260 : 0, vx: 0, vy: 0, a: intro ? 0 : 1, wait: intro && !still ? i * 95 : 0, placed: !intro };
    });
    /* pill order follows the burger from top to bottom */
    $("tags").innerHTML = RECIPE[b.id].filter(function (l) { return l.k; }).reverse().map(function (l) { return '<button type="button" data-k="' + l.k + '"><span>' + l.ar + "</span></button>"; }).join("");
    $("wires").innerHTML = RECIPE[b.id].filter(function (l) { return l.k; }).map(function (l) { return '<path data-w="' + l.k + '"/>'; }).join("");
    measure(); burgerUI(); if (!intro) parts.forEach(function (p) { p.x = p.tx; p.y = p.ty; p.a = p.ta; });
    run();
  }
  var on = function (p) { var b = B(); return p.l.x2 ? b.x2 : !p.l.k || p.l.alt || b.off.indexOf(p.l.k) < 0; };
  function measure() {
    var r = $("stage").getBoundingClientRect(); if (!r.width) return;
    var tag = $("tags").firstChild ? $("tags").firstChild.offsetWidth : 104;
    H = r.height; W = Math.min((r.width - tag - 22) / 1.2, 260); cx = (r.width - tag - 12) / 2;
  }
  function place() {
    var live = parts.filter(on), thick = live.reduce(function (t, p) { return t + p.l.t * W; }, 0);
    var topH = RATIO[parts[parts.length - 1].l.img] * W, room = H - 56 - thick - topH, gap = Math.max(0, Math.min(46, room / (live.length - 1))) * open;
    var y = open ? H - 50 - Math.max(0, room - gap * (live.length - 1)) / 2 : H / 2 + (thick + topH) / 2;
    shade.style.cssText += ";width:" + W * 1.15 + "px;height:" + W * .2 + "px;transform:translate(" + (cx - W * .575) + "px," + (y - W * .13) + "px)";
    parts.forEach(function (p) {
      var b = B(), bare = p.l.alt && b.off.indexOf(p.l.k) > -1, name = bare ? p.l.alt : p.l.img, w = p.l.w * W;
      if (p.src !== name) { p.src = name; p.e.src = layer(name); p.h = RATIO[name] * w; p.e.style.width = w + "px"; }
      p.h = RATIO[name] * w; p.e.style.width = w + "px"; p.tx = cx - w / 2;
      p.ty = y - p.h; p.ta = 1;
      if (on(p)) y -= p.l.t * W + gap; else { p.tx = p.l.x2 ? p.tx : -W * 1.3; p.ta = 0; if (p.l.x2) p.ty -= 150; }
    });
    var tags = [].slice.call($("tags").children), n = tags.length, s = Math.min(58, (H - 60) / n), y0 = H / 2 - s * (n - 1) / 2;
    tags.forEach(function (t, i) { t.style.top = y0 + i * s + "px"; t.cy = y0 + i * s; });
  }
  function draw() {
    parts.forEach(function (p) { p.e.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px)"; p.e.style.opacity = p.a.toFixed(2); });
    [].forEach.call($("tags").children, function (t) {
      var k = t.dataset.k, p = parts.filter(function (q) { return q.l.k === k; })[0], w = $("wires").querySelector('[data-w="' + k + '"]');
      var off = B().off.indexOf(k) > -1, x1 = t.offsetLeft, x2 = p.x + p.l.w * W * .93, y2 = p.y + p.h * (p.l.alt ? .34 : .5);
      w.setAttribute("d", "M" + x1 + " " + t.cy + "C" + (x1 - 14) + " " + t.cy + " " + (x2 + 14) + " " + y2.toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1));
      w.style.opacity = off || p.a < .9 ? 0 : "";
    });
  }
  var last = 0;
  function run() { place(); if (still) { parts.forEach(function (p) { p.x = p.tx; p.y = p.ty; p.a = p.ta; }); draw(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(t) {
    var ms = Math.min(40, Math.max(0, t - last)), busy = false; last = t;
    parts.forEach(function (p) {
      if (p.wait > 0) { p.wait -= ms; p.x = p.tx; busy = true; return; }
      for (var i = 0; i < 4; i++) { var d = ms / 4000; p.vx += ((p.tx - p.x) * 190 - p.vx * 20) * d; p.vy += ((p.ty - p.y) * 260 - p.vy * 21) * d; p.x += p.vx * d; p.y += p.vy * d; }
      p.a += (p.ta - p.a) * Math.min(1, ms / 90);
      if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.vx) + Math.abs(p.vy) > .6 || Math.abs(p.ta - p.a) > .01) busy = true; else { p.x = p.tx; p.y = p.ty; p.a = p.ta; }
    });
    draw(); raf = busy ? requestAnimationFrame(tick) : 0;
  }
  function hint(s) { $("hint").textContent = s; }
  function burgerUI() {
    var b = B(), no = without(b);
    $("types").innerHTML = BURGERS.map(function (x) { return '<button type="button" role="radio" data-t="' + x.id + '" aria-checked="' + (x.id === b.id) + '">' + x.ar + "<small>" + fmt(x.p) + " " + S.curLabel + "</small></button>"; }).join("");
    [].forEach.call($("tags").children, function (t) { t.setAttribute("aria-pressed", b.off.indexOf(t.dataset.k) < 0); });
    $("fold").textContent = open ? "سدّه" : "افتحه"; $("fold").setAttribute("aria-label", open ? "سدّ البرگر" : "افتح البرگر");
    hint(no.length ? "بدون " + no.join("، ") : "اضغط على أي مكوّن حتى تشيله");
    $("dbl").hidden = !DB || DB.items.indexOf(b.id) < 0;
    if (DB) { $("dbl").setAttribute("aria-pressed", b.x2); $("dbl").innerHTML = "<span><b>" + (b.x2 ? DB.ar + " انضاف" : DB.ar) + "</b><small>قطعة لحم زيادة " + DB.size + '</small></span><span class="p"><bdi dir="ltr">+' + fmt(DB.p) + "</bdi> " + S.curLabel + "</span>"; }
    money();
  }
  function flip(k) { var o = B().off, i = o.indexOf(k); if (i < 0) o.push(k); else o.splice(i, 1); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} burgerUI(); run(); }
  function setType(id) { var b = B(); if (b.id === id) return; b.id = id; b.off = b.off.filter(function (k) { return RECIPE[id].some(function (l) { return l.k === k; }); }); if (DB && DB.items.indexOf(id) < 0) b.x2 = false; open = 1; makeStack(true); }
  $("types").onclick = function (e) { var t = e.target.closest("[data-t]"); if (t) { setType(t.dataset.t); $("types").querySelector("[aria-checked=true]").focus({ preventScroll: true }); } };
  $("types").onkeydown = function (e) { if (/^Arrow/.test(e.key)) { e.preventDefault(); setType(other(B().id)); $("types").querySelector("[aria-checked=true]").focus(); } };
  $("tags").onclick = function (e) { var t = e.target.closest("[data-k]"); if (t) { open = 1; flip(t.dataset.k); } };
  $("fold").onclick = function () { open = open ? 0 : 1; burgerUI(); run(); };
  $("dbl").onclick = function () { var b = B(); b.x2 = !b.x2; burgerUI(); run(); if (b.x2) { hint("هيچ الشغل!"); Guys.cheer($("peek")); } };
  var other = function (id) { var x = BURGERS.filter(function (b) { return b.id !== id; })[0]; return x ? x.id : id; };

  /* tap a layer to take it off, swipe sideways for the other burger */
  var down = null;
  $("stack").onpointerdown = function (e) { down = { x: e.clientX, y: e.clientY }; };
  window.addEventListener("pointerup", function (e) {
    if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return setType(other(B().id));
    if (Math.abs(dx) + Math.abs(dy) > 12) return;
    if (!open) { open = 1; burgerUI(); return run(); }
    var y = e.clientY - $("stage").getBoundingClientRect().top;
    var hit = parts.filter(on).map(function (p) { return { p: p, d: Math.abs(p.y + p.h / 2 - y) }; }).sort(function (a, b) { return a.d - b.d; })[0];
    if (!hit || hit.d > 60) return;
    if (hit.p.l.x2) return $("dbl").onclick();
    if (hit.p.l.k && !hit.p.l.alt) return flip(hit.p.l.k);
    hit.p.vy = -420; run();
    if (/patty/.test(hit.p.l.img)) hint(DB && !B().x2 ? "اللحم ما ينشال، بس تكدر تخليه دبل" : "اللحم ما ينشال");
  });
  window.addEventListener("pointercancel", function () { down = null; });

  /* ---------- step 2: the tray ---------- */
  var SPOT = [[86, 19], [86, 81], [14, 50], [86, 50], [14, 19], [14, 81]];
  function tray(added) {
    var h = "", n = st.burgers.length, list = st.burgers.slice(0, 2);
    list.forEach(function (b, i) {
      h += '<span style="--x:' + (n > 1 ? (i ? 57 : 43) : 50) + "%;--y:" + (n > 1 ? (i ? 67 : 33) : 50) + "%;--s:" + (n > 1 ? 32 : 40) + '%"' + (added === "all" ? ' class="in"' : "") + '><img src="' + pic(b.id) + '" alt="">' + (b.q > 1 ? "<em>×" + b.q + "</em>" : "") + "</span>";
    });
    SIDES.forEach(function (s, i) { var q = st.sides[s.id], p = SPOT[i % SPOT.length];
      if (!q) { h += '<span style="--x:' + p[0] + "%;--y:" + p[1] + '%;--s:20%">' + Guys.food(s.id) + "</span>"; return; }
      h += '<span style="--x:' + p[0] + "%;--y:" + p[1] + '%;--s:22%"' + (added === s.id || added === "all" ? ' class="in"' : "") + '><img src="' + pic(s.id, 1) + '" alt="">' + (q > 1 ? "<em>×" + q + "</em>" : "") + "</span>"; });
    $("tray").innerHTML = h;
  }
  var counter = function (q, attr, name) { return '<div class="cnt"><button type="button" ' + attr + ' data-d="-1" aria-label="نقّص ' + name + '">−</button><span>' + q + '</span><button type="button" ' + attr + ' data-d="1" aria-label="زيد ' + name + '">+</button></div>'; };
  function tiles() {
    $("tiles").innerHTML = SIDES.map(function (s) { var q = st.sides[s.id];
      return '<div class="tile' + (q ? " on" : "") + '"><img src="' + pic(s.id, 1) + '" alt=""><b>' + s.ar + "</b><small>" + fmt(s.p) + " " + S.curLabel + "</small>" +
        (q ? counter(q, 'data-side="' + s.id + '"', s.ar) : '<button type="button" class="add" data-side="' + s.id + '" data-d="1" aria-label="ضيف ' + s.ar + '"><span>ضيف</span></button>') + "</div>"; }).join("");
  }
  function bump(id, d) { var q = Math.max(0, Math.min(20, (st.sides[id] || 0) + d)); if (q) st.sides[id] = q; else delete st.sides[id]; }
  /* the buttons are redrawn after each tap, so hand the focus to the matching new one */
  function refocus(box, sel, d) { var e = $(box).querySelector(sel + '[data-d="' + d + '"]') || $(box).querySelector(sel); if (e) e.focus({ preventScroll: true }); }
  $("tiles").onclick = function (e) { var b = e.target.closest("[data-side]"); if (!b) return; var id = b.dataset.side, d = +b.dataset.d, had = st.sides[id]; bump(id, d); if (d > 0 && st.sides[id] !== had) tAdd(id, 1, ITEMS[id].p); tiles(); tray(had ? "" : id); money(); goLabel(); refocus("tiles", '[data-side="' + id + '"]', d); };

  /* ---------- step 3: the order ---------- */
  function lines() {
    $("lines").innerHTML = st.burgers.map(function (b, i) { var it = ITEMS[b.id], no = without(b);
      return '<div class="ln"><img src="' + pic(b.id, 1) + '" alt=""><div><b>' + it.ar + (b.x2 ? " " + DB.ar : "") + "</b>" + (no.length ? "<small>بدون " + no.join("، ") + "</small>" : "") + "<small>" + fmt(price(b) * b.q) + " " + S.curLabel + '</small><button type="button" class="edit" data-edit="' + i + '">عدّل البرگر</button></div>' + counter(b.q, 'data-b="' + i + '"', it.ar) + "</div>"; }).join("") +
      SIDES.filter(function (s) { return st.sides[s.id]; }).map(function (s) { var q = st.sides[s.id];
        return '<div class="ln"><img src="' + pic(s.id, 1) + '" alt=""><div><b>' + s.ar + "</b><small>" + fmt(s.p * q) + " " + S.curLabel + "</small></div>" + counter(q, 'data-side="' + s.id + '"', s.ar) + "</div>"; }).join("");
    var o = ITEMS[other(st.burgers[st.burgers.length - 1].id)];
    $("more").textContent = "ركّب برگر ثاني: " + o.ar; $("more").hidden = st.burgers.length >= 10;
    formUI(); money();
  }
  $("lines").onclick = function (e) {
    var b = e.target.closest("button"), d = b && b.dataset; if (!b) return;
    if (d.edit) { st.cur = +d.edit; open = 1; return go("burger"); }
    if (d.side) bump(d.side, +d.d);
    else { var x = st.burgers[+d.b]; x.q = Math.min(20, x.q + +d.d); if (x.q < 1) { if (st.burgers.length > 1) st.burgers.splice(+d.b, 1); else x.q = 1; } st.cur = 0; }
    lines(); refocus("lines", d.side ? '[data-side="' + d.side + '"]' : '[data-b="' + d.b + '"]', d.d);
  };
  $("more").onclick = function () { st.burgers.push(fresh(other(st.burgers[st.burgers.length - 1].id))); st.cur = st.burgers.length - 1; open = 1; go("burger"); };

  /* same area matching as the live cart: any spelling of the free area, minus look-alike names */
  var plain = function (s) { return s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/ة/g, "ه").replace(/[أإآ]/g, "ا").replace(/\s+/g, " "); };
  var del = function () { return $("tDel").checked; };
  function freeHere() { if (!FD || !del()) return false; var a = plain($("fAddr").value); FD.not.forEach(function (w) { a = a.split(plain(w)).join(" "); }); return FD.words.some(function (w) { return a.indexOf(plain(w)) > -1; }); }
  function formUI() {
    $("addrWrap").hidden = $("delRow").hidden = !del();
    $("delTxt").textContent = freeHere() ? "مجاني" : FD && !$("fAddr").value.trim() ? "مجاني لل" + FD.area.replace(/^ال/, "") + "، والباقي حسب المنطقة" : "يحدده الكاشير حسب منطقتك";
    var ok = step === "order" && !!$("fName").value.trim() && (!del() || !!$("fAddr").value.trim());
    if (ok && $("ready").hidden) setTimeout(function () { var w = $("wa").getBoundingClientRect(); Guys.look(w.left + w.width / 2, w.bottom); Guys.cheer($("ready")); }, 400);
    $("ready").hidden = !ok;
    $("wa").href = "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(message());
  }
  function message() {
    if (!st.code) st.code = "2G-" + Math.floor(1000 + Math.random() * 9000);
    var m = TRIAL ? ["(تجربة للمنيو التفاعلي، مو طلب حقيقي)", ""] : []; m.push("هلا 2 Guys، طلب جديد #" + st.code, "");
    st.burgers.forEach(function (b) { var no = without(b); m.push("• " + b.q + " × " + ITEMS[b.id].ar + (b.x2 ? " + " + DB.ar + " (لحم زيادة " + DB.size + ")" : "") + " — " + fmt(price(b) * b.q)); if (no.length) m.push("   بدون: " + no.join("، ")); });
    SIDES.forEach(function (s) { var q = st.sides[s.id]; if (q) m.push("• " + q + " × " + s.ar + " — " + fmt(s.p * q)); });
    m.push("", "المجموع: " + fmt(total()) + " " + S.curLabel + (del() && !freeHere() ? " (بدون التوصيل)" : ""), "النوع: " + (del() ? "توصيل" + (freeHere() ? " (مجاني، " + FD.area + ")" : "") : "استلام"), "الاسم: " + $("fName").value.trim());
    if (del()) m.push("العنوان: " + $("fAddr").value.trim());
    var n = $("fNote").value.trim(); if (n) m.push("ملاحظات: " + n);
    m.push("", source());
    return m.join("\n");
  }
  function missing() {
    var id = !$("fName").value.trim() ? "fName" : del() && !$("fAddr").value.trim() ? "fAddr" : ""; if (!id) return false;
    $("err").textContent = id === "fName" ? "اكتب اسمك حتى نعرف الطلب منو." : "اكتب المنطقة وأقرب نقطة دالة حتى يوصلك الدلفري."; $("err").hidden = false; $(id).focus(); $(id).scrollIntoView({ block: "center" }); return true;
  }
  $("form").oninput = function () { st.f = { n: $("fName").value, a: $("fAddr").value, t: $("fNote").value, p: $("tPick").checked }; $("err").hidden = true; formUI(); save(); };
  $("form").onsubmit = function (e) { e.preventDefault(); };
  $("wa").onclick = function (e) {
    if (missing()) { e.preventDefault(); return; }
    formUI(); var p = payload(); p.order_type = del() ? "delivery" : "pickup";
    T("Lead", p); T("Contact", { value: p.value, currency: S.currency }); T("WhatsAppOrder", p, true); st.sent = Date.now(); save();
  };
  $("call").textContent = "اتصل بينا " + (S.callPhone || S.phones[0]); $("call").href = "tel:" + (S.callPhone || S.phones[0]);
  $("call").onclick = function () { T("Contact", { method: "phone", placement: "cart" }); T("PhoneCall", { number: S.callPhone || S.phones[0], placement: "cart" }, true); };
  $("copy").onclick = function () { if (missing()) return; var b = $("copy"), bad = function () { b.textContent = "ما انْسخ، جرّب مرة ثانية"; }; try { navigator.clipboard.writeText(message()).then(function () { b.textContent = "انْسخ الطلب ✓"; }, bad); } catch (e) { bad(); } };

  /* ---------- steps (#burger, #sides, #order, so the phone's back button works) ---------- */
  var STEPS = ["burger", "sides", "order"], step = "";
  var go = function (s) { if (location.hash === "#" + s || step === s) route(s); else location.hash = s; };
  function goLabel() { $("go").textContent = step === "burger" ? "تمام، كمّل" : Object.keys(st.sides).length ? "شوف الطلب" : "بس البرگر، كمّل"; }
  function route(force) {
    var s = typeof force === "string" ? force : location.hash.slice(1); if (STEPS.indexOf(s) < 0) s = "burger"; step = s;
    STEPS.forEach(function (v) { $("v-" + v).hidden = v !== s; var b = document.querySelector('[data-step="' + v + '"]'); if (v === s) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    $("ready").hidden = true; $("go").hidden = s === "order"; $("wa").hidden = s !== "order"; goLabel();
    if (s === "burger") makeStack(true);
    if (s === "sides") { tiles(); tray("all"); money(); }
    /* past step 1, every burger not counted yet is an add to cart */
    if (s !== "burger") st.burgers.forEach(function (b) { if (!b.t) { b.t = 1; tAdd(b.id, b.q, price(b)); } });
    if (s === "order") { lines(); one("checkout", function () { T("InitiateCheckout", payload()); }); }
    window.scrollTo(0, 0);
  }
  $("go").onclick = function () {
    if (step === "sides") return go("order");
    if (!open || still) return go("sides");
    open = 0; run(); $("go").disabled = true; setTimeout(function () { $("go").disabled = false; go("sides"); open = 1; }, 520);
  };
  document.querySelector("nav").onclick = function (e) { var b = e.target.closest("[data-step]"); if (b) go(b.dataset.step); };
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", function () { if (step === "burger") { measure(); run(); } });

  $("cur").textContent = S.curLabel; $("trial").hidden = !TRIAL;
  $("fName").value = st.f.n || ""; $("fAddr").value = st.f.a || ""; $("fNote").value = st.f.t || ""; if (st.f.p) $("tPick").checked = true;
  $("peek").innerHTML = Guys.head("a") + Guys.head("b"); $("ready").innerHTML = Guys.head("a");

  /* opening: once per visit, about 3 seconds, any tap skips it */
  var seen = false; try { seen = sessionStorage.getItem("2g_intro") === "1"; sessionStorage.setItem("2g_intro", "1"); } catch (e) {}
  if (seen || still) { $("intro").remove(); route(); }
  else {
    $("scene").innerHTML = Guys.scene();
    var gone = false, leave = function () { if (gone) return; gone = true; $("intro").classList.add("out"); route(); setTimeout(function () { $("intro").remove(); }, 400); };
    setTimeout(function () { if (gone) return; var p = $("intro").querySelector("img").getBoundingClientRect(); Guys.look(p.left + p.width / 2, p.bottom); }, 1500);
    $("intro").onclick = leave; setTimeout(leave, 3400);
  }

  /* nobody tapped for a while: the guys jump and point out the double */
  var idle, rest = function () { clearTimeout(idle); idle = setTimeout(function () { if (step !== "burger" || !gone && !seen || B().x2 || $("dbl").hidden) return; var d = $("dbl").getBoundingClientRect(); hint("جوعان؟ جرّب الدبل"); Guys.look(d.left + d.width / 2, d.bottom + 60); Guys.cheer($("peek")); }, 9000); };
  window.addEventListener("pointerdown", rest); rest();
  /* the other burger's pictures, ready before the first switch */
  window.addEventListener("load", function () { Object.keys(RECIPE).forEach(function (id) { RECIPE[id].forEach(function (l) { [l.img, l.alt].forEach(function (n) { if (n) new Image().src = layer(n); }); }); }); });
})();
