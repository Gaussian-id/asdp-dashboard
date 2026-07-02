# PRD: Next.js → Spring Boot → Oracle Migration

**Date:** 2026-07-02
**Status:** Delivered (POC)
**Scope:** APS Dashboard Home — introduce a Java Spring Boot backend between Next.js and Oracle, and use it to teach backend engineering fundamentals

---

## Problem Statement

The end user's engineering team is going to build their own Java Spring Boot backend
for APS in production. Until now, this workshop's Next.js app talked to Oracle
directly (`Next.js → Next.js API routes → Oracle`, via the `oracledb` driver — see
PRD 2). That architecture has two problems now that a real Java backend is entering
the picture:

1. **Wrong shape for the target architecture.** Production APS will be
   `Next.js → Java Spring Boot → Oracle`. Keeping Next.js talking to Oracle directly
   teaches the team the wrong integration pattern and leaves no reference
   implementation for the API-key auth, rate limiting, idempotency, and validation
   conventions the organisation actually needs from a backend service.
2. **Missing backend engineering fundamentals.** The end user explicitly wants this
   workshop to teach **software engineering**, not just "how to prompt an AI to build
   a dashboard." A real Spring Boot service — with authentication, rate limiting,
   input validation, and idempotent writes — is a concrete, inspectable artifact the
   team can read line-by-line before they write their own.

The goal is **not** to hand the team a finished production backend. It's a **POC that
demonstrates the pattern once, end-to-end, with enough of the boring-but-critical
plumbing done right** that the team can use it as a reference when they build their
own service.

---

## Solution

Introduce `01-backend-springboot/` — a Spring Boot 3.5 service that:

- Owns the direct Oracle connection (via HikariCP + JDBC), replacing Next.js's
  `oracledb` usage entirely.
- Re-exposes the same 7 read endpoints the dashboard already depends on, calling
  the **existing** Oracle stored procedures unchanged (`GET_KPI_SANDAR`,
  `GET_FILTER_OPTIONS`, etc.) via `JdbcTemplate`/`SimpleJdbcCall` — no SQL rewritten.
- Adds **one new write endpoint**, `POST /v1/dashboard/service-requests`, built with
  Spring Data JPA against new `T_SERVICE_ORDER` / `T_SERVICE_ORDER_ITEM` entities.
  This is the vehicle for demonstrating idempotency end-to-end — reads alone can't
  demonstrate "retry-safe writes."
- Implements the ASDP internal-API standard: `AIF-*` headers, Bearer token auth,
  URL path versioning (`/v1/`), and a standard `{ status, data, error }` JSON
  envelope on every response.
- Implements four backend best practices explicitly, each as inspectable, separated
  code rather than a framework black box:
  1. **Validation** — `jakarta.validation` annotations on request DTOs, mirrored by
     Zod validation in the Next.js Server Action (defense-in-depth).
  2. **API-key auth** — `AifAuthFilter` checks `AIF-Client-ID` + `AIF-Authentication`
     (Bearer token) against a config-driven client registry (`AifProperties`), plus
     a request-timestamp freshness check.
  3. **Rate limiting** — `RateLimitFilter` using Bucket4j, in-memory, per-client,
     with **separate** read/write buckets so a burst of dashboard reads can't starve
     a write.
  4. **Idempotency** — a DB-backed `T_IDEMPOTENCY_KEY` table + `IdempotencyInterceptor`
     that requires `AIF-Idempotency-Key` on every write, replays the cached response
     byte-for-byte on a repeated key, and rejects (`409`) a reused key with a
     different body.
- Next.js keeps its existing `IDashboardProvider` seam. A new `SpringBootProvider`
  implements it (alongside the existing `SupabaseProvider`, used as a
  no-infrastructure-required demo/fallback mode); the UI and API routes are
  completely unaware of which provider is active.
- The former `OracleProvider` / `oracleClient.ts` / `oracledb` dependency is removed
  from Next.js entirely — Spring Boot is now the only thing that talks to Oracle
  directly.

### Why "approach 2 — hybrid" for reads vs. writes

Reads go through raw JDBC calls to the **existing** stored procedures (no SQL
rewritten, minimal risk, fastest path to feature parity). The one write endpoint
uses Spring Data JPA instead, specifically so the reference implementation shows
**both** patterns a real Spring Boot service will need — direct JDBC for
legacy/read-heavy paths, and JPA for new transactional writes — rather than
picking one pattern and pretending it's the only one that exists.

---

## User Stories

### Learning / teaching stories

1. As an engineer on the team who will build the real Spring Boot service, I want a
   working reference implementation of API-key auth, rate limiting, validation, and
   idempotency, so that I can read real code instead of a slide deck before writing
   my own.
