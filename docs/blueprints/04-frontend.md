# Engineering Blueprint v1.1
# 04 — Frontend Blueprint

> **Version:** 1.1 — Adds i18n standard, analytics tracking standard, React Error Boundaries, bundle size budgets, component testing, token refresh race condition pattern, and performance CI checks.

---

## Purpose

Defines how frontend applications are built to be:

```
Fast
Accessible
Scalable
Media-optimized
Realtime-ready
Feature-flag controlled
Backend-decoupled
i18n-ready
```

---

## Core Frontend Principles

### 1. Performance First

Frontend must assume: poor networks, slow devices, high latency APIs.

**Core Metrics (enforced in CI):**

```
LCP  < 2.5s
INP  < 200ms
CLS  < 0.1
TTFB optimized via SSR / edge caching
```

### 2. Backend is NOT trusted for UX decisions

Frontend handles:
- Caching
- Optimistic updates
- Retries
- Offline states

### 3. Everything is feature-flag driven

No UI feature is permanent. Every new feature wrapped in a flag.

---

## Recommended Stack

| Concern | Technology |
|---|---|
| Framework | Next.js |
| UI | Tailwind CSS (primary), MUI (enterprise), shadcn/ui (scaffolding) |
| Server State | React Query (TanStack Query) |
| Local State | Zustand |
| Form Validation | Yup (primary) |
| Rich Text | TipTap |
| i18n | next-intl |
| Component Testing | React Testing Library |
| Visual Testing | Storybook |
| E2E Testing | Playwright |
| Accessibility Testing | jest-axe / axe-core |

---

## Theme Standard

A single theme source defines:
- Fonts, typography, colors
- Spacing, radii, shadows
- Breakpoints, z-index
- Motion / timing
- Semantic tokens

Consumed by:
- `tailwind.config.ts`
- `packages/ui/theme`
- CSS variables
- Storybook
- Page layouts

Example paths:
```
packages/ui/theme/index.ts
src/styles/theme.css
tailwind.config.ts
```

**Rule:** no one-off colors, spacing values, or font sizes outside the theme. All design tokens must exist in the theme before use.

---

## Application Architecture

### Folder Structure (Feature-Based)

```
src/

  app/
    (routes)/

  features/
    users/
    billing/
    notifications/
    careplans/

  components/
    ui/
    shared/

  services/
    api/
    auth/
    upload/

  hooks/
  utils/
  types/
  i18n/
    messages/
      en.json
      es.json
```

---

## API Layer Standard

Single API client. No direct `fetch` calls inside components.

```
API Layer handles:
  auth headers
  retries (with exponential backoff)
  error normalization
  request tracing (request_id, trace_id)
```

All API calls go through `services/api/client.ts`.

---

## Authentication Flow

Frontend supports:
- JWT / session-based auth
- Refresh tokens
- Silent refresh (token rotation without user disruption)
- MFA flows (TOTP, Email OTP)

Never handle auth ad-hoc per page.

### Token Refresh Race Condition (Critical)

When multiple parallel requests fire simultaneously and the token is expired, only **one** refresh request must execute. Others must wait for the result.

Implementation: refresh token mutex pattern.

```typescript
// services/auth/refreshMutex.ts
let refreshPromise: Promise<string> | null = null;

export async function getValidToken(): Promise<string> {
  if (tokenIsValid()) return getStoredToken();
  if (!refreshPromise) {
    refreshPromise = refreshToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}
```

Never allow multiple simultaneous refresh calls. This is the most common auth bug in SPAs.

---

## Feature Flags (Frontend)

Frontend supports:
- Hide/show UI elements
- Partial UI rendering
- A/B flows

All flag checks go through a single `useFeatureFlag(flagName)` hook — never scattered inline checks.

```typescript
const { enabled } = useFeatureFlag('ai_chat_enabled');
if (!enabled) return null;
```

---

## Internationalization (i18n) Standard

All user-facing strings must be externalized. No hardcoded strings in components.

### Implementation

```
src/i18n/messages/en.json       ← default locale
src/i18n/messages/es.json
src/i18n/messages/errors/en.json ← error code → user message mapping
```

Using `next-intl`:

```typescript
const t = useTranslations('users');
return <h1>{t('profile.title')}</h1>;
```

### Rules

- Dates and times: formatted using `Intl.DateTimeFormat` with user locale — never hardcoded format strings
- Currencies: formatted using `Intl.NumberFormat` — ISO 4217 codes from API, format in UI
- User locale stored in user profile, falls back to organization locale, then `en-US`
- RTL: use logical CSS properties (`margin-inline-start` not `margin-left`) in design system

---

## Analytics & Tracking Standard

Analytics must be treated as a first-class system concern, especially in healthcare where tracking has compliance implications.

