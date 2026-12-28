/* 2 Guys Burger: the two box-head guys as white line drawings that move like a hand-drawn cartoon.
   Each drawing is made three times with slightly different lines and the three are swapped 7 times a second.
   No library and no picture files.
     Guys.head("a" | "b")  one head (a: the smirk, b: the glasses), svg string
     Guys.food(id)         outline of a side dish for an empty spot on the tray
     Guys.look(x, y)       every pair of eyes on the page looks at this screen point
     Guys.cheer(el)        the heads inside el jump and smile */
(function () {
  "use strict";
  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
  var shake = function (d, a) { return d.replace(/-?\d+(\.\d+)?/g, function (n) { return (+n + rnd() * a).toFixed(1); }); };
  /* list: [class, path] */
  function boil(list, amp) {
    return [0, 1, 2].map(function (f) { return '<g class="bo f' + f + '">' + list.map(function (p) { return '<path class="' + p[0] + '" pathLength="1" d="' + shake(p[1], f ? amp : 0) + '"/>'; }).join("") + "</g>"; }).join("");
  }
  var BOX = [
    ["fill", "M16 18L70 15L85 28L85 84L30 86L16 71Z"],
    ["", "M30 30L85 28L85 84L30 86Z"], ["", "M30 30L16 18L70 15L85 28"], ["", "M16 18L16 71L30 86"], ["thin", "M43 16.5L57 29"]
  ];
  var FACE = {
    a: [["bold", "M39 44L52 48"], ["bold", "M63 46Q70 39 78 43"], ["", "M39 53L53 53Q52 63 46 63Q40 62 39 53"], ["", "M63 52L77 52Q76 62 70 62Q64 61 63 52"], ["m1", "M50 73Q61 78 72 69"], ["m2", "M47 69Q60 73 74 68Q72 82 60 82Q49 81 47 69Z"]],
    b: [["bold", "M38 42Q45 36 54 41"], ["bold", "M63 40Q70 35 79 40"], ["", "M36 47Q46 45 56 47L55 60Q46 64 37 60Z"], ["", "M62 47Q71 44 81 46L80 59Q71 63 63 60Z"], ["", "M56 51Q59 49 62 51"], ["m1", "M48 72Q60 80 73 70"], ["m2", "M46 69Q60 73 75 68Q73 82 60 82Q48 81 46 69Z"]]
  };
  var EYES = { a: [[46, 56.5], [70, 55.5]], b: [[46, 54], [71.5, 53.5]] };
  function inner(k, amp) { return boil(BOX.concat(FACE[k]), amp || 1.5) + '<g class="eyes">' + EYES[k].map(function (e) { return '<circle cx="' + e[0] + '" cy="' + e[1] + '" r="2.9"/>'; }).join("") + "</g>"; }
  function head(k) { return '<svg class="guy guy-' + k + '" viewBox="8 8 84 84" aria-hidden="true"><g' + (k === "b" ? ' transform="translate(100 0) scale(-1 1)" class="flip"' : "") + ">" + inner(k) + "</g></svg>"; }

  var FOOD = {
    w1: [["", "M20 66C14 48 30 30 48 34C62 37 66 50 58 60C50 72 34 80 20 66Z"], ["", "M58 58C66 62 74 62 80 56C88 60 88 70 80 72C82 80 72 84 68 76C60 74 54 70 50 66"], ["thin", "M30 58C32 48 40 44 48 46"]],
    f1: [["", "M50 50C46 42 60 38 63 50C66 66 40 70 35 52C31 32 62 22 75 42C86 66 58 86 36 76"], ["", "M36 76C30 74 28 82 34 85C52 92 74 86 84 68"]],
    s1: [["", "M20 34L78 28L84 68L26 75Z"], ["thin", "M27 40L72 35L77 63L32 68Z"], ["", "M40 45L46 61"], ["", "M51 44L57 60"], ["", "M62 42L68 58"]],
    s2: [["", "M16 62C12 44 28 38 50 37C74 36 90 44 85 62C80 76 22 77 16 62Z"], ["", "M20 54C30 62 36 50 44 57C52 64 58 50 66 56C72 61 78 58 82 52"], ["thin", "M36 45L40 47"], ["thin", "M52 43L56 46"], ["thin", "M66 45L70 47"]],
    d1: [["", "M28 42L35 88L66 88L73 42Z"], ["", "M26 42C24 22 44 20 50 26C60 16 78 26 75 42Z"], ["", "M60 24L68 6L78 8"], ["thin", "M33 58C44 63 56 53 69 58"]]
  };
  FOOD.w2 = FOOD.w1;
  FOOD.burger = [["", "M16 44C16 20 84 18 85 43C85 48 17 49 16 44Z"], ["", "M13 54C24 60 30 49 42 55C54 61 60 50 72 55C78 57 84 56 88 53"], ["", "M17 62L84 61C88 66 84 71 78 70L22 71C15 71 13 66 17 62Z"], ["", "M18 77L83 76C84 86 76 88 68 88L32 88C24 88 17 86 18 77Z"], ["thin", "M36 32L39 30"], ["thin", "M50 28L53 29"], ["thin", "M63 33L66 32"]];
  function food(id) { return FOOD[id] ? '<svg class="sk" viewBox="4 4 92 92">' + boil(FOOD[id], 2.4) + "</svg>" : ""; }

  function look(x, y) {
    document.querySelectorAll(".eyes").forEach(function (g) {
      var r = g.getBoundingClientRect(); if (!r.width) return;
      var dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), n = Math.max(40, Math.sqrt(dx * dx + dy * dy));
      g.style.transform = "translate(" + (dx / n * 3.6 * (g.closest(".flip") ? -1 : 1)).toFixed(1) + "px," + (dy / n * 3).toFixed(1) + "px)";
    });
  }
  function cheer(el) { el.classList.remove("cheer"); void el.offsetWidth; el.classList.add("cheer"); clearTimeout(el.cheerT); el.cheerT = setTimeout(function () { el.classList.remove("cheer"); }, 1300); }
  ["pointerdown", "pointermove"].forEach(function (ev) { window.addEventListener(ev, function (e) { look(e.clientX, e.clientY); }, { passive: true }); });
  window.Guys = { head: head, food: food, look: look, cheer: cheer };
})();
