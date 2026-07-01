"use client";

import { MapPin } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { showToast } from "@/components/ui/Toast";
import type { DockAvailabilityData } from "@/types/erd/dashboard";

interface DockAvailabilityCardProps {
  data: DockAvailabilityData;
}

export function DockAvailabilityCard({ data }: DockAvailabilityCardProps) {
  return (
    <div
      className="rounded-xl p-5 text-white"
      style={{ backgroundColor: "#1A3D7C" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Ketersediaan Dermaga
          </h3>
          <p className="text-xs text-blue-200 mt-0.5">{data.portName}</p>
        </div>
        <MapPin size={18} className="text-blue-300" />
      </div>

      {/* Terminals */}
      <div className="space-y-4 mb-5">
        {data.terminals.map((t) => {
          const free = t.total - t.occupied;
          return (
            <div key={t.dockType}>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-blue-100">{t.label}</span>
                <span className="text-white font-medium">
                  {t.occupied}/{t.total} Terisi
                </span>
              </div>
              <ProgressBar
                value={t.occupied}
                max={t.total}
                barColor="#4A90E2"
                trackColor="rgba(255,255,255,0.2)"
                height={6}
              />
              <p className="text-xs text-blue-300 mt-1">
                {free} slot tersedia
              </p>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <button
        onClick={() => showToast("View Port Map — Coming soon")}
        className="w-full py-2 text-sm font-medium rounded-lg border border-white/30 hover:bg-white/10 transition-colors text-white"
      >
        Lihat Peta Pelabuhan
      </button>
    </div>
  );
}
