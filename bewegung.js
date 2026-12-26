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

/* Startseite: stumme Video-Schleifen der drei Modelle.
   Ab 761 px eine breite Schleife, darunter eine je Modell; style.css blendet die anderen aus.
   Jede lädt erst, wenn sie näher kommt, und läuft nur, solange sie zu sehen ist.
   Bei "Bewegung reduzieren", im Datensparmodus oder wenn der Browser das Abspielen
   ablehnt, bleiben die Grafiken stehen. */
(function () {
  var models = document.querySelector(".models");
  var toggle = document.querySelector(".film-toggle");
  if (!models || !toggle || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var films = Array.prototype.slice.call(models.querySelectorAll("video"));
  var visible = [];
  var stopped = false;

  function play(film) {
    var started = film.play();
    if (started) started.catch(function () {});
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var film = entry.target;
      visible = visible.filter(function (f) { return f !== film; });
      if (!entry.isIntersecting) { film.pause(); return; }
      visible.push(film);
      if (!stopped) play(film);
    });
  }, { rootMargin: "100px 0px" });

  models.classList.add("mit-film");

  films.forEach(function (film) {
    film.muted = true;
    film.addEventListener("playing", function () {
      film.parentNode.classList.add("film-laeuft");
      toggle.hidden = false;
    });
    observer.observe(film);
  });

  toggle.addEventListener("click", function () {
    stopped = !stopped;
    toggle.textContent = stopped ? "Animation abspielen" : "Animation anhalten";
    if (stopped) films.forEach(function (film) { film.pause(); });
    else visible.forEach(play);
  });
})();
