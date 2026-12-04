# RutaRikuy

**El paradero exacto, a la hora exacta.**

Prototipo académico de seguimiento de transporte público en Huamanga, Ayacucho. Una sola aplicación Android con tres roles: pasajero, conductor y administrador.

## Estado actual

El prototipo ya incluye:

- Mapa del pasajero con rutas, paraderos y unidades activas.
- Actualización de posiciones en tiempo real con Socket.IO.
- Login de conductor y administrador con JWT.
- Inicio y fin de recorrido del conductor con GPS en primer plano.
- Administración dentro de la app: unidades, rutas, paraderos y opiniones.
- Editor de recorrido y de paraderos tocando el mapa.
- Opiniones de pasajeros y espacio publicitario de demostración.

Verificado en el entorno de desarrollo:

- TypeScript estricto, ESLint y pruebas de API.
- CRUD administrativo probado contra PostgreSQL.
- Inicio de recorrido, ping por Socket.IO y difusión al pasajero probados con un script.
- Bundle Android generado correctamente.
- Pendiente: prueba visual en un teléfono físico con Expo Go.

## Stack

- **App:** React Native + Expo SDK 58 + TypeScript + Expo Router.
- **Mapas:** `react-native-maps` (incluido en Expo Go).
- **GPS:** Expo Location, solo con la app abierta.
- **Backend:** Node.js + Express + Socket.IO + Zod.
- **Base de datos:** PostgreSQL con consultas parametrizadas mediante `pg`.
- **Tiempo real:** Socket.IO.

No se usa PostGIS, Redis, panel web ni GPS en segundo plano en este prototipo.

## Requisitos

- Node.js 22.12 o superior.
- npm 11 o superior.
- Docker Desktop para la base local.
- Expo Go instalado en el teléfono Android.
- Teléfono y laptop en la misma red Wi-Fi o hotspot.

## Puesta en marcha

```powershell
npm install
npm run db:up
npm run db:setup
npm run dev:api
```

En otra terminal:

```powershell
npm run dev:mobile
```

Abre el código QR con Expo Go.

### Configurar el servidor en la app

En la pantalla de inicio, toca el ícono de servidor (arriba a la derecha) y escribe:

- **Emulador Android:** `http://10.0.2.2:3000`
- **Teléfono físico:** `http://IP-DE-TU-LAPTOP:3000`, por ejemplo `http://192.168.1.20:3000`

Puedes usar el botón **Probar conexión** antes de guardar. Si el teléfono no conecta:

1. Verifica que la API esté encendida en el puerto 3000.
2. Verifica que ambos dispositivos estén en la misma red.
3. Permite Node.js en el firewall de Windows para redes privadas.

## Credenciales de demostración

| Rol           | Usuario      | Contraseña     |
| ------------- | ------------ | -------------- |
| Administrador | `admin`      | `admin123`     |
| Conductor     | `conductor1` | `conductor123` |
| Conductor     | `conductor2` | `conductor123` |

Las rutas y unidades precargadas llevan el nombre **DEMO** para no presentarlas como información oficial.

## Guion de demostración

1. Entra como **Administrador**.
2. Crea una ruta, usa **Dibujar recorrido** y toca el mapa para agregar puntos.
3. En **Paraderos**, selecciona la ruta, toca el mapa y registra un paradero.
4. En **Unidades**, registra una unidad y asígnala a una ruta y a un conductor.
5. En el teléfono del conductor, entra con `conductor1` / `conductor123`.
6. Presiona **Iniciar recorrido** y mantén la app abierta.
7. En el otro teléfono, entra como **Pasajero** y observa la unidad en el mapa.
8. Al finalizar el recorrido, la unidad deja de aparecer como activa.
9. Envía una opinión desde la app del pasajero y revísala en el panel del administrador.

## Limitaciones del prototipo

- **GPS en primer plano:** si el conductor bloquea el teléfono o sale de la app, el envío se pausa. La pantalla se mantiene encendida mientras el conductor está en su panel.
- **Publicidad:** se muestra un espacio de demostración claramente identificado. AdMob real requiere un development build y una cuenta de AdMob.
- **Datos DEMO:** las rutas y paraderos precargados son ejemplos. El administrador puede crear los datos reales del piloto desde la app.
- **Autenticación simple:** JWT de 12 horas y sin refresh token. Es suficiente para el prototipo académico, no para producción.
- **Sin historial:** solo se guarda la última posición de cada recorrido.
- **Expo Go:** el prototipo está pensado para Expo Go. Un APK independiente requerirá configuración adicional de Google Maps.

## Estructura

```
apps/
  mobile/    App Android (Expo)
  api/       API REST, Socket.IO y acceso a PostgreSQL
docs/        Documentación de planificación
```

## Comandos

| Comando              | Descripción                        |
| -------------------- | ---------------------------------- |
| `npm run dev:api`    | API en desarrollo                  |
| `npm run dev:mobile` | Expo en modo desarrollo            |
| `npm run db:up`      | Levanta PostgreSQL en Docker       |
| `npm run db:setup`   | Crea tablas y carga datos DEMO     |
| `npm run typecheck`  | TypeScript en todos los workspaces |
| `npm run lint`       | ESLint                             |
| `npm run test`       | Pruebas de API                     |
| `npm run build`      | Build de API y paquete compartido  |
| `npm run format`     | Prettier                           |

## Documentación

- [Guía rápida para ejecutar en otra PC](docs/GUIA_RAPIDA.md)
- [Plan maestro](docs/00-plan-maestro.md)
- [Arquitectura](docs/01-arquitectura.md)
- [Diseño UI/UX](docs/02-ui-ux.md)
- [Seguridad](docs/03-seguridad.md)
- [Pruebas](docs/04-pruebas.md)
- [Datos del piloto](docs/05-datos-piloto.md)
- [Despliegue](docs/06-despliegue.md)
- [Spikes de Fase 0](docs/spikes/fase-0.md)
- [ADRs](docs/adr)

## Recursos de marca

El logotipo definitivo se coloca en:

```
apps/mobile/assets/brand/
```

Consulta [apps/mobile/assets/brand/README.md](apps/mobile/assets/brand/README.md) para nombres y tamaños. Mientras no exista el archivo final, la app usa el wordmark textual **RutaRikuy** y no inventa un logotipo.

## Nota sobre la documentación

La carpeta `docs/` conserva la planificación inicial del proyecto. El alcance implementado es el descrito en este README: aplicación Android única para tres roles, `react-native-maps`, PostgreSQL sin PostGIS y GPS en primer plano.

## Git

El proyecto está publicado en https://github.com/aldoyanasupoequivel-ux/RutaRikuy. La rama `main` contiene el prototipo actualizado.
