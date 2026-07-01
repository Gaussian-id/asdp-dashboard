"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card } from "@/components/ui/Card";
import type { ProductionBar } from "@/types/erd/dashboard";

interface ProductionBarChartProps {
  data: ProductionBar[];
  isLoading?: boolean;
}

export function ProductionBarChart({ data, isLoading }: ProductionBarChartProps) {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">
        Produksi per Layanan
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
        <ResponsiveContainer width="100%" height={200}>
          <BarChart
            data={data}
            margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="serviceCode"
              tick={{ fontSize: 11, fill: "#6B7280" }}
            />
            <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} />
            <Tooltip
              formatter={(value: number, _name, props) => [
                `${value.toLocaleString("id-ID")} ${props.payload.unit}`,
                props.payload.serviceName,
              ]}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
