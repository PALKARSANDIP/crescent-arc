# Crescent Arc: project rules

A premium 3D showcase website. Read this section first; the general framework rules follow below.

- **Status:** brief approved 2026-12-19. Concept interior studio; frontend first (Next.js static export in `frontend/web`), backend phases deferred, see `docs/PROJECT_BRIEF.md`. Design context: `PRODUCT.md` and `.impeccable/surfaces/`.
- Business data lives in `frontend/web/src/config/site.ts`, copy in `frontend/web/src/i18n/messages/en.json`, the opening's motion numbers in `frontend/web/src/lib/motion/timeline.ts` (speed limits are tested: do not raise them).
- `npm run media` rebuilds the site's media from `media/manifest.json`. `npm test` and `npm run build` (which checks the script budget) must pass.
- Media goes into `media/raw/` first, as it arrives. Nothing in `media/raw/` is published. Pictures and clips that are chosen for the site are copied to `media/approved/`, then optimised into the site's own folders by a script.
- `media/raw/` is kept out of git (see `.gitignore`), because large originals bloat the repository. Keep a backup of it somewhere else.
- Read every file in `media/raw/` before using it. Never publish a file that has not been looked at.
- Use only names, logos and buildings the user owns or has the right to use. If the project is fictional, keep a line in the footer that says it is a concept.
- Never put a secret, API key or password in this repository. Contact details that must stay private do not belong in committed files.
- Lessons from Soliane (`d:\sandip\oriel-tower`), the earlier project of this kind: the site must keep working without WebGL, with reduced motion and at 390 px wide; set a script budget and make the build fail above it; keep business data (prices, floors, contacts) in one config file; keep motion slow and test its speed.

---

# Engineering Blueprint Rules — Claude Code

> This file instructs Claude Code (Anthropic) to follow the Engineering Blueprint Framework.
> Place this file at the ROOT of every project repository as `CLAUDE.md`.

---

## Mandatory: Read Before Any Work

Before writing, modifying, or reviewing ANY code in this project, you MUST read and internalize all engineering blueprints located in `.blueprints/` (or `docs/blueprints/` if submodule is not used):

1. **01-overall.md** — Master rules. Highest authority. All other blueprints derive from it.
2. **02-infrastructure.md** — Deployment, hosting, networking, Docker, CI/CD, observability, AWS.
3. **03-backend.md** — NestJS, PostgreSQL, Prisma, BullMQ, APIs, events, multi-tenancy, queues, workers.
4. **04-frontend.md** — Next.js, Tailwind, React Query, Zustand, Yup, i18n, accessibility, performance.
5. **05-ai-development.md** — AI code generation guardrails, AI Gateway, prompt standards, governance.
6. **06-security-testing.md** — Offensive security, OWASP, penetration testing, STRIDE threat modeling.
7. **07-project-kickoff.md** — 10-phase execution playbook from idea to production.

---

## Rules for Claude

### Architecture Rules
- Default architecture: **Modular Monolith** (not microservices)
- Modules organized by **business domain** (users, billing, shifts), NOT by technical layer (controllers, services)
- Every module: controller, service, repository, DTOs, validators, events, listeners, policies, tests
- No god classes. No 5000+ line files.

### Every Feature You Build Must Include
- API endpoints with input validation (Zod)
- Events emitted (`domain.action` naming)
- Audit logs (who, what, when, where, before, after)
- Feature flag check
- Error codes registered in `packages/shared-errors`
- Rate limiting applied
- Idempotency (if state-changing and retryable)
- Unit + integration tests
- Swagger/OpenAPI documentation
- System Design Document (`docs/SYSTEM_DESIGN.md`) updated

### Multi-Tenancy (Non-Negotiable)
- Every tenant-scoped table has `organization_id`
- Every query is tenant-scoped
- Never trust frontend-provided `organization_id` — read from authenticated session
- Prisma middleware enforces tenant isolation

### Backend Stack
- Framework: NestJS
- Database: PostgreSQL with Prisma ORM
- Cache: Redis
- Queue: BullMQ
- Validation: Zod
- API Docs: OpenAPI/Swagger

### Frontend Stack
- Framework: Next.js
- UI: Tailwind CSS (primary), MUI (enterprise), shadcn/ui (scaffolding)
- Server State: React Query (TanStack Query)
- Local State: Zustand
- Forms: Yup validation
- Rich Text: TipTap
- i18n: next-intl
- Testing: React Testing Library + jest-axe + Playwright

### Security Rules
- Never hardcode secrets
- Never store tokens in localStorage (use memory or httpOnly cookies)
- Never use `dangerouslySetInnerHTML` without sanitization
- Never send raw PII to external providers
- Never skip input validation
- Never expose internal error details to clients
- All new endpoints must be tested for IDOR and mass assignment

### AI Integration Rules
- Never call AI providers (OpenAI/Anthropic/Gemini) directly from business logic
- Always go through AI Gateway: `Module → AI Gateway → Provider`
- Log all AI requests with cost tracking
- Feature-flag all AI capabilities
- Validate AI responses against schemas before accepting

### Async First
- Heavy operations go through queues: `API → Queue → Worker`
- Email, PDF, video, AI processing, imports/exports — always async
- Never block the API with heavy computation

### Event-Driven
- Every significant business action emits an event
- Event naming: `domain.action` (e.g., `user.created`, `shift.completed`)
- Events are facts, not commands

### Documentation
- Update `docs/SYSTEM_DESIGN.md` with every new module, endpoint, event, or integration
- A feature is NOT complete until the SDD is updated

### Definition of Done
A feature is not complete until ALL of these are true:
- [ ] API endpoints implemented with validation
- [ ] Permissions enforced (RBAC + ABAC)
- [ ] Events emitted
- [ ] Audit logs written
- [ ] Rate limiting applied
- [ ] Error codes registered
- [ ] Tests written (unit + integration)
- [ ] API documented (Swagger)
- [ ] Feature flagged (if applicable)
- [ ] System Design Document updated
- [ ] Frontend: responsive, accessible (WCAG 2.2 AA), i18n strings externalized

### Project Execution
When starting a new project, follow Blueprint 07 (Project Kickoff):
- Phase 0: Define → Phase 1: Plan Modules → Phase 2: Draft SDD → Phase 3: Scaffold
- Phase 4: Core Modules (auth, users, orgs, permissions, audit, events, flags)
- Phase 5: Domain Modules → Phase 6: Frontend → Phase 7: Workers & Scheduler
- Phase 8: Harden → Phase 9: Deploy → Phase 10: Post-Launch
- Never skip phases. Never build domain modules before core modules.
