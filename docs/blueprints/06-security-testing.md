# Engineering Blueprint v1.0
# 06 — Security Testing & Offensive Security

> **Authority:** Derived from Blueprint 01 — Overall Blueprint.
> **Purpose:** Define the tools, processes, and standards for proactively finding vulnerabilities in our systems before attackers do.
> **Principle:** If we don't break it first, someone else will.

---

## Core Philosophy

Security testing is **not optional and not a one-time activity**.

Every system we build must be continuously tested against real-world attack techniques. This document defines:

- **What to test** — the attack surface categories
- **How to test** — tools and techniques per category
- **When to test** — cadence and triggers
- **How to report** — findings, severity, and remediation tracking
- **Who is responsible** — roles and ownership

This is an **internal offensive security framework** — its outputs feed directly into the remediation backlog. All testing is authorized, scoped, and conducted by or on behalf of our engineering team.

---

## Scope of Testing

Every asset we own is in scope unless explicitly excluded in writing.

| Asset Type | Examples |
| --- | --- |
| Web Applications | Customer portal, admin dashboard, public APIs |
| Internal APIs | Service-to-service communication, background workers |
| Infrastructure | Cloud accounts, VPCs, databases, storage buckets |
| Authentication Systems | Login, MFA, OAuth flows, session management |
| Third-Party Integrations | Webhooks, external APIs, OAuth providers |
| CI/CD Pipelines | GitHub Actions, deployment scripts, secrets |
| Mobile Applications | iOS / Android clients (if applicable) |
| Dependency Chain | npm, pip, Docker base images, OS packages |

---

## Attack Surface Categories

### 1. Network-Level Attacks

#### What We Test

- Open ports and exposed services not intended to be public
- DDoS / volumetric attack resilience
- Rate limiting enforcement across all endpoints
- TLS configuration weaknesses
- DNS misconfiguration (zone transfer, subdomain takeover)
- Firewall rule gaps

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **nmap** | Port scanning, service fingerprinting | `nmap -sV -sC -p- <target>` — enumerate all open ports and services |
| **masscan** | Fast large-scale port scanning | `masscan -p1-65535 <cidr> --rate=1000` — sweep an IP range quickly |
| **testssl.sh** | TLS/SSL configuration analysis | `testssl.sh https://<target>` — detect weak ciphers, expired certs, BEAST, POODLE |
| **subfinder + dnsx** | Subdomain enumeration and DNS probing | Discover forgotten subdomains that may be misconfigured or abandoned |
| **subjack** | Subdomain takeover detection | Check if a subdomain points to an unclaimed third-party service |
| **hping3 / slowloris** | Simulate DDoS / flood attacks (in staging only) | Verify rate limiting and WAF block rules engage correctly |
| **k6 / Locust** | Load and stress testing | Drive traffic far beyond normal load to find degradation points |

#### What a Finding Looks Like

```
FINDING: Port 5432 (PostgreSQL) exposed on public IP
SEVERITY: Critical
EVIDENCE: nmap scan confirms DB accessible without VPN from external network
REMEDIATION: Move to private subnet; restrict security group to app-tier only
```

---

### 2. Web Application Attacks

#### What We Test

- SQL Injection (SQLi)
- Cross-Site Scripting (XSS — reflected, stored, DOM-based)
- Cross-Site Request Forgery (CSRF)
- Insecure Direct Object Reference (IDOR)
- Server-Side Request Forgery (SSRF)
- Clickjacking
- Open redirects
- HTTP response splitting
- File upload vulnerabilities
- Business logic abuse

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **OWASP ZAP** | Automated web app scanner | Run active scan against staging environment; review alerts by severity |
| **Burp Suite** | HTTP proxy for manual testing and interception | Intercept, modify, and replay every request — essential for IDOR and logic testing |
| **sqlmap** | Automated SQL injection detection and exploitation | `sqlmap -u "https://api.example.com/users?id=1" --dbs` — find injectable parameters |
| **XSStrike** | Advanced XSS detection | `python xsstrike.py -u "https://app.example.com/search?q=test"` |
| **ffuf / feroxbuster** | Directory and endpoint fuzzing | Discover undocumented endpoints, admin panels, debug routes |
| **Nikto** | Web server misconfiguration scanner | `nikto -h https://<target>` — detect default files, insecure headers, version disclosure |
| **Wapiti** | Web vulnerability scanner | Good for crawling and finding injection points automatically |

