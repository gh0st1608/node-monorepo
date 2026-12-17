import { defineConfig } from "vitest/config";

/** Configuración común: cada paquete la ejecuta desde su carpeta con `--config ../../vitest.config.ts --root .`. */
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Punto de entrada: solo abre el puerto y gestiona las señales.
      exclude: ["src/server.ts"],
      // json-summary es el reporte que lee el framework para aplicar el umbral.
      reporter: ["text", "json-summary"],
    },
  },
});
