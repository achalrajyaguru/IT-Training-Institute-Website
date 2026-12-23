// A deliberately tiny template engine. The site is small enough that pulling
// in Handlebars/Nunjucks felt like overkill, and this keeps the build free of
// runtime dependencies.
//
// Supported syntax:
//   {{> name}}     include partials/name.html (partials can include others)
//   {{key}}        value from vars, HTML-escaped. Dots walk objects: {{site.name}}
//   {{{key}}}      same, but inserted raw (for HTML we generated ourselves)
//
// Unknown keys throw instead of rendering as empty, so a typo in a template
// fails the build rather than shipping a blank spot to production.

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

function lookup(vars, key, source) {
  let value = vars;
  for (const part of key.split(".")) {
    if (value == null || !(part in Object(value))) {
      throw new Error(`Unknown template variable "${key}" in ${source}`);
    }
    value = value[part];
  }
  return value;
}

export function render(template, vars = {}, partials = {}, source = "template", depth = 0) {
  if (depth > 10) throw new Error(`Partials nested too deeply in ${source}`);

  // One pass over the template, so text we've already inserted is never
  // scanned again (a course description containing "{{" stays literal).
  const TAG = /\{\{>\s*([\w-]+)\s*\}\}|\{\{\{\s*([\w.]+)\s*\}\}\}|\{\{\s*([\w.]+)\s*\}\}/g;
  return template.replace(TAG, (_, partial, raw, escaped) => {
    if (partial) {
      if (!(partial in partials)) throw new Error(`Unknown partial "${partial}" in ${source}`);
      return render(partials[partial], vars, partials, `partial "${partial}"`, depth + 1);
    }
    if (raw) return String(lookup(vars, raw, source));
    return escapeHtml(lookup(vars, escaped, source));
  });
}

// Pages start with a simple "key: value" header between --- lines.
export function parseFrontMatter(text, source = "page") {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: text };

  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const colon = line.indexOf(":");
    if (colon === -1) throw new Error(`Bad front matter line in ${source}: "${line}"`);
    meta[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return { meta, body: text.slice(match[0].length) };
}
