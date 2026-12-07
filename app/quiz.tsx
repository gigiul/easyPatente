import { GuideTarget } from '@/components/Walkthrough';
import { useWalkthrough } from '@/store/walkthrough';
import { AnswerBar } from '@/components/quiz/AnswerBar';
import { AnsweredSection } from '@/components/quiz/AnsweredSection';
import { QuestionCard } from '@/components/quiz/QuestionCard';
import { QuizBottomNav } from '@/components/quiz/QuizBottomNav';
import { QuizHeader } from '@/components/quiz/QuizHeader';
import { QuizResultsScreen } from '@/components/quiz/QuizResultsScreen';
import { ThemedButton } from '@/components/ThemedButton';
import { QuizSaveStatus } from '@/components/quiz/QuizSaveStatus';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { usePreventScreenCapture } from '@/hooks/usePreventScreenCapture';
import { useQuizColors } from '@/hooks/useQuizColors';
import { useQuizExplanations } from '@/hooks/useQuizExplanations';
import { useQuizProgression } from '@/hooks/useQuizProgression';
import { useQuizQuestions } from '@/hooks/useQuizQuestions';
import { useQuizSession } from '@/hooks/useQuizSession';
import { useSignedQuizImages } from '@/hooks/useSignedQuizImages';
import { speak as speakTts, stop as stopTts } from '@/lib/tts';
import { useChatStore } from '@/store/chat';
import { useFeatureFlagsStore } from '@/store/featureFlags';
import type { QuizQuestion } from '@/store/quizQuestions';
import { useUserProfileStore } from '@/store/user';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';

/** Stable empty list so the review images are only resolved once the quiz is completed. */
const NO_QUESTIONS: QuizQuestion[] = [];

