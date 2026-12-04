# ADR-0002: MVP Android-only sin panel administrativo

**Estado:** aceptado.

## Contexto

El objetivo inmediato es validar el seguimiento de transporte público en Huamanga con una app Android. El panel administrativo web y los mapas web añaden superficie, tiempo y riesgo antes de validar el núcleo.

## Decisión

1. El MVP se limita a Android.
2. No se construye panel administrativo web ni versiones web del mapa.
3. La carga de empresas, rutas, paraderos, unidades y conductores se hace con un script de importación validado.
4. La revisión de opiniones se realiza por base de datos o script operativo.
5. Un panel administrativo puede evaluarse como alcance futuro, con aprobación explícita.

## Consecuencias

- Menor tiempo de construcción y menos superficie de ataque.
- La operación depende de un procedimiento técnico para cargar datos.
- El script requiere dry-run, validación, respaldo y auditoría.
- La app móvil conserva el rol ADMIN en el backend para futuras extensiones, pero no expone una interfaz administrativa.
