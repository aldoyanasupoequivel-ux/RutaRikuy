import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppTextInput } from '@/components/app-text-input';
import { BrandWordmark } from '@/components/brand-wordmark';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { getDetectedApiUrl, normalizeApiUrl, saveApiUrl, useApiUrl } from '@/lib/config';

const roles = [
  {
    key: 'passenger',
    title: 'Pasajero',
    description: 'Mira el mapa, las rutas, los paraderos y las unidades activas.',
    icon: 'navigate-circle-outline' as const,
    accent: colors.orange,
  },
  {
    key: 'driver',
    title: 'Conductor',
    description: 'Inicia tu recorrido y comparte la ubicación de tu unidad.',
    icon: 'bus-outline' as const,
    accent: colors.orange,
  },
  {
    key: 'admin',
    title: 'Administrador',
    description: 'Gestiona unidades, rutas, paraderos y opiniones.',
    icon: 'settings-outline' as const,
    accent: colors.orange,
  },
] as const;

export default function WelcomeScreen() {
  const router = useRouter();
  const apiUrl = useApiUrl();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(apiUrl);
  const [saving, setSaving] = useState(false);
  const [testState, setTestState] = useState<string | null>(null);

  function openSettings() {
    setDraftUrl(apiUrl);
    setTestState(null);
    setSettingsOpen(true);
  }

  function handleRole(role: (typeof roles)[number]['key']) {
    if (role === 'passenger') {
      router.push('/passenger/map');
      return;
    }

    router.push({ pathname: '/login', params: { role: role.toUpperCase() } });
  }

  async function testConnection() {
    setTestState('Probando…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const target = normalizeApiUrl(draftUrl);
      const response = await fetch(`${target}/api/v1/health`, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setTestState('Conexión correcta con la API.');
    } catch {
      setTestState('No se pudo conectar. Revisa la IP y que la API esté encendida.');
    } finally {
      clearTimeout(timeout);
    }
  }

  async function saveSettings() {
    setSaving(true);
    try {
      await saveApiUrl(draftUrl);
      setSettingsOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.statusBarArea} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
      >
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <BrandWordmark size="md" variant="light" />
            <Pressable
              accessibilityLabel="Configurar servidor"
              accessibilityRole="button"
              onPress={openSettings}
              style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}
            >
              <Ionicons color={colors.white} name="server-outline" size={20} />
            </Pressable>
          </View>

          <Text style={styles.heroTitle}>El paradero exacto,{'\n'}a la hora exacta.</Text>
          <Text style={styles.heroBody}>
            Prototipo de seguimiento de transporte público para Huamanga. Elige cómo quieres entrar.
          </Text>

          <View style={styles.routeRow}>
            <View style={styles.routeLine} />
            <View style={styles.routeStop} />
            <View style={styles.busBadge}>
              <Ionicons color={colors.navy} name="bus" size={22} />
            </View>
            <View style={styles.routeStop} />
            <View style={styles.routeStopMuted} />
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.eyebrow}>DEMO ACADÉMICA</Text>
          <Text style={styles.sectionTitle}>Tres roles, una sola aplicación.</Text>

          <View style={styles.roleList}>
            {roles.map((role) => (
              <Pressable
                accessibilityRole="button"
                key={role.key}
                onPress={() => handleRole(role.key)}
                style={({ pressed }) => [pressed && styles.pressed]}
              >
                <AppCard>
                  <View style={styles.roleRow}>
                    <View style={styles.roleIcon}>
                      <Ionicons color={role.accent} name={role.icon} size={26} />
                    </View>
                    <View style={styles.roleText}>
                      <Text style={styles.roleTitle}>{role.title}</Text>
                      <Text style={styles.roleDescription}>{role.description}</Text>
                    </View>
                    <Ionicons color={colors.navy} name="chevron-forward" size={20} />
                  </View>
                </AppCard>
              </Pressable>
            ))}
          </View>

          <AppCard style={styles.noteCard}>
            <View style={styles.noteHeader}>
              <Ionicons color={colors.orangeDark} name="information-circle-outline" size={20} />
              <Text style={styles.noteTitle}>Servidor configurado</Text>
            </View>
            <Text selectable style={styles.url}>
              {apiUrl}
            </Text>
            <Text style={styles.noteText}>
              Si usas un teléfono físico, configura aquí la IP de tu laptop. Ambos deben estar en la
              misma red o hotspot.
            </Text>
          </AppCard>

          <Text style={styles.footer}>
            RutaRikuy · Prototipo Huamanga{'\n'}Las rutas precargadas están marcadas como DEMO.
          </Text>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setSettingsOpen(false)}
        transparent
        visible={settingsOpen}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Configurar servidor</Text>
              <Pressable
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSettingsOpen(false)}
              >
                <Ionicons color={colors.navy} name="close" size={24} />
              </Pressable>
            </View>

            <AppTextInput
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              label="URL de la API"
              onChangeText={setDraftUrl}
              placeholder="http://192.168.1.20:3000"
              value={draftUrl}
            />
            <Text style={styles.modalHint}>
              Emulador Android: http://10.0.2.2:3000{'\n'}
              Teléfono físico: http://IP-DE-TU-LAPTOP:3000{'\n'}
              Detectado automáticamente: {getDetectedApiUrl()}
            </Text>

            {testState ? <Text style={styles.testState}>{testState}</Text> : null}

            <View style={styles.modalActions}>
              <AppButton
                label="Usar servidor detectado"
                onPress={() => setDraftUrl(getDetectedApiUrl())}
                variant="ghost"
              />
              <AppButton
                label="Probar conexión"
                onPress={() => void testConnection()}
                variant="ghost"
              />
              <AppButton
                disabled={saving}
                label={saving ? 'Guardando…' : 'Guardar'}
                onPress={() => void saveSettings()}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  statusBarArea: {
    backgroundColor: colors.navy,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xxxl,
  },
  hero: {
    backgroundColor: colors.navy,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.82,
  },
  heroTitle: {
    color: colors.white,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.display,
    lineHeight: 43,
    letterSpacing: -1,
    marginTop: spacing.xxl,
  },
  heroBody: {
    color: 'rgba(255, 255, 255, 0.76)',
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    lineHeight: 24,
    marginTop: spacing.md,
  },
  routeRow: {
    marginTop: spacing.xl,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  routeLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 27,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  routeStop: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 4,
    borderColor: colors.orange,
  },
  routeStopMuted: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  busBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(16, 43, 78, 0.35)',
  },
  body: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  eyebrow: {
    color: colors.orangeDark,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.caption,
    letterSpacing: 1.4,
  },
  sectionTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h1,
    lineHeight: 34,
    marginTop: -8,
  },
  roleList: {
    gap: spacing.md,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleText: {
    flex: 1,
    gap: 2,
  },
  roleTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  roleDescription: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 19,
  },
  noteCard: {
    backgroundColor: colors.navySoft,
    borderColor: colors.border,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  noteTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.body,
  },
  url: {
    color: colors.orangeDark,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.small,
    marginTop: spacing.sm,
  },
  noteText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  footer: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    color: colors.navy,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h3,
  },
  modalHint: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 18,
  },
  testState: {
    color: colors.navy,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.small,
    lineHeight: 20,
  },
  modalActions: {
    gap: spacing.md,
  },
});
