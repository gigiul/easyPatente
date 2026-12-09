import { useState, useSyncExternalStore } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";
import {
  chooseProduct,
  consentInitialized,
  currentChoice,
  productAvailable,
  subscribeChoice,
} from "@/lib/productAnalytics";
import { useThemeColor } from "@/hooks/useThemeColor";
import { ThemedText } from "./ThemedText";

export function ProductConsent({
  settings = false,
  language,
}: {
  settings?: boolean;
  language?: string;
}) {
  const choice = useSyncExternalStore(
    subscribeChoice,
    currentChoice,
    () => null,
  );
  const initialized = useSyncExternalStore(
    subscribeChoice,
    consentInitialized,
    () => false,
  );
  const { t } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const background = useThemeColor(
    { light: "#FFFFFF", dark: "#172033" },
    "background",
  );
  const text = useThemeColor({ light: "#243247", dark: "#D6DEEB" }, "text");
  const border = useThemeColor(
    { light: "#D5DDE9", dark: "#43516A" },
    "background",
  );
  const label = (key: string) =>
    t("tracking." + key, language ? { lng: language } : {});
  const choose = async (yes: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await chooseProduct(yes);
      setOpen(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  const dismiss = () => {
    if (settings) {
      setOpen(false);
      setError(false);
    } else void choose(false);
  };
  if (!productAvailable && !choice) return null;
  const visible = initialized && (open || (!settings && (!choice || error)));
  return (
    <>
      {settings && (
        <View
          style={[
            styles.settings,
            { backgroundColor: background, borderColor: border },
          ]}
        >
          <ThemedText style={styles.settingsTitle}>{label("title")}</ThemedText>
          <ThemedText style={{ color: text }}>
            {label(choice ?? "undecided")}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(true)}
            style={styles.manage}
          >
            <ThemedText style={styles.link}>{label("manage")}</ThemedText>
          </Pressable>
        </View>
      )}
      <Modal
        accessibilityLabel={label("title")}
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={dismiss}
      >
        <View style={styles.backdrop}>
          <View
            accessibilityViewIsModal
            accessibilityLabel={label("title")}
            style={[
              styles.sheet,
              { backgroundColor: background, borderColor: border },
            ]}
          >
            <ScrollView bounces={false} contentContainerStyle={styles.content}>
              <View style={styles.heading}>
                <View style={styles.icon}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={23}
                    color="#60A5FA"
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={label(
                    settings ? "close" : "continueWithout",
                  )}
                  disabled={busy}
                  onPress={dismiss}
                  style={styles.close}
                >
                  <Ionicons name="close" size={23} color={text} />
                </Pressable>
              </View>
              <ThemedText accessibilityRole="header" aria-level={2} style={styles.title}>
                {label("title")}
              </ThemedText>
              <ThemedText style={[styles.description, { color: text }]}>
                {label("notice")}
              </ThemedText>
              <Pressable
                accessibilityRole="link"
                disabled={busy}
                onPress={() => {
                  setOpen(false);
                  router.push("/privacy");
                }}
              >
                <ThemedText style={styles.link}>
                  {label("privacyLink")}
                </ThemedText>
              </Pressable>
              {error && (
                <ThemedText
                  accessibilityRole="alert"
                  style={{ color: "#EF4444" }}
                >
                  {label("retry")}
                </ThemedText>
              )}
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={() => void choose(false)}
                  style={[styles.button, { borderColor: border }]}
                >
                  <ThemedText style={[styles.buttonText, { color: text }]}>
                    {label("refuse")}
                  </ThemedText>
                </Pressable>
                {productAvailable && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: busy }}
                    disabled={busy}
                    onPress={() => void choose(true)}
                    style={[styles.button, styles.accept]}
                  >
                    {busy ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <ThemedText
                        style={[styles.buttonText, { color: "#FFFFFF" }]}
                      >
                        {label("accept")}
                      </ThemedText>
                    )}
                  </Pressable>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(5, 12, 26, 0.62)",
    justifyContent: "flex-end",
    alignItems: "center",
    padding: 16,
    paddingBottom: 24,
  },
  sheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "90%",
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 30,
  },
  content: { padding: 24, gap: 16 },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  icon: {
    backgroundColor: "rgba(59,130,246,0.12)",
    padding: 11,
    borderRadius: 14,
  },
  close: { padding: 8 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: "700" },
  description: { fontSize: 16, lineHeight: 24 },
  link: { color: "#60A5FA", fontSize: 14, fontWeight: "600" },
  actions: { gap: 10, marginTop: 4 },
  button: {
    minHeight: 50,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 13,
  },
  accept: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  buttonText: { fontSize: 16, fontWeight: "600", textAlign: "center" },
  settings: {
    marginVertical: 20,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  settingsTitle: { fontSize: 18, fontWeight: "700" },
  manage: { paddingVertical: 8 },
});
