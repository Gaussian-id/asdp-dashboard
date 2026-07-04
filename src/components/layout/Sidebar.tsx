"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Ship,
  Anchor,
  FileText,
  BarChart2,
  Database,
  Droplets,
  Fuel,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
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
  Fuel: <Fuel size={15} />,
  Droplets: <Droplets size={15} />,
};

const MENU_ITEMS = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Service Request", icon: "ClipboardList", active: false },
  { label: "Kapal", icon: "Ship", active: false },
  { label: "Dermaga", icon: "Anchor", active: false },
  { label: "Invoice", icon: "FileText", active: false },
  { label: "Laporan", icon: "BarChart2", active: false },
  { label: "Master Data", icon: "Database", href: "/master-data", children: [
    { label: "Operator", icon: "Database", href: "/master-data" },
    { label: "Tarif Sandar dan Kepil", icon: "Anchor", href: "/master-data/sandar" },
    { label: "Tarif BBM", icon: "Fuel", href: "/master-data/bbm" },
    { label: "Tarif Air Tawar", icon: "Droplets", href: "/master-data/air" },
  ] },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [masterDataOpen, setMasterDataOpen] = useState(false);

  useEffect(() => {
    if (pathname.startsWith("/master-data")) {
      setMasterDataOpen(true);
    }
  }, [pathname]);

  const handleNav = (label: string, active: boolean) => {
    if (!active) {
      showToast(`${label} — Coming soon`);
    }
  };

  return (
    <aside
      className={`shrink-0 flex flex-col border-r border-gray-200 bg-white transition-[width] duration-200 ${
        collapsed ? "w-[72px]" : "w-60"
      }`}
      style={{ minHeight: "100vh" }}
    >
      {/* Brand */}
      <div
        className={`flex border-b border-gray-200 ${
          collapsed ? "h-20 flex-col items-center justify-center gap-2 px-2" : "h-14 items-center gap-3 px-5"
        }`}
        style={{ backgroundColor: "#1A3D7C" }}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/20">
          <Anchor size={14} className="text-white" />
        </div>
        {!collapsed && (
          <span className="flex-1 text-white font-semibold text-sm tracking-wide">
            APS
          </span>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      {/* Nav */}
      <nav className={`flex-1 py-4 space-y-0.5 ${collapsed ? "px-2" : "px-3"}`} suppressHydrationWarning>
        {MENU_ITEMS.map((item) => {
          const isRouteActive =
            item.href === "/" ? pathname === "/" : Boolean(item.href && pathname.startsWith(item.href));
          const active = isRouteActive || item.active === true;
          const hasChildren = Boolean(item.children?.length);
          const content = (
            <>
              <span
                className={active ? "text-white" : "text-gray-400 group-hover:text-gray-600"}
              >
                {ICON_MAP[item.icon]}
              </span>
              {!collapsed && (
                <>
                  <span className="flex-1 text-left">{item.label}</span>
                  <ChevronRight
                    size={14}
                    className={`transition-transform ${
                      active ? "text-white/80" : "text-gray-300 group-hover:text-gray-400"
                    } ${hasChildren && masterDataOpen ? "rotate-90" : ""}`}
                  />
                </>
              )}
            </>
          );
          const className = `w-full flex items-center rounded-lg text-sm transition-colors group ${
            active
              ? "text-white font-medium"
              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          } ${collapsed ? "h-10 justify-center px-0" : "gap-3 px-3 py-2.5"}`;
          const style = active ? { backgroundColor: "#1A3D7C" } : {};

          if (hasChildren) {
            return (
              <div key={item.label}>
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) {
                      setCollapsed(false);
                      setMasterDataOpen(true);
                      return;
                    }
                    setMasterDataOpen((open) => !open);
                  }}
                  className={className}
                  style={style}
                  aria-expanded={masterDataOpen}
                  title={collapsed ? item.label : undefined}
                >
                  {content}
                </button>
                {!collapsed && masterDataOpen && (
                  <div className="mt-1 space-y-0.5 pl-8">
                    {item.children!.map((child) => {
                      const childActive = child.href === "/master-data"
                        ? pathname === "/master-data"
                        : pathname.startsWith(child.href);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          className={`flex min-h-9 items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                            childActive
                              ? "bg-[#E7EEF9] font-medium text-[#1A3D7C]"
                              : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                          }`}
                        >
                          <span className={childActive ? "text-[#1A3D7C]" : "text-gray-400"}>
                            {ICON_MAP[child.icon]}
                          </span>
                          <span className="leading-snug">{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return item.href ? (
            <Link key={item.label} href={item.href} className={className} style={style} title={collapsed ? item.label : undefined}>
              {content}
            </Link>
          ) : (
            <button
              key={item.label}
              onClick={() => handleNav(item.label, false)}
              className={className}
              style={style}
              title={collapsed ? item.label : undefined}
            >
              {content}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-200 p-4">
        {!collapsed ? (
          <p className="text-[10px] text-gray-400 text-center">
            APS v1.0 — Workshop Demo
          </p>
        ) : (
          <p className="text-center text-[10px] text-gray-400">APS</p>
        )}
      </div>
    </aside>
  );
}
