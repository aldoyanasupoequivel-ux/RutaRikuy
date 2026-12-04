import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppCard } from '@/components/app-card';
import { BrandWordmark } from '@/components/brand-wordmark';
import { LoadingView } from '@/components/loading-view';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useRequireRole } from '@/lib/use-role-guard';

type Overview = {
  units: number;
  routes: number;
  active_trips: number;
  new_feedback: number;
};

const sections = [
  {
    title: 'Unidades',
    description: 'Registra unidades, asigna ruta y conductor.',
    icon: 'bus-outline' as const,
    route: '/admin/units' as const,
  },
  {
    title: 'Rutas',
    description: 'Crea rutas y dibuja su recorrido en el mapa.',
    icon: 'map-outline' as const,
    route: '/admin/routes' as const,
  },
  {
    title: 'Paraderos',
    description: 'Agrega paraderos tocando el mapa.',
    icon: 'location-outline' as const,
    route: '/admin/stops' as const,
  },
  {
    title: 'Opiniones',
    description: 'Revisa los comentarios de los pasajeros.',
    icon: 'chatbubbles-outline' as const,
    route: '/admin/feedback' as const,
  },
];

export default function AdminHomeScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { user, isLoading } = useRequireRole('ADMIN');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch<Overview>('/api/v1/admin/overview');
      setOverview(response);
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

  if (isLoading || loading) {
    return <LoadingView label="Cargando panel…" />;
  }

  async function handleLogout() {
    await logout();
    router.replace('/');
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <SafeAreaView edges={['top']}>
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <BrandWordmark size="sm" variant="light" />
              <Pressable
                accessibilityLabel="Cerrar sesión"
                accessibilityRole="button"
                onPress={() => void handleLogout()}
                style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
              >
                <Ionicons color={colors.white} name="log-out-outline" size={20} />
              </Pressable>
            </View>
            <Text style={styles.headerTitle}>Administración</Text>
            <Text style={styles.headerSubtitle}>{user?.name}</Text>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.metrics}>
          <AppCard style={styles.metricCard}>
            <Text style={styles.metricValue}>{overview?.units ?? 0}</Text>
            <Text style={styles.metricLabel}>Unidades</Text>
          </AppCard>
          <AppCard style={styles.metricCard}>
            <Text style={styles.metricValue}>{overview?.routes ?? 0}</Text>
            <Text style={styles.metricLabel}>Rutas</Text>
          </AppCard>
          <AppCard style={styles.metricCard}>
            <Text style={styles.metricValue}>{overview?.active_trips ?? 0}</Text>
            <Text style={styles.metricLabel}>En recorrido</Text>
          </AppCard>
          <AppCard style={styles.metricCard}>
            <Text style={styles.metricValue}>{overview?.new_feedback ?? 0}</Text>
            <Text style={styles.metricLabel}>Opiniones nuevas</Text>
          </AppCard>
        </View>

        {error ? (
          <AppCard style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </AppCard>
        ) : null}

        <Text style={styles.sectionTitle}>Gestionar el piloto</Text>

        <View style={styles.sections}>
          {sections.map((section) => (
            <Pressable
              accessibilityRole="button"
              key={section.title}
              onPress={() => router.push(section.route)}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <AppCard>
                <View style={styles.sectionRow}>
                  <View style={styles.sectionIcon}>
                    <Ionicons color={colors.orange} name={section.icon} size={24} />
                  </View>
                  <View style={styles.sectionText}>
                    <Text style={styles.sectionName}>{section.title}</Text>
                    <Text style={styles.sectionDescription}>{section.description}</Text>
                  </View>
                  <Ionicons color={colors.navy} name="chevron-forward" size={20} />
                </View>
              </AppCard>
            </Pressable>
          ))}
        </View>

        <AppCard style={styles.demoNote}>
          <Text style={styles.demoTitle}>Datos de demostración</Text>
          <Text style={styles.demoText}>
            Las rutas y unidades precargadas están marcadas como DEMO. Puedes crear o eliminar datos
            desde este panel.
          </Text>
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
  logoutButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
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
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCard: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  metricValue: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h1,
  },
  metricLabel: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    marginTop: 2,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#FFF5F4',
    borderColor: '#E8B4AE',
  },
  errorText: {
    color: colors.danger,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
  },
  sectionTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  sections: {
    gap: spacing.md,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sectionIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionText: {
    flex: 1,
    gap: 2,
  },
  sectionName: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.body,
  },
  sectionDescription: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 17,
  },
  demoNote: {
    backgroundColor: colors.navySoft,
    borderColor: colors.border,
  },
  demoTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  demoText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 18,
    marginTop: 4,
  },
});
