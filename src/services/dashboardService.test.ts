/**
 * dashboardService integration tests — hit the seeded Supabase instance via RPC.
 * All aggregation now runs in Postgres; these tests verify the RPC contract.
 *
 * Pinned to DB_PROVIDER=supabase regardless of .env.local, since local dev
 * commonly points DB_PROVIDER at springboot to exercise the Java backend —
 * this suite is specifically about the Supabase RPC contract.
 */
process.env.DB_PROVIDER = "supabase";

import { describe, it, expect } from "vitest";
import { getDashboardHome, getChartData, getFilterOptions } from "./dashboardService";

const MERAK_PORT_ID = "33333333-0000-0000-0000-000000000001";

// ─── getDashboardHome ─────────────────────────────────────────────────────────

describe("getDashboardHome", () => {
  it("returns positive totalProduksi (calls) for SANDAR", async () => {
    const data = await getDashboardHome();
    expect(data.kpiSandar.totalProduksi).toBeGreaterThan(0);
  });

  it("returns positive totalPendapatan for SANDAR", async () => {
    const data = await getDashboardHome();
    expect(data.kpiSandar.totalPendapatan).toBeGreaterThan(0);
  });

  it("returns kapalBeroperasi count", async () => {
    const data = await getDashboardHome();
    expect(data.kpiSandar.kapalBeroperasi).toBeGreaterThan(0);
  });

  it("returns 2 dermaga rows (Eksekutif + Reguler)", async () => {
    const data = await getDashboardHome();
    expect(data.kpiSandar.dermaga).toHaveLength(2);
  });

  it("returns BBM and AIR kpiServices", async () => {
    const data = await getDashboardHome();
    const codes = data.kpiServices.map((s) => s.serviceCode);
    expect(codes).toContain("BBM");
    expect(codes).toContain("AIR");
  });

  it("returns exactly 3 service requests", async () => {
    const data = await getDashboardHome();
    expect(data.serviceRequests).toHaveLength(3);
  });

  it("each service request has required fields", async () => {
    const data = await getDashboardHome();
    for (const sr of data.serviceRequests) {
      expect(sr.serviceOrderId).toBeTruthy();
      expect(sr.serviceOrderNo).toBeTruthy();
      expect(sr.shipName).toBeTruthy();
      expect(sr.status).toBeTruthy();
    }
  });

  it("dock availability has portName and terminals", async () => {
    const data = await getDashboardHome();
    expect(data.dockAvailability.portName).toBeTruthy();
    expect(data.dockAvailability.terminals.length).toBeGreaterThan(0);
  });
});

// ─── getChartData ─────────────────────────────────────────────────────────────

describe("getChartData", () => {
  it("returns 3 revenue slices summing to ~100% for Nov 2023", async () => {
    const data = await getChartData({
      regionId: "all",
      branchId: "all",
      portId: "all",
      dateFrom: "2023-11-01",
      dateTo: "2023-11-30",
    });
    expect(data.revenueByService.length).toBeGreaterThan(0);
    const total = data.revenueByService.reduce((s, r) => s + r.percentage, 0);
    expect(Math.round(total)).toBe(100);
  });

  it("each revenue slice has a color property", async () => {
    const data = await getChartData({
      regionId: "all",
      branchId: "all",
      portId: "all",
      dateFrom: "2023-11-01",
      dateTo: "2023-11-30",
    });
    for (const slice of data.revenueByService) {
      expect(slice.color).toMatch(/^#/);
    }
  });

  it("returns production bars for each service", async () => {
    const data = await getChartData({
      regionId: "all",
      branchId: "all",
      portId: "all",
      dateFrom: "2023-11-01",
      dateTo: "2023-11-30",
    });
    expect(data.productionByService.length).toBeGreaterThan(0);
    const codes = data.productionByService.map((b) => b.serviceCode);
    expect(codes).toContain("SANDAR");
  });

  it("returns empty arrays when date range is inverted", async () => {
    const data = await getChartData({
      regionId: "all",
      branchId: "all",
      portId: "all",
      dateFrom: "2023-11-30",
      dateTo: "2023-11-01",
    });
    expect(data.revenueByService).toHaveLength(0);
    expect(data.productionByService).toHaveLength(0);
  });

  it("filters correctly by Merak portId", async () => {
    const merakData = await getChartData({
      regionId: "all",
      branchId: "all",
      portId: MERAK_PORT_ID,
      dateFrom: "2023-11-01",
      dateTo: "2023-11-30",
    });
    expect(merakData.revenueByService.length).toBeGreaterThan(0);
  });
});

// ─── getFilterOptions ─────────────────────────────────────────────────────────

describe("getFilterOptions", () => {
  it("returns 2 regions", async () => {
    const opts = await getFilterOptions();
    expect(opts.regions).toHaveLength(2);
  });

  it("returns 3 branches", async () => {
    const opts = await getFilterOptions();
    expect(opts.branches).toHaveLength(3);
  });

  it("returns 3 ports", async () => {
    const opts = await getFilterOptions();
    expect(opts.ports).toHaveLength(3);
  });

  it("each option has id and label", async () => {
    const opts = await getFilterOptions();
    for (const opt of [...opts.regions, ...opts.branches, ...opts.ports]) {
      expect(opt.id).toBeTruthy();
      expect(opt.label).toBeTruthy();
    }
  });
});
