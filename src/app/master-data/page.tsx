import { MasterDataClient } from "@/components/master-data/MasterDataClient";
import { getMasterDataConfiguration } from "@/services/masterDataService";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  const data = await getMasterDataConfiguration();
  return <MasterDataClient initialData={data} />;
}
