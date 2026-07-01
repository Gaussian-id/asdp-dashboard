# APS Dashboard Home

**AINE System Development Workshop — ASDP Port Services (APS)**
**Workshop folder:** `1. [Dashboard] July 4 - 2026/`
**Status:** Implemented — dual database provider (Supabase + Oracle), filter-driven Dashboard Home
**Last updated:** 2026-07-01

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

The Gaussian workshop team's mission was delivered in two stages:

| Stage                                    | Mission                                                                                                                                                                                                | Outcome                                                                                                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Frontend-first MVP**                | Build the Dashboard Home visually faithful to the approved Figma design, backed by realistic ERD-aligned mock data in Supabase — no production backend yet.                                            | Shipped: KPI cards, revenue/production charts, service request table, dock availability widget, cascading Region → Branch → Port filters, all validated against `DRAFT ERD APS V2.5`.                                   |
| **2. Multi-provider database migration** | Introduce Oracle (the organisation's licensed enterprise database) as a second data provider **without breaking Supabase**, so the team can validate Oracle correctness before any production cutover. | Shipped: a provider abstraction (`IDashboardProvider`), 7 Next.js API routes, an Oracle schema + PL/SQL procedures + seed data running in Docker, and structured per-request logging to compare providers side-by-side. |

The application is intentionally **frontend-and-data-layer only** — there is no Spring Boot / ASDP Enterprise Service Bus integration in this workshop deliverable. The provider seam (`IDashboardProvider`) exists specifically so a future `SpringBootProvider` can be added without touching UI code.

---

## 2. Product Requirements Summary

Two PRDs govern this codebase. Full documents are linked in [Related Documents](#13-related-documents).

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

---

## 3. Architecture

### 3.1 System Architecture

```mermaid
graph TD
  Browser["Browser — React Client Components"]
  ApiClient["apiClient.ts (fetch-only, no DB deps)"]
  NextServer["Next.js Server (SSR: page.tsx)"]
  DashSvc["dashboardService.ts (server-only)"]
  Routes["/api/dashboard/* Route Handlers"]
  Factory["ProviderFactory.getProvider()"]
  SupaProvider["SupabaseProvider"]
  OracleProviderNode["OracleProvider"]
  SupaDB["Supabase Postgres (Cloud)"]
  OracleDB["Oracle Free 23ai (Docker container oracle-aps)"]

  Browser -->|"user interaction"| ApiClient
  ApiClient -->|"GET /api/dashboard/*"| Routes
  NextServer -->|"initial SSR data"| DashSvc
  DashSvc --> Factory
  Routes --> Factory
  Factory -->|"DB_PROVIDER=supabase"| SupaProvider
  Factory -->|"DB_PROVIDER=oracle"| OracleProviderNode
  SupaProvider -->|"supabase.rpc(fn, params)"| SupaDB
  OracleProviderNode -->|"oracledb.execute() SYS_REFCURSOR"| OracleDB
```

**Why two entry points (`dashboardService` and API routes)?** `page.tsx` is a Server Component — it can call `dashboardService.ts` directly during SSR with zero HTTP overhead. `DashboardClient.tsx` is a Client Component — it must go through `apiClient.ts` → HTTP → API route, because `oracledb` and the raw Supabase service logic must never be bundled into browser JavaScript.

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
  class OracleProvider {
    -pool OraclePool
    +getKpiSandar(filters)
    +getKpiService(code, filters)
    +getChartRevenue(filters)
    +getChartProduction(filters)
    +getLatestServiceRequests(filters, limit)
    +getDockAvailability(filters)
    +getFilterOptions()
  }
  class ProviderFactory {
    -_provider IDashboardProvider
    +getProvider() IDashboardProvider
  }
  class OracleClient {
    -pool OraclePool
    +getOraclePool()
    +callProc(procName, params)
  }

  IDashboardProvider <|.. SupabaseProvider : implements
  IDashboardProvider <|.. OracleProvider : implements
  ProviderFactory ..> SupabaseProvider : instantiates when supabase
  ProviderFactory ..> OracleProvider : instantiates when oracle
  OracleProvider --> OracleClient : uses
```

`ProviderFactory` is a lazy singleton — the first call to `getProvider()` reads `DB_PROVIDER` from the environment, constructs the matching class with `require()` (not static `import`, so `oracledb` is never pulled into a browser bundle), and caches the instance for the lifetime of the server process.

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
  participant DB as "Supabase or Oracle"

  User->>FilterBar: Select Region / Branch / Port / Date
  FilterBar->>DashboardClient: onApply(filters)
  DashboardClient->>DashboardClient: show loading overlay
  DashboardClient->>ApiClient: getDashboardHome(filters) + getChartData(filters)
  ApiClient->>Route: "GET /api/dashboard/kpi-sandar?portId=...&dateFrom=..."
  Route->>Factory: getProvider()
  Factory-->>Route: singleton instance
  Route->>Provider: getKpiSandar(resolvedFilters)
  Provider->>DB: RPC call (Supabase) or stored procedure (Oracle)
  DB-->>Provider: rows / SYS_REFCURSOR
  Provider-->>Route: RpcKpiSandar
  Route->>Route: withProviderLog records duration + summary
  Route-->>ApiClient: "200 JSON"
  ApiClient-->>DashboardClient: typed view model
  DashboardClient->>DashboardClient: setState, re-render cards + charts
  DashboardClient->>User: hide loading overlay
```

This same sequence repeats in parallel for all 7 endpoints (`kpi-sandar`, `kpi-service` ×2, `chart-revenue`, `chart-production`, `service-requests`, `dock-availability`) — `getDashboardHome()` and `getChartData()` fire them with `Promise.all`.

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
  Svc["dashboardService.ts / apiClient.ts"]
  UI["Dashboard UI Components"]

  ERD --> SupaMig --> SupaSeed --> SupaTypes --> Svc
  ERD --> OraSchema --> OraProcs --> OraSeed --> Svc
  Svc --> UI
```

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
  subgraph devMachine ["Developer Machine (Windows + Docker Desktop)"]
    NextDev["next dev — localhost:3000"]
    subgraph docker ["Docker Desktop"]
      OracleContainer["oracle-aps container — port 1521 (gvenzl/oracle-free:full-faststart)"]
    end
  end
  subgraph cloud ["Supabase Cloud"]
    SupaPg["Postgres + 7 RPC functions"]
  end

  NextDev -->|"DB_PROVIDER=oracle"| OracleContainer
  NextDev -->|"DB_PROVIDER=supabase (via NODE_OPTIONS=--use-system-ca)"| SupaPg
```

---

## 4. Tech Stack

| Layer           | Technology                                                                        |
| --------------- | --------------------------------------------------------------------------------- |
| Framework       | Next.js 16 (App Router, Turbopack), `src/` directory layout                       |
| Language        | TypeScript (strict)                                                               |
| Styling         | Tailwind CSS 4                                                                    |
| Charts          | Recharts                                                                          |
| Icons           | lucide-react                                                                      |
| Primary mock DB | Supabase (Postgres), via `@supabase/supabase-js`                                  |
| Enterprise DB   | Oracle Free 23ai, via `oracledb` v7 (Thin mode — no Oracle Client install needed) |
| Testing         | Vitest + Testing Library + jsdom                                                  |
| Package manager | npm (bun-compatible; both `npm run dev` / `bun run dev` work)                     |

---

## 5. Directory Structure

```text
1. [Dashboard] July 4 - 2026/
  docs/
    prd/                                  # Product Requirements Documents
    devlog/                               # Chronological bug-fix write-ups
    superpowers/specs/                    # Design spec (approved)
  oracle/
    schema.sql                            # ERD V2.5-aligned Oracle DDL
    procedures.sql                        # 7 PL/SQL stored procedures
    seed.sql                              # Replicates Supabase workshop data
  src/
    app/
      page.tsx                            # SSR entry — calls dashboardService directly
      layout.tsx
      api/dashboard/
        _shared.ts                        # parseFilters(), errorResponse()
        kpi-sandar/route.ts
        kpi-service/route.ts
        chart-revenue/route.ts
        chart-production/route.ts
        service-requests/route.ts
        dock-availability/route.ts
        filter-options/route.ts
    providers/
      IDashboardProvider.ts               # The abstraction seam
      SupabaseProvider.ts
      OracleProvider.ts
      ProviderFactory.ts                  # DB_PROVIDER switch
    services/
      dashboardService.ts                 # Server-only; used by page.tsx (SSR)
      apiClient.ts                        # Browser-safe fetch client
      aggregations.ts                     # Pure aggregation helpers (unit tested)
      supabaseClient.ts
    lib/
      oracleClient.ts                     # oracledb connection pool singleton
      withProviderLog.ts                  # Structured logging wrapper
      constants.ts
      format.ts
    components/
      layout/                             # AppShell, Sidebar, Header
      dashboard/                          # FilterBar, KPI cards, charts, tables, widgets
      ui/                                 # Badge, Card, Select, ProgressBar, Toast
    hooks/useDashboardFilters.ts
    types/erd/                            # Hand-maintained ERD-aligned view models
  .env.local                              # Supabase + Oracle credentials (not committed)
  package.json
```

---

## 6. Getting Started

### 6.1 Prerequisites

- Node.js 20+
- Docker Desktop (for the Oracle provider — optional if only using Supabase)
- npm (or bun)

### 6.2 Install

```bash
npm install
```

### 6.3 Environment variables (`.env.local`)

```bash
# ── Supabase (default provider) ──────────────────────────────────────────
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# ── Database Provider ─────────────────────────────────────────────────────
# "oracle" or "supabase" — defaults to "supabase" if unset
DB_PROVIDER=supabase

# ── Oracle (only needed when DB_PROVIDER=oracle) ─────────────────────────
ORACLE_HOST=localhost
ORACLE_PORT=1521
ORACLE_SERVICE=FREE
ORACLE_USER=APS_USER
ORACLE_PASSWORD=aps_pass
```

### 6.4 Run with Supabase (default, no Docker required)

```bash
npm run dev
```

Open `http://localhost:3000`.

> **Corporate proxy note:** if `fetch failed` / TLS errors appear when calling Supabase, it is because Node 20+ `fetch` does not trust the Windows certificate store by default. All three npm scripts (`dev`, `build`, `start`) already run with `cross-env NODE_OPTIONS=--use-system-ca` baked in — no manual flag needed.

### 6.5 Run with Oracle (Docker)

```bash
# 1. Pull and start Oracle Free (first run only — subsequent starts are fast)
docker pull gvenzl/oracle-free:full-faststart
docker run -d --name oracle-aps -p 1521:1521 \
  -e ORACLE_PASSWORD=oracle_admin \
  --health-cmd "healthcheck.sh" --health-interval=10s --health-retries=30 \
  gvenzl/oracle-free:full-faststart

# 2. Wait for "DATABASE IS READY TO USE" in the logs
docker logs -f oracle-aps

# 3. Create the application user (one-time)
docker exec oracle-aps bash -c "sqlplus -s system/oracle_admin@FREE" <<'SQL'
CREATE USER APS_USER IDENTIFIED BY aps_pass DEFAULT TABLESPACE USERS TEMPORARY TABLESPACE TEMP;
GRANT DBA TO APS_USER;
COMMIT;
SQL

# 4. Apply schema, procedures, and seed data (one-time)
docker cp oracle/schema.sql     oracle-aps:/tmp/schema.sql
docker cp oracle/procedures.sql oracle-aps:/tmp/procedures.sql
docker cp oracle/seed.sql       oracle-aps:/tmp/seed.sql
docker exec oracle-aps bash -c "sqlplus -s APS_USER/aps_pass@FREE @/tmp/schema.sql"
docker exec oracle-aps bash -c "sqlplus -s APS_USER/aps_pass@FREE @/tmp/procedures.sql"
docker exec oracle-aps bash -c "sqlplus -s APS_USER/aps_pass@FREE @/tmp/seed.sql"

# 5. Switch the app to Oracle and run
#    (set DB_PROVIDER=oracle in .env.local)
npm run dev
```

After a Docker Desktop / machine restart, the container's data volume persists — you only need `docker start oracle-aps` (not the full setup above again).

---

## 7. Switching Database Providers

Provider selection is **build-time / process-start-time**, not a runtime toggle:

1. Edit `.env.local`: `DB_PROVIDER=oracle` or `DB_PROVIDER=supabase`
2. Restart the dev server (`Ctrl+C`, then `npm run dev`)
3. Confirm in the server console:
   ```text
   [ProviderFactory] Active DB provider: oracle
   ```

No code changes, no component changes — the entire UI is provider-agnostic because it only ever talks to `apiClient.ts` / `dashboardService.ts`.

---

## 8. API Routes Reference

All routes are `GET` and accept optional query params: `portId`, `branchId`, `regionId`, `dateFrom`, `dateTo` (all filters are additive AND conditions; omit for "all").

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

---

## 9. Structured Runtime Logging

Every API route call is logged server-side with provider tag, endpoint, duration, and a numeric data summary (`src/lib/withProviderLog.ts`):

```text
[DB:oracle]   kpi-sandar             →  142ms  | calls=1293  revenue=10239000000  ships=12
[DB:supabase] chart-revenue          →   38ms  | rows=3
[DB:supabase] filter-options         →   22ms  | regions=2  branches=3  ports=3
[DB:oracle]   dock-availability      →   19ms  | port=Pelabuhan Merak  terminals=2
```

This is the primary tool for comparing Supabase vs Oracle correctness and latency side-by-side without instrumenting a separate APM.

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

Provider/API-route tests should mock `IDashboardProvider` and assert only the HTTP contract (status code + JSON shape) per the Oracle migration PRD's testing decisions — no test should depend on which SQL statement or `oracledb` call was made internally.

---

## 11. Debrief / Session History

Chronological summary of major implementation milestones and incidents, newest first. Full write-ups for select items live in `docs/devlog/`.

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

Carried over from both PRDs — still valid:

- No Service Request **list** or **detail** pages (only the dashboard summary table)
- No Spring Boot / ASDP Enterprise Service Bus integration
- No production authentication, SSO, MFA, or RBAC enforcement
- No functional navigation to other ASDP modules (Manajemen Sandar, Tagihan, Laporan, etc.) — all show a "Coming soon" toast
- No real-time WebSocket/IoT feeds
- No automatic provider failover (if Oracle is down, the app does not fall back to Supabase automatically)
- No UI indicator showing which provider is currently active (check server console log instead)
- No Oracle RBAC beyond the workshop's permissive `DBA`-granted `APS_USER`
- Desktop-first layout (1280px target) — no mobile-responsive polish

---

## 13. Related Documents

| Document                        | Location                                                                                        |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| PRD — Dashboard Home            | `docs/prd/2026-06-30-aps-dashboard-home-prd.md`                                                 |
| PRD — Oracle Provider Migration | `docs/prd/2026-07-01-oracle-provider-migration-prd.md`                                          |
| Design spec                     | `docs/superpowers/specs/2026-06-30-aps-dashboard-home-design.md`                                |
| Devlog — Hydration mismatch fix | `docs/devlog/2026-06-30-hydration-mismatch-fix.md`                                              |
| ERD reference                   | `0. Docs/DRAFT ERD APS V2.5.svg`                                                                |
| Figma reference                 | `0. Docs/markdown/images/dashboard-home-full.png`                                               |
| Requirements confirmation       | `0. Docs/markdown/Requirement Confirmation for the AINE System Development Workshop for APS.md` |
| Oracle schema                   | `oracle/schema.sql`                                                                             |
| Oracle stored procedures        | `oracle/procedures.sql`                                                                         |
| Oracle seed data                | `oracle/seed.sql`                                                                               |
