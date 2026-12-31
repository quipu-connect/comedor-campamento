import { connection } from "next/server";
import { db } from "@/lib/db";

/** Consulta una tabla real: si falta el esquema, tiene que dar 503 y no un verde falso. */
export async function GET() {
  await connection();
  try {
    await db().query("SELECT id FROM registros LIMIT 1");
    return Response.json({ ok: true });
  } catch (e) {
    console.error("salud", (e as { code?: string }).code ?? "error");
    return Response.json({ ok: false }, { status: 503 });
  }
}
