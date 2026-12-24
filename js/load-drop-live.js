/* Load Drop commercial: view-only live progress for the contractor. #v=<view key>. No prices, no driver names, no photos. */
(function () {
  function clk(t) { var p = String(t).split(":"), h = +p[0]; return (h % 12 || 12) + ":" + ("0" + (+p[1] || 0)).slice(-2) + (h < 12 ? " AM" : " PM"); }
  var $ = function (i) { return document.getElementById(i); }, esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var key = (/#v=([\w-]+)/.exec(location.hash) || [])[1], first = true, num = function (n) { return Math.round(n).toLocaleString("en-US"); }, pl = function (n) { return num(n) + " load" + (n === 1 ? "" : "s"); };
  function pct(d, t) { return Math.min(100, t ? d / t * 100 : 0); }
  function show(id) { $("lv").classList.toggle("on", id === "lv"); $("bad").classList.toggle("on", id === "bad"); }
  function load() {
    if (document.hidden && !first) return;
    fetch("/api/live?v=" + key).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) {
      first = false; var T = 0, D = 0, N = 0; j.items.forEach(function (x) { T += x.t; D += x.d; N += x.n; });
      var avg = N ? D / N : 24, est = function (x) { return Math.ceil(Math.max(0, x) / avg); }, L = j.items.reduce(function (a, x) { return a + Math.max(0, x.t - x.d); }, 0);
      $("co").textContent = j.co; $("ad").textContent = "Job " + j.id + " · " + j.ad; $("upd").textContent = "· updated " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      $("left").textContent = L > 0 ? num(L) : "Done ✅"; $("fill").style.width = pct(D, T) + "%"; $("barL").setAttribute("aria-label", Math.round(pct(D, T)) + " percent delivered");
      $("heroT").innerHTML = "<b>" + num(D) + "</b> of " + num(T) + " tons delivered<br>" + pl(N) + " in" + (L > 0 ? ", about " + num(j.items.reduce(function (a, x) { return a + est(x.t - x.d); }, 0)) + " to go" : "");
      $("ms").innerHTML = j.items.map(function (x, i) { return '<div class="ms"><p class="r"><b><span class="num">' + (i + 1) + "</span> " + esc(x.m) + "</b><b>" + Math.round(pct(x.d, x.t)) + '%</b></p><div class="bar"><span style="width:' + pct(x.d, x.t) + '%"></span></div><p>' + num(x.d) + " of " + num(x.t) + " tons &middot; " + pl(x.n) + " in</p></div>"; }).join("");
      $("tl").innerHTML = j.last.length ? j.last.map(function (x) { return "<li><span>Ticket " + esc(x.no) + "<small>" + esc(x.m) + " &middot; " + esc(x.dy) + " " + clk(x.tm) + "</small></span><b>" + x.tn + " tons</b></li>"; }).join("") : "<li>No loads yet. They'll show up here as they drop.</li>";
      show("lv");
    }).catch(function () { if (first) show("bad"); else $("upd").textContent = "· no signal, trying again"; });
  }
  if (!key) { show("bad"); return; } load(); setInterval(load, 30000); document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
})();
