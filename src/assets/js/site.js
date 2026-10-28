(function () {
  // Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      links.classList.toggle("open", !open);
    });
  }

  // Light or dark, remembered for the visitor
  var themeBtn = document.querySelector(".theme-toggle");
  if (themeBtn) {
    var root = document.documentElement;
    var sync = function () {
      var dark = root.getAttribute("data-theme") === "dark";
      themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? "#10181c" : "#ffffff");
    };
    sync();
    themeBtn.addEventListener("click", function () {
      var dark = root.getAttribute("data-theme") !== "dark";
      if (dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
      sync();
    });
  }

  // "Due next": the three nearest compliance dates, in India time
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
        (data.monthly || []).forEach(function (r) {
          items.push({ t: Date.UTC(y, mo, r.day), title: r.title });
        });
      }

      var next = items
        .filter(function (i) { return i.t >= today; })
        .sort(function (a, b) { return a.t - b.t; })
        .slice(0, 3);

      list.innerHTML = next.map(function (i) {
        var d = new Date(i.t);
        var days = Math.round((i.t - today) / 86400000);
        var left = days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : "In " + days + " days";
        return '<li class="due-item">' +
          '<time class="due-date" datetime="' + d.toISOString().slice(0, 10) + '">' + d.getUTCDate() + " " + months[d.getUTCMonth()] + "</time>" +
          '<span class="due-title">' + i.title + "</span>" +
          '<span class="due-left' + (days <= 7 ? " soon" : "") + '">' + left + "</span></li>";
      }).join("");
    } catch (e) {
      list.innerHTML = '<li class="due-item"><a href="/whats-new/">See upcoming dates</a></li>';
    }
  }

  // What's New filters
  var chips = document.querySelectorAll(".chip");
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var f = chip.getAttribute("data-filter");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        document.querySelectorAll(".news-list-full .news-item").forEach(function (item) {
          item.hidden = f !== "all" && item.getAttribute("data-authority") !== f;
        });
      });
    });
  }
})();