2. As an engineer, I want to see idempotency actually demonstrated with a live retry
   — not just described — so that I understand *why* the pattern matters (duplicate
   service orders are a real operational risk, not an academic concern).
3. As an engineer, I want the write endpoint to fail loudly and specifically
   (400 for validation, 401/403 for auth, 409 for idempotency-key reuse, 429 for
   rate limit) rather than a generic 500, so I understand what each cross-cutting
   concern actually protects against.

### Developer / operator stories

4. As a developer, I want Next.js to keep working against the exact same
   `IDashboardProvider` interface, so that swapping the backend from Oracle-direct
   to Spring Boot required zero changes to any UI component.
5. As a developer, I want the Spring Boot service documented via OpenAPI/Swagger UI,
   so that any consumer (Next.js today, another internal service tomorrow) can
   discover the contract without reading Java source.
6. As a developer, I want a Next.js Server Action for creating a service request
   that generates one idempotency key per logical submission and reuses it on
   retries, so that a flaky network or a double-click can't create a duplicate
   order.
7. As a developer, I want the old `oracledb` direct-connection code path fully
   removed once Spring Boot is verified, so the codebase has one obvious way to
   reach Oracle, not two competing ones.

---

## What Was Delivered

### `01-backend-springboot/` (new)

| Concern | Implementation |
| --- | --- |
| Framework | Spring Boot 3.5.16, Java 21 target (Java 26 runtime), Maven |
| DB connectivity | `ojdbc11` 23.9.0.25.07 + HikariCP, same VPS Oracle instance as before |
| Reads (7 endpoints) | `DashboardReadRepository` (`JdbcTemplate`/`SimpleJdbcCall`) → existing stored procedures, unchanged |
| Write (1 endpoint) | `ServiceOrder`/`ServiceOrderItem` JPA entities, `ServiceRequestWriteService`, `@Transactional` |
| Auth | `AifAuthFilter` — `AIF-Client-ID` + `AIF-Authentication: Bearer <token>` + `AIF-Request-Timestamp`, checked against `AifProperties` client registry |
| Rate limiting | `RateLimitFilter` — Bucket4j, per-client, separate read/write buckets, `X-RateLimit-Remaining` / `Retry-After` headers |
| Idempotency | `T_IDEMPOTENCY_KEY` (Flyway `V1__create_idempotency_key_table.sql`), `IdempotencyInterceptor`, `IdempotencyService`, `AIF-Idempotency-Replayed: true` response header on replay |
| Validation | `jakarta.validation` on `CreateServiceRequestRequest` / `ServiceOrderItemRequest` |
| Error handling | `GlobalExceptionHandler` → standard `{ status: "error", error: { code, message, details } }` envelope |
| API docs | springdoc-openapi 2.8.17 — Swagger UI at `/swagger-ui.html`, spec at `/v3/api-docs`, snapshot committed to `docs/openapi/dashboard-backend-v1.openapi.json` |
| Versioning | All routes under `/v1/dashboard/*` |

Endpoints: `GET /v1/dashboard/{kpi-sandar, kpi-service, chart-revenue, chart-production, service-requests, dock-availability, filter-options}` and `POST /v1/dashboard/service-requests`.

### `00-front-end/` (changed)

- `src/providers/SpringBootProvider.ts` (new) — implements `IDashboardProvider` via `springBootClient.ts`.
- `src/lib/springBootClient.ts` (new) — server-only HTTP client: builds `AIF-*` headers, unwraps the `{ status, data, error }` envelope, surfaces `AIF-Idempotency-Replayed` to callers.
- `src/providers/IDashboardProvider.ts` — added optional `createServiceRequest()`, kept optional so `SupabaseProvider` doesn't need to implement a write path it has no backing procedure for.
- `src/providers/ProviderFactory.ts` — `DB_PROVIDER=springboot|supabase`. Both providers are now statically imported (the old lazy `require()` existed only to keep the native `oracledb` module out of the browser bundle; with `oracledb` gone, static imports are simpler and also fixed a latent Vitest module-resolution bug).
- `src/actions/createServiceRequest.ts` (new) — Server Action: Zod validation mirroring the Java DTOs, forwards to `provider.createServiceRequest()`.
- `src/components/dashboard/CreateServiceRequestForm.tsx` (new) — minimal form (port, service type, quantity) with an explicit **"Kirim Ulang (kunci sama)"** (resend, same key) button that deliberately replays the last submission so the idempotency behavior is directly observable in the UI, not just in server logs.
- `src/lib/serviceTypes.ts` (new) — static `M_SERVICE_TYPE` lookup for the form (see file comment for why this is inlined rather than a new endpoint — kept in scope-for-idempotency-demo only).
- Removed entirely: `src/providers/OracleProvider.ts`, `src/lib/oracleClient.ts`, `scripts/test-oracle-connection.cjs`, the `oracledb` + `@types/oracledb` dependencies, and the `DB_PROVIDER=oracle` branch.

