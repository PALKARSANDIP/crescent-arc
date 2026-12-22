# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js with Tailwind CSS, chosen by the user on 2026-12-19 because a backend will be added later. Static export for now; no backend, login or database yet.

## Users

- A homeowner in an Indian city who has just bought or is renovating a flat or villa, comparing interior studios, usually on a phone first. They want to see that a studio's designs actually get built as shown. (Inferred from the media; not confirmed.)
- Us: the site is a working sample to show interior-design clients, as Soliane was for property clients. (Inferred from the Soliane precedent; not confirmed.)

## Product Purpose

A showcase site for Crescent Arc, a fictional interior design studio. It shows the studio's work from design to delivery: renders, the site during work, and the finished rooms. Success: a visitor believes the studio builds what it draws, and starts an enquiry.

## Positioning

The studio's renders and its finished rooms are shown side by side, and the work in progress is shown too. Most studio sites show only renders, or only finished photos.

## Operating Context

Interior work in Indian homes and offices: marble and veneer feature walls, fluted panels, CNC jali, mandir units, linear profile lighting, modular kitchens, kids' rooms, office cabins with glass partitions. Clients follow their site through photos and videos sent on WhatsApp.

## Capabilities and Constraints

- Concept project (confirmed 2026-12-19). The footer must say Crescent Arc is a concept. No real client names, no real contact details.
- "3D" means cinematic photographic 3D: WebGL depth, parallax and render-to-real transitions on the photographs. No real-time 3D models (confirmed 2026-12-19).
- Must work without WebGL, with reduced motion, and at 390 px wide. Motion stays slow; its speed is tested. A script budget fails the build when exceeded.
- Business data (studio details, contact, services, projects) lives in one config file.
- Files that show real people's names or faces are not used (confirmed 2026-12-19).
- Undecided: city, contact route, whether an enquiry form sends anywhere.

## Brand Commitments

- Name: Crescent Arc. The crescent-and-arch entrance in render `11.36.16` is a likely source of the name; the file itself is not used, because it shows real names.

## Evidence on Hand

- 19 renders, 14 photographs of finished spaces, 1 site photograph, 5 short videos: see `docs/MEDIA_INVENTORY.md`. All are WhatsApp-compressed.
- Two probable render-or-site to finished pairs (listed in the inventory).
- No logo, testimonials, client list, project count, awards, prices or team. None may be invented: there are no stats, reviews or client quotes on the site.

## Product Principles

- Show the work, not adjectives about it.
- Every promise is backed by a picture of the built result.
- Calm and slow: the rooms lead, the interface recedes.
- Honest about being a concept.

## Accessibility & Inclusion

WCAG 2.2 AA. Full function without WebGL and with reduced motion. Readable at 390 px.
