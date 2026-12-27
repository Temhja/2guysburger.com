/* Microsoft Clarity: session recordings + heatmaps (who came, where they tapped, where they left).
   Turned on by SITE.clarityId in config.js. Mirrors the funnel events from app.js as Clarity events/tags. */
(function () {
  var id = window.SITE && String(window.SITE.clarityId || "").trim();
  window.clTrack = function () {};
  if (!/^[a-z0-9]{6,16}$/i.test(id)) return;

  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, "clarity", "script", id);

  try {
    var q = new URLSearchParams(location.search);
    ["utm_source", "utm_campaign", "utm_content"].forEach(function (k) { if (q.get(k)) clarity("set", k, q.get(k)); });
    if (q.get("fbclid")) clarity("set", "from_meta_ad", "yes");
  } catch (e) {}

  window.clTrack = function (event, p) {
    try {
      clarity("event", event);
      if (event === "WhatsAppOrder" || event === "Lead") { clarity("set", "ordered", "yes"); clarity("upgrade", "order"); }
      if (p && p.placement) clarity("set", "contact_from", p.placement);
      if (p && p.value) clarity("set", "last_value_iqd", String(p.value));
    } catch (e) {}
  };
})();
