# PRD: Konfigurasi Master Data

Date: 2026-07-04
Status: Implementation-ready MVP
Source module: `Konfigurasi Master Data`

## Summary

Build a Master Data configuration surface for APS that covers the backlog row:

> Operator, port, dock, tariff per call per dock/port, BBM/air placeholders

The feature must use the current workshop architecture:

`Next.js -> Spring Boot -> Oracle`

Supabase is not part of the runtime path for this feature.

## Source Evidence

Primary inputs:

- `docs/modul_backlog.xlsx`
- `docs/erd_documents.pdf`
- `docs/erd_documents.svg`
- `docs/standard_document_architecture.pdf`
- `docs/figma-design/*Master Data*.svg`
- Current frontend provider/API pattern in `src/providers/SpringBootProvider.ts` and `src/app/api/dashboard/*`
- Current backend controller/service/repository pattern in `asdp-dashboard-springboot`

`markitdown` was unavailable in the local Python runtimes, so the docs were extracted with equivalent tools: Excel parsing, PDF text/render extraction, SVG XML inspection, and rendered Figma thumbnails.

## Goals

1. Let users view and search configured operators.
2. Let users view existing branch, port, and dock hierarchy.
3. Let users view and filter Sandar/Kepil tariff configuration by branch, port, and dock.
4. Let users view and filter BBM tariff placeholder configuration.
5. Let users view and filter Air Tawar tariff placeholder configuration.
6. Let users add operator and tariff records through a simple modal flow following the Figma pattern.
7. Keep all persisted data in Oracle through Spring Boot APIs.

## Non-Goals

- Full RBAC enforcement.
- Audit log persistence for master data changes.
- Production billing formula integration.
- Invoice recalculation from tariff master.
- SAP integration.
- Work orders.
- Payment collection.
- Multi-tenant scoping.
- Generic admin CRUD framework.

These are present in the broader docs/backlog, but belong to separate modules or later hardening.

## Users

Primary users:

- APS branch/admin operators who configure operational reference data.
- Dashboard/demo operators validating tariff and location configuration.

## Scope

### Operator Configuration

Use the Figma `Konfigurasi Master Data Operator` screen as the UX reference.

Fields:

- Customer SAP code.
- Company/operator name.
- NPWP.
- Incentive status.
- PPN rate.
- PPH rate.
- SKTD number/link placeholder.
- Active state.

ERD mapping:

- Full ERD models this as `M_SHIP_COMPANY`.
- The workshop MVP stores it in an additive Oracle table `M_OPERATOR` to avoid colliding with any future full ERD migration and to keep current feature code compact.

### Location Hierarchy

Use current Oracle tables:

- `M_REGION`
- `M_BRANCH`
- `M_PORT`
- `M_DOCK`

The existing seed has regions, branches, and ports. This feature adds dock seed data because tariff configuration is dock-scoped.

### Sandar/Kepil Tariff

Use the Figma `Tarif Sandar dan Kepil` table/modal pattern.

Fields:

- Branch.
- Port.
- Dock.
- Dock type.
- Tariff per call.
- Kepil tariff per call.
- Effective start date.
- Active state.

Backlog mapping:

- Covers "tariff per call per dock/port".

ERD mapping:

- Full ERD has `M_DOCK_PRICING_SANDAR` and `M_DOCK_KEPIL`.
- The workshop MVP stores tariff rows in additive table `M_SERVICE_TARIFF` with `TARIFF_TYPE = 'SANDAR'`. This keeps the implementation short while preserving dock, service, effective-date, version, approval, and active-state fields needed by the ERD.

### BBM Placeholder Tariff

Use the Figma `Tarif BBM` table/modal pattern.

Fields:

- Branch.
- Port.
- Dock.
- BBM/product type.
- Tariff component.
- Tariff per ton.
- Effective start date.

Backlog mapping:

- Covers "BBM placeholder".

### Air Tawar Placeholder Tariff

Use the Figma `Tarif Air Tawar` table/modal pattern.

Fields:

- Branch.
- Port.
- Water type.
- Tariff per ton.
- Effective start date.

Backlog mapping:

