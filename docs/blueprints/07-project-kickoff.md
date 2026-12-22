# Engineering Blueprint v1.0
# 07 — Project Kickoff & Execution Playbook

> **Authority:** Derived from Blueprint 01 — Overall Blueprint.
> **Purpose:** Define the exact sequence of steps to go from idea to production-ready system, ensuring every blueprint is followed from day one.
> **Principle:** A project without a playbook is a project that cuts corners.

---

## Core Philosophy

Every project follows the same execution sequence. No shortcuts. No "we'll add it later."

The blueprints define WHAT to build and HOW to build it. This playbook defines WHEN to do WHAT, in WHAT ORDER, and WHO is responsible at each step.

---

## Phase 0 — Project Definition

Before writing a single line of code.

### Deliverables

```
Project Name
Business Domain
Problem Statement (1 paragraph — what pain does this solve?)
Target Users / Personas (who uses this system?)
Core Features (bulleted list — what does the system do?)
Out of Scope (what it deliberately does NOT do)
Compliance Requirements (HIPAA, SOC2, GDPR, none?)
```

### Questions to Answer

```
Is this multi-tenant?                    → Default: Yes
Is this a SaaS product?                  → Default: Yes
Does it require AI capabilities?         → Default: AI-ready, not AI-required
Does it need realtime features?          → Default: Architecture-ready, not built yet
What is the expected scale? (users, data, traffic)
What third-party integrations are needed? (payments, email, SMS, storage, analytics)
```

### Output

```
docs/PROJECT_BRIEF.md
```

One page. If you can't explain the project in one page, the scope is too large — split it.

---

## Phase 1 — Module Planning

Identify every module the system needs.

### Step 1: List Core Modules (Present in Every Project)

These come from Blueprint 03 and are non-negotiable:

```
auth/
users/
organizations/
roles/
permissions/
feature-flags/
audit/
events/
notifications/
files/
search/
settings/
rate-limiting/
webhooks/
idempotency/
```

### Step 2: List Domain Modules (Specific to This Project)

Examples for a caregiving platform:
```
careplans/
shifts/
residents/
billing/
documents/
scheduling/
```

Examples for a SaaS invoicing tool:
```
invoices/
clients/
products/
payments/
reports/
templates/
```

### Step 3: For Each Domain Module, Answer the Required Engineering Questions

From Blueprint 01 — every module must answer:

```
What API endpoints are exposed?
What Events are emitted?
What Audit Logs are created?
What Metrics are recorded?
What Retention Policy applies?
What Cleanup Strategy exists?
Can it be feature flagged?
What permissions are required?
Does it require idempotency?
Does it emit a webhook?
What error codes does it introduce?
Is i18n handled?
Is the System Design Document updated?
```

### Step 4: Map Module Dependencies

Which modules depend on which:

```
billing → organizations, users
shifts → careplans, users, organizations
notifications → users, events
```

This determines build order.

### Output

```
docs/MODULE_PLAN.md
```

---

## Phase 2 — System Design Document (Initial Draft)

Before writing code, draft the SDD skeleton.

### What to Write Now

| SDD Section | Status |
|---|---|
| 1. Overview | Complete |
| 2. Architecture Overview | Complete (high-level diagram) |
| 3. Module Catalog | Skeleton (names + purposes only) |
| 4. Data Model | Draft (key entities, relationships) |
| 5. Event Catalog | Draft (known events listed) |
| 6. API Surface | Skeleton (endpoints listed, not detailed) |
| 7. Auth & Authorization | Complete (auth flow, roles, policies) |
| 8. Queue & Worker Architecture | Draft (queues listed) |
| 9. Scheduler & Background Jobs | Draft (jobs listed) |
| 10. AI Integration | Draft (if applicable) |
| 11. Third-Party Integrations | Complete (all integrations listed) |
| 12. Infrastructure Summary | Complete (hosting, topology) |
| 13. Observability | Draft |
| 14. Feature Flags | Empty (populated during build) |
| 15. Error Code Registry | Empty (populated during build) |
| 16. Security Posture | Draft |
| 17. Glossary | Complete |

### Output

```
docs/SYSTEM_DESIGN.md (initial draft)
```

