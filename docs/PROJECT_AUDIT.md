# Project audit – original static version

Audit of the project as it existed **before** the modernisation. The original files were backed up
first (`backup/original_project/` plus a ZIP archive; the 58 files were verified byte-for-byte with SHA-256
against the originals). The original `css/`, `html/` and `img/` folders were left untouched in the project root.

## 1. What the original project was

A front-end only prototype: three static HTML pages and twelve CSS files (three page files plus nine component files), with no JavaScript, no server
and no database.

| File | Purpose | Lines |
|---|---|---|
| `html/Page1.html` | Home page (hero, "Get a Quote", countdown-style banner, testimonial, newsletter box, footer) | 377 |
| `html/page2.html` | Course listing (filter bar and a static grid of course cards) | 371 |
| `html/pede3.html` | Single course page (details, "Enroll" box, instructor, footer) | 259 |
| `css/Page1.css`, `css/page2.css`, `css/pege3.css`, `css/compons/*.css` | Styling (3 page files + 9 component files) | 325 in the page files + components |
| `img/` | 43 images / SVG illustrations | – |

Third-party resources were loaded from public CDNs: Font Awesome (two versions loaded at once) and
Animate.css (loaded twice in `Page1.html`).

## 2. Findings

### 2.1 Functionality
| # | Finding | Impact |
|---|---|---|
| F1 | No back end: nothing is stored, nothing is dynamic. | The system could not register users, book, or manage anything. |
| F2 | No JavaScript at all. Search box, filters, "Sign up", "Enroll", newsletter form and the "countdown" are decorative. | None of the interface works. |
| F3 | Course cards, prices, instructors, statistics and the testimonial are hard-coded text. | Data cannot be changed without editing HTML. |
| F4 | No authentication, roles or permissions. | Students, instructors and administrators do not exist. |
| F5 | Filter `<select>` elements contain empty options. | Unusable filters even visually. |
| F6 | Most links are `href="#"`; the **About** link points to the course-detail page. | Broken navigation. |

### 2.2 Code quality
* Typos and invalid markup: `type="eaiml"` on an e-mail input, "Subscrible now", mixed file names
  (`pede3.html`, `pege3.css`, `Page1.html` vs `page2.html`).
* Duplicate CSS/JS includes (Font Awesome 6.4.0 **and** 6.4.2, Animate.css twice).
* Page-specific CSS copied between pages; no design tokens, no shared header/footer component.

### 2.3 Accessibility and SEO
* Positive: every page has a `<main>` element and every `<img>` has an `alt` attribute (some are empty or generic).
* No skip link; **no `:focus` styles** in any of the 12 CSS files, so keyboard users get only the browser default.
* Every page has the same generic `<title>` ("project") and no meta description.
* Responsive rules exist (`@media` in 8 of the 12 CSS files) but are sparse; layouts rely on fixed widths in places.

### 2.4 Content and privacy
* The footer and contact block contained **real-looking third-party contact details** (a street address,
  an e-mail address) and a copyright line of an unrelated author from 2021. These look like leftovers of a
  template. **They were not reused.** The new application uses clearly fictional `example.com` placeholders
  and a fictional demo address.
* Images are used from the original project (illustrations and course photos). Their origin/licence is not
  documented in the original files – see `docs/LIMITATIONS.md`; the author should confirm the licence before
  any public deployment.

### 2.5 Security
There was no server side, so there was nothing to attack, but also no protection to review: no input
validation, no CSRF, no authentication. All of these are now implemented (see `docs/SECURITY_REPORT.md`).

## 3. What was kept

* The **visual identity**: deep navy `#002147`, yellow call-to-action `#FDC800`, soft background `#F0F4F9`,
  teal accents `#00B2B2`, the "For education" logo, the hero illustration and the page structure
  (home → course list → course detail).
* The course titles and course images were used as the basis for the fictional seed data.

## 4. Migration decisions

| Original | Replacement |
|---|---|
| 3 static pages | React single-page application with 25+ routes and lazy-loaded pages |
| 12 CSS files | Tailwind CSS 4 with design tokens in `src/index.css` |
| CDN icons/animations | `lucide-react` icons (tree-shaken), no animation library; system font stack (no web fonts) |
| Hard-coded cards | Data from the Laravel REST API / MySQL |
| Fake countdown and testimonial | Real "next course starts in N days" from the database and a "How it works" section |
| Decorative forms | Validated forms (react-hook-form + zod on the client, Form Requests on the server) |
