# Datos reales del piloto

## 1. Regla principal

No se inventan rutas, paraderos, unidades ni coordenadas. Los datos de demostración, si existen, deben estar marcados como ficticios y no pueden presentarse como operación real.

El piloto necesita datos verificados de una o dos rutas de Huamanga.

## 2. Fuentes posibles

1. Municipalidad Provincial de Huamanga o área de transporte.
2. Empresas de transporte que operan las rutas.
3. Levantamiento de campo con GPS y validación en mapa.
4. Combinación de fuente oficial y verificación de campo.

Cada dato debe tener una fuente y una fecha de actualización.

## 3. Datos requeridos

### Empresas

- Nombre.
- Contacto operativo.
- Estado activo/inactivo.

### Rutas

- Código único.
- Nombre comercial.
- Color de identificación.
- Descripción.
- Geometría del recorrido (`LineString`, SRID 4326).
- Sentido o variante si corresponde.
- Estado activo.

### Paraderos

- Código o identificador.
- Nombre.
- Coordenada (`Point`, SRID 4326).
- Descripción o referencia.
- Orden dentro de la ruta.
- Estado activo.

### Unidades

- Código público (por ejemplo, el identificador que verá el pasajero).
- Placa.
- Empresa.
- Ruta asignada.
- Conductor asignado.
- Estado.

### Conductores

- Nombre visible para operación.
- Usuario de acceso.
- Contraseña temporal entregada de forma segura.
- Empresa.
- Unidad asignada.

### Configuración del piloto

- Ruta(s) habilitada(s).
- Fecha de inicio.
- Responsable operativo.
- Canal de soporte.
- Política de retención aceptada.

## 4. Formato propuesto

La importación se implementará en la Fase 2. El formato será JSON para maestros y GeoJSON para geometrías. Ejemplo **ilustrativo** de estructura, no de datos reales:

```json
{
  "company": { "name": "<nombre real>" },
  "route": {
    "code": "<código>",
    "name": "<nombre>",
    "color": "#F58220",
    "geometry": {
      "type": "LineString",
      "coordinates": [
        ["<longitud>", "<latitud>"],
        ["<longitud>", "<latitud>"]
      ]
    }
  },
  "stops": [
    {
      "code": "<código>",
      "name": "<nombre>",
      "longitude": "<longitud>",
      "latitude": "<latitud>",
      "sequence": 1
    }
  ],
  "units": [
    {
      "publicCode": "<código público>",
      "plate": "<placa>",
      "driverUsername": "<usuario>"
    }
  ]
}
```

El script real rechazará cadenas donde se esperan números. Esta plantilla solo comunica la forma del dato.

## 5. Validaciones obligatorias

- SRID 4326.
- Geometría válida (`ST_IsValid`).
- Al menos dos puntos en la ruta.
- Coordenadas dentro del área de Huamanga, con margen configurable.
- Paraderos razonablemente cercanos a la ruta (advertencia o error según el caso).
- Códigos y placas únicos.
- Orden de paraderos sin duplicados para una misma ruta.
- Conductores con una sola unidad asignada.
- Unidades con una sola ruta en el piloto.
- Fechas y versiones registradas.

## 6. Proceso de importación

1. Recibir los archivos del responsable de datos.
2. Validar el formato y las reglas.
3. Ejecutar en modo dry-run.
4. Revisar el resumen: filas válidas, errores y advertencias.
5. Crear un respaldo de la base de datos.
6. Ejecutar la importación en staging.
7. Verificar rutas y paraderos en el mapa.
8. Ejecutar en producción con autorización.
9. Registrar auditoría de la operación.
10. Confirmar que un segundo intento no duplica datos.

## 7. Datos de desarrollo

Si se necesitan datos para pruebas locales, deben:

- Ser claramente ficticios.
- Usar nombres como `RUTA DEMO` y no presentarse como operación real.
- Vivir solo en un seed de desarrollo.
- No mezclarse con la base de datos de producción.

## 8. Privacidad y responsabilidades

- El conductor debe conocer qué se comparte y durante qué horario.
- La ubicación solo se transmite durante un recorrido activo.
- Los pasajeros no ven la identidad del conductor.
- Los datos de contacto de la empresa no se publican sin autorización.
- El responsable de los datos del piloto debe estar definido antes de cargarlos.

## 9. Información pendiente

- Quién entrega los datos.
- Fecha de entrega.
- Rutas exactas del piloto.
- Cantidad de unidades y conductores.
- Autorización de las empresas.
- Responsable de validar los paraderos en campo.
