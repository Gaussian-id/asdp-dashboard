type SummaryFn<T> = (result: T) => string;

/**
 * Wraps a provider call with structured timing + data-summary logging.
 *
 * Log format:
 *   [DB:oracle]   kpi-sandar   →  142ms  | calls=210  revenue=1580000000  ships=7
 *   [DB:supabase] chart-revenue →  38ms  | rows=3
 */
export async function withProviderLog<T>(
  provider: string,
  endpoint: string,
  fn: () => Promise<T>,
  summary: SummaryFn<T> = () => ""
): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    const ms = Date.now() - start;
    const tag = `[DB:${provider}]`.padEnd(14);
    const ep  = endpoint.padEnd(22);
    const sum = summary(result);
    console.log(`${tag} ${ep} →  ${ms}ms${sum ? `  | ${sum}` : ""}`);
    return result;
  } catch (err) {
    const ms = Date.now() - start;
    console.error(`[DB:${provider}] ${endpoint} ERROR after ${ms}ms:`, (err as Error).message);
    throw err;
  }
}

// ─── Summary helpers (used by API routes) ────────────────────────────────────

export function summariseKpiSandar(d: { totalProduksi: number; totalPendapatan: number; kapalBeroperasi: number }) {
  return `calls=${d.totalProduksi}  revenue=${d.totalPendapatan}  ships=${d.kapalBeroperasi}`;
}

export function summariseKpiService(d: { serviceCode: string; totalProduksi: number; totalPendapatan: number; kapal: number } | null) {
  if (!d) return "null";
  return `[${d.serviceCode}] prod=${d.totalProduksi}  revenue=${d.totalPendapatan}  ships=${d.kapal}`;
}

export function summariseRows(arr: unknown[]) {
  return `rows=${arr?.length ?? 0}`;
}

export function summariseDock(d: { portName: string; terminals: unknown[] }) {
  return `port=${d.portName}  terminals=${d.terminals?.length ?? 0}`;
}

export function summariseFilterOptions(d: { regions: unknown[]; branches: unknown[]; ports: unknown[] }) {
  return `regions=${d.regions?.length ?? 0}  branches=${d.branches?.length ?? 0}  ports=${d.ports?.length ?? 0}`;
}
