import { QuestionCard } from '@/components/quiz/QuestionCard';
import { ThemedText } from '@/components/ThemedText';
import { useQuizColors } from '@/hooks/useQuizColors';
import type { QuizQuestion } from '@/store/quizQuestions';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

interface StudyQuestionItemProps {
  question: QuizQuestion;
  imageUrl: string | null;
  secondaryLanguageLabel: string;
  explanationEnabled: boolean;
  explanation: string;
  secondaryExplanation: string | null;
  onSpeakQuestion: () => void;
  onSpeakSecondaryQuestion: () => void;
  onSpeakExplanation: () => void;
  onSpeakSecondaryExplanation: () => void;
}

/**
 * Read-only question card used by the study lists. It reuses the quiz
 * QuestionCard for text/image/translation playback and adds the correct answer
 * plus the already cached explanation (if any).
 */
export function StudyQuestionItem({
  question,
  imageUrl,
  secondaryLanguageLabel,
  explanationEnabled,
  explanation,
  secondaryExplanation,
  onSpeakQuestion,
  onSpeakSecondaryQuestion,
  onSpeakExplanation,
  onSpeakSecondaryExplanation,
}: StudyQuestionItemProps) {
  const { t } = useTranslation();
  const { textColor, iconColor, cardBackgroundColor, secondaryBackgroundColor, borderColor } =
    useQuizColors();

  const isCorrect = question.is_correct;

  return (
    <View style={styles.item}>
      <QuestionCard
        question={question}
        text={question.translation?.text || ''}
        secondaryText={question.secondaryTranslation?.text || null}
        languageLabel={secondaryLanguageLabel}
        imageUrl={imageUrl}
        onSpeak={onSpeakQuestion}
        onSpeakSecondary={onSpeakSecondaryQuestion}
      />

      <View style={styles.answerRow}>
        <View style={[styles.answerBadge, isCorrect ? styles.answerBadgeTrue : styles.answerBadgeFalse]}>
          <Ionicons
            name={isCorrect ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={isCorrect ? '#059669' : '#DC2626'}
          />
          <ThemedText style={[styles.answerText, { color: isCorrect ? '#047857' : '#B91C1C' }]}>
            {t('study.correctAnswer', {
              answer: isCorrect ? t('quiz.true') : t('quiz.false'),
            })}
          </ThemedText>
        </View>
      </View>

      {explanationEnabled && explanation ? (
        <View
          style={[
            styles.explanationCard,
            { backgroundColor: secondaryBackgroundColor, borderColor },
          ]}
        >
          <View style={styles.explanationHeader}>
            <View style={styles.explanationBadge}>
              <Ionicons name="bulb" size={16} color="#F59E0B" />
              <ThemedText style={styles.explanationBadgeText}>{t('quiz.explanation')}</ThemedText>
            </View>
            <Pressable
              onPress={onSpeakExplanation}
              style={[styles.speakButton, { backgroundColor: cardBackgroundColor }]}
            >
              <Ionicons name="volume-high" size={18} color="#F59E0B" />
            </Pressable>
          </View>

          <ThemedText style={[styles.explanationText, { color: textColor }]}>
            {explanation}
          </ThemedText>

          {secondaryExplanation ? (
            <View
              style={[
                styles.secondaryCard,
                { backgroundColor: cardBackgroundColor, borderColor },
              ]}
            >
              <View style={styles.secondaryHeader}>
                <View style={[styles.languageBadge, { backgroundColor: borderColor }]}>
                  <ThemedText style={[styles.languageBadgeText, { color: iconColor }]}>
                    {secondaryLanguageLabel}
                  </ThemedText>
                </View>
                <Pressable
                  onPress={onSpeakSecondaryExplanation}
                  style={[styles.speakButton, { backgroundColor: borderColor }]}
                >
                  <Ionicons name="volume-high" size={18} color="#6B7280" />
                </Pressable>
              </View>
              <ThemedText style={[styles.secondaryExplanation, { color: iconColor }]}>
                {secondaryExplanation}
              </ThemedText>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    marginBottom: 22,
  },
  answerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -4,
  },
  answerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  answerBadgeTrue: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  answerBadgeFalse: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  answerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  explanationCard: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  explanationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  explanationBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F59E0B',
  },
  speakButton: {
    padding: 5,
    borderRadius: 8,
  },
  explanationText: {
    fontSize: 14,
    lineHeight: 21,
  },
  secondaryCard: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  languageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  languageBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  secondaryExplanation: {
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
  },
});
