# Seguridad de RutaRikuy

La seguridad es un requisito del MVP, no una tarea de última hora. Este documento registra controles implementados, controles planificados y pruebas exigidas.

## 1. Estado en Fase 0

Implementado en la API base:

- Variables de entorno validadas con Zod al arranque.
- `helmet` para cabeceras de seguridad.
- CORS con lista explícita de orígenes; las peticiones sin `Origin` (app móvil) se permiten, los navegadores no autorizados se rechazan.
- Límite de cuerpo JSON (`100kb` por defecto).
- `x-powered-by` deshabilitado.
- Identificador de petición seguro y uniforme.
- Manejo centralizado de errores sin stack traces en producción.
- Logs estructurados con redacción de autorización, cookies y tokens.
- Secretos fuera del repositorio; se versiona únicamente `.env.example`.
- Dependencias auditadas; ver riesgos aceptados.

Todavía no existe autenticación ni base de datos conectada. No se considera que la API esté protegida por completo.

## 2. Controles planificados

### Autenticación

- Contraseñas con **Argon2id**.
- Access token JWT de 10–15 minutos.
- Refresh token rotativo, almacenado solo como hash, con detección de reutilización y revocación por familia.
- Panel web descartado; en móvil el refresh se guarda en `expo-secure-store`.
- Bloqueo progresivo y rate limit en login.
- Cambio obligatorio de contraseña inicial del conductor.
- MFA para administradores solo si se aprueba; no se implementa por iniciativa propia.

### Autorización

- Roles `DRIVER` y `ADMIN` en backend.
- Verificación de propiedad: un conductor solo inicia, opera y cierra su recorrido.
- Un conductor solo emite ubicaciones de la unidad asignada.
- Endpoints administrativos, si existen en el futuro, protegidos por rol y auditoría.
- Sin confianza en identificadores enviados por el cliente: unidad y ruta se derivan del servidor.

### Validación

- Zod en cuerpos, parámetros, query strings y eventos Socket.IO.
- Coordenadas dentro de un bounding box configurable de Huamanga.
- Precisión mínima y timestamps dentro de una ventana tolerable.
- Rechazo de saltos imposibles y de pings fuera de orden.
- Geometrías con SRID 4326, `ST_IsValid` y número mínimo de puntos.
- Límites de longitud en opiniones y campos de texto.
- SQL con Prisma o consultas parametrizadas; nunca concatenación de SQL.

### Rate limiting

| Superficie           | Regla inicial propuesta           |
| -------------------- | --------------------------------- |
| API global           | 100 req/min por IP                |
| Login                | 5 intentos/15 min por cuenta + IP |
| Opiniones            | 3 por hora por IP/dispositivo     |
| Conexiones Socket.IO | 20/min por IP                     |
| Pings de conductor   | Máximo 1 cada 2 s por recorrido   |
| Suscripciones        | Máximo de salas por socket        |

Los valores se ajustan con pruebas y se documentan.

### Socket.IO

- Handshake con JWT para conductores y administradores.
- Pasajeros: conexión de solo lectura, limitada y sin datos históricos.
- Solo `DRIVER` puede emitir `driver:location`.
- Validación del `tripId`, unidad y ruta en servidor.
- Salas por ruta; sin acceso a datos administrativos.
- Límite de payload y desconexión ante abuso.
- No se confía en eventos del cliente para cerrar recorridos sin verificación.

### Privacidad de ubicaciones

- El pasajero solo recibe la última posición de unidades con recorrido activo y ping fresco.
- No se expone el historial de coordenadas.
- No se expone la identidad del conductor.
- Las unidades sin señal dejan de mostrar coordenadas.
- Los pings crudos se conservan 7 días por defecto.
- La retención se implementa con una tarea programada y se prueba.
- La ubicación del conductor se trata como dato personal: aviso, consentimiento y finalidad limitada.

### XSS, CSRF e inyección

