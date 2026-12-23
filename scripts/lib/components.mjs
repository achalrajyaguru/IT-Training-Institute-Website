// Bits of HTML that are generated from data (courses, config) rather than
// written by hand in the page templates.

import { escapeHtml as e } from "./render.mjs";

export function formatFee(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

export function courseCard(course, root) {
  return `
<div class="col-md-6 col-lg-4 course-item" data-category="${e(course.category)}" data-search="${e(
    [course.title, course.category, course.summary, ...course.skills].join(" ").toLowerCase()
  )}">
  <article class="card course-card h-100">
    <div class="card-body d-flex flex-column">
      <div class="d-flex align-items-center gap-3 mb-3">
        <span class="course-icon" aria-hidden="true"><i class="bi bi-${e(course.icon)}"></i></span>
        <div>
          <span class="badge text-bg-light border">${e(course.category)}</span>
          <h3 class="h5 mb-0 mt-1"><a class="stretched-link text-reset text-decoration-none" href="${root}courses/${e(course.slug)}.html">${e(course.title)}</a></h3>
        </div>
      </div>
      <p class="text-body-secondary flex-grow-1">${e(course.summary)}</p>
      <ul class="list-inline small text-body-secondary mb-0">
        <li class="list-inline-item"><i class="bi bi-clock" aria-hidden="true"></i> ${e(course.duration)}</li>
        <li class="list-inline-item"><i class="bi bi-bar-chart" aria-hidden="true"></i> ${e(course.level)}</li>
        <li class="list-inline-item"><i class="bi bi-laptop" aria-hidden="true"></i> ${e(course.mode)}</li>
      </ul>
    </div>
    <div class="card-footer bg-transparent d-flex justify-content-between align-items-center">
      <span class="fw-semibold">${formatFee(course.fee)}</span>
      <span class="small text-primary">View course <i class="bi bi-arrow-right" aria-hidden="true"></i></span>
    </div>
  </article>
</div>`;
}

export function categoryFilters(courses) {
  const categories = [...new Set(courses.map((c) => c.category))];
  const button = (value, label, active) =>
    `<button type="button" class="btn btn-sm ${active ? "btn-primary" : "btn-outline-primary"}" data-filter="${e(value)}" aria-pressed="${active}">${e(label)}</button>`;
  return [button("all", "All courses", true), ...categories.map((c) => button(c, c, false))].join("\n");
}

export function courseOptions(courses) {
  return courses.map((c) => `<option value="${e(c.slug)}">${e(c.title)}</option>`).join("\n");
}

export function list(items, className = "") {
  return `<ul class="${className}">${items.map((i) => `<li>${e(i)}</li>`).join("")}</ul>`;
}

export function syllabus(course) {
  return course.modules
    .map(
      (m, i) => `
<div class="accordion-item">
  <h3 class="accordion-header">
    <button class="accordion-button${i ? " collapsed" : ""}" type="button" data-bs-toggle="collapse" data-bs-target="#module-${i}" aria-expanded="${i === 0}" aria-controls="module-${i}">
      <span class="me-2 text-body-secondary">Module ${i + 1}</span> ${e(m.title)}
    </button>
  </h3>
  <div id="module-${i}" class="accordion-collapse collapse${i ? "" : " show"}" data-bs-parent="#syllabus">
    <div class="accordion-body">${list(m.topics, "mb-0")}</div>
  </div>
</div>`
    )
    .join("\n");
}

export function socialLinks(social) {
  const icons = { linkedin: "linkedin", instagram: "instagram", youtube: "youtube", x: "twitter-x" };
  return Object.entries(social)
    .filter(([, url]) => url)
    .map(
      ([name, url]) =>
        `<a class="footer-social" href="${e(url)}" rel="noopener" target="_blank" aria-label="${e(name)}"><i class="bi bi-${icons[name] || "link-45deg"}" aria-hidden="true"></i></a>`
    )
    .join("\n");
}
