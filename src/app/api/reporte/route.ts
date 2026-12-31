import type { NextRequest } from "next/server";
import { resumenDelDia } from "@/lib/comedor";
import { aCsv } from "@/lib/csv";
import { esFechaValida } from "@/lib/servicios";
import { usuarioActual } from "@/lib/sesion";

export async function GET(req: NextRequest) {
  const u = await usuarioActual();
  if (!u) return Response.json({ error: "Sin sesión" }, { status: 401 });
  if (u.rol !== "supervisor") return Response.json({ error: "Sin permiso" }, { status: 403 });
  const fecha = req.nextUrl.searchParams.get("fecha") ?? "";
  if (!esFechaValida(fecha)) return Response.json({ error: "Fecha inválida" }, { status: 400 });
  const r = await resumenDelDia(fecha);
  const csv = aCsv([
    ["Fecha", "Empresa", "Dotación", "Desayuno", "Almuerzo", "Cena", "Total"],
    ...r.porEmpresa.map((e) => [fecha, e.empresa, e.dotacion, e.desayuno, e.almuerzo, e.cena, e.total]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="comedor-${fecha}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
