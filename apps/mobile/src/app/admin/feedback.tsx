import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppCard } from '@/components/app-card';
import { LoadingView } from '@/components/loading-view';
import { ScreenHeader } from '@/components/screen-header';
import { StatusPill } from '@/components/status-pill';
import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { useRequireRole } from '@/lib/use-role-guard';
import type { FeedbackItem } from '@/lib/types';

const categoryLabels: Record<string, string> = {
  SUGERENCIA: 'Sugerencia',
  PROBLEMA: 'Problema',
  FELICITACION: 'Felicitación',
};

export default function AdminFeedbackScreen() {
  const { isLoading } = useRequireRole('ADMIN');
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await apiFetch<{ feedback: FeedbackItem[] }>('/api/v1/admin/feedback');
      setFeedback(response.feedback);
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

  async function markReviewed(item: FeedbackItem) {
    try {
      await apiFetch(`/api/v1/admin/feedback/${item.id}`, {
        method: 'PATCH',
        body: { status: 'REVIEWED' },
      });
      await load();
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    }
  }

  if (isLoading || loading) {
    return <LoadingView label="Cargando opiniones…" />;
  }

  return (
    <View style={styles.root}>
      <ScreenHeader subtitle="Comentarios enviados por pasajeros" title="Opiniones" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {error ? (
          <AppCard style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </AppCard>
        ) : null}

        {feedback.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>Aún no hay opiniones registradas.</Text>
          </AppCard>
        ) : (
          <View style={styles.list}>
            {feedback.map((item) => (
              <AppCard key={item.id}>
                <View style={styles.header}>
                  <StatusPill
                    label={categoryLabels[item.category] ?? item.category}
                    tone={item.status === 'NEW' ? 'active' : 'pending'}
                  />
                  <Text style={styles.date}>
                    {new Date(item.createdAt).toLocaleDateString('es-PE')}
                  </Text>
                </View>

                <Text style={styles.message}>{item.message}</Text>

                {item.contact ? <Text style={styles.contact}>Contacto: {item.contact}</Text> : null}

                <View style={styles.footer}>
                  <StatusPill
                    label={item.status === 'NEW' ? 'NUEVA' : 'REVISADA'}
                    tone={item.status === 'NEW' ? 'active' : 'offline'}
                  />
                  {item.status === 'NEW' ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void markReviewed(item)}
                      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                    >
                      <Ionicons color={colors.navy} name="checkmark-circle-outline" size={18} />
                      <Text style={styles.actionText}>Marcar revisada</Text>
                    </Pressable>
                  ) : null}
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
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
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
  emptyText: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.small,
  },
  list: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  date: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
  },
  message: {
    color: colors.navy,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
    lineHeight: 22,
    marginTop: spacing.md,
  },
  contact: {
    color: colors.textMuted,
    fontFamily: fontFamilies.medium,
    fontSize: fontSizes.caption,
    marginTop: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.navySoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  actionText: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.caption,
  },
  pressed: {
    opacity: 0.7,
  },
});
