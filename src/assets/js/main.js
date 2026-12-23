// Page behaviour. Plain JavaScript, no jQuery. Each feature checks that its
// elements exist first, so this one file can be loaded on every page.

(function () {
  "use strict";

  // ---------- Course catalog: search + category filter ----------

  var grid = document.getElementById("courseGrid");
  if (grid) {
    var search = document.getElementById("courseSearch");
    var buttons = document.querySelectorAll("[data-filter]");
    var items = grid.querySelectorAll(".course-item");
    var noResults = document.getElementById("noResults");
    var category = "all";

    var apply = function () {
      var words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (item) {
        var text = item.getAttribute("data-search");
        var match =
          (category === "all" || item.getAttribute("data-category") === category) &&
          words.every(function (w) { return text.indexOf(w) !== -1; });
        item.hidden = !match;
        if (match) shown++;
      });
      noResults.hidden = shown > 0;
    };

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        category = button.getAttribute("data-filter");
        buttons.forEach(function (b) {
          var active = b === button;
          b.classList.toggle("btn-primary", active);
          b.classList.toggle("btn-outline-primary", !active);
          b.setAttribute("aria-pressed", String(active));
        });
        apply();
      });
    });
    search.addEventListener("input", apply);

    // Allow linking straight to a search, e.g. courses.html?q=python
    var q = new URLSearchParams(location.search).get("q");
    if (q) {
      search.value = q;
      apply();
    }
  }
})();
