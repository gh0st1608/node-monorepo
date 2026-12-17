# node-monorepo

Monorepo pnpm con una API y la librería que usa. Es un piloto del [DevOps Framework](https://github.com/solutionserj-tech/devops-framework): comprueba el CI centralizado con una ejecución por paquete.

| Paquete | Contenido |
|---|---|
| `packages/tasks` | Almacén de tareas en memoria, sin dependencias |
| `apps/api` | API HTTP sobre `packages/tasks`, con los mismos endpoints que [`node-api`](https://github.com/gh0st1608/node-api) |

## Desarrollo

Requiere Node.js 22 (`.nvmrc`) y pnpm 10.

```bash
pnpm install
pnpm run build
pnpm --filter @node-monorepo/api start   # puerto 3000, o el de la variable PORT
```

Cada paquete define `lint`, `build`, `test:unit` y `coverage`. Los de `apps/api` compilan antes `packages/tasks` (`build:deps`), porque en CI cada job parte de un checkout limpio.

## CI

`.github/workflows/ci.yml` solo llama al workflow central. Con `structure: monorepo` en `.devops/config.yml`, cada control se ejecuta en un job por paquete: `lint (apps/api)`, `lint (packages/tasks)`… La cobertura mínima (80 %) la fija el framework y se exige a cada paquete.

El workflow usa la versión exacta `@v0.4.0` del framework. El tag `@v1` llegará con `v1.0.0`.
