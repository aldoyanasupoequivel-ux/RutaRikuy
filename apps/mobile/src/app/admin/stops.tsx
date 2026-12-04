import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, type MapPressEvent } from 'react-native-maps';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppTextInput } from '@/components/app-text-input';
import { LoadingView } from '@/components/loading-view';
import { OptionChips } from '@/components/option-chips';
import { ScreenHeader } from '@/components/screen-header';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { useRequireRole } from '@/lib/use-role-guard';
import type { AdminRoute, AdminStop } from '@/lib/types';

const HUAMANGA = {
  latitude: -13.1588,
  longitude: -74.2239,
  latitudeDelta: 0.028,
  longitudeDelta: 0.028,
};

type PendingPoint = {
  latitude: number;
  longitude: number;
};

export default function AdminStopsScreen() {
  const { isLoading } = useRequireRole('ADMIN');

  const mapRef = useRef<MapView | null>(null);
  const fitKeyRef = useRef<string | null>(null);
  const selectedRouteIdRef = useRef<string | null>(null);

  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [stops, setStops] = useState<AdminStop[]>([]);
  const [pendingPoint, setPendingPoint] = useState<PendingPoint | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedRoute = routes.find((route) => route.id === selectedRouteId) ?? null;

  const loadStops = useCallback(async (routeId: string) => {
    try {
      const response = await apiFetch<{ stops: AdminStop[] }>(
        `/api/v1/admin/stops?routeId=${routeId}`,
      );
      setStops(response.stops);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    }
  }, []);

  const loadRoutes = useCallback(async () => {
    try {
      const response = await apiFetch<{ routes: AdminRoute[] }>('/api/v1/admin/routes');
      setRoutes(response.routes);
      const nextRouteId = selectedRouteIdRef.current ?? response.routes[0]?.id ?? null;
      selectedRouteIdRef.current = nextRouteId;
      setSelectedRouteId(nextRouteId);

      if (nextRouteId) {
        await loadStops(nextRouteId);
      }

      setError(null);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [loadStops]);

  useFocusEffect(
    useCallback(() => {
      void loadRoutes();
    }, [loadRoutes]),
  );

  function handleSelectRoute(value: string) {
    selectedRouteIdRef.current = value;
    setSelectedRouteId(value);
    setPendingPoint(null);
    fitKeyRef.current = null;
    void loadStops(value);
  }

  useEffect(() => {
    if (!mapReady || !selectedRoute || !selectedRouteId) return;
    if (fitKeyRef.current === selectedRouteId) return;

    fitKeyRef.current = selectedRouteId;
    const coordinates = selectedRoute.path.map(([longitude, latitude]) => ({
      latitude,
      longitude,
    }));

    if (coordinates.length >= 2) {
      mapRef.current?.fitToCoordinates(coordinates, {
        edgePadding: { top: 60, right: 50, bottom: 60, left: 50 },
        animated: true,
      });
    }
  }, [mapReady, selectedRoute, selectedRouteId]);

  function handleMapPress(event: MapPressEvent) {
    setPendingPoint(event.nativeEvent.coordinate);
    setError(null);
    setSuccess(null);
  }

  async function addStop() {
    if (!selectedRouteId || !pendingPoint) {
      setError('Selecciona una ruta y toca el mapa para ubicar el paradero.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch('/api/v1/admin/stops', {
        method: 'POST',
        body: {
          routeId: selectedRouteId,
          name: name.trim(),
          code: code.trim() || undefined,
          latitude: pendingPoint.latitude,
          longitude: pendingPoint.longitude,
        },
      });
      setName('');
      setCode('');
      setPendingPoint(null);
      setSuccess('Paradero agregado.');
      await loadStops(selectedRouteId);
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(stop: AdminStop) {
    Alert.alert('Eliminar paradero', `¿Eliminar ${stop.name}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await apiFetch(`/api/v1/admin/stops/${stop.id}`, { method: 'DELETE' });
              if (selectedRouteId) await loadStops(selectedRouteId);
            } catch (deleteError) {
              setError(getErrorMessage(deleteError));
            }
          })();
        },
      },
    ]);
  }

  if (isLoading || loading) {
    return <LoadingView label="Cargando paraderos…" />;
  }

  return (
    <View style={styles.root}>
      <ScreenHeader subtitle="Toca el mapa para ubicar cada paradero" title="Paraderos" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppCard style={styles.routeCard}>
          <Text style={styles.cardTitle}>Ruta</Text>
          {routes.length === 0 ? (
            <Text style={styles.emptyText}>Primero crea una ruta.</Text>
          ) : (
            <OptionChips
              onSelect={handleSelectRoute}
              options={routes.map((route) => ({
                label: route.code,
                value: route.id,
                color: route.color,
              }))}
              selectedValue={selectedRouteId}
            />
          )}
        </AppCard>

        <View style={styles.mapCard}>
          <MapView
            initialRegion={HUAMANGA}
            onMapReady={() => setMapReady(true)}
            onPress={handleMapPress}
            ref={mapRef}
            style={StyleSheet.absoluteFill}
          >
            {selectedRoute && selectedRoute.path.length >= 2 ? (
              <Polyline
                coordinates={selectedRoute.path.map(([longitude, latitude]) => ({
                  latitude,
                  longitude,
                }))}
                strokeColor={selectedRoute.color}
                strokeWidth={4}
              />
            ) : null}

            {stops.map((stop) => (
              <Marker
                coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
                key={stop.id}
                title={stop.name}
              >
                <View style={styles.stopMarker}>
                  <Ionicons color={colors.white} name="flag" size={12} />
                </View>
              </Marker>
            ))}

            {pendingPoint ? (
              <Marker coordinate={pendingPoint} title="Nuevo paradero">
                <View style={styles.pendingMarker}>
                  <Ionicons color={colors.navy} name="location" size={16} />
                </View>
              </Marker>
            ) : null}
          </MapView>
          <View style={styles.mapHint}>
            <Ionicons color={colors.navy} name="hand-left-outline" size={16} />
            <Text style={styles.mapHintText}>Toca el mapa para marcar el paradero</Text>
          </View>
        </View>

        <AppCard style={styles.formCard}>
          <Text style={styles.cardTitle}>Nuevo paradero</Text>
          <Text style={styles.coordinates}>
            {pendingPoint
              ? `${pendingPoint.latitude.toFixed(6)}, ${pendingPoint.longitude.toFixed(6)}`
              : 'Sin ubicación seleccionada'}
          </Text>

          <AppTextInput
            label="Nombre"
            onChangeText={setName}
            placeholder="Paradero Mercado"
            value={name}
          />
          <AppTextInput
            autoCapitalize="characters"
            label="Código opcional"
            onChangeText={setCode}
            placeholder="P-04"
            value={code}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {success ? <Text style={styles.successText}>{success}</Text> : null}

          <AppButton
            disabled={saving || !pendingPoint || name.trim().length < 2}
            icon="add-circle-outline"
            label={saving ? 'Guardando…' : 'Agregar paradero'}
            onPress={() => void addStop()}
          />
        </AppCard>

        <Text style={styles.sectionTitle}>Paraderos de la ruta</Text>

        {stops.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>Esta ruta aún no tiene paraderos.</Text>
          </AppCard>
        ) : (
          <View style={styles.list}>
            {stops.map((stop) => (
              <AppCard key={stop.id}>
                <View style={styles.stopRow}>
                  <View style={styles.sequenceBadge}>
                    <Text style={styles.sequenceText}>{stop.sequence}</Text>
                  </View>
                  <View style={styles.stopTextBox}>
                    <Text style={styles.stopName}>{stop.name}</Text>
                    <Text style={styles.stopMeta}>
                      {stop.code ? `${stop.code} · ` : ''}
                      {stop.latitude.toFixed(5)}, {stop.longitude.toFixed(5)}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityLabel={`Eliminar ${stop.name}`}
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => confirmDelete(stop)}
                    style={({ pressed }) => [pressed && styles.pressed]}
                  >
                    <Ionicons color={colors.danger} name="trash-outline" size={20} />
                  </Pressable>
                </View>
              </AppCard>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  routeCard: {
    gap: spacing.md,
  },
  cardTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
  },
  mapCard: {
    height: 340,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  mapHint: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapHintText: {
    color: colors.navy,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
  },
  stopMarker: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.navy,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingMarker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.orange,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    gap: spacing.md,
  },
  coordinates: {
    color: colors.orangeDark,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 19,
  },
  successText: {
    color: colors.success,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.small,
  },
  sectionTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  list: {
    gap: spacing.md,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sequenceBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sequenceText: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.small,
  },
  stopTextBox: {
    flex: 1,
    gap: 2,
  },
  stopName: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.body,
  },
  stopMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.7,
  },
});
