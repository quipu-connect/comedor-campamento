/** Crea las tablas y carga la demo en la base de DATABASE_URL. Borra los datos que haya: exige MODO_DEMO=1. */
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { reponerDemo } from "../src/lib/semilla";

const { DATABASE_URL: uri, DEMO_CLAVE: clave, DATABASE_TLS: tls } = process.env;
if (!uri || !clave) throw new Error("Faltan DATABASE_URL o DEMO_CLAVE");
const c = await mysql.createConnection({
  uri, multipleStatements: true, timezone: "Z", dateStrings: true,
  ...(tls === "1" ? { ssl: { minVersion: "TLSv1.2" } } : {}),
});
await c.query(await readFile(new URL("../db/esquema.sql", import.meta.url), "utf8"));
console.log(`Listo: ${await reponerDemo(c, clave)} registros en ${new URL(uri).hostname}`);
await c.end();
