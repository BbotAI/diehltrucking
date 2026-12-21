/* Haul With Us: carrier sign-up form. Same gatekeeper as Load Drop (/api/drop, action=carrier_signup). */
(function () {
  var $ = LD.$, f = $("haul-form"), err = $("hErr"), btn = $("hSend"), wid = null, waiting = null;

  function val(id) { return ($(id).value || "").trim(); }
  function digits(s) { return s.replace(/\D/g, ""); }

  function human() {
    return new Promise(function (ok) {
      if (!window.turnstile) return ok("");
      var done = function (t) { ok(t || ""); };
      if (wid === null) {
        wid = turnstile.render($("hTs"), { sitekey: LD.C.TS_KEY, appearance: "interaction-only", size: "flexible",
          callback: function (t) { if (waiting) { var w = waiting; waiting = null; w(t); } },
          "before-interactive-callback": function () { err.textContent = "One quick check: tap the box above, then it sends \u2714\ufe0f"; },
          "error-callback": function () { if (waiting) { var w = waiting; waiting = null; w(""); } } });
      }
      var t = turnstile.getResponse(wid);
      if (t) return done(t);
      waiting = done;
    });
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    err.textContent = "";
    if ($("hp").value) return;                       // bot trap
    var eq = [].slice.call(f.querySelectorAll('input[name="eq"]:checked')).map(function (x) { return x.value; });
    if (!val("hName") || !val("hCo")) { err.textContent = "Please add your name and company."; return; }
    if (digits(val("hPhone")).length < 10) { err.textContent = "Please add a 10-digit phone number."; return; }
    if (val("hEmail") && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val("hEmail"))) { err.textContent = "That email doesn't look right."; return; }
    if (!val("hTown")) { err.textContent = "Where are you based? A town is fine."; return; }
    if (!eq.length) { err.textContent = "Pick at least one: end dump, belly dump, side dump or dump truck."; return; }
    if (window.horn) horn.prime();   // phones only allow sound that starts with a tap
    btn.disabled = true; btn.textContent = "Sending...";
    human().then(function (t) {
      var id = "C" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      return LD.post({ action: "carrier_signup", job_id: id, submitted_at: LD.when(), name: val("hName"), company: val("hCo"),
        phone: val("hPhone"), email: val("hEmail"), based_in: val("hTown"), equipment: eq.join(", "),
        trucks: val("hTrucks"), usdot: digits(val("hDot")), notes: val("hNotes"), "cf-turnstile-response": t });
    }).then(function (ok) {
      if (ok) { if (window.horn) horn.honk();   // Kaleb's horn: welcome aboard
        f.hidden = true; $("hDone").hidden = false; $("hDone").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      btn.disabled = false; btn.textContent = "Sign me up";
      if (wid !== null && window.turnstile) turnstile.reset(wid);
      err.textContent = LD.status === 429 ? "Too many tries. Please call or text 785-577-7695."
        : "That didn't send. Please try again, or call or text 785-577-7695.";
    });
  });
})();
