import { NextRequest } from "next/server";
import { getProvider } from "@/providers/ProviderFactory";
import { withProviderLog, summariseDock } from "@/lib/withProviderLog";
import { parseFilters, errorResponse } from "../_shared";

export async function GET(req: NextRequest) {
  const provider = getProvider();
  const filters  = parseFilters(req.nextUrl.searchParams);
  try {
    const data = await withProviderLog(
      process.env.DB_PROVIDER ?? "supabase",
      "dock-availability",
      () => provider.getDockAvailability(filters),
      summariseDock
    );
    return Response.json(data);
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
}
