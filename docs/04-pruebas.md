# Estrategia de pruebas

## 1. Principio

Una funcionalidad no se declara terminada porque compile. Debe tener pruebas automatizadas cuando sea posible y evidencia de uso real cuando dependa de GPS, mapas, conectividad o permisos de Android.

## 2. Estado verificado en Fase 0

| Verificación            | Comando                | Resultado                                  |
| ----------------------- | ---------------------- | ------------------------------------------ |
| Formato                 | `npm run format:check` | Pendiente de ejecución final               |
| Lint                    | `npm run lint`         | Aprobado                                   |
| Typecheck               | `npm run typecheck`    | Aprobado en API, móvil y shared            |
| Pruebas de API          | `npm run test`         | 3/3 aprobadas                              |
| Build                   | `npm run build`        | API y shared aprobados                     |
| Expo Doctor             | `npx expo-doctor`      | 20/20 comprobaciones                       |
| PostGIS local           | script SQL             | PostGIS 3.4.3, LineString SRID 4326 válida |
| Mapa en Android real    | manual                 | Pendiente                                  |
| GPS en dispositivo real | manual                 | Pendiente                                  |

No hay pruebas de dispositivo porque requieren Android Studio, un development build y un teléfono con GPS.

## 3. Pirámide de pruebas

### Unitarias

- Esquemas Zod compartidos.
- Reglas de frescura y validación de pings.
- Utilidades de autorización.
- Cálculos de estado de recorrido.

Herramienta: Vitest.

### Integración de API

- Endpoints con Supertest.
- Base de datos PostgreSQL/PostGIS en CI.
- Autenticación, refresh y autorización.
- Recorridos y pings.
- Rate limiting y errores.

Herramienta: Vitest + Supertest + PostgreSQL/PostGIS.

### Tiempo real

- Handshake y autorización de Socket.IO.
- Suscripción a salas.
- Emisión de ubicación autorizada y rechazo de la no autorizada.
- Snapshot, difusión y `unit:offline`.
- Cliente `socket.io-client` en pruebas.

### Seguridad

- Matriz de roles y propiedad de recursos.
- JWT alterado, expirado y refresh reutilizado.
- CORS.
- Payloads inválidos.
- Fuerza bruta.
- XSS/inyección en opiniones.
- Escaneo ZAP.
- Revisión de dependencias y secretos.

### Móvil

- Lógica de cola y estado con React Native Testing Library.
- Pruebas de navegación y renderizado de componentes.
- Smoke test E2E con Maestro en Android.
- Pruebas manuales en dispositivos reales para GPS, permisos, mapas y batería.

### Carga

- k6 o script Node con 30 unidades simuladas enviando pings cada 5 segundos.
- 200 clientes de solo lectura suscritos a rutas.
- Medición de latencia p95, CPU, memoria y reconexiones.
- Objetivo del piloto: propagación p95 ≤ 3 segundos.

## 4. Protocolo de prueba de GPS en dispositivo real

### Dispositivos mínimos

- Tres teléfonos Android de gama baja, media y alta.
- Al menos dos fabricantes distintos (por ejemplo, Samsung, Xiaomi, Motorola).
- Android 10 o superior; idealmente incluir Android 14/15/16.
- Batería inicial superior al 80 %.
- Datos móviles o Wi-Fi estable, más una prueba con pérdida de red.

### Preparación

1. Instalar el development build con `npm run android -w @rutarikuy/mobile`.
2. Conceder ubicación en primer plano y, para la prueba de pantalla apagada, “Permitir todo el tiempo”.
3. Desactivar el ahorro de batería agresivo solo si el fabricante lo exige; registrar el cambio.
4. Iniciar la prueba desde **Herramientas Fase 0 → GPS**.
5. Verificar que no haya ubicaciones simuladas activas.

### Prueba A: primer plano

- Iniciar captura en primer plano.
- Caminar o viajar durante 10 minutos.
- Registrar muestras, precisión y errores.
- Verificar que la pantalla muestre coordenadas reales.

### Prueba B: pantalla apagada

- Iniciar la captura en segundo plano.
- Bloquear el teléfono y dejarlo 30 minutos.
- Verificar la notificación permanente.
- Al volver, revisar la cantidad de muestras y su continuidad.
- Registrar huecos mayores a 60 segundos.

### Prueba C: pérdida de red

- Activar modo avión durante 2–3 minutos.
- Desactivarlo.
- Verificar que la captura continúe y que la cola se vacíe en la fase de implementación.
- En Fase 0 se valida la captura, no la persistencia definitiva.

### Prueba D: cierre de la app

- Cerrar la app desde recientes.
- Verificar si el servicio y la captura continúan.
- Registrar el comportamiento por fabricante.
- No se promete que el sistema sobreviva a todos los cierres.

### Métricas a registrar

| Métrica                       | Valor |
| ----------------------------- | ----- |
| Fabricante y modelo           |       |
| Versión de Android            |       |
| Duración                      |       |
| Muestras recibidas            |       |
| Hueco máximo                  |       |
| Precisión promedio            |       |
| Batería consumida             |       |
| Notificación visible          | Sí/No |
| Continuó con pantalla apagada | Sí/No |
| Continuó tras cerrar la app   | Sí/No |
| Errores                       |       |
| Ubicación simulada detectada  | Sí/No |

La plantilla de resultados está en [spikes/fase-0.md](spikes/fase-0.md).

## 5. Protocolo de prueba de mapa

- Abrir **Herramientas Fase 0 → Mapa** en el mismo build.
- Verificar carga de teselas, zoom, paneo y atribución.
- Confirmar que el centro corresponde a Huamanga.
- Probar con Wi-Fi y datos móviles.
- Medir tiempo de primera carga y consumo de datos aproximado.
- Revisar que la app no se bloquee si el proveedor de teselas falla.
- La fuente actual es de evaluación; la decisión final se toma antes del piloto.

## 6. Pruebas de seguridad y API

Se ejecutarán en la Fase 1 y se repetirán antes del piloto:

- Matriz de autorización completa.
- Acceso a recorridos de otro conductor.
- Emisión de ubicación con token de pasajero.
- Suscripción a eventos administrativos.
- Inyección SQL y XSS.
- CORS de origen no autorizado.
- Rate limiting.
- Fuerza bruta de login.
- Revisión de logs para confirmar que no contienen secretos.
- `npm audit`.
- OWASP ZAP baseline.

## 7. Integración continua

GitHub Actions ejecuta:

1. `npm ci`.
2. `npm run format:check`.
3. `npm run lint`.
4. `npm run typecheck`.
5. `npm run test`.
6. `npm run build`.
7. Smoke test de PostGIS con un contenedor de servicio.

La compilación nativa de Android no se ejecuta en cada PR por costo y tiempo. Se hará en un flujo manual o por etiqueta en fases posteriores.

## 8. Evidencia requerida antes del piloto

- Resultados de GPS en al menos tres dispositivos.
- Capturas o notas con fecha, modelo y versión de Android.
- Medición de batería y huecos.
- Prueba de mapa con red móvil.
- Suite de seguridad aprobada.
- Prueba de carga básica.
- Restauración de respaldo.
- Build firmado e instalado desde pista interna.
