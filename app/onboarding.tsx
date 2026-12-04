import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { ThemedButton } from '@/components/ThemedButton';
import { useUserProfileStore } from '@/store/user';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/hooks/useLanguage';
import { checkpoint, type TutorialState } from '@/lib/onboarding';
import { track } from '@/lib/productAnalytics';
import { fetchCategories } from '@/queries/categories';
import { fetchQuizBatchesByCategory } from '@/queries/quizBatches';
import it from '@/i18n/locales/it.json';
import es from '@/i18n/locales/es.json';
import bn from '@/i18n/locales/bn.json';
export default function Onboarding() {
  const params = useLocalSearchParams<{ step?: string; replay?: string }>();
  const replay = params.replay === '1',
    entry_point = replay ? 'profile_replay' : 'first_run';
  const [step, setStep] = useState(Math.min(4, Math.max(1, Number(params.step) || 1)));
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const busy = useRef(false),
    lastEvent = useRef(0);
  const uid = useUserProfileStore((s) => s.user?.id);
  const router = useRouter(),
    { t } = useTranslation(),
    { secondaryLanguage, currentLanguage } = useLanguage();
  useEffect(() => {
    if (lastEvent.current === step) return;
    if (!lastEvent.current) {
      track('tutorial_started', { entry_point });
      if (uid && !replay) void checkpoint(uid, 'in_progress', step).catch(() => {});
    }
    lastEvent.current = step;
    track('tutorial_step_viewed', { entry_point, step: String(step) as '1' | '2' | '3' | '4' });
  }, [step, entry_point]);
  const navigate = async (target: number, state: TutorialState = 'in_progress', quiz = false) => {
    if (busy.current || !uid) return;
    busy.current = true;
    try {
      if (!replay) await checkpoint(uid, state, target).catch(() => {});
      if (state === 'in_progress') {
        setStep(target);
        return;
      }
      track(state === 'skipped' ? 'tutorial_skipped' : 'tutorial_completed', { entry_point });
      if (quiz) {
        try {
          const category = (await fetchCategories(currentLanguage)).find((c) => c.is_active && !c.is_premium);
          const module =
            category &&
            (await fetchQuizBatchesByCategory(category.id)).find((b) => b.batch_type === 'module');
          if (module) {
            router.replace({
              pathname: '/quiz',
              params: {
                batchId: module.id,
                batchTitle: t('quiz.moduleName', { number: module.moduleIndex }),
              },
            });
            return;
          }
        } catch {
          /* Home provides the category picker. */
        }
        router.replace({ pathname: '/(tabs)', params: { tutorialFallback: '1' } });
        return;
      }
      router.replace('/(tabs)');
    } finally {
      busy.current = false;
    }
  };
  const secondary = { it, es, bn }[secondaryLanguage as 'it' | 'es' | 'bn']?.tutorial;
  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 60, gap: 16 }}>
        <ThemedText>{t('tutorial.progress', { step })}</ThemedText>
        <ThemedText type="title" accessibilityRole="header">
          {t('tutorial.title' + step)}
        </ThemedText>
        {step === 1 && <ThemedText>{t('tutorial.intro')}</ThemedText>}
        {step === 2 && (
          <>
            <ThemedText>{t('tutorial.example')}</ThemedText>
            <ThemedText>{t('tutorial.question')}</ThemedText>
            <ThemedButton title={t('tutorial.true')} onPress={() => setAnswer(true)} />
            <ThemedButton title={t('tutorial.false')} onPress={() => setAnswer(false)} />
            {answer !== null && (
              <ThemedText accessibilityLiveRegion="polite">
                {t(answer ? 'tutorial.correct' : 'tutorial.incorrect')}
              </ThemedText>
            )}
          </>
        )}
        {step === 3 && (
          <>
            <ThemedButton title={t('tutorial.explain')} onPress={() => setOpen(true)} />
            {open && (
              <View>
                <ThemedText>{t('tutorial.reason')}</ThemedText>
                {secondary && <ThemedText>{secondary.reason}</ThemedText>}
              </View>
            )}
          </>
        )}
        {(step === 1 || (step === 2 && answer !== null) || (step === 3 && open)) && (
          <ThemedButton
            title={t(step === 1 ? 'tutorial.start' : 'tutorial.next')}
            onPress={() => void navigate(step + 1)}
          />
        )}
        {step === 4 && (
          <>
            <ThemedButton
              title={t('tutorial.module')}
              onPress={() => void navigate(step, 'completed', true)}
            />
            <ThemedButton title={t('tutorial.home')} onPress={() => void navigate(step, 'completed')} />
          </>
        )}
        {step > 1 && <ThemedButton title={t('tutorial.back')} onPress={() => void navigate(step - 1)} />}
        {step < 4 && (
          <ThemedButton title={t('tutorial.skip')} onPress={() => void navigate(step, 'skipped')} />
        )}
      </ScrollView>
    </ThemedView>
  );
}
