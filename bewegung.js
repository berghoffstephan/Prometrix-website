/* Grafiken bauen sich beim Scrollen auf.
   Setzt je Grafik den Fortschritt --p (0 bis 1); das Aussehen steht in style.css unter ".bewegt".
   Ohne JavaScript oder bei "Bewegung reduzieren" ist alles sofort vollständig sichtbar. */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var items = [];

  // Fortschritt läuft, während die Oberkante von "from" nach "to" wandert (Anteil der Fensterhöhe)
  function add(selector, from, to) {
    document.querySelectorAll(selector).forEach(function (el) {
      items.push({ el: el, now: 0, goal: 0, measure: function (h) {
        return (from * h - el.getBoundingClientRect().top) / ((from - to) * h);
      } });
    });
  }

  add(".shifts .measure", 0.88, 0.45);
  add(".cube-figure", 0.8, 0.2);
  add(".house-roof, .house-row, .house-base", 0.95, 0.6);
  add(".house-pillar", 0.9, 0.45);

  // LOOP: am Computer folgt der Ring den vier Schritten daneben, auf schmalen Geräten seiner eigenen Position
  var ring = document.querySelector(".loop-diagram");
  var steps = document.querySelector(".loop-steps");
  if (ring && steps) {
    items.push({ el: ring, now: 0, goal: 0, measure: function (h) {
      if (window.innerWidth <= 980) {
        return (0.8 * h - ring.getBoundingClientRect().top) / (0.65 * h);
      }
      var box = steps.getBoundingClientRect();
      return (0.65 * h - box.top) / box.height;
    } });
  }

  if (!items.length) return;
  items.forEach(function (i) { i.el.style.setProperty("--p", 0); });
  document.documentElement.classList.add("bewegt");

  var running = false;

  function frame() {
    running = false;
    items.forEach(function (i) {
      if (i.now === i.goal) return;
      i.now += (i.goal - i.now) * 0.14;
      if (i.goal - i.now < 0.002) i.now = i.goal;
      i.el.style.setProperty("--p", i.now.toFixed(4));
      running = running || i.now !== i.goal;
    });
    if (running) requestAnimationFrame(frame);
  }

  // Was einmal aufgebaut ist, bleibt stehen, auch beim Zurückscrollen
  function update() {
    var h = window.innerHeight;
    items.forEach(function (i) {
      if (i.goal < 1) i.goal = Math.max(i.goal, Math.min(1, i.measure(h)));
    });
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("beforeprint", function () {
    document.documentElement.classList.remove("bewegt");
  });
  update();
})();
