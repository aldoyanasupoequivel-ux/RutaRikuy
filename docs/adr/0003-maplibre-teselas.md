# ADR-0003: MapLibre y teselas vectoriales

**Estado:** aceptado para evaluación.

## Contexto

Se necesita un mapa Android con rutas, paraderos y unidades en tiempo real, sin depender de Google Maps. MapLibre es un renderizador abierto que requiere una fuente de teselas.

## Decisión

- Usar `@maplibre/maplibre-react-native`.
- Para el spike usar OpenFreeMap como fuente de evaluación.
- Antes del piloto decidir entre MapTiler, OpenFreeMap o teselas propias con Protomaps.
- Mantener la atribución de OpenStreetMap y del proveedor.

## Consecuencias

- Es necesario un development build; Expo Go no funciona.
- La clave o URL del proveedor debe configurarse por entorno.
- El costo y los límites del proveedor se miden antes de producción.
- La fuente de evaluación no se presenta como decisión definitiva.
