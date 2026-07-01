import type {
  RpcKpiSandar,
  RpcKpiService,
  RpcRevenueSlice,
  RpcProductionBar,
  RpcServiceRequest,
  RpcDockAvailability,
  RpcFilterOptions,
} from "@/types/erd/dashboard";

export interface ResolvedFilters {
  portId:   string | null;
  branchId: string | null;
  regionId: string | null;
  dateFrom: string | null;
  dateTo:   string | null;
}

export interface IDashboardProvider {
  getKpiSandar(f: ResolvedFilters): Promise<RpcKpiSandar>;
  getKpiService(code: string, f: ResolvedFilters): Promise<RpcKpiService>;
  getChartRevenue(f: ResolvedFilters): Promise<RpcRevenueSlice[]>;
  getChartProduction(f: ResolvedFilters): Promise<RpcProductionBar[]>;
  getLatestServiceRequests(f: ResolvedFilters, limit: number): Promise<RpcServiceRequest[]>;
  getDockAvailability(f: ResolvedFilters): Promise<RpcDockAvailability>;
  getFilterOptions(): Promise<RpcFilterOptions>;
}
