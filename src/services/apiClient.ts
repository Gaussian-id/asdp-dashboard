/**
 * Browser-safe API client.
 * Calls /api/dashboard/* routes via plain fetch — no DB SDK touches the browser.
 * Mirrors the same function signatures as dashboardService.ts so DashboardClient
 * can swap the import without any other changes.
 */
import { SERVICE_COLORS } from "@/lib/constants";
import type {
  DashboardFilters,
  DashboardHomeData,
  DashboardChartData,
  FilterOptions,
  RpcKpiSandar,
  RpcKpiService,
  RpcRevenueSlice,
  RpcProductionBar,
  RpcServiceRequest,
  RpcDockAvailability,
  RpcFilterOptions,
} from "@/types/erd/dashboard";

export const DEFAULT_FILTERS: DashboardFilters = {
  regionId: "all",
  branchId: "all",
  portId:   "all",
  dateFrom: "",
  dateTo:   "",
};

/** Build URLSearchParams from DashboardFilters, omitting "all" and empty strings. */
function filtersToParams(filters: DashboardFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (filters.portId   && filters.portId   !== "all") p.set("portId",   filters.portId);
  if (filters.branchId && filters.branchId !== "all") p.set("branchId", filters.branchId);
  if (filters.regionId && filters.regionId !== "all") p.set("regionId", filters.regionId);
  if (filters.dateFrom) p.set("dateFrom", filters.dateFrom);
  if (filters.dateTo)   p.set("dateTo",   filters.dateTo);
  return p;
}

async function get<T>(path: string, params?: URLSearchParams): Promise<T> {
  const qs  = params?.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`/api/dashboard/${path}${qs}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error ?? `API ${path} failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function getDashboardHome(
  filters: DashboardFilters = DEFAULT_FILTERS
): Promise<DashboardHomeData> {
  const params = filtersToParams(filters);

  const [kpiSandar, kpiBbm, kpiAir, serviceRequests, dockAvail] =
    await Promise.all([
      get<RpcKpiSandar>("kpi-sandar", params),
      get<RpcKpiService>(`kpi-service?serviceCode=BBM&${params}`),
      get<RpcKpiService>(`kpi-service?serviceCode=AIR&${params}`),
      get<RpcServiceRequest[]>(`service-requests?limit=5&${params}`),
      get<RpcDockAvailability>("dock-availability", params),
    ]);

  return {
    kpiSandar: {
      totalProduksi:   kpiSandar.totalProduksi,
      totalPendapatan: kpiSandar.totalPendapatan,
      pendapatanTrend: kpiSandar.pendapatanTrend,
      kapalBeroperasi: kpiSandar.kapalBeroperasi,
      dermaga:         kpiSandar.dermaga,
    },
    kpiServices: [kpiBbm, kpiAir].filter(Boolean),
    serviceRequests: (serviceRequests ?? []).map((r) => ({
      serviceOrderId: r.serviceOrderId,
      serviceOrderNo: r.serviceOrderNo,
      shipName:       r.shipName,
      status:         r.status,
      createdDate:    r.createdDate,
    })),
    dockAvailability: {
      portName:  dockAvail.portName,
      terminals: dockAvail.terminals,
    },
  };
}

export async function getChartData(
  filters: DashboardFilters = DEFAULT_FILTERS
): Promise<DashboardChartData> {
  const params = filtersToParams(filters);

  const [revenueRaw, productionRaw] = await Promise.all([
    get<RpcRevenueSlice[]>("chart-revenue", params),
    get<RpcProductionBar[]>("chart-production", params),
  ]);

  return {
    revenueByService:    (revenueRaw    ?? []).map((r) => ({ ...r, color: SERVICE_COLORS[r.serviceCode]    ?? "#999" })),
    productionByService: (productionRaw ?? []).map((r) => ({ ...r, color: SERVICE_COLORS[r.serviceCode] ?? "#999" })),
  };
}

export async function getFilterOptions(): Promise<FilterOptions> {
  const result = await get<RpcFilterOptions>("filter-options");
  return {
    regions:  result.regions  ?? [],
    branches: result.branches ?? [],
    ports:    result.ports    ?? [],
  };
}
