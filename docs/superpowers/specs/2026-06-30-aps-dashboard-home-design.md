# APS Dashboard Home — Design Spec

**Project:** AINE System Development Workshop for APS (ASDP Port Services)  
**Workshop folder:** `1. [Dashboard] July 4 - 2026/`  
**Date:** 2026-06-30 (updated 2026-06-30)  
**Status:** Approved — PRD published 2026-06-30

---

## 1. Problem & Goal

ASDP port operations staff need a **Dashboard Home** screen that surfaces real-time-style KPIs, revenue/production charts, recent service requests, and dock availability for a selected port context (e.g. Pelabuhan Merak).

For the workshop, deliver a **Next.js 16** frontend using **ERD-aligned mock data**. Types and seed data are authored against **DRAFT ERD APS V2.5** with **Supabase MCP (`asdp-supabase`)** as the mock-data development environment. The UI talks to a **service layer** only — not Spring Boot — so production ASDP API integration later is a swap behind that seam.

---

## 2. Scope

### In scope

- Dashboard Home page matching Figma
- App shell: sidebar navigation + top header (other menu items are non-navigating placeholders)
- Filter bar (Regional, Cabang, Pelabuhan, Date Range)
- KPI cards: Jasa Sandar, Jasa Air Tawar, Jasa BBM
- Charts: Pendapatan (pie), Total Produksi (bar) — **filter-driven**
- Service Request summary table (3–5 rows on dashboard)
- Ketersediaan Dermaga widget
- ERD-aligned TypeScript types (generated/validated via Supabase MCP)
- `dashboardService` abstraction
- Supabase: ERD schema migrations + seed data (via `asdp-supabase` MCP)

### Out of scope

- Service Request list page
- Detail Request / transaction detail page
- Spring Boot / ASDP REST API integration
- Authentication / SSO (header shows static user avatar only)
- Functional sidebar navigation to other modules

---

## 3. Architecture

### 3.1 Stack

| Layer | Technology |
|-------|------------|
| Framework | **Next.js 16** (App Router) |
| Project layout | **`src/` directory** (`src/app/` for routes) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Icons | lucide-react |
| Mock data store | **Supabase** (Postgres) via MCP `asdp-supabase` |
| Supabase client | `@supabase/supabase-js` (read-only from dashboard service) |
| Package manager | npm |

### 3.2 Workshop folder layout

```
1. [Dashboard] July 4 - 2026/
  docs/
    superpowers/
      specs/
        2026-06-30-aps-dashboard-home-design.md   # this file
      plans/                                       # implementation plan (next step)
  src/
    app/
      layout.tsx
      page.tsx
      globals.css
    types/
      database.ts          # generated via Supabase MCP generate_typescript_types
      erd/                  # hand-maintained view models + ERD aliases if needed
        master.ts
        transaction.ts
        dashboard.ts
    services/
      supabaseClient.ts    # browser/server client factory
      dashboardService.ts  # getDashboardHome(), getChartData(), getFilterOptions()
      aggregations.ts      # pure filter/aggregate helpers
    components/
      layout/              # AppShell, Sidebar, Header
      dashboard/           # FilterBar, KpiCards, Charts, tables, widgets
      ui/                  # Badge, Card, Select, DateRangePicker, Toast
    hooks/
      useDashboardFilters.ts
    lib/
      format.ts
      constants.ts
  supabase/
    migrations/              # ERD tables applied via asdp-supabase MCP
  package.json
  next.config.ts
  tsconfig.json
  tailwind.config.ts
```

**Shared reference assets** (repo root, unchanged):

```
0. Workshop/
  0. Docs/
    DRAFT ERD APS V2.5.svg
    markdown/
      Requirement Confirmation for the AINE System Development Workshop for APS.md
      images/dashboard-home-full.png
```

### 3.3 Supabase MCP (`asdp-supabase`) role

Supabase is the **mock-data development environment** — not the production ASDP backend.

| Phase | MCP tool | Purpose |
|-------|----------|---------|
| Schema | `apply_migration` | Create ERD tables (`m_region`, `m_branch`, `m_port`, …) |
| Inspect | `list_tables` | Verify schema matches ERD |
| Seed | `execute_sql` | Insert workshop demo rows |
| Types | `generate_typescript_types` | Output → `src/types/database.ts` |
| Debug | `get_advisors`, `get_logs` | Validate RLS, indexes, errors |

**Current state (verified):** Supabase `public` schema has **no tables yet** — migrations are the first execution step.

### 3.4 Data flow

```
ERD APS V2.5
    ↓
Supabase migrations (asdp-supabase MCP)
    ↓
Seed SQL (workshop demo data)
    ↓
generate_typescript_types → src/types/database.ts
    ↓
dashboardService (Supabase client queries + aggregations)
    ↓
Dashboard UI components
```

