import "server-only";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "./db";
import { ahoraEnCampamento, servicioVigente, sumarDias, SERVICIOS, type Servicio } from "./servicios";

export type ResultadoIngreso =
  | { estado: "ok"; nombre: string; empresa: string; fueraDeHorario: boolean }
  | { estado: "repetido"; nombre: string; empresa: string }
  | { estado: "desconocido" };

const aSql = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");

export async function registrarIngreso(
  credencial: string, servicio: Servicio, usuarioId: number, instante = new Date(),
): Promise<ResultadoIngreso> {
  const [filas] = await db().execute<RowDataPacket[]>(
    `SELECT t.id, t.nombre, e.nombre AS empresa
       FROM trabajadores t JOIN empresas e ON e.id = t.empresa_id
      WHERE t.credencial = ? AND t.activo`, [credencial]);
  const t = filas[0];
  if (!t) return { estado: "desconocido" };

  const { fecha, minutos } = ahoraEnCampamento(instante);
  const fueraDeHorario = servicioVigente(minutos) !== servicio;
  try {
    // Se inserta directo, sin consultar antes: la clave única decide quién llegó primero.
    await db().execute<ResultSetHeader>(
      `INSERT INTO registros (trabajador_id, fecha, servicio, fuera_de_horario, registrado_en, usuario_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [t.id, fecha, servicio, fueraDeHorario ? 1 : 0, aSql(instante), usuarioId]);
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY")
      return { estado: "repetido", nombre: t.nombre, empresa: t.empresa };
    throw e;
  }
  return { estado: "ok", nombre: t.nombre, empresa: t.empresa, fueraDeHorario };
}

export type Ultimo = { id: number; nombre: string; empresa: string; servicio: Servicio; hora: string };

export async function ultimosIngresos(fecha: string): Promise<Ultimo[]> {
  const [f] = await db().execute<RowDataPacket[]>(
    `SELECT r.id, t.nombre, e.nombre AS empresa, r.servicio, r.registrado_en
       FROM registros r JOIN trabajadores t ON t.id = r.trabajador_id JOIN empresas e ON e.id = t.empresa_id
      WHERE r.fecha = ? ORDER BY r.registrado_en DESC, r.id DESC LIMIT 8`, [fecha]);
  return f.map((r) => {
    const { minutos } = ahoraEnCampamento(new Date(`${r.registrado_en.replace(" ", "T")}Z`));
    return {
      id: r.id, nombre: r.nombre, empresa: r.empresa, servicio: r.servicio,
      hora: `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`,
    };
  });
}

export type FilaEmpresa = { empresa: string; dotacion: number; total: number } & Record<Servicio, number>;
export type Resumen = {
  porEmpresa: FilaEmpresa[];
  totales: Record<Servicio, number>;
  dotacion: number;
  fueraDeHorario: number;
  semana: { fecha: string; total: number }[];
};

export async function resumenDelDia(fecha: string): Promise<Resumen> {
  const desde = sumarDias(fecha, -6);
  const [[empresas], [semana]] = await Promise.all([
    db().execute<RowDataPacket[]>(
      `SELECT e.nombre AS empresa, COUNT(DISTINCT IF(t.activo, t.id, NULL)) AS dotacion,
              COUNT(IF(r.servicio = 'desayuno', 1, NULL)) AS desayuno,
              COUNT(IF(r.servicio = 'almuerzo', 1, NULL)) AS almuerzo,
              COUNT(IF(r.servicio = 'cena', 1, NULL)) AS cena,
              COUNT(IF(r.fuera_de_horario, 1, NULL)) AS fuera
         FROM empresas e JOIN trabajadores t ON t.empresa_id = e.id
         LEFT JOIN registros r ON r.trabajador_id = t.id AND r.fecha = ?
        GROUP BY e.id, e.nombre ORDER BY dotacion DESC, e.nombre`, [fecha]),
    db().execute<RowDataPacket[]>(
      `SELECT fecha, COUNT(*) AS total FROM registros WHERE fecha BETWEEN ? AND ? GROUP BY fecha`, [desde, fecha]),
  ]);
  const porEmpresa = empresas.map((e) => ({
    empresa: e.empresa as string, dotacion: Number(e.dotacion),
    desayuno: Number(e.desayuno), almuerzo: Number(e.almuerzo), cena: Number(e.cena),
    total: Number(e.desayuno) + Number(e.almuerzo) + Number(e.cena),
  }));
  const porFecha = new Map(semana.map((s) => [s.fecha as string, Number(s.total)]));
  return {
    porEmpresa,
    totales: Object.fromEntries(
      SERVICIOS.map((s) => [s, porEmpresa.reduce((a, e) => a + e[s], 0)])) as Record<Servicio, number>,
    dotacion: porEmpresa.reduce((a, e) => a + e.dotacion, 0),
    fueraDeHorario: empresas.reduce((a, e) => a + Number(e.fuera), 0),
    // Los días sin registros también se muestran, en cero.
    semana: Array.from({ length: 7 }, (_, i) => sumarDias(desde, i))
      .map((f) => ({ fecha: f, total: porFecha.get(f) ?? 0 })),
  };
}
