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
    var rock = q.get('mat') === 'rock', num = function (k) { var v = parseFloat(q.get(k)); return isFinite(v) && v > 0 ? v : '?'; };
    details.value = 'From the load calculator: ' + (q.get('job') === 'new' ? 'building a new ' : (q.get('for') === 'pad' ? 'topping a ' : 'fixing up my ')) + ({ lot: 'parking lot', pad: 'building pad' }[q.get('for')] || 'driveway') +
      ', ' + num('len') + ' ft long, ' + num('wide') + ' ft wide, ' + num('deep') + ' inches deep. About ' + num('loads') + ' load(s) of ' + (rock ? 'road rock (AB-3)' : 'asphalt millings') + '.\n';
    var s = $('service'); if (s) s.value = rock ? 'Gravel and road rock' : 'Asphalt millings';
  }

  // blog thumbnails
  document.querySelectorAll('img[data-thumbnail]').forEach(function (i) {
    var u = (i.getAttribute('data-thumbnail') || '').trim(), p = i.src; if (!u) return;
    i.onerror = function () { i.onerror = null; i.src = p; }; i.src = u;
  });
}());
