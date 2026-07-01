import type { Tables } from "@/types/database";

export type RegionRow = Tables<"m_region">;
export type BranchRow = Tables<"m_branch">;
export type PortRow = Tables<"m_port">;
export type DockRow = Tables<"m_dock">;
export type ShipRow = Tables<"m_ship">;
export type ServiceTypeRow = Tables<"m_service_type">;
export type ServiceOrderRow = Tables<"t_service_order">;
export type ServiceOrderItemRow = Tables<"t_service_order_item">;
export type ServiceExecutionRow = Tables<"t_service_execution">;
export type BerthingEventRow = Tables<"t_berthing_event">;
export type InvoiceRow = Tables<"t_invoice">;
export type InvoiceDetailRow = Tables<"t_invoice_detail">;
export type DockAvailabilityRow = Tables<"dock_availability">;
