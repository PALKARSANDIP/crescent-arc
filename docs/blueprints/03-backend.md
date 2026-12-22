# Engineering Blueprint v1.1
# 03 — Backend Blueprint

> **Version:** 1.1 — Adds API deprecation handling, rate limiting, idempotency standard, error code registry, health check detail, and soft-delete lifecycle.

---

## Purpose

Defines:
- Architecture, Modules, APIs
- Database, Events, Queues, Workers, Scheduler
- Authentication, Authorization, Auditing
- Multi-Tenancy, AI Integration
- Feature Flags, Rate Limiting, Idempotency
- Error Standards, Testing

This blueprint supports:

```
1 Developer → 10 Developers → 50 Developers
```

without requiring a rewrite.

---

## Core Backend Principles

### Modular Monolith First

Default architecture: **Modular Monolith**

Never start with microservices. Each module must be independently extractable later.

---

### Domain Driven Design

Modules represent business domains.

Good:
```
users / organizations / billing / notifications
careplans / shifts / documents / audit
```

Bad (at root level):
```
controllers / services / repositories
```

---

### Event Driven By Default

Every significant business action emits an event.

```
user.created       user.updated
organization.created
shift.started      shift.completed
invoice.paid
document.uploaded
```

---

### Feature Flag Ready

Every new feature capable of:
```
Enabled / Disabled / Gradual Rollout / Tenant Rollout / User Rollout
```

without redeployment.

---

## Recommended Stack

| Concern | Technology |
|---|---|
| Framework | NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Cache | Redis |
| Queue | BullMQ |
| Realtime | Socket.IO |
| Validation | Zod |
| Rate Limiting | @nestjs/throttler |
| API Docs | OpenAPI / Swagger |

---

## Monorepo Structure

```
apps/
  api/

services/
  scheduler/
  ai/
  video/
  notifications/

packages/
  shared-types/
  shared-events/
  shared-utils/
  shared-config/
  shared-errors/       ← central error code registry
```

---

## Core Modules

Present in almost every application:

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

---

## Standard Module Structure

```
users/
  controllers/
  services/
  repositories/
  dtos/
  validators/
  events/
  listeners/
  policies/
  tests/
```

**Forbidden:** god classes with 5000+ lines in a single service file. No exceptions.

---

## API Standards

### Versioning

Mandatory from day one:

```
/api/v1
```

### Deprecation Headers

When a version is deprecated, all responses from that version must include:

```
Deprecation: true
Sunset: Sat, 31 Dec 2025 23:59:59 GMT
Link: <https://docs.yourdomain.com/api/migration-v1-to-v2>; rel="deprecation"
```

Implement via NestJS middleware applied per-version router. Deprecation status stored in config, not hardcoded.

### API Response Standard

Success:
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "USER_001",
    "message": "User not found."
  }
}
```

Note: `code` must always reference the central error code registry in `packages/shared-errors`.

### Pagination Standard

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

### Filtering Standard

```
?status=active&search=john&sort=name&order=asc
```

---

## Error Code Registry

All error codes defined in `packages/shared-errors/codes.ts`.

Format: `DOMAIN_CODE`

```
AUTH_001  Invalid credentials
AUTH_002  MFA required
AUTH_003  Token expired
AUTH_004  Refresh token invalid
USER_001  User not found
USER_002  Email already in use
ORG_001   Organization not found
ORG_002   User not member of organization
BILLING_001  Payment failed
BILLING_002  Subscription expired
SHIFT_001  Shift already started
SHIFT_002  Caregiver not assigned to shift
FILE_001   File too large
FILE_002   File type not allowed
RATE_001   Rate limit exceeded
VALID_001  Validation failed
```

Rules:
- New codes require a PR to `shared-errors` — never invent inline codes
- Frontend maps codes to user-facing messages in `/messages/errors/<locale>.json`
- Never send raw stack traces or DB errors to the client

---

## Rate Limiting Standards

Implemented via `@nestjs/throttler` with Redis store.

### Default Limits

```typescript
ThrottlerModule.forRoot([
  { name: 'global', ttl: 60000, limit: 1000 },      // 1000 req/min per user
  { name: 'auth', ttl: 60000, limit: 10 },           // 10 req/min on auth endpoints
  { name: 'ai', ttl: 60000, limit: 60 },             // 60 req/min on AI endpoints
  { name: 'upload', ttl: 60000, limit: 20 },         // 20 req/min on upload endpoints
])
```

### Per-Tenant Override

Tenant rate limit config stored in feature flags / tenant settings.

Enterprise tenants can have elevated limits stored in `organization_settings`.

### Rate Limit Response

HTTP 429 with headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 0
X-RateLimit-Reset: <unix timestamp>
Retry-After: 60
```

Error code: `RATE_001`

---

## Idempotency Standard

