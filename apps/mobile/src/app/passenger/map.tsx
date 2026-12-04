import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { io, type Socket } from 'socket.io-client';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { BrandWordmark } from '@/components/brand-wordmark';
import { LoadingView } from '@/components/loading-view';
import { OptionChips } from '@/components/option-chips';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { getApiUrl } from '@/lib/config';
import type { ActiveUnit, Route } from '@/lib/types';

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

export default function PassengerMapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const [routes, setRoutes] = useState<Route[]>([]);
  const [units, setUnits] = useState<ActiveUnit[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState('ALL');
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

  const routeOptions = routes.map((route) => ({
    label: route.code,
    value: route.id,
    color: route.color,
  }));

  const lastUpdateLabel = (() => {
    if (freshUnits.length === 0) return 'Sin unidades transmitiendo';
    if (now === 0) return 'Actualizado recientemente';
    const latest = Math.max(...freshUnits.map((unit) => new Date(unit.lastPingAt).getTime()));
    const seconds = Math.max(0, Math.round((now - latest) / 1000));
    return seconds <= 2 ? 'Actualizado hace instantes' : `Actualizado hace ${seconds} s`;
  })();

  function fitToRoute(routeId: string) {
    if (routeId === 'ALL') {
      mapRef.current?.animateToRegion(HUAMANGA, 450);
      return;
    }

    const route = routes.find((item) => item.id === routeId);
    const points = route?.path.map(([longitude, latitude]) => ({ latitude, longitude })) ?? [];

    if (points.length >= 2) {
      mapRef.current?.fitToCoordinates(points, {
        edgePadding: { top: 140, right: 50, bottom: 260, left: 50 },
        animated: true,
      });
    }
  }

  function handleSelectRoute(value: string) {
    setSelectedRouteId(value);
    fitToRoute(value);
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
              title={stop.name}
            >
              <View style={styles.stopMarker}>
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
            title={`Unidad ${unit.code}`}
          >
            <View style={[styles.unitMarker, { backgroundColor: colors.orange }]}>
              <Ionicons color={colors.navy} name="bus" size={18} />
              <Text style={styles.unitMarkerText}>{unit.code}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topSafe}>
        <View style={styles.topBar}>
          <BrandWordmark size="sm" variant="dark" />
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

          <OptionChips
            allLabel="Todas"
            includeAll
            onSelect={handleSelectRoute}
            options={routeOptions}
            selectedValue={selectedRouteId}
          />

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
    borderWidth: 2,
    borderColor: colors.white,
    elevation: 5,
  },
  unitMarkerText: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: 11,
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
  pressed: {
    opacity: 0.78,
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
});