### Architecture

```
User Action
↓
Analytics Service (services/analytics/client.ts)
↓
Analytics Provider (PostHog / Segment / Mixpanel)
```

Never call analytics providers directly from components.

### Rules

- All tracking calls go through `services/analytics/track(eventName, properties)`
- Analytics events follow the same `domain.action` naming as backend events where possible
- PII must **never** be sent to third-party analytics providers without legal review
- Healthcare projects: analytics must be approved by compliance before enabling any third-party provider
- Analytics can be disabled per tenant via feature flag

### Tracking Event Examples

```typescript
track('shift.started', { shift_id, caregiver_id });
track('document.uploaded', { document_type });
track('feature.viewed', { feature_name, flag_name });
```

---

## Realtime Architecture

Frontend supports:
- WebSocket connections
- Event subscriptions
- Presence updates
- Notifications
- Live dashboards

### Reconnect Logic

```
Connection lost
↓
Exponential backoff (1s, 2s, 4s, 8s, max 30s)
↓
Reconnect
↓
Re-subscribe to all channels
↓
Fetch missed events (if applicable)
```

### Stale Event Handling

Events may arrive out of order. Consumers must use event timestamps, not arrival order, for state reconstruction.

---

## Data Fetching Strategy

Default: **React Query** for all server state.

```typescript
const { data, isLoading, error } = useQuery({
  queryKey: ['users', organizationId],
  queryFn: () => api.users.list(organizationId),
  staleTime: 30_000,
  retry: 3,
});
```

Never:
- Uncontrolled `useEffect` fetch chains
- Duplicated API calls across components
- Fetching in page components when a shared hook exists

---

## React Error Boundaries

Every major section of the UI must be wrapped in an Error Boundary.

```
App
├── GlobalErrorBoundary (catches catastrophic failures)
│   ├── DashboardErrorBoundary
│   ├── FeatureErrorBoundary (per major feature)
│   └── ComponentErrorBoundary (for isolated widgets)
```

Rules:
- Error boundaries must show a recovery UI (retry button, not a blank screen)
- All caught errors must be reported to the error tracking service (Sentry or equivalent)
- Never let a single component crash the entire application

```typescript
// components/shared/ErrorBoundary.tsx
// Catches render errors, logs to Sentry, shows fallback UI with retry
```

---

## Upload Architecture

### MANDATORY: Never upload files directly to backend

```
Frontend → Backend (get presigned URL) → Direct Upload to S3 → Complete
```

### Upload Types

**Small files (< 10MB):** presigned PUT

**Large files (videos, PDFs, medical):** multipart resumable upload

```
1. Init upload (backend returns multipart upload ID)
2. Frontend uploads chunks directly to S3
3. Retry failed chunks individually
4. Complete upload (notify backend)
```

### Upload Service

```
services/upload/
```

Handles:
- Chunking (5MB chunks minimum for multipart)
- Retry logic per chunk
- Progress tracking
- Cancellation
- Resume capability
- File type validation before upload

---

## CDN Strategy

All media delivered via CDN. Never use S3 URLs directly.

```env
NEXT_PUBLIC_CDN_BASE_URL=https://cdn.yourdomain.com
```

All image and file URLs constructed through a single helper:

```typescript
// utils/cdn.ts
export const cdnUrl = (key: string) =>
  `${process.env.NEXT_PUBLIC_CDN_BASE_URL}/${key}`;
```

---

## Image Optimization System

Every image supports multiple sizes:

```
thumbnail / small / medium / large / original
```

Frontend selects based on device width and DPR using `<ResponsiveImage />` component.

```typescript
// Internally resolves:
// low bandwidth / mobile → small
// desktop → medium / large
// retina → large / original
```

---

## Lazy Loading

Mandatory:
- Images: native `loading="lazy"` + Intersection Observer for advanced cases
- Route components: `next/dynamic`
- Heavy charts / editors / complex widgets: `next/dynamic` with loading state
- Below-the-fold content: deferred

---

## Caching Strategy

```
Browser Cache (HTTP Cache-Control)
↓
React Query Cache (stale-while-revalidate)
↓
CDN Cache (CloudFront)
↓
API Cache (Redis)
↓
DB
```

---

## Offline & Resilience

Frontend handles:
- Retry failed requests (React Query built-in, configure retry count and backoff)
- Optimistic updates for common operations (mark as done, send message)
- Show degraded UI when offline (banner + disable certain actions)
- Queue actions when offline (advanced — for mobile-like experiences)

---

## Forms Standard

All forms must support:
- Validation via Yup schema
- Error normalization (map API error codes to field-level messages)
- Data sanitization before API submission
- Auto-save (optional, important for complex forms)
- Draft mode (important for healthcare)
- Clear inline and summary validation messaging
- Accessible error association (`aria-describedby`)

