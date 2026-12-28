/* 2 Guys Burger: the burger on the item page as separate layers. Tap an ingredient to take it off.
   app.js owns the order; this file only draws the burger and reports taps.
     Builder.has(id)               true for a burger with a recipe
     Builder.names(id, off)        Arabic names of the ingredients taken off, in menu order
     Builder.clean(id, off)        known ingredient keys only, in a fixed order
     Builder.show(id, off, x2, on) draw a burger; on.off(list), on.swipe(), on.patty() are called on taps
     Builder.set(off, x2)          redraw after the order changed */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var file = function (n) { return "assets/img/layers/" + n + ".webp"; };
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* recipes, bottom to top.
     img: file in assets/img/layers · w: width against the bun · t: thickness once stacked
     k: ingredient the customer can take off · alt: picture shown without it (the layer itself stays) · x2: only with double meat */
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
  var parts = [], id = "", off = [], x2 = false, on = {}, open = 1, raf = 0, last = 0, shade, W = 230, cx = 120, H = 400;

  var picked = function (b, list) { return RECIPE[b].filter(function (l) { return l.k && list.indexOf(l.k) > -1; }); };
  function load(b) { return Promise.all(RECIPE[b].filter(function (l) { return !l.x2; }).map(function (l) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = file(l.img); }); })); }

  function show(b, list, dbl, calls) {
    id = b; off = list.slice(); x2 = dbl; on = calls || {}; open = 1;
    var keys = RECIPE[b].filter(function (l) { return l.k; });
    $("stack").innerHTML = '<div class="shade"></div>'; shade = $("stack").firstChild;
    parts = RECIPE[b].map(function (l, i) {
      var e = new Image(); e.alt = ""; e.style.zIndex = i + 1; e.style.opacity = 0; $("stack").appendChild(e);
      return { l: l, e: e, src: "", x: 0, y: -260, vx: 0, vy: 0, a: 0, wait: still ? 0 : i * 80 };
    });
    /* the ingredient buttons follow the burger from top to bottom */
    $("tags").innerHTML = keys.slice().reverse().map(function (l) { return '<button type="button" data-k="' + l.k + '"><span>' + l.ar + "</span></button>"; }).join("");
    $("wires").innerHTML = keys.map(function (l) { return '<path data-w="' + l.k + '"/>'; }).join("");
    measure(); place(); draw(); ui();
    var go = function () { if (go.done || id !== b) return; go.done = 1; run(); };
    load(b).then(go); setTimeout(go, 1500);
  }
  function has(l) { return l.x2 ? x2 : !l.k || l.alt || off.indexOf(l.k) < 0; }
  function measure() {
    var r = $("layers").getBoundingClientRect(); if (!r.width) return;
    var tag = $("tags").firstChild.offsetWidth;
    H = r.height; W = Math.min((r.width - tag - 22) / 1.2, 260, H * .62); cx = (r.width - tag - 12) / 2;
  }
  function place() {
    var live = parts.filter(function (p) { return has(p.l); }), thick = live.reduce(function (t, p) { return t + p.l.t * W; }, 0);
    var topH = RATIO[parts[parts.length - 1].l.img] * W, room = H - 22 - thick - topH, gap = Math.max(0, Math.min(46, room / (live.length - 1))) * open;
    var y = open ? H - 16 - Math.max(0, room - gap * (live.length - 1)) / 2 : H / 2 + (thick + topH) / 2;
    shade.style.cssText = "width:" + W * 1.15 + "px;height:" + W * .2 + "px;transform:translate(" + (cx - W * .575) + "px," + (y - W * .13) + "px)";
    parts.forEach(function (p) {
      var bare = p.l.alt && off.indexOf(p.l.k) > -1, name = bare ? p.l.alt : p.l.img, w = p.l.w * W;
      if (p.src !== name) { p.src = name; p.e.src = file(name); }
      p.h = RATIO[name] * w; p.e.style.width = w + "px";
      p.tx = cx - w / 2; p.ty = y - p.h; p.ta = 1;
      if (has(p.l)) y -= p.l.t * W + gap; else { p.ta = 0; if (p.l.x2) p.ty -= 150; else p.tx = -W * 1.3; }
    });
    var tags = [].slice.call($("tags").children), n = tags.length, s = Math.min(58, (H - 46) / (n - 1)), y0 = H / 2 - s * (n - 1) / 2;
    tags.forEach(function (t, i) { t.cy = y0 + i * s; t.style.top = t.cy + "px"; });
  }
  function draw() {
    parts.forEach(function (p) { p.e.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px)"; p.e.style.opacity = p.a.toFixed(2); });
    [].forEach.call($("tags").children, function (t) {
      var k = t.dataset.k, p = parts.filter(function (q) { return q.l.k === k; })[0], w = $("wires").querySelector('[data-w="' + k + '"]');
      var x1 = t.offsetLeft, xe = p.x + p.l.w * W * .93, ye = p.y + p.h * (p.l.alt ? .34 : .5);
      w.setAttribute("d", "M" + x1 + " " + t.cy + "C" + (x1 - 14) + " " + t.cy + " " + (xe + 14) + " " + ye.toFixed(1) + " " + xe.toFixed(1) + " " + ye.toFixed(1));
      w.style.opacity = off.indexOf(k) > -1 || p.a < .9 ? 0 : "";
    });
  }
  /* every layer is a spring that chases its place in the stack */
  function run() { place(); if (still) { parts.forEach(function (p) { p.x = p.tx; p.y = p.ty; p.a = p.ta; }); draw(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(t) {
    var ms = Math.min(40, Math.max(0, t - last)), busy = false; last = t;
    parts.forEach(function (p) {
      if (p.wait > 0) { p.wait -= ms; p.x = p.tx; busy = true; return; }
      for (var i = 0; i < 4; i++) { var d = ms / 4000; p.vx += ((p.tx - p.x) * 190 - p.vx * 20) * d; p.vy += ((p.ty - p.y) * 260 - p.vy * 21) * d; p.x += p.vx * d; p.y += p.vy * d; }
      p.a += (p.ta - p.a) * Math.min(1, ms / 90);
      if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.vx) + Math.abs(p.vy) > .6 || Math.abs(p.ta - p.a) > .01) busy = true; else { p.x = p.tx; p.y = p.ty; p.a = p.ta; }
    });
    draw(); raf = busy && !$("build").hidden ? requestAnimationFrame(tick) : 0;
  }

  function hint(s) { $("hint").textContent = s; }
  function ui() {
    var no = picked(id, off).map(function (l) { return l.ar; });
    [].forEach.call($("tags").children, function (t) { t.setAttribute("aria-pressed", off.indexOf(t.dataset.k) < 0); });
    $("fold").textContent = open ? "سدّه" : "افتحه"; $("fold").setAttribute("aria-label", open ? "سدّ البرگر" : "افتح البرگر");
    hint(no.length ? "بدون " + no.join("، ") : "اضغط على أي مكوّن حتى تشيله");
  }
  function set(list, dbl) {
    var more = dbl && !x2; off = list.slice(); x2 = dbl; ui(); run();
    if (more) { hint("هيچ الشغل!"); if (window.Guys) Guys.cheer($("peek")); }
  }
  function flip(k) { var i = off.indexOf(k), l = off.slice(); if (i < 0) l.push(k); else l.splice(i, 1); open = 1; if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} set(l, x2); if (on.off) on.off(l); }

  $("tags").onclick = function (e) { var t = e.target.closest("[data-k]"); if (t) flip(t.dataset.k); };
  $("fold").onclick = function () { open = open ? 0 : 1; ui(); run(); };
  /* tap a layer to take it off, swipe sideways for the other burger */
  var down = null;
  $("layers").addEventListener("pointerdown", function (e) { down = e.target.closest("button") ? null : { x: e.clientX, y: e.clientY }; });
  window.addEventListener("pointercancel", function () { down = null; });
  window.addEventListener("pointerup", function (e) {
    if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return on.swipe && on.swipe();
    if (Math.abs(dx) + Math.abs(dy) > 12) return;
    if (!open) return $("fold").onclick();
    var y = e.clientY - $("layers").getBoundingClientRect().top;
    var hit = parts.filter(function (p) { return has(p.l); }).map(function (p) { return { p: p, d: Math.abs(p.y + p.h / 2 - y) }; }).sort(function (a, b) { return a.d - b.d; })[0];
    if (!hit || hit.d > 60) return;
    if (hit.p.l.x2) return on.patty && on.patty();
    if (hit.p.l.k && !hit.p.l.alt) return flip(hit.p.l.k);
    hit.p.vy = -420; run(); if (/patty/.test(hit.p.l.img)) hint(x2 ? "اللحم ما ينشال" : "اللحم ما ينشال، بس تكدر تخليه دبل");
  });
  window.addEventListener("resize", function () { if (id && !$("build").hidden) { measure(); run(); } });

  window.Builder = {
    has: function (b) { return !!RECIPE[b]; },
    clean: function (b, list) { return picked(b, list).map(function (l) { return l.k; }); },
    names: function (b, list) { return picked(b, list).map(function (l) { return l.ar; }); },
    show: show, set: set, hint: hint, load: load
  };
})();