---

## Verification Performed

- **All 7 read endpoints**, curl-tested directly against Spring Boot (auth success/failure, validation errors, rate-limit headers) and again through the Next.js API routes (`/api/dashboard/*`) to confirm the full `Next.js → Spring Boot → Oracle` path.
- **Write endpoint idempotency**, tested at the Spring Boot layer directly: identical `AIF-Idempotency-Key` + body → same `serviceOrderId` returned, `AIF-Idempotency-Replayed: true` header present, no duplicate `T_SERVICE_ORDER` row. Different body with a reused key → `409`.
- **Full UI flow**, verified manually in-browser end to end: submit → order created → click "Kirim Ulang (kunci sama)" → UI shows the **"Replayed (idempotent)"** badge with the identical order number → service request table (refreshed via the Server Action's `onCreated` callback) shows exactly one row for that order despite two submissions.
- **Type safety**: `tsc --noEmit` clean after all changes.
- **Unit/integration tests**: `npm test` green except one pre-existing, unrelated Supabase seed-data count assumption (`expected 3, got 5` service requests) — not caused by this migration, left for separate follow-up.
- **OpenAPI**: Swagger UI and `/v3/api-docs` verified live; snapshot committed at `docs/openapi/dashboard-backend-v1.openapi.json`.

### Incidents encountered during this migration

- **Turbopack + concurrent JVM exhausted system resources and crashed the dev
  machine.** Running `mvn spring-boot:run` (which forks a second JVM by default)
  alongside `next dev`'s default Turbopack compiler pushed the machine (16GB RAM,
  ~2–3GB typically free under normal load) past a Windows resource limit
  (`ERROR_NO_SYSTEM_RESOURCES`), not just a RAM ceiling. **Fix:** run Spring Boot
  with `-Dspring-boot.run.fork=false` (single JVM) and a capped heap
  (`MAVEN_OPTS=-Xmx450m`), and switched Next.js's `dev`/`build` npm scripts to
  `next dev --webpack` / `next build --webpack` instead of the Turbopack default —
  Turbopack's native Rust thread pool was the specific trigger.
- **Maven couldn't resolve `maven-surefire-plugin`** (`certificate_unknown` /
  `PKIX path building failed`) when running `mvn package`, because that phase pulls
  in the test plugin and the corporate TLS-intercepting proxy isn't trusted by the
  JVM's default truststore (compare: Node needed `NODE_OPTIONS=--use-system-ca` for
  the same underlying reason). Worked around by using `mvn spring-boot:run`
  directly instead of packaging a jar, since `run` never binds the `test` phase.
- **`ORA-02291` (parent key not found)** on the first write-endpoint test — the test
  payload used a made-up `serviceTypeId` instead of one seeded in
  `oracle/seed.sql`'s `M_SERVICE_TYPE`. Fixed by using a real seeded ID.
- **`npm test` couldn't reach Supabase** (`fetch failed`) — the `test`/`test:watch`
  npm scripts were missing the `NODE_OPTIONS=--use-system-ca` flag that `dev`/
  `build`/`start` already had (see PRD 2's TLS incident). Added it for consistency.

---

## Non-Goals

- No deployment of the Spring Boot service — it runs locally only, per explicit
  instruction. Only the Oracle VPS instance is deployed.
- No production-grade secrets management (client tokens live in `application.yml`
  env vars / `AifProperties`, same trust level as the existing `.env.local` pattern).
- No automatic Next.js ↔ Spring Boot failover; if Spring Boot is down, the dashboard
  errors rather than falling back to Supabase.
- No pagination, sorting, or filtering beyond what the existing 7 procedures already
  support.
- The write path covers exactly one operation (`createServiceRequest`) — enough to
  demonstrate idempotency, not a full CRUD surface for service orders.
- `serviceTypeId` options in the create-request form are a small hardcoded list
  (see `src/lib/serviceTypes.ts`), not a real master-data endpoint.

---

## Related Documents

| Document | Location |
| --- | --- |
| PRD — Oracle Provider Migration (superseded for the Next.js↔DB hop) | `docs/prd/2026-07-01-oracle-provider-migration-prd.md` |
| PRD — Dashboard Home | `docs/prd/2026-06-30-aps-dashboard-home-prd.md` |
| OpenAPI snapshot | `docs/openapi/dashboard-backend-v1.openapi.json` |
| Spring Boot service source | `01-backend-springboot/` |
| Oracle schema / procedures / seed | `oracle/schema.sql`, `oracle/procedures.sql`, `oracle/seed.sql` |
