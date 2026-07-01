# PRD: APS Dashboard Home (AINE Workshop)

**Project:** ASDP Port Services — AINE System Development Workshop  
**Workshop folder:** `1. [Dashboard] July 4 - 2026/`  
**Date:** 2026-06-30  
**Status:** Ready for implementation planning  
**Triage label:** `ready-for-agent` *(no issue tracker configured — stored locally)*

---

## Problem Statement

Port operations staff at PT ASDP Indonesia Ferry need a single screen to understand how Pelabuhan (port) services are performing — berthing (Jasa Sandar), fresh water (Jasa Air Tawar), and fuel (Jasa BBM) — without jumping between spreadsheets or downstream modules. Today there is no workshop-ready Dashboard Home that matches the approved Figma design, reflects the APS ERD V2.5 data model, or can be demonstrated quickly to stakeholders.

The Gaussian workshop team must deliver that Dashboard Home as a **frontend-first** build: visually faithful to Figma, backed by **realistic mock data** shaped by the ERD, but **without** production Spring Boot integration yet.

---

## Solution

Build a **Next.js 16** Dashboard Home application under `1. [Dashboard] July 4 - 2026/` using a **`src/` directory layout**. Populate a **Supabase** Postgres instance (via the `asdp-supabase` MCP) with tables mirroring **DRAFT ERD APS V2.5**, seed workshop demo data, and expose it through a single **`dashboardService`** seam that returns typed view models to UI components.

Users land on Dashboard Home, see KPI cards, revenue/production charts, a recent Service Request summary table, and dock availability. They can apply **Regional / Cabang / Pelabuhan / Date Range** filters that **only** recalculate the two charts. All other widgets remain static for the workshop. Non-dashboard navigation and deep links show a **"Coming soon"** toast.

---

## User Stories

### Access & shell

1. As a port operations officer, I want to open the application and immediately see the Dashboard Home, so that I do not need to navigate before getting an operational overview.
2. As a port operations officer, I want a persistent sidebar showing ASDP Port Services modules, so that I understand the broader APS system context even during the workshop.
3. As a port operations officer, I want the Dashboard menu item visually highlighted, so that I know which screen I am on.
4. As a port operations officer, I want a top header with company name, notifications, help, settings, and profile avatar, so that the app feels consistent with enterprise ASDP applications.
5. As a workshop attendee clicking a non-Dashboard sidebar item, I want a clear "Coming soon" message, so that I know those modules are not part of this deliverable.

### Welcome & context

6. As a port operations officer, I want a welcome banner ("Selamat Datang di ASDP Port Services"), so that the screen orients me when I arrive.
7. As a port operations officer, I want a subtitle showing realtime port context (e.g. "Status realtime operasi Pelabuhan Merak"), so that I know which port the dashboard represents.
8. As a port operations officer, I want today's date displayed on the dashboard, so that I can correlate on-screen data with the current day.

### Filters

9. As a port operations officer, I want to filter by Regional, so that I can scope chart data to a geographic region when reviewing performance.
10. As a port operations officer, I want to filter by Cabang (branch), so that I can narrow chart data to a branch within the selected region.
11. As a port operations officer, I want to filter by Pelabuhan (port), so that I can focus chart data on a specific port.
12. As a port operations officer, I want to filter by a date range, so that I can review chart data for a specific reporting period.
13. As a port operations officer, I want Cabang options to cascade from the selected Regional, so that I only see valid branch choices.
14. As a port operations officer, I want Pelabuhan options to cascade from the selected Cabang, so that I only see valid port choices.
15. As a port operations officer, I want a Reset control, so that I can return filters to defaults without manually clearing each field.
16. As a port operations officer, I want an Apply Filters button, so that charts update only when I explicitly confirm my filter selection.
17. As a port operations officer, I want chart data to respect my applied filters, so that pie and bar charts reflect my selected region, branch, port, and dates.
18. As a port operations officer, I want KPI cards to remain unchanged when I apply filters, so that headline metrics stay stable per the workshop requirement.
19. As a port operations officer, I want the Service Request summary table to remain unchanged when I apply filters, so that the recent-requests widget stays stable per the workshop requirement.
20. As a port operations officer, I want the Ketersediaan Dermaga widget to remain unchanged when I apply filters, so that dock availability stays stable per the workshop requirement.
21. As a port operations officer, I want validation when my date range is invalid (start after end), so that I am not shown misleading empty charts without explanation.

### KPI — Jasa Sandar