---

## Phase 3 — Scaffold

Set up the entire project structure before writing business logic.

### Step 1: Monorepo Structure

```
<project>/

  apps/
    api/                    ← NestJS backend

  services/
    scheduler/              ← Dedicated scheduler service
    ai/                     ← AI Gateway (if applicable)

  packages/
    shared-types/           ← Shared TypeScript types
    shared-events/          ← Event definitions
    shared-utils/           ← Shared utilities
    shared-config/          ← Shared configuration
    shared-errors/          ← Central error code registry
    ui/                     ← Shared UI component library (if frontend)

  frontend/
    web/                    ← Next.js application

  infrastructure/
    docker/                 ← Dockerfiles per service
    nginx/                  ← NGINX config, error pages
    terraform/              ← IaC definitions
    grafana/                ← Dashboard JSON definitions
    prometheus/             ← Prometheus config
    scripts/                ← Operational scripts

  docs/
    PROJECT_BRIEF.md
    MODULE_PLAN.md
    SYSTEM_DESIGN.md
    architecture/
    api/
    development/
    operations/
    runbooks/
    security/
      threat-models/
    approved-libraries.md

  README.md
  ARCHITECTURE.md
  CONTRIBUTING.md
  CHANGELOG.md
  docker-compose.yml
  docker-compose.dev.yml
  .env.example
  .gitignore
  .pre-commit-config.yaml
```

### Step 2: Initialize Shared Packages

```
packages/shared-errors/codes.ts       ← Error code registry (start with AUTH, USER, ORG, RATE, VALID)
packages/shared-events/index.ts       ← Event name constants
packages/shared-types/index.ts        ← Base types (Pagination, ApiResponse, etc.)
packages/shared-config/index.ts       ← Environment config loader
```

### Step 3: Docker & Local Dev

```
docker-compose.dev.yml:
  - PostgreSQL
  - Redis
  - API (hot reload)
  - Frontend (hot reload)
  - Workers (hot reload)
  - NGINX (reverse proxy)
```

Every developer runs `docker-compose up` and has a working system.

### Step 4: CI/CD Pipeline (Skeleton)

From Blueprint 02:

```
.github/workflows/
  ci.yml:
    - Lint + Format
    - Unit Tests
    - Integration Tests
    - Security Scan (Snyk / Trivy)
    - Dependency Check
    - Secrets Scan (gitleaks)
    - Build
    - Docker Build
    - Push to ECR
    - Deploy

  deploy-staging.yml
  deploy-production.yml
```

### Step 5: NGINX Config

From Blueprint 02:

```
infrastructure/nginx/
  conf.d/default.conf    ← reverse proxy, SSL, compression, rate limiting
  error-pages/           ← 502.html, 503.html, 504.html, maintenance.html
```

Security headers included from day one.

### Step 6: Observability Skeleton

```
Every service exposes: /health, /ready, /version, /metrics
Prometheus config targets all services
Grafana dashboards: API, DB, Queue, Infrastructure (empty panels, wired up)
```

### Step 7: Pre-Commit Hooks

```
.pre-commit-config.yaml:
  - gitleaks (secrets detection)
  - lint
  - format
```

### Checklist Before Moving to Phase 4

- [ ] Monorepo structure created
- [ ] Shared packages initialized
- [ ] Docker Compose runs locally
- [ ] CI pipeline skeleton committed
- [ ] NGINX config with security headers
- [ ] Health/ready/version/metrics endpoints scaffolded
- [ ] Pre-commit hooks configured
- [ ] .env.example created (no real secrets)
- [ ] README.md updated with setup instructions
- [ ] CONTRIBUTING.md written

---

## Phase 4 — Build Core Modules

Build the foundation modules FIRST. These are required before any domain module.

### Build Order (Strict)

