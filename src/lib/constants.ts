export const COLORS = {
  primary: "#1A3D7C",
  primaryLight: "#4A90E2",
  success: "#4CAF50",
  info: "#2196F3",
  warning: "#FFC107",
  surface: "#FFFFFF",
  background: "#F5F6FA",
  sandar: "#1A3D7C",
  bbm: "#4A90E2",
  air: "#4CAF50",
} as const;

export const SERVICE_LABELS: Record<string, string> = {
  SANDAR: "Jasa Sandar",
  BBM: "BBM",
  AIR: "Air Tawar",
};

export const SERVICE_COLORS: Record<string, string> = {
  SANDAR: COLORS.sandar,
  BBM: COLORS.bbm,
  AIR: COLORS.air,
};

export const ORDER_STATUS_BADGE: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  BERTHED: { label: "Berthed", color: "#166534", bg: "#dcfce7" },
  ARRIVING: { label: "Arriving", color: "#1e40af", bg: "#dbeafe" },
  DELAYED: { label: "Delayed", color: "#9a3412", bg: "#ffedd5" },
};

export const SIDEBAR_MODULES = [
  {
    label: "Dashboard",
    icon: "LayoutDashboard",
    href: "/",
    active: true,
  },
  {
    label: "Service Request",
    icon: "ClipboardList",
    href: "/service-request",
    active: false,
  },
  {
    label: "Kapal",
    icon: "Ship",
    href: "/kapal",
    active: false,
  },
  {
    label: "Dermaga",
    icon: "Anchor",
    href: "/dermaga",
    active: false,
  },
  {
    label: "Invoice",
    icon: "FileText",
    href: "/invoice",
    active: false,
  },
  {
    label: "Laporan",
    icon: "BarChart2",
    href: "/laporan",
    active: false,
  },
  {
    label: "Master Data",
    icon: "Database",
    href: "/master-data",
    active: false,
  },
];

export const MERAK_PORT_ID = "33333333-0000-0000-0000-000000000001";