#### Manual Test Cases (Required)

These must be tested manually on every new API endpoint — tools alone are not sufficient:

```
IDOR Test:
  1. Create two accounts (Account A, Account B)
  2. As Account A, retrieve a resource: GET /api/v1/invoices/123
  3. As Account B, attempt the same URL
  4. Expected: 403 Forbidden
  5. Fail: any data returned for Account B

SSRF Test:
  1. Find any endpoint that accepts a URL parameter
  2. Submit: http://169.254.169.254/latest/meta-data/ (AWS metadata endpoint)
  3. Expected: request blocked or sanitized
  4. Fail: metadata contents returned in response

Privilege Escalation Test:
  1. As a low-privilege user, obtain a valid JWT
  2. Decode and inspect the role claim
  3. Forge or modify the role claim
  4. Attempt to access admin endpoints
  5. Expected: 403 Forbidden on all admin routes
  6. Fail: any admin action succeeds
```

---

### 3. Authentication & Session Attacks

#### What We Test

- Brute force protection on login, MFA, and password reset
- Account enumeration via error message differences
- Session fixation
- Session token entropy and predictability
- JWT weaknesses (alg:none, weak secrets, missing expiry)
- OAuth misconfiguration (open redirect, token leakage)
- Password reset flow weaknesses
- MFA bypass techniques

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **Hydra** | Credential brute force | `hydra -L users.txt -P rockyou.txt https-post-form "/login:username=^USER^&password=^PASS^:Invalid"` — verify lockout triggers |
| **jwt_tool** | JWT analysis and attack | `jwt_tool <token> -T` — test for alg:none, weak secrets, key confusion attacks |
| **Burp Suite Intruder** | Replay and fuzz auth flows | Automate variations of login and reset requests to find logic gaps |
| **Caido** | Modern Burp alternative for auth testing | Proxy-based interception, scripting, and collaboration |

#### JWT-Specific Tests

```
Test 1 — Algorithm None:
  Modify header: {"alg": "none"}
  Remove signature
  Submit token → server must reject

Test 2 — Weak Secret:
  Run: hashcat -a 0 -m 16500 <token> rockyou.txt
  If cracked → secret is too weak

Test 3 — Expiry Not Enforced:
  Capture a valid token
  Wait for expiry
  Replay → server must return 401

Test 4 — Key Confusion (RS256 → HS256):
  Obtain public key
  Sign a forged token with HS256 using the public key as the secret
  Submit → server must reject
```

---

### 4. API-Specific Attacks

#### What We Test

- Mass assignment (sending unexpected fields that modify privileged data)
- Broken object-level authorization (BOLA / IDOR at API level)
- Broken function-level authorization (accessing admin-only functions)
- Excessive data exposure (API returns more data than the UI displays)
- Lack of resource and rate limiting
- GraphQL introspection and batching abuse (if applicable)
- Webhook replay attacks

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **Postman / Insomnia** | Manual API exploration and chaining | Build full attack chains across endpoints with shared variables |
| **Burp Suite** | Intercept and modify API calls | Especially useful for catching mass assignment — add unexpected JSON keys |
| **RESTler** | Automated REST API fuzzing | Generates and sends unexpected sequences of API calls |
| **Arjun** | Hidden parameter discovery | `arjun -u https://api.example.com/users` — find undocumented query params |
| **GraphQL Voyager** | GraphQL schema visualization | Map the full schema and find unprotected queries and mutations |

#### Mass Assignment Test

```
Scenario: User profile update endpoint
Normal request:  PATCH /api/v1/profile  { "name": "Alice" }
Attack request:  PATCH /api/v1/profile  { "name": "Alice", "role": "admin", "verified": true }

Expected: Extra fields silently ignored or rejected with 400
Fail: role or verified fields updated in the database
```

