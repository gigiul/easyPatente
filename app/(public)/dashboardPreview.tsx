import { useEffect, useState } from "react";
import Head from "expo-router/head";
import { Platform } from "react-native";
import AdminDashboard from "@/components/productDashboard/AdminDashboard";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";

/** Explicit local build flag + loopback host; never selects live report mode. */
export default function DashboardPreview() {
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    setAllowed(
      Platform.OS === "web" &&
        process.env.EXPO_PUBLIC_DASHBOARD_PREVIEW === "true" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname),
    );
    setReady(true);
  }, []);
  return (
    <>
      <Head>
        <title>Anteprima dashboard · easyPatente</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      {ready && allowed ? (
        <AdminDashboard demo />
      ) : (
        <ThemedView style={{ flex: 1, padding: 32, justifyContent: "center" }}>
          <ThemedText>
            {ready
              ? "Anteprima disponibile solo nella build locale dedicata."
              : "Preparazione anteprima…"}
          </ThemedText>
        </ThemedView>
      )}
    </>
  );
}