- API JSON; el panel web está fuera de alcance.
- La app renderiza texto, no HTML.
- Las opiniones se almacenan y muestran como texto plano.
- Si en el futuro se agrega panel web: CSP, cookies `HttpOnly/Secure/SameSite`, CSRF de doble envío y escape de salida.
- Prisma y SQL parametrizado para evitar inyección.

### Registro y auditoría

Eventos mínimos:

- Login exitoso y fallido.
- Cambio de contraseña.
- Inicio y fin de recorrido.
- Importación de datos del piloto.
- Revisión de opiniones.
- Acciones administrativas futuras.

No se registran tokens, contraseñas ni coordenadas completas en logs generales.

## 3. Amenazas y mitigaciones

| Amenaza                         | Mitigación                                                              |
| ------------------------------- | ----------------------------------------------------------------------- |
| Robo de token                   | Access corto, refresh rotativo, SecureStore, revocación                 |
| IDOR sobre recorridos           | Verificación de propiedad en cada operación                             |
| Ping falso de otro conductor    | Validación de rol, unidad y recorrido activo                            |
| Suplantación de GPS             | Marca `mocked`, validación de saltos; no se promete detección perfecta  |
| Abuso de sockets                | Autenticación, rate limit, payload máximo, solo lectura para pasajeros  |
| Fuga de coordenadas             | Solo última posición activa; sin historial; sin identidad del conductor |
| Inyección SQL                   | Prisma + SQL parametrizado                                              |
| XSS en opiniones                | Texto plano; sin HTML                                                   |
| Fuerza bruta                    | Rate limit, bloqueo progresivo, Argon2id                                |
| Dependencia vulnerable          | Auditoría y revisión antes del piloto                                   |
| Configuración insegura          | Variables validadas, CORS explícito, Helmet, errores uniformes          |
| Importación de datos maliciosos | Script validado, dry-run, respaldo y revisión                           |

## 4. Pruebas de seguridad obligatorias

- Matriz de autorización por rol y por recurso.
- Token alterado, expirado y refresh reutilizado.
- Fuerza bruta y rate limiting.
- CORS permitido/denegado.
- Payloads inválidos en REST y Socket.IO.
- Emisión de ubicación con recorrido ajeno.
- Suscripción a sala no autorizada.
- Inyección de SQL y caracteres especiales en opiniones.
- Intento de XSS almacenado.
- Escaneo base OWASP ZAP sobre la API.
- Revisión de dependencias y secretos.
- Verificación de que no se filtran coordenadas en endpoints públicos.

## 5. Gestión de secretos

- `.env` no se versiona.
- `.env.example` solo contiene valores de desarrollo no sensibles.
- Secretos de producción en el proveedor de despliegue y GitHub Actions Secrets.
- Rotación de claves JWT documentada.
- No se registran secretos en logs ni en reportes de error.
- Escaneo de secretos antes de publicar.

## 6. Riesgos aceptados y pendientes

- **4 vulnerabilidades moderadas de npm** en `minimatch` a través de `@expo/fingerprint` (herramienta de desarrollo de Expo). El arreglo automático degrada Expo a SDK 52 y no es aceptable. Se monitorea una actualización compatible antes del piloto.
- **GPS en segundo plano:** depende de Android y del fabricante. No se promete funcionamiento universal sin pruebas reales.
- **Play Store:** los permisos de ubicación requieren declaración, política de privacidad y posible revisión. Puede retrasar la publicación.
- **Sin MFA administrativo:** el panel web está fuera de alcance; si se agrega, MFA debe evaluarse antes.
- **Spam en opiniones anónimas:** se mitiga con rate limit; si resulta insuficiente, se revisa el requisito de cuenta.

## 7. Marco legal y privacidad

En Perú, la ubicación de una persona es dato personal bajo la Ley N.º 29733. Antes del piloto se requiere:

- Política de privacidad publicada.
- Aviso de finalidad y retención.
- Consentimiento informado del conductor participante.
- Canal para ejercer derechos de acceso, corrección y cancelación.
- Definición del responsable del tratamiento.
- Revisión legal antes de producción.

Este documento no constituye asesoría legal.
