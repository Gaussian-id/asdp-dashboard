export interface LocationOption {
  id: string;
  label: string;
  parentId: string | null;
  code: string | null;
  type: string | null;
}

export interface OperatorRecord {
  operatorId: string;
  customerCode: string;
  companyName: string;
  npwp: string | null;
  incentiveStatus: string | null;
  ppnRate: number | null;
  pphRate: number | null;
  sktdNumber: string | null;
  active: boolean;
}

export type TariffType = "SANDAR" | "BBM" | "AIR";

export interface TariffRecord {
  tariffId: string;
  tariffType: TariffType;
  branchId: string;
  branchName: string;
  portId: string;
  portName: string;
  dockId: string | null;
  dockName: string | null;
  dockType: string | null;
  serviceCode: string | null;
  productType: string | null;
  componentName: string | null;
  waterType: string | null;
  tariffPerCall: number | null;
  kepilTariffPerCall: number | null;
  tariffPerTon: number | null;
  effectiveDate: string | null;
  active: boolean;
}

export interface MasterDataConfiguration {
  branches: LocationOption[];
  ports: LocationOption[];
  docks: LocationOption[];
  operators: OperatorRecord[];
  tariffs: TariffRecord[];
}

export interface CreateOperatorInput {
  customerCode: string;
  companyName: string;
  npwp?: string;
  incentiveStatus?: string;
  ppnRate?: number;
  pphRate?: number;
  sktdNumber?: string;
  active?: boolean;
}

export interface CreateTariffInput {
  tariffType: TariffType;
  branchId: string;
  portId: string;
  dockId?: string;
  productType?: string;
  componentName?: string;
  waterType?: string;
  tariffPerCall?: number;
  kepilTariffPerCall?: number;
  tariffPerTon?: number;
  effectiveDate: string;
  active?: boolean;
}
