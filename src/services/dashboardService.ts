/**
 * Server-only service layer.
 * Used by page.tsx (SSR) to fetch initial data without an extra HTTP round-trip.
 * The browser uses apiClient.ts instead.
 */
import { getProvider } from "@/providers/ProviderFactory";
import { SERVICE_COLORS } from "@/lib/constants";
import type {
  DashboardFilters,
  DashboardHomeData,
  DashboardChartData,
  FilterOptions,
} from "@/types/erd/dashboard";
import type { ResolvedFilters } from "@/providers/IDashboardProvider";

export const DEFAULT_PORT_ID = "33333333-0000-0000-0000-000000000001";

export const DEFAULT_FILTERS: DashboardFilters = {
  regionId: "all",
  branchId: "all",
  portId:   "all",
  dateFrom: "",
  dateTo:   "",
};

function resolveFilters(filters: DashboardFilters): ResolvedFilters {
  return {
    portId:   filters.portId   !== "all" ? filters.portId   : null,
    branchId: filters.branchId !== "all" ? filters.branchId : null,
    regionId: filters.regionId !== "all" ? filters.regionId : null,
    dateFrom: filters.dateFrom || null,
    dateTo:   filters.dateTo   || null,
  };
}

export async function getDashboardHome(
  filters: DashboardFilters = DEFAULT_FILTERS
): Promise<DashboardHomeData> {
  const provider = getProvider();
  const f = resolveFilters(filters);

  const [kpiSandar, kpiBbm, kpiAir, serviceRequests, dockAvail] =
    await Promise.all([
      provider.getKpiSandar(f),
      provider.getKpiService("BBM", f),
      provider.getKpiService("AIR", f),
      provider.getLatestServiceRequests(f, 5),
      provider.getDockAvailability(f),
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
  const provider = getProvider();
  const f = resolveFilters(filters);

  const [revenueRaw, productionRaw] = await Promise.all([
    provider.getChartRevenue(f),
    provider.getChartProduction(f),
  ]);

  return {
    revenueByService:    (revenueRaw    ?? []).map((r) => ({ ...r, color: SERVICE_COLORS[r.serviceCode]    ?? "#999" })),
    productionByService: (productionRaw ?? []).map((r) => ({ ...r, color: SERVICE_COLORS[r.serviceCode] ?? "#999" })),
  };
}

export async function getFilterOptions(): Promise<FilterOptions> {
  const provider = getProvider();
  const result = await provider.getFilterOptions();
  return {
    regions:  result.regions  ?? [],
    branches: result.branches ?? [],
    ports:    result.ports    ?? [],
  };
}
