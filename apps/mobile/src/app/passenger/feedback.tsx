import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdBanner } from '@/components/ad-banner';
import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppTextInput } from '@/components/app-text-input';
import { OptionChips } from '@/components/option-chips';
import { ScreenHeader } from '@/components/screen-header';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';

const categories = [
  { label: 'Sugerencia', value: 'SUGERENCIA' },
  { label: 'Problema', value: 'PROBLEMA' },
  { label: 'Felicitación', value: 'FELICITACION' },
];

export default function FeedbackScreen() {
  const [category, setCategory] = useState('SUGERENCIA');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function submit() {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await apiFetch('/api/v1/feedback', {
        method: 'POST',
        body: {
          category,
          message: message.trim(),
          contact: contact.trim() || undefined,
        },
      });
      setSuccess(true);
      setMessage('');
      setContact('');
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <ScreenHeader subtitle="Tu opinión ayuda a mejorar el piloto" title="Opiniones" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AppCard style={styles.formCard}>
            <Text style={styles.cardTitle}>¿Qué quieres contarnos?</Text>

            <OptionChips onSelect={setCategory} options={categories} selectedValue={category} />

            <AppTextInput
              label="Mensaje"
              maxLength={1000}
              multiline
              numberOfLines={5}
              onChangeText={setMessage}
              placeholder="Escribe tu comentario o sugerencia"
              style={styles.messageInput}
              textAlignVertical="top"
              value={message}
            />

            <AppTextInput
              autoCapitalize="none"
              label="Contacto opcional"
              onChangeText={setContact}
              placeholder="Correo o teléfono"
              value={contact}
            />

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons color={colors.danger} name="alert-circle-outline" size={18} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {success ? (
              <View style={styles.successBox}>
                <Ionicons color={colors.success} name="checkmark-circle" size={20} />
                <Text style={styles.successText}>
                  Gracias. Tu opinión fue registrada para revisión.
                </Text>
              </View>
            ) : null}

            <AppButton
              disabled={loading || message.trim().length < 5}
              icon="send-outline"
              label={loading ? 'Enviando…' : 'Enviar opinión'}
              onPress={() => void submit()}
            />
          </AppCard>

          <AdBanner />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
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
  messageInput: {
    minHeight: 120,
    paddingTop: spacing.md,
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
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
    lineHeight: 19,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#F0FBF5',
    borderWidth: 1,
    borderColor: '#B7E4CC',
    borderRadius: radii.md,
    padding: spacing.md,
  },
  successText: {
    flex: 1,
    color: colors.success,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.small,
    lineHeight: 19,
  },
});
