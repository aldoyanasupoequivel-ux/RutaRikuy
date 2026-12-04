# Plan maestro de RutaRikuy

> **Nota:** este documento corresponde a una planificación anterior. El prototipo implementado se describe en el [README](../README.md): una sola app Android con tres roles, `react-native-maps`, PostgreSQL sin PostGIS y GPS en primer plano.

**Estado:** alcance aprobado con ajustes. Implementación en Fase 0.

**Cambios aprobados respecto al plan inicial:**

1. El MVP se orienta exclusivamente a **Android**.
2. Se excluye el panel administrativo web.
3. Se excluyen los mapas web.
4. La administración de datos maestros se realiza mediante **scripts de importación controlados**, no mediante interfaz web.
5. Se aplica un sistema visual con regla **60-30-10** y los colores institucionales.
6. Los recursos de marca se integran desde `apps/mobile/assets/brand/`.

## 1. Alcance del MVP Android

### Incluido

| Historia | Alcance Android                                                             |
| -------- | --------------------------------------------------------------------------- |
| HU-01    | Login del conductor, unidad asignada y ruta visible                         |
| HU-02    | Inicio de recorrido, permisos y envío periódico de GPS                      |
| HU-03    | Fin de recorrido y retiro de la unidad del mapa                             |
| HU-04    | Mapa con unidades activas, actualización en vivo y estado sin señal         |
| HU-05    | Rutas dibujadas sobre el mapa e identificables                              |
| HU-06    | Paraderos identificables y relacionados con rutas                           |
| HU-09    | Registro de unidades mediante importación controlada                        |
| HU-10    | Registro de rutas, geometría y paraderos mediante importación controlada    |
| HU-12    | Envío de opiniones desde la app y revisión administrativa por base de datos |
| HU-14    | Espacio publicitario no bloqueante con AdMob                                |

HU-09 y HU-10 conservan sus requisitos de datos, pero no tendrán interfaz administrativa en este MVP. La carga se hace con un script validado, con modo dry-run, respaldo previo y registro de auditoría.

### Excluido

- Panel administrativo web.
- Mapas web.
- Administración desde la app.
- Tiempo estimado de llegada.
- Suscripción de pago.
- Panel para empresas.
- iOS.
- Expansión a todas las rutas de Huamanga.
- Cualquier función no aprobada.

### Roles

- **Conductor:** autenticado, con unidad y ruta asignadas por importación.
- **Pasajero:** sin cuenta en el MVP; acceso de solo lectura a rutas, paraderos y unidades activas.
- **Administrador técnico:** rol de backend reservado para operaciones futuras; en la Fase 0 no existe panel ni aplicación administrativa.

## 2. Decisiones técnicas

| Área          | Decisión                                                      |
| ------------- | ------------------------------------------------------------- |
| Repositorio   | Monorepositorio con npm workspaces                            |
| Móvil         | React Native + Expo SDK 58 + TypeScript + Expo Router         |
| Mapas         | MapLibre React Native; fuente de teselas en evaluación        |
| GPS           | Expo Location con foreground service; prueba real obligatoria |
| Backend       | Node.js + Express + TypeScript + Zod + Socket.IO              |
| Base de datos | PostgreSQL 16 + PostGIS                                       |
| ORM           | Prisma con SQL parametrizado para geometrías                  |
| Tiempo real   | Socket.IO en una instancia para el piloto                     |
| Seguridad     | JWT corto + refresh rotativo + Argon2id + RBAC                |
| CI/CD         | GitHub Actions; despliegue manual a producción                |

Las decisiones detalladas están en [ADRs](adr).

## 3. Arquitectura resumida

```
App Android (conductor/pasajero)
  ├─ REST HTTPS → API Express
  ├─ Socket.IO WSS → API
  └─ teselas HTTPS → proveedor de mapas

API Express + Socket.IO
  ├─ PostgreSQL + PostGIS
  ├─ validación Zod
  └─ autenticación y autorización

Importación de datos del piloto
  └─ script validado → PostgreSQL
```

