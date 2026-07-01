# PRD: Multi-Provider Database Architecture (Supabase + Oracle)

**Date:** 2026-07-01  
**Status:** Ready for Implementation  
**Scope:** APS Dashboard Home — DB Provider Migration

---

## Problem Statement

The APS Dashboard currently fetches all data by calling Supabase PostgreSQL RPCs
directly from both the Next.js server (SSR) and the browser (client-side filter
re-fetches). This tight coupling to a single provider creates two problems:

1. **Vendor lock-in** — the organisation is required to migrate to Oracle as its
   licensed enterprise database. There is no path to switch providers without
   rewriting the entire data layer.
2. **Security exposure** — because data fetching happens in the browser via the
   Supabase JS SDK, the database endpoint and anon key are visible to the client.
   Oracle's `oracledb` driver is Node.js-only and cannot be used in the browser
   at all, forcing all database I/O to the server.

---

## Solution

Introduce a **provider abstraction layer** that sits between the dashboard UI and
the database. The active provider is selected at startup via a single environment
variable (`DB_PROVIDER=supabase|oracle`). Switching providers requires only
changing that variable and restarting the server — no code changes.

All database access moves to the server. The browser calls Next.js API routes
(`/api/dashboard/*`) instead of touching any SDK directly. Every API route records
structured log lines (provider tag, endpoint name, duration, and a data summary)
so developers can compare provider behaviour side-by-side.

The Supabase provider is preserved in full — nothing is removed. The Oracle
provider is added alongside it using Oracle Free (Docker), and the Oracle schema
follows the **DRAFT ERD APS V2.5** column definitions.

---

## User Stories

### Developer / Operator stories

1. As a developer, I want to switch the dashboard data source between Supabase and
   Oracle by changing a single environment variable, so that I can validate the
   migration without modifying any application code.
2. As a developer, I want both providers to expose an identical TypeScript
   interface, so that adding a third provider in the future requires only
   implementing that interface.
3. As a developer, I want every database call to log the active provider, the
   endpoint name, duration in milliseconds, and a numeric data summary, so that I
   can compare performance and correctness across providers.
4. As a developer, I want the log format to be machine-readable and consistent, so
   that it can be piped into a monitoring tool or grep'd during debugging.
5. As a developer, I want Oracle and Supabase to return identical numbers for the
   same filters, so that I can confirm the migration is correct before cutting over.
6. As a developer, I want Oracle to be runnable locally via a free Docker image
   (`gvenzl/oracle-free:full-faststart`), so that no Oracle licence is required
   during development and the workshop.
7. As a developer, I want a DDL script that creates the Oracle schema aligned to
   ERD V2.5 column names, so that the workshop database matches the agreed data
   model.
8. As a developer, I want a seed script that replicates the Supabase workshop data
   (65 service orders, 12 ships, 3 ports, dock availability) into Oracle, so that
   switching providers shows identical dashboard numbers.
9. As a developer, I want Oracle stored procedures that mirror the 7 Supabase RPCs
   exactly in name and return shape, so that the provider abstraction is symmetric.
10. As a developer, I want the Oracle connection pool to be initialised once at
    server startup and reused across requests, so that latency is minimised and
    connections are not exhausted.
11. As a developer, I want the Supabase SDK to remain in `supabase/supabase-js`
    and not be removed, so that rolling back to Supabase requires only a env-var
    change.
12. As a developer, I want all Oracle credentials to be stored in `.env.local` and
    never committed to the repository, so that secrets are not exposed in version
    control.
13. As a developer, I want `oracledb` and `supabase-js` to be server-only modules,
    so that no database credentials or drivers are ever sent to the browser.

### Dashboard User stories

14. As a dashboard user, I want all filter interactions (region, branch, port, date
    range) to continue working correctly after the provider switch, so that my
    workflow is unaffected.
15. As a dashboard user, I want KPI cards, charts, the service request table, and
    the dock availability widget to display the correct numbers for the selected
    provider, so that I can trust the data regardless of which database is active.
