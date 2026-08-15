# Sunrise International School — Trilingual School Website

A complete, production-ready school website built with **Node.js + Express**, supporting **English, Uzbek, and Korean** out of the box, with a full **admin panel** so non-technical staff can manage every piece of content — news, staff, photos, and site info — without ever touching code.

This project was built end-to-end (public site, admin CMS, custom illustrations, translations, responsive design) as a working example of what a modern small-institution website should look like. It's ready to run immediately and easy to re-brand for any school.

---

## 📸 Screenshots

> The screenshots below show **a few pages as examples only** — they are **not the full website**. The live site includes 8 complete pages (Home, About, Academics, Admissions, News & Events, Gallery, Staff, Contact), a full admin dashboard, and all of it working in three languages. Run the project locally (see [Quick Start](#-quick-start)) to explore everything.

**Home page** — hero section with animated language badges, live stats counters, and program highlights
![Home page](screenshots/home.png)

**About page** — school story, mission & vision, core values, and facilities
![About page](screenshots/about.png)

**Academics page** — grade levels and core subjects
![Academics page](screenshots/academics.png)

**Gallery page** — photo grid with click-to-enlarge lightbox
![Gallery page](screenshots/gallery.png)

---

## ✨ What's included

- **8 public pages**: Home, About, Academics, Admissions, News & Events (list + article detail), Gallery, Staff, and Contact
- **3 full languages**: English, Uzbek (O'zbekcha), and Korean (한국어) — switchable instantly from the navigation bar, remembered via cookie, with automatic fallback to English for any missing translation
- **A complete admin panel** (`/admin`) — password-protected, for managing:
  - News & Events (create/edit/delete articles, each with its own cover image)
  - Staff directory (create/edit/delete team members)
  - Gallery (upload/replace/delete photos with multilingual captions)
  - Contact form submissions (view/delete)
  - Site settings (school name, address, phone, email, social links) — changes apply site-wide instantly, no restart required
- **A working contact form** with server-side validation, saved to a local JSON file (no database needed) and viewable from the admin panel
- **Custom hand-built illustrations** (SVG) for the Gallery and News sections, plus a branded social-share preview image, a favicon, and an Apple touch icon
- **Modern, polished UI**: animated hero section, scroll-reveal animations, animated counters, hover/press micro-interactions, a click-to-enlarge gallery lightbox, and a fully responsive layout (desktop/tablet/mobile) with a working mobile menu
- **Production-quality basics**: gzip compression, cache headers, Open Graph/Twitter meta tags for link previews, a keyboard-accessible skip-to-content link, and no external CDN dependencies (everything is self-contained and works offline)

---

## 🚀 Quick start

```bash
npm install
cp .env.example .env   # then edit .env with your real school info
npm start
```

Visit **http://localhost:3000** for the public site.

For development with auto-restart on file changes:

```bash
npm run dev
```

---

## 🔐 Admin panel

Visit **http://localhost:3000/admin** to log in and manage content.

Your login credentials live in `.env` (`ADMIN_USERNAME` / `ADMIN_PASSWORD`) — a random password is generated the first time this project is set up. **Look it up in `.env` before your first login, then change it to something memorable** (edit `.env` and restart the server).

From the admin panel you can:

| Section | What you can do |
|---|---|
| **News & Events** | Add, edit, delete articles. English is required; Uzbek/Korean are optional (the site falls back to English for any blank field). Each article can have its own cover image. |
| **Staff** | Add, edit, delete staff directory entries with name, position, and department in all three languages. |
| **Gallery** | Upload real photos (JPG/PNG/WEBP/GIF, up to 5MB) with captions in all three languages. Until a photo is uploaded, a designed placeholder illustration is shown. |
| **Contact Messages** | View and delete messages submitted through the public contact form. |
| **Site Settings** | Update school name, address, phone, email, and social links — applies immediately across the whole site. |

All changes save directly to plain JSON files in `data/` — **no database to install or configure.**

**About the current Gallery and News images:** since no real school photos were available, the 8 Gallery images and 3 News article images are hand-drawn placeholder illustrations (`public/images/gallery/*.svg` and `public/images/news/*.svg`) in the site's brand colors. They are fully temporary — replace or delete them anytime from the admin panel (Gallery / News & Events → Edit → upload a new photo, or Delete). Uploading a new photo automatically replaces the illustration and removes the old file.

**Security note:** the admin panel uses a single shared username/password stored in `.env`. This is fine for a small site run by a trusted webmaster, but if you deploy publicly, use a strong password, serve the site over HTTPS, and keep `.env` out of version control (it's already in `.gitignore`).

---

## 🗂️ Project structure

```
config/site.js            School info (name, address, phone, email, social) — .env defaults, admin-editable
config/i18n.js             Language setup (locales, cookie name, etc.)
locales/en.json             English text for every public page
locales/uz.json              Uzbek text for every public page
locales/ko.json               Korean text for every public page
data/news.json                 News & events content
data/staff.json                 Staff directory
data/gallery.json                Gallery photos/captions
data/messages.json                Contact form submissions
data/settings.json                 Created automatically once you save Site Settings in the admin panel
middleware/auth.js                  Blocks /admin/* routes unless logged in
utils/store.js                       Shared JSON read/write/ID/slug helpers
routes/index.js                       Public page routes
routes/admin.js                        Admin panel routes (auth, CRUD, uploads)
views/                                  Public EJS templates + layout.ejs + partials/
views/admin/                             Admin panel EJS templates + admin/layout.ejs
public/css/style.css                      Public site styling
public/css/admin.css                       Admin panel styling
public/js/main.js                           Nav, language switcher, animations, lightbox
public/js/admin.js                           Delete-confirmation dialogs
public/images/gallery/                       Gallery photos (placeholder illustrations + uploads)
public/images/news/                           News cover images (placeholder illustrations + uploads)
screenshots/                                   Sample screenshots used in this README
server.js                                       App entry point
```

**Tech stack:** Node.js, Express, EJS (server-rendered templates), vanilla CSS and JavaScript (no frontend framework, no build step), `express-session` for admin auth, `multer` for image uploads, `i18n` for translations, `compression` for gzip. Everything runs from a single `npm start` — no database, no bundler, no external services required.

---

## 🎨 Customizing

- **School name, address, phone, email, social links** — easiest way: log into `/admin/settings` and edit them there (no restart needed). Alternatively, edit `.env` before first run.
- **Text on any page** — edit the matching key in `locales/en.json`, `locales/uz.json`, and `locales/ko.json`. Keep the same key names across all three files.
- **News, staff, and gallery content** — use the admin panel (recommended), or edit `data/news.json` / `data/staff.json` / `data/gallery.json` directly.
- **Colors / fonts** — edit the `:root` CSS variables at the top of `public/css/style.css` (public site) or `public/css/admin.css` (admin panel).

## 📬 Contact form submissions

Submissions are saved to `data/messages.json` and viewable/deletable from `/admin/messages` — no database needed. To also receive them by email, add `nodemailer` and send a message inside the `POST /contact` handler in `routes/index.js`.

## ☁️ Deploying

This is a standard Node.js/Express app — it runs on any host that supports Node (a VPS with PM2/nginx, Render, Railway, Fly.io, etc.). Set the environment variables from `.env.example` in your hosting provider's dashboard instead of committing a `.env` file, and make sure `data/` and `public/images/` are on persistent (not ephemeral) storage so content and uploads survive redeploys.

---

## 💼 Need a website, app, or AI solution built like this?

This project is a sample of the kind of work I deliver: a **complete, polished, production-ready product** — not just a rough draft — built **quickly** without cutting corners on design or code quality.

I take on freelance projects in:

- 🌐 **Web development** — business sites, admin dashboards, e-commerce, web apps (like this one)
- 📱 **Mobile app development** — iOS/Android apps
- 🤖 **AI project development** — automation, chatbots, and AI-powered tools and integrations

**Turnaround is fast** — projects like this one are built and delivered in a very short period, so you don't wait long to launch.

**Get in touch:**
- 📧 Email: **aavuzb@gmail.com**
- 📱 Phone: **+82 10-7259-1421**

Whether you need a new website, a mobile app, or an AI-powered tool, feel free to reach out with your idea — happy to discuss scope, timeline, and pricing.
