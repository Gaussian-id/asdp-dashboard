import { describe, it, expect } from "vitest";
import {
  groupRevenueByService,
  sumProductionByService,
  filterByPortHierarchy,
  isDateInRange,
} from "./aggregations";
import type { InvoiceDetailRow, ServiceTypeRow } from "@/types/erd/master";
import type { BerthingEventRow, ServiceExecutionRow, ServiceOrderItemRow } from "@/types/erd/master";

const serviceTypes: ServiceTypeRow[] = [
  {
    service_type_id: "st-sandar",
    service_code: "SANDAR",
    service_name: "Jasa Sandar",
    default_unit_of_measure: "Call",
    is_active: true,
    created_by: null,
    created_date: null,
    updated_by: null,
    updated_date: null,
  },
  {
    service_type_id: "st-bbm",
    service_code: "BBM",
    service_name: "BBM",
    default_unit_of_measure: "Ton",
    is_active: true,
    created_by: null,
    created_date: null,
    updated_by: null,
    updated_date: null,
  },
  {
    service_type_id: "st-air",
    service_code: "AIR",
    service_name: "Air Tawar",
    default_unit_of_measure: "Ton",
    is_active: true,
    created_by: null,
    created_date: null,
    updated_by: null,
    updated_date: null,
  },
];

// ─── groupRevenueByService ────────────────────────────────────────────────────

describe("groupRevenueByService", () => {
  it("groups revenue correctly for 3 service types", () => {
    const details: InvoiceDetailRow[] = [
      { invoice_detail_id: "1", invoice_id: "inv1", service_type_id: "st-sandar", quantity: 10, line_total: 4000, created_date: null },
      { invoice_detail_id: "2", invoice_id: "inv1", service_type_id: "st-bbm", quantity: 5, line_total: 2500, created_date: null },
      { invoice_detail_id: "3", invoice_id: "inv1", service_type_id: "st-air", quantity: 3, line_total: 1500, created_date: null },
    ];

    const result = groupRevenueByService(details, serviceTypes);

    expect(result).toHaveLength(3);
    const sandar = result.find((r) => r.serviceCode === "SANDAR")!;
    const bbm = result.find((r) => r.serviceCode === "BBM")!;
    const air = result.find((r) => r.serviceCode === "AIR")!;

    expect(sandar.total).toBe(4000);
    expect(bbm.total).toBe(2500);
    expect(air.total).toBe(1500);

    // Percentages sum to 100
    const totalPct = result.reduce((s, r) => s + r.percentage, 0);
    expect(Math.round(totalPct)).toBe(100);

    // Sandar ~50%
    expect(sandar.percentage).toBeCloseTo(50, 1);
  });

  it("returns empty array when no invoice details", () => {
    const result = groupRevenueByService([], serviceTypes);
    expect(result).toHaveLength(0);
  });

  it("handles single service type without divide-by-zero", () => {
    const details: InvoiceDetailRow[] = [
      { invoice_detail_id: "1", invoice_id: "inv1", service_type_id: "st-sandar", quantity: 10, line_total: 5000, created_date: null },
    ];
    const result = groupRevenueByService(details, serviceTypes);
    const sandar = result.find((r) => r.serviceCode === "SANDAR")!;
    expect(sandar.percentage).toBe(100);
  });
});

// ─── sumProductionByService ───────────────────────────────────────────────────

describe("sumProductionByService", () => {
  const berthings: BerthingEventRow[] = [
    { berthing_id: "b1", service_order_id: "so1", dock_id: "d1", calculated_calls: 10, start_time: null, end_time: null, created_date: null },
    { berthing_id: "b2", service_order_id: "so2", dock_id: "d1", calculated_calls: 15, start_time: null, end_time: null, created_date: null },
  ];

  const orderItems: ServiceOrderItemRow[] = [
    { order_item_id: "oi-bbm", service_order_id: "so1", service_type_id: "st-bbm", quantity_ordered: 50, unit_of_measure: "Ton", item_status: "COMPLETED", created_date: null },
    { order_item_id: "oi-air", service_order_id: "so2", service_type_id: "st-air", quantity_ordered: 30, unit_of_measure: "Ton", item_status: "COMPLETED", created_date: null },
  ];

  const executions: ServiceExecutionRow[] = [
    { execution_id: "e1", order_item_id: "oi-bbm", quantity_actual: 48.5, unit_of_measurement: "Ton", execution_status: "COMPLETED", created_date: null },
    { execution_id: "e2", order_item_id: "oi-air", quantity_actual: 29.4, unit_of_measurement: "Ton", execution_status: "COMPLETED", created_date: null },
  ];

  it("sums SANDAR as calculated_calls total", () => {
    const result = sumProductionByService(berthings, executions, orderItems, serviceTypes);
    const sandar = result.find((r) => r.serviceCode === "SANDAR")!;
    expect(sandar.value).toBe(25);
    expect(sandar.unit).toBe("Call");
  });

  it("sums BBM/AIR from service execution quantity_actual", () => {
    const result = sumProductionByService(berthings, executions, orderItems, serviceTypes);
    const bbm = result.find((r) => r.serviceCode === "BBM")!;
    const air = result.find((r) => r.serviceCode === "AIR")!;
    expect(bbm.value).toBeCloseTo(48.5);
    expect(air.value).toBeCloseTo(29.4);
  });

  it("returns empty array when inputs are empty", () => {
    const result = sumProductionByService([], [], [], serviceTypes);
    expect(result).toHaveLength(0);
  });
});

// ─── filterByPortHierarchy ────────────────────────────────────────────────────

describe("filterByPortHierarchy", () => {
  const portIds = ["port-merak", "port-bkl"];
  const branchIds = ["branch-merak", "branch-bkl"];
  const regionIds = ["region1", "region2"];

  it("passes everything when all filters are 'all'", () => {
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "all", "all", "all")).toBe(true);
  });

  it("filters correctly by portId", () => {
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "port-merak", "all", "all")).toBe(true);
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "port-other", "all", "all")).toBe(false);
  });

  it("filters correctly by branchId when portId is 'all'", () => {
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "all", "branch-merak", "all")).toBe(true);
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "all", "branch-other", "all")).toBe(false);
  });

  it("filters correctly by regionId when portId and branchId are 'all'", () => {
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "all", "all", "region1")).toBe(true);
    expect(filterByPortHierarchy(portIds, branchIds, regionIds, "all", "all", "region-none")).toBe(false);
  });
});

// ─── isDateInRange ────────────────────────────────────────────────────────────

describe("isDateInRange", () => {
  it("returns true when date is within range", () => {
    expect(isDateInRange("2023-11-15", "2023-11-01", "2023-11-30")).toBe(true);
  });

  it("returns true for boundary dates (inclusive)", () => {
    expect(isDateInRange("2023-11-01", "2023-11-01", "2023-11-30")).toBe(true);
    expect(isDateInRange("2023-11-30", "2023-11-01", "2023-11-30")).toBe(true);
  });

  it("returns false when date is outside range", () => {
    expect(isDateInRange("2023-10-31", "2023-11-01", "2023-11-30")).toBe(false);
    expect(isDateInRange("2023-12-01", "2023-11-01", "2023-11-30")).toBe(false);
  });

  it("returns false for all records when from > to (invalid range)", () => {
    expect(isDateInRange("2023-11-15", "2023-11-30", "2023-11-01")).toBe(false);
  });

  it("handles empty from/to as pass-through", () => {
    expect(isDateInRange("2023-11-15", "", "")).toBe(true);
  });
});