### When to Use

Required on:
- Payment / billing operations
- Shift state changes
- Care plan submissions
- Any operation where duplicate execution causes harm

### Implementation

Controller reads `Idempotency-Key` header. Middleware checks against `idempotency_keys` table before passing to service.

```typescript
// Middleware checks key → if exists, return stored response
// Service processes → stores result keyed by (key, endpoint, organization_id)
// TTL: 24 hours
```

Table:
```sql
idempotency_keys (
  key             VARCHAR PRIMARY KEY,
  endpoint        VARCHAR NOT NULL,
  organization_id UUID NOT NULL,
  response_status INTEGER,
  response_body   JSONB,
  created_at      TIMESTAMP,
  expires_at      TIMESTAMP
)
```

---

## Authentication Standards

Mandatory:
```
Email / Password
```

Optional (OIDC-ready):
```
Google / Microsoft / Apple / OIDC / SAML
```

### MFA

Architecture must support from day one:
```
TOTP (Google Authenticator / Authy)
Email OTP
SMS OTP
```

Even if not initially enabled for all tenants.

### Token Standards

- Access token: JWT, short-lived (15 min)
- Refresh token: opaque, stored in DB, rotated on use
- Refresh token rotation: detect reuse, revoke entire family
- Silent refresh: handled without user action

---

## Authorization Standards

### RBAC (Role-Based Access Control)

Examples:
```
Admin / Manager / Caregiver / Resident / Family
```

Roles defined per organization (tenant-scoped).

### ABAC (Attribute-Based Access Control)

Example:
```
Caregiver → can access → only their assigned Residents and Shifts
```

Policies implemented in `<module>/policies/` using guard decorators.

---

## Multi-Tenancy Standards

Every SaaS system assumes tenancy.

Mandatory field on every tenant-scoped table:
```sql
organization_id UUID NOT NULL
```

### Tenant Isolation

- Every query must be tenant-scoped
- Never trust frontend-provided `organization_id` — always read from the authenticated session
- Prisma middleware to enforce `organization_id` on all queries

---

## Health Check Standard

`/health` — liveness (is the process alive?)

`/ready` — readiness (is it safe to route traffic here?)

`/ready` must check:
```
PostgreSQL: SELECT 1
Redis: PING
Queue: BullMQ connection
External dependencies: per-service
```

Response format:
```json
{
  "status": "ok",
  "checks": {
    "database": "ok",
    "redis": "ok",
    "queue": "ok"
  },
  "version": "1.2.3",
  "environment": "production"
}
```

HTTP 200 = healthy. HTTP 503 = unhealthy. Unhealthy services are not routed traffic.

---

## Database Standards

### PostgreSQL First

No additional databases without team review and justification.

### ORM: Prisma

- Schema-first with `schema.prisma`
- Prisma Client for type-safe queries
- Prisma Migrate for schema migrations

### Query Standards

Forbidden:
```sql
SELECT *
```

Forbidden:
```
N+1 queries (use include / joins, not nested loops)
```

### Index Standards

Every table documents:
```
Primary Index
Unique Indexes
Foreign Key Indexes (mandatory — Prisma does NOT auto-create these)
Search Indexes (GIN for full-text, BTREE for exact match)
Composite Indexes (for common filter combinations)
```

### Migration Standards

```
Forward-only (no down migrations in production)
Immutable (never edit a committed migration)
Version controlled (every migration in git)
Reviewed in PR (data migrations reviewed by senior engineer)
```

### Soft Delete Standards

Defined globally via Prisma middleware:
```
deleted_at  TIMESTAMP NULL
deleted_by  UUID NULL (references users.id)
```

### Soft Delete → Hard Delete Lifecycle

Soft-deleted records are not truly gone. The scheduler service runs a `cleanup.hard-delete` job that:

- Reads retention policy per entity type (configurable)
- Hard-deletes records where `deleted_at < NOW() - retention_interval`
- Logs the deletion to audit log before executing

Default retention after soft delete:
```
Users:          90 days
Organizations:  180 days
Audit logs:     Never hard-deleted (archive to cold storage)
Documents:      Per document retention policy
```

---

## Event Architecture

### Event Naming

```
domain.action
```

### Event Categories

**Domain Events** — internal:
```
user.created / shift.completed / careplan.updated
```

**Integration Events** — external consumers:
```
invoice.paid / document.uploaded
```

Used by webhooks and external systems.

### Event Log Table

Mandatory:
```sql
event_log (
  id           UUID PRIMARY KEY,
  event_name   VARCHAR NOT NULL,
  entity_type  VARCHAR NOT NULL,
  entity_id    UUID NOT NULL,
  organization_id UUID NOT NULL,
  actor_id     UUID,
  payload      JSONB,
  created_at   TIMESTAMP NOT NULL
)
```

### Retention Policy

