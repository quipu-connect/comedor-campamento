import { Formulario } from "./formulario";

export default function Login() {
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold">Comedor de campamento</h1>
      <p className="mt-1 text-roca-2">Ingresá para registrar comidas o ver el tablero.</p>
      <Formulario />
    </main>
  );
}
