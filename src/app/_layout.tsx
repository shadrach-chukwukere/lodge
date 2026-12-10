import { useNotificationObserver } from "@/hooks/use-notification";
import { AuthProvider, useAuth } from "@/lib/auth";
import { registerPushToken } from "@/lib/push";
import { queryClient } from "@/lib/query-client";
import { RealtimeSync } from "@/lib/realtime";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Updates from "expo-updates";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync().catch(() => {});

function PushSync() {
  const { profile } = useAuth();

  useEffect(() => {
    if (!profile?.push_enabled) return;

    void registerPushToken(profile.id, { requestPermission: true }).then(
      (result) => {
        if (!result.ok) console.warn("[push]", result.reason);
      },
    );
  }, [profile?.id, profile?.push_enabled]);

  return null;
}

// Applies a downloaded update without delaying startup
function UpdateSync() {
  const { isUpdatePending } = Updates.useUpdates();

  useEffect(() => {
    if (isUpdatePending) Updates.reloadAsync().catch(() => {});
  }, [isUpdatePending]);

  return null;
}

function RootNavigator() {
  const { initializing } = useAuth();
  const [fontsLoaded] = useFonts({
    SpaceGroteskRegular: require("../../assets/font/SpaceGrotesk-Regular.ttf"),
    SpaceGroteskMedium: require("../../assets/font/SpaceGrotesk-Medium.ttf"),
    SpaceGroteskSemiBold: require("../../assets/font/SpaceGrotesk-SemiBold.ttf"),
    SpaceGroteskBold: require("../../assets/font/SpaceGrotesk-Bold.ttf"),
    SpaceGroteskLight: require("../../assets/font/SpaceGrotesk-Light.ttf"),
  });

  const ready = fontsLoaded && !initializing;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return <View style={styles.container} />;

  return <ReadyNavigator />;
}

function ReadyNavigator() {
  const { session } = useAuth();
  useNotificationObserver(Boolean(session));

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="start" />
      </Stack.Protected>

      <Stack.Protected guard={Boolean(session)}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lodge/[id]" />
        <Stack.Screen name="agent/[id]" />
        <Stack.Screen name="notification" />
        <Stack.Screen name="search/results" />
        <Stack.Screen name="properties" />
        <Stack.Screen name="agent/subscription" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <BottomSheetModalProvider>
              <RealtimeSync />
              <PushSync />
              <UpdateSync />
              <RootNavigator />
            </BottomSheetModalProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
