(function () {
  "use strict";
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  var mobile = window.matchMedia("(max-width: 760px)");

  function setMenu(open, returnFocus) {
    if (!toggle || !links) return;
    toggle.setAttribute("aria-expanded", String(open));
    links.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) {
      var first = links.querySelector("a");
      if (first) first.focus({ preventScroll: true });
    } else if (returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  }
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true", false);
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a") && mobile.matches) setMenu(false, false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") setMenu(false, true);
    });
    mobile.addEventListener("change", function (e) { if (!e.matches) setMenu(false, false); });
  }

  /* ---------- Light / dark, remembered per visitor ---------- */
  var schemeBtn = document.querySelector(".theme-toggle");
  if (schemeBtn) {
    var syncScheme = function () {
      var dark = root.getAttribute("data-scheme") === "dark";
      schemeBtn.setAttribute("aria-pressed", String(dark));
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? "#10181c" : "#ffffff");
    };
    syncScheme();
    schemeBtn.addEventListener("click", function () {
      var dark = root.getAttribute("data-scheme") !== "dark";
      if (dark) root.setAttribute("data-scheme", "dark"); else root.removeAttribute("data-scheme");
      try { localStorage.setItem("scheme", dark ? "dark" : "light"); } catch (e) {}
      syncScheme();
    });
  }

  /* ---------- "Due next": the three nearest compliance dates, in India time ---------- */
  var list = document.querySelector(".due-list");
  if (list) {
    try {
      var data = JSON.parse(list.getAttribute("data-deadlines"));
      var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      var nowIST = new Date(Date.now() + 330 * 60000);
      var today = Date.UTC(nowIST.getUTCFullYear(), nowIST.getUTCMonth(), nowIST.getUTCDate());
      var items = [];
      (data.fixed || []).forEach(function (f) {
        var p = f.date.split("-");
        items.push({ t: Date.UTC(+p[0], +p[1] - 1, +p[2]), title: f.title });
      });
      for (var m = 0; m < 3; m++) {
        var y = nowIST.getUTCFullYear(), mo = nowIST.getUTCMonth() + m;
        (data.monthly || []).forEach(function (r) { items.push({ t: Date.UTC(y, mo, r.day), title: r.title }); });
      }
      var next = items
        .filter(function (i) { return i.t >= today; })
        .sort(function (a, b) { return a.t - b.t; })
        .slice(0, 3);
      var html = next.map(function (i) {
        var d = new Date(i.t);
        var days = Math.round((i.t - today) / 86400000);
        var left = days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : "In " + days + " days";
        return '<li class="due-item">' +
          '<time class="due-date" datetime="' + d.toISOString().slice(0, 10) + '">' + d.getUTCDate() + " " + months[d.getUTCMonth()] + "</time>" +
          '<span class="due-title">' + i.title + "</span>" +
          '<span class="due-left' + (days <= 7 ? " soon" : "") + '">' + left + "</span></li>";
      }).join("");
      // Only touch the list when today's dates differ from the ones rendered at build time
      var probe = document.createElement("ol");
      probe.innerHTML = html;
      if (probe.textContent !== list.textContent) list.innerHTML = html;
    } catch (e) {
      list.innerHTML = '<li class="due-item"><a href="/whats-new/">See upcoming dates</a></li>';
    }
  }

  /* ---------- What's New filters ---------- */
  var chips = document.querySelectorAll(".chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.getAttribute("data-filter");
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
      document.querySelectorAll(".news-list-full .news-item").forEach(function (item) {
        item.hidden = f !== "all" && item.getAttribute("data-authority") !== f;
        if (!item.hidden) item.classList.add("in");
      });
    });
  });

  /* Everything below is motion. With reduced motion, the page simply stays as it is. */
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  /* ---------- Reveal on scroll (once per element, so nothing flickers when scrolling back) ---------- */
  var revealables = document.querySelectorAll("[data-reveal]");
  if (revealables.length) {
    revealables.forEach(function (el) {
      if (el.getBoundingClientRect().bottom < 0) el.classList.add("in"); // already scrolled past
    });
    root.classList.add("reveal-on");
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealables.forEach(function (el) { if (!el.classList.contains("in")) revealIO.observe(el); });
  }

  /* ---------- Scroll-linked effects: one passive listener, one rAF, reads before writes ---------- */
  var hero = document.querySelector(".hero");
  var heroInner = document.querySelector(".hero-inner");
  var statement = document.querySelector("[data-words]");
  var words = [];
  if (statement) {
    var text = statement.textContent.trim();
    statement.innerHTML = '<span class="sr-only">' + text + "</span>" + text.split(/\s+/).map(function (w) {
      return '<span class="w" aria-hidden="true">' + w + "</span>";
    }).join(" ");
    words = statement.querySelectorAll(".w");
  }
  var drifters = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));

  // Only do work for things that are on screen
  var visible = new Set();
  var watchIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
    requestTick();
  }, { rootMargin: "10% 0px 10% 0px" });
  if (hero) watchIO.observe(hero);
  if (statement) watchIO.observe(statement);
  drifters.forEach(function (d) { watchIO.observe(d); });

  var ticking = false;
  var litCount = -1;
  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function update() {
    ticking = false;
    var h = window.innerHeight;
    var writes = [];

    if (hero && heroInner && visible.has(hero)) {
      var hr = hero.getBoundingClientRect();
      var hp = clamp(-hr.top / (hr.height * 0.85), 0, 1);
      writes.push(function () { heroInner.style.setProperty("--hp", hp.toFixed(3)); });
    }

    if (statement && visible.has(statement)) {
      var sr = statement.getBoundingClientRect();
      // Lights up as the paragraph travels from 85% to 35% of the viewport
      var p = clamp((h * 0.85 - sr.top) / (h * 0.5 + sr.height * 0.4), 0, 1);
      var count = Math.round(p * words.length);
      if (count !== litCount) {
        var prev = litCount; litCount = count;
        writes.push(function () {
          for (var i = Math.max(0, Math.min(prev, count)); i < Math.max(prev, count) && i < words.length; i++) {
            words[i].classList.toggle("lit", i < count);
          }
          if (prev < 0) for (var j = 0; j < words.length; j++) words[j].classList.toggle("lit", j < count);
        });
      }
    }

    drifters.forEach(function (d) {
      if (!visible.has(d)) return;
      var r = d.getBoundingClientRect();
      var offset = (r.top + r.height / 2 - h / 2) / h; // -1 .. 1 around the viewport centre
      var shift = clamp(offset * 48, -48, 48);
      writes.push(function () { d.style.setProperty("--shift", shift.toFixed(1) + "px"); });
    });

    for (var k = 0; k < writes.length; k++) writes[k]();
  }

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick, { passive: true });
  update();
})();
