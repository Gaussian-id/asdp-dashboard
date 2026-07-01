"use client";

import { ORDER_STATUS_BADGE } from "@/lib/constants";

interface BadgeProps {
  status: string;
  className?: string;
}

export function Badge({ status, className = "" }: BadgeProps) {
  const config = ORDER_STATUS_BADGE[status] ?? {
    label: status,
    color: "#374151",
    bg: "#f3f4f6",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}
      style={{ color: config.color, backgroundColor: config.bg }}
    >
      {config.label}
    </span>
  );
}
