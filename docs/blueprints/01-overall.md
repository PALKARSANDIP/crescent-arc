# Engineering Blueprint v1.1
# 01 — Overall Blueprint

> **Authority:** This is the highest-authority document. Every other blueprint derives from it.  
> **Version:** 1.3 — Adds Project Kickoff & Execution Playbook (Blueprint 07). Previous: System Design Document (SDD) standard, API deprecation policy, webhook standards, i18n, dependency management, incident response, and accessibility enhancements.

> **Blueprint Index:**
> - 01 — Overall Blueprint (this document)
> - 02 — Infrastructure Blueprint
> - 03 — Backend Blueprint
> - 04 — Frontend Blueprint
> - 05 — AI Development Blueprint
> - 06 — Security Testing & Offensive Security
> - 07 — Project Kickoff & Execution Playbook

---

## Core Principles

### Accessibility First

Every system must target **WCAG 2.2 AA**.

Requirements:
- Keyboard navigation
- Screen reader support
- Proper focus management
- Semantic HTML
- Color contrast compliance
- Accessible forms
- Captions / transcripts where applicable
- Error messages must be programmatically associated with form fields
- Focus visible at all times (no outline: none without replacement)

---

### Security First

Requirements:
- MFA Ready
- RBAC + ABAC
- Audit Logging
- Rate Limiting (per-user, per-tenant, per-endpoint)
- Encryption at Rest
- Encryption in Transit (TLS 1.2 minimum, TLS 1.3 preferred)
- Secrets Management (never in source code)
- Dependency Scanning (automated)
- OWASP Compliance
- Input validation on every API boundary
- Output encoding to prevent XSS

---

### Performance First

Requirements:
- Fast page loads (LCP < 2.5s)
- Fast API responses (P95 < 500ms target)
- Optimized queries (no N+1, no SELECT *)
- Proper indexing on all foreign keys and search fields
- Efficient caching at every layer

Performance is a feature, not an afterthought.

---

### Realtime Ready

Architecture must support future:
- Chat
- Notifications
- Presence
- Realtime updates
- Collaboration

without redesign.

---

### Observability First

Every service must expose:

```
/health
/ready
/metrics
/version
```

Every request generates:
- `request_id`
- `trace_id`
- `user_id` (when authenticated)
- `organization_id` (when applicable)

---

### Event Driven By Default

Every significant business action emits an event.

Event naming:

```
domain.action
```

Good:
```
user.created
shift.started
careplan.created
invoice.paid
document.uploaded
```

Bad (these are commands, not events):
```
sendEmail
createAudit
notifyUser
```

Events describe facts. Facts are immutable.

---

### Configuration Over Code

Infrastructure evolution through configuration, not code changes.

Examples:
```
Primary DB     → Read Replica    (config only)
S3             → CDN             (config only)
Single Worker  → Worker Pool     (config only)
Single API     → Multiple Instances (config only)
```

---

### AI Ready

Every application must be designed so AI can be added without redesign.

Requirements:
- Searchable, structured data
- Full event history
- Metadata standards on all entities
- AI Gateway abstraction (never call providers directly)

---

### Cloud Native

Every application must run identically across:

```
local → dev → qa → staging → production
```

No architecture changes between environments. Only configuration changes.

---

## Development Philosophy

### Modular Monolith First

Default:

```
Modular Monolith
```

Not microservices. Any module must be independently extractable into a service within 2 weeks without a full rewrite.

---

### Domain Driven Design

Modules organized around business domains, not technical layers.

Good:
```
users / organizations / billing / notifications / careplans / shifts / audit
```

Bad:
```
controllers / services / repositories  (at the root level)
```

---

### API First

Every feature defines its contract before implementation:

```
API Contract
Events
Permissions
Metrics
Audit Logs
Retention Policy
```

---

## Workload Classification

| Workload         | Location          |
| ---------------- | ----------------- |
| CRUD             | API               |
| Search           | API               |
| Email            | Queue Worker      |
| Notifications    | Queue Worker      |
| PDF Generation   | Worker            |
| Imports          | Worker            |
| Exports          | Worker            |
| AI Processing    | AI Worker         |
| Video Processing | Media Worker      |
| Scheduled Tasks  | Scheduler Service |

---

## API Versioning & Deprecation Policy

### Versioning

All APIs are versioned from day one:

```
/api/v1
/api/v2
```

### Deprecation Lifecycle

Every API version goes through four stages:

```
Active → Deprecated → Sunset → Retired
```

Rules:
- Minimum **6-month** notice before a version is retired (12 months preferred for public APIs)
- On deprecation, all responses from that version must include:
  ```
  Deprecation: true
  Sunset: <RFC 7231 date>
  ```
- Publish a migration guide alongside any new major version
- Monitor traffic on deprecated versions; reach out to high-usage consumers directly before retirement

### Breaking vs Non-Breaking Changes

Non-breaking (allowed without version bump):
- Adding new fields to responses
- Adding new optional request parameters
- Adding new endpoints

Breaking (require new version):
- Removing or renaming fields
- Changing field types
- Removing endpoints
- Changing authentication behavior

---

