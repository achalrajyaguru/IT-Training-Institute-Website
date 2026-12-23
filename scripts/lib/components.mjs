// Bits of HTML that are generated from data (courses, config) rather than
// written by hand in the page templates.

import { escapeHtml as e } from "./render.mjs";

export function formatFee(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

// "Data & AI" -> "line-data-ai". Each category has its own line colour in main.css.
export function lineClass(category) {
  return "line-" + category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// A stretch of line with one stop per module, drawn in the course's colour.
function track(course) {
  return `<span class="track" aria-hidden="true">${course.modules.map(() => '<span class="roundel"></span>').join("")}</span>`;
}

export function courseCard(course, root) {
  const search = [course.title, course.category, course.summary, ...course.skills, ...course.careers].join(" ").toLowerCase();
  return `
<div class="col-md-6 col-lg-4 course-item" data-category="${e(course.category)}" data-level="${e(course.level.toLowerCase())}" data-search="${e(search)}">
  <article class="card course-card h-100 ${lineClass(course.category)}">
    <div class="card-body d-flex flex-column">
      ${track(course)}
      <span class="line-tag align-self-start">${e(course.category)}</span>
      <h3 class="h5 mt-2"><a class="stretched-link" href="${root}courses/${e(course.slug)}.html">${e(course.title)}</a></h3>
      <p class="text-body-secondary flex-grow-1">${e(course.summary)}</p>
      <dl class="facts">
        <dt>Duration</dt><dd>${e(course.duration)}</dd>
        <dt>Stops</dt><dd>${course.modules.length} modules</dd>
        <dt>Level</dt><dd>${e(course.level)}</dd>
      </dl>
    </div>
    <div class="card-footer bg-transparent d-flex justify-content-between align-items-center">
      <span class="fee">${formatFee(course.fee)}</span>
      <span class="card-go">Ends at: ${e(course.careers[0])}</span>
    </div>
  </article>
</div>`;
}

// The home page network: one line per featured course, ending at its first career.
export function networkMap(courses, root) {
  return courses
    .map(
      (course) => `<li class="${lineClass(course.category)}">
  <a class="route" href="${root}courses/${e(course.slug)}.html">
    <span class="route-name">${e(course.title)}</span>
    ${track(course)}
    <span class="terminus"><span class="roundel" aria-hidden="true"></span>${e(course.careers[0])}</span>
  </a>
</li>`
    )
    .join("\n");
}

// Every role any course leads to, for the journey planner's "To" list.
export function roleOptions(courses) {
  const roles = [...new Set(courses.flatMap((c) => c.careers))].sort((a, b) => a.localeCompare(b));
  return roles.map((r) => `<option value="${e(r)}">${e(r)}</option>`).join("\n");
}

export function categoryFilters(courses) {
  const categories = [...new Set(courses.map((c) => c.category))];
  const button = (value, label, active, cls = "") =>
    `<button type="button" class="btn btn-sm ${active ? "btn-primary" : "btn-outline-primary"} ${cls}" data-filter="${e(value)}" aria-pressed="${active}">${
      cls ? '<span class="roundel" aria-hidden="true"></span>' : ""
    }${e(label)}</button>`;
  return [button("all", "All courses", true), ...categories.map((c) => button(c, c, false, lineClass(c)))].join("\n");
}

export function courseOptions(courses) {
  return courses.map((c) => `<option value="${e(c.slug)}">${e(c.title)}</option>`).join("\n");
}

export function list(items, className = "") {
  return `<ul class="${className}">${items.map((i) => `<li>${e(i)}</li>`).join("")}</ul>`;
}

// The syllabus as a strip map: one stop per module, ending at the capstone.
export function syllabus(course) {
  const last = course.modules.length - 1;
  return course.modules
    .map(
      (m, i) => `<li class="stop${i === last ? " stop-terminus" : ""}">
  <span class="roundel" aria-hidden="true"></span>
  <span class="stop-label">Module ${i + 1}</span>
  <h3>${e(m.title)}</h3>
  ${list(m.topics)}
</li>`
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
