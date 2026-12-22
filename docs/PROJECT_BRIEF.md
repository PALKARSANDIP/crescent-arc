# Project brief: Crescent Arc

**Status:** Phase 0 answered and approved by the user on 2026-12-19. Frontend build started the same day.

**Domain:** interior design studio showcase (concept).

**Problem.** People choosing an interior studio see renders on one site and finished photographs on another, and cannot tell whether a studio builds what it draws. This site shows the same rooms as renders, on site and finished, each marked with its stage.

**Who it is for**
- A homeowner comparing interior studios, usually on a phone.
- Us: a working sample to show interior-design clients, as Soliane was for property clients.

**What it does**
- An opening where a book-matched marble slab opens on a render walkthrough, which then becomes the photograph of the same room, built.
- Rooms marked render, site or built; one wall shown on site and finished; a three-stage process; offices.
- An enquiry form. On this concept site it sends nothing and says so; a WhatsApp number in the config turns it on.

**What it does not do:** take payments or bookings, log anyone in, store personal data, show prices, or show reviews, client names or numbers (none exist).

**Compliance:** none while it is a concept. A real studio needs a privacy notice before the form stores or sends anything, and written permission to show each client's home.

## Change of 2026-12-19: the villa tour

The user found the first build too close to a photo album and sent six sample videos (`media/raw/videos/sample_videos/`, for reference only, never published). Decisions:

- Crescent Arc **stays an interior design studio**, but the home page **opens like a luxury property site**: a drone circles one villa, flies in through its arched door, tours every room by scroll, and ends at a crescent-shaped pool. A slider the visitor drags by hand turns the villa from day to night.
- The villa is one fictional showcase project of the studio, on the Alibaug seafront. Interior work is the focus; the exterior is only the way in. Its materials are the studio's palette (Udaipur green and Makrana white marble, walnut), and every tour picture is marked **render**.
- The existing sections are **kept, not replaced**. The tour is added before them.
- The pictures and videos are made by the user with AI tools, from `docs/SHOT_LIST.md`, one step at a time.
- People appear only in the pool scene: AI-made, seen at a distance, in modest resort swimwear.

## Answers to the kickoff questions

| Question | Framework default | This project |
|---|---|---|
| Real building and client, or a fictional showcase? | | Fictional concept studio (user, 2026-12-19). Footer says so. |
| What it is | | Interior design studio: homes, offices, villas. |
| What does "3D" mean here? | | Cinematic photographic 3D: CSS 3D slab, WebGL frame blending and vein reveal on the media. No real-time models (user, 2026-12-19). |
| Multi-tenant? | Yes | Not now. A client version would hold one organisation per studio. |
| SaaS product? | Yes | Not now. |
| AI capabilities? | AI-ready, not AI-required | Not used. |
| Realtime? | Architecture-ready, not built | Not used. |
| Backend needed? | | Later (user, 2026-12-19): stored enquiries, a project CMS. Phases 3 to 5 and 7 are deferred until then. |
| Frontend stack | Next.js, Tailwind | Next.js and Tailwind, static export (user, 2026-12-19). |
| Expected scale | | Static files; a CDN covers any traffic. |
| Integrations | | None connected. WhatsApp link when a number is set. |
| Hosting | AWS | Any static host now (S3 and CloudFront fits the framework). |
| Languages on the site | en-US | English; strings are in `frontend/web/src/i18n/messages/`. |

## Departure from the framework

The blueprints build the backend and core modules before the frontend. This is a concept showcase with nothing to store yet, so, as in Soliane, phases 3 (backend scaffold), 4, 5 and 7 are deferred and the frontend is built first, inside the monorepo layout the framework asks for (`frontend/web`, `packages/`), so the backend can join without moving anything. React Query, Zustand and a Storybook are not added until there is server state, shared local state or a shared component package. **Start the deferred phases when** enquiries must be stored, staff need to log in, or projects must change without a redeploy.