```typescript
// Every form uses the same pattern:
// schema.ts (Yup schema)
// useFormSubmit hook (handles loading, error, success)
// Never raw fetch inside form handlers
```

---

## Tables Standard

All tables must support:
- Server-side pagination
- Server-side filtering
- Sorting (multi-column)
- Column visibility toggle
- Virtual scrolling (for datasets > 500 rows)
- Accessible (keyboard navigable, proper ARIA)

---

## Bundle Size Budget

Enforced in CI. Build fails if budgets are exceeded.

```
Initial bundle (JS):   < 250KB gzipped
Per-route chunk:       < 100KB gzipped
Total page weight:     < 1MB (including images)
```

Lighthouse CI minimums (enforced in CI on staging deploy):
```
Performance:    85+
Accessibility:  90+
Best Practices: 90+
SEO:            85+
```

### Tools

- `@next/bundle-analyzer` — local bundle inspection
- `bundlesize` or `size-limit` in CI
- Lighthouse CI in GitHub Actions

---

## Component Testing Standard

Three layers of frontend testing:

### Unit Tests (React Testing Library)

```typescript
// Test component behavior, not implementation
// test('shows error when email is invalid', ...)
// test('submits form with correct data', ...)
```

### Accessibility Tests (jest-axe)

```typescript
it('has no accessibility violations', async () => {
  const { container } = render(<MyComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

Run on every new component. Fail CI on violations.

### Storybook Stories

Every component in `packages/ui` and shared components must have a Storybook story:
- Default state
- Error state
- Loading state
- Empty state (where applicable)

### E2E Tests (Playwright)

Critical user journeys:
- Login / MFA
- Core domain workflows (shift start/end, care plan submission)
- File upload
- Payment flow

---

## Error Handling Standard

Single global error normalization layer.

```
API Error (any format)
↓
Error Normalizer (services/api/errors.ts)
↓
Normalized UI Error { code, message, field? }
↓
Component Error Display
```

Rules:
- Never show raw backend errors to users
- Map error codes to user-friendly messages using error message registry
- Field-level errors shown inline; general errors shown in a toast or banner
- All unhandled errors caught by Error Boundary and logged to Sentry

---

## SEO / Content Layer

For public apps:
- SSR via Next.js
- Sitemap generation (`next-sitemap`)
- `robots.txt`
- Structured data (JSON-LD)
- OpenGraph + Twitter card tags

### Blog / Content Module

- Rich text authoring via **TipTap** WYSIWYG
- ISR (Incremental Static Regeneration) for content pages
- On-demand ISR for immediate publishes
- Content layout uses the same theme system

### AI / LLM SEO

Semantic, readable DOM structure that AI crawlers can parse:
- Proper heading hierarchy
- Structured content blocks
- Schema.org markup
- Descriptive `alt` text on all images

---

## Design System

Shared UI package:

```
packages/ui/
  components/
  theme/
  hooks/
  utils/
```

Rules:
- No one-off components in feature code that duplicate shared components
- No duplicate buttons, inputs, or form elements
- All new shared components require Storybook story before merge
- Consistent spacing using theme tokens only

---

## Security Standards

Frontend enforces:
- CSP headers (configured in NGINX / Next.js headers)
- XSS prevention (never use `dangerouslySetInnerHTML` without sanitization)
- Secure token storage (memory or `httpOnly` cookie — never `localStorage` for tokens)
- No sensitive data in `localStorage` or URL params
- All user-generated content sanitized before render

---

## Performance Optimization Rules

- No unnecessary re-renders (use `React.memo`, `useMemo`, `useCallback` where measurable)
- Memoize heavy computations
- Avoid importing entire libraries (`lodash/get` not `lodash`)
- Aggressive code splitting (every route, every heavy widget)
- Preload critical resources (`<Link prefetch>`, `next/font`)

---

## Frontend Definition of Done

A feature is **not complete** unless:

- [ ] Responsive (mobile + tablet + desktop)
- [ ] Accessible (WCAG 2.2 AA, axe test passes)
- [ ] Feature flagged (if applicable)
- [ ] Performance optimized (Lighthouse budget met)
- [ ] Error handled (API errors + render errors + empty states)
- [ ] Loading states added
- [ ] Retries configured (if API involved)
- [ ] CDN / media standards applied
- [ ] Forms validated and sanitized
- [ ] i18n strings externalized
- [ ] Analytics events tracked (if user-facing action)
- [ ] Component tests written
- [ ] Storybook story added (if shared component)
- [ ] E2E test added (if critical flow)
- [ ] Bundle size budget not exceeded
- [ ] System Design Document (SDD) updated