```
Step 1: Database Setup
  - Prisma schema initialized
  - Base models: User, Organization, Role, Permission
  - Soft delete middleware
  - Tenant scoping middleware (organization_id enforcement)
  - Migration pipeline working

Step 2: Auth Module
  - Email/password registration and login
  - JWT access token (15 min) + opaque refresh token
  - Refresh token rotation with reuse detection
  - Silent refresh
  - MFA architecture (TOTP ready, even if not enabled)
  - Rate limiting on auth endpoints (10 req/min)

Step 3: Users Module
  - CRUD operations
  - Profile management
  - Tenant-scoped queries
  - Events: user.created, user.updated, user.deleted

Step 4: Organizations Module
  - CRUD operations
  - Tenant settings
  - Events: organization.created, organization.updated

Step 5: Roles & Permissions Module
  - RBAC setup (Admin, Manager, default roles)
  - ABAC policy framework
  - Permission guards (decorators)
  - Tenant-scoped roles

Step 6: Audit Module
  - Audit log table
  - Audit middleware/interceptor
  - Records: who, what, when, where, before, after

Step 7: Events Module
  - Event bus setup (in-process for monolith)
  - Event log table
  - Event emission helpers
  - Retention policy enforcement

Step 8: Feature Flags Module
  - Flag types: global, tenant, user, environment
  - Flag evaluation service
  - Admin API for flag management

Step 9: Notifications Module (Skeleton)
  - Notification service architecture
  - Email queue setup (BullMQ)
  - Listener pattern: event → notification → channel dispatch

Step 10: File Service (Skeleton)
  - Presigned URL generation
  - Upload completion handler
  - File metadata storage

Step 11: Rate Limiting
  - @nestjs/throttler setup with Redis
  - Default tiers: global, auth, AI, upload
  - Per-tenant override capability

Step 12: Webhooks Module (Skeleton)
  - Webhook endpoint registration
  - HMAC-SHA256 signing
  - Delivery queue + retry logic

Step 13: Idempotency Middleware
  - Idempotency-Key header handling
  - Key storage table
  - 24-hour TTL

Step 14: Search (Skeleton)
  - PostgreSQL full-text search setup
  - Search service abstraction (swappable to OpenSearch later)
```

### After Each Core Module

- [ ] Unit tests written
- [ ] Integration tests written
- [ ] Events emitted
- [ ] Audit logs created
- [ ] Error codes registered in shared-errors
- [ ] API documented (Swagger)
- [ ] SDD Module Catalog updated

### Checklist Before Moving to Phase 5

- [ ] All 14 core modules built or skeleton in place
- [ ] Auth flow working end-to-end
- [ ] Tenant isolation enforced and tested
- [ ] Event bus operational
- [ ] Audit logging captures all core actions
- [ ] Feature flags evaluating correctly
- [ ] Rate limiting active
- [ ] CI pipeline passing all checks

---

## Phase 5 — Build Domain Modules

Now build the business-specific modules.

### Execution Rule

Build ONE module at a time. Each module follows this sequence:

```
1. Define
   - API contract (endpoints, DTOs, permissions)
   - Events (names, payloads, consumers)
   - Database schema (tables, indexes, relationships)
   - Error codes
   - Feature flags needed

2. Build
   - Prisma schema update + migration
   - Repository layer
   - Service layer (business logic)
   - Controller layer (API endpoints)
   - Event emissions
   - Audit log integration
   - Rate limiting decorators
   - Feature flag checks
   - Idempotency (if required)

3. Test
   - Unit tests (service layer, 80% coverage minimum)
   - Integration tests (full API request → response)
   - IDOR tests (tenant isolation verification)
   - Edge case tests

4. Document
   - Swagger annotations
   - Error codes added to registry
   - SDD Module Catalog entry updated
   - SDD Event Catalog updated
   - SDD Data Model updated

5. Review
   - PR with linked ticket
   - Passing CI
   - Peer review
   - Security check (new endpoints reviewed for IDOR, mass assignment)
```

### Module Dependency Rule

Never build a module before its dependencies are ready:

```
If billing depends on organizations and users → build organizations and users first
If shifts depends on careplans and users → build careplans first
```

Follow the dependency map from Phase 1.

---

## Phase 6 — Build Frontend

Start frontend AFTER core backend modules are stable.

### Execution Sequence