- Covers "air placeholder".

## UX Requirements

Figma cues to preserve:

- Dense operational interface, not a marketing layout.
- Breadcrumb: `Master Data > ...`.
- Page title: `Konfigurasi Master Data`.
- Light background, white panels, subtle borders.
- Blue primary action.
- Lavender/soft table header background.
- Search input at table-panel top right.
- Location filter panel with branch, port, and dock cascading selects.
- Centered modal with stacked fields and footer actions `Batal` and `Simpan`.

Implementation shape:

- Add one `/master-data` route.
- Use tabs for `Operator`, `Tarif Sandar dan Kepil`, `Tarif BBM`, and `Tarif Air Tawar`.
- Keep the current APS shell and avoid replacing the app navigation.

## API Requirements

All APIs must be served by Spring Boot and protected by the existing AIF filters:

- `GET /v1/master-data/configuration`
- `POST /v1/master-data/operators`
- `POST /v1/master-data/tariffs`

Response envelope must use the current backend envelope:

```json
{
  "status": "success",
  "data": {},
  "error": null
}
```

Write APIs must be idempotent by using the existing `AIF-Idempotency-Key` interceptor.

## Data Model

Additive Oracle migration:

- Seed `M_DOCK` rows for the current workshop ports.
- Create `M_OPERATOR`.
- Create `M_SERVICE_TARIFF`.
- Seed representative operator, Sandar/Kepil, BBM, and Air Tawar rows.

`M_SERVICE_TARIFF` stores the MVP's three tariff families in one table:

- `TARIFF_TYPE`: `SANDAR`, `BBM`, `AIR`
- `BRANCH_ID`
- `PORT_ID`
- `DOCK_ID`
- `SERVICE_TYPE_ID`
- Type-specific fields:
  - `TARIFF_PER_CALL`
  - `KEPIL_TARIFF_PER_CALL`
  - `TARIFF_PER_TON`
  - `PRODUCT_TYPE`
  - `COMPONENT_NAME`
  - `WATER_TYPE`
- Lifecycle fields:
  - `EFFECTIVE_DATE`
  - `END_DATE`
  - `VERSION_NO`
  - `APPROVAL_STATUS`
  - `IS_ACTIVE`

## Validation

Operator:

- Customer code required.
- Company name required.
- PPN and PPH must be zero or positive.

Tariff:

- Tariff type required and must be `SANDAR`, `BBM`, or `AIR`.
- Branch and port required.
- Dock required for `SANDAR` and `BBM`.
- `TARIFF_PER_CALL` required for `SANDAR`.
- `TARIFF_PER_TON` required for `BBM` and `AIR`.
- Effective date required.

## Acceptance Criteria

1. `/master-data` is reachable from the sidebar.
2. Operator tab lists seeded operators and supports search.
3. Sandar tab lists seeded tariffs and supports branch/port/dock filtering.
4. BBM tab lists seeded placeholder tariffs and supports branch/port/dock filtering.
5. Air Tawar tab lists seeded placeholder tariffs and supports branch/port filtering.
6. User can add an operator and see it in the table without page reload.
7. User can add a Sandar tariff and see it in the table without page reload.
8. User can add BBM and Air Tawar placeholder tariffs and see them in their tables.
9. Frontend API routes call Spring Boot only.
10. Spring Boot writes to Oracle only.
11. Existing dashboard route remains functional.
12. Browser end-to-end QA verifies navigation, search/filtering, and create flows.

## Risks

- Existing dashboard billing totals are seeded transaction values and do not yet read tariff master rows.
- The full ERD has separate pricing tables; this MVP intentionally uses one compact tariff table for workshop velocity.
- RBAC and audit are documented architecture requirements but are not implemented in the current dashboard app.

## Future Work

- Split `M_SERVICE_TARIFF` into ERD-native pricing tables if downstream modules require independent workflows.
- Add audit logging for master data changes.
- Add RBAC-scoped menu/actions.
- Connect Sandar billing formula to tariff master: call count x GRT x tariff.
- Add edit/deactivate flows.
- Add paginated server-side list APIs when data volume grows.