22. As a port operations officer, I want to see Total Produksi for Jasa Sandar in Call units, so that I understand berthing volume at a glance.
23. As a port operations officer, I want to see Pendapatan for Jasa Sandar in Rupiah, so that I understand berthing revenue at a glance.
24. As a port operations officer, I want to see a trend indicator on berthing revenue (e.g. +12% vs yesterday), so that I can sense direction of change.
25. As a port operations officer, I want to see Kapal Beroperasi count for berthing services, so that I know how many vessels are active.
26. As a port operations officer, I want to see Tingkat Penggunaan Dermaga as a percentage with a progress bar, so that I can quickly assess dock utilization for berthing.

### KPI — Jasa Air Tawar

27. As a port operations officer, I want to see Produksi for Jasa Air Tawar in Ton, so that I understand fresh-water service volume.
28. As a port operations officer, I want to see Pendapatan for Jasa Air Tawar in Rupiah, so that I understand fresh-water revenue.
29. As a port operations officer, I want to see Kapal count for fresh-water services, so that I know vessel participation in that service line.

### KPI — Jasa BBM

30. As a port operations officer, I want to see Produksi for Jasa BBM in Ton, so that I understand fuel service volume.
31. As a port operations officer, I want to see Pendapatan for Jasa BBM in Rupiah, so that I understand fuel revenue.
32. As a port operations officer, I want to see Kapal count for BBM services, so that I know vessel participation in fuel services.

### Charts

33. As a port operations officer, I want a pie chart titled "Pendapatan Berdasarkan Layanan", so that I can see revenue share across Sandar, BBM, and Air Tawar.
34. As a port operations officer, I want pie segments labeled by service type with percentages, so that I can compare revenue mix intuitively.
35. As a port operations officer, I want a bar chart titled "Total Produksi Berdasarkan Layanan", so that I can compare production volumes across service types.
36. As a port operations officer, I want berthing production shown in Call and water/fuel production shown in Ton, so that units match operational conventions.
37. As a port operations officer, I want an empty-state message on charts when filters yield no data, so that I understand the absence of results is due to filters, not a system failure.

### Service Request summary widget

38. As a port operations officer, I want a compact Service Request table on the dashboard, so that I can see recent vessel service activity without opening the full list page.
39. As a port operations officer, I want each row to show Nama Kapal, Request ID, Status, and Request Time, so that I can identify vessels and timing quickly.
40. As a port operations officer, I want status badges color-coded (BERTHED green, ARRIVING blue, DELAYED yellow), so that I can scan vessel state visually.
41. As a port operations officer, I want a row action menu (⋮), so that the UI matches Figma even if actions are limited in the workshop.
42. As a port operations officer clicking "View All", I want a "Coming soon" toast, so that I know the full Service Request page is not in this deliverable.

### Ketersediaan Dermaga widget

43. As a port operations officer, I want a dock availability card showing Terminal Eksekutif occupancy (e.g. 2/3 Full), so that I can assess executive terminal capacity.
44. As a port operations officer, I want Terminal Reguler occupancy shown similarly (e.g. 4/5 Full), so that I can assess regular terminal capacity.
45. As a port operations officer, I want progress bars for each terminal type, so that occupancy is visible at a glance.
46. As a port operations officer clicking "View Port Map", I want a "Coming soon" toast, so that I know map navigation is not in this deliverable.

### Data & domain correctness

47. As a developer, I want dashboard data types aligned to ERD APS V2.5 entities, so that future Spring Boot integration does not require redesigning the UI contract.
48. As a developer, I want master data (Regional, Cabang, Pelabuhan) sourced from `m_region`, `m_branch`, and `m_port`, so that filter options reflect real domain relationships.
49. As a developer, I want service orders joined to ships for the summary table, so that `service_order_no` and `ship_name` are domain-accurate.
50. As a developer, I want revenue charts aggregated from invoice detail lines grouped by service type, so that financial charts match the ERD billing model.
51. As a developer, I want production charts to use berthing events for Call counts and service executions for Ton volumes, so that production metrics match service-type units.
52. As a developer, I want a `dock_availability` supplement because `m_dock` lacks capacity in the ERD, so that the dock widget can still be demonstrated realistically.

### Workshop & handoff

53. As a Gaussian developer, I want Supabase schema applied via `asdp-supabase` MCP migrations, so that mock data is reproducible across environments.
54. As a Gaussian developer, I want TypeScript database types generated from Supabase, so that queries remain type-safe.
55. As a Gaussian developer, I want all data access isolated behind `dashboardService`, so that swapping Supabase for ASDP REST APIs is a single integration point.
56. As a Gaussian developer, I want the UI built with Tailwind CSS and Recharts, so that the stack matches ASDP frontend standards (Next.js) and Figma chart needs.
57. As a stakeholder, I want the dashboard to visually match the approved Figma reference, so that the workshop demo is credible.

