# APS Dashboard Home

**AINE System Development Workshop — ASDP Port Services (APS)**
**Workshop folder:** `1. [Dashboard] July 4 - 2026/`
**Status:** Implemented — `Next.js → Spring Boot → Oracle` backend, plus Supabase as a no-infrastructure demo provider, filter-driven Dashboard Home
**Last updated:** 2026-07-02

---

## Table of Contents

1. [Mission Brief](#1-mission-brief)
2. [Product Requirements Summary](#2-product-requirements-summary)
3. [Architecture](#3-architecture)
4. [Tech Stack](#4-tech-stack)
5. [Directory Structure](#5-directory-structure)
6. [Getting Started](#6-getting-started)
7. [Switching Database Providers](#7-switching-database-providers)
8. [API Routes Reference](#8-api-routes-reference)
9. [Structured Runtime Logging](#9-structured-runtime-logging)
10. [Testing](#10-testing)
11. [Debrief / Session History](#11-debrief--session-history)
12. [Known Limitations & Out of Scope](#12-known-limitations--out-of-scope)
13. [Related Documents](#13-related-documents)

---

## 1. Mission Brief

Port operations staff at PT ASDP Indonesia Ferry need a single screen — the **Dashboard Home** — to understand how port services (berthing / *Jasa Sandar*, fresh water / *Jasa Air Tawar*, fuel / *Jasa BBM*) are performing without jumping between spreadsheets or downstream modules.

The Gaussian workshop team's mission was delivered in three stages:

| Stage                                    | Mission                                                                                                                                                                                                | Outcome                                                                                                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Frontend-first MVP**                | Build the Dashboard Home visually faithful to the approved Figma design, backed by realistic ERD-aligned mock data in Supabase — no production backend yet.                                            | Shipped: KPI cards, revenue/production charts, service request table, dock availability widget, cascading Region → Branch → Port filters, all validated against `DRAFT ERD APS V2.5`.                                   |
| **2. Multi-provider database migration** | Introduce Oracle (the organisation's licensed enterprise database) as a second data provider **without breaking Supabase**, so the team can validate Oracle correctness before any production cutover. | Shipped: a provider abstraction (`IDashboardProvider`), 7 Next.js API routes, an Oracle schema + PL/SQL procedures + seed data running in Docker, and structured per-request logging to compare providers side-by-side. |
| **3. Spring Boot backend migration**     | The end user's team will build their own Java Spring Boot backend in production. Move the architecture to `Next.js → Spring Boot → Oracle`, and use the service as a teaching artifact for backend engineering fundamentals (auth, rate limiting, validation, idempotency) — not just AI-assisted UI building. | Shipped: `01-backend-springboot/` (Spring Boot 3.5), all 7 reads re-homed there via the existing stored procedures, one new idempotent write endpoint (`POST /v1/dashboard/service-requests`), `AIF-*` header auth, Bucket4j rate limiting, a DB-backed idempotency table, and OpenAPI docs. The old direct-to-Oracle `oracledb` path in Next.js was removed entirely. |

The provider seam (`IDashboardProvider`) — introduced in Stage 2 specifically so a future `SpringBootProvider` could be added without touching UI code — is exactly what made Stage 3 a backend swap with zero changes to any dashboard component.

---

## 2. Product Requirements Summary

Three PRDs govern this codebase. Full documents are linked in [Related Documents](#13-related-documents).

### PRD 1 — APS Dashboard Home (2026-06-30)

- **Problem:** No workshop-ready Dashboard Home existed that matched Figma, reflected ERD V2.5, and could be demoed quickly.
- **Solution:** Next.js 16 (`src/` layout) + Tailwind + Recharts, with Supabase as a **mock-data environment** (not production ASDP backend), seeded via the `asdp-supabase` MCP.
- **Key rule:** Filters (**Region / Branch / Port / Date Range**) recompute **only** the two charts (revenue pie, production bar). KPI cards, the service-request table, and the dock-availability widget were originally static — this was later upgraded so *all* widgets respect filters (see [Debrief](#11-debrief--session-history)).
- **Integration seam:** `dashboardService` — no UI component talks to Supabase directly.

### PRD 2 — Multi-Provider Database Architecture (2026-07-01)

- **Problem:** Tight coupling to Supabase created vendor lock-in, and the org requires Oracle as the licensed enterprise database. Browser-side Supabase calls also exposed the DB endpoint/key to the client — impossible to replicate with Oracle's Node-only driver.
- **Solution:** A provider abstraction (`IDashboardProvider`) selected once at server startup via `DB_PROVIDER=supabase|oracle`. **All** database access moved server-side behind 7 `/api/dashboard/*` routes; the browser now only calls `fetch()`.
- **Symmetry rule:** Oracle exposes 7 stored procedures with the exact same names/shapes as the 7 Supabase RPCs, and is seeded with the same 65 service orders across the same 3 ports so both providers return matching numbers.
- **Non-goals:** No automatic failover, no UI indicator of active provider, no Oracle-side RBAC beyond the workshop's permissive access.

### PRD 3 — Next.js → Spring Boot → Oracle Migration (2026-07-02)

- **Problem:** The end user's team will build their own Java Spring Boot backend in production (`Next.js → Spring Boot → Oracle`). Next.js talking to Oracle directly (PRD 2's Oracle provider) taught the wrong integration pattern and left no reference implementation of the backend engineering fundamentals (auth, rate limiting, validation, idempotency) the team needs before writing their own service.
- **Solution:** `01-backend-springboot/` now owns the Oracle connection. It re-exposes the same 7 reads via the existing stored procedures (JDBC, no SQL rewritten) and adds one new idempotent write endpoint (`POST /v1/dashboard/service-requests`, Spring Data JPA) built specifically to demonstrate retry-safe writes end-to-end. `SpringBootProvider` implements the same `IDashboardProvider` interface Oracle used to — zero UI changes. The old `OracleProvider` / `oracleClient.ts` / `oracledb` dependency was removed entirely.
- **Cross-cutting concerns delivered as inspectable code:** `AIF-*` header auth (`AifAuthFilter`), per-client Bucket4j rate limiting with separate read/write buckets (`RateLimitFilter`), a DB-backed idempotency table + interceptor (`IdempotencyInterceptor`), `jakarta.validation` on write DTOs (mirrored by Zod in the Next.js Server Action), and a standard `{ status, data, error }` envelope on every response.
- **Non-goals:** No deployment of the Spring Boot service (local-only; only the Oracle VPS instance is deployed), no production secrets management, no automatic Next.js↔Spring Boot failover, single write endpoint (not full service-order CRUD).

---

## 3. Architecture

### 3.1 System Architecture

```mermaid
graph TD
  Browser["Browser — React Client Components"]
  ApiClient["apiClient.ts (fetch-only, no DB deps)"]
  ServerAction["createServiceRequestAction (Server Action, Zod)"]
  NextServer["Next.js Server (SSR: page.tsx)"]
  DashSvc["dashboardService.ts (server-only)"]
  Routes["/api/dashboard/* Route Handlers"]
  Factory["ProviderFactory.getProvider()"]
  SupaProvider["SupabaseProvider"]
  SpringProvider["SpringBootProvider (springBootClient.ts, AIF- headers)"]
  SupaDB["Supabase Postgres (Cloud)"]
  SpringBoot["01-backend-springboot (Spring Boot, localhost:8080)"]
  OracleDB["Oracle Free 23ai (VPS)"]

  Browser -->|"user interaction"| ApiClient
  Browser -->|"submit form"| ServerAction
  ApiClient -->|"GET /api/dashboard/*"| Routes
  NextServer -->|"initial SSR data"| DashSvc
  DashSvc --> Factory
  Routes --> Factory
  ServerAction --> Factory
  Factory -->|"DB_PROVIDER=supabase"| SupaProvider
  Factory -->|"DB_PROVIDER=springboot"| SpringProvider
  SupaProvider -->|"supabase.rpc(fn, params)"| SupaDB
  SpringProvider -->|"GET/POST /v1/dashboard/* + AIF- headers"| SpringBoot
  SpringBoot -->|"JdbcTemplate (reads) / JPA (writes)"| OracleDB
```

**Why two entry points (`dashboardService` and API routes)?** `page.tsx` is a Server Component — it can call `dashboardService.ts` directly during SSR with zero HTTP overhead. `DashboardClient.tsx` is a Client Component — it must go through `apiClient.ts` → HTTP → API route, because the raw provider/SDK logic must never be bundled into browser JavaScript. The one write operation (`createServiceRequest`) skips the API-route layer entirely and goes through a Next.js **Server Action** instead — see [§3.7](#37-request-sequence--creating-a-service-request-idempotent-write).

**Only Spring Boot talks to Oracle directly.** Next.js no longer has an Oracle driver at all — the old `OracleProvider` / `oracleClient.ts` (`oracledb`) path from PRD 2 was removed once `SpringBootProvider` was verified (PRD 3).

### 3.2 Provider Abstraction (Class Diagram)

```mermaid
classDiagram
  class IDashboardProvider {
    <<interface>>
    +getKpiSandar(filters)
    +getKpiService(code, filters)
    +getChartRevenue(filters)
    +getChartProduction(filters)
    +getLatestServiceRequests(filters, limit)
    +getDockAvailability(filters)
    +getFilterOptions()
    +createServiceRequest(input, idempotencyKey)?
  }
  class SupabaseProvider {
    -client SupabaseClient
    +getKpiSandar(filters)
    +getKpiService(code, filters)
    +getChartRevenue(filters)
    +getChartProduction(filters)
    +getLatestServiceRequests(filters, limit)
    +getDockAvailability(filters)
    +getFilterOptions()
  }
  class SpringBootProvider {
    +getKpiSandar(filters)
    +getKpiService(code, filters)
    +getChartRevenue(filters)
    +getChartProduction(filters)
    +getLatestServiceRequests(filters, limit)
    +getDockAvailability(filters)
    +getFilterOptions()
    +createServiceRequest(input, idempotencyKey)
  }
  class ProviderFactory {
    -_provider IDashboardProvider
    +getProvider() IDashboardProvider
  }
  class springBootClient {
    +springBootRequest(path, options)
    +springBootRequestWithReplay(path, options)
  }

  IDashboardProvider <|.. SupabaseProvider : implements
  IDashboardProvider <|.. SpringBootProvider : implements
  ProviderFactory ..> SupabaseProvider : instantiates when supabase
  ProviderFactory ..> SpringBootProvider : instantiates when springboot
  SpringBootProvider --> springBootClient : uses
```

`ProviderFactory` is a lazy singleton — the first call to `getProvider()` reads `DB_PROVIDER` from the environment and caches the matching instance for the lifetime of the server process. Both providers are plain static imports now; the previous lazy `require()` pattern existed only to keep the native `oracledb` module out of the browser bundle, and that requirement disappeared along with `OracleProvider` in PRD 3. `createServiceRequest` is optional on the interface — only `SpringBootProvider` implements it, since it exists specifically to demonstrate idempotency and `SupabaseProvider` has no backing write procedure.

### 3.3 Request Sequence — Applying a Filter

```mermaid
sequenceDiagram
  participant User
  participant FilterBar
  participant DashboardClient
  participant ApiClient as "apiClient.ts"
  participant Route as "API Route"
  participant Factory as "ProviderFactory"
  participant Provider as "Active Provider"
  participant DB as "Supabase RPC or Spring Boot"

  User->>FilterBar: Select Region / Branch / Port / Date
  FilterBar->>DashboardClient: onApply(filters)
  DashboardClient->>DashboardClient: show loading overlay
  DashboardClient->>ApiClient: getDashboardHome(filters) + getChartData(filters)
  ApiClient->>Route: "GET /api/dashboard/kpi-sandar?portId=...&dateFrom=..."
  Route->>Factory: getProvider()
  Factory-->>Route: singleton instance
  Route->>Provider: getKpiSandar(resolvedFilters)
  Provider->>DB: "supabase.rpc(fn) OR GET /v1/dashboard/kpi-sandar + AIF- headers"
  DB-->>Provider: "rows OR { status, data, error } envelope"
  Provider-->>Route: RpcKpiSandar
  Route->>Route: withProviderLog records duration + summary
  Route-->>ApiClient: "200 JSON"
  ApiClient-->>DashboardClient: typed view model
  DashboardClient->>DashboardClient: setState, re-render cards + charts
  DashboardClient->>User: hide loading overlay
```

This same sequence repeats in parallel for all 7 endpoints (`kpi-sandar`, `kpi-service` ×2, `chart-revenue`, `chart-production`, `service-requests`, `dock-availability`) — `getDashboardHome()` and `getChartData()` fire them with `Promise.all`. When `DB_PROVIDER=springboot`, Spring Boot itself resolves each call to a `JdbcTemplate` call against the same Oracle stored procedures Next.js used to call directly.

### 3.7 Request Sequence — Creating a Service Request (Idempotent Write)

The one write operation deliberately skips API routes entirely — it goes through a
**Server Action** — and is the vehicle for demonstrating idempotency end-to-end:

```mermaid
sequenceDiagram
  participant User
  participant Form as "CreateServiceRequestForm"
  participant Action as "createServiceRequestAction (Zod)"
  participant Provider as "SpringBootProvider"
  participant SB as "Spring Boot"
  participant Interceptor as "IdempotencyInterceptor"
  participant Oracle

  User->>Form: Open form (generates AIF-Idempotency-Key = crypto.randomUUID())
  User->>Form: Fill in port / service type / quantity, click "Kirim Request"
  Form->>Action: createServiceRequestAction(input, idempotencyKey)
  Action->>Action: Zod-validate input (defense-in-depth)
  Action->>Provider: createServiceRequest(input, idempotencyKey)
  Provider->>SB: "POST /v1/dashboard/service-requests + AIF-Idempotency-Key"
  SB->>Interceptor: preHandle() — key seen before?
  alt First time seeing this key
    Interceptor->>SB: let request through
    SB->>Oracle: INSERT T_SERVICE_ORDER + T_SERVICE_ORDER_ITEM (JPA, @Transactional)
    Oracle-->>SB: new serviceOrderId
    SB->>Interceptor: record(response) for future replay
    SB-->>Provider: "201 { serviceOrderId, orderStatus: PENDING }"
  else Key + body seen before (user clicks "Kirim Ulang")
    Interceptor-->>SB: replay cached response, skip the handler
    SB-->>Provider: "201 + header AIF-Idempotency-Replayed: true (same serviceOrderId)"
  else Key seen before, different body
    Interceptor-->>SB: 409 IDEMPOTENCY_KEY_CONFLICT
  end
  Provider-->>Action: CreateServiceRequestResult { ..., replayed }
  Action-->>Form: { ok: true, data, replayed }
  Form->>User: Show order + "Replayed (idempotent)" badge when replayed
  Form->>DashboardClient: onCreated() → re-fetch service request table
```

Manually verified in-browser: submitting, then clicking **"Kirim Ulang (kunci sama)"**
(resend, same key) returns the identical `serviceOrderId` with the "Replayed
(idempotent)" badge, and the service request table shows exactly one row for that
order despite two submissions.

### 3.4 Data Flow — ERD to UI

```mermaid
graph LR
  ERD["DRAFT ERD APS V2.5"]
  SupaMig["Supabase Migrations (asdp-supabase MCP)"]
  SupaSeed["Supabase Seed Data"]
  SupaTypes["Generated Types src/types/database.ts"]
  OraSchema["oracle/schema.sql"]
  OraProcs["oracle/procedures.sql"]
  OraSeed["oracle/seed.sql"]
  SB["01-backend-springboot (JdbcTemplate reads / JPA writes)"]
  Svc["dashboardService.ts / apiClient.ts"]
  UI["Dashboard UI Components"]

  ERD --> SupaMig --> SupaSeed --> SupaTypes --> Svc
  ERD --> OraSchema --> OraProcs --> OraSeed --> SB --> Svc
  Svc --> UI
```

`oracle/schema.sql` and `oracle/procedures.sql` are unchanged since PRD 2 — Spring Boot calls the exact same stored procedures for reads. It adds one net-new table of its own (`T_IDEMPOTENCY_KEY`, via Flyway) that isn't part of the ERD.

### 3.5 Simplified Entity Relationship Diagram

Applies identically to both Supabase (`snake_case`) and Oracle (`UPPER_CASE`) — same logical model, different physical naming convention.

```mermaid
erDiagram
  M_REGION {
    string region_id PK
    string region_name
  }
  M_BRANCH {
    string branch_id PK
    string region_id FK
    string branch_name
  }
  M_PORT {
    string port_id PK
    string branch_id FK
    string port_name
  }
  M_SHIP {
    string ship_id PK
    string ship_name
    string ship_type
  }
  M_SERVICE_TYPE {
    string service_type_id PK
    string service_code
    string service_name
  }
  T_SERVICE_ORDER {
    string service_order_id PK
    string port_id FK
    string ship_id FK
    string order_status
    timestamp created_date
  }
  T_SERVICE_ORDER_ITEM {
    string order_item_id PK
    string service_order_id FK
    string service_type_id FK
  }
  T_SERVICE_EXECUTION {
    string execution_id PK
    string order_item_id FK
    number quantity_actual
  }
  T_BERTHING_EVENT {
    string berthing_id PK
    string service_order_id FK
    number calculated_calls
  }
  T_INVOICE {
    string invoice_id PK
    string service_order_id FK
    date invoice_date
  }
  T_INVOICE_DETAIL {
    string invoice_detail_id PK
    string invoice_id FK
    string service_type_id FK
    number line_total
  }
  DOCK_AVAILABILITY {
    number id PK
    string port_id FK
    string dock_type
    number occupied_slots
    number total_slots
  }

  M_REGION ||--o{ M_BRANCH : contains
  M_BRANCH ||--o{ M_PORT : contains
  M_PORT ||--o{ T_SERVICE_ORDER : receives
  M_PORT ||--o{ DOCK_AVAILABILITY : tracks
  M_SHIP ||--o{ T_SERVICE_ORDER : requests
  T_SERVICE_ORDER ||--o{ T_SERVICE_ORDER_ITEM : contains
  T_SERVICE_ORDER ||--o{ T_BERTHING_EVENT : logs
  T_SERVICE_ORDER ||--o{ T_INVOICE : billed_as
  M_SERVICE_TYPE ||--o{ T_SERVICE_ORDER_ITEM : classifies
  T_SERVICE_ORDER_ITEM ||--o{ T_SERVICE_EXECUTION : fulfilled_by
  T_INVOICE ||--o{ T_INVOICE_DETAIL : lines
  M_SERVICE_TYPE ||--o{ T_INVOICE_DETAIL : priced_as
```

> `DOCK_AVAILABILITY` is a **workshop extension**, not part of ERD V2.5 — `M_DOCK` has no capacity columns, so this supplemental table fills that gap in both databases.

### 3.6 Local Infrastructure Topology

```mermaid
graph LR
  subgraph devMachine ["Developer Machine (Windows)"]
    NextDev["next dev --webpack — localhost:3000"]
    SpringDev["mvn spring-boot:run — localhost:8080"]
  end
  subgraph cloud ["Supabase Cloud"]
    SupaPg["Postgres + 7 RPC functions"]
  end
  subgraph vps ["VPS (deployed)"]
    OracleVps["Oracle Free 23ai — the only thing actually deployed"]
  end

  NextDev -->|"DB_PROVIDER=springboot"| SpringDev
  NextDev -->|"DB_PROVIDER=supabase (via NODE_OPTIONS=--use-system-ca)"| SupaPg
  SpringDev -->|"JDBC over the network"| OracleVps
```

Both `next dev` and `mvn spring-boot:run` are **local-only** — neither is deployed.
`next dev` defaults to `--webpack` (not Turbopack) because running Turbopack's
native thread pool alongside a Spring Boot JVM was observed to exhaust Windows
system resources on memory-constrained machines (see PRD 3's incident log).

---

## 4. Tech Stack

| Layer              | Technology                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------- |
| Framework          | Next.js 16 (App Router, webpack — see [§3.6](#36-local-infrastructure-topology)), `src/` directory layout |
| Language           | TypeScript (strict)                                                                     |
| Validation (edge)  | Zod (Server Actions)                                                                     |
| Styling            | Tailwind CSS 4                                                                          |
| Charts             | Recharts                                                                                |
| Icons              | lucide-react                                                                            |
| Demo mock DB       | Supabase (Postgres), via `@supabase/supabase-js`                                        |
| Backend service    | `01-backend-springboot` — Spring Boot 3.5, Java 21, Maven (see its own README)           |
| Enterprise DB      | Oracle Free 23ai (VPS) — reached only via the Spring Boot service, never from Next.js    |
| Testing            | Vitest + Testing Library + jsdom                                                        |
| Package manager    | npm (bun-compatible; both `npm run dev` / `bun run dev` work)                            |

---

## 5. Directory Structure

```text
1. [Dashboard] July 4 - 2026/
  00-front-end/                           # This app — Next.js 16
    docs/
      prd/                                 # Product Requirements Documents
      devlog/                              # Chronological bug-fix write-ups
      openapi/dashboard-backend-v1.openapi.json  # Committed snapshot of the Spring Boot API contract
      deployment/                          # VPS Oracle deployment guide
      superpowers/specs/                   # Design spec (approved)
    oracle/
      schema.sql                          # ERD V2.5-aligned Oracle DDL
      procedures.sql                      # 7 PL/SQL stored procedures
      seed.sql                            # Replicates Supabase workshop data
    src/
      app/
        page.tsx                          # SSR entry — calls dashboardService directly
        layout.tsx
        api/dashboard/
          _shared.ts                      # parseFilters(), errorResponse()
          kpi-sandar/route.ts
          kpi-service/route.ts
          chart-revenue/route.ts
          chart-production/route.ts
          service-requests/route.ts        # GET only — writes go through the Server Action below
          dock-availability/route.ts
          filter-options/route.ts
      actions/
        createServiceRequest.ts           # Server Action — Zod validation, idempotency key passthrough
      providers/
        IDashboardProvider.ts             # The abstraction seam
        SupabaseProvider.ts
        SpringBootProvider.ts             # Talks to 01-backend-springboot
        ProviderFactory.ts                # DB_PROVIDER switch
      services/
        dashboardService.ts               # Server-only; used by page.tsx (SSR)
        apiClient.ts                      # Browser-safe fetch client
        aggregations.ts                   # Pure aggregation helpers (unit tested)
        supabaseClient.ts
      lib/
        springBootClient.ts               # AIF- header contract, envelope unwrapping, replay detection
        serviceTypes.ts                   # Static M_SERVICE_TYPE lookup for the create-request form
        withProviderLog.ts                # Structured logging wrapper
        constants.ts
        format.ts
      components/
        layout/                           # AppShell, Sidebar, Header
        dashboard/                        # FilterBar, KPI cards, charts, tables, widgets
          CreateServiceRequestForm.tsx    # "Service Request Baru" form + idempotent-replay demo
        ui/                               # Badge, Card, Select, ProgressBar, Toast
      hooks/useDashboardFilters.ts
      types/erd/                          # Hand-maintained ERD-aligned view models
    .env.local                            # Supabase creds + Spring Boot base URL/client token (not committed)
    package.json
  01-backend-springboot/                  # Spring Boot 3.5 service — Next.js → this → Oracle (VPS)
    src/main/java/com/asdp/dashboard/
      controller/                         # 7 GET + 1 POST endpoint, all under /v1/dashboard/*
      service/                            # DashboardReadService, ServiceRequestWriteService, IdempotencyService
      repository/                         # JdbcTemplate (reads) + Spring Data JPA (writes)
      entity/                             # ServiceOrder, ServiceOrderItem, IdempotencyRecord
      filter/                             # AifAuthFilter, RateLimitFilter, RequestBodyCachingFilter
      interceptor/IdempotencyInterceptor.java
      exception/GlobalExceptionHandler.java
      dto/                                # request/, response/, ApiResponse, ApiError envelope
      config/                             # AifProperties, FilterConfig, WebConfig, OpenApiConfig
    src/main/resources/
      application.yml
      db/migration/V1__create_idempotency_key_table.sql
    pom.xml
    README.md                             # How to run it, env vars, idempotency curl walkthrough
```

---

## 6. Getting Started

### 6.1 Prerequisites

- Node.js 20+
- Java 21+ and Maven (only if running the `springboot` provider — see `01-backend-springboot/README.md`)
- Network access to the Oracle VPS (only needed by the Spring Boot service, not by Next.js directly)
- npm (or bun)

### 6.2 Install

```bash
npm install
```

### 6.3 Environment variables (`.env.local`)

```bash
# ── Supabase (no-infrastructure demo provider) ────────────────────────────
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# ── Database Provider ─────────────────────────────────────────────────────
# "springboot" or "supabase" — defaults to "supabase" if unset
DB_PROVIDER=springboot

# ── Spring Boot (only needed when DB_PROVIDER=springboot) ────────────────
# Must match 01-backend-springboot's server.port and aif.clients[0] entry.
SPRING_BOOT_BASE_URL=http://localhost:8080
SPRING_BOOT_CLIENT_ID=nextjs-dashboard
SPRING_BOOT_CLIENT_TOKEN=local-dev-secret-change-me
```

Next.js has **no Oracle credentials of its own** — Oracle connectivity lives entirely in `01-backend-springboot`'s own `.env` (`ORACLE_HOST` / `ORACLE_PORT` / `ORACLE_SERVICE` / `ORACLE_USER` / `ORACLE_PASSWORD`, pointed at the VPS).

### 6.4 Run with Supabase (no backend required)

```bash
npm run dev
```

Open `http://localhost:3000`.

> **Corporate proxy note:** if `fetch failed` / TLS errors appear when calling Supabase, it is because Node 20+ `fetch` does not trust the Windows certificate store by default. All npm scripts (`dev`, `build`, `start`, `test`) already run with `cross-env NODE_OPTIONS=--use-system-ca` baked in — no manual flag needed.

### 6.5 Run with Spring Boot → Oracle

```bash
# Terminal 1 — start the backend (see 01-backend-springboot/README.md for full detail,
# including the memory-constrained -Xmx flags used on resource-limited machines)
cd ../01-backend-springboot
mvn spring-boot:run

# Terminal 2 — point Next.js at it and start the frontend
#   (set DB_PROVIDER=springboot in .env.local first)
cd ../00-front-end
npm run dev
```

Verify the backend independently before wiring up the UI:

```bash
curl http://localhost:8080/v1/dashboard/filter-options \
  -H "AIF-Client-ID: nextjs-dashboard" \
  -H "AIF-Authentication: Bearer local-dev-secret-change-me" \
  -H "AIF-Request-Timestamp: $(date +%s)"
```

> **Resource note (Windows):** running Turbopack's native thread pool alongside a Spring Boot JVM was observed to exhaust system resources on memory-constrained laptops (`ThreadPoolBuildError` / "Insufficient system resources"). `npm run dev` defaults to `--webpack` for this reason. If you still hit resource pressure, run `mvn spring-boot:run -Dspring-boot.run.jvmArguments="-Xmx450m" -Dspring-boot.run.fork=false` and cap Next.js with `NODE_OPTIONS=--max-old-space-size=768`.

---

## 7. Switching Database Providers

Provider selection is **build-time / process-start-time**, not a runtime toggle:

1. Edit `.env.local`: `DB_PROVIDER=springboot` or `DB_PROVIDER=supabase`
2. If switching to `springboot`, make sure `01-backend-springboot` is running (§6.5)
3. Restart the dev server (`Ctrl+C`, then `npm run dev`)
4. Confirm in the server console:
   ```text
   [ProviderFactory] Active DB provider: springboot
   ```

No code changes, no component changes — the entire UI is provider-agnostic because it only ever talks to `apiClient.ts` / `dashboardService.ts` / the `createServiceRequest` Server Action.

---

## 8. API Routes Reference

All GET routes accept optional query params: `portId`, `branchId`, `regionId`, `dateFrom`, `dateTo` (all filters are additive AND conditions; omit for "all"). Under `DB_PROVIDER=springboot`, each one is a thin proxy to the matching `/v1/dashboard/*` endpoint on `01-backend-springboot` (AIF- headers attached server-side, never exposed to the browser).

| Route                              | Maps to `IDashboardProvider` method        | Extra params                                        |
| ---------------------------------- | ------------------------------------------ | --------------------------------------------------- |
| `/api/dashboard/kpi-sandar`        | `getKpiSandar(filters)`                    | —                                                   |
| `/api/dashboard/kpi-service`       | `getKpiService(code, filters)`             | `serviceCode` (`BBM` \| `AIR`)                      |
| `/api/dashboard/chart-revenue`     | `getChartRevenue(filters)`                 | —                                                   |
| `/api/dashboard/chart-production`  | `getChartProduction(filters)`              | —                                                   |
| `/api/dashboard/service-requests`  | `getLatestServiceRequests(filters, limit)` | `limit` (default 5)                                 |
| `/api/dashboard/dock-availability` | `getDockAvailability(filters)`             | —                                                   |
| `/api/dashboard/filter-options`    | `getFilterOptions()`                       | — (no filters — returns all regions/branches/ports) |

Every route wraps its provider call in `withProviderLog()` (see below) and returns `{ error: string }` with HTTP 500 on provider failure.

The one write operation is **not** an API route — it is a Server Action, since it only needs to be invoked from the dashboard's own form, not from arbitrary browser `fetch()` calls:

| Server Action                | Maps to `IDashboardProvider` method            | Backing endpoint (springboot only)    |
| ------------------------------ | ------------------------------------------------ | ---------------------------------------- |
| `createServiceRequestAction` | `createServiceRequest(input, idempotencyKey)`  | `POST /v1/dashboard/service-requests`    |

`createServiceRequestAction` Zod-validates the payload and the UUID idempotency key before calling the provider, then surfaces `{ ok, data, replayed }` (or `{ ok: false, error }`) to `CreateServiceRequestForm.tsx`. It returns a clear error if invoked while `DB_PROVIDER=supabase`, since `SupabaseProvider` has no backing write procedure.

---

## 9. Structured Runtime Logging

Every API route call is logged server-side with provider tag, endpoint, duration, and a numeric data summary (`src/lib/withProviderLog.ts`):

```text
[DB:springboot] kpi-sandar             →  142ms  | calls=1293  revenue=10239000000  ships=12
[DB:supabase]   chart-revenue          →   38ms  | rows=3
[DB:supabase]   filter-options         →   22ms  | regions=2  branches=3  ports=3
[DB:springboot] dock-availability      →   19ms  | port=Pelabuhan Merak  terminals=2
```

This is the primary tool for comparing Supabase vs Spring Boot (→ Oracle) correctness and latency side-by-side without instrumenting a separate APM. Spring Boot itself also logs every request at `DEBUG` (`com.asdp.dashboard`), including auth/rate-limit/idempotency filter decisions.

---

## 10. Testing

```bash
npm run test        # run once
npm run test:watch  # watch mode
```

| Module                | Test type                             | File                                    |
| --------------------- | ------------------------------------- | --------------------------------------- |
| `aggregations.ts`     | Unit (pure functions)                 | `src/services/aggregations.test.ts`     |
| `dashboardService.ts` | Integration (against live Supabase)   | `src/services/dashboardService.test.ts` |
| Dashboard page        | Manual visual comparison vs Figma PNG | —                                       |

Provider/API-route tests should mock `IDashboardProvider` and assert only the HTTP contract (status code + JSON shape) per the Oracle migration PRD's testing decisions — no test should depend on which SQL statement or backend call was made internally. `dashboardService.test.ts` pins `process.env.DB_PROVIDER = "supabase"` at the top of the file regardless of `.env.local`, since local dev commonly points `DB_PROVIDER` at `springboot` to exercise the Java backend manually — this suite is specifically about the Supabase RPC contract.

---

## 11. Debrief / Session History

Chronological summary of major implementation milestones and incidents, newest first. Full write-ups for select items live in `docs/devlog/`.

### 2026-07-02 — Independent verification pass (backend handover)

The Spring Boot migration above was implemented in a prior session that hit an API limit before it could be verified live. This pass re-verified the whole stack from scratch, against the real Oracle VPS (`62.84.180.200:20521/FREE`), with both servers actually running and a real headless browser driving the UI — not just re-reading the code.

- **Backend, via `curl` against `localhost:8080`:** all 7 read endpoints return real Oracle data; the full auth-rejection matrix (missing `AIF-Client-ID`, missing/wrong `AIF-Authentication`, unknown client, stale `AIF-Request-Timestamp`) all correctly return 401; a 130-request concurrent burst against the 100/min read bucket produced 116×200 + 14×429 with correct `Retry-After` / `X-RateLimit-Remaining` headers; the idempotent write path was driven through all three branches — fresh key → 201 create, same key + same body → 201 replay with `AIF-Idempotency-Replayed: true` and the identical `serviceOrderId`, same key + different body → 409 `IDEMPOTENCY_KEY_REUSED` with no duplicate row.
- **Frontend, via a headless-browser click-through:** dashboard loads all 7 widgets with real data through `SpringBootProvider`, zero console errors, zero failed requests; submitted the "Buat Service Request Baru" form, then clicked "Kirim Ulang (kunci sama)" and confirmed the identical `serviceOrderNo` with the "Replayed (idempotent)" badge.

**Non-code issues hit and resolved (not application bugs):**

- Backend failed to start with "Port 8080 was already in use" — root cause was an orphaned `java` process from an earlier misconfigured background launch in this session, not a code defect. Killed the stray process and restarted cleanly.
- First write-endpoint test hit `ORA-02291` — same class of issue documented below (test data used a service *code* instead of the FK UUID from `serviceTypes.ts`), confirming the existing incident note still applies.
- `01-backend-springboot/.gitignore` — added `.env` (the file holding live Oracle credentials for local runs was previously ungitignored by omission).

### 2026-07-02 — Spring Boot backend migration (major feature)

Delivered per PRD 3 in full — see `docs/prd/2026-07-02-springboot-migration-prd.md` for the narrative write-up.

- `01-backend-springboot/` — new Maven project, Java 21, Spring Boot 3.5.16, Oracle JDBC (`ojdbc11`) + HikariCP
- All 7 reads re-homed to `/v1/dashboard/*` GET endpoints, calling the same stored procedures via `JdbcTemplate` (no SQL rewritten)
- New `POST /v1/dashboard/service-requests` — Spring Data JPA (`ServiceOrder` / `ServiceOrderItem`), `@Transactional`, built specifically to demonstrate idempotency end-to-end
- Cross-cutting concerns as inspectable code: `AifAuthFilter` (Bearer token + `AIF-*` headers), `RateLimitFilter` (Bucket4j, separate read/write buckets per client), `IdempotencyInterceptor` + `T_IDEMPOTENCY_KEY` (Flyway-managed), `GlobalExceptionHandler`, `jakarta.validation` on request DTOs, standard `{ status, data, error }` envelope
- `springdoc-openapi` wired — Swagger UI at `/swagger-ui.html`, spec snapshotted to `docs/openapi/dashboard-backend-v1.openapi.json`
- Next.js: `SpringBootProvider` + `springBootClient.ts` (attaches `AIF-*` headers server-side), `createServiceRequestAction` Server Action (Zod validation), `CreateServiceRequestForm.tsx` (submit / "Kirim Ulang" replay / new-request flows, shows a "Replayed (idempotent)" badge)
- Removed `OracleProvider.ts`, `oracleClient.ts`, `scripts/test-oracle-connection.cjs`, `oracledb` + `@types/oracledb` — Next.js no longer has any direct Oracle connectivity

**Incidents fixed during this migration:**

- Maven `mvn package` failed with `PKIX path building failed` (same corporate TLS-proxy issue as Supabase) resolving `maven-surefire-plugin` — worked around by using `mvn spring-boot:run` (compile-phase only) instead of `package`/`test`
- Next.js dev server crashed with `ThreadPoolBuildError` / "Insufficient system resources" — Turbopack's native thread pool alongside a Spring Boot JVM exhausted Windows resources on a memory-constrained laptop; fixed by capping the JVM heap (`-Xmx450m`, `-Dspring-boot.run.fork=false`), switching Next.js to `--webpack`, and capping Node's heap (`NODE_OPTIONS=--max-old-space-size=768`)
- Oracle `ORA-02291` (parent key not found) when testing the write endpoint with a made-up `serviceTypeId` — fixed by using a real ID from `oracle/seed.sql`
- Vitest `Cannot find module './SpringBootProvider'` — `ProviderFactory.ts`'s dynamic `require()` (a leftover pattern from when `oracledb` needed lazy-loading) couldn't resolve a `.ts` module under Vitest; fixed by switching to static imports now that `oracledb` is gone
- Vitest `fetch failed` calling Supabase — the `test` script was missing `NODE_OPTIONS=--use-system-ca` (present on `dev`/`build`/`start`); added it to `test` and `test:watch`

**Verification:** Manually exercised all 7 read widgets end-to-end with `DB_PROVIDER=springboot`; submitted a new service request, then clicked "Kirim Ulang (kunci sama)" and confirmed the identical `serviceOrderId` came back with the "Replayed (idempotent)" badge and no duplicate row in the table; diffed the committed OpenAPI snapshot against the live `/v3/api-docs` output (identical).

### 2026-07-01 — Duplicate React key fix (`dermaga` aggregation)

**Symptom:** Console error `Encountered two children with the same key, 'EKSEKUTIF'` on `KpiSandarCard`.

**Root cause:** `get_kpi_sandar` (both the Supabase RPC and the Oracle `GET_KPI_SANDAR` procedure) returned one dock-occupancy row *per port* when no port filter was applied — with 3 ports × 2 dock types, that produced 6 rows containing duplicate `dockType` values, and the card keyed its list by `dockType` alone.

**Fix:** Changed both the RPC and the stored procedure to `GROUP BY dock_type` and `SUM(occupied_slots)` / `SUM(total_slots)` across all ports in scope, so the result always has exactly one row per dock type — collapsing correctly to per-port values when a single port is selected, and summing correctly across the full fleet otherwise. Verified identical output on both providers (`EKSEKUTIF 3/6`, `REGULER 9/12` with no filter).

### 2026-07-01 — Corporate TLS proxy blocking Supabase (`fetch failed`)

**Symptom:** All Supabase RPC calls failed with `UNABLE_TO_VERIFY_LEAF_SIGNATURE` / generic `fetch failed`, even though the Oracle provider worked fine.

**Root cause:** The corporate network's TLS-intercepting proxy re-signs certificates with its own CA, which is trusted by the Windows Certificate Store but not by Node.js's default `fetch` implementation.

**Fix:** Added `cross-env NODE_OPTIONS=--use-system-ca` to the `dev`, `build`, and `start` npm scripts so Node always trusts the OS certificate store — no manual environment flag needed by any future developer.

### 2026-07-01 — Oracle provider migration (major feature)

Delivered per PRD 2 in full:

- `IDashboardProvider` interface + `ResolvedFilters` type
- `SupabaseProvider.ts` (existing RPC logic extracted, unchanged behavior)
- `OracleProvider.ts` (new, calls Oracle stored procedures via `oracledb`)
- `ProviderFactory.ts` (env-var-driven singleton, lazy `require()` to keep `oracledb` out of the browser bundle)
- `src/lib/oracleClient.ts` — connection pool + `callProc()` helper for `SYS_REFCURSOR` OUT binds
- 7 Next.js API routes under `src/app/api/dashboard/*`, all wrapped in `withProviderLog`
- `apiClient.ts` — new browser-safe fetch client replacing direct `dashboardService` imports in `DashboardClient.tsx`
- `oracle/schema.sql`, `oracle/procedures.sql`, `oracle/seed.sql` — full Oracle Free 23ai setup, ERD V2.5-validated, seeded with 65 service orders / 130 invoice-detail lines / 12 ships across 3 ports, matching Supabase's data exactly
- Docker container `oracle-aps` (`gvenzl/oracle-free:full-faststart`) running locally on port 1521

**Incidents fixed during this migration:**

- `gross_tonnage` → corrected to `grt` (actual ERD column name) in ship inserts
- `ship_code NOT NULL` violation → added generated unique codes
- Revenue scale mismatch (Bakauheni/Ketapang were 1000× smaller than Merak) → corrected via `UPDATE ... * 1000`
- Oracle `UNION ALL` branches cannot contain `ORDER BY` → restructured `GET_FILTER_OPTIONS` to sort the outer query instead
- PL/SQL has no `IF EXISTS (SELECT ...)` — must use `SELECT COUNT(*) INTO v_cnt` — fixed in all three seed loops
- `execute()` bind-cursor result location — OUT binds return via `result.outBinds`, not the original bind object — fixed in `oracleClient.ts`
- `@types/oracledb` needed as a dev dependency since `oracledb` v7 ships no bundled `.d.ts`

**Verification:** Ran both providers side by side on different ports and diffed all 7 endpoint responses — identical shapes, correct filter scoping (region → branch → port cascading), matching structural counts.

### 2026-06-30 — Filter functionality extended to all widgets

Originally only the two charts responded to filters per the initial PRD. Extended so **all** dashboard cards (KPI cards, service request table, dock availability) re-fetch on filter apply, using `Promise.all` in `DashboardClient.tsx` with a loading overlay. Seeded additional varied data (`006_multi_port_seed.sql`) across Bakauheni and Ketapang so every filter combination produces visibly different results.

### 2026-06-30 — React hydration mismatch (see `docs/devlog/2026-06-30-hydration-mismatch-fix.md`)

Two independent causes, both fixed:

1. `WelcomeBanner` read `new Date()` during server render — moved to `useEffect`, added `suppressHydrationWarning`.
2. Cursor IDE's browser extension injected `data-cursor-ref` attributes before hydration — added `suppressHydrationWarning` to `<body>` and `<nav>`.

### 2026-06-30 — Dashboard Home MVP (initial build)

Full Next.js 16 app scaffolded under `src/`, Supabase schema created and seeded via the `asdp-supabase` MCP (matching ERD V2.5 master + transaction tables, plus the `dock_availability` workshop extension), `dashboardService` seam implemented, all UI components built to match the approved Figma reference.

---

## 12. Known Limitations & Out of Scope

Carried over from all three PRDs — still valid:

- No Service Request **list** or **detail** pages (only the dashboard summary table, plus create)
- Spring Boot service is local-only — not deployed; only the Oracle VPS instance is deployed
- No production secrets management (client tokens live in plain env vars, per the POC scope)
- No production authentication, SSO, MFA, or RBAC enforcement (browser never talks to Spring Boot — Next.js is the trust boundary)
- No functional navigation to other ASDP modules (Manajemen Sandar, Tagihan, Laporan, etc.) — all show a "Coming soon" toast
- No real-time WebSocket/IoT feeds
- No automatic provider/backend failover (if Spring Boot or Oracle is down, the app does not fall back to Supabase automatically)
- No UI indicator showing which provider is currently active (check server console log instead)
- Rate limiting is in-memory, per-process (Bucket4j) — resets on Spring Boot restart, not viable for a multi-instance deployment
- Single write endpoint (`createServiceRequest`) — not full service-order CRUD (no update/cancel)
- No Oracle RBAC beyond the workshop's permissive `DBA`-granted `APS_USER`
- Desktop-first layout (1280px target) — no mobile-responsive polish

---

## 13. Related Documents

| Document                                 | Location                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| PRD — Dashboard Home                     | `docs/prd/2026-06-30-aps-dashboard-home-prd.md`                                                 |
| PRD — Oracle Provider Migration          | `docs/prd/2026-07-01-oracle-provider-migration-prd.md`                                          |
| PRD — Spring Boot Backend Migration      | `docs/prd/2026-07-02-springboot-migration-prd.md`                                               |
| Backend README (`01-backend-springboot`) | `../01-backend-springboot/README.md`                                                             |
| OpenAPI snapshot                         | `docs/openapi/dashboard-backend-v1.openapi.json`                                                 |
| Design spec                              | `docs/superpowers/specs/2026-06-30-aps-dashboard-home-design.md`                                |
| Devlog — Hydration mismatch fix          | `docs/devlog/2026-06-30-hydration-mismatch-fix.md`                                              |
| ERD reference                            | `0. Docs/DRAFT ERD APS V2.5.svg`                                                                 |
| Figma reference                          | `0. Docs/markdown/images/dashboard-home-full.png`                                                |
| Requirements confirmation                | `0. Docs/markdown/Requirement Confirmation for the AINE System Development Workshop for APS.md` |
| Oracle schema                            | `oracle/schema.sql`                                                                              |
| Oracle stored procedures                 | `oracle/procedures.sql`                                                                          |
| Oracle seed data                         | `oracle/seed.sql`                                                                                |