---

### 5. Infrastructure & Cloud Attacks

#### What We Test

- Publicly accessible S3 buckets / cloud storage
- Overly permissive IAM roles and policies
- Exposed internal services (databases, Redis, Elasticsearch)
- Cloud metadata endpoint access from application code
- Kubernetes RBAC misconfigurations
- Secrets in environment variables, logs, or source code
- Container escape possibilities
- Docker socket exposure

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **ScoutSuite** | Multi-cloud security auditing | Scans AWS/GCP/Azure accounts for misconfigurations across all services |
| **Prowler** | AWS security best-practices scanner | `prowler -M csv` — generates a full compliance and risk report |
| **CloudSploit** | Cloud misconfiguration detection | Automated checks for storage, IAM, network, and logging gaps |
| **truffleHog** | Secrets detection in git history | `trufflehog git https://github.com/org/repo` — scan every commit for leaked credentials |
| **gitleaks** | Real-time secrets scanning in CI | Runs on every PR to block secrets before they merge |
| **Trivy** | Container and IaC vulnerability scanner | `trivy image <image>:<tag>` — scan Docker images for CVEs and misconfigurations |
| **kube-bench** | Kubernetes CIS benchmark | Runs inside the cluster to check control plane and node configuration |
| **Pacu** | AWS exploitation framework | Test IAM privilege escalation paths in a controlled way |

#### Cloud Storage Check (Required on Every Deploy)

```bash
# Check for public S3 buckets in the account
aws s3api list-buckets --query "Buckets[].Name" | \
  xargs -I {} aws s3api get-bucket-acl --bucket {} | \
  grep -i "AllUsers\|AuthenticatedUsers"

# Expected: no results
# Fail: any bucket grants access to AllUsers or AuthenticatedUsers
```

---

### 6. Dependency & Supply Chain Attacks

#### What We Test

- Known CVEs in npm, pip, and system packages
- Outdated packages with no security support
- Typosquatting package names
- Compromised packages in the dependency tree
- Malicious code in transitive dependencies
- License compliance (GPL in commercial products)

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **Snyk** | Dependency vulnerability scanning | `snyk test` — integrates into CI; blocks PRs with high/critical CVEs |
| **npm audit / pip-audit** | Native package auditing | `npm audit --audit-level=high` in every CI pipeline |
| **Dependabot** | Automated dependency update PRs | Configured on all repositories; PRs auto-opened for security patches |
| **OWASP Dependency-Check** | Deep transitive dependency analysis | `dependency-check --scan ./` — produces detailed CVE report |
| **Socket.dev** | Supply chain attack detection | Detects malicious behavior in new or updated packages before install |
| **Syft + Grype** | SBOM generation and vulnerability matching | Generate Software Bill of Materials, then scan it for CVEs |

#### CI Enforcement Rules

```yaml
# Required in every pipeline — block merge if violated
- npm audit --audit-level=high        # fail on high or critical CVEs
- snyk test --severity-threshold=high  # fail on high or critical
- gitleaks detect --source .           # fail if secrets found
- trivy image $IMAGE --exit-code 1 --severity HIGH,CRITICAL  # fail on critical CVEs in images
```

---

### 7. Secrets & Credential Exposure

#### What We Test

- API keys and tokens in source code or git history
- Credentials in environment variables exposed via logs or error pages
- Private keys in public repositories
- Secrets in Docker image layers
- Credentials in CI/CD pipeline configurations

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **truffleHog** | Git history secrets scan | Scans entire commit history, not just current state |
| **gitleaks** | Pre-commit and CI secrets detection | `gitleaks detect` — runs as a pre-commit hook and in CI |
| **detect-secrets** | Baseline-based secret scanning | Creates a `.secrets.baseline` file; alerts on new secrets only |
| **Trivy** | Secrets in container images | `trivy image --scanners secret <image>` |

#### Pre-Commit Hook (Required)

Every developer must have this configured locally:

