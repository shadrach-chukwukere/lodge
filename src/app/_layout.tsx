import { useNotificationObserver } from "@/hooks/use-notification";
import { AuthProvider, useAuth } from "@/lib/auth";
import { registerPushToken } from "@/lib/push";
import { queryClient } from "@/lib/query-client";
import { RealtimeSync } from "@/lib/realtime";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { Observe, ObserveRoot } from "expo-observe";
import * as SplashScreen from "expo-splash-screen";
import * as Updates from "expo-updates";
import { useEffect } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync().catch(() => {});

Observe.configure({
  integrations: { "expo-router": true },
});

function PushSync() {
  const { profile } = useAuth();
  const userId = profile?.push_enabled ? profile.id : undefined;

  useEffect(() => {
    if (!userId) return;

    const sync = (devicePushToken?: Notifications.DevicePushToken) => {
      void registerPushToken(
        userId,
        devicePushToken ? { devicePushToken } : undefined,
      ).then((result) => {
        if (!result.ok && !result.permissionDenied) {
          console.warn("[push]", result.reason);
        }
      });
    };

    sync();
    let tokenSubscription:
      | ReturnType<typeof Notifications.addPushTokenListener>
      | undefined;
    try {
      tokenSubscription = Notifications.addPushTokenListener(sync);
    } catch {
      // Some environments (e.g. Expo Go) do not support token rotation events.
    }
    const appStateSubscription = AppState.addEventListener("change", (next) => {
      if (next === "active") sync();
    });

    return () => {
      tokenSubscription?.remove();
      appStateSubscription.remove();
    };
  }, [userId]);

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

function RootLayout() {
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

export default ObserveRoot.wrap(RootLayout);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
