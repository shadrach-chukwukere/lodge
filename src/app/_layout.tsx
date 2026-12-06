import { useAuth } from "@/lib/auth-store";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGroteskRegular: require("../../assets/font/SpaceGrotesk-Regular.ttf"),
    SpaceGroteskMedium: require("../../assets/font/SpaceGrotesk-Medium.ttf"),
    SpaceGroteskSemiBold: require("../../assets/font/SpaceGrotesk-SemiBold.ttf"),
    SpaceGroteskBold: require("../../assets/font/SpaceGrotesk-Bold.ttf"),
    SpaceGroteskLight: require("../../assets/font/SpaceGrotesk-Light.ttf"),
  });
  const { signedIn, ready } = useAuth();

  // Wait for fonts and the saved sign-in value so nothing flashes
  if (!fontsLoaded || !ready) {
    return <View style={styles.container} />;
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <Stack screenOptions={{ headerShown: false }}>
            {/* Not signed in: only the start screen */}
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="start" />
            </Stack.Protected>

            {/* Signed in: the rest of the app */}
            <Stack.Protected guard={signedIn}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="lodge/[id]" />
              <Stack.Screen name="agent/[id]" />
              <Stack.Screen name="notification" />
              <Stack.Screen name="search/results" />
            </Stack.Protected>
          </Stack>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
