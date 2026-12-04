import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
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
import type { AdminRoute } from '@/lib/types';

const routeColors = [
  { label: 'Naranja', value: '#F58220' },
  { label: 'Blanco', value: '#FFFFFF' },
  { label: 'Azul marino', value: '#102B4E' },
];

export default function AdminRoutesScreen() {
  const router = useRouter();
  const { isLoading } = useRequireRole('ADMIN');

  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#F58220');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch<{ routes: AdminRoute[] }>('/api/v1/admin/routes');
      setRoutes(response.routes);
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

  async function createRoute() {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch('/api/v1/admin/routes', {
        method: 'POST',
        body: {
          code: code.trim(),
          name: name.trim(),
          color,
          description: description.trim() || undefined,
        },
      });
      setCode('');
      setName('');
      setDescription('');
      setSuccess('Ruta creada. Ahora puedes dibujar su recorrido.');
      await load();
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(route: AdminRoute) {
    Alert.alert('Eliminar ruta', `¿Eliminar ${route.code} · ${route.name}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await apiFetch(`/api/v1/admin/routes/${route.id}`, { method: 'DELETE' });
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
    return <LoadingView label="Cargando rutas…" />;
  }

  return (
    <View style={styles.root}>
      <ScreenHeader subtitle="El recorrido se dibuja en el mapa" title="Rutas" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppCard style={styles.formCard}>
          <Text style={styles.cardTitle}>Nueva ruta</Text>

          <AppTextInput
            autoCapitalize="characters"
            label="Código"
            onChangeText={setCode}
            placeholder="42A"
            value={code}
          />
          <AppTextInput
            label="Nombre"
            onChangeText={setName}
            placeholder="Ruta Centro"
            value={name}
          />
          <AppTextInput
            label="Descripción"
            onChangeText={setDescription}
            placeholder="Opcional"
            value={description}
          />

          <View style={styles.selector}>
            <Text style={styles.selectorLabel}>Color de la ruta</Text>
            <OptionChips onSelect={setColor} options={routeColors} selectedValue={color} />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {success ? <Text style={styles.successText}>{success}</Text> : null}

          <AppButton
            disabled={saving || !code.trim() || name.trim().length < 3}
            icon="add-circle-outline"
            label={saving ? 'Guardando…' : 'Crear ruta'}
            onPress={() => void createRoute()}
          />
        </AppCard>

        <Text style={styles.sectionTitle}>Rutas registradas</Text>

        {routes.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>Aún no hay rutas.</Text>
          </AppCard>
        ) : (
          <View style={styles.list}>
            {routes.map((route) => (
              <AppCard key={route.id}>
                <View style={styles.routeHeader}>
                  <View style={[styles.colorBar, { backgroundColor: route.color }]} />
                  <View style={styles.routeTextBox}>
                    <View style={styles.routeTitleRow}>
                      <Text style={styles.routeCode}>{route.code}</Text>
                      <StatusPill
                        label={route.isActive ? 'ACTIVA' : 'INACTIVA'}
                        tone={route.isActive ? 'active' : 'offline'}
                      />
                    </View>
                    <Text style={styles.routeName}>{route.name}</Text>
                    <Text style={styles.routeMeta}>
                      {route.stopCount} paraderos · {route.path.length} puntos de trazado
                    </Text>
                  </View>
                </View>

                <View style={styles.actions}>
                  <AppButton
                    icon="map-outline"
                    label="Dibujar recorrido"
                    onPress={() =>
                      router.push({ pathname: '/admin/route-editor', params: { id: route.id } })
                    }
                    variant="ghost"
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => confirmDelete(route)}
                    style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}
                  >
                    <Ionicons color={colors.danger} name="trash-outline" size={18} />
                    <Text style={styles.deleteLabel}>Eliminar ruta</Text>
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
  routeHeader: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  colorBar: {
    width: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeTextBox: {
    flex: 1,
    gap: 3,
  },
  routeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  routeCode: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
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
  actions: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  deleteAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  deleteLabel: {
    color: colors.danger,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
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
