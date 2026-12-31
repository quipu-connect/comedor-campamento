import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const derivar = (clave: string, sal: Buffer) =>
  new Promise<Buffer>((ok, mal) => scrypt(clave, sal, 64, (e, k) => (e ? mal(e) : ok(k))));

export async function hashear(clave: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await derivar(clave, sal)).toString("hex")}`;
}

export async function verificar(clave: string, guardado: string): Promise<boolean> {
  const [sal, hash] = guardado.split(":");
  if (!sal || !hash) return false;
  const esperado = Buffer.from(hash, "hex");
  const real = await derivar(clave, Buffer.from(sal, "hex"));
  return esperado.length === real.length && timingSafeEqual(esperado, real);
}