```
Step 1: Scaffold
  - Next.js project with feature-based folder structure
  - Theme setup (tailwind.config.ts, CSS variables, design tokens)
  - API client (services/api/client.ts) with auth headers, retries, error normalization
  - Auth flow (login, refresh mutex, MFA)
  - Feature flag hook (useFeatureFlag)
  - Error boundary hierarchy (Global → Feature → Component)
  - i18n setup (next-intl, default locale en-US)
  - Analytics service abstraction

Step 2: Design System
  - packages/ui/ — shared components
  - Base components: Button, Input, Select, Modal, Toast, Table, Form
  - Storybook setup with all base components
  - Accessibility tests (jest-axe) on every component

Step 3: Core Pages
  - Login / Register / MFA
  - Dashboard (skeleton)
  - User profile / settings
  - Organization settings (admin)
  - Feature flag admin (if needed)

Step 4: Domain Features
  - One feature at a time
  - Each feature: page → components → API hooks (React Query) → forms (Yup) → tests
  - Feature flag wrapped
  - i18n strings externalized
  - Analytics events tracked
  - Error states handled (loading, empty, error, success)

Step 5: Realtime (If Applicable)
  - WebSocket connection with reconnect logic
  - Event subscriptions
  - Presence / notifications
  - Stale event handling

Step 6: Upload Flows
  - Presigned URL integration
  - Multipart upload for large files
  - Progress tracking, retry, cancel

Step 7: Performance
  - Lazy loading (routes, heavy components)
  - Image optimization (ResponsiveImage component)
  - CDN URL helper
  - Bundle size check (< 250KB gzipped initial)
  - Lighthouse CI (Performance 85+, Accessibility 90+)
```

### After Each Frontend Feature

- [ ] Responsive (mobile + tablet + desktop)
- [ ] Accessible (WCAG 2.2 AA, axe test passes)
- [ ] Feature flagged
- [ ] Loading, empty, and error states
- [ ] Forms validated and sanitized
- [ ] i18n strings externalized
- [ ] Analytics events tracked
- [ ] Component tests written
- [ ] Storybook story added (if shared component)
- [ ] SDD updated

---

## Phase 7 — Build Workers & Scheduler

### Workers

For each queue defined in Phase 1:

```
1. Create worker service (services/worker-<name>/)
2. Dockerfile (multi-stage, non-root)
3. Queue consumer logic
4. Retry policy + exponential backoff
5. Dead Letter Queue handling
6. Health/ready/metrics endpoints
7. Tests
8. Add to docker-compose
9. Add to CI/CD pipeline
```

### Scheduler

```
1. Create scheduler service (services/scheduler/)
2. Define all scheduled jobs:
   - cleanup.expired-sessions
   - cleanup.old-tokens
   - cleanup.temp-files
   - cleanup.soft-deleted-records
   - retention.logs
   - retention.events
   - retention.notifications
   - backup.database
   - backup.verify
   - reconcile.webhooks
   - report.daily (if applicable)
3. Each job: implementation, logging, alerting on failure
4. Tests
5. Add to docker-compose
6. Add to CI/CD pipeline
```

### AI Gateway (If Applicable)

```
1. Create AI service (services/ai/)
2. Provider abstraction (OpenAI / Anthropic / Gemini)
3. Prompt template storage and versioning
4. Request/response logging with PII redaction
5. Rate limiting and quota enforcement
6. Cost tracking per feature
7. Response schema validation
8. Fallback/failover logic
9. Health/ready/metrics endpoints
10. Tests
```

---

## Phase 8 — Harden

Before any real traffic.

### Security

From Blueprint 06:

```
- [ ] IDOR testing on every API endpoint (manual)
- [ ] Mass assignment testing on every mutation endpoint
- [ ] JWT attack testing (alg:none, weak secret, expiry, key confusion)
- [ ] Rate limiting verified (hit limits, confirm 429 response)
- [ ] Tenant isolation verified (cross-tenant access attempt)
- [ ] SSRF testing on any URL-accepting endpoints
- [ ] Privilege escalation testing (low-priv user → admin actions)
- [ ] Secrets scan on full git history (truffleHog)
- [ ] Container image scan (Trivy)
- [ ] Cloud misconfiguration scan (Prowler / ScoutSuite)
- [ ] Dependency vulnerability scan (Snyk)
- [ ] OWASP ZAP scan on staging
- [ ] Threat models documented for key features
```

