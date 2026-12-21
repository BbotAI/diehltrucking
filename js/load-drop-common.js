/* Load Drop: shared bits for the customer + driver pages. */
var LD = (function () {
  var C = {
    WEBHOOK: "/api/drop",            // Cloudflare gatekeeper (checks + limits, then forwards to Make privately)
    TS_KEY: location.hostname === "localhost" ? "1x00000000000000000000AA" : "0x4AAAAAAG559_BAVaInJ-xm",   // Turnstile human check (public site key)
    KEY: "rockpile",                   // shared word for the Make filter (a junk filter, not a password)
    OFFICE_SMS: "+17855777695",
    REVIEW_URL: "https://g.page/r/CSOBnuelj3ykEBM/review",
    DRIVER_URL: "https://diehltrucking.com/load-drop-driver.html",
    TILES: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    GEO: "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/",
    NEAR: "&countryCode=USA&location=-97.61,38.84"   // bias toward Salina / Brookville
  };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pack(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unpack(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(s)))); }
  function icon(type, n) {
    return L.divIcon({ className: "", iconSize: [40, 40], iconAnchor: [4, 40],
      html: '<div class="pin ' + type + '"><i>' + (type === "p" ? n : "!") + "</i></div>" });
  }
  function tiles(map) { L.tileLayer(C.TILES, { maxZoom: 20, maxNativeZoom: 19, attribution: "Imagery &copy; Esri" }).addTo(map); }
  function when() { return new Date().toLocaleString([], { month: "numeric", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); }
  function gm(lat, lng) { return "https://maps.google.com/?q=" + lat.toFixed(6) + "," + lng.toFixed(6); }
  function route(pl) {
    var ll = function (p) { return p[0].toFixed(6) + "," + p[1].toFixed(6); };
    var last = pl[pl.length - 1];
    return "https://www.google.com/maps/dir/?api=1&destination=" + ll(last) + (pl.length > 1 ? "&waypoints=" + pl.slice(0, -1).map(ll).join("%7C") : "");
  }
  // POST FormData (no custom headers = no CORS preflight). Resolves true/false, never throws.
  function post(fields, files) {
    if (!C.WEBHOOK) return Promise.resolve(false);
    var fd = new FormData();
    fd.append("k", C.KEY); fd.append("hp", "");
    Object.keys(fields).forEach(function (k) { fd.append(k, fields[k] == null ? "" : String(fields[k])); });
    (files || []).forEach(function (f, i) { if (f) fd.append("photo" + (i + 1), f, f.name); });
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, files && files.length ? 60000 : 8000);
    // keepalive (text-only posts) lets the request finish even when the page hands off to the Messages app
    return fetch(C.WEBHOOK, { method: "POST", body: fd, keepalive: !(files && files.length), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); LD.status = r.status; return r.ok; })
      .catch(function () { clearTimeout(t); LD.status = 0; return false; });
  }
  return { C: C, $: $, esc: esc, pack: pack, unpack: unpack, icon: icon, tiles: tiles, when: when, gm: gm, route: route, post: post };
})();
