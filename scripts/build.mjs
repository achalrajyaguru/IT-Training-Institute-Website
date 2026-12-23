// Builds the static site into dist/.
//
//   src/pages/*.html        one output page each (front matter + body)
//   src/layouts/*.html      page shells; pages pick one with "layout:"
//   src/partials/*.html     shared chunks like the header and footer
//   src/data/courses.json   drives the catalog and one page per course
//   site.config.json        brand name, contact details, form endpoint
//
// Run with `npm run build`. Everything is plain Node, no bundler.

import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import * as c from "./lib/components.mjs";
import { parseFrontMatter, render } from "./lib/render.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function readDir(dir, ext) {
  const out = {};
  for (const file of await readdir(dir)) {
    if (file.endsWith(ext)) out[path.basename(file, ext)] = await readFile(path.join(dir, file), "utf8");
  }
  return out;
}

// Marks the current page in the nav. Header links carry data-nav="<key>".
function markActiveNav(html, nav) {
  if (!nav) return html;
  return html.replace(`data-nav="${nav}"`, `data-nav="${nav}" aria-current="page"`);
}

export async function build({ outDir = path.join(ROOT, "dist"), srcDir = path.join(ROOT, "src") } = {}) {
  const site = JSON.parse(await readFile(path.join(ROOT, "site.config.json"), "utf8"));
  const courses = JSON.parse(await readFile(path.join(srcDir, "data/courses.json"), "utf8"));
  const partials = await readDir(path.join(srcDir, "partials"), ".html");
  const layouts = await readDir(path.join(srcDir, "layouts"), ".html");
  const pages = await readDir(path.join(srcDir, "pages"), ".html");

  await rm(outDir, { recursive: true, force: true });
  await mkdir(path.join(outDir, "courses"), { recursive: true });

  const year = new Date().getFullYear();
  const shared = {
    site,
    year,
    socialLinks: c.socialLinks(site.social || {}),
    courseCount: courses.length,
    allCourseCards: null, // filled per page, depends on root
    categoryFilters: c.categoryFilters(courses),
    courseOptions: c.courseOptions(courses),
    roleOptions: c.roleOptions(courses),
  };

  const written = [];
  async function emit(relPath, layoutName, meta, body, extra = {}) {
    // Pages link to each other relatively so the site works from any folder.
    // The 404 page is the exception: GitHub Pages serves it at whatever URL
    // was requested (maybe /courses/typo/), so it needs absolute links.
    const root = meta.absoluteLinks === "true" ? site.url + "/" : relPath.includes("/") ? "../" : "";
    const vars = {
      ...shared,
      root,
      allCourseCards: courses.map((course) => c.courseCard(course, root)).join("\n"),
      networkMap: c.networkMap(courses.filter((course) => course.featured), root),
      page: { ...meta, path: relPath, canonical: new URL(relPath, site.url + "/").href },
      ...extra,
    };
    const layout = layouts[layoutName];
    if (!layout) throw new Error(`Unknown layout "${layoutName}" for ${relPath}`);
    const content = render(body, vars, partials, relPath);
    const html = render(layout, { ...vars, content }, partials, `layout "${layoutName}"`);
    await writeFile(path.join(outDir, relPath), markActiveNav(html, meta.nav));
    written.push(relPath);
  }

  // Regular pages
  for (const [name, text] of Object.entries(pages)) {
    if (name === "course") continue; // template, rendered once per course below
    const { meta, body } = parseFrontMatter(text, `${name}.html`);
    await emit(`${name}.html`, meta.layout || "base", meta, body);
  }

  // One page per course
  const courseTemplate = parseFrontMatter(pages.course, "course.html");
  for (const course of courses) {
    const meta = {
      ...courseTemplate.meta,
      title: `${course.title} Course`,
      description: course.summary,
    };
    await emit(`courses/${course.slug}.html`, "base", meta, courseTemplate.body, {
      course: {
        ...course,
        feeFormatted: c.formatFee(course.fee),
        lineClass: c.lineClass(course.category),
        outcomesList: c.list(course.outcomes, "check-list"),
        prerequisitesList: c.list(course.prerequisites, "mb-0"),
        careersList: c.list(course.careers, "list-unstyled mb-0 d-flex flex-wrap gap-2 tag-list"),
        syllabus: c.syllabus(course),
        moduleCount: course.modules.length,
      },
    });
  }

  // Static assets and vendor files from node_modules
  await cp(path.join(srcDir, "assets"), path.join(outDir, "assets"), { recursive: true });
  const vendor = path.join(outDir, "assets/vendor");
  await mkdir(vendor, { recursive: true });
  const nm = path.join(ROOT, "node_modules");
  await cp(path.join(nm, "bootstrap/dist/css/bootstrap.min.css"), path.join(vendor, "bootstrap.min.css"));
  await cp(path.join(nm, "bootstrap/dist/js/bootstrap.bundle.min.js"), path.join(vendor, "bootstrap.bundle.min.js"));
  await cp(path.join(nm, "bootstrap-icons/font/bootstrap-icons.min.css"), path.join(vendor, "bootstrap-icons.min.css"));
  await cp(path.join(nm, "bootstrap-icons/font/fonts"), path.join(vendor, "fonts"), { recursive: true });

  // SEO files. The 404 page stays out of the sitemap.
  const urls = written.filter((p) => p !== "404.html");
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((p) => `  <url><loc>${new URL(p === "index.html" ? "" : p, site.url + "/").href}</loc></url>`).join("\n")}
</urlset>
`;
  await writeFile(path.join(outDir, "sitemap.xml"), sitemap);
  await writeFile(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
  await writeFile(path.join(outDir, ".nojekyll"), ""); // stop GitHub Pages running Jekyll

  return { outDir, pages: written };
}

// Run directly: `node scripts/build.mjs`
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const started = Date.now();
  build()
    .then(({ pages }) => console.log(`Built ${pages.length} pages into dist/ in ${Date.now() - started} ms`))
    .catch((err) => {
      console.error(`Build failed: ${err.message}`);
      process.exit(1);
    });
}
