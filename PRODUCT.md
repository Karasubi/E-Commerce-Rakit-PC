# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Vite + vanilla JavaScript + Tailwind CSS v4 (compiled locally) + Three.js. Chosen because the supplied page is a single-file static storefront and the 3D inspector needs a local ES-module bundle that works offline after build.

## Users

Designers, editors, developers, and technical studio buyers in Indonesia who assemble quiet, dark, minimal desktop workstations and want to inspect component construction before buying.

## Product Purpose

rakit.core is a curated PC component storefront. It presents nine studio-grade parts, lets visitors explore each part in an interactive 3D inspection bay, estimates assembled power draw, and simulates an order for studio follow-up.

## Positioning

A studio-curated parts catalog that treats hardware like industrial design objects: quiet acoustics, honest materials, and a teardown view of how each part is built.

## Operating Context

Visitors browse on desktop or mobile, filter/search the collection, inspect a component in 3D (assembled, exploded, x-ray), add parts to a build cart, and check estimated TDP against PSU capacity.

## Capabilities and Constraints

- Catalog of nine parts across eight categories, searchable and sortable.
- Three 3D inspection modes: assembled, exploded with part labels, and x-ray.
- Cart drawer with quantity controls, subtotal in IDR, TDP estimate, and PSU margin guidance.
- Order checkout is a session-only simulation; no payment or backend is present.
- All product names, prices, specifications, studio hours, and location come from the user-supplied draft.

## Brand Commitments

- Name: rakit.core.
- Voice: Indonesian, restrained, editorial, technical but plain-spoken.
- Visual pins from the user: dark obsidian-like theme; secondary colour shifted toward mocha; Bricolage Grotesque ExtraBold for large display text; Figtree (semibold/bold) for small UI text; PC parts viewed in a Forza-style modification/inspection bay.
- Original copy positioning: "Komponen presisi. Dirancang untuk ruang kerja yang tenang."

## Evidence on Hand

- `index.html` built in this repository; content derived from the user's supplied single-file draft.
- 3D models are procedurally generated illustrative models, not manufacturer CAD.

## Product Principles

- Let the hardware be the hero: the 3D object carries the visual argument.
- Quiet luxury over noise: dark surfaces, warm metal, restrained motion.
- Technical claims must stay traceable to the supplied copy; interactive internals are labelled illustrative.
- Every inspection state must remain usable by keyboard and touch, with reduced-motion support.

## Accessibility & Inclusion

Target WCAG 2.2 AA for text contrast, focus visibility, keyboard operation of dialogs/drawers/controls, canvas text alternatives, and reduced-motion behaviour.
