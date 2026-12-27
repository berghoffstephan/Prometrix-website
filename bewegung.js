/* Grafiken bauen sich auf: auf der Methodik-Seite von selbst, sobald sie im Bild sind,
   auf den anderen Seiten mit dem Scrollen. Jede nur einmal je Seitenaufruf.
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
  add(":not(.days) > .scale", 0.9, 0.5);

  // Methodik: startet, sobald 60 % zu sehen sind, und läuft dann in "duration" ms ab.
  // Was gleichzeitig ins Bild kommt, setzt sich in Seitenreihenfolge nacheinander (House).
  var timed = [];
  var lastStart = -Infinity;

  function addTimed(selector, duration) {
    document.querySelectorAll(selector).forEach(function (el) {
      timed.push({ el: el, duration: duration, seen: false, start: null, done: false });
    });
  }

  addTimed(".loop-diagram", 3200);
  addTimed(".cube-figure", 3200);
  addTimed(".house-roof, .house-row, .house-pillar, .house-base", 1100);
  addTimed(".days .scale", 1600);

  if (!items.length && !timed.length) return;
  items.concat(timed).forEach(function (i) { i.el.style.setProperty("--p", 0); });
  document.documentElement.classList.add("bewegt");

  var running = false;

  function frame(time) {
    running = false;
    timed.forEach(function (t) {
      if (!t.seen || t.done) return;
      if (t.start === null) t.start = lastStart = Math.max(time, lastStart + 450);
      var x = Math.min(1, Math.max(0, (time - t.start) / t.duration));
      t.done = x === 1;
      t.el.style.setProperty("--p", ((1 - Math.cos(Math.PI * x)) / 2).toFixed(4));
      running = running || !t.done;
    });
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
    timed.forEach(function (t) {
      if (t.seen) return;
      var box = t.el.getBoundingClientRect();
      var shown = Math.min(box.bottom, h) - Math.max(box.top, 0);
      t.seen = box.height > 0 && shown >= 0.6 * Math.min(box.height, h);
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

/* Startseite: stumme Videos der drei Modelle, die je Seitenaufruf genau einmal ablaufen.
   Ab 761 px ein breites Video, darunter eines je Modell; style.css blendet die anderen aus.
   Aus losen Teilen (Chaos) entstehen die Modelle; bis zum Start zeigt das Standbild das Chaos.
   Jedes lädt, wenn es näher kommt, startet erst, wenn es gut zu sehen ist, und bleibt am Ende
   auf dem fertigen Bild stehen. Bei "Bewegung reduzieren", im Datensparmodus oder wenn das
   Video nicht abspielbar ist, sind die Grafiken sofort vollständig zu sehen. */
(function () {
  var models = document.querySelector(".models");
  var toggle = document.querySelector(".film-toggle");
  if (!models || !toggle || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var wide = models.querySelector(".models-film");
  var films = Array.prototype.slice.call(models.querySelectorAll("video"));
  var started = []; // im Bild und noch nicht zu Ende
  var stopped = false;

  function play(film) {
    var promise = film.play();
    // Ein Abbruch durch Anhalten oder Wegscrollen (AbortError) ist kein Fehler
    if (promise) promise.catch(function (error) {
      if (error.name !== "AbortError") finish(film);
    });
    // Kommt das Video nicht, soll die Grafik nicht dunkel bleiben
    setTimeout(function () {
      if (film.readyState < 3 && !film.currentTime) { finish(film); film.pause(); }
    }, 5000);
  }

  // Der Knopf behält seinen Platz, damit darunter nichts springt
  function showToggle(show) {
    if (show) toggle.hidden = false;
    toggle.style.visibility = show ? "" : "hidden";
  }

  function leave(film) {
    started = started.filter(function (f) { return f !== film; });
  }

  var loader = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.preload = "auto";
      loader.unobserve(entry.target);
    });
  }, { rootMargin: "600px 0px" });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var film = entry.target;
      if (!entry.isIntersecting) { leave(film); film.pause(); return; }
      if (entry.intersectionRatio < 0.6 || started.indexOf(film) >= 0) return;
      started.push(film);
      if (!stopped) play(film);
    });
  }, { threshold: [0, 0.6] });

  function retire(film) {
    leave(film);
    observer.unobserve(film);
    loader.unobserve(film);
    film.parentNode.classList.add("film-fertig");
  }

  // Nach einer Drehung des Geräts soll die andere Fassung nicht erneut starten
  function finish(film) {
    if (film === wide) films.forEach(retire);
    else { retire(film); retire(wide); }
    if (!started.length) showToggle(false);
  }

  models.classList.add("mit-film");

  films.forEach(function (film) {
    film.muted = true;
    film.addEventListener("playing", function () {
      film.parentNode.classList.add("film-laeuft");
      showToggle(true);
    });
    film.addEventListener("ended", function () { finish(film); });
    loader.observe(film);
    observer.observe(film);
  });

  window.addEventListener("beforeprint", function () {
    films.forEach(function (film) { film.parentNode.classList.add("film-fertig"); });
  });

  toggle.addEventListener("click", function () {
    stopped = !stopped;
    toggle.textContent = stopped ? "Animation abspielen" : "Animation anhalten";
    if (stopped) films.forEach(function (film) { film.pause(); });
    else started.forEach(play);
  });
})();

/* Themenfelder: Zeichnungen und Haken bauen sich einmal auf, sobald sie im Bild sind */
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var beobachter = new IntersectionObserver(function (eintraege) {
    eintraege.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
      beobachter.unobserve(e.target);
      setTimeout(function () { e.target.classList.add("an"); }, i * 250);
    });
  }, { threshold: 0.6 });

  // Haken: einer nach dem anderen, frühestens wenn die Zeile gut im Bild ist
  var naechster = 0;
  var haken = new IntersectionObserver(function (eintraege) {
    eintraege.filter(function (e) { return e.isIntersecting; }).forEach(function (e) {
      haken.unobserve(e.target);
      var jetzt = performance.now();
      var start = Math.max(jetzt + 200, naechster);
      naechster = start + 700;
      setTimeout(function () { e.target.classList.add("an"); }, start - jetzt);
    });
  }, { rootMargin: "0px 0px -22% 0px", threshold: 1 });

  document.querySelectorAll(".zeichnung, .haken").forEach(function (el) {
    el.classList.add("wartet");
    (el.classList.contains("haken") ? haken : beobachter).observe(el);
  });
  window.addEventListener("beforeprint", function () {
    document.querySelectorAll(".wartet").forEach(function (el) { el.classList.remove("wartet"); });
  });
})();

/* Kreis um das Porträt (Start) und auf der Glaswand (Methodik): Er zeichnet sich beim Laden.
   Ist das Bild dann noch nicht zu sehen, etwa am Handy, beginnt er erst beim Hinscrollen. */
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      setTimeout(function () { entry.target.classList.remove("kreis-wartet"); }, 250);
    });
  }, { threshold: 0.6 });

  document.querySelectorAll(".portrait-loop, .hero-bild").forEach(function (el) {
    var box = el.getBoundingClientRect();
    if (window.innerHeight - box.top >= 0.6 * box.height) return;
    el.classList.add("kreis-wartet");
    observer.observe(el);
  });

  window.addEventListener("beforeprint", function () {
    document.querySelectorAll(".kreis-wartet").forEach(function (el) { el.classList.remove("kreis-wartet"); });
  });
})();
