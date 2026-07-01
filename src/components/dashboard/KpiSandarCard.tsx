import { TrendingUp, Ship, Anchor } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatCompact } from "@/lib/format";
import type { KpiSandarData } from "@/types/erd/dashboard";

interface KpiSandarCardProps {
  data: KpiSandarData;
}

export function KpiSandarCard({ data }: KpiSandarCardProps) {
  return (
    <Card className="p-5">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: "#EBF0F9" }}
        >
          <Anchor size={16} style={{ color: "#1A3D7C" }} />
        </div>
        <span className="text-sm font-semibold text-gray-700">
          Jasa Sandar
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
        {/* Produksi */}
        <div>
          <p className="text-xs text-gray-400 mb-1">Produksi</p>
          <p className="text-2xl font-bold text-gray-800">
            {data.totalProduksi.toLocaleString("id-ID")}
          </p>
          <p className="text-xs text-gray-400">Call</p>
        </div>

        {/* Pendapatan */}
        <div>
          <p className="text-xs text-gray-400 mb-1">Pendapatan</p>
          <p className="text-2xl font-bold text-gray-800">
            {formatCompact(data.totalPendapatan)}
          </p>
          <div className="flex items-center gap-1 mt-0.5">
            <TrendingUp size={12} className="text-green-500" />
            <span className="text-xs text-green-500">
              +{data.pendapatanTrend}%
            </span>
          </div>
        </div>

        {/* Kapal Beroperasi */}
        <div>
          <p className="text-xs text-gray-400 mb-1">Kapal Beroperasi</p>
          <div className="flex items-center gap-2">
            <Ship size={16} className="text-primary" />
            <p className="text-xl font-bold text-gray-800">
              {data.kapalBeroperasi}
            </p>
          </div>
          <p className="text-xs text-gray-400">unit aktif</p>
        </div>

        {/* Dermaga */}
        <div>
          <p className="text-xs text-gray-400 mb-2">Penggunaan Dermaga</p>
          <div className="space-y-2">
            {data.dermaga.map((d) => (
              <div key={d.dockType}>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>{d.label.replace("Terminal ", "")}</span>
                  <span>
                    {d.occupied}/{d.total}
                  </span>
                </div>
                <ProgressBar
                  value={d.occupied}
                  max={d.total}
                  barColor="#1A3D7C"
                  trackColor="#E5E7EB"
                  height={5}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
