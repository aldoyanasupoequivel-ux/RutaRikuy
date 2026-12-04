# Arquitectura de RutaRikuy

## 1. Vista general

```
┌──────────────────────────────┐
│ App Android                  │
│ Conductor / Pasajero         │
│ Expo + React Native          │
└───────┬──────────────┬───────┘
        │ HTTPS REST   │ WSS Socket.IO
        ▼              ▼
┌──────────────────────────────┐        ┌─────────────────────────┐
│ API Express + Socket.IO      │───────►│ PostgreSQL + PostGIS    │
│ Node.js + TypeScript + Zod   │ SQL    │ Supabase / Render       │
└───────▲──────────────┬───────┘        └─────────────────────────┘
        │              │
        │              │ HTTPS (teselas)
        │              ▼
        │      ┌─────────────────────────┐
        │      │ MapLibre + proveedor    │
        │      │ de teselas / OSM        │
        │      └─────────────────────────┘
        │
┌───────┴──────────────────────┐
│ Script de importación        │
│ Datos reales del piloto      │
└──────────────────────────────┘
```

No hay panel web ni mapas web en este alcance. La importación de datos es una herramienta operativa de línea de comandos, no una interfaz de usuario.

## 2. Módulos

### 2.1 App Android

- **Conductor:** login, asignación, permisos, inicio/fin de recorrido, captura GPS, cola local y envío.
- **Pasajero:** mapa, rutas, paraderos, unidades activas, frescura, opiniones y publicidad.
- **Navegación:** Expo Router.
- **Persistencia local:** SecureStore para tokens; almacenamiento local acotado para la cola de ubicaciones.

Una sola aplicación Android con experiencias separadas por rol después del login. El pasajero no requiere cuenta en el MVP.

### 2.2 API

- REST para autenticación, datos maestros, recorridos, opiniones y configuración.
- Socket.IO para suscripción a rutas y emisión de pings del conductor.
- Validación Zod en REST y eventos.
- Autorización por rol y por propiedad del recurso.
- Manejo centralizado de errores y logs con identificador de petición.

### 2.3 Base de datos

- PostgreSQL con PostGIS.
- Prisma para el modelo relacional.
- SQL parametrizado para geometrías y consultas espaciales.
- Retención limitada de pings crudos.
- Índices GiST en rutas y paraderos; BRIN en pings por fecha.

### 2.4 Importación de datos

Script de línea de comandos ejecutado por un operador autorizado. Carga empresas, conductores, unidades, rutas, paraderos y asignaciones desde JSON/GeoJSON validado. No acepta datos de entrada sin validar y no se ejecuta en producción sin respaldo.

## 3. Flujo del conductor

```
Login → asignación → POST /driver/trips → activar foreground service
→ ping GPS cada ~5 s → Socket.IO → validación
→ última posición en memoria + persistencia controlada
→ difusión a la sala de la ruta
→ POST /driver/trips/:id/end → detener servicio → evento offline
```

### Reglas del recorrido

- Solo puede existir un recorrido activo por unidad y por conductor.
- El conductor solo puede emitir para su recorrido activo.
- La unidad y la ruta se derivan de la asignación; el cliente no puede inventarlas.
- El cierre es idempotente.
- Un recorrido sin pings durante 10–15 minutos se cierra automáticamente.

## 4. Flujo del pasajero

```
Abrir app → REST rutas/paraderos → conectar socket
→ suscribirse a ruta → recibir snapshot
→ unit:location / unit:offline → actualizar marcadores sin recargar
```

### Frescura

- Unidad activa: recorrido activo y último ping ≤ 30 s.
- Sin señal: sin ping dentro del umbral. No se muestra una posición antigua como actual.
- La decisión de frescura se calcula en servidor y se refuerza en cliente con el reloj del servidor.

## 5. Flujo de datos del GPS

1. La app solicita permiso de ubicación en primer plano.
2. Para la prueba de pantalla apagada solicita el permiso de ubicación en segundo plano.
3. Inicia un foreground service con notificación visible.
4. Captura ubicación cada ~5 segundos o 10 metros.
5. Envía al backend por Socket.IO con ack.
6. Si falla la conexión, guarda una cola acotada y reintenta.
7. El backend valida recorrido, propiedad, coordenadas, precisión, timestamps y saltos.
8. Actualiza la última posición en memoria y persiste de forma controlada.
9. Difunde solo la última posición a la sala de la ruta.
10. Si no hay pings, emite `unit:offline` y deja de mostrar la unidad como activa.

## 6. Comunicación en tiempo real

- Salas por ruta: `route:{routeId}`.
- Conductores autenticados; pasajeros con conexión de solo lectura limitada.
- Solo DRIVER puede emitir `driver:location`.
- El servidor valida el payload y la propiedad del recorrido.
- La instancia única del MVP mantiene el estado vivo en memoria.
- El escalado horizontal requerirá Redis adapter, sticky sessions y pruebas de carga; no forma parte del MVP.

## 7. Clasificación de datos

| Tipo            | Datos                                                       | Persistencia                  |
| --------------- | ----------------------------------------------------------- | ----------------------------- |
| Maestros        | Usuarios, empresas, conductores, unidades, rutas, paraderos | Permanente                    |
| Última posición | Latitud, longitud, precisión, timestamp                     | Memoria + columnas de `trips` |
| Pings crudos    | Muestras GPS                                                | 7 días por defecto            |
| Recorridos      | Inicio, fin, unidad, conductor, ruta                        | Permanente                    |
| Opiniones       | Mensaje y contacto opcional                                 | Según política de privacidad  |
| Auditoría       | Acciones sensibles                                          | 180 días inicialmente         |
| Público         | Unidades activas, rutas y paraderos                         | Solo lectura                  |

## 8. Privacidad

- El pasajero ve el código público de la unidad, no la identidad del conductor.
- No se expone historial de coordenadas.
- Las coordenadas de una unidad inactiva no se publican.
- La ubicación del conductor se trata como dato personal y requiere aviso y consentimiento.
- Se aplica minimización y retención limitada.

## 9. Monorepositorio

Se usa npm workspaces por compatibilidad con Expo y por ser el gestor disponible en el entorno. La estructura permite compartir esquemas Zod y tipos en la Fase 1. La app Android no importa todavía el paquete compartido para evitar fricción de Metro; se integrará cuando existan contratos reales.

## 10. Evolución prevista

- Redis adapter para Socket.IO.
- Almacenamiento de última posición en Redis.
- Panel administrativo, si se aprueba como alcance nuevo.
- Proveedor de teselas propio con Protomaps.
- Historia de recorridos y ETA, solo con aprobación de alcance.
