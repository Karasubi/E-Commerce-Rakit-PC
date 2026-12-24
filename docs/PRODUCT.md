# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Vite + vanilla JavaScript + Tailwind CSS v4 (compiled locally) + Three.js + Firebase (Authentication email/password, Cloud Firestore, Hosting). No server functions: all logic is client-side, with Firestore Security Rules enforcing ownership and admin writes. Without Firebase keys the app runs on a localStorage Demo store.

## Users

Designers, editors, developers, and technical studio buyers in Indonesia who assemble quiet, dark, minimal desktop workstations, want to see the finished build in 3D before ordering, and want to track performance, power, thermals, and compatibility as they choose parts. A studio admin maintains the catalog and stock.

## Product Purpose

rakit.core is a 3D PC-builder storefront. Visitors browse a curated catalog of 52 components across eight categories, create an account, and are taken to a Builder where every choice updates an assembled 3D PC preview plus live charts for performance, frame rate, power, thermals, noise, compatibility, and budget. Builds can be saved, reloaded, and sent as a simulated order. Admins manage component stock and catalog data from a dedicated page.

## Positioning

A studio-curated parts catalog that treats hardware like industrial design objects: quiet acoustics, honest materials, a teardown view of each part, and a live assembled-PC preview instead of a spreadsheet-style configurator.

## Operating Context

Visitors meet the landing page and 3D hero, register or sign in, and are redirected to `/rakit` (Build Your Own PC). While building they move across eight category tabs, pick components with inline compatibility previews, watch the 3D build and dashboard charts update, save multiple named builds, and simulate an order. Admins sign in to `/admin` to search/filter products, adjust stock inline, add or edit components through category-specific technical forms, delete items, or seed the bundled catalog into Firestore.

## Capabilities and Constraints

- Catalog of 52 components across 8 categories (CPU, Motherboard, RAM, GPU, Storage, PSU, Cooling, Case) with structured technical specs.
- Assembled-PC 3D preview (BuildViewer, Three.js) with orbit, zoom, auto-rotate, reset, keyboard controls, and active-category highlight; illustrative procedural models, not manufacturer CAD.
- Live analysis engine: gaming/productivity/creator/ray-AI scores, FPS at 1080p/1440p/4K, peak TDP, PSU recommendation and margin, CPU/GPU temperature estimates, noise, thermal score, 10 compatibility checks, cost breakdown, stock warnings.
- Saved builds per user account; last draft remembered per user in localStorage; order checkout is a simulation only.
- Admin page: stats, search/category/stock filters, inline stock stepper, add/edit/delete product modal with validation and auto-generated IDs/specs, seed bundled catalog. Non-admin users see an access-denied card.
- Auth: email/password via Firebase Authentication, or demo accounts in Demo mode (`admin@rakit.core` / `admin12345`, `user@rakit.core` / `user12345`). Admin role is assigned manually in Firebase Console (`users/{uid}.role = "admin"`); clients cannot escalate roles.
- Hosting: Firebase Hosting config included (`firebase.json`, SPA rewrites, CSP headers); Vercel config also supports SPA rewrites and Firebase domains in CSP. Free tiers only (Firebase Spark, Vercel Hobby).

## Brand Commitments

- Name: rakit.core.
- Voice: Indonesian, restrained, editorial, technical but plain-spoken.
- Visual pins from the user: dark obsidian-like theme; champagne/mocha accent; Bricolage Grotesque ExtraBold for large display text; Figtree for UI text; Geist Mono for technical labels; PC parts viewed in a Forza-style modification/inspection bay.
- Original copy positioning: "Komponen presisi. Dirancang untuk ruang kerja yang tenang."

## Evidence on Hand

- Application source in `src/` and `index.html` in this repository; catalog data in `src/data/products.js`.
- 3D models are procedurally generated illustrative models, not official CAD.
- All performance, thermal, power, and compatibility figures are illustrative estimates, labelled as such in the UI.

## Product Principles

- Let the hardware be the hero: the assembled 3D build carries the visual argument and reacts to every choice.
- Quiet luxury over noise: dark surfaces, warm metal, restrained motion.
- Technical claims must stay traceable and clearly marked as estimates; interactive internals are labelled illustrative.
- Every flow — browsing, auth, building, saving, ordering, admin CRUD — must remain usable by keyboard and touch, with reduced-motion support and responsive layouts down to 390 px.
- Stay free to operate: static/client-only with Firebase Spark services.

## Accessibility & Inclusion

Target WCAG 2.2 AA for text contrast, focus visibility, keyboard operation of dialogs/drawers/tabs/controls, canvas text alternatives, live-region announcements for build changes, and reduced-motion behaviour.
