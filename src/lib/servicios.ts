export const SERVICIOS = ["desayuno", "almuerzo", "cena"] as const;
export type Servicio = (typeof SERVICIOS)[number];

export const ZONA = "America/Argentina/Jujuy";

/** Ventanas en minutos desde la medianoche: [desde, hasta). */
export const HORARIOS: Record<Servicio, readonly [number, number]> = {
  desayuno: [5 * 60, 9 * 60],
  almuerzo: [11 * 60 + 30, 15 * 60],
  cena: [19 * 60, 23 * 60],
};

/** El servidor corre en UTC: la fecha y la hora del campamento se calculan siempre acá. */
export function ahoraEnCampamento(instante: Date): { fecha: string; minutos: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(instante).map((x) => [x.type, x.value]),
  );
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
}

export function servicioVigente(minutos: number): Servicio | null {
  return SERVICIOS.find((s) => minutos >= HORARIOS[s][0] && minutos < HORARIOS[s][1]) ?? null;
}

export function esFechaValida(f: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(f)) return false;
  const d = new Date(`${f}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}

export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function horaTexto(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
}
