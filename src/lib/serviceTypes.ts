/**
 * Static M_SERVICE_TYPE lookup for the "Create Service Request" form.
 *
 * In a production system this would be its own read endpoint (e.g.
 * GET /v1/master/service-types) so the frontend never hardcodes IDs that
 * live in Oracle. It's inlined here because the write path exists solely to
 * demonstrate idempotency end-to-end (see docs/prd) and adding a whole new
 * master-data endpoint would be scope creep for that goal. IDs match
 * oracle/seed.sql's M_SERVICE_TYPE rows.
 */
export interface ServiceTypeOption {
  id: string;
  code: string;
  label: string;
  unit: string;
}

export const SERVICE_TYPES: ServiceTypeOption[] = [
  { id: "66666666-0000-0000-0000-000000000001", code: "SANDAR", label: "Jasa Sandar", unit: "Call" },
  { id: "66666666-0000-0000-0000-000000000002", code: "BBM", label: "Jasa Pengisian BBM", unit: "Ton" },
  { id: "66666666-0000-0000-0000-000000000003", code: "AIR", label: "Jasa Pengisian Air Tawar", unit: "Ton" },
];