No existe panel web ni mapa web en este alcance. Ver [arquitectura](01-arquitectura.md).

## 4. Modelo de datos resumido

Entidades obligatorias: usuarios, roles, empresas, conductores, unidades, rutas, paraderos, recorridos, ubicaciones GPS, opiniones y configuración de anuncios.

Reglas clave:

- Geometrías en SRID 4326.
- Un solo recorrido activo por unidad y por conductor.
- Las unidades visibles deben tener recorrido activo y ping fresco (≤ 30 s).
- Los pings GPS crudos se conservan 7 días por defecto.
- Las opiniones y la auditoría tienen retención documentada.
- No se expone historial de ubicaciones al pasajero.

## 5. API y tiempo real resumidos

- REST base: `/api/v1`.
- Autenticación de conductores mediante JWT corto y refresh rotativo.
- Pasajeros sin login para lectura pública limitada.
- Eventos Socket.IO: suscripción a ruta, snapshot, ubicación, unidad sin señal y estado de recorrido.
- Solo el conductor autenticado puede emitir ubicaciones de su recorrido.
- Validación compartida entre REST y sockets.

Ver [seguridad](03-seguridad.md) y [pruebas](04-pruebas.md).

## 6. Fases de construcción

### Fase 0 — Fundación y spikes

**Objetivo:** preparar el repositorio y reducir los riesgos de GPS y mapas antes de construir el núcleo.

**Tareas**

- Monorepositorio, TypeScript, lint, formato, CI y documentación.
- PostgreSQL/PostGIS local.
- API base con healthcheck y controles iniciales.
- Sistema visual 60-30-10.
- Pantalla Android de inicio y herramientas de Fase 0.
- Spike de mapa con MapLibre.
- Spike de GPS en primer y segundo plano con foreground service.
- Spike de PostGIS.

**Entregables:** repositorio funcional, app base, API base, documentación y resultados de spikes.

**Pruebas:** instalación limpia, typecheck, lint, pruebas de API, build, PostGIS, mapa y GPS en dispositivo real.

**Criterios de aceptación:** CI verde; PostGIS verificado; mapa renderizado en Android; comportamiento de GPS en pantalla apagada documentado con evidencia; limitaciones registradas.

**Dependencias:** dispositivo Android real, Android Studio y cuentas necesarias.

### Fase 1 — Backend, base de datos y autenticación

**Objetivo:** construir el núcleo seguro de la API.

**Tareas**

- Esquema Prisma/PostGIS y migraciones.
- Roles, usuarios, conductores, refresh tokens y auditoría.
- Login, renovación, logout y cambio obligatorio de contraseña.
- Middleware de autorización, rate limiting y validación.
- Pruebas de autenticación y autorización.

**Criterios de aceptación:** matriz de roles probada; tokens expirados, alterados y reutilizados rechazados; rutas de conductor protegidas; sin secretos en el repositorio.

### Fase 2 — Datos maestros e importación del piloto

**Objetivo:** cargar la operación real sin panel administrativo.

**Tareas**

- Script de importación de empresas, conductores, unidades, rutas, paraderos y relaciones ruta-paradero.
- Formato JSON/GeoJSON documentado.
- Validación de geometría, SRID, orden de paraderos y claves únicas.
- Modo dry-run, respaldo y auditoría.
- Carga de datos reales de una o dos rutas.

**Criterios de aceptación:** datos reales cargados; importación idempotente; errores claros; ninguna coordenada inventada.

### Fase 3 — App del conductor y GPS

**Objetivo:** transmitir ubicación real asociada a un recorrido.

**Tareas**

- Login, asignación, inicio y fin de recorrido.
- Permisos, foreground service y cola offline.
- Envío por Socket.IO y fallback REST.
- Recuperación tras reinicio y bloqueo de recorridos duplicados.
- Pruebas en al menos tres dispositivos Android.

