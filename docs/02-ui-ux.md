# Sistema de diseño UI/UX de RutaRikuy

## 1. Principios

1. **Claridad antes que decoración:** el pasajero debe entender en segundos dónde está su ruta y si una unidad está transmitiendo.
2. **Confianza:** los estados del GPS deben ser honestos. Nunca mostrar una posición antigua como actual.
3. **Marca consistente:** azul marino, naranja y blanco, con jerarquía y proporción controladas.
4. **Accesibilidad:** contraste, tamaños táctiles, etiquetas para lectores de pantalla y estados que no dependan solo del color.
5. **Una sola app Android:** conductor y pasajero comparten lenguaje visual, pero tienen flujos distintos después del login.

## 2. Regla 60-30-10

La proporción se aplica por pantalla, no por componente aislado.

| Proporción | Color                                                     | Uso                                                                   |
| ---------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| 60 %       | Blanco y neutros claros (`#FFFFFF`, `#F5F7FA`, `#EDF2F8`) | Fondos, tarjetas, superficies, base del mapa                          |
| 30 %       | Azul marino (`#102B4E`)                                   | Encabezados, barras, texto principal, bloques de marca, navegación    |
| 10 %       | Naranja (`#F58220`)                                       | Botón principal, marcador activo, selección, énfasis y acciones clave |

Ejemplo en la pantalla de inicio:

- Fondo y tarjetas: blanco/neutro (60 %).
- Hero, títulos y bloque de estado: azul marino (30 %).
- Botón principal, línea de ruta y acentos: naranja (10 %).

El naranja no se usa como fondo extenso. No se usa texto blanco sobre naranja para texto normal porque no cumple contraste suficiente. El botón principal usa **fondo naranja con texto azul marino**. El botón secundario usa **fondo azul marino con texto blanco**.

## 3. Paleta y tokens

Archivo fuente: `apps/mobile/src/constants/theme.ts`.

| Token        | Valor     | Uso                                         |
| ------------ | --------- | ------------------------------------------- |
| `navy`       | `#102B4E` | Identidad, texto, encabezados               |
| `navyDeep`   | `#0A1D35` | Superficies oscuras                         |
| `navySoft`   | `#E6EDF6` | Fondos suaves, iconos                       |
| `orange`     | `#F58220` | Acción primaria y ubicación activa          |
| `orangeSoft` | `#FFF0E2` | Fondos de énfasis                           |
| `orangeDark` | `#9A4A09` | Texto naranja accesible sobre fondos claros |
| `background` | `#F5F7FA` | Fondo general                               |
| `surface`    | `#FFFFFF` | Tarjetas y hojas                            |
| `text`       | `#102B4E` | Texto principal                             |
| `textMuted`  | `#56677C` | Texto secundario                            |
| `border`     | `#D7E1EC` | Bordes y separadores                        |
| `success`    | `#157347` | Confirmaciones puntuales                    |
| `danger`     | `#B42318` | Errores y acciones destructivas             |
| `offline`    | `#6B7A8D` | Sin señal                                   |

Los colores semánticos se usan de forma puntual; no reemplazan la paleta institucional.

## 4. Tipografía

- Familia: **Nunito**, sans-serif redondeada.
- Títulos: `Nunito_800ExtraBold`.
- Subtítulos y botones: `Nunito_700Bold` o `Nunito_600SemiBold`.
- Cuerpo: `Nunito_400Regular`.
- Tamaños base: 38 (display), 28 (H1), 22 (H2), 18 (H3), 16 (cuerpo), 14 (small), 12 (caption).
- Interlineado generoso en párrafos (21–24 px).
- No usar textos menores a 12 px para información esencial.

## 5. Espaciado, radios y sombras

- Escala: 4, 8, 12, 16, 24, 32, 48.
- Radios: 10, 14, 20, 28 y píldora 999.
- Tarjetas: borde suave, radio 20 y sombra discreta.
- Márgenes laterales móviles: 24 px en inicio; 16 px en pantallas densas.
- Tamaño táctil mínimo: 44 × 44 px.

