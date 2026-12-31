"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { registrarIngreso, type ResultadoIngreso } from "@/lib/comedor";
import { SERVICIOS } from "@/lib/servicios";
import { abrirSesion, cerrarSesion, exigir } from "@/lib/sesion";
import { ingresar } from "@/lib/usuarios";

const Login = z.object({ email: z.string().min(3).max(160), clave: z.string().min(1).max(200) });

export async function accionLogin(_: string | null, datos: FormData): Promise<string | null> {
  const v = Login.safeParse(Object.fromEntries(datos));
  if (!v.success) return "Completá el correo y la clave.";
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const r = await ingresar(v.data.email, v.data.clave, ip);
  if (!r.ok) return r.bloqueado ? "Demasiados intentos. Probá de nuevo en 15 minutos." : "El correo o la clave no coinciden.";
  await abrirSesion(r.usuario.id);
  redirect(r.usuario.rol === "supervisor" ? "/" : "/ingreso");
}

export async function accionSalir(): Promise<void> {
  await cerrarSesion();
  redirect("/login");
}

const Ingreso = z.object({ credencial: z.string().trim().regex(/^\d{5}$/), servicio: z.enum(SERVICIOS) });

export type EstadoIngreso = (ResultadoIngreso | { estado: "invalido" }) & { vez: number } | null;

export async function accionIngreso(previo: EstadoIngreso, datos: FormData): Promise<EstadoIngreso> {
  // Una Server Action es un POST público: el permiso se verifica acá, no solo en la página.
  const usuario = await exigir("operador", "supervisor");
  const vez = (previo?.vez ?? 0) + 1;
  const v = Ingreso.safeParse(Object.fromEntries(datos));
  if (!v.success) return { estado: "invalido", vez };
  const r = await registrarIngreso(v.data.credencial, v.data.servicio, usuario.id);
  if (r.estado === "ok") revalidatePath("/ingreso");
  return { ...r, vez };
}
