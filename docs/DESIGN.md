---
name: rakit.core
description: Obsidian dark-luxury PC components storefront with a Forza-style 3D inspection bay.
colors:
  champagne: "#cdae86"
  champagne-hi: "#dfc39d"
  accent-ink: "#17110b"
  mocha: "#b3a08e"
  mocha-deep: "#9b8a7a"
  mocha-faint: "#8d7c6d"
  obsidian: "#0b0b0d"
  surface: "#131316"
  surface-bay: "#17161a"
  elevated: "#1b1a1d"
  ivory: "#f0ece4"
  ok-sage: "#a1b8a2"
  ok-message: "#d5e2d5"
  warn-copper: "#e6a871"
  line-strong: "rgba(214, 192, 166, 0.22)"
  wash-hover: "rgba(255, 248, 238, 0.06)"
  wash-active: "rgba(255, 248, 238, 0.08)"
  mocha-bloom: "rgba(111, 86, 66, 0.22)"
  bay-glow: "rgba(128, 99, 76, 0.3)"
  bay-glow-deep: "rgba(64, 52, 44, 0.32)"
  drawer-glow: "rgba(110, 85, 64, 0.22)"
  track: "#2a2521"
  decal-ivory: "#efe2cf"
  decal-mocha: "#c2ab93"
  pick-glow: "#e6c090"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 5.1vw, 4.9rem)"
    fontWeight: 800
    lineHeight: 0.99
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3.6vw, 3.1rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.032em"
  title:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.25rem, 1.6vw, 1.45rem)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.022em"
  body:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.55
  ui:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14.5px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.005em"
  mono:
    fontFamily: "Geist Mono Variable, Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "10.5px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.15em"
  brand:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  title-sm:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 800
  lede:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(15px, 1.25vw, 17px)"
    fontWeight: 500
    lineHeight: 1.65
  body-sm:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.6
  ui-sm:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 600
  caption:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  label:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 700
  note:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.5
  label-sm:
    fontFamily: "Figtree Variable, Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
rounded:
  pill: "999px"
  panel: "26px"
  bay: "28px"
  card: "22px"
  plate: "18px"
  media: "16px"
  control-sm: "14px"
  thumb: "13px"
  focus: "8px"
spacing:
  gutter-2: "8px"
  gutter-3: "12px"
  gutter-4: "16px"
  gutter-5: "20px"
  gutter-6: "24px"
  section: "clamp(60px, 8vw, 104px)"
  shell-x: "clamp(18px, 4vw, 48px)"
components:
  button-primary:
    backgroundColor: "{colors.champagne}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "50px"
  button-primary-hover:
    backgroundColor: "{colors.champagne-hi}"
  button-ghost:
    backgroundColor: "rgba(255, 248, 238, 0.02)"
    textColor: "{colors.ivory}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "50px"
  pill-category:
    backgroundColor: "{colors.champagne}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "38px"
  input-search:
    backgroundColor: "rgba(255, 250, 242, 0.025)"
    textColor: "{colors.ivory}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "42px"
  card-product:
    backgroundColor: "#151418"
    textColor: "{colors.ivory}"
    rounded: "{rounded.card}"
    padding: "12px 12px 14px"
  bay:
    backgroundColor: "{colors.surface-bay}"
    textColor: "{colors.ivory}"
    rounded: "{rounded.bay}"
  button-card-solid:
    backgroundColor: "rgba(205, 174, 134, 0.14)"
    textColor: "{colors.champagne-hi}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "42px"
  cart-pill:
    backgroundColor: "{colors.champagne}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
    padding: "0 7px 0 17px"
    height: "42px"
---

# Design System: rakit.core

## Overview

**Creative North Star: "The Obsidian Modification Bay"**

rakit.core stages PC components the way a tuning garage stages a car in a modification menu: one spotlighted turntable in a dark, quiet room; the part turns; a switch strips it into labelled layers or turns its shell to glass; the specification plate sits underneath like a chassis plaque. The page chrome is deliberately thin so the part and its bay carry the drama.

