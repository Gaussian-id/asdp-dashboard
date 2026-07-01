import { NextRequest } from "next/server";
import { getProvider } from "@/providers/ProviderFactory";
import { withProviderLog, summariseRows } from "@/lib/withProviderLog";
import { parseFilters, errorResponse } from "../_shared";

export async function GET(req: NextRequest) {
  const provider = getProvider();
  const filters  = parseFilters(req.nextUrl.searchParams);
  const limit    = parseInt(req.nextUrl.searchParams.get("limit") ?? "5", 10);
  try {
    const data = await withProviderLog(
      process.env.DB_PROVIDER ?? "supabase",
      "service-requests",
      () => provider.getLatestServiceRequests(filters, limit),
      summariseRows
    );
    return Response.json(data);
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
}
