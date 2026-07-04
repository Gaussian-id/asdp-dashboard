import { springBootRequest } from "@/lib/springBootClient";
import type { MasterDataConfiguration } from "@/types/masterData";

export async function getMasterDataConfiguration(): Promise<MasterDataConfiguration> {
  return springBootRequest<MasterDataConfiguration>("/v1/master-data/configuration");
}
