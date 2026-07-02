"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { DashboardHomeData, DashboardChartData, FilterOptions, DashboardFilters } from "@/types/erd/dashboard";
import { getDashboardHome, getChartData, DEFAULT_FILTERS } from "@/services/apiClient";
import { useDashboardFilters } from "@/hooks/useDashboardFilters";

import { WelcomeBanner }        from "@/components/dashboard/WelcomeBanner";
import { FilterBar }            from "@/components/dashboard/FilterBar";
import { KpiSandarCard }        from "@/components/dashboard/KpiSandarCard";
import { KpiServiceCard }       from "@/components/dashboard/KpiServiceCard";
import { RevenuePieChart }      from "@/components/dashboard/RevenuePieChart";
import { ProductionBarChart }   from "@/components/dashboard/ProductionBarChart";
import { ServiceRequestTable }  from "@/components/dashboard/ServiceRequestTable";
import { DockAvailabilityCard } from "@/components/dashboard/DockAvailabilityCard";

interface Props {
  initialData:    DashboardHomeData;
  initialCharts:  DashboardChartData;
  filterOptions:  FilterOptions;
}

export function DashboardClient({ initialData, initialCharts, filterOptions }: Props) {
  const { pendingFilters, appliedFilters, updatePending, applyFilters, resetFilters } =
    useDashboardFilters();

  const [homeData,   setHomeData]   = useState<DashboardHomeData>(initialData);
  const [chartData,  setChartData]  = useState<DashboardChartData>(initialCharts);
  const [isLoading,  setIsLoading]  = useState(false);

  // Skip the very first mount — initialData covers it via SSR
  const isFirstRender = useRef(true);

  const fetchAll = useCallback(async (filters: DashboardFilters) => {
    setIsLoading(true);
    try {
      const [home, charts] = await Promise.all([
        getDashboardHome(filters),
        getChartData(filters),
      ]);
      setHomeData(home);
      setChartData(charts);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchAll(appliedFilters);
  }, [appliedFilters, fetchAll]);

  const kpiBbm = homeData.kpiServices.find((k) => k?.serviceCode === "BBM") ?? null;
  const kpiAir = homeData.kpiServices.find((k) => k?.serviceCode === "AIR") ?? null;

  return (
    <div className="space-y-6">
      <WelcomeBanner />

      <FilterBar
        filterOptions={filterOptions}
        pendingFilters={pendingFilters}
        onUpdate={updatePending}
        onApply={applyFilters}
        onReset={resetFilters}
        isLoading={isLoading}
      />

      {/* KPI Row */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-3 gap-4 transition-opacity duration-300 ${
          isLoading ? "opacity-40 pointer-events-none" : "opacity-100"
        }`}
      >
        <KpiSandarCard data={homeData.kpiSandar} />
        {kpiBbm && <KpiServiceCard data={kpiBbm} />}
        {kpiAir && <KpiServiceCard data={kpiAir} />}
      </div>

      {/* Charts Row */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity duration-300 ${
          isLoading ? "opacity-40 pointer-events-none" : "opacity-100"
        }`}
      >
        <RevenuePieChart data={chartData.revenueByService} />
        <ProductionBarChart data={chartData.productionByService} />
      </div>

      {/* Bottom Row */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-3 gap-4 transition-opacity duration-300 ${
          isLoading ? "opacity-40 pointer-events-none" : "opacity-100"
        }`}
      >
        <div className="lg:col-span-2">
          <ServiceRequestTable
            rows={homeData.serviceRequests}
            ports={filterOptions.ports}
            onCreated={() => fetchAll(appliedFilters)}
          />
        </div>
        <DockAvailabilityCard data={homeData.dockAvailability} />
      </div>
    </div>
  );
}
