import { describe, expect, it } from "vitest";
import { hashear, verificar } from "@/lib/claves";
import { aCsv, celda } from "@/lib/csv";
import { ahoraEnCampamento, esFechaValida, servicioVigente, sumarDias } from "@/lib/servicios";

describe("horario del campamento", () => {
  it("usa la fecha de Jujuy aunque en UTC ya sea mañana", () => {
    expect(ahoraEnCampamento(new Date("2027-01-01T01:30:00Z"))).toEqual({ fecha: "2026-12-31", minutos: 22 * 60 + 30 });
  });
  it("la medianoche es el minuto 0, no el 1440", () => {
    expect(ahoraEnCampamento(new Date("2027-01-01T03:00:00Z"))).toEqual({ fecha: "2027-01-01", minutos: 0 });
  });
  it.each([[299, null], [300, "desayuno"], [539, "desayuno"], [540, null], [690, "almuerzo"], [900, null], [1379, "cena"], [1380, null]])(
    "minuto %i da %s", (m, s) => expect(servicioVigente(m)).toBe(s));
});

describe("fechas", () => {
  it.each(["2026-02-30", "0026-12-01", "2026-13-01", "", "2026-1-1", "2026-12-01'"])("rechaza «%s»", (f) => expect(esFechaValida(f)).toBe(false));
  it("acepta un 29 de febrero real", () => expect(esFechaValida("2028-02-29")).toBe(true));
  it("cruza el año", () => expect(sumarDias("2027-01-01", -1)).toBe("2026-12-31"));
});

describe("csv", () => {
  it("neutraliza fórmulas", () => expect(celda("=1+1")).toBe("'=1+1"));
  it("no toca los números negativos", () => expect(celda(-3)).toBe("-3"));
  it("escapa comillas y separadores", () => expect(celda('a;"b"')).toBe('"a;""b"""'));
  it("empieza con BOM para que Excel lea los acentos", () => expect(aCsv([["ñ"]]).charCodeAt(0)).toBe(0xfeff));
});

describe("claves", () => {
  it("verifica la correcta y rechaza la otra", async () => {
    const h = await hashear("secreta");
    expect(await verificar("secreta", h)).toBe(true);
    expect(await verificar("Secreta", h)).toBe(false);
  });
  it("un hash roto no valida", async () => expect(await verificar("x", "basura")).toBe(false));
});
