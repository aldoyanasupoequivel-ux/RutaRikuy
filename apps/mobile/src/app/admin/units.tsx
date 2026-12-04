import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppTextInput } from '@/components/app-text-input';
import { LoadingView } from '@/components/loading-view';
import { OptionChips } from '@/components/option-chips';
import { ScreenHeader } from '@/components/screen-header';
import { StatusPill } from '@/components/status-pill';
import { colors, fontFamilies, fontSizes, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { useRequireRole } from '@/lib/use-role-guard';
import type { AdminRoute, AdminUnit, DriverOption } from '@/lib/types';

export default function AdminUnitsScreen() {
  const { isLoading } = useRequireRole('ADMIN');

  const [units, setUnits] = useState<AdminUnit[]>([]);
  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [code, setCode] = useState('');
  const [plate, setPlate] = useState('');
  const [routeId, setRouteId] = useState<string | null>(null);
  const [driverId, setDriverId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [unitsResponse, routesResponse, driversResponse] = await Promise.all([
        apiFetch<{ units: AdminUnit[] }>('/api/v1/admin/units'),
        apiFetch<{ routes: AdminRoute[] }>('/api/v1/admin/routes'),
        apiFetch<{ drivers: DriverOption[] }>('/api/v1/admin/drivers'),
      ]);

      setUnits(unitsResponse.units);
      setRoutes(routesResponse.routes);
      setDrivers(driversResponse.drivers);
      setRouteId((current) => current ?? routesResponse.routes[0]?.id ?? null);
      setDriverId((current) => current ?? driversResponse.drivers[0]?.id ?? null);
      setError(null);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function createUnit() {
    if (!routeId || !driverId) {
      setError('Selecciona una ruta y un conductor.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch('/api/v1/admin/units', {
        method: 'POST',
        body: { code: code.trim(), plate: plate.trim(), routeId, driverId },
      });
      setCode('');
      setPlate('');
      setSuccess('Unidad registrada.');
      await load();
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setSaving(false);
    }
  }

  async function toggleUnit(unit: AdminUnit) {
    try {
      await apiFetch(`/api/v1/admin/units/${unit.id}`, {
        method: 'PATCH',
        body: { isActive: !unit.isActive },
      });
      await load();
    } catch (toggleError) {
      setError(getErrorMessage(toggleError));
    }
  }

  function confirmDelete(unit: AdminUnit) {
    Alert.alert('Eliminar unidad', `¿Eliminar la unidad ${unit.code}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await apiFetch(`/api/v1/admin/units/${unit.id}`, { method: 'DELETE' });
              await load();
            } catch (deleteError) {
              setError(getErrorMessage(deleteError));
            }
          })();
        },
      },
    ]);
  }

  if (isLoading || loading) {
    return <LoadingView label="Cargando unidades…" />;
  }

  return (
    <View style={styles.root}>
      <ScreenHeader subtitle="Asigna ruta y conductor" title="Unidades" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppCard style={styles.formCard}>
          <Text style={styles.cardTitle}>Nueva unidad</Text>

          <AppTextInput
            autoCapitalize="characters"
            label="Código de unidad"
            onChangeText={setCode}
            placeholder="A-03"
            value={code}
          />
          <AppTextInput
            autoCapitalize="characters"
            label="Placa"
            onChangeText={setPlate}
            placeholder="DEMO-03"
            value={plate}
          />

          <View style={styles.selector}>
            <Text style={styles.selectorLabel}>Ruta</Text>
            <OptionChips
              onSelect={setRouteId}
              options={routes.map((route) => ({
                label: `${route.code} · ${route.name}`,
                value: route.id,
                color: route.color,
              }))}
              selectedValue={routeId}
            />
          </View>

          <View style={styles.selector}>
            <Text style={styles.selectorLabel}>Conductor</Text>
            <OptionChips
              onSelect={setDriverId}
              options={drivers.map((driver) => ({
                label: driver.name,
                value: driver.id,
              }))}
              selectedValue={driverId}
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {success ? <Text style={styles.successText}>{success}</Text> : null}

          <AppButton
            disabled={saving || !code.trim() || !plate.trim() || !routeId || !driverId}
            icon="add-circle-outline"
            label={saving ? 'Guardando…' : 'Registrar unidad'}
            onPress={() => void createUnit()}
          />
        </AppCard>

        <Text style={styles.sectionTitle}>Unidades registradas</Text>

        {units.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>Aún no hay unidades registradas.</Text>
          </AppCard>
        ) : (
          <View style={styles.list}>
            {units.map((unit) => (
              <AppCard key={unit.id}>
                <View style={styles.unitHeader}>
                  <View style={styles.unitTitleBox}>
                    <View style={styles.unitCodeRow}>
                      <Text style={styles.unitCode}>{unit.code}</Text>
                      <StatusPill
                        label={unit.isActive ? 'ACTIVA' : 'INACTIVA'}
                        tone={unit.isActive ? 'active' : 'offline'}
                      />
                    </View>
                    <Text style={styles.unitMeta}>Placa {unit.plate}</Text>
                    <Text style={styles.unitMeta}>
                      {unit.routeName ?? 'Sin ruta'} · {unit.driverName ?? 'Sin conductor'}
                    </Text>
                  </View>
                </View>
                <View style={styles.unitActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void toggleUnit(unit)}
                    style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}
                  >
                    <Ionicons
                      color={colors.navy}
                      name={unit.isActive ? 'pause-circle-outline' : 'play-circle-outline'}
                      size={18}
                    />
                    <Text style={styles.textActionLabel}>
                      {unit.isActive ? 'Desactivar' : 'Activar'}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => confirmDelete(unit)}
                    style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}
                  >
                    <Ionicons color={colors.danger} name="trash-outline" size={18} />
                    <Text style={[styles.textActionLabel, styles.dangerLabel]}>Eliminar</Text>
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
  formCard: {
    gap: spacing.lg,
  },
  cardTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  selector: {
    gap: spacing.sm,
  },
  selectorLabel: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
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
  unitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  unitTitleBox: {
    flex: 1,
    gap: 3,
  },
  unitCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  unitCode: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  unitMeta: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
  },
  unitActions: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  textAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  textActionLabel: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.caption,
  },
  dangerLabel: {
    color: colors.danger,
  },
  pressed: {
    opacity: 0.7,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
  },
});
