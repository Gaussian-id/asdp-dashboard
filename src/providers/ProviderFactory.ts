import type { IDashboardProvider } from "./IDashboardProvider";

let _provider: IDashboardProvider | null = null;

/**
 * Returns the active DB provider, determined once at startup by DB_PROVIDER env.
 * Defaults to Supabase if the variable is not set.
 */
export function getProvider(): IDashboardProvider {
  if (_provider) return _provider;

  const choice = (process.env.DB_PROVIDER ?? "supabase").toLowerCase();

  if (choice === "oracle") {
    // Lazy require so oracledb (native module) is never bundled for the browser
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { OracleProvider } = require("./OracleProvider");
    _provider = new OracleProvider();
  } else {
    const { SupabaseProvider } = require("./SupabaseProvider");
    _provider = new SupabaseProvider();
  }

  console.log(`[ProviderFactory] Active DB provider: ${choice}`);
  return _provider!;
}
