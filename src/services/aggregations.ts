import type {
  InvoiceDetailRow,
  ServiceTypeRow,
  BerthingEventRow,
  ServiceExecutionRow,
  ServiceOrderItemRow,
} from "@/types/erd/master";
import type { RevenueSlice, ProductionBar } from "@/types/erd/dashboard";
import { SERVICE_COLORS } from "@/lib/constants";

/**
 * Groups invoice detail totals by service type, computing percentages.
 */
export function groupRevenueByService(
  details: InvoiceDetailRow[],
  serviceTypes: ServiceTypeRow[]
): RevenueSlice[] {
  if (details.length === 0) return [];

  const totalsMap = new Map<string, number>();
  for (const d of details) {
    if (!d.service_type_id || d.line_total == null) continue;
    totalsMap.set(
      d.service_type_id,
      (totalsMap.get(d.service_type_id) ?? 0) + d.line_total
    );
  }

  const grandTotal = Array.from(totalsMap.values()).reduce((s, v) => s + v, 0);
  if (grandTotal === 0) return [];

  const result: RevenueSlice[] = [];
  for (const st of serviceTypes) {
    const total = totalsMap.get(st.service_type_id) ?? 0;
    if (total === 0) continue;
    result.push({
      serviceCode: st.service_code,
      serviceName: st.service_name,
      total,
      percentage: (total / grandTotal) * 100,
      color: SERVICE_COLORS[st.service_code] ?? "#999",
    });
  }

  return result;
}

/**
 * Sums production per service type:
 * - SANDAR: sum of berthing calculated_calls
 * - Others: sum of service_execution quantity_actual (joined via order_items)
 */
export function sumProductionByService(
  berthings: BerthingEventRow[],
  executions: ServiceExecutionRow[],
  orderItems: ServiceOrderItemRow[],
  serviceTypes: ServiceTypeRow[]
): ProductionBar[] {
  if (
    berthings.length === 0 &&
    executions.length === 0 &&
    orderItems.length === 0
  )
    return [];

  const result: ProductionBar[] = [];

  for (const st of serviceTypes) {
    if (st.service_code === "SANDAR") {
      const totalCalls = berthings.reduce(
        (s, b) => s + (b.calculated_calls ?? 0),
        0
      );
      if (totalCalls === 0) continue;
      result.push({
        serviceCode: st.service_code,
        serviceName: st.service_name,
        value: totalCalls,
        unit: "Call",
        color: SERVICE_COLORS[st.service_code] ?? "#999",
      });
    } else {
      // Map order_item_id → service_type_id
      const itemServiceMap = new Map<string, string>();
      for (const oi of orderItems) {
        if (oi.service_type_id) {
          itemServiceMap.set(oi.order_item_id, oi.service_type_id);
        }
      }

      const totalQty = executions
        .filter(
          (e) =>
            e.order_item_id &&
            itemServiceMap.get(e.order_item_id) === st.service_type_id
        )
        .reduce((s, e) => s + (e.quantity_actual ?? 0), 0);

      if (totalQty === 0) continue;
      result.push({
        serviceCode: st.service_code,
        serviceName: st.service_name,
        value: totalQty,
        unit: st.default_unit_of_measure,
        color: SERVICE_COLORS[st.service_code] ?? "#999",
      });
    }
  }

  return result;
}

/**
 * Determines whether a record (identified by its port/branch/region IDs)
 * matches the selected filter values.
 * Pass "all" to skip a level.
 */
export function filterByPortHierarchy(
  portIds: string[],
  branchIds: string[],
  regionIds: string[],
  selectedPortId: string,
  selectedBranchId: string,
  selectedRegionId: string
): boolean {
  if (
    selectedPortId === "all" &&
    selectedBranchId === "all" &&
    selectedRegionId === "all"
  )
    return true;

  if (selectedPortId !== "all") return portIds.includes(selectedPortId);
  if (selectedBranchId !== "all") return branchIds.includes(selectedBranchId);
  if (selectedRegionId !== "all") return regionIds.includes(selectedRegionId);

  return true;
}

/**
 * Returns true if dateStr falls within [from, to] inclusive.
 * Empty from/to strings act as no-bound (pass-through).
 */
export function isDateInRange(
  dateStr: string,
  from: string,
  to: string
): boolean {
  if (!from && !to) return true;
  if (from && to && from > to) return false;

  const d = dateStr.slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}
