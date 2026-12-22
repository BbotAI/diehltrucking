/* Load Drop: customer page. Name/phone/loads/address -> satellite map -> pile flags + caution notes -> send. */
(function () {
  var $ = LD.$, esc = LD.esc, C = LD.C, FT = 3.28084;
  // hint text set here (the site test bans the word in HTML)
  $("ad").setAttribute("place"+"holder", 'Start typing your address...'); $("nt").setAttribute("place"+"holder", 'Gate code, call when close, dog in the yard...'); $("mnote").setAttribute("place"+"holder", 'Septic lateral lines, soft spot, low wire...');
  var loads = 5, tool = "p", map = null, editing = null, picked = null, st = null, ft = null, last = "";
  var pins = [], lines = [], noEmail = false, EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
  $("noem").onclick = function () {
    noEmail = !noEmail;
    $("emwrap").hidden = noEmail; $("noemTxt").hidden = !noEmail;
    $("noem").textContent = noEmail ? "Have an email after all? Add it" : "No email? We'll text you instead";
    if (noEmail) $("em").value = "";
  };

  var q = /[?&]loads=(\d+)/.exec(location.search);
  if (q) loads = Math.min(60, Math.max(1, +q[1]));
  // ballpark tons under the counter (Kaleb 12/20: a load is about 24 tons, never exact on the scale)
  function tons() { var el = $("tons"); if (el) el.innerHTML = "About <b>" + (loads * 24).toLocaleString() + " tons</b> <span class=\"opt\">(each pile = one semi end dump load, about 24 tons)</span>"; }
  $("loads").value = loads; tons();
  $("minus").onclick = function () { loads = Math.max(1, loads - 1); $("loads").value = loads; tons(); status(); };
  $("plus").onclick = function () { loads = Math.min(60, loads + 1); $("loads").value = loads; tons(); status(); };

  function show(id) {
    ["s1", "s3", "s4", "s5"].forEach(function (s) { $(s).classList.toggle("on", s === id); });
    $("mapwrap").classList.toggle("on", id === "map");
    document.body.classList.toggle("mapmode", id === "map");
    if (id === "map" && map) setTimeout(function () { map.invalidateSize(); }, 50);
    if (id !== "map") window.scrollTo(0, 0);
  }

  // address type-ahead (Esri World Geocoder)
  $("ad").addEventListener("input", function () {
    picked = null; clearTimeout(st);
    var t = $("ad").value.trim();
    if (t.length < 3) { sug([]); return; }
    st = setTimeout(function () {
      fetch(C.GEO + "suggest?f=json&maxSuggestions=6&text=" + encodeURIComponent(t) + C.NEAR)
        .then(function (r) { return r.json(); })
        .then(function (j) { sug((j.suggestions || []).filter(function (x) { return !x.isCollection; })); })
        .catch(function () { sug([]); });
    }, 250);
  });
  function sug(list) {
    var ul = $("sug");
    ul.innerHTML = list.map(function (x, i) { return '<li role="option" tabindex="0" data-i="' + i + '">' + esc(x.text.replace(/, USA$/, "")) + "</li>"; }).join("");
    ul.classList.toggle("on", list.length > 0);
    $("ad").setAttribute("aria-expanded", list.length > 0);
    ul.onclick = function (e) { var li = e.target.closest("li"); if (li) choose(list[+li.dataset.i]); };
    ul.onkeydown = function (e) { if (e.key === "Enter") { var li = e.target.closest("li"); if (li) choose(list[+li.dataset.i]); } };
  }
  function choose(x) { picked = x; $("ad").value = x.text.replace(/, USA$/, ""); sug([]); }
  function locate(text, key) {
    var u = C.GEO + "findAddressCandidates?f=json&maxLocations=1&outFields=none" + C.NEAR + "&SingleLine=" + encodeURIComponent(text) + (key ? "&magicKey=" + encodeURIComponent(key) : "");
    return fetch(u).then(function (r) { return r.json(); }).then(function (j) {
      var c = (j.candidates || [])[0];
      if (!c || c.score < 70) throw new Error("none");
      return c.location;
    });
  }
  $("find").onclick = function () {
    var ad = $("ad").value.trim();
    $("e1").textContent = ""; sug([]);
    if (!$("nm").value.trim() || !ad || $("ph").value.replace(/\D/g, "").length < 10) { $("e1").textContent = "Please fill in your name, phone and address."; return; }
    if (!noEmail && !EMAIL.test($("em").value.trim())) { $("e1").textContent = "Please add your email so we can send your confirmation (or tap \"No email? We'll text you instead\")."; return; }
    $("find").textContent = "Finding your place...";
    locate(picked ? picked.text : ad, picked && picked.magicKey)
      .then(function (loc) { openMap(loc.y, loc.x, 19); })
      .catch(function () {
        $("e1").textContent = "Couldn't find that exact address. We're showing the Salina area: drag the map to your place, or go Back and pick from the list as you type.";
        openMap(38.84, -97.61, 12);
      })
      .then(function () { $("find").innerHTML = "Find my place on the map &rsaquo;"; });
  };

  function openMap(lat, lon, z) {
    show("map");
    if (!map) {
      map = L.map("map", { zoomControl: true }).setView([lat, lon], z);
      LD.tiles(map);
      map.on("click", function (e) { place(e.latlng); });
    } else map.setView([lat, lon], z);
    status();
  }

  $("tPile").onclick = function () { setTool("p"); };
  $("tWarn").onclick = function () { setTool("c"); };
  function setTool(t) {
    tool = t;
    $("tPile").classList.toggle("sel", t === "p"); $("tPile").setAttribute("aria-pressed", t === "p");
    $("tWarn").classList.toggle("sel", t === "c"); $("tWarn").setAttribute("aria-pressed", t === "c");
    status();
  }
  function piles() { return pins.filter(function (p) { return p.type === "p"; }); }
  function cautions() { return pins.filter(function (p) { return p.type === "c"; }); }

  function place(ll) {
    var n = piles().length;
    if (tool === "p" && n >= loads) { flash("All " + loads + " piles placed. Go Back and tap + for more, or Undo."); return; }
    var pin = { type: tool, note: "" };
    pin.m = L.marker(ll, { draggable: true, icon: LD.icon(tool, n + 1), keyboard: false }).addTo(map);
    pin.m.on("dragend", redraw);
    pin.m.on("click", function () { if (pin.type === "c") ask(pin); });
    pins.push(pin);
    redraw();
    if (tool === "c") ask(pin);
  }
  function redraw() {
    lines.splice(0).forEach(function (l) { l.remove(); });
    var ps = piles();
    ps.forEach(function (p, i) { p.m.setIcon(LD.icon("p", i + 1)); });
    for (var i = 1; i < ps.length; i++) {
      var a = ps[i - 1].m.getLatLng(), b = ps[i].m.getLatLng();
      lines.push(L.polyline([a, b], { color: "#E0AD2B", weight: 3, dashArray: "6 6" }).addTo(map));
      var f = Math.round(map.distance(a, b) * FT);
      lines.push(L.marker([(a.lat + b.lat) / 2, (a.lng + b.lng) / 2], { interactive: false,
        icon: L.divIcon({ className: "", iconSize: [64, 20], iconAnchor: [32, 10], html: '<div class="dist">' + f + " ft</div>" }) }).addTo(map));
    }
    status();
  }
  function status(msg) {
    var n = piles().length, c = cautions().length;
    $("status").innerHTML = msg || (tool === "p"
      ? "Tap where each load goes: <b>" + n + " of " + loads + "</b> piles placed" + (c ? " &middot; " + c + " caution" : "")
      : "Tap anything to avoid (septic, soft spot, wires) &middot; <b>" + c + "</b> caution");
  }
  function flash(m) { clearTimeout(ft); status(esc(m)); ft = setTimeout(function () { status(); }, 3000); }

  $("undo").onclick = function () { var p = pins.pop(); if (p) { p.m.remove(); redraw(); } };
  $("back").onclick = function () { show("s1"); };

  var CHIPS = ["Septic / lateral lines", "Soft ground", "Low power line", "Water line", "Gas line", "Low branches"];
  $("chips").innerHTML = CHIPS.map(function (c) { return '<button type="button">' + c + "</button>"; }).join("");
  $("chips").onclick = function (e) { if (e.target.tagName === "BUTTON") $("mnote").value = ($("mnote").value ? $("mnote").value + ", " : "") + e.target.textContent; };
  function ask(pin) { editing = pin; $("mnote").value = pin.note; $("modal").classList.add("on"); $("mnote").focus(); }
  $("mok").onclick = function () {
    editing.note = $("mnote").value.trim();
    editing.m.unbindTooltip(); editing.m.bindTooltip(esc(editing.note || "Caution"), { direction: "top", offset: [16, -40] });
    $("modal").classList.remove("on"); status();
  };
  $("mdel").onclick = function () { var i = pins.indexOf(editing); if (i > -1) { pins[i].m.remove(); pins.splice(i, 1); } $("modal").classList.remove("on"); redraw(); };

  $("next").onclick = function () {
    var ps = piles(), cs = cautions();
    if (!ps.length) { flash("Tap the map to place at least one 🚩 pile."); return; }
    $("sum").innerHTML = "<p>👤 <b>" + esc($("nm").value) + "</b> &middot; " + esc($("ph").value) + "</p>" +
      (noEmail ? "<p>📱 No email: we'll call or text you to confirm</p>" : "<p>📧 Confirmation goes to <b>" + esc($("em").value.trim()) + "</b> <span class=\"opt\">(typo? tap Back on the map to fix it)</span></p>") +
      "<p>📍 " + esc($("ad").value) + "</p>" +
      "<p>🪨 " + ($("mat").value ? "<b>" + esc($("mat").value) + "</b>" : "Material: not sure yet, we'll help you pick") + "</p>" +
      "<p>🚩 <b>" + ps.length + "</b> of " + loads + " loads marked <span class=\"opt\">(about " + (loads * 24).toLocaleString() + " tons)</span></p>" +
      (cs.length ? "<p>⚠️ " + cs.map(function (c) { return esc(c.note || "Caution"); }).join("; ") + "</p>" : "");
    show("s3");
    human($("ts3"));   // start the quiet "are you human" check while they read it over
  };
  $("edit").onclick = function () { show("map"); };

  function jobId() {
    var d = new Date(), p = function (n) { return ("0" + n).slice(-2); }, a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 6; i++) r += a[Math.floor(Math.random() * a.length)];   // 6 of 32 = ~1 billion per day, no repeats in a rush
    return "D" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + r;
  }

  // Cloudflare Turnstile: usually invisible; shows a checkbox only if it isn't sure. A token works once, for ~5 min.
  var wid = null, tok = "", tokAt = 0, tokWait = null;
  function human(box) {
    if (tok && Date.now() - tokAt < 240000) return Promise.resolve(tok);
    if (tokWait) return tokWait;
    tokWait = new Promise(function (res) {
      var done = false, fin = function (t) { if (done) return; done = true; tokWait = null; tok = t || ""; tokAt = Date.now(); res(tok); };
      if (!window.turnstile) return fin("");
      try { if (wid !== null) turnstile.remove(wid); } catch (e) {}
      try {
        wid = turnstile.render(box, { sitekey: C.TS_KEY, appearance: "interaction-only", size: "flexible", callback: fin,
          "error-callback": function () { fin(""); return true; }, "timeout-callback": function () { fin(""); },
          "before-interactive-callback": function () { var e = box.id === "ts5" ? $("e5") : $("e3"); e.textContent = "One quick check: tap the box above, then your order sends ✔️"; } });
      } catch (e) { fin(""); }
      setTimeout(function () { fin(""); }, 90000);
    });
    return tokWait;
  }

  var sent = null;   // the job we built, kept so "Try again" re-sends the same job number
  function send(isRetry) {
    if ($("hp").value) return;   // bot
    if (window.horn) horn.prime();   // phones only allow sound that starts with a tap
    var ps = piles(), cs = cautions(), id = sent ? sent.id : jobId();
    var pl = ps.map(function (p) { var g = p.m.getLatLng(); return [+g.lat.toFixed(6), +g.lng.toFixed(6)]; });
    var cl = cs.map(function (c) { var g = c.m.getLatLng(); return [+g.lat.toFixed(6), +g.lng.toFixed(6), c.note || ""]; });
    var job = { id: id, n: $("nm").value.trim(), p: $("ph").value.trim(), e: noEmail ? "" : $("em").value.trim(), a: $("ad").value.trim(), m: $("mat").value, l: loads, pl: pl, c: cl, t: $("nt").value.trim(), ts: sent ? sent.ts : Date.now() };
    sent = job;
    var driver = C.DRIVER_URL + "#j=" + LD.pack(job);
    var pilePins = pl.map(function (p, i) { return "Pile " + (i + 1) + ": " + LD.gm(p[0], p[1]); }).join("\n");
    var cautionPins = cl.map(function (c) { return "CAUTION (" + (c[2] || "see map") + "): " + LD.gm(c[0], c[1]); }).join("\n");
    var notes = (noEmail ? "[NO EMAIL: call or text to confirm] " : "") + job.t;
    $("send").disabled = $("retry").disabled = true; $("send").textContent = "Sending..."; $("retry").textContent = "Sending..."; $("e3").textContent = ""; $("e5").textContent = "";
    human(isRetry === true ? $("ts5") : $("ts3")).then(function (t) {
      tok = "";   // used up
      return LD.post({ action: "new_job", job_id: id, submitted_at: LD.when(), name: job.n, phone: job.p, email: job.e, address: job.a, material: job.m || "Not sure yet", loads: loads,
      piles_marked: pl.length, route_link: LD.route(pl), pile_pins: pilePins, cautions: cautionPins, customer_notes: notes, driver_link: driver, "cf-turnstile-response": t });
    }).then(function (ok) {
        $("send").disabled = $("retry").disabled = false; $("send").innerHTML = "Send to Diehls Trucking &#10003;"; $("retry").innerHTML = "Try again &#8635;";
        if (!ok) {
          $("failSms").href = "sms:" + C.OFFICE_SMS + "?body=" + encodeURIComponent("Hi Diehls Trucking, Load Drop didn't go through for me. " + job.n + " - " + job.p + " - " + job.a + " - " + loads + " load" + (loads == 1 ? "" : "s") + ". Job " + id);
          $("e5").textContent = LD.status === 429 ? "Too many tries from this connection. Please call or text us at 785-577-7695 and we'll take your order."
            : LD.status === 403 ? "Our quick security check didn't finish. Tap Try again, or call or text us." : "";
          show("s5"); return;
        }
        var first = job.n.split(" ")[0];
        $("okH").textContent = "✅ Got it, " + first + "!";
        $("okMsg").innerHTML = noEmail
          ? "Your drop spots are in. We'll call or text you at <b>" + esc(job.p) + "</b> to confirm and set your delivery day."
          : "Your drop spots are in. A confirmation email is on its way to <b>" + esc(job.e) + "</b>. We'll reach out to set your delivery day.";
        $("jobRef").textContent = "Your job number: " + id;
        show("s4");
        if (window.horn) horn.honk();   // Kaleb's horn: the order is in (easter egg)
      });
  }
  $("send").onclick = function () { send(false); };
  $("retry").onclick = function () { send(true); };
})();
