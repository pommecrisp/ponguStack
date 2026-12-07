---
# ponguStack: Odiambo brand path design-md-format=spec
name: ponguStack
brand: odiambo
typography:
  display:
    fontFamily: Segoe UI
  body:
    fontFamily: Segoe UI
  label:
    fontFamily: Segoe UI
  mono:
    fontFamily: Consolas
    fontFeature: tnum
colors:
  primary-dark-mode: "#FF5A1F"
  primary-light-mode: "#D83F09"
  primary-text-accent-dark-mode: "#FF5A1F"
  primary-text-accent-light-mode: "#D83F09"
  zinc-50: "#FFFFFF"
  zinc-400: "#B5B3AE"
  zinc-600: "#5F5D58"
  zinc-800: "#282724"
  surface-dark: "#141413"
  base-dark: "#0A0A09"
  surface-light: "#FFFFFF"
  base-light: "#F3F2EF"
  border-dark: "#2C2C2B"
  border-light: "#DDDDDD"
  success: "#22C55E"
  warning: "#F59E0B"
  error: "#EF4444"
  info: "#3B82F6"
spacing:
  2xs: 2px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  full: 9999px
---

# Design System — ponguStack

## Browser surface override

The ponguStack Browser welcome page, extension sidebar and popup use Tokyo Night:
base #1A1B26, raised surface #1F2335 / #24283B, border #3B4261,
text #C0CAF5, secondary text #A9B1D6 and action/focus blue #7AA2F7.
The welcome background contains only the product mark and headline; task guidance
belongs inside the task panel. Keep upstream license attribution in the footer.
This browser-specific palette supersedes the older browser black/lime and amber
styles; the community website's Odiambo direction below remains its own surface.

## Overview

- **What this is:** Community website and workflow interface for ponguStack — Codex-first engineering tools and dedicated Chromium automation
- **Who it's for:** Developers discovering ponguStack and teams using its Codex workflows on Windows and Linux
- **Space/industry:** Developer tools (peers: Linear, Raycast, Warp, Zed)
- **Project type:** Community dashboard + marketing site

