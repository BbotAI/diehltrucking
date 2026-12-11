/* Load calculator, shared by every page that shows it. Kaleb's numbers: change them here. */
const TONS_PER_LOAD = 24;
const CUFT_PER_LOAD = {
  millings: 500, // ~250 ft of 12 ft lane at 2 in (Kaleb's field number)
  rock: 350      // ~175 ft of 12 ft lane at 2 in, rolled AB-3
};
const DEFAULT_DEPTH = { millings: { fix: 2, new: 2 }, rock: { fix: 2, new: 4 } }; // inches
(function () {
  var f = document.getElementById('calc'); if (!f) return;
  var $ = function (id) { return document.getElementById(id); };
  var st = { mat: f.dataset.material === 'rock' ? 'rock' : 'millings', job: 'fix', wide: 12, deep: 2 };
  var MSG = 'Enter the length in feet, like 660.';
  var HELP = {
    millings: {
      fix: 'Already firm underneath? A couple inches of millings covers potholes and washboard. No need for 6 to 8 inches.',
      new: 'New lanes need road base first, and sometimes drainage. Millings make the finish layer, and right now they cost less than road rock.'
    },
    rock: {
      fix: 'Already firm underneath? A couple inches of AB-3 covers potholes and washboard.',
      new: 'New lanes on dirt usually need 4 inches or more of AB-3 for a solid base.'
    }
  };
  function press(k, v) {
    f.querySelectorAll('[data-k="' + k + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); });
  }
  function error(m) { $('lenErr').textContent = m; $('len').setAttribute('aria-invalid', String(!!m)); }
  function run() {
    $('jobHelp').textContent = HELP[st.mat][st.job];
    var raw = $('len').value.trim(), len = Number(raw), res = $('result');
    var bad = $('len').validity.badInput || (raw !== '' && !(isFinite(len) && len > 0));
    error(bad ? MSG : '');
    if (raw === '' || bad) { res.hidden = true; return; }
    var cubicFeet = len * st.wide * (st.deep / 12);
    var loads = Math.max(1, Math.ceil(cubicFeet / CUFT_PER_LOAD[st.mat]));
    $('loads').textContent = 'About ' + loads.toLocaleString('en-US') + (loads === 1 ? ' load' : ' loads');
    $('tons').textContent = TONS_PER_LOAD + ' tons in each load of ' + (st.mat === 'rock' ? 'road rock.' : 'millings.');
    var note = '';
    if (st.mat === 'millings' && st.job === 'new') note = 'That’s the millings finish layer. Road base is figured separately. Give us a call.';
    if (st.mat === 'rock' && st.job === 'new' && st.deep < 4) note = 'New lanes on dirt usually need 4 inches or more of AB-3.';
    $('newNote').textContent = note; $('newNote').hidden = !note;
    $('quote').href = '/contact.html?mat=' + st.mat + '&job=' + st.job + '&len=' + len + '&wide=' + st.wide + '&deep=' + st.deep + '&loads=' + loads + '#contact-form';
    res.hidden = false;
  }
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-k]'); if (!b) return;
    var k = b.dataset.k, v = b.dataset.v;
    if (k === 'len') $('len').value = v;
    else st[k] = k === 'job' || k === 'mat' ? v : Number(v);
    press(k, v);
    if (k === 'job' || k === 'mat') { st.deep = DEFAULT_DEPTH[st.mat][st.job]; press('deep', st.deep); }
    run();
  });
  $('len').addEventListener('input', function () { press('len', $('len').value); run(); });
  f.addEventListener('submit', function (e) { e.preventDefault(); run(); if (!$('len').value.trim()) error(MSG); });
  run();
}());
