import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppTextInput } from '@/components/app-text-input';
import { BrandWordmark } from '@/components/brand-wordmark';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { getErrorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApiUrl } from '@/lib/config';

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const role = params.role === 'ADMIN' ? 'ADMIN' : 'DRIVER';
  const { login } = useAuth();
  const apiUrl = useApiUrl();

  const [username, setUsername] = useState(role === 'ADMIN' ? 'admin' : 'conductor1');
  const [password, setPassword] = useState(role === 'ADMIN' ? 'admin123' : 'conductor123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = role === 'ADMIN';

  async function handleLogin() {
    setLoading(true);
    setError(null);

    try {
      const user = await login(username.trim(), password);
      router.replace(user.role === 'ADMIN' ? '/admin' : '/driver');
    } catch (loginError) {
      setError(getErrorMessage(loginError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.statusBarArea} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <BrandWordmark size="md" variant="light" />
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>{isAdmin ? 'ADMINISTRADOR' : 'CONDUCTOR'}</Text>
              </View>
            </View>
            <Text style={styles.title}>
              {isAdmin ? 'Panel de administración' : 'Acceso del conductor'}
            </Text>
            <Text style={styles.subtitle}>
              {isAdmin
                ? 'Gestiona la operación del piloto desde tu teléfono.'
                : 'Inicia sesión para compartir la ubicación de tu unidad.'}
            </Text>
          </View>

          <View style={styles.body}>
            <AppCard style={styles.formCard}>
              <AppTextInput
                autoCapitalize="none"
                autoCorrect={false}
                label="Usuario"
                onChangeText={setUsername}
                placeholder="usuario"
                value={username}
              />
              <AppTextInput
                label="Contraseña"
                onChangeText={setPassword}
                placeholder="contraseña"
                secureTextEntry
                value={password}
              />

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons color={colors.danger} name="alert-circle-outline" size={18} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <AppButton
                disabled={loading || username.trim().length === 0 || password.length === 0}
                label={loading ? 'Ingresando…' : 'Ingresar'}
                onPress={() => void handleLogin()}
              />
            </AppCard>

            {__DEV__ ? (
              <AppCard style={styles.demoCard}>
                <Text style={styles.demoTitle}>Credenciales de demostración</Text>
                <Text style={styles.demoText}>Administrador: admin / admin123</Text>
                <Text style={styles.demoText}>Conductor: conductor1 / conductor123</Text>
              </AppCard>
            ) : null}

            <Text style={styles.serverText}>Servidor: {apiUrl}</Text>

            <AppButton
              icon="arrow-back"
              label="Volver al inicio"
              onPress={() => router.replace('/')}
              variant="ghost"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xxxl,
  },
  header: {
    backgroundColor: colors.navy,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  title: {
    color: colors.white,
    fontFamily: fontFamilies.extraBold,
    fontSize: fontSizes.h1,
    marginTop: spacing.xl,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.74)',
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 21,
    marginTop: spacing.sm,
  },
  body: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  formCard: {
    gap: spacing.lg,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#FFF5F4',
    borderWidth: 1,
    borderColor: '#E8B4AE',
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.small,
    lineHeight: 19,
  },
  demoCard: {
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
    fontSize: fontSizes.small,
    marginTop: 2,
  },
  serverText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    textAlign: 'center',
  },
});
