]# Engineering Blueprint v1.1
# 02 — Infrastructure Blueprint

> **Version:** 1.1 — Adds rate limiting, network topology, cost monitoring, log retention, container registry standards, and expanded disaster recovery.

---

## Purpose

Defines:
- Deployment, Hosting, Networking
- Security, Monitoring, Scaling
- Backup, Recovery, CI/CD
- Operations, Cost Management

This blueprint ensures:
```
Fast Deployment
Near Zero Downtime
High Observability
Easy Scaling
Minimal Manual Operations
Predictable Cloud Costs
```

---

## Core Principles

### No Manual SSH

After initial server provisioning:

```
SSH = Emergency Use Only
```

Normal operations happen through:
```
GitHub Actions
Terraform
Configuration Changes
Feature Flags
```

**Allowed via CI/CD:**
```
Deploy Backend / Frontend / Workers
Update NGINX config
Rotate Secrets
Update Monitoring
Scale worker pools
```

**Not allowed:**
```
SSH → nano nginx.conf
SSH → restart service
Direct DB access in production (except authorized incident response)
```

---

## Infrastructure Repository Structure

```
infrastructure/

  docker/
  nginx/
  terraform/

  grafana/
  prometheus/
  alertmanager/

  opentelemetry/

  scripts/
  runbooks/
```

Everything version controlled. No snowflake servers.

---

## Network Topology

### VPC Design (AWS)

```
VPC (10.0.0.0/16)

  Public Subnets (10.0.1.0/24, 10.0.2.0/24)
    → NGINX / Load Balancer
    → NAT Gateway

  Private Subnets (10.0.10.0/24, 10.0.11.0/24)
    → Backend API
    → Workers
    → Scheduler

  Data Subnets (10.0.20.0/24, 10.0.21.0/24)
    → PostgreSQL (Primary + Replica)
    → Redis
    → (No internet access, private only)
```

Rules:
- Databases must **never** be in public subnets
- Backend services must **never** have public IPs
- All traffic to DB/Redis goes through private subnet only
- Security groups: least privilege — each service only opens ports it needs

### Bastion Host

For emergency SSH access:
- Single bastion host in public subnet
- SSH access via SSM Session Manager preferred (no open SSH port)
- All sessions logged to CloudWatch
- Access restricted to VPN or specific IPs

---

## Environment Strategy

Required environments:

```
local       → Docker Compose, mirrors production services
development → Shared dev environment, auto-deploys from main
qa          → Feature branch deploys, QA team testing
staging     → Production mirror, release candidates only
production  → Real traffic
```

Every environment must be reproducible from Terraform + Docker. No manual configuration in any environment.

### Environment Parity

All environments use the same:
- Docker images (different tags)
- Configuration structure (different values via secrets)
- Service set (can disable non-critical services in dev)

---

## Hosting Strategy

Default: **AWS**

Primary services used:
- EC2 / ECS for compute
- RDS for PostgreSQL
- ElastiCache for Redis
- S3 for storage
- CloudFront for CDN
- ECR for container registry
- Secrets Manager for secrets
- CloudWatch for logs
- Route 53 for DNS

---

## Container Standards

Everything containerized.

Mandatory containers:
```
Frontend
Backend
Workers (per queue type)
Scheduler
NGINX
Observability (Prometheus, Grafana, Jaeger)
```

Every service requires:
```
Dockerfile          (multi-stage build, minimal final image)
.dockerignore       (exclude node_modules, .env, test files)
/health endpoint
/ready endpoint
/version endpoint
/metrics endpoint
```

### Dockerfile Standards

```dockerfile
# Multi-stage: builder → runner
# Final image: node:20-alpine or distroless
# Non-root user in final stage
# No secrets in image layers
# COPY only what is needed
```

### Image Tagging Strategy

```
<registry>/<service>:<git-sha>       ← deployed tag (immutable)
<registry>/<service>:<semver>        ← release tag
<registry>/<service>:latest          ← development only, never deploy this to staging/prod
```

### Container Registry

Primary: **AWS ECR**

Per-service repositories:
```
<account>.dkr.ecr.<region>.amazonaws.com/api
<account>.dkr.ecr.<region>.amazonaws.com/worker-email
<account>.dkr.ecr.<region>.amazonaws.com/worker-ai
<account>.dkr.ecr.<region>.amazonaws.com/frontend
```

ECR lifecycle policy: retain last 10 images per repository, delete untagged images after 7 days.

---

## Rate Limiting Standard

Rate limiting must be enforced at multiple layers.

### Layers

```
NGINX (global)
↓
API Application Layer (per-tenant, per-user, per-endpoint)
```

### NGINX Global Limits

```nginx
limit_req_zone $binary_remote_addr zone=global:10m rate=100r/s;
limit_req zone=global burst=200 nodelay;
```

