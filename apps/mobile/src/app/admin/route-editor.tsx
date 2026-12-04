import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, type MapPressEvent } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { LoadingView } from '@/components/loading-view';
import { ScreenHeader } from '@/components/screen-header';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { useRequireRole } from '@/lib/use-role-guard';
import type { AdminRoute } from '@/lib/types';

const HUAMANGA = {
  latitude: -13.1588,
  longitude: -74.2239,
  latitudeDelta: 0.028,
  longitudeDelta: 0.028,
};

type Point = [number, number];

export default function RouteEditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const { isLoading } = useRequireRole('ADMIN');

  const mapRef = useRef<MapView | null>(null);
  const fittedRef = useRef(false);

  const [route, setRoute] = useState<AdminRoute | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const response = await apiFetch<{ routes: AdminRoute[] }>('/api/v1/admin/routes');
        const found = response.routes.find((item) => item.id === params.id) ?? null;

        if (!active) return;

        setRoute(found);
        setPoints(found?.path ?? []);

        if (!found) {
          setError('No se encontró la ruta.');
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.id]);

  useEffect(() => {
    if (!mapReady || fittedRef.current || points.length < 2) return;

    fittedRef.current = true;
    mapRef.current?.fitToCoordinates(
      points.map(([longitude, latitude]) => ({ latitude, longitude })),
      {
        edgePadding: { top: 80, right: 60, bottom: 220, left: 60 },
        animated: true,
      },
    );
  }, [mapReady, points]);

  function handleMapPress(event: MapPressEvent) {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setPoints((current) => [...current, [longitude, latitude]]);
    setError(null);
  }

  async function save() {
    if (!route) return;

    if (points.length < 2) {
      setError('Agrega al menos dos puntos para guardar el recorrido.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await apiFetch(`/api/v1/admin/routes/${route.id}/path`, {
        method: 'PUT',
        body: { path: points },
      });
      router.back();
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || loading) {
    return <LoadingView label="Abriendo editor de ruta…" />;
  }

  if (!route) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Editor de ruta" />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error ?? 'Ruta no encontrada.'}</Text>
          <AppButton label="Volver" onPress={() => router.back()} variant="ghost" />
        </View>
      </View>
    );
  }

  const coordinates = points.map(([longitude, latitude]) => ({ latitude, longitude }));

  return (
    <View style={styles.root}>
      <ScreenHeader subtitle={route.name} title={`Trazar ${route.code}`} />
      <View style={styles.mapWrap}>
        <MapView
          initialRegion={HUAMANGA}
          onMapReady={() => setMapReady(true)}
          onPress={handleMapPress}
          ref={mapRef}
          style={StyleSheet.absoluteFill}
        >
          {coordinates.length >= 2 ? (
            <Polyline coordinates={coordinates} strokeColor={route.color} strokeWidth={5} />
          ) : null}

          {coordinates.map((coordinate, index) => (
            <Marker
              coordinate={coordinate}
              key={`${coordinate.latitude}-${coordinate.longitude}-${index}`}
            >
              <View style={styles.point}>
                <Text style={styles.pointText}>{index + 1}</Text>
              </View>
            </Marker>
          ))}
        </MapView>

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleBox}>
              <Text style={styles.eyebrow}>TOCA EL MAPA</Text>
              <Text style={styles.sheetTitle}>{points.length} puntos en el trazado</Text>
              <Text style={styles.sheetHint}>
                Agrega puntos en orden. El recorrido se guarda como una línea.
              </Text>
            </View>
            <View style={styles.pointCount}>
              <Ionicons color={colors.orange} name="location" size={18} />
              <Text style={styles.pointCountText}>{points.length}</Text>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.row}>
            <AppButton
              disabled={points.length === 0 || saving}
              label="Deshacer"
              onPress={() => setPoints((current) => current.slice(0, -1))}
              style={styles.flex}
              variant="ghost"
            />
            <AppButton
              disabled={points.length === 0 || saving}
              label="Limpiar"
              onPress={() => setPoints([])}
              style={styles.flex}
              variant="ghost"
            />
          </View>

          <AppButton
            disabled={saving || points.length < 2}
            icon="save-outline"
            label={saving ? 'Guardando…' : 'Guardar recorrido'}
            onPress={() => void save()}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  mapWrap: {
    flex: 1,
  },
  point: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.orange,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: 10,
  },
  sheet: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
    elevation: 8,
    shadowColor: colors.navy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sheetTitleBox: {
    flex: 1,
  },
  eyebrow: {
    color: colors.orangeDark,
    fontFamily: fontFamilies.extraBold,
    fontSize: 9,
    letterSpacing: 1.1,
  },
  sheetTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
    marginTop: 2,
  },
  sheetHint: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 17,
    marginTop: 3,
  },
  pointCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.orangeSoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    alignSelf: 'flex-start',
  },
  pointCountText: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.small,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  errorText: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 19,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
});
