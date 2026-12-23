# IT Training Institute Website

A complete, ready-to-launch website for an IT training institute that teaches
individuals, runs corporate training for companies, and partners with colleges
and universities. Built with Bootstrap 5 and a tiny Node build script. No
framework, no database, and it deploys to GitHub Pages for free.

**Live site:** https://achalrajyaguru.github.io/IT-Training-Institute-Website/

![CI](https://github.com/achalrajyaguru/IT-Training-Institute-Website/actions/workflows/ci.yml/badge.svg)
![Deploy](https://github.com/achalrajyaguru/IT-Training-Institute-Website/actions/workflows/deploy.yml/badge.svg)

![Home page](docs/screenshots/home.png)

I originally built this during my bachelor's as a way to learn HTML, CSS and
Bootstrap. It was never finished: most of the menu linked to pages that didn't
exist and the content was still lorem ipsum. I came back to it and rebuilt it
as something a real training business could actually launch with. The brand
used here, "Kodeshala", is made up and can be changed in one file.

## Contents

- [What's on the site](#whats-on-the-site)
- [Quick start](#quick-start)
- [Making it your own](#making-it-your-own)
- [The original version](#the-original-version)
- [How it's built](#how-its-built)
- [Design decisions](#design-decisions)
- [Before and after](#before-and-after)
- [Testing and CI](#testing-and-ci)
- [Project layout](#project-layout)
- [Ideas for later](#ideas-for-later)

## What's on the site

| Page | What it's for |
|---|---|
| **Home** | Hero, the three audiences (students, companies, universities), featured courses, how enrolment works, testimonials |
| **Courses** | All 12 courses with live search and category filters |
| **Course pages** (x12) | Outcomes, full syllabus, prerequisites, roles it leads to, fee, duration, format, and enquiry buttons |
| **For Companies** | Corporate training offer: fresher induction, upskilling, reskilling, workshops, how an engagement runs, FAQ |
| **For Universities** | Campus programs: placement bootcamps, certificate courses, faculty development |
| **Placements** | Placement stats, what support includes, recent placements table |
| **About** | Story, teaching approach, team |
| **Contact** | Enquiry form that adapts to who's asking (individual, demo booking, company, university), plus address and quick answers |
| **404** | Friendly not-found page that works at any URL |

Other details:

- Follows the visitor's light or dark mode setting
- Works on phones, tablets and desktops
- Every "Enquire" button pre-fills the contact form with the right course
- Sitemap, robots.txt, canonical URLs and Open Graph tags for search and sharing
- Accessible: skip link, labelled form fields, keyboard-friendly menus, visible focus

![Course catalog](docs/screenshots/courses.png)

## Quick start

Needs Node.js 18 or newer.

```bash
git clone https://github.com/achalrajyaguru/IT-Training-Institute-Website.git
cd IT-Training-Institute-Website
npm install
npm start          # builds into dist/ and serves it at http://localhost:8080
```

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Build the site into `dist/` |
| `npm run serve` | Serve `dist/` locally |
| `npm run check` | Check for broken links, missing titles and leftover placeholder text |
| `npm run lint:html` | Validate the generated HTML |
| `npm test` | Run unit and site tests |
| `npm run ci` | All of the above, the same as CI runs |

Every push to `main` is deployed to GitHub Pages automatically.

## Making it your own

Everything business-specific lives in two files:

- **`site.config.json`**: brand name, legal name, tagline, phone, WhatsApp
  number, email, address, opening hours, social links and the site URL.
- **`src/data/courses.json`**: the course list. Add, remove or edit a course
  here and the catalog, the course page, the contact form dropdown and the
  sitemap all update on the next build.

To receive real form submissions, set `formEndpoint` in `site.config.json` to a
form service URL (Formspree, Getform, Basin, or your own API). The form posts
its fields there. Without an endpoint it still validates and shows the
thank-you message, which is useful for demos.

Brand colours are CSS variables at the top of `src/assets/css/main.css`.

> **Before launching for real:** the stats, testimonials, team members and
> placement records are sample content written to show what each section is
> for. Replace them with your own.

## The original version

The first version was a folder of six hand-written HTML pages. Problems I found
when I came back to it:

1. **Most of the navigation was broken.** 12 of the 18 pages linked from the
   menu didn't exist: courses, placements, contact, and nine course pages.
2. **Placeholder content everywhere.** Lorem ipsum testimonials, "XYZ Pvt.
   Ltd.", "Your Tagline Here", and contact details that were just empty labels.
3. **An image that only worked on my laptop.** The code asked for
   `400x200.gif` but the file was `400X200.gif`. Windows and macOS don't care
   about case, Linux web servers do.
4. **A script that crashed on load.** `parallax.js` (a jQuery plugin) was
   loaded in the `<head>`, before jQuery itself.
5. **Copy-pasted everything.** Each page had its own copy of the navbar and
   footer, so they'd drifted apart.
6. **Outdated dependencies.** Bootstrap 4.0 and jQuery 3.2 from 2018, plus a
   178 KB copy of Bootstrap's CSS committed into the repo.
7. **12 MB of images**, including a PowerPoint file, and logos and photos
   pulled from the web with no clear licence.
8. **Inline styles and deprecated HTML** like `align="justify"`.

## How it's built

The site is static HTML, but the pages are generated from templates and data
rather than written by hand. That's what fixed the copy-paste problem and made
the 12 course pages possible without 12 hand-maintained files.

```mermaid
flowchart LR
    subgraph Source
        config[site.config.json<br/>brand and contact details]
        courses[src/data/courses.json<br/>12 courses]
        pages[src/pages/*.html<br/>page content]
        partials[src/partials/*.html<br/>header, footer, CTA]
        layout[src/layouts/base.html]
        assets[src/assets<br/>CSS, JS, logo]
    end

    build[[scripts/build.mjs]]

    subgraph dist/
        html[20 HTML pages]
        coursepages[courses/*.html]
        seo[sitemap.xml, robots.txt]
        vendor[assets/vendor<br/>Bootstrap + icons]
    end

    config --> build
    courses --> build
    pages --> build
    partials --> build
    layout --> build
    assets --> build
    nm[(node_modules<br/>bootstrap,<br/>bootstrap-icons)] --> build
    build --> html
    build --> coursepages
    build --> seo
    build --> vendor
```

### Rendering a page

Templates use a small syntax: `{{> header}}` includes a partial, `{{site.phone}}`
inserts an escaped value, and `{{{courseCards}}}` inserts HTML generated by the
build. The renderer is about 60 lines (`scripts/lib/render.mjs`).

```mermaid
sequenceDiagram
    participant Build as build.mjs
    participant Page as src/pages/about.html
    participant Render as render()
    participant Layout as layouts/base.html
    participant Out as dist/about.html

    Build->>Page: read file
    Build->>Build: split front matter (title, description, nav)
    Build->>Render: page body + vars (site config, courses, root path)
    Render-->>Build: page HTML (partials included, values escaped)
    Build->>Render: base layout + page HTML as {{{content}}}
    Render-->>Build: full document with head, header, footer
    Build->>Build: mark current nav link with aria-current
    Build->>Out: write file
```

### From course data to pages

One entry in `courses.json` ends up in five places:

```mermaid
flowchart TD
    entry["courses.json entry<br/>{ slug: 'data-analytics', title, fee, modules, ... }"]
    entry --> card[Card on the Courses page<br/>with search keywords]
    entry --> featured[Card on the Home page<br/>if featured: true]
    entry --> page[courses/data-analytics.html<br/>syllabus accordion, fee box]
    entry --> option[Option in the contact form dropdown]
    entry --> sitemap[URL in sitemap.xml]
```

### The contact form

There's no backend, so the form is handled in the browser:

```mermaid
flowchart TD
    open[Visitor opens contact.html?course=python-programming&type=demo] --> prefill[Pre-select course and enquiry type from the URL]
    prefill --> type{Enquiry type?}
    type -- company or university --> org[Show and require 'Company or institution']
    type -- individual or demo --> course[Show course picker]
    org --> submit
    course --> submit
    submit[Submit] --> valid{All fields valid?}
    valid -- no --> errors[Show messages next to fields,<br/>focus the first problem]
    valid -- yes --> endpoint{formEndpoint set?}
    endpoint -- yes --> post[POST to the form service]
    post --> ok{Response OK?}
    ok -- yes --> thanks[Show thank-you message, reset form]
    ok -- no --> fail[Show error with phone number]
    endpoint -- no --> thanks
```

## Design decisions

**A build step, but a tiny one.** I didn't want a framework for a brochure
site, but I also didn't want to copy the navbar into 20 files again. A
150-line Node script with no runtime dependencies sits in the middle: anyone
can read it, and the output is plain HTML that works anywhere.

**Unknown template variables fail the build.** If a template says
`{{site.phon}}`, the build stops with an error instead of quietly rendering an
empty space on the live site.

**Relative links everywhere, except the 404 page.** The site works from any
folder, including a GitHub Pages project URL or straight from `file://`. The
404 page is the exception because GitHub Pages serves it at whatever URL was
requested, so its links have to be absolute.

**Bootstrap from npm, not a CDN.** Versions are pinned in `package-lock.json`,
the build copies only the files it needs, and the site doesn't depend on a
third-party CDN being up.

**Icons instead of images.** Course icons are Bootstrap Icons and the logo is a
small SVG, so the whole site is a fraction of the old 12 MB and there are no
licensing questions about images taken from the web.

**Checks that know what went wrong last time.** The link checker compares file
names case-sensitively (the old `400X200.gif` bug) and fails on lorem ipsum or
"XYZ" so placeholder text can't sneak back in.

## Before and after

| | Original | Now |
|---|---|---|
| Pages | 6 (12 more linked but missing) | 20, all linked pages exist |
| Content | Lorem ipsum, "XYZ Pvt. Ltd." | Complete copy for every page |
| Courses | 3 half-finished pages | 12 full course pages from one data file |
| Audiences | One generic "Services" menu | Separate pages for students, companies and universities |
| Contact | Empty labels, no form | Validated enquiry form, pre-filled from course pages |
| Shared header/footer | Copy-pasted into each page | One partial each |
| Bootstrap | 4.0 (2018) + jQuery | 5.3, no jQuery |
| Dark mode | No | Follows system setting |
| Mobile | Partly | Fully responsive |
| SEO | Titles only | Descriptions, canonical URLs, Open Graph, sitemap |
| Repo size | ~12 MB of images | A few hundred KB |
| Broken links | 12+ | 0, enforced in CI |
| Tests | None | 25 tests plus link and HTML checks |
| Hosting | None | GitHub Pages, deployed on every push |

## Testing and CI

Every pull request runs:

1. **Build** the site from scratch
2. **`npm run check`**: every local link and image resolves (case-sensitive),
   each page has a title, a description and exactly one `<h1>`, every image has
   alt text, no placeholder text
3. **`npm run lint:html`**: [html-validate](https://html-validate.org/) with its
   recommended rules
4. **`npm test`**: Node's built-in test runner
   - `render.test.mjs`: escaping, partials, nested keys, unknown variables
     throwing, data never being re-parsed as template code
   - `courses.test.mjs`: every course has the required fields, unique URL-safe
     slugs, valid icons and sensible fees
   - `site.test.mjs`: builds into a temp folder and checks pages, nav
     highlighting, relative paths, the 404 page and the sitemap

Merging to `main` triggers the deploy workflow, which builds, checks and
publishes to GitHub Pages.

## Project layout

```text
site.config.json          brand, contact details, form endpoint
src/
  pages/                  one file per page (course.html is the course template)
  partials/               head, header, footer, call-to-action
  layouts/base.html       page shell
  data/courses.json       course catalog
  assets/css/main.css     styles on top of Bootstrap
  assets/js/main.js       course search/filter, contact form
  assets/img/             logo and favicon (SVG)
scripts/
  build.mjs               builds dist/
  check.mjs               link and content checks
  serve.mjs               local preview server
  lib/render.mjs          template renderer
  lib/components.mjs      HTML generated from data (cards, syllabus, ...)
tests/                    node:test suites
.github/workflows/        CI and GitHub Pages deploy
```

## Ideas for later

- Blog and resources section for SEO, written in Markdown
- Batch calendar with upcoming start dates pulled from a spreadsheet
- Online payments for course fees (Razorpay)
- Student login with recordings and assignments
- Hindi and Gujarati versions of the main pages
