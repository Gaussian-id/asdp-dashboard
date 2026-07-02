import { springBootRequest, springBootRequestWithReplay } from "@/lib/springBootClient";
import type {
  IDashboardProvider,
  ResolvedFilters,
  CreateServiceRequestInput,
  CreateServiceRequestResult,
} from "./IDashboardProvider";
import type {
  RpcKpiSandar,
  RpcKpiService,
  RpcRevenueSlice,
  RpcProductionBar,
  RpcServiceRequest,
  RpcDockAvailability,
  RpcFilterOptions,
} from "@/types/erd/dashboard";

function filterSearchParams(f: ResolvedFilters) {
  return {
    portId: f.portId,
    branchId: f.branchId,
    regionId: f.regionId,
    dateFrom: f.dateFrom,
    dateTo: f.dateTo,
  };
}

/**
 * Talks to the Spring Boot service (01-backend-springboot) instead of Oracle
 * directly. Implements the same IDashboardProvider contract the removed
 * OracleProvider used to, so every caller (API routes, Server Actions) is
 * unaffected by the swap - this is exactly the seam IDashboardProvider was
 * designed for.
 */
export class SpringBootProvider implements IDashboardProvider {
  async getKpiSandar(f: ResolvedFilters): Promise<RpcKpiSandar> {
    return springBootRequest<RpcKpiSandar>("/v1/dashboard/kpi-sandar", {
      searchParams: filterSearchParams(f),
    });
  }

  async getKpiService(code: string, f: ResolvedFilters): Promise<RpcKpiService> {
    return springBootRequest<RpcKpiService>("/v1/dashboard/kpi-service", {
      searchParams: { serviceCode: code, ...filterSearchParams(f) },
    });
  }

  async getChartRevenue(f: ResolvedFilters): Promise<RpcRevenueSlice[]> {
    return springBootRequest<RpcRevenueSlice[]>("/v1/dashboard/chart-revenue", {
      searchParams: filterSearchParams(f),
    });
  }

  async getChartProduction(f: ResolvedFilters): Promise<RpcProductionBar[]> {
    return springBootRequest<RpcProductionBar[]>("/v1/dashboard/chart-production", {
      searchParams: filterSearchParams(f),
    });
  }

  async getLatestServiceRequests(f: ResolvedFilters, limit: number): Promise<RpcServiceRequest[]> {
    return springBootRequest<RpcServiceRequest[]>("/v1/dashboard/service-requests", {
      searchParams: { ...filterSearchParams(f), limit },
    });
  }

  async getDockAvailability(f: ResolvedFilters): Promise<RpcDockAvailability> {
    return springBootRequest<RpcDockAvailability>("/v1/dashboard/dock-availability", {
      searchParams: { portId: f.portId, branchId: f.branchId, regionId: f.regionId },
    });
  }

  async getFilterOptions(): Promise<RpcFilterOptions> {
    return springBootRequest<RpcFilterOptions>("/v1/dashboard/filter-options");
  }

  async createServiceRequest(
    input: CreateServiceRequestInput,
    idempotencyKey: string
  ): Promise<CreateServiceRequestResult> {
    const { data, replayed } = await springBootRequestWithReplay<Omit<CreateServiceRequestResult, "replayed">>(
      "/v1/dashboard/service-requests",
      { method: "POST", body: input, idempotencyKey }
    );
    return { ...data, replayed };
  }
}
