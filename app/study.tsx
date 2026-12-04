import {PremiumExposure} from '@/components/PremiumExposure';
import { openPremium } from '@/lib/premium';
import { StudyFilterToggle } from '@/components/study/StudyFilterToggle';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useCategories } from '@/hooks/useCategories';
import { usePremiumStatus } from '@/hooks/usePremiumStatus';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { Category } from '@/types/categories';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

type AnswerFilter = 'true' | 'false';

export default function StudyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { answerFilter } = useLocalSearchParams<{ answerFilter?: string }>();
  const { categories, hardCategories, loading } = useCategories();
  const { isPremium, loading: checkingPremium } = usePremiumStatus();
  const [filter, setFilter] = useState<AnswerFilter>(answerFilter === 'false' ? 'false' : 'true');

  useEffect(() => {
    setFilter(answerFilter === 'false' ? 'false' : 'true');
  }, [answerFilter]);

  const cardBackgroundColor = useThemeColor({ light: '#FFFFFF', dark: '#1F2937' }, 'background');
  const borderColor = useThemeColor({ light: '#E5E7EB', dark: '#374151' }, 'background');
  const iconColor = useThemeColor({ light: '#2563EB', dark: '#60A5FA' }, 'text');
  const secondaryTextColor = useThemeColor({ light: '#6B7280', dark: '#9CA3AF' }, 'text');

  const allCategories = [...categories, ...hardCategories];

  const handleCategoryPress = (category: Category) => {
    if(category.is_premium&&checkingPremium)return;
    if(category.is_premium&&!isPremium){openPremium('study_category');return;}

    router.push({
      pathname: '/quizBatch',
      params: {
        categoryId: category.id,
        categoryName: category.name,
        mode: 'study',
        answerFilter: filter,
      },
    });
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#2563EB" />
        </Pressable>
        <ThemedText type="title" style={styles.headerTitle}>
          {t('study.title')}
        </ThemedText>
      </View>
      <ThemedText style={[styles.subtitle, { color: secondaryTextColor }]}>
        {t('study.subtitle')}
      </ThemedText>

      <StudyFilterToggle
        value={filter === 'true'}
        onChange={(value) => setFilter(value ? 'true' : 'false')}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color="#2563EB" style={styles.loader} />
        ) : allCategories.length === 0 ? (
          <ThemedText style={[styles.emptyState, { color: secondaryTextColor }]}>
            {t('study.emptyCategories')}
          </ThemedText>
        ) : (
          allCategories.map((category) => {
            const locked = category.is_premium && !isPremium;

            return (
              <Pressable
                key={category.id}
                style={({ pressed }) => [
                  styles.categoryCard,
                  { backgroundColor: cardBackgroundColor, borderColor },
                  locked && styles.categoryCardLocked,
                  pressed && !locked && styles.categoryCardPressed,
                ]}
                onPress={() => handleCategoryPress(category)}
              >
                {locked && !checkingPremium && <PremiumExposure origin="study_category"/>}
                <View style={[styles.categoryIcon, { backgroundColor: borderColor }]}>
                  <Ionicons name={category.icon_url as any} size={24} color={iconColor} />
                </View>
                <View style={styles.categoryContent}>
                  <ThemedText type="defaultSemiBold" style={styles.categoryTitle} numberOfLines={2}>
                    {category.name}
                  </ThemedText>
                  <ThemedText style={[styles.categoryDescription, { color: secondaryTextColor }]} numberOfLines={1}>
                    {locked ? t('study.locked') : t('quiz.batchCount', { count: category.batchesCount })}
                  </ThemedText>
                </View>
                <Ionicons
                  name={locked ? 'lock-closed' : 'chevron-forward'}
                  size={20}
                  color={secondaryTextColor}
                />
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
  },
  backButton: { padding: 4 },
  headerTitle: { flex: 1 },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 10,
  },
  loader: { marginTop: 50 },
  emptyState: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 15,
    opacity: 0.8,
    paddingHorizontal: 24,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  categoryCardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  categoryCardLocked: {
    opacity: 0.55,
  },
  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryContent: { flex: 1 },
  categoryTitle: { fontSize: 16, marginBottom: 2 },
  categoryDescription: { fontSize: 12, opacity: 0.8 },
});
