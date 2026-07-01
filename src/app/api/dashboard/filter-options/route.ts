import { getProvider } from "@/providers/ProviderFactory";
import { withProviderLog, summariseFilterOptions } from "@/lib/withProviderLog";
import { errorResponse } from "../_shared";

export async function GET() {
  const provider = getProvider();
  try {
    const data = await withProviderLog(
      process.env.DB_PROVIDER ?? "supabase",
      "filter-options",
      () => provider.getFilterOptions(),
      summariseFilterOptions
    );
    return Response.json(data);
  } catch (err) {
    return errorResponse((err as Error).message, 500);
  }
}
