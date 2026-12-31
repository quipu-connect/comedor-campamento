"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type SubmitEvent } from "react";
import { SERVICIOS, type Servicio } from "@/lib/servicios";
import { accionIngreso, type EstadoIngreso } from "../acciones";

function mensaje(e: NonNullable<EstadoIngreso>): { titulo: string; detalle: string; bien: boolean } {
  switch (e.estado) {
    case "ok": return { titulo: `Pasa: ${e.nombre}`, detalle: e.fueraDeHorario ? `${e.empresa}. Quedó marcado fuera de horario.` : e.empresa, bien: true };
    case "repetido": return { titulo: `Ya registrado: ${e.nombre}`, detalle: `${e.empresa}. Esta comida ya se cargó hoy.`, bien: false };
    case "desconocido": return { titulo: "Credencial no encontrada", detalle: "Revisá el número e intentá de nuevo.", bien: false };
    case "invalido": return { titulo: "Número incompleto", detalle: "La credencial tiene 5 dígitos.", bien: false };
  }
}

export function Terminal({ vigente }: { vigente: Servicio | null }) {
  const [estado, accion, enviando] = useActionState(accionIngreso, null);
  // null = seguir el horario; si el operador elige otro servicio, manda su elección.
  const [elegido, setElegido] = useState<Servicio | null>(null);
  const servicio = elegido ?? vigente ?? "almuerzo";
  const campo = useRef<HTMLInputElement>(null);

  // La lectora escribe como un teclado: el foco tiene que volver solo para la persona siguiente.
  useEffect(() => { if (!enviando) campo.current?.focus(); }, [enviando, estado?.vez]);

  // Con <form action={…}> React 19 reinicia el formulario al terminar y desmarca el servicio elegido:
  // la persona siguiente quedaba anotada en otra comida. Por eso se envía a mano y se limpia solo la credencial.
  function enviar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const datos = new FormData(e.currentTarget);
    if (campo.current) campo.current.value = "";
    startTransition(() => accion(datos));
  }

  const m = estado && mensaje(estado);
  return (
    <form onSubmit={enviar}>
      <fieldset>
        <legend className="text-sm font-medium">Servicio</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SERVICIOS.map((s) => (
            <label key={s} className="cursor-pointer rounded border border-roca-2 bg-white px-2 py-3 text-center capitalize has-checked:border-roca has-checked:bg-roca has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-casco">
              <input type="radio" name="servicio" value={s} checked={servicio === s} onChange={() => setElegido(s)} className="sr-only" />{s}
            </label>
          ))}
        </div>
      </fieldset>
      {!vigente && <p className="mt-2 text-sm text-roca-2">El comedor está cerrado: lo que registres queda marcado fuera de horario.</p>}
      <label className="mt-5 block text-sm font-medium">Número de credencial
        <input ref={campo} name="credencial" inputMode="numeric" autoComplete="off" maxLength={5} placeholder="10001"
          className="mt-1 w-full rounded border border-roca-2 bg-white px-4 py-4 text-3xl tracking-widest tabular-nums placeholder:text-linea" />
      </label>
      <button disabled={enviando} className="mt-3 w-full rounded bg-casco px-4 py-4 text-lg font-semibold text-roca disabled:opacity-60">
        {enviando ? "Registrando…" : "Registrar ingreso"}
      </button>
      <div aria-live="assertive" className="mt-4 min-h-24">
        {m && !enviando && (
          <div className={`rounded px-4 py-4 text-white ${m.bien ? "bg-bien" : "bg-mal"}`}>
            <p className="text-xl font-bold">{m.titulo}</p><p>{m.detalle}</p>
          </div>
        )}
      </div>
    </form>
  );
}