### Application Layer Limits

Default limits (configurable per tenant):

| Category | Limit |
|---|---|
| Authenticated API | 1000 req/min per user |
| Unauthenticated API | 60 req/min per IP |
| Auth endpoints (login, OTP) | 10 req/min per IP |
| AI endpoints | 60 req/min per tenant |
| File upload | 20 req/min per user |
| Webhooks inbound | 500 req/min per tenant |

### Rate Limit Response

```json
HTTP 429 Too Many Requests

{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please retry after 60 seconds.",
    "retry_after": 60
  }
}
```

Response headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 0
X-RateLimit-Reset: <unix timestamp>
Retry-After: 60
```

### Per-Tenant Override

Tenants can have custom rate limits stored in the feature flag / tenant config system. Enterprise tenants may have higher limits.

---

## NGINX Standards

Dedicated service.

Structure:
```
infrastructure/nginx/
  conf.d/
  maintenance/
  error-pages/
```

### Responsibilities

- Reverse proxy: routes `/api`, `/ws`, `/` to backend/frontend
- SSL termination (HTTPS enforced, HTTP → HTTPS redirect)
- Compression: `gzip` + `brotli` where supported
- Rate limiting (global layer)
- Security headers
- Error page serving

### Security Headers (Mandatory)

```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy "..." always;
add_header Permissions-Policy "..." always;
```

### Error Pages

Required:
```
maintenance.html  (scheduled downtime)
502.html          (backend down)
503.html          (service unavailable)
504.html          (timeout)
```

Served directly by NGINX without hitting the backend.

---

## SSL Management

- Certificates via **certbot** or **AWS Certificate Manager**
- Auto-renewal mandatory — never manual
- Monitor expiry: alert at 30 days, critical at 7 days
- No self-signed certificates in staging or production

---

## AI Gateway Infrastructure

Dedicated service for all AI operations.

Requirements:
- Provider abstraction: OpenAI / Anthropic / Gemini selectable at runtime
- Prompt template storage: versioned (git-backed or object store)
- Request/response logging with PII redaction before storage
- Per-tenant rate limits and quota enforcement
- Cost tracking and per-feature metering
- Response schema validation and sanitization
- High availability: health checks, restarts, fallover to backup provider
- Metrics exported to observability stack (latency, cost, token usage, error rate)

Deploy with same CI/CD, secrets management, and observability standards as all other services.

---

## Database Infrastructure

### Primary Database

**PostgreSQL** — no other databases without explicit justification.

### Topology

```
Primary (Read/Write)
↓
Read Replica (Read-only, optional initially but architecture must support it)
```

Application must support read/write splitting through configuration:
```env
DATABASE_WRITE_URL=
DATABASE_READ_URL=
```

### Connection Pooling

Mandatory. Use **PgBouncer** or application-level pooling.

```env
DB_POOL_MIN=2
DB_POOL_MAX=20
DB_POOL_IDLE_TIMEOUT=30000
DB_POOL_ACQUIRE_TIMEOUT=10000
```

Monitor:
- Active connections
- Idle connections
- Waiting requests
- Slow queries (> 500ms threshold)
- Deadlocks

Alert: pool utilization > 80%

### Backup Standards

```
Frequency:    Daily automated backup
Retention:    30 days in primary region, 90 days in archive
Encryption:   AES-256 at rest
Location:     Different region from primary
```

**Backup Verification (mandatory):**

Weekly automated restore test in an isolated environment. A backup that has never been tested is not a backup.

Scheduler job: `backup.verify` — must alert on failure.

---

## Storage Standards

Primary: **Amazon S3**

Requirements:
- Versioning enabled
- Lifecycle policies (transition to Glacier after 90 days for archive tier)
- Server-side encryption (SSE-S3 or SSE-KMS)
- Signed URLs for all private access (never public bucket policies)
- Bucket per environment (never share S3 buckets across environments)

---

## CDN Strategy

```
S3 (origin)
↓
CloudFront (CDN)
```

Application references CDN URLs, never S3 URLs directly.

```env
CDN_ENABLED=true
CDN_BASE_URL=https://cdn.yourdomain.com
```

Switching between direct S3 and CDN requires only configuration changes, zero code changes.

---

## Queue Infrastructure

Primary: **BullMQ** (backed by Redis)

### Required Queues

```
email
notifications
pdf
imports
exports
ai
video
cleanup
webhooks
```

### Queue Reliability

Every queue must support:
```
Retries          (per-queue configurable)
Exponential Backoff
Dead Letter Queue (DLQ)
Monitoring
Alerts on DLQ growth
```

---

## Scheduler Service

Dedicated service — no ad-hoc cron jobs inside modules.

```
services/scheduler/
```

Responsibilities:
- Cleanup: expired sessions, temp files, soft-deleted records past retention
- Retention: logs, metrics, events, notifications
- Backup: DB backup trigger, backup verification
- Reconciliation: Stripe, webhook deliveries, email status
- Reporting: daily / weekly / monthly reports

---

## Observability Stack

Required:
- **Prometheus** — metrics collection
- **Grafana** — dashboards and alerting
- **Jaeger** — distributed tracing
- **OpenTelemetry** — instrumentation standard

### Service Endpoints

Every service exposes:
```
/health   → liveness check (returns 200 if process alive)
/ready    → readiness check (returns 200 only if all dependencies healthy)
/version  → git sha, version, environment
/metrics  → Prometheus format
```

`/ready` must check:
- DB connectivity
- Redis connectivity
- Queue connectivity
- Any critical external dependency

### Required Dashboards

**API Dashboard:** requests, latency (P50/P95/P99), error rate, throughput

**Database Dashboard:** connections, slow queries, locks, deadlocks, replication lag

**Queue Dashboard:** pending jobs, failed jobs, DLQ count, processing duration

**Infrastructure Dashboard:** CPU, memory, disk, network per service

**AI Gateway Dashboard:** request count, latency, token usage, cost per feature, error rate

**Cost Dashboard:** cloud spend by service, by environment, by tenant (where taggable)

---

## Cost Monitoring

### Tagging Strategy

All AWS resources must be tagged:

```
Environment:  production / staging / dev
Service:      api / worker-email / frontend / etc.
Team:         engineering
Project:      <project-name>
ManagedBy:    terraform
```

### Budget Alerts

```
Per environment:
  dev/qa:      Alert at $500/month
  staging:     Alert at $1,000/month
  production:  Alert at <team-defined>/month

