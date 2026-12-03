import { StudyFilterToggle } from '@/components/study/StudyFilterToggle';
import { StudyQuestionItem } from '@/components/study/StudyQuestionItem';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useLanguage } from '@/hooks/useLanguage';
import { useQuizQuestions } from '@/hooks/useQuizQuestions';
import { useSignedQuizImages } from '@/hooks/useSignedQuizImages';
import { useThemeColor } from '@/hooks/useThemeColor';
import { speak as speakTts, stop as stopTts } from '@/lib/tts';
import type { QuizQuestion } from '@/store/quizQuestions';
import { useFeatureFlagsStore } from '@/store/featureFlags';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';

export default function StudyModuleScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { batchId, batchTitle, answerFilter } = useLocalSearchParams<{
    batchId?: string;
    batchTitle?: string;
    answerFilter?: string;
  }>();
  const batchIdParam = batchId ? String(batchId) : '';
  const { secondaryLanguage } = useLanguage();
  const explanationEnabled = useFeatureFlagsStore((state) => state.flags.explanation);

  const [onlyTrue, setOnlyTrue] = useState(answerFilter === 'false' ? false : true);

  useEffect(() => {
    setOnlyTrue(answerFilter === 'false' ? false : true);
  }, [answerFilter]);

  const { questions, loading, error, ready } = useQuizQuestions(
    batchIdParam,
    i18n.language,
    secondaryLanguage
  );

  const filteredQuestions = useMemo(
    () => questions.filter((question) => question.is_correct === onlyTrue),
    [questions, onlyTrue]
  );

  const trueCount = useMemo(
    () => questions.filter((question) => question.is_correct).length,
    [questions]
  );
  const falseCount = questions.length - trueCount;

  // Reuse the quiz image hook: passing the whole filtered list as review
  // questions resolves every signed URL up front, so scrolling is instant.
  const images = useSignedQuizImages(filteredQuestions, 0, filteredQuestions);

  const secondaryTextColor = useThemeColor({ light: '#6B7280', dark: '#9CA3AF' }, 'text');
  const secondaryLanguageLabel = secondaryLanguage ? t(`user.language.${secondaryLanguage}`) : '';

  useEffect(() => {
    stopTts();
  }, [onlyTrue]);

  useEffect(() => {
    return () => {
      stopTts();
    };
  }, []);

  const speakQuestion = (question: QuizQuestion) => {
    const text = question.translation?.text;
    if (!text) return;
    void speakTts(text, question.translation?.lang_code || i18n.language);
  };

  const speakSecondaryQuestion = (question: QuizQuestion) => {
    const text = question.secondaryTranslation?.text;
    if (!text) return;
    void speakTts(
      text,
      question.secondaryTranslation?.lang_code || secondaryLanguage || i18n.language
    );
  };

  const speakExplanation = (question: QuizQuestion) => {
    const text = question.translation?.explanation;
    if (!text) return;
    void speakTts(text, question.translation?.lang_code || i18n.language);
  };

  const speakSecondaryExplanation = (question: QuizQuestion) => {
    const text = question.secondaryTranslation?.explanation;
    if (!text) return;
    void speakTts(
      text,
      question.secondaryTranslation?.lang_code || secondaryLanguage || i18n.language
    );
  };

  const countsReady = ready && !loading;

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#2563EB" />
        </Pressable>
        <View style={styles.headerText}>
          <ThemedText type="title" style={styles.headerTitle} numberOfLines={1}>
            {batchTitle || t('study.title')}
          </ThemedText>
          <ThemedText style={[styles.headerSubtitle, { color: secondaryTextColor }]}>
            {t('study.title')}
          </ThemedText>
        </View>
      </View>

      <StudyFilterToggle
        value={onlyTrue}
        onChange={setOnlyTrue}
        trueCount={countsReady ? trueCount : undefined}
        falseCount={countsReady ? falseCount : undefined}
      />

      {error ? (
        <ThemedText style={[styles.emptyState, { color: secondaryTextColor }]}>
          {t('statistics.error')}
        </ThemedText>
      ) : loading || !ready ? (
        <ActivityIndicator size="large" color="#2563EB" style={styles.loader} />
      ) : (
        <FlatList
          data={filteredQuestions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <StudyQuestionItem
              question={item}
              imageUrl={images.getReviewUrl(item)}
              secondaryLanguageLabel={secondaryLanguageLabel}
              explanationEnabled={explanationEnabled}
              explanation={item.translation?.explanation || ''}
              secondaryExplanation={item.secondaryTranslation?.explanation || null}
              onSpeakQuestion={() => speakQuestion(item)}
              onSpeakSecondaryQuestion={() => speakSecondaryQuestion(item)}
              onSpeakExplanation={() => speakExplanation(item)}
              onSpeakSecondaryExplanation={() => speakSecondaryExplanation(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <ThemedText style={[styles.emptyState, { color: secondaryTextColor }]}>
              {onlyTrue ? t('study.emptyTrue') : t('study.emptyFalse')}
            </ThemedText>
          }
        />
      )}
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
    paddingBottom: 12,
    gap: 12,
  },
  backButton: { padding: 4 },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 20 },
  headerSubtitle: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  loader: { flex: 1 },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  emptyState: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 15,
    opacity: 0.8,
    paddingHorizontal: 24,
  },
});