export default function QuizScreen() {
  const { t, i18n } = useTranslation();
  const { batchId, batchTitle, guided, tourReplay } = useLocalSearchParams<{ batchId: string; batchTitle: string; guided?: string; tourReplay?: string }>();
  const preview = guided === '1';
  const tour = useWalkthrough(s => s.session);
  const recoverGuide = useRef(preview && !tour);
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id || '';
  useEffect(() => {
    if (recoverGuide.current && preview && !tour) {
      recoverGuide.current = false;
      router.replace({ pathname: '/onboarding' as any, params: { step: '3', replay: tourReplay === '1' ? '1' : '0' } });
    }
  }, [preview, tour, tourReplay, router]);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const { secondaryLanguage } = useLanguage();

  const {
    progress,
    loading: progressLoading,
    error: progressError,
    loadedBatchId,
    refresh: refreshProgression,
  } = useQuizProgression(userId, String(batchId), i18n.language, secondaryLanguage, !preview);
  const { questions, ready: questionsReady } = useQuizQuestions(
    String(batchId),
    i18n.language,
    secondaryLanguage
  );

  const explanationEnabled = useFeatureFlagsStore((state) => state.flags.explanation);
  const chatExplanationEnabled = useFeatureFlagsStore((state) => state.flags.chat_explanation);
  const profile = useUserProfileStore((state) => state.user);

  // Prevent screenshots (no-op on web via hook wrapper)
  usePreventScreenCapture();

  const quiz = useQuizSession({
    userId: preview ? '' : userId,
    batchId: String(batchId),
    questions,
    progress,
    progressLoading,
    loadedBatchId,
    refreshProgression, primaryLanguage: i18n.language, secondaryLanguage,
  });

  const quizScroll = useRef<ScrollView>(null);
  useEffect(() => {
    if (preview && quiz.hasAnswered) {
      const frame = requestAnimationFrame(() => quizScroll.current?.scrollToEnd({ animated: true }));
      return () => cancelAnimationFrame(frame);
    }
  }, [preview, quiz.hasAnswered]);
  const question = quiz.currentQuestion;
  const explanations = useQuizExplanations({
    language: i18n.language,
    secondaryLanguage,
    question,
  });
  const images = useSignedQuizImages(
    questions,
    quiz.currentQuestionIndex,
    quiz.quizCompleted ? quiz.incorrectQuestions : NO_QUESTIONS
  );
  const colors = useQuizColors();

  const translatedQuestion = question?.translation?.text || '';
  const explanation = explanations.getExplanation(question);
  const secondaryText = explanations.getSecondaryText(question);
  const secondaryExplanation = explanations.getSecondaryExplanation(question);
  const secondaryLanguageLabel = secondaryLanguage ? t(`user.language.${secondaryLanguage}`) : '';

  // La lingua da usare e' quella del testo che sta per essere letto, non uno
  // stato globale: cosi' testo e voce non possono mai disallinearsi.
  const primaryLangCode = question?.translation?.lang_code || i18n.language;
  const secondaryLangCode = question?.secondaryTranslation?.lang_code || secondaryLanguage;

  const handleSpeakQuestion = () => {
    if (!questionsReady) return;
    void speakTts(translatedQuestion, primaryLangCode);
  };
  const handleSpeakSecondaryQuestion = () => {
    if (!questionsReady || !secondaryText || !secondaryLangCode) return;
    void speakTts(secondaryText, secondaryLangCode);
  };
  const handleSpeakExplanation = () => {
    if (!questionsReady) return;
    void speakTts(explanation, primaryLangCode);
  };
  const handleSpeakSecondaryExplanation = () => {
    if (!questionsReady || !secondaryExplanation || !secondaryLangCode) return;
    void speakTts(secondaryExplanation, secondaryLangCode);
  };

  // Ferma il TTS quando cambia batch o domanda
  useEffect(() => {
    stopTts();
  }, [batchId]);
  useEffect(() => {
    stopTts();
  }, [quiz.currentQuestionIndex]);

  // Ferma il TTS quando si esce dalla schermata quiz
  useEffect(() => {
    return () => {
      stopTts();
    };
  }, []);

  const handleAskAIChat = useCallback(() => {
    if (!translatedQuestion) return;
    sendMessage(translatedQuestion, i18n.language, [], question?.id);
    router.navigate('/(tabs)/chat');
  }, [translatedQuestion, question?.id, i18n.language, sendMessage, router]);

  if (progressError) return <ThemedView style={styles.container}><ThemedText>{t('statistics.error')}</ThemedText><ThemedButton title={t('statistics.retry')} onPress={refreshProgression} /></ThemedView>;

  if (progressLoading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" color="#2563EB" style={{ flex: 1 }} />
      </ThemedView>
    );
  }

  if (quiz.quizCompleted) {
    return (
      <ThemedView style={styles.container}><QuizSaveStatus state={quiz.saveState} onRetry={quiz.retry} />
      <QuizResultsScreen
        title={String(batchTitle ?? '')}
        score={quiz.score}
        incorrectCount={quiz.incorrectCount}
        questions={questions}
        incorrectQuestions={quiz.incorrectQuestions}
        answers={quiz.answers}
        explanationEnabled={explanationEnabled}
        secondaryLanguage={secondaryLanguage}
        explanations={explanations}
        images={images}
        previousDisabled={true}
        onBack={() => router.back()}
        onPrevious={quiz.previous}
        onReset={quiz.reset}
      /></ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.container, { backgroundColor: colors.backgroundColor }]}>
      <QuizSaveStatus state={quiz.saveState} onRetry={quiz.retry} />
      <GuideTarget id={preview ? 'progress' : undefined}>
      <QuizHeader
        title={String(batchTitle ?? '')}
        progressPercent={quiz.progressPercent}
        progressLabel={`${quiz.currentQuestionIndex + 1}/${questions.length}`}
        onBack={() => router.back()}
      />
      </GuideTarget>

      <ScrollView
        ref={quizScroll}
        key="quiz-scroll"
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <GuideTarget id={preview && questionsReady ? 'question' : undefined}>
        <QuestionCard
          key={question?.id ?? 'no-question'}
          question={question}
          text={translatedQuestion}
          secondaryText={secondaryText}
          languageLabel={secondaryLanguageLabel}
          imageUrl={images.getUrl(question?.image_filename)}
          onSpeak={handleSpeakQuestion}
          onSpeakSecondary={handleSpeakSecondaryQuestion}
        />

        </GuideTarget>

        {quiz.hasAnswered && (
          <GuideTarget id={preview ? 'feedback' : undefined}>
          <AnsweredSection
            isCorrect={quiz.isCorrect}
            userAnswer={quiz.userAnswer}
            questionIsCorrect={!!question?.is_correct}
            explanationEnabled={preview ? false : explanationEnabled}
            chatExplanationEnabled={chatExplanationEnabled}
            showChatAI={!preview && !!profile?.has_ai}
            onAskAI={handleAskAIChat}
            explanation={explanation}
            explanationLoading={explanations.isLoading(question)}
            onFetchExplanation={() => explanations.fetch(question)}
            onSpeakExplanation={handleSpeakExplanation}
            secondaryExplanation={secondaryExplanation}
            secondaryLanguageLabel={secondaryLanguageLabel}
            onSpeakSecondaryExplanation={handleSpeakSecondaryExplanation}
          />
          </GuideTarget>
        )}
      </ScrollView>

      {!quiz.hasAnswered && <GuideTarget id={preview ? 'answer' : undefined}><AnswerBar onAnswer={(value) => {
        quiz.answer(value);
        if (preview) useWalkthrough.getState().advance('feedback');
      }} /></GuideTarget>}

      <QuizBottomNav
        guided={preview}
        onPrevious={quiz.previous}
        previousDisabled={quiz.currentQuestionIndex === 0}
        counter={`${quiz.currentQuestionIndex + 1} / ${questions.length}`}
        right={{
          label: quiz.hasAnswered ? t('quiz.nextQuestion') : t('quiz.skipQuestion'),
          icon: 'chevron-forward',
          onPress: () => { quiz.next(); if (preview) useWalkthrough.getState().advance('done'); },
          disabled: quiz.currentQuestionIndex === questions.length,
          reverse: true,
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 20,
  },
});
