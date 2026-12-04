# ADR-0001: monorepositorio con npm workspaces

**Estado:** aceptado.

## Contexto

RutaRikuy necesita compartir contratos, tipos y configuración entre la app Android y la API. El alcance actual no incluye panel web. pnpm no estaba disponible en el entorno y agregar otra herramienta incrementa la fricción inicial con Expo.

## Decisión

Usar un monorepositorio con npm workspaces:

- `apps/mobile`
- `apps/api`
- `packages/shared`

npm es el gestor incluido con Node. Expo documenta compatibilidad con monorepos.

## Consecuencias

- Instalación y CI simples.
- Un solo lockfile.
- La app móvil todavía no importa `@rutarikuy/shared` para evitar problemas de Metro; se integrará cuando existan contratos estables.
- Si el proyecto crece, se puede evaluar Turborepo o pnpm sin cambiar la estructura.
