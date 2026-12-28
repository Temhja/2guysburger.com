/* 2 Guys Burger: the two box-head guys as white line drawings that move like a hand-drawn cartoon.
   Each drawing is made three times with slightly different lines and the three are swapped 7 times a second.
   No library and no picture files, so it can also be used on the main menu.
     Guys.head("a" | "b")  one head (a: the smirk, b: the glasses), svg string
     Guys.scene()          both guys at the table, for the opening
     Guys.food(id)         outline of a side dish for an empty spot on the tray
     Guys.look(x, y)       every pair of eyes on the page looks at this screen point
     Guys.cheer(el)        the heads inside el jump and smile */
(function () {
  "use strict";
  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
  var shake = function (d, a) { return d.replace(/-?\d+(\.\d+)?/g, function (n) { return (+n + rnd() * a).toFixed(1); }); };
  /* list: [class, path] */
  function boil(list, amp) {
    return [0, 1, 2].map(function (f) { return '<g class="fr f' + f + '">' + list.map(function (p) { return '<path class="' + p[0] + '" pathLength="1" d="' + shake(p[1], f ? amp : 0) + '"/>'; }).join("") + "</g>"; }).join("");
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

  var BODY = [
    ["fill", "M88 176C50 184 14 204 4 246L6 300L74 306L112 296L150 232L142 176Z"],
    ["", "M88 176C50 184 14 204 4 246L6 300"], ["", "M50 238C48 258 54 270 74 276"], ["", "M6 300C30 306 52 306 76 304"], ["", "M75 274L79 305"],
    ["", "M79 276C86 266 106 265 112 276C118 288 113 302 101 304C92 305 83 305 80 303"], ["thin", "M97 268C103 275 103 284 98 290"], ["thin", "M107 271C111 278 111 286 107 292"],
    ["", "M98 172L110 226L138 178"], ["", "M112 196L104 206L112 218L122 204Z"], ["thin", "M128 206C124 228 122 246 122 262"]
  ];
  var SPARK = [["bold", "M180 34L180 10"], ["bold", "M164 40L152 20"], ["bold", "M196 40L208 20"], ["bold", "M180 168L180 188"], ["bold", "M166 164L156 180"], ["bold", "M194 164L204 180"]];
  function scene() {
    var guy = function (k) { return '<g class="fig fig-' + k + '">' + boil(BODY, 2) + '<g class="nod"><g transform="translate(34 28) rotate(9 60 60) scale(1.5)">' + inner(k, 1.2) + "</g></g></g>"; };
    return '<svg class="scene" viewBox="0 0 360 330" aria-hidden="true">' + guy("a") + '<g class="flip" transform="translate(360 0) scale(-1 1)">' + guy("b") + "</g>" +
      boil([["", "M2 306C90 303 260 309 358 306"]], 2) + '<g class="spark">' + boil(SPARK, 3) + "</g></svg>";
  }

  var FOOD = {
    w1: [["", "M20 66C14 48 30 30 48 34C62 37 66 50 58 60C50 72 34 80 20 66Z"], ["", "M58 58C66 62 74 62 80 56C88 60 88 70 80 72C82 80 72 84 68 76C60 74 54 70 50 66"], ["thin", "M30 58C32 48 40 44 48 46"]],
    f1: [["", "M50 50C46 42 60 38 63 50C66 66 40 70 35 52C31 32 62 22 75 42C86 66 58 86 36 76"], ["", "M36 76C30 74 28 82 34 85C52 92 74 86 84 68"]],
    s1: [["", "M20 34L78 28L84 68L26 75Z"], ["thin", "M27 40L72 35L77 63L32 68Z"], ["", "M40 45L46 61"], ["", "M51 44L57 60"], ["", "M62 42L68 58"]],
    s2: [["", "M16 62C12 44 28 38 50 37C74 36 90 44 85 62C80 76 22 77 16 62Z"], ["", "M20 54C30 62 36 50 44 57C52 64 58 50 66 56C72 61 78 58 82 52"], ["thin", "M36 45L40 47"], ["thin", "M52 43L56 46"], ["thin", "M66 45L70 47"]],
    d1: [["", "M28 42L35 88L66 88L73 42Z"], ["", "M26 42C24 22 44 20 50 26C60 16 78 26 75 42Z"], ["", "M60 24L68 6L78 8"], ["thin", "M33 58C44 63 56 53 69 58"]]
  };
  FOOD.w2 = FOOD.w1;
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
  window.Guys = { head: head, scene: scene, food: food, look: look, cheer: cheer };
})();
