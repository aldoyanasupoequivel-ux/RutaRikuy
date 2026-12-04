# Despliegue y entornos

No se ha desplegado nada todavía. Este documento define el plan.

## 1. Entornos

| Entorno    | Base de datos                                    | API                   | App Android                  |
| ---------- | ------------------------------------------------ | --------------------- | ---------------------------- |
| Local      | Docker PostgreSQL/PostGIS en `localhost:5433`    | Express local         | Development build            |
| Staging    | Supabase (proyecto separado)                     | Render                | EAS preview / APK interno    |
| Producción | Supabase Pro o PostgreSQL gestionado con PostGIS | Render siempre activo | EAS production / Google Play |

Nunca se usan datos de producción en desarrollo.

## 2. Backend

- Proveedor recomendado: Render, instancia que no se duerme.
- Healthcheck en `/api/v1/health`.
- Variables de entorno validadas al arranque.
- CORS restringido.
- WebSockets soportados; verificar timeout del proxy.
- Migraciones ejecutadas de forma controlada, con respaldo previo.
- Logs estructurados y monitoreo de errores.

## 3. Base de datos

- Supabase con PostGIS y respaldos.
- Pooler de conexiones para Prisma.
- Índices GiST y BRIN definidos desde las migraciones.
- Retención de pings mediante tarea programada.
- Restauración de respaldo probada antes del piloto.
- Migraciones con estrategia expand/contract.

## 4. App Android

- EAS Build para APK de desarrollo y AAB de producción.
- EAS Submit o carga manual a Google Play Console.
- Pista interna primero; luego cerrada.
- Google Play Console: 25 USD pago único.
- Formulario de seguridad de datos y política de privacidad.
- Declaración de ubicación en segundo plano si se mantiene el permiso.
- Video o justificación del uso del foreground service si Play lo solicita.
- Ícono, splash y recursos de marca definitivos antes de la publicación.

## 5. CI/CD

- GitHub Actions en cada PR: formato, lint, typecheck, pruebas, build y PostGIS.
- Staging: despliegue automático desde la rama de integración, si se aprueba.
- Producción: despliegue manual con aprobación.
- App móvil: builds por etiqueta o ejecución manual; no en cada PR.
- No se hace push, merge ni despliegue sin autorización.

## 6. Secretos

- Variables de entorno del proveedor.
- GitHub Actions Secrets.
- Secretos de EAS.
- Nunca se versionan `.env`, keystores ni claves.
- Rotación documentada de JWT y credenciales de base de datos.

## 7. Respaldos y recuperación

- Respaldo diario en producción.
- Prueba de restauración antes del piloto.
- Retención definida por el proveedor.
- Runbook de rollback:
  1. Detener despliegue.
  2. Restaurar la versión anterior de la API.
  3. Restaurar la base de datos si la migración es incompatible.
  4. Verificar healthcheck y conexión de la app.
  5. Comunicar el incidente.

## 8. Costos aproximados

| Concepto     |                              Producción |
| ------------ | --------------------------------------: |
| Supabase Pro |                             ~25 USD/mes |
| Render API   |                            7–14 USD/mes |
| Dominio      |                           10–15 USD/año |
| Teselas      | 0–50+ USD/mes según proveedor y volumen |
| Google Play  |                       25 USD pago único |
| EAS          |                   0–99 USD/mes opcional |
| Monitoreo    |                            0–30 USD/mes |

Cifras referenciales; verificar precios y límites vigentes antes de contratar.

## 9. Checklist de release

- [ ] Datos reales cargados y validados.
- [ ] Pruebas de GPS en tres dispositivos.
- [ ] Pruebas de mapa con red móvil.
- [ ] Seguridad revisada.
- [ ] Rate limiting probado.
- [ ] Respaldos y restauración probados.
- [ ] Política de privacidad publicada.
- [ ] Iconos y splash definitivos.
- [ ] Firma de Android configurada.
- [ ] Pista interna de Play instalada.
- [ ] Monitoreo y alertas activos.
- [ ] Rollback documentado.
