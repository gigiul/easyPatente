import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getSiteConfig } from "@/lib/siteConfig";
import {
  onboardingLanguages,
  onboardingSecondary,
} from "@/lib/onboardingLanguages";
import { fetchLanguages } from "@/queries/languages";
import { confirmOnboardingLanguages } from "@/queries/user";
import { useUserProfileStore } from "@/store/user";
import type { Language } from "@/types/languages";

export function OnboardingLanguageChoice() {
  const { t, i18n } = useTranslation();
  const profile = useUserProfileStore((state) => state.user);
  const site = getSiteConfig();
  const [languages, setLanguages] = useState<Language[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [support, setSupport] = useState<string | null>(
    profile?.lang_secondary ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"load" | "save" | null>(null);
  const [retry, setRetry] = useState(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    setError(null);
    void fetchLanguages()
      .then((rows) => {
        if (!active) return;
        const available = onboardingLanguages(rows, site);
        if (!available.length) throw Error("no_languages");
        setLanguages(available);
      })
      .catch(() => {
        if (active) setError("load");
      });
    return () => {
      active = false;
    };
  }, [site, retry]);
  const card = useThemeColor(
    { light: "#FFFFFF", dark: "#172033" },
    "background",
  );
  const muted = useThemeColor({ light: "#526077", dark: "#B9C4D7" }, "text");
  const selectedBackground = useThemeColor(
    { light: "#EFF6FF", dark: "#1E3A5F" },
    "background",
  );
  const border = useThemeColor(
    { light: "#D5DDE9", dark: "#43516A" },
    "background",
  );
  // Before selection, speak the dedicated site's language; native language names
  // remain readable even when the account still has the default Italian profile.
  const label = (key: string, values = {}) =>
    t(`languageSetup.${key}`, {
      lng: selected ?? site?.site ?? i18n.language,
      ...values,
    });
  const secondary =
    selected && languages
      ? onboardingSecondary(selected, languages, site, support)
      : null;
  const languageName = (code: string) => {
    const language = languages?.find((item) => item.code === code);
    return language?.native_name || language?.name || code;
  };
  const chooseSupport =
    !site && selected === "it" && (languages?.length ?? 0) > 2;
  const confirm = async () => {
    if (!selected || busy || !profile) return;
    const account = profile.id;
    setBusy(true);
    setError(null);
    try {
      await confirmOnboardingLanguages(selected, secondary);
      if (useUserProfileStore.getState().user?.id === account)
        await i18n.changeLanguage(selected);
    } catch {
      if (mounted.current) setError("save");
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <View style={styles.icon}>
              <Ionicons name="language-outline" size={30} color="#60A5FA" />
            </View>
            <ThemedText style={styles.eyebrow}>{label("eyebrow")}</ThemedText>
            <ThemedText accessibilityRole="header" style={styles.title}>
              {label("title")}
            </ThemedText>
            <ThemedText style={[styles.description, { color: muted }]}>
              {label("description")}
            </ThemedText>
            {!languages && !error && (
              <ActivityIndicator size="large" color="#3B82F6" />
            )}
            <View style={styles.options}>
              {languages?.map((language) => {
                const active = selected === language.code;
                return (
                  <Pressable
                    key={language.code}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active, disabled: busy }}
                    disabled={busy}
                    onPress={() => {
                      setSelected(language.code);
                      setError(null);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      {
                        backgroundColor: card,
                        borderColor: active ? "#3B82F6" : border,
                      },
                      active && { backgroundColor: selectedBackground },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.optionText}>
                      <ThemedText style={styles.languageName}>
                        {language.native_name || language.name}
                      </ThemedText>
                      {active && (
                        <ThemedText style={styles.primaryLabel}>
                          {label("primary")}
                        </ThemedText>
                      )}
                    </View>
                    <Ionicons
                      name={active ? "checkmark-circle" : "ellipse-outline"}
                      size={26}
                      color={active ? "#60A5FA" : muted}
                    />
                  </Pressable>
                );
              })}
            </View>
            {chooseSupport && (
              <View style={styles.support}>
                <ThemedText type="defaultSemiBold">
                  {label("supportTitle")}
                </ThemedText>
                <View style={styles.supportChoices}>
                  {[
                    null,
                    ...languages!
                      .filter((item) => item.code !== selected)
                      .map((item) => item.code),
                  ].map((code) => (
                    <Pressable
                      key={code ?? "none"}
                      accessibilityRole="radio"
                      disabled={busy}
                      accessibilityState={{
                        checked: secondary === code,
                        disabled: busy,
                      }}
                      onPress={() => setSupport(code)}
                      style={[
                        styles.chip,
                        {
                          borderColor: secondary === code ? "#3B82F6" : border,
                        },
                        secondary === code && {
                          backgroundColor: selectedBackground,
                        },
                      ]}
                    >
                      <ThemedText>
                        {code ? languageName(code) : label("none")}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            {selected && (
              <ThemedText
                accessibilityLiveRegion="polite"
                style={[styles.description, { color: muted }]}
              >
                {secondary
                  ? label("paired", { language: languageName(secondary) })
                  : label("single")}
              </ThemedText>
            )}
            {error && (
              <ThemedText accessibilityRole="alert" style={styles.error}>
                {label(error === "load" ? "loadError" : "saveError")}
              </ThemedText>
            )}
            {error === "load" ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setRetry((value) => value + 1)}
                style={styles.continue}
              >
                <ThemedText style={styles.continueText}>
                  {label("retry")}
                </ThemedText>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={!selected || busy}
                accessibilityState={{ disabled: !selected || busy }}
                onPress={() => void confirm()}
                style={[
                  styles.continue,
                  (!selected || busy) && styles.disabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <ThemedText style={styles.continueText}>
                    {selected
                      ? label("continue", { language: languageName(selected) })
                      : label("choose")}
                  </ThemedText>
                )}
              </Pressable>
            )}
            <ThemedText style={[styles.footnote, { color: muted }]}>
              {label("changeLater")}
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    paddingVertical: 36,
  },
  content: { width: "100%", maxWidth: 440, gap: 18 },
  icon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "#1E3A5F",
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    color: "#60A5FA",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  title: { fontSize: 32, lineHeight: 40, fontWeight: "700" },
  description: { fontSize: 15, lineHeight: 23 },
  options: { gap: 12 },
  option: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 18,
    borderWidth: 2,
    borderRadius: 16,
    gap: 12,
  },
  optionText: { flex: 1, gap: 3 },
  languageName: { fontSize: 20, lineHeight: 28, fontWeight: "600" },
  primaryLabel: { color: "#60A5FA", fontSize: 13, lineHeight: 18 },
  pressed: { opacity: 0.8 },
  support: { gap: 12 },
  supportChoices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  continue: {
    backgroundColor: "#2563EB",
    borderRadius: 14,
    padding: 17,
    minHeight: 58,
    alignItems: "center",
    justifyContent: "center",
  },
  continueText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
    textAlign: "center",
  },
  disabled: { opacity: 0.45 },
  footnote: { fontSize: 13, lineHeight: 20, textAlign: "center" },
  error: { color: "#EF4444" },
});
