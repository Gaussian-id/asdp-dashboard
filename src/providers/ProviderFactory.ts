import type { IDashboardProvider } from "./IDashboardProvider";
import { SpringBootProvider } from "./SpringBootProvider";
import { SupabaseProvider } from "./SupabaseProvider";

let _provider: IDashboardProvider | null = null;

/**
 * Returns the active DB provider, determined once at startup by DB_PROVIDER env.
 * Defaults to Supabase if the variable is not set.
 *
 * Both providers are safe to import statically — the former "oracle" choice
 * (Next.js talking to Oracle directly via the native `oracledb` driver) was
 * the only one that needed lazy `require()` to avoid pulling a native module
 * into the browser bundle. It was removed once 01-backend-springboot took
 * over that connection — see docs/prd/2026-07-02-springboot-migration-prd.md.
 */
export function getProvider(): IDashboardProvider {
  if (_provider) return _provider;

  const choice = (process.env.DB_PROVIDER ?? "supabase").toLowerCase();
  _provider = choice === "springboot" ? new SpringBootProvider() : new SupabaseProvider();

  console.log(`[ProviderFactory] Active DB provider: ${choice}`);
  return _provider;
}
