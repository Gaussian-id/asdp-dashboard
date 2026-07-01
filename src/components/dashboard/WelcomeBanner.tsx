"use client";

import { useState, useEffect } from "react";

interface WelcomeBannerProps {
  portName?: string;
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Selamat Pagi";
  if (hour < 17) return "Selamat Siang";
  return "Selamat Malam";
}

export function WelcomeBanner({ portName = "Pelabuhan Merak" }: WelcomeBannerProps) {
  const [greeting, setGreeting] = useState("Selamat Pagi");
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    const now = new Date();
    setGreeting(getGreeting(now.getHours()));
    setDateStr(
      now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800" suppressHydrationWarning>
          {greeting}, Admin
        </h1>
        <p className="text-sm text-gray-500 mt-0.5" suppressHydrationWarning>
          {portName}{dateStr ? ` · ${dateStr}` : ""}
        </p>
      </div>
    </div>
  );
}
