import { Suspense } from "react";
import { AutoRefresco } from "@/components/auto-refresco";
import { Cargando, Encabezado } from "@/components/encabezado";
import { ultimosIngresos } from "@/lib/comedor";
import { ahoraEnCampamento, servicioVigente } from "@/lib/servicios";
import { exigir } from "@/lib/sesion";
import { Terminal } from "./terminal";

async function Contenido() {
  const usuario = await exigir("operador", "supervisor");
  const { fecha, minutos } = ahoraEnCampamento(new Date());
  const ultimos = await ultimosIngresos(fecha);
  return (
    <>
      <Encabezado usuario={usuario} />
      <AutoRefresco segundos={15} />
      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-8 md:grid-cols-2">
        <section>
          <h1 className="mb-4 text-2xl font-bold">Ingreso al comedor</h1>
          <Terminal vigente={servicioVigente(minutos)} />
        </section>
        <section>
          <h2 className="text-lg font-semibold">Últimos ingresos de hoy</h2>
          {ultimos.length === 0
            ? <p className="mt-3 text-roca-2">Todavía no hay ingresos. Probá con la credencial 10001.</p>
            : <ul className="mt-3 divide-y divide-linea border-y border-linea">
                {ultimos.map((u) => (
                  <li key={u.id} className="flex items-baseline gap-3 py-3">
                    <span className="tabular-nums text-roca-2">{u.hora}</span>
                    <span className="flex-1"><b className="font-semibold">{u.nombre}</b><span className="block text-sm text-roca-2">{u.empresa}</span></span>
                    <span className="text-sm capitalize">{u.servicio}</span>
                  </li>
                ))}
              </ul>}
        </section>
      </main>
    </>
  );
}

export default function Ingreso() {
  return <Suspense fallback={<Cargando />}><Contenido /></Suspense>;
}
