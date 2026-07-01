"use client";

import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { showToast } from "@/components/ui/Toast";
import type { FilterOptions, DashboardFilters } from "@/types/erd/dashboard";

interface FilterBarProps {
  filterOptions:  FilterOptions;
  pendingFilters: DashboardFilters;
  onUpdate:       (partial: Partial<DashboardFilters>) => void;
  onApply:        () => void;
  onReset:        () => void;
  isLoading?:     boolean;
}

export function FilterBar({
  filterOptions,
  pendingFilters,
  onUpdate,
  onApply,
  onReset,
  isLoading = false,
}: FilterBarProps) {
  // Cascade: branches visible = all if no region selected, else only branches of that region
  const visibleBranches = useMemo(() => {
    if (pendingFilters.regionId === "all") return filterOptions.branches;
    return filterOptions.branches.filter(
      (b) => b.parentId === pendingFilters.regionId
    );
  }, [filterOptions.branches, pendingFilters.regionId]);

  // Cascade: ports visible = all if no branch, else only ports of that branch
  const visiblePorts = useMemo(() => {
    if (pendingFilters.branchId === "all") {
      // If a region is selected but no branch, show all ports of that region's branches
      if (pendingFilters.regionId !== "all") {
        const branchIds = new Set(visibleBranches.map((b) => b.id));
        return filterOptions.ports.filter((p) => p.parentId && branchIds.has(p.parentId));
      }
      return filterOptions.ports;
    }
    return filterOptions.ports.filter(
      (p) => p.parentId === pendingFilters.branchId
    );
  }, [filterOptions.ports, pendingFilters.branchId, pendingFilters.regionId, visibleBranches]);

  const handleRegionChange = (v: string) => {
    // Reset branch + port when region changes
    onUpdate({ regionId: v, branchId: "all", portId: "all" });
  };

  const handleBranchChange = (v: string) => {
    // Reset port when branch changes
    onUpdate({ branchId: v, portId: "all" });
  };

  const handleApply = () => {
    if (
      pendingFilters.dateFrom &&
      pendingFilters.dateTo &&
      pendingFilters.dateFrom > pendingFilters.dateTo
    ) {
      showToast("Tanggal mulai tidak boleh lebih dari tanggal akhir.");
      return;
    }
    onApply();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-4 mb-5">
      <div className="flex flex-wrap items-end gap-3">
        {/* Regional */}
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs text-gray-500 mb-1 font-medium">
            Regional
          </label>
          <Select
            value={pendingFilters.regionId}
            onChange={handleRegionChange}
            options={filterOptions.regions}
            placeholder="Semua Regional"
            disabled={isLoading}
          />
        </div>

        {/* Cabang — cascaded from Regional */}
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs text-gray-500 mb-1 font-medium">
            Cabang
          </label>
          <Select
            value={pendingFilters.branchId}
            onChange={handleBranchChange}
            options={visibleBranches}
            placeholder="Semua Cabang"
            disabled={isLoading}
          />
        </div>

        {/* Pelabuhan — cascaded from Cabang */}
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs text-gray-500 mb-1 font-medium">
            Pelabuhan
          </label>
          <Select
            value={pendingFilters.portId}
            onChange={(v) => onUpdate({ portId: v })}
            options={visiblePorts}
            placeholder="Semua Pelabuhan"
            disabled={isLoading}
          />
        </div>

        {/* Date From */}
        <div className="flex-1 min-w-[130px]">
          <label className="block text-xs text-gray-500 mb-1 font-medium">
            Tanggal Mulai
          </label>
          <input
            type="date"
            value={pendingFilters.dateFrom}
            onChange={(e) => onUpdate({ dateFrom: e.target.value })}
            disabled={isLoading}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50"
          />
        </div>

        {/* Date To */}
        <div className="flex-1 min-w-[130px]">
          <label className="block text-xs text-gray-500 mb-1 font-medium">
            Tanggal Akhir
          </label>
          <input
            type="date"
            value={pendingFilters.dateTo}
            onChange={(e) => onUpdate({ dateTo: e.target.value })}
            disabled={isLoading}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-2 shrink-0">
          <button
            onClick={onReset}
            disabled={isLoading}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Reset
          </button>
          <button
            onClick={handleApply}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm text-white rounded-lg transition-colors disabled:opacity-60"
            style={{ backgroundColor: "#1A3D7C" }}
            onMouseEnter={(e) => {
              if (!isLoading)
                (e.currentTarget as HTMLElement).style.backgroundColor = "#2a5298";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = "#1A3D7C";
            }}
          >
            {isLoading && <Loader2 size={14} className="animate-spin" />}
            {isLoading ? "Memuat..." : "Terapkan Filter"}
          </button>
        </div>
      </div>
    </div>
  );
}