The world is built from three materials only — obsidian ground, warm mocha metal, champagne light — plus hairline lines borrowed from technical drawings. Bricolage Grotesque ExtraBold at poster scale gives the page its voice; Figtree carries every control and sentence in bold, compact UI type; Geist Mono marks serial numbers, tags, and measured values. There is no second accent hue, no glassmorphism card stack, no illustration style other than the procedural 3D objects themselves.

Rejected directions: a flat catalogue of SVG product tiles with a cosmetic hover lift; a multi-theme switcher (the original three themes collapsed into this single obsidian world); neon "gamer" gradients; icon-tile feature grids; emoji as iconography.

**Key Characteristics:**
- Obsidian ground with warm mocha secondary and a single champagne accent.
- Oversized ExtraBold display type against calm, tightly tracked Figtree UI.
- A rounded, spotlighted bay with grid patina, circular turntable, and fine tick rings.
- Hairline warm borders instead of heavy outlines; depth comes from light and shadow, not cards-on-cards.
- Technical instrument details: mono tags, leader-line labels, spec rows, power meter.

## Colors

A near-black obsidian shell warmed by mocha and lit by champagne; sage and copper appear only as status signals.

### Primary
- **Champagne** (#cdae86): the single action and highlight colour. Fills primary buttons, active category pills, the active 3D mode, the cart pill, the hero title accent word, focus rings are a lighter tint.
- **Champagne Hi** (#dfc39d): hover fill for primary actions, focus-visible outline, and text on dark champagne-tinted surfaces.
- **Accent Ink** (#17110b): text and icon colour on every champagne fill; never place light text on champagne.

### Secondary
- **Mocha** (#b3a08e): secondary text on obsidian, the `--text-2` role; also used for the turntable outer ring and warm rim light in 3D.
- **Mocha Deep** (#9b8a7a): tertiary labels, placeholder text, and spec keys.
- **Mocha Faint** (#8d7c6d): the quietest legible tier — disabled primary text and meta on elevated surfaces.

### Neutral
- **Obsidian** (#0b0b0d): page ground, with two very soft radial mocha blooms in the top-right and left hand of the viewport.
- **Surface** (#131316): header wash, inputs, and tool surfaces.
- **Surface Bay** (#17161a → #0c0c0e): the vertical gradient inside every 3D bay, plus a warm radial glow behind the model.
- **Elevated** (#1b1a1d): modal and drawer gradient start, option backgrounds, raised plates.
- **Ivory** (#f0ece4): primary text and product names.
- **Hairlines**: `rgba(236, 226, 214, 0.09)` for resting borders and dividers; `rgba(214, 192, 166, 0.22)` for interactive outlines; `rgba(226, 204, 178, 0.4)` for hover and active edges.
- **Washes**: `rgba(255, 248, 238, 0.02)` resting ghost fill, `0.06` hover wash (`wash-hover`), `0.08` active wash (`wash-active`); `rgba(255, 250, 242, 0.025)` search-field fill.
- **Atmosphere**: `rgba(111, 86, 66, 0.22)` top-right page bloom (`mocha-bloom`), `rgba(128, 99, 76, 0.3)` bay key glow (`bay-glow`), `rgba(64, 52, 44, 0.32)` bay floor glow (`bay-glow-deep`), `rgba(110, 85, 64, 0.22)` drawer head glow (`drawer-glow`), and the 14% warm card-media radial.
- **Track** (#2a2521): recessed track fill shared by the power meter, explode slider, and disabled primary button.

### Status (semantic only)
- **Ok Sage** (#a1b8a2) on a 14% sage wash: "Aman" power status, safe meter fill, "Ditambahkan" feedback.
- **Ok Message** (#d5e2d5): body text inside the sage checkout confirmation notice (bordered at 32% sage).
- **Warn Copper** (#e6a871) on a 14% copper wash: "Kurang" / "Belum ada PSU" power status and meter fill.
- **Danger** (#e58b7a): reserved for destructive text if ever needed; not used for decoration.

### Model & Instrument Constants
- **Decal Ivory** (#efe2cf) and **Decal Mocha** (#c2ab93): silk-screened canvas-decal inks on the 3D models (primary and secondary lines). They never appear in the page UI.
- **Pick Glow** (#e6c090): emissive highlight colour when hovering a 3D part.
- **Mask stop** uses Obsidian (#0b0b0d) so the bay grid patina fades to opaque near the edges.

### Named Rules
**The One Warm Light Rule.** Champagne is the only lit colour. If two elements compete for champagne in the same view, the primary action wins and the other falls back to mocha or a hairline.

**The Mocha Never Glows Rule.** Mocha is a material and a text tone, not a fill for calls to action. Large mocha surfaces only appear inside the 3D bay and card media.

## Typography

**Display Fonts:** Bricolage Grotesque Variable (weight 800), fallback system sans. Tight, slightly condensed poster letters used only for headlines, product names, prices, and large numerals.
**Body Fonts:** Figtree Variable (500–700), fallback system sans. Carries all interface controls, paragraphs, labels, and buttons; bold and semibold weights are the default, regular 500 is the lightest body weight.
**Label-Mono Fonts:** Geist Mono Variable (500–600) for serial tags, kickers, spec values, quantities, and the power figure's companion labels.

All three fonts are bundled locally through `@fontsource-variable/*`; there is no external font request.

### Hierarchy
- **Display** (800, `clamp(2.6rem, 5.1vw, 4.9rem)`, line-height 0.99, tracking -0.035em): hero headline only, `text-wrap: balance`, with the final word in champagne.
- **Headline** (800, `clamp(2rem, 3.6vw, 3.1rem)`, 1.02, -0.032em): collection heading and studio band heading.
- **Title** (800, `clamp(1.25rem, 1.6vw, 1.45rem)`, 1.12, -0.022em): product card names; modal titles scale up to 1.75rem, drawer and bay titles sit at 1.7–1.75rem / 20px.
- **Price** (800, 1.28rem cards; `clamp(1.7rem, 2.4vw, 2.1rem)` inspector; 2rem drawer subtotal): display face for money.
- **Body** (500–600, 13.5–17px, line-height 1.5–1.65): lede at 17px max, 42ch measure; descriptions and notes at 13.5–14px in mocha.
- **UI Label** (700, 12.5–14.5px, tracking 0.005em): buttons, pills, mode switches, nav links, form controls.
- **Mono Tag** (500, 10.5px, tracking 0.13–0.17em, uppercase): kickers, bay tags, category tags, spec captions; SKUs and quantity values use 11–14px Geist Mono without the uppercase transform.

### Secondary Ramp
- **Brand** (Bricolage 800, 21px, 1, -0.025em): header wordmark only.
- **Title-Sm** (Bricolage 800, 20px, 1.15, -0.02em): bay title and product-name scale inside panels.
- **Stat** (Bricolage 800, 19px): stepper and mini stat numerals.
- **Lede** (Figtree 500, `clamp(15px, 1.25vw, 17px)`, 1.65): hero paragraph.
- **Body-Sm** (Figtree 500, 14px, 1.6): section subtitles, drawer sub, descriptions inside dense panels.
- **UI-Sm** (Figtree 600, 13.5px): card briefs, drawer rows, price-row values.
- **Caption** (Figtree 600, 13px): pill labels, drawer subtitles, small notices.
- **Label** (Figtree 700, 12.5px): mode switch, hover caption, power row labels, compact button text.
- **Note** (Figtree 500, 12px, 1.5): disclaimers, purchase notes, power meter notes.
- **Label-Sm** (Figtree 700, 11.5px): 3D leader labels and micro badges.

## Layout

- **Shell:** max-width 1320px, centered, horizontal padding `clamp(18px, 4vw, 48px)`.
- **Header:** sticky, 68px tall (62px below 680px), translucent obsidian with 16px blur, bottom hairline. Brand → nav → search + cart pill pushed right.
- **Hero:** 12-column-equivalent split of 5fr copy / 7fr bay with `clamp(28px, 4vw, 64px)` gap, vertically centered. At 1180px the copy column narrows; at 1080px the hero stacks (copy first, bay below) and the inspector switches to a single scrolling column.
- **Collection:** `clamp(60px, 8vw, 104px)` top padding; section head with tools right-aligned; category pill bar below; 3-column product grid (2 columns at 960px, 1 column at 680px) with 20px / 16px gaps.
- **Breakpoints:** 1180px (hero ratio), 1080px (stacked hero + stacked inspector), 960px (header search moves into toolbar, 2-column grid, stacked pillars), 860px (nav hidden), 680px (compact header, 1-column grid, hidden 3D labels), 420px (stacked hero buttons and single-column card actions).
- **Overlays:** Inspector is a centered dialog up to 1240×840px (calc(100dvh − 40px) tall) with a 1.34fr bay / 0.86fr detail split. Cart drawer is right-anchored, 460px wide (full width on phones).
- **Spacing rhythm:** 8 / 12 / 16 / 20 / 24 / 28px inside components; 26–38px between blocks; section padding at the clamp values above.

## Elevation & Depth

The page is flat by default; depth is tonal. Cards, inputs, and plates sit one step lighter than the ground with hairline borders. True shadows are reserved for the three floating surfaces and the bay, and they are long, soft, and near-black rather than spread evenly.

**Shadow Vocabulary**
- `bay`: `inset 0 1px 0 rgba(255, 240, 220, 0.07), 0 36px 90px -36px rgba(0, 0, 0, 0.85)` — hero and inspector 3D bays, paired with a top inner highlight that reads as a machined edge.
- `panel`: `inset 0 1px 0 rgba(255, 240, 220, 0.07), 0 50px 120px -30px rgba(0, 0, 0, 0.9)` — inspector dialog.
- `drawer`: `-40px 0 90px -30px rgba(0, 0, 0, 0.9)` — cart drawer.
- `media`: `drop-shadow(0 18px 22px rgba(0, 0, 0, 0.45))` — thumbnail renders sitting on card media.
- **Scrims:** modal/drawer backdrops use `rgba(5, 5, 7, 0.72)` with 5px blur; the toast uses translucent obsidian with a strong hairline.

### Named Rules
**The Light Comes From Above Rule.** Any inner highlight is a 1px top edge in warm white at ≤7% opacity; never add inner shadows on the sides or bottom.

## Shapes

- **Pills everywhere for controls:** buttons, search fields, category chips, mode switches, quantity steppers, status badges, and the cart pill all use fully rounded 999px geometry. Radius is the main signal separating "control" from "container".
- **Containers are generously rounded:** bays 28px, dialog 26px, product cards 22px, inner plates (power card, cart rows, drawer empty state, bay focus frame) 18px, card media 16px, small notices (checkout confirmation) 14px, cart thumbs 13px. Chip and badge micro-radius is 8px, used for focus rings on inline controls.
- **Hairlines, not boxes:** 1px borders use the line tokens above; dividers are 1px horizontal hairlines inside cards, spec lists, and the drawer.
- **Bay texture:** a faint 72px technical grid is masked to appear only at the bay edges, with a warm radial glow behind the object. Inset shadows create the sense of a recessed stage.
- **Icons:** 1.5–1.6px stroke line icons, currentColor, no filled icon tiles.

## Components

**Buttons** — Confident, pill-shaped, and chunky at 50px tall. Primary is solid champagne with accent ink and turns champagne-hi on hover; ghost is a 2% white wash with a strong hairline, gaining a 6% wash and brighter border on hover. Both scale to 0.98 on press and show a 2px champagne-hi focus ring offset 3px. Disabled primary drops to a flat dark mocha plate with faint text and no press transform.

**Category Pills** — 38px tall, 999px radius, hairline outline in mocha text at rest; active pills flip to solid champagne with bold accent-ink text and a mono count at 72% opacity. Hover brightens text and border without filling.

**Search Fields** — Pill-shaped 42px fields with a 2.5% warm wash and hairline border; focus-within brightens the border to 40% champagne and tints the leading icon champagne. Placeholder text is mocha-deep, never lighter than 4.5:1 against the field.

**Mode Switch (Rakit / Bongkar / X-Ray)** — A dark recessed pill track (obsidian at 62%, hairline border, 4px padding) holding 12.5px bold text buttons. The active mode is a solid champagne capsule; inactive modes sit in mocha and brighten to ivory on hover. Disabled modes drop to 45% opacity when WebGL is unavailable.

**Product Bay** — The signature surface: 28px radius, hairline-strong border, layered mocha radial glows over a #17161a → #0c0c0e gradient, faint grid patina, a circular turntable with fine tick rings in mocha/champagne, and chip-style "Putar otomatis" control plus spec strip at the base for the hero. Labels are 11.5px Figtree bold ivory with 10.5px mocha notes, placed in two edge columns with 1px leader lines; hovering a part highlights its label and leader in champagne-hi. The bay always carries the visible disclaimer that models are illustrative, not manufacturer CAD.

**Product Cards** — 22px radius plates on a faint vertical gradient with a 4:3 media well (16px radius, its own warm radial glow and bottom hairline glint). The 3D still zooms 3% on hover; a "Putar di bay 3D" hint fades in over the media. Meta row uses a mono category tag in champagne and a muted SKU. Actions are a two-up grid: outlined ghost "Detail 3D" and champagne-tinted "+ Keranjang"; on click the add button shows a sage "Ditambahkan" state for 1.4s.

**Inspector Dialog** — Full-height rounded panel with a header (mono category, ExtraBold title, 42px circular close button), a left bay column with mode switch, explode slider, 0–100% readout, auto-rotate/reset chips and keyboard hint, and a right detail column holding SKU, TDP/capacity chip, price, description, spec rows (key in mocha, value right-aligned ivory), and a bottom-pinned purchase row with a 1–9 stepper and champagne add button.

**Cart Drawer & Power Card** — Right-side drawer with header, scrolling list of cart items (68px thumb, name, SKU/category, line price, small stepper, ghost "Hapus"), and a pinned footer. Above the footer sits the power card: 18px-radius plate with status badge (sage or copper), large estimated TDP, 7px meter with a status-colored gradient, three rows for recommended minimum PSU, PSU in the build, and margin, plus a plain-language note. The footer holds the subtotal, the simulation disclaimer, and the full-width primary checkout button.

**Focus & Motion** — Every interactive element receives a 2px champagne-hi ring with 3px offset (1px offset inside pill tracks, -4px inside the canvas). Open dialogs inert the page behind them, trap Tab, restore focus to their trigger, and close on Escape. Standard ease is `cubic-bezier(0.22, 0.8, 0.24, 1)`; entry animations stay under 0.9s and are reduced to 0.01ms under `prefers-reduced-motion`, which also disables auto-rotation and 3D tweening.

## Do's and Don'ts

### Do:
- **Do** keep champagne `#cdae86` for exactly one primary action per view and use `#17110b` accent ink on it.
- **Do** set large display text in Bricolage Grotesque 800 with tight negative tracking (-0.022em to -0.035em) and small UI text in Figtree at 700/600.
- **Do** use 999px pills for every control and 22–28px radii for bays, cards, and panels.
- **Do** separate surfaces with 1px hairline borders (`rgba(236, 226, 214, 0.09)` resting, `rgba(214, 192, 166, 0.22)` interactive) and tonal steps, not drop shadows on every element.
- **Do** keep the "Model 3D ilustratif — bukan CAD resmi pabrikan" disclaimer visible in the hero bay, the inspector, and the README.
- **Do** preserve Indonesian copy, the nine supplied products, and the stated TDP/PSU math.
- **Do** respect `prefers-reduced-motion`: no auto-rotate, no 3D tween, no smooth scrolling.

### Don't:
- **Don't** introduce a second accent hue; sage `#a1b8a2` and copper `#e6a871` are status colours only.
- **Don't** use mocha as a button fill or place ivory text on champagne.
- **Don't** add glassmorphism panels, neon gradients, gradient text, emoji icons, or icon-tile feature grids.
- **Don't** let labels, captions, or toasts cover the 3D object or the purchase controls; labels live in edge columns and toasts lift above the cart footer.
- **Don't** load fonts, CSS, or scripts from a CDN — everything ships in `dist/`.
- **Don't** claim the procedural models are manufacturer-accurate CAD or process real payments.