```bash
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.18.0
    hooks:
      - id: gitleaks
```

---

### 8. Social Engineering & Phishing Simulation

#### What We Test

- Employee susceptibility to phishing emails
- Credential harvesting awareness
- Pretexting (fake IT helpdesk, vendor impersonation)
- USB drop attacks (physical offices)

#### Tools

| Tool | Purpose | Usage |
| --- | --- | --- |
| **GoPhish** | Phishing simulation campaigns | Send simulated phishing emails to staff; track click-through and credential submission rates |
| **SET (Social Engineering Toolkit)** | Phishing page and payload creation | Create convincing login clones for awareness testing |

> **Note:** All social engineering tests require written authorization from engineering leadership and HR. Results are used for training, never for punitive action.

---

## Testing Cadence

| Activity | Frequency | Who |
| --- | --- | --- |
| Automated dependency scan (Snyk, npm audit) | Every PR | CI Pipeline |
| Secrets scan (gitleaks) | Every commit | Pre-commit hook + CI |
| Container image scan (Trivy) | Every build | CI Pipeline |
| Cloud misconfiguration scan (Prowler / ScoutSuite) | Weekly | Scheduled job |
| DAST web scan (ZAP) | Weekly against staging | CI / Scheduled |
| Manual penetration test (full scope) | Every 6 months | Internal team or external vendor |
| Third-party pentest | Annually | External security firm |
| Red team exercise | Annually (or after major architecture change) | External red team |
| Phishing simulation | Quarterly | Security team + HR |

---

## Severity Classification

All findings are classified using the following scale, consistent with CVSS v3:

| Severity | CVSS Score | Response SLA | Example |
| --- | --- | --- | --- |
| **Critical** | 9.0–10.0 | Fix within 24 hours | SQLi with data exfiltration, exposed DB, auth bypass |
| **High** | 7.0–8.9 | Fix within 7 days | IDOR, stored XSS, privilege escalation, secret in git |
| **Medium** | 4.0–6.9 | Fix within 30 days | Reflected XSS, open redirect, weak TLS cipher, CSRF |
| **Low** | 0.1–3.9 | Fix within 90 days | Missing security header, verbose error messages |
| **Informational** | N/A | Track and address in roadmap | Best-practice gaps, defense-in-depth improvements |

---

## Finding Report Template

Every discovered vulnerability must be documented using this format before remediation begins:

```markdown
## Finding: <Short Title>

**ID:** SEC-<YYYY>-<NNN>
**Date Discovered:** YYYY-MM-DD
**Discovered By:** <Name / Tool>
**Severity:** Critical / High / Medium / Low / Informational
**Status:** Open / In Progress / Resolved / Accepted Risk

### Summary
One or two sentences describing the vulnerability.

### Steps to Reproduce
1. Step one
2. Step two
3. Observed result

### Expected Result
What should happen instead.

### Impact
What an attacker can do if they exploit this.

### Affected Components
- Service: <service name>
- Endpoint: <endpoint>
- Environment: Production / Staging / All

### Evidence
Screenshots, curl commands, or request/response logs.

### Remediation
Recommended fix with code example if applicable.

### References
- CVE or CWE link if applicable
- OWASP reference
```

---

## Remediation Ownership

```
Critical / High  → Engineering Lead assigns within 1 business day
                 → Patch reviewed and merged with security review
                 → Deployed and verified in production before SLA expires

Medium          → Product backlog, prioritized in next sprint
                 → Security team verifies fix before closing

Low / Info      → Tracked in security findings log
                 → Reviewed quarterly
```

All findings are tracked in the `security-findings` label in the issue tracker. No finding is closed without a verification step confirming the fix works.

---

## Authorized Testing Rules

These rules are non-negotiable and protect both the team and the business:

