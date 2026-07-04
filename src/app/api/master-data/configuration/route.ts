import { springBootRequest } from "@/lib/springBootClient";
import type { MasterDataConfiguration } from "@/types/masterData";

export async function GET() {
  try {
    const data = await springBootRequest<MasterDataConfiguration>("/v1/master-data/configuration");
    return Response.json(data);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load master data" },
      { status: 500 }
    );
  }
}
