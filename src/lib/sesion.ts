import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { usuarioActivo, type Rol, type Usuario } from "./usuarios";

const COOKIE = "sesion";
const HORAS = 12;

function secreto(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET tiene que tener al menos 32 caracteres");
  return new TextEncoder().encode(s);
}

export async function abrirSesion(id: number): Promise<void> {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id)).setIssuedAt().setExpirationTime(`${HORAS}h`).sign(secreto());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: HORAS * 3600,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function cerrarSesion(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** El rol sale de la base en cada pedido: desactivar un usuario corta su sesión al instante. */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  let id: number;
  try {
    const { payload } = await jwtVerify(token, secreto(), { algorithms: ["HS256"] });
    id = Number(payload.sub);
  } catch {
    return null;
  }
  return Number.isInteger(id) ? usuarioActivo(id) : null;
});

export async function exigir(...roles: Rol[]): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect("/login");
  if (!roles.includes(u.rol)) redirect("/ingreso");
  return u;
}
