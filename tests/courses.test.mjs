// Guards the course data file, since it's the thing most likely to be edited
// by hand when courses change.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { formatFee, lineClass, roleOptions } from "../scripts/lib/components.mjs";

const courses = JSON.parse(readFileSync(new URL("../src/data/courses.json", import.meta.url), "utf8"));
const icons = readFileSync(new URL("../node_modules/bootstrap-icons/font/bootstrap-icons.css", import.meta.url), "utf8");

const css = readFileSync(new URL("../src/assets/css/main.css", import.meta.url), "utf8");

const REQUIRED = ["slug", "title", "category", "icon", "level", "duration", "hours", "mode", "fee", "summary"];
const LISTS = ["skills", "outcomes", "modules", "prerequisites", "careers"];

test("every course has all required fields", () => {
  for (const course of courses) {
    for (const field of REQUIRED) assert.ok(course[field] !== undefined && course[field] !== "", `${course.slug || "?"} is missing ${field}`);
    for (const field of LISTS) assert.ok(Array.isArray(course[field]) && course[field].length, `${course.slug} needs a non-empty ${field} list`);
  }
});

test("slugs are unique and URL-safe", () => {
  const slugs = courses.map((c) => c.slug);
  assert.equal(new Set(slugs).size, slugs.length, "duplicate slug");
  for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("fees and hours are positive numbers", () => {
  for (const c of courses) {
    assert.ok(Number.isInteger(c.fee) && c.fee > 0, `${c.slug}: bad fee`);
    assert.ok(Number.isInteger(c.hours) && c.hours > 0, `${c.slug}: bad hours`);
  }
});

test("every module has a title and topics", () => {
  for (const c of courses) {
    for (const m of c.modules) {
      assert.ok(m.title, `${c.slug}: module without a title`);
      assert.ok(Array.isArray(m.topics) && m.topics.length, `${c.slug}: "${m.title}" has no topics`);
    }
  }
});

test("every icon exists in Bootstrap Icons", () => {
  for (const c of courses) assert.ok(icons.includes(`.bi-${c.icon}::before`), `${c.slug}: unknown icon "${c.icon}"`);
});

test("at least three courses are featured on the home page", () => {
  assert.ok(courses.filter((c) => c.featured).length >= 3);
});

test("fees are formatted the Indian way", () => {
  assert.equal(formatFee(45000), "₹45,000");
  assert.equal(formatFee(150000), "₹1,50,000");
});

test("every category has its own line colour", () => {
  assert.equal(lineClass("Data & AI"), "line-data-ai");
  for (const category of new Set(courses.map((c) => c.category))) {
    assert.ok(css.includes(`.${lineClass(category)} {`), `no line colour in main.css for "${category}"`);
  }
});

test("the journey planner lists each role once", () => {
  const html = roleOptions([{ careers: ["QA Engineer", "Data Analyst"] }, { careers: ["Data Analyst"] }]);
  assert.equal(html, '<option value="Data Analyst">Data Analyst</option>\n<option value="QA Engineer">QA Engineer</option>');
});
