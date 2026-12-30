import React, { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";

export default function TelecallerDashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/(telecaller)" as any);
  }, [router]);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#f8fafc" }}>
      <ActivityIndicator size="large" color="#d50f0e" />
    </View>
  );
}