- **Direction:** Editorial/Technical — clear system typography, confident hierarchy, precise rules and vivid orange emphasis; retain the existing dashboard information density
- **Decoration level:** Restrained — ink-and-paper operational surfaces; atmospheric cosmic imagery belongs to existing marketing hero areas only
- **Mood:** Assured, ambitious and accountable. Express Odiambo’s intelligence and audacity through clarity, evidence and deliberate emphasis; keep ponguStack’s own product name.
- **Reference sites:** [Odiambo](https://odiambo.com/) is the branding reference. Colors and font stacks come from its public [stylesheet](https://odiambo.com/styles.css?v=20261029-local-forms); the dark dashboard counterparts below are ponguStack adaptations, not an official Odiambo dark-mode specification.

## Colors

- **Approach:** Restrained — Odiambo orange marks primary actions, selected states and editorial emphasis. Keep chrome neutral and status meanings distinct. Use ink labels on bright orange fills; reserve white labels for a darker fill with verified contrast.
- **Primary (dark mode):** Odiambo orange #FF5A1F — a vivid, deliberate accent against ink surfaces
- **Primary (light mode):** Odiambo orange-dark #D83F09 — the source site’s darker orange for emphasis on paper backgrounds
- **Primary text accent (dark mode):** Odiambo orange #FF5A1F
- **Primary text accent (light mode):** Odiambo orange-dark #D83F09
- **Neutrals:** Odiambo ink, paper, smoke and warm muted gray. Retain the existing `zinc-*` token keys as compatibility aliases; their names no longer imply the Tailwind zinc palette.
  - zinc-50: #FFFFFF (Odiambo paper)
  - zinc-400: #B5B3AE (adapted secondary text on dark surfaces)
  - zinc-600: #5F5D58 (Odiambo muted text on light surfaces)
  - zinc-800: #282724 (adapted dark neutral)
  - Surface (dark): #141413 (adapted raised ink surface)
  - Base (dark): #0A0A09 (Odiambo ink)
  - Surface (light): #FFFFFF (Odiambo paper)
  - Base (light): #F3F2EF (Odiambo smoke)
- **Semantic:** success #22C55E, warning #F59E0B, error #EF4444, info #3B82F6. Preserve these operational status colors; warning amber is not the brand accent.
- **Dark mode:** Retain the dashboard default. Ink base (#0A0A09), raised surfaces (#141413), borders (#2C2C2B), white headings and warm muted secondary text. This is a ponguStack adaptation of Odiambo’s palette.
- **Light mode:** Smoke base (#F3F2EF), paper surface cards (#FFFFFF), ink headings (#0A0A09), muted body text (#5F5D58), and borders (#DDDDDD, the source ink-at-14% line over paper). Use orange-dark for text emphasis. This follows Odiambo’s light editorial surfaces.

## Typography

- **Display/Hero:** Segoe UI, Helvetica Neue, Arial, sans-serif — Odiambo’s system sans-serif stack. Use Medium 500 for editorial headlines, tight tracking (approximately -0.055em to -0.065em), and orange emphasis on a short, meaningful phrase. Retain the existing size scale.
- **Body:** Segoe UI, Helvetica Neue, Arial, sans-serif (Regular 400 / Medium 500 / Semibold 600) — direct, readable system typography; target 1.65–1.75 line height for prose.
- **UI/Labels:** Same system sans-serif stack as body. Use restrained uppercase, letter-spaced kickers where appropriate; ordinary control labels remain easy to scan.
- **Data/Tables:** Consolas, SFMono-Regular, monospace (Regular 400 / Medium 500), with tabular numerals. Use for operational values, identifiers and compact technical labels; keep prose in system sans-serif.
- **Code:** Consolas, SFMono-Regular, monospace
- **Loading:** Use local system font stacks, matching Odiambo. No Google Fonts or Fontshare dependency is required; Helvetica Neue/Arial and SFMono-Regular/monospace provide platform fallbacks.
- **Scale:**
  - Hero: 72px / clamp(40px, 6vw, 72px)
  - H1: 48px
  - H2: 32px
  - H3: 24px
  - H4: 18px
  - Body: 16px
  - Small: 14px
  - Caption: 13px
  - Micro: 12px
  - Nano: 11px (Consolas technical/data labels; ordinary UI labels retain the existing larger sizes)

## Layout

- **Approach:** Retain the grid-disciplined dashboard and editorial landing hero. Apply Odiambo branding through typography, color and thin rules without changing component placement or geometry.
- **Grid:** 12 columns at lg+, 1 column at mobile
- **Max content width:** 1200px (6xl)
- **Border radius:** sm:4px, md:8px, lg:12px, full:9999px
  - Cards/panels: lg (12px)
  - Buttons/inputs: md (8px)
  - Badges/pills: full (9999px)
  - Skill bars: sm (4px)

### Spacing
- **Base unit:** 4px
- **Density:** Comfortable — not cramped (not Bloomberg Terminal), not spacious (not a marketing site)
- **Scale:** 2xs(2px) xs(4px) sm(8px) md(16px) lg(24px) xl(32px) 2xl(48px) 3xl(64px)

## Motion

- **Approach:** Retain minimal-functional dashboard motion. Odiambo’s slow cosmic movement is a reference for existing marketing hero media only; operational text and controls stay still. Respect reduced-motion preferences.
- **Easing:** enter(ease-out / cubic-bezier(0.16,1,0.3,1)) exit(ease-in) move(ease-in-out)
- **Duration:** micro(50-100ms) short(150ms) medium(250ms) long(400ms)
- **Animated elements:** live feed dot pulse (2s infinite), skill bar fill (600ms ease-out), hover states (150ms)

## Grain Texture

Keep the existing texture mechanism available, but make operational surfaces clean by default. Odiambo’s atmosphere comes from dark cosmic imagery and sparse stardust, confined to marketing hero media rather than a page-wide dashboard effect:
- Dark mode: optional hero texture opacity up to 0.03
- Light mode: optional hero texture opacity up to 0.02; paper and smoke surfaces stay clean
- Retain the SVG feTurbulence implementation where texture is already used; scope it to the hero container instead of body::after
- pointer-events: none; contain the overlay within its hero stacking context and keep it behind readable content

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-03-21 | Initial design system | Created by /design-consultation. Industrial aesthetic, warm amber accent, Satoshi + DM Sans + JetBrains Mono. |
| 2026-03-21 | Light mode amber-600 | amber-500 too bright/washed against white; amber-700 too brown/umber. amber-600 is the sweet spot. |
| 2026-03-21 | Grain texture | Adds materiality to flat dark surfaces. Prevents the "generic SaaS template" sameness. |
| 2026-09-08 | Open DESIGN.md format | Converted with `gstack-design-md convert`: tokens in front matter, canonical sections, Motion and Decisions Log kept as extras. DM Sans stays the body face: it sits on the overused-as-display list, and body/UI use on an Operate surface is the allowed exception under the role-scoped rule. |
| 2026-09-08 | Live-feed pulse is the one authored motion moment | The 2s pulse on the live-feed dot is the one authored motion moment, an intentional exception to the pulsing-dot catalog rule. The skill-bar fill and the 150ms hover transitions are functional state transitions, not authored moments. |
| 2026-09-08 | JetBrains Mono data labels at 11px | Data labels at Nano (11px) run in JetBrains Mono, below the 12px UI-text floor; UI labels stay DM Sans (the `typography.label` token). Recorded so the detector's undersized-ui-text and monospace-costume rows are read as decided, not open. |
| 2026-12-05 | Adopt Odiambo branding while preserving structure | Use Odiambo orange, ink/paper/smoke neutrals and system font stacks from odiambo.com. Keep existing section order, token keys, grid, widths, spacing, radii, type scale and functional motion timings. Earlier palette/font/texture decisions above are historical and superseded by this entry. Dark dashboard tones are adaptations. |
