import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const ruta = (r: string) => fileURLToPath(new URL(r, import.meta.url));
export default defineConfig({
  resolve: { alias: { "server-only": ruta("./tests/vacio.ts"), "@": ruta("./src") } },
  test: {
    projects: [
      { extends: true, test: { name: "unidad", include: ["tests/unidad.test.ts"] } },
      { extends: true, test: { name: "base", include: ["tests/base.test.ts"], globalSetup: ["tests/global.ts"], testTimeout: 20000, hookTimeout: 60000 } },
    ],
  },
});
