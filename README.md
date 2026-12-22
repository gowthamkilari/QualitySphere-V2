# QualitySphere 2.0

A small QA automation lab for testing a defect workflow rather than an unrelated demo page. It covers reporting defects, role-based closure, audit history, concurrent changes, filtering and failure triage. Test data is synthetic; no external company data is included.

## Run locally

Requirements: Node.js 24+, Java 21 (for the Java contract suite), and npm.
From this directory:

    npm install
    npx playwright install chromium
    npm start

The local launcher starts all three processes. It prints randomly generated session passwords. Open http://127.0.0.1:4100 and sign in as tester or reviewer. Stop with Ctrl+C. Defects persist in data/defects.sqlite. Use environment variables to retain the same passwords across runs; never commit passwords. The default launcher binds only to loopback.

To run the full verification against an isolated temporary database:

    npm test

To run additional browsers, install them first and set BROWSERS=chromium,firefox,webkit before npm test. Java uses the standard Java HTTP client, so Maven is not required. The browser tests use JavaScript, Playwright, Node's test runner and a Page Object Model. Run without browser binaries using SKIP_UI=1 npm test (explicitly skips UI; not a full verification). For Linux CI, the workflow installs browser system dependencies.

## Containers

    node scripts/configure.cjs
    docker compose up --build

The configure script creates a protected local .env with independent random keys and passwords. It refuses to overwrite an existing file. Only the gateway is exposed on loopback; stop using docker compose down. The named database volume retains defects. Before public deployment, configure HTTPS, secret management, centralized rate limiting, logging and backups.

## Services

| Service | Responsibility |
|---|---|
| Gateway (4100) | Static UI, login, scrypt password comparison, rate limiting, forwarding |
| Defects (4101) | SQLite persistence, prepared SQL, versioned transitions, audit events |
| Triage (4102) | Local Naive Bayes failure classification and deterministic boundary case generation |

Requests carry an expiring HMAC-signed token. Private services also require a separate internal key; the defect service checks reviewer privileges itself. The browser stores the token only in memory. Output uses textContent, not raw HTML. Input validation, payload limits, timeouts and an optimistic version check are included. These are development protections, not a production security certification. The demo has two shared role accounts rather than a user directory; there is no token revocation endpoint.

The gateway and triage have no database dependency and can be replicated with a load balancer, shared secrets and centralized rate limiting. The defect service uses a single SQLite writer with WAL and transactions; use PostgreSQL plus migrations before scaling to multiple distributed database writers. No throughput benchmark has been conducted.

## API contract

Send JSON with Bearer token after login. All writes use application/json.

- POST /api/login: username, password → token, role (200 or 401)
- GET /api/defects?status=open&limit=50 → items
- POST /api/defects: title (5–120 chars), severity (low/medium/high/critical) → defect (201)
- GET /api/defects/:id → defect
- PATCH /api/defects/:id: status, version → updated defect (200); invalid state 422, stale version 409, unauthorized closure 403
- GET /api/defects/:id/events → audit history
- POST /api/classify: message → category, confidence, recommendation
- POST /api/design: field, min, max → boundary test cases
- GET /health → aggregate service health

## AI assistance

The triage model trains a small multinomial Naive Bayes classifier at startup on labeled synthetic QA messages (locator, network, assertion, authorization). Its score is a model-relative probability, not validated real-world accuracy. Unknown or ambiguous failures require manual review. Boundary-value cases are generated deterministically; they are not claimed to be generative AI. No paid AI key or external service is needed.

## Verification

API tests use Playwright APIRequestContext for positive/negative paths, authorization, boundary inputs, lifecycle, audit events, filtering, stale versions, concurrent updates and malformed JSON. Database integrity checks query SQLite directly. A Java HttpClient suite independently checks REST contracts. UI suite exercises DOM/accessibility locators, Page Object Model, lifecycle actions, XSS-safe output and AI triage in a real browser. The CI matrix is configured for Chromium, Firefox and WebKit. Manual cases are in tests/manual-cases.md.

See TEST_STATUS.md for the exact verification outcome at packaging time.
