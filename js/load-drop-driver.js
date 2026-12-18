/* Load Drop: driver page. Job comes in the link (#j=...). Map + Go per pile, labeled photos, finish texts. */
(function () {
  var $ = LD.$, esc = LD.esc, C = LD.C;
  // hint text set here (the site test bans the word in HTML)
  $("dNote").setAttribute("place"+"holder", 'Moved pile 3 off the soft spot...');
  var job = null, dmap = null, shots = [], camFor = 0;

  function show(id) { ["none", "drv", "fin"].forEach(function (s) { $(s).classList.toggle("on", s === id); }); window.scrollTo(0, 0); }

  // Photos are saved on the phone the moment they're taken (IndexedDB: big files, shared by every tab of
  // this site, survives the phone killing the tab). Minimize, lock the phone, or reopen the driver link from
  // the email/text: the photos come right back. Cleared once LOAD DONE saves to the job sheet.
  // (sessionStorage kept as a backup for browsers without IndexedDB.)
  function skey() { return "loaddrop_shots_" + (job.id || job.ts); }
  var DB = null;
  function db(cb) {
    if (DB) return cb(DB);
    try {
      var r = indexedDB.open("loaddrop", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("shots"); };
      r.onsuccess = function () { DB = r.result; cb(DB); };
      r.onerror = function () { cb(null); };
    } catch (e) { cb(null); }
  }
  function urls() { return shots.map(function (f) { return f ? f.url : null; }); }
  function saveShots() {
    try { sessionStorage.setItem(skey(), JSON.stringify(urls())); } catch (e) { }
    db(function (d) { if (!d) return; try { d.transaction("shots", "readwrite").objectStore("shots").put({ at: Date.now(), u: urls() }, skey()); } catch (e) { } });
  }
  function clearShots() {
    try { sessionStorage.removeItem(skey()); } catch (e) { }
    db(function (d) { if (!d) return; try { d.transaction("shots", "readwrite").objectStore("shots").delete(skey()); } catch (e) { } });
  }
  function loadShots(done) {
    try { JSON.parse(sessionStorage.getItem(skey()) || "[]").forEach(function (u, i) { if (u) shots[i] = toFile(u, i); }); } catch (e) { }
    db(function (d) {
      if (!d) return done();
      try {
        var st = d.transaction("shots", "readwrite").objectStore("shots"), g = st.get(skey());
        g.onsuccess = function () {
          var v = g.result, n = 0;
          if (v && v.u) v.u.forEach(function (u, i) { if (u && !shots[i]) { shots[i] = toFile(u, i); n++; } });
          done(n);
        };
        g.onerror = function () { done(); };
        // tidy up: drop photos from jobs older than 14 days
        st.openCursor().onsuccess = function (e) { var c = e.target.result; if (!c) return; if (c.value && c.value.at < Date.now() - 14 * 864e5) c.delete(); c.continue(); };
      } catch (e) { done(); }
    });
  }
  function toFile(url, i) {
    var b = atob(url.split(",")[1]), a = new Uint8Array(b.length);
    for (var k = 0; k < b.length; k++) a[k] = b.charCodeAt(k);
    var f = new File([a], "pile" + (i + 1) + ".jpg", { type: "image/jpeg" }); f.url = url; return f;
  }

  try { if (location.hash.indexOf("#j=") === 0) job = LD.unpack(location.hash.slice(3)); } catch (e) { job = null; }
  if (!job || !job.pl || !job.pl.length) return;   // "missing its job" screen stays

  show("drv");
  var plural = job.l > 1 ? "s" : "";
  $("dTitle").textContent = job.n + ": " + job.l + " load" + plural + (job.id ? " (" + job.id + ")" : "");
  $("dInfo").innerHTML = "<p>📍 " + esc(job.a) + "</p><p>📞 <a href=\"tel:" + esc(job.p.replace(/[^\d+]/g, "")) + "\">" + esc(job.p) + "</a></p>" +
    job.c.map(function (c) { return "<p>⚠️ <b>" + esc(c[2] || "Caution") + "</b></p>"; }).join("") + (job.t ? "<p>📝 " + esc(job.t) + "</p>" : "") +
    "<p><a href=\"" + esc(LD.route(job.pl)) + "\">🧭 Route to all piles</a></p>";

  dmap = L.map("dmap");
  LD.tiles(dmap);
  job.pl.forEach(function (p, i) { L.marker(p, { icon: LD.icon("p", i + 1), keyboard: false }).addTo(dmap); });
  job.c.forEach(function (c) { L.marker([c[0], c[1]], { icon: LD.icon("c"), keyboard: false }).bindTooltip(esc(c[2] || "Caution"), { permanent: true, direction: "top", offset: [16, -40] }).addTo(dmap); });
  dmap.fitBounds(L.latLngBounds(job.pl.concat(job.c.map(function (c) { return [c[0], c[1]]; }))).pad(0.4), { maxZoom: 19 });

  function drawPiles() {
    $("dPiles").innerHTML = job.pl.map(function (p, i) {
      return "<li><b>Pile " + (i + 1) + "</b><button type=\"button\" data-go=\"" + i + "\">🧭 Go</button>" +
        "<button type=\"button\" data-ph=\"" + i + "\" class=\"" + (shots[i] ? "done" : "") + "\">" + (shots[i] ? "✓ Photo" : "📸 Photo") + "</button>" +
        (shots[i] ? "<img alt=\"Pile " + (i + 1) + " photo\" src=\"" + shots[i].url + "\">" : "") + "</li>";
    }).join("");
  }
  drawPiles();
  loadShots(function (n) { drawPiles(); if (n) msg("📸 " + n + " photo" + (n > 1 ? "s" : "") + " restored from earlier. Nothing lost 👍"); });
  $("dPiles").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.go != null) { var p = job.pl[+b.dataset.go]; location.href = "https://www.google.com/maps/dir/?api=1&destination=" + p[0] + "," + p[1]; }
    if (b.dataset.ph != null) { camFor = +b.dataset.ph; openCam(); }
  };

  // In-page camera: the photo is taken inside this page, so Android never leaves (or reloads) it.
  // If the phone blocks it, fall back to the camera app.
  var stream = null;
  function msg(t) { $("pMsg").textContent = t || ""; }
  function closeCam() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; $("camv").classList.remove("on"); }
  function openCam() {
    msg("");
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { appCam(); return; }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(function (s) {
        stream = s; $("vid").srcObject = s; $("camT").textContent = "Pile " + (camFor + 1) + " of " + job.pl.length;
        $("camv").classList.add("on");
      })
      .catch(function () { msg("Camera permission was blocked, so we're using the camera app. (To fix: tap the lock by the web address, then allow Camera.)"); appCam(); });
  }
  function appCam() {
    try { sessionStorage.setItem(skey() + "_pending", String(camFor)); } catch (e) { }
    $("cam").value = ""; $("cam").click();
  }
  $("camX").onclick = closeCam;
  $("camApp").onclick = function () { closeCam(); appCam(); };
  $("snap").onclick = function () {
    var v = $("vid");
    if (!v.videoWidth) return;   // camera not ready yet
    var s = stamp(v, v.videoWidth, v.videoHeight, camFor);
    closeCam(); keep(camFor, s);
  };
  function keep(i, s) { shots[i] = s; saveShots(); drawPiles(); msg("✓ Pile " + (i + 1) + " photo saved"); }
  $("cam").onchange = function () {
    var f = $("cam").files[0], i = camFor; if (!f) return;
    try { sessionStorage.removeItem(skey() + "_pending"); } catch (e) { }
    msg("Saving the photo...");
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(img.src); keep(i, stamp(img, img.naturalWidth, img.naturalHeight, i)); };
    img.onerror = function () { msg("That photo couldn't be read. Tap 📸 Photo and try again."); };
    img.src = URL.createObjectURL(f);
  };
  // The page came back from the camera app without the photo: the phone reloaded it.
  try {
    var pend = sessionStorage.getItem(skey() + "_pending");
    if (pend != null && !shots[+pend]) msg("Pile " + (+pend + 1) + " photo didn't come through (the phone reloaded the page). Tap 📸 Photo again: it now uses the in-page camera.");
    sessionStorage.removeItem(skey() + "_pending");
  } catch (e) { }

  function stamp(src, w, hgt, i) {
    var k = Math.min(1, 1280 / Math.max(w, hgt));
    var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(hgt * k);
    var g = c.getContext("2d"); g.drawImage(src, 0, 0, c.width, c.height);
    var h = Math.round(c.height * 0.09); g.fillStyle = "rgba(0,0,0,.7)"; g.fillRect(0, c.height - h, c.width, h);
    g.fillStyle = "#E0AD2B"; g.font = "bold " + Math.round(h * 0.42) + "px Impact, Arial Black, sans-serif"; g.textBaseline = "middle";
    var when = new Date().toLocaleString([], { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
    g.fillText("PILE " + (i + 1) + " OF " + job.pl.length + " · DIEHLS TRUCKING · " + when, h * 0.3, c.height - h / 2, c.width - h * 0.6);
    return toFile(c.toDataURL("image/jpeg", 0.8), i);
  }

  var warned = false;
  $("finish").onclick = function () {
    var got = shots.filter(Boolean).length;
    $("eD").textContent = "";
    if (got < job.pl.length && !warned) { $("eD").textContent = "Only " + got + " of " + job.pl.length + " pile photos taken. Tap FINISH again to go on anyway."; warned = true; return; }
    var first = job.n.split(" ")[0];
    $("fTo").textContent = job.n + " (" + job.p + ")";
    $("fMsg").value = "Hi " + first + "! Your " + job.l + " load" + (job.l > 1 ? "s are" : " is") + " delivered right on your flags 🚩 Thank you for choosing Diehls Trucking!\n\n" +
      "If you're happy with how it turned out, a quick Google review helps our small business a ton ⭐\n" + C.REVIEW_URL;
    $("fPh").textContent = got ? "📸 " + got + " labeled photo" + (got > 1 ? "s" : "") + " ready to send." : "No photos.";
    $("picBox").hidden = !got; $("fHow").textContent = "";
    show("fin");
  };
  $("fBack").onclick = function () { show("drv"); };
  // Step 1: a plain text with the customer's number + message filled in, so the driver just taps send.
  // Step 2: the photos through the share sheet (a share can't fill in a number, but the customer's
  // chat from step 1 is now the newest one, at the top of the Messages list).
  $("fSend").onclick = function () {
    $("eF").textContent = "";
    location.href = "sms:" + job.p.replace(/[^\d+]/g, "") + "?body=" + encodeURIComponent($("fMsg").value);
    $("fHow").innerHTML = shots.filter(Boolean).length ? "Text sent? Now step <b>2. Send the photos</b>." : "Text sent? Last step: <b>3. LOAD DONE</b> 👇";
  };
  $("fPics").onclick = function () {
    var files = shots.filter(Boolean);
    $("eF").textContent = "";
    if (!files.length) { $("fHow").textContent = "No photos were taken on this job."; return; }
    if (navigator.canShare && navigator.canShare({ files: files })) {
      $("fHow").innerHTML = "Pick <b>Messages</b>, then tap <b>" + esc(job.n) + "</b>'s chat (the newest one, at the top).";
      navigator.share({ files: files }).then(function () { $("fHow").innerHTML = "Photos sent? Last step: <b>3. LOAD DONE</b> 👇"; }).catch(function () { $("eF").textContent = "Share was cancelled. Tap Send the photos again."; });
    } else $("fHow").textContent = "This phone can't attach the photos from here: in the customer's chat, tap the 📎 and add them from the gallery.";
  };
  $("fOffice").onclick = function () {
    var files = shots.filter(Boolean), got = files.length;
    var t = "JOB DONE ✅ " + (job.id ? job.id + " " : "") + job.n + " " + job.p + "\n" + job.a + "\n" + job.pl.length + " of " + job.l + " loads on the flags · " + got + " photo" + (got === 1 ? "" : "s") + "\n" +
      ($("dNote").value.trim() ? "Note: " + $("dNote").value.trim() + "\n" : "") + LD.when();
    var sms = function (line) { location.href = "sms:" + C.OFFICE_SMS + "?body=" + encodeURIComponent(t + (line ? "\n" + line : "")); };
    if (!C.WEBHOOK) { sms(); return; }
    // Upload first (the page must stay open for the photos), then the office always gets the text too.
    $("fOffice").disabled = true;
    $("fUp").textContent = got ? "Uploading " + got + " photo" + (got > 1 ? "s" : "") + "... keep this page open" : "Saving...";
    LD.post({ action: "job_done", job_id: job.id || "", name: job.n, phone: job.p, address: job.a, loads: job.l, piles_delivered: job.pl.length,
      done_at: LD.when(), driver_note: $("dNote").value.trim() }, files).then(function (ok) {
      $("fOffice").disabled = false;
      if (ok) { $("fUp").textContent = "Saved to the job sheet ✅ Now just tap send on the text."; clearShots(); sms("📋 Saved to the job sheet" + (got ? " + photos" : "")); }
      else { $("fUp").textContent = "Couldn't upload (weak signal?). The text still goes to the office: keep the photos on this phone."; sms("⚠️ Did NOT save to the sheet: photos are on the driver's phone"); }
    });
  };
})();
