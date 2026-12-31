/** Escapa comillas y neutraliza celdas que una planilla ejecutaría como fórmula. */
export function celda(valor: string | number): string {
  let t = String(valor);
  if (typeof valor === "string" && /^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[";\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}

export function aCsv(filas: (string | number)[][]): string {
  return "\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n") + "\r\n";
}
