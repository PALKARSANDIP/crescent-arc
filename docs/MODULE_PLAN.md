# Module plan

## Built now (frontend only, `frontend/web/src`)

| Module | Job | Depends on |
|---|---|---|
| `config/site.ts` | Studio details, contact, which media appears where | nothing |
| `config/flags.ts` | Feature flags: cinematic opening, pinned yard, enquiry form | nothing |
| `i18n/` | All copy, one locale | nothing |
| `lib/media.ts` | Image sizes and URLs from `generated/media.json` | media script |
| `lib/motion/timeline.ts` | The opening as numbers, with tested speed limits | nothing |
| `lib/motion/SmoothScroll` | Lenis driven by GSAP's ticker; off with reduced motion | GSAP |
| `lib/webgl/marble.ts` | Paints the book-matched marble once | nothing |
| `lib/webgl/film.ts` | Blends render frames and reveals the built room | marble noise |
| `features/opening` | Slab, film, reveal; static pair as fallback | timeline, film, media |
| `features/yard` | Rooms by stage; pinned sideways walk on wide screens | media, site |
| `features/bookmatch`, `process`, `workspaces` | Content sections | media, site |
| `features/enquiry` | Yup schema, form, WhatsApp or concept notice | site |

## Deferred, in build order

Core first: organisations, users and sign-in, roles and permissions, audit log, events, feature flags (server), notifications, files. Then domain: projects (with render, site and built media), enquiries (stored leads), content editing. No domain module starts before the core ones are done.