16. As a dashboard user, I want filter application to remain fast (under 500 ms
    for the Oracle provider on local Docker), so that the provider switch does not
    degrade the user experience.
17. As a dashboard user, I want an error state on each card if the API route fails,
    so that I know data is unavailable rather than seeing stale or empty content
    silently.

### Workshop / Demo stories

18. As a workshop presenter, I want to demonstrate live provider switching by
    changing `DB_PROVIDER` and restarting the server, so that attendees can see
    both database integrations working.
19. As a workshop attendee, I want to see structured log lines in the console
    showing which provider is serving each request, so that I understand how the
    abstraction layer works.
20. As a workshop attendee, I want to run the full Oracle stack locally using a
    single `docker run` command, so that setup time is minimal.

---

## Implementation Decisions

### 1. Provider interface as the single abstraction seam

A TypeScript interface `IDashboardProvider` with 7 methods (one per dashboard
data section) is the only contract between the service layer and the database.
Both `SupabaseProvider` and `OracleProvider` implement this interface. The
`ProviderFactory` returns the active implementation based on `DB_PROVIDER`.

```typescript
// shape agreed from design session
interface IDashboardProvider {
  getKpiSandar(f: ResolvedFilters): Promise<RpcKpiSandar>
  getKpiService(code: string, f: ResolvedFilters): Promise<RpcKpiService>
  getChartRevenue(f: ResolvedFilters): Promise<RpcRevenueSlice[]>
  getChartProduction(f: ResolvedFilters): Promise<RpcProductionBar[]>
  getLatestServiceRequests(f: ResolvedFilters, limit: number): Promise<RpcServiceRequest[]>
  getDockAvailability(f: ResolvedFilters): Promise<RpcDockAvailability>
  getFilterOptions(): Promise<RpcFilterOptions>
}
```

The existing `Rpc*` TypeScript types (already in `src/types/erd/dashboard.ts`)
are reused as the return types — no new types needed.

### 2. All DB access moves to Next.js API routes

The browser (`DashboardClient.tsx`) currently imports from `dashboardService.ts`
and calls Supabase directly. This cannot work with Oracle. The solution:

- 7 `GET /api/dashboard/*` routes handle all provider calls server-side.
- A new `apiClient.ts` (browser-safe, no DB deps) replaces the direct service
  imports in `DashboardClient.tsx`. It uses plain `fetch()`.
- `dashboardService.ts` retains its public function signatures
  (`getDashboardHome`, `getChartData`, `getFilterOptions`) and is used only by
  `page.tsx` (SSR server component) — it calls `ProviderFactory` directly,
  bypassing HTTP for SSR performance.

### 3. Structured logging via `withProviderLog`

Every API route wraps its provider call with a shared `withProviderLog` utility.
Logged fields:

- `[DB:<provider>]` — which provider is active
- Endpoint name (e.g. `kpi-sandar`, `chart-revenue`)
- Duration in ms
- Data summary — key numeric values extracted from the result (row counts, totals,
  no PII or large payloads)

Log format (console.log, server-side only):

```
[DB:oracle]   kpi-sandar        →  142ms  | calls=210  revenue=1580000000  ships=7
[DB:supabase] filter-options    →   38ms  | regions=2  branches=3  ports=3
```

### 4. Oracle connection via `oracledb` connection pool

A singleton `oracleClient.ts` initialises an `oracledb` connection pool on first
use, reading `ORACLE_HOST`, `ORACLE_PORT`, `ORACLE_SERVICE`, `ORACLE_USER`,
`ORACLE_PASSWORD` from environment. The pool is reused across requests. This
module is server-only (never imported by client components).

### 5. Oracle schema follows ERD V2.5 column names

The workshop Supabase schema is a subset of ERD V2.5. The Oracle schema uses the
full ERD V2.5 column names for all dashboard-relevant tables, including the richer
columns not present in Supabase (e.g. `TRANSACTION_NUMBER`, `OUTSTANDING_BALANCE`
on `T_SERVICE_ORDER`; `INVOICE_NO`, `TAX_AMOUNT`, `TAX_RATE` on `T_INVOICE`).

