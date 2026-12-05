import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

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
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
