# ADR-0004: GPS con foreground service

**Estado:** aceptado para spike; pendiente de validación en dispositivos.

## Contexto

El conductor necesita compartir ubicación durante un recorrido, incluso con la pantalla apagada. Android impone restricciones de permisos, batería, servicios en segundo plano y políticas de Google Play.

## Decisión

- Usar Expo Location con `startLocationUpdatesAsync` y un `foregroundService` visible.
- Solicitar ubicación en primer plano y, para la prueba de pantalla apagada, ubicación en segundo plano.
- Iniciar la captura solo durante un recorrido activo.
- Detenerla al finalizar.
- Probar en dispositivos reales antes de prometer funcionamiento.

## Consecuencias

- Se requiere development build, no Expo Go.
- La notificación permanente es obligatoria y visible.
- Puede requerirse declaración de ubicación en segundo plano en Google Play.
- Algunos fabricantes pueden interrumpir el servicio; se documenta por dispositivo.
- Si el segundo plano no es confiable, el fallback es un piloto con la app visible y el teléfono montado, sujeto a aprobación.
