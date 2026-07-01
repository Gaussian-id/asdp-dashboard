export interface DashboardFilters {
  regionId: string;
  branchId: string;
  portId: string;
  dateFrom: string;
  dateTo: string;
}

export interface KpiSandarData {
  totalProduksi: number;
  totalPendapatan: number;
  pendapatanTrend: number;
  kapalBeroperasi: number;
  dermaga: {
    dockType: string;
    label: string;
    occupied: number;
    total: number;
  }[];
}

export interface KpiServiceData {
  serviceCode: string;
  serviceName: string;
  unit: string;
  totalProduksi: number;
  totalPendapatan: number;
  pendapatanTrend: number;
  kapal: number;
}

export interface ServiceRequestRow {
  serviceOrderId: string;
  serviceOrderNo: string;
  shipName: string;
  status: string;
  createdDate: string;
}

export interface DockAvailabilityData {
  portName: string;
  terminals: {
    label: string;
    dockType: string;
    occupied: number;
    total: number;
  }[];
}

export interface DashboardHomeData {
  kpiSandar: KpiSandarData;
  kpiServices: KpiServiceData[];
  serviceRequests: ServiceRequestRow[];
  dockAvailability: DockAvailabilityData;
}

export interface RevenueSlice {
  serviceCode: string;
  serviceName: string;
  total: number;
  percentage: number;
  color: string;
}

export interface ProductionBar {
  serviceCode: string;
  serviceName: string;
  value: number;
  unit: string;
  color: string;
}

export interface DashboardChartData {
  revenueByService: RevenueSlice[];
  productionByService: ProductionBar[];
}

export interface FilterOption {
  id: string;
  label: string;
  /** parent entity id — regionId for branches, branchId for ports */
  parentId?: string;
}

export interface FilterOptions {
  regions: FilterOption[];
  branches: FilterOption[];
  ports: FilterOption[];
}

// ─── RPC raw return shapes (as Postgres JSONB → JS) ──────────────────────────

export interface RpcKpiSandar {
  totalProduksi: number;
  totalPendapatan: number;
  pendapatanTrend: number;
  kapalBeroperasi: number;
  dermaga: { dockType: string; label: string; occupied: number; total: number }[];
}

export interface RpcKpiService {
  serviceCode: string;
  serviceName: string;
  unit: string;
  totalProduksi: number;
  totalPendapatan: number;
  pendapatanTrend: number;
  kapal: number;
}

export interface RpcRevenueSlice {
  serviceCode: string;
  serviceName: string;
  total: number;
  percentage: number;
}

export interface RpcProductionBar {
  serviceCode: string;
  serviceName: string;
  value: number;
  unit: string;
}

export interface RpcServiceRequest {
  serviceOrderId: string;
  serviceOrderNo: string;
  shipName: string;
  status: string;
  createdDate: string;
}

export interface RpcDockAvailability {
  portName: string;
  terminals: { dockType: string; label: string; occupied: number; total: number }[];
}

export interface RpcFilterOptions {
  regions: FilterOption[];
  branches: FilterOption[];
  ports: FilterOption[];
}
