"use client";

import { Bell, HelpCircle, Settings, UserCircle } from "lucide-react";

export function Header() {
  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center px-6 gap-4 flex-shrink-0">
      {/* Logo + Company */}
      <div className="flex items-center gap-3 mr-auto">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
          style={{ backgroundColor: "#1A3D7C" }}
        >
          A
        </div>
        <div className="leading-none">
          <p className="text-xs text-gray-400">Aplikasi</p>
          <p className="text-sm font-semibold text-gray-800">
            Pelabuhan Sandar
          </p>
        </div>
      </div>

      {/* Title center */}
      <span className="text-sm font-medium text-gray-600 hidden md:block">
        APS — Aplikasi Pelabuhan Sandar
      </span>

      {/* Right actions */}
      <div className="flex items-center gap-3 ml-auto">
        <button className="text-gray-400 hover:text-gray-600 relative">
          <Bell size={18} />
          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
        </button>
        <button className="text-gray-400 hover:text-gray-600">
          <HelpCircle size={18} />
        </button>
        <button className="text-gray-400 hover:text-gray-600">
          <Settings size={18} />
        </button>
        <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
          <UserCircle size={28} className="text-gray-400" />
          <div className="hidden md:block leading-none">
            <p className="text-xs font-medium text-gray-700">Admin</p>
            <p className="text-[10px] text-gray-400">Pelabuhan Merak</p>
          </div>
        </div>
      </div>
    </header>
  );
}
