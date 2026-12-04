# Spikes de Fase 0

**Estado:** verificación local completada; pruebas de dispositivo pendientes.

## 1. Objetivo

Reducir los riesgos técnicos antes de construir el núcleo:

- ¿MapLibre renderiza en un Android real con el build actual?
- ¿El foreground service mantiene la captura GPS con la pantalla apagada?
- ¿Cuánto afecta la batería y qué fabricantes interrumpen el servicio?
- ¿Prisma/PostGIS cubre las operaciones necesarias?
- ¿La base del stack y el CI son reproducibles?

## 2. Verificado localmente

| Comprobación                   | Resultado                       |
| ------------------------------ | ------------------------------- |
| Instalación limpia con npm     | Aprobada                        |
| Expo Doctor                    | 20/20                           |
| TypeScript                     | Aprobado en API, móvil y shared |
| Lint                           | Aprobado                        |
| Pruebas de API                 | 3/3                             |
| Build de API y shared          | Aprobado                        |
| PostgreSQL + PostGIS           | PostGIS 3.4.3 operativo         |
| Geometría LineString SRID 4326 | Válida y exportable a GeoJSON   |

### Comandos ejecutados

```powershell
npm install
npm run typecheck
npm run lint
npm run test
npm run build
npx expo-doctor
npm run db:up
```

La base local se expone en el puerto **5433**. El contenedor `postgis/postgis:16-3.4` emite un mensaje de error benigno durante su inicialización al cargar extensiones repetidas; el estado final es `healthy` y la extensión `postgis` está disponible. Se comprobó con:

```powershell
docker compose exec -T db psql -U rutarikuy -d rutarikuy -c "SELECT postgis_full_version();"
docker compose cp apps/api/scripts/postgis-smoke.sql db:/tmp/postgis-smoke.sql
docker compose exec -T db psql -U rutarikuy -d rutarikuy -v ON_ERROR_STOP=1 -f /tmp/postgis-smoke.sql
```

Resultado del smoke test:

```
NOTICE: PostGIS OK. GeoJSON: {"type":"LineString","coordinates":[[-74.2239,-13.1588],[-74.22,-13.156]]}
```

Las coordenadas del smoke test son solo una geometría de prueba técnica, no datos de una ruta real.

## 3. Pendiente en dispositivo real

### Intento de build nativo local

Se intentó compilar el APK debug con Gradle en Windows. La compilación avanzó 13 minutos y falló en el C++ de `react-native-reanimated` con:

```
ninja: error: mkdir(.../node_modules/react-native-reanimated/Common/NativeView/react/renderer/components/rnreanimated): No such file or directory
```

La causa más probable es el límite de ruta de Windows (`MAX_PATH`), no un error del código de RutaRikuy. El bundle JavaScript de Android sí se generó correctamente (2.7 MB). Opciones para desbloquear el APK:

1. Mover o clonar el repositorio a una ruta corta, por ejemplo `C:\dev\rutarikuy`, y reintentar.
2. Habilitar rutas largas de Windows (`LongPathsEnabled`) y reintentar.
3. Compilar con EAS Build en la nube.

El build nativo queda pendiente y no se declara aprobado.

### Spike A — Mapa

1. Compilar e instalar: `npm run android -w @rutarikuy/mobile`.
2. Abrir **Herramientas Fase 0 → Mapa**.
3. Verificar carga de teselas, encuadre de Huamanga, zoom y atribución.
4. Probar con Wi-Fi y datos móviles.
5. Registrar tiempo de primera carga y comportamiento sin red.

### Spike B — GPS

1. Abrir **Herramientas Fase 0 → GPS**.
2. Conceder ubicación en primer plano.
3. Ejecutar la prueba de primer plano durante 10 minutos.
4. Conceder “Permitir todo el tiempo” para la prueba de pantalla apagada.
5. Iniciar la prueba de segundo plano, bloquear el teléfono y dejarlo 30 minutos.
6. Verificar la notificación permanente.
7. Repetir en al menos tres dispositivos y dos fabricantes.
8. Registrar batería, huecos, errores y comportamiento tras cerrar la app.

**No se declara que el GPS en segundo plano funciona hasta completar esta prueba.**

## 4. Resultados por dispositivo

Completar una fila por dispositivo.

| Campo                         | Dispositivo 1 | Dispositivo 2 | Dispositivo 3 |
| ----------------------------- | ------------- | ------------- | ------------- |
| Fabricante y modelo           |               |               |               |
| Versión de Android            |               |               |               |
| Duración de la prueba         |               |               |               |
| Muestras primer plano         |               |               |               |
| Muestras pantalla apagada     |               |               |               |
| Hueco máximo                  |               |               |               |
| Precisión promedio            |               |               |               |
| Batería consumida             |               |               |               |
| Notificación visible          |               |               |               |
| Continuó con pantalla apagada |               |               |               |
| Continuó tras cerrar la app   |               |               |               |
| Errores                       |               |               |               |
| Ubicación simulada detectada  |               |               |               |

## 5. Criterios go/no-go

### Mapa

- Renderiza en un Android real.
- No bloquea la app si falla la red.
- La atribución es visible.
- El rendimiento es aceptable en gama media.

### GPS

- Captura continua con pantalla apagada durante al menos 30 minutos en los dispositivos probados.
- La notificación permanece visible.
- Los huecos son explicables y no destruyen la utilidad del piloto.
- El consumo de batería es aceptable para un turno.
- Se documenta el comportamiento por fabricante.

Si el segundo plano no es confiable, la alternativa es un piloto con la aplicación visible y el teléfono montado. Esa decisión requiere aprobación.

## 6. Decisiones pendientes

- Proveedor definitivo de teselas.
- Permiso de ubicación en segundo plano y declaración de Google Play.
- Estrategia de persistencia local de la cola GPS.
- Frecuencia de captura definitiva.
- Umbral de frescura y cierre automático de recorrido.

## 7. Limitaciones conocidas

- Expo Go no es compatible.
- La captura de Fase 0 guarda muestras en memoria; no valida persistencia tras muerte del proceso.
- La fuente de teselas actual es de evaluación.
- No se ha probado en dispositivos físicos desde este entorno de desarrollo.
- El proyecto no se ha publicado en Google Play.
