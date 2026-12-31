import "server-only";
import { createHash } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { verificar } from "./claves";
import { db } from "./db";

export type Rol = "operador" | "supervisor";
export type Usuario = { id: number; nombre: string; rol: Rol };

const MAX_FALLOS = 8;
const VENTANA_MIN = 15;
// Se compara igual cuando el usuario no existe, para que el tiempo de respuesta no lo delate.
const HASH_SENUELO = `${"0".repeat(32)}:${"0".repeat(128)}`;

export type ResultadoLogin = { ok: true; usuario: Usuario } | { ok: false; bloqueado: boolean };

export async function ingresar(email: string, clave: string, ip: string): Promise<ResultadoLogin> {
  const correo = email.trim().toLowerCase();
  const llave = createHash("sha256").update(`${ip}|${correo}`).digest("hex");
  const [[c]] = await db().execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS n FROM intentos_login
      WHERE clave = ? AND creado_en > UTC_TIMESTAMP() - INTERVAL ${VENTANA_MIN} MINUTE`, [llave]);
  if (Number(c.n) >= MAX_FALLOS) return { ok: false, bloqueado: true };

  const [filas] = await db().execute<RowDataPacket[]>(
    "SELECT id, nombre, rol, clave_hash FROM usuarios WHERE email = ? AND activo", [correo]);
  const u = filas[0];
  const coincide = await verificar(clave, u?.clave_hash ?? HASH_SENUELO);
  if (!u || !coincide) {
    await db().execute("INSERT INTO intentos_login (clave, creado_en) VALUES (?, UTC_TIMESTAMP())", [llave]);
    return { ok: false, bloqueado: false };
  }
  await db().execute("DELETE FROM intentos_login WHERE clave = ?", [llave]);
  return { ok: true, usuario: { id: u.id, nombre: u.nombre, rol: u.rol } };
}

export async function usuarioActivo(id: number): Promise<Usuario | null> {
  const [f] = await db().execute<RowDataPacket[]>(
    "SELECT id, nombre, rol FROM usuarios WHERE id = ? AND activo", [id]);
  return f[0] ? { id: f[0].id, nombre: f[0].nombre, rol: f[0].rol } : null;
}
