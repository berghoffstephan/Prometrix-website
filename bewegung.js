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
  // Große Grafiken: fertig, sobald sie ganz im Bild sind, spätestens in der Bildmitte
  function addWhole(selector) {
    document.querySelectorAll(selector).forEach(function (el) {
      items.push({ el: el, now: 0, goal: 0, measure: function (h) {
        var box = el.getBoundingClientRect();
        var start = 0.92 * h;
        var end = Math.min(0.58 * h, Math.max(0.46 * h, 0.97 * h - box.height));
        return (start - box.top) / (start - end);
      } });
    });
  }

  addWhole(".loop-diagram");
  addWhole(".cube-figure");
  addWhole(".house-pillar");
  add(".house-roof, .house-row, .house-base", 0.98, 0.74);
  add(".scale", 0.9, 0.5);

  if (!items.length) return;
  items.forEach(function (i) { i.el.style.setProperty("--p", 0); });
  document.documentElement.classList.add("bewegt");

  var running = false;

  function frame() {
    running = false;
    items.forEach(function (i) {
      if (i.now === i.goal) return;
      i.now += (i.goal - i.now) * 0.35;
      if (i.goal - i.now < 0.004) i.now = i.goal;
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
