import type { Connection, RowDataPacket } from "mysql2/promise";
import { hashear } from "./claves";
import { ahoraEnCampamento, HORARIOS, SERVICIOS, sumarDias } from "./servicios";

/** Todo es inventado. Ninguna empresa, persona ni cifra sale de un cliente. */
const EMPRESAS: [string, number][] = [
  ["Perforaciones Vicuña", 24], ["Transportes Salar Alto", 18],
  ["Montajes Cóndor Azul", 14], ["Servicios Queñoa", 10], ["Laboratorio Tola", 6],
];
const NOMBRES = ["Ana", "Bruno", "Carla", "Diego", "Elena", "Fabián", "Gloria", "Hugo", "Irene", "Joaquín", "Karina", "Luis"];
const APELLIDOS = ["Prueba", "Ejemplo", "Muestra", "Modelo", "Ficticio", "Ensayo"];

/** Generador con semilla fija: la demo se ve igual en cada reposición. */
function azar(semilla: number) {
  let x = semilla;
  return () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Borra y vuelve a cargar TODOS los datos. Solo corre con MODO_DEMO=1. */
export async function reponerDemo(c: Connection, claveDemo: string, instante = new Date()): Promise<number> {
  if (process.env.MODO_DEMO !== "1") throw new Error("reponerDemo exige MODO_DEMO=1");
  const hash = await hashear(claveDemo);
  const { fecha: hoy, minutos } = ahoraEnCampamento(instante);
  const r = azar(2026);

  await c.beginTransaction();
  try {
    for (const t of ["registros", "intentos_login", "trabajadores", "empresas"]) await c.query(`DELETE FROM ${t}`);
    // Los usuarios se actualizan sin borrarlos: así no se corta la sesión de quien está mirando.
    await c.query(
      `INSERT INTO usuarios (email, nombre, clave_hash, rol) VALUES ?
       ON DUPLICATE KEY UPDATE clave_hash = VALUES(clave_hash), rol = VALUES(rol), activo = TRUE`,
      [[["supervisor@demo.test", "Supervisión", hash, "supervisor"], ["operador@demo.test", "Terminal 1", hash, "operador"]]]);

    await c.query("INSERT INTO empresas (nombre) VALUES ?", [EMPRESAS.map(([n]) => [n])]);
    const [emp] = await c.query<RowDataPacket[]>("SELECT id, nombre FROM empresas");
    const ids = new Map(emp.map((e) => [e.nombre as string, e.id as number]));
    let n = 0;
    const gente = EMPRESAS.flatMap(([e, cant]) => Array.from({ length: cant }, () => {
      const i = n++;
      return [String(10001 + i), `${NOMBRES[i % 12]} ${APELLIDOS[Math.floor(i / 12) % 6]}`, ids.get(e)];
    }));
    await c.query("INSERT INTO trabajadores (credencial, nombre, empresa_id) VALUES ?", [gente]);
    const [trab] = await c.query<RowDataPacket[]>("SELECT id FROM trabajadores ORDER BY credencial");

    const filas: unknown[][] = [];
    for (let d = -13; d <= 0; d++) {
      const fecha = sumarDias(hoy, d);
      for (const s of SERVICIOS) {
        const [desde, hasta] = HORARIOS[s];
        const presencia = { desayuno: 0.72, almuerzo: 0.9, cena: 0.8 }[s];
        for (const t of trab) {
          const viene = r() < presencia;
          const m = desde + Math.floor(r() * (hasta - desde));
          if (!viene || (d === 0 && m > minutos)) continue;
          // Jujuy es UTC-3 todo el año.
          const utc = new Date(Date.parse(`${fecha}T00:00:00Z`) + (m + 180) * 60000);
          filas.push([t.id, fecha, s, 0, utc.toISOString().slice(0, 19).replace("T", " ")]);
        }
      }
    }
    await c.query(
      "INSERT INTO registros (trabajador_id, fecha, servicio, fuera_de_horario, registrado_en) VALUES ?", [filas]);
    await c.commit();
    return filas.length;
  } catch (e) {
    await c.rollback();
    throw e;
  }
}
