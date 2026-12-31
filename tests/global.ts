import type { TestProject } from "vitest/node";
import { levantarMysql } from "../scripts/mysql-local";

export default async function preparar(proyecto: TestProject) {
  const { uri, detener } = await levantarMysql();
  proyecto.provide("uri", uri);
  return detener;
}
declare module "vitest" { export interface ProvidedContext { uri: string } }