---

## Implementation Decisions

### Platform & layout

- **Framework:** Next.js **16**, App Router.
- **Directory convention:** All application code under **`src/`** (`src/app/` for routes).
- **Workshop root:** `1. [Dashboard] July 4 - 2026/`.
- **Styling:** Tailwind CSS; color tokens approximated from Figma (`#1A3D7C` primary, etc.).
- **Charts:** Recharts for pie and bar charts.
- **Icons:** lucide-react.

### Mock data store (Supabase)

- Supabase Postgres is the **workshop mock-data environment**, not the production ASDP backend.
- Schema created via **`asdp-supabase` MCP** `apply_migration`.
- Seed data inserted via `execute_sql`.
- Generated row types via `generate_typescript_types` → `src/types/database.ts`.
- Read-only **anon key** in `.env.local`; permissive RLS read policies for workshop tables only.

### ERD tables (Supabase, snake_case)

**Master:** `m_region`, `m_branch`, `m_port`, `m_dock`, `m_ship`, `m_service_type`

**Transaction:** `t_service_order`, `t_service_order_item`, `t_service_execution`, `t_berthing_event`, `t_invoice`, `t_invoice_detail`

**Workshop extension:** `dock_availability` (`dock_type`, `occupied_slots`, `total_slots`, `port_id`) — fills ERD gap where `m_dock` has no capacity column.

### Service type codes (`m_service_type`)

| `service_code` | UI label | Unit |
|----------------|----------|------|
| `SANDAR` | Jasa Sandar | Call |
| `BBM` | Jasa BBM | Ton |
| `AIR` | Jasa Air Tawar | Ton |

### Order status → badge mapping (`t_service_order.order_status`)

| DB value | Badge |
|----------|-------|
| `BERTHED` | Green BERTHED |
| `ARRIVING` | Blue ARRIVING |
| `DELAYED` | Yellow DELAYED |

### Integration seam — `dashboardService`

All UI components consume data **only** through this module. No component imports Supabase client directly.

```typescript
interface DashboardFilters {
  regionId: string | 'all';
  branchId: string | 'all';
  portId: string | 'all';
  dateFrom: string; // ISO date
  dateTo: string;
}

interface DashboardHomeData {
  welcomePortName: string;
  kpiSandar: {
    totalProduksi: number;
    pendapatan: number;
    pendapatanTrendPct: number;
    kapalBeroperasi: number;
    penggunaanDermagaPct: number;
  };
  kpiAirTawar: { produksi: number; pendapatan: number; pendapatanTrendPct: number; kapal: number };
  kpiBbm: { produksi: number; pendapatan: number; pendapatanTrendPct: number; kapal: number };
  serviceRequests: Array<{
    serviceOrderNo: string;
    shipName: string;
    orderStatus: 'BERTHED' | 'ARRIVING' | 'DELAYED';
    createdDate: string;
  }>;
  dockAvailability: Array<{
    dockType: 'EKSEKUTIF' | 'REGULER';
    occupiedSlots: number;
    totalSlots: number;
  }>;
}

interface DashboardChartData {
  revenueByService: Array<{ serviceCode: string; label: string; amount: number; pct: number }>;
  productionByService: Array<{ serviceCode: string; label: string; value: number; unit: string }>;
}

// Public API
getDashboardHome(): Promise<DashboardHomeData>
getChartData(filters: DashboardFilters): Promise<DashboardChartData>
getFilterOptions(): Promise<{ regions: MRegion[]; branches: MBranch[]; ports: MPort[] }>
```

Future ASDP production: replace Supabase query implementations with Spring Boot REST (`/v1/...`, `AIF-*` headers per ASDP API standard) without changing component props or view-model shapes.

### Filter & aggregation rules

- **Charts only** respond to applied filters.
- **Revenue pie:** sum `t_invoice_detail.line_total` joined to `t_invoice`, filtered by `invoice_date` and port hierarchy (`port_id` → `branch_id` → `region_id`), grouped by `m_service_type`.
- **Production bar:** sum `t_berthing_event.calculated_calls` for SANDAR; sum `t_service_execution.quantity_actual` for BBM and AIR; same geographic and date filters.
- **KPI trend (+12% vs yesterday):** hardcoded in view model for workshop.
- **Cascading filters:** changing Regional resets Cabang and Pelabuhan to `all`; changing Cabang resets Pelabuhan to `all`.

