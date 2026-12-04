# ADR-0005: Prisma con PostGIS y SQL parametrizado

**Estado:** aceptado para el MVP.

## Contexto

Se requiere PostgreSQL con PostGIS. Prisma no modela de forma nativa los tipos `geometry` de PostGIS.

## Decisión

- Usar Prisma para el modelo relacional y las migraciones.
- Declarar geometrías como `Unsupported("geometry(...)")`.
- Usar SQL parametrizado con `ST_AsGeoJSON`, `ST_IsValid`, `ST_SRID` y funciones espaciales.
- Escribir las migraciones espaciales explícitamente.

## Consecuencias

- El CRUD relacional sigue siendo productivo.
- Las consultas espaciales requieren SQL controlado y pruebas de integración.
- Si la complejidad espacial crece, se evaluará Drizzle u otra alternativa con soporte nativo.
- No se aceptan interpolaciones de cadenas en SQL.
