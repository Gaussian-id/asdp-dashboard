"use client";

import { useState } from "react";
import type { DashboardFilters } from "@/types/erd/dashboard";

const DEFAULT_FILTERS: DashboardFilters = {
  regionId: "all",
  branchId: "all",
  portId: "all",
  dateFrom: "",
  dateTo: "",
};

export function useDashboardFilters() {
  const [pendingFilters, setPendingFilters] =
    useState<DashboardFilters>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<DashboardFilters>(DEFAULT_FILTERS);

  const updatePending = (partial: Partial<DashboardFilters>) => {
    setPendingFilters((prev) => {
      const next = { ...prev, ...partial };
      // Cascade resets: changing region resets branch/port
      if (partial.regionId !== undefined && partial.regionId !== prev.regionId) {
        next.branchId = "all";
        next.portId = "all";
      }
      // Changing branch resets port
      if (partial.branchId !== undefined && partial.branchId !== prev.branchId) {
        next.portId = "all";
      }
      return next;
    });
  };

  const applyFilters = () => {
    setAppliedFilters(pendingFilters);
  };

  const resetFilters = () => {
    setPendingFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
  };

  return {
    pendingFilters,
    appliedFilters,
    updatePending,
    applyFilters,
    resetFilters,
  };
}