Event logs retained per the Data Lifecycle policy:
- Standard events: 90 days in primary, then archive
- Audit-critical events: 1 year minimum (7 years for healthcare)

---

## Audit Standards

Every critical action records:

```
Who   → user_id, organization_id, IP, user_agent
What  → event_name, entity_type, entity_id
When  → timestamp
Where → IP address
Before → old_value (JSONB)
After  → new_value (JSONB)
```

---

## Queue Architecture

Dedicated queues per concern:

```
email / notifications / pdf / imports / exports / video / ai / cleanup / webhooks
```

Every queue:
```
Retries (per-queue configurable)
Exponential backoff
Dead Letter Queue (DLQ)
Monitoring dashboard
Alert on DLQ growth
```

---

## Worker Standards

Separate worker processes:

```
worker-email
worker-ai
worker-video
worker-pdf
worker-import
worker-export
worker-webhook
```

Workers run independently and can be scaled horizontally without touching the API.

---

## Scheduler Standards

Dedicated service at `services/scheduler/`.

Never use `cron.schedule(...)` scattered inside modules.

Standard jobs:
```
cleanup.expired-sessions
cleanup.old-tokens
cleanup.temp-files
cleanup.soft-deleted-records    ← hard delete after retention window
retention.logs
retention.events
retention.notifications
backup.database
backup.verify
reconcile.stripe
reconcile.webhooks
report.daily
report.weekly
```

---

## File Management Standards

All uploads through the **File Service**.

Never call storage APIs directly from business modules.

File metadata:
```
id
organization_id
uploaded_by
original_filename
storage_key
mime_type
size_bytes
retention_policy
archive_at
delete_at
created_at
```

---

## Notification Architecture

Single notification service. All channels:

```
Email / SMS / Push / Web Push / In-App
```

Never call `sendEmail()` inside business modules.

Pattern:
```
Business module emits event (e.g., user.created)
↓
Notification listener handles event
↓
Notification service dispatches to correct channel(s)
```

---

## Search Architecture

```
Phase 1: PostgreSQL full-text search (TSVECTOR)
Phase 2: OpenSearch (zero business code changes — swap at infrastructure level)
```

---

## AI Integration (Brief)

Never:
```
Module → OpenAI / Anthropic directly
```

Always:
```
Module → AI Gateway → Provider
```

Requirements:
- Validate AI responses against schemas before accepting
- Emit events for AI-driven actions
- Feature-flag all AI capabilities
- Store prompt_id + prompt_version alongside any persisted AI output
- Track cost/token metadata per request

---

## Observability Standards

Every request generates:
```
request_id
trace_id
user_id        (when authenticated)
organization_id (when applicable)
```

Every feature records:
```
Metrics (Prometheus counters / histograms)
Logs (structured JSON)
Events (event_log)
Audit (audit_log)
```

---

## Testing Standards

Required:

### Unit Tests
Business logic in isolation. Mock external dependencies.

### Integration Tests
Database + API. Use test database. Test full request → response cycle.

### E2E Tests
Critical user flows. Cypress or Playwright.

### Smoke Tests
Post-deployment. Verify critical endpoints respond correctly.

### Coverage Target
- Unit: 80% minimum for service layer
- Integration: all API endpoints covered
- E2E: all critical user journeys covered

---

## Healthcare Readiness

For healthcare projects, support from the beginning:

- Audit logs (who accessed what, when)
- Consent tracking (patient consent per operation)
- PHI segregation (clearly marked PHI fields, restricted access)
- Data retention policies (HIPAA minimums)
- Access tracking (every read of PHI recorded)
- Breach detection (alert on bulk PHI access)

---

## Feature Flag Architecture

Dedicated module.

Support:
```
Global Flags / Tenant Flags / User Flags / Environment Flags
```

Use cases:
```
Beta Features / Canary Releases / Emergency Disable / A/B Testing
```

---

## Feature Workflow Standard

Every feature defines before implementation:

```
API Contract
Permissions Required
Events Emitted
Audit Logs Created
Metrics Recorded
Retention Policy
Feature Flag (if applicable)
Error Codes Introduced
Idempotency Required?
Webhook Emitted?
```

---

## Backend Definition of Done

A feature is **not complete** until it has:

- [ ] API endpoints implemented
- [ ] Input validation (DTOs + Zod)
- [ ] Permissions enforced
- [ ] Events emitted
- [ ] Audit logs written
- [ ] Rate limiting applied
- [ ] Idempotency (if required)
- [ ] Error codes registered
- [ ] Metrics instrumented
- [ ] Tests (unit + integration)
- [ ] API documentation (Swagger)
- [ ] Retention policy defined
- [ ] Feature flag (if applicable)
- [ ] Soft-delete lifecycle defined (if entity)
- [ ] System Design Document (SDD) updated