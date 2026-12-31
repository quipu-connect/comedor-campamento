import type { TestProject } from "vitest/node";
import { levantarMysql } from "../scripts/mysql-local";

export default async function preparar(proyecto: TestProject) {
  // `npm run nube` corre estas mismas pruebas contra TiDB Cloud.
  if (process.env.BASE_DE_PRUEBAS) return void proyecto.provide("uri", process.env.BASE_DE_PRUEBAS);
  const { uri, detener } = await levantarMysql();
  proyecto.provide("uri", uri);
  return detener;
}
declare module "vitest" { export interface ProvidedContext { uri: string } }
