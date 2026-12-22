# Engineering Blueprint v1.0

# 05 - AI Development Blueprint

---

## Purpose

Defines how AI tools are used to:

* generate code
* modify code
* review code
* design architecture
* write tests
* generate documentation
* assist debugging
* support production operations

Without breaking:

```text id="ai001"
Architecture
Standards
Security
Consistency
```

---

# Core Principle

## AI is a contributor, not an authority

AI can:

* suggest
* generate
* refactor
* optimize

But it cannot:

* change architecture rules
* bypass security rules
* ignore event standards
* skip lifecycle policies

---

# Golden Rule

```text id="ai002"
If AI generates code, it must still pass all 4 blueprints:
01 Overall
02 Infrastructure
03 Backend
04 Frontend
```

AI does NOT override system design.

---

# AI System Boundaries

## AI is allowed to:

* generate modules
* generate APIs
* generate UI components
* generate DB schemas
* generate tests
* generate documentation
* generate events
* suggest refactors

---

## AI is NOT allowed to:

* hardcode infrastructure
* bypass feature flags
* create direct external integrations
* skip queue/event layers
* violate tenant isolation
* ignore observability requirements

---

# AI Code Generation Standard

All AI-generated code MUST follow:

## 1. Modular Structure

No flat files.

Always:

```text id="ai003"
module/
  controller
  service
  repository
  events
  tests
```

---

## 2. Event-First Thinking

Every generated feature must include:

```text id="ai004"
API
Event
Audit log
Metrics
```

---

## 3. Feature Flag Awareness

Every feature must include:

```text id="ai005"
Feature flag check
```

Even if initially disabled.

---

## 4. Multi-Tenant Awareness

AI must ALWAYS assume:

```text id="ai006"
organization_id exists
```

No global data assumptions.

---

## 5. Async First Rule

AI must never generate blocking heavy operations.

Instead:

```text id="ai007"
API → Queue → Worker
```

Examples:

* email
* PDF
* video
* AI processing
* imports

---

# AI Architecture Layer

## Mandatory AI Gateway

Never allow direct model calls inside business logic.

Instead:

```text id="ai008"
Module
↓
AI Gateway
↓
Provider (OpenAI / Anthropic / Gemini)
```

Providers:

