import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresco } from "@/components/auto-refresco";
import { Cargando, Encabezado } from "@/components/encabezado";
import { resumenDelDia } from "@/lib/comedor";
import { ahoraEnCampamento, esFechaValida, HORARIOS, horaTexto, SERVICIOS, sumarDias } from "@/lib/servicios";
import { exigir } from "@/lib/sesion";

const dia = (f: string, opciones: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...opciones }).format(new Date(`${f}T00:00:00Z`));

async function Contenido({ searchParams }: { searchParams: Promise<{ fecha?: string | string[] }> }) {
  const usuario = await exigir("supervisor");
  const { fecha: hoy } = ahoraEnCampamento(new Date());
  const pedida = (await searchParams).fecha;
  const fecha = typeof pedida === "string" && esFechaValida(pedida) && pedida <= hoy ? pedida : hoy;
  const r = await resumenDelDia(fecha);
  const maximo = Math.max(1, ...r.semana.map((s) => s.total));
  const boton = "rounded border border-roca-2 bg-white px-3 py-2 text-sm";
  return (
    <>
      <Encabezado usuario={usuario} />
      {fecha === hoy && <AutoRefresco segundos={15} />}
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-2xl font-bold first-letter:uppercase">{dia(fecha, { weekday: "long", day: "numeric", month: "long" })}</h1>
          <Link className={boton} href={`/?fecha=${sumarDias(fecha, -1)}`}>Día anterior</Link>
          {fecha < hoy && <Link className={boton} href={`/?fecha=${sumarDias(fecha, 1)}`}>Día siguiente</Link>}
          <a className={boton} href={`/api/reporte?fecha=${fecha}`} download>Descargar CSV</a>
        </div>

        <dl className="mt-6 grid border-y border-linea sm:grid-cols-3 sm:divide-x sm:divide-linea">
          {SERVICIOS.map((s) => (
            <div key={s} className="py-4 sm:px-5 sm:first:pl-0">
              <dt className="capitalize">{s} <span className="text-sm normal-case text-roca-2">{horaTexto(HORARIOS[s][0])} a {horaTexto(HORARIOS[s][1])}</span></dt>
              <dd className="text-4xl font-bold tabular-nums">{r.totales[s]} <span className="text-base font-normal text-roca-2">de {r.dotacion}</span></dd>
            </div>
          ))}
        </dl>
        {r.fueraDeHorario > 0 && <p className="mt-3 text-sm font-medium text-mal">Registros fuera de horario: {r.fueraDeHorario}</p>}

        <h2 className="mt-10 text-lg font-semibold">Comidas por empresa</h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-lg text-left tabular-nums">
            <thead className="text-sm text-roca-2"><tr className="border-b border-roca-2">
              <th className="py-2 font-medium">Empresa</th><th className="text-right font-medium">Dotación</th>
              {SERVICIOS.map((s) => <th key={s} className="text-right font-medium capitalize">{s}</th>)}
              <th className="text-right font-medium">Total</th></tr></thead>
            <tbody>{r.porEmpresa.map((e) => (
              <tr key={e.empresa} className="border-b border-linea">
                <td className="py-3">{e.empresa}</td><td className="text-right">{e.dotacion}</td>
                {SERVICIOS.map((s) => <td key={s} className="text-right">{e[s]}</td>)}
                <td className="text-right font-semibold">{e.total}</td>
              </tr>))}</tbody>
          </table>
        </div>

        <h2 className="mt-10 text-lg font-semibold">Comidas por día, últimos 7 días</h2>
        <ul className="mt-3 space-y-2">
          {r.semana.map((s) => (
            <li key={s.fecha} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
              <span className="text-sm">{dia(s.fecha, { weekday: "short", day: "2-digit", month: "2-digit" })}</span>
              <span className="flex items-center gap-2">
                <span className="h-5 rounded-r bg-roca" style={{ width: `${(s.total / maximo) * 85}%` }} />
                <span className="text-sm tabular-nums">{s.total}</span>
              </span>
            </li>))}
        </ul>
      </main>
    </>
  );
}

export default function Tablero(props: { searchParams: Promise<{ fecha?: string | string[] }> }) {
  return <Suspense fallback={<Cargando />}><Contenido searchParams={props.searchParams} /></Suspense>;
}