**Criterios de aceptación:** recorrido real de 60 minutos; pings válidos; unidad desaparece al finalizar; errores y reconexión controlados; batería y cortes documentados.

### Fase 4 — App del pasajero y mapa en vivo

**Objetivo:** visualizar rutas, paraderos y unidades activas.

**Tareas**

- Capas de rutas y paraderos.
- Suscripción a ruta, snapshot y actualizaciones incrementales.
- Estados activo/sin señal y cálculo de frescura.
- Reconexión y estados vacíos.
- Pruebas de latencia y carga básica.

**Criterios de aceptación:** actualización sin recarga; p95 ≤ 3 s; ninguna posición antigua mostrada como actual; mapa usable en gama media.

### Fase 5 — Opiniones y publicidad

**Objetivo:** completar HU-12 y HU-14.

**Tareas**

- Formulario de opiniones con rate limit.
- Revisión administrativa por base de datos o script.
- AdMob con IDs de prueba y configuración remota.
- Verificación de que los anuncios no bloquean el mapa ni el recorrido.

**Criterios de aceptación:** opiniones almacenadas y limitadas; anuncios no bloqueantes; solo anuncios de prueba en desarrollo.

### Fase 6 — Endurecimiento y despliegue

**Objetivo:** preparar el piloto controlado.

**Tareas**

- Revisión de seguridad y pruebas de abuso.
- Prueba de carga.
- Staging, respaldos, monitoreo y rollback.
- Build firmado y pista interna de Google Play.
- Declaración de permisos de ubicación y política de privacidad.

**Criterios de aceptación:** checklist de seguridad aprobado; restauración probada; release interno instalable; rollback documentado.

### Fase 7 — Piloto en campo

**Objetivo:** validar con rutas y unidades reales.

**Tareas**

- Capacitación de conductores.
- Pruebas en horarios reales y conectividad variable.
- Monitoreo, incidentes y correcciones.
- Informe de métricas y decisión go/no-go.

**Criterios de aceptación:** indicadores acordados documentados; incidentes críticos resueltos; decisión de continuidad.

## 7. Riesgos principales

| Riesgo                               | Mitigación                                                                               |
| ------------------------------------ | ---------------------------------------------------------------------------------------- |
| GPS limitado por Android u OEM       | Spike temprano, foreground service, pruebas en dispositivos reales, fallback documentado |
| Rechazo de Google Play por ubicación | Permisos mínimos, declaración correcta, pista interna primero                            |
| Rutas y paraderos inexistentes       | Levantamiento de campo; no inventar datos                                                |
| Conductores no participan            | Capacitación, monitoreo y soporte                                                        |
| Pérdida de conectividad              | Cola local, reintentos, estado sin señal                                                 |
| Posiciones obsoletas                 | Frescura en servidor y cliente; umbral de 30 s                                           |
| Costos de teselas                    | Evaluación MapTiler/OpenFreeMap/Protomaps antes del piloto                               |
| Prisma + PostGIS                     | SQL parametrizado y migraciones explícitas                                               |
| Socket.IO a escala                   | Una instancia en el piloto; Redis adapter después                                        |
| Fuga de coordenadas                  | RBAC, solo última posición activa, sin historial público                                 |

## 8. Decisiones pendientes de confirmar

1. Confirmar que la importación por script sustituye al panel administrativo durante el piloto.
2. Proveedor definitivo de teselas y presupuesto.
3. Comportamiento de unidades sin señal: solo estado, sin última coordenada (recomendado).
4. Retención de pings GPS: 7 días por defecto.
5. Fecha límite, horas semanales y responsables de los datos del piloto.
6. Recursos definitivos del logotipo.
7. MFA para administradores, si se mantiene el rol en el backend.

Las decisiones pendientes no bloquean la Fase 0, salvo la disponibilidad de dispositivos Android para los spikes.
