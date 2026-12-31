"use client";
import { useActionState } from "react";
import { accionLogin } from "../acciones";

export function Formulario() {
  const [error, accion, enviando] = useActionState(accionLogin, null);
  const campo = "mt-1 w-full rounded border border-roca-2 bg-white px-3 py-3";
  return (
    <form action={accion} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">Correo
        <input name="email" type="email" autoComplete="username" required className={campo} />
      </label>
      <label className="block text-sm font-medium">Clave
        <input name="clave" type="password" autoComplete="current-password" required className={campo} />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-mal">{error}</p>}
      <button disabled={enviando} className="w-full rounded bg-roca px-4 py-3 font-semibold text-white disabled:opacity-60">
        {enviando ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
