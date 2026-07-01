import { createClient } from "@supabase/supabase-js";
import type { IDashboardProvider, ResolvedFilters } from "./IDashboardProvider";
import type {
  RpcKpiSandar,
  RpcKpiService,
  RpcRevenueSlice,
  RpcProductionBar,
  RpcServiceRequest,
  RpcDockAvailability,
  RpcFilterOptions,
} from "@/types/erd/dashboard";

// Untyped client — bypasses generated overload signatures for dynamic RPC names
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
// eslint-disable-next-line @typescript-eslint/no-explicit-any
) as any;

async function rpc<T>(fn: string, params?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, params ?? {});
  if (error) throw new Error(`Supabase RPC ${fn} failed: ${error.message}`);
  return data as T;
}

export class SupabaseProvider implements IDashboardProvider {
  async getKpiSandar(f: ResolvedFilters): Promise<RpcKpiSandar> {
    return rpc<RpcKpiSandar>("get_kpi_sandar", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom,
      p_date_to:   f.dateTo,
    });
  }

  async getKpiService(code: string, f: ResolvedFilters): Promise<RpcKpiService> {
    return rpc<RpcKpiService>("get_kpi_service", {
      p_service_code: code,
      p_port_id:      f.portId,
      p_branch_id:    f.branchId,
      p_region_id:    f.regionId,
      p_date_from:    f.dateFrom,
      p_date_to:      f.dateTo,
    });
  }

  async getChartRevenue(f: ResolvedFilters): Promise<RpcRevenueSlice[]> {
    return rpc<RpcRevenueSlice[]>("get_chart_revenue", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom,
      p_date_to:   f.dateTo,
    });
  }

  async getChartProduction(f: ResolvedFilters): Promise<RpcProductionBar[]> {
    return rpc<RpcProductionBar[]>("get_chart_production", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom,
      p_date_to:   f.dateTo,
    });
  }

  async getLatestServiceRequests(f: ResolvedFilters, limit: number): Promise<RpcServiceRequest[]> {
    return rpc<RpcServiceRequest[]>("get_latest_service_requests", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom,
      p_date_to:   f.dateTo,
      p_limit:     limit,
    });
  }

  async getDockAvailability(f: ResolvedFilters): Promise<RpcDockAvailability> {
    return rpc<RpcDockAvailability>("get_dock_availability", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
    });
  }

  async getFilterOptions(): Promise<RpcFilterOptions> {
    return rpc<RpcFilterOptions>("get_filter_options");
  }
}
