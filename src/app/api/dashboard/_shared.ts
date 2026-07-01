import type { ResolvedFilters } from "@/providers/IDashboardProvider";

/** Parse URL search params into ResolvedFilters (null = no filter). */
export function parseFilters(params: URLSearchParams): ResolvedFilters {
  const str = (key: string) => params.get(key) || null;
  return {
    portId:   str("portId"),
    branchId: str("branchId"),
    regionId: str("regionId"),
    dateFrom: str("dateFrom"),
    dateTo:   str("dateTo"),
  };
}

/** Standard JSON error response. */
export function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
