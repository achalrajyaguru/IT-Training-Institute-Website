// Sanity checks on the built site. The old version of this site shipped with
// a dozen links to pages that didn't exist and an image that only loaded on
// case-insensitive file systems, so this is here to make sure that can't
// happen again.
//
// For every HTML file in dist/ it checks:
//   - every local href/src points to a real file (case-sensitive)
//   - there's a <title>, a meta description and exactly one <h1>
//   - every <img> has an alt attribute
//   - no leftover placeholder text (lorem ipsum, XYZ, unrendered {{tags}})

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

// fs.existsSync is case-insensitive on macOS and Windows, but GitHub Pages
// isn't. Compare against the real directory listing instead.
async function existsExact(file, cache) {
  const dir = path.dirname(file);
  if (!cache.has(dir)) {
    try {
      cache.set(dir, new Set(await readdir(dir)));
    } catch {
      cache.set(dir, new Set());
    }
  }
  return cache.get(dir).has(path.basename(file));
}

const PLACEHOLDERS = [/lorem ipsum/i, /\bXYZ\b/, /your tagline here/i, /\{\{/];

export async function checkSite(distDir = path.join(ROOT, "dist")) {
  const problems = [];
  const cache = new Map();
  const files = await walk(distDir);
  const htmlFiles = files.filter((f) => f.endsWith(".html"));

  for (const file of htmlFiles) {
    const rel = path.relative(distDir, file);
    const html = await readFile(file, "utf8");
    const report = (msg) => problems.push(`${rel}: ${msg}`);

    if (!/<title>[^<]+<\/title>/.test(html)) report("missing <title>");
    if (!/<meta name="description" content="[^"]+"/.test(html)) report("missing meta description");
    const h1s = (html.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) report(`expected exactly one <h1>, found ${h1s}`);

    for (const img of html.match(/<img\b[^>]*>/g) || []) {
      if (!/\balt="/.test(img)) report(`image without alt text: ${img}`);
    }
    for (const pattern of PLACEHOLDERS) {
      if (pattern.test(html)) report(`placeholder text found (${pattern})`);
    }

    for (const [, attr, url] of html.matchAll(/\b(href|src)="([^"]*)"/g)) {
      if (!url || /^(https?:|mailto:|tel:|data:|#)/.test(url)) continue;
      const target = path.resolve(path.dirname(file), url.split(/[?#]/)[0]);
      if (!target.startsWith(distDir)) report(`${attr} escapes the site: ${url}`);
      else if (!(await existsExact(target, cache))) report(`broken ${attr}: ${url}`);
    }
  }
  return { problems, pageCount: htmlFiles.length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { problems, pageCount } = await checkSite();
  if (problems.length) {
    console.error(problems.join("\n"));
    console.error(`\n${problems.length} problem(s) in ${pageCount} pages`);
    process.exit(1);
  }
  console.log(`Checked ${pageCount} pages: no broken links, missing titles or placeholder text.`);
}
