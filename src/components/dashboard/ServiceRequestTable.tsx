"use client";

import { Ship, MoreVertical } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { showToast } from "@/components/ui/Toast";
import { formatDateTime } from "@/lib/format";
import type { ServiceRequestRow } from "@/types/erd/dashboard";

interface ServiceRequestTableProps {
  rows: ServiceRequestRow[];
}

export function ServiceRequestTable({ rows }: ServiceRequestTableProps) {
  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700">Service Request</h3>
        <button
          onClick={() => showToast("View All — Coming soon")}
          className="text-xs font-medium text-primary hover:underline"
          style={{ color: "#1A3D7C" }}
        >
          Lihat Semua
        </button>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-gray-400">
          Belum ada service request
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">
                  Nama Kapal
                </th>
                <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">
                  Request ID
                </th>
                <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">
                  Status
                </th>
                <th className="text-left px-5 py-3 text-xs text-gray-400 font-medium">
                  Request Time
                </th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((row) => (
                <tr
                  key={row.serviceOrderId}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Ship size={14} className="text-gray-400 flex-shrink-0" />
                      <span className="text-gray-700 font-medium">
                        {row.shipName}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-500 font-mono text-xs">
                    {row.serviceOrderNo}
                  </td>
                  <td className="px-5 py-3">
                    <Badge status={row.status} />
                  </td>
                  <td className="px-5 py-3 text-gray-500 text-xs">
                    {row.createdDate ? formatDateTime(row.createdDate) : "—"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      className="text-gray-300 cursor-not-allowed"
                      disabled
                      title="Coming soon"
                    >
                      <MoreVertical size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
