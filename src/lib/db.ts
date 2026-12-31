import "server-only";
import mysql from "mysql2/promise";

const global_ = globalThis as unknown as { pool?: mysql.Pool };

/** Un pool por proceso. En desarrollo sobrevive a la recarga en caliente. */
export function db(): mysql.Pool {
  if (!global_.pool) {
    const uri = process.env.DATABASE_URL;
    if (!uri) throw new Error("Falta DATABASE_URL");
    global_.pool = mysql.createPool({
      uri, connectionLimit: 5, maxIdle: 1, idleTimeout: 30_000, timezone: "Z", dateStrings: true,
      ...(process.env.DATABASE_TLS === "1" ? { ssl: { minVersion: "TLSv1.2" } } : {}),
    });
  }
  return global_.pool;
}
