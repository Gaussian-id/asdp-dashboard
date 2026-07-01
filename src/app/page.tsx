import { getDashboardHome, getChartData, getFilterOptions, DEFAULT_FILTERS } from "@/services/dashboardService";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const [initialData, initialCharts, filterOptions] = await Promise.all([
    getDashboardHome(DEFAULT_FILTERS),
    getChartData(DEFAULT_FILTERS),
    getFilterOptions(),
  ]);

  return (
    <DashboardClient
      initialData={initialData}
      initialCharts={initialCharts}
      filterOptions={filterOptions}
    />
  );
}
