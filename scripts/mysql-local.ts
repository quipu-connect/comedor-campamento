import { readFile } from "node:fs/promises";
import { createDB } from "mysql-memory-server";
import mysql from "mysql2/promise";

/** MySQL de verdad, descargado y efímero: no hace falta instalarlo ni usar Docker. */
export async function levantarMysql() {
  const s = await createDB({ version: "8.4.x", dbName: "comedor" });
  const uri = `mysql://${s.username}@127.0.0.1:${s.port}/${s.dbName}`;
  const c = await mysql.createConnection({ uri, multipleStatements: true });
  await c.query(await readFile(new URL("../db/esquema.sql", import.meta.url), "utf8"));
  await c.end();
  return { uri, detener: () => s.stop() };
}
