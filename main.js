(function () {
  var $ = function (id) { return document.getElementById(id); };
  var y = $('year'); if (y) y.textContent = new Date().getFullYear();

  // mobile menu
  var t = $('navToggle'), n = $('nav');
  if (t && n) {
    var set = function (o) { n.classList.toggle('open', o); t.setAttribute('aria-expanded', o); t.textContent = o ? '✕' : '☰'; };
    t.addEventListener('click', function (e) { e.stopPropagation(); set(!n.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!n.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }

  // back to top
  var top = $('top');
  if (top) {
    addEventListener('scroll', function () { top.classList.toggle('on', scrollY > 500); }, { passive: true });
    top.addEventListener('click', function () { scrollTo(0, 0); });
  }

  // share this page
  var share = $('share'), toast = $('toast');
  function say(m) { toast.textContent = m; toast.classList.add('on'); setTimeout(function () { toast.classList.remove('on'); }, 2200); }
  if (share) share.addEventListener('click', function () {
    var c = document.querySelector('link[rel=canonical]'), url = c ? c.href : location.href.split('#')[0];
    function copy() {
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say('Link copied'); }, function () { prompt('Copy this link:', url); });
      else prompt('Copy this link:', url);
    }
    if (navigator.share) navigator.share({ title: document.title, url: url }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
    else copy();
  });

  // contact form: fill in the load calculator's answer
  var details = $('details'), q = new URLSearchParams(location.search);
  if (details && q.get('loads')) {
    var mat = q.get('mat'), rock = mat === 'rock' || mat === 'concrete', num = function (k) { var v = parseFloat(q.get(k)); return isFinite(v) && v > 0 ? v : '?'; };
    details.value = 'From the load calculator: ' + (q.get('job') === 'new' ? 'building a new ' : (q.get('for') === 'pad' ? 'topping a ' : 'fixing up my ')) + ({ lot: 'parking lot', pad: 'building pad' }[q.get('for')] || 'driveway') +
      ', ' + num('len') + ' ft long, ' + num('wide') + ' ft wide, ' + num('deep') + ' inches deep. About ' + num('loads') + ' load(s) of ' + ({ rock: 'road rock (AB-3)', concrete: 'crushed concrete' }[mat] || 'asphalt millings') + '.\n';
    var s = $('service'); if (s) s.value = rock ? 'Gravel and road rock' : 'Asphalt millings';
  }

  // contact form: 'Request your Load Drop link' buttons
  if (q.get('service') === 'load-drop') {
    var sv = $('service'); if (sv) sv.value = 'Load Drop';
    if (details && !details.value) details.value = "I'm interested in Load Drop (marking my drop spots on a map).\n";
  }

  // contact form: send without leaving the page
  var form = $('contact-form');
  if (form && window.fetch) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var b = form.querySelector('button[type=submit]'), err = $('formErr'), label = b.textContent;
    if (b.disabled) return;
    if (window.horn) horn.prime();
    b.disabled = true; b.textContent = 'Sending...'; err.textContent = '';
    function fail() {
      b.disabled = false; b.textContent = label;
      err.textContent = 'That did not send. Please try again, or call or text 785-577-7695.';
    }
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }).then(function (r) {
      // Formspree wants its "not a robot" page: hand over to the normal form send
      if (r.status === 403) { b.disabled = false; b.textContent = label; HTMLFormElement.prototype.submit.call(form); return; }
      if (!r.ok) { fail(); return; }
      var ok = document.createElement('div');
      ok.className = 'calc sent'; ok.tabIndex = -1; ok.setAttribute('role', 'status');
      ok.innerHTML = '<h3>Load request sent!</h3><p>Thanks. We will get back to you.</p>';
      form.replaceWith(ok); ok.focus(); ok.scrollIntoView({ block: 'center' });
      if (window.horn) horn.honk();
    }).catch(fail);
  });

  // blog thumbnails
  document.querySelectorAll('img[data-thumbnail]').forEach(function (i) {
    var u = (i.getAttribute('data-thumbnail') || '').trim(), p = i.src; if (!u) return;
    i.onerror = function () { i.onerror = null; i.src = p; }; i.src = u;
  });
}());

/* menu groups: tap to open on phones, one at a time */
(function () {
  var b = [].slice.call(document.querySelectorAll('.nav-group > button'));
  b.forEach(function (x) { x.addEventListener('click', function () { var o = x.getAttribute('aria-expanded') === 'true'; b.forEach(function (y) { y.setAttribute('aria-expanded', 'false'); }); x.setAttribute('aria-expanded', String(!o)); }); });
})();
