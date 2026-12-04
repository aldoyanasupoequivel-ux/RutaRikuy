import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { io, type Socket } from 'socket.io-client';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { BrandWordmark } from '@/components/brand-wordmark';
import { LoadingView } from '@/components/loading-view';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { getApiUrl } from '@/lib/config';
import type { ActiveUnit, Route, Stop } from '@/lib/types';

const HUAMANGA = {
  latitude: -13.1588,
  longitude: -74.2239,
  latitudeDelta: 0.035,
  longitudeDelta: 0.035,
};

const STALE_AFTER_MS = 30000;

type SocketOffline = {
  unitId: string;
};

type UserLocation = {
  latitude: number;
  longitude: number;
};

export default function PassengerMapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const [routes, setRoutes] = useState<Route[]>([]);
  const [units, setUnits] = useState<ActiveUnit[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState('ALL');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [focusedStop, setFocusedStop] = useState<Stop | null>(null);
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [now, setNow] = useState(0);

  const loadMapData = useCallback(async () => {
    setError(null);
    try {
      const [routesResponse, unitsResponse] = await Promise.all([
        apiFetch<{ routes: Route[] }>('/api/v1/routes'),
        apiFetch<{ units: ActiveUnit[] }>('/api/v1/units/active'),
      ]);
      setRoutes(routesResponse.routes);
      setUnits(unitsResponse.units);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMapData();
    }, [loadMapData]),
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const socket = io(getApiUrl(), {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      void loadMapData();
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('unit:update', (unit: ActiveUnit) => {
      setUnits((current) => [...current.filter((item) => item.unitId !== unit.unitId), unit]);
    });
    socket.on('unit:offline', (payload: SocketOffline) => {
      setUnits((current) => current.filter((item) => item.unitId !== payload.unitId));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [loadMapData]);

  const freshUnits = useMemo(
    () =>
      units.filter((unit) => {
        if (now === 0) return true;
        const age = now - new Date(unit.lastPingAt).getTime();
        return Number.isFinite(age) && age < STALE_AFTER_MS;
      }),
    [units, now],
  );

  const selectedRoute = routes.find((route) => route.id === selectedRouteId) ?? null;

  const visibleRoutes = selectedRoute ? [selectedRoute] : routes;
  const visibleUnits = selectedRoute
    ? freshUnits.filter((unit) => unit.routeId === selectedRoute.id)
    : freshUnits;
  const selectedUnit = selectedUnitId
    ? (visibleUnits.find((unit) => unit.unitId === selectedUnitId) ?? null)
    : null;

  const lastUpdateLabel = (() => {
    if (visibleUnits.length === 0) {
      return selectedRoute ? 'Sin unidades en esta ruta' : 'Sin unidades transmitiendo';
    }
    if (now === 0) return 'Actualizado recientemente';
    const latest = Math.max(...visibleUnits.map((unit) => new Date(unit.lastPingAt).getTime()));
    const seconds = Math.max(0, Math.round((now - latest) / 1000));
    return seconds <= 2 ? 'Actualizado hace instantes' : `Actualizado hace ${seconds} s`;
  })();

  function unitFreshness(lastPingAt: string) {
    if (now === 0) return 'actualizado ahora';
    const seconds = Math.max(0, Math.round((now - new Date(lastPingAt).getTime()) / 1000));
    return seconds <= 2 ? 'actualizado ahora' : `actualizado hace ${seconds} s`;
  }

  function fitToRoute(routeId: string) {
    if (routeId === 'ALL') {
      mapRef.current?.animateToRegion(HUAMANGA, 450);
      return;
    }

    const route = routes.find((item) => item.id === routeId);
    const points = route?.path.map(([longitude, latitude]) => ({ latitude, longitude })) ?? [];

    if (points.length >= 2) {
      mapRef.current?.fitToCoordinates(points, {
        edgePadding: { top: 150, right: 50, bottom: 360, left: 50 },
        animated: true,
      });
    }
  }

  function handleSelectRoute(value: string) {
    setSelectedRouteId(value);
    setSelectedUnitId(null);
    setFocusedStop(null);
    setRouteModalOpen(false);
    requestAnimationFrame(() => fitToRoute(value));
  }

  function focusStop(stop: Stop) {
    setFocusedStop(stop);
    mapRef.current?.animateToRegion(
      {
        latitude: stop.latitude,
        longitude: stop.longitude,
        latitudeDelta: 0.009,
        longitudeDelta: 0.009,
      },
      500,
    );
  }

  async function locateMe() {
    setLocating(true);
    setError(null);

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        Alert.alert('Ubicación apagada', 'Activa la ubicación del teléfono para verte en el mapa.');
        return;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert(
          'Permiso denegado',
          'Concede permiso de ubicación para centrar el mapa en tu posición.',
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coordinate = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      setUserLocation(coordinate);
      mapRef.current?.animateToRegion(
        {
          ...coordinate,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        600,
      );
    } catch {
      setError('No se pudo obtener tu ubicación. Intenta nuevamente.');
    } finally {
      setLocating(false);
    }
  }

  if (loading) {
    return <LoadingView label="Cargando mapa y rutas…" />;
  }

  return (
    <View style={styles.root}>
      <MapView
        initialRegion={HUAMANGA}
        ref={mapRef}
        showsCompass={false}
        showsMyLocationButton={false}
        style={StyleSheet.absoluteFill}
      >
        {visibleRoutes.map((route) => {
          const coordinates = route.path.map(([longitude, latitude]) => ({
            latitude,
            longitude,
          }));

          return coordinates.length >= 2 ? (
            <Polyline
              coordinates={coordinates}
              key={route.id}
              strokeColor={route.color}
              strokeWidth={5}
            />
          ) : null;
        })}

        {visibleRoutes.flatMap((route) =>
          route.stops.map((stop) => (
            <Marker
              coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
              description={route.name}
              key={stop.id}
              onPress={() => setFocusedStop(stop)}
              title={stop.name}
            >
              <View
                style={[styles.stopMarker, focusedStop?.id === stop.id && styles.stopMarkerFocused]}
              >
                <View style={styles.stopDot} />
              </View>
            </Marker>
          )),
        )}

        {visibleUnits.map((unit) => (
          <Marker
            coordinate={{ latitude: unit.latitude, longitude: unit.longitude }}
            description={`${unit.routeName} · ${unit.code}`}
            key={unit.unitId}
            onPress={() => setSelectedUnitId(unit.unitId)}
            title={`Unidad ${unit.code}`}
          >
            <View style={styles.unitMarker}>
              <Ionicons color={colors.navy} name="bus" size={18} />
              <Text style={styles.unitMarkerText}>{unit.code}</Text>
            </View>
          </Marker>
        ))}

        {userLocation ? (
          <Marker coordinate={userLocation} description="Tu posición actual" title="Tú">
            <View style={styles.userMarker}>
              <Ionicons color={colors.white} name="person" size={14} />
            </View>
          </Marker>
        ) : null}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topSafe}>
        <View style={styles.topBar}>
          <BrandWordmark size="sm" variant="dark" />
          <View style={styles.topActions}>
            <Pressable
              accessibilityLabel="Centrar en mi ubicación"
              accessibilityRole="button"
              disabled={locating}
              onPress={() => void locateMe()}
              style={({ pressed }) => [styles.locateButton, pressed && styles.pressed]}
            >
              {locating ? (
                <ActivityIndicator color={colors.navy} size="small" />
              ) : (
                <Ionicons color={colors.navy} name="locate-outline" size={19} />
              )}
            </Pressable>
            <View style={styles.livePill}>
              <View
                style={[
                  styles.liveDot,
                  { backgroundColor: connected ? colors.success : colors.offline },
                ]}
              />
              <Text style={styles.liveText}>{connected ? 'EN VIVO' : 'RECONECTANDO'}</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <View style={[styles.bottomWrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <AppCard style={styles.bottomCard}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleBox}>
              <Text style={styles.sheetEyebrow}>MAPA EN VIVO</Text>
              <Text style={styles.sheetTitle}>
                {visibleUnits.length === 0
                  ? 'Esperando unidades'
                  : `${visibleUnits.length} unidad${visibleUnits.length === 1 ? '' : 'es'} en ruta`}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Actualizar mapa"
              accessibilityRole="button"
              onPress={() => void loadMapData()}
              style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}
            >
              <Ionicons color={colors.navy} name="refresh" size={20} />
            </Pressable>
          </View>

          <Pressable
            accessibilityLabel="Elegir ruta"
            accessibilityRole="button"
            onPress={() => setRouteModalOpen(true)}
            style={({ pressed }) => [styles.routeSelector, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.routeSelectorDot,
                { backgroundColor: selectedRoute?.color ?? colors.navy },
              ]}
            />
            <View style={styles.routeSelectorText}>
              <Text style={styles.routeSelectorLabel}>
                {selectedRoute ? 'RUTA SELECCIONADA' : 'EXPLORAR'}
              </Text>
              <Text style={styles.routeSelectorValue}>
                {selectedRoute
                  ? `${selectedRoute.code} · ${selectedRoute.name}`
                  : 'Todas las rutas'}
              </Text>
            </View>
            <Ionicons color={colors.navy} name="chevron-down" size={20} />
          </Pressable>

          {selectedRoute?.description ? (
            <Text style={styles.routeDescription}>{selectedRoute.description}</Text>
          ) : null}

          {selectedRoute && selectedRoute.stops.length > 0 ? (
            <View style={styles.stopsSection}>
              <View style={styles.stopsHeader}>
                <Text style={styles.stopsTitle}>Paraderos</Text>
                <Text style={styles.stopsHint}>Toca uno para ubicarlo</Text>
              </View>
              <ScrollView
                contentContainerStyle={styles.stopChips}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {selectedRoute.stops.map((stop) => (
                  <Pressable
                    accessibilityRole="button"
                    key={stop.id}
                    onPress={() => focusStop(stop)}
                    style={[styles.stopChip, focusedStop?.id === stop.id && styles.stopChipFocused]}
                  >
                    <Ionicons
                      color={focusedStop?.id === stop.id ? colors.white : colors.navy}
                      name="flag"
                      size={12}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.stopChipText,
                        focusedStop?.id === stop.id && styles.stopChipTextFocused,
                      ]}
                    >
                      {stop.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {focusedStop ? (
            <View style={styles.focusRow}>
              <Ionicons color={colors.orangeDark} name="location" size={16} />
              <Text numberOfLines={1} style={styles.focusText}>
                Paradero: {focusedStop.name}
              </Text>
              <Pressable
                accessibilityLabel="Quitar paradero seleccionado"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setFocusedStop(null)}
              >
                <Ionicons color={colors.navy} name="close" size={18} />
              </Pressable>
            </View>
          ) : null}

          {selectedUnit ? (
            <View style={styles.unitSummary}>
              <View style={styles.unitSummaryIcon}>
                <Ionicons color={colors.navy} name="bus" size={18} />
              </View>
              <View style={styles.unitSummaryText}>
                <Text style={styles.unitSummaryTitle}>Unidad {selectedUnit.code}</Text>
                <Text style={styles.unitSummaryMeta}>
                  {selectedUnit.routeName} ·{' '}
                  {selectedUnit.speed === null
                    ? 'sin velocidad'
                    : `${(selectedUnit.speed * 3.6).toFixed(0)} km/h`}{' '}
                  · {unitFreshness(selectedUnit.lastPingAt)}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Quitar unidad seleccionada"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSelectedUnitId(null)}
              >
                <Ionicons color={colors.navy} name="close" size={18} />
              </Pressable>
            </View>
          ) : null}

          <View style={styles.metaRow}>
            <View style={styles.legend}>
              <View style={styles.legendDotOrange} />
              <Text style={styles.legendText}>Unidad activa</Text>
              <View style={styles.legendDotNavy} />
              <Text style={styles.legendText}>Paradero</Text>
            </View>
            <Text style={styles.updatedText}>{lastUpdateLabel}</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons color={colors.danger} name="cloud-offline-outline" size={18} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <AppButton
            icon="chatbubble-ellipses-outline"
            label="Enviar una opinión"
            onPress={() => router.push('/passenger/feedback')}
            variant="secondary"
          />
        </AppCard>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setRouteModalOpen(false)}
        transparent
        visible={routeModalOpen}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            accessibilityLabel="Cerrar selector de rutas"
            style={StyleSheet.absoluteFill}
            onPress={() => setRouteModalOpen(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>EXPLORAR</Text>
                <Text style={styles.modalTitle}>Elegir ruta</Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setRouteModalOpen(false)}
                style={styles.modalClose}
              >
                <Ionicons color={colors.navy} name="close" size={22} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalListContent}
              showsVerticalScrollIndicator={false}
            >
              <Pressable
                onPress={() => handleSelectRoute('ALL')}
                style={[
                  styles.routeOption,
                  selectedRouteId === 'ALL' && styles.routeOptionSelected,
                ]}
              >
                <View style={[styles.routeOptionDot, { backgroundColor: colors.navy }]} />
                <View style={styles.routeOptionText}>
                  <Text style={styles.routeOptionName}>Todas las rutas</Text>
                  <Text style={styles.routeOptionMeta}>{routes.length} rutas disponibles</Text>
                </View>
                {selectedRouteId === 'ALL' ? (
                  <Ionicons color={colors.orangeDark} name="checkmark-circle" size={22} />
                ) : null}
              </Pressable>

              {routes.map((route) => (
                <Pressable
                  key={route.id}
                  onPress={() => handleSelectRoute(route.id)}
                  style={[
                    styles.routeOption,
                    selectedRouteId === route.id && styles.routeOptionSelected,
                  ]}
                >
                  <View style={[styles.routeOptionDot, { backgroundColor: route.color }]} />
                  <View style={styles.routeOptionText}>
                    <Text style={styles.routeOptionName}>
                      {route.code} · {route.name}
                    </Text>
                    <Text style={styles.routeOptionMeta}>
                      {route.stops.length} paraderos · {route.description ?? 'Sin descripción'}
                    </Text>
                  </View>
                  {selectedRouteId === route.id ? (
                    <Ionicons color={colors.orangeDark} name="checkmark-circle" size={22} />
                  ) : null}
                </Pressable>
              ))}

              {routes.length === 0 ? (
                <Text style={styles.modalEmpty}>
                  Aún no hay rutas. Pide al administrador que cree una.
                </Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBar: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
    shadowColor: colors.navy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  locateButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.navySoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  liveText: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: 9,
    letterSpacing: 0.7,
  },
  stopMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopMarkerFocused: {
    borderColor: colors.orange,
    transform: [{ scale: 1.18 }],
  },
  stopDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.navy,
  },
  unitMarker: {
    minWidth: 58,
    borderRadius: radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.orange,
    borderWidth: 2,
    borderColor: colors.white,
    elevation: 5,
  },
  unitMarkerText: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: 11,
  },
  userMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.navy,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  bottomWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.md,
  },
  bottomCard: {
    gap: spacing.md,
    borderBottomLeftRadius: radii.lg,
    borderBottomRightRadius: radii.lg,
    elevation: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  sheetTitleBox: {
    flex: 1,
  },
  sheetEyebrow: {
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
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  routeSelectorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeSelectorText: {
    flex: 1,
    gap: 1,
  },
  routeSelectorLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.extraBold,
    fontSize: 8,
    letterSpacing: 1,
  },
  routeSelectorValue: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  routeDescription: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 18,
    marginTop: -4,
  },
  stopsSection: {
    gap: spacing.sm,
  },
  stopsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  stopsTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  stopsHint: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: 10,
  },
  stopChips: {
    gap: spacing.sm,
    paddingVertical: 1,
  },
  stopChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 180,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  stopChipFocused: {
    backgroundColor: colors.orange,
    borderColor: colors.orange,
  },
  stopChipText: {
    color: colors.navy,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
    flexShrink: 1,
  },
  stopChipTextFocused: {
    color: colors.navy,
  },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.orangeSoft,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  focusText: {
    flex: 1,
    color: colors.orangeDark,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
  },
  unitSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.navySoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  unitSummaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitSummaryText: {
    flex: 1,
    gap: 1,
  },
  unitSummaryTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.small,
  },
  unitSummaryMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
  },
  metaRow: {
    gap: 6,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  legendDotOrange: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.orange,
  },
  legendDotNavy: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.navy,
    marginLeft: spacing.sm,
  },
  legendText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
  },
  updatedText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#FFF5F4',
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.78,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    maxHeight: '80%',
  },
  modalHandle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  modalEyebrow: {
    color: colors.orangeDark,
    fontFamily: fontFamilies.extraBold,
    fontSize: 9,
    letterSpacing: 1.1,
  },
  modalTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h2,
    marginTop: 2,
  },
  modalClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalListContent: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  routeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  routeOptionSelected: {
    borderColor: colors.orange,
    backgroundColor: colors.orangeSoft,
  },
  routeOptionDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeOptionText: {
    flex: 1,
    gap: 2,
  },
  routeOptionName: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  routeOptionMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 17,
  },
  modalEmpty: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
});
