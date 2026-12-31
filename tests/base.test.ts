import type { RowDataPacket } from "mysql2";
import { afterAll, beforeAll, beforeEach, describe, expect, inject, it } from "vitest";
import { registrarIngreso, resumenDelDia, ultimosIngresos } from "@/lib/comedor";
import { db } from "@/lib/db";
import { reponerDemo } from "@/lib/semilla";
import { ingresar, usuarioActivo } from "@/lib/usuarios";

// 30-12-2026 13:00 en Jujuy: almuerzo en curso.
const AHORA = new Date("2026-12-30T16:00:00Z");
let usuario = 0;

// La carga completa se hace una vez; antes de cada prueba solo se deshace lo que las pruebas tocan.
beforeAll(async () => {
  process.env.DATABASE_URL = inject("uri");
  process.env.MODO_DEMO = "1";
  const c = await db().getConnection();
  await reponerDemo(c, "clave-de-prueba", AHORA);
  c.release();
  const [[u]] = await db().query<RowDataPacket[]>("SELECT id FROM usuarios WHERE rol = 'operador'");
  usuario = u.id;
});
beforeEach(async () => {
  process.env.MODO_DEMO = "1";
  await db().query("DELETE FROM registros WHERE fecha = '2026-12-30'");
  await db().query("DELETE FROM intentos_login");
  await db().query("UPDATE trabajadores SET activo = TRUE WHERE NOT activo");
  await db().query("UPDATE usuarios SET activo = TRUE WHERE NOT activo");
});
afterAll(() => db().end());

describe("registrar ingreso", () => {
  it("registra y después avisa que está repetido", async () => {
    expect(await registrarIngreso("10001", "almuerzo", usuario, AHORA)).toMatchObject({ estado: "ok", fueraDeHorario: false });
    expect((await registrarIngreso("10001", "almuerzo", usuario, AHORA)).estado).toBe("repetido");
  });
  it("con diez lecturas simultáneas entra una sola", async () => {
    const r = await Promise.all(Array.from({ length: 10 }, () => registrarIngreso("10002", "almuerzo", usuario, AHORA)));
    expect(r.filter((x) => x.estado === "ok")).toHaveLength(1);
    expect(r.filter((x) => x.estado === "repetido")).toHaveLength(9);
  });
  it("marca lo que se registra fuera de horario", async () => {
    expect(await registrarIngreso("10003", "cena", usuario, AHORA)).toMatchObject({ estado: "ok", fueraDeHorario: true });
    expect((await resumenDelDia("2026-12-30")).fueraDeHorario).toBe(1);
  });
  it("no deja pasar credenciales inexistentes ni dadas de baja", async () => {
    await db().query("UPDATE trabajadores SET activo = FALSE WHERE credencial = '10004'");
    expect((await registrarIngreso("99999", "almuerzo", usuario, AHORA)).estado).toBe("desconocido");
    expect((await registrarIngreso("10004", "almuerzo", usuario, AHORA)).estado).toBe("desconocido");
  });
  it("una cena de las 22:30 cuenta para ese día, no para el siguiente", async () => {
    await registrarIngreso("10005", "cena", usuario, new Date("2026-12-31T01:30:00Z"));
    expect((await resumenDelDia("2026-12-30")).totales.cena).toBe(1);
    expect((await ultimosIngresos("2026-12-30"))[0].hora).toBe("22:30");
  });
});

describe("resumen", () => {
  it("coincide con lo que hay en la tabla", async () => {
    const r = await resumenDelDia("2026-12-29");
    const [[c]] = await db().query<RowDataPacket[]>("SELECT COUNT(*) n FROM registros WHERE fecha = '2026-12-29'");
    expect(c.n).toBeGreaterThan(100);
    expect(r.porEmpresa.reduce((a, e) => a + e.total, 0)).toBe(c.n);
    expect(r.semana.at(-1)).toEqual({ fecha: "2026-12-29", total: c.n });
    expect(r.dotacion).toBe(72);
  });
  it("un día vacío muestra todas las empresas en cero", async () => {
    const r = await resumenDelDia("2026-12-30");
    expect(r.porEmpresa).toHaveLength(5);
    expect(r.porEmpresa.every((e) => e.total === 0)).toBe(true);
    expect(r.semana).toHaveLength(7);
  });
});

describe("usuarios", () => {
  it("ingresa con la clave correcta, sin importar mayúsculas del correo", async () => {
    expect(await ingresar(" Supervisor@demo.test ", "clave-de-prueba", "1")).toMatchObject({ ok: true, usuario: { rol: "supervisor" } });
  });
  it("bloquea al noveno intento, y solo a esa IP", async () => {
    for (let i = 0; i < 8; i++) expect(await ingresar("operador@demo.test", "mala", "2")).toEqual({ ok: false, bloqueado: false });
    expect(await ingresar("operador@demo.test", "clave-de-prueba", "2")).toEqual({ ok: false, bloqueado: true });
    expect((await ingresar("operador@demo.test", "clave-de-prueba", "3")).ok).toBe(true);
  });
  it("un usuario desactivado pierde la sesión", async () => {
    await db().query("UPDATE usuarios SET activo = FALSE WHERE id = ?", [usuario]);
    expect(await usuarioActivo(usuario)).toBeNull();
  });
});

it("la reposición se niega si no es una demo", async () => {
  delete process.env.MODO_DEMO;
  const c = await db().getConnection();
  await expect(reponerDemo(c, "x")).rejects.toThrow("MODO_DEMO");
  c.release();
});
