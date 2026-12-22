---
name: Crescent Arc
description: A concept interior studio, shown as a book-matched marble slab that opens onto the room.
colors:
  slab: "#1d3a2e"
  slab-deep: "#11261d"
  vein: "#d9e2da"
  vein-soft: "#9db3a5"
  stone: "#e9ebe5"
  stone-shade: "#dadfd7"
  ink: "#16201b"
  ink-soft: "#46544c"
  crayon: "#e7c44b"
  crayon-deep: "#6f5600"
  walnut: "#74513a"
  alert: "#f4a98f"
typography:
  display:
    fontFamily: "Instrument Serif, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(3.75rem, 11.5vw, 12rem)"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Instrument Serif, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(2.4rem, 4.6vw, 4.5rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Instrument Serif, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(1.75rem, 2.5vw, 2.4rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Hanken Grotesk Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.18em"
rounded:
  none: "0px"
  arch: "999px"
spacing:
  gutter: "clamp(1.25rem, 4vw, 3.5rem)"
  section: "clamp(6rem, 14vw, 12rem)"
components:
  button-primary:
    backgroundColor: "{colors.stone}"
    textColor: "{colors.slab-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "1.05em 1.5em 1em"
  button-primary-hover:
    backgroundColor: "#ffffff"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stone}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "1.05em 1.5em 1em"
  button-ink-hover:
    backgroundColor: "{colors.slab-deep}"
  chip-render:
    backgroundColor: "{colors.stone}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.5em 0.7em 0.45em"
  chip-site:
    backgroundColor: "{colors.crayon}"
    textColor: "{colors.slab-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.5em 0.7em 0.45em"
  chip-built:
    backgroundColor: "{colors.slab}"
    textColor: "{colors.stone}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.5em 0.7em 0.45em"
  input-slab:
    backgroundColor: "transparent"
    textColor: "{colors.stone}"
    rounded: "{rounded.none}"
    padding: "0.8rem 0 0.7rem"
---

# Design System: Crescent Arc

## Overview

**Creative North Star: "The Book-Matched Slab"**

The site is a sheet of polished Udaipur-green marble, cut and opened like a book. Two mirrored halves meet at a seam, and that seam is the page's spine. The opening swings the halves apart in 3D, and the room behind them comes up from render to built. Every later section alternates two stone surfaces: the dark green slab, and the pale Makrana-white stone the work is laid out on. The yard, where slabs stand numbered in wax crayon before they are cut, gives the only warm accent and the only markings.

Density is low and deliberate. A screen holds one idea, one image or one pair, with wide gutters and section spacing that grows to 12rem. The headlines are set in a fine serif, in sentence case, with one phrase turned italic; small tracked capitals in the grotesk do the marking. Body copy is calm and short. Motion is slow and heavy, as if stone were moving, and the timeline enforces a speed limit.

**Key Characteristics:**
- Two surfaces only, slab and stone, and nothing between them.
- A single vertical seam at 50% that runs through slab sections on wide screens.
- Square corners everywhere except the one arch.
- Crayon yellow marks a lot or the site stage, never an action or decoration.
- Without WebGL, the marble comes from an SVG turbulence fallback, so the slab never shows as flat colour.

## Colors

Two stones and one wax crayon: deep marble green, white marble, and a yard-marking yellow.

### Primary
- **Udaipur Slab Green** (slab): the marble surface. It covers the opening halves, the statement, the enquiry and the footer, and is always overlaid by the painted `--marble` texture: a quiet, cloudy stone with wide soft veins a shade lighter than the green and a soft light above the seam. Thin bright veins are not used; they read as a map.
- **Slab Shadow** (slab-deep): the page ground under the slab, the colour behind the opening, and the text colour on crayon.

### Secondary
- **Yard Crayon** (crayon): the "site" stage chip and lot numbers on the slab, plus the functional marks a hand would make: the focus ring, the caret and `::selection`.
- **Crayon Ochre** (crayon-deep): crayon marks on the white stone, where full crayon would fail contrast.

### Tertiary
- **Walnut** (walnut): a reserve warm neutral that echoes the joinery in the photographs. Use it sparingly.

### Neutral
- **Makrana White** (stone): the light surface, and text on the slab.
- **Stone Shade** (stone-shade): image wells and placeholders on stone.
- **White Vein** (vein): secondary text and labels on the slab.
- **Faded Vein** (vein-soft): field rules, placeholders and the built chip's edge on the slab.
- **Carbon Ink** (ink): body text on stone.
- **Soft Ink** (ink-soft): secondary text on stone, and the render chip's edge.
- **Coral Alert** (alert): form errors on the slab only.

### Light theme (2026-12-20)
The user asked for no dark backgrounds. The green slab sections (tour, day and night, the opening slab, the enquiry, the footer, the room card) now turn their roles over in CSS: the surface is white Makrana marble (`#f2f0ea`, painted with soft grey clouds and wide grey-green veins), words are ink, the crayon is its deep ochre, and buttons are ink. Glass is frosted white (`rgb(246 245 241 / 0.72)`, 22px blur). Only words that sit directly on a picture (the tour rail, "skip the tour") stay light. Green remains in the pictures, the marble wall in the renders, and the ink. Do not reintroduce dark section backgrounds.

### Named Rules
**The Two Stones Rule.** Every section is either slab or stone, and the header tone follows it. A third surface colour, card tint or gradient band is not part of this system.

**The Crayon Is A Mark Rule.** Crayon appears only where a person would chalk a slab: the site stage and a lot number. It never fills a button or a background, so yellow always means "on site".

## Typography

**Display Font:** Instrument Serif, roman and italic (with Iowan Old Style, Georgia)
**Body and Label Font:** Hanken Grotesk Variable (with system-ui)

**Character:** A quiet editorial serif, as on a stone-carver's specimen sheet: sentence case, tight, with one phrase in italic. The grotesk carries the reading text and, in small tracked capitals, every mark, chip and button. Changed on 2026-12-20 at the user's request: the earlier condensed capitals read too large and too loud.

### Hierarchy
- **Display** (400, clamp 3.75–12rem, 0.92): the studio's name across the opening slab, "Crescent *Arc*". Used once.
- **Headline** (400, clamp 2.4–4.5rem, 1.02): one per section and one per tour shot.
- **Title** (400, clamp 1.75–2.4rem, 1.08): room cards, process steps, the still list of rooms.
- **Body** (400, 1.0625rem, 1.6): paragraphs capped at 62ch, with `text-wrap: pretty`.
- **Label** (600, 0.75rem, 0.18em tracking, uppercase grotesk): lot marks, chips, buttons, the tour rail. The wordmark in the header and footer is the serif at 1.5rem.

### Named Rules
**The Scale Contrast Rule.** Five sizes and no in-between steps. Hierarchy comes from the jump between headline and body.

**The One Italic Rule.** A headline may turn one phrase italic, marked with asterisks in the copy ("Room *by room.*"). Never two, and never in body text.

## Layout

The layout is a single column of full-bleed sections. Each has `gutter` inline padding (clamp 1.25–3.5rem) and `section` block spacing (clamp 6–12rem). From 48rem up, the content splits across the central seam: copy on one side, image on the other, alternating sides from section to section. The yard becomes a pinned horizontal track of upright slabs (clamp 22–34rem wide, 4:5). Below 48rem everything stacks in one column, the yard is a vertical list, and the seam line is hidden so it never crosses text. The opening is one viewport tall (100svh, at least 34rem). Its room window holds the 64:45 render ratio, with its height capped to the viewport.

## Elevation & Depth

The system has no shadow scale. Depth is physical: the opening's halves rotate in real CSS 3D (perspective 1800px), and a scroll-driven shade darkens a half as it turns away from the light. A polished sheen gradient and a 1px vein-coloured edge mark the cut. The room window is the one lifted object, with a long soft drop (`0 2.5rem 6rem -2rem rgb(0 0 0 / 0.55)`) and a hairline vein ring. Yard slabs gain depth from rotation (±16°) and image parallax, not from shadow.

### Named Rules
**The Stone Doesn't Float Rule.** Nothing hovers on a shadow except the room window. Depth comes from turning a surface in space.

## Shapes

All corners are square, radius 0, on buttons, chips, fields, images and frames. The one exception is the arch: a full-radius top on the closing image, which the studio's name implies. The seam is a 1px vertical rule at 18% opacity of the current text colour. Fields are open, with a single bottom rule and no box.

## Components

### Buttons
- **Shape:** square (0px).
- **Primary (on slab):** cut from the white stone. A stone fill with slab-deep text and a 1px inset vein edge, an uppercase grotesk label at 0.16em tracking, padding 1.05em 1.5em, and a trailing arrow.
- **Ink (on stone):** an ink fill with stone text and no edge. The header switches to this variant over stone sections.
- **Hover / Focus:** stone lightens to white and ink deepens to slab-deep, while the arrow slides 0.25em over 400ms on the stone ease. Pressing moves the button down 1px. Focus is a 2px crayon outline at 3px offset.
- **Quiet link:** text with an underline that draws in from the left (from 0 to 100% width) on hover and focus.

### Chips
- **Style:** small tracked grotesk capitals, square, sized to their content. Render is stone with a soft-ink edge, site is crayon, and built is slab with a faded-vein edge.
- **State:** in the opening, the chip changes from render to built at half reveal, with a 400ms colour transition.

### Inputs / Fields
- **Style:** transparent, a single faded-vein bottom rule, stone text, a crayon caret, and a vein label above.
- **Focus:** the rule turns crayon and thickens by 1px with an inset shadow.
- **Error:** the rule turns coral and a coral message appears beneath it, tied to the field by `aria-describedby`. Focus moves to the first invalid field.

### Navigation
- **Style:** the serif wordmark on the left, and three text links (Villa, Work, Process). The header's tone follows the section beneath it. Its action button stays hidden over the opening slab until the page scrolls, so the opening never shows two of the same CTA.

### The Villa Tour (signature)
A full-bleed pinned canvas over a dark slab-deep ground, with a light bottom scrim and glass cards for the words. Drone films are scrubbed by scroll; a room holds still while the camera pushes toward its vanishing point, the edges moving faster than the centre. Shots hand over through the seam: the next room rises from below like the next print laid on a stack, and the room it covers drifts up more slowly into shade. Circles, seams and wipes are not used: the user found them not premium. The foyer opens into the living room from its arch instead. Each shot carries a crayon lot mark (V 01, V 02 …), a render chip, one headline and one line. On phones the canvas becomes an upright 4:5 window, with the words below it. The day/night control is a hairline track with a slim stone marker, and three tracked stops. Above it the plan carries numbered pins.

### Glass
Frosted slab green over a picture: `rgb(17 38 29 / 0.36)`, a 20px backdrop blur with a little extra saturation, and a 1px stone hairline inside the edge. It carries the tour's words, the pool's words, the pins and the room card, so pictures need only a light scrim and keep their colour. On phones, where the words sit below the picture, the glass is dropped.

### Morning to night, and the walk-through
Morning to night holds the screen and turns the day as the visitor scrolls; under the plan sits a frosted bar of three hour buttons (sun, setting sun, moon) with an ink marker that travels with the hour. The walk-through holds each room large: drag to look around (grab cursor), a frosted card names the room, a frosted bar steps to the next room (the camera walks forward into it), and a row of room buttons jumps anywhere.

### Plan pins and the room card
Square glass markers numbered 01, 02 … sit on the cutaway, 48px nearer the eye than the plan, and breathe with a slow ring. They name their room on hover. A pin opens a native modal dialog: the room's picture beside its lot mark, title and line, over a blurred backdrop, rising in with a slight 3D tilt.

### The Opening Slab (signature)
Two marble halves, each showing its half of one mirrored texture and its half of the inscription. Scrolling swings them open on their outer edges by up to 104°. Behind them one render still waits in a window, and keeps pushing in slowly after the slab has opened. With reduced motion or without JavaScript the slab stays closed.

## Do's and Don'ts

### Do:
- **Do** keep every section on slab or stone, and let the header follow its tone.
- **Do** mark stages with the three chips (render, site, built), using exactly these labels and colours.
- **Do** keep corners square. The arch on the closing image is the only curve.
- **Do** use crayon-deep, not crayon, for marks on stone.
- **Do** hand over between tour shots through the seam or the arch, never with a plain cross-fade between pictures that do not line up.
- **Do** let every scrubbed pin follow the scroll with `SCRUB` (0.9 s) of weight, and send long in-page jumps through the curtain (`goTo`), never a fast smooth scroll across pinned films.
- **Do** keep scroll motion within the limits in `timeline.ts`, eased with `--ease-stone` (cubic-bezier(0.22, 1, 0.36, 1)).

### Don't:
- **Don't** add a third surface colour, gradient band or card tint.
- **Don't** fill a button or a background with crayon. It is a mark, not a surface.
- **Don't** add drop shadows to cards or images. Depth comes from rotation.
- **Don't** add type sizes between display, headline, title, body and label, or set headlines in capitals.
- **Don't** draw the seam line through text on narrow screens.
