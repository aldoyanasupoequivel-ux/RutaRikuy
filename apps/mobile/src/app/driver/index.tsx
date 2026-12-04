import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { io, type Socket } from 'socket.io-client';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { BrandWordmark } from '@/components/brand-wordmark';
import { LoadingView } from '@/components/loading-view';
import { OptionChips } from '@/components/option-chips';
import { StatusPill } from '@/components/status-pill';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { getApiUrl } from '@/lib/config';
import type { DriverUnit, Trip } from '@/lib/types';

function permissionLabel(status: string | null) {
  if (!status) return 'Sin consultar';
  if (status === 'granted') return 'Concedido';
  if (status === 'denied') return 'Denegado';
  return 'Sin solicitar';
}

export default function DriverScreen() {
  useKeepAwake();

  const router = useRouter();
  const { user, token, isLoading, logout } = useAuth();

  const [units, setUnits] = useState<DriverUnit[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastLocation, setLastLocation] = useState<Location.LocationObject | null>(null);
  const [lastSentAt, setLastSentAt] = useState<string | null>(null);

  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'DRIVER')) {
      router.replace('/login?role=DRIVER');
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!token || user?.role !== 'DRIVER') return;

    let active = true;

    void (async () => {
      try {
        const [assignment, currentTrip, permissionResponse] = await Promise.all([
          apiFetch<{ units: DriverUnit[] }>('/api/v1/driver/assignment'),
          apiFetch<{ trip: Trip | null }>('/api/v1/driver/trips/current'),
          Location.getForegroundPermissionsAsync(),
        ]);

        if (!active) return;

        setUnits(assignment.units);
        setSelectedUnitId(assignment.units[0]?.id ?? null);
        setTrip(currentTrip.trip);
        setPermission(permissionResponse.status);
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [token, user?.role]);

  useEffect(() => {
    return () => {
      watchRef.current?.remove();
      watchRef.current = null;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, []);

  const selectedUnit = units.find((unit) => unit.id === selectedUnitId) ?? null;

  async function startTrip() {
    if (!selectedUnit || !token) {
      setError('Selecciona una unidad antes de iniciar.');
      return;
    }

    setStarting(true);
    setError(null);

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        throw new Error('La ubicación del teléfono está apagada. Actívala para continuar.');
      }

      const permissionResponse = await Location.requestForegroundPermissionsAsync();
      setPermission(permissionResponse.status);

      if (permissionResponse.status !== 'granted') {
        throw new Error('Necesitamos permiso de ubicación para compartir el recorrido.');
      }

      const response = await apiFetch<{ trip: Trip }>('/api/v1/driver/trips/start', {
        method: 'POST',
        body: { unitId: selectedUnit.id },
      });

      const activeTrip = response.trip;
      setTrip(activeTrip);

      const socket = io(getApiUrl(), {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
      });

      socketRef.current = socket;
      socket.on('connect', () => setSocketConnected(true));
      socket.on('disconnect', () => setSocketConnected(false));
      socket.on('connect_error', (socketError) => {
        setError(`No se pudo conectar el canal en vivo: ${socketError.message}`);
      });

      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 5,
        },
        (location) => {
          setLastLocation(location);
          const sentAt = new Date().toISOString();
          setLastSentAt(sentAt);

          socket.emit(
            'driver:location',
            {
              tripId: activeTrip.id,
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              accuracy: location.coords.accuracy,
              speed: location.coords.speed,
              heading: location.coords.heading,
              recordedAt: new Date(location.timestamp).toISOString(),
            },
            (ack: { ok?: boolean; error?: string } | undefined) => {
              if (!ack?.ok) {
                setError(ack?.error ?? 'El servidor no confirmó la ubicación.');
              }
            },
          );
        },
        (reason) => setError(`GPS: ${reason}`),
      );
    } catch (startError) {
      setError(getErrorMessage(startError));
      setTrip(null);
      socketRef.current?.disconnect();
      socketRef.current = null;
    } finally {
      setStarting(false);
    }
  }

  async function endTrip() {
    if (!trip) return;

    setEnding(true);
    setError(null);

    try {
      watchRef.current?.remove();
      watchRef.current = null;
      socketRef.current?.disconnect();
      socketRef.current = null;
      setSocketConnected(false);

      await apiFetch(`/api/v1/driver/trips/${trip.id}/end`, {
        method: 'POST',
        body: {},
      });

      setTrip(null);
      setLastSentAt(null);
    } catch (endError) {
      setError(getErrorMessage(endError));
    } finally {
      setEnding(false);
    }
  }

  async function handleLogout() {
    watchRef.current?.remove();
    socketRef.current?.disconnect();
    await logout();
    router.replace('/');
  }

  if (isLoading || loading) {
    return <LoadingView label="Cargando tu asignación…" />;
  }

  const route = selectedUnit?.route ?? null;
  const isTracking = Boolean(trip);

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <SafeAreaView edges={['top']}>
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <BrandWordmark size="sm" variant="light" />
              <View style={styles.headerActions}>
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>CONDUCTOR</Text>
                </View>
                <Pressable
                  accessibilityLabel="Cerrar sesión"
                  accessibilityRole="button"
                  onPress={() => void handleLogout()}
                  style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
                >
                  <Ionicons color={colors.white} name="log-out-outline" size={20} />
                </Pressable>
              </View>
            </View>
            <Text style={styles.headerTitle}>Tu recorrido</Text>
            <Text style={styles.headerSubtitle}>
              Mantén la app abierta mientras compartes la ubicación.
            </Text>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppCard>
          <Text style={styles.cardTitle}>1. Unidad asignada</Text>
          {units.length === 0 ? (
            <Text style={styles.emptyText}>
              No tienes unidades asignadas. Pide al administrador que asigne una.
            </Text>
          ) : (
            <View style={styles.unitSection}>
              <OptionChips
                onSelect={setSelectedUnitId}
                options={units.map((unit) => ({
                  label: unit.code,
                  value: unit.id,
                  color: unit.route.color,
                }))}
                selectedValue={selectedUnitId}
              />
              {route ? (
                <View style={styles.routeInfo}>
                  <View style={[styles.routeColor, { backgroundColor: route.color }]} />
                  <View style={styles.routeTextBox}>
                    <Text style={styles.routeName}>{route.name}</Text>
                    <Text style={styles.routeMeta}>
                      {route.code} · Unidad {selectedUnit?.code} · Placa {selectedUnit?.plate}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </AppCard>

        <AppCard>
          <View style={styles.statusHeader}>
            <Text style={styles.cardTitle}>2. Estado del GPS</Text>
            <StatusPill
              label={isTracking ? 'TRANSMITIENDO' : 'DETENIDO'}
              tone={isTracking ? 'active' : 'offline'}
            />
          </View>

          <View style={styles.statusRows}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Permiso de ubicación</Text>
              <Text style={styles.statusValue}>{permissionLabel(permission)}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Canal en vivo</Text>
              <Text style={styles.statusValue}>
                {socketConnected ? 'Conectado' : 'Desconectado'}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Último envío</Text>
              <Text style={styles.statusValue}>
                {lastSentAt
                  ? new Date(lastSentAt).toLocaleTimeString('es-PE', { hour12: false })
                  : '—'}
              </Text>
            </View>
          </View>

          {lastLocation ? (
            <View style={styles.locationBox}>
              <Text style={styles.locationCoordinates}>
                {lastLocation.coords.latitude.toFixed(6)},{' '}
                {lastLocation.coords.longitude.toFixed(6)}
              </Text>
              <Text style={styles.locationMeta}>
                Precisión ±{lastLocation.coords.accuracy?.toFixed(0) ?? '—'} m
                {lastLocation.coords.speed === null
                  ? ''
                  : ` · ${(lastLocation.coords.speed * 3.6).toFixed(1)} km/h`}
              </Text>
              {lastLocation.mocked ? (
                <Text style={styles.mockedWarning}>
                  El sistema reporta una ubicación simulada. Para la demo usa GPS real.
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.emptyText}>
              Aún no hay coordenadas. Inicia el recorrido y espera unos segundos.
            </Text>
          )}

          <View style={styles.gpsNote}>
            <Ionicons color={colors.orangeDark} name="information-circle-outline" size={18} />
            <Text style={styles.gpsNoteText}>
              GPS en primer plano: si bloqueas el teléfono o sales de la app, el envío se pausa.
              Esta es una limitación documentada del prototipo.
            </Text>
          </View>
        </AppCard>

        {error ? (
          <AppCard style={styles.errorCard}>
            <Text style={styles.errorTitle}>Aviso</Text>
            <Text style={styles.errorText}>{error}</Text>
          </AppCard>
        ) : null}

        <AppCard style={styles.actionsCard}>
          <Text style={styles.cardTitle}>3. Recorrido</Text>
          {trip ? (
            <Text style={styles.tripText}>
              Recorrido activo desde{' '}
              {new Date(trip.started_at).toLocaleTimeString('es-PE', { hour12: false })}.
            </Text>
          ) : (
            <Text style={styles.emptyText}>
              Selecciona tu unidad y presiona iniciar cuando estés listo.
            </Text>
          )}

          <View style={styles.actions}>
            {trip ? (
              <AppButton
                disabled={ending}
                icon="stop-circle-outline"
                label={ending ? 'Finalizando…' : 'Finalizar recorrido'}
                onPress={() => void endTrip()}
                variant="secondary"
              />
            ) : (
              <AppButton
                disabled={starting || !selectedUnit}
                icon="play-circle-outline"
                label={starting ? 'Iniciando…' : 'Iniciar recorrido'}
                onPress={() => void startTrip()}
              />
            )}
          </View>
        </AppCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.navy,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
  },
  headerContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rolePill: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  rolePillText: {
    color: colors.orange,
    fontFamily: fontFamilies.extraBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  logoutButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.74,
  },
  headerTitle: {
    color: colors.white,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h1,
    marginTop: spacing.lg,
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.74)',
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    marginTop: 4,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  cardTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  unitSection: {
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  routeInfo: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.navySoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  routeColor: {
    width: 6,
    borderRadius: 3,
  },
  routeTextBox: {
    flex: 1,
    gap: 2,
  },
  routeName: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.body,
  },
  routeMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRows: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  statusLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
  },
  statusValue: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  locationBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 2,
  },
  locationCoordinates: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.body,
    fontVariant: ['tabular-nums'],
  },
  locationMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
  },
  mockedWarning: {
    color: colors.danger,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
    lineHeight: 17,
    marginTop: 4,
  },
  gpsNote: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    backgroundColor: colors.orangeSoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  gpsNoteText: {
    flex: 1,
    color: colors.orangeDark,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 18,
  },
  errorCard: {
    backgroundColor: '#FFF5F4',
    borderColor: '#E8B4AE',
  },
  errorTitle: {
    color: colors.danger,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.body,
  },
  errorText: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
    marginTop: 4,
  },
  actionsCard: {
    gap: spacing.md,
  },
  tripText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  actions: {
    marginTop: spacing.sm,
  },
});
