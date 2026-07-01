import { callProc } from "@/lib/oracleClient";
import type { IDashboardProvider, ResolvedFilters } from "./IDashboardProvider";
import type {
  RpcKpiSandar,
  RpcKpiService,
  RpcRevenueSlice,
  RpcProductionBar,
  RpcServiceRequest,
  RpcDockAvailability,
  RpcFilterOptions,
  FilterOption,
} from "@/types/erd/dashboard";

// Oracle callProc returns rows as plain objects with quoted-identifier keys
// (because we use AS "camelCase" aliases in the procedures).

export class OracleProvider implements IDashboardProvider {
  async getKpiSandar(f: ResolvedFilters): Promise<RpcKpiSandar> {
    const rows = await callProc<Record<string, unknown>>("GET_KPI_SANDAR", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom ? new Date(f.dateFrom) : null,
      p_date_to:   f.dateTo   ? new Date(f.dateTo)   : null,
    });

    const first = rows[0] ?? {};
    const dermaga = rows.map((r) => ({
      dockType: r["dockType"] as string,
      label:    r["label"]    as string,
      occupied: Number(r["occupied"] ?? 0),
      total:    Number(r["total"]    ?? 0),
    }));

    return {
      totalProduksi:   Number(first["totalProduksi"]   ?? 0),
      totalPendapatan: Number(first["totalPendapatan"] ?? 0),
      pendapatanTrend: Number(first["pendapatanTrend"] ?? 0),
      kapalBeroperasi: Number(first["kapalBeroperasi"] ?? 0),
      dermaga,
    };
  }

  async getKpiService(code: string, f: ResolvedFilters): Promise<RpcKpiService> {
    const rows = await callProc<Record<string, unknown>>("GET_KPI_SERVICE", {
      p_service_code: code,
      p_port_id:      f.portId,
      p_branch_id:    f.branchId,
      p_region_id:    f.regionId,
      p_date_from:    f.dateFrom ? new Date(f.dateFrom) : null,
      p_date_to:      f.dateTo   ? new Date(f.dateTo)   : null,
    });
    const r = rows[0] ?? {};
    return {
      serviceCode:     r["serviceCode"]     as string,
      serviceName:     r["serviceName"]     as string,
      unit:            r["unit"]            as string,
      totalProduksi:   Number(r["totalProduksi"]   ?? 0),
      totalPendapatan: Number(r["totalPendapatan"] ?? 0),
      pendapatanTrend: Number(r["pendapatanTrend"] ?? 0),
      kapal:           Number(r["kapal"]           ?? 0),
    };
  }

  async getChartRevenue(f: ResolvedFilters): Promise<RpcRevenueSlice[]> {
    const rows = await callProc<Record<string, unknown>>("GET_CHART_REVENUE", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom ? new Date(f.dateFrom) : null,
      p_date_to:   f.dateTo   ? new Date(f.dateTo)   : null,
    });
    return rows.map((r) => ({
      serviceCode: r["serviceCode"] as string,
      serviceName: r["serviceName"] as string,
      total:       Number(r["total"]      ?? 0),
      percentage:  Number(r["percentage"] ?? 0),
    }));
  }

  async getChartProduction(f: ResolvedFilters): Promise<RpcProductionBar[]> {
    const rows = await callProc<Record<string, unknown>>("GET_CHART_PRODUCTION", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom ? new Date(f.dateFrom) : null,
      p_date_to:   f.dateTo   ? new Date(f.dateTo)   : null,
    });
    return rows.map((r) => ({
      serviceCode: r["serviceCode"] as string,
      serviceName: r["serviceName"] as string,
      value:       Number(r["value"] ?? 0),
      unit:        r["unit"] as string,
    }));
  }

  async getLatestServiceRequests(f: ResolvedFilters, limit: number): Promise<RpcServiceRequest[]> {
    const rows = await callProc<Record<string, unknown>>("GET_LATEST_SERVICE_REQUESTS", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
      p_date_from: f.dateFrom ? new Date(f.dateFrom) : null,
      p_date_to:   f.dateTo   ? new Date(f.dateTo)   : null,
      p_limit:     limit,
    });
    return rows.map((r) => ({
      serviceOrderId: r["serviceOrderId"] as string,
      serviceOrderNo: r["serviceOrderNo"] as string,
      shipName:       r["shipName"]       as string,
      status:         r["status"]         as string,
      createdDate:    r["createdDate"]    as string,
    }));
  }

  async getDockAvailability(f: ResolvedFilters): Promise<RpcDockAvailability> {
    const rows = await callProc<Record<string, unknown>>("GET_DOCK_AVAILABILITY", {
      p_port_id:   f.portId,
      p_branch_id: f.branchId,
      p_region_id: f.regionId,
    });
    const portName  = (rows[0]?.["portName"] as string) ?? "Pelabuhan";
    const terminals = rows.map((r) => ({
      dockType: r["dockType"] as string,
      label:    r["label"]    as string,
      occupied: Number(r["occupied"] ?? 0),
      total:    Number(r["total"]    ?? 0),
    }));
    return { portName, terminals };
  }

  async getFilterOptions(): Promise<RpcFilterOptions> {
    const rows = await callProc<Record<string, unknown>>("GET_FILTER_OPTIONS", {});

    const regions:  FilterOption[] = [];
    const branches: FilterOption[] = [];
    const ports:    FilterOption[] = [];

    for (const r of rows) {
      const item: FilterOption = {
        id:       r["id"]       as string,
        label:    r["label"]    as string,
        parentId: r["parentId"] as string | undefined,
      };
      const type = r["type"] as string;
      if (type === "region")       regions.push(item);
      else if (type === "branch")  branches.push(item);
      else if (type === "port")    ports.push(item);
    }

    return { regions, branches, ports };
  }
}