### UI component boundaries

- **Layout:** `AppShell`, `Sidebar`, `Header` — static structure; sidebar non-Dashboard items trigger toast.
- **Dashboard:** `WelcomeBanner`, `FilterBar`, `KpiSandarCard`, `KpiServiceCard` (×2), `RevenuePieChart`, `ProductionBarChart`, `ServiceRequestTable`, `DockAvailabilityCard`.
- **Client interactivity:** filter state and chart refresh live in client components / `useDashboardFilters` hook; data fetched via `dashboardService`.

### Stubbed interactions

| Control | Behavior |
|---------|----------|
| View All | Toast: "Coming soon" |
| View Port Map | Toast: "Coming soon" |
| Sidebar (non-Dashboard) | Toast: "Coming soon" |

---

## Testing Decisions

### Primary test seam: `dashboardService`

**One seam at the highest practical level.** UI components depend on view models from `dashboardService`, not on Supabase or SQL. Tests target:

1. **`aggregations` pure functions** — filter predicates, revenue grouping, production sums, percentage calculation, empty-result handling. These tests assert **inputs → view-model outputs** without mocking Postgres.
2. **`dashboardService` integration tests** — against seeded Supabase (or a test fixture mirroring seed shape), assert `getDashboardHome()`, `getChartData(filters)`, and `getFilterOptions()` return correct view models for known filter combinations.

Components are **not** unit-tested for data logic; they are verified manually against Figma. Component tests are optional smoke tests only (render without crash).

### What makes a good test

- Assert **observable behavior**: returned counts, amounts, percentages, labels, and filter scoping — not internal query structure or Supabase client call order.
- Use **fixed seed datasets** with known totals so expected chart slices and bar heights are deterministic.
- Cover **edge cases**: all-filters-default, single port selected, date range excluding all invoices, invalid date range blocked before fetch.

### Modules tested

| Module | Test type |
|--------|-----------|
| `aggregations` | Unit |
| `dashboardService` | Integration (Supabase seed) |
| Dashboard page | Manual visual vs Figma PNG |

No prior test art exists in the codebase (greenfield workshop project).

### Seam confirmation

> **Proposed seam:** `dashboardService` public API (`getDashboardHome`, `getChartData`, `getFilterOptions`). UI is thin; Supabase is an implementation detail behind the service.

---

## Out of Scope

- Service Request **list** page (Daftar Permintaan Jasa)
- Service Request **detail** page (Detail Transaksi Permintaan Jasa)
- Spring Boot / ASDP Enterprise Service Bus integration
- Production authentication, SSO, MFA, RBAC enforcement
- Functional navigation to Manajemen Sandar, BBM, Air Tawar, Tagihan, Laporan, Master Data modules
- View Port Map implementation
- Real-time WebSocket / IoT feeds
- Mobile-responsive polish below desktop-first 1280px target
- Write operations (create/edit/delete service orders)
- Multi-tenant / Multi Company access restrictions
- ASDP `AIF-*` API headers and JWT auth (deferred to production integration)

---

## Further Notes

- **Reference assets** remain in `0. Docs/`: ERD SVG, Figma PNG (`dashboard-home-full.png`), requirements markdown, ASDP architecture standard PDF/markdown.
- **Supabase state at PRD time:** `public` schema empty; migrations are first implementation step.
- **ERD gap:** `m_dock` has no capacity — `dock_availability` table is a workshop extension, not yet in ERD V2.5.
- **Filter authority:** Figma 4-field filter bar (Regional, Cabang, Pelabuhan, Date Range) overrides the older 9-field list in the requirements confirmation doc for UI purposes.
- **Production path:** Keep `src/types/erd/` view models and `dashboardService` signatures; swap data source from Supabase to ASDP REST when backend is ready.
- **Issue tracker:** No git remote or GitHub repo configured in the workshop folder; PRD stored at `docs/prd/2026-06-30-aps-dashboard-home-prd.md`. Apply label `ready-for-agent` when publishing to tracker.

---

## Related documents

| Document | Location |
|----------|----------|
| Design spec | `docs/superpowers/specs/2026-06-30-aps-dashboard-home-design.md` |
| Requirements | `0. Docs/markdown/Requirement Confirmation for the AINE System Development Workshop for APS.md` |
| ERD | `0. Docs/DRAFT ERD APS V2.5.svg` |
| Figma reference | `0. Docs/markdown/images/dashboard-home-full.png` |