Oracle-specific type mappings:
- `uuid` → `VARCHAR2(36)` with `SYS_GUID()` default formatted as UUID
- `boolean` → `NUMBER(1)` (Oracle has no native boolean)
- `text` → `VARCHAR2(n)` with appropriate length
- `numeric`/`decimal` → `NUMBER(p,s)`
- `timestamp` → `TIMESTAMP WITH LOCAL TIME ZONE`

`DOCK_AVAILABILITY` is a workshop extension not in the ERD; it is kept as-is in
both Oracle and Supabase schemas.

### 6. Oracle stored procedures return `SYS_REFCURSOR`

7 PL/SQL procedures, one per provider method, each with filter parameters
defaulting to `NULL` and a `SYS_REFCURSOR OUT` parameter. `OracleProvider` calls
these via `oracledb.execute()` with `{ outFormat: oracledb.OUT_FORMAT_OBJECT }`,
maps the cursor rows to the same `Rpc*` TypeScript shapes returned by
`SupabaseProvider`.

### 7. Provider selection is build-time, not runtime

`DB_PROVIDER` is read at module load time on the server. There is no runtime
toggle. Changing the provider requires setting the env var and restarting the
server (or the Next.js dev process). This keeps the implementation simple and
avoids concurrency issues.

### 8. Supabase code is not removed

`SupabaseProvider.ts` contains the full existing RPC logic moved from
`dashboardService.ts`. `supabaseClient.ts` is unchanged. `@supabase/supabase-js`
remains a dependency. Rolling back to Supabase is `DB_PROVIDER=supabase` +
restart.

---

## Testing Decisions

### What makes a good test here

Tests should assert the **HTTP contract** of the API routes — the shape and content
of the JSON response — not implementation details like which SQL was executed or
which oracledb method was called. The `IDashboardProvider` interface is the seam:
mock it to control what the route returns, and assert only the HTTP response.

### Modules to test

- **API routes** (`/api/dashboard/*`) — one test per route asserting:
  - 200 response with correct JSON shape for valid filter params
  - 400 response for invalid params (e.g. unknown `serviceCode`)
  - 500 response when the provider throws, without leaking stack traces
- **`withProviderLog`** — assert log output contains provider tag, endpoint, and
  duration; assert it does not log raw filter values or response bodies
- **`ProviderFactory`** — assert `DB_PROVIDER=supabase` returns `SupabaseProvider`,
  `DB_PROVIDER=oracle` returns `OracleProvider`, missing env defaults to Supabase

### Prior art

Existing `src/services/dashboardService.test.ts` (integration tests against live
Supabase) and `src/services/aggregations.test.ts` (unit tests for pure functions)
are the models. New API route tests follow the same Vitest + `@testing-library`
setup already configured in `vitest.config.ts`.

---

## Out of Scope

- Real-time data synchronisation between Supabase and Oracle
- Automatic failover (if Oracle is down, fall back to Supabase)
- UI indicator showing which provider is active
- Oracle RBAC / Row Level Security (workshop uses open access, same as Supabase
  permissive RLS)
- Migrating any pages other than Dashboard Home
- Production Oracle licensing or TNS configuration
- Oracle APEX or any Oracle-specific UI tooling
- Spring Boot backend integration (deferred to a later workshop)

---

## Further Notes

- The `gvenzl/oracle-free:full-faststart` Docker image includes Oracle Database
  23ai Free, which is free to use without a licence for development and testing.
  It is not for production use.
- The `-faststart` variant has a pre-built database so startup takes ~30 seconds
  instead of ~5 minutes for the regular image.
- `oracledb` v6+ (node-oracledb Thin mode) does not require Oracle Client
  libraries to be installed on the host — it connects directly via TCP. This
  simplifies local setup significantly.
- All Oracle scripts (`oracle/schema.sql`, `oracle/procedures.sql`,
  `oracle/seed.sql`) are idempotent (`CREATE TABLE IF NOT EXISTS` / `OR REPLACE`
  for procedures / `INSERT ... WHERE NOT EXISTS` for seed rows).
