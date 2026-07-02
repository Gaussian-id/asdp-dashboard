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

export interface CreateServiceRequestItemInput {
  serviceTypeId: string;
  quantityOrdered: number;
  unitOfMeasure?: string | null;
}

export interface CreateServiceRequestInput {
  portId: string;
  shipId?: string | null;
  items: CreateServiceRequestItemInput[];
}

export interface CreateServiceRequestResult {
  serviceOrderId: string;
  serviceOrderNo: string;
  orderStatus: string;
  createdDate: string;
  /** True when the backend short-circuited on a reused idempotency key instead of inserting a new row. */
  replayed: boolean;
}

export interface IDashboardProvider {
  getKpiSandar(f: ResolvedFilters): Promise<RpcKpiSandar>;
  getKpiService(code: string, f: ResolvedFilters): Promise<RpcKpiService>;
  getChartRevenue(f: ResolvedFilters): Promise<RpcRevenueSlice[]>;
  getChartProduction(f: ResolvedFilters): Promise<RpcProductionBar[]>;
  getLatestServiceRequests(f: ResolvedFilters, limit: number): Promise<RpcServiceRequest[]>;
  getDockAvailability(f: ResolvedFilters): Promise<RpcDockAvailability>;
  getFilterOptions(): Promise<RpcFilterOptions>;
  /**
   * Only implemented by SpringBootProvider - the write path exists solely to
   * demonstrate idempotency end-to-end, so it's optional on the interface
   * rather than forcing SupabaseProvider to stub it out.
   */
  createServiceRequest?(
    input: CreateServiceRequestInput,
    idempotencyKey: string
  ): Promise<CreateServiceRequestResult>;
}