## Webhook Standards

All outbound webhooks must follow this standard.

### Payload Format

Mirrors the API response standard:

```json
{
  "id": "evt_01HXYZ",
  "event": "invoice.paid",
  "timestamp": "2025-01-01T00:00:00Z",
  "organization_id": "org_123",
  "data": {}
}
```

### Security

Every webhook delivery must include an **HMAC-SHA256 signature**:

```
X-Webhook-Signature: sha256=<hmac>
```

Consumers must verify this signature before processing. The signing secret is unique per webhook endpoint and rotatable.

### Reliability

- Delivery timeout: 30 seconds
- Retry policy: exponential backoff — 1m, 5m, 30m, 2h, 8h (5 attempts total)
- After 5 failures: mark endpoint as failed, notify tenant, stop delivery
- All delivery attempts logged with status, response code, and response body

### Idempotency

Every webhook event carries a unique `id`. Consumers must implement idempotency using this ID (store processed IDs, skip duplicates).

### Webhook Event Log

Table `webhook_deliveries`:

```
id
webhook_endpoint_id
event_id
event_name
payload
status (pending / delivered / failed)
attempt_count
last_attempted_at
response_code
response_body
created_at
```

---

## Idempotency Standard

All state-changing API operations that could be retried must support idempotency.

### Required Endpoints

- Payment / billing operations
- Shift creation / completion
- Care plan submissions
- Any operation where duplicate execution causes real-world harm

### Implementation

Client sends:
```
Idempotency-Key: <uuid>
```

Server behavior:
- First request: process normally, store result keyed to `Idempotency-Key`
- Duplicate request (same key, same endpoint): return stored result without reprocessing
- TTL: 24 hours

Store idempotency records in:
```
idempotency_keys table:
  key
  endpoint
  organization_id
  response_status
  response_body
  created_at
  expires_at
```

---

## Error Code Registry

All API error codes must be defined in a central registry.

Format:
```
<DOMAIN>_<CODE>
```

Examples:
```
AUTH_001 — Invalid credentials
AUTH_002 — MFA required
AUTH_003 — Token expired
USER_001 — User not found
USER_002 — Email already in use
BILLING_001 — Payment failed
BILLING_002 — Subscription expired
SHIFT_001 — Shift already started
SHIFT_002 — Caregiver not assigned
```

Rules:
- The registry is the single source of truth (maintained in `packages/shared-types/errors`)
- Frontend maps these codes to user-facing messages (never render raw backend error text)
- New error codes require a PR to the registry — never invent ad-hoc codes

---

## Feature Flag Standards

Every feature must answer:

```
Can this be feature flagged?
```

Types:
```
Global Flag
Tenant Flag
User Flag
Environment Flag
```

Examples:
```
AI Chat        → Tenant Flag
New Dashboard  → User Flag (gradual rollout)
SMS Support    → Global Flag
Beta Feature   → Environment Flag (staging only)
```

**Deploy ≠ Release.** Code can be merged and deployed behind a flag without being live.

---

## Event Standards

Every feature defines:

```
Event Name       (domain.action)
Event Payload    (schema)
Event Consumers  (who subscribes)
Retention Policy (how long stored)
```

---

## Audit Standards

Every critical action records:

```
Who     (user_id, organization_id)
What    (event name, entity type, entity id)
When    (timestamp)
Where   (IP, user agent)
Before  (old value)
After   (new value)
```

---

## Internationalization (i18n) Standard

All user-facing applications must be i18n-ready from the start.

Requirements:
- All user-facing strings externalized (never hardcoded in components)
- Dates, times, and currencies formatted by locale
- RTL layout support considered in design system
- Locale stored per user and per organization
- Default locale: `en-US`

Implementation:
- Backend: locale-aware formatting utilities in `packages/shared-utils/i18n`
- Frontend: `next-intl` or equivalent, all strings in `/messages/<locale>.json`
- API: responses use ISO formats (ISO 8601 dates, ISO 4217 currency codes) — formatting is always a frontend concern

---

## Dependency Management Standard

### Third-Party Libraries

Before adding a new dependency:
1. Check if existing approved libraries already cover the need
2. Evaluate: maintenance status, license, bundle size, security history
3. Add to approved list or get team review for exceptions

### Automated Scanning

Mandatory CI checks:
- **Vulnerability scanning**: Dependabot or Snyk on every PR
- **License compliance**: No GPL-licensed packages in commercial products without legal review
- **Outdated packages**: Weekly automated report

### Approved Library Categories

Maintained in `docs/approved-libraries.md` per domain:
- Validation, ORM, queue, cache, auth, HTTP, testing, UI components

---

## Data Lifecycle Standards

Every table, event, file, log, and metric must define:

```
Creation     → when it is created
Retention    → how long it is kept in primary storage
Archive      → when moved to cold storage (if applicable)
Deletion     → when hard-deleted
Recovery     → how it can be recovered after deletion
```

Soft deletes are the default. Hard deletes require a scheduler job with a configurable retention window.

---

## Release Philosophy

- CI/CD only — no manual deployments
- No direct production changes
- Feature flags for every significant change
- Zero downtime deployments
- Automated rollback on health check failure

