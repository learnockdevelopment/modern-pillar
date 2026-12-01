---
version: alpha
name: ALCOVE Interiors
description: An interior-architecture studio in warm sand, limewash and clay. Fraunces at light weights and a high optical size sets the display, with clay italics for emphasis. Inter Tight carries the body and IBM Plex Mono capitals label fields and notes. Pill buttons in ink or frosted outline, underline-only form fields, brass and olive as supporting material colours, and a dark tone for night sections.

colors:
  bg: "#ebe5db"            # warm sand page
  bg-2: "#e2d9cc"          # deeper sand panels
  paper: "#f5f1ea"         # cards and sheets
  ink: "#1c1a17"           # text, dark buttons
  ink-2: "#5a534b"         # secondary text
  ink-3: "#8b8279"         # tertiary text, field labels
  line: "rgba(28, 26, 23, .14)"
  clay: "#b4532f"          # brand accent: italic emphasis, eyebrow dot, selection, dark-button hover
  brass: "#c3a067"         # "after" notes, highlights
  olive: "#4c5537"         # supporting: timeline bar, materials tag
  night: "#171411"         # dark sections
  cream: "#f3eee5"         # text on dark, dark-button text
  dark-theme:              # .tone-dark redefines
    ink: "var(--cream)"
    ink-2: "rgba(243, 238, 229, .72)"
    ink-3: "rgba(243, 238, 229, .48)"
    line: "rgba(243, 238, 229, .14)"

typography:
  display:
    fontFamily: "'Fraunces', Georgia, 'Times New Roman', serif"
    fontSize: clamp(52px, 7.2vw, 124px)   # clamp(42px, 12vw, 60px) on phones
    fontWeight: 330
    lineHeight: 0.93
    letterSpacing: -0.035em
    fontVariationSettings: "'opsz' 144"
  heading-section:
    fontFamily: "'Fraunces', Georgia, serif"
    fontSize: clamp(40px, 5.6vw, 92px)
    fontWeight: 340
    lineHeight: 0.98
    letterSpacing: -0.025em
    fontVariationSettings: "'opsz' 144"
  emphasis:                # <em> inside .display and .h2
    fontStyle: italic
    fontWeight: 300
    color: clay
  heading-step:
    fontFamily: "'Fraunces', Georgia, serif"
    fontSize: 32px
    fontWeight: 380
    lineHeight: 1.05
    letterSpacing: -0.02em
  heading-tier:
    fontFamily: "'Fraunces', Georgia, serif"
    fontSize: 30px
    fontWeight: 380
    lineHeight: 1.08
  lede:
    fontFamily: "'Inter Tight', system-ui, sans-serif"
    fontSize: clamp(16px, 1.25vw, 19px)
    color: ink-2
  body:
    fontFamily: "'Inter Tight', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
  button:
    fontFamily: "'Inter Tight', system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1
  input:
    fontFamily: "'Inter Tight', system-ui, sans-serif"
    fontSize: 17px
    lineHeight: 1.4
  label:
    fontFamily: "'IBM Plex Mono', ui-monospace, Menlo, monospace"
    fontSize: 11–11.5px
    fontWeight: 500
    letterSpacing: 0.08em
    textTransform: uppercase

rounded:
  panel: 16–20px
  card: 12–14px
  small: 6–8px
  field: 0                 # underline-only inputs
  pill: 999px
  round: 50%

spacing:
  page-gutter: clamp(18px, 4vw, 56px)   # --pad
  button-height: 50px      # 46px on phones
  button-height-pill: 42px
  lede-max-width: 470px
  breakpoints: [820px, 1080px]

components:
  button:
    pill, 50px tall, padding 0 24px, 15px/500 Inter Tight
    variants:
      btn--dark: { background: ink, text: cream }
      btn--line: { border: "1px rgba(28,26,23,.3)", background: "rgba(255,255,255,.25)", backdrop: "blur(8px)" }
      btn--pill: { height: 42px, padding: 0 18px, fontSize: 14px, background: ink, text: cream }
  form-field:
    mono uppercase label in ink-3 over an underline-only input (1px bottom border at 25% ink, no radius, transparent)
  room-note:
    "before" notes (found on the first visit) are warm red, rgba(255, 98, 60, .28) fill; "after" notes (what was done) are brass
  tone-dark:
    add .tone-dark to a section to flip it to night with cream text; the ink tokens are redefined, so components work unchanged
---

# ALCOVE Interiors: design system

## Overview

Material, warm and unhurried, like an architect's sample board. Sand and
limewash backgrounds, near-black ink, and three material accents: `clay`,
`brass` and `olive`. Display type is Fraunces at weights 330–380 with optical
size 144, so it stays elegant at 124px, with a clay italic word for emphasis.
Inter Tight sets everything functional, and IBM Plex Mono labels the form and
the room notes.

## Colour

- **Surfaces:** `bg`, `bg-2`, `paper`; `night` for dark sections.
- **Text:** `ink`, `ink-2`, `ink-3`; `line` for rules.
- **Materials:** `clay` is the brand colour (italic emphasis, the eyebrow dot,
  text selection, the dark button's hover); `brass` marks "after" notes and
  the before/after numerals; `olive` is supporting (a timeline bar, a tag).
  The "before" notes use their own warm red rather than a token.
- **Dark tone:** `.tone-dark` redefines the ink and line tokens to cream, so
  any component placed in a night section inverts without new CSS.

## Typography

The serif is never bold: 330 for the display, 340 for section heads, 380 for
small headings. The sans carries buttons (500) and body (400). Labels are mono
uppercase at 0.08em.

## Layout and spacing

`--pad` is the gutter. Buttons are 50px (46px on phones). Form fields are
underline-only with no radius. Breakpoints are at 820 and 1080px.

## Motion

One curve, `--ease` (cubic-bezier(.2, .7, .1, 1)), for transitions and
reveals.

## Rebrand it

Tokens are in the `:root` block at the top of `css/style.css`: change `--bg`,
`--paper`, `--ink` and `--clay` / `--brass` / `--olive` for the palette, and
`--serif` / `--sans` / `--mono` for the type (and the font link in
`index.html`).
