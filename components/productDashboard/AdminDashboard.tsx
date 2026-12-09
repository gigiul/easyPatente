import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";

/** The admin workspace is web-only, including on mobile browsers. */
export default function AdminDashboard(_props: { demo?: boolean }) {
  return (
    <ThemedView style={{ flex: 1, padding: 28, justifyContent: "center" }}>
      <ThemedText type="subtitle">Dashboard amministrativa</ThemedText>
      <ThemedText>
        Apri questa pagina dal browser per consultare i report.
      </ThemedText>
    </ThemedView>
  );
}