* [OpenAI](https://openai.com?utm_source=chatgpt.com)
* [Anthropic](https://www.anthropic.com?utm_source=chatgpt.com)
* [Google Gemini](https://gemini.google.com?utm_source=chatgpt.com)

---

## Why this matters

Without gateway:

* vendor lock-in
* inconsistent prompts
* no logging
* no cost tracking
* no safety layer

---

# AI Prompt Standards

## 1. Structured Prompt Format

All prompts must follow:

```text id="ai009"
Context
Task
Constraints
Output Format
Edge Cases
```

---

## 2. No Freeform Prompts in Production

Bad:

```text id="ai010"
"Summarize this text"
```

Good:

```text id="ai011"
Role: Medical Assistant

Task: Summarize clinical notes

Constraints:
- Do not hallucinate
- Keep medical terminology intact
- Max 150 words

Output:
- Summary
- Key Risks
```

---

# AI in Backend Development

AI must always generate:

* module structure
* DTOs
* validators
* services
* repositories
* events
* tests

Never just controller-level code.

---

# AI in Frontend Development

AI must follow:

* feature-based structure
* reusable components only
* design system rules
* API abstraction layer
* Tailwind-first UI stack (MUI secondary, shadcn tertiary)
* single source theme usage
* standard form validation library (Yup preferred)
* blog content pages with TipTap WYSIWYG and ISR/on-demand ISR when applicable

Never:

* inline API calls everywhere
* duplicate components
* random UI logic in pages

---

# AI in Infrastructure

AI can:

* generate Dockerfiles
* generate CI/CD pipelines
* generate Terraform
* generate NGINX configs

But must always:

* follow infrastructure blueprint
* respect environment separation
* avoid hardcoded secrets

---

# AI Testing Standards

AI MUST generate tests for:

* unit tests
* integration tests
* API tests
* edge cases

Rule:

```text id="ai012"
No feature is complete without tests
```

---

# AI Event Generation Rule

Every AI-generated backend feature must include:

```text id="ai013"
event name
event payload
event publisher
event consumers
```

---

# AI Documentation Rule

AI must generate:

* README updates
* API docs
* runbook entries
* architecture notes
* System Design Document (SDD) updates for every new module, endpoint, event, or integration

---

# AI Feature Flag Rule

AI must ALWAYS:

```text id="ai014"
Wrap new features in feature flags
```

Examples:

* ai_chat_enabled
* new_dashboard_ui
* video_editor_v2

---

# AI Review System

Before merging AI-generated code:

## Must check:

* architecture compliance
* event compliance
* security compliance
* tenant safety
* performance impact
* test coverage

---

# AI Safety Rules

AI must NEVER:

* bypass auth
* expose sensitive data
* log PII unnecessarily
* disable security checks
* hardcode secrets
* skip validation

---

# AI Observability Rule

AI-generated features must include:

* logs
* metrics
* tracing
* error tracking

No silent systems.

---

# AI Debugging Standard

AI should generate:

* debug logs
* trace IDs
* structured logs
* error context

---

# AI Agent Mode (Advanced Layer)

Future-ready concept:

AI agents can:

* analyze logs
* fix bugs
* generate PRs
* suggest optimizations

But always within:

```text id="ai015"
Blueprint constraints
```

---

# AI Definition of Done

A feature is NOT complete unless AI ensures:

* backend module complete
* frontend integration complete
* events defined
* audit logs added
* tests written
* feature flag added
* documentation updated
* System Design Document (SDD) updated
* observability added

---

# AI Governance & Safety (New)

## Model Provenance

* Every model call must record: model name, model version, provider, prompt id, and prompt version.
* Prompt templates must be stored in a versioned repository and referenced by id in the AI Gateway.

## Human-in-the-loop

* High-risk flows (PII, medical, financial) require human review or approval before release.
* Define escalation and override policies in runbooks.

## Data Privacy & PII Handling

* Do not send raw PII to external providers unless explicitly approved and encrypted.
* All logs must redact PII; use structured logs with PII markers.
* Anonymize or tokenise data used for prompt tuning or training.

## Rate Limits & Cost Controls

* Enforce per-service and per-tenant rate limits at the AI Gateway.
* Track and report cost per feature and per environment.

---

# AI Gateway Requirements (Enhancements)

The AI Gateway MUST provide:

* Provider abstraction and runtime selection
* Prompt template storage and versioning
* Request/response logging with redaction rules
* Synchronous and asynchronous model invocation
* Quota and rate limiting
* Cost tracking and per-feature metering
* Response schema validation and sanitization
* Fallbacks and provider failover

Example flow:

```
Client → API → AI Gateway (validate prompt id, load template, inject context) → Provider
Gateway validates response schema → logs cost/metrics → returns to service
```

---

# CI/CD & Compliance for AI-generated Code

Automated checks (CI) MUST include:

* Unit / integration test execution
* Accessibility checks (axe or jest-axe) for frontend components
* Design system usage checks (no inline CSS, theme token usage)
* Linting and formatting
* Blueprint compliance checks (events present, feature-flag present)
* Security static analysis (secrets, unsafe patterns)
* Prompt regression tests (see below)

Add a job `ai-generated-checks` that runs these validations on PRs created by AI agents.

---

# AI PR Checklist (Automated + Manual)

PRs containing AI-generated changes must include:

1. Summary of generated changes and prompt id(s)
2. Link to prompt template(s) and version
3. Tests added and passing
4. Accessibility audit for UI changes
5. Evidence of design system usage (storybook link or package import)
6. Observability added (metrics/logging/tracing)
7. Cost impact estimate (for model usage)
8. Security review (secrets, PII handling)

---

# Prompt Testing & Regression

Treat prompts like code:

* Maintain a suite of golden tests for prompts with representative inputs and expected structured outputs.
* Include adversarial and edge-case tests.
* Run prompt tests in CI and fail PRs on regressions.

---

# AI-Generated Frontend Template (Example)

When AI generates frontend features, follow this skeleton and standards:

```
features/<feature-name>/
  ui/
    <Feature>.tsx          # page / main component (composition only)
    <Feature>.module.css   # minimal CSS if absolutely necessary (prefer tokens)
  components/
    <Feature>Form/        # form uses Yup for validation
      index.tsx
      schema.ts           # Yup schema
      tests/              # unit + accessibility
  services/
    api.ts                # single API client usage only
  editors/
    richtext/             # TipTap config if blog/content
  tests/
    e2e/                  # cypress/playwright tests for critical flows
  storybook/              # stories for newly added components
```

Rules:

* Use Tailwind-first classes; map theme tokens to Tailwind config.
* All forms must use `Yup` (or agreed schema) and sanitize output before API calls.
* If content editor is present, use `TipTap` and enable ISR/on-demand ISR for pages.
* Generate Storybook stories and run accessibility checks.
