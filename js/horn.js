/* Kaleb's truck horn. Plays only after a deliberate tap, at most once every 3 seconds. */
window.horn = (function () {
  var sound = null, last = -Infinity, calcDone = false;
  function get() {
    if (!sound) { sound = new Audio('/audio/horn.mp3'); sound.volume = 0.7; }
    return sound;
  }
  // Call during a tap when the honk itself comes later: phones only allow sound that starts with a tap.
  function prime() { try { if (!sound) get().load(); } catch (e) {} }
  function honk() {
    var now = performance.now(); if (now - last < 3000) return false;
    last = now;
    try {
      var a = get(); a.currentTime = 0;
      var p = a.play(); if (p) p.catch(function () {});
    } catch (e) {}
    return true;
  }
  // the first calculator answer on a page load, and no others
  function calc() { if (!calcDone) { calcDone = true; honk(); } }

  document.querySelectorAll('[data-honk]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!honk()) return;
      b.classList.remove('honking'); void b.offsetWidth; b.classList.add('honking');
    });
  });

  // home page only: the logo honks and stays put
  var logo = document.querySelector('.brand');
  if (logo && /^\/(index\.html)?$/.test(location.pathname)) {
    logo.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); honk();
    });
    logo.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); logo.click(); } });
  }
  return { honk: honk, prime: prime, calc: calc };
}());