### Performance

```
- [ ] Load test critical endpoints (k6 / Locust)
- [ ] Database query performance verified (no N+1, proper indexes)
- [ ] Connection pool behavior under load tested
- [ ] CDN serving media correctly
- [ ] Frontend Lighthouse scores meeting budget
- [ ] Bundle size within limits
```

### Observability

```
- [ ] All dashboards populated with real data (API, DB, Queue, Infra)
- [ ] Alerts configured and tested (trigger a test alert)
- [ ] Log retention policies active
- [ ] Health checks working on all services
- [ ] Tracing working end-to-end (request → service → DB → response)
```

### Runbooks

From Blueprint 01:

```
- [ ] docs/runbooks/deployment.md
- [ ] docs/runbooks/rollback.md
- [ ] docs/runbooks/database-backup.md
- [ ] docs/runbooks/database-recovery.md
- [ ] docs/runbooks/ssl-renewal.md
- [ ] docs/runbooks/worker-scaling.md
- [ ] docs/runbooks/incident-response.md
- [ ] docs/runbooks/post-mortem-template.md
- [ ] docs/runbooks/on-call.md
- [ ] docs/runbooks/feature-flag-emergency.md
```

---

## Phase 9 — Deploy

### Staging Deployment

```
1. Deploy all services to staging
2. Run full smoke test suite
3. Run E2E tests (Playwright)
4. Verify all health/ready endpoints
5. Verify observability dashboards show data
6. QA team walkthrough of core flows
7. Security scan on staging environment
```

### Production Deployment

```
1. Final SDD review — is it complete and accurate?
2. Runbooks reviewed and accessible
3. On-call rotation defined
4. Incident response process confirmed
5. Deploy with zero downtime (rolling update)
6. Smoke tests pass
7. Health checks green
8. Monitor dashboards for 30 minutes post-deploy
9. Customer communication ready (if applicable)
```

---

## Phase 10 — Post-Launch

### First Week

```
- Monitor error rates and latency daily
- Review audit logs for unexpected patterns
- Check DLQ counts (should be near zero)
- Verify backup jobs running successfully
- Confirm backup restore test passes
```

### First Month

```
- Monthly cost review
- Performance baseline established
- Security scan (Prowler / ZAP)
- Dependency update cycle started (Dependabot PRs reviewed)
- SDD reviewed for accuracy after real-world usage
```

### Ongoing

```
- Weekly: dependency scan, cloud misconfiguration scan
- Monthly: cost review, SDD refresh
- Quarterly: phishing simulation, security review
- Bi-annual: full internal penetration test
- Annual: external penetration test + red team exercise
```

---

## Quick Reference: Phase Checklist

| Phase | Deliverable | Gate |
|---|---|---|
| 0 — Define | PROJECT_BRIEF.md | Scope approved |
| 1 — Plan Modules | MODULE_PLAN.md | All modules listed, questions answered |
| 2 — Design | SYSTEM_DESIGN.md (draft) | SDD skeleton reviewed |
| 3 — Scaffold | Monorepo + Docker + CI | `docker-compose up` works, CI green |
| 4 — Core Modules | 14 core modules | Auth + tenancy + events working |
| 5 — Domain Modules | Business features | All features tested + documented |
| 6 — Frontend | Web application | Responsive, accessible, performant |
| 7 — Workers & Scheduler | Background processing | Queues processing, scheduler running |
| 8 — Harden | Security + performance | All checklists green |
| 9 — Deploy | Production live | Smoke tests pass, dashboards green |
| 10 — Post-Launch | Operational maturity | Monitoring, backups, on-call active |

---

## Rules

- **Never skip a phase.** Phase 0 through 3 feel slow but prevent weeks of rework later.
- **Never build domain modules before core modules.** Auth, tenancy, events, and audit are the foundation.
- **Never deploy without runbooks.** If you can't recover from a failure, you're not ready to deploy.
- **One module at a time.** Parallel module development causes integration chaos.
- **SDD stays current.** If the SDD doesn't match the code, the SDD is wrong — fix it immediately.
- **Definition of Done is non-negotiable.** A feature without tests, events, audit logs, and documentation is not done — it's a liability.
