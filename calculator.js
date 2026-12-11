/* Load calculator. Kaleb's numbers: change them here. */
var CUBIC_FEET_PER_LOAD = 500;   // one load covers about 250 ft of a 12 ft lane at 2 inches
var TONS_PER_LOAD = 24;
(function () {
  var f = document.getElementById('calc'); if (!f) return;
  var st = { job: 'fix', wide: 12, deep: 2 }, $ = function (id) { return document.getElementById(id); };
  var HELP = {
    fix: 'Already firm underneath? A couple inches of millings covers potholes and washboard. No need for 6 to 8 inches.',
    new: 'New lanes need road base first, and sometimes drainage. Millings make the finish layer, and right now they cost less than road rock.'
  };
  function press(k, v) {
    f.querySelectorAll('[data-k="' + k + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); });
  }
  function run() {
    $('jobHelp').textContent = HELP[st.job];
    var raw = $('len').value.trim(), len = Number(raw), res = $('result');
    var bad = raw !== '' && !(isFinite(len) && len > 0);
    $('lenErr').textContent = bad ? 'Enter the length in feet, like 660.' : '';
    $('len').setAttribute('aria-invalid', String(bad));
    if (raw === '' || bad) { res.hidden = true; return; }
    var loads = Math.max(1, Math.ceil(len * st.wide * (st.deep / 12) / CUBIC_FEET_PER_LOAD));
    $('loads').textContent = 'About ' + loads + (loads === 1 ? ' load' : ' loads');
    $('tons').textContent = TONS_PER_LOAD + ' tons in each load.';
    $('newNote').hidden = st.job !== 'new';
    $('quote').href = '/contact.html?job=' + st.job + '&len=' + len + '&wide=' + st.wide + '&deep=' + st.deep + '&loads=' + loads + '#contact-form';
    res.hidden = false;
  }
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-k]'); if (!b) return;
    var k = b.dataset.k, v = b.dataset.v;
    if (k === 'len') $('len').value = v; else st[k] = k === 'job' ? v : Number(v);
    press(k, v); run();
  });
  $('len').addEventListener('input', function () { press('len', $('len').value); run(); });
  f.addEventListener('submit', function (e) { e.preventDefault(); if (!$('len').value.trim()) $('lenErr').textContent = 'Enter the length in feet, like 660.'; else run(); });
  run();
}());
