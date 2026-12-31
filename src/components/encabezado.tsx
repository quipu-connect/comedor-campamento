import Link from "next/link";
import { accionSalir } from "@/app/acciones";
import type { Usuario } from "@/lib/usuarios";

export function Encabezado({ usuario }: { usuario: Usuario }) {
  return (
    <header className="bg-roca text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <span className="font-semibold">Comedor de campamento</span>
        <nav className="flex gap-4 text-sm">
          {usuario.rol === "supervisor" && <Link className="py-2 underline-offset-4 hover:underline" href="/">Tablero</Link>}
          <Link className="py-2 underline-offset-4 hover:underline" href="/ingreso">Ingreso</Link>
        </nav>
        <form action={accionSalir} className="ml-auto flex items-center gap-3 text-sm">
          <span className="text-white/75">{usuario.nombre}</span>
          <button className="rounded border border-white/40 px-3 py-2 hover:bg-white/10">Salir</button>
        </form>
      </div>
    </header>
  );
}

export function Cargando() {
  return <p role="status" className="mx-auto max-w-5xl px-4 py-10 text-roca-2">Cargando…</p>;
}
