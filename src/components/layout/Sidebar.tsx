"use client";

import {
  LayoutDashboard,
  ClipboardList,
  Ship,
  Anchor,
  FileText,
  BarChart2,
  Database,
  ChevronRight,
} from "lucide-react";
import { showToast } from "@/components/ui/Toast";

const ICON_MAP: Record<string, React.ReactNode> = {
  LayoutDashboard: <LayoutDashboard size={18} />,
  ClipboardList: <ClipboardList size={18} />,
  Ship: <Ship size={18} />,
  Anchor: <Anchor size={18} />,
  FileText: <FileText size={18} />,
  BarChart2: <BarChart2 size={18} />,
  Database: <Database size={18} />,
};

const MENU_ITEMS = [
  { label: "Dashboard", icon: "LayoutDashboard", active: true },
  { label: "Service Request", icon: "ClipboardList", active: false },
  { label: "Kapal", icon: "Ship", active: false },
  { label: "Dermaga", icon: "Anchor", active: false },
  { label: "Invoice", icon: "FileText", active: false },
  { label: "Laporan", icon: "BarChart2", active: false },
  { label: "Master Data", icon: "Database", active: false },
];

export function Sidebar() {
  const handleNav = (label: string, active: boolean) => {
    if (!active) {
      showToast(`${label} — Coming soon`);
    }
  };

  return (
    <aside
      className="w-60 shrink-0 flex flex-col border-r border-gray-200 bg-white"
      style={{ minHeight: "100vh" }}
    >
      {/* Brand */}
      <div
        className="h-14 flex items-center px-5 gap-3 border-b border-gray-200"
        style={{ backgroundColor: "#1A3D7C" }}
      >
        <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center">
          <Anchor size={14} className="text-white" />
        </div>
        <span className="text-white font-semibold text-sm tracking-wide">
          APS
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-0.5" suppressHydrationWarning>
        {MENU_ITEMS.map((item) => (
          <button
            key={item.label}
            onClick={() => handleNav(item.label, item.active)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors group ${
              item.active
                ? "text-white font-medium"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
            style={
              item.active ? { backgroundColor: "#1A3D7C" } : {}
            }
          >
            <span
              className={item.active ? "text-white" : "text-gray-400 group-hover:text-gray-600"}
            >
              {ICON_MAP[item.icon]}
            </span>
            <span className="flex-1 text-left">{item.label}</span>
            {!item.active && (
              <ChevronRight
                size={14}
                className="text-gray-300 group-hover:text-gray-400"
              />
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <p className="text-[10px] text-gray-400 text-center">
          APS v1.0 — Workshop Demo
        </p>
      </div>
    </aside>
  );
}
