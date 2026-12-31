import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import mysql from "mysql2/promise";
import { reponerDemo } from "../src/lib/semilla";
import { levantarMysql } from "./mysql-local";

const modo = process.argv[2] === "start" ? "start" : "dev";
const clave = "demo-local";
process.env.MODO_DEMO = "1";
const { uri, detener } = await levantarMysql();
const c = await mysql.createConnection({ uri, timezone: "Z", dateStrings: true });
console.log(`Registros de ejemplo: ${await reponerDemo(c, clave)}`);
await c.end();
console.log(`Usuarios: supervisor@demo.test y operador@demo.test, clave ${clave}`);

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", modo, "-p", process.env.PORT ?? "3100"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: uri, DEMO_CLAVE: clave, CRON_SECRET: "cron-local", SESSION_SECRET: randomBytes(32).toString("hex") },
});
for (const s of ["SIGINT", "SIGTERM"] as const) process.on(s, () => next.kill());
next.on("exit", async (codigo) => { await detener(); process.exit(codigo ?? 0); });
