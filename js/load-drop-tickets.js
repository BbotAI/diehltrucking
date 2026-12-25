/* Load Drop commercial: driver ticket page. #t=<driver link key>. Server decides everything that matters (ID, duplicate tickets). */
(function () {
  function clk(t) { var p = String(t).split(":"), h = +p[0]; return (h % 12 || 12) + ":" + ("0" + (+p[1] || 0)).slice(-2) + (h < 12 ? " AM" : " PM"); }
  var $ = function (i) { return document.getElementById(i); }, esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var key = (/#t=([\w-]+)/.exec(location.hash) || [])[1], job = null, me = null, mat = -1, photo = "", pin = "", cid = "", busy = false, sure = "";
  function show(id) { ["login", "tk", "bad"].forEach(function (s) { $(s).classList.toggle("on", s === id); }); window.scrollTo(0, 0); }
  function api(b, t) { b.t = t || key; var c = new AbortController(), w = setTimeout(function () { c.abort(); }, 45000); return fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), signal: c.signal }).then(function (r) { return r.json().then(function (j) { clearTimeout(w); j.ok = r.ok; j.st = r.status; return j; }); }).catch(function () { return { ok: false, err: "No signal. Try again in a minute." }; }); }
  var num = function (n) { return (Math.round(n * 100) / 100).toLocaleString("en-US"); };
  function now() { var d = new Date(); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function go(p) { return "https://www.google.com/maps/dir/?api=1&destination=" + p[0] + "," + p[1]; }
  function site() {
    var f = job.info || {}, c = f.cautions || [], h = "";
    if (c.length) h += "<p><b>⚠️ Watch out</b></p><ul>" + c.map(function (x) { return "<li>" + esc(x.m) + (x.p ? ' &middot; <a target="_blank" rel="noopener" href="https://maps.google.com/?q=' + x.p[0] + "," + x.p[1] + '">see it on the map</a>' : "") + "</li>"; }).join("") + "</ul>";
    if (f.notes) h += "<p><b>📝 Job notes</b></p><p>" + esc(f.notes) + "</p>";
    $("site").innerHTML = h; $("site").hidden = !h;
  }
  function mats() { $("mats").innerHTML = job.items.map(function (x, i) { return '<button type="button" class="mat' + (i === mat ? " sel" : "") + '" aria-pressed="' + (i === mat) + '" data-i="' + i + '"><span class="num">' + (i + 1) + "</span> " + esc(x.m) + "<small>" + num(Math.max(0, x.t - x.d)) + " tons left of " + num(x.t) + "</small></button>" + (((job.info || {}).pins || [])[i] ? '<a class="nav" target="_blank" rel="noopener" href="' + go(job.info.pins[i]) + '">🧭 Directions to stockpile ' + (i + 1) + "</a>" : ""); }).join(""); }
  function list(a) { $("mine").innerHTML = a.length ? a.map(function (x) { return "<li><span>Ticket " + esc(x.no) + "<small>" + esc(x.m) + " &middot; " + esc(x.dy) + " " + clk(x.tm) + "</small></span><b>" + num(x.tn) + " tons</b></li>"; }).join("") : "<li>None yet</li>"; }
  // Truck swap: remembered on this phone for this job, until the office changes the truck on the Drivers tab.
  function truck() { var a = null; try { a = JSON.parse(localStorage.getItem("ldtk_" + key)); } catch (e) {} return a && a[0] === pin && a[1] === me.truck ? a[2] : me.truck; }
  function open(r) { job = r.job; me = r.me; $("trk").value = truck(); $("who").textContent = "🚛 " + me.name + " · Truck " + truck(); $("tJob").textContent = job.co; $("tAd").textContent = "Job " + job.id + " · " + job.ad; if (job.items.length === 1) mat = 0; mats(); site(); list(r.mine); $("tm").value = now(); show("tk"); }
  $("go").onclick = function () { $("eL").textContent = ""; api({ a: "login", pin: $("pin").value.trim() }).then(function (r) { if (!r.ok) { $("eL").textContent = r.err; return; } try { localStorage.setItem("ldt_" + key, $("pin").value.trim()); } catch (e) {} pin = $("pin").value.trim(); open(r); }); };
  $("trk").onchange = function () { var v = $("trk").value.trim(); if (!v) { $("trk").value = truck(); return; } try { localStorage.setItem("ldtk_" + key, JSON.stringify([pin, me.truck, v])); } catch (e) {} $("who").textContent = "🚛 " + me.name + " · Truck " + v; };
  $("out").onclick = function () { try { localStorage.removeItem("ldt_" + key); } catch (e) {} $("pin").value = ""; show("login"); };
  $("mats").onclick = function (e) { var b = e.target.closest("button"); if (b) { mat = +b.dataset.i; mats(); } };
  $("shoot").onclick = function () { $("cam").value = ""; $("cam").click(); };
  $("cam").onchange = function () { var f = $("cam").files[0]; if (!f) return; var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); photo = c.toDataURL("image/jpeg", .82); $("pv").src = photo; $("pv").hidden = $("pvT").hidden = false; $("shoot").textContent = "📸 Retake"; $("tm").value = now(); cid = crypto.randomUUID(); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); };
  $("sendT").onclick = function () {
    if (busy) return; var no = $("no").value.trim(), tn = parseFloat($("tn").value), e = "";
    if (mat < 0) e = "Pick which stockpile you dropped on."; else if (!photo) e = "Take a picture of the ticket first."; else if (!$("trk").value.trim()) e = "Type your truck number."; else if (!no) e = "Type the ticket number."; else if (!(tn > 0 && tn <= 60)) e = "Check the tons. Use the net tons off the ticket."; else if (!$("tm").value) e = "Add the drop time.";
    else if ((tn < 8 || tn > 32) && sure !== no + tn) { sure = no + tn; e = num(tn) + " tons looks off for one load. If it's right, tap send again."; }
    $("eT").textContent = e; if (e) return;
    busy = true; $("sendT").textContent = "Sending...";
    var q = { cid: cid, t: key, pin: pin, i: mat, m: job.items[mat].m, tk: $("trk").value.trim(), no: no, tn: tn, tm: $("tm").value, photo: photo, at: Date.now() };
    put(q).then(function (kept) {
      send(q).then(function (r) {
        busy = false; $("sendT").textContent = "✅ LOAD DROPPED: send ticket";
        if (!r.ok && !(kept && later(r))) { if (kept) drop(q.cid); $("eT").textContent = later(r) ? "No signal, and this phone can't save it. Keep this page open and tap send again in a minute." : r.err; return; }
        clear(); if (r.ok) { drop(q.cid); open(r); $("who").textContent = "✅ Ticket " + no + " is in. Thanks, " + me.name + "!"; }
        else { $("who").textContent = "📶 No signal. Ticket " + no + " is saved on this phone and will send by itself. Keep hauling."; window.scrollTo(0, 0); }
        waiting();
      });
    });
  };
  function clear() { photo = ""; $("cam").value = ""; $("pv").hidden = $("pvT").hidden = true; $("shoot").textContent = "📸 Take a picture of the ticket"; $("no").value = $("tn").value = ""; }
  // Weak signal: every ticket is saved on the phone first and only let go once the office has it. Same cid each try, so it can never count twice.
  var dbp = null, flushing = false;
  function idb() { return dbp || (dbp = new Promise(function (ok, no) { var o = indexedDB.open("ldt", 1); o.onupgradeneeded = function () { o.result.createObjectStore("q", { keyPath: "cid" }); }; o.onsuccess = function () { ok(o.result); }; o.onerror = o.onblocked = function () { no(o.error); }; })); }
  function store(mode, f) { return idb().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction("q", mode), r = f(x.objectStore("q")); x.oncomplete = function () { ok(r.result); }; x.onerror = x.onabort = function () { no(x.error); }; }); }); }
  function put(q) { return store("readwrite", function (s) { return s.put(q); }).then(function () { return true; }, function () { return false; }); }
  function drop(c) { return store("readwrite", function (s) { return s.delete(c); }).catch(function () {}); }
  function all() { return store("readonly", function (s) { return s.getAll(); }).then(function (a) { return a.sort(function (x, y) { return x.at - y.at; }); }, function () { return []; }); }
  function later(r) { return !r.st || r.st >= 500 || r.st === 429; }
  function send(q) { return api({ a: "ticket", pin: q.pin, cid: q.cid, i: q.i, tk: q.tk, no: q.no, tn: q.tn, tm: q.tm, photo: q.photo }, q.t); }
  function waiting() { return all().then(function (a) {
    $("wait").hidden = !a.length;
    $("wait").innerHTML = a.length ? "<p><b>📶 " + a.length + (a.length === 1 ? " ticket" : " tickets") + " saved on this phone, not sent yet</b></p><ul>" + a.map(function (q) { return "<li>Ticket " + esc(q.no) + " &middot; " + num(q.tn) + " tons &middot; " + esc(q.m) + (q.err ? '<br><b style="color:#b3261e">⚠️ ' + esc(q.err) + '</b> <button type="button" class="linkbtn" data-c="' + esc(q.cid) + '">Fix it</button>' : "") + "</li>"; }).join("") + '</ul><button type="button" class="ghost" id="again" style="background:#fff;border:2px solid var(--line);margin:10px 0 0">Try sending now</button><p class="opt">They send by themselves when you get signal and this page is open. Don\'t clear your browser until this box is gone.</p>' : "";
    return a; }); }
  function flush(force) {
    if (flushing || busy) return; flushing = true;
    all().then(function (a) {
      a = a.filter(function (q) { return force || !q.err; }); var last = null;
      return a.reduce(function (p, q) { return p.then(function (go) { if (!go) return false; return send(q).then(function (r) {
        if (r.ok) { if (q.t === key) last = r; return drop(q.cid).then(function () { return true; }); }
        if (later(r)) return false; q.err = r.err; return put(q); }); }); }, Promise.resolve(true)).then(function () { return last; });
    }).then(function (r) { flushing = false; if (r && me && !busy) { job = r.job; mats(); list(r.mine); $("who").textContent = "✅ Saved tickets are in. Thanks, " + me.name + "!"; } return waiting(); }, function () { flushing = false; });
  }
  $("wait").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.id === "again") { b.textContent = "Sending..."; flush(true); return; }
    all().then(function (a) { var q = a.filter(function (x) { return x.cid === b.dataset.c; })[0]; if (!q) return; if (q.t !== key || !job) { alert("Open the link for that job to fix this ticket."); return; }
      mat = q.i; mats(); photo = q.photo; cid = q.cid; $("pv").src = photo; $("pv").hidden = $("pvT").hidden = false; $("shoot").textContent = "📸 Retake"; $("trk").value = q.tk; $("no").value = q.no; $("tn").value = q.tn; $("tm").value = q.tm; $("eT").textContent = q.err; $("no").scrollIntoView({ block: "center" }); });
  };
  window.addEventListener("online", function () { flush(); }); document.addEventListener("visibilitychange", function () { if (!document.hidden) flush(); }); setInterval(function () { flush(); }, 20000); waiting().then(function () { flush(); });
  if (!key) { show("bad"); return; }
  function start() { api({ a: "peek" }).then(function (r) { if (!r.ok && later(r)) { $("lJob").textContent = "📶 No signal. Trying again..."; show("login"); setTimeout(start, 8000); return; } if (!r.ok) { show("bad"); return; } $("lJob").textContent = "Job " + r.id; var p = null; try { p = localStorage.getItem("ldt_" + key); } catch (e) {} if (!p) { show("login"); return; } api({ a: "login", pin: p }).then(function (q) { if (q.ok) { pin = p; open(q); } else { $("pin").value = p; show("login"); } }); }); }
  start();
})();
