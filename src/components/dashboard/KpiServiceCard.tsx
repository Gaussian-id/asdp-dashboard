import { TrendingUp, Ship, Droplets, Fuel } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatCompact } from "@/lib/format";
import type { KpiServiceData } from "@/types/erd/dashboard";

interface KpiServiceCardProps {
  data: KpiServiceData;
}

const SERVICE_ICON: Record<string, React.ReactNode> = {
  BBM: <Fuel size={16} style={{ color: "#4A90E2" }} />,
  AIR: <Droplets size={16} style={{ color: "#4CAF50" }} />,
};

const SERVICE_BG: Record<string, string> = {
  BBM: "#EBF3FE",
  AIR: "#EAF6EB",
};

const SERVICE_COLOR: Record<string, string> = {
  BBM: "#4A90E2",
  AIR: "#4CAF50",
};

export function KpiServiceCard({ data }: KpiServiceCardProps) {
  const bgColor = SERVICE_BG[data.serviceCode] ?? "#F3F4F6";
  const accentColor = SERVICE_COLOR[data.serviceCode] ?? "#6B7280";

  return (
    <Card className="p-5">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: bgColor }}
        >
          {SERVICE_ICON[data.serviceCode] ?? (
            <span className="text-xs font-bold" style={{ color: accentColor }}>
              {data.serviceCode[0]}
            </span>
          )}
        </div>
        <span className="text-sm font-semibold text-gray-700">
          {data.serviceName}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Produksi */}
        <div>
          <p className="text-xs text-gray-400 mb-1">Produksi</p>
          <p className="text-xl font-bold text-gray-800">
            {data.totalProduksi.toLocaleString("id-ID")}
          </p>
          <p className="text-xs text-gray-400">{data.unit}</p>
        </div>

        {/* Pendapatan */}
        <div>
          <p className="text-xs text-gray-400 mb-1">Pendapatan</p>
          <p className="text-xl font-bold text-gray-800">
            {formatCompact(data.totalPendapatan)}
          </p>
          <div className="flex items-center gap-1 mt-0.5">
            <TrendingUp size={10} className="text-green-500" />
            <span className="text-xs text-green-500">
              +{data.pendapatanTrend}%
            </span>
          </div>
        </div>

        {/* Kapal */}
        <div>
          <p className="text-xs text-gray-400 mb-1">Kapal</p>
          <div className="flex items-center gap-1">
            <Ship size={14} style={{ color: accentColor }} />
            <p className="text-xl font-bold text-gray-800">{data.kapal}</p>
          </div>
          <p className="text-xs text-gray-400">unit</p>
        </div>
      </div>
    </Card>
  );
}
