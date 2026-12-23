import assert from "node:assert/strict";
import { test } from "node:test";

import { escapeHtml, parseFrontMatter, render } from "../scripts/lib/render.mjs";

test("escapes HTML in {{ }} but not in {{{ }}}", () => {
  const vars = { name: '<b>"Tom & Jerry"</b>' };
  assert.equal(render("{{name}}", vars), "&lt;b&gt;&quot;Tom &amp; Jerry&quot;&lt;/b&gt;");
  assert.equal(render("{{{name}}}", vars), vars.name);
});

test("looks up nested keys with dots", () => {
  assert.equal(render("{{ site.name }} / {{site.contact.email}}", { site: { name: "Acme", contact: { email: "a@b.co" } } }), "Acme / a@b.co");
});

test("includes partials, which can use the same variables and nest", () => {
  const partials = { outer: "[{{> inner}}]", inner: "{{x}}" };
  assert.equal(render("a {{> outer}} b", { x: 1 }, partials), "a [1] b");
});

test("throws on unknown variables and partials instead of rendering blanks", () => {
  assert.throws(() => render("{{missing}}", {}), /Unknown template variable "missing"/);
  assert.throws(() => render("{{site.nope}}", { site: {} }), /site\.nope/);
  assert.throws(() => render("{{> nope}}", {}), /Unknown partial "nope"/);
});

test("does not re-process template tags that come from data", () => {
  assert.equal(render("{{{a}}} {{b}}", { a: "{{b}}", b: "x" }), "{{b}} x");
});

test("guards against partials that include themselves", () => {
  assert.throws(() => render("{{> loop}}", {}, { loop: "{{> loop}}" }), /nested too deeply/);
});

test("falsy values like 0 and empty string still render", () => {
  assert.equal(render("{{n}}|{{s}}", { n: 0, s: "" }), "0|");
});

test("parses front matter and returns the remaining body", () => {
  const { meta, body } = parseFrontMatter("---\ntitle: Hello: World\nnav: home\n---\n<p>Hi</p>\n");
  assert.deepEqual(meta, { title: "Hello: World", nav: "home" });
  assert.equal(body, "<p>Hi</p>\n");
});

test("pages without front matter are returned unchanged", () => {
  assert.deepEqual(parseFrontMatter("<p>Hi</p>"), { meta: {}, body: "<p>Hi</p>" });
});

test("rejects malformed front matter lines", () => {
  assert.throws(() => parseFrontMatter("---\njust some text\n---\n"), /Bad front matter/);
});

test("escapeHtml handles quotes for attribute values", () => {
  assert.equal(escapeHtml(`it's "fine"`), "it&#39;s &quot;fine&quot;");
});
