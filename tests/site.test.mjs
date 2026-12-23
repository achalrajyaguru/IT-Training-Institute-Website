// End-to-end: build the whole site into a temp folder and check the output.

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

import { build } from "../scripts/build.mjs";
import { checkSite } from "../scripts/check.mjs";

let out;
let result;

before(async () => {
  out = await mkdtemp(path.join(tmpdir(), "site-test-"));
  result = await build({ outDir: out });
});

after(() => rm(out, { recursive: true, force: true }));

const read = (p) => readFile(path.join(out, p), "utf8");

test("builds every page plus one page per course", async () => {
  const courses = JSON.parse(await readFile(new URL("../src/data/courses.json", import.meta.url), "utf8"));
  for (const page of ["index.html", "courses.html", "corporate.html", "universities.html", "placements.html", "about.html", "contact.html", "404.html"]) {
    assert.ok(result.pages.includes(page), `missing ${page}`);
  }
  for (const c of courses) assert.ok(result.pages.includes(`courses/${c.slug}.html`), `missing page for ${c.slug}`);
  assert.ok(!result.pages.includes("course.html"), "the course template should not be published on its own");
});

test("the built site passes the link and content checks", async () => {
  const { problems } = await checkSite(out);
  assert.deepEqual(problems, []);
});

test("current page is marked in the navigation", async () => {
  assert.match(await read("courses.html"), /data-nav="courses" aria-current="page"/);
  assert.match(await read("courses/python-programming.html"), /data-nav="courses" aria-current="page"/);
  assert.doesNotMatch(await read("about.html"), /data-nav="courses" aria-current/);
});

test("course pages link back up a folder", async () => {
  const html = await read("courses/python-programming.html");
  assert.match(html, /href="\.\.\/assets\/css\/main\.css"/);
  assert.match(html, /href="\.\.\/contact\.html\?course=python-programming"/);
});

test("404 page uses absolute links so it works at any URL", async () => {
  const html = await read("404.html");
  assert.match(html, /href="https:\/\/[^"]+\/assets\/css\/main\.css"/);
});

test("sitemap lists pages but not the 404", async () => {
  const sitemap = await read("sitemap.xml");
  assert.match(sitemap, /<loc>https:\/\/[^<]+\/courses\/python-programming\.html<\/loc>/);
  assert.doesNotMatch(sitemap, /404/);
});

test("contact form offers every course", async () => {
  const html = await read("contact.html");
  assert.match(html, /<option value="data-analytics">/);
  assert.match(html, /<option value="software-testing">/);
});

test("home page planner and network point at real courses", async () => {
  const html = await read("index.html");
  assert.match(html, /<form class="card planner" action="courses.html" method="get">/);
  assert.match(html, /<option value="Data Analyst">/);
  assert.match(html, /<a class="route" href="courses\/python-programming.html">/);
});
