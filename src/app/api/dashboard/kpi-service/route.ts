import { NextRequest } from "next/server";
import { getProvider } from "@/providers/ProviderFactory";
import { withProviderLog, summariseKpiService } from "@/lib/withProviderLog";
import { parseFilters, errorResponse } from "../_shared";

const VALID_CODES = new Set(["BBM", "AIR", "SANDAR"]);

export async function GET(req: NextRequest) {
  const provider     = getProvider();
  const filters      = parseFilters(req.nextUrl.searchParams);
  const serviceCode  = req.nextUrl.searchParams.get("serviceCode") ?? "";

  if (!VALID_CODES.has(serviceCode)) {
    return errorResponse(`Invalid serviceCode: ${serviceCode}`, 400);
  }

  try {
    const data = await withProviderLog(
      process.env.DB_PROVIDER ?? "supabase",
      `kpi-service[${serviceCode}]`,
      () => provider.getKpiService(serviceCode, filters),
      summariseKpiService
    );
    return Response.json(data);
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
}
