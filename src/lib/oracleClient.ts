/**
 * Oracle connection pool singleton. Server-only — never import from client components.
 * Uses oracledb Thin mode (v6+): no Oracle Client libraries required on the host.
 */
import oracledb from "oracledb";

let pool: oracledb.Pool | null = null;

export async function getOraclePool(): Promise<oracledb.Pool> {
  if (pool) return pool;

  oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

  pool = await oracledb.createPool({
    user:          process.env.ORACLE_USER!,
    password:      process.env.ORACLE_PASSWORD!,
    connectString: `${process.env.ORACLE_HOST ?? "localhost"}:${process.env.ORACLE_PORT ?? "1521"}/${process.env.ORACLE_SERVICE ?? "FREE"}`,
    poolMin:       2,
    poolMax:       10,
    poolIncrement: 1,
    poolTimeout:   60,
  });

  console.log("[OracleClient] Connection pool created.");
  return pool;
}

/**
 * Execute a stored procedure that returns a SYS_REFCURSOR as its last OUT param.
 * The cursor bind variable must be named "p_result".
 */
export async function callProc<T>(
  procName: string,
  params: Record<string, unknown>
): Promise<T[]> {
  const p    = await getOraclePool();
  const conn = await p.getConnection();
  try {
    // Build bind definition: IN params as direct values, plus p_result as CURSOR OUT
    const inBinds: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(params)) {
      inBinds[k] = v === null ? { val: null, type: oracledb.STRING } : v;
    }
    inBinds["p_result"] = { type: oracledb.CURSOR, dir: oracledb.BIND_OUT };

    const paramList = Object.keys(inBinds).map((k) => `:${k}`).join(", ");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await conn.execute(
      `BEGIN ${procName}(${paramList}); END;`,
      inBinds as any
    );

    // OUT binds are in result.outBinds
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const outBinds = result.outBinds as any;
    const cursor   = outBinds["p_result"] as oracledb.ResultSet<T>;
    const rows     = await cursor.getRows(1000);
    await cursor.close();
    return rows as T[];
  } finally {
    await conn.close();
  }
}
