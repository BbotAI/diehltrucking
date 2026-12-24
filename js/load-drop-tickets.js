/* Load Drop commercial: driver ticket page. #t=<driver link key>. Server decides everything that matters (ID, duplicate tickets). */
(function () {
  function clk(t) { var p = String(t).split(":"), h = +p[0]; return (h % 12 || 12) + ":" + ("0" + (+p[1] || 0)).slice(-2) + (h < 12 ? " AM" : " PM"); }
  var $ = function (i) { return document.getElementById(i); }, esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var key = (/#t=([\w-]+)/.exec(location.hash) || [])[1], job = null, me = null, mat = -1, photo = "", pin = "", cid = "", busy = false, sure = "";
  function show(id) { ["login", "tk", "bad"].forEach(function (s) { $(s).classList.toggle("on", s === id); }); window.scrollTo(0, 0); }
  function api(b) { b.t = key; return fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(function (r) { return r.json().then(function (j) { j.ok = r.ok; return j; }); }).catch(function () { return { ok: false, err: "No signal. Nothing is lost: tap send again in a minute." }; }); }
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
    api({ a: "ticket", pin: pin, cid: cid, i: mat, tk: $("trk").value.trim(), no: no, tn: tn, tm: $("tm").value, photo: photo }).then(function (r) {
      busy = false; $("sendT").textContent = "✅ LOAD DROPPED: send ticket";
      if (!r.ok) { $("eT").textContent = r.err; return; }
      photo = ""; $("cam").value = ""; $("pv").hidden = $("pvT").hidden = true; $("shoot").textContent = "📸 Take a picture of the ticket"; $("no").value = $("tn").value = ""; open(r); $("who").textContent = "✅ Ticket " + no + " is in. Thanks, " + me.name + "!";
    });
  };
  if (!key) { show("bad"); return; }
  api({ a: "peek" }).then(function (r) { if (!r.ok) { show("bad"); return; } $("lJob").textContent = "Job " + r.id; var p = null; try { p = localStorage.getItem("ldt_" + key); } catch (e) {} if (!p) { show("login"); return; } api({ a: "login", pin: p }).then(function (q) { if (q.ok) { pin = p; open(q); } else show("login"); }); });
})();