---

## Git Standards

```
main
feature/*
bugfix/*
hotfix/*
```

- Short-lived branches (< 2 days preferred)
- No long-running feature branches
- Rebase before merge, squash for noisy histories

---

## Pull Request Standards

Every PR requires:
- Linked ticket
- Passing CI (lint, tests, security scan)
- Tests (unit + integration where applicable)
- Peer review (at least 1 approval)
- Release notes if the change affects external behavior

---

## Incident Response Standard

### Severity Levels

| Level | Definition | Response Time | Example |
|-------|-----------|---------------|---------|
| P0 | Complete service outage | 15 minutes | API down, DB down |
| P1 | Major feature broken, data risk | 1 hour | Auth failing, payments broken |
| P2 | Significant degradation | 4 hours | Slow API, queue backup |
| P3 | Minor issue, workaround available | Next business day | UI bug, single-tenant issue |

### On-Call

- On-call rotation defined and documented in `docs/operations/on-call.md`
- Primary and secondary on-call per rotation
- Escalation path documented for every severity level

### Response Process

```
Alert fires
↓
On-call acknowledges (within SLA)
↓
Assess severity, declare P-level
↓
Begin mitigation (rollback / feature flag / hotfix)
↓
Customer communication (for P0/P1 if tenant-visible)
↓
Resolution
↓
Post-mortem (within 48 hours for P0, 5 days for P1)
```

### Post-Mortem Standard

- Blameless — focus on systems, not people
- Written document: timeline, root cause, impact, action items
- Action items tracked with owners and due dates
- Template in `docs/runbooks/post-mortem-template.md`

### Customer Communication Template

For P0/P1 incidents, communicate via status page within 15 minutes of confirmation:

```
[Status: Investigating / Identified / Monitoring / Resolved]
We are aware of an issue affecting [feature].
[Impact description.]
We are actively investigating and will provide an update in [X] minutes.
```

---

## Documentation Standards

Repository root:
```
README.md
ARCHITECTURE.md
CONTRIBUTING.md
CHANGELOG.md
```

Documentation folder:
```
docs/

  architecture/
  api/
  development/
  operations/
  runbooks/
  approved-libraries.md
```

Runbooks (mandatory):
```
deployment.md
rollback.md
database-backup.md
database-recovery.md
ssl-renewal.md
worker-scaling.md
incident-response.md
post-mortem-template.md
on-call.md
feature-flag-emergency.md
```

---

## System Design Document (SDD) Standard

Every project MUST maintain a single, unified **System Design Document** (`docs/SYSTEM_DESIGN.md`).

This is the one document a developer, stakeholder, or auditor reads to understand the entire system — without reading the code.

### Purpose

Fragmented documentation (README, Swagger, runbooks, architecture notes) serves individual needs but fails to give a complete picture. The SDD is the **single source of truth** for what the system is, how it works, and why it was built that way.

### When to Create

- At project inception — initial skeleton created alongside the first module
- Before the first deployment to any shared environment

### When to Update

- Every new module or feature added
- Every new integration (internal or third-party)
- Every schema change (new tables, new relationships)
- Every new queue, worker, or scheduled job
- Every new event added to the event catalog
- Every new error code registered
- Every feature flag introduced

**Rule:** A feature is not complete unless the SDD is updated to reflect it.

### Required Sections

```
# <Project Name> — System Design Document

## 1. Overview
## 2. Architecture Overview
## 3. Module Catalog
## 4. Data Model
## 5. Event Catalog
## 6. API Surface
## 7. Authentication & Authorization
## 8. Queue & Worker Architecture
## 9. Scheduler & Background Jobs
## 10. AI Integration
## 11. Third-Party Integrations
## 12. Infrastructure Summary
## 13. Observability
## 14. Feature Flags
## 15. Error Code Registry
## 16. Security Posture
## 17. Glossary
```

### Rules

- The SDD lives at `docs/SYSTEM_DESIGN.md` — always one file, never split
- Written in plain language — a non-engineer should understand sections 1, 2, and 17
- Diagrams can be inline (Mermaid) or linked images — but must exist for sections 2, 4, and 8
- Must be reviewed in PRs that introduce new modules, integrations, or schema changes
- Stale SDD sections are treated as bugs — file a ticket and fix within 1 sprint
- The SDD does NOT replace Swagger, runbooks, or inline docs — it references and links to them
- AI-generated features must include SDD updates as part of the Definition of Done

---

## Required Engineering Questions

Every feature must answer before implementation:

| Question | Required |
| --- | --- |
| What API is exposed? | Yes |
| What Event is emitted? | Yes |
| What Audit Log is created? | Yes |
| What Metrics are recorded? | Yes |
| What Retention Policy applies? | Yes |
| What Cleanup Strategy exists? | Yes |
| Can it be feature flagged? | Yes |
| What permissions are required? | Yes |
| Does it require idempotency? | Yes |
| Does it emit a webhook? | Yes |
| What error codes does it introduce? | Yes |
| Is i18n handled? | Yes |
| Is the System Design Document updated? | Yes |
