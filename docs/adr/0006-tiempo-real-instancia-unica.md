# ADR-0006: Socket.IO en una instancia para el piloto

**Estado:** aceptado para el MVP.

## Contexto

El piloto maneja un número reducido de unidades y pasajeros. Escalar Socket.IO horizontalmente requiere un adaptador compartido y sesiones pegajosas, lo que agrega infraestructura y complejidad.

## Decisión

- Usar una sola instancia de API con Socket.IO.
- Mantener la última posición en memoria y persistir de forma controlada.
- Usar salas por ruta.
- Documentar Redis adapter y sticky sessions como evolución.

## Consecuencias

- Simplicidad operativa para el piloto.
- La instancia no debe dormirse ni reiniciarse sin recuperar el estado desde la base.
- Si se escala horizontalmente, se requiere Redis y pruebas de difusión.
- La carga se prueba antes del piloto con 30 unidades y 200 lectores simulados.
