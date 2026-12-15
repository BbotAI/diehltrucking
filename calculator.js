/* Load calculator, shared by every page that shows it. Kaleb's numbers: change them here. */
const TONS_PER_LOAD = 24;
const CUFT_PER_LOAD = {
  millings: 500, // ~250 ft of 12 ft lane at 2 in (Kaleb's field number)
  rock: 350,     // ~175 ft of 12 ft lane at 2 in, rolled AB-3
  concrete: 384  // ~190 ft of 12 ft lane at 2 in (125 lb/cu ft packed, 48,000 lb load)
};
const DEFAULT_DEPTH = { millings: { fix: 2, new: 2, pad: 4 }, rock: { fix: 2, new: 4, pad: 4 }, concrete: { fix: 2, new: 4, pad: 4 } }; // inches
(function () {
  var f = document.getElementById('calc'); if (!f) return;
  var $ = function (id) { return document.getElementById(id); };
  var st = { mat: CUFT_PER_LOAD[f.dataset.material] ? f.dataset.material : 'millings', job: 'fix', wide: f.dataset.wide || 12, deep: 2 };
  var kind = f.dataset.kind || 'driveway', preDeep = Number(f.dataset.deep) || 0;
  var MSG = { len: function () { return 'Enter the length in feet, like ' + (kind === 'driveway' && st.job !== 'pad' ? '660.' : '60.'); }, wideFt: function () { return 'Enter the width in feet, like 40.'; } };
  var HELP = {
    millings: {
      fix: 'Already firm underneath? A couple inches of millings covers potholes and washboard. No need for 6 to 8 inches.',
      new: 'New lanes need road base first, and sometimes drainage. Millings make the finish layer, and right now they cost less than road rock.'
    },
    rock: {
      fix: 'Already firm underneath? A couple inches of AB-3 covers potholes and washboard.',
      new: 'New lanes on dirt usually need 4 inches or more of AB-3 for a solid base.'
    },
    concrete: {
      fix: 'Already firm underneath? A couple inches of crushed concrete covers potholes and washboard.',
      new: 'New lanes on dirt usually need 4 inches or more for a solid base. Wet it down and roll it to pack.'
    }
  };
  // the main calculator's third job: shop, barn and building pads
  var PAD_HELP = {
    millings: 'Four inches is common for a shop or pole barn pad. Some go 6 to 8 inches inside a shed instead of concrete.',
    rock: 'AB-3 packs tight for a solid pad. Four inches or more on new ground, more under heavy equipment.',
    concrete: 'Crushed concrete packs hard for a pad once it is wet down and rolled. Four inches or more on new ground.'
  };
  HELP.millings.pad = PAD_HELP.millings; HELP.rock.pad = PAD_HELP.rock; HELP.concrete.pad = PAD_HELP.concrete;
  // parking lots and building pads get their own wording, same math
  if (kind !== 'driveway') HELP = {
    millings: {
      fix: 'Three inches suits most lots. Four is common for a shed or shop pad.',
      new: 'New ground needs road base first, and sometimes drainage. Millings make the finish layer.',
      pad: PAD_HELP.millings
    },
    rock: {
      fix: 'Already firm underneath? AB-3 packs tight and fills in the low spots.',
      new: 'New ground usually needs 4 inches or more of AB-3 for a solid base.',
      pad: PAD_HELP.rock
    },
    concrete: {
      fix: 'Already firm underneath? Crushed concrete packs hard and fills in the low spots.',
      new: 'New ground usually needs 4 inches or more for a solid base. Wet it down and roll it to pack.',
      pad: PAD_HELP.concrete
    }
  };
  // a page's preset depth is the least we start with
  function startDepth() { return Math.max(DEFAULT_DEPTH[st.mat][st.job], preDeep); }
  function press(k, v) {
    f.querySelectorAll('[data-k="' + k + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); });
  }
  function error(id, on) { $(id + 'Err').textContent = on ? MSG[id]() : ''; $(id).setAttribute('aria-invalid', String(on)); }
  // feet typed into a box: a number, '' if empty, or null if it makes no sense
  function feet(id) {
    var raw = $(id).value.trim(), n = Number(raw), bad = $(id).validity.badInput || (raw !== '' && !(isFinite(n) && n > 0));
    error(id, bad);
    return bad ? null : raw === '' ? '' : n;
  }
  // pad mode swaps the driveway shortcuts for pad sizes, any width, and 4 to 8 inches deep
  var padSizes = $('padSizes'), legend3 = f.querySelectorAll('legend')[2], lane3 = legend3 && legend3.textContent, laneWide = st.wide;
  function opts(k) { var b = f.querySelector('[data-k="' + k + '"]'); return b && b.closest('.opts'); }
  function padMode(on) {
    if (!padSizes || on === !padSizes.hidden) return;
    padSizes.hidden = !on; opts('len').style.display = opts('wide').style.display = on ? 'none' : ''; // .opts is flex, so hidden alone would not hide it
    legend3.textContent = on ? '3. How big is the pad?' : lane3;
    f.querySelectorAll('[data-k="deep"]').forEach(function (b) { b.hidden = on ? b.dataset.v < 4 : b.dataset.v > 6; });
    if (on) { laneWide = st.wide; st.wide = 'custom'; } else { st.wide = laneWide; press('size', ''); }
    press('wide', st.wide); press('len', $('len').value);
  }
  // typed boxes light up the matching size, or Custom
  function sizeNow() { var v = $('wideFt').value.trim() + 'x' + $('len').value.trim(); press('size', f.querySelector('[data-k="size"][data-v="' + v + '"]') ? v : 'custom'); }
  // one horn honk for the first answer; while typing, wait until the number is finished
  var MAT_NAME = { millings: 'millings.', rock: 'road rock.', concrete: 'crushed concrete.' };
  var honkTimer;
  function honkSoon(ms) {
    clearTimeout(honkTimer);
    if (!window.horn || $('result').hidden) return;
    if (!ms) { horn.calc(); return; }
    horn.prime();
    honkTimer = setTimeout(function () { if (!$('result').hidden) horn.calc(); }, ms);
  }
  function run() {
    $('jobHelp').textContent = HELP[st.mat][st.job];
    var custom = st.wide === 'custom', res = $('result');
    $('wideBox').hidden = !custom;
    var len = feet('len'), wide = custom ? feet('wideFt') : Number(st.wide);
    if (!len || !wide) { res.hidden = true; return; }
    var cubicFeet = len * wide * (st.deep / 12);
    var loads = Math.max(1, Math.ceil(cubicFeet / CUFT_PER_LOAD[st.mat]));
    $('loads').textContent = 'About ' + loads.toLocaleString('en-US') + (loads === 1 ? ' load' : ' loads');
    $('tons').textContent = TONS_PER_LOAD + ' tons in each load of ' + MAT_NAME[st.mat];
    var note = '';
    if (st.mat === 'millings' && st.job === 'new') note = 'That’s the millings finish layer. Road base is figured separately. Give us a call.';
    if (st.mat !== 'millings' && st.job === 'new' && st.deep < 4) note = (kind === 'driveway' ? 'New lanes on dirt usually need' : 'New ground usually needs') + ' 4 inches or more of ' + (st.mat === 'rock' ? 'AB-3.' : 'crushed concrete.');
    $('newNote').textContent = note; $('newNote').hidden = !note;
    var pad = st.job === 'pad';
    $('quote').href = '/contact.html?for=' + (pad ? 'pad' : kind) + '&mat=' + st.mat + '&job=' + (pad ? 'new' : st.job) + '&len=' + len + '&wide=' + wide + '&deep=' + st.deep + '&loads=' + loads + '#contact-form';
    res.hidden = false;
  }
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-k]'); if (!b) return;
    var k = b.dataset.k, v = b.dataset.v;
    if (k === 'len') $('len').value = v;
    else if (k === 'size') { if (v !== 'custom') { $('wideFt').value = v.split('x')[0]; $('len').value = v.split('x')[1]; } }
    else st[k] = k === 'deep' ? Number(v) : v;
    if (k === 'job') padMode(v === 'pad');
    press(k, v);
    if (k === 'job' || k === 'mat') { st.deep = startDepth(); press('deep', st.deep); }
    run(); honkSoon(0);
    if ((k === 'wide' || k === 'size') && v === 'custom') $(k === 'size' ? 'len' : 'wideFt').focus();
  });
  $('wideFt').addEventListener('input', function () { if (st.job === 'pad') sizeNow(); run(); honkSoon(900); });
  $('len').addEventListener('input', function () { press('len', $('len').value); if (st.job === 'pad') sizeNow(); run(); honkSoon(900); });
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  // Enter: browsers skip submit when a form has two boxes and no submit button
  f.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault(); run(); honkSoon(0);
    ['wideFt', 'len'].forEach(function (id) {
      if ((id === 'len' || st.wide === 'custom') && !$(id).value.trim()) { error(id, true); $(id).focus(); }
    });
  });
  st.deep = startDepth(); press('deep', st.deep); press('wide', st.wide);
  run();
}());
