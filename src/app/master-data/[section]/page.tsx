import { notFound } from "next/navigation";
import { MasterDataClient } from "@/components/master-data/MasterDataClient";
import { getMasterDataConfiguration } from "@/services/masterDataService";

export const dynamic = "force-dynamic";

const SECTION_TO_TAB = {
  sandar: "sandar",
  bbm: "bbm",
  air: "air",
} as const;

type Section = keyof typeof SECTION_TO_TAB;

export default async function MasterDataSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isSection(section)) notFound();

  const data = await getMasterDataConfiguration();
  return <MasterDataClient initialData={data} activeTab={SECTION_TO_TAB[section]} />;
}

function isSection(value: string): value is Section {
  return value in SECTION_TO_TAB;
}
