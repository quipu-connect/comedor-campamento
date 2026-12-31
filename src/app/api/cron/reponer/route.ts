import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { reponerDemo } from "@/lib/semilla";

const h = (s: string) => createHash("sha256").update(s).digest();

/** Vercel Cron la llama una vez por día: deja la demo con datos de esta semana. */
export async function GET(req: NextRequest) {
  const recibido = req.headers.get("authorization") ?? "";
  const { CRON_SECRET: secreto, DEMO_CLAVE: clave, MODO_DEMO: demo } = process.env;
  if (!secreto || !timingSafeEqual(h(recibido), h(`Bearer ${secreto}`)))
    return Response.json({ error: "Sin permiso" }, { status: 401 });
  if (demo !== "1" || !clave) return Response.json({ error: "No es una demo" }, { status: 409 });
  const c = await db().getConnection();
  try {
    return Response.json({ registros: await reponerDemo(c, clave) });
  } finally {
    c.release();
  }
}
