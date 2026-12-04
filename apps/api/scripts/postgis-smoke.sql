\set ON_ERROR_STOP on

CREATE EXTENSION IF NOT EXISTS postgis;

DO $$
DECLARE
  path geometry;
BEGIN
  path := ST_GeomFromText(
    'LINESTRING(-74.2239 -13.1588, -74.2200 -13.1560)',
    4326
  );

  IF ST_SRID(path) <> 4326 THEN
    RAISE EXCEPTION 'SRID inesperado: %', ST_SRID(path);
  END IF;

  IF ST_NPoints(path) <> 2 THEN
    RAISE EXCEPTION 'Número de puntos inesperado: %', ST_NPoints(path);
  END IF;

  IF NOT ST_IsValid(path) THEN
    RAISE EXCEPTION 'Geometría inválida';
  END IF;

  RAISE NOTICE 'PostGIS OK. GeoJSON: %', ST_AsGeoJSON(path);
END
$$;
