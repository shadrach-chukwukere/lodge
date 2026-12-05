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

  if (!fontsLoaded) {
    return <View style={styles.container} />;
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="search/index" />
            <Stack.Screen name="search/results" />
            <Stack.Screen name="search/viewer" />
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
