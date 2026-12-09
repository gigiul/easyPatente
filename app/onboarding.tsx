import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useUserProfileStore } from "@/store/user";
import { useWalkthrough, type TourStep } from "@/store/walkthrough";
import { fetchCategories } from "@/queries/categories";
import { fetchQuizBatchesByCategory } from "@/queries/quizBatches";
import { OnboardingLanguageChoice } from "@/components/OnboardingLanguageChoice";
import { clampSiteLanguages } from "@/lib/siteConfig";
import { checkpoint } from "@/lib/onboarding";

export default function Onboarding() {
  const { step, replay } = useLocalSearchParams<{
    step?: string;
    replay?: string;
  }>();
  const profile = useUserProfileStore((state) => state.user);
  const uid = profile?.id;
  const needsLanguage =
    replay !== "1" && !profile?.onboarding_language_confirmed;
  const preferredLanguage = clampSiteLanguages(
    profile?.lang_primary,
    profile?.lang_secondary,
  ).primary;
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const exiting = useRef(false);
  useEffect(() => {
    if (
      !uid ||
      needsLanguage ||
      (preferredLanguage && preferredLanguage !== i18n.language)
    )
      return;
    let active = true;
    setError(false);
    void (async () => {
      try {
        const category = (await fetchCategories(i18n.language)).find(
          (item) => item.is_active && !item.is_hard && !item.is_premium,
        );
        if (!category) throw Error("category");
        const batch = (await fetchQuizBatchesByCategory(category.id)).find(
          (item) => item.batch_type === "module",
        );
        if (!batch) throw Error("module");
        if (!active || exiting.current) return;
        const stage = Math.min(4, Math.max(1, Number(step) || 1));
        const target: TourStep =
          stage === 1 ? "category" : stage === 2 ? "module" : "question";
        const session = {
          account: uid,
          replay: replay === "1",
          categoryId: category.id,
          categoryName: category.name,
          batchId: batch.id,
          batchTitle: t("quiz.moduleName", { number: batch.moduleIndex }),
        };
        useWalkthrough.getState().start(session, target);
        if (stage === 1) router.replace("/(tabs)");
        else if (stage === 2)
          router.replace({
            pathname: "/quizBatch",
            params: {
              categoryId: category.id,
              categoryName: category.name,
              guided: "1",
              tourReplay: replay === "1" ? "1" : "0",
            },
          });
        else
          router.replace({
            pathname: "/quiz",
            params: {
              batchId: batch.id,
              batchTitle: session.batchTitle,
              guided: "1",
              tourReplay: replay === "1" ? "1" : "0",
            },
          });
      } catch {
        if (active) setError(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    uid,
    needsLanguage,
    preferredLanguage,
    step,
    replay,
    i18n.language,
    router,
    t,
    retry,
  ]);
  const exit = async () => {
    if (exiting.current) return;
    exiting.current = true;
    if (uid && replay !== "1")
      await checkpoint(uid, "skipped", 1).catch(() => {});
    useWalkthrough.getState().stop();
    router.replace("/(tabs)");
  };
  if (uid && needsLanguage) return <OnboardingLanguageChoice key={uid} />;
  return (
    <ThemedView style={styles.screen}>
      <View style={styles.content}>
        <ThemedText type="subtitle">
          {t(error ? "walkthrough.unavailable" : "walkthrough.preparing")}
        </ThemedText>
        {error ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetry((value) => value + 1)}
            style={styles.retry}
          >
            <ThemedText>{t("statistics.retry")}</ThemedText>
          </Pressable>
        ) : (
          <ActivityIndicator size="large" color="#3B82F6" />
        )}
        <Pressable accessibilityRole="button" onPress={() => void exit()}>
          <ThemedText>{t("walkthrough.home")}</ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  content: { width: "100%", maxWidth: 440, gap: 24, alignItems: "center" },
  retry: { padding: 12 },
});