1. **Never test against production without explicit written approval** — always use staging unless the vulnerability only manifests in production and leadership has signed off.
2. **Never exfiltrate real customer data** — if you find access to real data, stop, document the finding, and report immediately without downloading it.
3. **Never execute destructive actions** — do not drop databases, delete files, or corrupt data even in staging without a confirmed backup and recovery plan.
4. **Scope is written** — testing is limited to systems we own and operate. Third-party SaaS tools, infrastructure we don't control, and customer environments are out of scope.
5. **All findings are confidential** — do not share vulnerabilities publicly, with other vendors, or in external channels before they are remediated and a responsible disclosure window has passed.
6. **Bug bounty reports from external parties** — handled by the security team lead; do not respond directly. Acknowledge within 48 hours via our security contact (`security@<domain>`).

---

## Toolchain Summary

| Category | Tool | License | Where It Runs |
| --- | --- | --- | --- |
| Port Scanning | nmap, masscan | Open Source | Local / CI |
| TLS Testing | testssl.sh | Open Source | Local / CI |
| Web Scanning | OWASP ZAP, Nikto | Open Source | CI / Scheduled |
| HTTP Proxy | Burp Suite Community / Pro | Free / Commercial | Local |
| SQL Injection | sqlmap | Open Source | Local / Staging |
| XSS Testing | XSStrike | Open Source | Local / Staging |
| Auth Testing | Hydra, jwt_tool | Open Source | Local |
| Fuzzing | ffuf, feroxbuster, Arjun | Open Source | Local / CI |
| Cloud Audit | ScoutSuite, Prowler | Open Source | CI / Scheduled |
| Container Scan | Trivy | Open Source | CI |
| Dependency Scan | Snyk, npm audit, pip-audit | Free / Commercial | CI |
| Secret Detection | gitleaks, truffleHog | Open Source | Pre-commit / CI |
| Kubernetes | kube-bench | Open Source | CI / Cluster |
| Phishing Sim | GoPhish | Open Source | Internal campaigns |

---

## Integration With the Engineering Lifecycle

Security testing is not a phase at the end — it is embedded throughout:

```
Design
  └── Threat model every new feature using the Required Engineering Questions
      Identify: What can go wrong? Who is the attacker? What do they gain?

Development
  └── Pre-commit: gitleaks (secrets)
      PR CI:      npm audit / Snyk / Trivy / gitleaks

Staging
  └── Weekly: OWASP ZAP DAST scan
      Weekly: Prowler cloud misconfiguration scan
      Per-deploy: Trivy image scan

Production
  └── Continuous: anomaly detection via observability stack
      Monthly: review of WAF block rules and rate limit patterns
      Quarterly: phishing simulation
      Bi-annual: full internal pentest
      Annual: external pentest + red team
```

---

## Threat Modeling Standard

Every new feature or significant system change must go through a lightweight threat model before implementation. Use the **STRIDE** framework:

| Threat | Description | Example |
| --- | --- | --- |
| **S**poofing | Impersonating another user or system | Forging a JWT, faking a webhook sender |
| **T**ampering | Modifying data in transit or at rest | MITM attack, mass assignment, SQL injection |
| **R**epudiation | Denying an action occurred | Gaps in audit logs |
| **I**nformation Disclosure | Exposing data unintentionally | API returning too many fields, verbose errors |
| **D**enial of Service | Making the system unavailable | DDoS, resource exhaustion via large payloads |
| **E**levation of Privilege | Gaining higher access than authorized | IDOR, privilege escalation via JWT manipulation |

Document the threat model for each feature in `docs/security/threat-models/<feature>.md`.

---

## Required Engineering Questions (Security Extension)

In addition to the base engineering questions from Blueprint 01, every feature must also answer:

| Question | Required |
| --- | --- |
| What is the threat model for this feature? | Yes |
| What inputs does it accept, and are they all validated? | Yes |
| Does it access data belonging to other tenants or users? | Yes |
| Does it introduce new secrets or credentials? | Yes |
| Does it add new dependencies? If so, are they scanned? | Yes |
| Has it been tested for IDOR at the API level? | Yes |
| Does it expose any new endpoints to the public internet? | Yes |
| Does it produce logs that could leak sensitive data? | Yes |
| Is the new attack surface covered by an existing monitoring rule? | Yes |
| Has it been reviewed against the OWASP Top 10? | Yes |