"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/ui/Card";
import { formatCompact } from "@/lib/format";
import type { RevenueSlice } from "@/types/erd/dashboard";

interface RevenuePieChartProps {
  data: RevenueSlice[];
  isLoading?: boolean;
}

export function RevenuePieChart({ data, isLoading }: RevenuePieChartProps) {
  const totalRevenue = data.reduce((s, d) => s + d.total, 0);

  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">
        Pendapatan per Layanan
      </h3>

      {isLoading ? (
        <div className="h-52 flex items-center justify-center text-gray-400 text-sm">
          Memuat...
        </div>
      ) : data.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-gray-400 text-sm">
          Tidak ada data pada rentang yang dipilih
        </div>
      ) : (
        <>
          <div className="relative">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  dataKey="total"
                  nameKey="serviceName"
                  strokeWidth={2}
                >
                  {data.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatCompact(value),
                    name,
                  ]}
                />
                <Legend
                  formatter={(value) => (
                    <span className="text-xs text-gray-600">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="text-xs text-gray-400">Total</p>
              <p className="text-sm font-bold text-gray-800">
                {formatCompact(totalRevenue)}
              </p>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