## 6. Componentes base

| Componente              | Uso                                                         |
| ----------------------- | ----------------------------------------------------------- |
| `BrandWordmark`         | Marca textual mientras no exista logotipo definitivo        |
| `AppButton`             | Primario, secundario y fantasma; estados disabled y pressed |
| `AppCard`               | Contenedor de información y formularios                     |
| `StatusPill`            | Estado activo, pendiente o sin señal                        |
| `ScreenHeader`          | Encabezado azul marino con navegación de retorno            |
| Tarjetas de herramienta | Accesos a los spikes de Fase 0                              |

Los componentes están en `apps/mobile/src/components/`.

## 7. Pantallas previstas

### 7.1 Inicio

- Hero azul marino con eslogan y marca.
- Presentación de las experiencias de pasajero y conductor.
- Estado del proyecto por fases.
- Acceso a herramientas de desarrollo.

### 7.2 Conductor (fases posteriores)

- Login con credenciales provistas por el operador.
- Selección de unidad asignada.
- Panel de recorrido con estado GPS visible: activo, esperando señal, sin permiso, error.
- Botón principal para iniciar o finalizar.
- Nunca ocultar que el recorrido está transmitiendo.

### 7.3 Pasajero (fases posteriores)

- Mapa a pantalla completa con encabezado flotante azul marino.
- Selector de ruta.
- Marcadores naranjas para unidades activas.
- Unidad sin señal representada como estado, sin última coordenada.
- Leyenda clara y hora de última actualización.
- Hoja inferior con rutas, paraderos y acceso a opiniones.

### 7.4 Opiniones

- Formulario corto con categoría y mensaje.
- Contacto opcional.
- Confirmación clara y sin promesas de respuesta inmediata.
- Rate limit visible como mensaje amable, no como error técnico.

### 7.5 Publicidad

- Banner solo en pantallas secundarias (opiniones, información).
- Nunca sobre el mapa, sobre el botón de inicio/fin de recorrido ni bloqueando contenido.
- Anuncios de prueba en desarrollo.
- La app debe seguir siendo usable si un anuncio no carga.

## 8. Diseño del mapa

- La base del mapa ocupa la mayor superficie (60 %).
- El azul marino se usa en el encabezado, la hoja inferior y el texto.
- El naranja identifica unidades activas y acciones.
- Unidades sin señal: gris/azul apagado o solo texto; nunca una posición antigua como actual.
- Mostrar hora de última actualización.
- La atribución de OpenStreetMap y del proveedor de teselas debe permanecer visible.
- Evitar controles flotantes que tapen marcadores.

## 9. Accesibilidad

- Contraste mínimo AA para texto.
- Naranja con texto azul marino, no blanco.
- No transmitir estado solo por color: acompañar con texto e icono.
- Etiquetas `accessibilityLabel` en botones e iconos relevantes.
- Soporte de escalado de fuente; evitar alturas fijas que corten texto.
- Navegación por teclado no aplica a Android, pero sí el foco y el orden de lectura del lector de pantalla.
- Evitar animaciones indispensables para comprender el estado.

## 10. Marca y logotipo

Los archivos definitivos se colocan en:

```
apps/mobile/assets/brand/
```

La app usa actualmente un wordmark de texto. No se ha creado un logotipo nuevo. Cuando existan los archivos, se configurarán el ícono de Android, el splash, el ícono de notificación y los wordmarks claro/oscuro. Ver el README de esa carpeta.

## 11. Lo que no se debe hacer

- Usar naranja como fondo de pantallas completas.
- Usar blanco sobre naranja para texto normal.
- Inventar un logotipo o alterar la paleta.
- Mostrar una unidad sin señal como activa.
- Cubrir el mapa o el botón de recorrido con publicidad.
- Introducir rojo/verde como colores principales de marca.
- Usar íconos sin etiqueta cuando su significado no sea evidente.