Alert at 80% of budget (warning)
Alert at 100% of budget (critical)
```

### Cost Review

Monthly cost review — compare against previous month, identify unexpected growth.

### Reserved Instances

Production workloads with stable traffic should use Reserved Instances or Savings Plans after the first 3 months of baseline data.

---

## Log Retention & Security Logging

### Log Retention Policy

| Log Type | Retention | Storage |
|---|---|---|
| Application logs | 30 days | CloudWatch / ELK |
| Access logs | 90 days | S3 |
| Audit logs | 1 year minimum (7 years for healthcare) | S3 Glacier |
| Security events | 1 year | S3 + SIEM |
| Error logs | 60 days | CloudWatch |

### Security Event Logging (SIEM)

Log and alert on:
- Multiple failed login attempts (> 5 in 5 minutes per IP)
- Successful login from new country/IP
- Privilege escalation events
- Bulk data export events
- API key creation / deletion
- Secret access in production
- Unusual data access patterns (high volume in short time)

---

## Secrets Management

Secrets never stored in:
```
Source code
Docker images
Git repositories
.env files committed to git
```

Primary: **AWS Secrets Manager**

Rotation: automated where possible, manual rotation documented in runbook.

Injection: via CI/CD pipeline into environment variables — never hardcoded in Dockerfiles or config files.

Local development: `.env.local` (gitignored) with dummy / dev-only values.

---

## CI/CD Standards

Primary: **GitHub Actions**

### Pipeline

```
Lint + Format Check
↓
Unit Tests
↓
Integration Tests
↓
Security Scan (Snyk / Trivy)
↓
Dependency Vulnerability Check
↓
Build
↓
Docker Build
↓
Push to ECR (tagged with git sha)
↓
Deploy to environment
↓
Smoke Tests
↓
Alert on failure
```

### Deployment Standards

```
Zero Downtime (rolling updates)
Health checks before traffic routing
Readiness checks before marking healthy
Automatic rollback on failed health check
```

---

## Infrastructure Evolution Matrix

| Current | Future | Code Change |
|---|---|---|
| PostgreSQL single | + Read Replica | None (config) |
| Redis single | Redis Cluster | None (config) |
| S3 direct | + CloudFront CDN | None (config) |
| Single Worker | Worker Pool | None (config) |
| Single Backend | Backend Pool | None (config) |
| Modular Monolith | Extract Service | Minimal |
| Single region | Multi-region | Moderate |

---

## Disaster Recovery Standards

Every system defines:

```
RPO (Recovery Point Objective)   — max acceptable data loss
RTO (Recovery Time Objective)    — max acceptable downtime
```

Targets:
```
Production:  RPO < 1 hour,  RTO < 2 hours
Staging:     RPO < 24 hours, RTO < 4 hours
```

Documented runbooks:
```
database-backup.md
database-recovery.md
rollback.md
incident-response.md
```

Restore tests: **monthly** for production, quarterly for staging.