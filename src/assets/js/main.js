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
    var routeNote = document.getElementById("routeNote");
    var params = new URLSearchParams(location.search);
    var category = "all";
    // "from" comes from the home page journey planner, e.g. ?from=beginner&q=Data+Analyst
    var level = (params.get("from") || "").toLowerCase();

    var apply = function () {
      var words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      var shown = 0;
      items.forEach(function (item) {
        var text = item.getAttribute("data-search");
        var match =
          (category === "all" || item.getAttribute("data-category") === category) &&
          (!level || item.getAttribute("data-level").indexOf(level) !== -1) &&
          words.every(function (w) { return text.indexOf(w) !== -1; });
        item.hidden = !match;
        if (match) shown++;
      });
      noResults.hidden = shown > 0;
      return shown;
    };

    // Planner routes can be too narrow (say, "already in tech" to a beginner-only
    // role). Then drop the level and say so instead of showing nothing.
    var showRoute = function () {
      if (!level) return;
      routeNote.hidden = false;
      if (apply() === 0) {
        level = "";
        routeNote.querySelector("[data-route-text]").textContent =
          "No course on this route matches that starting level, so here is every course that gets you there.";
        routeNote.querySelector("button").hidden = true;
        apply();
      }
    };
    routeNote.querySelector("button").addEventListener("click", function () {
      level = "";
      routeNote.hidden = true;
      apply();
    });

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
    var q = params.get("q");
    if (q) search.value = q;
    if (level) showRoute();
    else if (q) apply();
  }

  // ---------- Contact form ----------

  var form = document.getElementById("contactForm");
  if (form) {
    var params = new URLSearchParams(location.search);
    var orgField = document.getElementById("orgField");
    var orgInput = document.getElementById("organisation");
    var courseField = document.getElementById("courseField");
    var success = document.getElementById("formSuccess");
    var failure = document.getElementById("formError");

    // Companies and universities need an organisation name; the course
    // picker only makes sense for individuals.
    var syncType = function () {
      var type = form.querySelector('input[name="type"]:checked').value;
      var isOrg = type === "corporate" || type === "university";
      orgField.hidden = !isOrg;
      orgInput.required = isOrg;
      courseField.hidden = isOrg;
    };
    form.querySelectorAll('input[name="type"]').forEach(function (radio) {
      radio.addEventListener("change", syncType);
    });

    // Prefill from links like contact.html?course=python-programming&type=demo
    var type = params.get("type");
    var radio = type && form.querySelector('input[name="type"][value="' + CSS.escape(type) + '"]');
    if (radio) radio.checked = true;
    var course = params.get("course");
    var select = document.getElementById("course");
    if (course && select.querySelector('option[value="' + CSS.escape(course) + '"]')) select.value = course;
    syncType();

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      success.hidden = true;
      failure.hidden = true;
      if (!form.checkValidity()) {
        form.classList.add("was-validated");
        var firstInvalid = form.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var button = form.querySelector('button[type="submit"]');
      button.disabled = true;

      var done = function (ok) {
        button.disabled = false;
        if (ok) {
          form.reset();
          form.classList.remove("was-validated");
          syncType();
          success.hidden = false;
          success.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          failure.hidden = false;
        }
      };

      // shortcut: with no "formEndpoint" in site.config.json, submissions are
      // only validated and thanked, not sent anywhere. Set one before launch.
      var endpoint = form.getAttribute("data-endpoint");
      if (!endpoint) {
        done(true);
        return;
      }
      fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      })
        .then(function (res) { done(res.ok); })
        .catch(function () { done(false); });
    });
  }
})();
