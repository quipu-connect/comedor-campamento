/**
 * Deja lista la base en TiDB Cloud. Pide host, usuario y contraseña (sin mostrarla), crea `comedor`, corre ahí
 * las pruebas de base, carga la demo y guarda las variables en `.env.vercel`.
 * Si `.env.vercel` ya existe, lo reutiliza: se puede repetir sin cambiar claves.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import mysql from "mysql2/promise";

const ARCHIVO = ".env.vercel";

async function pedirConexion(): Promise<{ uri: string; tls: boolean }> {
  // Nada de lo que se escribe se muestra: si se pegan los tres datos juntos, la contraseña tampoco aparece.
  const salida = new Writable({ write: (_t, _c, listo) => listo() });
  const rl = createInterface({ input: process.stdin, output: salida, terminal: true });
  const lineas = rl[Symbol.asyncIterator]();
  const pedir = async (texto: string, visible = true) => {
    process.stdout.write(texto);
    const valor = String((await lineas.next()).value ?? "").trim().replace(/^['"]|['"]$/g, "");
    console.log(visible ? valor : valor && "(recibida)");
    return valor;
  };
  console.log("Pegá cada dato y apretá Enter. No se ve mientras escribís.");
  try {
    const [host, puerto = "4000"] = (await pedir("Host: ")).split(":");
    // Este script recarga los datos: solo acepta TiDB Cloud (o el MySQL efímero de esta máquina).
    const local = host === "127.0.0.1";
    if (!host.endsWith(".tidbcloud.com") && !local) throw new Error("El host no es de TiDB Cloud (termina en .tidbcloud.com)");
    const usuario = await pedir("Usuario: ");
    if (!usuario) throw new Error("Falta el usuario");
    const clave = await pedir("Contraseña: ", false);
    if (!clave) throw new Error("Falta la contraseña: generala en TiDB con «Generate Password»");
    return {
      uri: `mysql://${encodeURIComponent(usuario)}:${encodeURIComponent(clave)}@${host}:${puerto}/comedor`, tls: !local,
    };
  } finally {
    rl.close();
  }
}

async function crearBase(uri: string, tls: boolean) {
  const servidor = new URL(uri);
  servidor.pathname = "/";
  const c = await mysql.createConnection({
    uri: servidor.href, ...(tls ? { ssl: { minVersion: "TLSv1.2" } } : {}),
  }).catch((e: { code?: string }) => { throw new Error(`No pude conectar (${e.code}). Revisá los datos y repetí.`); });
  const [[v]] = await c.query<mysql.RowDataPacket[]>("SELECT VERSION() AS version");
  console.log(`Conectado a ${servidor.hostname}, versión ${v.version}`);
  await c.query("CREATE DATABASE IF NOT EXISTS comedor");
  await c.end();
}

async function principal() {
  if (existsSync(ARCHIVO)) {
    console.log(`Uso las variables que ya están en ${ARCHIVO}.`);
    process.loadEnvFile(ARCHIVO);
    await crearBase(process.env.DATABASE_URL!, process.env.DATABASE_TLS === "1");
  } else {
    const { uri, tls } = await pedirConexion();
    await crearBase(uri, tls);
    const secreto = () => randomBytes(32).toString("hex");
    // Se guarda recién después de conectar: un dato mal copiado no queda escrito.
    writeFileSync(ARCHIVO, [
      `DATABASE_URL="${uri}"`, `DATABASE_TLS=${tls ? 1 : 0}`, `SESSION_SECRET=${secreto()}`,
      "MODO_DEMO=1", `DEMO_CLAVE=comedor-${randomBytes(4).toString("hex")}`, `CRON_SECRET=${secreto()}`, "",
    ].join("\n"), { mode: 0o600 });
    process.loadEnvFile(ARCHIVO);
  }

  const correr = (archivo: string, args: string[], extra: Record<string, string> = {}) =>
    spawnSync(process.execPath, [archivo, ...args], { stdio: "inherit", env: { ...process.env, ...extra } }).status === 0;
  const preparar = () => correr("node_modules/tsx/dist/cli.mjs", ["scripts/preparar-base.ts"]);

  // Las pruebas ensucian los datos: por eso se vuelve a cargar la demo al final.
  if (!preparar()) throw new Error("No se pudo crear el esquema o cargar los datos.");
  const pruebas = correr("node_modules/vitest/vitest.mjs", ["run", "--project", "base"], { BASE_DE_PRUEBAS: process.env.DATABASE_URL! });
  if (!preparar()) throw new Error("No se pudo volver a cargar la demo después de las pruebas.");
  if (!pruebas) throw new Error("Fallaron pruebas contra esta base.");
  console.log(`\nLISTO. Importá ${ARCHIVO} en Vercel, solo en Production. La clave de los usuarios es DEMO_CLAVE.`);
}

principal().catch((e: Error) => {
  console.error(`\nFALLÓ: ${e.message}\nNo publiques todavía: pasale este texto a Claude.`);
  process.exitCode = 1;
});