**Filter rule:** `Apply Filters` recomputes **only** pie + bar chart datasets. KPI cards, service request table, and dock availability remain static for the workshop.

**Runtime boundary:** Next.js `dashboardService` reads from Supabase only. No direct component → Supabase calls. No Spring Boot.

### 3.5 ERD entity mapping

#### Master tables

| ERD table | Supabase table (snake_case) | TypeScript row type |
|-----------|------------------------------|---------------------|
| `M_REGION` | `m_region` | `MRegion` |
| `M_BRANCH` | `m_branch` | `MBranch` |
| `M_PORT` | `m_port` | `MPort` |
| `M_DOCK` | `m_dock` | `MDock` |
| `M_SHIP` | `m_ship` | `MShip` |
| `M_SERVICE_TYPE` | `m_service_type` | `MServiceType` |

#### Transaction tables

| ERD table | Supabase table | Dashboard use |
|-----------|----------------|---------------|
| `T_SERVICE_ORDER` | `t_service_order` | SR table; date filter |
| `T_SERVICE_ORDER_ITEM` | `t_service_order_item` | Order → service type |
| `T_SERVICE_EXECUTION` | `t_service_execution` | Production tonnage |
| `T_BERTHING_EVENT` | `t_berthing_event` | Production calls; dock occupancy |
| `T_INVOICE` | `t_invoice` | Revenue date filter |
| `T_INVOICE_DETAIL` | `t_invoice_detail` | `line_total` for charts/KPI |

#### ERD gap — dock availability

`m_dock` has no capacity column. Workshop adds derived view or seed table `dock_availability` with `occupied_slots` / `total_slots` until ERD is extended.

### 3.6 Service interface (integration seam)

```typescript
// src/services/dashboardService.ts
export async function getDashboardHome(): Promise<DashboardHomeData>;
export async function getChartData(filters: DashboardFilters): Promise<DashboardChartData>;
export async function getFilterOptions(): Promise<{
  regions: MRegion[];
  branches: MBranch[];
  ports: MPort[];
}>;
```

Future ASDP integration: replace Supabase queries with Spring Boot REST (`/v1/...`, `AIF-*` headers) while keeping view models unchanged.

---

## 4. UI specification

(Unchanged from prior revision — see sections 4.1–4.5 in workshop requirements doc.)

| Section | Data source | Filterable |
|---------|-------------|------------|
| Filter bar | `m_region`, `m_branch`, `m_port` | N/A |
| KPI cards | Pre-aggregated in `getDashboardHome()` | No |
| Pie / bar charts | `getChartData(filters)` via Supabase | Yes |
| SR table | Top N `t_service_order` | No |
| Dock widget | `dock_availability` seed / derived | No |

Stubbed: View All, View Port Map, non-Dashboard sidebar → toast **"Coming soon"**.

---

## 5. Aggregation logic (charts)

Same as prior spec — revenue grouped from `t_invoice_detail`, production from `t_berthing_event` (Call) and `t_service_execution` (Ton), filtered by region/branch/port/date.

---

## 6. Security (workshop)

- Supabase **anon key** in `.env.local` for read-only dashboard queries
- RLS: permissive read policies for workshop tables (tighten before any production use)
- No auth flow in UI for workshop

---

## 7. Testing

| Level | Target |
|-------|--------|
| Unit | `aggregations.ts` |
| Integration | `dashboardService` against seeded Supabase |
| Manual | Visual compare vs `0. Docs/markdown/images/dashboard-home-full.png` |

---

## 8. Confirmed decisions

| Item | Decision |
|------|----------|
| Framework | **Next.js 16** App Router |
| Directory | **`src/`** (`src/app/`, `src/components/`, …) |
| Workshop root | `1. [Dashboard] July 4 - 2026/` |
| Mock data | **Supabase** via MCP `asdp-supabase` |
| Production backend | Not in scope (Spring Boot later) |
| Filter fields | Figma 4-field bar |
| Charts | Recharts |
| Stub actions | Toast "Coming soon" |

---

## 9. References

| Asset | Path |
|-------|------|
| Requirements | `0. Docs/markdown/Requirement Confirmation for the AINE System Development Workshop for APS.md` |
| Figma reference | `0. Docs/markdown/images/dashboard-home-full.png` |
| ERD | `0. Docs/DRAFT ERD APS V2.5.svg` |
| ASDP architecture standard | `0. Docs/markdown/DOKUMEN STANDARD ARSITEKTUR APLIKASI_1.2_ (2).md` |
| Supabase MCP | `asdp-supabase` (Cursor MCP server) |

---

## 10. Future integration

1. Keep `src/types/erd/` view models
2. Swap `dashboardService` from Supabase → ASDP Spring Boot APIs
3. Add JWT auth middleware per ASDP standard
