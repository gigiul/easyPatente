import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";
import {
  useWalkthrough,
  tourStages,
  type TourTarget,
} from "@/store/walkthrough";
import { checkpoint } from "@/lib/onboarding";
import { track } from "@/lib/productAnalytics";
import { ThemedText } from "./ThemedText";
import { useThemeColor } from "@/hooks/useThemeColor";

export function GuideTarget({
  id,
  children,
}: {
  id?: TourTarget;
  children: ReactNode;
}) {
  const node = useRef<View>(null);
  const register = useWalkthrough((state) => state.register);
  const measure = useCallback(() => {
    if (id && node.current) register(id, node.current);
  }, [id, register]);
  useEffect(() => {
    measure();
    return () => {
      if (id) register(id, null);
    };
  }, [id, measure, register]);
  if (!id) return <>{children}</>;
  return (
    <View ref={node} collapsable={false} onLayout={measure}>
      {children}
    </View>
  );
}

type Rect = { x: number; y: number; width: number; height: number };
const targets: Record<string, TourTarget> = { done: "progress" };
const routes = { category: "/", module: "/quizBatch" };
export function Walkthrough() {
  const {
    session,
    step,
    targets: nodes,
    run,
    advance,
    stop,
  } = useWalkthrough();
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const { width, height } = useWindowDimensions();
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardHeight, setCardHeight] = useState(220);
  const [busy, setBusy] = useState(false);
  const finishing = useRef(false);
  const lastStage = useRef("");
  const background = useThemeColor(
    { light: "#FFFFFF", dark: "#172033" },
    "background",
  );
  const muted = useThemeColor({ light: "#526077", dark: "#B9C4D7" }, "text");
  const stage = tourStages[step];
  const node = nodes[targets[step] ?? (step as TourTarget)];
  const expectedRoute = routes[step as keyof typeof routes] ?? "/quiz";
  const onRoute = pathname === expectedRoute;
  useEffect(() => {
    if (!session) {
      lastStage.current = "";
      return;
    }
    const key = `${run}:${stage}`;
    if (lastStage.current === key) return;
    lastStage.current = key;
    const entry_point = session.replay ? "profile_replay" : "first_run";
    if (stage === 1) track("tutorial_started", { entry_point });
    track("tutorial_step_viewed", {
      entry_point,
      step: String(stage) as "1" | "2" | "3" | "4",
    });
    if (!session.replay)
      void checkpoint(session.account, "in_progress", stage).catch(() => {});
  }, [run, session, stage]);
  useEffect(() => {
    setRect(null);
    if (!session || !node || !onRoute) return;
    const measure = () =>
      node.measureInWindow((x, y, w, h) => {
        if (!w || !h) {
          setRect(null);
          return;
        }
        const left = Math.max(8, x - 5);
        const top = Math.max(8, y - 5);
        const next = {
          x: left,
          y: top,
          width: Math.max(0, Math.min(width - 8, x + w + 5) - left),
          height: Math.max(0, Math.min(height - 8, y + h + 5) - top),
        };
        setRect((old) =>
          old &&
          Object.keys(next).every(
            (key) =>
              Math.abs(old[key as keyof Rect] - next[key as keyof Rect]) < 1,
          )
            ? old
            : next,
        );
      });
    measure();
    const timer = setInterval(measure, 200);
    return () => clearInterval(timer);
  }, [session, node, onRoute, width, height]);
  const finish = async (skipped: boolean, startModule = false) => {
    if (!session || finishing.current) return;
    finishing.current = true;
    setBusy(true);
    try {
      if (!session.replay)
        await checkpoint(
          session.account,
          skipped ? "skipped" : "completed",
          stage,
        ).catch(() => {});
      track(skipped ? "tutorial_skipped" : "tutorial_completed", {
        entry_point: session.replay ? "profile_replay" : "first_run",
      });
      stop();
      router.replace(
        startModule
          ? {
              pathname: "/quiz",
              params: {
                batchId: session.batchId,
                batchTitle: session.batchTitle,
                guided: "0",
              },
            }
          : "/(tabs)",
      );
    } finally {
      finishing.current = false;
      setBusy(false);
    }
  };
  if (!session) return null;
  const interactive = ["category", "module", "answer", "navigation"].includes(
    step,
  );
  const cardWidth = Math.min(380, width - 32);
  const left = rect
    ? Math.min(width - cardWidth - 16, Math.max(16, rect.x))
    : (width - cardWidth) / 2;
  const below = rect ? rect.y + rect.height + 16 : 0;
  const top =
    rect && below + cardHeight < height - 16
      ? below
      : rect && rect.y - cardHeight - 16 > 16
        ? rect.y - cardHeight - 16
        : Math.max(16, height - cardHeight - 24);
  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      {rect ? (
        <>
          <Pressable
            style={[
              styles.shade,
              { top: 0, left: 0, right: 0, height: rect.y },
            ]}
          />
          <Pressable
            style={[
              styles.shade,
              { top: rect.y, left: 0, width: rect.x, height: rect.height },
            ]}
          />
          <Pressable
            style={[
              styles.shade,
              {
                top: rect.y,
                left: rect.x + rect.width,
                right: 0,
                height: rect.height,
              },
            ]}
          />
          <Pressable
            style={[
              styles.shade,
              { top: rect.y + rect.height, left: 0, right: 0, bottom: 0 },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.spotlight,
              {
                left: rect.x,
                top: rect.y,
                width: rect.width,
                height: rect.height,
              },
            ]}
          />
          {!interactive && (
            <Pressable
              style={{
                position: "absolute",
                left: rect.x,
                top: rect.y,
                width: rect.width,
                height: rect.height,
              }}
            />
          )}
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.shade]} />
      )}
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          {
            backgroundColor: background,
            left,
            top,
            width: cardWidth,
            maxHeight: height - 32,
          },
        ]}
        onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)}
      >
        <View style={styles.row}>
          <ThemedText style={styles.eyebrow}>
            {t("walkthrough.progress", { step: stage })}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("walkthrough.skip")}
            disabled={busy}
            onPress={() => void finish(true)}
            style={styles.close}
          >
            <Ionicons name="close" size={21} color={muted} />
          </Pressable>
        </View>
        <ThemedText accessibilityRole="header" style={styles.title}>
          {t(`walkthrough.${step}Title`)}
        </ThemedText>
        <ThemedText style={{ color: muted, lineHeight: 23 }}>
          {t(`walkthrough.${step}Text`)}
        </ThemedText>
        {!rect ? (
          <View style={styles.row}>
            <ActivityIndicator color="#3B82F6" />
            <ThemedText style={{ color: muted }}>
              {t("walkthrough.loading")}
            </ThemedText>
          </View>
        ) : interactive ? (
          <ThemedText style={styles.hint}>{t("walkthrough.tap")}</ThemedText>
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            style={styles.primary}
            onPress={() =>
              step === "done"
                ? void finish(false, true)
                : advance(step === "question" ? "answer" : "navigation")
            }
          >
            <ThemedText style={styles.primaryText}>
              {t(step === "done" ? "walkthrough.begin" : "walkthrough.next")}
            </ThemedText>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void finish(step !== "done")}
          style={styles.secondary}
        >
          <ThemedText style={{ color: muted, fontSize: 14 }}>
            {t(step === "done" ? "walkthrough.home" : "walkthrough.skip")}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 10000, elevation: 30 },
  shade: { position: "absolute", backgroundColor: "rgba(5, 12, 26, 0.72)" },
  spotlight: {
    position: "absolute",
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "#93C5FD",
  },
  card: {
    position: "absolute",
    borderRadius: 20,
    padding: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: "#6483B4",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 32,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  eyebrow: {
    color: "#60A5FA",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  close: { padding: 4 },
  title: { fontSize: 21, lineHeight: 27, fontWeight: "700" },
  hint: { color: "#60A5FA", fontSize: 14, fontWeight: "600" },
  primary: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    padding: 13,
    alignItems: "center",
  },
  primaryText: { color: "#FFFFFF", fontWeight: "700" },
  secondary: { padding: 5, alignItems: "center" },
});
